import { publicAsset } from "./public-assets";

export type Size = { width: number; height: number };
export type TileGrid = {
  columns: number;
  rows: number;
  x: number[];
  y: number[];
  cut?: { across: boolean; children: number[]; line: number };
};
export type Palette = TileGrid & { colors: string[] };
export type PixelSource = Size & {
  name: string;
  url: string;
  levels: Palette[];
};

export const MAX_FILE_BYTES = 12 * 1024 * 1024;
const MAX_IMAGE_EDGE = 8192;
const MAX_IMAGE_PIXELS = 16_000_000;
export const MAX_MOSAIC_TILES = 16_384;
export const DETAIL_TILES = 1_024;
export const SINGLE_TILE: TileGrid = { columns: 1, rows: 1, x: [0, 1], y: [0, 1] };

function fitsImage({ width, height }: Size) {
  return Math.max(width, height) <= MAX_IMAGE_EDGE && width * height <= MAX_IMAGE_PIXELS;
}

function inspectImage(buffer: ArrayBuffer): Size & { mime: string } {
  const bytes = new Uint8Array(buffer);
  const view = new DataView(buffer);
  const tag = (offset: number, length: number) =>
    String.fromCharCode(...bytes.subarray(offset, offset + length));

  if (bytes.length >= 24 && view.getUint32(0) === 0x89504e47 &&
      view.getUint32(4) === 0x0d0a1a0a && tag(12, 4) === "IHDR") {
    return { mime: "image/png", width: view.getUint32(16), height: view.getUint32(20) };
  }

  if (bytes[0] === 0xff && bytes[1] === 0xd8) {
    let pos = 2;
    while (pos + 3 < bytes.length && bytes[pos] === 0xff) {
      while (bytes[pos] === 0xff) pos++;
      const marker = bytes[pos++];
      if (marker === 0xda || marker === 0xd9 || marker === undefined) break;
      if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) continue;
      if (pos + 2 > bytes.length) break;
      const length = view.getUint16(pos);
      if (length < 2 || pos + length > bytes.length) break;
      if (length >= 8 && marker >= 0xc0 && marker <= 0xcf &&
          marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
        return { mime: "image/jpeg", width: view.getUint16(pos + 5), height: view.getUint16(pos + 3) };
      }
      pos += length;
    }
  }

  if (bytes.length >= 25 && tag(0, 4) === "RIFF" && tag(8, 4) === "WEBP") {
    const type = tag(12, 4);
    if (type === "VP8X" && bytes.length >= 30) {
      const uint24 = (pos: number) => bytes[pos] | (bytes[pos + 1] << 8) | (bytes[pos + 2] << 16);
      return { mime: "image/webp", width: uint24(24) + 1, height: uint24(27) + 1 };
    }
    if (type === "VP8L" && bytes[20] === 0x2f) {
      const bits = view.getUint32(21, true);
      return { mime: "image/webp", width: (bits & 0x3fff) + 1, height: ((bits >>> 14) & 0x3fff) + 1 };
    }
    if (type === "VP8 " && bytes.length >= 30 &&
        bytes[23] === 0x9d && bytes[24] === 0x01 && bytes[25] === 0x2a) {
      return {
        mime: "image/webp",
        width: view.getUint16(26, true) & 0x3fff,
        height: view.getUint16(28, true) & 0x3fff,
      };
    }
  }

  throw new Error("This file could not be opened. Choose a valid JPEG, PNG, or WebP image.");
}

function splitAxis(edges: number[]) {
  const next = [edges[0]];
  const children = [0];
  const end = edges[edges.length - 1];
  let line = 0;
  for (let i = 1; i < edges.length; i++) {
    const start = edges[i - 1];
    const stop = edges[i];
    if (stop - start > 1) {
      const middle = Math.floor((start + stop) / 2);
      next.push(middle);
      if (Math.abs(middle - end / 2) < Math.abs(line - end / 2)) line = middle;
    }
    next.push(stop);
    children.push(next.length - 1);
  }
  return { next, children, line: line / end };
}

export function buildMosaic(pixels: Uint8ClampedArray, width: number, height: number): Palette[] {
  let x = [0, width];
  let y = [0, height];
  const levels: Palette[] = [];

  while (true) {
    const columns = x.length - 1;
    const rows = y.length - 1;
    const colors: string[] = [];
    for (let row = 0; row < rows; row++) {
      for (let column = 0; column < columns; column++) {
        let r = 0, g = 0, b = 0, alpha = 0;
        for (let py = y[row]; py < y[row + 1]; py++) {
          for (let px = x[column]; px < x[column + 1]; px++) {
            const i = (py * width + px) * 4;
            const a = pixels[i + 3];
            r += pixels[i] * a;
            g += pixels[i + 1] * a;
            b += pixels[i + 2] * a;
            alpha += a;
          }
        }
        const area = (x[column + 1] - x[column]) * (y[row + 1] - y[row]);
        const total = alpha || 1;
        colors.push(`rgba(${Math.round(r / total)}, ${Math.round(g / total)}, ${Math.round(b / total)}, ${alpha / (area * 255)})`);
      }
    }
    const level: Palette = { columns, rows, colors, x: x.map((value) => value / width), y: y.map((value) => value / height) };
    levels.push(level);
    if (columns === width && rows === height) return levels;

    const across = columns < width && (rows === height || width * rows >= height * columns);
    const { next, children, line } = splitAxis(across ? x : y);
    level.cut = { across, children, line };
    if (across) x = next;
    else y = next;
  }
}

function sampleLevels(image: HTMLImageElement, { width, height }: Size): Palette[] {
  const scale = Math.min(1, Math.sqrt(MAX_MOSAIC_TILES / (width * height)));
  const columns = Math.max(1, Math.floor(width * scale));
  const rows = Math.max(1, Math.floor(height * scale));
  const canvas = document.createElement("canvas");
  canvas.width = columns;
  canvas.height = rows;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("This browser does not support Canvas.");
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(image, 0, 0, columns, rows);
  const pixels = ctx.getImageData(0, 0, columns, rows).data;
  return buildMosaic(pixels, columns, rows);
}

async function decodeSource(url: string, name: string, signal: AbortSignal): Promise<PixelSource> {
  signal.throwIfAborted();
  const image = new Image();
  const interruptDecode = () => { image.removeAttribute("src"); };
  signal.addEventListener("abort", interruptDecode, { once: true });

  try {
    image.src = url;
    await image.decode();
    signal.throwIfAborted();
    const size = { width: image.naturalWidth, height: image.naturalHeight };
    if (!fitsImage(size)) throw new Error("This image is too large. Choose an image up to 16 megapixels and 8,192 pixels per side.");
    return { ...size, name, url, levels: sampleLevels(image, size) };
  } catch (error) {
    if (error instanceof DOMException && error.name === "EncodingError") {
      throw new Error("This image could not be decoded. Try a different file.");
    }
    throw error;
  } finally {
    signal.removeEventListener("abort", interruptDecode);
  }
}

export async function preparePhoto(file: File, signal: AbortSignal): Promise<PixelSource> {
  if (!file.size) throw new Error("This file is empty. Choose another image.");
  if (file.size > MAX_FILE_BYTES) throw new Error("This file exceeds 12 MB. Choose a smaller image.");

  const header = inspectImage(await file.arrayBuffer());
  signal.throwIfAborted();
  if (header.width < 1 || header.height < 1) throw new Error("This image has invalid dimensions.");
  if (!fitsImage(header)) throw new Error("This image is too large. Choose an image up to 16 megapixels and 8,192 pixels per side.");

  const image = file.type === header.mime ? file : new Blob([file], { type: header.mime });
  const url = URL.createObjectURL(image);
  try {
    return await decodeSource(url, file.name, signal);
  } catch (error) {
    URL.revokeObjectURL(url);
    throw error;
  }
}

export function prepareSample(signal: AbortSignal) {
  return decodeSource(publicAsset("/sample.svg"), "Sample image", signal);
}

export function releaseSource(source: PixelSource | null) {
  if (source?.url.startsWith("blob:")) URL.revokeObjectURL(source.url);
}

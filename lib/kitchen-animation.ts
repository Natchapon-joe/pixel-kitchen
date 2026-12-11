import { desktop, fitInside, mobile, type Rect } from "./kitchen-layout";
import { DETAIL_TILES, SINGLE_TILE, type Palette, type PixelSource } from "./pixel-source";

const CHOP_MS = 1_115;
const IMPACT_MS = 405;
const LAST_SPLIT_MS = 925;
const placeholder: Palette = { ...SINGLE_TILE, colors: ["#edc68e"] };
const clamp = (value: number) => Math.min(1, Math.max(0, value));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (t: number) => t * t * (3 - 2 * t);

function rounded(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, radius: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
}

function drawTile(ctx: CanvasRenderingContext2D, rect: Rect, color: string, depth: number, bevel: number) {
  const { x, y, w, h } = rect;
  if (Math.min(w, h) < 3) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
    return;
  }
  const radius = Math.min(bevel, w / 4, h / 4);
  if (depth > .7) {
    rounded(ctx, x, y + depth, w, h, radius);
    ctx.fillStyle = "#815033";
    ctx.fill();
    ctx.fillStyle = color;
    ctx.fill();
    ctx.fillStyle = "#3e22185c";
    ctx.fill();
  }
  rounded(ctx, x, y, w, h, radius);
  ctx.fillStyle = "#d8aa80";
  ctx.fill();
  ctx.fillStyle = color;
  ctx.fill();
  if (bevel >= 1) {
    ctx.fillStyle = "#fff8dc43";
    ctx.fillRect(x + radius, y + radius * .35, w - 2 * radius, Math.min(1.65, h * .12));
  }
}

function paintSlab(ctx: CanvasRenderingContext2D, frame: Rect, current: Palette, next: Palette, phase: number, split: boolean) {
  const cut = split ? current.cut : undefined;
  const across = cut?.across ?? true;
  const depthOf = (w: number, h: number) => Math.min(14, Math.min(w, h) * .26);
  const slabDepth = depthOf(frame.w / current.columns, frame.h / current.rows);

  ctx.save();
  ctx.shadowColor = "#52301870";
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 11;
  rounded(ctx, frame.x, frame.y + slabDepth * .5, frame.w, frame.h, 7);
  ctx.fillStyle = "#694128";
  ctx.fill();
  ctx.restore();

  for (let row = 0; row < current.rows; row++) {
    const dy = (current.y[row + 1] - current.y[row]) * frame.h;
    for (let column = 0; column < current.columns; column++) {
      const dx = (current.x[column + 1] - current.x[column]) * frame.w;
      const depth = depthOf(dx, dy);
      const bevel = Math.min(8, Math.min(dx, dy) * .1);
      const gap = current.colors.length === 1 ? 0 : Math.min(2.2, dx * .09, dy * .09);
      const parent = across ? column : row;
      const firstChild = cut?.children[parent] ?? 0;
      const childEnd = cut?.children[parent + 1] ?? 0;
      const ripple = across ? current.x[column] * .7 + current.y[row] * .3 : current.y[row] * .7 + current.x[column] * .3;
      const t = childEnd - firstChild === 2 ? phase - IMPACT_MS - ripple * 215 : -500;
      const parentColor = current.colors[row * current.columns + column];
      if (t < 0) {
        const sink = clamp(1 + t / 48);
        const squash = sink * Math.min(3, dy * .12);
        drawTile(ctx, {
          x: frame.x + current.x[column] * frame.w + gap / 2,
          y: frame.y + current.y[row] * frame.h + gap / 2 + squash,
          w: dx - gap,
          h: dy - gap - squash,
        }, parentColor, depth, bevel);
        continue;
      }

      const slide = Math.sin(Math.PI * clamp(t / 267));
      const hop = Math.sin(Math.PI * clamp(t / 310)) * Math.min(5, dy * .16);
      for (let child = firstChild; child < childEnd; child++) {
        const childColumn = across ? child : column;
        const childRow = across ? row : child;
        const width = (next.x[childColumn + 1] - next.x[childColumn]) * frame.w;
        const height = (next.y[childRow + 1] - next.y[childRow]) * frame.h;
        const gap = Math.min(2.2, width * .09, height * .09);
        const separation = slide * Math.min(5.5, width * .19, height * .19);
        const shift = child === firstChild ? 0 : separation;
        const box = {
          x: frame.x + next.x[childColumn] * frame.w + gap / 2 + (across ? shift : 0),
          y: frame.y + next.y[childRow] * frame.h + gap / 2 + (across ? 0 : shift) - hop,
          w: width - gap - (across ? separation : 0),
          h: height - gap - (across ? 0 : separation),
        };
        const childDepth = depthOf(width, height);
        if (t < 92) drawTile(ctx, box, parentColor, childDepth, bevel * .68);
        ctx.globalAlpha = clamp((t + 14) / 92);
        drawTile(ctx, box, next.colors[childRow * next.columns + childColumn], childDepth, bevel * .68);
        ctx.globalAlpha = 1;
      }
    }
  }
}

function drawKnife(ctx: CanvasRenderingContext2D, blade: Path2D, x: number, y: number, rotation: number, scale: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.scale(scale, scale);
  ctx.translate(-72, -49);

  ctx.save();
  ctx.shadowColor = "#4b2b2255";
  ctx.shadowBlur = 13;
  ctx.shadowOffsetX = 4;
  ctx.shadowOffsetY = 12;
  const steel = ctx.createLinearGradient(0, 0, 12, 55);
  steel.addColorStop(0, "#fffaf1");
  steel.addColorStop(.31, "#e8e6dc");
  steel.addColorStop(.71, "#b6bbb1");
  steel.addColorStop(.84, "#dcded3");
  steel.addColorStop(1, "#f9f3dd");
  ctx.fillStyle = steel;
  ctx.fill(blade);
  ctx.restore();
  ctx.strokeStyle = "#85877b";
  ctx.lineWidth = 1.25;
  ctx.stroke(blade);
  ctx.strokeStyle = "#fffdf0bb";
  ctx.beginPath();
  ctx.moveTo(7, 42);
  ctx.quadraticCurveTo(11, 48, 25, 49);
  ctx.lineTo(130, 49);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(11, 4);
  ctx.lineTo(135, 4);
  ctx.stroke();

  ctx.fillStyle = "#867568";
  rounded(ctx, 136, 10, 19, 20, 4);
  ctx.fill();
  const wood = ctx.createLinearGradient(0, 7, 0, 34);
  wood.addColorStop(0, "#996044");
  wood.addColorStop(.44, "#6d402e");
  wood.addColorStop(1, "#4a2b22");
  rounded(ctx, 148, 7, 90, 27, 11);
  ctx.fillStyle = wood;
  ctx.fill();
  ctx.strokeStyle = "#4e3028";
  ctx.stroke();
  ctx.strokeStyle = "#a36a4b";
  ctx.beginPath();
  ctx.moveTo(157, 11);
  ctx.lineTo(223, 11);
  ctx.stroke();
  for (const rivet of [162, 189, 218]) {
    ctx.beginPath();
    ctx.arc(rivet, 20, 2.85, 0, Math.PI * 2);
    ctx.fillStyle = "#d9b38a";
    ctx.fill();
    ctx.strokeStyle = "#5c3e30";
    ctx.lineWidth = .7;
    ctx.stroke();
  }
  ctx.restore();
}

function drawImpact(ctx: CanvasRenderingContext2D, x: number, y: number, phase: number, vertical: boolean) {
  const t = (phase - IMPACT_MS) / 265;
  if (t < 0 || t > 1) return;
  ctx.save();
  ctx.translate(x, y);
  if (vertical) ctx.rotate(-Math.PI / 2);
  for (let i = 0; i < 8; i++) {
    const offset = i - 3.5;
    ctx.globalAlpha = .88 * (1 - t);
    ctx.fillStyle = i % 2 ? "#fff2cb" : "#ffce94";
    const direction = i % 3 ? -1 : 1;
    ctx.fillRect(offset * (9 + 7 * t), -4 + direction * Math.sin(t * Math.PI * .78) * (17 + i % 3 * 7), 3 + i % 2, 3);
  }
  ctx.restore();
}

export function createKitchenScene(
  canvas: HTMLCanvasElement,
  photo: PixelSource | null,
  running: boolean,
  reduced: boolean,
  finished: boolean,
  onFinished: () => void,
  onCount: (value: number) => void,
) {
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    const finishFrame = running && photo && !finished ? requestAnimationFrame(onFinished) : 0;
    return { dispose: () => cancelAnimationFrame(finishFrame) };
  }
  const levels = photo?.levels ?? [placeholder];
  const blade = new Path2D("M8 1H136Q140 1 140 6L140 48Q140 53 135 53H24Q4 53 2 40V8Q2 1 8 1Z");
  const media = window.matchMedia("(max-width: 700px)");
  let layout = media.matches ? mobile : desktop;
  let level = finished ? levels.length - 1 : 0;
  let time = 0;
  let cycle = 0;
  let phase = 0;
  let frameId = 0;
  let lastFrame: number | null = null;
  let disposed = false;
  let settled = finished;
  let displayed = 1;

  function publishCount(value: number) {
    if (value === displayed) return;
    displayed = value;
    onCount(value);
  }

  function render() {
    if (!ctx) return;
    const fit = fitInside(layout.workArea, photo?.width ?? 480, photo?.height ?? 320);
    const current = levels[level];
    const next = levels[Math.min(level + 1, levels.length - 1)];
    const active = running && !reduced && !settled && !!current.cut;
    const vertical = current.cut?.across ?? true;
    const tiles = current.columns * current.rows;
    const knifeScale = layout === mobile ? .66 : 1;
    const line = current.cut?.line ?? .5;
    const splitX = fit.x + fit.w * (vertical ? line : .5);
    const splitY = fit.y + fit.h * (vertical ? .5 : line);
    const restX = fit.x + fit.w * .35;
    const restY = fit.y - 13;
    const restAngle = -.135;

    ctx.setTransform(canvas.width / layout.width, 0, 0, canvas.height / layout.height, 0, 0);
    ctx.clearRect(0, 0, layout.width, layout.height);
    paintSlab(ctx, fit, current, next, phase, active);
    if (!active) {
      drawKnife(ctx, blade, restX, restY, restAngle, knifeScale);
      return;
    }

    const rise = ease(clamp(phase / 215));
    const strike = clamp((phase - 289) / (IMPACT_MS - 289)) ** 2.1;
    const recoil = clamp((phase - IMPACT_MS) / 139);
    const rest = ease(clamp((phase - 690) / (CHOP_MS - 690)));
    const lift = (44 + (vertical ? 5 : 0)) * knifeScale;
    const rebound = Math.sin(recoil * Math.PI) * 9;
    const aimX = lerp(restX, splitX, rise);
    const aimY = lerp(restY, splitY - lift, rise) - Math.sin(Math.PI * rise) * 29 * knifeScale;
    const sweep = phase >= IMPACT_MS ? ease(clamp((phase - IMPACT_MS) / 210)) * (tiles > 2 ? 23 : 7) : 0;
    const x = lerp(aimX + (vertical ? 0 : sweep), restX, rest);
    const y = lerp(aimY + strike * lift - rebound + (vertical ? sweep * .36 : 0), restY, rest);
    const angle = lerp(lerp(restAngle, vertical ? -1.48 : -.04, rise), restAngle, rest);
    drawKnife(ctx, blade, x, y, angle, knifeScale);
    drawImpact(ctx, splitX, splitY, phase, vertical);
    publishCount(phase >= LAST_SPLIT_MS ? next.columns * next.rows : tiles);
  }

  function run(timestamp: number) {
    if (disposed) return;
    const speed = levels[level].colors.length >= DETAIL_TILES ? 1.45 : 1;
    time += lastFrame === null ? 0 : Math.min(64, timestamp - lastFrame) * speed;
    lastFrame = timestamp;
    const latest = Math.floor(time / CHOP_MS);
    phase = time % CHOP_MS;
    if (reduced || levels.length === 1 || latest > cycle) {
      level = reduced ? levels.length - 1 : Math.min(level + 1, levels.length - 1);
      cycle = latest;
      if (level === levels.length - 1) {
        settled = true;
        publishCount(levels[level].columns * levels[level].rows);
        render();
        onFinished();
        return;
      }
    }
    render();
    frameId = requestAnimationFrame(run);
  }

  function resize() {
    const bounds = canvas.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    layout = media.matches ? mobile : desktop;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(bounds.width * dpr);
    canvas.height = Math.round(bounds.height * dpr);
    render();
  }

  displayed = levels[level].columns * levels[level].rows;
  onCount(displayed);
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();
  if (running && photo && !finished) frameId = requestAnimationFrame(run);

  return {
    dispose() {
      disposed = true;
      cancelAnimationFrame(frameId);
      observer.disconnect();
    },
  };
}

import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { BOARD_TOP, buildCleaver, buildKitchen, disposeKitchen } from "./kitchen-models";
import { DETAIL_TILES, MAX_MOSAIC_TILES, SINGLE_TILE, type PixelSource, type TileGrid } from "./pixel-source";

const ROUND_MS = 1_170;
const STRIKE_MS = 445;
const CRUMBS = 12;
const ROUNDED_TILES = 2_048;
const BASE_COLOR = new THREE.Color("#e9ba83");
const clamp = (t: number) => Math.max(0, Math.min(1, t));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (t: number) => t * t * (3 - 2 * t);
const range = (value: number, start: number, end: number) => clamp((value - start) / (end - start));
const tileHeight = (width: number, depth: number) => Math.min(.345, Math.max(.035, Math.min(width, depth) * .24));

type Grid = TileGrid & { colors: THREE.Color[] };

function pictureColor(css: string) {
  const [r = 0, g = 0, b = 0, a = 1] = css.match(/[\d.]+/g)?.map(Number) ?? [];
  const color = new THREE.Color().setRGB(r / 255, g / 255, b / 255, THREE.SRGBColorSpace);
  return color.lerp(BASE_COLOR, 1 - a);
}

export type Kitchen3D = {
  configure(photo: PixelSource | null, running: boolean, reduced: boolean, finished: boolean): void;
  dispose(): void;
};

export function createKitchen3D(
  canvas: HTMLCanvasElement,
  onFinished: () => void,
  onCount: (count: number) => void,
): Kitchen3D {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "default" });
  try {
    return mountKitchen(renderer, canvas, onFinished, onCount);
  } catch (error) {
    renderer.dispose();
    throw error;
  }
}

function mountKitchen(
  renderer: THREE.WebGLRenderer,
  canvas: HTMLCanvasElement,
  onFinished: () => void,
  onCount: (count: number) => void,
): Kitchen3D {
  const scene = new THREE.Scene();
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  // Some embedded browsers have slower software GPUs. Cap both shadow and drawing-buffer resolution.
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.setClearColor("#efdbba");
  const camera = new THREE.OrthographicCamera(-6, 6, 3, -3, .1, 42);
  scene.add(new THREE.HemisphereLight("#fff5e2", "#b49885", 1.52));
  const key = new THREE.DirectionalLight("#fff0d8", 2.14);
  key.position.set(-4.7, 9.5, 6.2);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.left = -8.8;
  key.shadow.camera.right = 8.8;
  key.shadow.camera.top = 7.7;
  key.shadow.camera.bottom = -5.4;
  key.shadow.camera.near = .5;
  key.shadow.camera.far = 23;
  key.shadow.normalBias = .029;
  key.shadow.bias = -.00035;
  key.shadow.radius = 2.8;
  scene.add(key);

  buildKitchen(scene);
  const cleaver = buildCleaver(scene);
  const pieceMaterial = new THREE.MeshStandardMaterial({ roughness: .69 });
  const coarseCells = new THREE.InstancedMesh(new RoundedBoxGeometry(1, 1, 1, 1, .06), pieceMaterial, ROUNDED_TILES);
  const fineCells = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), pieceMaterial, MAX_MOSAIC_TILES);
  let tiles = coarseCells;
  let lastGrid: Grid | null = null;
  for (const cells of [coarseCells, fineCells]) {
    cells.count = 0;
    cells.castShadow = cells === coarseCells;
    cells.receiveShadow = true;
    cells.frustumCulled = false;
    cells.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    scene.add(cells);
  }

  const crumbs = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), pieceMaterial, CRUMBS);
  crumbs.count = 0;
  crumbs.frustumCulled = false;
  crumbs.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  scene.add(crumbs);

  const draft = new THREE.Object3D();
  const cutColor = new THREE.Color();
  const yellowCrumb = new THREE.Color("#ffdfac");
  const placeholder: Grid = { ...SINGLE_TILE, colors: [BASE_COLOR] };
  let grids = [placeholder];
  let photo: PixelSource | null = null;
  let active = false;
  let reduced = false;
  let stopped = false;
  let resting = false;
  let time = 0;
  let lastFrame: number | null = null;
  let raf = 0;
  let cycle = 0;
  let level = 0;
  let count = 0;
  let aspect = 2.4;
  let areaW = 3.93;
  let areaD = 2.62;

  function publish(value: number) {
    if (value === count) return;
    count = value;
    onCount(value);
  }

  function drawCell(index: number, x: number, z: number, width: number, height: number, depth: number,
    color: THREE.Color, lift = 0, tip = 0, across = true) {
    draft.position.set(x, BOARD_TOP + height * .5 + lift, z);
    draft.scale.set(width, height, depth);
    draft.rotation.set(across ? 0 : tip, 0, across ? tip : 0);
    draft.updateMatrix();
    tiles.setMatrixAt(index, draft.matrix);
    tiles.setColorAt(index, color);
  }

  function drawGrid(current: Grid, next: Grid, phase: number, cutting: boolean) {
    const cut = cutting ? current.cut : undefined;
    const transition = cut && phase >= STRIKE_MS - 61 && phase < STRIKE_MS + 500;
    const grid = cut && phase >= STRIKE_MS + 500 ? next : current;
    if (!transition && grid === lastGrid) return;

    lastGrid = transition ? null : grid;
    const count = transition ? next.colors.length : grid.colors.length;
    tiles = count > ROUNDED_TILES ? fineCells : coarseCells;
    if (tiles === fineCells) coarseCells.count = 0;
    else fineCells.count = 0;

    const across = cut?.across ?? true;
    const gapScale = count > ROUNDED_TILES ? .115 : .09;
    let index = 0;
    for (let row = 0; row < grid.rows; row++) {
      const dz = (grid.y[row + 1] - grid.y[row]) * areaD;
      const z = (grid.y[row] - .5) * areaD + dz * .5;
      for (let column = 0; column < grid.columns; column++) {
        const dx = (grid.x[column + 1] - grid.x[column]) * areaW;
        const x = (grid.x[column] - .5) * areaW + dx * .5;
        const height = tileHeight(dx, dz);
        const parentColor = grid.colors[row * grid.columns + column];
        const gap = grid.colors.length === 1 ? 0 : Math.min(.042, dx * gapScale, dz * gapScale);
        const parent = across ? column : row;
        const start = cut?.children[parent] ?? 0;
        const end = cut?.children[parent + 1] ?? 0;
        const ripple = across ? grid.x[column] * .72 + grid.y[row] * .28 : grid.y[row] * .72 + grid.x[column] * .28;
        const elapsed = transition && end - start === 2 ? phase - STRIKE_MS - ripple * 160 - 14 : -500;
        if (elapsed < 0) {
          const squash = smooth(range(elapsed, -61, 0)) * .105;
          drawCell(index++, x, z, dx - gap, height * (1 - squash), dz - gap, parentColor);
          continue;
        }

        const slide = Math.sin(range(elapsed, 0, 275) * Math.PI);
        const lift = Math.sin(range(elapsed, 0, 255) * Math.PI) * Math.min(.16, dz * .12, dx * .12);
        const colorMix = smooth(range(elapsed, 0, 170));
        for (let child = start; child < end; child++) {
          const childColumn = across ? child : column;
          const childRow = across ? row : child;
          const width = (next.x[childColumn + 1] - next.x[childColumn]) * areaW;
          const depth = (next.y[childRow + 1] - next.y[childRow]) * areaD;
          const gap = Math.min(.042, width * gapScale, depth * gapScale);
          const separation = slide * Math.min(.135, width * .16, depth * .16);
          const sign = child === start ? -1 : 1;
          const shift = sign * separation * .5;
          const color = cutColor.copy(parentColor).lerp(next.colors[childRow * next.columns + childColumn], colorMix);
          drawCell(
            index++,
            (next.x[childColumn] - .5) * areaW + width * .5 + (across ? shift : 0),
            (next.y[childRow] - .5) * areaD + depth * .5 + (across ? 0 : shift),
            width - gap - (across ? separation : 0),
            mix(height * .79, tileHeight(width, depth), smooth(range(elapsed, 65, 320))),
            depth - gap - (across ? 0 : separation),
            color, lift, sign * slide * .115, across,
          );
        }
      }
    }
    tiles.count = index;
    tiles.instanceMatrix.needsUpdate = true;
    if (tiles.instanceColor) tiles.instanceColor.needsUpdate = true;
  }

  function drawCrumbs(grid: Grid, phase: number, x: number, z: number, across: boolean) {
    const t = range(phase, STRIKE_MS, STRIKE_MS + 315);
    crumbs.count = t > 0 && t < 1 ? CRUMBS : 0;
    for (let i = 0; i < crumbs.count; i++) {
      const side = i % 2 === 0 ? 1 : -1;
      const span = (i - (CRUMBS - 1) / 2) * .128;
      const kick = side * t * (.19 + i % 3 * .19);
      const lift = Math.sin(Math.PI * t) * (.15 + i % 4 * .073);
      const size = (.023 + i % 3 * .012) * (1 - t * .6);
      const scope = across ? areaD : areaW;
      const along = span * Math.min(1, scope * .58);
      draft.position.set(x + (across ? kick : along), BOARD_TOP + lift + .075, z + (across ? along : kick));
      draft.rotation.set(t * 7 + i, t * 2, t * 8);
      draft.scale.setScalar(size);
      draft.updateMatrix();
      crumbs.setMatrixAt(i, draft.matrix);
      crumbs.setColorAt(i, i % 3 === 0 ? yellowCrumb : grid.colors[(i * 7) % grid.colors.length]);
    }
    if (crumbs.count) {
      crumbs.instanceMatrix.needsUpdate = true;
      if (crumbs.instanceColor) crumbs.instanceColor.needsUpdate = true;
    }
  }

  function poseCleaver(current: Grid, next: Grid, phase: number, cutting: boolean, height: number) {
    const across = current.cut?.across ?? true;
    const restX = .41;
    const restZ = -areaD / 2 - .12;
    const restYaw = -.06;
    const restPitch = -1.48;
    const restHeight = BOARD_TOP + .049;
    if (!cutting) {
      cleaver.position.set(restX, restHeight, restZ);
      cleaver.rotation.set(restPitch, restYaw, 0);
      crumbs.count = 0;
      return;
    }

    const line = (current.cut?.line ?? .5) - .5;
    const cutX = across ? line * areaW : 0;
    const cutZ = across ? 0 : line * areaD;
    const rise = smooth(range(phase, 0, 270));
    const swing = smooth(range(phase, 95, 314));
    const fall = range(phase, 331, STRIKE_MS) ** 2.4;
    const sink = smooth(range(phase, STRIKE_MS, STRIKE_MS + 79));
    const release = smooth(range(phase, STRIKE_MS + 81, 795));
    const reset = smooth(range(phase, 785, ROUND_MS));
    const atEdge = BOARD_TOP + height;
    const peak = atEdge + 1.1;
    const lift = mix(mix(restHeight, peak, rise), atEdge, fall);
    const recovery = lift - Math.min(.23, height * .67) * sink + release * (.82 + height);
    const sweep = smooth(range(phase, STRIKE_MS, 765)) * (current.columns * current.rows > 3 ? .37 : .15);
    const x = mix(mix(restX, cutX - (across ? 0 : .15), swing) + (across ? 0 : sweep), restX, reset);
    const z = mix(mix(restZ, cutZ + (across ? .10 : 0), swing) - (across ? sweep : 0), restZ, reset);
    cleaver.position.set(x, mix(recovery, restHeight, reset), z);
    cleaver.rotation.set(mix(mix(restPitch, 0, swing) - release * .13, restPitch, reset),
      mix(mix(restYaw, across ? Math.PI / 2 : 0, swing), restYaw, reset),
      mix(mix(0, -.11, rise) + fall * .11 + release * .10, 0, reset));
    drawCrumbs(next, phase, cutX, cutZ, across);
  }

  function draw() {
    const phase = time % ROUND_MS;
    const current = grids[level];
    const next = grids[Math.min(level + 1, grids.length - 1)];
    const cutting = active && !resting && !reduced && !!current.cut;
    drawGrid(current, next, phase, cutting);
    poseCleaver(current, next, phase, cutting, tileHeight(areaW / current.columns, areaD / current.rows));

    const roomy = aspect >= 1.35;
    const lift = roomy ? 7.72 : 9.15;
    const lastBeat = (grids.length - 1) * ROUND_MS;
    const settle = smooth(range(time, lastBeat - 470, lastBeat));
    const close = reduced ? 0 : smooth(range(time, 0, 1000)) * (1 + settle * .29);
    const drift = cutting ? Math.sin(time / 1_870) * .034 * close * (1 - settle) : 0;
    const azimuth = (roomy ? -.395 : -.346) + drift;
    camera.position.set(Math.sin(azimuth) * 11.2, lift, Math.cos(azimuth) * 11.2);
    camera.lookAt(roomy ? -.15 : 0, .33, -.11);
    const halfHeight = Math.max(roomy ? 2.76 : 3.14, (roomy ? 4.85 : 4.04) / aspect) * (1 - close * .073);
    const centerY = -halfHeight * .10;
    camera.top = centerY + halfHeight;
    camera.bottom = centerY - halfHeight;
    camera.left = -halfHeight * aspect;
    camera.right = halfHeight * aspect;
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
  }

  function queue() {
    if (!raf && !stopped) raf = requestAnimationFrame(frame);
  }

  function frame(now: number) {
    raf = 0;
    let completed = false;
    if (active && !resting && photo) {
      const speed = grids[level].colors.length >= DETAIL_TILES ? 1.45 : 1;
      time += lastFrame === null ? 0 : Math.min(now - lastFrame, 60) * speed;
      lastFrame = now;
      const nextCycle = Math.floor(time / ROUND_MS);
      if (reduced || grids.length === 1 || nextCycle > cycle) {
        cycle = nextCycle;
        level = reduced ? grids.length - 1 : Math.min(level + 1, grids.length - 1);
        publish(grids[level].columns * grids[level].rows);
        completed = level === grids.length - 1;
        resting = completed;
      }
    }
    draw();
    if (completed) onFinished();
    if (active && !resting && photo) queue();
  }

  function resize() {
    const { clientWidth: width, clientHeight: height } = canvas;
    if (!width || !height) return;
    aspect = width / height;
    const pixelRatio = Math.sqrt(2_600_000 / (width * height));
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, width < 600 ? 1.45 : 1.65, pixelRatio));
    renderer.setSize(width, height, false);
    queue();
  }

  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();

  return {
    configure(nextPhoto, running, minimizeMotion, finished) {
      const changed = nextPhoto !== photo;
      if (changed) {
        photo = nextPhoto;
        lastGrid = null;
        grids = photo?.levels.map(({ colors, ...grid }) => ({ ...grid, colors: colors.map(pictureColor) })) ?? [placeholder];
        const ratio = (photo?.width ?? 480) / (photo?.height ?? 320);
        areaW = Math.min(4.62, 2.62 * ratio);
        areaD = Math.min(2.62, 4.62 / ratio);
      }
      if (changed || (active !== running && !finished)) {
        time = 0;
        cycle = 0;
        level = finished ? grids.length - 1 : 0;
        lastFrame = null;
        resting = finished;
        publish(grids[level].columns * grids[level].rows);
      }
      active = running;
      reduced = minimizeMotion;
      queue();
    },
    dispose() {
      stopped = true;
      cancelAnimationFrame(raf);
      observer.disconnect();
      key.shadow.dispose();
      disposeKitchen(scene);
      renderer.dispose();
    },
  };
}

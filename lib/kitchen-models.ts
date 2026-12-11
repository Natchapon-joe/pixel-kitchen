import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

export const BOARD_TOP = .29;
const BOARD_WIDTH = 6.7;
const BOARD_DEPTH = 3.63;

const standard = (color: THREE.ColorRepresentation, roughness = .78) =>
  new THREE.MeshStandardMaterial({ color, roughness });

function mesh(
  parent: THREE.Object3D, geometry: THREE.BufferGeometry, material: THREE.Material | THREE.Material[],
  x: number, y: number, z: number, shadows = true,
) {
  const object = new THREE.Mesh(geometry, material);
  object.position.set(x, y, z);
  object.castShadow = shadows;
  object.receiveShadow = true;
  parent.add(object);
  return object;
}

function box(
  parent: THREE.Object3D, w: number, h: number, d: number, radius: number, material: THREE.Material,
  x = 0, y = 0, z = 0, shadows = true,
) {
  return mesh(parent, new RoundedBoxGeometry(w, h, d, 2, radius), material, x, y, z, shadows);
}

function texture(width: number, height: number, draw: (ctx: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (ctx) draw(ctx);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

function random(seed: number) {
  const frac = Math.sin(seed * 75.137 + 284.62) * 43_758.5453;
  return frac - Math.floor(frac);
}

function makeWood(board: boolean) {
  const w = 1024;
  const h = 512;
  return texture(w, h, (ctx) => {
    const palette = board ? ["#aa643d", "#a6663e", "#b27a4a", "#ad6d43", "#b37a49"]
      : ["#deaf7c", "#e4b681", "#e6bf8d", "#dea976", "#e2b17c", "#e8bf8e"];
    const plank = h / palette.length;
    palette.forEach((color, i) => {
      ctx.fillStyle = color;
      ctx.fillRect(0, i * plank, w, plank + 1);
      ctx.fillStyle = board ? "#7f4b2820" : "#79523555";
      ctx.fillRect(0, i * plank + plank - 2, w, board ? 1.3 : 2);
    });
    const softLight = ctx.createLinearGradient(0, 0, w * .7, h);
    softLight.addColorStop(0, "#fff6d928");
    softLight.addColorStop(.63, "#fff1db00");
    softLight.addColorStop(1, "#78432921");
    ctx.fillStyle = softLight;
    ctx.fillRect(0, 0, w, h);
    for (let i = 1; i <= 290; i++) {
      const x = random(i * 7) * (w + 200) - 200;
      const y = random(i * 13) * h;
      const span = 24 + random(i * 17) * 410;
      const wave = 2 + random(i * 19) * 6;
      ctx.lineWidth = .4 + random(i * 23) * 1.5;
      ctx.strokeStyle = i % 3 === 0 ? "#fff2d44d" : "#8a562d2e";
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.bezierCurveTo(x + span * .3, y - wave, x + span * .7, y + wave, x + span, y + wave * .27);
      ctx.stroke();
    }
    if (board) {
      for (const [inset, stroke] of [[33, "#81533272"], [35, "#f2c48a92"]] as const) {
        ctx.beginPath();
        ctx.roundRect(inset, inset * .69, w - 2 * inset, h - inset * 1.38, 31);
        ctx.lineWidth = 3;
        ctx.strokeStyle = stroke;
        ctx.stroke();
      }
      ctx.lineWidth = 2;
      ctx.strokeStyle = "#8b5a3831";
      for (let i = 0; i < 18; i++) {
        const x = 205 + i * 36 + random(i + 3) * 40;
        const y = 122 + random(i * 2) * 244;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + 5 + random(i) * 25, y + random(i + 2) * 31 - 12);
        ctx.stroke();
      }
    }
  });
}

function makeCrockery(scene: THREE.Scene) {
  const shelf = standard("#a56a47");
  box(scene, 3.6, .14, .71, .045, shelf, -4.7, 1.54, -3.12);
  box(scene, .17, .31, .23, .045, shelf, -5.85, 1.34, -3.31);
  box(scene, .17, .31, .23, .045, shelf, -3.5, 1.34, -3.31);

  const lid = standard("#7c523a", .56);
  const label = standard("#f6d9ad");
  const ink = standard("#aa7854");
  const jars = [
    { x: -5.57, r: .32, h: .57, color: "#cc8664" },
    { x: -4.75, r: .34, h: .79, color: "#d6a566" },
    { x: -3.91, r: .28, h: .46, color: "#929b67" },
  ];
  for (const { x, r, h, color } of jars) {
    const y = 1.61 + h / 2;
    mesh(scene, new THREE.CylinderGeometry(r * .97, r, h, 28), standard(color, .57), x, y, -3.04);
    mesh(scene, new THREE.CylinderGeometry(r * 1.04, r * 1.04, .12, 28), lid, x, y + h / 2, -3.04);
    box(scene, r * 1.44, h * .42, .045, .021, label, x, y, -3.04 + r * .974, false);
    box(scene, r * .8, .022, .02, .005, ink, x, y + .03, -3.003 + r * .974, false);
    box(scene, r * .55, .016, .02, .005, ink, x, y - .04, -3.003 + r * .974, false);
  }

  const cup = new THREE.Group();
  cup.position.set(4.65, .015, -1.77);
  scene.add(cup);
  const ceramic = standard("#9b9b65", .49);
  const rim = standard("#a9ab73", .51);
  mesh(cup, new THREE.CylinderGeometry(.51, .42, .61, 40), ceramic, 0, .34, 0);
  const lip = mesh(cup, new THREE.TorusGeometry(.478, .036, 10, 40), rim, 0, .655, 0);
  lip.rotation.x = Math.PI / 2;
  mesh(cup, new THREE.CylinderGeometry(.45, .45, .014, 36), standard("#594331", .3), 0, .652, 0);
  mesh(cup, new THREE.TorusGeometry(.225, .062, 12, 28), ceramic, .53, .37, 0);
}

function makeHerb(scene: THREE.Scene) {
  const herb = new THREE.Group();
  herb.position.set(-4.75, .015, -.18);
  scene.add(herb);
  const terracotta = standard("#c7815b");
  mesh(herb, new THREE.CylinderGeometry(.48, .35, .66, 36), terracotta, 0, .34, 0);
  const lip = mesh(herb, new THREE.TorusGeometry(.456, .063, 12, 36), terracotta, 0, .68, 0);
  lip.rotation.x = Math.PI / 2;
  mesh(herb, new THREE.CylinderGeometry(.425, .425, .028, 30), standard("#5b4129"), 0, .658, 0);

  const leaves = ["#687a49", "#8b9d5e", "#758650"].map((color) => standard(color, .69));
  const stem = standard("#5c7045");
  const leafShape = new THREE.Shape();
  leafShape.moveTo(0, -.22);
  leafShape.bezierCurveTo(-.23, -.06, -.17, .17, .095, .29);
  leafShape.bezierCurveTo(.245, .067, .18, -.112, 0, -.22);
  const leafGeometry = new THREE.ExtrudeGeometry(leafShape, {
    depth: .012, steps: 1, bevelEnabled: true, bevelSize: .014, bevelThickness: .009,
    bevelSegments: 2, curveSegments: 9,
  });
  for (let i = 0; i < 8; i++) {
    const angle = i * 2.399;
    const reach = .47 + random(i + 4) * .43;
    const tip = new THREE.Vector3(Math.sin(angle) * reach, 1.2 + random(i * 8 + 3) * .83, Math.cos(angle) * reach);
    const base = new THREE.Vector3(0, .66, 0);
    const mid = base.clone().lerp(tip, .47);
    mid.y += .14;
    const curve = new THREE.QuadraticBezierCurve3(base, mid, tip);
    mesh(herb, new THREE.TubeGeometry(curve, 12, .018, 5, false), stem, 0, 0, 0);
    for (const ratio of [.66, .92]) {
      const point = curve.getPoint(ratio);
      const leaf = mesh(herb, leafGeometry, leaves[i % leaves.length], point.x, point.y, point.z);
      leaf.scale.set(.78 + random(i + 6) * .28, .88 + random(i * 4) * .2, 1);
      leaf.rotation.set(-.45 + i % 3 * .23, angle * .53, .33 + ratio * .72);
    }
  }
}

function makeCloth(scene: THREE.Scene) {
  const fabric = texture(256, 256, (ctx) => {
    ctx.fillStyle = "#d98e6f";
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = "#fff0cb70";
    for (let i = 0; i < 256; i += 46) {
      ctx.fillRect(i + 10, 0, 19, 256);
      ctx.fillRect(0, i + 10, 256, 19);
    }
    ctx.strokeStyle = "#fff5d9a0";
    ctx.setLineDash([3, 3]);
    ctx.strokeRect(8, 8, 240, 240);
  });
  const cloth = new THREE.PlaneGeometry(1.77, 1.54, 18, 18);
  cloth.rotateX(-Math.PI / 2);
  const p = cloth.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const z = p.getZ(i);
    p.setY(i, .027 + (.5 + .5 * Math.sin(11 * x + z * 2)) * (.05 + Math.abs(z) * .054));
  }
  cloth.computeVertexNormals();
  mesh(scene, cloth, new THREE.MeshStandardMaterial({ map: fabric, roughness: .96, side: THREE.DoubleSide }), 3.28, .023, 2.73)
    .rotation.y = -.29;
}

function makeUtensilRail(scene: THREE.Scene) {
  const rail = new THREE.Group();
  rail.position.set(1.16, 3.62, -3.31);
  scene.add(rail);

  const brass = standard("#b98f60", .52);
  const wood = standard("#b8774e", .64);
  const silicone = standard("#7f895a", .64);
  box(rail, 2.56, .085, .085, .037, brass);
  for (const x of [-1.17, 1.17]) {
    const mount = mesh(rail, new THREE.CylinderGeometry(.11, .11, .26, 16), brass, x, 0, -.10);
    mount.rotation.x = Math.PI / 2;
  }

  const loop = new THREE.TorusGeometry(.078, .018, 8, 16);
  mesh(rail, loop, brass, -.59, -.08, .037);
  mesh(rail, loop, brass, .51, -.08, .037);
  box(rail, .115, .73, .087, .038, wood, -.59, -.52, .077).rotation.z = -.07;
  mesh(rail, new THREE.SphereGeometry(1, 20, 12), wood, -.62, -1.01, .083).scale.set(.165, .255, .059);
  box(rail, .106, .60, .082, .037, wood, .51, -.44, .069).rotation.z = .08;
  box(rail, .31, .37, .09, .058, silicone, .55, -.89, .078).rotation.z = .08;
}

export function buildKitchen(scene: THREE.Scene) {
  scene.background = new THREE.Color("#ead6b9");

  const counterDepth = 34;
  const counterWood = makeWood(false);
  counterWood.wrapT = THREE.RepeatWrapping;
  counterWood.repeat.y = counterDepth / 15;
  const counter = new THREE.MeshStandardMaterial({ color: "#f9e5c8", map: counterWood, roughness: .83 });
  mesh(scene, new THREE.PlaneGeometry(52, counterDepth).rotateX(-Math.PI / 2), counter, 0, 0, counterDepth / 2 - 4, false);
  box(scene, 52, 14.05, .21, .03, standard("#dcc2a0"), 0, 7, -3.75, false);
  const tile = new RoundedBoxGeometry(1.3, .75, .105, 1, .035);
  const tiles = new THREE.InstancedMesh(tile, standard("#fffaf0", .67), 28 * 18);
  const matrix = new THREE.Matrix4();
  const tileColors = ["#faedda", "#f8e7cf", "#f9e9d2", "#fcebd4", "#f9ead7"].map((color) => new THREE.Color(color));
  tiles.receiveShadow = true;
  for (let i = 0; i < tiles.count; i++) {
    const row = Math.floor(i / 28);
    const col = i % 28;
    matrix.makeTranslation((col - 14) * 1.325 + (row % 2) * .66, .39 + row * .772, -3.58);
    tiles.setMatrixAt(i, matrix);
    tiles.setColorAt(i, tileColors[Math.floor(random(i * 22) * tileColors.length)]);
  }
  scene.add(tiles);
  box(scene, 39, .09, .16, .025, standard("#cca575"), 0, .05, -3.48, false);

  const boardWood = makeWood(true);
  const boardMaterial = new THREE.MeshStandardMaterial({ map: boardWood, roughness: .71 });
  const boardGeometry = new RoundedBoxGeometry(BOARD_WIDTH, BOARD_TOP - .035, BOARD_DEPTH, 4, .115);
  const positions = boardGeometry.getAttribute("position");
  const normals = boardGeometry.getAttribute("normal");
  const uv = boardGeometry.getAttribute("uv");
  for (let i = 0; i < positions.count; i++) {
    const u = (positions.getX(i) + BOARD_WIDTH / 2) / BOARD_WIDTH;
    const v = (.5 - positions.getZ(i) / BOARD_DEPTH);
    uv.setXY(i, u, normals.getY(i) > .6 ? v : Math.min(.98, Math.max(.015, v * .90 + .05)));
  }
  const board = new THREE.Group();
  board.position.set(0, (BOARD_TOP + .035) / 2, 0);
  scene.add(board);
  mesh(board, boardGeometry, boardMaterial, 0, 0, 0);

  makeCrockery(scene);
  makeUtensilRail(scene);
  makeCloth(scene);
  makeHerb(scene);
}

function cleaverShape() {
  const shape = new THREE.Shape();
  shape.moveTo(-1.26, .25);
  shape.quadraticCurveTo(-1.17, .045, -.82, .014);
  shape.lineTo(1.09, .014);
  shape.quadraticCurveTo(1.19, .02, 1.2, .11);
  shape.lineTo(1.22, .73);
  shape.quadraticCurveTo(1.21, .80, 1.1, .81);
  shape.lineTo(-1.11, .82);
  shape.quadraticCurveTo(-1.25, .82, -1.26, .70);
  shape.closePath();
  return shape;
}

export function buildCleaver(scene: THREE.Scene) {
  const cleaver = new THREE.Group();
  cleaver.rotation.order = "YXZ";
  scene.add(cleaver);
  const blade = new THREE.ExtrudeGeometry(cleaverShape(), {
    depth: .045, bevelEnabled: true, bevelThickness: .025, bevelSize: .022, bevelSegments: 3, steps: 1, curveSegments: 14,
  });
  blade.translate(0, 0, -.0225);
  const uv = blade.getAttribute("uv");
  const positions = blade.getAttribute("position");
  for (let i = 0; i < positions.count; i++) uv.setXY(i, (positions.getX(i) + 1.29) / 2.58, positions.getY(i) / .85);
  const steel = texture(96, 128, (ctx) => {
    const sheen = ctx.createLinearGradient(5, 10, 62, 128);
    sheen.addColorStop(0, "#c6ccca");
    sheen.addColorStop(.36, "#f1f2eb");
    sheen.addColorStop(.61, "#b9c3c2");
    sheen.addColorStop(.76, "#e2e7e1");
    sheen.addColorStop(1, "#aeb8b5");
    ctx.fillStyle = sheen;
    ctx.fillRect(0, 0, 96, 128);
    for (let i = 0; i < 24; i++) {
      ctx.fillStyle = i % 3 === 0 ? "#ffffff25" : "#83928f19";
      ctx.fillRect(random(i + 1) * 15, i * 5.2, 96, .45);
    }
    ctx.fillStyle = "#fafcf2";
    ctx.fillRect(0, 119, 96, 9);
  });
  const metal = new THREE.MeshStandardMaterial({ map: steel, metalness: .25, roughness: .29 });
  mesh(cleaver, blade, metal, 0, 0, 0);
  box(cleaver, .3, .24, .15, .038, standard("#acac98", .32), 1.27, .62, 0);
  box(cleaver, 1.62, .33, .23, .112, standard("#74452f", .48), 2.16, .63, 0);
  box(cleaver, 1.25, .034, .13, .014, standard("#a56a46", .56), 2.13, .774, 0, false);
  const rivet = standard("#e3c193", .41);
  for (const x of [1.65, 2.12, 2.6]) {
    const pin = mesh(cleaver, new THREE.CylinderGeometry(.052, .052, .256, 18), rivet, x, .63, 0, false);
    pin.rotation.x = Math.PI / 2;
  }
  return cleaver;
}

export function disposeKitchen(scene: THREE.Scene) {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  const textures = new Set<THREE.Texture>();
  scene.traverse((object) => {
    if (object instanceof THREE.InstancedMesh) object.dispose();
    if (!(object instanceof THREE.Mesh)) return;
    geometries.add(object.geometry);
    for (const material of Array.isArray(object.material) ? object.material : [object.material]) {
      materials.add(material);
      if (material.map instanceof THREE.Texture) textures.add(material.map);
    }
  });
  for (const geometry of geometries) geometry.dispose();
  for (const material of materials) material.dispose();
  for (const map of textures) map.dispose();
}

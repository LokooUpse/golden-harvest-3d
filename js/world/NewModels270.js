// PEAK / ULTRA 3D-модели для v2.7.0 (LatheGeometry, изогнутые крылья, вывеска «АМБАР», подкова,
// цветочные ящики, водостоки, флюгер-петушок, пузатые бочки, точёный чайник, банки мёда и 512px текстуры)

import * as THREE from 'three';

function makeMat(color, opts = {}, textures = null) {
  let map = null;
  if (textures && opts.texId && textures[opts.texId]) {
    const baseTex = textures[opts.texId];
    if (opts.uvScale && (opts.uvScale[0] !== 1 || opts.uvScale[1] !== 1)) {
      map = baseTex.clone();
      map.repeat.set(opts.uvScale[0], opts.uvScale[1]);
      map.needsUpdate = true;
    } else {
      map = baseTex;
    }
  }
  const mat = new THREE.MeshStandardMaterial({
    color,
    map,
    roughness: opts.roughness ?? 0.80,
    metalness: opts.metalness ?? 0.06,
    emissive: opts.emissive ?? 0x000000,
    emissiveIntensity: opts.emissiveIntensity ?? 0,
    side: opts.side ?? THREE.FrontSide
  });
  if (opts.texId) mat.userData.texId = opts.texId;
  if (opts.uvScale) mat.userData.uvScale = opts.uvScale;
  return mat;
}

function addBox(parent, w, h, d, x, y, z, mat, rx = 0, ry = 0, rz = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  parent.add(m);
  return m;
}

function addCyl(parent, rt, rb, h, segs, x, y, z, mat, rx = 0, ry = 0, rz = 0) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, segs), mat);
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  parent.add(m);
  return m;
}

function addSphere(parent, r, ws, hs, x, y, z, mat, sx = 1, sy = 1, sz = 1) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, ws, hs), mat);
  m.position.set(x, y, z);
  m.scale.set(sx, sy, sz);
  parent.add(m);
  return m;
}

function addTorus(parent, r, tube, rSegs, tSegs, x, y, z, mat, rx = 0, ry = 0, rz = 0, arc = Math.PI * 2) {
  const m = new THREE.Mesh(new THREE.TorusGeometry(r, tube, rSegs, tSegs, arc), mat);
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  parent.add(m);
  return m;
}

function addLathe(parent, pts, segs, x, y, z, mat, rx = 0, ry = 0, rz = 0) {
  const v2 = pts.map(([r, py]) => new THREE.Vector2(r, py));
  const m = new THREE.Mesh(new THREE.LatheGeometry(v2, segs), mat);
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  parent.add(m);
  return m;
}

/** Пузатая дубовая бочка на LatheGeometry с 3 железными обручами и латунным краником */
function addBarrel(parent, x, y, z, p) {
  const bg = new THREE.Group();
  bg.position.set(x, y, z);
  addLathe(bg, [
    [0.01, 0.0], [0.20, 0.0], [0.23, 0.12], [0.265, 0.36],
    [0.23, 0.60], [0.20, 0.72], [0.18, 0.72], [0.18, 0.69], [0.01, 0.69]
  ], 16, 0, 0, 0, p.wood);
  for (const [hy, hr] of [[0.12, 0.236], [0.36, 0.270], [0.60, 0.236]]) {
    addTorus(bg, hr, 0.016, 6, 16, 0, hy, 0, p.darkMetal, Math.PI / 2, 0, 0);
  }
  addCyl(bg, 0.022, 0.022, 0.11, 8, 0, 0.22, 0.27, p.copper, Math.PI / 2, 0, 0);
  addCyl(bg, 0.014, 0.014, 0.07, 6, 0, 0.26, 0.31, p.copper);
  parent.add(bg);
  return bg;
}

/** Фигурная банка мёда на LatheGeometry с клетчатой крышкой и ленточкой */
function addHoneyJar(parent, x, y, z, p) {
  const jg = new THREE.Group();
  jg.position.set(x, y, z);
  addLathe(jg, [
    [0.01, 0.0], [0.10, 0.0], [0.125, 0.06], [0.125, 0.20], [0.085, 0.25], [0.085, 0.29]
  ], 14, 0, 0, 0, p.gold);
  addLathe(jg, [
    [0.115, 0.26], [0.115, 0.31], [0.09, 0.33], [0.01, 0.33]
  ], 14, 0, 0, 0, p.whiteTrim);
  addTorus(jg, 0.095, 0.015, 6, 14, 0, 0.265, 0, p.machineryRed, Math.PI / 2, 0, 0);
  parent.add(jg);
  return jg;
}

/** Точёный медный чайник на LatheGeometry */
function addKettle(parent, x, y, z, p) {
  const kg = new THREE.Group();
  kg.position.set(x, y, z);
  addLathe(kg, [
    [0.01, 0.0], [0.12, 0.0], [0.145, 0.07], [0.13, 0.16],
    [0.075, 0.21], [0.08, 0.23], [0.01, 0.25]
  ], 14, 0, 0, 0, p.copper);
  addSphere(kg, 0.024, 8, 6, 0, 0.26, 0, p.darkMetal);
  // Носик
  addCyl(kg, 0.016, 0.030, 0.16, 8, 0.14, 0.12, 0, p.copper, 0, 0, -0.78);
  // Дугообразная ручка сверху
  addTorus(kg, 0.115, 0.015, 6, 14, 0, 0.17, 0, p.darkMetal, 0, 0, 0, Math.PI);
  parent.add(kg);
  return kg;
}

function addWheel(parent, radius, width, x, y, z, p) {
  const wg = new THREE.Group();
  wg.position.set(x, y, z);
  addCyl(wg, radius, radius, width, 18, 0, 0, 0, p.rubber, 0, 0, Math.PI / 2);
  const lugs = 12;
  for (let i = 0; i < lugs; i++) {
    const a = (i / lugs) * Math.PI * 2;
    addBox(wg, width * 0.88, 0.048, 0.085, 0, Math.sin(a) * radius, Math.cos(a) * radius, p.rubber, -a, 0, 0);
  }
  addCyl(wg, radius * 0.56, radius * 0.56, width + 0.03, 14, 0, 0, 0, p.yellow, 0, 0, Math.PI / 2);
  addCyl(wg, radius * 0.24, radius * 0.24, width + 0.07, 10, 0, 0, 0, p.darkMetal, 0, 0, Math.PI / 2);
  for (let b = 0; b < 5; b++) {
    const a = (b / 5) * Math.PI * 2;
    const br = radius * 0.38;
    addCyl(wg, 0.025, 0.025, width + 0.06, 6, 0, Math.sin(a) * br, Math.cos(a) * br, p.chrome, 0, 0, Math.PI / 2);
  }
  parent.add(wg);
  return wg;
}

/** Изогнутое полукруглое крыло над колесом */
function addCurvedFender(parent, radius, width, x, y, z, p) {
  const fg = new THREE.Group();
  fg.position.set(x, y, z);
  const segs = 10;
  const startA = -1.05, endA = 1.05;
  const arcLen = ((endA - startA) * radius) / segs + 0.03;
  for (let i = 0; i < segs; i++) {
    const a = startA + ((i + 0.5) / segs) * (endA - startA);
    addBox(fg, width, 0.05, arcLen, 0, Math.cos(a) * radius, Math.sin(a) * radius, p.darkMetal, a, 0, 0);
  }
  // Жёлтая кайма по внешнему краю крыла
  addTorus(fg, radius + 0.02, 0.02, 6, 14, (x >= 0 ? 1 : -1) * width * 0.48, 0, 0, p.yellow, 0, Math.PI / 2, Math.PI * 0.5 + startA, endA - startA);
  parent.add(fg);
  return fg;
}

function getPalette(textures = null) {
  const m = (col, opts) => makeMat(col, opts, textures);
  return {
    barnRed: m(0xffffff, { texId: 'barnRedPlanks', uvScale: [2.2, 1.5] }),
    barnDarkRed: m(0xd4d4d4, { texId: 'barnRedPlanks', uvScale: [1.4, 1.2] }),
    barnSign: m(0xffffff, { texId: 'barnSign', uvScale: [1.0, 1.0] }),
    whiteTrim: m(0xf7f1e3, { texId: 'oakWood', uvScale: [1.0, 1.0] }),
    wood: m(0xd8a066, { texId: 'oakWood', uvScale: [1.4, 1.4] }),
    lightWood: m(0xf2c892, { texId: 'oakWood', uvScale: [1.2, 1.2] }),
    darkWood: m(0x7c4f2b, { texId: 'oakWood', uvScale: [1.5, 1.5] }),
    plankFloor: m(0xc88f54, { texId: 'oakWood', uvScale: [3.2, 3.2] }),
    stone: m(0xebe5d8, { texId: 'stoneFoundation', uvScale: [3.0, 1.0] }),
    stoneLight: m(0xf4efe4, { texId: 'stoneFoundation', uvScale: [1.5, 1.0] }),
    roofShingle: m(0xffffff, { texId: 'roofShingles', uvScale: [3.5, 2.2] }),
    metal: m(0x9caab8, { texId: 'paintedMetal', roughness: 0.42, metalness: 0.42 }),
    chrome: m(0xdce6f0, { roughness: 0.22, metalness: 0.68 }),
    darkMetal: m(0x363d46, { texId: 'paintedMetal', roughness: 0.52, metalness: 0.38 }),
    gutterMetal: m(0x6e7b88, { roughness: 0.45, metalness: 0.45 }),
    rubber: m(0x24272d, { roughness: 0.92 }),
    machineryRed: m(0xe23c2e, { texId: 'paintedMetal', roughness: 0.48, metalness: 0.22 }),
    yellow: m(0xf6be2a, { texId: 'paintedMetal', roughness: 0.42, metalness: 0.22 }),
    hazard: m(0xffffff, { texId: 'hazardStripes', uvScale: [2.0, 1.0] }),
    blue: m(0x3182d6, { texId: 'paintedMetal', roughness: 0.48 }),
    green: m(0x3d9a4c),
    foliage: m(0x3b8c3c),
    flowerRed: m(0xe84855),
    flowerYellow: m(0xffce38),
    copper: m(0xdc7e3e, { roughness: 0.30, metalness: 0.58 }),
    straw: m(0xffffff, { texId: 'strawBale', uvScale: [1.5, 1.2] }),
    sack: m(0xf2e6cc, { texId: 'burlapSack', uvScale: [1.5, 1.5] }),
    rug: m(0xffffff, { texId: 'wovenRug', uvScale: [1.0, 1.0] }),
    mapTex: m(0xffffff, { texId: 'farmMap', uvScale: [1.0, 1.0] }),
    blueprint: m(0xffffff, { texId: 'blueprintTex', uvScale: [1.0, 1.0] }),
    brick: m(0xffffff, { texId: 'brickPallet', uvScale: [1.2, 1.0] }),
    gold: m(0xf9cc44, { roughness: 0.30, metalness: 0.48 }),
    cushion: m(0xc03d34),
    fireGlow: m(0xff8822, { emissive: 0xff6200, emissiveIntensity: 0.98 }),
    lampGlow: (() => {
      const mat = m(0xffec9e, { emissive: 0xffcd48, emissiveIntensity: 0.88 });
      mat.userData = { ...(mat.userData || {}), isBarnLampGlow: true, noColorBatch: true };
      return mat;
    })(),
    glass: (() => {
      const mat = m(0xffffff, { texId: 'windowGlass', roughness: 0.18, emissive: 0xffa838, emissiveIntensity: 0.0 });
      mat.userData = { ...(mat.userData || {}), isBarnWindowGlass: true, noColorBatch: true };
      return mat;
    })()
  };
}

/** 1. Верстак механика (Peak) */
export function buildWorkbench(textures = null) {
  const p = getPalette(textures);
  const g = new THREE.Group();

  addBox(g, 2.74, 0.14, 1.14, 0, 0.94, 0, p.lightWood);
  addBox(g, 2.76, 0.15, 0.05, 0, 0.94, 0.56, p.darkMetal);
  addBox(g, 2.48, 0.08, 0.94, 0, 0.24, 0, p.wood);
  for (const lx of [-1.24, 1.24]) {
    for (const lz of [-0.46, 0.46]) {
      addBox(g, 0.14, 0.90, 0.14, lx, 0.45, lz, p.darkWood);
    }
    addBox(g, 0.08, 0.08, 0.92, lx, 0.24, 0, p.darkWood);
  }

  // Тумба с 3 ящиками и хромированными ручками
  addBox(g, 0.88, 0.62, 0.90, 0.72, 0.57, 0, p.wood);
  for (let d = 0; d < 3; d++) {
    const dy = 0.38 + d * 0.19;
    addBox(g, 0.80, 0.15, 0.04, 0.72, dy, 0.46, p.lightWood);
    addBox(g, 0.24, 0.03, 0.06, 0.72, dy, 0.49, p.chrome);
  }

  // Задняя стенка + верхняя полка
  addBox(g, 2.68, 1.14, 0.08, 0, 1.54, -0.50, p.wood);
  addBox(g, 2.78, 0.08, 0.26, 0, 2.13, -0.44, p.darkWood);
  for (const sx of [-1.32, 1.32]) addBox(g, 0.08, 1.18, 0.12, sx, 1.55, -0.50, p.darkWood);

  // Инструменты на стенде
  for (let i = 0; i < 4; i++) {
    const wx = -1.04 + i * 0.22;
    const wh = 0.44 - i * 0.05;
    addBox(g, 0.05, wh, 0.025, wx, 1.56, -0.44, p.chrome);
    addTorus(g, 0.05, 0.018, 6, 10, wx, 1.56 + wh * 0.5, -0.44, p.chrome);
    addTorus(g, 0.04, 0.016, 6, 10, wx, 1.56 - wh * 0.5, -0.44, p.chrome);
  }
  for (const [ox, omat] of [[-0.08, p.machineryRed], [0.06, p.blue]]) {
    addCyl(g, 0.03, 0.026, 0.16, 8, ox, 1.72, -0.44, omat);
    addCyl(g, 0.012, 0.012, 0.24, 6, ox, 1.52, -0.44, p.chrome);
  }
  addBox(g, 0.05, 0.42, 0.04, 0.30, 1.52, -0.44, p.lightWood);
  addBox(g, 0.24, 0.10, 0.09, 0.30, 1.73, -0.44, p.darkMetal);
  addBox(g, 0.62, 0.14, 0.02, 0.78, 1.48, -0.44, p.metal, 0, 0, -0.06);
  addBox(g, 0.16, 0.18, 0.04, 0.46, 1.50, -0.43, p.yellow);

  // Тиски + Наковальня с рогом + Медная маслёнка (Lathe)
  addBox(g, 0.32, 0.10, 0.34, -0.96, 1.06, 0.28, p.blue);
  addBox(g, 0.28, 0.16, 0.10, -0.96, 1.17, 0.18, p.blue);
  addBox(g, 0.28, 0.16, 0.10, -0.96, 1.17, 0.38, p.blue);
  addBox(g, 0.28, 0.05, 0.04, -0.96, 1.24, 0.22, p.chrome);
  addBox(g, 0.28, 0.05, 0.04, -0.96, 1.24, 0.34, p.chrome);
  addCyl(g, 0.03, 0.03, 0.34, 8, -0.96, 1.12, 0.48, p.chrome, Math.PI / 2, 0, 0);
  addCyl(g, 0.018, 0.018, 0.32, 8, -0.96, 1.12, 0.56, p.chrome, 0, 0, Math.PI / 2);

  addBox(g, 0.30, 0.08, 0.18, -0.28, 1.05, 0.14, p.darkMetal);
  addBox(g, 0.18, 0.12, 0.12, -0.28, 1.14, 0.14, p.darkMetal);
  addBox(g, 0.36, 0.09, 0.16, -0.24, 1.23, 0.14, p.metal);
  addCyl(g, 0.02, 0.075, 0.18, 10, -0.02, 1.23, 0.14, p.metal, 0, 0, -Math.PI / 2);

  addLathe(g, [[0.01, 0], [0.095, 0], [0.09, 0.06], [0.04, 0.14], [0.012, 0.28]], 12, 0.24, 1.01, 0.26, p.copper);

  // Ящик для инструментов с защёлками
  addBox(g, 0.84, 0.38, 0.46, -0.58, 0.47, 0.04, p.machineryRed);
  addBox(g, 0.87, 0.08, 0.48, -0.58, 0.68, 0.04, p.barnDarkRed);
  addBox(g, 0.28, 0.035, 0.04, -0.58, 0.76, 0.04, p.chrome);
  for (const cx of [-0.82, -0.34]) addBox(g, 0.06, 0.09, 0.03, cx, 0.64, 0.28, p.chrome);

  // Банки краски + лампа механика с конусным абажуром (Lathe)
  const paintCols = [p.machineryRed, p.yellow, p.blue, p.green];
  for (let i = 0; i < 3; i++) {
    const px = 0.44 + i * 0.28;
    addCyl(g, 0.11, 0.11, 0.25, 14, px, 1.13, -0.14, paintCols[i]);
    addCyl(g, 0.115, 0.115, 0.03, 14, px, 1.26, -0.14, p.chrome);
  }
  addCyl(g, 0.12, 0.12, 0.24, 14, -0.65, 2.29, -0.44, paintCols[3]);

  addBox(g, 0.10, 0.08, 0.10, 1.05, 2.19, -0.44, p.darkMetal);
  addBox(g, 0.05, 0.34, 0.05, 1.05, 2.35, -0.34, p.darkMetal, 0.45, 0, 0);
  addBox(g, 0.05, 0.05, 0.46, 1.05, 2.45, -0.06, p.darkMetal, 0.18, 0, 0);
  addLathe(g, [[0.06, 0.20], [0.14, 0.15], [0.24, 0.0]], 14, 1.05, 2.20, 0.14, p.yellow);
  addSphere(g, 0.10, 10, 8, 1.05, 2.20, 0.14, p.lampGlow);

  return g;
}

/** 2. Стеллаж склада (Peak: пузатые Lathe-бочки, фигурные Lathe-банки мёда, мешки, корзина) */
export function buildStorageRack(textures = null) {
  const p = getPalette(textures);
  const g = new THREE.Group();

  for (const lx of [-1.32, 0, 1.32]) {
    for (const lz of [-0.46, 0.46]) addBox(g, 0.12, 2.38, 0.12, lx, 1.19, lz, p.darkWood);
  }
  addBox(g, 0.07, 2.55, 0.05, -0.66, 1.18, -0.46, p.darkWood, 0, 0, 0.52);
  addBox(g, 0.07, 2.55, 0.05, 0.66, 1.18, -0.46, p.darkWood, 0, 0, -0.52);

  for (const py of [0.18, 1.00, 1.80]) {
    addBox(g, 2.78, 0.08, 1.00, 0, py, 0, p.wood);
    addBox(g, 2.78, 0.09, 0.04, 0, py + 0.03, 0.49, p.darkWood);
  }
  addBox(g, 2.80, 0.10, 0.12, 0, 2.34, -0.46, p.darkWood);

  // Две пузатые бочки на LatheGeometry
  addBarrel(g, -0.90, 0.22, 0, p);
  addBarrel(g, -0.32, 0.22, 0, p);

  // Реечный ящик
  addBox(g, 0.86, 0.56, 0.68, 0.66, 0.50, 0.02, p.lightWood);
  for (const cx of [0.26, 1.06]) addBox(g, 0.07, 0.58, 0.71, cx, 0.50, 0.02, p.darkWood);
  addBox(g, 0.88, 0.08, 0.72, 0.66, 0.76, 0.02, p.darkWood);
  addBox(g, 0.88, 0.06, 0.04, 0.66, 0.50, 0.36, p.darkWood, 0, 0, 0.42);

  // Мешки из мешковины
  for (const [sx, sz, rot] of [[-0.95, -0.04, 0.12], [-0.46, 0.06, -0.15], [0.26, -0.05, 0.08]]) {
    const sk = new THREE.Group();
    sk.position.set(sx, 1.04, sz);
    sk.rotation.y = rot;
    addSphere(sk, 0.24, 12, 10, 0, 0.26, 0, p.sack, 0.94, 1.18, 0.86);
    addCyl(sk, 0.11, 0.06, 0.14, 10, 0, 0.56, 0, p.sack);
    addTorus(sk, 0.075, 0.02, 6, 12, 0, 0.50, 0, p.barnDarkRed, Math.PI / 2, 0, 0);
    g.add(sk);
  }
  // Корзина с яблоками на LatheGeometry
  addLathe(g, [[0.01, 0], [0.18, 0], [0.24, 0.14], [0.28, 0.30], [0.25, 0.30], [0.20, 0.10]], 14, 0.86, 1.04, 0.04, p.lightWood);
  addTorus(g, 0.275, 0.026, 6, 14, 0.86, 1.34, 0.04, p.darkWood, Math.PI / 2, 0, 0);
  for (const [ax, az] of [[-0.08, -0.06], [0.09, -0.05], [0, 0.08], [-0.07, 0.07], [0.08, 0.06]]) {
    addSphere(g, 0.08, 8, 6, 0.86 + ax, 1.38, 0.04 + az, p.machineryRed);
  }

  // Тюк сена + 3 фигурные банки мёда на LatheGeometry + фонарь
  addBox(g, 0.95, 0.44, 0.58, -0.68, 2.06, 0, p.straw);
  for (const tx of [-0.92, -0.44]) addBox(g, 0.04, 0.46, 0.60, tx, 2.06, 0, p.darkWood);
  for (let i = 0; i < 3; i++) addHoneyJar(g, 0.24 + i * 0.30, 1.84, 0.04, p);

  addCyl(g, 0.10, 0.12, 0.08, 12, 1.12, 1.88, 0.12, p.copper);
  addCyl(g, 0.07, 0.08, 0.18, 12, 1.12, 2.01, 0.12, p.lampGlow);
  addCyl(g, 0.04, 0.12, 0.08, 12, 1.12, 2.14, 0.12, p.darkMetal);

  return g;
}

/** 3. Уютный уголок фермера (Peak: точёный чайник, узорный ковёр, печка, стол с картой, резная лавка) */
export function buildCozyCorner(textures = null) {
  const p = getPalette(textures);
  const g = new THREE.Group();

  addBox(g, 2.95, 0.03, 2.25, 0.12, 0.015, 0.14, p.rug);
  for (let fr = 0; fr < 11; fr++) {
    const fz = -0.92 + fr * 0.21;
    addBox(g, 0.12, 0.016, 0.04, -1.40, 0.01, fz, p.whiteTrim);
    addBox(g, 0.12, 0.016, 0.04, 1.64, 0.01, fz, p.whiteTrim);
  }

  const sx = -0.88, sz = -0.45;
  addBox(g, 0.88, 0.10, 0.88, sx, 0.05, sz, p.stone);
  for (const nx of [-0.22, 0.22]) {
    for (const nz of [-0.22, 0.22]) addCyl(g, 0.04, 0.03, 0.16, 8, sx + nx, 0.18, sz + nz, p.darkMetal);
  }
  addCyl(g, 0.34, 0.36, 0.86, 16, sx, 0.68, sz, p.darkMetal);
  addCyl(g, 0.39, 0.38, 0.07, 16, sx, 1.13, sz, p.metal);
  addTorus(g, 0.35, 0.025, 6, 16, sx, 0.30, sz, p.metal, Math.PI / 2, 0, 0);
  addBox(g, 0.34, 0.30, 0.07, sx, 0.64, sz + 0.33, p.metal);
  addBox(g, 0.24, 0.20, 0.08, sx, 0.64, sz + 0.34, p.fireGlow);
  for (const gx of [-0.06, 0, 0.06]) addBox(g, 0.02, 0.22, 0.09, sx + gx, 0.64, sz + 0.35, p.darkMetal);

  // Точёный медный чайник на буржуйке!
  addKettle(g, sx + 0.08, 1.16, sz + 0.06, p);

  // Дымоход с коленом и заслонкой
  addCyl(g, 0.09, 0.09, 1.65, 12, sx - 0.12, 1.98, sz - 0.10, p.darkMetal);
  addTorus(g, 0.10, 0.022, 6, 12, sx - 0.12, 1.56, sz - 0.10, p.metal, Math.PI / 2, 0, 0);

  // Дровница с поленьями
  addBox(g, 0.42, 0.04, 0.42, sx - 0.62, 0.06, sz + 0.08, p.darkMetal);
  for (const dz of [-0.18, 0.18]) {
    addBox(g, 0.04, 0.38, 0.04, sx - 0.82, 0.24, sz + 0.08 + dz, p.darkMetal);
    addBox(g, 0.04, 0.38, 0.04, sx - 0.42, 0.24, sz + 0.08 + dz, p.darkMetal);
  }
  for (let row = 0; row < 2; row++) {
    for (let i = 0; i < 3 - row; i++) {
      addCyl(g, 0.065, 0.065, 0.44, 8, sx - 0.72 + i * 0.13 + row * 0.06, 0.14 + row * 0.11, sz + 0.08, p.wood, Math.PI / 2, 0, 0);
    }
  }

  // Дубовый стол + карта фермы + кружка + керосиновая лампа
  const tx = 0.58, tz = -0.15;
  addBox(g, 1.48, 0.10, 0.94, tx, 0.78, tz, p.lightWood);
  addBox(g, 1.24, 0.07, 0.08, tx, 0.26, tz, p.darkWood);
  for (const lx of [-0.62, 0.62]) {
    for (const lz of [-0.37, 0.37]) addBox(g, 0.10, 0.76, 0.10, tx + lx, 0.38, tz + lz, p.darkWood);
    addBox(g, 0.08, 0.07, 0.74, tx + lx, 0.26, tz, p.darkWood);
  }
  addBox(g, 0.86, 0.02, 0.60, tx - 0.14, 0.84, tz, p.mapTex, 0, 0.07, 0);
  addCyl(g, 0.065, 0.055, 0.14, 12, tx + 0.46, 0.90, tz + 0.20, p.machineryRed);
  addTorus(g, 0.045, 0.014, 6, 10, tx + 0.53, 0.90, tz + 0.20, p.machineryRed);
  addCyl(g, 0.09, 0.11, 0.07, 12, tx + 0.48, 0.87, tz - 0.20, p.copper);
  addCyl(g, 0.065, 0.075, 0.18, 12, tx + 0.48, 0.99, tz - 0.20, p.lampGlow);
  addCyl(g, 0.04, 0.11, 0.08, 12, tx + 0.48, 1.12, tz - 0.20, p.darkMetal);

  // Резная лавка со спинкой, балясинами и мягкой подушкой
  const bz = tz + 0.82;
  addBox(g, 1.32, 0.09, 0.42, tx, 0.45, bz, p.wood);
  addBox(g, 1.18, 0.075, 0.34, tx, 0.525, bz, p.cushion);
  for (const lx of [-0.52, 0.52]) {
    addBox(g, 0.10, 0.44, 0.38, tx + lx, 0.22, bz, p.darkWood);
    addBox(g, 0.09, 0.54, 0.08, tx + lx, 0.73, bz + 0.18, p.darkWood, 0.12, 0, 0);
  }
  for (const bx of [-0.30, -0.10, 0.10, 0.30]) {
    addBox(g, 0.05, 0.36, 0.05, tx + bx, 0.70, bz + 0.18, p.wood, 0.12, 0, 0);
  }
  addBox(g, 1.24, 0.16, 0.07, tx, 0.90, bz + 0.21, p.lightWood, 0.12, 0, 0);

  return g;
}

/** 4. Культиватор-борона (Peak) */
export function buildCultivatorAttachment(textures = null) {
  const p = getPalette(textures);
  const g = new THREE.Group();

  addBox(g, 3.05, 0.16, 0.18, 0, 0.68, 0.42, p.machineryRed);
  addBox(g, 3.05, 0.14, 0.16, 0, 0.68, -0.26, p.machineryRed);
  for (const rx of [-1.42, -0.55, 0.55, 1.42]) addBox(g, 0.14, 0.14, 0.86, rx, 0.68, 0.08, p.barnDarkRed);
  for (const hx of [-1.54, 1.54]) addBox(g, 0.06, 0.24, 0.72, hx, 0.74, 0.08, p.hazard);

  addBox(g, 0.11, 0.76, 0.11, -0.34, 1.00, 0.46, p.darkMetal, 0, 0, -0.36);
  addBox(g, 0.11, 0.76, 0.11, 0.34, 1.00, 0.46, p.darkMetal, 0, 0, 0.36);
  addCyl(g, 0.09, 0.09, 0.18, 12, 0, 1.34, 0.46, p.yellow, 0, 0, Math.PI / 2);
  for (const side of [-1, 1]) {
    addCyl(g, 0.055, 0.055, 0.65, 10, side * 0.56, 1.02, 0.32, p.darkMetal, 0, 0, side * 1.12);
    addCyl(g, 0.028, 0.028, 0.55, 10, side * 0.96, 0.82, 0.32, p.chrome, 0, 0, side * 1.12);
    addBox(g, 0.10, 0.14, 0.38, side * 0.55, 0.64, 0.64, p.darkMetal);
    addCyl(g, 0.04, 0.04, 0.24, 8, side * 0.55, 0.64, 0.78, p.yellow, 0, 0, Math.PI / 2);
  }

  for (const wx of [-1.22, 1.22]) {
    addBox(g, 0.09, 0.44, 0.09, wx, 0.46, 0.54, p.darkMetal);
    addWheel(g, 0.24, 0.14, wx, 0.24, 0.54, p);
  }

  const addTine = (tx, tz) => {
    addBox(g, 0.09, 0.16, 0.14, tx, 0.62, tz, p.yellow);
    addBox(g, 0.06, 0.28, 0.08, tx, 0.44, tz - 0.04, p.darkMetal, -0.35, 0, 0);
    addBox(g, 0.06, 0.30, 0.08, tx, 0.24, tz + 0.04, p.darkMetal, 0.42, 0, 0);
    addBox(g, 0.22, 0.05, 0.20, tx, 0.11, tz + 0.12, p.chrome, 0.18, 0, 0);
  };
  for (let i = 0; i < 7; i++) addTine(-1.26 + i * 0.42, 0.38);
  for (let i = 0; i < 6; i++) addTine(-1.05 + i * 0.42, -0.26);

  for (const sx of [-1.42, 1.42]) {
    addBox(g, 0.09, 0.10, 0.76, sx, 0.52, -0.62, p.barnDarkRed, 0.36, 0, 0);
    addCyl(g, 0.04, 0.04, 0.26, 8, sx, 0.64, -0.45, p.yellow, 0.4, 0, 0);
  }
  addCyl(g, 0.06, 0.06, 2.94, 12, 0, 0.34, -0.94, p.darkMetal, 0, 0, Math.PI / 2);
  for (const dx of [-1.36, -0.45, 0.45, 1.36]) addCyl(g, 0.30, 0.30, 0.05, 14, dx, 0.34, -0.94, p.yellow, 0, 0, Math.PI / 2);
  for (let k = 0; k < 10; k++) {
    const a = (k / 10) * Math.PI * 2;
    addBox(g, 2.84, 0.04, 0.04, 0, 0.34 + Math.sin(a) * 0.28, -0.94 + Math.cos(a) * 0.28, p.chrome);
  }

  return g;
}

/** 5. Пресс-подборщик (Peak: настоящие изогнутые крылья над колёсами, кардан ВОМ, протектор) */
export function buildBalerAttachment(textures = null) {
  const p = getPalette(textures);
  const g = new THREE.Group();

  addBox(g, 0.16, 0.14, 1.35, 0, 0.54, 1.62, p.darkMetal);
  addCyl(g, 0.09, 0.09, 0.12, 10, 0, 0.54, 2.30, p.yellow);
  addCyl(g, 0.065, 0.065, 1.15, 10, 0, 0.76, 1.56, p.yellow, Math.PI / 2, 0, 0);
  addCyl(g, 0.09, 0.09, 0.14, 10, 0, 0.76, 2.12, p.darkMetal, Math.PI / 2, 0, 0);
  addCyl(g, 0.09, 0.09, 0.14, 10, 0, 0.76, 1.00, p.darkMetal, Math.PI / 2, 0, 0);

  addBox(g, 1.72, 0.22, 2.15, 0, 0.54, -0.05, p.darkMetal);
  addBox(g, 1.76, 0.88, 1.85, 0, 1.04, -0.10, p.machineryRed);
  addCyl(g, 0.82, 0.82, 1.78, 18, 0, 1.46, -0.15, p.machineryRed, 0, 0, Math.PI / 2);
  addBox(g, 1.84, 0.16, 1.35, 0, 1.98, -0.15, p.yellow);
  addBox(g, 1.82, 0.22, 0.96, 0, 1.20, -0.10, p.whiteTrim);
  addBox(g, 1.45, 0.16, 0.06, 0, 1.68, -1.04, p.hazard);

  // Подборщик с зубьями
  addCyl(g, 0.26, 0.26, 1.66, 14, 0, 0.34, 1.08, p.metal, 0, 0, Math.PI / 2);
  for (const sx of [-0.88, 0.88]) addBox(g, 0.08, 0.52, 0.62, sx, 0.48, 1.02, p.yellow);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    addBox(g, 1.56, 0.035, 0.035, 0, 0.34 + Math.sin(a) * 0.27, 1.08 + Math.cos(a) * 0.27, p.chrome);
  }

  // Маховик с ободом
  addCyl(g, 0.38, 0.38, 0.12, 16, 0.94, 1.08, 0.42, p.darkMetal, 0, 0, Math.PI / 2);
  addTorus(g, 0.35, 0.04, 8, 16, 0.98, 1.08, 0.42, p.yellow, 0, Math.PI / 2, 0);
  addCyl(g, 0.12, 0.12, 0.18, 10, 0.96, 1.08, 0.42, p.chrome, 0, 0, Math.PI / 2);

  // Колёса с протектором + НАСТОЯЩИЕ ИЗОГНУТЫЕ КРЫЛЬЯ!
  for (const wx of [-1.06, 1.06]) {
    addWheel(g, 0.50, 0.28, wx, 0.50, -0.18, p);
    addCurvedFender(g, 0.58, 0.36, wx, 0.50, -0.18, p);
  }

  // Задний роликовый жёлоб и золотой тюк сена
  addBox(g, 1.24, 0.10, 1.02, 0, 0.62, -1.42, p.darkMetal, 0.15, 0, 0);
  for (let r = 0; r < 3; r++) addCyl(g, 0.05, 0.05, 1.16, 8, 0, 0.66 - r * 0.04, -1.16 - r * 0.28, p.chrome, 0, 0, Math.PI / 2);
  addBox(g, 1.02, 0.64, 0.82, 0, 1.02, -1.28, p.straw, 0.12, 0, 0);
  for (const bx of [-0.28, 0.28]) addBox(g, 0.045, 0.66, 0.84, bx, 1.02, -1.28, p.darkWood, 0.12, 0, 0);

  return g;
}

/** 6. Стройматериалы (Peak) */
export function buildConstructionMaterials(textures = null) {
  const p = getPalette(textures);
  const g = new THREE.Group();

  for (let row = 0; row < 3; row++) {
    const cnt = 3 - row;
    for (let i = 0; i < cnt; i++) {
      const ox = -0.88 + (i - (cnt - 1) * 0.5) * 0.26;
      const oy = 0.13 + row * 0.22;
      addCyl(g, 0.125, 0.125, 1.65, 12, ox, oy, 0, p.darkWood, Math.PI / 2, 0, 0);
      addCyl(g, 0.105, 0.105, 1.67, 10, ox, oy, 0, p.lightWood, Math.PI / 2, 0, 0);
    }
  }
  for (const bz of [-0.42, 0.42]) addBox(g, 0.84, 0.04, 0.06, -0.88, 0.03, bz, p.yellow);

  addBox(g, 1.12, 0.06, 1.02, 0.66, 0.11, 0.02, p.lightWood);
  for (const pz of [-0.42, 0, 0.42]) addBox(g, 1.08, 0.08, 0.10, 0.66, 0.04, 0.02 + pz, p.darkWood);
  addBox(g, 0.96, 0.54, 0.86, 0.66, 0.41, 0.02, p.brick);
  for (const sx of [0.36, 0.96]) addBox(g, 0.04, 0.56, 0.88, sx, 0.41, 0.02, p.darkMetal);

  addBox(g, 0.68, 0.40, 0.48, -0.02, 0.20, 0.92, p.wood);
  addBox(g, 0.72, 0.06, 0.52, -0.02, 0.41, 0.92, p.darkWood);
  addBox(g, 0.52, 0.02, 0.36, -0.04, 0.45, 0.92, p.blueprint, 0, 0.14, 0);
  addBox(g, 0.04, 0.04, 0.32, 0.24, 0.46, 0.92, p.lightWood, 0, -0.35, 0);
  addBox(g, 0.16, 0.07, 0.07, 0.29, 0.47, 0.78, p.darkMetal, 0, -0.35, 0);

  return g;
}

/** 7. Амбар PEAK: вывеска «АМБАР», подкова, цветочные ящики, водостоки, флюгер-петушок, кованые фонари */
export function buildBarn(stage = 4, { cutaway = false, textures = null, modules = null, hideDefaultVane = false } = {}) {
  const p = getPalette(textures);
  const hasMod = (id) => !Array.isArray(modules) || modules.includes(id);
  const g = new THREE.Group();

  const W = 12.2;
  const D = 10.2;
  const H = 4.6;

  addBox(g, W + 0.65, 0.36, D + 0.65, 0, 0.18, 0, p.stone);
  addBox(g, W - 0.1, 0.08, D - 0.1, 0, 0.38, 0, p.plankFloor);
  addBox(g, 4.8, 0.18, 1.5, 0, 0.15, D * 0.5 + 0.75, p.stoneLight, 0.16, 0, 0);
  for (const bx of [-2.45, 2.45]) addBox(g, 0.24, 0.28, 1.48, bx, 0.22, D * 0.5 + 0.74, p.stone);

  const colPositions = [
    [-W/2 + 0.2, -D/2 + 0.2], [0, -D/2 + 0.2], [W/2 - 0.2, -D/2 + 0.2],
    [-W/2 + 0.2, 0], [W/2 - 0.2, 0],
    [-W/2 + 0.2, D/2 - 0.2], [-2.25, D/2 - 0.2], [2.25, D/2 - 0.2], [W/2 - 0.2, D/2 - 0.2]
  ];
  for (const [cx, cz] of colPositions) addBox(g, 0.34, H, 0.34, cx, 0.36 + H * 0.5, cz, p.darkWood);
  addBox(g, W, 0.32, 0.32, 0, 0.36 + H, -D/2 + 0.2, p.darkWood);
  addBox(g, W, 0.32, 0.32, 0, 0.36 + H, D/2 - 0.2, p.darkWood);
  addBox(g, 0.32, 0.32, D, -W/2 + 0.2, 0.36 + H, 0, p.darkWood);
  addBox(g, 0.32, 0.32, D, W/2 - 0.2, 0.36 + H, 0, p.darkWood);

  if (stage === 1) {
    for (const rz of [-D/2 + 0.4, -1.7, 1.7, D/2 - 0.4]) {
      addBox(g, 3.1, 0.22, 0.22, -4.9, H + 1.55, rz, p.wood, 0, 0, 0.88);
      addBox(g, 3.1, 0.22, 0.22, 4.9, H + 1.55, rz, p.wood, 0, 0, -0.88);
      addBox(g, 4.2, 0.22, 0.22, -1.9, H + 3.25, rz, p.wood, 0, 0, 0.34);
      addBox(g, 4.2, 0.22, 0.22, 1.9, H + 3.25, rz, p.wood, 0, 0, -0.34);
    }
    for (const lz of [-2.4, 2.4]) addBox(g, 0.14, 4.8, 0.14, W/2 + 1.15, 2.4, lz, p.lightWood);
    addBox(g, 1.05, 0.10, 5.2, W/2 + 0.72, 2.55, 0, p.lightWood);
    addBox(g, 0.08, 0.08, 5.2, W/2 + 1.15, 3.45, 0, p.lightWood);
    const mats = buildConstructionMaterials(textures);
    mats.position.set(2.4, 0.42, 1.6);
    g.add(mats);
    return g;
  }

  // Детальное окно с переплётом + цветочный ящик с зеленью и цветами!
  const addDetailedWindow = (x, y, z, rotY = 0, withFlowers = true) => {
    const wg = new THREE.Group();
    wg.position.set(x, y, z);
    wg.rotation.y = rotY;
    addBox(wg, 0.30, 1.38, 1.38, 0, 0, 0, p.whiteTrim);
    addBox(wg, 0.34, 1.12, 1.12, 0, 0, 0, p.glass);
    addBox(wg, 0.36, 1.16, 0.09, 0, 0, 0, p.whiteTrim);
    addBox(wg, 0.36, 0.09, 1.16, 0, 0, 0, p.whiteTrim);
    addBox(wg, 0.46, 0.12, 1.52, -0.06, -0.70, 0, p.whiteTrim);
    addBox(wg, 0.42, 0.12, 1.50, -0.05, 0.72, 0, p.whiteTrim);
    if (withFlowers) {
      // Деревянный цветочный ящик под подоконником (наружу в -X локальной оси)
      addBox(wg, 0.34, 0.28, 1.32, -0.26, -0.88, 0, p.darkWood);
      for (let f = 0; f < 5; f++) {
        const fz = -0.46 + f * 0.23;
        addSphere(wg, 0.13, 8, 6, -0.28, -0.68, fz, p.foliage, 0.9, 0.85, 1.0);
        addSphere(wg, 0.075, 8, 6, -0.32, -0.58 + (f % 2) * 0.05, fz, f % 2 === 0 ? p.flowerYellow : p.flowerRed);
      }
    }
    g.add(wg);
  };

  addBox(g, W - 0.2, H, 0.28, 0, 0.36 + H * 0.5, -D/2 + 0.15, p.barnRed);
  addDetailedWindow(0, 2.7, -D/2 + 0.15, Math.PI / 2, true);

  addBox(g, 0.28, H, D - 0.2, -W/2 + 0.15, 0.36 + H * 0.5, 0, p.barnRed);
  addDetailedWindow(-W/2 + 0.15, 2.65, -2.3, 0, true);
  addDetailedWindow(-W/2 + 0.15, 2.65, 2.3, 0, true);

  if (!cutaway) {
    addBox(g, 0.28, H, D - 0.2, W/2 - 0.15, 0.36 + H * 0.5, 0, p.barnRed);
    addDetailedWindow(W/2 - 0.15, 2.65, -2.3, Math.PI, true);
    addDetailedWindow(W/2 - 0.15, 2.65, 2.3, Math.PI, true);

    addBox(g, 3.85, H, 0.28, -4.1, 0.36 + H * 0.5, D/2 - 0.15, p.barnRed);
    addBox(g, 3.85, H, 0.28, 4.1, 0.36 + H * 0.5, D/2 - 0.15, p.barnRed);
    addBox(g, 4.6, 0.96, 0.28, 0, 4.48, D/2 - 0.15, p.barnRed);
    addBox(g, 4.9, 0.20, 0.38, 0, 4.02, D/2 - 0.10, p.whiteTrim);

    // Резная деревянная вывеска «АМБАР» + Золотая подкова на удачу над воротами!
    addBox(g, 2.85, 0.72, 0.14, 0, 4.42, D/2 + 0.04, p.darkWood);
    addBox(g, 2.66, 0.58, 0.16, 0, 4.42, D/2 + 0.05, p.barnSign);
    // Золотая подкова над воротами (на 2-м этапе; на 4-м под балконом!)
    addTorus(g, 0.24, 0.055, 8, 14, 0, 3.74, D/2 + 0.06, p.gold, 0, 0, -Math.PI * 0.22, Math.PI * 1.44);

    // Два кованых уличных фонаря с дуговым кронштейном по бокам ворот
    for (const lx of [-2.88, 2.88]) {
      addBox(g, 0.12, 0.36, 0.08, lx, 3.65, D/2 + 0.02, p.darkMetal);
      addTorus(g, 0.18, 0.03, 6, 12, lx, 3.66, D/2 + 0.16, p.darkMetal, 0, Math.PI / 2, 0, Math.PI);
      addLathe(g, [[0.04, 0.24], [0.22, 0.14], [0.16, 0.0]], 12, lx, 3.42, D/2 + 0.34, p.darkMetal);
      addSphere(g, 0.12, 10, 8, lx, 3.38, D/2 + 0.34, p.lampGlow);
    }

    // Распашные двойные ворота с коваными петлями
    for (const side of [-1, 1]) {
      const door = new THREE.Group();
      door.position.set(side * 2.18, 0.36, D/2 - 0.04);
      door.rotation.y = side * 2.08;
      const dx = side * -1.04;
      addBox(door, 2.08, 3.62, 0.16, dx, 1.81, 0, p.barnDarkRed);
      addBox(door, 2.12, 0.15, 0.20, dx, 0.12, 0, p.whiteTrim);
      addBox(door, 2.12, 0.15, 0.20, dx, 3.50, 0, p.whiteTrim);
      addBox(door, 0.15, 3.60, 0.20, dx - 0.96, 1.81, 0, p.whiteTrim);
      addBox(door, 0.15, 3.60, 0.20, dx + 0.96, 1.81, 0, p.whiteTrim);
      addBox(door, 0.14, 3.85, 0.21, dx, 1.81, 0, p.whiteTrim, 0, 0, 0.48);
      addBox(door, 0.14, 3.85, 0.21, dx, 1.81, 0, p.whiteTrim, 0, 0, -0.48);
      for (const hy of [0.65, 2.95]) addBox(door, 0.58, 0.10, 0.24, side * -0.32, hy, 0, p.darkMetal);
      addBox(door, 0.08, 0.32, 0.28, side * -1.82, 1.75, 0, p.darkMetal);
      g.add(door);
    }

    // Водосточные желоба вдоль свесов и вертикальные трубы по 4 углам!
    for (const gx of [-W/2 - 0.32, W/2 + 0.32]) {
      addCyl(g, 0.10, 0.10, D + 1.25, 8, gx, H + 0.22, 0, p.gutterMetal, Math.PI / 2, 0, 0);
      for (const gz of [-D/2 - 0.08, D/2 + 0.08]) {
        addCyl(g, 0.075, 0.075, H + 0.1, 8, gx * 0.985, H * 0.5 + 0.25, gz, p.gutterMetal);
        // Сливное колено у земли
        addCyl(g, 0.075, 0.075, 0.34, 8, gx * 1.01, 0.32, gz, p.gutterMetal, 0, 0, gx > 0 ? -0.65 : 0.65);
      }
    }
  }

  for (const ux of [-W/2 + 0.1, W/2 - 0.1]) {
    for (const uz of [-D/2 + 0.1, D/2 - 0.1]) {
      if (cutaway && (ux > 0 || uz > 0)) continue;
      addBox(g, 0.36, H + 0.12, 0.36, ux, 0.36 + H * 0.5, uz, p.whiteTrim);
    }
  }

  if (!cutaway) {
    const gableShape = new THREE.Shape();
    gableShape.moveTo(-W/2 + 0.12, 0);
    gableShape.lineTo(W/2 - 0.12, 0);
    gableShape.lineTo(3.85, 2.55);
    gableShape.lineTo(0, 3.85);
    gableShape.lineTo(-3.85, 2.55);
    gableShape.closePath();
    const gableGeo = new THREE.ExtrudeGeometry(gableShape, { depth: 0.28, bevelEnabled: false });
    for (const fz of [-D/2 + 0.02, D/2 - 0.30]) {
      const gm = new THREE.Mesh(gableGeo, p.barnRed);
      gm.position.set(0, 0.36 + H - 0.04, fz);
      g.add(gm);
    }

    addBox(g, 3.65, 0.26, D + 1.25, -5.05, H + 1.56, 0, p.roofShingle, 0, 0, 0.86);
    addBox(g, 3.65, 0.26, D + 1.25, 5.05, H + 1.56, 0, p.roofShingle, 0, 0, -0.86);
    addBox(g, 4.35, 0.26, D + 1.25, -1.96, H + 3.55, 0, p.roofShingle, 0, 0, 0.34);
    addBox(g, 4.35, 0.26, D + 1.25, 1.96, H + 3.55, 0, p.roofShingle, 0, 0, -0.34);
    addBox(g, 0.56, 0.34, D + 1.38, 0, H + 4.30, 0, p.whiteTrim);

    // Куполок + настоящий силуэтный флюгер-петушок со сторонами света!
    addBox(g, 1.78, 1.18, 1.78, 0, H + 4.76, 0, p.whiteTrim);
    addBox(g, 1.85, 0.65, 0.94, 0, H + 4.82, 0, p.darkWood);
    addBox(g, 0.94, 0.65, 1.85, 0, H + 4.82, 0, p.darkWood);
    const cupRoof = new THREE.Mesh(new THREE.ConeGeometry(1.56, 1.08, 4), p.roofShingle);
    cupRoof.position.set(0, H + 5.84, 0);
    cupRoof.rotation.y = Math.PI / 4;
    g.add(cupRoof);

    if (!hideDefaultVane) {
    // Флюгер-петушок
    addCyl(g, 0.04, 0.04, 1.15, 8, 0, H + 6.80, 0, p.darkMetal);
    addBox(g, 0.95, 0.04, 0.04, 0, H + 6.72, 0, p.darkMetal);
    addBox(g, 0.04, 0.04, 0.95, 0, H + 6.72, 0, p.darkMetal);
    addBox(g, 1.12, 0.07, 0.04, 0, H + 7.12, 0, p.gold);
    // Силуэт петушка над стрелкой
    addSphere(g, 0.16, 10, 8, 0, H + 7.30, 0, p.gold, 1.3, 0.9, 0.5);
    addSphere(g, 0.09, 8, 6, 0.20, H + 7.42, 0, p.gold);
    addBox(g, 0.10, 0.08, 0.04, 0.21, H + 7.52, 0, p.machineryRed); // гребешок
    addBox(g, 0.24, 0.14, 0.04, -0.22, H + 7.42, 0, p.gold, 0, 0, -0.45); // пышный хвост
    }

    // Балка-лебёдка с блоком и крюком
    addBox(g, 0.26, 0.26, 1.60, 0, H + 3.85, D/2 + 0.52, p.darkWood);
    addCyl(g, 0.18, 0.18, 0.10, 12, 0, H + 3.55, D/2 + 1.08, p.darkMetal, 0, 0, Math.PI / 2);
    addCyl(g, 0.025, 0.025, 0.58, 6, 0, H + 3.14, D/2 + 1.08, p.straw);

    if (stage < 4) addDetailedWindow(0, H + 1.75, D/2 - 0.12, Math.PI / 2, false);
  }

  if (stage >= 3) {
    if (!cutaway) {
      for (const lz of [-2.4, 2.0]) {
        addCyl(g, 0.04, 0.04, 0.9, 6, 0, H - 0.1, lz, p.darkMetal);
        addLathe(g, [[0.10, 0.22], [0.22, 0.16], [0.34, 0.0]], 14, 0, H - 0.72, lz, p.barnDarkRed);
        addSphere(g, 0.15, 8, 6, 0, H - 0.78, lz, p.lampGlow);
      }
    }
    if (hasMod('workbench')) { const wb = buildWorkbench(textures);
    wb.position.set(-5.0, 0.42, -1.6);
    wb.rotation.y = Math.PI / 2;
    g.add(wb); }

    if (hasMod('storage_rack')) { const rack = buildStorageRack(textures);
    rack.position.set(-2.2, 0.42, -4.2);
    g.add(rack); }

    if (hasMod('cozy_corner')) { const cozy = buildCozyCorner(textures);
    cozy.position.set(3.2, 0.42, -2.5);
    g.add(cozy); }

    addBox(g, 3.65, 0.02, 4.25, 0.1, 0.43, 1.65, p.yellow);
    addBox(g, 3.35, 0.025, 3.95, 0.1, 0.435, 1.65, p.plankFloor);
  }

  if (stage >= 4) {
    addBox(g, 4.7, 0.24, D - 0.8, -3.55, 3.68, 0, p.wood);
    addBox(g, 0.14, 0.12, D - 0.9, -1.25, 4.62, 0, p.lightWood);
    for (let pIdx = 0; pIdx < 9; pIdx++) addBox(g, 0.10, 0.84, 0.10, -1.25, 4.18, -4.1 + pIdx * 1.02, p.darkWood);

    const stY0 = 0.44, stY1 = 3.66, stZ0 = 0.70, stZ1 = -2.45;
    const stLen = Math.hypot(stY1 - stY0, stZ1 - stZ0);
    const stPitch = Math.atan2(stZ0 - stZ1, stY1 - stY0);
    for (const sx of [-0.98, -0.22]) addBox(g, 0.12, stLen, 0.18, sx, (stY0 + stY1) * 0.5, (stZ0 + stZ1) * 0.5, p.darkWood, -stPitch, 0, 0);
    addBox(g, 0.09, stLen, 0.09, -0.22, (stY0 + stY1) * 0.5 + 0.82, (stZ0 + stZ1) * 0.5, p.lightWood, -stPitch, 0, 0);
    addBox(g, 0.09, 0.86, 0.09, -0.22, stY0 + 0.42, stZ0, p.darkWood);
    addBox(g, 0.09, 0.86, 0.09, -0.22, stY1 + 0.42, stZ1, p.darkWood);
    for (let st = 0; st < 9; st++) {
      const f = (st + 0.5) / 9;
      addBox(g, 0.82, 0.08, 0.30, -0.60, stY0 + f * (stY1 - stY0), stZ0 + f * (stZ1 - stZ0), p.lightWood);
    }

    // Тюки сена + мешки зерна наверху на сеновале
    addBox(g, 1.15, 0.66, 0.82, -4.4, 4.12, -2.2, p.straw);
    addBox(g, 1.15, 0.66, 0.82, -4.1, 4.12, -1.15, p.straw, 0, 0.18, 0);
    addBox(g, 1.05, 0.64, 0.76, -4.3, 4.76, -1.68, p.straw, 0, -0.14, 0);
    addBarrel(g, -4.4, 3.80, 1.8, p);
    addBarrel(g, -3.7, 3.80, 2.2, p);

    if (!cutaway) {
      addBox(g, 4.6, 0.24, 1.75, 0, 4.82, D/2 + 0.82, p.wood);
      for (const bx of [-1.95, 0, 1.95]) addBox(g, 0.18, 1.25, 0.18, bx, 4.36, D/2 + 0.96, p.darkWood, -0.58, 0, 0);
      addBox(g, 4.6, 0.12, 0.14, 0, 5.74, D/2 + 1.60, p.whiteTrim);
      for (let i = 0; i < 8; i++) addBox(g, 0.10, 0.86, 0.10, -2.1 + i * 0.60, 5.30, D/2 + 1.60, p.whiteTrim);
      for (const bx of [-2.22, 2.22]) addBox(g, 0.12, 0.12, 1.62, bx, 5.74, D/2 + 0.82, p.whiteTrim);
      // Двойная дверь на балкон с козырьком!
      addBox(g, 1.85, 2.15, 0.30, 0, 5.94, D/2 - 0.05, p.whiteTrim);
      addBox(g, 1.52, 1.88, 0.34, 0, 5.94, D/2 - 0.02, p.glass);
      addBox(g, 0.10, 1.92, 0.36, 0, 5.94, D/2 - 0.01, p.whiteTrim);
      addBox(g, 1.56, 0.10, 0.36, 0, 5.94, D/2 - 0.01, p.whiteTrim);
      addBox(g, 2.35, 0.14, 0.82, 0, 7.12, D/2 + 0.28, p.roofShingle, 0.28, 0, 0);
    }
  }

  return g;
}

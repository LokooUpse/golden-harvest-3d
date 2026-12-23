// Процедурные мультяшные текстуры высокого разрешения v1.3.0 (1024px / 512px) с чёткой тушью
// и отдельной текстурой для золотой пшеницы (goldenWheat).

import * as THREE from 'three';

function safeRoundRect(ctx, x, y, w, h, r) {
  if (typeof ctx.roundRect === 'function') {
    safeRoundRect(ctx, x, y, w, h, r);
  } else {
    ctx.rect(x, y, w, h);
  }
}


function makeCanvas(w, h) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  return canvas;
}

function finalizeTexture(canvas, { repeat = [1, 1], anisotropy = 4, srgb = true } = {}) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat[0], repeat[1]);
  tex.anisotropy = Math.min(16, Math.max(1, anisotropy));
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Контрастная 4-ступенчатая карта мультяшного освещения (Cel-Shading) для выразительного света и теней.
 */
export function createToonGradientMap() {
  const data = new Uint8Array([
    76, 76, 76, 255,
    148, 148, 148, 255,
    218, 218, 218, 255,
    255, 255, 255, 255
  ]);
  const tex = new THREE.DataTexture(data, 4, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Полевая пахотная почва (1024px) — глубокие борозды, комья и тёплые блики.
 */
function createSoilTexture(anisotropy) {
  const s = 1024;
  const c = makeCanvas(s, s);
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#8b5e36';
  ctx.fillRect(0, 0, s, s);

  const rowH = 64;
  for (let y = 0; y < s; y += rowH) {
    ctx.fillStyle = '#754c28';
    ctx.fillRect(0, y, s, 26);
    ctx.fillStyle = '#9f6e42';
    ctx.fillRect(0, y + 26, s, 26);
    ctx.fillStyle = '#b47f4e';
    ctx.fillRect(0, y + 30, s, 8);
    ctx.fillStyle = '#5a381c';
    ctx.fillRect(0, y + 52, s, 12);
  }

  // Текстурные комья земли и камушки с мультяшным контуром
  for (let i = 0; i < 360; i++) {
    const x = (i * 197) % s;
    const y = (i * 331) % s;
    const rx = 8 + (i % 15);
    const ry = 5 + (i % 9);
    ctx.fillStyle = i % 3 === 0 ? '#684222' : i % 3 === 1 ? '#b27e4c' : '#7d532d';
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, (i % 6) * 0.4, 0, Math.PI * 2);
    ctx.fill();
    if (i % 4 === 0) {
      ctx.strokeStyle = 'rgba(42, 24, 10, 0.45)';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }

  return finalizeTexture(c, { anisotropy });
}

/**
 * Мультяшная брусчатка хаба (1024px) — чёткая кладка, сколы, фаски и мягкие блики.
 */
function createCobbleTexture(anisotropy) {
  const s = 1024;
  const c = makeCanvas(s, s);
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#756352';
  ctx.fillRect(0, 0, s, s);

  const rows = 8;
  const cols = 8;
  const rh = s / rows;
  const cw = s / cols;
  const palette = ['#d6c5ab', '#c8b496', '#e0d2ba', '#bda787', '#cfbe9f'];

  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (cw * 0.5);
    for (let col = -1; col <= cols; col++) {
      const x = col * cw + offset + 7;
      const y = r * rh + 7;
      const w = cw - 14;
      const h = rh - 14;
      const fill = palette[(r * 7 + col * 3 + 16) % palette.length];

      ctx.fillStyle = fill;
      ctx.beginPath();
      safeRoundRect(ctx, x, y, w, h, 20);
      ctx.fill();

      // Верхний солнечный блик фаски
      ctx.fillStyle = 'rgba(255, 250, 236, 0.24)';
      ctx.beginPath();
      safeRoundRect(ctx, x + 8, y + 7, w - 16, h * 0.30, 12);
      ctx.fill();

      // Нижняя теневая кромка камня
      ctx.fillStyle = 'rgba(72, 52, 34, 0.22)';
      ctx.beginPath();
      safeRoundRect(ctx, x + 8, y + h * 0.72, w - 16, h * 0.20, 10);
      ctx.fill();

      // Лёгкая трещинка на некоторых камнях
      if ((r + col) % 5 === 0) {
        ctx.strokeStyle = 'rgba(58, 42, 28, 0.45)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(x + w * 0.28, y + h * 0.4);
        ctx.lineTo(x + w * 0.45, y + h * 0.55);
        ctx.lineTo(x + w * 0.58, y + h * 0.48);
        ctx.stroke();
      }

      // Чёткая мультяшная обводка камня
      ctx.strokeStyle = '#33251b';
      ctx.lineWidth = 6.5;
      ctx.beginPath();
      safeRoundRect(ctx, x, y, w, h, 20);
      ctx.stroke();
    }
  }

  return finalizeTexture(c, { anisotropy });
}

/**
 * Стилизованные деревянные доски (1024px) с сучками, годовыми кольцами и гвоздями.
 */
function createWoodTexture(anisotropy, baseHex = '#b97a45', darkHex = '#7c4c24') {
  const s = 1024;
  const c = makeCanvas(s, s);
  const ctx = c.getContext('2d');

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, s, s);

  const planks = 8;
  const ph = s / planks;
  for (let i = 0; i < planks; i++) {
    const y = i * ph;
    ctx.fillStyle = i % 2 === 0 ? baseHex : '#c98850';
    ctx.fillRect(0, y, s, ph);

    // Светлая верхняя фаска доски
    ctx.fillStyle = 'rgba(255, 240, 208, 0.22)';
    ctx.fillRect(0, y + 6, s, 14);

    // Волокна древесины
    ctx.strokeStyle = 'rgba(84, 48, 18, 0.24)';
    ctx.lineWidth = 4;
    for (let g = 0; g < 4; g++) {
      ctx.beginPath();
      const gy = y + 24 + g * 26;
      ctx.moveTo(0, gy);
      ctx.bezierCurveTo(s * 0.3, gy - 8, s * 0.7, gy + 8, s, gy);
      ctx.stroke();
    }

    // Сучок
    const kx = ((i * 271 + 140) % (s - 120)) + 60;
    const ky = y + ph * 0.52;
    ctx.strokeStyle = 'rgba(72, 40, 16, 0.42)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(kx, ky, 24, 11, 0.1, 0, Math.PI * 2);
    ctx.stroke();

    // Шов между досками
    ctx.fillStyle = darkHex;
    ctx.fillRect(0, y, s, 8);
    ctx.fillStyle = '#331d0c';
    ctx.fillRect(0, y, s, 3);

    // Гвоздики по стыкам
    for (const nx of [44, s - 44, s * 0.5]) {
      ctx.fillStyle = '#3c2b1e';
      ctx.beginPath();
      ctx.arc(nx, y + ph * 0.5, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.beginPath();
      ctx.arc(nx - 2, y + ph * 0.5 - 2, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  return finalizeTexture(c, { anisotropy });
}

/**
 * Черепичная мультяшная крыша (1024px).
 */
function createRoofTexture(anisotropy) {
  const s = 1024;
  const c = makeCanvas(s, s);
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#c84b31';
  ctx.fillRect(0, 0, s, s);

  const rows = 10;
  const cols = 10;
  const rh = s / rows;
  const cw = s / cols;

  for (let r = 0; r < rows; r++) {
    const off = (r % 2) * (cw * 0.5);
    for (let col = -1; col <= cols; col++) {
      const x = col * cw + off;
      const y = r * rh;
      ctx.fillStyle = (r + col) % 3 === 0 ? '#df5d3e' : (r + col) % 3 === 1 ? '#c6462b' : '#b83c22';
      ctx.beginPath();
      ctx.arc(x + cw * 0.5, y + rh * 0.55, cw * 0.54, 0, Math.PI);
      ctx.lineTo(x, y);
      ctx.lineTo(x + cw, y);
      ctx.closePath();
      ctx.fill();

      // Блик на черепице
      ctx.fillStyle = 'rgba(255, 224, 185, 0.26)';
      ctx.beginPath();
      ctx.ellipse(x + cw * 0.42, y + rh * 0.35, cw * 0.22, rh * 0.12, -0.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#47180c';
      ctx.lineWidth = 5.5;
      ctx.stroke();
    }
  }

  return finalizeTexture(c, { anisotropy });
}

/**
 * Каменная штукатурка с кирпичиками для мельницы-пекарни (1024px).
 */
function createStoneWallTexture(anisotropy) {
  const s = 1024;
  const c = makeCanvas(s, s);
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#efe3c6';
  ctx.fillRect(0, 0, s, s);

  // Мягкие живописные пятна штукатурки
  for (let i = 0; i < 65; i++) {
    const x = (i * 179) % s;
    const y = (i * 293) % s;
    const rad = 28 + (i % 52);
    ctx.fillStyle = i % 2 === 0 ? 'rgba(218, 198, 160, 0.42)' : 'rgba(255, 250, 236, 0.36)';
    ctx.beginPath();
    ctx.arc(x, y, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  // Выступающие декоративные кирпичики с чёткой обводкой
  for (let i = 0; i < 42; i++) {
    const x = ((i * 239) % (s - 120)) + 24;
    const y = ((i * 353) % (s - 80)) + 24;
    const w = 68 + (i % 38);
    const h = 32 + (i % 16);
    ctx.fillStyle = i % 2 === 0 ? '#d8c5a1' : '#cab38b';
    ctx.beginPath();
    safeRoundRect(ctx, x, y, w, h, 8);
    ctx.fill();

    ctx.fillStyle = 'rgba(255, 252, 240, 0.35)';
    ctx.fillRect(x + 6, y + 4, w - 12, 7);

    ctx.strokeStyle = '#5a432d';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    safeRoundRect(ctx, x, y, w, h, 8);
    ctx.stroke();
  }

  return finalizeTexture(c, { anisotropy });
}

/**
 * Детализированная мультяшная текстура обычного колоса пшеницы (512px) с чёткими зёрнами и обводкой.
 */
function createWheatStalkTexture(anisotropy) {
  const s = 512;
  const c = makeCanvas(s, s);
  const ctx = c.getContext('2d');

  // Снизу — сочный стебель, сверху — спелый золотистый колос
  const grad = ctx.createLinearGradient(0, s, 0, 0);
  grad.addColorStop(0.0, '#6e8c26');
  grad.addColorStop(0.28, '#b9a632');
  grad.addColorStop(0.50, '#e5b832');
  grad.addColorStop(0.84, '#f8d048');
  grad.addColorStop(1.0, '#fff29c');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, s, s);

  // Жилки стебля
  ctx.strokeStyle = 'rgba(64, 54, 16, 0.45)';
  ctx.lineWidth = 6;
  for (let x = 76; x <= s - 76; x += 90) {
    ctx.beginPath();
    ctx.moveTo(x, s);
    ctx.lineTo(x, s * 0.48);
    ctx.stroke();
  }

  // Чёткие мультяшные зёрна колоса в верхней половине (v = 0.48..0.98)
  for (let row = 0; row < 7; row++) {
    const y = 34 + row * 34;
    for (const side of [-1, 1]) {
      const gx = s * 0.5 + side * 84;
      ctx.fillStyle = row % 2 === 0 ? '#ffd84d' : '#f2bd30';
      ctx.beginPath();
      ctx.ellipse(gx, y, 78, 22, side * -0.44, 0, Math.PI * 2);
      ctx.fill();

      // Светлый блик на каждом зёрнышке
      ctx.fillStyle = 'rgba(255, 252, 220, 0.55)';
      ctx.beginPath();
      ctx.ellipse(gx - side * 12, y - 5, 42, 8, side * -0.44, 0, Math.PI * 2);
      ctx.fill();

      // Тёмно-коричневый мультяшный контур зёрнышка
      ctx.strokeStyle = '#3d2509';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.ellipse(gx, y, 78, 22, side * -0.44, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  // Центральная ось колоса
  ctx.strokeStyle = '#3d2509';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(s * 0.5, 20);
  ctx.lineTo(s * 0.5, s * 0.54);
  ctx.stroke();

  // Чёткие боковые контурные линии тушью по краям UV
  ctx.fillStyle = '#2b1806';
  ctx.fillRect(0, 0, 12, s);
  ctx.fillRect(s - 12, 0, 12, s);

  return finalizeTexture(c, { anisotropy });
}

/**
 * Особая текстура ЗОЛОТОЙ пшеницы (512px) — насыщенный солнечный янтарь,
 * сияющие золотые зёрна, блики и сверкающие звёздочки прямо на колосе!
 */
function createGoldenWheatTexture(anisotropy) {
  const s = 512;
  const c = makeCanvas(s, s);
  const ctx = c.getContext('2d');

  // Даже стебель у золотой пшеницы — благородный бронзово-золотой
  const grad = ctx.createLinearGradient(0, s, 0, 0);
  grad.addColorStop(0.0, '#b57b10');
  grad.addColorStop(0.32, '#e8a918');
  grad.addColorStop(0.55, '#ffd026');
  grad.addColorStop(0.85, '#ffe85c');
  grad.addColorStop(1.0, '#fffce0');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, s, s);

  // Сияющие полосы стебля
  ctx.strokeStyle = 'rgba(255, 248, 180, 0.55)';
  ctx.lineWidth = 8;
  for (let x = 90; x <= s - 90; x += 110) {
    ctx.beginPath();
    ctx.moveTo(x, s);
    ctx.lineTo(x, s * 0.45);
    ctx.stroke();
  }

  // Крупные драгоценные золотые зёрна с ярким белым бликом и тёплой бронзовой обводкой
  for (let row = 0; row < 7; row++) {
    const y = 32 + row * 34;
    for (const side of [-1, 1]) {
      const gx = s * 0.5 + side * 86;
      const gGrad = ctx.createLinearGradient(gx - 60, y - 20, gx + 60, y + 20);
      gGrad.addColorStop(0.0, '#fff7b2');
      gGrad.addColorStop(0.45, '#ffd72e');
      gGrad.addColorStop(1.0, '#e38c0e');
      ctx.fillStyle = gGrad;
      ctx.beginPath();
      ctx.ellipse(gx, y, 80, 23, side * -0.44, 0, Math.PI * 2);
      ctx.fill();

      // Яркий глянцевый блик
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(gx - side * 16, y - 6, 36, 7.5, side * -0.44, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#5c2e04';
      ctx.lineWidth = 7.5;
      ctx.beginPath();
      ctx.ellipse(gx, y, 80, 23, side * -0.44, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  // 4-лучевые белые искорки на текстуре колоса
  const drawSparkle = (cx, cy, r) => {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const rad = i % 2 === 0 ? r : r * 0.28;
      const a = (i / 8) * Math.PI * 2;
      const px = cx + Math.cos(a) * rad;
      const py = cy + Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  };
  drawSparkle(155, 92, 24);
  drawSparkle(360, 168, 22);
  drawSparkle(256, 260, 20);
  drawSparkle(185, 365, 16);

  // Тёплый тёмно-бронзовый край UV
  ctx.fillStyle = '#4a2404';
  ctx.fillRect(0, 0, 12, s);
  ctx.fillRect(s - 12, 0, 12, s);

  return finalizeTexture(c, { anisotropy });
}

/**
 * Текстура румяного свежего батона (512px) с надрезами и присыпкой мукой.
 */
function createBreadTexture(anisotropy) {
  const s = 512;
  const c = makeCanvas(s, s);
  const ctx = c.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 0, s);
  grad.addColorStop(0.0, '#f7b944');
  grad.addColorStop(0.55, '#e08e26');
  grad.addColorStop(1.0, '#b56114');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, s, s);

  // Лёгкая присыпка мукой сверху
  ctx.fillStyle = 'rgba(255, 248, 226, 0.28)';
  for (let i = 0; i < 70; i++) {
    ctx.beginPath();
    ctx.arc((i * 89) % s, (i * 53) % (s * 0.65), 4 + (i % 7), 0, Math.PI * 2);
    ctx.fill();
  }

  // Классические косые надрезы батона
  for (let i = 0; i < 4; i++) {
    const x = 64 + i * 116;
    ctx.strokeStyle = '#ffebb3';
    ctx.lineWidth = 22;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - 16, 132);
    ctx.lineTo(x + 48, 378);
    ctx.stroke();

    ctx.strokeStyle = '#6b3208';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(x - 12, 134);
    ctx.lineTo(x + 44, 374);
    ctx.stroke();
  }

  return finalizeTexture(c, { anisotropy });
}

/**
 * Полосатый тент магазина (512px).
 */
function createAwningTexture(anisotropy) {
  const s = 512;
  const c = makeCanvas(s, s);
  const ctx = c.getContext('2d');
  const stripes = 8;
  const sw = s / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#e34234' : '#fff8e7';
    ctx.fillRect(i * sw, 0, sw, s);

    // Мягкий вертикальный блик ткани
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(i * sw + 8, 0, sw * 0.28, s);

    ctx.fillStyle = '#2d1c12';
    ctx.fillRect(i * sw, 0, 5, s);
  }
  return finalizeTexture(c, { anisotropy });
}

/**
 * Чёткая мультяшная вывеска для зданий (1024×320).
 */
export function createSignTexture(title, accentHex = '#f6b728') {
  const c = makeCanvas(1024, 320);
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#fff5dc';
  ctx.fillRect(0, 0, 1024, 320);

  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 24;
  ctx.strokeRect(20, 20, 984, 280);

  ctx.strokeStyle = '#22150c';
  ctx.lineWidth = 14;
  ctx.strokeRect(8, 8, 1008, 304);

  ctx.fillStyle = '#22150c';
  const fontSize = title.length > 11 ? 96 : 124;
  ctx.font = `900 ${fontSize}px "GoldenHarvestDisplay", "Trebuchet MS", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, 512, 168, 900);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}


/**
 * Мягкое 2-проходное размытие скалярного поля высоты (убирает «ступеньки» и шум от чёрной туши).
 */
function blurHeightField(src, size, passes = 2) {
  const mask = size - 1;
  let cur = new Float32Array(src);
  let tmp = new Float32Array(size * size);

  for (let p = 0; p < passes; p++) {
    // Горизонтальный проход (1-2-1)
    for (let y = 0; y < size; y++) {
      const row = y * size;
      for (let x = 0; x < size; x++) {
        tmp[row + x] = (
          cur[row + ((x - 1) & mask)] +
          cur[row + x] * 2 +
          cur[row + ((x + 1) & mask)]
        ) * 0.25;
      }
    }
    // Вертикальный проход (1-2-1)
    for (let y = 0; y < size; y++) {
      const ym = ((y - 1) & mask) * size;
      const y0 = y * size;
      const yp = ((y + 1) & mask) * size;
      for (let x = 0; x < size; x++) {
        cur[y0 + x] = (tmp[ym + x] + tmp[y0 + x] * 2 + tmp[yp + x]) * 0.25;
      }
    }
  }
  return cur;
}

/**
 * Чистая сглаженная карта высот брусчатки (без нарисованных бликов и резких обводок) —
 * мягкие куполообразные камни с плавной фаской для бездефектного параллакса (POM).
 */
function createCobbleHeightField(size = 256) {
  const field = new Float32Array(size * size);
  const rows = 8;
  const cols = 8;
  const rh = size / rows;
  const cw = size / cols;

  for (let y = 0; y < size; y++) {
    const r = Math.floor(y / rh);
    const ly = (y - r * rh) / rh; // 0..1 внутри ряда
    const rowOff = (r % 2) * (cw * 0.5);

    for (let x = 0; x < size; x++) {
      const sx = (x - rowOff + size) % size;
      const c = Math.floor(sx / cw);
      const lx = (sx - c * cw) / cw; // 0..1 внутри камня

      // Расстояние до края камня с мягким скруглением углов (SDF rounded rect)
      const px = Math.abs(lx - 0.5) * 2.0; // 0 в центре, 1 на шве
      const py = Math.abs(ly - 0.5) * 2.0;
      const qx = Math.max(0, px - 0.72);
      const qy = Math.max(0, py - 0.72);
      const cornerDist = Math.hypot(qx, qy);
      const edgeDist = Math.max(px, py);

      // Плавная фаска камня: 0.08 в шве -> 0.86..0.96 на куполе камня
      const mortarMask = Math.max(0, Math.min(1, (0.92 - edgeDist) / 0.20));
      const cornerMask = Math.max(0, Math.min(1, (0.24 - cornerDist) / 0.14));
      const bevel = mortarMask * cornerMask;
      const smoothBevel = bevel * bevel * (3 - 2 * bevel);

      // Лёгкая куполообразность и индивидуальная высота каждого камня
      const dome = 1.0 - (px * px + py * py) * 0.08;
      const stoneVar = 0.88 + (((r * 7 + c * 13) % 5) * 0.025);
      field[y * size + x] = 0.08 + smoothBevel * dome * stoneVar * 0.86;
    }
  }
  return blurHeightField(field, size, 2);
}

/**
 * Чистая сглаженная карта высот пахотной почвы (плавные борозды без шума).
 */
function createSoilHeightField(size = 256) {
  const field = new Float32Array(size * size);
  const rows = 16; // Совпадает с rowH = 64 на 1024px
  for (let y = 0; y < size; y++) {
    const phase = (y / size) * rows * Math.PI * 2;
    const ridge = 0.52 + Math.sin(phase - 0.8) * 0.32;
    for (let x = 0; x < size; x++) {
      const micro = Math.sin(x * 0.25 + y * 0.13) * 0.05 + Math.cos(x * 0.11 - y * 0.31) * 0.04;
      field[y * size + x] = Math.max(0.05, Math.min(0.95, ridge + micro));
    }
  }
  return blurHeightField(field, size, 1);
}

/**
 * Генерация процедурных карт рельефа (Height + сглаженная Tangent-Space Normal) для мультяшного объёма.
 */
function attachPbrMaps(albedoTex, {
  heightField = null,
  normalStrength = 1.2,
  blurPasses = 2,
  anisotropy = 4
} = {}) {
  const srcCanvas = albedoTex?.image;
  if (!srcCanvas) return albedoTex;

  const size = 256;
  let lum;
  if (heightField) {
    lum = heightField;
  } else {
    const tmpCanvas = makeCanvas(size, size);
    const tmpCtx = tmpCanvas.getContext('2d');
    tmpCtx.drawImage(srcCanvas, 0, 0, size, size);
    const srcData = tmpCtx.getImageData(0, 0, size, size).data;
    const rawLum = new Float32Array(size * size);
    for (let i = 0; i < size * size; i++) {
      const o = i * 4;
      rawLum[i] = (srcData[o] * 0.299 + srcData[o + 1] * 0.587 + srcData[o + 2] * 0.114) / 255;
    }
    lum = blurPasses > 0 ? blurHeightField(rawLum, size, blurPasses) : rawLum;
  }

  const hCanvas = makeCanvas(size, size);
  const hCtx = hCanvas.getContext('2d');
  const hImg = hCtx.createImageData(size, size);
  for (let i = 0; i < size * size; i++) {
    const o = i * 4;
    const hv = Math.max(0, Math.min(255, Math.round(lum[i] * 255)));
    hImg.data[o] = hv;
    hImg.data[o + 1] = hv;
    hImg.data[o + 2] = hv;
    hImg.data[o + 3] = 255;
  }
  hCtx.putImageData(hImg, 0, 0);

  const nCanvas = makeCanvas(size, size);
  const nCtx = nCanvas.getContext('2d');
  const nImg = nCtx.createImageData(size, size);
  const mask = size - 1;

  for (let y = 0; y < size; y++) {
    const ym = (y - 1) & mask;
    const yp = (y + 1) & mask;
    for (let x = 0; x < size; x++) {
      const xm = (x - 1) & mask;
      const xp = (x + 1) & mask;

      const tl = lum[ym * size + xm];
      const t  = lum[ym * size + x];
      const tr = lum[ym * size + xp];
      const l  = lum[y * size + xm];
      const r  = lum[y * size + xp];
      const bl = lum[yp * size + xm];
      const b  = lum[yp * size + x];
      const br = lum[yp * size + xp];

      const dx = (tr + 2 * r + br) - (tl + 2 * l + bl);
      const dy = (bl + 2 * b + br) - (tl + 2 * t + tr);

      let nx = -dx * normalStrength;
      let ny = -dy * normalStrength;
      let nz = 1.0;
      const invLen = 1.0 / Math.hypot(nx, ny, nz);
      nx *= invLen;
      ny *= invLen;
      nz *= invLen;

      const o = (y * size + x) * 4;
      nImg.data[o] = Math.round((nx * 0.5 + 0.5) * 255);
      nImg.data[o + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      nImg.data[o + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      nImg.data[o + 3] = 255;
    }
  }
  nCtx.putImageData(nImg, 0, 0);

  const normalMap = finalizeTexture(nCanvas, { anisotropy, srgb: false });
  const heightMap = finalizeTexture(hCanvas, { anisotropy, srgb: false });

  albedoTex.userData = albedoTex.userData || {};
  albedoTex.userData.pbr = { normalMap, heightMap };
  return albedoTex;
}

function createContactShadowTexture() {
  const s = 128;
  const c = makeCanvas(s, s);
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(s * 0.5, s * 0.5, s * 0.08, s * 0.5, s * 0.5, s * 0.49);
  g.addColorStop(0.0, 'rgba(24, 15, 7, 0.46)');
  g.addColorStop(0.55, 'rgba(24, 15, 7, 0.22)');
  g.addColorStop(1.0, 'rgba(24, 15, 7, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, s, s);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}

function createHayBaleTexture(aniso) {
  const s = 512;
  const canvas = makeCanvas(s, s);
  const ctx = canvas.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 0, s);
  grad.addColorStop(0, '#fad154');
  grad.addColorStop(0.5, '#e8b02e');
  grad.addColorStop(1, '#c98a18');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, s, s);

  for (let i = 0; i < 620; i++) {
    const x = (i * 97) % s;
    const y = (i * 61) % s;
    const len = 34 + (i % 48);
    const ang = ((i % 9) - 4) * 0.065;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ang);
    ctx.strokeStyle = i % 4 === 0 ? '#fff0a3' : i % 4 === 1 ? '#b06e10' : i % 4 === 2 ? '#d99a24' : '#3a220c';
    ctx.lineWidth = i % 4 === 3 ? 2.2 : 4.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-len * 0.5, 0);
    ctx.lineTo(len * 0.5, 0);
    ctx.stroke();
    ctx.restore();
  }
  ctx.strokeStyle = 'rgba(42, 24, 10, 0.32)';
  ctx.lineWidth = 4.5;
  for (let y = 52; y < s; y += 84) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(170, y + 10, 340, y - 10, s, y);
    ctx.stroke();
  }
  return finalizeTexture(canvas, { repeat: [2, 1], anisotropy: aniso });
}

function createKaravayTexture(aniso) {
  const s = 512;
  const canvas = makeCanvas(s, s);
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(256, 224, 36, 256, 256, 290);
  grad.addColorStop(0, '#ffde82');
  grad.addColorStop(0.52, '#e49830');
  grad.addColorStop(1, '#9e5110');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, s, s);

  // Румяная плетёная косичка по краю
  ctx.strokeStyle = '#5c2a08';
  ctx.lineWidth = 7;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(256 + Math.cos(a) * 150, 256 + Math.sin(a) * 150, 40, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Зёрна кунжута и светлые блики
  ctx.fillStyle = '#fff7dc';
  for (let i = 0; i < 84; i++) {
    const a = i * 2.39996;
    const r = 24 + Math.sqrt(i) * 24;
    ctx.save();
    ctx.translate(256 + Math.cos(a) * r, 256 + Math.sin(a) * r);
    ctx.rotate(a);
    ctx.beginPath();
    ctx.ellipse(0, 0, 8.5, 4.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  return finalizeTexture(canvas, { repeat: [1, 1], anisotropy: aniso });
}

function createHoneyPieTexture(aniso) {
  const s = 512;
  const canvas = makeCanvas(s, s);
  const ctx = canvas.getContext('2d');
  const glow = ctx.createRadialGradient(256, 256, 28, 256, 256, 260);
  glow.addColorStop(0, '#ffe866');
  glow.addColorStop(0.65, '#d97706');
  glow.addColorStop(1, '#85390b');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, s, s);

  for (let x = -256; x < 768; x += 92) {
    ctx.strokeStyle = '#3a200a';
    ctx.lineWidth = 40;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + s, s);
    ctx.stroke();
    ctx.strokeStyle = '#f5bd5c';
    ctx.lineWidth = 28;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + s, s);
    ctx.stroke();

    ctx.strokeStyle = '#3a200a';
    ctx.lineWidth = 40;
    ctx.beginPath();
    ctx.moveTo(x + s, 0);
    ctx.lineTo(x, s);
    ctx.stroke();
    ctx.strokeStyle = '#fad07a';
    ctx.lineWidth = 28;
    ctx.beginPath();
    ctx.moveTo(x + s, 0);
    ctx.lineTo(x, s);
    ctx.stroke();
  }
  return finalizeTexture(canvas, { repeat: [1, 1], anisotropy: aniso });
}

function createMeadowGrassTexture(aniso) {
  const s = 512;
  const canvas = makeCanvas(s, s);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#62b342';
  ctx.fillRect(0, 0, s, s);

  // Мягкие живописные пятна луговой травы
  for (let i = 0; i < 90; i++) {
    const x = (i * 137) % s;
    const y = (i * 89) % s;
    const r = 28 + (i % 5) * 14;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(130, 212, 82, 0.30)' : 'rgba(62, 138, 44, 0.26)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Чёткие мультяшные пучки травинок
  for (let i = 0; i < 340; i++) {
    const x = (i * 73 + 19) % s;
    const y = (i * 113 + 31) % s;
    const h = 10 + (i % 9) * 2;
    ctx.strokeStyle = i % 3 === 0 ? '#9be063' : i % 3 === 1 ? '#3d852b' : '#4fa135';
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x - 4, y - h * 0.55, x - 6 + (i % 5), y - h);
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + 4, y - h * 0.55, x + 6 - (i % 4), y - h * 0.9);
    ctx.stroke();
  }

  // Мелкие точки клевера и полевых травинок
  for (let i = 0; i < 60; i++) {
    const x = (i * 151 + 43) % s;
    const y = (i * 197 + 17) % s;
    ctx.fillStyle = i % 3 === 0 ? '#e8ff9c' : '#fff5c4';
    ctx.beginPath();
    ctx.arc(x, y, 2.4, 0, Math.PI * 2);
    ctx.fill();
  }

  return finalizeTexture(canvas, { repeat: [3, 3], anisotropy: aniso });
}


// === v2.7.0 ULTRA текстуры для Амбара, интерьера и навесного оборудования ===
function createBarnUltraTextures(anisotropy) {
  const S = 512;
  const out = {};

  // 1. barnRedPlanks: вертикальные красные доски с AO-швами и гвоздями
  {
    const c = makeCanvas(S, S), ctx = c.getContext('2d');
    const planks = 8, pw = S / planks;
    for (let i = 0; i < planks; i++) {
      const x0 = i * pw;
      const sh = ((i * 37) % 21) - 10;
      const r = Math.min(255, Math.max(0, 198 + sh));
      const g = Math.min(255, Math.max(0, 50 + (sh >> 1)));
      const b = Math.min(255, Math.max(0, 40 + (sh >> 1)));
      ctx.fillStyle = `rgb(${r},${g},${b})`;
      ctx.fillRect(x0, 0, pw, S);
      ctx.strokeStyle = `rgba(80,18,14,0.32)`;
      ctx.lineWidth = 2;
      for (let k = 0; k < 10; k++) {
        const gx = x0 + 6 + ((k * 17 + i * 11) % (pw - 12));
        ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, S); ctx.stroke();
      }
      // Baked AO возле шва
      ctx.fillStyle = 'rgba(50,10,8,0.22)';
      ctx.fillRect(x0 + pw - 6, 0, 6, S);
      ctx.fillStyle = 'rgba(240,105,88,0.5)';
      ctx.fillRect(x0 + 3, 0, 2, S);
      ctx.fillStyle = '#52120e';
      ctx.fillRect(x0, 0, 4, S);
      for (const ny of [48, 256, 464]) {
        ctx.fillStyle = '#401814';
        ctx.beginPath(); ctx.arc(x0 + pw * 0.5, ny, 4.2, 0, Math.PI * 2); ctx.fill();
      }
    }
    out.barnRedPlanks = finalizeTexture(c, { anisotropy });
  }

  // 2. barnSign (1024x256): резная вывеска «АМБАР»
  {
    const c = makeCanvas(1024, 256), ctx = c.getContext('2d');
    ctx.fillStyle = '#5c361c';
    ctx.fillRect(0, 0, 1024, 256);
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#623a1e' : '#573219';
      ctx.fillRect(0, i * 64, 1024, 64);
      ctx.fillStyle = '#381e0e';
      ctx.fillRect(0, i * 64, 1024, 3);
    }
    ctx.strokeStyle = '#301a0c';
    ctx.lineWidth = 18;
    ctx.strokeRect(9, 9, 1006, 238);
    ctx.strokeStyle = '#f4c648';
    ctx.lineWidth = 8;
    ctx.beginPath(); safeRoundRect(ctx, 24, 22, 976, 212, 18); ctx.stroke();
    ctx.strokeStyle = '#a87222';
    ctx.lineWidth = 3;
    ctx.beginPath(); safeRoundRect(ctx, 38, 36, 948, 184, 12); ctx.stroke();
    for (const bx of [58, 966]) {
      for (const by of [56, 200]) {
        ctx.fillStyle = '#eebe3e';
        ctx.beginPath(); ctx.arc(bx, by, 12, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#482a10'; ctx.lineWidth = 3; ctx.stroke();
      }
    }
    for (const sx of [150, 874]) {
      ctx.fillStyle = '#f4c648';
      ctx.beginPath();
      ctx.moveTo(sx, 96); ctx.lineTo(sx + 20, 128); ctx.lineTo(sx, 160); ctx.lineTo(sx - 20, 128);
      ctx.closePath(); ctx.fill();
    }
    ctx.font = '900 124px "GoldenHarvestDisplay", "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#281408';
    ctx.fillText('АМБАР', 518, 136);
    ctx.fillStyle = '#ffe076';
    ctx.fillText('АМБАР', 512, 130);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = Math.min(16, Math.max(1, anisotropy));
    tex.needsUpdate = true;
    out.barnSign = tex;
  }

  // 3. roofShingles: черепица с тенью нахлёста
  {
    const c = makeCanvas(S, S), ctx = c.getContext('2d');
    ctx.fillStyle = '#703228'; ctx.fillRect(0, 0, S, S);
    const rows = 10, cols = 8, rh = S / rows, cw = S / cols;
    for (let r = 0; r < rows; r++) {
      const off = (r % 2) ? cw * 0.5 : 0;
      for (let ci = -1; ci <= cols; ci++) {
        const x0 = ci * cw + off, y0 = r * rh;
        const sh = ((r * 19 + ci * 29) % 20) - 10;
        ctx.fillStyle = `rgb(${124 + sh},${56 + (sh >> 1)},${44 + (sh >> 1)})`;
        ctx.fillRect(x0, y0, cw - 2, rh - 2);
        ctx.fillStyle = 'rgba(170,96,78,0.65)';
        ctx.fillRect(x0 + 3, y0 + 2, cw - 8, 3);
        ctx.fillStyle = 'rgba(56,22,16,0.55)';
        ctx.fillRect(x0 + 2, y0 + rh - 6, cw - 4, 4);
        ctx.strokeStyle = '#2e120e'; ctx.lineWidth = 3;
        ctx.strokeRect(x0, y0, cw - 2, rh - 2);
      }
    }
    out.roofShingles = finalizeTexture(c, { anisotropy });
  }

  // 4. oakWood: медовые дубовые доски с сучками и AO
  {
    const c = makeCanvas(S, S), ctx = c.getContext('2d');
    const ph = S / 6;
    for (let i = 0; i < 6; i++) {
      const y0 = i * ph;
      const sh = ((i * 23) % 19) - 9;
      ctx.fillStyle = `rgb(${224 + sh},${182 + sh},${132 + sh})`;
      ctx.fillRect(0, y0, S, ph);
      ctx.strokeStyle = 'rgba(130,86,44,0.28)'; ctx.lineWidth = 2;
      for (let g = 0; g < 8; g++) {
        const gy = y0 + 8 + g * 9;
        ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(S, gy); ctx.stroke();
      }
      ctx.fillStyle = 'rgba(110,72,34,0.28)';
      ctx.fillRect(0, y0 + ph - 4, S, 4);
      ctx.fillStyle = '#7c542e';
      ctx.fillRect(0, y0, S, 3);
    }
    out.oakWood = finalizeTexture(c, { anisotropy });
  }

  // 5. stoneFoundation: речной камень фундамента
  {
    const c = makeCanvas(S, S), ctx = c.getContext('2d');
    ctx.fillStyle = '#6e685e'; ctx.fillRect(0, 0, S, S);
    const rows = 6, cols = 6, rh = S / rows, cw = S / cols;
    for (let r = 0; r < rows; r++) {
      const off = (r % 2) ? cw * 0.5 : 0;
      for (let ci = -1; ci <= cols; ci++) {
        const x0 = ci * cw + off + 4, y0 = r * rh + 4;
        const sh = ((r * 31 + ci * 17) % 24) - 12;
        ctx.fillStyle = `rgb(${176 + sh},${170 + sh},${158 + sh})`;
        ctx.beginPath(); safeRoundRect(ctx, x0, y0, cw - 8, rh - 8, 12); ctx.fill();
        ctx.strokeStyle = '#524c44'; ctx.lineWidth = 3; ctx.stroke();
      }
    }
    out.stoneFoundation = finalizeTexture(c, { anisotropy });
  }

  // 6. brickPallet: красные кирпичи
  {
    const c = makeCanvas(S, S), ctx = c.getContext('2d');
    ctx.fillStyle = '#cec4b2'; ctx.fillRect(0, 0, S, S);
    const rows = 10, cols = 5, rh = S / rows, cw = S / cols;
    for (let r = 0; r < rows; r++) {
      const off = (r % 2) ? cw * 0.5 : 0;
      for (let ci = -1; ci <= cols; ci++) {
        const x0 = ci * cw + off + 3, y0 = r * rh + 3;
        const sh = ((r * 13 + ci * 27) % 22) - 11;
        ctx.fillStyle = `rgb(${190 + sh},${72 + (sh >> 1)},${52 + (sh >> 1)})`;
        ctx.fillRect(x0, y0, cw - 6, rh - 6);
        ctx.strokeStyle = '#68261c'; ctx.lineWidth = 2; ctx.strokeRect(x0, y0, cw - 6, rh - 6);
      }
    }
    out.brickPallet = finalizeTexture(c, { anisotropy });
  }

  // 7. strawBale
  {
    const c = makeCanvas(S, S), ctx = c.getContext('2d');
    ctx.fillStyle = '#e6b83a'; ctx.fillRect(0, 0, S, S);
    for (let i = 0; i < 320; i++) {
      const x0 = (i * 89) % S, y0 = (i * 53) % S;
      ctx.strokeStyle = i % 3 === 0 ? '#fce078' : i % 3 === 1 ? '#c99322' : '#9c6e14';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x0 + 70, y0 + ((i % 7) - 3) * 3); ctx.stroke();
    }
    out.strawBale = finalizeTexture(c, { anisotropy });
  }

  // 8. burlapSack
  {
    const c = makeCanvas(S, S), ctx = c.getContext('2d');
    ctx.fillStyle = '#e4d4b2'; ctx.fillRect(0, 0, S, S);
    ctx.strokeStyle = '#c0ae8a'; ctx.lineWidth = 3;
    for (let k = 0; k < S; k += 12) {
      ctx.beginPath(); ctx.moveTo(k, 0); ctx.lineTo(k, S); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, k); ctx.lineTo(S, k); ctx.stroke();
    }
    out.burlapSack = finalizeTexture(c, { anisotropy });
  }

  // 9. wovenRug: узорный ковёр
  {
    const c = makeCanvas(S, S), ctx = c.getContext('2d');
    ctx.fillStyle = '#922424'; ctx.fillRect(0, 0, S, S);
    ctx.strokeStyle = '#e8b83e'; ctx.lineWidth = 14; ctx.strokeRect(22, 22, S - 44, S - 44);
    ctx.strokeStyle = '#f5e0a8'; ctx.lineWidth = 6; ctx.strokeRect(50, 50, S - 100, S - 100);
    const cx = S / 2, cy = S / 2;
    ctx.fillStyle = '#b6342a';
    ctx.beginPath(); ctx.moveTo(cx, 95); ctx.lineTo(S - 95, cy); ctx.lineTo(cx, S - 95); ctx.lineTo(95, cy); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#eec044';
    ctx.beginPath(); ctx.moveTo(cx, 155); ctx.lineTo(S - 155, cy); ctx.lineTo(cx, S - 155); ctx.lineTo(155, cy); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#922424';
    ctx.beginPath(); ctx.moveTo(cx, 205); ctx.lineTo(S - 205, cy); ctx.lineTo(cx, S - 205); ctx.lineTo(205, cy); ctx.closePath(); ctx.fill();
    out.wovenRug = finalizeTexture(c, { anisotropy });
  }

  // 10. farmMap: карта фермы на стол
  {
    const c = makeCanvas(S, S), ctx = c.getContext('2d');
    ctx.fillStyle = '#f2e4c0'; ctx.fillRect(0, 0, S, S);
    ctx.strokeStyle = '#764c2a'; ctx.lineWidth = 8; ctx.strokeRect(16, 16, S - 32, S - 32);
    ctx.fillStyle = '#ecc656'; ctx.beginPath(); ctx.arc(256, 256, 190, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#92662e'; ctx.lineWidth = 5; ctx.stroke();
    ctx.fillStyle = '#c4baa6'; ctx.beginPath(); ctx.arc(256, 256, 46, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#cc342a'; ctx.fillRect(232, 76, 48, 36);
    ctx.strokeStyle = '#927048'; ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(256, 210); ctx.lineTo(256, 112); ctx.stroke();
    out.farmMap = finalizeTexture(c, { anisotropy });
  }

  // 11. blueprintTex: синий чертёж
  {
    const c = makeCanvas(S, S), ctx = c.getContext('2d');
    ctx.fillStyle = '#2060b6'; ctx.fillRect(0, 0, S, S);
    ctx.strokeStyle = '#347ad0'; ctx.lineWidth = 2;
    for (let k = 0; k < S; k += 32) {
      ctx.beginPath(); ctx.moveTo(k, 0); ctx.lineTo(k, S); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, k); ctx.lineTo(S, k); ctx.stroke();
    }
    ctx.strokeStyle = '#f5faff'; ctx.lineWidth = 6;
    ctx.strokeRect(32, 32, S - 64, S - 64);
    ctx.beginPath(); ctx.moveTo(110, 260); ctx.lineTo(165, 145); ctx.lineTo(256, 95); ctx.lineTo(347, 145); ctx.lineTo(402, 260); ctx.closePath(); ctx.stroke();
    ctx.strokeRect(120, 260, 272, 155);
    ctx.strokeRect(210, 315, 92, 100);
    out.blueprintTex = finalizeTexture(c, { anisotropy });
  }

  // 12. paintedMetal
  {
    const c = makeCanvas(S, S), ctx = c.getContext('2d');
    ctx.fillStyle = '#eceef2'; ctx.fillRect(0, 0, S, S);
    ctx.strokeStyle = '#b0b6c0'; ctx.lineWidth = 6; ctx.strokeRect(10, 10, S - 20, S - 20);
    for (const rx of [34, S - 34]) {
      for (const ry of [34, S / 2, S - 34]) {
        ctx.fillStyle = '#9ea4ae'; ctx.beginPath(); ctx.arc(rx, ry, 7, 0, Math.PI * 2); ctx.fill();
      }
    }
    out.paintedMetal = finalizeTexture(c, { anisotropy });
  }

  // 13. hazardStripes
  {
    const c = makeCanvas(S, S), ctx = c.getContext('2d');
    ctx.fillStyle = '#f5c026'; ctx.fillRect(0, 0, S, S);
    ctx.fillStyle = '#26262a';
    for (let k = -S; k < S * 2; k += 96) {
      ctx.beginPath(); ctx.moveTo(k, 0); ctx.lineTo(k + 46, 0); ctx.lineTo(k - 94, S); ctx.lineTo(k - 140, S); ctx.closePath(); ctx.fill();
    }
    out.hazardStripes = finalizeTexture(c, { anisotropy });
  }

  // 14. windowGlass
  {
    const c = makeCanvas(S, S), ctx = c.getContext('2d');
    ctx.fillStyle = '#7ccef6'; ctx.fillRect(0, 0, S, S);
    ctx.fillStyle = '#d6f4ff';
    ctx.beginPath(); ctx.moveTo(0, 180); ctx.lineTo(180, 0); ctx.lineTo(260, 0); ctx.lineTo(0, 260); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#baeafc';
    ctx.beginPath(); ctx.moveTo(0, 320); ctx.lineTo(320, 0); ctx.lineTo(360, 0); ctx.lineTo(0, 360); ctx.closePath(); ctx.fill();
    out.windowGlass = finalizeTexture(c, { anisotropy });
  }

  return out;
}

export function createCartoonTextureSet(anisotropy = 4) {
  return {
    gradientMap: createToonGradientMap(),
    soil: attachPbrMaps(createSoilTexture(anisotropy), {
      heightField: createSoilHeightField(256),
      normalStrength: 1.35,
      anisotropy
    }),
    cobble: attachPbrMaps(createCobbleTexture(anisotropy), {
      heightField: createCobbleHeightField(256),
      normalStrength: 1.55,
      anisotropy
    }),
    wood: attachPbrMaps(createWoodTexture(anisotropy, '#c9894e', '#76461f'), {
      normalStrength: 1.05,
      blurPasses: 2,
      anisotropy
    }),
    barnWood: attachPbrMaps(createWoodTexture(anisotropy, '#cf4030', '#701f17'), {
      normalStrength: 1.05,
      blurPasses: 2,
      anisotropy
    }),
    // Крыши без normalMap — исключает белые пиксельные блики на конусах
    roof: createRoofTexture(anisotropy),
    stoneWall: attachPbrMaps(createStoneWallTexture(anisotropy), {
      normalStrength: 1.15,
      blurPasses: 3,
      anisotropy
    }),
    wheat: createWheatStalkTexture(anisotropy),
    goldenWheat: createGoldenWheatTexture(anisotropy),
    bread: attachPbrMaps(createBreadTexture(anisotropy), {
      normalStrength: 0.90,
      blurPasses: 2,
      anisotropy
    }),
    hayBale: createHayBaleTexture(anisotropy),
    karavayCrust: createKaravayTexture(anisotropy),
    honeyPieTop: createHoneyPieTexture(anisotropy),
    meadowGrass: createMeadowGrassTexture(anisotropy),
    awning: createAwningTexture(anisotropy),
    contactShadow: createContactShadowTexture(),
    ...createBarnUltraTextures(anisotropy)
  };
}

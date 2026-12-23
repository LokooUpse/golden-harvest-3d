// Процедурные hand-painted мультяшные текстуры для синего почтового ящика v4.7.0 («Золотая Жатва 3D» — v2, повышенная детализация).
// 11 специализированных текстур: синяя эмаль с потёртостями, боковая табличка «ПОЧТА», чистая дверца без значка солнца,
// рельефная внутренняя стенка дверцы, кедровый столб, красный флажок, газета «ВЕСТНИК ХУТОРА» + спиральный торец,
// 2 вида конвертов (пергамент и крафт-пакет), булыжное основание, подвесная табличка и овальный номер «№ 1».

import * as THREE from 'three';

function makeFallbackTex(hexColor) {
  const c = new THREE.Color(hexColor);
  const data = new Uint8Array([
    Math.round(c.r * 255),
    Math.round(c.g * 255),
    Math.round(c.b * 255),
    255
  ]);
  const tex = new THREE.DataTexture(data, 1, 1, THREE.RGBAFormat);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeRng(seed0) {
  let seed = seed0 >>> 0;
  return () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function safeRoundRect(ctx, x, y, w, h, r) {
  if (typeof ctx.roundRect === 'function') {
    ctx.roundRect(x, y, w, h, r);
  } else {
    const rad = Math.min(r, w * 0.5, h * 0.5);
    ctx.moveTo(x + rad, y);
    ctx.lineTo(x + w - rad, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
    ctx.lineTo(x + w, y + h - rad);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    ctx.lineTo(x + rad, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
    ctx.lineTo(x, y + rad);
    ctx.quadraticCurveTo(x, y, x + rad, y);
    ctx.closePath();
  }
}

function makeCanvasTex(w, h, fallbackHex, drawFn, repeatX = 1, repeatY = 1, name = '') {
  if (typeof document === 'undefined' || !document.createElement) {
    const fb = makeFallbackTex(fallbackHex);
    fb.wrapS = THREE.RepeatWrapping;
    fb.wrapT = THREE.RepeatWrapping;
    fb.repeat.set(repeatX, repeatY);
    fb.name = name;
    return fb;
  }
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  if (name) canvas._texName = name;
  const ctx = canvas.getContext('2d');
  if (ctx) drawFn(ctx, w, h);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = 2;
  tex.name = name;
  tex.needsUpdate = true;
  return tex;
}

export function createMailboxTextures470() {
  // 1. Синяя эмаль корпуса ящика (богатая живописная покраска, мягкий блик, потёртости, ряд заклёпок)
  const blueEnamelTex = makeCanvasTex(512, 512, 0x2264b0, (ctx, w, h) => {
    const rand = makeRng(4701);
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0.0, '#317ed4');
    grad.addColorStop(0.30, '#2366b5');
    grad.addColorStop(0.72, '#1b5094');
    grad.addColorStop(1.0, '#143c70');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    for (let i = 0; i < 180; i++) {
      const bx = rand() * w;
      const by = rand() * h;
      const bw = 26 + rand() * 88;
      const bh = 6 + rand() * 18;
      ctx.fillStyle = rand() > 0.45
        ? `rgba(115, 184, 255, ${(0.04 + rand() * 0.08).toFixed(3)})`
        : `rgba(10, 34, 72, ${(0.05 + rand() * 0.09).toFixed(3)})`;
      ctx.beginPath();
      safeRoundRect(ctx, bx, by, bw, bh, bh * 0.45);
      ctx.fill();
    }

    const sheen = ctx.createLinearGradient(0, h * 0.08, 0, h * 0.34);
    sheen.addColorStop(0.0, 'rgba(182, 224, 255, 0.25)');
    sheen.addColorStop(0.5, 'rgba(130, 195, 255, 0.09)');
    sheen.addColorStop(1.0, 'rgba(130, 195, 255, 0.0)');
    ctx.fillStyle = sheen;
    ctx.fillRect(0, h * 0.08, w, h * 0.26);

    ctx.strokeStyle = 'rgba(246, 232, 196, 0.52)';
    ctx.lineWidth = 4;
    ctx.strokeRect(18, 18, w - 36, h - 36);

    for (let i = 0; i < 52; i++) {
      const sx = rand() * w;
      const sy = rand() * h;
      const len = 10 + rand() * 28;
      const ang = (rand() - 0.5) * 0.7;
      ctx.strokeStyle = rand() > 0.32
        ? 'rgba(195, 225, 252, 0.16)'
        : 'rgba(165, 124, 74, 0.17)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + Math.cos(ang) * len, sy + Math.sin(ang) * len);
      ctx.stroke();
    }

    for (let rx = 36; rx < w - 20; rx += 54) {
      ctx.fillStyle = '#102c54';
      ctx.beginPath();
      ctx.arc(rx + 1.5, h - 30 + 1.5, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#589be6';
      ctx.beginPath();
      ctx.arc(rx, h - 30, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#cde6ff';
      ctx.beginPath();
      ctx.arc(rx - 1.5, h - 31.5, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }, 1, 1, 'mailbox_blue_enamel');

  // 2. Боковая панель с надписью «ПОЧТА» и гербом конверта с колоском
  const blueSidePlaqueTex = makeCanvasTex(512, 256, 0x1e5ca6, (ctx, w, h) => {
    const rand = makeRng(4702);
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0.0, '#2a72c4');
    bg.addColorStop(0.5, '#1f5da6');
    bg.addColorStop(1.0, '#164580');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    for (let i = 0; i < 65; i++) {
      ctx.fillStyle = rand() > 0.5 ? 'rgba(120, 188, 255, 0.08)' : 'rgba(12, 34, 70, 0.09)';
      ctx.fillRect(rand() * w, rand() * h, 24 + rand() * 70, 6 + rand() * 14);
    }

    ctx.strokeStyle = '#f5e4bc';
    ctx.lineWidth = 7;
    ctx.beginPath();
    safeRoundRect(ctx, 14, 14, w - 28, h - 28, 22);
    ctx.stroke();

    ctx.strokeStyle = '#d4a33b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    safeRoundRect(ctx, 24, 24, w - 48, h - 48, 15);
    ctx.stroke();

    const corners = [[34, 34], [w - 34, 34], [34, h - 34], [w - 34, h - 34]];
    for (const [cx, cy] of corners) {
      ctx.fillStyle = '#0e284c';
      ctx.beginPath();
      ctx.arc(cx + 2, cy + 2, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e5b84f';
      ctx.beginPath();
      ctx.arc(cx, cy, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff1c1';
      ctx.beginPath();
      ctx.arc(cx - 1.5, cy - 1.5, 2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Эмблема конверта слева
    ctx.save();
    ctx.translate(108, h * 0.52);
    ctx.rotate(-0.07);
    ctx.fillStyle = '#0f2d56';
    ctx.beginPath();
    safeRoundRect(ctx, -46, -28, 96, 62, 8);
    ctx.fill();
    ctx.fillStyle = '#faf0d7';
    ctx.strokeStyle = '#241a12';
    ctx.lineWidth = 4;
    ctx.beginPath();
    safeRoundRect(ctx, -50, -32, 96, 62, 8);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-48, -30);
    ctx.lineTo(-2, 4);
    ctx.lineTo(44, -30);
    ctx.stroke();
    ctx.fillStyle = '#d6332c';
    ctx.beginPath();
    ctx.arc(-2, 3, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#6e1612';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#f8c957';
    ctx.beginPath();
    ctx.arc(-2, 3, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.font = '900 72px "Trebuchet MS", "Arial Black", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#0f2b52';
    ctx.fillText('ПОЧТА', 324, h * 0.48 + 5);
    ctx.strokeStyle = '#183766';
    ctx.lineWidth = 6;
    ctx.strokeText('ПОЧТА', 320, h * 0.48);
    ctx.fillStyle = '#fdf3d6';
    ctx.fillText('ПОЧТА', 320, h * 0.48);

    ctx.strokeStyle = '#e5b84f';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(205, h * 0.72);
    ctx.lineTo(435, h * 0.72);
    ctx.stroke();
    ctx.fillStyle = '#f6d268';
    for (let gx = 248; gx <= 392; gx += 24) {
      ctx.beginPath();
      ctx.ellipse(gx, h * 0.72, 6, 3.2, 0.25, 0, Math.PI * 2);
      ctx.fill();
    }
  }, 1, 1, 'mailbox_side_plaque');

  // 3. Передняя дверца ящика (чистая классическая штампованная синяя эмаль БЕЗ значка солнца!)
  const blueDoorTex = makeCanvasTex(512, 512, 0x2467b8, (ctx, w, h) => {
    const rand = makeRng(4703);
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0.0, '#3684dc');
    bg.addColorStop(0.42, '#2466b5');
    bg.addColorStop(0.82, '#1b4f90');
    bg.addColorStop(1.0, '#143c70');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Живописные мазки и лёгкая металлическая фактура
    for (let i = 0; i < 120; i++) {
      ctx.fillStyle = rand() > 0.48 ? 'rgba(148, 208, 255, 0.075)' : 'rgba(10, 32, 68, 0.085)';
      ctx.beginPath();
      safeRoundRect(ctx, rand() * w, rand() * h, 24 + rand() * 76, 8 + rand() * 18, 8);
      ctx.fill();
    }

    // Двойная штампованная рамка с объёмным светотеневым кантом
    ctx.strokeStyle = '#f5e4bc';
    ctx.lineWidth = 8;
    ctx.beginPath();
    safeRoundRect(ctx, 34, 34, w - 68, h - 68, 38);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(14, 42, 82, 0.75)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    safeRoundRect(ctx, 50, 50, w - 100, h - 100, 30);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(155, 212, 255, 0.35)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    safeRoundRect(ctx, 55, 55, w - 110, h - 110, 27);
    ctx.stroke();

    // Тонкая декоративная золотая полоска внизу дверцы
    ctx.strokeStyle = 'rgba(232, 189, 85, 0.75)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(92, h - 78);
    ctx.lineTo(w - 92, h - 78);
    ctx.stroke();

    // Мелкие заклёпки по углам рамки
    const rivets = [[66, 92], [w - 66, 92], [66, h - 66], [w - 66, h - 66]];
    for (const [rx, ry] of rivets) {
      ctx.fillStyle = '#0e284c';
      ctx.beginPath();
      ctx.arc(rx + 2, ry + 2, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#68a9ed';
      ctx.beginPath();
      ctx.arc(rx, ry, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#d6ecff';
      ctx.beginPath();
      ctx.arc(rx - 1.5, ry - 1.5, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }, 1, 1, 'mailbox_blue_door');

  // 3b. Внутренняя сторона дверцы (штампованный тёмно-синий металл с рёбрами жёсткости)
  const blueInnerDoorTex = makeCanvasTex(512, 512, 0x1b467a, (ctx, w, h) => {
    const rand = makeRng(4713);
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0.0, '#235591');
    bg.addColorStop(0.55, '#1b4578');
    bg.addColorStop(1.0, '#14355e');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    for (let i = 0; i < 80; i++) {
      ctx.fillStyle = rand() > 0.5 ? 'rgba(115, 175, 240, 0.06)' : 'rgba(8, 22, 46, 0.10)';
      ctx.fillRect(rand() * w, rand() * h, 24 + rand() * 72, 6 + rand() * 14);
    }

    // Внутренний периметр-бортик
    ctx.strokeStyle = '#0e284a';
    ctx.lineWidth = 10;
    ctx.beginPath();
    safeRoundRect(ctx, 26, 26, w - 52, h - 52, 32);
    ctx.stroke();

    // Два штампованных ребра жёсткости внутри дверцы
    for (const ry of [h * 0.36, h * 0.68]) {
      ctx.fillStyle = '#112e54';
      ctx.beginPath();
      safeRoundRect(ctx, 64, ry, w - 128, 24, 10);
      ctx.fill();
      ctx.fillStyle = 'rgba(135, 192, 250, 0.25)';
      ctx.fillRect(74, ry + 3, w - 148, 5);
    }
  }, 1, 1, 'mailbox_blue_inner_door');

  // 4. Тёплый деревянный столб (медовый кедр с волокнами, сучками и фасками)
  const postWoodTex = makeCanvasTex(512, 512, 0x8f5930, (ctx, w, h) => {
    const rand = makeRng(4704);
    const base = ctx.createLinearGradient(0, 0, w, 0);
    base.addColorStop(0.0, '#7c4b26');
    base.addColorStop(0.25, '#9b6336');
    base.addColorStop(0.55, '#8c552b');
    base.addColorStop(0.82, '#a36b3d');
    base.addColorStop(1.0, '#7a4925');
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, w, h);

    for (let i = 0; i < 220; i++) {
      const x = rand() * w;
      const lw = 1.5 + rand() * 4.5;
      ctx.strokeStyle = rand() > 0.45
        ? `rgba(62, 34, 14, ${(0.12 + rand() * 0.22).toFixed(3)})`
        : `rgba(218, 165, 108, ${(0.10 + rand() * 0.16).toFixed(3)})`;
      ctx.lineWidth = lw;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.bezierCurveTo(
        x + (rand() - 0.5) * 18, h * 0.33,
        x + (rand() - 0.5) * 18, h * 0.66,
        x + (rand() - 0.5) * 8, h
      );
      ctx.stroke();
    }

    for (let k = 0; k < 4; k++) {
      const kx = 60 + rand() * (w - 120);
      const ky = 60 + rand() * (h - 120);
      const krx = 12 + rand() * 10;
      const kry = 22 + rand() * 16;
      for (let ring = 3; ring >= 1; ring--) {
        ctx.strokeStyle = ring === 1 ? '#45240e' : 'rgba(72, 38, 16, 0.55)';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.ellipse(kx, ky, krx * ring * 0.55, kry * ring * 0.55, 0.08, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = '#4e2a12';
      ctx.beginPath();
      ctx.ellipse(kx, ky, krx * 0.35, kry * 0.35, 0.08, 0, Math.PI * 2);
      ctx.fill();
    }
  }, 1, 2, 'mailbox_post_wood');

  // 5. Красный почтовый флажок (насыщенная алая эмаль с кремовой каймой)
  const redFlagTex = makeCanvasTex(256, 256, 0xd9342b, (ctx, w, h) => {
    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0.0, '#ef4a3f');
    bg.addColorStop(0.55, '#d63027');
    bg.addColorStop(1.0, '#a61e18');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = '#fdf0d2';
    ctx.lineWidth = 10;
    ctx.strokeRect(18, 18, w - 36, h - 36);

    ctx.fillStyle = 'rgba(255, 240, 215, 0.30)';
    ctx.beginPath();
    ctx.ellipse(w * 0.35, h * 0.3, 46, 18, -0.35, 0, Math.PI * 2);
    ctx.fill();
  }, 1, 1, 'mailbox_red_flag');

  // 6. Свёрнутая деревенская газета «ВЕСТНИК ХУТОРА»
  const newspaperTex = makeCanvasTex(512, 256, 0xebe0c5, (ctx, w, h) => {
    const rand = makeRng(4706);
    ctx.fillStyle = '#ece2c8';
    ctx.fillRect(0, 0, w, h);

    for (let i = 0; i < 180; i++) {
      ctx.fillStyle = rand() > 0.5 ? 'rgba(140, 122, 92, 0.08)' : 'rgba(255, 250, 238, 0.14)';
      ctx.fillRect(rand() * w, rand() * h, 6 + rand() * 18, 4 + rand() * 10);
    }

    ctx.fillStyle = '#2d2620';
    ctx.fillRect(20, 16, w - 40, 6);
    ctx.fillRect(20, 66, w - 40, 3);
    ctx.font = '900 32px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('ВЕСТНИК ХУТОРА', w * 0.5, 52);

    ctx.fillStyle = '#5c5246';
    for (let col = 0; col < 3; col++) {
      const cx = 26 + col * 158;
      if (col === 1) {
        ctx.fillStyle = '#8b9978';
        ctx.fillRect(cx, 82, 138, 66);
        ctx.strokeStyle = '#2d2620';
        ctx.lineWidth = 2;
        ctx.strokeRect(cx, 82, 138, 66);
        ctx.fillStyle = '#5c5246';
        for (let row = 0; row < 6; row++) {
          ctx.fillRect(cx, 160 + row * 12, 118 + (row % 2) * 18, 5);
        }
      } else {
        for (let row = 0; row < 12; row++) {
          ctx.fillRect(cx, 84 + row * 12, 112 + ((row + col) % 3) * 10, 5);
        }
      }
    }
  }, 1, 1, 'mailbox_newspaper');

  // 6b. Спиральный торец свёрнутой газеты (видны слои бумаги)
  const newspaperEndTex = makeCanvasTex(256, 256, 0xe8ddc0, (ctx, w, h) => {
    ctx.fillStyle = '#e8ddc0';
    ctx.fillRect(0, 0, w, h);
    const cx = w * 0.5;
    const cy = h * 0.5;
    ctx.strokeStyle = '#7c705d';
    ctx.lineWidth = 5;
    ctx.beginPath();
    for (let a = 0; a < Math.PI * 8; a += 0.15) {
      const rad = 10 + a * 4.4;
      const px = cx + Math.cos(a) * rad;
      const py = cy + Math.sin(a) * rad;
      if (a === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.fillStyle = '#4f463a';
    ctx.beginPath();
    ctx.arc(cx, cy, 11, 0, Math.PI * 2);
    ctx.fill();
  }, 1, 1, 'mailbox_newspaper_end');

  // 7. Конверт письма с авиа-полосой, маркой и красной сургучной печатью
  const envelopeTex = makeCanvasTex(512, 320, 0xf8eed6, (ctx, w, h) => {
    ctx.fillStyle = '#faf0d7';
    ctx.fillRect(0, 0, w, h);

    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, 'rgba(255, 252, 240, 0.5)');
    g.addColorStop(1, 'rgba(205, 178, 128, 0.35)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    const stripeW = 28;
    for (let x = 0; x < w; x += stripeW * 2) {
      ctx.fillStyle = '#d43d35';
      ctx.fillRect(x, 0, stripeW * 0.7, 14);
      ctx.fillRect(x, h - 14, stripeW * 0.7, 14);
      ctx.fillStyle = '#2764ad';
      ctx.fillRect(x + stripeW, 0, stripeW * 0.7, 14);
      ctx.fillRect(x + stripeW, h - 14, stripeW * 0.7, 14);
    }

    ctx.strokeStyle = '#bda67c';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(14, 18);
    ctx.lineTo(w * 0.5, h * 0.56);
    ctx.lineTo(w - 14, 18);
    ctx.stroke();

    ctx.fillStyle = '#e7f1fb';
    ctx.fillRect(w - 94, 28, 66, 78);
    ctx.strokeStyle = '#2b6cb8';
    ctx.lineWidth = 4;
    ctx.strokeRect(w - 94, 28, 66, 78);
    ctx.fillStyle = '#e5a938';
    ctx.beginPath();
    ctx.arc(w - 61, 67, 18, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#4a3d31';
    ctx.fillRect(46, h * 0.64, 190, 8);
    ctx.fillRect(46, h * 0.74, 235, 8);
    ctx.fillRect(46, h * 0.84, 150, 8);

    ctx.fillStyle = '#991b16';
    ctx.beginPath();
    ctx.arc(w * 0.5 + 3, h * 0.55 + 3, 28, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d9332b';
    ctx.beginPath();
    ctx.arc(w * 0.5, h * 0.55, 27, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#f2b84b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(w * 0.5, h * 0.55, 16, 0, Math.PI * 2);
    ctx.stroke();
  }, 1, 1, 'mailbox_envelope');

  // 7b. Крафтовый почтовый пакет с бечёвкой и зелёной маркой
  const kraftParcelTex = makeCanvasTex(512, 320, 0xd1a974, (ctx, w, h) => {
    ctx.fillStyle = '#d4ab76';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#9e7542';
    ctx.lineWidth = 6;
    ctx.strokeRect(10, 10, w - 20, h - 20);
    // Крест из бечёвки
    ctx.strokeStyle = '#f2e0b6';
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(w * 0.5, 0);
    ctx.lineTo(w * 0.5, h);
    ctx.moveTo(0, h * 0.5);
    ctx.lineTo(w, h * 0.5);
    ctx.stroke();
    // Наклейка-адрес
    ctx.fillStyle = '#fbf3de';
    ctx.fillRect(36, 36, 170, 96);
    ctx.strokeStyle = '#5c462c';
    ctx.lineWidth = 3;
    ctx.strokeRect(36, 36, 170, 96);
    ctx.fillStyle = '#5c462c';
    ctx.fillRect(52, 58, 128, 7);
    ctx.fillRect(52, 78, 140, 7);
    ctx.fillRect(52, 98, 98, 7);
    // Зелёная марка
    ctx.fillStyle = '#4a9454';
    ctx.fillRect(w - 92, 32, 58, 68);
    ctx.strokeStyle = '#fbf3de';
    ctx.lineWidth = 4;
    ctx.strokeRect(w - 92, 32, 58, 68);
  }, 1, 1, 'mailbox_kraft_parcel');

  // 8. Булыжное основание с мхом и тёплым раствором
  const stoneBaseTex = makeCanvasTex(512, 512, 0x868176, (ctx, w, h) => {
    const rand = makeRng(4708);
    ctx.fillStyle = '#5e594f';
    ctx.fillRect(0, 0, w, h);

    const rows = 5;
    const rowH = h / rows;
    for (let r = 0; r < rows; r++) {
      let x = (r % 2) * -36;
      while (x < w + 40) {
        const sw = 74 + rand() * 54;
        const sh = rowH - 8;
        const shade = Math.round(115 + rand() * 45);
        const warm = Math.round(shade * 0.96);
        const cool = Math.round(shade * 0.88);
        ctx.fillStyle = `rgb(${shade},${warm},${cool})`;
        ctx.beginPath();
        safeRoundRect(ctx, x + 4, r * rowH + 4, sw - 8, sh, 16);
        ctx.fill();
        ctx.strokeStyle = '#3b3731';
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.fillStyle = 'rgba(255, 248, 232, 0.22)';
        ctx.beginPath();
        safeRoundRect(ctx, x + 12, r * rowH + 9, sw - 26, 12, 6);
        ctx.fill();
        x += sw;
      }
    }

    for (let m = 0; m < 28; m++) {
      const mx = rand() * w;
      const my = rand() * h;
      ctx.fillStyle = `rgba(92, 148, 62, ${(0.28 + rand() * 0.34).toFixed(2)})`;
      ctx.beginPath();
      ctx.ellipse(mx, my, 12 + rand() * 22, 7 + rand() * 14, rand() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }
  }, 2, 1, 'mailbox_stone_base');

  // 9. Подвесная табличка «ПОЧТА» под ящиком
  const hangingSignTex = makeCanvasTex(512, 192, 0xf6ebd0, (ctx, w, h) => {
    ctx.fillStyle = '#f6ebd0';
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = '#1f5da6';
    ctx.lineWidth = 14;
    ctx.beginPath();
    safeRoundRect(ctx, 14, 14, w - 28, h - 28, 22);
    ctx.stroke();

    ctx.strokeStyle = '#d4a23b';
    ctx.lineWidth = 4;
    ctx.beginPath();
    safeRoundRect(ctx, 28, 28, w - 56, h - 56, 12);
    ctx.stroke();

    ctx.font = '900 84px "Trebuchet MS", "Arial Black", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#184b8a';
    ctx.fillText('ПОЧТА', w * 0.5, h * 0.54);
  }, 1, 1, 'mailbox_hanging_sign');

  // 10. Эмалированный номерок «№ 1» на деревянном столбе
  const numberPlateTex = makeCanvasTex(256, 160, 0x1d589e, (ctx, w, h) => {
    ctx.fillStyle = '#1d589e';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#f6ebd0';
    ctx.lineWidth = 10;
    ctx.beginPath();
    safeRoundRect(ctx, 12, 12, w - 24, h - 24, 28);
    ctx.stroke();
    ctx.font = '900 76px "Trebuchet MS", "Arial Black", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fdf4db';
    ctx.fillText('№ 1', w * 0.5, h * 0.53);
  }, 1, 1, 'mailbox_number_plate');

  return {
    blueEnamelTex,
    blueSidePlaqueTex,
    blueDoorTex,
    blueInnerDoorTex,
    postWoodTex,
    redFlagTex,
    newspaperTex,
    newspaperEndTex,
    envelopeTex,
    kraftParcelTex,
    stoneBaseTex,
    hangingSignTex,
    numberPlateTex
  };
}

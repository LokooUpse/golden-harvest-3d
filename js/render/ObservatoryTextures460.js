// Процедурные мультяшные hand-painted текстуры для обсерватории «Звёздный Колос» v4.6.5.
// 11 специализированных текстур (включая тёсаный известняк для карнизов, кованый чугун и терракоту),
// сбалансированная экспозиция под солнце, бесшовное тайлирование и поддержка headless Node fallback.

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
    ctx.rect(x, y, w, h);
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

function drawWrappedRect(ctx, w, h, x, y, bw, bh, r, drawBody) {
  const offsets = [0];
  if (x + bw > w) offsets.push(-w);
  if (x < 0) offsets.push(w);
  for (const ox of offsets) {
    drawBody(x + ox, y, bw, bh, r);
  }
}

export function createObservatoryTextures460() {
  // 1. Тёплая мультяшная каменная кладка (сбалансированный контраст, без «зебры»)
  const stoneTex = makeCanvasTex(512, 512, 0xcabca2, (ctx, w, h) => {
    const rand = makeRng(4207);
    ctx.fillStyle = '#716556';
    ctx.fillRect(0, 0, w, h);

    const rows = 8;
    const rh = h / rows;
    const palette = ['#cfc2a9', '#c4b69b', '#b8a98e', '#d6cab2', '#ad9e84', '#c9baa0'];

    for (let r = 0; r < rows; r++) {
      const cols = r % 3 === 0 ? 4 : 5;
      const cw = w / cols;
      const rowOff = (r % 2) * (cw * 0.52) + ((r % 3) * 14);
      for (let c = -1; c <= cols; c++) {
        const jitterW = (rand() - 0.5) * 6;
        const x = c * cw + rowOff + 3;
        const y = r * rh + 3;
        const bw = cw - 6 + jitterW * 0.25;
        const bh = rh - 6;
        const baseCol = palette[Math.floor(rand() * palette.length)];
        const crackSeed = rand();
        const mossSeed = rand();
        const speckles = [];
        for (let s = 0; s < 8; s++) {
          speckles.push([rand(), rand(), 1.2 + rand() * 2.2, rand() > 0.5]);
        }

        drawWrappedRect(ctx, w, h, x, y, bw, bh, 7, (dx, dy, dw, dh, rad) => {
          ctx.fillStyle = baseCol;
          ctx.beginPath();
          safeRoundRect(ctx, dx, dy, dw, dh, rad);
          ctx.fill();

          const g = ctx.createLinearGradient(dx, dy, dx, dy + dh);
          g.addColorStop(0, 'rgba(255, 248, 232, 0.20)');
          g.addColorStop(0.32, 'rgba(255, 248, 232, 0.0)');
          g.addColorStop(0.76, 'rgba(54, 44, 30, 0.04)');
          g.addColorStop(1, 'rgba(48, 38, 26, 0.24)');
          ctx.fillStyle = g;
          ctx.beginPath();
          safeRoundRect(ctx, dx, dy, dw, dh, rad);
          ctx.fill();

          ctx.fillStyle = 'rgba(255, 250, 236, 0.28)';
          ctx.fillRect(dx + 6, dy + 3, dw - 14, 3.5);

          for (const [sx, sy, sr, isLight] of speckles) {
            ctx.fillStyle = isLight ? 'rgba(255,248,230,0.20)' : 'rgba(68,54,40,0.18)';
            ctx.beginPath();
            ctx.arc(dx + 8 + sx * (dw - 16), dy + 8 + sy * (dh - 16), sr, 0, Math.PI * 2);
            ctx.fill();
          }

          if (crackSeed > 0.72) {
            ctx.strokeStyle = 'rgba(58, 48, 36, 0.34)';
            ctx.lineWidth = 1.3;
            ctx.beginPath();
            const cx0 = dx + dw * (0.28 + (crackSeed - 0.72) * 1.4);
            ctx.moveTo(cx0, dy + 5);
            ctx.lineTo(cx0 + 4, dy + dh * 0.45);
            ctx.lineTo(cx0 - 3, dy + dh * 0.76);
            ctx.stroke();
          }

          ctx.strokeStyle = 'rgba(48, 39, 28, 0.42)';
          ctx.lineWidth = 2.0;
          ctx.beginPath();
          safeRoundRect(ctx, dx, dy, dw, dh, rad);
          ctx.stroke();

          if (mossSeed > 0.80) {
            ctx.fillStyle = 'rgba(84, 134, 58, 0.76)';
            ctx.beginPath();
            ctx.arc(dx + 8, dy + dh - 1, 6.2, 0, Math.PI * 2);
            ctx.arc(dx + 16, dy + dh + 1, 4.8, 0, Math.PI * 2);
            ctx.fill();
          }
        });
      }
    }
  }, 2.5, 2, 'stoneTex');

  // 2. Гладкий тёсаный известняк для карнизов, арок, бордюров и тумб (без мелкой кирпичной сетки!)
  const trimStoneTex = makeCanvasTex(512, 512, 0xcabca4, (ctx, w, h) => {
    const rand = makeRng(6113);
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#cfc3ac');
    g.addColorStop(0.5, '#c2b49b');
    g.addColorStop(1, '#cabda5');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    // Мягкая пятнистость натурального камня
    for (let i = 0; i < 65; i++) {
      const px = rand() * w;
      const py = rand() * h;
      const pr = 14 + rand() * 38;
      const pg = ctx.createRadialGradient(px, py, 1, px, py, pr);
      if (rand() > 0.5) {
        pg.addColorStop(0, 'rgba(255, 248, 234, 0.14)');
        pg.addColorStop(1, 'rgba(255, 248, 234, 0.0)');
      } else {
        pg.addColorStop(0, 'rgba(72, 60, 44, 0.12)');
        pg.addColorStop(1, 'rgba(72, 60, 44, 0.0)');
      }
      ctx.fillStyle = pg;
      ctx.beginPath();
      ctx.arc(px, py, pr, 0, Math.PI * 2);
      ctx.fill();
    }

    // Редкие широкие швы плит и следы каменотёсного резца
    ctx.strokeStyle = 'rgba(64, 52, 38, 0.24)';
    ctx.lineWidth = 2.5;
    for (let y = 128; y < h; y += 128) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
    for (let i = 0; i < 140; i++) {
      const cx = rand() * w;
      const cy = rand() * h;
      ctx.strokeStyle = rand() > 0.5 ? 'rgba(255,248,232,0.12)' : 'rgba(64,52,38,0.10)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + 8 + rand() * 14, cy + (rand() - 0.5) * 3);
      ctx.stroke();
    }
  }, 1, 1, 'trimStoneTex');

  // 3. Мощёный двор — тёплый песчаник и округлые плиты без ослепительного белого контраста
  const cobbleTex = makeCanvasTex(512, 512, 0xb0a189, (ctx, w, h) => {
    const rand = makeRng(1337);
    ctx.fillStyle = '#736857';
    ctx.fillRect(0, 0, w, h);

    for (let i = 0; i < 200; i++) {
      ctx.fillStyle = rand() > 0.5 ? 'rgba(136,124,104,0.38)' : 'rgba(54,46,36,0.28)';
      ctx.beginPath();
      ctx.arc(rand() * w, rand() * h, 1 + rand() * 2, 0, Math.PI * 2);
      ctx.fill();
    }

    const cols = 6;
    const rows = 6;
    const cw = w / cols;
    const rh = h / rows;
    const tones = ['#baab92', '#ad9e84', '#a19278', '#c3b59c', '#b4a58b', '#9b8d75'];

    for (let r = 0; r < rows; r++) {
      const ox = (r % 2) * (cw * 0.5);
      for (let c = -1; c <= cols; c++) {
        const pad = 4 + rand() * 2.5;
        const x = c * cw + ox + pad;
        const y = r * rh + pad;
        const bw = cw - pad * 2;
        const bh = rh - pad * 2;
        const tone = tones[Math.floor(rand() * tones.length)];
        const hasMoss = rand() > 0.78;
        const spots = [];
        for (let s = 0; s < 5; s++) spots.push([rand(), rand(), 1.4 + rand() * 2.4]);

        drawWrappedRect(ctx, w, h, x, y, bw, bh, 15, (dx, dy, dw, dh, rad) => {
          ctx.fillStyle = 'rgba(42, 34, 24, 0.28)';
          ctx.beginPath();
          safeRoundRect(ctx, dx + 2, dy + 3, dw, dh, rad);
          ctx.fill();

          ctx.fillStyle = tone;
          ctx.beginPath();
          safeRoundRect(ctx, dx, dy, dw, dh, rad);
          ctx.fill();

          const g = ctx.createRadialGradient(dx + dw * 0.35, dy + dh * 0.3, 2, dx + dw * 0.5, dy + dh * 0.5, dw * 0.65);
          g.addColorStop(0, 'rgba(255, 248, 232, 0.22)');
          g.addColorStop(0.65, 'rgba(255, 248, 232, 0.0)');
          g.addColorStop(1, 'rgba(54, 44, 30, 0.20)');
          ctx.fillStyle = g;
          ctx.beginPath();
          safeRoundRect(ctx, dx, dy, dw, dh, rad);
          ctx.fill();

          for (const [sx, sy, sr] of spots) {
            ctx.fillStyle = 'rgba(68, 58, 44, 0.18)';
            ctx.beginPath();
            ctx.arc(dx + 12 + sx * (dw - 24), dy + 12 + sy * (dh - 24), sr, 0, Math.PI * 2);
            ctx.fill();
          }

          ctx.strokeStyle = 'rgba(48, 39, 28, 0.42)';
          ctx.lineWidth = 2.0;
          ctx.beginPath();
          safeRoundRect(ctx, dx, dy, dw, dh, rad);
          ctx.stroke();

          if (hasMoss) {
            ctx.fillStyle = 'rgba(84, 134, 56, 0.68)';
            ctx.beginPath();
            ctx.arc(dx + dw - 5, dy + dh - 3, 5.5, 0, Math.PI * 2);
            ctx.fill();
          }
        });
      }
    }
  }, 3, 3, 'cobbleTex');

  // 4. Состаренные дубовые доски с волокнами, сучками, поперечными стыками и коваными гвоздями
  const timberTex = makeCanvasTex(512, 512, 0xa87140, (ctx, w, h) => {
    const rand = makeRng(7711);
    ctx.fillStyle = '#4e2c14';
    ctx.fillRect(0, 0, w, h);

    const planks = 6;
    const pw = w / planks;
    const woodTones = ['#b07640', '#9f6837', '#bc824a', '#955f30', '#a9713d', '#a46c39'];

    for (let i = 0; i < planks; i++) {
      const px = i * pw + 2;
      const bw = pw - 4;
      ctx.fillStyle = woodTones[i % woodTones.length];
      ctx.fillRect(px, 0, bw, h);

      const g = ctx.createLinearGradient(px, 0, px + bw, 0);
      g.addColorStop(0, 'rgba(255, 232, 196, 0.20)');
      g.addColorStop(0.15, 'rgba(255, 232, 196, 0.0)');
      g.addColorStop(0.85, 'rgba(32, 16, 6, 0.0)');
      g.addColorStop(1, 'rgba(32, 16, 6, 0.28)');
      ctx.fillStyle = g;
      ctx.fillRect(px, 0, bw, h);

      for (let f = 0; f < 10; f++) {
        const fx = px + 5 + (f / 9) * (bw - 10);
        ctx.strokeStyle = f % 2 === 0 ? 'rgba(56, 28, 10, 0.26)' : 'rgba(255, 224, 178, 0.12)';
        ctx.lineWidth = 1.2 + (f % 3) * 0.5;
        ctx.beginPath();
        ctx.moveTo(fx, 0);
        const shift = (rand() - 0.5) * 10;
        ctx.bezierCurveTo(fx + shift, h * 0.33, fx - shift, h * 0.66, fx, h);
        ctx.stroke();
      }

      for (let k = 0; k < 2; k++) {
        if (rand() > 0.35) {
          const kx = px + bw * (0.28 + rand() * 0.44);
          const ky = h * (0.18 + k * 0.46 + rand() * 0.18);
          for (let kr = 3; kr >= 1; kr--) {
            ctx.strokeStyle = kr === 1 ? 'rgba(42, 20, 8, 0.58)' : 'rgba(64, 34, 14, 0.30)';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.ellipse(kx, ky, kr * 4.2, kr * 9.0, 0, 0, Math.PI * 2);
            ctx.stroke();
          }
          ctx.fillStyle = 'rgba(46, 22, 10, 0.50)';
          ctx.beginPath();
          ctx.ellipse(kx, ky, 3.2, 6.0, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      const jointY = ((i * 157 + 90) % (h - 90)) + 45;
      ctx.fillStyle = 'rgba(34, 16, 6, 0.62)';
      ctx.fillRect(px, jointY, bw, 3);
      ctx.fillStyle = 'rgba(255, 228, 188, 0.18)';
      ctx.fillRect(px, jointY + 3, bw, 2);

      for (const ny of [jointY - 12, jointY + 14]) {
        for (const nx of [px + 14, px + bw - 14]) {
          ctx.fillStyle = '#2a221d';
          ctx.beginPath();
          ctx.arc(nx, ny, 3.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = 'rgba(220, 210, 195, 0.34)';
          ctx.beginPath();
          ctx.arc(nx - 1, ny - 1, 1.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      ctx.fillStyle = 'rgba(28, 14, 6, 0.64)';
      ctx.fillRect(i * pw, 0, 3, h);
    }
  }, 3, 2, 'timberTex');

  // 5. Патинированная медь купола с потёками вердигриса, чеканкой, швами и заклёпками
  const copperTex = makeCanvasTex(512, 512, 0x4ca696, (ctx, w, h) => {
    const rand = makeRng(9091);
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#6dc0ae');
    grad.addColorStop(0.45, '#479b8a');
    grad.addColorStop(0.82, '#357b6e');
    grad.addColorStop(1, '#275e54');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    for (let i = 0; i < 42; i++) {
      const px = rand() * w;
      const py = rand() * h;
      const pr = 16 + rand() * 44;
      const isPatina = rand() > 0.32;
      const pg = ctx.createRadialGradient(px, py, 2, px, py, pr);
      if (isPatina) {
        pg.addColorStop(0, 'rgba(148, 232, 210, 0.22)');
        pg.addColorStop(1, 'rgba(148, 232, 210, 0.0)');
      } else {
        pg.addColorStop(0, 'rgba(142, 96, 54, 0.20)');
        pg.addColorStop(1, 'rgba(142, 96, 54, 0.0)');
      }
      ctx.fillStyle = pg;
      ctx.beginPath();
      ctx.arc(px, py, pr, 0, Math.PI * 2);
      ctx.fill();
    }

    const strips = 8;
    const sw = w / strips;
    const rows = 4;
    const rh = h / rows;

    for (let i = 0; i < strips; i++) {
      const sx = i * sw;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)';
      ctx.fillRect(sx, 0, sw, h);

      ctx.fillStyle = 'rgba(16, 44, 38, 0.52)';
      ctx.fillRect(sx, 0, 3.2, h);
      ctx.fillStyle = 'rgba(198, 250, 236, 0.28)';
      ctx.fillRect(sx + 3.2, 0, 2.2, h);

      for (let r = 0; r < rows; r++) {
        const yy = (r * rh + (i % 2) * (rh * 0.5)) % h;
        ctx.fillStyle = 'rgba(16, 44, 38, 0.40)';
        ctx.fillRect(sx, yy, sw, 2.4);
        ctx.fillStyle = 'rgba(198, 250, 236, 0.22)';
        ctx.fillRect(sx, yy + 2.4, sw, 1.8);
      }

      for (let y = 18; y < h; y += 32) {
        const rx = sx + 10;
        const drip = ctx.createLinearGradient(rx, y, rx, y + 20);
        drip.addColorStop(0, 'rgba(164, 240, 220, 0.30)');
        drip.addColorStop(1, 'rgba(164, 240, 220, 0.0)');
        ctx.fillStyle = drip;
        ctx.fillRect(rx - 2, y, 4, 20);

        ctx.fillStyle = 'rgba(14, 38, 32, 0.58)';
        ctx.beginPath();
        ctx.arc(rx + 1.2, y + 1.5, 3.0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#99e4cf';
        ctx.beginPath();
        ctx.arc(rx, y, 2.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }, 2, 1, 'copperTex');

  // 6. Орнаментальная старинная звёздная карта на пюпитре (1024×512)
  const chartTex = makeCanvasTex(1024, 512, 0x1b2b4d, (ctx, w, h) => {
    const rand = makeRng(2026);
    const bg = ctx.createRadialGradient(w * 0.5, h * 0.5, 30, w * 0.5, h * 0.5, w * 0.62);
    bg.addColorStop(0, '#243f74');
    bg.addColorStop(0.6, '#17294d');
    bg.addColorStop(1, '#0d172e');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    ctx.save();
    ctx.translate(w * 0.5, h * 0.5);
    ctx.rotate(-0.32);
    const mw = ctx.createLinearGradient(0, -110, 0, 110);
    mw.addColorStop(0, 'rgba(110, 165, 255, 0.0)');
    mw.addColorStop(0.5, 'rgba(145, 195, 255, 0.24)');
    mw.addColorStop(1, 'rgba(110, 165, 255, 0.0)');
    ctx.fillStyle = mw;
    ctx.fillRect(-w * 0.6, -110, w * 1.2, 220);
    ctx.restore();

    for (let i = 0; i < 180; i++) {
      const sx = 28 + rand() * (w - 56);
      const sy = 28 + rand() * (h - 56);
      const sr = 0.8 + rand() * 2.0;
      ctx.fillStyle = rand() > 0.3 ? 'rgba(255, 245, 200, 0.72)' : 'rgba(170, 215, 255, 0.68)';
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.strokeStyle = '#ebc058';
    ctx.lineWidth = 8;
    ctx.strokeRect(14, 14, w - 28, h - 28);
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = 'rgba(235, 192, 88, 0.58)';
    ctx.strokeRect(28, 28, w - 56, h - 56);

    for (const [ux, uy] of [[36, 36], [w - 36, 36], [36, h - 36], [w - 36, h - 36]]) {
      ctx.fillStyle = '#f2cc68';
      ctx.beginPath();
      ctx.arc(ux, uy, 9, 0, Math.PI * 2);
      ctx.fill();
    }

    const cx = w * 0.5;
    const cy = h * 0.5;
    for (const [rad, lw, alpha] of [[78, 2.2, 0.55], [156, 2.8, 0.68], [218, 3.2, 0.78]]) {
      ctx.strokeStyle = `rgba(238, 196, 94, ${alpha})`;
      ctx.lineWidth = lw;
      ctx.beginPath();
      ctx.arc(cx, cy, rad, 0, Math.PI * 2);
      ctx.stroke();
    }
    for (let t = 0; t < 36; t++) {
      const a = (t / 36) * Math.PI * 2;
      const len = t % 3 === 0 ? 14 : 7;
      ctx.strokeStyle = 'rgba(240, 202, 106, 0.72)';
      ctx.lineWidth = t % 3 === 0 ? 2.4 : 1.4;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * (218 - len), cy + Math.sin(a) * (218 - len));
      ctx.lineTo(cx + Math.cos(a) * 218, cy + Math.sin(a) * 218);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(235, 192, 88, 0.36)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(32, cy); ctx.lineTo(w - 32, cy);
    ctx.moveTo(cx, 32); ctx.lineTo(cx, h - 32);
    ctx.stroke();

    const constellations = [
      [[150, 140], [225, 112], [295, 165], [248, 240], [178, 215], [150, 140]],
      [[720, 128], [798, 98], [866, 162], [812, 248], [735, 224]],
      [[190, 345], [268, 322], [326, 378], [242, 412]],
      [[698, 336], [768, 310], [840, 355], [790, 410]],
      [[468, 348], [512, 272], [556, 196], [512, 134], [472, 198], [512, 272]]
    ];
    ctx.strokeStyle = 'rgba(255, 228, 132, 0.72)';
    ctx.lineWidth = 2.6;
    for (const poly of constellations) {
      ctx.beginPath();
      for (let i = 0; i < poly.length; i++) {
        if (i === 0) ctx.moveTo(poly[i][0], poly[i][1]);
        else ctx.lineTo(poly[i][0], poly[i][1]);
      }
      ctx.stroke();
      for (const [px, py] of poly) {
        const sg = ctx.createRadialGradient(px, py, 1, px, py, 14);
        sg.addColorStop(0, 'rgba(255, 248, 200, 0.95)');
        sg.addColorStop(0.4, 'rgba(255, 215, 110, 0.45)');
        sg.addColorStop(1, 'rgba(255, 215, 110, 0.0)');
        ctx.fillStyle = sg;
        ctx.beginPath();
        ctx.arc(px, py, 14, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#fff9d6';
        ctx.beginPath();
        ctx.arc(px, py, 4.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }, 1, 1, 'chartTex');

  // 7. Полированная антикварная латунь
  const brassTex = makeCanvasTex(256, 256, 0xe2ab3e, (ctx, w, h) => {
    const rand = makeRng(3141);
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#efc252');
    g.addColorStop(0.35, '#dba032');
    g.addColorStop(0.7, '#c28820');
    g.addColorStop(1, '#e5b446');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    for (let i = 0; i < 110; i++) {
      const y = rand() * h;
      ctx.strokeStyle = rand() > 0.5 ? 'rgba(255, 246, 205, 0.14)' : 'rgba(92, 58, 12, 0.14)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y + (rand() - 0.5) * 3);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(92, 56, 10, 0.34)';
    ctx.lineWidth = 2;
    ctx.strokeRect(4, 10, w - 8, h - 20);
    for (let x = 16; x < w; x += 32) {
      ctx.fillStyle = 'rgba(255, 245, 198, 0.45)';
      ctx.beginPath();
      ctx.arc(x, 18, 2.2, 0, Math.PI * 2);
      ctx.arc(x, h - 18, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }, 2, 2, 'brassTex');

  // 8. Лакированный махагони для трубы рефрактора и пюпитра
  const mahoganyTex = makeCanvasTex(256, 256, 0x762b1b, (ctx, w, h) => {
    const rand = makeRng(5521);
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#853220');
    g.addColorStop(0.5, '#6b2517');
    g.addColorStop(1, '#7c2d1c');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    for (let i = 0; i < 48; i++) {
      const x = (i / 48) * w;
      ctx.strokeStyle = i % 3 === 0 ? 'rgba(240, 145, 95, 0.16)' : 'rgba(38, 10, 4, 0.28)';
      ctx.lineWidth = 1.5 + (i % 2);
      ctx.beginPath();
      ctx.moveTo(x, 0);
      const bend = (rand() - 0.5) * 14;
      ctx.bezierCurveTo(x + bend, h * 0.35, x - bend, h * 0.7, x, h);
      ctx.stroke();
    }
  }, 2, 1, 'mahoganyTex');

  // 9. Состаренный астрономический пергамент со схемами орбит
  const parchmentTex = makeCanvasTex(256, 256, 0xf2e2be, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w * 0.5, h * 0.5, 20, w * 0.5, h * 0.5, w * 0.7);
    g.addColorStop(0, '#f5e6c4');
    g.addColorStop(0.75, '#e6d2a4');
    g.addColorStop(1, '#c9b07e');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = 'rgba(92, 62, 34, 0.45)';
    ctx.lineWidth = 2;
    ctx.strokeRect(14, 14, w - 28, h - 28);

    ctx.strokeStyle = 'rgba(78, 52, 28, 0.52)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(w * 0.34, h * 0.42, 46, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(w * 0.34, h * 0.42, 24, 0, Math.PI * 2);
    ctx.stroke();

    for (let row = 0; row < 7; row++) {
      const y = 44 + row * 24;
      const x0 = row < 5 ? w * 0.58 : 30;
      const x1 = w - 28 - (row % 3) * 18;
      ctx.beginPath();
      ctx.moveTo(x0, y);
      ctx.lineTo(x1, y);
      ctx.stroke();
    }
  }, 1, 1, 'parchmentTex');

  // 10. Кованый чугун / тёмная сталь (створки купола, фонари, цепи, ограда, петли)
  const ironTex = makeCanvasTex(256, 256, 0x323740, (ctx, w, h) => {
    const rand = makeRng(8842);
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#3e4450');
    g.addColorStop(0.5, '#2d323b');
    g.addColorStop(1, '#393e48');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    // Молотковая фактура ковки
    for (let i = 0; i < 90; i++) {
      const px = rand() * w;
      const py = rand() * h;
      const pr = 4 + rand() * 12;
      ctx.fillStyle = rand() > 0.48 ? 'rgba(130, 145, 168, 0.10)' : 'rgba(14, 16, 20, 0.18)';
      ctx.beginPath();
      ctx.arc(px, py, pr, 0, Math.PI * 2);
      ctx.fill();
    }
    // Полосы стыков и мелкие заклёпки
    for (let x = 64; x < w; x += 64) {
      ctx.fillStyle = 'rgba(12, 14, 18, 0.42)';
      ctx.fillRect(x, 0, 2, h);
      ctx.fillStyle = 'rgba(165, 180, 204, 0.16)';
      ctx.fillRect(x + 2, 0, 1.5, h);
      for (let y = 20; y < h; y += 36) {
        ctx.fillStyle = 'rgba(180, 194, 214, 0.30)';
        ctx.beginPath();
        ctx.arc(x + 8, y, 2.0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }, 2, 2, 'ironTex');

  // 11. Обожжённая терракота с кольцами гончарного круга (вазоны и ящики для цветов)
  const terracottaTex = makeCanvasTex(256, 256, 0xb85d3b, (ctx, w, h) => {
    const rand = makeRng(4419);
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#c86c48');
    g.addColorStop(0.5, '#b45937');
    g.addColorStop(1, '#96472a');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    // Горизонтальные бороздки гончарного круга
    for (let y = 8; y < h; y += 16) {
      ctx.fillStyle = y % 32 === 0 ? 'rgba(255, 206, 175, 0.16)' : 'rgba(62, 24, 12, 0.16)';
      ctx.fillRect(0, y, w, 3);
    }
    for (let i = 0; i < 80; i++) {
      ctx.fillStyle = rand() > 0.5 ? 'rgba(255, 212, 184, 0.18)' : 'rgba(58, 22, 10, 0.20)';
      ctx.beginPath();
      ctx.arc(rand() * w, rand() * h, 1 + rand() * 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }, 1, 1, 'terracottaTex');

  return {
    stoneTex,
    trimStoneTex,
    cobbleTex,
    timberTex,
    copperTex,
    chartTex,
    brassTex,
    mahoganyTex,
    parchmentTex,
    ironTex,
    terracottaTex
  };
}

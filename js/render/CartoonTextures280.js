// Процедурные мультяшные текстуры материалов v2.8.0 (Canvas2D)
// Покрывают пугала, 3 стиля забора хаба, доску достижений, аватара в коопе, трактор, комбайн и прицеп.

import * as THREE from 'three';

function makeCanvas(w, h) {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function finalizeTex(canvas, { repeat = [1, 1], anisotropy = 4 } = {}) {
  if (!canvas) {
    const data = new Uint8Array([255, 255, 255, 255]);
    const t = new THREE.DataTexture(data, 1, 1, THREE.RGBAFormat);
    t.needsUpdate = true;
    return t;
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat[0], repeat[1]);
  tex.anisotropy = Math.min(16, Math.max(1, anisotropy));
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w * 0.5, h * 0.5);
  ctx.beginPath();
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

function paintCanvas(sz, fn, opts) {
  const c = makeCanvas(sz, sz);
  if (c) {
    const ctx = c.getContext('2d');
    if (ctx) fn(ctx, sz);
  }
  return finalizeTex(c, opts);
}

function makeEnamelPanel(baseHex, darkHex, lightHex, seed, anisotropy, isCombine = false) {
  return paintCanvas(256, (ctx, sz) => {
    const rng = makeRng(seed);
    const g = ctx.createLinearGradient(0, 0, 0, sz);
    g.addColorStop(0, lightHex);
    g.addColorStop(0.28, baseHex);
    g.addColorStop(1, darkHex);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, sz, sz);

    // Subtle paint micro-grain
    ctx.fillStyle = 'rgba(255,255,255,0.04)';
    for (let i = 0; i < 120; i++) {
      ctx.fillRect(rng() * sz, rng() * sz, 2, 2);
    }

    ctx.strokeStyle = darkHex;
    ctx.lineWidth = 3;
    ctx.strokeRect(6, 6, sz - 12, sz - 12);
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(9, 9);
    ctx.lineTo(sz - 9, 9);
    ctx.stroke();

    if (isCombine) {
      ctx.strokeStyle = darkHex;
      ctx.lineWidth = 2;
      ctx.strokeRect(18, 24, 102, sz - 48);
      ctx.strokeRect(136, 24, sz - 154, sz - 48);
      for (let row = 0; row < 5; row++) {
        const ly = 46 + row * 22;
        ctx.fillStyle = darkHex;
        drawRoundedRect(ctx, 152, ly, sz - 186, 8, 3);
        ctx.fill();
      }
      ctx.fillStyle = darkHex;
      drawRoundedRect(ctx, 94, sz / 2 - 12, 14, 24, 3);
      ctx.fill();
    } else {
      ctx.strokeStyle = darkHex;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(6, sz / 2);
      ctx.lineTo(sz - 6, sz / 2);
      ctx.stroke();
      for (let row = 0; row < 4; row++) {
        const ly = 42 + row * 18;
        ctx.fillStyle = darkHex;
        drawRoundedRect(ctx, 30, ly, 78, 7, 3);
        ctx.fill();
      }
    }

    const rivets = [[18, 18], [sz - 18, 18], [18, sz - 18], [sz - 18, sz - 18]];
    for (const [rx, ry] of rivets) {
      ctx.fillStyle = darkHex;
      ctx.beginPath();
      ctx.arc(rx, ry, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = lightHex;
      ctx.beginPath();
      ctx.arc(rx - 1, ry - 1, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }, { anisotropy });
}

export function createTextures280(anisotropy = 4) {
  const tex = {};

  // --- 1. SCARECROW & SHARED FABRIC / ORGANIC TEXTURES ---
  tex.burlap = paintCanvas(256, (ctx, sz) => {
    const rng = makeRng(101);
    ctx.fillStyle = '#c8a46c';
    ctx.fillRect(0, 0, sz, sz);
    for (let i = 0; i < sz; i += 8) {
      ctx.fillStyle = i % 16 === 0 ? 'rgba(92,62,28,0.22)' : 'rgba(246,220,164,0.16)';
      ctx.fillRect(0, i, sz, 3);
      ctx.fillRect(i, 0, 3, sz);
    }
    for (let i = 0; i < 180; i++) {
      ctx.fillStyle = rng() > 0.5 ? 'rgba(72,46,20,0.18)' : 'rgba(255,232,184,0.15)';
      ctx.fillRect(rng() * sz, rng() * sz, 6, 2);
    }
  }, { anisotropy });

  tex.strawHat = paintCanvas(256, (ctx, sz) => {
    const rng = makeRng(202);
    ctx.fillStyle = '#e8bf54';
    ctx.fillRect(0, 0, sz, sz);
    for (let y = 0; y < sz; y += 10) {
      ctx.fillStyle = y % 20 === 0 ? '#d2a238' : '#f4d26a';
      ctx.fillRect(0, y, sz, 5);
      ctx.strokeStyle = 'rgba(138,94,20,0.38)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(sz, y);
      ctx.stroke();
    }
    for (let x = 0; x < sz; x += 14) {
      ctx.strokeStyle = 'rgba(150,104,24,0.25)';
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + (rng() - 0.5) * 8, sz);
      ctx.stroke();
    }
  }, { anisotropy });

  tex.woodBark = paintCanvas(256, (ctx, sz) => {
    const rng = makeRng(303);
    ctx.fillStyle = '#7c5332';
    ctx.fillRect(0, 0, sz, sz);
    for (let x = 0; x < sz; x += 12) {
      ctx.fillStyle = rng() > 0.5 ? '#684224' : '#946640';
      ctx.fillRect(x, 0, 6, sz);
    }
    ctx.strokeStyle = 'rgba(42,24,12,0.5)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 28; i++) {
      const x = rng() * sz;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + (rng() - 0.5) * 14, sz);
      ctx.stroke();
    }
  }, { anisotropy });

  tex.ropeTwine = paintCanvas(128, (ctx, sz) => {
    ctx.fillStyle = '#c49654';
    ctx.fillRect(0, 0, sz, sz);
    ctx.strokeStyle = '#7e5624';
    ctx.lineWidth = 4;
    for (let i = -sz; i < sz * 2; i += 12) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + sz, sz);
      ctx.stroke();
    }
  }, { anisotropy });

  tex.flannelPlaid = paintCanvas(256, (ctx, sz) => {
    ctx.fillStyle = '#cc382b';
    ctx.fillRect(0, 0, sz, sz);
    for (let i = 0; i < sz; i += 32) {
      ctx.fillStyle = 'rgba(66,18,16,0.45)';
      ctx.fillRect(i, 0, 12, sz);
      ctx.fillRect(0, i, sz, 12);
      ctx.fillStyle = 'rgba(250,224,156,0.55)';
      ctx.fillRect(i + 15, 0, 3, sz);
      ctx.fillRect(0, i + 15, sz, 3);
    }
  }, { anisotropy });

  tex.denim = paintCanvas(256, (ctx, sz) => {
    const rng = makeRng(707);
    ctx.fillStyle = '#335a96';
    ctx.fillRect(0, 0, sz, sz);
    ctx.strokeStyle = 'rgba(180,210,248,0.16)';
    ctx.lineWidth = 2;
    for (let i = -sz; i < sz * 2; i += 8) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + sz, sz);
      ctx.stroke();
    }
    ctx.strokeStyle = '#e8b856';
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 6]);
    ctx.strokeRect(10, 10, sz - 20, sz - 20);
    ctx.setLineDash([]);
    for (let i = 0; i < 80; i++) {
      ctx.fillStyle = 'rgba(24,42,74,0.16)';
      ctx.fillRect(rng() * sz, rng() * sz, 3, 3);
    }
  }, { anisotropy });

  tex.linenBlue = paintCanvas(256, (ctx, sz) => {
    ctx.fillStyle = '#5c92c8';
    ctx.fillRect(0, 0, sz, sz);
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    for (let i = 0; i < sz; i += 6) {
      ctx.fillRect(0, i, sz, 2);
      ctx.fillRect(i, 0, 2, sz);
    }
  }, { anisotropy });

  tex.woolGreen = paintCanvas(256, (ctx, sz) => {
    ctx.fillStyle = '#3c804c';
    ctx.fillRect(0, 0, sz, sz);
    ctx.strokeStyle = 'rgba(24,54,32,0.28)';
    ctx.lineWidth = 3;
    for (let y = 8; y < sz; y += 16) {
      for (let x = 0; x < sz; x += 16) {
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + 8, y + 6);
        ctx.lineTo(x + 16, y);
        ctx.stroke();
      }
    }
  }, { anisotropy });

  tex.bandanaFolk = paintCanvas(256, (ctx, sz) => {
    ctx.fillStyle = '#d6362e';
    ctx.fillRect(0, 0, sz, sz);
    ctx.fillStyle = '#fff3d6';
    for (let y = 16; y < sz; y += 32) {
      for (let x = 16; x < sz; x += 32) {
        ctx.beginPath();
        ctx.arc(x, y, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(x + 16, y + 16, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.strokeStyle = '#fff3d6';
    ctx.lineWidth = 4;
    ctx.strokeRect(10, 10, sz - 20, sz - 20);
  }, { anisotropy });

  tex.pumpkinRind = paintCanvas(256, (ctx, sz) => {
    ctx.fillStyle = '#e87822';
    ctx.fillRect(0, 0, sz, sz);
    for (let x = 0; x < sz; x += 32) {
      ctx.fillStyle = 'rgba(156,56,12,0.34)';
      ctx.fillRect(x, 0, 6, sz);
      ctx.fillStyle = 'rgba(255,192,98,0.25)';
      ctx.fillRect(x + 10, 0, 8, sz);
    }
  }, { anisotropy });

  // --- 2. HUB FENCE TEXTURES (3 STYLES) ---
  tex.hewnTimber = paintCanvas(256, (ctx, sz) => {
    const rng = makeRng(1801);
    ctx.fillStyle = '#a86f3e';
    ctx.fillRect(0, 0, sz, sz);
    for (let x = 0; x < sz; x += 14) {
      ctx.fillStyle = rng() > 0.5 ? '#8e592d' : '#be8450';
      ctx.fillRect(x, 0, 7, sz);
    }
    ctx.strokeStyle = '#5a3518';
    ctx.lineWidth = 2;
    ctx.strokeRect(4, 4, sz - 8, sz - 8);
  }, { anisotropy });

  tex.fieldstoneWall = paintCanvas(256, (ctx, sz) => {
    const rng = makeRng(2001);
    ctx.fillStyle = '#6c665e';
    ctx.fillRect(0, 0, sz, sz);
    const cols = ['#aba498', '#989184', '#bdb6a8', '#8a8478'];
    for (let row = 0; row < 5; row++) {
      const y = row * 52;
      const off = (row % 2) * 28;
      for (let col = -1; col < 5; col++) {
        const x = col * 64 + off;
        ctx.fillStyle = cols[Math.floor(rng() * cols.length)];
        drawRoundedRect(ctx, x + 3, y + 3, 58, 46, 10);
        ctx.fill();
        ctx.strokeStyle = '#4c463e';
        ctx.lineWidth = 3;
        ctx.stroke();
      }
    }
  }, { anisotropy });

  tex.wattleWeave = paintCanvas(256, (ctx, sz) => {
    ctx.fillStyle = '#8b5e32';
    ctx.fillRect(0, 0, sz, sz);
    for (let y = 0; y < sz; y += 20) {
      ctx.fillStyle = y % 40 === 0 ? '#a87440' : '#784e26';
      ctx.fillRect(0, y, sz, 15);
      ctx.strokeStyle = '#4e3014';
      ctx.lineWidth = 2;
      ctx.strokeRect(0, y, sz, 15);
    }
    for (let x = 16; x < sz; x += 48) {
      ctx.fillStyle = '#6a4220';
      ctx.fillRect(x, 0, 12, sz);
    }
  }, { anisotropy });

  tex.paintedPicket = paintCanvas(256, (ctx, sz) => {
    ctx.fillStyle = '#f6efe0';
    ctx.fillRect(0, 0, sz, sz);
    ctx.strokeStyle = 'rgba(182,166,142,0.45)';
    ctx.lineWidth = 2;
    for (let x = 16; x < sz; x += 24) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, sz);
      ctx.stroke();
    }
    ctx.strokeStyle = '#d4c4a8';
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, sz - 8, sz - 8);
  }, { anisotropy });

  // --- 3. ACHIEVEMENTS BOARD TEXTURES ---
  tex.corkboard = paintCanvas(256, (ctx, sz) => {
    const rng = makeRng(2501);
    ctx.fillStyle = '#c48d52';
    ctx.fillRect(0, 0, sz, sz);
    for (let i = 0; i < 480; i++) {
      ctx.fillStyle = rng() > 0.5 ? '#a26e38' : '#dcb072';
      ctx.fillRect(rng() * sz, rng() * sz, 5, 4);
    }
  }, { anisotropy });

  tex.roofShingles = paintCanvas(256, (ctx, sz) => {
    ctx.fillStyle = '#b4482c';
    ctx.fillRect(0, 0, sz, sz);
    for (let row = 0; row < 6; row++) {
      const y = row * 44;
      const off = (row % 2) * 24;
      for (let col = -1; col < 6; col++) {
        ctx.fillStyle = (row + col) % 2 === 0 ? '#cc5636' : '#a83e24';
        drawRoundedRect(ctx, col * 48 + off + 2, y + 2, 44, 40, 8);
        ctx.fill();
        ctx.strokeStyle = '#682214';
        ctx.lineWidth = 2.5;
        ctx.stroke();
      }
    }
  }, { anisotropy });

  tex.signAchievements = paintCanvas(512, (ctx, sz) => {
    const h = sz;
    ctx.fillStyle = '#4a2e19';
    ctx.fillRect(0, 0, sz, h);
    ctx.fillStyle = '#f5be36';
    drawRoundedRect(ctx, 18, 86, sz - 36, h - 172, 22);
    ctx.fill();
    ctx.strokeStyle = '#7c4814';
    ctx.lineWidth = 8;
    ctx.stroke();
    ctx.fillStyle = '#3b2110';
    ctx.font = 'bold 54px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('ДОСТИЖЕНИЯ', sz / 2, h / 2 + 4);
  }, { anisotropy });

  tex.parchmentAward = paintCanvas(256, (ctx, sz) => {
    ctx.fillStyle = '#fff5d8';
    ctx.fillRect(0, 0, sz, sz);
    ctx.strokeStyle = '#c89b42';
    ctx.lineWidth = 8;
    ctx.strokeRect(12, 12, sz - 24, sz - 24);
    ctx.fillStyle = '#7c5c36';
    for (let y = 52; y <= 148; y += 24) {
      ctx.fillRect(36, y, sz - 72, 8);
    }
    ctx.fillStyle = '#c83028';
    ctx.beginPath();
    ctx.arc(sz - 56, sz - 56, 22, 0, Math.PI * 2);
    ctx.fill();
  }, { anisotropy });

  // --- 4. CO-OP FARMER RIG TEXTURES ---
  tex.cleanSkin = paintCanvas(128, (ctx, sz) => {
    const g = ctx.createLinearGradient(0, 0, 0, sz);
    g.addColorStop(0, '#ffdec0');
    g.addColorStop(0.55, '#f6caa2');
    g.addColorStop(1, '#e8b488');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, sz, sz);
  }, { anisotropy });

  tex.styledHair = paintCanvas(128, (ctx, sz) => {
    ctx.fillStyle = '#4a2e1b';
    ctx.fillRect(0, 0, sz, sz);
    ctx.strokeStyle = '#68442a';
    ctx.lineWidth = 3;
    for (let x = 6; x < sz; x += 10) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + 3, sz);
      ctx.stroke();
    }
  }, { anisotropy });

  tex.workGlove = paintCanvas(128, (ctx, sz) => {
    ctx.fillStyle = '#b47842';
    ctx.fillRect(0, 0, sz, sz);
    ctx.strokeStyle = '#784820';
    ctx.lineWidth = 3;
    ctx.strokeRect(6, 6, sz - 12, sz - 12);
    ctx.beginPath();
    ctx.moveTo(0, sz * 0.68);
    ctx.lineTo(sz, sz * 0.68);
    ctx.stroke();
  }, { anisotropy });

  tex.oiledLeather = paintCanvas(128, (ctx, sz) => {
    ctx.fillStyle = '#5c3822';
    ctx.fillRect(0, 0, sz, sz);
    ctx.strokeStyle = '#3a2012';
    ctx.lineWidth = 2;
    ctx.strokeRect(4, 4, sz - 8, sz - 8);
  }, { anisotropy });

  tex.steelSheen = paintCanvas(128, (ctx, sz) => {
    const g = ctx.createLinearGradient(0, 0, sz, sz);
    g.addColorStop(0, '#eef4fa');
    g.addColorStop(0.45, '#c4d2e0');
    g.addColorStop(0.75, '#e8f0f8');
    g.addColorStop(1, '#9eacbc');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, sz, sz);
  }, { anisotropy });

  // --- 5. TRACTOR, COMBINE & TRAILER VEHICLE TEXTURES ---
  tex.tractorPaintRed = makeEnamelPanel('#d93829', '#7c1c14', '#f46a56', 4301, anisotropy, false);
  tex.tractorPaintEmerald = makeEnamelPanel('#2a9d5c', '#155430', '#54c884', 4401, anisotropy, false);
  tex.tractorPaintBlue = makeEnamelPanel('#2b7de9', '#164284', '#64a6ff', 5201, anisotropy, false);
  tex.tractorPaintGold = makeEnamelPanel('#e6a817', '#865c08', '#ffd052', 5301, anisotropy, false);

  tex.combinePaintAmber = makeEnamelPanel('#f0a818', '#8a5c08', '#ffd05c', 5401, anisotropy, true);
  tex.combinePaintEmerald = makeEnamelPanel('#1f8a52', '#0f4c2c', '#48b878', 5501, anisotropy, true);
  tex.combinePaintBlue = makeEnamelPanel('#1e60b8', '#0e3468', '#5090e8', 5601, anisotropy, true);
  tex.combinePaintPrestige = makeEnamelPanel('#ffc82c', '#9a7008', '#ffe480', 5701, anisotropy, true);

  tex.accentYellow = paintCanvas(256, (ctx, sz) => {
    const g = ctx.createLinearGradient(0, 0, 0, sz);
    g.addColorStop(0, '#ffe066');
    g.addColorStop(0.5, '#ffc837');
    g.addColorStop(1, '#d89c18');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, sz, sz);
    ctx.strokeStyle = '#9c6c10';
    ctx.lineWidth = 3;
    ctx.strokeRect(5, 5, sz - 10, sz - 10);
  }, { anisotropy });

  tex.tireRubber = paintCanvas(256, (ctx, sz) => {
    ctx.fillStyle = '#424852';
    ctx.fillRect(0, 0, sz, sz);
    for (let y0 = -sz; y0 < sz * 2; y0 += 32) {
      ctx.fillStyle = '#2a2e36';
      ctx.beginPath();
      ctx.moveTo(0, y0);
      ctx.lineTo(sz / 2 - 6, y0 + 22);
      ctx.lineTo(sz / 2 - 6, y0 + 36);
      ctx.lineTo(0, y0 + 14);
      ctx.closePath();
      ctx.fill();

      const yr = y0 + 16;
      ctx.beginPath();
      ctx.moveTo(sz, yr);
      ctx.lineTo(sz / 2 + 6, yr + 22);
      ctx.lineTo(sz / 2 + 6, yr + 36);
      ctx.lineTo(sz, yr + 14);
      ctx.closePath();
      ctx.fill();
    }
    ctx.strokeStyle = '#685e50';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(sz / 2, 0);
    ctx.lineTo(sz / 2, sz);
    ctx.stroke();
  }, { anisotropy });

  tex.radiatorGrille = paintCanvas(256, (ctx, sz) => {
    ctx.fillStyle = '#242830';
    ctx.fillRect(0, 0, sz, sz);
    for (let y = 18; y < sz - 18; y += 16) {
      ctx.fillStyle = '#15181e';
      ctx.fillRect(14, y, sz - 28, 8);
      ctx.fillStyle = '#525a68';
      ctx.fillRect(14, y + 8, sz - 28, 2);
    }
    ctx.strokeStyle = '#c8d4e0';
    ctx.lineWidth = 8;
    ctx.strokeRect(5, 5, sz - 10, sz - 10);
    ctx.fillStyle = '#f0bc32';
    drawRoundedRect(ctx, sz / 2 - 32, 32, 64, 28, 6);
    ctx.fill();
    ctx.strokeStyle = '#704810';
    ctx.lineWidth = 3;
    ctx.stroke();
  }, { anisotropy });

  tex.castIron = paintCanvas(128, (ctx, sz) => {
    ctx.fillStyle = '#48505c';
    ctx.fillRect(0, 0, sz, sz);
    ctx.strokeStyle = '#2a3038';
    ctx.lineWidth = 3;
    ctx.strokeRect(3, 3, sz - 6, sz - 6);
    ctx.fillStyle = '#687282';
    for (const [x, y] of [[16, 16], [sz - 16, 16], [16, sz - 16], [sz - 16, sz - 16]]) {
      ctx.beginPath();
      ctx.arc(x, y, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }, { anisotropy });

  tex.cabGlass = paintCanvas(256, (ctx, sz) => {
    const g = ctx.createLinearGradient(0, 0, 0, sz);
    g.addColorStop(0, '#a4e8ff');
    g.addColorStop(1, '#6cc8ee');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, sz, sz);
    ctx.fillStyle = 'rgba(232,252,255,0.72)';
    ctx.beginPath();
    ctx.moveTo(26, 0); ctx.lineTo(88, 0); ctx.lineTo(0, 88); ctx.lineTo(0, 26);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(112, 0); ctx.lineTo(138, 0); ctx.lineTo(0, 138); ctx.lineTo(0, 112);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#242a32';
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, sz - 10, sz - 10);
  }, { anisotropy });

  tex.hazardStripe = paintCanvas(256, (ctx, sz) => {
    ctx.fillStyle = '#f5c426';
    ctx.fillRect(0, 0, sz, sz);
    ctx.fillStyle = '#22242a';
    for (let x = -sz; x < sz * 2; x += 56) {
      ctx.beginPath();
      ctx.moveTo(x, 0); ctx.lineTo(x + 28, 0); ctx.lineTo(x + 28 - sz, sz); ctx.lineTo(x - sz, sz);
      ctx.closePath();
      ctx.fill();
    }
  }, { anisotropy });

  tex.grainPile = paintCanvas(256, (ctx, sz) => {
    const rng = makeRng(5801);
    ctx.fillStyle = '#e8b834';
    ctx.fillRect(0, 0, sz, sz);
    for (let i = 0; i < 420; i++) {
      const x = rng() * sz;
      const y = rng() * sz;
      ctx.fillStyle = rng() > 0.45 ? '#f6cc52' : '#c6921c';
      ctx.beginPath();
      ctx.ellipse(x, y, 5, 3, rng() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }
  }, { anisotropy });

  tex.ventGrille = paintCanvas(256, (ctx, sz) => {
    ctx.fillStyle = '#2e343e';
    ctx.fillRect(0, 0, sz, sz);
    ctx.strokeStyle = '#1e222a';
    ctx.lineWidth = 3;
    for (let i = -sz; i < sz * 2; i += 14) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i + sz, sz); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(i, sz); ctx.lineTo(i + sz, 0); ctx.stroke();
    }
    for (let y = 28; y < sz - 20; y += 44) {
      ctx.fillStyle = '#48505e';
      ctx.fillRect(8, y, sz - 16, 10);
    }
    ctx.strokeStyle = '#6c7688';
    ctx.lineWidth = 6;
    ctx.strokeRect(4, 4, sz - 8, sz - 8);
  }, { anisotropy });

  tex.treadplate = paintCanvas(256, (ctx, sz) => {
    ctx.fillStyle = '#929ca8';
    ctx.fillRect(0, 0, sz, sz);
    ctx.strokeStyle = '#c8d2de';
    ctx.lineWidth = 3;
    for (let y = 14; y < sz; y += 24) {
      for (let x = 14; x < sz; x += 24) {
        ctx.beginPath();
        ctx.moveTo(x - 5, y - 3);
        ctx.lineTo(x + 5, y + 3);
        ctx.stroke();
      }
    }
  }, { anisotropy });

  tex.deckPlanks = paintCanvas(256, (ctx, sz) => {
    const rng = makeRng(6101);
    const pw = sz / 6;
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#b27c44' : '#c28c52';
      ctx.fillRect(i * pw, 0, pw, sz);
      ctx.fillStyle = '#4e3018';
      ctx.fillRect(i * pw, 0, 3, sz);
      const cx = i * pw + pw / 2;
      for (const by of [28, sz / 2, sz - 28]) {
        ctx.fillStyle = '#3c4048';
        ctx.beginPath(); ctx.arc(cx, by, 4, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.strokeStyle = '#eec648';
    ctx.lineWidth = 2;
    for (let i = 0; i < 28; i++) {
      const sx = rng() * sz;
      const sy = rng() * sz;
      ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + 10, sy + 4); ctx.stroke();
    }
  }, { anisotropy });

  tex.paintedSlats = paintCanvas(256, (ctx, sz) => {
    ctx.fillStyle = '#b83e2e';
    ctx.fillRect(0, 0, sz, sz);
    ctx.strokeStyle = '#6e2016';
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, sz - 8, sz - 8);
    ctx.fillStyle = 'rgba(255,180,140,0.18)';
    for (let y = 16; y < sz; y += 28) {
      ctx.fillRect(8, y, sz - 16, 4);
    }
  }, { anisotropy });

  tex.galvSteel = paintCanvas(128, (ctx, sz) => {
    ctx.fillStyle = '#586474';
    ctx.fillRect(0, 0, sz, sz);
    ctx.strokeStyle = '#343c48';
    ctx.lineWidth = 3;
    ctx.strokeRect(3, 3, sz - 6, sz - 6);
  }, { anisotropy });

  tex.baleGolden = paintCanvas(256, (ctx, sz) => {
    const rng = makeRng(6401);
    ctx.fillStyle = '#eab838';
    ctx.fillRect(0, 0, sz, sz);
    for (let i = 0; i < 220; i++) {
      const x = rng() * sz;
      const y = rng() * sz;
      ctx.strokeStyle = rng() > 0.5 ? '#f8d25a' : '#c68e1e';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + 26 + rng() * 34, y + (rng() - 0.5) * 6);
      ctx.stroke();
    }
  }, { anisotropy });

  return tex;
}

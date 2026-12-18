import * as THREE from 'three';

function makeCanvasTex(w, h, drawFn, repeatX = 1, repeatY = 1) {
  if (typeof document === 'undefined') {
    const t = new THREE.DataTexture(new Uint8Array([200, 180, 140, 255]), 1, 1);
    t.needsUpdate = true;
    return t;
  }
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  drawFn(ctx, w, h);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.needsUpdate = true;
  return tex;
}

function seededRand(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function drawWood(ctx, w, h, base, dark, seed) {
  const rng = seededRand(seed);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 4) {
    const alpha = 0.05 + rng() * 0.08;
    ctx.fillStyle = rng() > 0.5 ? `rgba(255,235,205,${alpha})` : `rgba(36,18,8,${alpha})`;
    ctx.fillRect(0, y, w, 4);
  }
  ctx.strokeStyle = dark;
  ctx.lineWidth = 2;
  for (let i = 0; i < 28; i++) {
    const y0 = rng() * h;
    ctx.beginPath();
    for (let x = 0; x <= w; x += 16) {
      const yy = y0 + Math.sin(x * 0.03 + y0) * 3;
      if (x === 0) ctx.moveTo(x, yy);
      else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
  ctx.strokeStyle = dark;
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, w - 4, h - 4);
}

function drawRadioDial(ctx, w, h, isOn) {
  ctx.fillStyle = isOn ? '#fff6dc' : '#8a867a';
  ctx.fillRect(0, 0, w, h);
  if (isOn) {
    const grd = ctx.createRadialGradient(w * 0.5, h * 0.5, 10, w * 0.5, h * 0.5, w * 0.6);
    grd.addColorStop(0, '#fff9e6');
    grd.addColorStop(1, '#efd394');
    ctx.fillStyle = grd;
    ctx.fillRect(0, 0, w, h);
  }
  ctx.strokeStyle = isOn ? '#3b2814' : '#3a3a36';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, w - 8, h - 8);

  // Надпись КОЛОС-FM + STEREO
  ctx.fillStyle = isOn ? '#4a2810' : '#363632';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText('КОЛОС-FM', 16, 30);
  ctx.fillStyle = isOn ? '#b83222' : '#4a4a44';
  ctx.font = 'bold 14px sans-serif';
  ctx.fillText('STEREO', w - 80, 28);

  // Линия шкалы и деления
  const lineY = Math.round(h * 0.62);
  ctx.strokeStyle = isOn ? '#3a2210' : '#363632';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(18, lineY);
  ctx.lineTo(w - 18, lineY);
  ctx.stroke();

  const freqs = ['88', '94', '100', '104', '108'];
  ctx.font = 'bold 14px sans-serif';
  for (let i = 0; i <= 20; i++) {
    const x = 22 + ((w - 44) * i) / 20;
    const major = i % 5 === 0;
    ctx.beginPath();
    ctx.moveTo(x, lineY - (major ? 16 : 8));
    ctx.lineTo(x, lineY + 4);
    ctx.stroke();
    if (major) {
      const lbl = freqs[i / 5];
      ctx.fillStyle = isOn ? '#3a2210' : '#363632';
      ctx.fillText(lbl, x - 10, lineY + 22);
    }
  }
}

function drawSignPlank(ctx, w, h, label) {
  drawWood(ctx, w, h, '#c99b62', '#7a5228', 7711 + label.length * 37);
  ctx.strokeStyle = '#5c3b1c';
  ctx.lineWidth = 6;
  ctx.strokeRect(4, 4, w - 8, h - 8);

  ctx.save();
  ctx.font = 'bold 54px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  // Выжженная тёмная надпись с лёгкой светлой фаской
  ctx.fillStyle = 'rgba(255,232,190,0.35)';
  ctx.fillText(label, w * 0.5 + 2, h * 0.5 + 3);
  ctx.fillStyle = '#2d1a0c';
  ctx.fillText(label, w * 0.5, h * 0.5);
  ctx.restore();
}

export function createTextures290() {
  // 1. Радио «Колос-FM»
  const radioWalnut = makeCanvasTex(256, 256, (ctx, w, h) => drawWood(ctx, w, h, '#7b4322', '#47210e', 9101));
  const radioGrille = makeCanvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#c8aa74';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#8b6d3c';
    ctx.lineWidth = 3;
    for (let x = 6; x < w; x += 12) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
    }
    for (let y = 6; y < h; y += 12) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
    }
    ctx.fillStyle = '#4a3418';
    for (let y = 12; y < h; y += 12) {
      for (let x = 12; x < w; x += 12) {
        ctx.fillRect(x - 2, y - 2, 4, 4);
      }
    }
    ctx.strokeStyle = '#5e4320';
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, w - 8, h - 8);
  });
  const radioDialOn = makeCanvasTex(256, 128, (ctx, w, h) => drawRadioDial(ctx, w, h, true));
  const radioDialOff = makeCanvasTex(256, 128, (ctx, w, h) => drawRadioDial(ctx, w, h, false));
  const radioCream = makeCanvasTex(128, 128, (ctx, w, h) => {
    ctx.fillStyle = '#f2e6c8';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#c5b288';
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, w - 4, h - 4);
  });
  const radioBack = makeCanvasTex(256, 192, (ctx, w, h) => {
    ctx.fillStyle = '#4b2a16';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#241208';
    for (let i = 0; i < 6; i++) {
      ctx.fillRect(22, 20 + i * 18, w - 44, 8);
    }
    ctx.fillStyle = '#e5d6b0';
    ctx.fillRect(46, 134, w - 92, 42);
    ctx.strokeStyle = '#2d1c10';
    ctx.lineWidth = 3;
    ctx.strokeRect(46, 134, w - 92, 42);
    ctx.fillStyle = '#2b1b10';
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText('КОЛОС-FM', 66, 154);
    ctx.font = '12px sans-serif';
    ctx.fillText('220V · 50Hz', 68, 170);
  });

  // 2. Сельский стул и переработанная телега
  const oakLight = makeCanvasTex(256, 256, (ctx, w, h) => drawWood(ctx, w, h, '#ae7c48', '#6c4624', 9501));
  const timberDark = makeCanvasTex(256, 256, (ctx, w, h) => drawWood(ctx, w, h, '#7a4e2a', '#482a14', 9502));
  const forgedIron = makeCanvasTex(128, 128, (ctx, w, h) => {
    const rng = seededRand(9603);
    ctx.fillStyle = '#3e4248';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 420; i++) {
      const v = 48 + Math.floor(rng() * 34);
      ctx.fillStyle = `rgb(${v},${v + 2},${v + 6})`;
      ctx.fillRect(rng() * w, rng() * h, 4, 4);
    }
    ctx.strokeStyle = '#24262a';
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, w - 4, h - 4);
  });
  const blanket = makeCanvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#b0523e';
    ctx.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 32) {
      ctx.fillStyle = '#d6bc8a';
      ctx.fillRect(x, 0, 10, h);
      ctx.fillStyle = '#44342e';
      ctx.fillRect(x + 15, 0, 3, h);
    }
    for (let y = 0; y < h; y += 32) {
      ctx.fillStyle = 'rgba(214,188,138,0.85)';
      ctx.fillRect(0, y, w, 10);
      ctx.fillStyle = '#44342e';
      ctx.fillRect(0, y + 15, w, 3);
    }
    ctx.strokeStyle = '#522c22';
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, w - 6, h - 6);
  });
  const crate = makeCanvasTex(256, 256, (ctx, w, h) => {
    drawWood(ctx, w, h, '#b2844e', '#704c28', 9607);
    ctx.strokeStyle = '#603e20';
    ctx.lineWidth = 4;
    for (const y of [64, 128, 192]) {
      ctx.beginPath(); ctx.moveTo(18, y); ctx.lineTo(w - 18, y); ctx.stroke();
    }
    ctx.strokeStyle = '#9a6c3a';
    ctx.lineWidth = 20;
    ctx.beginPath(); ctx.moveTo(20, 20); ctx.lineTo(w - 20, h - 20); ctx.stroke();
    ctx.strokeStyle = '#603e20';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(20, 20); ctx.lineTo(w - 20, h - 20); ctx.stroke();
    ctx.strokeStyle = '#8a5e30';
    ctx.lineWidth = 20;
    ctx.strokeRect(10, 10, w - 20, h - 20);
    ctx.strokeStyle = '#4c3018';
    ctx.lineWidth = 5;
    ctx.strokeRect(3, 3, w - 6, h - 6);
  });

  // 3. Указатель в хабе
  const stonePlinth = makeCanvasTex(256, 256, (ctx, w, h) => {
    const rng = seededRand(9201);
    ctx.fillStyle = '#8e8a80';
    ctx.fillRect(0, 0, w, h);
    for (let r = 0; r < 6; r++) {
      for (let c = 0; c < 4; c++) {
        const x = c * 64 + (r % 2) * 28 - 16;
        const y = r * 44 + 4;
        const sh = Math.floor(rng() * 28) - 14;
        ctx.fillStyle = `rgb(${142 + sh},${138 + sh},${128 + sh})`;
        ctx.fillRect(x, y, 56, 36);
        ctx.strokeStyle = '#4e4b44';
        ctx.lineWidth = 4;
        ctx.strokeRect(x, y, 56, 36);
      }
    }
  });
  const signBakery = makeCanvasTex(512, 128, (ctx, w, h) => drawSignPlank(ctx, w, h, '← ПЕКАРНЯ'));
  const signShop = makeCanvasTex(512, 128, (ctx, w, h) => drawSignPlank(ctx, w, h, 'МАГАЗИН →'));
  const signField = makeCanvasTex(512, 128, (ctx, w, h) => drawSignPlank(ctx, w, h, 'ПОЛЕ ↑'));

  // 4. ЭЛТ-телевизор «Колос-310» (выключенный)
  const tvPlastic = makeCanvasTex(256, 256, (ctx, w, h) => {
    const rng = seededRand(9401);
    ctx.fillStyle = '#404246';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 650; i++) {
      const v = 56 + Math.floor(rng() * 18);
      ctx.fillStyle = `rgb(${v},${v + 2},${v + 4})`;
      ctx.fillRect(rng() * w, rng() * h, 4, 4);
    }
    ctx.strokeStyle = '#26282c';
    ctx.lineWidth = 5;
    ctx.strokeRect(3, 3, w - 6, h - 6);
  });
  const tvWood = makeCanvasTex(256, 256, (ctx, w, h) => drawWood(ctx, w, h, '#683a20', '#3c1e0e', 9402));
  const tvScreenOff = makeCanvasTex(512, 384, (ctx, w, h) => {
    const grd = ctx.createRadialGradient(w * 0.5, h * 0.5, 24, w * 0.5, h * 0.5, w * 0.62);
    grd.addColorStop(0, '#404a46');
    grd.addColorStop(0.75, '#272f2c');
    grd.addColorStop(1, '#141817');
    ctx.fillStyle = grd;
    ctx.fillRect(0, 0, w, h);

    // Строки маски кинескопа
    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    for (let y = 0; y < h; y += 4) ctx.fillRect(0, y, w, 1);

    // Мягкий диагональный стеклянный блик
    ctx.fillStyle = 'rgba(210,228,232,0.19)';
    ctx.beginPath();
    ctx.moveTo(34, 24); ctx.lineTo(205, 24); ctx.lineTo(105, 190); ctx.lineTo(34, 150);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(210,228,232,0.10)';
    ctx.beginPath();
    ctx.moveTo(230, 24); ctx.lineTo(275, 24); ctx.lineTo(175, 190); ctx.lineTo(138, 190);
    ctx.closePath(); ctx.fill();

    // Глубокая внутренняя тень рамки
    ctx.strokeStyle = 'rgba(14,16,16,0.88)';
    ctx.lineWidth = 18;
    ctx.strokeRect(6, 6, w - 12, h - 12);
  });
  const tvGrille = makeCanvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#36383c';
    ctx.fillRect(0, 0, w, h);
    for (let y = 14; y < h - 14; y += 16) {
      ctx.fillStyle = '#141618';
      ctx.fillRect(14, y, w - 28, 8);
      ctx.strokeStyle = '#4e5056';
      ctx.lineWidth = 1;
      ctx.strokeRect(14, y, w - 28, 8);
    }
    ctx.strokeStyle = '#222428';
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, w - 6, h - 6);
  });
  const tvBackVent = makeCanvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#383a3e';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#202226';
    ctx.lineWidth = 6;
    ctx.strokeRect(6, 6, w - 12, h - 12);
    for (let r = 0; r < 6; r++) {
      ctx.fillStyle = '#121416';
      ctx.fillRect(22, 24 + r * 22, w - 44, 10);
    }
    ctx.fillStyle = '#d8ceb4';
    ctx.fillRect(46, 174, w - 92, 56);
    ctx.strokeStyle = '#26221e';
    ctx.lineWidth = 3;
    ctx.strokeRect(46, 174, w - 92, 56);
    ctx.fillStyle = '#201c18';
    ctx.font = 'bold 18px sans-serif';
    ctx.fillText('КОЛОС-310', 62, 198);
    ctx.font = '15px sans-serif';
    ctx.fillText('220V · 50Hz', 60, 220);
  });
  const tvSilver = makeCanvasTex(128, 128, (ctx, w, h) => {
    ctx.fillStyle = '#c0c6cc';
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 3) {
      const v = 192 + Math.round(Math.sin(y * 0.25) * 10);
      ctx.fillStyle = `rgb(${v},${v + 4},${v + 8})`;
      ctx.fillRect(0, y, w, 3);
    }
  });

  return {
    radioWalnut,
    radioGrille,
    radioDialOn,
    radioDialOff,
    radioCream,
    radioBack,
    oakLight,
    timberDark,
    forgedIron,
    blanket,
    crate,
    stonePlinth,
    signBakery,
    signShop,
    signField,
    tvPlastic,
    tvWood,
    tvScreenOff,
    tvGrille,
    tvBackVent,
    tvSilver,
  };
}

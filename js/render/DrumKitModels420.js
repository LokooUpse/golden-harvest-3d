import * as THREE from 'three';

/**
 * Детализированная 3D-модель старенькой винтажной ударной установки (v4.2).
 * Стандартная правосторонняя раскладка для барабанщика (сидит со стороны -Z и смотрит в +Z):
 * - Слева от бочки (+X): малый барабан (снейр) в корзине, хай-хэт с замком-клатчем, крэш на журавле и высокий альт-том
 * - Справа от бочки (-X): большой напольный том, райд на журавле с противовесом и средний альт-том
 * - Механическая бас-педаль с осью, эксцентриком, цепным приводом, пружиной и зажимом к ободу бочки.
 */

function makeRng(seed = 7742) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function makeCanvasTex(size, drawFn, repeatX = 1, repeatY = 1) {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  drawFn(ctx, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

export function createDrumKitTextures420() {
  const rng = makeRng(77421);

  // 1. Детализированный винтажный вишнёво-янтарный санбёрст корпуса с волнистым клёном, лаком и шильдиком (512x512)
  const vintageDrumShell = makeCanvasTex(512, (ctx, S) => {
    const g = ctx.createLinearGradient(0, 0, 0, S);
    g.addColorStop(0.0, '#36100c');
    g.addColorStop(0.14, '#6e2014');
    g.addColorStop(0.34, '#b84b1e');
    g.addColorStop(0.50, '#df7d2e');
    g.addColorStop(0.66, '#b4481c');
    g.addColorStop(0.86, '#6a1e12');
    g.addColorStop(1.0, '#300e0a');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, S, S);

    for (let x = 0; x < S; x += 4) {
      const wave = Math.sin(x * 0.085) * 0.5 + 0.5;
      ctx.fillStyle = wave > 0.5
        ? `rgba(255, 206, 126, ${(wave - 0.5) * 0.16})`
        : `rgba(38, 10, 4, ${(0.5 - wave) * 0.18})`;
      ctx.fillRect(x, 0, 4, S);
    }

    for (let i = 0; i < 160; i++) {
      const yBase = rng() * S;
      const amp = 3 + rng() * 9;
      const freq = 0.012 + rng() * 0.02;
      const phase = rng() * Math.PI * 2;
      ctx.strokeStyle = rng() > 0.42 ? 'rgba(34, 9, 4, 0.20)' : 'rgba(252, 204, 132, 0.14)';
      ctx.lineWidth = 1.0 + rng() * 2.2;
      ctx.beginPath();
      for (let x = 0; x <= S; x += 16) {
        const y = yBase + Math.sin(x * freq + phase) * amp;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }

    ctx.fillStyle = 'rgba(246, 224, 174, 0.34)';
    ctx.fillRect(0, S * 0.492, S, 4);
    ctx.fillStyle = 'rgba(36, 12, 8, 0.38)';
    ctx.fillRect(0, S * 0.484, S, 3);
    ctx.fillRect(0, S * 0.502, S, 3);

    const bx = S * 0.5;
    const by = S * 0.5;
    ctx.fillStyle = '#d8a642';
    ctx.strokeStyle = '#381a0c';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(bx, by - 22);
    ctx.lineTo(bx + 30, by);
    ctx.lineTo(bx, by + 22);
    ctx.lineTo(bx - 30, by);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#2a160c';
    ctx.beginPath();
    ctx.arc(bx, by, 6, 0, Math.PI * 2);
    ctx.fill();

    for (let i = 0; i < 65; i++) {
      const x = rng() * S;
      const y = rng() * S;
      ctx.strokeStyle = rng() > 0.3 ? 'rgba(242, 206, 154, 0.24)' : 'rgba(28, 10, 6, 0.26)';
      ctx.lineWidth = 0.9 + rng() * 1.6;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + (rng() - 0.5) * 34, y + (rng() - 0.5) * 16);
      ctx.stroke();
    }
  }, 1, 1);

  // 2. Передний состаренный пластик бас-барабана с волокнами кожи, ретро-эмблемой и портом (512x512)
  const vintageKickHead = makeCanvasTex(512, (ctx, S) => {
    const cx = S * 0.5;
    const cy = S * 0.5;
    const g = ctx.createRadialGradient(cx, cy, S * 0.05, cx, cy, S * 0.5);
    g.addColorStop(0.0, '#f7ebd0');
    g.addColorStop(0.58, '#e8d4aa');
    g.addColorStop(0.86, '#cfb382');
    g.addColorStop(0.95, '#ae8d5c');
    g.addColorStop(1.0, '#7c5f38');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, S, S);

    for (let i = 0; i < 90; i++) {
      const x = rng() * S;
      const y = rng() * S;
      const r = 6 + rng() * 26;
      ctx.fillStyle = `rgba(136, 98, 54, ${(0.04 + rng() * 0.08).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let i = 0; i < 420; i++) {
      ctx.fillStyle = rng() > 0.5 ? 'rgba(90, 68, 42, 0.10)' : 'rgba(255, 248, 228, 0.14)';
      ctx.fillRect(rng() * S, rng() * S, 2, 2);
    }

    ctx.strokeStyle = '#5a2416';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(cx, cy, S * 0.40, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#bc6222';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, S * 0.365, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(90, 36, 22, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(cx, cy, S * 0.348, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#682616';
    ctx.beginPath();
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2 - Math.PI * 0.5;
      const rad = i % 2 === 0 ? 58 : 24;
      const px = cx + Math.cos(a) * rad;
      const py = cy - 42 + Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#d49a3c';
    ctx.beginPath();
    ctx.arc(cx, cy - 42, 16, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#5a2416';
    ctx.fillRect(cx - 84, cy + 28, 168, 22);
    ctx.strokeStyle = '#d49a3c';
    ctx.lineWidth = 2;
    ctx.strokeRect(cx - 80, cy + 32, 160, 14);

    const px = cx + 88;
    const py = cy + 88;
    ctx.fillStyle = '#14100e';
    ctx.beginPath();
    ctx.arc(px, py, 44, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#d4a444';
    ctx.lineWidth = 8;
    ctx.stroke();
    ctx.strokeStyle = '#5a3a14';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(px, py, 48, 0, Math.PI * 2);
    ctx.stroke();
  }, 1, 1);

  // 3. Детализированный рабочий пластик с шероховатым напылением, штампом и следами палочек (512x512)
  const wornDrumHead = makeCanvasTex(512, (ctx, S) => {
    const cx = S * 0.5;
    const cy = S * 0.5;
    const g = ctx.createRadialGradient(cx, cy, S * 0.04, cx, cy, S * 0.5);
    g.addColorStop(0.0, '#d2c4a6');
    g.addColorStop(0.32, '#e6dac0');
    g.addColorStop(0.76, '#efe5ce');
    g.addColorStop(0.92, '#d8c9aa');
    g.addColorStop(1.0, '#9e8b6a');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, S, S);

    for (let i = 0; i < 900; i++) {
      const x = rng() * S;
      const y = rng() * S;
      ctx.fillStyle = rng() > 0.5 ? 'rgba(110, 96, 76, 0.11)' : 'rgba(255, 252, 240, 0.18)';
      ctx.fillRect(x, y, 2.2, 2.2);
    }

    ctx.strokeStyle = 'rgba(84, 68, 48, 0.34)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, cy, S * 0.43, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(84, 68, 48, 0.18)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, S * 0.405, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(54, 42, 32, 0.52)';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(cx - 38, S * 0.14, 76, 22);
    ctx.fillStyle = 'rgba(54, 42, 32, 0.52)';
    ctx.fillRect(cx - 28, S * 0.14 + 7, 56, 4);
    ctx.fillRect(cx - 18, S * 0.14 + 14, 36, 3);

    const wearGrad = ctx.createRadialGradient(cx, cy, 4, cx, cy, S * 0.24);
    wearGrad.addColorStop(0.0, 'rgba(92, 78, 62, 0.26)');
    wearGrad.addColorStop(0.65, 'rgba(104, 88, 70, 0.12)');
    wearGrad.addColorStop(1.0, 'rgba(104, 88, 70, 0.0)');
    ctx.fillStyle = wearGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, S * 0.24, 0, Math.PI * 2);
    ctx.fill();

    for (let i = 0; i < 165; i++) {
      const ang = rng() * Math.PI * 2;
      const dist = Math.pow(rng(), 1.65) * S * 0.24;
      const x = cx + Math.cos(ang) * dist;
      const y = cy + Math.sin(ang) * dist;
      ctx.fillStyle = `rgba(74, 62, 48, ${(0.08 + rng() * 0.22).toFixed(2)})`;
      ctx.beginPath();
      ctx.ellipse(x, y, 3 + rng() * 8, 2 + rng() * 4.5, rng() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }
  }, 1, 1);

  // 4. Кованая и точёная винтажная бронза B20 с анизотропным блеском, молоточковой ковкой и патиной (512x512)
  const agedBronzeCymbal = makeCanvasTex(512, (ctx, S) => {
    const cx = S * 0.5;
    const cy = S * 0.5;
    const g = ctx.createRadialGradient(cx, cy, S * 0.02, cx, cy, S * 0.5);
    g.addColorStop(0.0, '#f2d478');
    g.addColorStop(0.18, '#d4a644');
    g.addColorStop(0.48, '#c29032');
    g.addColorStop(0.82, '#9a6e22');
    g.addColorStop(1.0, '#6e4c14');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, S, S);

    for (let k = 0; k < 2; k++) {
      const baseA = k * Math.PI + 0.55;
      ctx.fillStyle = 'rgba(255, 244, 184, 0.16)';
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, S * 0.5, baseA - 0.36, baseA + 0.36);
      ctx.closePath();
      ctx.fill();

      const darkA = baseA + Math.PI * 0.5;
      ctx.fillStyle = 'rgba(54, 34, 8, 0.14)';
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, S * 0.5, darkA - 0.32, darkA + 0.32);
      ctx.closePath();
      ctx.fill();
    }

    for (let r = 14; r < S * 0.5; r += 3.5) {
      const bright = Math.floor(r) % 2 === 0;
      ctx.strokeStyle = bright ? 'rgba(255, 238, 166, 0.24)' : 'rgba(62, 38, 8, 0.24)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
    }

    for (let i = 0; i < 140; i++) {
      const ang = rng() * Math.PI * 2;
      const dist = S * (0.12 + rng() * 0.34);
      const x = cx + Math.cos(ang) * dist;
      const y = cy + Math.sin(ang) * dist;
      const rad = 4.5 + rng() * 6.5;
      ctx.fillStyle = 'rgba(56, 36, 10, 0.20)';
      ctx.beginPath();
      ctx.arc(x - 1, y - 1, rad, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 234, 152, 0.18)';
      ctx.beginPath();
      ctx.arc(x + 1.2, y + 1.2, rad * 0.78, 0, Math.PI * 2);
      ctx.fill();
    }

    for (let i = 0; i < 42; i++) {
      const ang = rng() * Math.PI * 2;
      const dist = S * (0.16 + rng() * 0.30);
      const x = cx + Math.cos(ang) * dist;
      const y = cy + Math.sin(ang) * dist;
      ctx.fillStyle = rng() > 0.45 ? 'rgba(78, 96, 58, 0.18)' : 'rgba(58, 38, 14, 0.20)';
      ctx.beginPath();
      ctx.arc(x, y, 7 + rng() * 16, 0, Math.PI * 2);
      ctx.fill();
    }
  }, 1, 1);

  // 5. Состаренный шлифованный хром стоек и ободов (256x256)
  const agedChrome = makeCanvasTex(256, (ctx, S) => {
    const g = ctx.createLinearGradient(0, 0, S, 0);
    g.addColorStop(0.0, '#7e8892');
    g.addColorStop(0.24, '#c4cfd8');
    g.addColorStop(0.48, '#f4f9fc');
    g.addColorStop(0.62, '#d2dce4');
    g.addColorStop(0.84, '#929ca6');
    g.addColorStop(1.0, '#6e7882');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, S, S);
    for (let i = 0; i < 60; i++) {
      const y = rng() * S;
      ctx.strokeStyle = rng() > 0.5 ? 'rgba(255,255,255,0.22)' : 'rgba(40,48,56,0.16)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(S, y + (rng() - 0.5) * 6);
      ctx.stroke();
    }
    for (let i = 0; i < 42; i++) {
      const x = rng() * S;
      const y = rng() * S;
      ctx.fillStyle = 'rgba(116, 76, 40, 0.22)';
      ctx.beginPath();
      ctx.arc(x, y, 1.5 + rng() * 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }, 1, 1);

  // 6. Детализированный тканый персидский коврик (512x512)
  const vintageDrumRug = makeCanvasTex(512, (ctx, S) => {
    ctx.fillStyle = '#681e22';
    ctx.fillRect(0, 0, S, S);

    for (let y = 0; y < S; y += 4) {
      ctx.fillStyle = y % 8 === 0 ? 'rgba(255, 224, 178, 0.06)' : 'rgba(24, 8, 8, 0.09)';
      ctx.fillRect(0, y, S, 2);
    }
    for (let x = 0; x < S; x += 6) {
      ctx.fillStyle = x % 12 === 0 ? 'rgba(255, 214, 160, 0.05)' : 'rgba(20, 6, 6, 0.07)';
      ctx.fillRect(x, 0, 2, S);
    }

    ctx.strokeStyle = '#d8a652';
    ctx.lineWidth = 18;
    ctx.strokeRect(22, 22, S - 44, S - 44);
    ctx.strokeStyle = '#243240';
    ctx.lineWidth = 14;
    ctx.strokeRect(46, 46, S - 92, S - 92);
    ctx.strokeStyle = '#c8843c';
    ctx.lineWidth = 4;
    ctx.strokeRect(64, 64, S - 128, S - 128);

    ctx.fillStyle = '#e2b668';
    for (let p = 64; p < S - 60; p += 28) {
      ctx.fillRect(p - 3, 43, 6, 6);
      ctx.fillRect(p - 3, S - 49, 6, 6);
      ctx.fillRect(43, p - 3, 6, 6);
      ctx.fillRect(S - 49, p - 3, 6, 6);
    }

    for (let y = 104; y < S - 84; y += 76) {
      for (let x = 104; x < S - 84; x += 76) {
        ctx.fillStyle = 'rgba(36, 50, 64, 0.72)';
        ctx.strokeStyle = '#e0b05e';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(x, y - 24);
        ctx.lineTo(x + 24, y);
        ctx.lineTo(x, y + 24);
        ctx.lineTo(x - 24, y);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#c8582c';
        ctx.beginPath();
        ctx.moveTo(x, y - 10);
        ctx.lineTo(x + 10, y);
        ctx.lineTo(x, y + 10);
        ctx.lineTo(x - 10, y);
        ctx.closePath();
        ctx.fill();
      }
    }

    ctx.fillStyle = '#dfd0b2';
    for (let x = 6; x < S - 6; x += 8) {
      ctx.fillRect(x, 0, 4, 10);
      ctx.fillRect(x, S - 10, 4, 10);
    }

    for (let i = 0; i < 150; i++) {
      ctx.fillStyle = `rgba(186, 158, 122, ${(0.04 + rng() * 0.08).toFixed(2)})`;
      ctx.fillRect(rng() * S, rng() * S, 14 + rng() * 38, 3 + rng() * 8);
    }
  }, 1, 1);

  // 7. Потёртая винтажная кожа стула с прострочкой и заломами (256x256)
  const wornLeatherSeat = makeCanvasTex(256, (ctx, S) => {
    const cx = S * 0.5;
    const cy = S * 0.5;
    const g = ctx.createRadialGradient(cx, cy, 10, cx, cy, S * 0.5);
    g.addColorStop(0.0, '#784228');
    g.addColorStop(0.55, '#542a18');
    g.addColorStop(0.88, '#381a0e');
    g.addColorStop(1.0, '#241008');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, S, S);

    for (let i = 0; i < 450; i++) {
      ctx.fillStyle = rng() > 0.5 ? 'rgba(24, 10, 4, 0.16)' : 'rgba(204, 144, 98, 0.10)';
      ctx.fillRect(rng() * S, rng() * S, 2, 2);
    }
    for (let i = 0; i < 85; i++) {
      const x = rng() * S;
      const y = rng() * S;
      ctx.strokeStyle = rng() > 0.35 ? 'rgba(198, 136, 90, 0.24)' : 'rgba(22, 8, 4, 0.28)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + (rng() - 0.5) * 26, y + (rng() - 0.5) * 22);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(218, 178, 124, 0.55)';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 5]);
    ctx.beginPath();
    ctx.arc(cx, cy, S * 0.43, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }, 1, 1);

  return {
    vintageDrumShell,
    vintageKickHead,
    wornDrumHead,
    agedBronzeCymbal,
    agedChrome,
    vintageDrumRug,
    wornLeatherSeat
  };
}

/**
 * Собирает высокодетализированную винтажную ударную установку в мировых метрах (y=0 — пол/коврик).
 */
export function buildVintageDrumKit420(makeMat, textures = {}, options = {}) {
  const activeSticks = Boolean(options.activeSticks);
  const tex = textures?.drumkit420 || textures || {};
  const g = new THREE.Group();
  g.name = 'VintageDrumKit420';

  const matShell = makeMat({ color: 0xffffff, map: tex.vintageDrumShell || null, rimColor: 0xffc88a, rimStrength: 0.28 });
  if (!tex.vintageDrumShell) matShell.color.setHex(0x9a3620);

  const matKickHead = makeMat({ color: 0xffffff, map: tex.vintageKickHead || null });
  if (!tex.vintageKickHead) matKickHead.color.setHex(0xe8d5b0);

  const matWornHead = makeMat({ color: 0xffffff, map: tex.wornDrumHead || null });
  if (!tex.wornDrumHead) matWornHead.color.setHex(0xe6dcc4);

  const matCymbal = makeMat({ color: 0xffffff, map: tex.agedBronzeCymbal || null, rimColor: 0xffe89c, rimStrength: 0.42, side: THREE.DoubleSide });
  if (!tex.agedBronzeCymbal) matCymbal.color.setHex(0xc49434);

  const matChrome = makeMat({ color: 0xffffff, map: tex.agedChrome || null, rimColor: 0xf4fbff, rimStrength: 0.45 });
  if (!tex.agedChrome) matChrome.color.setHex(0xc2ccd6);

  const matDarkSteel = makeMat({ color: 0x464e56, rimColor: 0xb0c0d0, rimStrength: 0.25 });
  const matCastMetal = makeMat({ color: 0x626b74, rimColor: 0xc8d6e2, rimStrength: 0.28 });
  const matFelt = makeMat({ color: 0x3b3836 });
  const matRedFelt = makeMat({ color: 0x8e2422 });
  const matWhiteFelt = makeMat({ color: 0xefe8d8 });

  const matRug = makeMat({ color: 0xffffff, map: tex.vintageDrumRug || null });
  if (!tex.vintageDrumRug) matRug.color.setHex(0x702426);

  const matSeat = makeMat({ color: 0xffffff, map: tex.wornLeatherSeat || null });
  if (!tex.wornLeatherSeat) matSeat.color.setHex(0x522818);

  const matWoodHoop = makeMat({ color: 0xc99658 });
  const matBrass = makeMat({ color: 0xd4a442, rimColor: 0xfff0b4, rimStrength: 0.35 });
  const matRubber = makeMat({ color: 0x222428 });
  const matStick = makeMat({ color: 0xe2be84 });

  const addTube = (p1, p2, r1, r2, mat, segs = 10, parent = g) => {
    const dir = new THREE.Vector3().subVectors(p2, p1);
    const len = dir.length();
    if (len < 1e-5) return null;
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r2, r1, len, segs), mat);
    m.position.copy(p1).addScaledVector(dir, 0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
    parent.add(m);
    return m;
  };

  // Барашковый винт (T-wingnut) для зажимов стоек и наклона тарелок
  const addWingNut = (pos, dirVec, scale = 1.0, parent = g) => {
    const wg = new THREE.Group();
    wg.position.copy(pos);
    const dir = dirVec.clone().normalize();
    wg.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.0045 * scale, 0.0045 * scale, 0.020 * scale, 8), matChrome);
    stem.position.y = 0.010 * scale;
    wg.add(stem);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.036 * scale, 0.009 * scale, 0.007 * scale), matChrome);
    bar.position.y = 0.021 * scale;
    wg.add(bar);
    for (const sx of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.CylinderGeometry(0.006 * scale, 0.004 * scale, 0.012 * scale, 6), matChrome);
      ear.position.set(sx * 0.016 * scale, 0.023 * scale, 0);
      ear.rotation.z = -sx * 0.35;
      wg.add(ear);
    }
    parent.add(wg);
    return wg;
  };

  // Телескопическая муфта-зажим с барашком на стойке
  const addStandCollar = (x, y, z, r, wingAngle = 0.4) => {
    const body = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.55, r * 1.65, 0.044, 12), matCastMetal);
    body.position.set(x, y, z);
    g.add(body);
    const lip = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.35, r * 1.35, 0.014, 12), matRubber);
    lip.position.set(x, y + 0.026, z);
    g.add(lip);
    addWingNut(
      new THREE.Vector3(x + Math.cos(wingAngle) * r * 1.55, y, z + Math.sin(wingAngle) * r * 1.55),
      new THREE.Vector3(Math.cos(wingAngle), 0, Math.sin(wingAngle)),
      1.05
    );
  };

  // Усиленная тренога с двойными хромированными ножками (double-braced), тягами и резиновыми башмаками
  const addHeavyTripod = (x, z, spread, hubY, topY, poleR = 0.016, tiers = 2) => {
    const lowHubY = Math.max(0.11, hubY - 0.12);
    // Нижняя толстая труба стойки
    const tier1Top = tiers >= 2 ? hubY + (topY - hubY) * 0.56 : topY;
    addTube(new THREE.Vector3(x, lowHubY - 0.05, z), new THREE.Vector3(x, tier1Top, z), poleR, poleR, matChrome, 12);
    // Верхняя тонкая телескопическая труба
    if (tiers >= 2) {
      addTube(new THREE.Vector3(x, tier1Top, z), new THREE.Vector3(x, topY, z), poleR * 0.76, poleR * 0.74, matChrome, 10);
      addStandCollar(x, tier1Top, z, poleR, 0.8);
    }
    // Верхний и нижний литые узлы треноги
    addStandCollar(x, hubY, z, poleR * 1.08, -0.7);
    const lowCollar = new THREE.Mesh(new THREE.CylinderGeometry(poleR * 1.5, poleR * 1.5, 0.036, 10), matCastMetal);
    lowCollar.position.set(x, lowHubY, z);
    g.add(lowCollar);

    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + 0.35;
      const cosA = Math.cos(a);
      const sinA = Math.sin(a);
      const perpX = -sinA;
      const perpZ = cosA;
      const foot = new THREE.Vector3(x + cosA * spread, 0.024, z + sinA * spread);
      const midLeg = new THREE.Vector3(x + cosA * spread * 0.54, hubY * 0.44 + 0.02, z + sinA * spread * 0.54);

      // Двойные параллельные стойки каждой ноги (double-braced!)
      for (const side of [-0.0085, 0.0085]) {
        const pTop = new THREE.Vector3(x + cosA * poleR * 1.2 + perpX * side, hubY, z + sinA * poleR * 1.2 + perpZ * side);
        const pBot = new THREE.Vector3(foot.x + perpX * side * 0.85, foot.y + 0.014, foot.z + perpZ * side * 0.85);
        addTube(pTop, pBot, 0.0055, 0.0055, matChrome, 6);
      }
      // Нижняя стабилизирующая тяга от нижнего кольца к середине ноги
      addTube(new THREE.Vector3(x + cosA * poleR * 1.2, lowHubY, z + sinA * poleR * 1.2), midLeg, 0.005, 0.005, matDarkSteel, 6);

      // Массивный резиновый противоскользящий башмак
      const rubberFoot = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.023, 0.036, 10), matRubber);
      rubberFoot.position.set(foot.x, 0.024, foot.z);
      g.add(rubberFoot);
    }
  };

  // === 1. ВИНТАЖНЫЙ КОВРИК ПОД УСТАНОВКОЙ ===
  const rug = new THREE.Mesh(new THREE.BoxGeometry(2.48, 0.016, 2.08), matRug);
  rug.position.set(0.0, 0.008, -0.08);
  g.add(rug);

  // === 2. БАС-БАРАБАН (22" VINTAGE KICK DRUM) С ЛАГАМИ, КРЮКАМИ И ТЕЛЕСКОПИЧЕСКИМИ ШПОРАМИ ===
  const kickR = 0.38;
  const kickDepth = 0.52;
  const kickY = kickR + 0.038;
  const kickGroup = new THREE.Group();
  kickGroup.position.set(0.0, kickY, 0.12);

  const kickShell = new THREE.Mesh(new THREE.CylinderGeometry(kickR, kickR, kickDepth, 32, 1, true), matShell);
  kickShell.rotation.x = Math.PI * 0.5;
  kickGroup.add(kickShell);

  const frontHead = new THREE.Mesh(new THREE.CircleGeometry(kickR - 0.004, 32), matKickHead);
  frontHead.position.z = kickDepth * 0.5 - 0.006;
  kickGroup.add(frontHead);

  const backHead = new THREE.Mesh(new THREE.CircleGeometry(kickR - 0.004, 32), matWornHead);
  backHead.rotation.y = Math.PI;
  backHead.position.z = -kickDepth * 0.5 + 0.006;
  kickGroup.add(backHead);

  // Натуральные кленовые ободы + 8 классических лагов с натяжными болтами-Т и крюками (hoop claws)
  for (const sideSign of [-1, 1]) {
    const hz = sideSign * kickDepth * 0.5;
    const hoop = new THREE.Mesh(new THREE.TorusGeometry(kickR + 0.008, 0.022, 10, 32), matWoodHoop);
    hoop.position.z = hz;
    kickGroup.add(hoop);

    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      // Каплевидный корпус лага на обечайке
      const lug = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.024, 0.068), matChrome);
      lug.position.set(ca * (kickR + 0.014), sa * (kickR + 0.014), sideSign * (kickDepth * 0.31));
      lug.rotation.z = a;
      kickGroup.add(lug);
      // Натяжной винт от лага к крюку на деревянном ободе
      const rodZ1 = sideSign * (kickDepth * 0.34);
      const rodZ2 = sideSign * (kickDepth * 0.52);
      addTube(
        new THREE.Vector3(ca * (kickR + 0.022), sa * (kickR + 0.022), rodZ1),
        new THREE.Vector3(ca * (kickR + 0.022), sa * (kickR + 0.022), rodZ2),
        0.004, 0.004, matChrome, 6, kickGroup
      );
      // Крюк-захват на деревянном ободе + Т-образная головка ключа
      const claw = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.022, 0.022), matCastMetal);
      claw.position.set(ca * (kickR + 0.016), sa * (kickR + 0.016), hz);
      claw.rotation.z = a;
      kickGroup.add(claw);
      const tHead = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.026, 0.008), matChrome);
      tHead.position.set(ca * (kickR + 0.022), sa * (kickR + 0.022), sideSign * (kickDepth * 0.535));
      tHead.rotation.z = a;
      kickGroup.add(tHead);
    }
  }

  // Две усиленные телескопические ножки-шпоры с кронштейнами и барашками
  for (const sx of [-1, 1]) {
    const bracketPos = new THREE.Vector3(sx * (kickR + 0.005), -0.09, 0.10);
    const bracket = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.032, 10), matCastMetal);
    bracket.rotation.z = Math.PI * 0.5;
    bracket.position.copy(bracketPos);
    kickGroup.add(bracket);
    const pMid = new THREE.Vector3(sx * (kickR + 0.11), -kickY * 0.55, 0.19);
    const pEnd = new THREE.Vector3(sx * (kickR + 0.19), -kickY + 0.026, 0.27);
    addTube(bracketPos, pMid, 0.012, 0.011, matChrome, 8, kickGroup);
    addTube(pMid, pEnd, 0.0085, 0.0085, matChrome, 8, kickGroup);
    const spurLock = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.024, 8), matCastMetal);
    spurLock.position.copy(pMid);
    kickGroup.add(spurLock);
    const rubberTip = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.021, 0.032, 8), matRubber);
    rubberTip.position.copy(pEnd);
    kickGroup.add(rubberTip);
  }
  g.add(kickGroup);

  // === 2б. МЕХАНИЧЕСКАЯ БАС-ПЕДАЛЬ С ОСЬЮ, ЭКСЦЕНТРИКОМ, ЦЕПЬЮ, ПРУЖИНОЙ И ЗАЖИМОМ К ОБОДУ ===
  // Задний обод бочки находится в z = 0.12 - 0.26 = -0.14; педаль пристёгнута прямо к нему!
  const pedalGroup = new THREE.Group();
  pedalGroup.position.set(0.0, 0.016, -0.145);

  // Массивная стальная платформа-основание + зажим-челюсть прямо на нижний деревянный обод бочки
  const pedalBase = new THREE.Mesh(new THREE.BoxGeometry(0.135, 0.014, 0.30), matDarkSteel);
  pedalBase.position.set(0, 0.007, -0.135);
  pedalGroup.add(pedalBase);

  const hoopClamp = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.024, 0.048), matCastMetal);
  hoopClamp.position.set(0, 0.022, 0.006);
  pedalGroup.add(hoopClamp);
  addWingNut(new THREE.Vector3(-0.045, 0.032, -0.010), new THREE.Vector3(-0.3, 1.0, 0.0), 0.9, pedalGroup);

  // Неподвижная пяточная пластина (heel plate) с шарниром
  const heelPlate = new THREE.Mesh(new THREE.BoxGeometry(0.098, 0.022, 0.072), matCastMetal);
  heelPlate.position.set(0, 0.022, -0.255);
  pedalGroup.add(heelPlate);
  const hingePin = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.106, 8), matChrome);
  hingePin.rotation.z = Math.PI * 0.5;
  hingePin.position.set(0, 0.028, -0.220);
  pedalGroup.add(hingePin);

  // Две литые боковые стойки-опоры педали (A-frame uprights) с подшипниковыми втулками сверху
  for (const px of [-0.060, 0.060]) {
    addTube(new THREE.Vector3(px, 0.014, -0.025), new THREE.Vector3(px, 0.175, -0.045), 0.012, 0.009, matCastMetal, 8, pedalGroup);
    addTube(new THREE.Vector3(px, 0.014, -0.072), new THREE.Vector3(px, 0.175, -0.045), 0.010, 0.008, matCastMetal, 8, pedalGroup);
    const bearingCup = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.018, 10), matDarkSteel);
    bearingCup.rotation.z = Math.PI * 0.5;
    bearingCup.position.set(px, 0.178, -0.045);
    pedalGroup.add(bearingCup);
  }

  // Пружинный механизм натяжения на правой стойке педали (-X)
  const springX = -0.078;
  const springTop = new THREE.Vector3(springX, 0.165, -0.045);
  const springBot = new THREE.Vector3(springX, 0.052, -0.045);
  const rockerArm = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.012, 0.018), matChrome);
  rockerArm.position.set(-0.070, 0.178, -0.045);
  pedalGroup.add(rockerArm);
  // Витая пружина из 7 колец + нижний регулировочный винт
  for (let i = 0; i < 7; i++) {
    const sy = 0.068 + i * 0.014;
    const coil = new THREE.Mesh(new THREE.TorusGeometry(0.009, 0.0028, 6, 10), matChrome);
    coil.rotation.x = Math.PI * 0.5 + 0.15;
    coil.position.set(springX, sy, -0.045);
    pedalGroup.add(coil);
  }
  addTube(springBot, new THREE.Vector3(springX, 0.020, -0.045), 0.004, 0.004, matChrome, 6, pedalGroup);
  const tensionNut = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.016, 8), matBrass);
  tensionNut.position.set(springX, 0.036, -0.045);
  pedalGroup.add(tensionNut);
  addTube(new THREE.Vector3(-0.060, 0.024, -0.045), new THREE.Vector3(springX, 0.024, -0.045), 0.006, 0.006, matDarkSteel, 6, pedalGroup);

  // Подвижная платформа педали (footboard) на шарнире с рифлением и ограничителем носка
  const pedalBoardPivot = new THREE.Group();
  pedalBoardPivot.position.set(0, 0.028, -0.220);
  const pedalBoard = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.012, 0.215), matChrome);
  pedalBoard.position.set(0, 0.006, 0.108);
  pedalBoardPivot.add(pedalBoard);
  // 5 рельефных рёбер сцепления + упор для носка
  for (let i = 0; i < 5; i++) {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.006, 0.012), matDarkSteel);
    rib.position.set(0, 0.014, 0.035 + i * 0.036);
    pedalBoardPivot.add(rib);
  }
  const toeStop = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.018, 0.012), matRubber);
  toeStop.position.set(0, 0.016, 0.212);
  pedalBoardPivot.add(toeStop);

  // Цепной привод, идущий от носка педали вверх к эксцентрику на оси!
  const chainLinks = new THREE.Group();
  for (let i = 0; i < 6; i++) {
    const link = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.018, 0.009), matDarkSteel);
    link.position.set(0, 0.024 + i * 0.019, 0.206 - i * 0.005);
    chainLinks.add(link);
  }
  pedalBoardPivot.add(chainLinks);
  pedalBoardPivot.rotation.x = -0.34;
  pedalGroup.add(pedalBoardPivot);

  // Вращающийся вал (axle) + эксцентрик (cam) + держатель колотушки + сама колотушка (ВСЁ на одной реальной оси!)
  const beaterPivot = new THREE.Group();
  beaterPivot.position.set(0, 0.178, -0.045);

  // Горизонтальная шестигранная ось, соединяющая ОБЕ стойки педали!
  const axleShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.156, 8), matChrome);
  axleShaft.rotation.z = Math.PI * 0.5;
  beaterPivot.add(axleShaft);

  // Эксцентрик-звёздочка (cam) для цепи по центру оси
  const camWheel = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.020, 14), matDarkSteel);
  camWheel.rotation.z = Math.PI * 0.5;
  camWheel.position.set(0.016, 0.002, -0.006);
  beaterPivot.add(camWheel);

  // Массивная ступица-зажим колотушки на оси с фиксирующим болтом
  const beaterHub = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.026, 10), matCastMetal);
  beaterHub.rotation.z = Math.PI * 0.5;
  beaterHub.position.set(-0.008, 0, 0);
  beaterPivot.add(beaterHub);
  const hubBolt = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.018, 6), matBrass);
  hubBolt.position.set(-0.008, 0.016, -0.012);
  hubBolt.rotation.x = -0.7;
  beaterPivot.add(hubBolt);

  // Хромированный стержень колотушки, проходящий СКВОЗЬ ступицу на оси (торчит чуть снизу и уходит вверх к фетру!)
  addTube(new THREE.Vector3(-0.008, -0.028, 0), new THREE.Vector3(-0.008, 0.175, 0.0), 0.0055, 0.0055, matChrome, 8, beaterPivot);
  // Двухсторонняя головка колотушки: чёрный держатель + толстый белый фетровый молоточек
  const beaterBack = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.042, 0.016), matRubber);
  beaterBack.position.set(-0.008, 0.178, -0.006);
  beaterPivot.add(beaterBack);
  const beaterFelt = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.024, 14), matWhiteFelt);
  beaterFelt.rotation.x = Math.PI * 0.5;
  beaterFelt.position.set(-0.008, 0.178, 0.012);
  beaterPivot.add(beaterFelt);

  beaterPivot.rotation.x = -0.38;
  pedalGroup.add(beaterPivot);
  g.add(pedalGroup);

  // === 3. АЛЬТ-ТОМЫ (RACK TOMS) НА ДВОЙНОМ ШАРНИРНОМ КРОНШТЕЙНЕ НАД БОЧКОЙ ===
  const tomBaseY = kickY + kickR - 0.008;
  const tomHubY = kickY + kickR + 0.22;
  const mountFlange = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.058, 0.030, 12), matCastMetal);
  mountFlange.position.set(0.0, tomBaseY, 0.10);
  g.add(mountFlange);
  addWingNut(new THREE.Vector3(0.0, tomBaseY + 0.01, 0.042), new THREE.Vector3(0, 0, -1), 1.0);

  // Центральная труба-стойка томов + двойной литой блок с барашками
  addTube(new THREE.Vector3(0.0, tomBaseY, 0.10), new THREE.Vector3(0.0, tomHubY, 0.10), 0.017, 0.017, matChrome, 12);
  const tomSplitter = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.048, 0.052), matCastMetal);
  tomSplitter.position.set(0.0, tomHubY, 0.10);
  g.add(tomSplitter);
  for (const sx of [-1, 1]) {
    const ballClamp = new THREE.Mesh(new THREE.SphereGeometry(0.024, 10, 8), matRubber);
    ballClamp.position.set(sx * 0.062, tomHubY + 0.006, 0.10);
    g.add(ballClamp);
    addWingNut(new THREE.Vector3(sx * 0.062, tomHubY + 0.034, 0.10), new THREE.Vector3(0, 1, 0), 0.85);
  }

  const buildTom = (radius, height, shellMat, lugs = 6) => {
    const tg = new THREE.Group();
    tg.add(new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, height, 26, 1, true), shellMat));
    const topH = new THREE.Mesh(new THREE.CircleGeometry(radius - 0.003, 26), matWornHead);
    topH.rotation.x = -Math.PI * 0.5;
    topH.position.y = height * 0.5 - 0.004;
    tg.add(topH);
    const botH = new THREE.Mesh(new THREE.CircleGeometry(radius - 0.003, 26), matWornHead);
    botH.rotation.x = Math.PI * 0.5;
    botH.position.y = -height * 0.5 + 0.004;
    tg.add(botH);
    for (const ry of [-height * 0.5, height * 0.5]) {
      const rim = new THREE.Mesh(new THREE.TorusGeometry(radius + 0.007, 0.013, 8, 28), matChrome);
      rim.rotation.x = Math.PI * 0.5;
      rim.position.y = ry;
      tg.add(rim);
    }
    for (let i = 0; i < lugs; i++) {
      const a = (i / lugs) * Math.PI * 2;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      // Центральный корпус лага (bullet lug) + тонкий натяжной винт сверху и снизу
      const lugBody = new THREE.Mesh(new THREE.BoxGeometry(0.018, height * 0.36, 0.018), matChrome);
      lugBody.position.set(ca * (radius + 0.011), 0, sa * (radius + 0.011));
      lugBody.rotation.y = -a;
      tg.add(lugBody);
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.0038, 0.0038, height * 0.98, 6), matChrome);
      rod.position.set(ca * (radius + 0.015), 0, sa * (radius + 0.015));
      tg.add(rod);
      // Квадратные головки натяжных болтов на ободах
      for (const ry of [-height * 0.5 - 0.008, height * 0.5 + 0.008]) {
        const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.012, 6), matChrome);
        bolt.position.set(ca * (radius + 0.015), ry, sa * (radius + 0.015));
        tg.add(bolt);
      }
    }
    return tg;
  };

  // Высокий том слева (+X) + L-кронштейн
  addTube(new THREE.Vector3(0.062, tomHubY + 0.006, 0.10), new THREE.Vector3(0.18, tomHubY + 0.02, 0.04), 0.011, 0.011, matChrome, 8);
  const rackTom = buildTom(0.20, 0.24, matShell, 6);
  rackTom.position.set(0.22, kickY + kickR + 0.18, 0.02);
  rackTom.rotation.set(-0.36, -0.14, -0.18);
  g.add(rackTom);

  // Средний том справа (-X) + L-кронштейн
  addTube(new THREE.Vector3(-0.062, tomHubY + 0.006, 0.10), new THREE.Vector3(-0.20, tomHubY + 0.01, 0.03), 0.011, 0.011, matChrome, 8);
  const midTom = buildTom(0.22, 0.26, matShell, 6);
  midTom.position.set(-0.24, kickY + kickR + 0.16, 0.01);
  midTom.rotation.set(-0.34, 0.14, 0.16);
  g.add(midTom);

  // === 4. БОЛЬШОЙ НАПОЛЬНЫЙ ТОМ (FLOOR TOM) СПРАВА ОТ БАРАБАНЩИКА (-X) ===
  const ftX = -0.62, ftY = 0.44, ftZ = -0.14;
  const floorTom = buildTom(0.26, 0.42, matShell, 8);
  floorTom.position.set(ftX, ftY, ftZ);
  g.add(floorTom);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.4;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const lx = ftX + ca * 0.278;
    const lz = ftZ + sa * 0.278;
    // Литой кронштейн крепления ножки с барашком на корпусе напольного тома
    const legBracket = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.048, 0.032), matCastMetal);
    legBracket.position.set(lx - ca * 0.008, ftY + 0.02, lz - sa * 0.008);
    legBracket.rotation.y = -a;
    g.add(legBracket);
    addWingNut(new THREE.Vector3(lx + ca * 0.014, ftY + 0.02, lz + sa * 0.014), new THREE.Vector3(ca, 0, sa), 0.75);
    addTube(new THREE.Vector3(lx, ftY + 0.07, lz), new THREE.Vector3(lx + ca * 0.04, 0.024, lz + sa * 0.04), 0.0085, 0.0085, matChrome, 8);
    const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.019, 0.032, 8), matRubber);
    tip.position.set(lx + ca * 0.04, 0.024, lz + sa * 0.04);
    g.add(tip);
  }

  // === 5. МАЛЫЙ БАРАБАН (VINTAGE BRASS SNARE) В КОРЗИНЕ НА ТРЕНОГЕ СЛЕВА (+X) ===
  const snX = 0.46, snY = 0.64, snZ = -0.22;
  addHeavyTripod(snX, snZ, 0.25, 0.25, snY - 0.145, 0.015, 2);

  // Механическая корзина снейра: узел наклона + затяжная гайка + 3 лапки с резиновыми захватами
  const basketHub = new THREE.Vector3(snX, snY - 0.135, snZ);
  const basketNut = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.022, 0.034, 10), matDarkSteel);
  basketNut.position.copy(basketHub);
  g.add(basketNut);
  addWingNut(new THREE.Vector3(snX, snY - 0.155, snZ - 0.024), new THREE.Vector3(0, 0, -1), 0.9);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.55;
    const armTip = new THREE.Vector3(snX + Math.cos(a) * 0.225, snY - 0.068, snZ + Math.sin(a) * 0.225);
    addTube(basketHub, armTip, 0.007, 0.006, matChrome, 6);
    const clawTip = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.026, 0.018), matRubber);
    clawTip.position.set(armTip.x, armTip.y + 0.012, armTip.z);
    g.add(clawTip);
  }

  const snare = buildTom(0.21, 0.145, matBrass, 8);
  snare.position.set(snX, snY, snZ);
  snare.rotation.set(-0.14, 0.0, -0.08);
  const bead = new THREE.Mesh(new THREE.TorusGeometry(0.212, 0.008, 8, 28), matChrome);
  bead.rotation.x = Math.PI * 0.5;
  snare.add(bead);
  // Рычаг машинки подструнника (strainer throw-off) + ответная планка
  const throwOff = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.082, 0.030), matCastMetal);
  throwOff.position.set(0.22, 0, 0);
  snare.add(throwOff);
  const throwLever = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.048, 6), matChrome);
  throwLever.position.set(0.236, 0.026, 0);
  throwLever.rotation.z = -0.35;
  snare.add(throwLever);

  const restingSticks = new THREE.Group();
  for (const [rotY, offX, offZ] of [[0.45, -0.02, 0.02], [-0.55, 0.03, -0.01]]) {
    const stick = new THREE.Group();
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.0055, 0.0085, 0.38, 8), matStick);
    shaft.rotation.z = Math.PI * 0.5;
    stick.add(shaft);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.008, 8, 6), matStick);
    tip.position.x = 0.195;
    stick.add(tip);
    stick.position.set(offX, 0.082, offZ);
    stick.rotation.y = rotY;
    restingSticks.add(stick);
  }
  restingSticks.visible = !activeSticks;
  snare.add(restingSticks);
  g.add(snare);

  // === 6. ТАРЕЛКИ ИЗ СОСТАРЕННОЙ БРОНЗЫ С ДЕТАЛИЗИРОВАННЫМИ СТОЙКАМИ, ЖУРАВЛЯМИ, ФЕТРОМ И БАРАШКАМИ ===
  // Сборка тарелки + нижняя чашка + 2 фетровые прокладки + пластиковая гильза + скульптурная гайка-барашек!
  const buildCymbalAssembly = (radius, bellR = 0.068, bellH = 0.034, includeTilter = true) => {
    const cg = new THREE.Group();
    // Профиль тарелки с выраженным куполом (bell), сводом (bow) и тонкой кромкой
    const pts = [
      new THREE.Vector2(0.007, bellH),
      new THREE.Vector2(bellR * 0.68, bellH * 1.02),
      new THREE.Vector2(bellR * 0.94, bellH * 0.55),
      new THREE.Vector2(bellR * 1.12, bellH * 0.24),
      new THREE.Vector2(radius * 0.55, bellH * 0.08),
      new THREE.Vector2(radius * 0.85, -0.009),
      new THREE.Vector2(radius, -0.020)
    ];
    cg.add(new THREE.Mesh(new THREE.LatheGeometry(pts, 32), matCymbal));

    if (includeTilter) {
      // Нижняя металлическая чашка (seat cup) + нижний толстый фетр
      const seatCup = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.015, 0.018, 12), matCastMetal);
      seatCup.position.y = bellH - 0.024;
      cg.add(seatCup);
      const botFelt = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.016, 12), matFelt);
      botFelt.position.y = bellH - 0.009;
      cg.add(botFelt);
      // Верхняя красная/тёмная фетровая прокладка + стальная шайба + резьбовой шток + гайка-барашек с двумя ушками!
      const topFelt = new THREE.Mesh(new THREE.CylinderGeometry(0.021, 0.021, 0.018, 12), matRedFelt);
      topFelt.position.y = bellH + 0.011;
      cg.add(topFelt);
      const washer = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.017, 0.005, 12), matChrome);
      washer.position.y = bellH + 0.022;
      cg.add(washer);
      const threadRod = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.036, 8), matChrome);
      threadRod.position.y = bellH + 0.032;
      cg.add(threadRod);
      // Скульптурная гайка-барашек (wing-nut)
      const nutBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.010, 0.016, 10), matChrome);
      nutBarrel.position.y = bellH + 0.034;
      cg.add(nutBarrel);
      for (const sx of [-1, 1]) {
        const wing = new THREE.Mesh(new THREE.BoxGeometry(0.020, 0.014, 0.006), matChrome);
        wing.position.set(sx * 0.015, bellH + 0.039, 0);
        wing.rotation.z = sx * 0.28;
        cg.add(wing);
      }
    }
    return cg;
  };

  // Полная журавлиная стойка (boom cymbal stand) с зажимом, противовесом и зубчатым тилтером!
  const addBoomStand = (baseX, baseZ, standTopY, cymPos, counterweightLen = 0.22) => {
    addHeavyTripod(baseX, baseZ, 0.29, 0.30, standTopY, 0.016, 2);

    // Литой поворотный зажим журавля (boom tilter clamp) на вершине стойки + барашек
    const clampPos = new THREE.Vector3(baseX, standTopY, baseZ);
    const boomClamp = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.044, 12), matCastMetal);
    boomClamp.rotation.z = Math.PI * 0.5;
    boomClamp.position.copy(clampPos);
    g.add(boomClamp);
    addWingNut(new THREE.Vector3(baseX, standTopY, baseZ - 0.026), new THREE.Vector3(0, 0, -1), 1.0);

    // Вычисляем наклонную штангу журавля (идёт чуть назад к противовесу и вперёд прямо под тилтер тарелки!)
    const tilterPos = new THREE.Vector3(cymPos.x, cymPos.y - 0.055, cymPos.z);
    const boomDir = new THREE.Vector3().subVectors(tilterPos, clampPos).normalize();
    const backEnd = clampPos.clone().addScaledVector(boomDir, -counterweightLen);
    addTube(backEnd, tilterPos, 0.0085, 0.0085, matChrome, 10);

    // Массивный металлический противовес (counterweight) на заднем конце штанги журавля
    const cw = new THREE.Mesh(new THREE.CylinderGeometry(0.020, 0.020, 0.056, 12), matDarkSteel);
    cw.position.copy(backEnd);
    cw.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), boomDir);
    g.add(cw);
    const cwCap = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.016, 10), matRubber);
    cwCap.position.copy(backEnd.clone().addScaledVector(boomDir, -0.032));
    cwCap.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), boomDir);
    g.add(cwCap);

    // Зубчатый шарнир наклона тарелки (geared tilter) + вертикальный стержень к чашке тарелки
    const gearDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.026, 12), matCastMetal);
    gearDrum.rotation.z = Math.PI * 0.5;
    gearDrum.position.copy(tilterPos);
    g.add(gearDrum);
    addWingNut(new THREE.Vector3(tilterPos.x, tilterPos.y, tilterPos.z - 0.018), new THREE.Vector3(0, 0, -1), 0.85);
    addTube(tilterPos, new THREE.Vector3(cymPos.x, cymPos.y + 0.012, cymPos.z), 0.007, 0.006, matChrome, 8);
  };

  // 6а. Хай-хэт слева от малого барабана (+X) — с двойной треногой, педалью, тягой, замком-клатчем и штоком!
  const hhX = 0.82, hhZ = -0.14;
  addHeavyTripod(hhX, hhZ, 0.26, 0.28, 0.99, 0.015, 2);
  // Педаль хай-хэта с пяточным шарниром и цепью к вертикальной стойке
  const hhPedalGroup = new THREE.Group();
  hhPedalGroup.position.set(hhX, 0.018, hhZ);
  hhPedalGroup.rotation.y = 0.35;
  const hhFootBase = new THREE.Mesh(new THREE.BoxGeometry(0.092, 0.012, 0.25), matDarkSteel);
  hhFootBase.position.set(0, 0.006, -0.15);
  hhPedalGroup.add(hhFootBase);
  const hhPedalBoard = new THREE.Mesh(new THREE.BoxGeometry(0.080, 0.012, 0.21), matChrome);
  hhPedalBoard.position.set(0, 0.044, -0.13);
  hhPedalBoard.rotation.x = -0.26;
  hhPedalGroup.add(hhPedalBoard);
  addTube(new THREE.Vector3(0, 0.068, -0.03), new THREE.Vector3(0, 0.14, 0.0), 0.005, 0.005, matDarkSteel, 6, hhPedalGroup);
  g.add(hhPedalGroup);

  // Нижняя чашка-седло и фетр под нижней тарелкой хай-хэта
  const hhSeatCup = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.018, 0.022, 12), matCastMetal);
  hhSeatCup.position.set(hhX, 0.975, hhZ);
  g.add(hhSeatCup);
  const hhBotFelt = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.012, 12), matFelt);
  hhBotFelt.position.set(hhX, 0.992, hhZ);
  g.add(hhBotFelt);

  const hhBot = buildCymbalAssembly(0.195, 0.055, 0.022, false);
  hhBot.rotation.x = Math.PI;
  hhBot.position.set(hhX, 1.005, hhZ);
  g.add(hhBot);

  // Внутренний стальной шток-тяга хай-хэта, выходящий ВЫШЕ верхней тарелки
  addTube(new THREE.Vector3(hhX, 0.99, hhZ), new THREE.Vector3(hhX, 1.24, hhZ), 0.0045, 0.0045, matChrome, 8);

  // Верхняя тарелка хай-хэта + детализированный замок-клатч (hi-hat clutch) с 2 фетрами и зажимным барашком!
  const hhTop = buildCymbalAssembly(0.195, 0.055, 0.024, false);
  hhTop.position.set(hhX, 1.058, hhZ);
  const clutchFeltTop = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.014, 10), matRedFelt);
  clutchFeltTop.position.y = 0.032;
  hhTop.add(clutchFeltTop);
  const clutchBody = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.015, 0.042, 10), matCastMetal);
  clutchBody.position.y = 0.058;
  hhTop.add(clutchBody);
  const clutchNut = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.017, 0.012, 10), matChrome);
  clutchNut.position.y = 0.042;
  hhTop.add(clutchNut);
  addWingNut(new THREE.Vector3(0.014, 0.068, 0), new THREE.Vector3(1, 0, 0), 0.85, hhTop);
  g.add(hhTop);

  // 6б. Крэш-тарелка на усиленной журавлиной стойке слева-спереди (+X, 16" Crash)
  const crPos = new THREE.Vector3(0.54, 1.38, 0.32);
  addBoomStand(0.70, 0.44, 1.18, crPos, 0.22);
  const crash = buildCymbalAssembly(0.26, 0.068, 0.034, true);
  crash.position.copy(crPos);
  crash.rotation.set(-0.28, -0.12, 0.18);
  g.add(crash);

  // 6в. Большая райд-тарелка на усиленном журавле справа (-X, 20" Ride)
  const rdPos = new THREE.Vector3(-0.68, 1.26, 0.16);
  addBoomStand(-0.86, 0.36, 1.10, rdPos, 0.26);
  const ride = buildCymbalAssembly(0.32, 0.082, 0.038, true);
  ride.position.copy(rdPos);
  ride.rotation.set(-0.26, 0.15, -0.22);
  g.add(ride);

  // === 7. ПОТЁРТЫЙ КРУГЛЫЙ СТУЛ БАРАБАНЩИКА (VINTAGE DRUM THRONE) С ДВОЙНОЙ ТРЕНОГОЙ И ВИНТОВЫМ ШТОКОМ ===
  const thX = 0.06, thZ = -0.76;
  addHeavyTripod(thX, thZ, 0.25, 0.22, 0.49, 0.018, 2);
  // Литой фланец под сиденьем + подушка + кант
  const seatBracket = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.032, 0.032, 12), matCastMetal);
  seatBracket.position.set(thX, 0.485, thZ);
  g.add(seatBracket);
  const seatCushion = new THREE.Mesh(new THREE.CylinderGeometry(0.185, 0.190, 0.088, 24), matSeat);
  seatCushion.position.set(thX, 0.54, thZ);
  g.add(seatCushion);
  const seatPiping = new THREE.Mesh(new THREE.TorusGeometry(0.186, 0.009, 8, 26), matWoodHoop);
  seatPiping.rotation.x = Math.PI * 0.5;
  seatPiping.position.set(thX, 0.582, thZ);
  g.add(seatPiping);

  // === 8. ЖИВЫЕ ПАЛОЧКИ В РУКАХ БАРАБАНЩИКА (ДЛЯ РЕЖИМА ИГРЫ) ===
  const buildHeldStick = () => {
    const sg = new THREE.Group();
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.0065, 0.0105, 0.44, 10), matStick);
    shaft.rotation.x = Math.PI * 0.5;
    shaft.position.z = 0.22;
    sg.add(shaft);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.0095, 8, 6), matStick);
    tip.position.z = 0.445;
    sg.add(tip);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.0108, 0.0108, 0.045, 10), matRubber);
    band.rotation.x = Math.PI * 0.5;
    band.position.z = 0.08;
    sg.add(band);
    return sg;
  };

  const stickSnare = buildHeldStick();
  stickSnare.position.set(0.34, 0.90, -0.64);
  stickSnare.rotation.set(0.28, 0.26, 0.0);
  stickSnare.visible = activeSticks;
  g.add(stickSnare);

  const stickCymbal = buildHeldStick();
  stickCymbal.position.set(-0.18, 0.94, -0.62);
  stickCymbal.rotation.set(0.24, -0.18, 0.0);
  stickCymbal.visible = activeSticks;
  g.add(stickCymbal);

  // Мультяшные ударные кольца-волны
  const matRing = makeMat({ color: 0xffe46b, emissive: 0xffb824, emissiveIntensity: 0.6 });
  const makeImpactRing = () => {
    const r = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.011, 8, 22), matRing);
    r.visible = false;
    return r;
  };
  const kickRing = makeImpactRing();
  kickRing.position.set(0.0, kickY - 0.05, -0.155);
  g.add(kickRing);

  const snareRing = makeImpactRing();
  snareRing.rotation.x = Math.PI * 0.5 - 0.14;
  snareRing.position.set(snX, snY + 0.095, snZ);
  g.add(snareRing);

  const crashRing = makeImpactRing();
  crashRing.rotation.x = Math.PI * 0.5 - 0.28;
  crashRing.position.set(crPos.x, crPos.y + 0.02, crPos.z);
  g.add(crashRing);

  g.userData.animParts = {
    kickGroup,
    kickBaseY: kickY,
    pedalBoardPivot,
    beaterPivot,
    snare,
    snareBaseY: snY,
    rackTom,
    rackTomBaseY: kickY + kickR + 0.18,
    midTom,
    midTomBaseY: kickY + kickR + 0.16,
    floorTom,
    floorTomBaseY: ftY,
    crash,
    crashBaseRot: [-0.28, -0.12, 0.18],
    ride,
    rideBaseRot: [-0.26, 0.15, -0.22],
    hhTop,
    hhTopBaseY: 1.058,
    restingSticks,
    stickSnare,
    stickCymbal,
    kickRing,
    snareRing,
    crashRing
  };

  return g;
}

/**
 * Применяет состояние анимации ударов (kickT, snareT, crashT ∈ [0..1]).
 */
export function setDrumKitActiveSticks(kit, active) {
  const p = kit?.userData?.animParts;
  if (!p) return;
  const on = Boolean(active);
  if (p.restingSticks) p.restingSticks.visible = !on;
  if (p.stickSnare) p.stickSnare.visible = on;
  if (p.stickCymbal) p.stickCymbal.visible = on;
}

/**
 * Применяет состояние анимации ударов для всех 8 элементов установки (значения ∈ [0..1]).
 * Левая палочка (stickSnare) отвечает за Снейр, Хай-хэт, Крэш и Высокий том;
 * Правая палочка (stickCymbal) отвечает за Средний том, Напольный том и Райд;
 * Педаль и колотушка отвечают за Кик. Все элементы могут анимироваться одновременно!
 */
export function applyDrumKitAnimPose(kit, {
  kickT = 0,
  snareT = 0,
  hatT = 0,
  crashT = 0,
  tomHighT = 0,
  tomMidT = 0,
  tomLowT = 0,
  rideT = 0
} = {}) {
  const p = kit?.userData?.animParts;
  if (!p) return;

  // --- 1. КИК (бас-педаль с осью/цепью/колотушкой + упругий «бабах» корпуса бочки) ---
  if (kickT > 0 && kickT < 1) {
    const hit = kickT < 0.22 ? (kickT / 0.22) : Math.max(0, 1 - (kickT - 0.22) / 0.55);
    p.pedalBoardPivot.rotation.x = -0.34 + hit * 0.30;
    p.beaterPivot.rotation.x = -0.38 + hit * 0.56;
    const thump = kickT >= 0.18 ? Math.sin((kickT - 0.18) * Math.PI * 5) * Math.exp(-(kickT - 0.18) * 6.5) : 0;
    p.kickGroup.scale.set(1 + thump * 0.075, 1 + thump * 0.075, 1 - thump * 0.09);
    if (kickT >= 0.18 && kickT < 0.65) {
      const rt = (kickT - 0.18) / 0.47;
      p.kickRing.visible = true;
      p.kickRing.scale.setScalar(0.55 + rt * 1.45);
    } else {
      p.kickRing.visible = false;
    }
  } else {
    p.pedalBoardPivot.rotation.x = -0.34;
    p.beaterPivot.rotation.x = -0.38;
    p.kickGroup.scale.set(1, 1, 1);
    p.kickRing.visible = false;
  }

  // --- 2. ПРОСАДКИ БАРАБАНОВ И РАСКАЧИВАНИЕ ТАРЕЛОК ---
  // Снейр
  if (snareT > 0 && snareT < 1) {
    const dip = snareT >= 0.24 ? Math.sin((snareT - 0.24) * Math.PI * 6) * Math.exp(-(snareT - 0.24) * 7.5) : 0;
    p.snare.position.y = p.snareBaseY - Math.max(0, dip) * 0.028;
    p.snare.scale.set(1 + dip * 0.06, 1 - dip * 0.08, 1 + dip * 0.06);
    if (snareT >= 0.24 && snareT < 0.70) {
      const rt = (snareT - 0.24) / 0.46;
      p.snareRing.visible = true;
      p.snareRing.scale.setScalar(0.5 + rt * 1.45);
    } else {
      p.snareRing.visible = false;
    }
  } else {
    p.snare.position.y = p.snareBaseY;
    p.snare.scale.set(1, 1, 1);
    p.snareRing.visible = false;
  }

  // Хай-хэт
  if (hatT > 0 && hatT < 1 && p.hhTop) {
    const vib = hatT >= 0.18 ? Math.sin((hatT - 0.18) * Math.PI * 10) * Math.exp(-(hatT - 0.18) * 6.5) : 0;
    p.hhTop.position.y = p.hhTopBaseY - Math.max(0, vib) * 0.016;
    p.hhTop.rotation.set(vib * 0.08, 0, -vib * 0.06);
  } else if (p.hhTop) {
    p.hhTop.position.y = p.hhTopBaseY;
    p.hhTop.rotation.set(0, 0, 0);
  }

  // Высокий альт-том
  if (tomHighT > 0 && tomHighT < 1 && p.rackTom) {
    const dip = tomHighT >= 0.22 ? Math.sin((tomHighT - 0.22) * Math.PI * 6) * Math.exp(-(tomHighT - 0.22) * 7.2) : 0;
    p.rackTom.position.y = p.rackTomBaseY - Math.max(0, dip) * 0.026;
    p.rackTom.scale.set(1 + dip * 0.055, 1 - dip * 0.075, 1 + dip * 0.055);
  } else if (p.rackTom) {
    p.rackTom.position.y = p.rackTomBaseY;
    p.rackTom.scale.set(1, 1, 1);
  }

  // Средний альт-том
  if (tomMidT > 0 && tomMidT < 1 && p.midTom) {
    const dip = tomMidT >= 0.22 ? Math.sin((tomMidT - 0.22) * Math.PI * 6) * Math.exp(-(tomMidT - 0.22) * 7.2) : 0;
    p.midTom.position.y = p.midTomBaseY - Math.max(0, dip) * 0.026;
    p.midTom.scale.set(1 + dip * 0.055, 1 - dip * 0.075, 1 + dip * 0.055);
  } else if (p.midTom) {
    p.midTom.position.y = p.midTomBaseY;
    p.midTom.scale.set(1, 1, 1);
  }

  // Большой напольный том
  if (tomLowT > 0 && tomLowT < 1 && p.floorTom) {
    const dip = tomLowT >= 0.22 ? Math.sin((tomLowT - 0.22) * Math.PI * 5.5) * Math.exp(-(tomLowT - 0.22) * 6.5) : 0;
    p.floorTom.position.y = p.floorTomBaseY - Math.max(0, dip) * 0.022;
    p.floorTom.scale.set(1 + dip * 0.06, 1 - dip * 0.07, 1 + dip * 0.06);
  } else if (p.floorTom) {
    p.floorTom.position.y = p.floorTomBaseY;
    p.floorTom.scale.set(1, 1, 1);
  }

  // Крэш-тарелка
  if (crashT > 0 && crashT < 1) {
    if (crashT >= 0.24) {
      const ct = crashT - 0.24;
      const sway = Math.sin(ct * Math.PI * 7.5) * Math.exp(-ct * 3.2);
      const kickTilt = Math.exp(-ct * 4.5) * 0.38;
      p.crash.rotation.set(
        p.crashBaseRot[0] + kickTilt + sway * 0.24,
        p.crashBaseRot[1],
        p.crashBaseRot[2] + sway * 0.16
      );
      if (ct < 0.45) {
        const rt = ct / 0.45;
        p.crashRing.visible = true;
        p.crashRing.scale.setScalar(0.65 + rt * 1.85);
      } else {
        p.crashRing.visible = false;
      }
    } else {
      p.crash.rotation.set(...p.crashBaseRot);
      p.crashRing.visible = false;
    }
  } else {
    p.crash.rotation.set(...p.crashBaseRot);
    p.crashRing.visible = false;
  }

  // Райд-тарелка
  if (rideT > 0 && rideT < 1 && p.ride) {
    if (rideT >= 0.22) {
      const ct = rideT - 0.22;
      const sway = Math.sin(ct * Math.PI * 6.0) * Math.exp(-ct * 3.0);
      const tilt = Math.exp(-ct * 4.5) * 0.20;
      p.ride.rotation.set(
        p.rideBaseRot[0] + tilt + sway * 0.14,
        p.rideBaseRot[1],
        p.rideBaseRot[2] - sway * 0.11
      );
    } else {
      p.ride.rotation.set(...p.rideBaseRot);
    }
  } else if (p.ride) {
    p.ride.rotation.set(...p.rideBaseRot);
  }

  // --- 3. ЛЕВАЯ ПАЛОЧКА (stickSnare): выбираем самый свежий активный удар слева ---
  const leftCands = [
    { id: 'snare', t: snareT },
    { id: 'hat', t: hatT },
    { id: 'crash', t: crashT },
    { id: 'tom_high', t: tomHighT }
  ].filter((c) => c.t > 0 && c.t < 1).sort((a, b) => a.t - b.t);

  const strikeCurve = (t, restPitch, upDelta, downPitch) => {
    if (t < 0.16) {
      const u = t / 0.16;
      return restPitch - Math.sin(u * Math.PI * 0.5) * upDelta;
    }
    if (t < 0.28) {
      const u = (t - 0.16) / 0.12;
      return (restPitch - upDelta) + u * (downPitch - (restPitch - upDelta));
    }
    const u = (t - 0.28) / 0.72;
    return downPitch - (1 - Math.pow(1 - u, 2.2)) * (downPitch - restPitch);
  };

  if (leftCands.length > 0) {
    const top = leftCands[0];
    const t = top.t;
    const reach = t < 0.18 ? (t / 0.18) : (t < 0.52 ? 1.0 : Math.max(0, 1 - (t - 0.52) / 0.48));
    if (top.id === 'snare') {
      p.stickSnare.position.set(0.34, 0.90, -0.64);
      p.stickSnare.rotation.set(strikeCurve(t, 0.28, 0.56, 0.56), 0.26, 0.0);
    } else if (top.id === 'hat') {
      p.stickSnare.position.set(0.34 + 0.20 * reach, 0.90 + 0.24 * reach, -0.64 + 0.14 * reach);
      p.stickSnare.rotation.set(strikeCurve(t, 0.18, 0.42, 0.36), 0.26 + 0.34 * reach, 0.0);
    } else if (top.id === 'crash') {
      p.stickSnare.position.set(0.34 + 0.08 * reach, 0.90 + 0.34 * reach, -0.64 + 0.54 * reach);
      p.stickSnare.rotation.set(strikeCurve(t, 0.10, 0.62, 0.24), 0.22, 0.0);
    } else if (top.id === 'tom_high') {
      p.stickSnare.position.set(0.34 - 0.12 * reach, 0.90 + 0.24 * reach, -0.64 + 0.24 * reach);
      p.stickSnare.rotation.set(strikeCurve(t, 0.20, 0.50, 0.46), 0.26 - 0.20 * reach, 0.0);
    }
  } else {
    p.stickSnare.position.set(0.34, 0.90, -0.64);
    p.stickSnare.rotation.set(0.28, 0.26, 0.0);
  }

  // --- 4. ПРАВАЯ ПАЛОЧКА (stickCymbal): самый свежий активный удар справа ---
  const rightCands = [
    { id: 'tom_mid', t: tomMidT },
    { id: 'tom_low', t: tomLowT },
    { id: 'ride', t: rideT }
  ].filter((c) => c.t > 0 && c.t < 1).sort((a, b) => a.t - b.t);

  if (rightCands.length > 0) {
    const top = rightCands[0];
    const t = top.t;
    const reach = t < 0.18 ? (t / 0.18) : (t < 0.52 ? 1.0 : Math.max(0, 1 - (t - 0.52) / 0.48));
    if (top.id === 'tom_mid') {
      p.stickCymbal.position.set(-0.18 - 0.04 * reach, 0.94 + 0.20 * reach, -0.62 + 0.22 * reach);
      p.stickCymbal.rotation.set(strikeCurve(t, 0.20, 0.50, 0.46), -0.14, 0.0);
    } else if (top.id === 'tom_low') {
      p.stickCymbal.position.set(-0.18 - 0.22 * reach, 0.94 - 0.06 * reach, -0.62 + 0.08 * reach);
      p.stickCymbal.rotation.set(strikeCurve(t, 0.34, 0.52, 0.68), -0.18 - 0.36 * reach, 0.0);
    } else if (top.id === 'ride') {
      p.stickCymbal.position.set(-0.18 - 0.28 * reach, 0.94 + 0.26 * reach, -0.62 + 0.38 * reach);
      p.stickCymbal.rotation.set(strikeCurve(t, 0.12, 0.54, 0.28), -0.18 - 0.32 * reach, 0.0);
    }
  } else {
    p.stickCymbal.position.set(-0.18, 0.94, -0.62);
    p.stickCymbal.rotation.set(0.24, -0.18, 0.0);
  }
}

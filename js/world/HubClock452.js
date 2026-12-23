import * as THREE from 'three';
import { mergeStaticGroupByMaterial, freezeStaticMatrices } from '../render/StaticBatcher.js';

/**
 * Золотая Жатва 3D v4.5.2 — Уличный будильник «Колос» на деревянной бочке в хабе (одобренная модель v3).
 * Показывает реальное игровое время (gameHour), мягко светится ночью и позволяет игроку менять цвет корпуса.
 */

export const HUB_CLOCK_COLORS = [
  { id: 'red',   name: 'Терракотово-красный', hex: 0xc63527 },
  { id: 'mint',  name: 'Винтажный мятный',    hex: 0x3b8c7b },
  { id: 'ochre', name: 'Медовая охра',        hex: 0xd48a1f },
  { id: 'blue',  name: 'Фермерский синий',    hex: 0x2e6196 }
];

export function getHubClockColorById(id) {
  return HUB_CLOCK_COLORS.find((c) => c.id === id) || HUB_CLOCK_COLORS[0];
}

function makeFallbackTex(r = 180, g = 140, b = 90) {
  const t = new THREE.DataTexture(new Uint8Array([r, g, b, 255]), 1, 1);
  t.needsUpdate = true;
  return t;
}

function makeCanvasTex(w, h, drawFn, repeat = false) {
  if (typeof document === 'undefined') return makeFallbackTex();
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  if (ctx) drawFn(ctx, w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  if (repeat) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
  }
  return tex;
}

function createRoundedRectShape(w, h, r) {
  const s = new THREE.Shape();
  const x = -w / 2;
  const y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

function addSmoothOutline(mesh, outlineMgr, outlineMat, offset = 0.018) {
  if (!mesh || !mesh.geometry) return null;
  const outGeo = mesh.geometry.clone();
  const pos = outGeo.attributes.position;
  const norm = outGeo.attributes.normal;
  if (pos && norm) {
    const acc = new Map();
    const keyOf = (x, y, z) => `${Math.round(x * 2000)},${Math.round(y * 2000)},${Math.round(z * 2000)}`;
    for (let i = 0; i < pos.count; i++) {
      const k = keyOf(pos.getX(i), pos.getY(i), pos.getZ(i));
      let v = acc.get(k);
      if (!v) {
        v = [0, 0, 0];
        acc.set(k, v);
      }
      v[0] += norm.getX(i);
      v[1] += norm.getY(i);
      v[2] += norm.getZ(i);
    }
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      const v = acc.get(keyOf(x, y, z));
      const len = Math.hypot(v[0], v[1], v[2]) || 1;
      pos.setXYZ(
        i,
        x + (v[0] / len) * offset,
        y + (v[1] / len) * offset,
        z + (v[2] / len) * offset
      );
    }
    pos.needsUpdate = true;
  }
  const outMesh = new THREE.Mesh(outGeo, outlineMat);
  outMesh.userData.noOutline = true;
  outMesh.userData.noShadow = true;
  outMesh.castShadow = false;
  outMesh.receiveShadow = false;
  outMesh.visible = outlineMgr ? Boolean(outlineMgr.enabled) : true;
  mesh.add(outMesh);
  if (outlineMgr && Array.isArray(outlineMgr.outlineMeshes)) {
    outlineMgr.outlineMeshes.push(outMesh);
  }
  return outMesh;
}

export function buildHubClock452(makeMat, outlineMgr, worldPos = { x: 3.1, z: -8.3 }, yaw = -0.35, initialColorId = 'red') {
  const root = new THREE.Group();
  root.position.set(worldPos.x, 0, worldPos.z);
  root.rotation.y = yaw;

  const outlineMat = new THREE.MeshBasicMaterial({ color: 0x1b130e, side: THREE.BackSide });

  // --- Procedural Cartoon Textures (v3) ---
  const enamelTex = makeCanvasTex(256, 256, (ctx, w, h) => {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.55, '#f2ede6');
    grad.addColorStop(1, '#d8cfc5');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 240; i++) {
      const x = (i * 59) % w;
      const y = (i * 97) % h;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(40,22,12,0.055)';
      ctx.fillRect(x, y, 10 + (i % 18), 2);
    }
  }, true);

  const brassTex = makeCanvasTex(256, 256, (ctx, w, h) => {
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#f5d074');
    grad.addColorStop(0.45, '#e2b246');
    grad.addColorStop(1, '#c7932b');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 3) {
      ctx.fillStyle = (y % 6 === 0) ? 'rgba(255,248,210,0.14)' : 'rgba(92,58,12,0.10)';
      ctx.fillRect(0, y, w, 1.5);
    }
  }, true);

  const ironTex = makeCanvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#3d4147';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 160; i++) {
      const x = (i * 67) % w;
      const y = (i * 113) % h;
      const r = 3 + (i % 6);
      ctx.fillStyle = i % 5 === 0
        ? 'rgba(138,78,38,0.18)'
        : (i % 2 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(12,14,18,0.18)');
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }, true);

  const barrelWoodTex = makeCanvasTex(512, 256, (ctx, w, h) => {
    ctx.fillStyle = '#9c6234';
    ctx.fillRect(0, 0, w, h);
    const staves = 14;
    const sw = w / staves;
    for (let i = 0; i < staves; i++) {
      const x = i * sw;
      const pal = ['#b0723e', '#9c6133', '#8f552b', '#a56837'];
      ctx.fillStyle = pal[i % pal.length];
      ctx.fillRect(x, 0, sw, h);
      ctx.fillStyle = 'rgba(255,228,180,0.16)';
      ctx.fillRect(x + 2, 0, 4, h);
      ctx.fillStyle = 'rgba(38,18,7,0.22)';
      ctx.fillRect(x + sw - 4, 0, 4, h);
      for (let g = 0; g < 5; g++) {
        const gx = x + 5 + ((i * 17 + g * 9) % Math.max(4, sw - 10));
        ctx.fillStyle = g % 2 === 0 ? 'rgba(54,26,10,0.20)' : 'rgba(255,224,172,0.08)';
        ctx.fillRect(gx, 0, 1.5, h);
      }
      if (i % 3 === 1) {
        const ky = 52 + (i * 41) % 150;
        ctx.fillStyle = 'rgba(58,28,12,0.34)';
        ctx.beginPath();
        ctx.ellipse(x + sw * 0.52, ky, 3.5, 7, 0.08, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#31190a';
      ctx.fillRect(x, 0, 2.5, h);
    }
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, 'rgba(22,10,4,0.40)');
    grad.addColorStop(0.18, 'rgba(22,10,4,0)');
    grad.addColorStop(0.82, 'rgba(22,10,4,0)');
    grad.addColorStop(1, 'rgba(22,10,4,0.46)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  }, true);

  const barrelLidTex = makeCanvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#b07543';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 6; i++) {
      const y = i * 43;
      ctx.fillStyle = i % 2 === 0 ? '#bb7f4b' : '#a3693a';
      ctx.fillRect(0, y, w, 41);
      ctx.fillStyle = '#3f2210';
      ctx.fillRect(0, y, w, 2.5);
    }
    ctx.strokeStyle = 'rgba(54,28,12,0.24)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(128, 128, 92, 0, Math.PI * 2);
    ctx.stroke();
  });

  const backPlateTex = makeCanvasTex(512, 384, (ctx, w, h) => {
    const grad = ctx.createRadialGradient(256, 192, 30, 256, 192, 300);
    grad.addColorStop(0, '#443e39');
    grad.addColorStop(0.75, '#332e2a');
    grad.addColorStop(1, '#25211e');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 3) {
      ctx.fillStyle = y % 6 === 0 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.06)';
      ctx.fillRect(0, y, w, 1.5);
    }
    ctx.strokeStyle = 'rgba(235,200,130,0.28)';
    ctx.lineWidth = 4;
    ctx.strokeRect(26, 24, 460, 336);
    for (let s = 0; s < 4; s++) {
      const sy = 56 + s * 16;
      ctx.fillStyle = '#151210';
      ctx.fillRect(172, sy, 168, 7);
      ctx.fillStyle = 'rgba(255,255,255,0.10)';
      ctx.fillRect(172, sy + 7, 168, 2);
    }
    ctx.fillStyle = '#e5c687';
    ctx.font = 'bold 18px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('+', 194, 146);
    ctx.fillText('-', 318, 146);
    ctx.strokeStyle = 'rgba(229,198,135,0.55)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(214, 146);
    ctx.lineTo(298, 146);
    ctx.stroke();
    for (let t = -3; t <= 3; t++) {
      ctx.beginPath();
      ctx.moveTo(256 + t * 12, 140);
      ctx.lineTo(256 + t * 12, 152);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(235,205,145,0.80)';
    ctx.font = 'bold 15px sans-serif';
    ctx.fillText('ХОД', 132, 232);
    ctx.fillText('ЗВОНОК', 380, 232);
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText('ВРЕМЯ', 196, 332);
    ctx.fillText('БУДИЛЬНИК', 316, 332);
    ctx.fillStyle = '#c89b44';
    ctx.fillRect(184, 240, 144, 34);
    ctx.strokeStyle = '#3b2814';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(184, 240, 144, 34);
    ctx.fillStyle = '#24170c';
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText('КОЛОС · №452', 256, 258);
  });

  const dialTex = makeCanvasTex(512, 384, (ctx, w, h) => {
    const grad = ctx.createRadialGradient(256, 192, 24, 256, 192, 270);
    grad.addColorStop(0, '#fffdf5');
    grad.addColorStop(0.68, '#f9edd3');
    grad.addColorStop(1, '#e1c693');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    const cx = 256, cy = 192;
    const roundRect = (x, y, rw, rh, r) => {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.lineTo(x + rw - r, y);
      ctx.quadraticCurveTo(x + rw, y, x + rw, y + r);
      ctx.lineTo(x + rw, y + rh - r);
      ctx.quadraticCurveTo(x + rw, y + rh, x + rw - r, y + rh);
      ctx.lineTo(x + r, y + rh);
      ctx.quadraticCurveTo(x, y + rh, x, y + rh - r);
      ctx.lineTo(x, y + r);
      ctx.quadraticCurveTo(x, y, x + r, y);
      ctx.closePath();
    };
    roundRect(17, 15, 478, 354, 53);
    ctx.strokeStyle = '#382517';
    ctx.lineWidth = 5;
    ctx.stroke();
    roundRect(26, 24, 460, 336, 46);
    ctx.strokeStyle = 'rgba(186,132,48,0.72)';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    const rOuter = 148, rInner = 133;
    ctx.strokeStyle = '#3b281a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, rOuter, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, rInner, 0, Math.PI * 2);
    ctx.stroke();

    for (let m = 0; m < 60; m++) {
      const ang = (m / 60) * Math.PI * 2 - Math.PI / 2;
      const isHour = (m % 5 === 0);
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(ang) * (isHour ? rInner - 4 : rInner), cy + Math.sin(ang) * (isHour ? rInner - 4 : rInner));
      ctx.lineTo(cx + Math.cos(ang) * rOuter, cy + Math.sin(ang) * rOuter);
      ctx.strokeStyle = isHour ? '#231710' : 'rgba(59,40,26,0.62)';
      ctx.lineWidth = isHour ? 5.5 : 2.1;
      ctx.stroke();
      if (isHour) {
        const rd = rOuter + 9;
        ctx.fillStyle = '#dff5b0';
        ctx.beginPath();
        ctx.arc(cx + Math.cos(ang) * rd, cy + Math.sin(ang) * rd, 4.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let hr = 1; hr <= 12; hr++) {
      const ang = (hr / 12) * Math.PI * 2 - Math.PI / 2;
      const major = (hr % 3 === 0);
      const rn = major ? 101 : 106;
      ctx.fillStyle = major ? '#231710' : '#4a3525';
      ctx.font = major ? '900 42px sans-serif' : '700 24px sans-serif';
      ctx.fillText(String(hr), cx + Math.cos(ang) * rn, cy + Math.sin(ang) * rn + 2);
    }
    ctx.fillStyle = '#a83e24';
    ctx.font = '900 17px sans-serif';
    ctx.fillText('КОЛОС', cx, cy - 44);
    ctx.fillStyle = '#6c523b';
    ctx.font = 'bold 11px sans-serif';
    ctx.fillText('11 КАМНЕЙ · ФЕРМА', cx, cy + 49);
  });

  const glassGleamTex = makeCanvasTex(128, 128, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.fillRect(0, 0, w, h);
    ctx.save();
    ctx.translate(64, 64);
    ctx.rotate(-0.55);
    ctx.fillStyle = 'rgba(255,255,255,0.32)';
    ctx.fillRect(-80, -26, 160, 13);
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.fillRect(-80, -7, 160, 5);
    ctx.restore();
  });

  // --- Materials ---
  let currentColorId = getHubClockColorById(initialColorId).id;
  const woodMat = makeMat({ map: barrelWoodTex, color: 0xffffff, roughness: 0.80, metalness: 0.04 });
  const lidMat = makeMat({ map: barrelLidTex, color: 0xffffff, roughness: 0.84, metalness: 0.02 });
  const corkMat = makeMat({ color: 0xc28f57, roughness: 0.92 });
  const ironMat = makeMat({ map: ironTex, color: 0xffffff, roughness: 0.48, metalness: 0.62 });
  const rivetMat = makeMat({ color: 0xb2bcc6, roughness: 0.30, metalness: 0.80 });
  const tuftMat = makeMat({ color: 0x45852e, roughness: 0.90 });

  const bodyMat = makeMat({
    map: enamelTex,
    color: getHubClockColorById(currentColorId).hex,
    roughness: 0.36,
    metalness: 0.14
  });
  const brassMat = makeMat({ map: brassTex, color: 0xffffff, roughness: 0.28, metalness: 0.70 });
  const chromeMat = makeMat({ color: 0xd8dfe6, roughness: 0.22, metalness: 0.82 });
  const rubberMat = makeMat({ color: 0x26211e, roughness: 0.85, metalness: 0.05 });
  const backRimMat = makeMat({ color: 0x2a2623, roughness: 0.48, metalness: 0.55 });
  const backPlateMat = makeMat({ map: backPlateTex, color: 0xffffff, roughness: 0.46, metalness: 0.48 });
  const handDarkMat = makeMat({ color: 0x1e1814, roughness: 0.32, metalness: 0.28 });
  const handRedMat = makeMat({ color: 0xd93426, roughness: 0.32, metalness: 0.18 });
  const handLumeMat = new THREE.MeshStandardMaterial({
    color: 0xe6f9bc,
    emissive: new THREE.Color(0xcff588),
    emissiveIntensity: 0.18,
    roughness: 0.45
  });
  const dialMat = new THREE.MeshStandardMaterial({
    map: dialTex,
    emissive: new THREE.Color(0xffe09c),
    emissiveMap: dialTex,
    emissiveIntensity: 0.06,
    roughness: 0.62
  });
  const glassMat = new THREE.MeshStandardMaterial({
    map: glassGleamTex,
    color: 0xffffff,
    transparent: true,
    opacity: 0.34,
    roughness: 0.06,
    metalness: 0.12,
    depthWrite: false
  });

  // --- 1. WOODEN BARREL STAND (Batched Static) ---
  const barrelStatic = new THREE.Group();
  root.add(barrelStatic);

  const barrelPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.35, 0.0),
    new THREE.Vector2(0.395, 0.22),
    new THREE.Vector2(0.425, 0.46),
    new THREE.Vector2(0.402, 0.70),
    new THREE.Vector2(0.365, 0.92),
    new THREE.Vector2(0.34, 0.92),
    new THREE.Vector2(0.34, 0.885)
  ];
  const barrelMesh = new THREE.Mesh(new THREE.LatheGeometry(barrelPts, 14), woodMat);
  barrelMesh.castShadow = true;
  barrelMesh.receiveShadow = true;
  addSmoothOutline(barrelMesh, outlineMgr, outlineMat, 0.020);
  root.add(barrelMesh);

  const lidMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.342, 0.342, 0.032, 14), lidMat);
  lidMesh.position.y = 0.892;
  barrelStatic.add(lidMesh);

  for (const hs of [
    { y: 0.14, r: 0.386, jointAngle: 0.35 },
    { y: 0.46, r: 0.428, jointAngle: -0.45 },
    { y: 0.78, r: 0.392, jointAngle: 0.25 }
  ]) {
    const hoop = new THREE.Mesh(new THREE.CylinderGeometry(hs.r, hs.r + 0.004, 0.072, 18, 1, true), ironMat);
    hoop.position.y = hs.y;
    barrelStatic.add(hoop);
    for (const dy of [-0.032, 0.032]) {
      const edgeRing = new THREE.Mesh(new THREE.TorusGeometry(hs.r + 0.002, 0.007, 6, 18), ironMat);
      edgeRing.rotation.x = Math.PI / 2;
      edgeRing.position.y = hs.y + dy;
      barrelStatic.add(edgeRing);
    }
    const joint = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.078, 0.018), ironMat);
    joint.position.set(Math.sin(hs.jointAngle) * (hs.r + 0.006), hs.y, Math.cos(hs.jointAngle) * (hs.r + 0.006));
    joint.rotation.y = hs.jointAngle;
    barrelStatic.add(joint);
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      const riv = new THREE.Mesh(new THREE.SphereGeometry(0.013, 6, 5), rivetMat);
      riv.position.set(Math.cos(a) * (hs.r + 0.009), hs.y, Math.sin(a) * (hs.r + 0.009));
      barrelStatic.add(riv);
    }
  }

  // Cork bung plug on barrel side
  const bungGroup = new THREE.Group();
  bungGroup.position.set(0.415, 0.61, 0.08);
  bungGroup.rotation.set(0, -0.18, -Math.PI / 2 + 0.06);
  const bungCollar = new THREE.Mesh(new THREE.TorusGeometry(0.046, 0.010, 6, 12), ironMat);
  bungCollar.rotation.x = Math.PI / 2;
  bungGroup.add(bungCollar);
  const bungCork = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.042, 0.055, 10), corkMat);
  bungCork.position.y = 0.018;
  bungGroup.add(bungCork);
  barrelStatic.add(bungGroup);

  // Grass tufts around barrel base
  for (const [gx, gz, sc] of [[-0.44, 0.28, 1.0], [0.46, -0.22, 0.88], [0.34, 0.42, 0.82], [-0.36, -0.38, 0.92]]) {
    for (let k = 0; k < 3; k++) {
      const blade = new THREE.Mesh(new THREE.ConeGeometry(0.032 * sc, 0.16 * sc, 4), tuftMat);
      const a = k * 2.1 + gx * 3.0;
      blade.position.set(gx + Math.cos(a) * 0.045, 0.075 * sc, gz + Math.sin(a) * 0.045);
      blade.rotation.set(Math.sin(a) * 0.28, a, Math.cos(a) * 0.28);
      barrelStatic.add(blade);
    }
  }
  mergeStaticGroupByMaterial(barrelStatic, { castShadowMinSize: 0.45 });
  freezeStaticMatrices(barrelStatic);

  // --- 2. RECTANGULAR ROUNDED-CORNER ALARM CLOCK ---
  const clockGroup = new THREE.Group();
  clockGroup.position.set(0, 0.908, 0);
  root.add(clockGroup);

  const clockStatic = new THREE.Group();
  clockGroup.add(clockStatic);

  const bodyW = 0.64;
  const bodyH = 0.47;
  const bodyD = 0.23;
  const bodyCenterY = 0.060 + bodyH * 0.5;
  const topY = bodyCenterY + bodyH * 0.5 + 0.025;

  // Sculpted brass feet with rubber pads
  for (const sx of [-0.21, 0.21]) {
    for (const sz of [-0.072, 0.072]) {
      const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.048, 0.016, 10), rubberMat);
      pad.position.set(sx, 0.008, sz);
      clockStatic.add(pad);
      const footBrass = new THREE.Mesh(new THREE.LatheGeometry([
        new THREE.Vector2(0.044, 0.016),
        new THREE.Vector2(0.036, 0.032),
        new THREE.Vector2(0.028, 0.048),
        new THREE.Vector2(0.040, 0.064)
      ], 10), brassMat);
      footBrass.position.set(sx, 0, sz);
      clockStatic.add(footBrass);
    }
  }

  // Main body (kept separate with smooth outline for crisp silhouette)
  const bodyGeo = new THREE.ExtrudeGeometry(createRoundedRectShape(bodyW, bodyH, 0.098), {
    depth: bodyD,
    bevelEnabled: true,
    bevelSegments: 4,
    steps: 1,
    bevelSize: 0.025,
    bevelThickness: 0.025
  });
  bodyGeo.center();
  const bodyMesh = new THREE.Mesh(bodyGeo, bodyMat);
  bodyMesh.position.set(0, bodyCenterY, 0);
  bodyMesh.castShadow = true;
  bodyMesh.receiveShadow = true;
  addSmoothOutline(bodyMesh, outlineMgr, outlineMat, 0.018);
  clockGroup.add(bodyMesh);

  // Chrome center trim strip
  const trimOuter = createRoundedRectShape(bodyW + 0.056, bodyH + 0.056, 0.118);
  trimOuter.holes.push(createRoundedRectShape(bodyW + 0.038, bodyH + 0.038, 0.108));
  const trimGeo = new THREE.ExtrudeGeometry(trimOuter, { depth: 0.026, bevelEnabled: false });
  trimGeo.center();
  const trimBand = new THREE.Mesh(trimGeo, chromeMat);
  trimBand.position.set(0, bodyCenterY, 0);
  clockStatic.add(trimBand);

  // Front stepped brass bezel + inner chrome ring + 4 corner rivets
  const bezelOuter = createRoundedRectShape(bodyW - 0.048, bodyH - 0.048, 0.080);
  bezelOuter.holes.push(createRoundedRectShape(bodyW - 0.112, bodyH - 0.112, 0.056));
  const bezelGeo = new THREE.ExtrudeGeometry(bezelOuter, {
    depth: 0.036,
    bevelEnabled: true,
    bevelSegments: 3,
    bevelSize: 0.008,
    bevelThickness: 0.008
  });
  bezelGeo.center();
  const bezelMesh = new THREE.Mesh(bezelGeo, brassMat);
  bezelMesh.position.set(0, bodyCenterY, bodyD * 0.5 + 0.030);
  addSmoothOutline(bezelMesh, outlineMgr, outlineMat, 0.010);
  clockGroup.add(bezelMesh);

  const stepOuter = createRoundedRectShape(bodyW - 0.108, bodyH - 0.108, 0.056);
  stepOuter.holes.push(createRoundedRectShape(bodyW - 0.130, bodyH - 0.130, 0.046));
  const stepGeo = new THREE.ExtrudeGeometry(stepOuter, { depth: 0.016, bevelEnabled: false });
  stepGeo.center();
  const stepMesh = new THREE.Mesh(stepGeo, chromeMat);
  stepMesh.position.set(0, bodyCenterY, bodyD * 0.5 + 0.034);
  clockStatic.add(stepMesh);

  for (const sx of [-1, 1]) {
    for (const sy of [-1, 1]) {
      const screw = new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.010, 0.012, 8), chromeMat);
      screw.rotation.x = Math.PI / 2;
      screw.position.set(sx * (bodyW * 0.5 - 0.054), bodyCenterY + sy * (bodyH * 0.5 - 0.054), bodyD * 0.5 + 0.052);
      clockStatic.add(screw);
    }
  }

  // Dial plane
  const dw = bodyW - 0.116;
  const dh = bodyH - 0.116;
  const dialGeo = new THREE.ShapeGeometry(createRoundedRectShape(dw, dh, 0.052));
  const uvAttr = dialGeo.attributes.uv;
  const posAttr = dialGeo.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    uvAttr.setXY(i, (posAttr.getX(i) + dw * 0.5) / dw, (posAttr.getY(i) + dh * 0.5) / dh);
  }
  uvAttr.needsUpdate = true;
  const dialMesh = new THREE.Mesh(dialGeo, dialMat);
  dialMesh.position.set(0, bodyCenterY, bodyD * 0.5 + 0.031);
  clockGroup.add(dialMesh);

  // Applied 3D Gold Indices + Moving Hands
  const handsAnchor = new THREE.Group();
  handsAnchor.position.set(0, bodyCenterY, bodyD * 0.5 + 0.039);
  clockGroup.add(handsAnchor);

  for (let q = 0; q < 4; q++) {
    const ang = q * Math.PI * 0.5;
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.028, 0.006), brassMat);
    bar.position.set(Math.sin(ang) * 0.145, Math.cos(ang) * 0.145, -0.003);
    bar.rotation.z = -ang;
    handsAnchor.add(bar);
  }

  const hourPivot = new THREE.Group();
  handsAnchor.add(hourPivot);
  const hourStem = new THREE.Mesh(new THREE.BoxGeometry(0.020, 0.112, 0.008), handDarkMat);
  hourStem.position.set(0, 0.034, 0.001);
  hourPivot.add(hourStem);
  const hourLume = new THREE.Mesh(new THREE.BoxGeometry(0.009, 0.068, 0.009), handLumeMat);
  hourLume.position.set(0, 0.048, 0.002);
  hourPivot.add(hourLume);
  const hourSpade = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.038, 4), handDarkMat);
  hourSpade.position.set(0, 0.104, 0.001);
  hourSpade.rotation.y = Math.PI / 4;
  hourPivot.add(hourSpade);
  const hourTail = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.008, 8), handDarkMat);
  hourTail.rotation.x = Math.PI / 2;
  hourTail.position.set(0, -0.024, 0.001);
  hourPivot.add(hourTail);

  const minutePivot = new THREE.Group();
  handsAnchor.add(minutePivot);
  const minStem = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.156, 0.007), handDarkMat);
  minStem.position.set(0, 0.056, 0.009);
  minutePivot.add(minStem);
  const minLume = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.105, 0.008), handLumeMat);
  minLume.position.set(0, 0.066, 0.010);
  minutePivot.add(minLume);
  const minTip = new THREE.Mesh(new THREE.ConeGeometry(0.011, 0.030, 4), handDarkMat);
  minTip.position.set(0, 0.146, 0.009);
  minTip.rotation.y = Math.PI / 4;
  minutePivot.add(minTip);

  const secondPivot = new THREE.Group();
  handsAnchor.add(secondPivot);
  const secNeedle = new THREE.Mesh(new THREE.BoxGeometry(0.0055, 0.175, 0.004), handRedMat);
  secNeedle.position.set(0, 0.052, 0.016);
  secondPivot.add(secNeedle);
  const secRing = new THREE.Mesh(new THREE.TorusGeometry(0.013, 0.0035, 6, 12), handRedMat);
  secRing.position.set(0, -0.038, 0.016);
  secondPivot.add(secRing);

  const capFlange = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.028, 0.012, 12), brassMat);
  capFlange.rotation.x = Math.PI / 2;
  capFlange.position.z = 0.012;
  handsAnchor.add(capFlange);
  const capDome = new THREE.Mesh(new THREE.SphereGeometry(0.016, 10, 8), chromeMat);
  capDome.position.z = 0.019;
  handsAnchor.add(capDome);

  const glassMesh = new THREE.Mesh(dialGeo.clone(), glassMat);
  glassMesh.position.set(0, bodyCenterY, bodyD * 0.5 + 0.060);
  clockGroup.add(glassMesh);

  // Twin animated brass bells
  const bellPivots = [];
  for (const sx of [-1, 1]) {
    const bellGroup = new THREE.Group();
    bellGroup.position.set(sx * 0.205, topY - 0.008, 0.008);
    bellGroup.rotation.z = -sx * 0.42;
    clockGroup.add(bellGroup);
    bellPivots.push(bellGroup);

    const baseCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.038, 0.022, 10), chromeMat);
    baseCollar.position.y = 0.008;
    bellGroup.add(baseCollar);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.018, 0.072, 8), chromeMat);
    stem.position.y = 0.038;
    bellGroup.add(stem);
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(0.098, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.56),
      brassMat
    );
    dome.position.y = 0.036;
    addSmoothOutline(dome, outlineMgr, outlineMat, 0.013);
    bellGroup.add(dome);
    const bellLip = new THREE.Mesh(new THREE.TorusGeometry(0.096, 0.010, 6, 14), brassMat);
    bellLip.rotation.x = Math.PI / 2;
    bellLip.position.y = 0.018;
    bellGroup.add(bellLip);
    const washer = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.032, 0.012, 10), chromeMat);
    washer.position.y = 0.132;
    bellGroup.add(washer);
    const capNut = new THREE.Mesh(new THREE.SphereGeometry(0.020, 8, 6), chromeMat);
    capNut.position.y = 0.145;
    bellGroup.add(capNut);
  }

  // Curved brass carry handle
  const handleCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.22, topY + 0.005, -0.055),
    new THREE.Vector3(-0.18, topY + 0.145, -0.068),
    new THREE.Vector3(0.0, topY + 0.195, -0.072),
    new THREE.Vector3(0.18, topY + 0.145, -0.068),
    new THREE.Vector3(0.22, topY + 0.005, -0.055)
  ]);
  const handleMesh = new THREE.Mesh(new THREE.TubeGeometry(handleCurve, 20, 0.013, 8, false), brassMat);
  addSmoothOutline(handleMesh, outlineMgr, outlineMat, 0.008);
  clockGroup.add(handleMesh);
  for (const sx of [-0.22, 0.22]) {
    const lug = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.028, 0.028, 8), chromeMat);
    lug.position.set(sx, topY + 0.004, -0.055);
    clockStatic.add(lug);
  }

  // Animated double-ball clapper hammer
  const hammerPivot = new THREE.Group();
  hammerPivot.position.set(0, topY, 0.008);
  clockGroup.add(hammerPivot);
  const hammerBase = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.018, 8), chromeMat);
  hammerBase.position.y = 0.008;
  hammerPivot.add(hammerBase);
  const hammerStem = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.011, 0.118, 8), chromeMat);
  hammerStem.position.y = 0.062;
  hammerPivot.add(hammerStem);
  const hammerBar = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.072, 10), brassMat);
  hammerBar.rotation.z = Math.PI / 2;
  hammerBar.position.y = 0.118;
  hammerPivot.add(hammerBar);
  for (const sx of [-0.038, 0.038]) {
    const striker = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), brassMat);
    striker.position.set(sx, 0.118, 0);
    hammerPivot.add(striker);
  }

  // Top snooze/stop button + side crown
  const stopBase = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.054, 0.024, 12), chromeMat);
  stopBase.position.set(0, topY + 0.006, 0.072);
  clockStatic.add(stopBase);
  const stopBtn = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.038, 0.036, 12), bodyMat);
  stopBtn.position.set(0, topY + 0.030, 0.072);
  clockStatic.add(stopBtn);
  const stopCap = new THREE.Mesh(new THREE.TorusGeometry(0.024, 0.004, 6, 12), brassMat);
  stopCap.rotation.x = Math.PI / 2;
  stopCap.position.set(0, topY + 0.049, 0.072);
  clockStatic.add(stopCap);

  const sideCrown = new THREE.Group();
  sideCrown.position.set(bodyW * 0.5 + 0.026, bodyCenterY, 0.0);
  sideCrown.rotation.z = -Math.PI / 2;
  const crownStem = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.016, 0.024, 8), chromeMat);
  crownStem.position.y = 0.008;
  sideCrown.add(crownStem);
  const crownWheel = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.022, 12), brassMat);
  crownWheel.position.y = 0.024;
  sideCrown.add(crownWheel);
  clockStatic.add(sideCrown);

  // --- 3. AUTHENTIC STAMPED-STEEL BACK PANEL + PERPENDICULAR BUTTERFLY KEYS ---
  const backZ = -(bodyD * 0.5 + 0.025);
  const bpW = bodyW - 0.105;
  const bpH = bodyH - 0.105;
  const backPlateShape = createRoundedRectShape(bpW, bpH, 0.054);
  const backRimGeo = new THREE.ExtrudeGeometry(backPlateShape, { depth: 0.014, bevelEnabled: false });
  backRimGeo.center();
  const backRim = new THREE.Mesh(backRimGeo, backRimMat);
  backRim.position.set(0, bodyCenterY, backZ - 0.005);
  clockStatic.add(backRim);

  const backFaceGeo = new THREE.ShapeGeometry(backPlateShape);
  const bUv = backFaceGeo.attributes.uv;
  const bPos = backFaceGeo.attributes.position;
  for (let i = 0; i < bPos.count; i++) {
    bUv.setXY(i, 1.0 - (bPos.getX(i) + bpW * 0.5) / bpW, (bPos.getY(i) + bpH * 0.5) / bpH);
  }
  bUv.needsUpdate = true;
  const backFaceMesh = new THREE.Mesh(backFaceGeo, backPlateMat);
  backFaceMesh.rotation.y = Math.PI;
  backFaceMesh.position.set(0, bodyCenterY, backZ - 0.013);
  clockStatic.add(backFaceMesh);

  for (const sx of [-1, 1]) {
    for (const sy of [-1, 1]) {
      const sc = new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.010, 0.008, 8), chromeMat);
      sc.rotation.x = Math.PI / 2;
      sc.position.set(sx * (bpW * 0.5 - 0.036), bodyCenterY + sy * (bpH * 0.5 - 0.036), backZ - 0.016);
      clockStatic.add(sc);
    }
  }

  const regLever = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.024, 0.022), brassMat);
  regLever.position.set(0.008, bodyCenterY + 0.044, backZ - 0.022);
  clockStatic.add(regLever);

  // Perpendicular flat brass butterfly winding keys
  const wingShape = new THREE.Shape();
  wingShape.moveTo(0, -0.012);
  wingShape.quadraticCurveTo(0.012, -0.042, 0.042, -0.042);
  wingShape.quadraticCurveTo(0.060, -0.036, 0.056, -0.012);
  wingShape.lineTo(0.056, 0.012);
  wingShape.quadraticCurveTo(0.060, 0.036, 0.042, 0.042);
  wingShape.quadraticCurveTo(0.012, 0.042, 0, 0.012);
  wingShape.closePath();
  const wingHole = new THREE.Path();
  wingHole.absarc(0.034, 0, 0.011, 0, Math.PI * 2, true);
  wingShape.holes.push(wingHole);
  const wingGeo = new THREE.ExtrudeGeometry(wingShape, {
    depth: 0.010,
    bevelEnabled: true,
    bevelSize: 0.002,
    bevelThickness: 0.002,
    bevelSegments: 2
  });
  wingGeo.center();

  for (const [kx, rotZ] of [[-0.128, 0.22], [0.128, -0.35]]) {
    const kGrp = new THREE.Group();
    kGrp.position.set(kx, bodyCenterY + 0.006, backZ - 0.014);
    kGrp.rotation.z = rotZ;
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.025, 0.010, 10), chromeMat);
    collar.rotation.x = Math.PI / 2;
    kGrp.add(collar);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.036, 8), brassMat);
    shaft.rotation.x = Math.PI / 2;
    shaft.position.z = -0.018;
    kGrp.add(shaft);
    const wing = new THREE.Mesh(wingGeo.clone(), brassMat);
    wing.rotation.y = Math.PI / 2;
    wing.position.z = -0.048;
    kGrp.add(wing);
    clockStatic.add(kGrp);
  }

  for (const sx of [-0.062, 0.062]) {
    const kStem = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.018, 8), chromeMat);
    kStem.rotation.x = Math.PI / 2;
    kStem.position.set(sx, bodyCenterY - 0.095, backZ - 0.022);
    clockStatic.add(kStem);
    const kWheel = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.018, 12), chromeMat);
    kWheel.rotation.x = Math.PI / 2;
    kWheel.position.set(sx, bodyCenterY - 0.095, backZ - 0.036);
    clockStatic.add(kWheel);
  }

  mergeStaticGroupByMaterial(clockStatic, { castShadowMinSize: 0.55 });

  // --- Runtime Animation & Color Control ---
  let ringTimer = 0;
  let ringPhase = 0;
  let lastWholeHour = -1;
  let secAccum = 0;

  function setColor(colorId) {
    const spec = getHubClockColorById(colorId);
    currentColorId = spec.id;
    bodyMat.color.setHex(spec.hex);
    return spec;
  }

  function triggerRing(durationSec = 1.4) {
    ringTimer = Math.max(ringTimer, durationSec);
  }

  function update(dt, gameHour = 10.17, duskLevel = 0) {
    const hNorm = ((Number(gameHour) || 0) % 24 + 24) % 24;
    const totalMinutes = hNorm * 60;
    const wholeHour = Math.floor(hNorm);

    if (lastWholeHour >= 0 && wholeHour !== lastWholeHour) {
      triggerRing(1.2);
    }
    lastWholeHour = wholeHour;

    minutePivot.rotation.z = -((totalMinutes % 60) / 60) * Math.PI * 2;
    hourPivot.rotation.z = -((hNorm % 12) / 12) * Math.PI * 2;

    secAccum = (secAccum + dt) % 60;
    secondPivot.rotation.z = -(Math.floor(secAccum) / 60) * Math.PI * 2;

    const dl = Math.max(0, Math.min(1, Number(duskLevel) || 0));
    dialMat.emissiveIntensity = 0.06 + dl * 0.82;
    handLumeMat.emissiveIntensity = 0.16 + dl * 1.15;

    if (ringTimer > 0) {
      ringTimer = Math.max(0, ringTimer - dt);
      ringPhase += dt;
      const intensity = Math.min(1, ringTimer * 1.5);
      hammerPivot.rotation.z = Math.sin(ringPhase * 55) * 0.36 * intensity;
      clockGroup.rotation.z = Math.sin(ringPhase * 48) * 0.032 * intensity;
      clockGroup.position.y = 0.908 + Math.abs(Math.sin(ringPhase * 48)) * 0.014 * intensity;
      bellPivots[0].rotation.z = 0.42 + Math.sin(ringPhase * 70) * 0.06 * intensity;
      bellPivots[1].rotation.z = -0.42 - Math.sin(ringPhase * 70) * 0.06 * intensity;
    } else if (clockGroup.rotation.z !== 0 || hammerPivot.rotation.z !== 0) {
      hammerPivot.rotation.z = 0;
      clockGroup.rotation.z = 0;
      clockGroup.position.y = 0.908;
      bellPivots[0].rotation.z = 0.42;
      bellPivots[1].rotation.z = -0.42;
    }
  }

  return {
    group: root,
    setColor,
    getColorId: () => currentColorId,
    triggerRing,
    update
  };
}

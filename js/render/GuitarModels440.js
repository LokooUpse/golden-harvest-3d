import * as THREE from 'three';

/**
 * Финальная высокодетализированная 3D-модель Telecaster (Lake Placid Metallic Blue '60s Custom
 * с белой окантовкой, 3-слойным пикгардом, студийными текстурами 1024×1024) на точной
 * профессиональной напольной стойке (v4.4 rev.7 — Final).
 * - Все узлы стойки собраны через математическую стыковку «точка-в-точку» (addTubeBetween):
 *   ни одной висящей в воздухе детали, точное прилегание нижней колыбели к деке и верхнего
 *   захвата точно к тыльной стороне грифа (z = -0.046), барашек зажима выведен назад (-Z).
 * - Тонкие, реалистичные пропорции всех трубок, распорок, хомутов, заклёпок и неопреновых чехлов.
 */

function makeRng(seed = 52447) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function makeCanvasTex(width, height, drawFn, repeatX = 1, repeatY = 1) {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  drawFn(ctx, width, height);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function normalizeExtrudeUV(geo) {
  geo.computeBoundingBox();
  const bb = geo.boundingBox;
  const dx = Math.max(1e-5, bb.max.x - bb.min.x);
  const dy = Math.max(1e-5, bb.max.y - bb.min.y);
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  if (!pos || !uv) return;
  for (let i = 0; i < pos.count; i++) {
    const u = (pos.getX(i) - bb.min.x) / dx;
    const v = (pos.getY(i) - bb.min.y) / dy;
    uv.setXY(i, u, v);
  }
  uv.needsUpdate = true;
}

export function createGuitarTextures440() {
  const rng = makeRng(52447);

  // 1. Студийный металлик Lake Placid Blue (1024x1024)
  const teleBodyBlue = makeCanvasTex(1024, 1024, (ctx, W, H) => {
    const g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0.0, '#4696c6');
    g.addColorStop(0.28, '#55a6d6');
    g.addColorStop(0.54, '#3782b3');
    g.addColorStop(0.80, '#276d9c');
    g.addColorStop(1.0, '#1e5882');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    const soft = ctx.createRadialGradient(W * 0.28, H * 0.22, 30, W * 0.36, H * 0.32, W * 0.58);
    soft.addColorStop(0.0, 'rgba(190, 236, 255, 0.38)');
    soft.addColorStop(0.55, 'rgba(120, 195, 235, 0.10)');
    soft.addColorStop(1.0, 'rgba(14, 42, 68, 0.18)');
    ctx.fillStyle = soft;
    ctx.fillRect(0, 0, W, H);

    const gloss = ctx.createLinearGradient(W * 0.06, H * 0.04, W * 0.62, H * 0.58);
    gloss.addColorStop(0.0, 'rgba(255,255,255,0.0)');
    gloss.addColorStop(0.38, 'rgba(220,245,255,0.16)');
    gloss.addColorStop(0.47, 'rgba(252,255,255,0.36)');
    gloss.addColorStop(0.53, 'rgba(220,245,255,0.12)');
    gloss.addColorStop(0.64, 'rgba(255,255,255,0.0)');
    ctx.fillStyle = gloss;
    ctx.fillRect(0, 0, W, H);

    for (let i = 0; i < 28000; i++) {
      const x = Math.floor(rng() * W);
      const y = Math.floor(rng() * H);
      const r = rng();
      if (r > 0.70) {
        ctx.fillStyle = `rgba(232, 249, 255, ${(0.14 + rng() * 0.26).toFixed(2)})`;
        ctx.fillRect(x, y, r > 0.94 ? 2 : 1, 1);
      } else if (r < 0.28) {
        ctx.fillStyle = `rgba(12, 42, 70, ${(0.12 + rng() * 0.18).toFixed(2)})`;
        ctx.fillRect(x, y, 1, 1);
      }
    }

    const vig = ctx.createRadialGradient(W * 0.48, H * 0.46, W * 0.26, W * 0.5, H * 0.5, W * 0.68);
    vig.addColorStop(0.0, 'rgba(255,255,255,0.0)');
    vig.addColorStop(0.75, 'rgba(12,40,66,0.06)');
    vig.addColorStop(1.0, 'rgba(10,32,54,0.30)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, W, H);
  }, 1, 1);

  // 2. Кремово-мятный 3-слойный пикгард (1024x1024)
  const telePickguard = makeCanvasTex(1024, 1024, (ctx, W, H) => {
    const g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0.0, '#f3f5e6');
    g.addColorStop(0.45, '#fafbf0');
    g.addColorStop(1.0, '#e4e8d3');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    const sheen = ctx.createLinearGradient(W * 0.10, 0, W * 0.80, H * 0.85);
    sheen.addColorStop(0.0, 'rgba(255,255,255,0.0)');
    sheen.addColorStop(0.44, 'rgba(255,255,255,0.36)');
    sheen.addColorStop(0.56, 'rgba(255,255,255,0.0)');
    ctx.fillStyle = sheen;
    ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = 'rgba(176, 182, 160, 0.16)';
    ctx.lineWidth = 1;
    for (let i = 0; i < 75; i++) {
      const sx = W * (0.24 + rng() * 0.52);
      const sy = H * (0.18 + rng() * 0.58);
      const len = 18 + rng() * 46;
      const ang = -0.55 + (rng() - 0.5) * 0.35;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + Math.cos(ang) * len, sy + Math.sin(ang) * len);
      ctx.stroke();
    }
  }, 1, 1);

  // 3. Винтажный фигурный клён грифа (512x1024)
  const teleMaple = makeCanvasTex(512, 1024, (ctx, W, H) => {
    const g = ctx.createLinearGradient(0, 0, W, 0);
    g.addColorStop(0.0, '#c08c49');
    g.addColorStop(0.45, '#e7bf7d');
    g.addColorStop(0.75, '#ddb06b');
    g.addColorStop(1.0, '#ba8644');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    for (let x = 0; x < W; x += 2) {
      const wave = Math.sin(x * 0.09) * 0.5 + 0.5;
      const a = 0.06 + rng() * 0.11 + wave * 0.04;
      ctx.fillStyle = rng() > 0.46 ? `rgba(124, 70, 20, ${a.toFixed(2)})` : `rgba(255, 240, 202, ${a.toFixed(2)})`;
      ctx.fillRect(x, 0, 2, H);
    }
    for (let y = 0; y < H; y += 22) {
      const band = ctx.createLinearGradient(0, y, 0, y + 18);
      band.addColorStop(0, 'rgba(255, 236, 194, 0.0)');
      band.addColorStop(0.5, 'rgba(255, 236, 194, 0.10)');
      band.addColorStop(1, 'rgba(130, 78, 26, 0.05)');
      ctx.fillStyle = band;
      ctx.fillRect(0, y, W, 18);
    }
  }, 1, 1);

  // 4. Голова грифа из клёна (1024x1024) с винтажным деколем HARVEST TELECASTER
  const teleHeadstock = makeCanvasTex(1024, 1024, (ctx, W, H) => {
    const g = ctx.createLinearGradient(0, 0, W, 0);
    g.addColorStop(0.0, '#c28e4c');
    g.addColorStop(0.48, '#e8c180');
    g.addColorStop(1.0, '#bd8947');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    for (let x = 0; x < W; x += 3) {
      const a = 0.06 + rng() * 0.10;
      ctx.fillStyle = rng() > 0.48 ? `rgba(124, 70, 20, ${a.toFixed(2)})` : `rgba(255, 240, 202, ${a.toFixed(2)})`;
      ctx.fillRect(x, 0, 3, H);
    }
    ctx.save();
    ctx.translate(W * 0.68, H * 0.56);
    ctx.scale(2.0, 1.0);
    ctx.rotate(-Math.PI / 2);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'italic bold 62px Georgia, serif';
    ctx.lineWidth = 7;
    ctx.strokeStyle = '#19120b';
    ctx.strokeText('Harvest', 0, -12);
    ctx.fillStyle = '#e7be64';
    ctx.fillText('Harvest', 0, -12);
    ctx.font = 'bold 20px sans-serif';
    ctx.fillStyle = '#1b140d';
    ctx.fillText('TELECASTER', 8, 24);
    ctx.restore();
  }, 1, 1);

  // 5. Богатый пористый индийский палисандр (512x1024)
  const teleRosewood = makeCanvasTex(512, 1024, (ctx, W, H) => {
    ctx.fillStyle = '#4c3126';
    ctx.fillRect(0, 0, W, H);
    for (let x = 0; x < W; x += 2) {
      const dark = rng() > 0.44;
      const a = 0.15 + rng() * 0.25;
      ctx.strokeStyle = dark ? `rgba(22, 11, 8, ${a.toFixed(2)})` : `rgba(136, 88, 66, ${(a * 0.85).toFixed(2)})`;
      ctx.lineWidth = 1.5 + rng() * 2.0;
      ctx.beginPath();
      const phase = rng() * Math.PI * 2;
      const amp = 2.0 + rng() * 5.0;
      for (let y = 0; y <= H; y += 32) {
        const px = x + Math.sin(y * 0.009 + phase) * amp;
        if (y === 0) ctx.moveTo(px, y);
        else ctx.lineTo(px, y);
      }
      ctx.stroke();
    }
    for (let i = 0; i < 4800; i++) {
      const px = Math.floor(rng() * W);
      const py = Math.floor(rng() * H);
      ctx.fillStyle = rng() > 0.3 ? 'rgba(16, 8, 5, 0.36)' : 'rgba(158, 110, 82, 0.24)';
      ctx.fillRect(px, py, 1, 5 + Math.floor(rng() * 14));
    }
  }, 1, 1);

  // 6. Высококонтрастный зеркальный студийный хром (512x512)
  const teleChrome = makeCanvasTex(512, 512, (ctx, W, H) => {
    const g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0.0, '#5a6572');
    g.addColorStop(0.16, '#cfd8e2');
    g.addColorStop(0.24, '#ffffff');
    g.addColorStop(0.34, '#6b7786');
    g.addColorStop(0.48, '#404a56');
    g.addColorStop(0.60, '#dce4ec');
    g.addColorStop(0.68, '#f8fbff');
    g.addColorStop(0.80, '#545e6c');
    g.addColorStop(0.92, '#c0cad5');
    g.addColorStop(1.0, '#727e8c');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    for (let y = 0; y < H; y += 2) {
      ctx.fillStyle = y % 4 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(15,22,32,0.06)';
      ctx.fillRect(0, y, W, 1);
    }
  }, 1, 1);

  // 7. Высококонтрастная алмазная накатка ручек (512x512)
  const teleKnurl = makeCanvasTex(512, 512, (ctx, W, H) => {
    const g = ctx.createLinearGradient(0, 0, W, 0);
    g.addColorStop(0.0, '#66707e');
    g.addColorStop(0.35, '#dce4ec');
    g.addColorStop(0.55, '#86909e');
    g.addColorStop(0.82, '#e8f0f8');
    g.addColorStop(1.0, '#5c6674');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(24, 30, 38, 0.80)';
    ctx.lineWidth = 4;
    for (let i = -H; i < W + H; i += 22) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + H, H);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(i + H, 0);
      ctx.lineTo(i, H);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.68)';
    ctx.lineWidth = 2;
    for (let i = -H + 4; i < W + H; i += 22) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + H, H);
      ctx.stroke();
    }
  }, 2, 1);

  // 8. Текстурированная порошковая сатиновая чёрная сталь стойки (512x512) с металлическим отливом и микрозерном
  const teleStandMetal = makeCanvasTex(512, 512, (ctx, W, H) => {
    const g = ctx.createLinearGradient(0, 0, W, 0);
    g.addColorStop(0.0, '#1c1e24');
    g.addColorStop(0.28, '#3f4552');
    g.addColorStop(0.45, '#525a6a');
    g.addColorStop(0.68, '#262a33');
    g.addColorStop(1.0, '#16181e');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 12000; i++) {
      const x = Math.floor(rng() * W);
      const y = Math.floor(rng() * H);
      ctx.fillStyle = rng() > 0.5 ? 'rgba(235,242,255,0.08)' : 'rgba(0,0,0,0.16)';
      ctx.fillRect(x, y, 1, 1);
    }
  }, 1, 1);

  // 9. Тонко-ребристый неопрен/EVA-поролон для валиков и резиновых пяток стойки (512x512)
  const teleStandFoam = makeCanvasTex(512, 512, (ctx, W, H) => {
    ctx.fillStyle = '#1b1d22';
    ctx.fillRect(0, 0, W, H);
    for (let y = 0; y < H; y += 12) {
      ctx.fillStyle = '#343842';
      ctx.fillRect(0, y, W, 4);
      ctx.fillStyle = '#101115';
      ctx.fillRect(0, y + 5, W, 4);
    }
    for (let i = 0; i < 6000; i++) {
      ctx.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.14)';
      ctx.fillRect(Math.floor(rng() * W), Math.floor(rng() * H), 1, 1);
    }
  }, 1, 2);

  return {
    teleBodyBlue,
    telePickguard,
    teleMaple,
    teleHeadstock,
    teleRosewood,
    teleChrome,
    teleKnurl,
    teleStandMetal,
    teleStandFoam
  };
}

/**
 * Собирает финальный высокодетализированный Telecaster на точной профессиональной стойке (v7).
 */
export function buildTelecasterOnStand440(makeMat, textures = {}) {
  const texSet = textures?.guitar440 || textures || {};
  const root = new THREE.Group();
  root.name = 'telecaster_on_stand';

  const bodyMat = makeMat({ color: 0xffffff, map: texSet.teleBodyBlue || null, roughness: 0.18 });
  if (!texSet.teleBodyBlue) bodyMat.color.setHex(0x4692c2);

  const bindingMat = makeMat({ color: 0xf6f6f0, roughness: 0.26 });

  const pickguardMat = makeMat({ color: 0xffffff, map: texSet.telePickguard || null, roughness: 0.26 });
  if (!texSet.telePickguard) pickguardMat.color.setHex(0xf4f5e8);

  const mapleMat = makeMat({ color: 0xffffff, map: texSet.teleMaple || null, roughness: 0.36 });
  if (!texSet.teleMaple) mapleMat.color.setHex(0xdfb470);

  const headstockMat = makeMat({ color: 0xffffff, map: texSet.teleHeadstock || texSet.teleMaple || null, roughness: 0.34 });
  if (!texSet.teleHeadstock && !texSet.teleMaple) headstockMat.color.setHex(0xdfb470);

  const rosewoodMat = makeMat({ color: 0xffffff, map: texSet.teleRosewood || null, roughness: 0.52 });
  if (!texSet.teleRosewood) rosewoodMat.color.setHex(0x4e3328);

  const walnutMat = makeMat({ color: 0x452716, roughness: 0.52 });
  const pgLayerBlackMat = makeMat({ color: 0x16171a, roughness: 0.62 });
  const chromeMat = makeMat({ color: 0xffffff, map: texSet.teleChrome || null, roughness: 0.12 });
  if (!texSet.teleChrome) chromeMat.color.setHex(0xd6dde6);
  const knurlMat = makeMat({ color: 0xffffff, map: texSet.teleKnurl || null, roughness: 0.24 });
  if (!texSet.teleKnurl) knurlMat.color.setHex(0xb8c2ce);
  const standMetalMat = makeMat({ color: 0xffffff, map: texSet.teleStandMetal || null, roughness: 0.36 });
  if (!texSet.teleStandMetal) standMetalMat.color.setHex(0x282b32);
  const foamMat = makeMat({ color: 0xffffff, map: texSet.teleStandFoam || null, roughness: 0.86 });
  if (!texSet.teleStandFoam) foamMat.color.setHex(0x1b1c20);

  const darkChromeMat = makeMat({ color: 0x5c6674, roughness: 0.24 });
  const brassMat = makeMat({ color: 0xdcb34e, roughness: 0.24 });
  const blackPlasticMat = makeMat({ color: 0x181a1f, roughness: 0.44 });
  const cavityBlackMat = makeMat({ color: 0x0b0c0f, roughness: 0.85 });
  const clayDotMat = makeMat({ color: 0xe9cfa4, roughness: 0.28 });
  const boneMat = makeMat({ color: 0xf2e9d4, roughness: 0.32 });
  const stringMat = makeMat({ color: 0xd8dfe8, roughness: 0.16 });
  const woundStringMat = makeMat({ color: 0xb0bac6, roughness: 0.26 });

  const addMesh = (parent, geo, mat, pos = [0, 0, 0], rot = [0, 0, 0], scale = [1, 1, 1], noOutline = false) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(pos[0], pos[1], pos[2]);
    m.rotation.set(rot[0], rot[1], rot[2]);
    m.scale.set(scale[0], scale[1], scale[2]);
    m.castShadow = true;
    m.receiveShadow = true;
    if (noOutline) m.userData.noOutline = true;
    parent.add(m);
    return m;
  };

  // Точная математическая стыковка трубки от точки A к точке B (НИ ОДНОЙ ВИСЯЩЕЙ ДЕТАЛИ!)
  const addTubeBetween = (parent, a, b, rTop, rBot, mat, segs = 10, noOutline = false) => {
    const va = new THREE.Vector3(a[0], a[1], a[2]);
    const vb = new THREE.Vector3(b[0], b[1], b[2]);
    const dir = vb.clone().sub(va);
    const len = dir.length();
    if (len < 1e-5) return null;
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, len, segs), mat);
    m.position.copy(va).addScaledVector(dir, 0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    m.castShadow = true;
    m.receiveShadow = true;
    if (noOutline) m.userData.noOutline = true;
    parent.add(m);
    return m;
  };

  // =========================================================================
  // 1. ТОЧНО СОСТЫКОВАННАЯ ПРОФЕССИОНАЛЬНАЯ НАПОЛЬНАЯ СТОЙКА (ZERO FLOATING PARTS!)
  // =========================================================================
  const stand = new THREE.Group();
  root.add(stand);

  const poleZ = -0.112;
  // Нижняя сатиновая порошковая штанга (y = 0.036 .. 0.495) + верхняя зеркально-хромированная штанга (y = 0.495 .. 0.806)
  addTubeBetween(stand, [0, 0.036, poleZ], [0, 0.495, poleZ], 0.0110, 0.0115, standMetalMat, 14, false);
  addTubeBetween(stand, [0, 0.495, poleZ], [0, 0.806, poleZ], 0.0080, 0.0080, chromeMat, 12, false);
  addMesh(stand, new THREE.CylinderGeometry(0.010, 0.010, 0.012, 12), blackPlasticMat, [0, 0.808, poleZ], [0, 0, 0], [1, 1, 1], true);

  // Компактная зажимная муфта высоты (y = 0.495) — барашек направлен НАЗАД (-Z), чтобы НЕ торчал сбоку у грифа!
  addMesh(stand, new THREE.CylinderGeometry(0.0148, 0.0158, 0.044, 14), blackPlasticMat, [0, 0.495, poleZ]);
  addMesh(stand, new THREE.CylinderGeometry(0.0154, 0.0154, 0.0045, 14), chromeMat, [0, 0.514, poleZ], [0, 0, 0], [1, 1, 1], true);
  addMesh(stand, new THREE.CylinderGeometry(0.0160, 0.0160, 0.0045, 14), chromeMat, [0, 0.476, poleZ], [0, 0, 0], [1, 1, 1], true);
  // Аккуратный эргономичный барашек зажима строго СЗАДИ муфты (-Z)
  addTubeBetween(stand, [0, 0.495, poleZ - 0.014], [0, 0.495, poleZ - 0.030], 0.0030, 0.0030, chromeMat, 8, true);
  addMesh(stand, new THREE.CylinderGeometry(0.0072, 0.0066, 0.013, 12), blackPlasticMat, [0, 0.495, poleZ - 0.035], [Math.PI / 2, 0, 0], [1, 1, 1], true);
  addMesh(stand, new THREE.CylinderGeometry(0.0052, 0.0052, 0.002, 12), chromeMat, [0, 0.495, poleZ - 0.042], [Math.PI / 2, 0, 0], [1, 1, 1], true);

  // Верхний и нижний хабы треноги (строго на оси штанги!)
  const hubTopY = 0.112;
  const hubBotY = 0.046;
  addMesh(stand, new THREE.CylinderGeometry(0.0185, 0.0195, 0.036, 14), blackPlasticMat, [0, hubTopY, poleZ]);
  addMesh(stand, new THREE.CylinderGeometry(0.0170, 0.0175, 0.024, 14), blackPlasticMat, [0, hubBotY, poleZ]);
  addMesh(stand, new THREE.CylinderGeometry(0.0115, 0.0125, 0.014, 12), foamMat, [0, 0.030, poleZ], [0, 0, 0], [1, 1, 1], true);

  // 3 складные ножки + 3 диагональные распорки + 3 нескользящие пятки — всё сварено точно «точка-в-точку»!
  const legAngles = [Math.PI * 0.24, -Math.PI * 0.24, Math.PI];
  for (const ang of legAngles) {
    const dirX = Math.sin(ang);
    const dirZ = Math.cos(ang);
    const pHubTop = [dirX * 0.015, hubTopY, poleZ + dirZ * 0.015];
    const pFoot = [dirX * 0.248, 0.016, poleZ + dirZ * 0.248];
    const pMid = [
      pHubTop[0] + (pFoot[0] - pHubTop[0]) * 0.48,
      pHubTop[1] + (pFoot[1] - pHubTop[1]) * 0.48,
      pHubTop[2] + (pFoot[2] - pHubTop[2]) * 0.48
    ];
    const pHubBot = [dirX * 0.014, hubBotY, poleZ + dirZ * 0.014];

    // Основная ножка из сатиновой стали (точно от хаба до пятки!)
    addTubeBetween(stand, pHubTop, pFoot, 0.0076, 0.0076, standMetalMat, 10, false);
    // Диагональная складная распорка (точно от нижнего хаба до середины ножки!)
    addTubeBetween(stand, pHubBot, pMid, 0.0038, 0.0038, darkChromeMat, 8, true);
    // Хромированные шарнирные заклёпки на обоих концах распорки и на хабе
    addMesh(stand, new THREE.SphereGeometry(0.0044, 8, 6), chromeMat, pHubTop, [0, 0, 0], [1, 1, 1], true);
    addMesh(stand, new THREE.SphereGeometry(0.0046, 8, 6), chromeMat, pMid, [0, 0, 0], [1, 1, 1], true);
    // Нескользящая ребристая резиновая пятка точно на конце ножки на полу (y = 0)
    addMesh(stand, new THREE.CylinderGeometry(0.0105, 0.0145, 0.020, 12), foamMat, [pFoot[0], 0.010, pFoot[2]]);
    addMesh(stand, new THREE.CylinderGeometry(0.0150, 0.0158, 0.004, 12), blackPlasticMat, [pFoot[0], 0.002, pFoot[2]], [0, 0, 0], [1, 1, 1], true);
  }

  // Нижняя вилка-колыбель: точно подпирает нижний край деки (y = 0.146, z = 0.006..0.072) без зазоров!
  const cradleY = 0.144;
  addMesh(stand, new THREE.CylinderGeometry(0.0155, 0.0155, 0.030, 12), blackPlasticMat, [0, cradleY, poleZ]);
  addTubeBetween(stand, [0, cradleY, poleZ], [0, cradleY, -0.012], 0.0080, 0.0080, standMetalMat, 10, false);
  // Поворотный шарнир с хромированным болтом
  addMesh(stand, new THREE.BoxGeometry(0.030, 0.020, 0.022), blackPlasticMat, [0, cradleY, -0.010]);
  addMesh(stand, new THREE.CylinderGeometry(0.0038, 0.0038, 0.026, 10), chromeMat, [0, cradleY, -0.010], [Math.PI / 2, 0, 0], [1, 1, 1], true);
  // Поперечина и 2 компактных ребристых валика-опоры (r = 0.0092) с загнутыми передними упорами
  addTubeBetween(stand, [-0.094, cradleY, -0.008], [0.094, cradleY, -0.008], 0.0065, 0.0065, standMetalMat, 10, false);
  for (const sx of [-1, 1]) {
    const ax = sx * 0.094;
    // Прямой валик под декой
    addTubeBetween(stand, [ax, cradleY, -0.008], [ax, cradleY + 0.003, 0.072], 0.0092, 0.0092, foamMat, 12, false);
    // Плавный передний загиб-упор вверх
    addTubeBetween(stand, [ax, cradleY + 0.003, 0.072], [ax, cradleY + 0.032, 0.080], 0.0086, 0.0092, foamMat, 12, false);
    // Кольцо-манжета сзади и сферическая заглушка на кончике
    addMesh(stand, new THREE.CylinderGeometry(0.0098, 0.0098, 0.006, 12), blackPlasticMat, [ax, cradleY, -0.008], [Math.PI / 2, 0, 0], [1, 1, 1], true);
    addMesh(stand, new THREE.SphereGeometry(0.0090, 10, 8), blackPlasticMat, [ax, cradleY + 0.034, 0.081], [0, 0, 0], [1, 1, 1], true);
  }

  // Верхний захват-вилка под гриф (y = 0.802):
  // Вычисленная мировая координата тыльной стороны кленового грифа на высоте y = 0.802: z ≈ -0.060!
  // Ставим U-образную вилку точно вокруг грифа (центр z = -0.048, радиус 0.025, тонкий профиль r = 0.0056) — НИКАКОГО ПЛАВАНИЯ В ВОЗДУХЕ!
  const yokeY = 0.802;
  addMesh(stand, new THREE.BoxGeometry(0.020, 0.022, 0.024), blackPlasticMat, [0, yokeY, poleZ + 0.004]);
  addTubeBetween(stand, [0, yokeY, poleZ + 0.010], [0, yokeY, -0.070], 0.0064, 0.0064, chromeMat, 10, false);
  // Аккуратная U-образная дуга вилки, плотно охватывающая тыл и бока кленового грифа
  addMesh(stand, new THREE.TorusGeometry(0.025, 0.0056, 10, 18, Math.PI * 1.06), foamMat, [0, yokeY, -0.045], [-Math.PI / 2, 0, -Math.PI * 0.03], [1, 1, 1], true);
  addMesh(stand, new THREE.SphereGeometry(0.0062, 10, 8), blackPlasticMat, [-0.025, yokeY, -0.044], [0, 0, 0], [1, 1, 1], true);
  addMesh(stand, new THREE.SphereGeometry(0.0062, 10, 8), blackPlasticMat, [0.025, yokeY, -0.044], [0, 0, 0], [1, 1, 1], true);

  // =========================================================================
  // 2. КОРПУС FENDER '60s CUSTOM TELECASTER + БЕЛАЯ ОКАНТОВКА
  // =========================================================================
  const guitar = new THREE.Group();
  guitar.position.set(0, 0.150, 0.044);
  guitar.rotation.x = -0.165;
  root.add(guitar);

  const bodyThick = 0.044;

  const bodyShape = new THREE.Shape();
  bodyShape.moveTo(0.0, 0.0);
  bodyShape.bezierCurveTo(0.102, 0.0, 0.162, 0.022, 0.162, 0.102);
  bodyShape.bezierCurveTo(0.162, 0.158, 0.122, 0.186, 0.118, 0.228);
  bodyShape.bezierCurveTo(0.115, 0.264, 0.130, 0.300, 0.124, 0.332);
  bodyShape.bezierCurveTo(0.120, 0.348, 0.098, 0.350, 0.090, 0.332);
  bodyShape.bezierCurveTo(0.082, 0.312, 0.076, 0.284, 0.054, 0.284);
  bodyShape.bezierCurveTo(0.036, 0.284, 0.030, 0.304, 0.028, 0.324);
  bodyShape.lineTo(-0.028, 0.324);
  bodyShape.bezierCurveTo(-0.036, 0.342, -0.068, 0.358, -0.102, 0.354);
  bodyShape.bezierCurveTo(-0.136, 0.348, -0.142, 0.306, -0.132, 0.264);
  bodyShape.bezierCurveTo(-0.122, 0.234, -0.114, 0.212, -0.134, 0.172);
  bodyShape.bezierCurveTo(-0.162, 0.122, -0.162, 0.022, -0.102, 0.0);
  bodyShape.bezierCurveTo(-0.054, 0.0, -0.018, 0.0, 0.0, 0.0);

  const bindFrontGeo = new THREE.ExtrudeGeometry(bodyShape, {
    depth: 0.0042,
    bevelEnabled: true,
    bevelSegments: 2,
    bevelSize: 0.0028,
    bevelThickness: 0.0012
  });
  bindFrontGeo.computeVertexNormals();
  addMesh(guitar, bindFrontGeo, bindingMat, [0, 0, bodyThick * 0.5 - 0.0056], [0, 0, 0], [1, 1, 1], true);
  addMesh(guitar, bindFrontGeo, bindingMat, [0, 0, -bodyThick * 0.5 + 0.0014], [0, 0, 0], [1, 1, 1], true);

  const bodyGeo = new THREE.ExtrudeGeometry(bodyShape, {
    depth: bodyThick - 0.0030,
    bevelEnabled: true,
    bevelSegments: 3,
    steps: 1,
    bevelSize: 0.0016,
    bevelThickness: 0.0015
  });
  bodyGeo.translate(0, 0, -(bodyThick - 0.0030) * 0.5);
  normalizeExtrudeUV(bodyGeo);
  bodyGeo.computeVertexNormals();
  addMesh(guitar, bodyGeo, bodyMat, [0, 0, 0]);

  const frontZ = bodyThick * 0.5;
  const backZ = -bodyThick * 0.5;

  // =========================================================================
  // 3. ПИКГАРД TELECASTER
  // =========================================================================
  const pgShape = new THREE.Shape();
  pgShape.moveTo(-0.082, 0.172);
  pgShape.lineTo(0.064, 0.172);
  pgShape.bezierCurveTo(0.066, 0.194, 0.098, 0.194, 0.100, 0.172);
  pgShape.lineTo(0.114, 0.172);
  pgShape.bezierCurveTo(0.108, 0.198, 0.104, 0.224, 0.106, 0.252);
  pgShape.bezierCurveTo(0.108, 0.282, 0.122, 0.306, 0.116, 0.330);
  pgShape.bezierCurveTo(0.112, 0.340, 0.100, 0.340, 0.094, 0.326);
  pgShape.bezierCurveTo(0.084, 0.306, 0.078, 0.276, 0.054, 0.276);
  pgShape.bezierCurveTo(0.036, 0.276, 0.030, 0.296, 0.028, 0.320);
  pgShape.lineTo(-0.028, 0.320);
  pgShape.bezierCurveTo(-0.048, 0.316, -0.072, 0.284, -0.082, 0.242);
  pgShape.bezierCurveTo(-0.090, 0.210, -0.092, 0.184, -0.082, 0.172);
  pgShape.closePath();

  const pgBlackGeo = new THREE.ExtrudeGeometry(pgShape, {
    depth: 0.0014,
    bevelEnabled: true,
    bevelSegments: 1,
    bevelSize: 0.0014,
    bevelThickness: 0.0004
  });
  const pgWhiteGeo = new THREE.ExtrudeGeometry(pgShape, {
    depth: 0.0020,
    bevelEnabled: true,
    bevelSegments: 2,
    bevelSize: 0.0005,
    bevelThickness: 0.0004
  });
  normalizeExtrudeUV(pgWhiteGeo);
  pgWhiteGeo.computeVertexNormals();
  addMesh(guitar, pgBlackGeo, pgLayerBlackMat, [0, 0, frontZ + 0.0004], [0, 0, 0], [1, 1, 1], true);
  addMesh(guitar, pgWhiteGeo, pickguardMat, [0, 0, frontZ + 0.0019], [0, 0, 0], [1, 1, 1], true);

  const pgScrewRingGeo = new THREE.CylinderGeometry(0.0026, 0.0026, 0.0012, 8);
  const pgScrewGeo = new THREE.CylinderGeometry(0.0019, 0.0019, 0.0022, 8);
  const pgScrews = [
    [-0.036, 0.312], [-0.074, 0.246], [-0.078, 0.180],
    [0.056, 0.180], [0.108, 0.180], [0.112, 0.268],
    [0.108, 0.330], [0.036, 0.290]
  ];
  for (const [sx, sy] of pgScrews) {
    addMesh(guitar, pgScrewRingGeo, darkChromeMat, [sx, sy, frontZ + 0.0038], [Math.PI / 2, 0, 0], [1, 1, 1], true);
    addMesh(guitar, pgScrewGeo, chromeMat, [sx, sy, frontZ + 0.0044], [Math.PI / 2, 0, 0], [1, 1, 1], true);
  }

  // =========================================================================
  // 4. ЗЕРКАЛЬНЫЙ БРИДЖ С 6 СЁДЛАМИ И НАКЛОННЫМ СИНГЛОМ
  // =========================================================================
  const bridgeY = 0.123;
  addMesh(guitar, new THREE.BoxGeometry(0.080, 0.100, 0.0018), cavityBlackMat, [0, bridgeY, frontZ + 0.0012], [0, 0, 0], [1, 1, 1], true);
  addMesh(guitar, new THREE.BoxGeometry(0.078, 0.098, 0.0032), chromeMat, [0, bridgeY, frontZ + 0.0028]);
  addMesh(guitar, new THREE.BoxGeometry(0.0028, 0.098, 0.0068), chromeMat, [-0.038, bridgeY, frontZ + 0.0058], [0, 0, 0], [1, 1, 1], true);
  addMesh(guitar, new THREE.BoxGeometry(0.0028, 0.098, 0.0068), chromeMat, [0.038, bridgeY, frontZ + 0.0058], [0, 0, 0], [1, 1, 1], true);
  addMesh(guitar, new THREE.BoxGeometry(0.079, 0.0035, 0.0095), chromeMat, [0, bridgeY - 0.047, frontZ + 0.0072], [0, 0, 0], [1, 1, 1], true);
  for (const [bx, by] of [[-0.032, bridgeY + 0.042], [0.032, bridgeY + 0.042], [-0.032, bridgeY - 0.038], [0.032, bridgeY - 0.038]]) {
    addMesh(guitar, pgScrewGeo, darkChromeMat, [bx, by, frontZ + 0.0048], [Math.PI / 2, 0, 0], [1, 1, 1], true);
  }

  const saddleBlockGeo = new THREE.BoxGeometry(0.0086, 0.0155, 0.0072);
  const grubScrewGeo = new THREE.CylinderGeometry(0.0008, 0.0008, 0.0035, 6);
  const intSpringGeo = new THREE.CylinderGeometry(0.0021, 0.0021, 0.011, 8);
  const saddleOffsets = [0.0, 0.0014, 0.0026, 0.0008, 0.0020, 0.0032];
  for (let i = 0; i < 6; i++) {
    const sx = -0.025 + i * 0.0100;
    const sy = bridgeY - 0.028 + saddleOffsets[i];
    addMesh(guitar, saddleBlockGeo, chromeMat, [sx, sy, frontZ + 0.0080], [0, 0, 0], [1, 1, 1], true);
    addMesh(guitar, grubScrewGeo, blackPlasticMat, [sx - 0.0024, sy + 0.0035, frontZ + 0.0118], [Math.PI / 2, 0, 0], [1, 1, 1], true);
    addMesh(guitar, grubScrewGeo, blackPlasticMat, [sx + 0.0024, sy + 0.0035, frontZ + 0.0118], [Math.PI / 2, 0, 0], [1, 1, 1], true);
    addMesh(guitar, intSpringGeo, blackPlasticMat, [sx, sy - 0.012, frontZ + 0.0075], [0, 0, 0], [1, 1, 1], true);
  }

  const bPickup = new THREE.Group();
  bPickup.position.set(0, bridgeY + 0.016, frontZ + 0.0046);
  bPickup.rotation.z = -0.22;
  addMesh(bPickup, new THREE.BoxGeometry(0.056, 0.0205, 0.0018), cavityBlackMat, [0, 0, -0.0004], [0, 0, 0], [1, 1, 1], true);
  addMesh(bPickup, new THREE.CylinderGeometry(0.0102, 0.0102, 0.0018, 12), cavityBlackMat, [-0.028, 0, -0.0004], [Math.PI / 2, 0, 0], [1, 1, 1], true);
  addMesh(bPickup, new THREE.CylinderGeometry(0.0102, 0.0102, 0.0018, 12), cavityBlackMat, [0.028, 0, -0.0004], [Math.PI / 2, 0, 0], [1, 1, 1], true);
  addMesh(bPickup, new THREE.BoxGeometry(0.052, 0.0172, 0.0068), blackPlasticMat, [0, 0, 0.0032], [0, 0, 0], [1, 1, 1], true);
  addMesh(bPickup, new THREE.CylinderGeometry(0.0086, 0.0086, 0.0068, 12), blackPlasticMat, [-0.026, 0, 0.0032], [Math.PI / 2, 0, 0], [1, 1, 1], true);
  addMesh(bPickup, new THREE.CylinderGeometry(0.0086, 0.0086, 0.0068, 12), blackPlasticMat, [0.026, 0, 0.0032], [Math.PI / 2, 0, 0], [1, 1, 1], true);
  for (const [px, py] of [[0.002, 0.0138], [-0.015, -0.0138], [0.017, -0.0138]]) {
    addMesh(bPickup, pgScrewGeo, chromeMat, [px, py, 0.0026], [Math.PI / 2, 0, 0], [1, 1, 1], true);
  }
  for (let i = 0; i < 6; i++) {
    const px = -0.024 + i * 0.0096;
    addMesh(bPickup, new THREE.CylinderGeometry(0.0024, 0.0024, 0.0080, 10), chromeMat, [px, 0, 0.0038], [Math.PI / 2, 0, 0], [1, 1, 1], true);
  }
  guitar.add(bPickup);

  // =========================================================================
  // 5. ТОНКИЙ ЗЕРКАЛЬНО-ХРОМИРОВАННЫЙ НЕКОВЫЙ СИНГЛ-«ЛИПСТИК»
  // =========================================================================
  const nPickupY = 0.278;
  addMesh(guitar, new THREE.BoxGeometry(0.056, 0.0156, 0.0018), cavityBlackMat, [0, nPickupY, frontZ + 0.0036], [0, 0, 0], [1, 1, 1], true);
  addMesh(guitar, new THREE.CylinderGeometry(0.0078, 0.0078, 0.0018, 12), cavityBlackMat, [-0.028, nPickupY, frontZ + 0.0036], [Math.PI / 2, 0, 0], [1, 1, 1], true);
  addMesh(guitar, new THREE.CylinderGeometry(0.0078, 0.0078, 0.0018, 12), cavityBlackMat, [0.028, nPickupY, frontZ + 0.0036], [Math.PI / 2, 0, 0], [1, 1, 1], true);
  addMesh(guitar, new THREE.BoxGeometry(0.054, 0.0140, 0.0080), chromeMat, [0, nPickupY, frontZ + 0.0070], [0, 0, 0], [1, 1, 1], true);
  addMesh(guitar, new THREE.CylinderGeometry(0.0070, 0.0070, 0.0080, 12), chromeMat, [-0.027, nPickupY, frontZ + 0.0070], [Math.PI / 2, 0, 0], [1, 1, 1], true);
  addMesh(guitar, new THREE.CylinderGeometry(0.0070, 0.0070, 0.0080, 12), chromeMat, [0.027, nPickupY, frontZ + 0.0070], [Math.PI / 2, 0, 0], [1, 1, 1], true);
  addMesh(guitar, pgScrewGeo, darkChromeMat, [-0.037, nPickupY, frontZ + 0.0046], [Math.PI / 2, 0, 0], [1, 1, 1], true);
  addMesh(guitar, pgScrewGeo, darkChromeMat, [0.037, nPickupY, frontZ + 0.0046], [Math.PI / 2, 0, 0], [1, 1, 1], true);

  // =========================================================================
  // 6. ВЕРТИКАЛЬНАЯ ЗЕРКАЛЬНАЯ КОНТРОЛЬНАЯ ПАНЕЛЬ
  // =========================================================================
  const ctrlGrp = new THREE.Group();
  ctrlGrp.position.set(0.082, 0.110, frontZ + 0.0032);
  addMesh(ctrlGrp, new THREE.BoxGeometry(0.033, 0.126, 0.0016), cavityBlackMat, [0, 0, -0.0015], [0, 0, 0], [1, 1, 1], true);
  addMesh(ctrlGrp, new THREE.CylinderGeometry(0.0165, 0.0165, 0.0016, 14), cavityBlackMat, [0, 0.063, -0.0015], [Math.PI / 2, 0, 0], [1, 1, 1], true);
  addMesh(ctrlGrp, new THREE.CylinderGeometry(0.0165, 0.0165, 0.0016, 14), cavityBlackMat, [0, -0.063, -0.0015], [Math.PI / 2, 0, 0], [1, 1, 1], true);
  addMesh(ctrlGrp, new THREE.BoxGeometry(0.031, 0.124, 0.0032), chromeMat);
  addMesh(ctrlGrp, new THREE.CylinderGeometry(0.0155, 0.0155, 0.0032, 14), chromeMat, [0, 0.062, 0], [Math.PI / 2, 0, 0], [1, 1, 1], true);
  addMesh(ctrlGrp, new THREE.CylinderGeometry(0.0155, 0.0155, 0.0032, 14), chromeMat, [0, -0.062, 0], [Math.PI / 2, 0, 0], [1, 1, 1], true);
  addMesh(ctrlGrp, pgScrewGeo, darkChromeMat, [0, 0.068, 0.0028], [Math.PI / 2, 0, 0], [1, 1, 1], true);
  addMesh(ctrlGrp, pgScrewGeo, darkChromeMat, [0, -0.068, 0.0028], [Math.PI / 2, 0, 0], [1, 1, 1], true);
  addMesh(ctrlGrp, grubScrewGeo, darkChromeMat, [-0.005, 0.056, 0.0026], [Math.PI / 2, 0, 0], [1, 1, 1], true);
  addMesh(ctrlGrp, grubScrewGeo, darkChromeMat, [0.005, 0.026, 0.0026], [Math.PI / 2, 0, 0], [1, 1, 1], true);
  addMesh(ctrlGrp, new THREE.BoxGeometry(0.0034, 0.022, 0.004), cavityBlackMat, [0, 0.041, 0.0016], [0, 0, 0.30], [1, 1, 1], true);
  addMesh(ctrlGrp, new THREE.BoxGeometry(0.0018, 0.006, 0.012), chromeMat, [0, 0.043, 0.0075], [-0.26, 0, 0.30], [1, 1, 1], true);
  addMesh(ctrlGrp, new THREE.CylinderGeometry(0.0054, 0.0042, 0.0115, 12), blackPlasticMat, [-0.002, 0.046, 0.0155], [Math.PI / 2 - 0.26, 0, 0], [1, 1, 1], true);
  for (const ky of [0.000, -0.045]) {
    addMesh(ctrlGrp, new THREE.CylinderGeometry(0.0102, 0.0102, 0.0022, 16), cavityBlackMat, [0, ky, 0.0024], [Math.PI / 2, 0, 0], [1, 1, 1], true);
    addMesh(ctrlGrp, new THREE.CylinderGeometry(0.0098, 0.0098, 0.0165, 16), knurlMat, [0, ky, 0.0110], [Math.PI / 2, 0, 0], [1, 1, 1], true);
    addMesh(ctrlGrp, new THREE.CylinderGeometry(0.0080, 0.0096, 0.0030, 16), chromeMat, [0, ky, 0.0202], [Math.PI / 2, 0, 0], [1, 1, 1], true);
  }
  guitar.add(ctrlGrp);

  const jackGrp = new THREE.Group();
  jackGrp.position.set(0.112, 0.018, 0);
  jackGrp.rotation.z = -0.94;
  addMesh(jackGrp, new THREE.CylinderGeometry(0.0115, 0.0115, 0.007, 14), chromeMat, [0, 0, 0], [0, 0, 0], [1, 1, 1], true);
  addMesh(jackGrp, new THREE.CylinderGeometry(0.0062, 0.0062, 0.0085, 6), darkChromeMat, [0, 0.001, 0], [0, 0, 0], [1, 1, 1], true);
  addMesh(jackGrp, new THREE.CylinderGeometry(0.0036, 0.0036, 0.0095, 10), cavityBlackMat, [0, 0.0015, 0], [0, 0, 0], [1, 1, 1], true);
  guitar.add(jackGrp);

  for (const [bx, by, rz] of [[0, -0.005, 0], [-0.088, 0.357, 0.14]]) {
    const sb = new THREE.Group();
    sb.position.set(bx, by, 0);
    sb.rotation.z = rz;
    addMesh(sb, new THREE.CylinderGeometry(0.0068, 0.0068, 0.002, 10), blackPlasticMat, [0, 0.002, 0], [0, 0, 0], [1, 1, 1], true);
    addMesh(sb, new THREE.CylinderGeometry(0.0066, 0.0042, 0.011, 12), chromeMat, [0, -0.004, 0], [0, 0, 0], [1, 1, 1], true);
    guitar.add(sb);
  }

  addMesh(guitar, new THREE.BoxGeometry(0.050, 0.062, 0.0035), chromeMat, [0, 0.310, backZ - 0.002]);
  for (const sx of [-0.0175, 0.0175]) {
    for (const sy of [-0.0225, 0.0225]) {
      addMesh(guitar, new THREE.CylinderGeometry(0.0030, 0.0030, 0.005, 8), darkChromeMat, [sx, 0.310 + sy, backZ - 0.004], [Math.PI / 2, 0, 0], [1, 1, 1], true);
    }
  }
  for (let i = 0; i < 6; i++) {
    const fx = -0.025 + i * 0.0100;
    addMesh(guitar, new THREE.CylinderGeometry(0.0034, 0.0034, 0.0032, 10), brassMat, [fx, bridgeY - 0.028, backZ - 0.0012], [Math.PI / 2, 0, 0], [1, 1, 1], true);
    addMesh(guitar, new THREE.CylinderGeometry(0.0016, 0.0016, 0.0038, 8), cavityBlackMat, [fx, bridgeY - 0.028, backZ - 0.0015], [Math.PI / 2, 0, 0], [1, 1, 1], true);
  }

  // =========================================================================
  // 7. ГРИФ, ПОРИСТЫЙ ПАЛИСАНДР И КОМПАКТНАЯ ОКРУГЛАЯ ГОЛОВА TELECASTER
  // =========================================================================
  const neckStartY = 0.296;
  const scaleLen = 0.648;
  const nutY = (bridgeY - 0.028) + scaleLen; // 0.743
  const neckLen = nutY - neckStartY; // 0.447

  const neckGeo = new THREE.CylinderGeometry(0.021, 0.027, neckLen, 14, 1, false, Math.PI * 0.5, Math.PI);
  neckGeo.scale(1.0, 1.0, 0.72);
  neckGeo.computeVertexNormals();
  addMesh(guitar, neckGeo, mapleMat, [0, neckStartY + neckLen * 0.5, frontZ + 0.006]);
  addMesh(guitar, new THREE.BoxGeometry(0.0052, neckLen * 0.86, 0.0045), walnutMat, [0, neckStartY + neckLen * 0.52, frontZ - 0.0102], [-0.0095, 0, 0], [1, 1, 1], true);

  const fbGeo = new THREE.BoxGeometry(0.048, neckLen + 0.012, 0.0055);
  const fbPos = fbGeo.attributes.position;
  for (let i = 0; i < fbPos.count; i++) {
    const py = fbPos.getY(i);
    const t = (py + (neckLen + 0.012) * 0.5) / (neckLen + 0.012);
    const wScale = 1.13 - t * 0.26;
    fbPos.setX(i, fbPos.getX(i) * wScale);
  }
  fbGeo.computeVertexNormals();
  const fbZ = frontZ + 0.0085;
  addMesh(guitar, fbGeo, rosewoodMat, [0, neckStartY + neckLen * 0.5 - 0.004, fbZ]);

  const fretPositions = [nutY];
  for (let n = 1; n <= 21; n++) {
    const fy = nutY - scaleLen * (1 - Math.pow(2, -n / 12));
    fretPositions.push(fy);
    const t = (fy - neckStartY) / neckLen;
    const fw = 0.048 * (1.13 - t * 0.26);
    addMesh(guitar, new THREE.CylinderGeometry(0.0009, 0.0009, fw, 6), chromeMat, [0, fy, fbZ + 0.0031], [0, 0, Math.PI / 2], [1, 1, 1], true);
  }

  const dotGeo = new THREE.CylinderGeometry(0.0030, 0.0030, 0.0018, 12);
  const dotFrets = [3, 5, 7, 9, 12, 15, 17, 19, 21];
  for (const f of dotFrets) {
    const midY = (fretPositions[f - 1] + fretPositions[f]) * 0.5;
    if (f === 12) {
      addMesh(guitar, dotGeo, clayDotMat, [-0.0108, midY, fbZ + 0.0026], [Math.PI / 2, 0, 0], [1, 1, 1], true);
      addMesh(guitar, dotGeo, clayDotMat, [0.0108, midY, fbZ + 0.0026], [Math.PI / 2, 0, 0], [1, 1, 1], true);
    } else {
      addMesh(guitar, dotGeo, clayDotMat, [0, midY, fbZ + 0.0026], [Math.PI / 2, 0, 0], [1, 1, 1], true);
    }
  }

  addMesh(guitar, new THREE.BoxGeometry(0.042, 0.0040, 0.0058), boneMat, [0, nutY + 0.001, fbZ + 0.0028], [0, 0, 0], [1, 1, 1], true);

  const hsShape = new THREE.Shape();
  hsShape.moveTo(-0.021, 0.0);
  hsShape.lineTo(0.021, 0.0);
  hsShape.bezierCurveTo(0.024, 0.022, 0.034, 0.044, 0.032, 0.072);
  hsShape.bezierCurveTo(0.030, 0.090, 0.018, 0.100, 0.020, 0.114);
  hsShape.bezierCurveTo(0.022, 0.124, 0.030, 0.132, 0.024, 0.142);
  hsShape.bezierCurveTo(0.016, 0.150, -0.002, 0.150, -0.008, 0.138);
  hsShape.lineTo(-0.025, 0.028);
  hsShape.bezierCurveTo(-0.026, 0.014, -0.024, 0.005, -0.021, 0.0);

  const hsGeo = new THREE.ExtrudeGeometry(hsShape, {
    depth: 0.0132,
    bevelEnabled: true,
    bevelSegments: 3,
    bevelSize: 0.0012,
    bevelThickness: 0.0012
  });
  normalizeExtrudeUV(hsGeo);
  hsGeo.computeVertexNormals();
  const hsZ = frontZ - 0.009;
  addMesh(guitar, hsGeo, headstockMat, [0, nutY + 0.002, hsZ]);

  addMesh(guitar, new THREE.BoxGeometry(0.040, 0.011, 0.0068), mapleMat, [0, nutY + 0.004, hsZ + 0.0138], [0.46, 0, 0], [1, 1, 1], true);
  addMesh(guitar, new THREE.CylinderGeometry(0.0036, 0.0036, 0.016, 10), walnutMat, [0, nutY + 0.013, hsZ + 0.0138], [0, 0, 0], [1, 1, 0.45], true);

  const tunerBushGeo = new THREE.CylinderGeometry(0.0042, 0.0045, 0.0032, 6);
  const tunerPostGeo = new THREE.CylinderGeometry(0.0022, 0.0022, 0.017, 10);
  const tunerWrapGeo = new THREE.CylinderGeometry(0.0030, 0.0030, 0.0050, 10);
  const tunerGearGeo = new THREE.BoxGeometry(0.0105, 0.0115, 0.0085);
  const tunerShaftGeo = new THREE.CylinderGeometry(0.0015, 0.0015, 0.011, 8);
  const tunerKeyGeo = new THREE.SphereGeometry(0.0056, 12, 8);
  const tunerPos = [];
  for (let i = 0; i < 6; i++) {
    const ty = nutY + 0.026 + i * 0.0204;
    const tx = -0.0165 + i * 0.0033;
    tunerPos.push([tx, ty]);
    addMesh(guitar, tunerBushGeo, chromeMat, [tx, ty, hsZ + 0.0145], [Math.PI / 2, 0, 0], [1, 1, 1], true);
    addMesh(guitar, tunerPostGeo, chromeMat, [tx, ty, hsZ + 0.0200], [Math.PI / 2, 0, 0], [1, 1, 1], true);
    addMesh(guitar, tunerWrapGeo, darkChromeMat, [tx, ty, hsZ + 0.0210], [Math.PI / 2, 0, 0], [1, 1, 1], true);
    addMesh(guitar, tunerGearGeo, chromeMat, [tx, ty, hsZ - 0.0045], [0, 0, -0.15], [1, 1, 1], true);
    addMesh(guitar, tunerShaftGeo, chromeMat, [tx - 0.0090, ty + 0.0015, hsZ - 0.0045], [0, 0, Math.PI / 2 - 0.15], [1, 1, 1], true);
    addMesh(guitar, tunerKeyGeo, chromeMat, [tx - 0.0158, ty + 0.0026, hsZ - 0.0045], [0.22, 0, -0.15], [0.95, 1.16, 0.38], true);
  }

  addMesh(guitar, new THREE.CylinderGeometry(0.0018, 0.0018, 0.0040, 8), darkChromeMat, [0.006, nutY + 0.068, hsZ + 0.0155], [Math.PI / 2, 0, 0], [1, 1, 1], true);
  addMesh(guitar, new THREE.BoxGeometry(0.0080, 0.0038, 0.0018), chromeMat, [0.006, nutY + 0.068, hsZ + 0.0176], [0, 0, 0], [1, 1, 1], true);

  for (let i = 0; i < 6; i++) {
    const bx = -0.025 + i * 0.0100;
    const nx = -0.0170 + i * 0.0068;
    const [tx, ty] = tunerPos[i];
    const strR = 0.00048 + (5 - i) * 0.00011;
    const sMat = i < 3 ? woundStringMat : stringMat;

    const len1 = Math.hypot(nx - bx, (nutY + 0.001) - (bridgeY - 0.028));
    const s1 = new THREE.Mesh(new THREE.CylinderGeometry(strR, strR, len1, 6), sMat);
    s1.position.set((bx + nx) * 0.5, ((bridgeY - 0.028) + (nutY + 0.001)) * 0.5, fbZ + 0.0056);
    s1.rotation.z = -Math.atan2(nx - bx, (nutY + 0.001) - (bridgeY - 0.028));
    s1.userData.noOutline = true;
    guitar.add(s1);

    const pNut = new THREE.Vector3(nx, nutY + 0.001, fbZ + 0.0056);
    const pTun = new THREE.Vector3(tx, ty, hsZ + 0.0215);
    const dir2 = pTun.clone().sub(pNut);
    const s2 = new THREE.Mesh(new THREE.CylinderGeometry(strR, strR, dir2.length(), 6), sMat);
    s2.position.copy(pNut).addScaledVector(dir2, 0.5);
    s2.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir2.clone().normalize());
    s2.userData.noOutline = true;
    guitar.add(s2);
  }

  return root;
}

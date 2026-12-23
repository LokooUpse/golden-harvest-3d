import * as THREE from 'three';
import { mergeStaticGroupByMaterial, freezeStaticMatrices } from '../render/StaticBatcher.js';

/**
 * Золотая Жатва 3D v3.6.0 — Фермерское баскетбольное кольцо (одобренная модель)
 * и пасхалка со счётчиком 00–99 на экране ЭЛТ-телевизора «Колос-310» в хабе.
 */

export function buildBasketballHoop360(makeMat, textures300, outlineMgr, worldPos = { x: 1.6, z: 15.6 }, yaw = Math.PI - 0.12) {
  const matHoop = textures300.createMatFactory(makeMat, 'hoop360');

  const boardFaceMat = matHoop(0xffffff, 1);
  const timberMat = matHoop(0xffffff, 2, { rep: [1, 3] });
  const timberShortMat = matHoop(0xf2e4d4, 2, { rep: [1, 1] });
  const ironMat = matHoop(0xffffff, 3);
  const stoneMat = matHoop(0xffffff, 4);
  const netMat = matHoop(0xffffff, 5, { rep: [1, 3] });
  const rimOrangeMat = matHoop(0xf05224, 0);
  const frameRedMat = matHoop(0xd83c2c, 0);
  const boltSilverMat = matHoop(0xc8d0d8, 0);
  const grassTuftMat = matHoop(0x52a83a, 0);

  const root = new THREE.Group();
  root.position.set(worldPos.x, 0, worldPos.z);
  root.rotation.y = yaw;

  const staticGroup = new THREE.Group();
  root.add(staticGroup);

  // 1. Каменный постамент с фаской, травой и кованым фланцем с 4 болтами
  const baseBottom = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.56, 0.24, 8), stoneMat);
  baseBottom.rotation.y = Math.PI / 8;
  baseBottom.position.y = 0.12;
  staticGroup.add(baseBottom);

  const baseCap = new THREE.Mesh(new THREE.CylinderGeometry(0.40, 0.46, 0.10, 8), stoneMat);
  baseCap.rotation.y = Math.PI / 8;
  baseCap.position.y = 0.29;
  staticGroup.add(baseCap);

  for (const [gx, gz, sc] of [[-0.48, 0.24, 1.0], [0.46, -0.22, 0.85], [0.32, 0.42, 0.78]]) {
    for (let k = 0; k < 3; k++) {
      const blade = new THREE.Mesh(new THREE.ConeGeometry(0.035 * sc, 0.18 * sc, 4), grassTuftMat);
      const a = k * 2.1 + gx * 3.0;
      blade.position.set(gx + Math.cos(a) * 0.05, 0.08 * sc, gz + Math.sin(a) * 0.05);
      blade.rotation.set(Math.sin(a) * 0.28, a, Math.cos(a) * 0.28);
      staticGroup.add(blade);
    }
  }

  const flange = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.04, 0.42), ironMat);
  flange.position.y = 0.36;
  staticGroup.add(flange);

  for (const sx of [-0.155, 0.155]) {
    for (const sz of [-0.155, 0.155]) {
      const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.045, 6), boltSilverMat);
      bolt.position.set(sx, 0.395, sz);
      staticGroup.add(bolt);
    }
  }
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI * 0.5;
    const gusset = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.18, 0.14), ironMat);
    gusset.position.set(Math.sin(a) * 0.145, 0.46, Math.cos(a) * 0.145);
    gusset.rotation.y = a;
    staticGroup.add(gusset);
  }

  // 2. Восьмигранный деревянный столб с коваными хомутами и навершием
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.125, 2.86, 8), timberMat);
  post.position.y = 1.80;
  staticGroup.add(post);

  const postCap = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.115, 0.08, 8), ironMat);
  postCap.position.y = 3.24;
  staticGroup.add(postCap);
  const postFinial = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), ironMat);
  postFinial.position.y = 3.31;
  staticGroup.add(postFinial);

  for (const by of [0.83, 1.80, 2.72]) {
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.122, 0.124, 0.075, 8), ironMat);
    band.position.y = by;
    staticGroup.add(band);
    for (let k = 0; k < 4; k++) {
      const a = k * Math.PI * 0.5 + Math.PI * 0.25;
      const riv = new THREE.Mesh(new THREE.SphereGeometry(0.014, 5, 4), boltSilverMat);
      riv.position.set(Math.cos(a) * 0.125, by, Math.sin(a) * 0.125);
      staticGroup.add(riv);
    }
  }

  // 3. Выносные балки, диагональный подкос, боковые Y-распорки и задняя кованая H-рама
  const boardZ = 0.62;
  const boardCenterY = 2.84;
  const armLen = boardZ - 0.08;

  const topArm = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.11, armLen), timberShortMat);
  topArm.position.set(0, 3.02, armLen * 0.5);
  staticGroup.add(topArm);

  const botArm = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.11, armLen), timberShortMat);
  botArm.position.set(0, 2.52, armLen * 0.5);
  staticGroup.add(botArm);

  const diagLen = Math.hypot(0.46, 0.66);
  const diagBrace = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.085, diagLen), timberShortMat);
  diagBrace.position.set(0, 2.18, 0.24);
  diagBrace.rotation.x = -Math.atan2(0.66, 0.46);
  staticGroup.add(diagBrace);

  for (const sx of [-1, 1]) {
    const pStart = new THREE.Vector3(sx * 0.09, 2.72, 0.06);
    const pEnd = new THREE.Vector3(sx * 0.54, 2.84, boardZ - 0.04);
    const dir = new THREE.Vector3().subVectors(pEnd, pStart);
    const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, dir.length(), 6), ironMat);
    strut.position.copy(pStart).addScaledVector(dir, 0.5);
    strut.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
    staticGroup.add(strut);
  }

  const backZ = boardZ - 0.042;
  for (const hy of [boardCenterY + 0.24, boardCenterY - 0.24]) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.065, 0.036), ironMat);
    bar.position.set(0, hy, backZ);
    staticGroup.add(bar);
  }
  for (const hx of [-0.52, 0.0, 0.52]) {
    const vbar = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.58, 0.038), ironMat);
    vbar.position.set(hx, boardCenterY, backZ);
    staticGroup.add(vbar);
  }

  // 4. Деревянный крашеный щит с 3D-рамкой и коваными уголками
  const bw = 1.56, bh = 1.04, bd = 0.056;
  const boardBody = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), timberShortMat);
  boardBody.position.set(0, boardCenterY, boardZ);
  staticGroup.add(boardBody);

  const boardFace = new THREE.Mesh(new THREE.PlaneGeometry(bw - 0.04, bh - 0.04), boardFaceMat);
  boardFace.position.set(0, boardCenterY, boardZ + bd * 0.5 + 0.004);
  boardFace.userData.noOutline = true;
  staticGroup.add(boardFace);

  const ft = 0.048, fd = 0.082;
  const topTrim = new THREE.Mesh(new THREE.BoxGeometry(bw + ft, ft, fd), frameRedMat);
  topTrim.position.set(0, boardCenterY + bh * 0.5, boardZ + 0.004);
  staticGroup.add(topTrim);
  const botTrim = new THREE.Mesh(new THREE.BoxGeometry(bw + ft, ft, fd), frameRedMat);
  botTrim.position.set(0, boardCenterY - bh * 0.5, boardZ + 0.004);
  staticGroup.add(botTrim);
  for (const sx of [-1, 1]) {
    const sideTrim = new THREE.Mesh(new THREE.BoxGeometry(ft, bh + ft, fd), frameRedMat);
    sideTrim.position.set(sx * (bw * 0.5), boardCenterY, boardZ + 0.004);
    staticGroup.add(sideTrim);
  }

  for (const sx of [-1, 1]) {
    for (const sy of [-1, 1]) {
      const corner = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.11, fd + 0.014), ironMat);
      corner.position.set(sx * (bw * 0.5 - 0.01), boardCenterY + sy * (bh * 0.5 - 0.01), boardZ + 0.005);
      staticGroup.add(corner);
      const cBolt = new THREE.Mesh(new THREE.SphereGeometry(0.016, 6, 5), boltSilverMat);
      cBolt.position.set(sx * (bw * 0.5 - 0.01), boardCenterY + sy * (bh * 0.5 - 0.01), boardZ + fd * 0.5 + 0.012);
      staticGroup.add(cBolt);
    }
  }

  // 5. Пружинное оранжевое кольцо + 12 крючков (статичные, увеличенный фермерский диаметр под тюк сена)
  const rimY = boardCenterY - 0.34;
  const rimRadius = 0.42;
  const rimCenterZ = boardZ + bd * 0.5 + 0.11 + rimRadius;

  const mountPlate = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.18, 0.028), rimOrangeMat);
  mountPlate.position.set(0, rimY - 0.03, boardZ + bd * 0.5 + 0.016);
  staticGroup.add(mountPlate);
  for (const bx of [-0.075, 0.075]) {
    for (const by of [-0.055, 0.055]) {
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.018, 6), boltSilverMat);
      b.rotation.x = Math.PI * 0.5;
      b.position.set(bx, rimY - 0.03 + by, boardZ + bd * 0.5 + 0.032);
      staticGroup.add(b);
    }
  }

  const springBox = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.09, 0.13), rimOrangeMat);
  springBox.position.set(0, rimY - 0.02, boardZ + bd * 0.5 + 0.075);
  staticGroup.add(springBox);
  for (const sx of [-0.075, 0.075]) {
    const brace = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.065, 0.14), rimOrangeMat);
    brace.position.set(sx, rimY - 0.04, boardZ + bd * 0.5 + 0.085);
    brace.rotation.x = 0.32;
    staticGroup.add(brace);
  }

  const rimTorus = new THREE.Mesh(new THREE.TorusGeometry(rimRadius, 0.022, 10, 28), rimOrangeMat);
  rimTorus.rotation.x = Math.PI * 0.5;
  rimTorus.position.set(0, rimY, rimCenterZ);
  staticGroup.add(rimTorus);

  const numHooks = 12;
  const netH = 0.52;
  const rTop = rimRadius - 0.015;
  const rMid = 0.265;
  const rBot = 0.295;

  for (let i = 0; i < numHooks; i++) {
    const a0 = (i / numHooks) * Math.PI * 2.0;
    const hook = new THREE.Mesh(new THREE.TorusGeometry(0.016, 0.0055, 5, 8), rimOrangeMat);
    hook.position.set(Math.cos(a0) * rTop, rimY - 0.022, rimCenterZ + Math.sin(a0) * rTop);
    hook.rotation.y = -a0;
    staticGroup.add(hook);
  }

  mergeStaticGroupByMaterial(staticGroup, { castShadowMinSize: 0.35 });
  outlineMgr.addOutlineToGroup(staticGroup, 0.022);
  freezeStaticMatrices(staticGroup);

  // 6. Настоящая 3D-сетка из 24 верёвок в отдельной группе netPivot — колышется при попадании (swish)!
  const netPivot = new THREE.Group();
  netPivot.position.set(0, rimY - 0.024, rimCenterZ);
  root.add(netPivot);

  const netBatch = new THREE.Group();
  for (let i = 0; i < numHooks; i++) {
    const a0 = (i / numHooks) * Math.PI * 2.0;
    for (const dir of [-1, 1]) {
      const pts = [];
      const steps = 6;
      const twistTotal = dir * (Math.PI * 2.0 / numHooks) * 1.5;
      for (let s = 0; s <= steps; s++) {
        const t = s / steps;
        const ang = a0 + twistTotal * t;
        const rad = t < 0.72
          ? rTop * (1.0 - t / 0.72) + rMid * (t / 0.72)
          : rMid * (1.0 - (t - 0.72) / 0.28) + rBot * ((t - 0.72) / 0.28);
        pts.push(new THREE.Vector3(Math.cos(ang) * rad, -t * netH, Math.sin(ang) * rad));
      }
      const strand = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 8, 0.0075, 5, false), netMat);
      netBatch.add(strand);
    }
    const aNext = ((i + 1) / numHooks) * Math.PI * 2.0;
    const aMid = (a0 + aNext) * 0.5;
    const loopPts = [
      new THREE.Vector3(Math.cos(a0) * rBot, -netH, Math.sin(a0) * rBot),
      new THREE.Vector3(Math.cos(aMid) * (rBot - 0.008), -netH - 0.032, Math.sin(aMid) * (rBot - 0.008)),
      new THREE.Vector3(Math.cos(aNext) * rBot, -netH, Math.sin(aNext) * rBot),
    ];
    netBatch.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(loopPts), 5, 0.0072, 5, false), netMat));
  }
  mergeStaticGroupByMaterial(netBatch, { castShadowMinSize: 9.9 });
  outlineMgr.addOutlineToGroup(netBatch, 0.008);
  netPivot.add(netBatch);

  // Мировые координаты центра кольца и нормали щита для точной проверки попадания тюка и отскока от щита!
  root.updateMatrixWorld(true);
  const rimWorldPos = new THREE.Vector3(0, rimY, rimCenterZ).applyMatrix4(root.matrixWorld);
  const boardWorldPos = new THREE.Vector3(0, boardCenterY, boardZ + bd * 0.5).applyMatrix4(root.matrixWorld);
  const boardNormal = new THREE.Vector3(0, 0, 1).applyQuaternion(root.quaternion).normalize();
  const boardRight = new THREE.Vector3(1, 0, 0).applyQuaternion(root.quaternion).normalize();

  let swishTimer = 0;
  function triggerSwish() {
    swishTimer = 0.85;
  }

  function update(dt) {
    if (swishTimer > 0) {
      swishTimer = Math.max(0, swishTimer - dt);
      const t = swishTimer / 0.85;
      const sway = Math.sin(t * Math.PI * 5.0) * t;
      netPivot.scale.set(1.0 + Math.abs(sway) * 0.22, 1.0 - sway * 0.14, 1.0 + Math.abs(sway) * 0.22);
      netPivot.rotation.z = sway * 0.22;
      netPivot.rotation.x = Math.cos(t * Math.PI * 4.0) * t * 0.16;
    } else if (netPivot.rotation.z !== 0 || netPivot.scale.x !== 1) {
      netPivot.scale.set(1, 1, 1);
      netPivot.rotation.set(0, 0, 0);
    }
  }

  return {
    group: root,
    rimWorldPos,
    rimRadius,
    boardWorldPos,
    boardNormal,
    boardRight,
    boardHalfW: bw * 0.5 + 0.12,
    boardHalfH: bh * 0.5 + 0.12,
    triggerSwish,
    update,
  };
}

/**
 * Пасхалка: светящийся ретро-ЭЛТ экран счёта (00–99) поверх выключенного экрана телика «Колос-310».
 * Изначально скрыт (телик выключен), загорается при первом попадании тюком в кольцо!
 */
export function createTvScoreboard360(tvWorldMatrix) {
  const isBrowser = typeof document !== 'undefined';
  let canvas = null;
  let ctx = null;
  let tex = null;

  if (isBrowser) {
    canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    ctx = canvas.getContext('2d');
    tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
  } else {
    tex = new THREE.DataTexture(new Uint8Array([32, 220, 120, 255]), 1, 1);
    tex.needsUpdate = true;
  }

  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    color: 0xffffff,
    transparent: false,
  });

  // Точные координаты стекла экрана в локальной системе buildRetroTv290: sCx=-0.095, sCy=0.355, z=0.236
  const geo = new THREE.PlaneGeometry(0.495, 0.405);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.userData.noOutline = true;
  mesh.userData.noShadow = true;
  mesh.visible = false; // Изначально телик выключен!

  // Переносим локальное положение экрана в мировую матрицу телика на телеге
  const localMat = new THREE.Matrix4().makeTranslation(-0.095, 0.355, 0.236);
  const worldMat = new THREE.Matrix4().multiplyMatrices(tvWorldMatrix, localMat);
  mesh.matrixAutoUpdate = true;
  worldMat.decompose(mesh.position, mesh.quaternion, mesh.scale);

  let currentScore = 0;
  let currentStreak = 0;
  let active = false;
  let flashTimer = 0;

  function redraw(score, flash = 0, streak = currentStreak) {
    if (!ctx || !tex) return;
    const w = 256, h = 256;

    // Тёплый ретро-ЭЛТ фосфорный фон
    const grad = ctx.createRadialGradient(w * 0.5, h * 0.5, 18, w * 0.5, h * 0.5, w * 0.68);
    if (flash > 0.1) {
      grad.addColorStop(0, '#367448');
      grad.addColorStop(1, '#0d2618');
    } else {
      grad.addColorStop(0, '#183d28');
      grad.addColorStop(1, '#06140d');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Маленькая плашка сверху
    ctx.fillStyle = '#7bf5a8';
    ctx.font = 'bold 20px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('КОЛОС-310 · ГОЛ', w * 0.5, 42);

    // Тонкая разделительная полоса
    ctx.fillStyle = 'rgba(123, 245, 168, 0.35)';
    ctx.fillRect(28, 64, w - 56, 3);

    // Огромная светящаяся двузначная цифра счёта 00..99!
    const text = String(score % 100).padStart(2, '0');
    ctx.save();
    ctx.shadowColor = '#3cff88';
    ctx.shadowBlur = flash > 0.1 ? 26 : 16;
    ctx.fillStyle = flash > 0.1 ? '#ffffff' : '#8cffb4';
    ctx.font = '900 132px monospace';
    ctx.fillText(text, w * 0.5, 156);
    ctx.restore();

    // Подпись снизу (при серии >= 2 показываем серию на экране «Колос-310»)
    if (streak >= 2) {
      ctx.fillStyle = '#ffe56b';
      ctx.font = 'bold 18px monospace';
      ctx.fillText(`СЕРИЯ ×${streak}!`, w * 0.5, 224);
    } else {
      ctx.fillStyle = 'rgba(140, 255, 180, 0.72)';
      ctx.font = 'bold 16px monospace';
      ctx.fillText('СБРОС ПОСЛЕ 99', w * 0.5, 224);
    }

    // Классические горизонтальные ЭЛТ-сканлайны
    ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
    for (let y = 0; y < h; y += 4) {
      ctx.fillRect(0, y, w, 2);
    }

    tex.needsUpdate = true;
  }

  function setScore(val, triggerFlash = true) {
    currentScore = ((Math.floor(val) % 100) + 100) % 100;
    active = true;
    mesh.visible = true;
    if (triggerFlash) flashTimer = 0.45;
    redraw(currentScore, flashTimer, currentStreak);
  }

  function setStreak(val) {
    const next = Math.max(0, Math.floor(Number(val) || 0));
    if (next === currentStreak) return;
    currentStreak = next;
    if (active) redraw(currentScore, flashTimer, currentStreak);
  }

  function incrementScore() {
    // 0 -> 1 -> ... -> 99 -> 0 (сбрасывается до 00 после 99!)
    const next = active ? (currentScore + 1) % 100 : 1;
    setScore(next, true);
    return next;
  }

  function update(dt) {
    if (!active) return;
    if (flashTimer > 0) {
      flashTimer = Math.max(0, flashTimer - dt);
      if (flashTimer === 0) redraw(currentScore, 0, currentStreak);
    }
  }

  return {
    mesh,
    setScore,
    setStreak,
    incrementScore,
    getScore: () => currentScore,
    isActive: () => active,
    update,
  };
}

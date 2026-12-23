// Золотая Жатва 3D v4.7.0 (v2 — повышенная детализация) — Мультяшный синий почтовый ящик
// с плавным открыванием дверцы, подъёмным красным флажком, рельефным интерьером,
// письмами с сургучной печатью, козырьком от дождя, свёрнутой газетой и номерком «№ 1».

import * as THREE from 'three';
import { createMailboxTextures470 } from '../render/MailboxTextures470.js';
import { mergeStaticGroupByMaterial, freezeStaticMatrices } from '../render/StaticBatcher.js';

function addToonOutline(mesh, outlineMgr, outlineMat, offset = 0.013) {
  if (!mesh || !mesh.geometry) return null;
  const outGeo = mesh.geometry.clone();
  const pos = outGeo.attributes.position;
  const norm = outGeo.attributes.normal;
  if (pos && norm) {
    for (let i = 0; i < pos.count; i++) {
      pos.setXYZ(
        i,
        pos.getX(i) + norm.getX(i) * offset,
        pos.getY(i) + norm.getY(i) * offset,
        pos.getZ(i) + norm.getZ(i) * offset
      );
    }
    pos.needsUpdate = true;
  }
  const outMesh = new THREE.Mesh(outGeo, outlineMat);
  outMesh.name = `${mesh.name || 'part'}_outline`;
  outMesh.castShadow = false;
  outMesh.receiveShadow = false;
  outMesh.visible = outlineMgr ? Boolean(outlineMgr.enabled) : true;
  mesh.add(outMesh);
  if (outlineMgr && Array.isArray(outlineMgr.outlineMeshes)) {
    outlineMgr.outlineMeshes.push(outMesh);
  }
  return outMesh;
}

function createArchShape(width, straightH, archR) {
  const hw = width * 0.5;
  const s = new THREE.Shape();
  s.moveTo(-hw, 0);
  s.lineTo(hw, 0);
  s.lineTo(hw, straightH);
  s.absarc(0, straightH, archR, 0, Math.PI, false);
  s.lineTo(-hw, 0);
  return s;
}

function createHollowArchShape(outerW, outerStraightH, wallT) {
  const outerR = outerW * 0.5;
  const outer = createArchShape(outerW, outerStraightH, outerR);

  const innerW = outerW - wallT * 2;
  const innerR = innerW * 0.5;
  const innerBottom = wallT;
  const innerStraightH = outerStraightH;

  const hole = new THREE.Path();
  hole.moveTo(-innerR, innerBottom);
  hole.lineTo(innerR, innerBottom);
  hole.lineTo(innerR, innerStraightH);
  hole.absarc(0, innerStraightH, innerR, 0, Math.PI, false);
  hole.lineTo(-innerR, innerBottom);
  outer.holes.push(hole);
  return outer;
}

function normalizeBoxShapeUVs(geo, width, height) {
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  if (!pos || !uv) return;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    uv.setXY(i, (x / width) + 0.5, y / height);
  }
  uv.needsUpdate = true;
}

export function buildMailbox470(makeMat, outlineMgr = null, options = {}) {
  const textures = options.textures || createMailboxTextures470();

  const mkMat = typeof makeMat === 'function'
    ? makeMat
    : (opts = {}) => new THREE.MeshToonMaterial({
        color: opts.color ?? 0xffffff,
        map: opts.map ?? null,
        emissive: opts.emissive ?? 0x000000,
        emissiveIntensity: opts.emissiveIntensity ?? 0,
        side: opts.side ?? THREE.FrontSide
      });

  const outlineMat = new THREE.MeshBasicMaterial({
    color: 0x1a1410,
    side: THREE.BackSide
  });

  // Материалы
  const blueEnamelMat = mkMat({ color: 0xffffff, map: textures.blueEnamelTex });
  const blueSidePlaqueMat = mkMat({ color: 0xffffff, map: textures.blueSidePlaqueTex });
  const blueDoorMat = mkMat({ color: 0xffffff, map: textures.blueDoorTex });
  const blueInnerDoorMat = mkMat({ color: 0xffffff, map: textures.blueInnerDoorTex });
  const blueTrimMat = mkMat({ color: 0x1a4f91 });
  const blueRibMat = mkMat({ color: 0x2b74c7 });
  const postWoodMat = mkMat({ color: 0xffffff, map: textures.postWoodTex });
  const woodDarkMat = mkMat({ color: 0x6b401f });
  const woodWarmMat = mkMat({ color: 0x9c6434 });
  const ironDarkMat = mkMat({ color: 0x2e3440 });
  const brassMat = mkMat({ color: 0xdfa93b });
  const brassBrightMat = mkMat({ color: 0xf6cf6b });
  const redFlagMat = mkMat({ color: 0xffffff, map: textures.redFlagTex });
  const newspaperMat = mkMat({ color: 0xffffff, map: textures.newspaperTex });
  const newspaperEndMat = mkMat({ color: 0xffffff, map: textures.newspaperEndTex });
  const twineMat = mkMat({ color: 0xc99c5b });
  const envelopeMat = mkMat({ color: 0xffffff, map: textures.envelopeTex });
  const envelopeWarmMat = mkMat({ color: 0xfff4d9, map: textures.envelopeTex });
  const kraftParcelMat = mkMat({ color: 0xffffff, map: textures.kraftParcelTex });
  const stoneBaseMat = mkMat({ color: 0xffffff, map: textures.stoneBaseTex });
  const stonePebbleMat = mkMat({ color: 0x969186 });
  const hangingSignMat = mkMat({ color: 0xffffff, map: textures.hangingSignTex });
  const numberPlateMat = mkMat({ color: 0xffffff, map: textures.numberPlateTex });
  const grassMat = mkMat({ color: 0x549c3a });
  const grassLightMat = mkMat({ color: 0x70b548 });
  const flowerYellowMat = mkMat({ color: 0xf7cc43 });
  const flowerWhiteMat = mkMat({ color: 0xfcf8ea });
  const flowerBlueMat = mkMat({ color: 0x6ab2f2 });
  const flowerCenterMat = mkMat({ color: 0xd97d21 });

  const root = new THREE.Group();
  root.name = 'Mailbox470Root';
  const staticGroup = new THREE.Group();
  staticGroup.name = 'MailboxStatic';
  root.add(staticGroup);

  const isUnderStatic = (obj) => {
    let cur = obj;
    while (cur) {
      if (cur === staticGroup) return true;
      cur = cur.parent;
    }
    return false;
  };

  const addPart = (mesh, parent = staticGroup, outlineOffset = 0.011) => {
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    if (outlineOffset <= 0) {
      mesh.userData.noOutline = true;
    } else if (options.batchStatic === false || !isUnderStatic(parent)) {
      // Динамические части (дверца, флажок, табличка, письма) получают индивидуальный контур;
      // статические части получают единый склеенный контур из staticGroup._mergedOutlineGeo после батчинга.
      addToonOutline(mesh, outlineMgr, outlineMat, outlineOffset);
    }
    return mesh;
  };

  // =========================================================================
  // 1. БУЛЫЖНОЕ ОСНОВАНИЕ, КОВАНЫЙ БАШМАК, КАМНИ, ТРАВА И ЦВЕТОЧКИ (y = 0..0.24)
  // =========================================================================
  const baseStone = new THREE.Mesh(new THREE.CylinderGeometry(0.40, 0.46, 0.13, 12), stoneBaseMat);
  baseStone.name = 'cobblestone_pad';
  baseStone.position.y = 0.065;
  addPart(baseStone, root, 0.013);

  const curb = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.34, 0.065, 10), stoneBaseMat);
  curb.name = 'stone_curb';
  curb.position.y = 0.148;
  addPart(curb, root, 0.010);

  // Отдельные объёмные булыжники по периметру основания для живого силуэта
  const perimeterCobbles = [
    [-0.38, 0.055, 0.14, 0.11, 0.07, 0.09, 0.3],
    [0.37, 0.055, 0.17, 0.10, 0.065, 0.09, -0.4],
    [0.14, 0.050, 0.40, 0.12, 0.06, 0.08, 0.2],
    [-0.18, 0.052, -0.37, 0.11, 0.065, 0.09, -0.25],
    [0.31, 0.050, -0.28, 0.10, 0.06, 0.08, 0.6]
  ];
  for (let i = 0; i < perimeterCobbles.length; i++) {
    const [cx, cy, cz, sx, sy, sz, ry] = perimeterCobbles[i];
    const cob = new THREE.Mesh(new THREE.DodecahedronGeometry(0.5, 0), stonePebbleMat);
    cob.scale.set(sx * 1.4, sy * 1.3, sz * 1.4);
    cob.position.set(cx, cy, cz);
    cob.rotation.set(0.15, ry, 0.1);
    addPart(cob, root, 0.008);
  }

  // Кованый башмак крепления столба + 4 латунных шестигранных болта
  const anchorPlate = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.048, 0.27), ironDarkMat);
  anchorPlate.name = 'iron_anchor_plate';
  anchorPlate.position.y = 0.195;
  addPart(anchorPlate, root, 0.009);

  // Кованые боковые «лапки» башмака, охватывающие низ столба
  for (const [lx, lz, rotY] of [[0.082, 0, 0], [-0.082, 0, 0], [0, 0.082, Math.PI * 0.5], [0, -0.082, Math.PI * 0.5]]) {
    const lug = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.10, 0.072), ironDarkMat);
    lug.position.set(lx, 0.255, lz);
    lug.rotation.y = rotY;
    addPart(lug, root, 0.006);
  }

  const boltPositions = [[-0.098, -0.098], [0.098, -0.098], [-0.098, 0.098], [0.098, 0.098]];
  for (const [bx, bz] of boltPositions) {
    const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.017, 0.032, 6), brassMat);
    bolt.position.set(bx, 0.226, bz);
    addPart(bolt, root, 0.005);
  }

  // Пучки травы и полевые цветочки
  const grassClusters = [
    [-0.36, 0.22, 0.2],
    [0.35, 0.24, -0.5],
    [-0.30, -0.30, 1.1],
    [0.34, -0.22, -1.2],
    [-0.12, 0.39, 0.65]
  ];
  for (let cIdx = 0; cIdx < grassClusters.length; cIdx++) {
    const [gx, gz, rotY] = grassClusters[cIdx];
    const tuft = new THREE.Group();
    tuft.position.set(gx, 0.02, gz);
    tuft.rotation.y = rotY;
    staticGroup.add(tuft);
    for (let b = 0; b < 4; b++) {
      const blade = new THREE.Mesh(
        new THREE.ConeGeometry(0.025, 0.15 + (b % 2) * 0.055, 5),
        b % 2 === 0 ? grassMat : grassLightMat
      );
      blade.position.set((b - 1.5) * 0.022, 0.075, (b % 2) * 0.02);
      blade.rotation.z = (b - 1.5) * 0.22;
      blade.rotation.x = (b % 2 === 0 ? 0.14 : -0.12);
      addPart(blade, tuft, 0.005);
    }
  }

  const flowers = [
    [-0.40, 0.26, flowerYellowMat],
    [0.39, 0.18, flowerWhiteMat],
    [-0.25, -0.36, flowerBlueMat],
    [0.28, -0.32, flowerYellowMat],
    [-0.14, 0.42, flowerWhiteMat]
  ];
  for (const [fx, fz, fMat] of flowers) {
    const fl = new THREE.Group();
    fl.position.set(fx, 0.155, fz);
    staticGroup.add(fl);
    const petal = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.022, 0.016, 7), fMat);
    addPart(petal, fl, 0.004);
    const center = new THREE.Mesh(new THREE.SphereGeometry(0.016, 7, 6), flowerCenterMat);
    center.position.y = 0.01;
    addPart(center, fl, 0.003);
  }

  // =========================================================================
  // 2. ДЕРЕВЯННЫЙ СТОЛБ, ХОМУТЫ, НОМЕРОК «№ 1», КОНСОЛЬ И ТАБЛИЧКА «ПОЧТА»
  // =========================================================================
  const postH = 0.98;
  const post = new THREE.Mesh(new THREE.BoxGeometry(0.148, postH, 0.148), postWoodMat);
  post.name = 'wooden_post';
  post.position.y = 0.20 + postH * 0.5; // 0.20..1.18
  addPart(post, root, 0.012);

  // Резная деревянная фаска-воротник внизу и вверху столба
  const lowerTrim = new THREE.Mesh(new THREE.BoxGeometry(0.182, 0.055, 0.182), woodDarkMat);
  lowerTrim.position.y = 0.315;
  addPart(lowerTrim, root, 0.008);

  // Два кованых хомута на столбе с латунными заклёпками
  for (const collarY of [0.39, 0.94]) {
    const collar = new THREE.Mesh(new THREE.BoxGeometry(0.172, 0.044, 0.172), ironDarkMat);
    collar.position.y = collarY;
    addPart(collar, root, 0.008);
    for (const sideX of [-0.089, 0.089]) {
      const riv = new THREE.Mesh(new THREE.SphereGeometry(0.010, 7, 6), brassMat);
      riv.position.set(sideX, collarY, 0);
      addPart(riv, root, 0.003);
    }
  }

  // Без номерка: ящик единственный на всём хуторе

  // Горизонтальная резная полка-подставка под почтовый ящик (со ступенчатым карнизом)
  const shelfY = 1.155;
  const shelf = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.052, 0.74), postWoodMat);
  shelf.name = 'mailbox_shelf';
  shelf.position.set(0, shelfY, 0.03);
  addPart(shelf, root, 0.011);

  const shelfUnderLip = new THREE.Mesh(new THREE.BoxGeometry(0.39, 0.032, 0.66), woodDarkMat);
  shelfUnderLip.position.set(0, shelfY - 0.038, 0.025);
  addPart(shelfUnderLip, root, 0.008);

  // 4 боковых кованых уголка, крепящих синий ящик к деревянной полке
  for (const bx of [-0.218, 0.218]) {
    for (const bz of [-0.18, 0.22]) {
      const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.046, 0.042), ironDarkMat);
      bracket.position.set(bx, shelfY + 0.032, bz);
      addPart(bracket, root, 0.005);
      const screw = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.012, 6), brassBrightMat);
      screw.rotation.z = Math.PI * 0.5;
      screw.position.set(bx + (bx > 0 ? 0.012 : -0.012), shelfY + 0.038, bz);
      addPart(screw, root, 0.003);
    }
  }

  // Передний и задний кронштейны (укосины) с коваными накладками
  const frontBrace = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.34, 0.088), woodDarkMat);
  frontBrace.name = 'front_corbel';
  frontBrace.position.set(0, 1.00, 0.18);
  frontBrace.rotation.x = Math.PI * 0.24;
  addPart(frontBrace, root, 0.009);

  const backBrace = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.28, 0.088), woodDarkMat);
  backBrace.name = 'back_corbel';
  backBrace.position.set(0, 1.02, -0.14);
  backBrace.rotation.x = -Math.PI * 0.24;
  addPart(backBrace, root, 0.009);

  // Подвесная табличка «ПОЧТА» спереди под полкой на латунных колечках
  const signPivot = new THREE.Group();
  signPivot.name = 'hanging_sign_pivot';
  signPivot.position.set(0, 1.11, 0.32);
  root.add(signPivot);

  for (const cx of [-0.11, 0.11]) {
    const hook = new THREE.Mesh(new THREE.TorusGeometry(0.015, 0.005, 6, 10), brassMat);
    hook.position.set(cx, -0.016, 0);
    hook.rotation.y = Math.PI * 0.5;
    addPart(hook, signPivot, 0.004);
    const link2 = new THREE.Mesh(new THREE.TorusGeometry(0.014, 0.0045, 6, 10), brassBrightMat);
    link2.position.set(cx, -0.034, 0);
    addPart(link2, signPivot, 0.003);
  }

  const signBoard = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.125, 0.024),
    [blueTrimMat, blueTrimMat, blueTrimMat, blueTrimMat, hangingSignMat, hangingSignMat]
  );
  signBoard.name = 'hanging_sign_board';
  signBoard.position.set(0, -0.102, 0);
  addPart(signBoard, signPivot, 0.008);

  // =========================================================================
  // 3. НИЖНИЙ ДЕРЖАТЕЛЬ ДЛЯ ГАЗЕТЫ И СВЁРНУТЫЙ «ВЕСТНИК ХУТОРА» СО СПИРАЛЬНЫМИ ТОРЦАМИ
  // =========================================================================
  const paperGroup = new THREE.Group();
  paperGroup.name = 'newspaper_cubby';
  paperGroup.position.set(0, 0.87, -0.175);
  staticGroup.add(paperGroup);

  for (const sx of [-0.115, 0.115]) {
    const strap = new THREE.Mesh(new THREE.TorusGeometry(0.074, 0.012, 7, 14, Math.PI * 1.28), ironDarkMat);
    strap.position.set(sx, 0.012, 0);
    strap.rotation.y = Math.PI * 0.5;
    strap.rotation.z = Math.PI * 0.88;
    addPart(strap, paperGroup, 0.006);
  }

  const newspaperGeo = new THREE.CylinderGeometry(0.056, 0.058, 0.37, 16);
  newspaperGeo.rotateZ(Math.PI * 0.5);
  const newspaper = new THREE.Mesh(
    newspaperGeo,
    [newspaperMat, newspaperEndMat, newspaperEndMat]
  );
  newspaper.name = 'rolled_newspaper';
  newspaper.rotation.y = 0.06;
  addPart(newspaper, paperGroup, 0.008);

  // Двойной виток бечёвки вокруг газеты + маленький узелок
  for (const tx of [-0.012, 0.012]) {
    const twine = new THREE.Mesh(new THREE.TorusGeometry(0.060, 0.007, 6, 14), twineMat);
    twine.position.x = tx;
    twine.rotation.y = Math.PI * 0.5;
    addPart(twine, paperGroup, 0.003);
  }

  // =========================================================================
  // 4. ГЛАВНЫЙ СИНИЙ АРОЧНЫЙ КОРПУС ПОЧТОВОГО ЯЩИКА (y = 1.18..1.68)
  // =========================================================================
  const boxW = 0.44;
  const boxStraightH = 0.25;
  const boxArchR = boxW * 0.5; // 0.22
  const boxLen = 0.72;
  const wallT = 0.028;
  const boxBottomY = 1.182;
  const boxCenterZ = 0.03;
  const boxFrontZ = boxCenterZ + boxLen * 0.5; // +0.39

  const bodyGroup = new THREE.Group();
  bodyGroup.name = 'mailbox_body_group';
  bodyGroup.position.set(0, boxBottomY, boxCenterZ);
  staticGroup.add(bodyGroup);

  // Полый арочный корпус
  const hollowShape = createHollowArchShape(boxW, boxStraightH, wallT);
  const shellGeo = new THREE.ExtrudeGeometry(hollowShape, {
    depth: boxLen,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.006,
    bevelSegments: 2,
    curveSegments: 20
  });
  shellGeo.translate(0, 0, -boxLen * 0.5);
  {
    const pos = shellGeo.attributes.position;
    const uv = shellGeo.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      const px = pos.getX(i);
      const py = pos.getY(i);
      const pz = pos.getZ(i);
      const u = (pz / boxLen) + 0.5;
      const v = (py / (boxStraightH + boxArchR)) * 0.85 + Math.abs(px / boxW) * 0.15;
      uv.setXY(i, u, v);
    }
    uv.needsUpdate = true;
  }
  const shellMesh = new THREE.Mesh(shellGeo, blueEnamelMat);
  shellMesh.name = 'blue_arch_shell';
  addPart(shellMesh, bodyGroup, 0.013);

  // Три штампованных продольных ребра жёсткости на крыше-арке корпуса!
  const ribAngles = [-0.62, 0, 0.62]; // по дуге сверху
  for (const ang of ribAngles) {
    const rx = Math.sin(ang) * (boxArchR + 0.008);
    const ry = boxStraightH + Math.cos(ang) * (boxArchR + 0.008);
    const rib = new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.010, boxLen - 0.08, 8), blueRibMat);
    rib.rotation.x = Math.PI * 0.5;
    rib.position.set(rx, ry, 0);
    addPart(rib, bodyGroup, 0.004);
  }

  // Реечный деревянный пол внутри ящика (3 отдельные планки!)
  for (let s = -1; s <= 1; s++) {
    const slat = new THREE.Mesh(
      new THREE.BoxGeometry(0.112, 0.016, boxLen - 0.06),
      s === 0 ? woodWarmMat : woodDarkMat
    );
    slat.position.set(s * 0.122, wallT + 0.008, -0.01);
    addPart(slat, bodyGroup, 0);
  }

  // Задняя глухая арочная стенка + декоративный задний медальон-заклёпка
  const backShape = createArchShape(boxW + 0.008, boxStraightH, boxArchR + 0.004);
  const backGeo = new THREE.ExtrudeGeometry(backShape, {
    depth: 0.032,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 2,
    curveSegments: 20
  });
  normalizeBoxShapeUVs(backGeo, boxW, boxStraightH + boxArchR);
  const backCap = new THREE.Mesh(backGeo, blueEnamelMat);
  backCap.name = 'rear_endcap';
  backCap.position.set(0, 0, -boxLen * 0.5 - 0.022);
  addPart(backCap, bodyGroup, 0.012);

  // Задняя латунная декоративная скоба-ручка
  const rearRing = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.008, 7, 14), brassMat);
  rearRing.position.set(0, 0.24, -boxLen * 0.5 - 0.032);
  addPart(rearRing, bodyGroup, 0.004);

  // Передний защитный козырёк от дождя (верхняя арочная часть выступает чуть дальше вперёд!)
  const rimShape = createHollowArchShape(boxW + 0.030, boxStraightH + 0.004, 0.024);
  const frontRimGeo = new THREE.ExtrudeGeometry(rimShape, {
    depth: 0.044,
    bevelEnabled: true,
    bevelThickness: 0.007,
    bevelSize: 0.006,
    bevelSegments: 2,
    curveSegments: 20
  });
  const frontRim = new THREE.Mesh(frontRimGeo, blueTrimMat);
  frontRim.name = 'front_arch_rim';
  frontRim.position.set(0, -0.002, boxLen * 0.5 - 0.012);
  addPart(frontRim, bodyGroup, 0.010);

  // Задняя декоративная арочная кромка
  const backRim = new THREE.Mesh(frontRimGeo, blueTrimMat);
  backRim.name = 'back_arch_rim';
  backRim.position.set(0, -0.002, -boxLen * 0.5 - 0.026);
  addPart(backRim, bodyGroup, 0.010);

  // Две латунные крепёжные ленты с физическими заклёпками по дуге
  const strapShape = createHollowArchShape(boxW + 0.024, boxStraightH + 0.002, 0.015);
  const strapGeo = new THREE.ExtrudeGeometry(strapShape, {
    depth: 0.034,
    bevelEnabled: false,
    curveSegments: 20
  });
  for (const sz of [-0.21, 0.21]) {
    const strap = new THREE.Mesh(strapGeo, brassMat);
    strap.name = sz < 0 ? 'brass_strap_rear' : 'brass_strap_front';
    strap.position.set(0, 0.0, sz - 0.017);
    addPart(strap, bodyGroup, 0.007);

    // 5 латунных шляпок-заклёпок вдоль каждой стяжки
    for (const a of [-1.15, -0.58, 0, 0.58, 1.15]) {
      const rvx = Math.sin(a) * (boxArchR + 0.018);
      const rvy = boxStraightH + Math.cos(a) * (boxArchR + 0.018);
      const rivet = new THREE.Mesh(new THREE.SphereGeometry(0.010, 7, 6), brassBrightMat);
      rivet.position.set(rvx, rvy, sz);
      addPart(rivet, bodyGroup, 0.003);
    }
  }

  // Боковые таблички «ПОЧТА» с гербом конверта (не пересекаются с флажком)
  const plaqueGeo = new THREE.BoxGeometry(0.015, 0.185, 0.36);
  const leftPlaque = new THREE.Mesh(
    plaqueGeo,
    [blueTrimMat, blueSidePlaqueMat, blueTrimMat, blueTrimMat, blueTrimMat, blueTrimMat]
  );
  leftPlaque.name = 'left_pochta_plaque';
  leftPlaque.position.set(-boxW * 0.5 - 0.007, 0.135, -0.02);
  addPart(leftPlaque, bodyGroup, 0.007);

  const rightPlaque = new THREE.Mesh(
    plaqueGeo,
    [blueSidePlaqueMat, blueTrimMat, blueTrimMat, blueTrimMat, blueTrimMat, blueTrimMat]
  );
  rightPlaque.name = 'right_pochta_plaque';
  rightPlaque.position.set(boxW * 0.5 + 0.007, 0.135, -0.075);
  addPart(rightPlaque, bodyGroup, 0.007);

  // Верхняя латунная скоба-защёлка для дверцы
  const topLatchCatch = new THREE.Mesh(new THREE.BoxGeometry(0.082, 0.032, 0.062), brassMat);
  topLatchCatch.name = 'top_latch_catch';
  topLatchCatch.position.set(0, boxStraightH + boxArchR + 0.014, boxLen * 0.5 + 0.020);
  addPart(topLatchCatch, bodyGroup, 0.006);

  // =========================================================================
  // 5. ВНУТРЕННИЕ ПИСЬМА: СТОПКА КОНВЕРТОВ + КРАФТОВЫЙ ПАКЕТ + ГЛАВНОЕ ПИСЬМО
  // =========================================================================
  const lettersGroup = new THREE.Group();
  lettersGroup.name = 'interior_letters';
  lettersGroup.position.set(0, boxBottomY + wallT + 0.02, boxCenterZ + 0.04);
  root.add(lettersGroup);

  // Нижний крафтовый пакет с бечёвкой
  const kraftMesh = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.022, 0.18), kraftParcelMat);
  kraftMesh.name = 'kraft_parcel';
  kraftMesh.position.set(-0.02, 0.012, -0.06);
  kraftMesh.rotation.set(0, 0.06, 0);
  addPart(kraftMesh, lettersGroup, 0.005);

  // Два конверта поверх пакета
  const stackSpecs = [
    { x: 0.03,  y: 0.032, z: -0.02, ry: -0.12, rz: 0.02, mat: envelopeMat },
    { x: -0.02, y: 0.048, z: 0.02,  ry: 0.05,  rz: -0.02, mat: envelopeWarmMat }
  ];
  for (let i = 0; i < stackSpecs.length; i++) {
    const sp = stackSpecs[i];
    const env = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.014, 0.16), sp.mat);
    env.name = `letter_stack_${i}`;
    env.position.set(sp.x, sp.y, sp.z);
    env.rotation.set(0, sp.ry, sp.rz);
    addPart(env, lettersGroup, 0.005);
  }

  // Главное непрочитанное письмо — обращено лицевой стороной к игроку и мягко выдвигается при открытии
  const featuredLetter = new THREE.Group();
  featuredLetter.name = 'featured_unread_letter';
  featuredLetter.position.set(0.01, 0.12, 0.08);
  featuredLetter.rotation.set(0.68, 0.08, -0.05);
  lettersGroup.add(featuredLetter);

  const featEnv = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.016, 0.165), envelopeWarmMat);
  featEnv.name = 'featured_envelope_mesh';
  addPart(featEnv, featuredLetter, 0.006);

  const waxSeal = new THREE.Mesh(new THREE.CylinderGeometry(0.023, 0.025, 0.010, 10), redFlagMat);
  waxSeal.position.set(0, 0.011, 0.005);
  addPart(waxSeal, featuredLetter, 0.003);

  // =========================================================================
  // 6. АНИМИРОВАННАЯ ПЕРЕДНЯЯ ДВЕРЦА (БЕЗ ЗНАЧКА СОЛНЦА И БЕЗ Z-FIGHTING!)
  // =========================================================================
  const doorPivot = new THREE.Group();
  doorPivot.name = 'mailbox_door_pivot';
  doorPivot.position.set(0, boxBottomY + 0.012, boxFrontZ + 0.030);
  root.add(doorPivot);

  // Трёхсекционная латунная петля + центральный стальной стержень
  const hingePin = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.36, 8), ironDarkMat);
  hingePin.rotation.z = Math.PI * 0.5;
  addPart(hingePin, doorPivot, 0.003);

  for (const hx of [-0.135, 0, 0.135]) {
    const knuckle = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.019, 0.066, 10), brassMat);
    knuckle.rotation.z = Math.PI * 0.5;
    knuckle.position.set(hx, 0, 0);
    addPart(knuckle, doorPivot, 0.005);
  }

  // Арочное полотно дверцы (от z = -0.008 до z = +0.026 с фаской ±0.006 -> реальный диапазон z = -0.014 .. +0.032)
  const doorW = boxW - 0.012;
  const doorStraightH = boxStraightH - 0.006;
  const doorArchR = doorW * 0.5;
  const doorShape = createArchShape(doorW, doorStraightH, doorArchR);
  const doorGeo = new THREE.ExtrudeGeometry(doorShape, {
    depth: 0.024,
    bevelEnabled: true,
    bevelThickness: 0.006,
    bevelSize: 0.006,
    bevelSegments: 2,
    curveSegments: 20
  });
  normalizeBoxShapeUVs(doorGeo, doorW, doorStraightH + doorArchR);
  const doorPanel = new THREE.Mesh(doorGeo, blueDoorMat);
  doorPanel.name = 'door_panel';
  doorPanel.position.set(0, -0.006, -0.004); // задняя грань фаски на z = -0.010, передняя на z = +0.026
  addPart(doorPanel, doorPivot, 0.011);

  // Внутренний арочный вкладыш дверцы — сидит строго ПОЗАДИ (z = -0.022 .. -0.014), НИКАКОГО пересечения и «проскальзывания»!
  const innerW = doorW - 0.064;
  const innerStraightH = doorStraightH - 0.022;
  const innerArchR = innerW * 0.5;
  const innerDoorShape = createArchShape(innerW, innerStraightH, innerArchR);
  const innerDoorGeo = new THREE.ExtrudeGeometry(innerDoorShape, {
    depth: 0.008,
    bevelEnabled: false,
    curveSegments: 18
  });
  normalizeBoxShapeUVs(innerDoorGeo, innerW, innerStraightH + innerArchR);
  const doorInnerLiner = new THREE.Mesh(innerDoorGeo, blueInnerDoorMat);
  doorInnerLiner.name = 'door_inner_liner';
  doorInnerLiner.position.set(0, 0.022, -0.021); // полностью отделён от doorPanel (зазор 3 мм)
  addPart(doorInnerLiner, doorPivot, 0.005);

  // Две латунные усиливающие планки на внутренней стороне дверцы
  for (const by of [0.11, 0.25]) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(innerW - 0.05, 0.018, 0.008), brassMat);
    bar.position.set(0, by, -0.024);
    addPart(bar, doorPivot, 0.003);
  }

  // Классическая винтажная латунная ручка-скоба спереди + верхняя защёлка
  const handleY = doorStraightH + doorArchR - 0.095;
  const handleBackplate = new THREE.Mesh(new THREE.BoxGeometry(0.145, 0.044, 0.012), brassMat);
  handleBackplate.position.set(0, handleY, 0.030);
  addPart(handleBackplate, doorPivot, 0.004);

  for (const sx of [-0.048, 0.048]) {
    const postSt = new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.012, 0.036, 8), brassMat);
    postSt.rotation.x = Math.PI * 0.5;
    postSt.position.set(sx, handleY, 0.048);
    addPart(postSt, doorPivot, 0.003);
  }
  const handleBar = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.124, 10), brassBrightMat);
  handleBar.name = 'door_brass_handle';
  handleBar.rotation.z = Math.PI * 0.5;
  handleBar.position.set(0, handleY, 0.066);
  addPart(handleBar, doorPivot, 0.005);

  // Верхний язычок замка + латунная кнопка-защёлка
  const latchTongue = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.056, 0.018), brassBrightMat);
  latchTongue.position.set(0, doorStraightH + doorArchR + 0.006, 0.014);
  addPart(latchTongue, doorPivot, 0.005);

  // 4 физические латунные заклёпки по углам лицевой стороны дверцы
  for (const [rx, ry] of [[-0.14, 0.06], [0.14, 0.06], [-0.14, 0.24], [0.14, 0.24]]) {
    const rDot = new THREE.Mesh(new THREE.SphereGeometry(0.009, 7, 6), brassBrightMat);
    rDot.position.set(rx, ry, 0.028);
    addPart(rDot, doorPivot, 0.003);
  }

  // =========================================================================
  // 7. АНИМИРОВАННЫЙ КРАСНЫЙ ФЛАЖОК (flagPivot)
  // =========================================================================
  const flagPivot = new THREE.Group();
  flagPivot.name = 'mailbox_flag_pivot';
  flagPivot.position.set(boxW * 0.5 + 0.022, boxBottomY + 0.21, boxCenterZ + 0.255);
  root.add(flagPivot);

  const flagAxis = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.027, 0.028, 10), brassMat);
  flagAxis.rotation.z = Math.PI * 0.5;
  addPart(flagAxis, flagPivot, 0.005);

  const flagNut = new THREE.Mesh(new THREE.SphereGeometry(0.016, 8, 8), brassBrightMat);
  flagNut.position.x = 0.019;
  addPart(flagNut, flagPivot, 0.004);

  const flagArm = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.032, 0.30), redFlagMat);
  flagArm.name = 'flag_arm';
  flagArm.position.set(0.012, 0, -0.14);
  addPart(flagArm, flagPivot, 0.006);

  const flagHead = new THREE.Mesh(new THREE.BoxGeometry(0.020, 0.118, 0.148), redFlagMat);
  flagHead.name = 'flag_head';
  flagHead.position.set(0.012, 0.044, -0.256);
  addPart(flagHead, flagPivot, 0.008);

  // =========================================================================
  // 8. КОНТРОЛЛЕР АНИМАЦИЙ
  // =========================================================================
  const state = {
    isOpen: Boolean(options.initialOpen),
    hasUnread: options.initialHasUnread !== undefined ? Boolean(options.initialHasUnread) : true,
    doorProgress: options.initialOpen ? 1 : 0,
    flagProgress: (options.initialHasUnread !== undefined ? options.initialHasUnread : true) ? 1 : 0,
    time: 0,
    flagWobble: 0
  };

  const DOOR_OPEN_ANGLE = (96 * Math.PI) / 180;
  const FLAG_UP_ANGLE = Math.PI * 0.5;

  function applyPose() {
    const t = state.doorProgress;
    const ease = t < 0.5
      ? 2 * t * t
      : 1 - Math.pow(-2 * t + 2, 2) / 2;
    doorPivot.rotation.x = ease * DOOR_OPEN_ANGLE;

    featuredLetter.position.z = 0.08 + ease * 0.085;
    featuredLetter.position.y = 0.12 + Math.sin(ease * Math.PI) * 0.014;
    featuredLetter.visible = state.hasUnread || ease > 0.05;

    const ft = state.flagProgress;
    const fEase = 1 - Math.pow(1 - ft, 3);
    const wobble = Math.sin(state.time * 14) * state.flagWobble * 0.09;
    flagPivot.rotation.x = fEase * FLAG_UP_ANGLE + wobble;

    signPivot.rotation.x = Math.sin(state.time * 2.1) * 0.045;
  }

  applyPose();

  function setOpen(open, instant = false) {
    state.isOpen = Boolean(open);
    if (instant) {
      state.doorProgress = state.isOpen ? 1 : 0;
      applyPose();
    }
  }

  function setHasUnread(hasUnread, instant = false) {
    const next = Boolean(hasUnread);
    if (next && !state.hasUnread && !instant) {
      state.flagWobble = 1.0;
    }
    state.hasUnread = next;
    if (instant) {
      state.flagProgress = next ? 1 : 0;
      state.flagWobble = 0;
      applyPose();
    }
  }

  function update(dt) {
    const safeDt = Math.min(Math.max(dt || 0, 0), 0.1);
    state.time += safeDt;

    const doorTarget = state.isOpen ? 1 : 0;
    const doorSpeed = state.isOpen ? 4.2 : 5.0;
    if (state.doorProgress < doorTarget) {
      state.doorProgress = Math.min(doorTarget, state.doorProgress + safeDt * doorSpeed);
    } else if (state.doorProgress > doorTarget) {
      state.doorProgress = Math.max(doorTarget, state.doorProgress - safeDt * doorSpeed);
    }

    const flagTarget = state.hasUnread ? 1 : 0;
    const flagSpeed = 3.8;
    if (state.flagProgress < flagTarget) {
      state.flagProgress = Math.min(flagTarget, state.flagProgress + safeDt * flagSpeed);
    } else if (state.flagProgress > flagTarget) {
      state.flagProgress = Math.max(flagTarget, state.flagProgress - safeDt * flagSpeed);
    }

    if (state.flagWobble > 0) {
      state.flagWobble = Math.max(0, state.flagWobble - safeDt * 1.8);
    }

    applyPose();
  }

  if (options.batchStatic !== false) {
    try {
      mergeStaticGroupByMaterial(staticGroup, { castShadowMinSize: 0.30, buildOutlineGeo: true, receiveShadow: true });
      if (staticGroup._mergedOutlineGeo) {
        const outGeo = staticGroup._mergedOutlineGeo;
        const pos = outGeo.attributes.position;
        const norm = outGeo.attributes.normal;
        if (pos && norm) {
          const offset = 0.011;
          for (let i = 0; i < pos.count; i++) {
            pos.setXYZ(
              i,
              pos.getX(i) + norm.getX(i) * offset,
              pos.getY(i) + norm.getY(i) * offset,
              pos.getZ(i) + norm.getZ(i) * offset
            );
          }
          pos.needsUpdate = true;
        }
        const mergedOutlineMesh = new THREE.Mesh(outGeo, outlineMat);
        mergedOutlineMesh.name = 'mailbox_static_merged_outline';
        mergedOutlineMesh.castShadow = false;
        mergedOutlineMesh.receiveShadow = false;
        mergedOutlineMesh.userData.noOutline = true;
        mergedOutlineMesh.visible = outlineMgr ? Boolean(outlineMgr.enabled) : true;
        staticGroup.add(mergedOutlineMesh);
        if (outlineMgr && Array.isArray(outlineMgr.outlineMeshes)) {
          outlineMgr.outlineMeshes.push(mergedOutlineMesh);
        }
      }
      freezeStaticMatrices(staticGroup);
    } catch (_) {
      // Fallback без батчинга
    }
  }

  return {
    group: root,
    doorPivot,
    flagPivot,
    signPivot,
    featuredLetter,
    textures,
    state,
    setOpen,
    setHasUnread,
    update,
    collisionRadius: 0.48
  };
}

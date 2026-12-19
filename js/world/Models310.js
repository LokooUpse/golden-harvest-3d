// Одобренные 3D-модели v3.1.0 — Рыбалка и Рыбный пирог:
// 1. Складной стул рыбака с термосом и ведёрком
// 2. Полуоткрытый ящик-холодильник с банками «КОЛОС»
// 3. Удочка в 3 состояниях (в руках / закинута / согнута с окунем)
// 4. Румяный «Рыбный пирог» в керамической форме с рыбкой из теста, лимоном и зеленью

import * as THREE from 'three';

function markTranslucentNoOutline(root) {
  root.traverse((child) => {
    if (!child.isMesh) return;
    const mats = Array.isArray(child.material) ? child.material : [child.material];
    if (mats.some((m) => m && m.userData && m.userData.isTranslucent300)) {
      child.userData.noOutline = true;
      child.userData.noShadow = true;
    }
  });
  return root;
}

export function buildFishermanChair310(makeMat, tex300) {
  const mat = tex300.createMatFactory(makeMat, 'chair');
function makeTubeBetween(p1, p2, radius, material, segs = 10) {
  const dir = new THREE.Vector3().subVectors(p2, p1);
  const len = dir.length();
  const mid = new THREE.Vector3().addVectors(p1, p2).multiplyScalar(0.5);
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, len, segs), material);
  mesh.position.copy(mid);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  return mesh;
}

/**
 * Детализированная модель «Стул рыбака» (складное рыбацкое кресло с подстаканником,
 * термосом, боковым карманом, прислонённой удочкой с катушкой, ящиком для снастей и ведром).
 * Масштаб 1:1 (~0.88 м высота спинки, ~0.62 м ширина сиденья). +Z — вперёд.
 */
function buildFishermanChair() {
  const root = new THREE.Group();

  const canvasMat = mat(0xffffff, 1, { doubleSide: true });
  const seatCanvasMat = mat(0xffffff, 8, { doubleSide: true });
  const armrestMat = mat(0xffffff, 2);
  const steelMat = mat(0xffffff, 3);
  const tackleBodyMat = mat(0xffffff, 4);
  const thermosMat = mat(0xffffff, 5);
  const corkMat = mat(0xffffff, 6);
  const bucketMat = mat(0xffffff, 7, { doubleSide: true });

  const rubberMat = mat(0x24282e, 0);
  const rivetMat = mat(0xcfd6de, 0);
  const orangeLidMat = mat(0xd85824, 0);
  const redCapMat = mat(0xc42a26, 0);
  const rodBlankMat = mat(0x28563c, 0);
  const reelMat = mat(0xb8c4d0, 0);
  const waterMat = mat(0x4cb8e6, 0);
  const bobberRedMat = mat(0xe23228, 0);
  const bobberWhiteMat = mat(0xf8f6ee, 0);
  const meshCupMat = mat(0x2a3028, 0, { doubleSide: true });

  // Ключевые узлы складного Х-каркаса
  const w = 0.285;   // полуширина кресла
  const zF = 0.255;  // передние ножки
  const zB = -0.245; // задние ножки
  const ySeat = 0.45;
  const yArm = 0.65;

  // 1. СТАЛЬНОЙ СКЛАДНОЙ Х-КАРКАС С ЗАКЛЁПКАМИ И РЕЗИНОВЫМИ ПЯТКАМИ
  const rTube = 0.017;

  // 4 опорных резиновых пятки на земле
  for (const sx of [-1, 1]) {
    for (const sz of [zF, zB]) {
      const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.032, 0.032, 10), rubberMat);
      foot.position.set(sx * w, 0.016, sz);
      root.add(foot);
    }
  }

  // Боковые Х-ножки (слева и справа)
  for (const sx of [-1, 1]) {
    const x = sx * w;
    root.add(makeTubeBetween(new THREE.Vector3(x, 0.02, zB), new THREE.Vector3(x, ySeat, zF), rTube, steelMat));
    root.add(makeTubeBetween(new THREE.Vector3(x, 0.02, zF), new THREE.Vector3(x, ySeat, zB), rTube, steelMat));
    // Шарнирный болт в точке перекрестия Х
    const pivot = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.048, 10), rivetMat);
    pivot.rotation.z = Math.PI / 2;
    pivot.position.set(x, (0.02 + ySeat) * 0.5, (zF + zB) * 0.5);
    root.add(pivot);

    // Передние стойки подлокотников
    root.add(makeTubeBetween(new THREE.Vector3(x, ySeat - 0.02, zF), new THREE.Vector3(x, yArm, zF + 0.015), rTube, steelMat));
    // Заглушка-шарнир сверху передней стойки
    const topCap = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), rubberMat);
    topCap.position.set(x, yArm, zF + 0.015);
    root.add(topCap);

    // Задние высокие стойки спинки (лёгкий удобный наклон назад!)
    const backTop = new THREE.Vector3(x * 1.03, 0.96, zB - 0.13);
    root.add(makeTubeBetween(new THREE.Vector3(x, ySeat - 0.02, zB), backTop, rTube, steelMat));
    const backCap = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), rubberMat);
    backCap.position.copy(backTop);
    root.add(backCap);
  }

  // Передняя и задняя Х-перекладины под сиденьем
  for (const sz of [zF, zB]) {
    root.add(makeTubeBetween(new THREE.Vector3(-w, 0.04, sz), new THREE.Vector3(w, ySeat - 0.02, sz), rTube * 0.92, steelMat));
    root.add(makeTubeBetween(new THREE.Vector3(w, 0.04, sz), new THREE.Vector3(-w, ySeat - 0.02, sz), rTube * 0.92, steelMat));
    const piv = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.044, 10), rivetMat);
    piv.rotation.x = Math.PI / 2;
    piv.position.set(0, (0.04 + ySeat - 0.02) * 0.5, sz);
    root.add(piv);
  }

  // 2. БРЕЗЕНТОВОЕ СИДЕНЬЕ, ЭРГОНОМИЧНАЯ СПИНКА, ПОДЛОКОТНИКИ, ПОДСТАКАННИК И КАРМАН
  // Мягкое слегка вогнутое сиденье (3-сегментный скульптурный профиль)
  const seat = new THREE.Mesh(new THREE.BoxGeometry(w * 2 + 0.03, 0.042, zF - zB + 0.04), seatCanvasMat);
  seat.position.set(0, ySeat + 0.008, (zF + zB) * 0.5 + 0.01);
  seat.rotation.x = -0.05; // лёгкий комфортный уклон назад
  root.add(seat);

  // Мягкий передний валик под колени
  const frontRoll = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, w * 2 + 0.03, 12), armrestMat);
  frontRoll.rotation.z = Math.PI / 2;
  frontRoll.position.set(0, ySeat + 0.016, zF + 0.022);
  root.add(frontRoll);

  // Спинка кресла (слегка откинутая назад, со скруглённым мягким подголовником)
  const backPanel = new THREE.Mesh(new THREE.BoxGeometry(w * 2 + 0.04, 0.48, 0.044), canvasMat);
  backPanel.position.set(0, 0.72, zB - 0.068);
  backPanel.rotation.x = -0.24;
  root.add(backPanel);

  const headrest = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, w * 2 + 0.04, 12), armrestMat);
  headrest.rotation.z = Math.PI / 2;
  headrest.position.set(0, 0.955, zB - 0.125);
  root.add(headrest);

  // Мягкие тканевые подлокотники (левый и правый)
  for (const sx of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.036, 0.56), armrestMat);
    arm.position.set(sx * (w + 0.01), yArm + 0.012, 0.02);
    arm.rotation.x = 0.04;
    root.add(arm);
  }

  // Встроенный сетчатый подстаканник на переднем крае ПРАВОГО подлокотника (+X) + ТЕРМОС ВНУТРИ!
  const cupHolder = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.048, 0.11, 14, 1, true), meshCupMat);
  cupHolder.position.set(w + 0.015, yArm - 0.040, zF + 0.068);
  root.add(cupHolder);
  const cupRim = new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.010, 8, 16), rubberMat);
  cupRim.rotation.x = Math.PI / 2;
  cupRim.position.set(w + 0.015, yArm + 0.012, zF + 0.068);
  root.add(cupRim);

  // Стальной термос с красной крышкой-кружкой прямо в подстаканнике!
  const thermosBody = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.19, 14), thermosMat);
  thermosBody.position.set(w + 0.015, yArm + 0.045, zF + 0.068);
  root.add(thermosBody);
  const thermosCap = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.045, 0.058, 14), redCapMat);
  thermosCap.position.set(w + 0.015, yArm + 0.165, zF + 0.068);
  root.add(thermosCap);

  // Боковой карман-органайзер на ЛЕВОМ подлокотнике (-X)
  const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.18, 0.24), armrestMat);
  pocket.position.set(-w - 0.055, yArm - 0.095, 0.03);
  root.add(pocket);
  const pocketFlap = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.048, 0.245), rubberMat);
  pocketFlap.position.set(-w - 0.056, yArm - 0.015, 0.03);
  root.add(pocketFlap);

  // 3. ПРИСЛОНЁННАЯ РЫБАЦКАЯ УДОЧКА С ПРОБКОВОЙ РУКОЯТЬЮ, КАТУШКОЙ И ПОПЛАВКОМ (СПРАВА ОТ КРЕСЛА!)
  const rodGroup = new THREE.Group();
  rodGroup.position.set(w + 0.15, 0.02, -0.04);
  rodGroup.rotation.z = 0.14;
  rodGroup.rotation.x = -0.10;
  root.add(rodGroup);

  // Пробковая рукоять
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.020, 0.34, 10), corkMat);
  grip.position.y = 0.18;
  rodGroup.add(grip);

  // Безынерционная катушка на держателе
  const reelStem = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.055, 0.055), rubberMat);
  reelStem.position.set(0.0, 0.28, 0.035);
  rodGroup.add(reelStem);
  const reelSpool = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.046, 12), reelMat);
  reelSpool.rotation.x = Math.PI / 2;
  reelSpool.position.set(0.0, 0.28, 0.072);
  rodGroup.add(reelSpool);
  const reelHandle = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.014, 0.014), rubberMat);
  reelHandle.position.set(0.032, 0.28, 0.072);
  rodGroup.add(reelHandle);

  // Конический бланк удилища (толщина достаточная для чёткой читаемости в мультяшном стиле!)
  const rodShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.0085, 0.015, 1.02, 10), rodBlankMat);
  rodShaft.position.y = 0.85;
  rodGroup.add(rodShaft);

  // 3 пропускных кольца вдоль бланка
  for (const ry of [0.68, 0.98, 1.28]) {
    const guide = new THREE.Mesh(new THREE.TorusGeometry(0.016, 0.004, 6, 10), rivetMat);
    guide.position.set(0, ry, 0.020);
    rodGroup.add(guide);
  }

  // Классический красно-белый поплавок, свисающий рядом с вершинкой удочки!
  const bobTop = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 8), bobberRedMat);
  bobTop.scale.set(0.85, 1.35, 0.85);
  bobTop.position.set(0.02, 1.20, 0.06);
  rodGroup.add(bobTop);
  const bobBot = new THREE.Mesh(new THREE.SphereGeometry(0.020, 10, 8), bobberWhiteMat);
  bobBot.scale.set(0.85, 1.15, 0.85);
  bobBot.position.set(0.02, 1.175, 0.06);
  rodGroup.add(bobBot);

  // 4. ЯЩИК СО СНАСТЯМИ СЛЕВА ОТ КРЕСЛА (-X) И ОТКРЫТОЕ ВЕДРО С ВОДОЙ СПРАВА (+X)!
  const tackle = new THREE.Group();
  tackle.position.set(-w - 0.26, 0, 0.08);
  tackle.rotation.y = 0.28;
  root.add(tackle);

  const tbBody = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.20), tackleBodyMat);
  tbBody.position.y = 0.08;
  tackle.add(tbBody);
  const tbLid = new THREE.Mesh(new THREE.BoxGeometry(0.335, 0.055, 0.215), orangeLidMat);
  tbLid.position.y = 0.185;
  tackle.add(tbLid);
  // 2 защёлки спереди и ручка сверху
  for (const lx of [-0.085, 0.085]) {
    const latch = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.052, 0.016), rubberMat);
    latch.position.set(lx, 0.162, 0.106);
    tackle.add(latch);
  }
  const tbHandle = new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.012, 6, 12, Math.PI), rubberMat);
  tbHandle.position.set(0, 0.212, 0);
  tackle.add(tbHandle);

  // Открытое оцинкованное ведро с водой справа-спереди (+X, +Z)
  const bucket = new THREE.Group();
  bucket.position.set(w + 0.24, 0.135, 0.24);
  root.add(bucket);
  const bWall = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.112, 0.27, 16, 1, true), bucketMat);
  bucket.add(bWall);
  const bRim = new THREE.Mesh(new THREE.TorusGeometry(0.144, 0.010, 8, 16), rivetMat);
  bRim.rotation.x = Math.PI / 2;
  bRim.position.y = 0.135;
  bucket.add(bRim);
  const bBot = new THREE.Mesh(new THREE.CircleGeometry(0.112, 14), steelMat);
  bBot.rotation.x = Math.PI / 2;
  bBot.position.y = -0.134;
  bucket.add(bBot);
  const bWater = new THREE.Mesh(new THREE.CircleGeometry(0.136, 16), waterMat);
  bWater.rotation.x = -Math.PI / 2;
  bWater.position.y = 0.095;
  bucket.add(bWater);
  const bBail = new THREE.Mesh(new THREE.TorusGeometry(0.142, 0.008, 6, 14, Math.PI), rivetMat);
  bBail.position.y = 0.130;
  bBail.rotation.x = 0.52;
  bucket.add(bBail);

  return root;
}
  const group = markTranslucentNoOutline(buildFishermanChair());
  return { group };
}

export function buildBeerCooler310(makeMat, tex300) {
  const mat = tex300.createMatFactory(makeMat, 'cooler');
/**
 * Создаёт высокодетализированную 3D-банку пива (0.5л):
 * - Реалистичный точёный профиль дна и сужающегося алюминиевого горлышка (LatheGeometry),
 * - Цилиндрическая этикетка 512x512 (лицевой герб смотрит строго в +Z),
 * - Двойной закатанный алюминиевый ободок, утопленная крышка,
 * - Настоящий объёмный 3D-ключ-открывашка (кольцо + заклёпка + язычок) + 3D-капли конденсата!
 */
function makeDetailedBeerCan(labelMat, topMat, aluMat, darkAluMat, dropletMat, addDrops = false) {
  const g = new THREE.Group();
  const r = 0.036;
  const h = 0.136;

  // 1. Нижний скошенный алюминиевый профиль дна
  const botPts = [
    new THREE.Vector2(0.0, 0.004),
    new THREE.Vector2(r * 0.78, 0.0),
    new THREE.Vector2(r * 0.88, 0.002),
    new THREE.Vector2(r, 0.015),
  ];
  g.add(new THREE.Mesh(new THREE.LatheGeometry(botPts, 24), aluMat));

  // 2. Цилиндрический корпус с 512px этикеткой (разворот -Math.PI/2 -> центр текстуры u=0.5 строго на +Z!)
  const body = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h - 0.030, 24, 1, true), labelMat);
  body.position.y = 0.015 + (h - 0.030) * 0.5;
  body.rotation.y = Math.PI; // разворачиваем лицевой герб этикетки (u=0.5) строго вперёд (+Z)!
  g.add(body);

  // 3. Верхнее плавно сужающееся горлышко + двойной закатанный ободок + утопленная кромка
  const neckPts = [
    new THREE.Vector2(r, h - 0.015),
    new THREE.Vector2(r * 0.96, h - 0.010),
    new THREE.Vector2(r * 0.87, h - 0.002),
    new THREE.Vector2(r * 0.89, h + 0.002),
    new THREE.Vector2(r * 0.85, h + 0.003),
    new THREE.Vector2(r * 0.82, h - 0.003),
  ];
  g.add(new THREE.Mesh(new THREE.LatheGeometry(neckPts, 24), aluMat));

  // 4. Утопленная алюминиевая крышка с текстурой клапана
  const topDisc = new THREE.Mesh(new THREE.CircleGeometry(r * 0.82, 20), topMat);
  topDisc.rotation.x = -Math.PI / 2;
  topDisc.position.y = h - 0.0025;
  g.add(topDisc);

  // 5. Объёмный 3D-ключ-открывашка (центральная заклёпка + металлическое колечко + передний язычок!)
  const rivet = new THREE.Mesh(new THREE.CylinderGeometry(0.0035, 0.0040, 0.004, 10), darkAluMat);
  rivet.position.set(0, h - 0.0005, 0);
  g.add(rivet);

  const tabRing = new THREE.Mesh(new THREE.TorusGeometry(0.0085, 0.0022, 6, 14), aluMat);
  tabRing.rotation.x = Math.PI / 2;
  tabRing.scale.set(0.85, 1.15, 1.0);
  tabRing.position.set(0, h + 0.0005, 0.011);
  g.add(tabRing);

  const tabNose = new THREE.Mesh(new THREE.BoxGeometry(0.010, 0.0025, 0.011), aluMat);
  tabNose.position.set(0, h + 0.0005, -0.006);
  g.add(tabNose);

  // 6. Объёмные 3D-капельки холодного конденсата на наружной банке
  if (addDrops) {
    const dropSpecs = [
      [0.35, 0.042, 0.0032],
      [-0.28, 0.078, 0.0038],
      [0.62, 0.098, 0.0028],
      [-0.55, 0.056, 0.0030],
      [0.12, 0.105, 0.0026],
      [-0.12, 0.034, 0.0034],
    ];
    for (const [ang, dy, dr] of dropSpecs) {
      const drop = new THREE.Mesh(new THREE.SphereGeometry(dr, 8, 6), dropletMat);
      drop.scale.set(0.85, 1.35, 0.55);
      drop.position.set(Math.sin(ang) * (r + 0.001), dy, Math.cos(ang) * (r + 0.001));
      drop.rotation.y = ang;
      g.add(drop);
    }
  }

  return g;
}

/**
 * Полуоткрытый рыбацкий ящик-термоконтейнер с ровными рядами детализированных банок пива и льдом.
 */
function buildHalfOpenBeerCooler() {
  const root = new THREE.Group();

  const bodyMat = mat(0xffffff, 1);
  const lidMat = mat(0xffffff, 2);
  const labelKolosMat = mat(0xffffff, 3);
  const labelZhatvaMat = mat(0xffffff, 4);
  const canTopMat = mat(0xffffff, 5);
  const linerMat = mat(0xedf2f5, 0);
  const aluMat = mat(0xd8e0e8, 0);
  const darkAluMat = mat(0x7c8692, 0);
  const darkLatchMat = mat(0x262a30, 0);
  const hingeMat = mat(0xaab4be, 0);
  const iceMat = mat(0xc8f0ff, 0, { opacity: 0.62 });
  const dropletMat = mat(0xe6f8ff, 0, { opacity: 0.72 });

  const W = 0.38;
  const H = 0.21;
  const D = 0.24;
  const wallT = 0.022;

  // 1. ПОЛЫЙ КОРПУС ЯЩИКА С БЕЛЫМ ТЕРМО-ВКЛАДЫШЕМ
  const bottom = new THREE.Mesh(new THREE.BoxGeometry(W, wallT, D), bodyMat);
  bottom.position.y = wallT * 0.5;
  root.add(bottom);

  const innerFloor = new THREE.Mesh(new THREE.BoxGeometry(W - wallT * 2, 0.012, D - wallT * 2), linerMat);
  innerFloor.position.y = wallT + 0.004;
  root.add(innerFloor);

  const frontWall = new THREE.Mesh(new THREE.BoxGeometry(W, H, wallT), bodyMat);
  frontWall.position.set(0, H * 0.5, D * 0.5 - wallT * 0.5);
  root.add(frontWall);

  const backWall = new THREE.Mesh(new THREE.BoxGeometry(W, H, wallT), bodyMat);
  backWall.position.set(0, H * 0.5, -D * 0.5 + wallT * 0.5);
  root.add(backWall);

  for (const sx of [-1, 1]) {
    const sideWall = new THREE.Mesh(new THREE.BoxGeometry(wallT, H, D - wallT * 2), bodyMat);
    sideWall.position.set(sx * (W * 0.5 - wallT * 0.5), H * 0.5, 0);
    root.add(sideWall);

    const sideLiner = new THREE.Mesh(new THREE.BoxGeometry(0.008, H - wallT, D - wallT * 2.1), linerMat);
    sideLiner.position.set(sx * (W * 0.5 - wallT - 0.002), H * 0.5 + 0.008, 0);
    root.add(sideLiner);

    const sideGrip = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.026, 0.088), darkLatchMat);
    sideGrip.position.set(sx * (W * 0.5 + 0.008), H - 0.045, 0);
    root.add(sideGrip);
  }

  for (const sz of [-1, 1]) {
    const fbLiner = new THREE.Mesh(new THREE.BoxGeometry(W - wallT * 2.1, H - wallT, 0.008), linerMat);
    fbLiner.position.set(0, H * 0.5 + 0.008, sz * (D * 0.5 - wallT - 0.002));
    root.add(fbLiner);
  }

  const rimF = new THREE.Mesh(new THREE.BoxGeometry(W - 0.008, 0.012, 0.016), linerMat);
  rimF.position.set(0, H + 0.004, D * 0.5 - 0.012);
  root.add(rimF);
  const rimB = rimF.clone();
  rimB.position.z = -D * 0.5 + 0.012;
  root.add(rimB);

  for (const lx of [-0.105, 0.105]) {
    const catchBase = new THREE.Mesh(new THREE.BoxGeometry(0.040, 0.040, 0.016), darkLatchMat);
    catchBase.position.set(lx, H - 0.032, D * 0.5 + 0.006);
    root.add(catchBase);
  }

  for (const hx of [-0.11, 0.11]) {
    const hinge = new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.010, 0.044, 10), hingeMat);
    hinge.rotation.z = Math.PI / 2;
    hinge.position.set(hx, H + 0.006, -D * 0.5 - 0.004);
    root.add(hinge);
  }

  // 2. ПОЛУОТКРЫТАЯ ОРАНЖЕВАЯ КРЫШКА НА ЗАДНИХ ПЕТЛЯХ (~52°)
  const lidPivot = new THREE.Group();
  lidPivot.position.set(0, H + 0.006, -D * 0.5);
  lidPivot.rotation.x = -0.92;
  root.add(lidPivot);

  const lidOuter = new THREE.Mesh(new THREE.BoxGeometry(W + 0.016, 0.048, D + 0.014), lidMat);
  lidOuter.position.set(0, 0.026, D * 0.5);
  lidPivot.add(lidOuter);

  const lidInner = new THREE.Mesh(new THREE.BoxGeometry(W - 0.036, 0.014, D - 0.036), linerMat);
  lidInner.position.set(0, 0.002, D * 0.5);
  lidPivot.add(lidInner);

  for (const cx of [-0.10, 0.10]) {
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.008, 14), darkLatchMat);
    cup.position.set(cx, 0.051, D * 0.5);
    lidPivot.add(cup);
  }

  const lidHandle = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.011, 8, 16, Math.PI), darkLatchMat);
  lidHandle.position.set(0, 0.050, D * 0.5);
  lidPivot.add(lidHandle);

  for (const lx of [-0.105, 0.105]) {
    const latchFlap = new THREE.Mesh(new THREE.BoxGeometry(0.040, 0.044, 0.014), darkLatchMat);
    latchFlap.position.set(lx, 0.002, D + 0.010);
    latchFlap.rotation.x = -0.25;
    lidPivot.add(latchFlap);
  }

  // 3. 8 АККУРАТНО УЛОЖЕННЫХ ДЕТАЛИЗИРОВАННЫХ БАНОК ПИВА (2 РОВНЫХ РЯДА ПО 4) + ЛЁД (БЕЗ СТРАННОЙ ВЕРХНЕЙ БАНКИ!)
  const canFloorY = wallT + 0.068; // стоят на подушке льда, верхушки и этикетки красиво видны!
  const canPlacements = [
    // Задний ряд (4 банки)
    [-0.122, canFloorY + 0.008, -0.044, 0.12, 0],
    [-0.041, canFloorY + 0.004, -0.046, -0.18, 1],
    [0.041, canFloorY + 0.008, -0.044, 0.25, 0],
    [0.122, canFloorY + 0.004, -0.045, -0.10, 1],
    // Передний ряд (4 банки, этикетками вперёд!)
    [-0.122, canFloorY + 0.004, 0.042, 0.08, 1],
    [-0.041, canFloorY + 0.008, 0.044, -0.05, 0],
    [0.041, canFloorY + 0.005, 0.042, 0.15, 1],
    [0.122, canFloorY + 0.008, 0.044, -0.12, 0],
  ];
  for (const [cx, cy, cz, ry, v] of canPlacements) {
    const can = makeDetailedBeerCan(
      v === 0 ? labelKolosMat : labelZhatvaMat,
      canTopMat,
      aluMat,
      darkAluMat,
      dropletMat,
      false
    );
    can.position.set(cx, cy, cz);
    can.rotation.y = ry;
    root.add(can);
  }

  // Кубики льда, аккуратно рассыпанные между банками
  const iceCoords = [
    [-0.082, 0.145, 0.00], [0.000, 0.152, 0.00], [0.082, 0.146, 0.00],
    [-0.150, 0.138, 0.00], [0.150, 0.140, 0.00],
    [-0.082, 0.140, 0.072], [0.000, 0.145, 0.074], [0.082, 0.142, 0.072],
  ];
  for (let i = 0; i < iceCoords.length; i++) {
    const [ix, iy, iz] = iceCoords[i];
    const ice = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.030, 0.032), iceMat);
    ice.position.set(ix, iy, iz);
    ice.rotation.set(i * 0.5, i * 0.9, i * 0.4);
    root.add(ice);
  }

  // Две отдельные банки («КОЛОС» и «ЖАТВА») с 3D-капельками конденсата стоят рядом с ящиком для крупного показа!
  const outsideKolos = makeDetailedBeerCan(labelKolosMat, canTopMat, aluMat, darkAluMat, dropletMat, false);
  outsideKolos.position.set(0.258, 0.0, 0.078);
  outsideKolos.rotation.y = -0.12;
  root.add(outsideKolos);

  const outsideZhatva = makeDetailedBeerCan(labelZhatvaMat, canTopMat, aluMat, darkAluMat, dropletMat, false);
  outsideZhatva.position.set(0.326, 0.0, 0.024);
  outsideZhatva.rotation.y = 0.22;
  root.add(outsideZhatva);

  return root;
}
  const group = markTranslucentNoOutline(buildHalfOpenBeerCooler());
  return { group };
}

export function buildFishingRod3States310(makeMat, tex300) {
  const mat = tex300.createMatFactory(makeMat, 'rod');
/**
 * Создаёт плавно гнущийся конический бланк удилища вдоль 3D-кривой (с правильными внешними нормалями!).
 */
function makeTaperedRodTube(curve, rStart, rEnd, segs = 28, ringN = 12) {
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const pt = curve.getPoint(t);
    const tang = curve.getTangent(t).normalize();
    const refZ = new THREE.Vector3(0, 0, 1);
    let inPlane = new THREE.Vector3().crossVectors(refZ, tang);
    if (inPlane.lengthSq() < 1e-6) inPlane.set(1, 0, 0);
    inPlane.normalize();
    const outAxis = new THREE.Vector3().crossVectors(tang, inPlane).normalize();

    const r = rStart + (rEnd - rStart) * t;
    for (let j = 0; j < ringN; j++) {
      const a = (j / ringN) * Math.PI * 2;
      const p = pt.clone()
        .addScaledVector(inPlane, Math.cos(a) * r)
        .addScaledVector(outAxis, Math.sin(a) * r);
      positions.push(p.x, p.y, p.z);
      uvs.push(j / ringN, t * 3.0);
    }
  }

  for (let i = 0; i < segs; i++) {
    for (let j = 0; j < ringN; j++) {
      const jn = (j + 1) % ringN;
      const a = i * ringN + j;
      const b = (i + 1) * ringN + j;
      const c = (i + 1) * ringN + jn;
      const d = i * ringN + jn;
      indices.push(a, c, b, a, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Создаёт детализированный поплавок (красно-белое тело, жёлтая антеннка, нижнее колечко).
 */
function makeBobber(redMat, whiteMat, goldMat, darkMat) {
  const g = new THREE.Group();
  const topHalf = new THREE.Mesh(new THREE.SphereGeometry(0.032, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), redMat);
  topHalf.scale.set(0.82, 1.45, 0.82);
  topHalf.position.y = 0.008;
  g.add(topHalf);

  const botHalf = new THREE.Mesh(new THREE.SphereGeometry(0.032, 14, 10, 0, Math.PI * 2, Math.PI * 0.45, Math.PI * 0.55), whiteMat);
  botHalf.scale.set(0.82, 1.45, 0.82);
  botHalf.position.y = 0.008;
  g.add(botHalf);

  // Антеннка сверху
  const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.006, 0.062, 8), goldMat);
  ant.position.y = 0.072;
  g.add(ant);
  const antTip = new THREE.Mesh(new THREE.SphereGeometry(0.009, 8, 8), redMat);
  antTip.position.y = 0.104;
  g.add(antTip);

  // Нижний киль поплавка
  const keel = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.0045, 0.055, 8), darkMat);
  keel.position.y = -0.058;
  g.add(keel);
  return g;
}

/**
 * Создаёт живого скульптурного речного окуня (лофтинг тела + спинной/грудные/хвостовой плавники + глаза + крючок во рту!).
 * Голова рыбы смотрит в +Y (тянется вверх за леску!).
 */
function makeSculptedFish(scalesMat, finMat, eyeMat, whiteMat, hookMat) {
  const g = new THREE.Group();

  // Изогнутый живой силуэт тела рыбы (слегка извивается!)
  const bodyCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.0, 0.24, 0.0),    // рот (вверху, на крючке)
    new THREE.Vector3(0.012, 0.14, 0.0),  // голова / жабры
    new THREE.Vector3(0.024, 0.02, 0.0),  // широкая средняя часть
    new THREE.Vector3(-0.010, -0.11, 0.0),// сужение к хвосту
    new THREE.Vector3(-0.042, -0.22, 0.0),// основание хвостового плавника
  ]);

  const segs = 24;
  const ringN = 18;
  const pos = [], uvs = [], idx = [];
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const pt = bodyCurve.getPoint(t);
    const tang = bodyCurve.getTangent(t).normalize();
    const zAxis = new THREE.Vector3(0, 0, 1);
    const inPlane = new THREE.Vector3().crossVectors(zAxis, tang).normalize();

    // Профиль рыбы: заострённый рот -> широкое тело -> тонкий стебель хвоста
    const env = Math.sin(Math.pow(t, 0.72) * Math.PI);
    const rw = Math.max(0.012, 0.095 * env); // ширина (спина-брюхо)
    const rz = Math.max(0.008, 0.052 * env); // толщина сбоку (стройная живая рыба!)

    for (let j = 0; j < ringN; j++) {
      const a = (j / ringN) * Math.PI * 2;
      const p = pt.clone()
        .addScaledVector(inPlane, Math.cos(a) * rw)
        .addScaledVector(zAxis, Math.sin(a) * rz);
      pos.push(p.x, p.y, p.z);
      uvs.push(t, (Math.cos(a) + 1.0) * 0.5);
    }
  }
  for (let i = 0; i < segs; i++) {
    for (let j = 0; j < ringN; j++) {
      const jn = (j + 1) % ringN;
      const a = i * ringN + j;
      const b = (i + 1) * ringN + j;
      const c = (i + 1) * ringN + jn;
      const d = i * ringN + jn;
      idx.push(a, c, b, a, d, c);
    }
  }
  const bodyGeo = new THREE.BufferGeometry();
  bodyGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  bodyGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  bodyGeo.setIndex(idx);
  bodyGeo.computeVertexNormals();
  g.add(new THREE.Mesh(bodyGeo, scalesMat));

  // Развилка-хвостовой плавник внизу — плотно растёт прямо из стебля хвоста (-0.042, -0.22)!
  for (const s of [-1, 1]) {
    const lobe = new THREE.Mesh(new THREE.ConeGeometry(0.046, 0.14, 6), finMat);
    lobe.scale.set(0.95, 1.0, 0.24);
    lobe.position.set(-0.042 + s * 0.032, -0.258, 0);
    lobe.rotation.z = s * 0.42;
    g.add(lobe);
  }

  // Выразительный спинной плавник окуня вдоль полосатой спины (+X сторона)
  const dorsalShape = new THREE.Shape();
  dorsalShape.moveTo(0.0, 0.11);
  dorsalShape.quadraticCurveTo(0.088, 0.075, 0.078, 0.005);
  dorsalShape.quadraticCurveTo(0.068, -0.055, 0.042, -0.095);
  dorsalShape.lineTo(0.0, -0.105);
  dorsalShape.closePath();
  const dorsalGeo = new THREE.ExtrudeGeometry(dorsalShape, {
    depth: 0.014, bevelEnabled: true, bevelThickness: 0.003, bevelSize: 0.003, bevelSegments: 1
  });
  dorsalGeo.translate(0, 0, -0.007);
  const dorsal = new THREE.Mesh(dorsalGeo, finMat);
  dorsal.position.set(0.078, 0.015, 0);
  g.add(dorsal);

  // Аккуратный брюшной плавничок на светлом брюшке (-X сторона)
  const pelvic = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.062, 6), finMat);
  pelvic.scale.set(0.75, 1.0, 0.22);
  pelvic.position.set(-0.068, -0.035, 0);
  pelvic.rotation.z = 2.15;
  g.add(pelvic);

  // Два грудных плавника по бокам
  for (const s of [-1, 1]) {
    const pec = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.095, 6), finMat);
    pec.scale.set(0.85, 1.0, 0.22);
    pec.position.set(0.035, 0.08, s * 0.056);
    pec.rotation.x = s * 0.65;
    pec.rotation.z = 2.4;
    g.add(pec);

    // Выразительные глазки с жёлто-белой радужкой и зрачком
    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.017, 10, 8), whiteMat);
    iris.position.set(0.032, 0.175, s * 0.034);
    g.add(iris);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.010, 8, 8), eyeMat);
    pupil.position.set(0.036, 0.178, s * 0.044);
    g.add(pupil);
  }

  // Блестящий серебряный крючок во рту рыбы!
  const hookCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.275, 0),
    new THREE.Vector3(0, 0.232, 0),
    new THREE.Vector3(0.018, 0.222, 0),
    new THREE.Vector3(0.026, 0.242, 0),
  ]);
  g.add(new THREE.Mesh(new THREE.TubeGeometry(hookCurve, 12, 0.0055, 6, false), hookMat));

  return g;
}

/**
 * Собирает полную детализированную удочку в одном из 3 состояний:
 * mode = 'held' | 'cast' | 'hooked'
 */
function buildFishingRodState(mode) {
  const root = new THREE.Group();

  const corkMat = mat(0xffffff, 1);
  const rodMat = mat(0xffffff, 2);
  const scalesMat = mat(0xffffff, 3);
  const finMat = mat(0xffffff, 4);
  const waterMat = mat(0xffffff, 5, { opacity: 0.90 });
  const reelMat = mat(0xffffff, 6);

  const rubberMat = mat(0x22262c, 0);
  const goldMat = mat(0xe6b83c, 0);
  const silverMat = mat(0xd8e0e8, 0);
  const tipOrangeMat = mat(0xff5224, 0);
  const redMat = mat(0xe02824, 0);
  const whiteMat = mat(0xfaf8f2, 0);
  const lineMat = mat(0xeef6ff, 0);
  const splashMat = mat(0xffffff, 0, { opacity: 0.85 });
  const eyeMat = mat(0x12141a, 0);

  // 1. РУКОЯТКА И БЕЗЫНЕРЦИОННАЯ КАТУШКА (общая база удилища!)
  const rodGroup = new THREE.Group();
  if (mode === 'held') {
    rodGroup.position.set(-0.35, 0.12, 0);
    rodGroup.rotation.z = -0.38; // уверенно держим в руках под углом вперёд-вверх
  } else if (mode === 'cast') {
    rodGroup.position.set(-0.78, 0.42, 0);
    rodGroup.rotation.z = -0.96; // наклонена вперёд над гладью озера
  } else {
    rodGroup.position.set(-0.72, 0.36, 0);
    rodGroup.rotation.z = -0.58; // задрана вверх при вываживании рыбы!
  }
  root.add(rodGroup);

  // Резиновый набалдашник снизу + латунное кольцо + пробковая рукоять
  const buttCap = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.022, 0.045, 14), rubberMat);
  buttCap.position.y = 0.022;
  rodGroup.add(buttCap);

  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.026, 0.36, 16), corkMat);
  grip.position.y = 0.22;
  rodGroup.add(grip);

  for (const ry of [0.05, 0.39, 0.50]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.025, 0.005, 8, 16), goldMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = ry;
    rodGroup.add(ring);
  }

  // Катушкодержатель + детализированная безынерционная катушка снизу (+X в локальных координатах -> смотрит вниз!)
  const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.10, 14), rubberMat);
  seat.position.y = 0.445;
  rodGroup.add(seat);

  const reelGroup = new THREE.Group();
  reelGroup.position.set(0.055, 0.445, 0);
  rodGroup.add(reelGroup);

  const reelLeg = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.026, 0.024), rubberMat);
  reelLeg.position.x = -0.020;
  reelGroup.add(reelLeg);

  const reelBody = new THREE.Mesh(new THREE.SphereGeometry(0.042, 14, 12), rubberMat);
  reelBody.scale.set(1.1, 1.35, 0.85);
  reelBody.position.set(0.032, -0.012, 0);
  reelGroup.add(reelBody);

  // Точёная шпуля с золотой намоткой лески
  const spool = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.040, 0.068, 16), reelMat);
  spool.position.set(0.042, 0.052, 0);
  reelGroup.add(spool);

  // Дужка лесоукладывателя
  const bail = new THREE.Mesh(new THREE.TorusGeometry(0.048, 0.005, 6, 16, Math.PI), silverMat);
  bail.position.set(0.042, 0.048, 0);
  bail.rotation.z = -0.35;
  reelGroup.add(bail);

  // Ручка-крутилка катушки сбоку (+Z)
  const crankArm = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.068, 0.012), silverMat);
  crankArm.position.set(0.032, -0.035, 0.042);
  crankArm.rotation.z = 0.4;
  reelGroup.add(crankArm);
  const crankKnob = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.032, 10), rubberMat);
  crankKnob.rotation.x = Math.PI / 2;
  crankKnob.position.set(0.046, -0.064, 0.058);
  reelGroup.add(crankKnob);

  // 2. БЛАНК УДИЛИЩА (прямой в руках / лёгкий изгиб при забросе / сильная боевая дуга с рыбой!)
  let rodCurve;
  if (mode === 'held') {
    rodCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.49, 0),
      new THREE.Vector3(0.01, 0.92, 0),
      new THREE.Vector3(0.04, 1.36, 0),
      new THREE.Vector3(0.09, 1.76, 0),
    ]);
  } else if (mode === 'cast') {
    rodCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.49, 0),
      new THREE.Vector3(0.02, 0.90, 0),
      new THREE.Vector3(0.11, 1.32, 0),
      new THREE.Vector3(0.26, 1.68, 0),
    ]);
  } else {
    // Боевой сильный изгиб дугой от веса рыбы!
    rodCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.49, 0),
      new THREE.Vector3(0.06, 0.92, 0),
      new THREE.Vector3(0.28, 1.30, 0),
      new THREE.Vector3(0.66, 1.48, 0),
      new THREE.Vector3(1.04, 1.34, 0),
    ]);
  }

  const blank = new THREE.Mesh(makeTaperedRodTube(rodCurve, 0.018, 0.007, 28, 12), rodMat);
  rodGroup.add(blank);

  // Ярко-оранжевая вершинка-сигнализатор поклёвки + пропускные кольца!
  const tipPt = rodCurve.getPoint(1.0);
  const tipGlow = new THREE.Mesh(new THREE.SphereGeometry(0.011, 10, 8), tipOrangeMat);
  tipGlow.position.copy(tipPt);
  rodGroup.add(tipGlow);

  for (const t of [0.26, 0.52, 0.76, 0.96]) {
    const p = rodCurve.getPoint(t);
    const tang = rodCurve.getTangent(t).normalize();
    const norm = new THREE.Vector3(tang.y, -tang.x, 0).normalize();
    const gr = 0.018 * (1.0 - t * 0.42);
    const guide = new THREE.Mesh(new THREE.TorusGeometry(gr, 0.004, 6, 12), silverMat);
    guide.position.copy(p).addScaledVector(norm, gr + 0.010);
    rodGroup.add(guide);
  }

  // Вычисляем мировые координаты вершинки удилища для точного крепления лески!
  rodGroup.updateMatrixWorld(true);
  const worldTip = tipPt.clone().applyMatrix4(rodGroup.matrixWorld);

  // 3. ЛЕСКА, ПОПЛАВОК, ОЗЁРНАЯ ВОДА И РЫБА (ЗАВИСЯТ ОТ СОСТОЯНИЯ!)
  if (mode === 'held') {
    // Свободно свисающая леска с поплавком, грузилом и серебряным крючком
    const bobPos = new THREE.Vector3(worldTip.x, worldTip.y - 0.42, 0);
    const hookPos = new THREE.Vector3(worldTip.x, worldTip.y - 0.72, 0);

    const lineCurve = new THREE.CatmullRomCurve3([worldTip, bobPos, hookPos]);
    root.add(new THREE.Mesh(new THREE.TubeGeometry(lineCurve, 12, 0.0042, 6, false), lineMat));

    const bobber = makeBobber(redMat, whiteMat, goldMat, rubberMat);
    bobber.position.copy(bobPos);
    root.add(bobber);

    const sinker = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 8), rubberMat);
    sinker.position.set(worldTip.x, worldTip.y - 0.58, 0);
    root.add(sinker);

    const hookCurve = new THREE.CatmullRomCurve3([
      hookPos.clone(),
      hookPos.clone().add(new THREE.Vector3(0, -0.045, 0)),
      hookPos.clone().add(new THREE.Vector3(0.022, -0.058, 0)),
      hookPos.clone().add(new THREE.Vector3(0.032, -0.032, 0)),
    ]);
    root.add(new THREE.Mesh(new THREE.TubeGeometry(hookCurve, 10, 0.005, 6, false), silverMat));
  } else if (mode === 'cast') {
    // Озёрная гладь + плавающий поплавок с кругами ряби!
    const floatPos = new THREE.Vector3(worldTip.x + 0.28, 0.05, 0);

    const lakeDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.58, 0.04, 28), waterMat);
    lakeDisc.position.set(floatPos.x, 0.02, 0);
    root.add(lakeDisc);

    const lineCurve = new THREE.CatmullRomCurve3([
      worldTip,
      new THREE.Vector3((worldTip.x + floatPos.x) * 0.5, (worldTip.y + floatPos.y) * 0.46, 0),
      floatPos.clone().add(new THREE.Vector3(0, 0.09, 0)),
    ]);
    root.add(new THREE.Mesh(new THREE.TubeGeometry(lineCurve, 16, 0.0045, 6, false), lineMat));

    const bobber = makeBobber(redMat, whiteMat, goldMat, rubberMat);
    bobber.position.copy(floatPos);
    bobber.rotation.z = -0.14; // чуть качнулся на волне!
    root.add(bobber);

    // Белые рельефные кольца всплеска вокруг поплавка
    for (const [rr, tr] of [[0.085, 0.008], [0.165, 0.006], [0.255, 0.005]]) {
      const ripple = new THREE.Mesh(new THREE.TorusGeometry(rr, tr, 6, 22), splashMat);
      ripple.rotation.x = Math.PI / 2;
      ripple.position.set(floatPos.x, 0.046, 0);
      root.add(ripple);
    }
  } else {
    // РЫБА НА КРЮЧКЕ! Натянутая леска, речной окунь выпрыгивает из пенного всплеска воды!
    const fishCenter = new THREE.Vector3(worldTip.x + 0.02, 0.40, 0);
    const waterCenter = new THREE.Vector3(fishCenter.x, 0.02, 0);

    const lakeDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.58, 0.04, 28), waterMat);
    lakeDisc.position.copy(waterCenter);
    root.add(lakeDisc);

    // Туго натянутая леска от согнутой вершинки прямо к поплавку и рту окуня
    const bobPos = new THREE.Vector3(
      worldTip.x + 0.01,
      worldTip.y - (worldTip.y - (fishCenter.y + 0.25)) * 0.48,
      0
    );
    const lineCurve = new THREE.CatmullRomCurve3([
      worldTip,
      bobPos,
      new THREE.Vector3(fishCenter.x, fishCenter.y + 0.26, 0),
    ]);
    root.add(new THREE.Mesh(new THREE.TubeGeometry(lineCurve, 12, 0.005, 6, false), lineMat));

    const bobber = makeBobber(redMat, whiteMat, goldMat, rubberMat);
    bobber.position.copy(bobPos);
    bobber.rotation.z = 0.22;
    root.add(bobber);

    // Скульптурный речной окунь на крючке!
    const fish = makeSculptedFish(scalesMat, finMat, eyeMat, whiteMat, silverMat);
    fish.position.copy(fishCenter);
    fish.rotation.y = 0.15;
    root.add(fish);

    // Пенная корона брызг воды под хвостом рыбы!
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const drop = new THREE.Mesh(new THREE.SphereGeometry(0.036 + (i % 2) * 0.014, 8, 6), splashMat);
      drop.scale.set(0.85, 1.55, 0.85);
      drop.position.set(
        fishCenter.x + Math.cos(a) * (0.14 + (i % 2) * 0.05),
        0.09 + (i % 3) * 0.04,
        Math.sin(a) * (0.14 + (i % 2) * 0.05)
      );
      drop.rotation.z = -Math.cos(a) * 0.45;
      root.add(drop);
    }
    const foamRing = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.018, 8, 22), splashMat);
    foamRing.rotation.x = Math.PI / 2;
    foamRing.position.set(fishCenter.x, 0.05, 0);
    root.add(foamRing);
  }

  return root;
}
  const root = new THREE.Group();
  const held = markTranslucentNoOutline(buildFishingRodState('held'));
  const cast = markTranslucentNoOutline(buildFishingRodState('cast'));
  const hooked = markTranslucentNoOutline(buildFishingRodState('hooked'));
  // Скрываем локальные диски воды у состояний cast/hooked — в игре под удочкой реальное озеро!
  for (const st of [cast, hooked]) {
    st.traverse((ch) => {
      if (ch.isMesh && ch.geometry?.type === 'CylinderGeometry' && ch.geometry?.parameters?.radiusTop > 0.5) {
        ch.visible = false;
      }
    });
  }
  cast.visible = false;
  hooked.visible = false;
  root.add(held, cast, hooked);
  const setState = (state) => {
    held.visible = state === 'held';
    cast.visible = state === 'cast';
    hooked.visible = state === 'hooked';
  };
  return { group: root, held, cast, hooked, setState };
}

export function buildFishPie310(makeMat, tex300) {
  const mat = tex300.createMatFactory(makeMat, 'fishpie');
/**
 * Скульптурная золотистая рыбка из запечённого теста на крышке пирога!
 */
function makePastryFish(fishMat, crustDarkMat, cloveMat) {
  const g = new THREE.Group();

  // Изогнутый живой силуэт рыбки из теста (лежит вдоль оси X, слегка изогнута дугой)
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.26, 0.0, 0.015),  // нос/голова
    new THREE.Vector3(-0.12, 0.0, -0.012), // широкая грудка
    new THREE.Vector3(0.05, 0.0, -0.015),  // спинка
    new THREE.Vector3(0.18, 0.0, 0.010),   // стебель хвоста
  ]);

  const segs = 20;
  const ringN = 16;
  const pos = [], uvs = [], idx = [];
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const pt = curve.getPoint(t);
    const tang = curve.getTangent(t).normalize();
    const up = new THREE.Vector3(0, 1, 0);
    const side = new THREE.Vector3().crossVectors(tang, up).normalize();

    const env = Math.sin(Math.pow(t, 0.72) * Math.PI);
    const rw = Math.max(0.014, 0.095 * env); // ширина (спина-брюхо)
    const rh = Math.max(0.010, 0.048 * env); // пышность теста вверх

    for (let j = 0; j < ringN; j++) {
      const a = (j / ringN) * Math.PI * 2;
      const p = pt.clone()
        .addScaledVector(side, Math.cos(a) * rw)
        .addScaledVector(up, Math.sin(a) * rh);
      pos.push(p.x, p.y, p.z);
      uvs.push(t, (Math.cos(a) + 1.0) * 0.5);
    }
  }
  for (let i = 0; i < segs; i++) {
    for (let j = 0; j < ringN; j++) {
      const jn = (j + 1) % ringN;
      const a = i * ringN + j;
      const b = (i + 1) * ringN + j;
      const c = (i + 1) * ringN + jn;
      const d = i * ringN + jn;
      idx.push(a, b, c, a, c, d);
    }
  }
  const bodyGeo = new THREE.BufferGeometry();
  bodyGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  bodyGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  bodyGeo.setIndex(idx);
  bodyGeo.computeVertexNormals();
  g.add(new THREE.Mesh(bodyGeo, fishMat));

  // Развилка хвоста из теста (плотно стыкуется с основанием хвоста!)
  for (const s of [-1, 1]) {
    const lobe = new THREE.Mesh(new THREE.ConeGeometry(0.044, 0.135, 8), fishMat);
    lobe.scale.set(1.0, 1.0, 0.36);
    lobe.rotation.z = Math.PI / 2;
    lobe.rotation.y = s * 0.40;
    lobe.position.set(0.202, 0.0, 0.010 + s * 0.020);
    g.add(lobe);
  }

  // Верхний (спинной) и нижний (брюшной) плавники из теста
  const dorsal = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), fishMat);
  dorsal.scale.set(1.85, 0.36, 0.72);
  dorsal.position.set(-0.01, 0.0, -0.095);
  dorsal.rotation.y = -0.18;
  g.add(dorsal);

  const bellyFin = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 6), fishMat);
  bellyFin.scale.set(1.4, 0.34, 0.65);
  bellyFin.position.set(-0.04, 0.0, 0.078);
  bellyFin.rotation.y = 0.25;
  g.add(bellyFin);

  // Рельефная дуга жаберной крышки (тёплая подрумяненная полоска теста)
  const gill = new THREE.Mesh(new THREE.TorusGeometry(0.056, 0.009, 6, 12, Math.PI * 0.85), crustDarkMat);
  gill.rotation.x = Math.PI / 2;
  gill.rotation.z = -Math.PI * 0.45;
  gill.position.set(-0.145, 0.032, -0.008);
  g.add(gill);

  // Глазик-гвоздичка (перец-горошек)
  const eye = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 8), cloveMat);
  eye.position.set(-0.20, 0.036, -0.022);
  g.add(eye);

  return g;
}

/**
 * Собирает высокодетализированную 3D-модель «Рыбного пирога»!
 */
function buildFishPie() {
  const root = new THREE.Group();

  const crustMat = mat(0xffffff, 1);
  const fishPastryMat = mat(0xffffff, 2);
  const dishMat = mat(0xffffff, 3, { rep: [3, 1] });
  const fillingMat = mat(0xffffff, 4);
  const lemonFaceMat = mat(0xffffff, 5);
  const dillMat = mat(0xffffff, 6, { doubleSide: true });

  const dishRimBlueMat = mat(0x2c6db4, 0);
  const dishCreamMat = mat(0xf4ecd8, 0);
  const crustDarkMat = mat(0xc47222, 0);
  const cloveMat = mat(0x3a2012, 0);
  const lemonRindMat = mat(0xf6cf26, 0);

  // 1. КЕРАМИЧЕСКАЯ ФОРМА ДЛЯ ВЫПЕЧКИ (LatheGeometry строго снизу вверх!)
  const dishPts = [
    new THREE.Vector2(0.001, 0.00),
    new THREE.Vector2(0.39, 0.00),
    new THREE.Vector2(0.41, 0.025),
    new THREE.Vector2(0.46, 0.12),
    new THREE.Vector2(0.51, 0.215),
    new THREE.Vector2(0.555, 0.235),
    new THREE.Vector2(0.560, 0.255),
    new THREE.Vector2(0.515, 0.260),
    new THREE.Vector2(0.475, 0.220),
  ];
  const dish = new THREE.Mesh(new THREE.LatheGeometry(dishPts, 32), dishMat);
  root.add(dish);

  // Синий глазурованный ободок по краю керамической формы + волнистые фестоны!
  const dishRim = new THREE.Mesh(new THREE.TorusGeometry(0.540, 0.020, 8, 32), dishRimBlueMat);
  dishRim.rotation.x = Math.PI / 2;
  dishRim.position.y = 0.248;
  root.add(dishRim);

  // Две уютные керамические ручки-ушки по бокам формы
  for (const s of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.024, 8, 16, Math.PI), dishCreamMat);
    ear.rotation.x = Math.PI / 2;
    ear.rotation.z = s > 0 ? -Math.PI / 2 : Math.PI / 2;
    ear.position.set(s * 0.525, 0.205, 0);
    root.add(ear);
  }

  // 2. ПЫШНЫЙ РУМЯНЫЙ КУПОЛ ПИРОГА (LatheGeometry снизу вверх!)
  const domePts = [
    new THREE.Vector2(0.475, 0.215),
    new THREE.Vector2(0.465, 0.275),
    new THREE.Vector2(0.415, 0.335),
    new THREE.Vector2(0.320, 0.378),
    new THREE.Vector2(0.180, 0.402),
    new THREE.Vector2(0.001, 0.410),
  ];
  const dome = new THREE.Mesh(new THREE.LatheGeometry(domePts, 32), crustMat);
  root.add(dome);

  // 3. ТОЛСТАЯ ПЛЕТЁНАЯ КОСИЧКА ИЗ ТЕСТА ПО ВСЕМУ КРАЮ ПИРОГА (24 пышных звена!)
  const braidN = 30;
  for (let i = 0; i < braidN; i++) {
    const a = (i / braidN) * Math.PI * 2;
    const knot = new THREE.Mesh(new THREE.SphereGeometry(0.054, 10, 8), crustMat);
    knot.scale.set(1.52, 0.84, 0.92);
    knot.position.set(Math.cos(a) * 0.468, 0.268, Math.sin(a) * 0.468);
    knot.rotation.y = -a + 0.62;
    knot.rotation.z = 0.18;
    root.add(knot);
  }

  // 4. ГЛАВНОЕ УКРАШЕНИЕ — СКУЛЬПТУРНАЯ ЗОЛОТИСТАЯ РЫБКА ИЗ ТЕСТА В ЦЕНТРЕ!
  const pastryFish = makePastryFish(fishPastryMat, crustDarkMat, cloveMat);
  pastryFish.position.set(0.0, 0.406, 0.0);
  pastryFish.rotation.y = 0.16;
  root.add(pastryFish);

  // 5. ПРОРЕЗИ ДЛЯ ПАРА С АППЕТИТНОЙ СЛИВОЧНО-РЫБНОЙ НАЧИНКОЙ + ЛИСТИКИ ИЗ ТЕСТА
  for (const [vx, vz, rot] of [
    [-0.14, 0.21, 0.35],
    [0.14, 0.20, -0.30],
    [-0.14, -0.21, -0.35],
    [0.14, -0.20, 0.30],
  ]) {
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.044, 0.011, 6, 12), crustDarkMat);
    rim.rotation.x = Math.PI / 2;
    rim.scale.set(1.45, 0.72, 1.0);
    rim.position.set(vx, 0.388, vz);
    rim.rotation.z = rot;
    root.add(rim);

    const fill = new THREE.Mesh(new THREE.SphereGeometry(0.038, 8, 6), fillingMat);
    fill.scale.set(1.38, 0.44, 0.68);
    fill.position.set(vx, 0.386, vz);
    fill.rotation.y = rot;
    root.add(fill);
  }

  // 6. ЯРКАЯ ДОЛЬКА СВЕЖЕГО ЛИМОНА НА КРАЮ ПИРОГА (узнаваемый рыбный акцент!)
  const lemonGroup = new THREE.Group();
  lemonGroup.position.set(0.24, 0.412, 0.15);
  lemonGroup.rotation.set(0.32, -0.65, -0.36);

  // Полукруг-долька лимона (плоский цилиндр на половину круга)
  const lemonSlice = new THREE.Mesh(
    new THREE.CylinderGeometry(0.115, 0.115, 0.028, 18, 1, false, 0, Math.PI),
    [lemonRindMat, lemonFaceMat, lemonFaceMat]
  );
  lemonGroup.add(lemonSlice);
  // Закрываем срез полуцилиндра
  const lemonCap = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.026, 0.228), lemonFaceMat);
  lemonGroup.add(lemonCap);
  root.add(lemonGroup);

  // 7. ДВЕ ВЕТОЧКИ СВЕЖЕГО ЗЕЛЁНОГО УКРОПА / ПЕТРУШКИ РЯДОМ С ЛИМОНОМ
  for (const [dx, dz, ang] of [[0.14, 0.22, 0.45], [0.27, 0.03, -0.55]]) {
    const sprig = new THREE.Group();
    sprig.position.set(dx, 0.396, dz);
    sprig.rotation.y = ang;
    for (let k = 0; k < 5; k++) {
      const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.028, 7, 6), dillMat);
      leaf.scale.set(1.5, 0.26, 0.85);
      const side = k % 2 === 0 ? 1 : -1;
      leaf.position.set(k * 0.024 - 0.04, 0.012 + (k % 2) * 0.008, side * (k === 4 ? 0 : 0.024));
      leaf.rotation.y = side * 0.55;
      sprig.add(leaf);
    }
    root.add(sprig);
  }

  return root;
}
  const group = markTranslucentNoOutline(buildFishPie());
  return { group };
}

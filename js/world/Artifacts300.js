// Все 8 высокодетализированных коллекционных статуэток v3.0.0 для «Витрины коллекционера»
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

function _create_golden_horseshoe(makeMat, tex300) {
  const mat = tex300.createMatFactory(makeMat, 'art01');
/**
 * Статуэтка #1: «Золотая подкова» (коллекционная музейная миниатюра для Витрины).
 * Масштаб рендера ~1.0м для идеальной детализации (в игре масштабируется под полку витрины).
 */
function buildGoldenHorseshoe() {
  const root = new THREE.Group();

  const goldMat = mat(0xffffff, 1);
  const walnutMat = mat(0xffffff, 2);
  const velvetMat = mat(0xffffff, 3);
  const ironMat = mat(0xffffff, 4);
  const ribbonMat = mat(0xffffff, 5);
  const plaqueMat = mat(0xffffff, 6);
  const wheatMat = mat(0xffffff, 7);
  const gemMat = mat(0x28b878, 0); // крохотный изумрудный камень в узле банта

  // 1. ТОЧЁНЫЙ МУЗЕЙНЫЙ ПОСТАМЕНТ ИЗ ТЁМНОГО ОРЕХА (LatheGeometry с фигурным профилем)
  const pedPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.42, 0.0),
    new THREE.Vector2(0.42, 0.045),
    new THREE.Vector2(0.38, 0.075),
    new THREE.Vector2(0.35, 0.115),
    new THREE.Vector2(0.365, 0.145),
    new THREE.Vector2(0.32, 0.175),
    new THREE.Vector2(0.30, 0.185),
    new THREE.Vector2(0.0, 0.185),
  ];
  const pedestal = new THREE.Mesh(new THREE.LatheGeometry(pedPts, 32), walnutMat);
  root.add(pedestal);

  // Золотой латунный ободок вокруг верха постамента
  const trimRing = new THREE.Mesh(new THREE.TorusGeometry(0.315, 0.014, 10, 32), goldMat);
  trimRing.rotation.x = Math.PI / 2;
  trimRing.position.y = 0.178;
  root.add(trimRing);

  // Бархатная бордовая подушечка сверху постамента
  const cushion = new THREE.Mesh(new THREE.CylinderGeometry(0.285, 0.295, 0.024, 28), velvetMat);
  cushion.position.y = 0.190;
  root.add(cushion);

  // Гравированная латунная табличка «УДАЧА» на передней грани постамента (+Z)
  const plaque = new THREE.Mesh(
    new THREE.BoxGeometry(0.26, 0.082, 0.018),
    [goldMat, goldMat, goldMat, goldMat, plaqueMat, goldMat]
  );
  plaque.position.set(0, 0.095, 0.362);
  plaque.rotation.x = -0.18;
  root.add(plaque);

  // Два изящных золотых штифта-подставки, держащих подкову
  for (const s of [-1, 1]) {
    const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.022, 0.13, 10), goldMat);
    pin.position.set(s * 0.12, 0.245, -0.01);
    pin.rotation.z = s * -0.16;
    root.add(pin);
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.032, 0.018, 12), goldMat);
    collar.position.set(s * 0.11, 0.202, -0.01);
    root.add(collar);
  }

  // 2. СКУЛЬПТУРНАЯ КОВАНАЯ ЗОЛОТАЯ ПОДКОВА (настоящий анатомический силуэт U с расширением внизу и шипами-пятками наверху!)
  const shoeGroup = new THREE.Group();
  shoeGroup.position.set(0, 0.56, 0.0);
  shoeGroup.rotation.x = -0.16; // благородный лёгкий наклон назад, как в витрине!
  root.add(shoeGroup);

  const nSeg = 32;
  const startAng = Math.PI * 0.80; // левая пятка (сверху-слева)
  const endAng = Math.PI * 2.20;   // правая пятка (сверху-справа), проходя через низ (3*PI/2)

  const outerPts = [];
  const innerPts = [];
  for (let i = 0; i <= nSeg; i++) {
    const t = i / nSeg;
    const ang = startAng + t * (endAng - startAng);
    // Утолщение в нижней части (у носка) и плавное сужение к пяткам
    const bottomWeight = Math.sin(t * Math.PI); // 0 на пятках, 1 в самом низу
    const rx = 0.295 + 0.018 * bottomWeight;
    const ry = 0.325;
    const bandW = 0.068 + 0.032 * bottomWeight;

    const ox = Math.cos(ang) * rx;
    const oy = Math.sin(ang) * ry;
    const ix = Math.cos(ang) * (rx - bandW);
    const iy = Math.sin(ang) * (ry - bandW * 1.04);
    outerPts.push([ox, oy]);
    innerPts.push([ix, iy]);
  }

  const shoeShape = new THREE.Shape();
  shoeShape.moveTo(outerPts[0][0], outerPts[0][1]);
  for (let i = 1; i < outerPts.length; i++) shoeShape.lineTo(outerPts[i][0], outerPts[i][1]);
  for (let i = innerPts.length - 1; i >= 0; i--) shoeShape.lineTo(innerPts[i][0], innerPts[i][1]);
  shoeShape.closePath();

  const shoeGeo = new THREE.ExtrudeGeometry(shoeShape, {
    depth: 0.058,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.015,
    bevelSegments: 3,
    curveSegments: 12,
  });
  shoeGeo.translate(0, 0, -0.029);
  // Нормализуем UV для ровной фактуры кованого золота
  {
    shoeGeo.computeBoundingBox();
    const bb = shoeGeo.boundingBox;
    const dx = Math.max(1e-4, bb.max.x - bb.min.x);
    const dy = Math.max(1e-4, bb.max.y - bb.min.y);
    const pos = shoeGeo.attributes.position;
    const uv = shoeGeo.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      uv.setXY(i, (pos.getX(i) - bb.min.x) / dx, (pos.getY(i) - bb.min.y) / dy);
    }
    uv.needsUpdate = true;
  }
  shoeGeo.computeVertexNormals();
  const shoeMesh = new THREE.Mesh(shoeGeo, goldMat);
  shoeGroup.add(shoeMesh);

  // Кованые утолщения-пятки (caulks) на обоих верхних концах подковы
  for (const endIdx of [0, nSeg]) {
    const ox = outerPts[endIdx][0], oy = outerPts[endIdx][1];
    const ix = innerPts[endIdx][0], iy = innerPts[endIdx][1];
    const cx = (ox + ix) * 0.5, cy = (oy + iy) * 0.5;
    const ang = Math.atan2(oy - iy, ox - ix);
    const caulk = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.042, 0.106), goldMat);
    caulk.position.set(cx, cy, 0);
    caulk.rotation.z = ang;
    shoeGroup.add(caulk);
  }

  // Кованый передний язычок-отворот (toe clip) в самом низу по центру подковы
  const toeClip = new THREE.Mesh(new THREE.ConeGeometry(0.044, 0.068, 4), goldMat);
  toeClip.position.set(0, -0.345, 0.028);
  toeClip.rotation.y = Math.PI / 4;
  toeClip.rotation.x = Math.PI;
  shoeGroup.add(toeClip);

  // 3. ГЛУБОКАЯ КОВАНАЯ КАНАВКА (FULLER GROOVE) И 8 КОВАНЫХ ГВОЗДЕЙ С ПИРАМИДАЛЬНЫМИ ШЛЯПКАМИ (по 4 с каждой стороны!)
  for (const side of [-1, 1]) {
    const tList = side === -1 ? [0.13, 0.22, 0.31, 0.40] : [0.60, 0.69, 0.78, 0.87];
    // Тёмная выемка-канавка вдоль ветви подковы (на лицевой стороне +Z)
    for (let k = 0; k < tList.length - 1; k++) {
      const tA = tList[k], tB = tList[k + 1];
      const aA = startAng + tA * (endAng - startAng);
      const aB = startAng + tB * (endAng - startAng);
      const rMid = 0.258 + 0.008 * Math.sin(((tA + tB) * 0.5) * Math.PI);
      const xA = Math.cos(aA) * rMid, yA = Math.sin(aA) * rMid;
      const xB = Math.cos(aB) * rMid, yB = Math.sin(aB) * rMid;
      const segLen = Math.hypot(xB - xA, yB - yA) + 0.014;
      const groove = new THREE.Mesh(new THREE.BoxGeometry(segLen, 0.018, 0.016), ironMat);
      groove.position.set((xA + xB) * 0.5, (yA + yB) * 0.5, 0.044);
      groove.rotation.z = Math.atan2(yB - yA, xB - xA);
      shoeGroup.add(groove);
    }

    // 4 кованых квадратных гвоздя на каждой ветви (выступают спереди и видны заклёпки сзади!)
    for (const t of tList) {
      const ang = startAng + t * (endAng - startAng);
      const rMid = 0.258 + 0.008 * Math.sin(t * Math.PI);
      const nx = Math.cos(ang) * rMid;
      const ny = Math.sin(ang) * rMid;

      const nailHead = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.022, 0.022, 4), ironMat);
      nailHead.rotation.x = Math.PI / 2;
      nailHead.rotation.y = Math.PI / 4;
      nailHead.position.set(nx, ny, 0.052);
      shoeGroup.add(nailHead);

      // Ответная маленькая шляпка-выход гвоздя с обратной стороны (-Z)
      const nailBack = new THREE.Mesh(new THREE.BoxGeometry(0.020, 0.020, 0.012), ironMat);
      nailBack.position.set(nx, ny, -0.044);
      nailBack.rotation.z = ang;
      shoeGroup.add(nailBack);
    }
  }

  // 4. ДЕКОРАТИВНЫЕ ЗОЛОТЫЕ КОЛОСКИ ПШЕНИЦЫ (фирменный символ «Золотой Жатвы»!)
  for (const s of [-1, 1]) {
    const earGroup = new THREE.Group();
    earGroup.position.set(s * 0.06, -0.285, -0.048);
    earGroup.rotation.z = s * -0.92;
    earGroup.rotation.y = s * 0.14;
    shoeGroup.add(earGroup);

    const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.009, 0.28, 6), wheatMat);
    stalk.position.y = 0.14;
    earGroup.add(stalk);

    for (let k = 0; k < 5; k++) {
      for (const gs of [-1, 1]) {
        const grain = new THREE.Mesh(new THREE.SphereGeometry(0.020, 7, 6), wheatMat);
        grain.scale.set(0.75, 1.55, 0.65);
        grain.position.set(gs * 0.016, 0.11 + k * 0.036, 0);
        grain.rotation.z = gs * -0.45;
        earGroup.add(grain);
      }
    }
  }

  // 5. ПРАЗДНИЧНЫЙ АЛЫЙ АТЛАСНЫЙ БАНТ С ЗОЛОТОЙ КАЙМОЙ И ИЗУМРУДНОЙ БРОШЬЮ В ОСНОВАНИИ ПОДКОВЫ
  const bowGroup = new THREE.Group();
  bowGroup.position.set(0, -0.275, 0.056);
  shoeGroup.add(bowGroup);

  // Центральный узел банта + изумрудный камень
  const knot = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.064, 0.048), ribbonMat);
  bowGroup.add(knot);
  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.026, 0), gemMat);
  gem.scale.set(1.0, 1.1, 0.6);
  gem.position.z = 0.026;
  bowGroup.add(gem);

  // Две объёмные петли банта (слева и справа)
  for (const s of [-1, 1]) {
    const loop = new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.022, 8, 16), ribbonMat);
    loop.scale.set(1.35, 0.82, 0.58);
    loop.position.set(s * 0.088, 0.014, -0.005);
    loop.rotation.z = s * 0.18;
    loop.rotation.y = s * -0.25;
    bowGroup.add(loop);

    // Свисающий хвостик ленты
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.145, 0.014), ribbonMat);
    tail.position.set(s * 0.054, -0.082, 0.008);
    tail.rotation.z = s * 0.36;
    tail.rotation.x = 0.14;
    bowGroup.add(tail);
  }

  return root;
}
  const grp = markTranslucentNoOutline(buildGoldenHorseshoe());
  grp.scale.setScalar(0.54);
  return grp;
}
function _create_brass_bell(makeMat, tex300) {
  const mat = tex300.createMatFactory(makeMat, 'art02');
/**
 * Статуэтка #2: «Медный колокольчик» — старинный литой валдайский медный колокольчик
 * с чеканным орнаментом, патиной, латунным язычком и алым бантом, подвешенный
 * в кованой бронзовой настольной звоннице-арке на музейном ореховом постаменте.
 */
function buildCopperBell() {
  const root = new THREE.Group();

  const goldMat = mat(0xffffff, 1);
  const walnutMat = mat(0xffffff, 2);
  const velvetMat = mat(0xffffff, 3);
  const copperBellMat = mat(0xffffff, 4, { doubleSide: true });
  const bronzeArchMat = mat(0xffffff, 5);
  const silkMat = mat(0xffffff, 6, { doubleSide: true });
  const plaqueMat = mat(0xffffff, 7);
  const darkInsideMat = mat(0x3a2010, 0, { doubleSide: true });
  const emeraldMat = mat(0x1f8e56, 0);

  // 1. ТОЧЁНЫЙ МУЗЕЙНЫЙ ПОСТАМЕНТ ИЗ ТЁМНОГО ОРЕХА
  const pedPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.41, 0.0),
    new THREE.Vector2(0.41, 0.042),
    new THREE.Vector2(0.372, 0.072),
    new THREE.Vector2(0.342, 0.110),
    new THREE.Vector2(0.356, 0.138),
    new THREE.Vector2(0.312, 0.166),
    new THREE.Vector2(0.292, 0.176),
    new THREE.Vector2(0.0, 0.176),
  ];
  const pedestal = new THREE.Mesh(new THREE.LatheGeometry(pedPts, 36), walnutMat);
  root.add(pedestal);

  const trimRing = new THREE.Mesh(new THREE.TorusGeometry(0.306, 0.013, 10, 36), goldMat);
  trimRing.rotation.x = Math.PI / 2;
  trimRing.position.y = 0.170;
  root.add(trimRing);

  const cushion = new THREE.Mesh(new THREE.CylinderGeometry(0.278, 0.288, 0.020, 32), velvetMat);
  cushion.position.y = 0.180;
  root.add(cushion);

  // Гравированная табличка «КОЛОКОЛ»
  const plaque = new THREE.Mesh(
    new THREE.BoxGeometry(0.29, 0.080, 0.016),
    [goldMat, goldMat, goldMat, goldMat, plaqueMat, goldMat]
  );
  plaque.position.set(0, 0.092, 0.352);
  plaque.rotation.x = -0.18;
  root.add(plaque);

  // 2. КОВАНАЯ БРОНЗОВАЯ ЗВОННИЦА-АРКА НА ПОДУШКЕ
  const stand = new THREE.Group();
  stand.position.set(0, 0.190, 0);
  root.add(stand);

  // Фигурная бронзовая пластина-основание под аркой с 4 золотыми заклёпками
  const basePlate = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.022, 0.16), bronzeArchMat);
  basePlate.position.y = 0.011;
  stand.add(basePlate);

  for (const sx of [-0.24, 0.24]) {
    for (const sz of [-0.056, 0.056]) {
      const rivet = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 8), goldMat);
      rivet.position.set(sx, 0.024, sz);
      stand.add(rivet);
    }
  }

  // Главная кованая дуга звонницы (утолщённый скульптурный профиль с рельефными муфтами!)
  const archCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.248, 0.020, 0),
    new THREE.Vector3(-0.278, 0.195, 0),
    new THREE.Vector3(-0.264, 0.440, 0),
    new THREE.Vector3(-0.178, 0.655, 0),
    new THREE.Vector3(0.0, 0.728, 0),
    new THREE.Vector3(0.178, 0.655, 0),
    new THREE.Vector3(0.264, 0.440, 0),
    new THREE.Vector3(0.278, 0.195, 0),
    new THREE.Vector3(0.248, 0.020, 0),
  ]);
  const archMesh = new THREE.Mesh(new THREE.TubeGeometry(archCurve, 44, 0.021, 12, false), bronzeArchMat);
  stand.add(archMesh);

  // Кованые золотые муфты, боковые S-завитки и упорные башмаки у основания арки
  for (const s of [-1, 1]) {
    const shoe = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.042, 0.045, 12), goldMat);
    shoe.position.set(s * 0.248, 0.036, 0);
    stand.add(shoe);

    for (const [mx, my, rot] of [[0.276, 0.22, 0.05], [0.256, 0.46, -0.26], [0.155, 0.668, -0.76]]) {
      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.025, 0.008, 8, 14), goldMat);
      collar.rotation.x = Math.PI / 2;
      collar.rotation.y = s * rot;
      collar.position.set(s * mx, my, 0);
      stand.add(collar);
    }

    // Боковой кованый завиток-волюта у подножия каждой стойки
    const scrollCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(s * 0.272, 0.165, 0),
      new THREE.Vector3(s * 0.312, 0.115, 0),
      new THREE.Vector3(s * 0.305, 0.042, 0),
      new THREE.Vector3(s * 0.256, 0.028, 0),
    ]);
    const scroll = new THREE.Mesh(new THREE.TubeGeometry(scrollCurve, 16, 0.011, 8, false), goldMat);
    stand.add(scroll);
  }

  // Навершие-корона на макушке арки (золотой шар + шпиль + 2 симметричных завитка)
  const apexBase = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.044, 0.026, 14), goldMat);
  apexBase.position.y = 0.746;
  stand.add(apexBase);

  const apexOrb = new THREE.Mesh(new THREE.SphereGeometry(0.030, 14, 12), goldMat);
  apexOrb.position.y = 0.784;
  stand.add(apexOrb);

  const apexGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.015, 0), emeraldMat);
  apexGem.position.set(0, 0.784, 0.028);
  stand.add(apexGem);

  const apexSpire = new THREE.Mesh(new THREE.ConeGeometry(0.014, 0.048, 8), goldMat);
  apexSpire.position.y = 0.832;
  stand.add(apexSpire);

  // Резное перекладное коромысло (ось подвеса колокольчика)
  const crossBar = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.45, 12), goldMat);
  crossBar.rotation.z = Math.PI / 2;
  crossBar.position.y = 0.620;
  stand.add(crossBar);

  // 3. ПОДВЕШЕННЫЙ ВАЛДАЙСКИЙ МЕДНЫЙ КОЛОКОЛЬЧИК (с живым наклоном 14°, будто звенит!)
  const bellPivot = new THREE.Group();
  bellPivot.position.set(0, 0.620, 0);
  bellPivot.rotation.z = -0.11; // лёгкий живой раскачивающийся наклон!
  stand.add(bellPivot);

  // Деревянное резное ярмо-коромысло прямо на оси подвеса
  const yoke = new THREE.Mesh(new THREE.BoxGeometry(0.165, 0.038, 0.052), walnutMat);
  yoke.position.y = 0.0;
  bellPivot.add(yoke);

  for (const sx of [-0.072, 0.072]) {
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.046, 0.058), goldMat);
    strap.position.set(sx, 0, 0);
    bellPivot.add(strap);
  }

  // Корона-ушко колокола (4 литых дужки под ярмом)
  const crownLoop = new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.010, 8, 16), goldMat);
  crownLoop.position.y = -0.046;
  bellPivot.add(crownLoop);
  const crownLoop2 = crownLoop.clone();
  crownLoop2.rotation.y = Math.PI / 2;
  bellPivot.add(crownLoop2);

  // Аутентичный классический профиль валдайского колокольчика (LatheGeometry: снизу вверх для правильных внешних нормалей!)
  const bellPts = [
    new THREE.Vector2(0.145, -0.318),
    new THREE.Vector2(0.166, -0.352),
    new THREE.Vector2(0.186, -0.348),
    new THREE.Vector2(0.182, -0.330),
    new THREE.Vector2(0.154, -0.290),
    new THREE.Vector2(0.118, -0.226),
    new THREE.Vector2(0.096, -0.155),
    new THREE.Vector2(0.085, -0.085),
    new THREE.Vector2(0.076, -0.036),
    new THREE.Vector2(0.055, -0.008),
    new THREE.Vector2(0.0, 0.0),
  ];
  const bellMesh = new THREE.Mesh(new THREE.LatheGeometry(bellPts, 36), copperBellMat);
  bellMesh.position.y = -0.068;
  bellPivot.add(bellMesh);

  // Внутренняя тёмная полость колокола (аккуратно внутри, без пересечения стенок)
  const innerCap = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.132, 0.24, 24, 1, true), darkInsideMat);
  innerCap.position.y = -0.275;
  bellPivot.add(innerCap);

  // Выпуклые полированные золотые ободки-пояски на плече и юбке колокола
  for (const [by, br, tr] of [[-0.125, 0.084, 0.009], [-0.305, 0.128, 0.009], [-0.395, 0.180, 0.011]]) {
    const rim = new THREE.Mesh(new THREE.TorusGeometry(br, tr, 8, 36), goldMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = by;
    bellPivot.add(rim);
  }

  // Язычок колокольчика (кованный стержень + массивный золотой ударный шар, чуть качнулся!)
  const clapperGroup = new THREE.Group();
  clapperGroup.position.set(0, -0.12, 0);
  clapperGroup.rotation.z = -0.06;
  bellPivot.add(clapperGroup);

  const clapperRod = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.011, 0.34, 10), goldMat);
  clapperRod.position.y = -0.17;
  clapperGroup.add(clapperRod);

  const clapperBall = new THREE.Mesh(new THREE.SphereGeometry(0.042, 16, 14), goldMat);
  clapperBall.position.y = -0.360;
  clapperGroup.add(clapperBall);

  const clapperTip = new THREE.Mesh(new THREE.ConeGeometry(0.015, 0.034, 10), goldMat);
  clapperTip.rotation.x = Math.PI;
  clapperTip.position.y = -0.408;
  clapperGroup.add(clapperTip);

  // 4. АЛЫЙ АТЛАСНЫЙ БАНТ С ЗОЛОТОЙ КАЙМОЙ НА КОРОНЕ КОЛОКОЛЬЧИКА (+Z)
  const bowGroup = new THREE.Group();
  bowGroup.position.set(0, -0.054, 0.044);
  bellPivot.add(bowGroup);

  const bowKnot = new THREE.Mesh(new THREE.SphereGeometry(0.024, 12, 10), silkMat);
  bowKnot.scale.set(1.15, 0.92, 0.85);
  bowGroup.add(bowKnot);

  for (const s of [-1, 1]) {
    const loop = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.014, 8, 18), silkMat);
    loop.scale.set(1.25, 0.72, 0.65);
    loop.position.set(s * 0.048, 0.008, -0.004);
    loop.rotation.z = s * 0.25;
    loop.rotation.y = s * -0.22;
    bowGroup.add(loop);

    // Струящийся хвостик ленты с золотой кисточкой
    const tailCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(s * 0.014, -0.010, 0.006),
      new THREE.Vector3(s * 0.042, -0.068, 0.028),
      new THREE.Vector3(s * 0.056, -0.132, 0.042),
    ]);
    const tail = new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 12, 0.011, 8, false), silkMat);
    bowGroup.add(tail);

    const tassel = new THREE.Mesh(new THREE.ConeGeometry(0.012, 0.026, 8), goldMat);
    tassel.position.set(s * 0.058, -0.144, 0.044);
    bowGroup.add(tassel);
  }

  return root;
}
  const grp = markTranslucentNoOutline(buildCopperBell());
  grp.scale.setScalar(0.52);
  return grp;
}
function _create_amber_ear(makeMat, tex300) {
  const mat = tex300.createMatFactory(makeMat, 'art03');
/**
 * Создаёт изящно изогнутый 3D-лист пшеницы вдоль кривой (лофтинг с центральной жилкой).
 */
function makeCurvedLeaf(curve, maxWidth = 0.068, segs = 14) {
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const pt = curve.getPoint(t);
    const tang = curve.getTangent(t).normalize();
    const up = new THREE.Vector3(0, 1, 0);
    let side = new THREE.Vector3().crossVectors(tang, up);
    if (side.lengthSq() < 1e-4) side = new THREE.Vector3(0, 0, 1);
    side.normalize();
    const norm = new THREE.Vector3().crossVectors(side, tang).normalize();

    // Профиль ширины листа: сужается к основанию и заостряется к кончику
    const w = maxWidth * Math.sin(Math.pow(t, 0.72) * Math.PI);
    const arch = w * 0.22; // лёгкий V-образный жёлоб по центру листа

    const left = pt.clone().addScaledVector(side, -w).addScaledVector(norm, arch);
    const mid = pt.clone();
    const right = pt.clone().addScaledVector(side, w).addScaledVector(norm, arch);

    positions.push(left.x, left.y, left.z, mid.x, mid.y, mid.z, right.x, right.y, right.z);
    uvs.push(0, t, 0.5, t, 1, t);
  }

  for (let i = 0; i < segs; i++) {
    const r0 = i * 3;
    const r1 = (i + 1) * 3;
    indices.push(r0, r1, r1 + 1, r0, r1 + 1, r0 + 1);
    indices.push(r0 + 1, r1 + 1, r1 + 2, r0 + 1, r1 + 2, r0 + 2);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Статуэтка #3: «Янтарный колос» (ювелирная миниатюра для Витрины коллекционера).
 * Ореховый постамент с бархатом и табличкой «ЯНТАРЬ», золотая резная чаша-держатель,
 * плавно изогнутый ювелирный стебель с двумя изогнутыми бронзово-золотыми листьями,
 * 24 гранёных зёрнышка светящегося балтийского янтаря в золотых оправах,
 * тонкие золотые усики (ости) и янтарные капли смолы у основания!
 */
function buildAmberEar() {
  const root = new THREE.Group();

  const goldMat = mat(0xffffff, 1);
  const walnutMat = mat(0xffffff, 2);
  const velvetMat = mat(0xffffff, 3);
  const amberMat = mat(0xffffff, 4);
  const amberDropMat = mat(0xffffff, 4, { opacity: 0.88 });
  const leafMat = mat(0xffffff, 5, { doubleSide: true });
  const plaqueMat = mat(0xffffff, 6);

  // 1. ТОЧЁНЫЙ МУЗЕЙНЫЙ ПОСТАМЕНТ ИЗ ТЁМНОГО ОРЕХА
  const pedPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.41, 0.0),
    new THREE.Vector2(0.41, 0.044),
    new THREE.Vector2(0.37, 0.074),
    new THREE.Vector2(0.34, 0.114),
    new THREE.Vector2(0.355, 0.144),
    new THREE.Vector2(0.31, 0.172),
    new THREE.Vector2(0.29, 0.182),
    new THREE.Vector2(0.0, 0.182),
  ];
  const pedestal = new THREE.Mesh(new THREE.LatheGeometry(pedPts, 36), walnutMat);
  root.add(pedestal);

  const trimRing = new THREE.Mesh(new THREE.TorusGeometry(0.305, 0.014, 10, 36), goldMat);
  trimRing.rotation.x = Math.PI / 2;
  trimRing.position.y = 0.176;
  root.add(trimRing);

  const cushion = new THREE.Mesh(new THREE.CylinderGeometry(0.275, 0.285, 0.022, 32), velvetMat);
  cushion.position.y = 0.186;
  root.add(cushion);

  // Гравированная латунная табличка «ЯНТАРЬ» на лицевой грани (+Z)
  const plaque = new THREE.Mesh(
    new THREE.BoxGeometry(0.26, 0.082, 0.018),
    [goldMat, goldMat, goldMat, goldMat, plaqueMat, goldMat]
  );
  plaque.position.set(0, 0.095, 0.352);
  plaque.rotation.x = -0.18;
  root.add(plaque);

  // 2. ЮВЕЛИРНАЯ ЗОЛОТАЯ ЧАША-ПОДСТАВКА (Арт-нуво розетка в центре бархата)
  const cupPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.145, 0.0),
    new THREE.Vector2(0.130, 0.024),
    new THREE.Vector2(0.072, 0.055),
    new THREE.Vector2(0.058, 0.095),
    new THREE.Vector2(0.085, 0.135),
    new THREE.Vector2(0.042, 0.145),
    new THREE.Vector2(0.0, 0.135),
  ];
  const cup = new THREE.Mesh(new THREE.LatheGeometry(cupPts, 24), goldMat);
  cup.position.y = 0.194;
  root.add(cup);

  // 3 янтарных кабошона-капли, украшающих золотое основание чаши
  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * Math.PI * 2;
    const drop = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 8), amberDropMat);
    drop.scale.set(1.0, 1.35, 0.85);
    drop.position.set(Math.sin(a) * 0.115, 0.228, Math.cos(a) * 0.115);
    drop.rotation.y = a;
    root.add(drop);
  }

  // 3. ПЛАВНО ИЗОГНУТЫЙ ЮВЕЛИРНЫЙ СТЕБЕЛЬ И ДВА ИЗЯЩНЫХ ЗОЛОТЫХ ЛИСТА
  const stemCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.0, 0.28, 0.0),
    new THREE.Vector3(-0.025, 0.48, 0.01),
    new THREE.Vector3(0.015, 0.72, 0.0),
    new THREE.Vector3(0.075, 0.96, -0.01),
  ]);
  const stemMesh = new THREE.Mesh(new THREE.TubeGeometry(stemCurve, 24, 0.020, 10, false), goldMat);
  root.add(stemMesh);

  // Узелок-колечко на стебле (как у настоящей соломины!)
  const nodeRing = new THREE.Mesh(new THREE.TorusGeometry(0.025, 0.008, 8, 16), goldMat);
  nodeRing.rotation.x = Math.PI / 2;
  nodeRing.position.set(-0.020, 0.44, 0.008);
  root.add(nodeRing);

  // Правый и левый изогнутые декоративные листья пшеницы
  const leafCurveR = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.018, 0.34, 0.005),
    new THREE.Vector3(0.11, 0.50, 0.045),
    new THREE.Vector3(0.24, 0.58, 0.055),
    new THREE.Vector3(0.32, 0.49, 0.035),
  ]);
  root.add(new THREE.Mesh(makeCurvedLeaf(leafCurveR, 0.064, 16), leafMat));

  const leafCurveL = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.016, 0.39, -0.005),
    new THREE.Vector3(-0.14, 0.57, -0.035),
    new THREE.Vector3(-0.26, 0.67, -0.020),
    new THREE.Vector3(-0.31, 0.58, 0.015),
  ]);
  root.add(new THREE.Mesh(makeCurvedLeaf(leafCurveL, 0.062, 16), leafMat));

  // 4. ПЫШНЫЙ ЯНТАРНЫЙ КОЛОС — 24 ОТДЕЛЬНЫХ ГРАНЁНЫХ ЯНТАРНЫХ ЗЕРНА В ЗОЛОТЫХ ОПРАВАХ (ПЛЕТЕНИЕ «ЁЛОЧКОЙ»)
  const rowCount = 8;
  for (let r = 0; r < rowCount; r++) {
    const t = 0.36 + (r / (rowCount - 1)) * 0.58; // вдоль верхней 60% стебля
    const pt = stemCurve.getPoint(t);
    const tang = stemCurve.getTangent(t).normalize();
    const tiltZ = -Math.atan2(tang.x, tang.y);
    const taper = 1.0 - Math.abs((r / (rowCount - 1)) - 0.38) * 0.42; // пышный центр, изящная макушка!

    // 3 янтарных зерна в каждом ярусе с чередующимся поворотом (настоящий объёмный колос со всех 360°!)
    const baseAngle = (r % 2) * (Math.PI / 3);
    for (let k = 0; k < 3; k++) {
      const ang = baseAngle + (k / 3) * Math.PI * 2;
      const gGroup = new THREE.Group();
      gGroup.position.copy(pt);
      gGroup.rotation.z = tiltZ;
      gGroup.rotation.y = ang;
      root.add(gGroup);

      // Золотая чашечка-оправа у основания каждого янтарного зерна
      const calyx = new THREE.Mesh(new THREE.ConeGeometry(0.032 * taper, 0.055 * taper, 6), goldMat);
      calyx.position.set(0.032 * taper, 0.005, 0);
      calyx.rotation.z = -0.62;
      gGroup.add(calyx);

      // Само сияющее гранёное янтарное зерно-капля
      const kernel = new THREE.Mesh(new THREE.OctahedronGeometry(0.044 * taper, 1), amberMat);
      kernel.scale.set(0.76, 1.52, 0.72);
      kernel.position.set(0.056 * taper, 0.044 * taper, 0);
      kernel.rotation.z = -0.46;
      gGroup.add(kernel);

      // Без торчащих остей — чистый ювелирный силуэт зёрен!
    }
  }

  // Верхушечное королевское янтарное зерно на самом кончике колоса!
  const tipPt = stemCurve.getPoint(1.0);
  const tipKernel = new THREE.Mesh(new THREE.OctahedronGeometry(0.042, 1), amberMat);
  tipKernel.scale.set(0.72, 1.65, 0.72);
  tipKernel.position.set(tipPt.x + 0.015, tipPt.y + 0.052, tipPt.z);
  tipKernel.rotation.z = -0.22;
  root.add(tipKernel);



  return root;
}
  const grp = markTranslucentNoOutline(buildAmberEar());
  grp.scale.setScalar(0.52);
  return grp;
}
function _create_mini_mill(makeMat, tex300) {
  const mat = tex300.createMatFactory(makeMat, 'art04');
/**
 * Статуэтка #4: «Шкатулка-мельница» — музыкально-ювелирная шкатулка из красного дерева
 * с заводным латунным ключиком, замочной скважиной и миниатюрной фахверковой мельницей
 * с медным куполом, балконом и резными парусиновыми крыльями.
 * +Z — лицевая сторона (табличка, замочек, дверь и крылья мельницы).
 */
function buildMiniMillBox() {
  const root = new THREE.Group();

  const goldMat = mat(0xffffff, 1);
  const walnutMat = mat(0xffffff, 2);
  const velvetMat = mat(0xffffff, 3);
  const mahoganyMat = mat(0xffffff, 4);
  const stoneMat = mat(0xffffff, 5, { rep: [2, 1] });
  const timberMat = mat(0xffffff, 6, { rep: [2, 1] });
  const copperMat = mat(0xffffff, 7, { rep: [2, 1] });
  const sailMat = mat(0xffffff, 8);
  const windowMat = mat(0xffffff, 9);
  const doorMat = mat(0xffffff, 10);
  const plaqueMat = mat(0xffffff, 11);
  const darkOakMat = mat(0x523018, 0);
  const darkKeyholeMat = mat(0x1c1410, 0);
  const sackMat = mat(0xd8c394, 0);
  const millstoneMat = mat(0x9a9488, 0);
  const rubyMat = mat(0xb81e2c, 0);

  // 1. ТОЧЁНЫЙ МУЗЕЙНЫЙ ПОСТАМЕНТ ИЗ ТЁМНОГО ОРЕХА
  const pedPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.42, 0.0),
    new THREE.Vector2(0.42, 0.042),
    new THREE.Vector2(0.382, 0.072),
    new THREE.Vector2(0.352, 0.110),
    new THREE.Vector2(0.366, 0.138),
    new THREE.Vector2(0.322, 0.166),
    new THREE.Vector2(0.302, 0.176),
    new THREE.Vector2(0.0, 0.176),
  ];
  const pedestal = new THREE.Mesh(new THREE.LatheGeometry(pedPts, 36), walnutMat);
  root.add(pedestal);

  const trimRing = new THREE.Mesh(new THREE.TorusGeometry(0.316, 0.013, 10, 36), goldMat);
  trimRing.rotation.x = Math.PI / 2;
  trimRing.position.y = 0.170;
  root.add(trimRing);

  const cushion = new THREE.Mesh(new THREE.CylinderGeometry(0.288, 0.298, 0.020, 32), velvetMat);
  cushion.position.y = 0.180;
  root.add(cushion);

  // Гравированная табличка «МЕЛЬНИЦА»
  const plaque = new THREE.Mesh(
    new THREE.BoxGeometry(0.30, 0.080, 0.016),
    [goldMat, goldMat, goldMat, goldMat, plaqueMat, goldMat]
  );
  plaque.position.set(0, 0.092, 0.362);
  plaque.rotation.x = -0.18;
  root.add(plaque);

  // 2. ВОСЬМИГРАННАЯ ЮВЕЛИРНАЯ ШКАТУЛКА ИЗ КРАСНОГО ДЕРЕВА НА 4 ЗОЛОТЫХ НОЖКАХ
  const boxGroup = new THREE.Group();
  boxGroup.position.set(0, 0.190, 0);
  root.add(boxGroup);

  // 4 точёных золотых ножки-шарика под углами шкатулки
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const foot = new THREE.Mesh(new THREE.SphereGeometry(0.026, 12, 10), goldMat);
    foot.scale.set(1.0, 0.78, 1.0);
    foot.position.set(Math.cos(a) * 0.215, 0.018, Math.sin(a) * 0.215);
    boxGroup.add(foot);
  }

  // Нижний золотой карниз шкатулки
  const boxBottomTrim = new THREE.Mesh(new THREE.CylinderGeometry(0.246, 0.254, 0.022, 8), goldMat);
  boxBottomTrim.rotation.y = Math.PI / 8;
  boxBottomTrim.position.y = 0.036;
  boxGroup.add(boxBottomTrim);

  // Корпус шкатулки из лакированного красного дерева с золотой инкрустацией
  const boxBody = new THREE.Mesh(new THREE.CylinderGeometry(0.236, 0.238, 0.125, 8), mahoganyMat);
  boxBody.rotation.y = Math.PI / 8;
  boxBody.position.y = 0.108;
  boxGroup.add(boxBody);

  // 8 вертикальных латунных угловых накладок на гранях шкатулки
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const corner = new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.010, 0.132, 6), goldMat);
    corner.position.set(Math.cos(a) * 0.238, 0.108, Math.sin(a) * 0.238);
    boxGroup.add(corner);
  }

  // Верхний золотой обод-застёжка крышки шкатулки (линия стыка крышки!)
  const lidSeam = new THREE.Mesh(new THREE.CylinderGeometry(0.248, 0.248, 0.022, 8), goldMat);
  lidSeam.rotation.y = Math.PI / 8;
  lidSeam.position.y = 0.178;
  boxGroup.add(lidSeam);

  // Крышка шкатулки (тёмное красное дерево)
  const boxLid = new THREE.Mesh(new THREE.CylinderGeometry(0.228, 0.244, 0.028, 8), mahoganyMat);
  boxLid.rotation.y = Math.PI / 8;
  boxLid.position.y = 0.200;
  boxGroup.add(boxLid);

  // Лицевая резная накладка замочной скважины + рубиновая кнопка-защёлка (+Z)
  const lockPlate = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.064, 0.014), goldMat);
  lockPlate.position.set(0, 0.118, 0.224);
  boxGroup.add(lockPlate);

  const keyholeTop = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.010, 10), darkKeyholeMat);
  keyholeTop.rotation.x = Math.PI / 2;
  keyholeTop.position.set(0, 0.124, 0.229);
  boxGroup.add(keyholeTop);

  const keyholeSlot = new THREE.Mesh(new THREE.BoxGeometry(0.009, 0.022, 0.010), darkKeyholeMat);
  keyholeSlot.position.set(0, 0.108, 0.229);
  boxGroup.add(keyholeSlot);

  const claspGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.013, 0), rubyMat);
  claspGem.position.set(0, 0.178, 0.236);
  boxGroup.add(claspGem);

  // Две латунные петли на задней грани шкатулки (-Z)
  for (const sx of [-0.052, 0.052]) {
    const hinge = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.036, 8), goldMat);
    hinge.rotation.z = Math.PI / 2;
    hinge.position.set(sx, 0.178, -0.232);
    boxGroup.add(hinge);
  }

  // ЗАВОДНОЙ МУЗЫКАЛЬНЫЙ КЛЮЧИК СПРАВА НА ШКАТУЛКЕ (+X)!
  const keyGroup = new THREE.Group();
  keyGroup.position.set(0.228, 0.110, 0);
  boxGroup.add(keyGroup);

  const keyCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.016, 12), goldMat);
  keyCollar.rotation.z = Math.PI / 2;
  keyCollar.position.x = 0.006;
  keyGroup.add(keyCollar);

  const keyShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.056, 10), goldMat);
  keyShaft.rotation.z = Math.PI / 2;
  keyShaft.position.x = 0.036;
  keyGroup.add(keyShaft);

  // Ажурная бабочка-ручка ключика (два золотых ушка + центральный шарик)
  for (const sy of [-1, 1]) {
    const bow = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.007, 8, 16), goldMat);
    bow.rotation.y = Math.PI / 2;
    bow.position.set(0.072, sy * 0.024, 0);
    keyGroup.add(bow);
  }
  const keyTip = new THREE.Mesh(new THREE.SphereGeometry(0.012, 10, 8), goldMat);
  keyTip.position.set(0.072, 0, 0);
  keyGroup.add(keyTip);

  // 3. МИНИАТЮРНАЯ БАШНЯ МЕЛЬНИЦЫ НА КРЫШКЕ ШКАТУЛКИ
  const millY = 0.214;

  // Нижний каменный цоколь башни (восьмигранный)
  const stoneBase = new THREE.Mesh(new THREE.CylinderGeometry(0.148, 0.176, 0.155, 8), stoneMat);
  stoneBase.rotation.y = Math.PI / 8;
  stoneBase.position.y = millY + 0.078;
  boxGroup.add(stoneBase);

  // Верхний фахверковый ярус башни
  const timberTower = new THREE.Mesh(new THREE.CylinderGeometry(0.116, 0.146, 0.235, 8), timberMat);
  timberTower.rotation.y = Math.PI / 8;
  timberTower.position.y = millY + 0.272;
  boxGroup.add(timberTower);

  // Деревянный круговой балкончик-галерея между каменным и фахверковым ярусами!
  const galleryDeck = new THREE.Mesh(new THREE.CylinderGeometry(0.188, 0.178, 0.018, 8), darkOakMat);
  galleryDeck.rotation.y = Math.PI / 8;
  galleryDeck.position.y = millY + 0.156;
  boxGroup.add(galleryDeck);

  const galleryRail = new THREE.Mesh(new THREE.TorusGeometry(0.176, 0.009, 8, 8), darkOakMat);
  galleryRail.rotation.x = Math.PI / 2;
  galleryRail.rotation.z = Math.PI / 8;
  galleryRail.position.y = millY + 0.205;
  boxGroup.add(galleryRail);

  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.009, 0.056, 6), darkOakMat);
    post.position.set(Math.cos(a) * 0.176, millY + 0.184, Math.sin(a) * 0.176);
    boxGroup.add(post);

    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.011, 8, 8), goldMat);
    knob.position.set(Math.cos(a) * 0.176, millY + 0.214, Math.sin(a) * 0.176);
    boxGroup.add(knob);
  }

  // Дубовая дверца с каменной аркой и ступенькой на лицевой стороне (+Z)
  const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(0.074, 0.112, 0.024), darkOakMat);
  doorFrame.position.set(0, millY + 0.058, 0.156);
  boxGroup.add(doorFrame);

  const doorPanel = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.098, 0.028), doorMat);
  doorPanel.position.set(0, millY + 0.054, 0.158);
  boxGroup.add(doorPanel);

  const doorStep = new THREE.Mesh(new THREE.BoxGeometry(0.090, 0.016, 0.036), millstoneMat);
  doorStep.position.set(0, millY + 0.008, 0.180);
  boxGroup.add(doorStep);

  // Два уютных светящихся окошка со ставнями по бокам башни (+X и -X) и одно сзади (-Z)
  const winAngles = [Math.PI / 2, -Math.PI / 2, Math.PI];
  for (const wa of winAngles) {
    const wg = new THREE.Group();
    wg.position.set(0, millY + 0.278, 0);
    wg.rotation.y = wa;
    const wFrame = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.074, 0.018), darkOakMat);
    wFrame.position.set(0, 0, 0.126);
    wg.add(wFrame);
    const wGlass = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.058, 0.022), windowMat);
    wGlass.position.set(0, 0, 0.128);
    wg.add(wGlass);
    const wSill = new THREE.Mesh(new THREE.BoxGeometry(0.080, 0.014, 0.028), goldMat);
    wSill.position.set(0, -0.038, 0.132);
    wg.add(wSill);
    boxGroup.add(wg);
  }

  // Мини-декор у входа на крышке шкатулки: мешочки с мукой и мини-жёрнов!
  const sack1 = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 8), sackMat);
  sack1.scale.set(0.95, 1.25, 0.85);
  sack1.position.set(-0.115, millY + 0.026, 0.142);
  boxGroup.add(sack1);

  const sack2 = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 8), sackMat);
  sack2.scale.set(1.0, 1.15, 0.85);
  sack2.position.set(-0.152, millY + 0.020, 0.110);
  boxGroup.add(sack2);

  const millstone = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.016, 16), millstoneMat);
  millstone.rotation.x = Math.PI / 2 - 0.22;
  millstone.rotation.z = -0.35;
  millstone.position.set(0.118, millY + 0.034, 0.145);
  boxGroup.add(millstone);

  // 4. МЕДНЫЙ ЧЕШУЙЧАТЫЙ КУПОЛ КРЫШИ + ЗОЛОТОЙ ШПИЛЬ-ФЛЮГЕР
  const capY = millY + 0.390;
  const capEave = new THREE.Mesh(new THREE.TorusGeometry(0.126, 0.012, 8, 24), goldMat);
  capEave.rotation.x = Math.PI / 2;
  capEave.position.y = capY;
  boxGroup.add(capEave);

  const capPts = [
    new THREE.Vector2(0.136, 0.0),
    new THREE.Vector2(0.132, 0.038),
    new THREE.Vector2(0.114, 0.088),
    new THREE.Vector2(0.076, 0.140),
    new THREE.Vector2(0.030, 0.175),
    new THREE.Vector2(0.0, 0.188),
  ];
  const capMesh = new THREE.Mesh(new THREE.LatheGeometry(capPts, 20), copperMat);
  capMesh.position.y = capY;
  boxGroup.add(capMesh);

  // Золотой шпиль с шаром на макушке купола
  const finialStem = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.012, 0.056, 8), goldMat);
  finialStem.position.y = capY + 0.208;
  boxGroup.add(finialStem);

  const finialOrb = new THREE.Mesh(new THREE.SphereGeometry(0.022, 12, 10), goldMat);
  finialOrb.position.y = capY + 0.242;
  boxGroup.add(finialOrb);

  const finialTip = new THREE.Mesh(new THREE.ConeGeometry(0.011, 0.036, 8), goldMat);
  finialTip.position.y = capY + 0.276;
  boxGroup.add(finialTip);

  // Деревянный хвостовой брус-противовес сзади купола (-Z)
  const tailPole = new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.013, 0.185, 8), darkOakMat);
  tailPole.rotation.x = 0.58;
  tailPole.position.set(0, capY - 0.018, -0.155);
  boxGroup.add(tailPole);

  // 5. РОСКОШНЫЕ 4 КРЫЛА МЕЛЬНИЦЫ НА БРОНЗОВОЙ СТУПИЦЕ (СПЕРЕДИ +Z!)
  const hubGroup = new THREE.Group();
  hubGroup.position.set(0, capY + 0.056, 0.142);
  // Живой диагональный поворот на 32°, чтобы крылья выглядели динамично!
  hubGroup.rotation.z = 0.56;
  boxGroup.add(hubGroup);

  // Передний фронтон-короб вала
  const axleHousing = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.032, 0.068, 12), darkOakMat);
  axleHousing.rotation.x = Math.PI / 2;
  axleHousing.position.z = -0.018;
  boxGroup.add(axleHousing);
  axleHousing.position.set(0, capY + 0.056, 0.118);

  // Золотая шестерня-ступица крыльев
  const hubGear = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.034, 0.028, 14), goldMat);
  hubGear.rotation.x = Math.PI / 2;
  hubGroup.add(hubGear);

  const hubCap = new THREE.Mesh(new THREE.SphereGeometry(0.020, 12, 10), goldMat);
  hubCap.position.z = 0.018;
  hubGroup.add(hubCap);

  // 4 скульптурных крыла с прочной дубовой рамой, перекладинами и льняной парусиной
  for (let i = 0; i < 4; i++) {
    const arm = new THREE.Group();
    arm.rotation.z = (i * Math.PI) / 2;

    // Главный дубовый брус (мачты крыла)
    const spar = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.255, 0.014), darkOakMat);
    spar.position.set(0, 0.142, 0.002);
    arm.add(spar);

    // Золотой наконечник на кончике каждого крыла
    const sparTip = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 8), goldMat);
    sparTip.position.set(0, 0.272, 0.002);
    arm.add(sparTip);

    // Льняной парус-решётка, смещённый в сторону вращения (+X относительно бруса)
    const sail = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.192, 0.009), sailMat);
    sail.position.set(0.042, 0.166, 0.004);
    sail.rotation.y = -0.18; // лёгкий аэродинамический угол атаки!
    arm.add(sail);

    // 4 поперечных ребра каркаса поверх паруса для чёткой читаемой фактуры
    for (const ry of [0.076, 0.136, 0.196, 0.256]) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.082, 0.011, 0.013), darkOakMat);
      bar.position.set(0.040, ry, 0.004);
      bar.rotation.y = -0.18;
      arm.add(bar);
    }

    hubGroup.add(arm);
  }

  return root;
}
  const grp = markTranslucentNoOutline(buildMiniMillBox());
  grp.scale.setScalar(0.52);
  return grp;
}
function _create_porcelain_rooster(makeMat, tex300) {
  const mat = tex300.createMatFactory(makeMat, 'art05');
/**
 * Создаёт изящное объёмное 3D-перо (лофтинг вдоль кривой с заострённым кончиком и
 * выраженным рельефным гребнем-стержнем по центру).
 */
function makeSculptedFeather(curve, maxW = 0.036, maxT = 0.011, segs = 20, leanZ = 0.0) {
  const ringN = 8;
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const pt = curve.getPoint(t);
    const tang = curve.getTangent(t).normalize();
    const refZ = new THREE.Vector3(0, leanZ, 1).normalize();
    let inPlane = new THREE.Vector3().crossVectors(refZ, tang);
    if (inPlane.lengthSq() < 1e-6) inPlane.set(1, 0, 0);
    inPlane.normalize();
    const outAxis = new THREE.Vector3().crossVectors(tang, inPlane).normalize();

    // Плавное расширение в средней трети и острый изящный кончик
    const envW = Math.max(0.03, Math.sin(Math.pow(t, 0.68) * Math.PI) * (1.0 - 0.18 * t));
    const envT = Math.max(0.04, Math.sin(Math.pow(t, 0.72) * Math.PI));
    const rw = maxW * envW;
    const rt = maxT * envT;

    for (let j = 0; j < ringN; j++) {
      const a = (j / ringN) * Math.PI * 2;
      // Ромбовидно-линзовидное сечение (острые края пера + выпуклый центральный стержень)
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      const ridge = 1.0 + 0.25 * Math.pow(Math.abs(sa), 2);
      const p = pt.clone()
        .addScaledVector(inPlane, ca * rw)
        .addScaledVector(outAxis, sa * rt * ridge);
      positions.push(p.x, p.y, p.z);
      uvs.push(j / ringN, 1.0 - t);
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
 * Создаёт стройное скульптурное тело/шею переменного овального сечения вдоль 3D-кривой.
 * Позволяет вылепить гордую стройную грудку, узкую талию и изящный S-изгиб шеи без «пузатости»!
 */
function makeLoftedTorso(curve, rxFn, rzFn, segs = 28, ringN = 18) {
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const pt = curve.getPoint(t);
    const tang = curve.getTangent(t).normalize();
    const zAxis = new THREE.Vector3(0, 0, 1);
    const inPlane = new THREE.Vector3().crossVectors(zAxis, tang).normalize();

    const rx = rxFn(t);
    const rz = rzFn(t);

    for (let j = 0; j < ringN; j++) {
      const a = (j / ringN) * Math.PI * 2;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      // Лёгкий киль на груди и спине — силуэт живой птицы, а не шарика
      const keel = ca > 0 ? (1.0 + 0.08 * ca) : 1.0;
      const p = pt.clone()
        .addScaledVector(inPlane, ca * rx * keel)
        .addScaledVector(zAxis, sa * rz);
      positions.push(p.x, p.y, p.z);
      uvs.push(j / ringN, t);
    }
  }

  for (let i = 0; i < segs; i++) {
    for (let j = 0; j < ringN; j++) {
      const jn = (j + 1) % ringN;
      const a = i * ringN + j;
      const b = (i + 1) * ringN + j;
      const c = (i + 1) * ringN + jn;
      const d = i * ringN + jn;
      indices.push(a, b, c, a, c, d);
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
 * Статуэтка #5: «Золотой петушок» — изящная, стройная, ювелирно детализированная
 * литая золотая скульптура (в духе сказочного Золотого петушка / кабинетной бронзы с позолотой).
 */
function buildGoldenRooster() {
  const root = new THREE.Group();

  const brightGoldMat = mat(0xffffff, 1);   // полированное золото (клюв, лапки, оправы, ободки)
  const walnutMat = mat(0xffffff, 2);       // тёмный орех (подиум)
  const velvetMat = mat(0xffffff, 3);       // багряный бархат (подушка)
  const bodyGoldMat = mat(0xffffff, 4);     // антикварное чеканное золото (корпус и шея)
  const wingGoldMat = mat(0xffffff, 5);     // резное рельефное золото-бронза (перья крыльев и гривы)
  const tailGoldMat = mat(0xffffff, 6, { doubleSide: true }); // золото-бронза с продольной чеканкой (хвост)
  const roseGoldMat = mat(0xffffff, 7);     // червонное золото / рубиново-медный оттенок (гребень, серёжки)
  const plaqueMat = mat(0xffffff, 8);       // гравированная латунная табличка «ПЕТУШОК»
  const darkBronzeMat = mat(0xffffff, 9);   // патинированная тёмная бронза (цоколь, акценты, шпоры)
  const rubyMat = mat(0xc81c2e, 0);         // рубиновые кабошоны и глаза-самоцветы
  const emeraldMat = mat(0x1f8e56, 0);      // изумрудные вставки на ожерелье и цоколе
  const eyeMat = mat(0x14151c, 0);
  const eyeGlintMat = mat(0xffffff, 0);

  // 1. ТОЧЁНЫЙ МУЗЕЙНЫЙ ПОСТАМЕНТ ИЗ ТЁМНОГО ОРЕХА (компактный, соразмерный изящной фигурке)
  const pedPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.39, 0.0),
    new THREE.Vector2(0.39, 0.040),
    new THREE.Vector2(0.355, 0.068),
    new THREE.Vector2(0.325, 0.106),
    new THREE.Vector2(0.340, 0.134),
    new THREE.Vector2(0.295, 0.160),
    new THREE.Vector2(0.275, 0.170),
    new THREE.Vector2(0.0, 0.170),
  ];
  const pedestal = new THREE.Mesh(new THREE.LatheGeometry(pedPts, 36), walnutMat);
  root.add(pedestal);

  const trimRing = new THREE.Mesh(new THREE.TorusGeometry(0.290, 0.013, 10, 36), brightGoldMat);
  trimRing.rotation.x = Math.PI / 2;
  trimRing.position.y = 0.164;
  root.add(trimRing);

  const cushion = new THREE.Mesh(new THREE.CylinderGeometry(0.262, 0.272, 0.020, 32), velvetMat);
  cushion.position.y = 0.174;
  root.add(cushion);

  // Гравированная латунная табличка «ПЕТУШОК» на лицевой стороне (+Z)
  const plaque = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.078, 0.016),
    [brightGoldMat, brightGoldMat, brightGoldMat, brightGoldMat, plaqueMat, brightGoldMat]
  );
  plaque.position.set(0, 0.088, 0.338);
  plaque.rotation.x = -0.18;
  root.add(plaque);

  // 2. СКУЛЬПТУРНЫЙ ЮВЕЛИРНЫЙ ЦОКОЛЬ-РОЗЕТКА ПОД ЛАПКАМИ
  const rooster = new THREE.Group();
  rooster.position.set(0.0, 0.184, 0.0);
  rooster.rotation.y = 0.12;
  root.add(rooster);

  const plinthPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.185, 0.0),
    new THREE.Vector2(0.185, 0.016),
    new THREE.Vector2(0.162, 0.032),
    new THREE.Vector2(0.170, 0.044),
    new THREE.Vector2(0.145, 0.056),
    new THREE.Vector2(0.0, 0.056),
  ];
  const plinth = new THREE.Mesh(new THREE.LatheGeometry(plinthPts, 28), darkBronzeMat);
  rooster.add(plinth);

  const plinthRim = new THREE.Mesh(new THREE.TorusGeometry(0.168, 0.008, 8, 28), brightGoldMat);
  plinthRim.rotation.x = Math.PI / 2;
  plinthRim.position.y = 0.044;
  rooster.add(plinthRim);

  // 8 золотых бусин-заклёпок и мини-кабошонов по периметру цоколя
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const gem = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.010, 0),
      i % 2 === 0 ? rubyMat : emeraldMat
    );
    gem.position.set(Math.cos(a) * 0.168, 0.025, Math.sin(a) * 0.168);
    rooster.add(gem);
  }

  // Декоративная мини-подставка — золотой литой венок/завиток у ног петушка
  for (const s of [-1, 1]) {
    const scrollCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.08, 0.060, s * 0.105),
      new THREE.Vector3(0.0, 0.072, s * 0.128),
      new THREE.Vector3(0.09, 0.062, s * 0.098),
    ]);
    const scroll = new THREE.Mesh(new THREE.TubeGeometry(scrollCurve, 12, 0.009, 8, false), brightGoldMat);
    rooster.add(scroll);
  }

  // 3. СТРОЙНЫЕ ДИНАМИЧНЫЕ ЛАПКИ (одна шагает вперёд, вторая опорная сзади!)
  const legSpecs = [
    // [sideZ, hipX, footX, shinTilt]
    [1, 0.012, 0.032, -0.06],   // правая лапка чуть вперёд
    [-1, -0.022, -0.026, 0.05], // левая опорная чуть назад
  ];
  for (const [s, hipX, footX, tilt] of legSpecs) {
    const zLeg = s * 0.052;
    // Оперённая стройная голень-«штанишки» (перевёрнутый конус с манжетой)
    const thigh = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.095, 12), wingGoldMat);
    thigh.rotation.x = Math.PI;
    thigh.scale.set(1.05, 1.0, 0.72);
    thigh.position.set(hipX, 0.245, zLeg);
    rooster.add(thigh);

    // Золотой манжетный ободок у колена
    const kneeRing = new THREE.Mesh(new THREE.TorusGeometry(0.016, 0.005, 6, 12), brightGoldMat);
    kneeRing.rotation.x = Math.PI / 2;
    kneeRing.position.set(hipX + (footX - hipX) * 0.25, 0.198, zLeg);
    rooster.add(kneeRing);

    // Тонкая, скульптурная цевка
    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.012, 0.142, 10), brightGoldMat);
    shin.position.set((hipX + footX) * 0.5, 0.128, zLeg);
    shin.rotation.z = tilt;
    rooster.add(shin);

    // Острая изогнутая бронзовая шпора
    const spur = new THREE.Mesh(new THREE.ConeGeometry(0.007, 0.036, 6), darkBronzeMat);
    spur.position.set(footX - 0.022, 0.112, zLeg);
    spur.rotation.z = 1.18;
    rooster.add(spur);

    // 3 передних пальца с коготками + задний палец
    for (const [ang, len] of [[-0.46, 0.058], [0.0, 0.072], [0.46, 0.058]]) {
      const toe = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.009, len, 8), brightGoldMat);
      toe.rotation.z = Math.PI / 2;
      toe.rotation.y = ang;
      const cx = footX + Math.cos(ang) * (len * 0.5);
      const cz = zLeg + Math.sin(ang) * (len * 0.5);
      toe.position.set(cx, 0.062, cz);
      rooster.add(toe);

      const claw = new THREE.Mesh(new THREE.ConeGeometry(0.006, 0.018, 6), darkBronzeMat);
      claw.rotation.z = -Math.PI / 2 - 0.35;
      claw.rotation.y = ang;
      claw.position.set(footX + Math.cos(ang) * (len + 0.006), 0.059, zLeg + Math.sin(ang) * (len + 0.006));
      rooster.add(claw);
    }
    const backToe = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.008, 0.040, 8), brightGoldMat);
    backToe.rotation.z = Math.PI / 2;
    backToe.position.set(footX - 0.022, 0.062, zLeg);
    rooster.add(backToe);
  }

  // 4. СТРОЙНОЕ, ГОРДОЕ, СКУЛЬПТУРНОЕ ТЕЛО + ИЗЯЩНАЯ S-ШЕЯ (единый лофтинг без «шарообразной пузатости»!)
  const spineCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.185, 0.395, 0), // узкое основание хвоста (высоко поднятый круп)
    new THREE.Vector3(-0.105, 0.325, 0), // подтянутая поясница
    new THREE.Vector3(-0.005, 0.305, 0), // центр корпуса
    new THREE.Vector3(0.095, 0.355, 0),  // гордо выгнутая грудка
    new THREE.Vector3(0.145, 0.465, 0),  // стройная нижняя шея
    new THREE.Vector3(0.132, 0.575, 0),  // изящный S-изгиб верхней шеи
    new THREE.Vector3(0.165, 0.655, 0),  // основание головы
  ]);

  // rx — профиль в плоскости XY (высота груди/спины), rz — СДЕРЖАННАЯ толщина сбоку (стройный силуэт!)
  const rxFn = (t) => {
    if (t < 0.14) return 0.028 + (t / 0.14) * 0.044;          // узкий хвост -> круп
    if (t < 0.50) return 0.072 + Math.sin(((t - 0.14) / 0.36) * Math.PI * 0.72) * 0.056; // стройный торс + гордая грудка (макс 0.128 вместо 0.185!)
    if (t < 0.85) return 0.115 - ((t - 0.50) / 0.35) * 0.066; // плавное сужение шеи до 0.049
    return 0.049 - ((t - 0.85) / 0.15) * 0.010;               // изящный переход к затылку
  };
  const rzFn = (t) => {
    if (t < 0.14) return 0.020 + (t / 0.14) * 0.032;
    if (t < 0.50) return 0.052 + Math.sin(((t - 0.14) / 0.36) * Math.PI * 0.72) * 0.040; // макс Z-радиус 0.092 (почти вдвое стройнее прежнего!)
    if (t < 0.85) return 0.082 - ((t - 0.50) / 0.35) * 0.046;
    return 0.036 - ((t - 0.85) / 0.15) * 0.006;
  };

  const torso = new THREE.Mesh(makeLoftedTorso(spineCurve, rxFn, rzFn, 32, 20), bodyGoldMat);
  rooster.add(torso);

  // Рельефный золотой киль-нагрудник с тонкой филигранной планкой по центру грудки
  const chestCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.055, 0.255, 0),
    new THREE.Vector3(0.148, 0.325, 0),
    new THREE.Vector3(0.185, 0.425, 0),
    new THREE.Vector3(0.178, 0.515, 0),
  ]);
  const chestCrest = new THREE.Mesh(new THREE.TubeGeometry(chestCurve, 14, 0.012, 8, false), brightGoldMat);
  rooster.add(chestCrest);

  // 5. ДВУХЪЯРУСНАЯ РЕЗНАЯ 3D-ГРИВА (HACKLE FEATHERS) ВОКРУГ ШЕИ + ЮВЕЛИРНОЕ ОЖЕРЕЛЬЕ!
  // Ювелирный ободок-ожерелье с рубинами и изумрудами
  const collarRing = new THREE.Mesh(new THREE.TorusGeometry(0.082, 0.010, 8, 28), brightGoldMat);
  collarRing.position.set(0.136, 0.468, 0);
  collarRing.rotation.x = Math.PI / 2;
  collarRing.rotation.y = 0.22;
  rooster.add(collarRing);

  const hackleCount = 14;
  for (let i = 0; i < hackleCount; i++) {
    const a = (i / hackleCount) * Math.PI * 2;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const hCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.138 + ca * 0.068, 0.490 - ca * 0.014, sa * 0.056),
      new THREE.Vector3(0.132 + ca * 0.088, 0.432 - ca * 0.016, sa * 0.072),
      new THREE.Vector3(0.116 + ca * 0.106, 0.376 - ca * 0.010, sa * 0.086),
    ]);
    const hFeather = new THREE.Mesh(
      makeSculptedFeather(hCurve, 0.020, 0.008, 10, sa * 0.55),
      i % 2 === 0 ? wingGoldMat : brightGoldMat
    );
    rooster.add(hFeather);

    if (i % 2 === 0) {
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.011, 0), i % 4 === 0 ? rubyMat : emeraldMat);
      gem.position.set(0.136 + ca * 0.084, 0.470 - ca * 0.018, sa * 0.080);
      rooster.add(gem);
    }
  }

  // 6. МНОГОСЛОЙНЫЕ СКУЛЬПТУРНЫЕ 3D-КРЫЛЬЯ (наплечник + 2 веера раздельных маховых перьев!)
  for (const s of [-1, 1]) {
    const zBase = s * 0.082;
    // Чеканный плечевой щиток крыла (верхние кроющие перья)
    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.082, 16, 12), wingGoldMat);
    shoulder.scale.set(1.22, 0.72, 0.34);
    shoulder.position.set(0.015, 0.358, zBase);
    shoulder.rotation.z = -0.24;
    shoulder.rotation.y = s * -0.18;
    rooster.add(shoulder);

    // Золотая окантовка плечевого щитка (декоративный рельефный валик)
    const wingBarCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.085, 0.345, zBase + s * 0.014),
      new THREE.Vector3(0.010, 0.320, zBase + s * 0.026),
      new THREE.Vector3(-0.075, 0.328, zBase + s * 0.018),
    ]);
    const wingBar = new THREE.Mesh(new THREE.TubeGeometry(wingBarCurve, 12, 0.009, 8, false), brightGoldMat);
    rooster.add(wingBar);

    // 5 раздельных резных маховых перьев (веер, идущий назад и чуть вниз)
    const flightSpecs = [
      // [yOff, backX, tipY, zOff, width]
      [0.036, -0.175, 0.365, 0.014, 0.024],
      [0.018, -0.190, 0.335, 0.020, 0.025],
      [0.000, -0.185, 0.305, 0.022, 0.024],
      [-0.018, -0.165, 0.278, 0.018, 0.022],
      [-0.034, -0.135, 0.258, 0.012, 0.020],
    ];
    for (let k = 0; k < flightSpecs.length; k++) {
      const [yo, bx, ty, zo, w] = flightSpecs[k];
      const fCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.020 - k * 0.012, 0.340 + yo, zBase + s * (zo * 0.6)),
        new THREE.Vector3(-0.075 - k * 0.008, 0.330 + yo * 0.7, zBase + s * zo),
        new THREE.Vector3(bx, ty, zBase + s * (zo * 0.45)),
      ]);
      const fMesh = new THREE.Mesh(
        makeSculptedFeather(fCurve, w, 0.008, 12, 0),
        k % 2 === 0 ? bodyGoldMat : darkBronzeMat
      );
      rooster.add(fMesh);
    }
  }

  // 7. ИЗЯЩНАЯ ГОРДАЯ ГОЛОВА, РЕЗНОЙ КОРОЛЕВСКИЙ ГРЕБЕНЬ И ДЕТАЛИ МОРДОЧКИ
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.064, 18, 14), bodyGoldMat);
  head.scale.set(1.16, 0.96, 0.80);
  head.position.set(0.172, 0.665, 0);
  rooster.add(head);

  // Рельефные золотые надбровные дуги, оправы глаз, глаза-бусинки и резные ушные щёчки
  for (const s of [-1, 1]) {
    const eyeRing = new THREE.Mesh(new THREE.TorusGeometry(0.016, 0.004, 6, 14), brightGoldMat);
    eyeRing.position.set(0.206, 0.680, s * 0.045);
    eyeRing.rotation.y = s * 0.25;
    rooster.add(eyeRing);

    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.013, 10, 10), eyeMat);
    eye.position.set(0.208, 0.680, s * 0.044);
    rooster.add(eye);

    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.0045, 6, 6), eyeGlintMat);
    glint.position.set(0.217, 0.685, s * 0.052);
    rooster.add(glint);

    // Ушной щиток (щёчка из червонного золота с золотой окантовкой)
    const earLobe = new THREE.Mesh(new THREE.SphereGeometry(0.014, 10, 8), brightGoldMat);
    earLobe.scale.set(1.1, 0.85, 0.45);
    earLobe.position.set(0.168, 0.648, s * 0.048);
    rooster.add(earLobe);
  }

  // Хищно-благородный изогнутый клюв (верхняя + нижняя створки + восковица)
  const upperBeakCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.232, 0.672, 0),
    new THREE.Vector3(0.278, 0.666, 0),
    new THREE.Vector3(0.312, 0.642, 0),
  ]);
  const upperBeak = new THREE.Mesh(
    makeLoftedTorso(
      upperBeakCurve,
      (t) => 0.022 * (1.0 - t * 0.88),
      (t) => 0.018 * (1.0 - t * 0.90),
      10,
      10
    ),
    brightGoldMat
  );
  rooster.add(upperBeak);

  const lowerBeak = new THREE.Mesh(new THREE.ConeGeometry(0.014, 0.056, 8), darkBronzeMat);
  lowerBeak.rotation.z = -Math.PI / 2 + 0.16;
  lowerBeak.position.set(0.264, 0.638, 0);
  rooster.add(lowerBeak);

  // РЕЗНОЙ КОРОЛЕВСКИЙ ЗУБЧАТЫЙ ГРЕБЕШОК (изящная тонкая корона из червонного золота, не шарики!)
  const combBase = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.016, 0.115, 10), roseGoldMat);
  combBase.rotation.z = Math.PI / 2 - 0.18;
  combBase.scale.set(1.0, 1.0, 0.55);
  combBase.position.set(0.168, 0.722, 0);
  rooster.add(combBase);

  const combTeeth = [
    // [x, y, h, r, rotZ]
    [0.218, 0.745, 0.054, 0.015, -0.42],
    [0.194, 0.768, 0.072, 0.017, -0.22],
    [0.166, 0.778, 0.080, 0.018, 0.02],
    [0.136, 0.768, 0.072, 0.017, 0.28],
    [0.108, 0.745, 0.060, 0.015, 0.54],
    [0.086, 0.720, 0.044, 0.013, 0.80],
  ];
  for (const [cx, cy, ch, cr, rz] of combTeeth) {
    const tooth = new THREE.Mesh(new THREE.ConeGeometry(cr, ch, 8), roseGoldMat);
    tooth.scale.set(1.0, 1.0, 0.48);
    tooth.position.set(cx, cy, 0);
    tooth.rotation.z = rz;
    rooster.add(tooth);
  }

  // Тонкие скульптурные серёжки-капли под клювом
  for (const s of [-1, 1]) {
    const wattle = new THREE.Mesh(new THREE.SphereGeometry(0.021, 10, 10), roseGoldMat);
    wattle.scale.set(0.75, 1.55, 0.45);
    wattle.position.set(0.224, 0.598, s * 0.020);
    wattle.rotation.z = 0.18;
    rooster.add(wattle);
  }

  // 8. РОСКОШНЫЙ ДВУХЪЯРУСНЫЙ ЦАРСКИЙ ХВОСТ (9 резных серповидных перьев + золотой пояс-оправа у основания!)
  // Чеканный пояс-розетка у основания хвоста
  const tailCollar = new THREE.Mesh(new THREE.TorusGeometry(0.048, 0.010, 8, 18), brightGoldMat);
  tailCollar.position.set(-0.165, 0.390, 0);
  tailCollar.rotation.y = Math.PI / 2;
  tailCollar.rotation.x = 0.55;
  rooster.add(tailCollar);

  // Верхний веер: 5 длинных величественных серповидных косиц
  const majorTailSpecs = [
    // [zSpread, midX, peakY, tipX, tipY, maxW, maxT, useBright]
    [0.0, -0.23, 0.80, -0.44, 0.44, 0.044, 0.012, false],
    [0.040, -0.22, 0.74, -0.41, 0.40, 0.038, 0.011, true],
    [-0.040, -0.22, 0.74, -0.41, 0.40, 0.038, 0.011, true],
    [0.076, -0.21, 0.66, -0.37, 0.35, 0.034, 0.010, false],
    [-0.076, -0.21, 0.66, -0.37, 0.35, 0.034, 0.010, false],
  ];
  for (const [zs, mx, py, tx, ty, pw, pt, bright] of majorTailSpecs) {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.155, 0.380, zs * 0.22),
      new THREE.Vector3(mx, py * 0.82, zs * 0.58),
      new THREE.Vector3(mx - 0.10, py, zs * 0.90),
      new THREE.Vector3(tx, ty, zs * 1.05),
    ]);
    const feather = new THREE.Mesh(
      makeSculptedFeather(curve, pw, pt, 22, 0),
      bright ? bodyGoldMat : tailGoldMat
    );
    rooster.add(feather);
  }

  // Нижний ярус: 4 коротких упругих кроющих пера хвоста для богатой многослойности
  const covertTailSpecs = [
    [0.028, 0.54, -0.32, 0.32, 0.028],
    [-0.028, 0.54, -0.32, 0.32, 0.028],
    [0.062, 0.48, -0.28, 0.27, 0.024],
    [-0.062, 0.48, -0.28, 0.27, 0.024],
  ];
  for (const [zs, py, tx, ty, pw] of covertTailSpecs) {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.145, 0.365, zs * 0.32),
      new THREE.Vector3(-0.22, py, zs * 0.75),
      new THREE.Vector3(tx, ty, zs * 1.00),
    ]);
    const feather = new THREE.Mesh(makeSculptedFeather(curve, pw, 0.009, 14, 0), darkBronzeMat);
    rooster.add(feather);
  }

  return root;
}
  const grp = markTranslucentNoOutline(buildGoldenRooster());
  grp.scale.setScalar(0.52);
  return grp;
}
function _create_grandpa_lantern(makeMat, tex300) {
  const mat = tex300.createMatFactory(makeMat, 'art06');
/**
 * Статуэтка #6: «Дедушкин фонарь» — старинный латунно-медный керосиновый фонарь
 * «летучая мышь» с дутым полупрозрачным стеклом, живым тёплым пламенем фитиля,
 * боковыми воздушными трубками, колёсиком регулятора, заливной крышечкой и
 * деревянной рукояткой на дужке.
 */
function buildGrandpaLantern() {
  const root = new THREE.Group();

  const goldMat = mat(0xffffff, 1);
  const walnutMat = mat(0xffffff, 2);
  const velvetMat = mat(0xffffff, 3);
  const brassMat = mat(0xffffff, 4);
  const copperMat = mat(0xffffff, 5);
  const ventMat = mat(0xffffff, 6);
  const burnerMat = mat(0xffffff, 7);
  const glassMat = mat(0xffffff, 8, { opacity: 0.34, doubleSide: true });
  const flameOuterMat = mat(0xffa428, 9, { opacity: 0.78 });
  const flameCoreMat = mat(0xfffbe0, 0);
  const plaqueMat = mat(0xffffff, 10);
  const darkIronMat = mat(0x3a2a1e, 0);
  const wickMat = mat(0xd8c6a0, 0);

  // 1. ТОЧЁНЫЙ МУЗЕЙНЫЙ ПОСТАМЕНТ ИЗ ТЁМНОГО ОРЕХА
  const pedPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.41, 0.0),
    new THREE.Vector2(0.41, 0.042),
    new THREE.Vector2(0.372, 0.072),
    new THREE.Vector2(0.342, 0.110),
    new THREE.Vector2(0.356, 0.138),
    new THREE.Vector2(0.312, 0.166),
    new THREE.Vector2(0.292, 0.176),
    new THREE.Vector2(0.0, 0.176),
  ];
  const pedestal = new THREE.Mesh(new THREE.LatheGeometry(pedPts, 36), walnutMat);
  root.add(pedestal);

  const trimRing = new THREE.Mesh(new THREE.TorusGeometry(0.306, 0.013, 10, 36), goldMat);
  trimRing.rotation.x = Math.PI / 2;
  trimRing.position.y = 0.170;
  root.add(trimRing);

  const cushion = new THREE.Mesh(new THREE.CylinderGeometry(0.278, 0.288, 0.020, 32), velvetMat);
  cushion.position.y = 0.180;
  root.add(cushion);

  // Гравированная табличка «ФОНАРЬ»
  const plaque = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.080, 0.016),
    [goldMat, goldMat, goldMat, goldMat, plaqueMat, goldMat]
  );
  plaque.position.set(0, 0.092, 0.352);
  plaque.rotation.x = -0.18;
  root.add(plaque);

  // 2. ДЕДУШКИН КЕРОСИНОВЫЙ ФОНАРЬ НА ПОДУШКЕ
  const lantern = new THREE.Group();
  lantern.position.set(0, 0.190, 0);
  lantern.rotation.y = 0.10; // лёгкий живой разворот
  root.add(lantern);

  // Нижний керосиновый бачок (точёный многоступенчатый профиль)
  const tankPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.205, 0.0),
    new THREE.Vector2(0.212, 0.018),
    new THREE.Vector2(0.196, 0.036),
    new THREE.Vector2(0.208, 0.072),
    new THREE.Vector2(0.194, 0.118),
    new THREE.Vector2(0.155, 0.156),
    new THREE.Vector2(0.120, 0.172),
    new THREE.Vector2(0.0, 0.172),
  ];
  const tank = new THREE.Mesh(new THREE.LatheGeometry(tankPts, 32), copperMat);
  lantern.add(tank);

  // Латунные ободки-обручи на бачке
  for (const [ry, rr, tr] of [[0.022, 0.208, 0.010], [0.118, 0.194, 0.010], [0.170, 0.122, 0.011]]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(rr, tr, 8, 32), brassMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = ry;
    lantern.add(ring);
  }

  // Фамильный латунный медальон на лицевой стороне бачка (+Z)
  const medallion = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.042, 0.014, 16), goldMat);
  medallion.rotation.x = Math.PI / 2 - 0.12;
  medallion.position.set(0, 0.088, 0.202);
  lantern.add(medallion);

  const medCenter = new THREE.Mesh(new THREE.SphereGeometry(0.016, 10, 8), brassMat);
  medCenter.scale.set(1.0, 1.0, 0.55);
  medCenter.position.set(0, 0.088, 0.210);
  lantern.add(medCenter);

  // Резная заливная пробка для керосина слева-спереди на плече бачка!
  const capGroup = new THREE.Group();
  capGroup.position.set(-0.125, 0.148, 0.095);
  capGroup.rotation.z = 0.42;
  capGroup.rotation.x = 0.28;
  const capNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.026, 14), brassMat);
  capGroup.add(capNeck);
  const capTop = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.014, 14), goldMat);
  capTop.position.y = 0.018;
  capGroup.add(capTop);
  lantern.add(capGroup);

  // Колёсико-регулятор высоты фитиля справа-спереди (+X/+Z)!
  const knobGroup = new THREE.Group();
  knobGroup.position.set(0.115, 0.195, 0.092);
  knobGroup.rotation.y = -0.68;
  const knobShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.082, 10), brassMat);
  knobShaft.rotation.z = Math.PI / 2;
  knobShaft.position.x = 0.030;
  knobGroup.add(knobShaft);
  const knobWheel = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.012, 16), goldMat);
  knobWheel.rotation.z = Math.PI / 2;
  knobWheel.position.x = 0.072;
  knobGroup.add(knobWheel);
  const knobHub = new THREE.Mesh(new THREE.SphereGeometry(0.011, 8, 8), darkIronMat);
  knobHub.position.x = 0.080;
  knobGroup.add(knobHub);
  lantern.add(knobGroup);

  // 3. ПЕРФОРИРОВАННАЯ ЛАТУННАЯ ГОРЕЛКА, ФИТИЛЬ И ЖИВОЕ ТЁПЛОЕ ПЛАМЯ
  const burnerPts = [
    new THREE.Vector2(0.124, 0.0),
    new THREE.Vector2(0.118, 0.036),
    new THREE.Vector2(0.104, 0.064),
    new THREE.Vector2(0.068, 0.082),
    new THREE.Vector2(0.0, 0.082),
  ];
  const burner = new THREE.Mesh(new THREE.LatheGeometry(burnerPts, 24), burnerMat);
  burner.position.y = 0.172;
  lantern.add(burner);

  // Кольцо-держатель стекла
  const glassSeat = new THREE.Mesh(new THREE.TorusGeometry(0.112, 0.011, 8, 28), goldMat);
  glassSeat.rotation.x = Math.PI / 2;
  glassSeat.position.y = 0.236;
  lantern.add(glassSeat);

  // Плоский хлопковый фитиль и оправа горелки
  const wickHolder = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.028, 0.022), brassMat);
  wickHolder.position.y = 0.258;
  lantern.add(wickHolder);

  const wick = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.022, 0.012), wickMat);
  wick.position.y = 0.278;
  lantern.add(wick);

  // Скульптурное двухслойное пламя (яркое белое ядро + янтарно-золотая оболочка)
  const flameCore = new THREE.Mesh(new THREE.SphereGeometry(0.024, 12, 10), flameCoreMat);
  flameCore.scale.set(0.85, 1.85, 0.65);
  flameCore.position.y = 0.326;
  lantern.add(flameCore);

  const flamePts = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.034, 0.026),
    new THREE.Vector2(0.042, 0.064),
    new THREE.Vector2(0.032, 0.112),
    new THREE.Vector2(0.015, 0.150),
    new THREE.Vector2(0.0, 0.174),
  ];
  const flameOuter = new THREE.Mesh(new THREE.LatheGeometry(flamePts, 16), flameOuterMat);
  flameOuter.scale.set(1.0, 1.0, 0.82);
  flameOuter.position.y = 0.276;
  lantern.add(flameOuter);

  // 4. ДУТОЕ ПОЛУПРОЗРАЧНОЕ СТЕКЛО ФОНАРЯ («ПУЗАТОЕ» HURRICANE GLOBE)
  const glassPts = [
    new THREE.Vector2(0.106, 0.0),
    new THREE.Vector2(0.132, 0.045),
    new THREE.Vector2(0.152, 0.115),
    new THREE.Vector2(0.154, 0.180),
    new THREE.Vector2(0.136, 0.245),
    new THREE.Vector2(0.104, 0.295),
    new THREE.Vector2(0.092, 0.325),
  ];
  const glassGlobe = new THREE.Mesh(new THREE.LatheGeometry(glassPts, 28), glassMat);
  glassGlobe.position.y = 0.236;
  lantern.add(glassGlobe);

  // 5. ФИРМЕННЫЕ БОКОВЫЕ ВОЗДУШНЫЕ ТРУБКИ («ЛЕТУЧАЯ МЫШЬ») + ЗАЩИТНАЯ РЕШЁТКА СТЕКЛА
  for (const s of [-1, 1]) {
    const tubeCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(s * 0.188, 0.118, 0),
      new THREE.Vector3(s * 0.236, 0.210, 0),
      new THREE.Vector3(s * 0.238, 0.390, 0),
      new THREE.Vector3(s * 0.214, 0.545, 0),
      new THREE.Vector3(s * 0.136, 0.618, 0),
      new THREE.Vector3(s * 0.078, 0.635, 0),
    ]);
    const sideTube = new THREE.Mesh(new THREE.TubeGeometry(tubeCurve, 26, 0.018, 12, false), brassMat);
    lantern.add(sideTube);

    // Кованые муфты-колечки на боковых трубках
    for (const [mx, my] of [[0.236, 0.236], [0.236, 0.420], [0.200, 0.562]]) {
      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.006, 6, 12), goldMat);
      collar.rotation.x = Math.PI / 2;
      collar.position.set(s * mx, my, 0);
      lantern.add(collar);
    }
  }

  // Среднее защитное латунное кольцо вокруг стекла + 4 диагональные дужки-защиты
  const midGuardRing = new THREE.Mesh(new THREE.TorusGeometry(0.168, 0.008, 8, 28), brassMat);
  midGuardRing.rotation.x = Math.PI / 2;
  midGuardRing.position.y = 0.395;
  lantern.add(midGuardRing);

  for (const ang of [Math.PI / 4, (3 * Math.PI) / 4, -(Math.PI / 4), -(3 * Math.PI) / 4]) {
    const ca = Math.cos(ang);
    const sa = Math.sin(ang);
    const ribCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(ca * 0.120, 0.238, sa * 0.120),
      new THREE.Vector3(ca * 0.166, 0.340, sa * 0.166),
      new THREE.Vector3(ca * 0.166, 0.445, sa * 0.166),
      new THREE.Vector3(ca * 0.112, 0.556, sa * 0.112),
    ]);
    const rib = new THREE.Mesh(new THREE.TubeGeometry(ribCurve, 16, 0.008, 8, false), brassMat);
    lantern.add(rib);
  }

  // 6. ВЕНТИЛЯЦИОННЫЙ МЕДНЫЙ КУПОЛ, ТЕПЛОВОЙ КОЗЫРЁК И РУЧКА-ДУЖКА С ДЕРЕВЯННОЙ РУКОЯТКОЙ
  const topCrown = new THREE.Mesh(new THREE.TorusGeometry(0.106, 0.012, 8, 28), goldMat);
  topCrown.rotation.x = Math.PI / 2;
  topCrown.position.y = 0.558;
  lantern.add(topCrown);

  // Перфорированный цилиндр-вытяжка
  const ventChimney = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.106, 0.095, 24), ventMat);
  ventChimney.position.y = 0.606;
  lantern.add(ventChimney);

  // Широкий медный зонтик-отражатель от дождя (козырёк)
  const hoodPts = [
    new THREE.Vector2(0.162, 0.0),
    new THREE.Vector2(0.148, 0.018),
    new THREE.Vector2(0.108, 0.048),
    new THREE.Vector2(0.072, 0.088),
    new THREE.Vector2(0.040, 0.118),
    new THREE.Vector2(0.0, 0.128),
  ];
  const hood = new THREE.Mesh(new THREE.LatheGeometry(hoodPts, 28), copperMat);
  hood.position.y = 0.638;
  lantern.add(hood);

  const hoodRim = new THREE.Mesh(new THREE.TorusGeometry(0.160, 0.009, 8, 28), goldMat);
  hoodRim.rotation.x = Math.PI / 2;
  hoodRim.position.y = 0.640;
  lantern.add(hoodRim);

  // Верхнее подвесное кольцо на макушке
  const topRing = new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.009, 8, 18), goldMat);
  topRing.position.y = 0.785;
  lantern.add(topRing);

  // Большая изящная ручка-дужка для переноски с точёной ореховой рукояткой сверху!
  const bailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.228, 0.455, 0),
    new THREE.Vector3(-0.268, 0.620, 0),
    new THREE.Vector3(-0.185, 0.805, 0),
    new THREE.Vector3(0.0, 0.865, 0),
    new THREE.Vector3(0.185, 0.805, 0),
    new THREE.Vector3(0.268, 0.620, 0),
    new THREE.Vector3(0.228, 0.455, 0),
  ]);
  const bail = new THREE.Mesh(new THREE.TubeGeometry(bailCurve, 32, 0.011, 10, false), goldMat);
  lantern.add(bail);

  // Точёная деревянная рукоятка на вершине дужки (с двумя латунными колпачками)
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.135, 14), walnutMat);
  grip.rotation.z = Math.PI / 2;
  grip.position.set(0, 0.864, 0);
  lantern.add(grip);

  for (const sx of [-0.070, 0.070]) {
    const gripCap = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.024, 0.018, 12), brassMat);
    gripCap.rotation.z = Math.PI / 2;
    gripCap.position.set(sx, 0.864, 0);
    lantern.add(gripCap);
  }

  return root;
}
  const grp = markTranslucentNoOutline(buildGrandpaLantern());
  grp.scale.setScalar(0.52);
  return grp;
}
function _create_toy_tractor(makeMat, tex300) {
  const mat = tex300.createMatFactory(makeMat, 'art07');
/**
 * Статуэтка #7: «Моделька трактора» (коллекционная музейная миниатюра для Витрины).
 * Единая серия с Золотой подковой: точёный постамент из тёмного ореха, бордовый бархат,
 * латунная табличка «ТРАКТОР» + детализированный винтажный трактор с остеклённой кабиной,
 * рулём, сиденьем, выхлопной трубой с заслонкой, фарами, решёткой радиатора и зубастыми колёсами!
 * Ось +X — вперёд (нос трактора), +Y — вверх, +Z — правый борт (лицевая сторона постамента с табличкой).
 */
function buildToyTractor() {
  const root = new THREE.Group();

  const goldMat = mat(0xffffff, 1);
  const walnutMat = mat(0xffffff, 2);
  const velvetMat = mat(0xffffff, 3);
  const redHoodMat = mat(0xffffff, 4);
  const grilleMat = mat(0xffffff, 5);
  const tireMat = mat(0xffffff, 6);
  const rimYellowMat = mat(0xffffff, 7);
  const creamRoofMat = mat(0xffffff, 8);
  const ironMat = mat(0xffffff, 9);
  const glassMat = mat(0xffffff, 10, { opacity: 0.48, doubleSide: true });
  const plaqueMat = mat(0xffffff, 11);
  const lampMat = mat(0xffffff, 12);

  const redPlainMat = mat(0xd43024, 4); // чистая красная эмаль с фактурой для крыльев
  const chromeMat = mat(0xe4e8ee, 9);
  const seatLeatherMat = mat(0x523422, 2);
  const beaconMat = mat(0xffaa18, 1);
  const tailLightMat = mat(0xe02820, 0);

  // 1. ОВАЛЬНЫЙ ТОЧЁНЫЙ МУЗЕЙНЫЙ ПОСТАМЕНТ ИЗ ТЁМНОГО ОРЕХА (единый стиль с подковой!)
  const pedPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.46, 0.0),
    new THREE.Vector2(0.46, 0.042),
    new THREE.Vector2(0.42, 0.072),
    new THREE.Vector2(0.39, 0.112),
    new THREE.Vector2(0.405, 0.140),
    new THREE.Vector2(0.36, 0.170),
    new THREE.Vector2(0.34, 0.180),
    new THREE.Vector2(0.0, 0.180),
  ];
  const pedGroup = new THREE.Group();
  pedGroup.scale.set(1.28, 1.0, 0.96); // вытянутый овал под колёсную базу трактора
  root.add(pedGroup);

  const pedestal = new THREE.Mesh(new THREE.LatheGeometry(pedPts, 36), walnutMat);
  pedGroup.add(pedestal);

  const trimRing = new THREE.Mesh(new THREE.TorusGeometry(0.355, 0.013, 10, 36), goldMat);
  trimRing.rotation.x = Math.PI / 2;
  trimRing.position.y = 0.174;
  pedGroup.add(trimRing);

  const cushion = new THREE.Mesh(new THREE.CylinderGeometry(0.325, 0.335, 0.022, 32), velvetMat);
  cushion.position.y = 0.184;
  pedGroup.add(cushion);

  // Гравированная латунная табличка «ТРАКТОР» на лицевой грани постамента (+Z)
  const plaque = new THREE.Mesh(
    new THREE.BoxGeometry(0.30, 0.082, 0.018),
    [goldMat, goldMat, goldMat, goldMat, plaqueMat, goldMat]
  );
  plaque.position.set(0, 0.094, 0.392);
  plaque.rotation.x = -0.18;
  root.add(plaque);

  // 2. КОЛЛЕКЦИОННЫЙ ТРАКТОР НА ПОДУШЕЧКЕ ПОСТАМЕНТА (yBase = 0.195)
  const tr = new THREE.Group();
  tr.position.set(0.0, 0.195, 0.0);
  tr.rotation.y = 0.08; // лёгкий живой разворот на постаменте!
  root.add(tr);

  // Хелпер тракторного колеса (глубокая «ёлочка» + жёлтый штампованный диск + колпак со ступицей)
  function buildTractorWheel(outerR, tubeR, widthScale, isRear) {
    const wg = new THREE.Group();
    const majorR = outerR - tubeR;
    const tire = new THREE.Mesh(new THREE.TorusGeometry(majorR, tubeR, 14, 28), tireMat);
    tire.scale.set(1.0, 1.0, widthScale);
    wg.add(tire);

    // Реальные 3D-зубцы грунтозацепов по окружности шины (для живого силуэта с чёрной обводкой!)
    const lugCount = isRear ? 16 : 12;
    const lugW = tubeR * widthScale * 1.35;
    for (let k = 0; k < lugCount; k++) {
      const a = (k / lugCount) * Math.PI * 2;
      const lug = new THREE.Mesh(
        new THREE.BoxGeometry(isRear ? 0.024 : 0.016, isRear ? 0.026 : 0.016, lugW),
        ironMat
      );
      lug.position.set(Math.cos(a) * (outerR - 0.004), Math.sin(a) * (outerR - 0.004), 0);
      lug.rotation.z = a;
      wg.add(lug);
    }

    // Жёлтый штампованный диск
    const rimR = majorR - tubeR * 0.55;
    const rimW = tubeR * widthScale * 1.18;
    const rimCyl = new THREE.Mesh(new THREE.CylinderGeometry(rimR, rimR, rimW, 20), rimYellowMat);
    rimCyl.rotation.x = Math.PI / 2;
    wg.add(rimCyl);

    // Выступающий красный колпак ступицы на внешней стороне
    const hubCap = new THREE.Mesh(new THREE.CylinderGeometry(rimR * 0.34, rimR * 0.42, rimW + 0.030, 14), redPlainMat);
    hubCap.rotation.x = Math.PI / 2;
    wg.add(hubCap);

    return wg;
  }

  // Задние огромные тракторные колёса (r = 0.21) и передние управляемые (r = 0.125)
  const rearR = 0.205;
  const frontR = 0.122;
  for (const s of [-1, 1]) {
    const rw = buildTractorWheel(rearR, 0.068, 1.25, true);
    rw.position.set(-0.20, rearR, s * 0.215);
    tr.add(rw);

    const fw = buildTractorWheel(frontR, 0.044, 1.05, false);
    fw.position.set(0.27, frontR, s * 0.185);
    tr.add(fw);
  }

  // Чугунное шасси, передний и задний мосты + подножка
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.095, 0.19), ironMat);
  chassis.position.set(0.03, 0.175, 0);
  tr.add(chassis);

  const frontAxle = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.36, 10), ironMat);
  frontAxle.rotation.x = Math.PI / 2;
  frontAxle.position.set(0.27, frontR, 0);
  tr.add(frontAxle);

  const rearAxle = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.40, 12), ironMat);
  rearAxle.rotation.x = Math.PI / 2;
  rearAxle.position.set(-0.20, rearR, 0);
  tr.add(rearAxle);

  // Передний чугунный бампер-противовес с буксировочным ушком
  const bumper = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.088, 0.24), ironMat);
  bumper.position.set(0.39, 0.19, 0);
  tr.add(bumper);

  // Задняя сцепка-фаркоп (drawbar)
  const hitch = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.032, 0.09), ironMat);
  hitch.position.set(-0.37, 0.17, 0);
  tr.add(hitch);
  const hitchPin = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.065, 8), goldMat);
  hitchPin.position.set(-0.40, 0.19, 0);
  tr.add(hitchPin);

  // 3. СКУЛЬПТУРНЫЙ КРАСНЫЙ КАПОТ С ЖЁЛТОЙ ПОЛОСОЙ, ЖАБРАМИ И ХРОМИРОВАННОЙ РЕШЁТКОЙ РАДИАТОРА
  // Главный корпус капота
  const hoodBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.39, 0.185, 0.22),
    [grilleMat, redPlainMat, redPlainMat, ironMat, redHoodMat, redHoodMat]
  );
  hoodBody.position.set(0.165, 0.305, 0);
  tr.add(hoodBody);

  // Скруглённая верхняя крышка капота (симметричный свод вдоль X!)
  const hoodCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.110, 0.110, 0.392, 18), redPlainMat);
  hoodCrown.rotation.z = Math.PI / 2;
  hoodCrown.scale.set(0.38, 1.0, 0.99); // сплющиваем по вертикали (локальный X после rotation.z = PI/2!)
  hoodCrown.position.set(0.165, 0.396, 0);
  tr.add(hoodCrown);

  // Латунная крышка радиатора на самом носу капота
  const radCap = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.024, 0.026, 10), goldMat);
  radCap.position.set(0.325, 0.448, 0);
  tr.add(radCap);

  // Две круглые винтажные фары на хромированных кронштейнах по бокам носа
  for (const s of [-1, 1]) {
    const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.010, 0.08, 8), chromeMat);
    stalk.rotation.x = Math.PI / 2;
    stalk.position.set(0.33, 0.305, s * 0.135);
    tr.add(stalk);

    const lampHousing = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.028, 0.052, 12), chromeMat);
    lampHousing.rotation.z = Math.PI / 2;
    lampHousing.position.set(0.345, 0.305, s * 0.172);
    tr.add(lampHousing);

    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.033, 0.033, 0.012, 12), lampMat);
    lens.rotation.z = Math.PI / 2;
    lens.position.set(0.372, 0.305, s * 0.172);
    tr.add(lens);
  }

  // Вертикальная выхлопная труба с глушителем и откидной крышечкой (rain-flap) спереди-справа
  const exhBase = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.14, 10), ironMat);
  exhBase.position.set(0.24, 0.46, 0.098);
  tr.add(exhBase);
  const exhMuff = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.14, 12), ironMat);
  exhMuff.position.set(0.24, 0.56, 0.098);
  tr.add(exhMuff);
  const exhTop = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.019, 0.11, 10), chromeMat);
  exhTop.position.set(0.24, 0.67, 0.098);
  tr.add(exhTop);
  const rainFlap = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.008, 10), chromeMat);
  rainFlap.position.set(0.245, 0.73, 0.098);
  rainFlap.rotation.z = -0.35;
  tr.add(rainFlap);

  // 4. КРАСНЫЕ АРОЧНЫЕ ЗАДНИЕ КРЫЛЬЯ НАД БОЛЬШИМИ КОЛЁСАМИ + ЗАДНИЕ ФОНАРИ
  for (const s of [-1, 1]) {
    const fender = new THREE.Mesh(
      new THREE.TorusGeometry(rearR + 0.024, 0.026, 8, 18, Math.PI * 0.62),
      redPlainMat
    );
    fender.scale.set(1.0, 1.0, 3.2);
    fender.position.set(-0.20, rearR, s * 0.215);
    fender.rotation.z = Math.PI * 0.19;
    tr.add(fender);

    // Задний красный габаритный фонарик на крыле
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.036, 0.044), tailLightMat);
    tl.position.set(-0.38, 0.34, s * 0.215);
    tr.add(tl);
  }

  // 5. ОСТЕКЛЁННАЯ КАБИНА С ИНТЕРЬЕРОМ (СИДЕНЬЕ, РУЛЬ, СТОЙКИ, КРЕМОВАЯ КРЫША И МАЯЧОК!)
  const cabFloor = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.042, 0.28), ironMat);
  cabFloor.position.set(-0.17, 0.24, 0);
  tr.add(cabFloor);

  // Задняя нижняя стенка кабины
  const cabLowerBack = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.18, 0.27), redPlainMat);
  cabLowerBack.position.set(-0.31, 0.34, 0);
  tr.add(cabLowerBack);

  // Кожаное сиденье тракториста внутри кабины (видно через прозрачные стёкла!)
  const seatPan = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.036, 0.13), seatLeatherMat);
  seatPan.position.set(-0.21, 0.34, 0);
  tr.add(seatPan);
  const seatBack = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.13, 0.13), seatLeatherMat);
  seatBack.position.set(-0.26, 0.41, 0);
  seatBack.rotation.z = 0.14;
  tr.add(seatBack);

  // Рулевая колонка + круглый руль внутри кабины
  const steerCol = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.015, 0.18, 8), ironMat);
  steerCol.position.set(-0.07, 0.37, 0);
  steerCol.rotation.z = 0.42;
  tr.add(steerCol);
  const steerWheel = new THREE.Mesh(new THREE.TorusGeometry(0.056, 0.011, 8, 16), ironMat);
  steerWheel.position.set(-0.105, 0.445, 0);
  steerWheel.rotation.y = Math.PI / 2;
  steerWheel.rotation.x = 0.42;
  tr.add(steerWheel);

  // 4 угловые стойки кабины
  for (const px of [-0.305, -0.035]) {
    for (const pz of [-0.132, 0.132]) {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.34, 0.022), ironMat);
      pillar.position.set(px, 0.50, pz);
      tr.add(pillar);
    }
  }

  // Полупрозрачные стёкла кабины (лобовое, заднее и боковые — с бликами!)
  const frontGlass = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.25), glassMat);
  frontGlass.position.set(-0.032, 0.525, 0);
  frontGlass.rotation.y = Math.PI / 2;
  tr.add(frontGlass);

  const rearGlass = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.25), glassMat);
  rearGlass.position.set(-0.308, 0.525, 0);
  rearGlass.rotation.y = -Math.PI / 2;
  tr.add(rearGlass);

  for (const s of [-1, 1]) {
    const sideGlass = new THREE.Mesh(new THREE.PlaneGeometry(0.25, 0.25), glassMat);
    sideGlass.position.set(-0.17, 0.525, s * 0.134);
    sideGlass.rotation.y = s === 1 ? 0 : Math.PI;
    tr.add(sideGlass);
  }

  // Кремовая крыша кабины с аккуратным козырьком + жёлтый проблесковый маячок!
  const roofMain = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.044, 0.33), creamRoofMat);
  roofMain.position.set(-0.165, 0.678, 0);
  tr.add(roofMain);
  const roofCap = new THREE.Mesh(new THREE.BoxGeometry(0.29, 0.024, 0.27), creamRoofMat);
  roofCap.position.set(-0.165, 0.708, 0);
  tr.add(roofCap);

  const beaconBase = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.028, 0.022, 10), ironMat);
  beaconBase.position.set(-0.08, 0.728, 0.075);
  tr.add(beaconBase);
  const beaconDome = new THREE.Mesh(new THREE.CylinderGeometry(0.020, 0.024, 0.044, 12), beaconMat);
  beaconDome.position.set(-0.08, 0.758, 0.075);
  tr.add(beaconDome);

  return root;
}
  const grp = markTranslucentNoOutline(buildToyTractor());
  grp.scale.setScalar(0.46);
  return grp;
}
function _create_harvest_crown(makeMat, tex300) {
  const mat = tex300.createMatFactory(makeMat, 'art08');
/**
 * Статуэтка #8: «Корона Жатвы» — главный царский трофей Витрины коллекционера!
 * Единый ореховый музейный постамент с пышной бархатной подушкой с золотыми кисточками,
 * чеканный венец с красной эмалью, 8 оправленных самоцветов, 4 королевских пика-флёр-де-лис,
 * 4 золотых снопа-колоска, 4 императорских дуги с жемчужинами, бархатная шапка внутри и
 * золотая держава-солнце с янтарём на вершине!
 */
function buildHarvestCrown() {
  const root = new THREE.Group();

  const goldMat = mat(0xffffff, 1);
  const walnutMat = mat(0xffffff, 2);
  const velvetMat = mat(0xffffff, 3);
  const crownBandMat = mat(0xffffff, 4, { rep: [2, 1] });
  const amberMat = mat(0xffffff, 5);
  const emeraldMat = mat(0xffffff, 6);
  const rubyMat = mat(0xffffff, 7);
  const wheatMat = mat(0xffffff, 8);
  const plaqueMat = mat(0xffffff, 9);
  const pearlMat = mat(0xfff8e6, 0);

  // 1. ТОЧЁНЫЙ МУЗЕЙНЫЙ ПОСТАМЕНТ ИЗ ТЁМНОГО ОРЕХА
  const pedPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.45, 0.0),
    new THREE.Vector2(0.45, 0.044),
    new THREE.Vector2(0.41, 0.074),
    new THREE.Vector2(0.38, 0.114),
    new THREE.Vector2(0.395, 0.144),
    new THREE.Vector2(0.35, 0.172),
    new THREE.Vector2(0.33, 0.182),
    new THREE.Vector2(0.0, 0.182),
  ];
  const pedestal = new THREE.Mesh(new THREE.LatheGeometry(pedPts, 36), walnutMat);
  root.add(pedestal);

  const trimRing = new THREE.Mesh(new THREE.TorusGeometry(0.345, 0.014, 10, 36), goldMat);
  trimRing.rotation.x = Math.PI / 2;
  trimRing.position.y = 0.176;
  root.add(trimRing);

  // Гравированная латунная табличка «ЖАТВА» на лицевой грани (+Z)
  const plaque = new THREE.Mesh(
    new THREE.BoxGeometry(0.27, 0.082, 0.018),
    [goldMat, goldMat, goldMat, goldMat, plaqueMat, goldMat]
  );
  plaque.position.set(0, 0.095, 0.392);
  plaque.rotation.x = -0.18;
  root.add(plaque);

  // 2. ПЫШНАЯ КОРОЛЕВСКАЯ БАРХАТНАЯ ПОДУШКА НА ПОСТАМЕНТЕ С ЗОЛОТЫМ ШНУРОМ И 4 КИСТОЧКАМИ!
  const pillow = new THREE.Mesh(new THREE.SphereGeometry(0.33, 24, 14), velvetMat);
  pillow.scale.set(1.06, 0.34, 1.06);
  pillow.position.y = 0.255;
  root.add(pillow);

  // Золотой витой шнур по экватору подушки
  const cord = new THREE.Mesh(new THREE.TorusGeometry(0.342, 0.014, 8, 36), goldMat);
  cord.rotation.x = Math.PI / 2;
  cord.position.y = 0.245;
  root.add(cord);

  // 4 золотые кисточки по углам подушки
  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * Math.PI * 2 + Math.PI / 4;
    const tx = Math.cos(a) * 0.355;
    const tz = Math.sin(a) * 0.355;
    const knot = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), goldMat);
    knot.position.set(tx, 0.240, tz);
    root.add(knot);
    const tassel = new THREE.Mesh(new THREE.ConeGeometry(0.026, 0.068, 8), goldMat);
    tassel.position.set(tx * 1.03, 0.198, tz * 1.03);
    root.add(tassel);
  }

  // 3. САМА «КОРОНА ЖАТВЫ» (слегка наклонена вперёд на подушке для царственной подачи!)
  const crown = new THREE.Group();
  crown.position.set(0, 0.33, 0.0);
  crown.rotation.x = 0.10;
  root.add(crown);

  // Внутренняя пышная бордовая бархатная шапка короны (видна сквозь золотые дуги!)
  const innerCap = new THREE.Mesh(new THREE.SphereGeometry(0.248, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.62), velvetMat);
  innerCap.scale.set(1.0, 1.12, 1.0);
  innerCap.position.y = 0.145;
  crown.add(innerCap);

  // Расширяющийся кверху чеканный золотой венец (LatheGeometry)
  const bandPts = [
    new THREE.Vector2(0.238, 0.0),
    new THREE.Vector2(0.248, 0.03),
    new THREE.Vector2(0.258, 0.11),
    new THREE.Vector2(0.278, 0.175),
    new THREE.Vector2(0.265, 0.185),
    new THREE.Vector2(0.242, 0.175),
    new THREE.Vector2(0.222, 0.0),
  ];
  const bandMesh = new THREE.Mesh(new THREE.LatheGeometry(bandPts, 32), crownBandMat);
  crown.add(bandMesh);

  // Нижний и верхний массивные золотые валики-ободки с жемчужной каймой
  const botRim = new THREE.Mesh(new THREE.TorusGeometry(0.244, 0.018, 10, 32), goldMat);
  botRim.rotation.x = Math.PI / 2;
  botRim.position.y = 0.015;
  crown.add(botRim);

  const topRim = new THREE.Mesh(new THREE.TorusGeometry(0.272, 0.017, 10, 32), goldMat);
  topRim.rotation.x = Math.PI / 2;
  topRim.position.y = 0.175;
  crown.add(topRim);

  // 8 крупных гранёных самоцветов в золотых оправах по периметру венца (янтарь / рубин / изумруд)
  const gemMats = [amberMat, rubyMat, emeraldMat, rubyMat];
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2;
    const gx = Math.sin(a) * 0.264;
    const gz = Math.cos(a) * 0.264;

    const bezel = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.042, 0.022, 8), goldMat);
    bezel.position.set(gx, 0.095, gz);
    bezel.rotation.z = -Math.sin(a) * (Math.PI / 2);
    bezel.rotation.x = Math.cos(a) * (Math.PI / 2);
    // Ориентируем оправу строго наружу по радиусу
    bezel.lookAt(gx * 2.0, 0.095, gz * 2.0);
    bezel.rotateX(Math.PI / 2);
    crown.add(bezel);

    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.028, 0), gemMats[k % 4]);
    gem.scale.set(1.0, 1.15, 0.72);
    gem.position.set(Math.sin(a) * 0.276, 0.095, Math.cos(a) * 0.276);
    gem.lookAt(gx * 2.0, 0.095, gz * 2.0);
    crown.add(gem);
  }

  // 4. ВОСЕМЬ ЗУБЦОВ КОРОНЫ: 4 КОРОЛЕВСКИХ ФЛЁР-ДЕ-ЛИС + 4 ЗОЛОТЫХ КОЛОСКА ЖАТВЫ!
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2;
    const pg = new THREE.Group();
    pg.position.set(Math.sin(a) * 0.270, 0.178, Math.cos(a) * 0.270);
    pg.rotation.y = a;
    pg.rotation.x = 0.14; // лёгкий царственный раскрыв зубцов наружу
    crown.add(pg);

    if (k % 2 === 0) {
      // Главный королевский трилистник (fleur-de-lis) с янтарём и жемчужинами
      const centerSpire = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.145, 6), goldMat);
      centerSpire.position.y = 0.072;
      pg.add(centerSpire);

      for (const s of [-1, 1]) {
        const petal = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.095, 5), goldMat);
        petal.position.set(s * 0.038, 0.046, 0);
        petal.rotation.z = s * -0.45;
        pg.add(petal);
      }

      const peakGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.024, 0), amberMat);
      peakGem.position.set(0, 0.068, 0.022);
      pg.add(peakGem);

      const pearl = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 8), pearlMat);
      pearl.position.set(0, 0.152, 0);
      pg.add(pearl);
    } else {
      // Промежуточный зубец — золотой колосок пшеницы!
      const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.012, 0.12, 6), wheatMat);
      stalk.position.y = 0.055;
      pg.add(stalk);

      for (let g = 0; g < 3; g++) {
        for (const gs of [-1, 1]) {
          const grain = new THREE.Mesh(new THREE.SphereGeometry(0.020, 6, 6), wheatMat);
          grain.scale.set(0.75, 1.45, 0.65);
          grain.position.set(gs * 0.018, 0.038 + g * 0.030, 0);
          grain.rotation.z = gs * -0.42;
          pg.add(grain);
        }
      }
      const topPearl = new THREE.Mesh(new THREE.SphereGeometry(0.015, 8, 8), pearlMat);
      topPearl.position.y = 0.128;
      pg.add(topPearl);
    }
  }

  // 5. ЧЕТЫРЕ ИМПЕРАТОРСКИЕ ЗОЛОТЫЕ ДУГИ С ЖЕМЧУЖИНАМИ, СХОДЯЩИЕСЯ К ДЕРЖАВЕ НА ВЕРШИНЕ!
  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * Math.PI * 2;
    const archGroup = new THREE.Group();
    archGroup.rotation.y = a;
    crown.add(archGroup);

    // Изогнутая золотая дуга из плавной трубы (TubeGeometry по CatmullRomCurve3!)
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.18, 0.268),
      new THREE.Vector3(0, 0.34, 0.255),
      new THREE.Vector3(0, 0.43, 0.135),
      new THREE.Vector3(0, 0.425, 0.0),
    ]);
    const archMesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 16, 0.019, 8, false), goldMat);
    archGroup.add(archMesh);

    // Жемчужины, украшающие гребень каждой дуги
    for (const t of [0.24, 0.45, 0.66, 0.84]) {
      const pt = curve.getPoint(t);
      const p = new THREE.Mesh(new THREE.SphereGeometry(0.015, 8, 8), pearlMat);
      p.position.set(pt.x, pt.y + 0.016, pt.z + 0.008);
      archGroup.add(p);
    }
  }

  // 6. ЦЕНТРАЛЬНАЯ ВЕРШИНА — ЗОЛОТАЯ ДЕРЖАВА С СИЯЮЩИМ ЯНТАРЁМ И ВЕНЦОМ КОЛОСЬЕВ!
  const orbPed = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.056, 0.036, 12), goldMat);
  orbPed.position.y = 0.432;
  crown.add(orbPed);

  const orb = new THREE.Mesh(new THREE.SphereGeometry(0.056, 16, 12), goldMat);
  orb.position.y = 0.486;
  crown.add(orb);

  // Золотой экватор державы
  const orbBand = new THREE.Mesh(new THREE.TorusGeometry(0.057, 0.008, 6, 18), amberMat);
  orbBand.rotation.x = Math.PI / 2;
  orbBand.position.y = 0.486;
  crown.add(orbBand);

  // Верхушечный кристалл-янтарь и мини-сноп колосьев на самой макушке!
  const finialGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.044, 0), amberMat);
  finialGem.scale.set(0.85, 1.35, 0.85);
  finialGem.position.y = 0.585;
  crown.add(finialGem);

  for (const s of [-1, 1]) {
    const miniLeaf = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.085, 5), wheatMat);
    miniLeaf.position.set(s * 0.042, 0.562, 0);
    miniLeaf.rotation.z = s * -0.55;
    crown.add(miniLeaf);
  }

  return root;
}
  const grp = markTranslucentNoOutline(buildHarvestCrown());
  grp.scale.setScalar(0.52);
  return grp;
}

export function buildArtifact300(id, makeMat, tex300) {
  switch (id) {
    case 'golden_horseshoe': return _create_golden_horseshoe(makeMat, tex300);
    case 'brass_bell': return _create_brass_bell(makeMat, tex300);
    case 'amber_ear': return _create_amber_ear(makeMat, tex300);
    case 'mini_mill': return _create_mini_mill(makeMat, tex300);
    case 'porcelain_rooster': return _create_porcelain_rooster(makeMat, tex300);
    case 'grandpa_lantern': return _create_grandpa_lantern(makeMat, tex300);
    case 'toy_tractor': return _create_toy_tractor(makeMat, tex300);
    case 'harvest_crown': return _create_harvest_crown(makeMat, tex300);
    default:
      return _create_harvest_crown(makeMat, tex300);
  }
}

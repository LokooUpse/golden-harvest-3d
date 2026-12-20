import * as THREE from 'three';

/**
 * Обновлённые 3D-модели поля, пляжа и живой фауны v3.7.0:
 * - buildFieldChest370: Открывающийся полевой сундук с золотом (вариант 1)
 * - buildFieldHayBale370: 4 вариации полевых тюков сена
 * - buildDestructibleSandcastle370: Разрушаемый песочный замок (целый + руины)
 * - buildFieldCrow370 / buildButterfly370: Живая фауна (вороны и 3 вида бабочек)
 */

export function buildFieldChest370(makeMat, tex370, lidOpenAngle = 0) {
  const mat = tex370.createMatFactory(makeMat, 'chest370');
  const root = new THREE.Group();

  const oakMat = mat(0xffffff, 1, { rep: [1, 1] });
  const ironMat = mat(0xffffff, 2, { rep: [1, 1] });
  const goldMat = mat(0xffffff, 3, { rep: [1, 1] });
  const velvetMat = mat(0xffffff, 4, { rep: [1, 1] });

  const darkOakMat = mat(0x6e3d1a, 0);
  const brightGoldMat = mat(0xffe054, 0);
  const rubyMat = mat(0xe62848, 0);
  const emeraldMat = mat(0x1fc268, 0);
  const sapphireMat = mat(0x2882f2, 0);
  const pearlMat = mat(0xfff6e4, 0);
  const keyholeMat = mat(0x1a1514, 0);

  const W = 0.96, H = 0.50, D = 0.62, wall = 0.065;

  // 1. ПОЛЫЙ КОРПУС СУНДУКА (4 СТЕНКИ + ДНО + БАРХАТНАЯ ПОДКЛАДКА)
  // Дно
  const bottom = new THREE.Mesh(new THREE.BoxGeometry(W, 0.08, D), oakMat);
  bottom.position.set(0, 0.04, 0);
  root.add(bottom);

  // Передняя и задняя стенки
  for (const sz of [-1, 1]) {
    const wallFB = new THREE.Mesh(new THREE.BoxGeometry(W, H - 0.06, wall), oakMat);
    wallFB.position.set(0, 0.06 + (H - 0.06) * 0.5, sz * (D * 0.5 - wall * 0.5));
    root.add(wallFB);
  }
  // Левая и правая стенки
  for (const sx of [-1, 1]) {
    const wallLR = new THREE.Mesh(new THREE.BoxGeometry(wall, H - 0.06, D - wall * 2), oakMat);
    wallLR.position.set(sx * (W * 0.5 - wall * 0.5), 0.06 + (H - 0.06) * 0.5, 0);
    root.add(wallLR);
  }

  // Внутренняя бархатная подкладка дна и бортов
  const innerFloor = new THREE.Mesh(new THREE.BoxGeometry(W - wall * 2 + 0.01, 0.03, D - wall * 2 + 0.01), velvetMat);
  innerFloor.position.set(0, 0.10, 0);
  root.add(innerFloor);

  // Резная верхняя кромка корпуса (ободок)
  const rimFBGeo = new THREE.BoxGeometry(W + 0.04, 0.045, 0.075);
  for (const sz of [-1, 1]) {
    const rim = new THREE.Mesh(rimFBGeo, darkOakMat);
    rim.position.set(0, H + 0.01, sz * (D * 0.5 - 0.025));
    root.add(rim);
  }
  const rimLRGeo = new THREE.BoxGeometry(0.075, 0.045, D + 0.02);
  for (const sx of [-1, 1]) {
    const rim = new THREE.Mesh(rimLRGeo, darkOakMat);
    rim.position.set(sx * (W * 0.5 - 0.025), H + 0.01, 0);
    root.add(rim);
  }

  // 4 кованые ножки-башмаки по углам
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.11, 0.14), ironMat);
      foot.position.set(sx * (W * 0.5 - 0.045), 0.055, sz * (D * 0.5 - 0.045));
      root.add(foot);
      // Вертикальный кованый уголок
      const corner = new THREE.Mesh(new THREE.BoxGeometry(0.095, H + 0.02, 0.095), ironMat);
      corner.position.set(sx * (W * 0.5 - 0.025), H * 0.5 + 0.01, sz * (D * 0.5 - 0.025));
      root.add(corner);
    }
  }

  // Две вертикальные кованые полосы по корпусу
  for (const bx of [-0.24, 0.24]) {
    const bandFront = new THREE.Mesh(new THREE.BoxGeometry(0.085, H + 0.02, 0.03), ironMat);
    bandFront.position.set(bx, H * 0.5 + 0.01, D * 0.5 + 0.012);
    root.add(bandFront);
    const bandBack = new THREE.Mesh(new THREE.BoxGeometry(0.085, H + 0.02, 0.03), ironMat);
    bandBack.position.set(bx, H * 0.5 + 0.01, -D * 0.5 - 0.012);
    root.add(bandBack);
  }

  // Боковые кованые кольца-ручки для переноски
  for (const sx of [-1, 1]) {
    const mount = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.06, 0.04, 10), ironMat);
    mount.rotation.z = Math.PI / 2;
    mount.position.set(sx * (W * 0.5 + 0.015), 0.30, 0);
    root.add(mount);

    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.018, 8, 16), goldMat);
    ring.rotation.y = Math.PI / 2;
    ring.rotation.x = sx * 0.18;
    ring.position.set(sx * (W * 0.5 + 0.045), 0.23, 0);
    root.add(ring);
  }

  // Нижняя часть золотого замка со скважиной на передней стенке
  const lockPlate = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 0.045), goldMat);
  lockPlate.position.set(0, H - 0.06, D * 0.5 + 0.02);
  root.add(lockPlate);
  const keyholeTop = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.02, 10), keyholeMat);
  keyholeTop.rotation.x = Math.PI / 2;
  keyholeTop.position.set(0, H - 0.045, D * 0.5 + 0.04);
  root.add(keyholeTop);
  const keyholeSlot = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.055, 0.02), keyholeMat);
  keyholeSlot.position.set(0, H - 0.08, D * 0.5 + 0.04);
  root.add(keyholeSlot);

  // Задние шарнирные петли (основание)
  for (const hx of [-0.24, 0.24]) {
    const hingePin = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.11, 10), ironMat);
    hingePin.rotation.z = Math.PI / 2;
    hingePin.position.set(hx, H + 0.025, -D * 0.5 - 0.02);
    root.add(hingePin);
  }

  // 2. ГОРА ЗОЛОТА, МОНЕТ, СЛИТКОВ И САМОЦВЕТОВ ВНУТРИ СУНДУКА!
  const treasure = new THREE.Group();
  treasure.position.set(0, 0.12, 0);

  // Золотой холм-подложка (мягкая горка монет)
  const moundGeo = new THREE.SphereGeometry(0.42, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.52);
  const mound = new THREE.Mesh(moundGeo, goldMat);
  mound.scale.set(0.95, 0.85, 0.58);
  mound.position.set(0, 0.12, 0);
  treasure.add(mound);

  // 26 крупных объёмных золотых монет, рассыпанных по горке под разными углами
  const coinGeo = new THREE.CylinderGeometry(0.055, 0.055, 0.018, 12);
  const coinCoords = [
    [-0.28, 0.34, 0.12, 0.3, 0.2], [-0.18, 0.42, 0.08, -0.25, 0.4], [-0.06, 0.46, 0.10, 0.18, -0.3],
    [0.08, 0.47, 0.06, -0.15, 0.2], [0.20, 0.41, 0.11, 0.32, -0.2], [0.30, 0.33, 0.09, -0.35, 0.3],
    [-0.24, 0.38, -0.08, -0.22, -0.3], [-0.12, 0.44, -0.11, 0.28, 0.1], [0.02, 0.48, -0.05, 0.1, 0.2],
    [0.14, 0.43, -0.10, -0.28, -0.2], [0.26, 0.36, -0.07, 0.3, 0.35], [-0.33, 0.29, 0.02, 0.4, -0.3],
    [0.33, 0.30, -0.01, -0.4, 0.25], [-0.14, 0.37, 0.18, 0.55, 0.1], [0.12, 0.38, 0.17, 0.52, -0.15],
    [0.0, 0.39, 0.19, 0.48, 0.05], [-0.05, 0.43, 0.02, -0.1, -0.25], [0.07, 0.44, -0.14, -0.45, 0.15],
    [-0.22, 0.40, 0.0, 0.18, 0.35], [0.22, 0.39, 0.02, -0.2, -0.3],
    // Стопки монет у краёв
    [-0.31, 0.33, -0.12, 0.05, 0.0], [-0.31, 0.352, -0.12, 0.05, 0.0], [-0.31, 0.374, -0.12, 0.05, 0.0],
    [0.31, 0.32, 0.13, -0.05, 0.0], [0.31, 0.342, 0.13, -0.05, 0.0], [0.31, 0.364, 0.13, -0.05, 0.0],
  ];
  for (const [cx, cy, cz, rx, rz] of coinCoords) {
    const coin = new THREE.Mesh(coinGeo, brightGoldMat);
    coin.position.set(cx, cy, cz);
    coin.rotation.set(rx, 0, rz);
    treasure.add(coin);
  }

  // Два массивных золотых слитка (трапеции)
  const ingotGeo = new THREE.CylinderGeometry(0.055, 0.075, 0.18, 4);
  const ingot1 = new THREE.Mesh(ingotGeo, goldMat);
  ingot1.rotation.set(Math.PI / 2, 0.4, 0.55);
  ingot1.position.set(-0.14, 0.44, -0.02);
  treasure.add(ingot1);

  const ingot2 = new THREE.Mesh(ingotGeo, brightGoldMat);
  ingot2.rotation.set(Math.PI / 2, -0.35, -0.42);
  ingot2.position.set(0.16, 0.43, 0.03);
  treasure.add(ingot2);

  // Сверкающие гранёные самоцветы (рубин, изумруд, сапфир)
  const ruby = new THREE.Mesh(new THREE.OctahedronGeometry(0.072, 0), rubyMat);
  ruby.position.set(0.01, 0.50, 0.05);
  ruby.rotation.set(0.35, 0.6, 0.2);
  treasure.add(ruby);

  const emerald = new THREE.Mesh(new THREE.OctahedronGeometry(0.062, 0), emeraldMat);
  emerald.position.set(-0.22, 0.43, 0.10);
  emerald.rotation.set(-0.3, 0.4, 0.5);
  treasure.add(emerald);

  const sapphire = new THREE.Mesh(new THREE.OctahedronGeometry(0.064, 0), sapphireMat);
  sapphire.position.set(0.22, 0.42, -0.06);
  sapphire.rotation.set(0.4, -0.5, 0.3);
  treasure.add(sapphire);

  // Жемчужная нить, свешивающаяся через передний край горки
  for (let p = 0; p < 7; p++) {
    const t = p / 6;
    const px = -0.18 + t * 0.24;
    const py = 0.41 - Math.sin(t * Math.PI) * 0.04;
    const pz = 0.16 + Math.sin(t * Math.PI) * 0.06;
    const pearl = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), pearlMat);
    pearl.position.set(px, py, pz);
    treasure.add(pearl);
  }

  root.add(treasure);

  // 3. ОТКИДНАЯ СВОДЧАТАЯ КРЫШКА НА ЗАДНИХ ПЕТЛЯХ (lidPivot)
  const lidPivot = new THREE.Group();
  lidPivot.position.set(0, H + 0.025, -D * 0.5);
  lidPivot.rotation.x = lidOpenAngle;

  const lidR = D * 0.5;
  // Сводчатый полуцилиндр крышки (смещён вперёд на +lidR от оси петли)
  const lidShell = new THREE.Mesh(
    new THREE.CylinderGeometry(lidR, lidR, W, 14, 1, false, 0, Math.PI),
    oakMat
  );
  lidShell.rotation.z = Math.PI / 2;
  lidShell.position.set(0, 0, lidR);
  lidPivot.add(lidShell);

  // Бархатная внутренняя подшивка нижней плоскости крышки (видна, когда сундук открыт!)
  const lidUnder = new THREE.Mesh(new THREE.BoxGeometry(W - 0.06, 0.03, D - 0.06), velvetMat);
  lidUnder.position.set(0, 0.015, lidR);
  lidPivot.add(lidUnder);

  // Торцевые ободки и дуговые кованые стяжки по крышке
  for (const bx of [-W * 0.5 + 0.028, -0.24, 0.24, W * 0.5 - 0.028]) {
    const archBand = new THREE.Mesh(
      new THREE.CylinderGeometry(lidR + 0.018, lidR + 0.018, 0.082, 14, 1, false, 0, Math.PI),
      ironMat
    );
    archBand.rotation.z = Math.PI / 2;
    archBand.position.set(bx, 0, lidR);
    lidPivot.add(archBand);
  }

  // Верхняя золотая накладка-защёлка на переднем крае крышки
  const lidHasp = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.05), goldMat);
  lidHasp.position.set(0, 0.04, D + 0.018);
  lidPivot.add(lidHasp);

  const haspStud = new THREE.Mesh(new THREE.SphereGeometry(0.034, 10, 8), brightGoldMat);
  haspStud.position.set(0, 0.06, D + 0.045);
  lidPivot.add(haspStud);

  root.add(lidPivot);
  return { group: root, lidPivot };
}

function makeHayBaleMats(makeMat, tex370) {
  const mat = tex370.createMatFactory(makeMat, 'bale370');
  return {
    strawWrapMat: mat(0xffffff, 1, { rep: [2, 2] }),
    strawTuftMat: mat(0xfce6a4, 1, { rep: [1, 1] }),
    strawSpiralMat: mat(0xffffff, 2),
    twineMat: mat(0xffffff, 3, { rep: [6, 1] }),
    twineKnotMat: mat(0xf0dfc2, 3, { rep: [2, 1] }),
    woodMat: mat(0xffffff, 4, { rep: [1, 3] }),
    steelMat: mat(0xffffff, 5),
    poppyMat: mat(0xe64438, 0),
    cornflowerMat: mat(0x4a86e8, 0),
    chamomileMat: mat(0xfff6dc, 0),
    flowerCenterMat: mat(0x2e2016, 0),
    chamCenterMat: mat(0xffc933, 0),
    stemMat: mat(0x4c9436, 0),
    ribbonMat: mat(0xd44638, 0),
  };
}

function buildRollCore(M, { radius = 1.11, halfLen = 0.96, twineOffsets = [-0.58, 0.0, 0.58], knotAngle = 0.55 } = {}) {
  const baleGroup = new THREE.Group();
  const profile = [];
  const steps = 26;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const y = -halfLen + t * (2 * halfLen);
    const edgeDist = Math.min(t, 1 - t);
    let r = radius;
    if (edgeDist < 0.08) {
      const k = edgeDist / 0.08;
      r = radius * 0.88 + radius * 0.12 * Math.sin(k * Math.PI * 0.5);
    }
    for (const bx of twineOffsets) {
      const d = Math.abs(y - bx);
      if (d < 0.13) {
        r -= 0.036 * Math.cos((d / 0.13) * Math.PI * 0.5);
      }
    }
    r += 0.014 * Math.cos(t * Math.PI * 4.0);
    profile.push(new THREE.Vector2(r, y));
  }
  const barrelGeo = new THREE.LatheGeometry(profile, 22);
  barrelGeo.rotateZ(Math.PI / 2);
  baleGroup.add(new THREE.Mesh(barrelGeo, M.strawWrapMat));

  const capGeo = new THREE.CircleGeometry(radius * 0.915, 22);
  const leftCap = new THREE.Mesh(capGeo, M.strawSpiralMat);
  leftCap.position.x = -halfLen + 0.004;
  leftCap.rotation.y = -Math.PI / 2;
  baleGroup.add(leftCap);

  const rightCap = new THREE.Mesh(capGeo, M.strawSpiralMat);
  rightCap.position.x = halfLen - 0.004;
  rightCap.rotation.y = Math.PI / 2;
  baleGroup.add(rightCap);

  for (const sx of [-1, 1]) {
    const rim = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.892, 0.062, 8, 22), M.strawWrapMat);
    rim.rotation.y = Math.PI / 2;
    rim.position.x = sx * (halfLen - 0.04);
    baleGroup.add(rim);
  }

  for (const bx of twineOffsets) {
    const rope = new THREE.Mesh(new THREE.TorusGeometry(radius - 0.014, 0.040, 8, 24), M.twineMat);
    rope.rotation.y = Math.PI / 2;
    rope.position.x = bx;
    baleGroup.add(rope);
  }

  // Узел бечёвки на центральной перетяжке
  const midX = twineOffsets[Math.floor(twineOffsets.length / 2)];
  const ky = Math.sin(knotAngle) * (radius + 0.018);
  const kz = Math.cos(knotAngle) * (radius + 0.018);
  const knotCore = new THREE.Mesh(new THREE.DodecahedronGeometry(0.064, 1), M.twineKnotMat);
  knotCore.scale.set(1.2, 0.9, 0.95);
  knotCore.position.set(midX, ky, kz);
  baleGroup.add(knotCore);

  const tail1 = new THREE.CatmullRomCurve3([
    new THREE.Vector3(midX - 0.02, ky - 0.02, kz + 0.01),
    new THREE.Vector3(midX - 0.08, ky - 0.13, kz + 0.08),
    new THREE.Vector3(midX - 0.13, ky - 0.25, kz + 0.05),
  ]);
  baleGroup.add(new THREE.Mesh(new THREE.TubeGeometry(tail1, 8, 0.019, 6, false), M.twineKnotMat));

  const tail2 = new THREE.CatmullRomCurve3([
    new THREE.Vector3(midX + 0.02, ky - 0.02, kz + 0.01),
    new THREE.Vector3(midX + 0.10, ky - 0.11, kz + 0.09),
    new THREE.Vector3(midX + 0.15, ky - 0.22, kz + 0.07),
  ]);
  baleGroup.add(new THREE.Mesh(new THREE.TubeGeometry(tail2, 8, 0.018, 6, false), M.twineKnotMat));

  return baleGroup;
}

function addStrawTuft(parent, M, px, py, pz, nx, ny, nz, scale = 1.0, count = 4) {
  const dir = new THREE.Vector3(nx, ny, nz).normalize();
  const g = new THREE.Group();
  g.position.set(px, py, pz);
  g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + 0.4;
    const stalk = new THREE.Mesh(new THREE.ConeGeometry(0.036 * scale, 0.27 * scale, 5), M.strawTuftMat);
    stalk.position.set(Math.cos(a) * 0.028 * scale, 0.10 * scale, Math.sin(a) * 0.028 * scale);
    stalk.rotation.z = Math.cos(a) * 0.36;
    stalk.rotation.x = Math.sin(a) * 0.36;
    g.add(stalk);
  }
  parent.add(g);
}

function addGroundStrawClusters(root, M, clusters) {
  for (const cl of clusters) {
    const cg = new THREE.Group();
    cg.position.set(cl.x, 0.022, cl.z);
    cg.rotation.y = cl.ry;
    for (let k = -2; k <= 2; k++) {
      const len = 0.32 + (2 - Math.abs(k)) * 0.055;
      const st = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.016, len, 5), M.strawTuftMat);
      st.rotation.z = Math.PI / 2;
      st.rotation.y = k * 0.22;
      st.position.set(0, Math.abs(k) * 0.004, k * 0.022);
      cg.add(st);
    }
    root.add(cg);
  }
}

function addFlowers(root, M, flowers) {
  for (const fl of flowers) {
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.018, fl.h, 5), M.stemMat);
    stem.position.set(fl.x, fl.h * 0.5, fl.z);
    root.add(stem);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.068, 8, 6), fl.mat);
    head.scale.set(1.15, 0.55, 1.15);
    head.position.set(fl.x, fl.h + 0.01, fl.z);
    root.add(head);
    const ctr = new THREE.Mesh(new THREE.SphereGeometry(0.026, 6, 5), fl.centerMat || M.flowerCenterMat);
    ctr.position.set(fl.x, fl.h + 0.032, fl.z);
    root.add(ctr);
  }
}

/**
 * Вариант 1: Классический лежачий тюк с коваными 3-зубыми вилами
 */
function buildVariant1_Pitchfork(M) {
  const root = new THREE.Group();
  const bale = buildRollCore(M);
  bale.position.y = 1.04;
  root.add(bale);

  addStrawTuft(bale, M, 0.84, 0.72, 0.62, 0.55, 0.55, 0.55, 1.05, 5);
  addStrawTuft(bale, M, -0.82, 0.80, 0.50, -0.50, 0.65, 0.45, 1.0, 4);
  addStrawTuft(bale, M, -0.34, 1.02, 0.28, -0.20, 0.90, 0.30, 1.1, 5);
  addStrawTuft(bale, M, 0.32, 0.98, -0.36, 0.20, 0.85, -0.40, 1.0, 4);
  addStrawTuft(bale, M, -0.88, -0.15, -0.82, -0.60, -0.10, -0.65, 1.0, 4);
  addStrawTuft(bale, M, 0.18, -0.45, 0.92, 0.15, -0.35, 0.85, 0.9, 4);

  addGroundStrawClusters(root, M, [
    { x: -0.76, z: 0.84, ry: 0.45 },
    { x: -0.16, z: 0.98, ry: -0.35 },
    { x: 0.48, z: 0.92, ry: 0.82 },
    { x: 0.96, z: 0.54, ry: 1.32 },
    { x: -0.58, z: -0.90, ry: 0.35 },
    { x: 0.26, z: -0.96, ry: -0.65 },
  ]);

  addFlowers(root, M, [
    { x: -0.94, z: 0.86, h: 0.32, mat: M.poppyMat },
    { x: -1.07, z: 0.72, h: 0.25, mat: M.cornflowerMat },
    { x: 0.96, z: 0.74, h: 0.28, mat: M.poppyMat },
  ]);

  // 3-зубые вилы
  const fork = new THREE.Group();
  fork.position.set(0.32, 2.34, 0.12);
  fork.rotation.set(0.14, 0.42, -0.32);
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.031, 1.12, 8), M.woodMat);
  handle.position.y = 0.74;
  fork.add(handle);
  const handleCap = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 6), M.woodMat);
  handleCap.position.y = 1.30;
  fork.add(handleCap);
  const ferrule = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.030, 0.19, 8), M.steelMat);
  ferrule.position.y = 0.14;
  fork.add(ferrule);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.022, 0.09, 6), M.steelMat);
  neck.position.y = 0.01;
  fork.add(neck);
  for (const tx of [-0.17, 0.0, 0.17]) {
    const tineCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -0.02, 0),
      new THREE.Vector3(tx * 0.85, -0.055, 0.015),
      new THREE.Vector3(tx, -0.18, 0.03),
      new THREE.Vector3(tx, -0.36, 0.04),
      new THREE.Vector3(tx * 0.96, -0.52, 0.05),
    ]);
    fork.add(new THREE.Mesh(new THREE.TubeGeometry(tineCurve, 14, 0.016, 6, false), M.steelMat));
  }
  root.add(fork);
  return root;
}

/**
 * Вариант 2: Чистый классический рулон без инструментов + пышные пучки, ромашки/маки и деревянные грабли у бока
 */
function buildVariant2_CleanAndRake(M) {
  const root = new THREE.Group();
  const bale = buildRollCore(M, { radius: 1.13, halfLen: 0.98, twineOffsets: [-0.52, 0.52], knotAngle: 0.42 });
  bale.position.y = 1.06;
  root.add(bale);

  addStrawTuft(bale, M, -0.74, 0.88, 0.42, -0.35, 0.82, 0.35, 1.15, 5);
  addStrawTuft(bale, M, 0.18, 1.06, -0.22, 0.10, 0.95, -0.25, 1.10, 5);
  addStrawTuft(bale, M, 0.84, 0.68, -0.60, 0.55, 0.55, -0.55, 1.0, 4);
  addStrawTuft(bale, M, -0.86, 0.12, 0.84, -0.60, 0.15, 0.65, 1.0, 4);
  addStrawTuft(bale, M, 0.42, -0.32, 0.96, 0.25, -0.25, 0.88, 0.95, 4);

  addGroundStrawClusters(root, M, [
    { x: -0.82, z: 0.88, ry: 0.25 },
    { x: 0.08, z: 1.04, ry: -0.55 },
    { x: 0.72, z: 0.86, ry: 0.75 },
    { x: -0.94, z: -0.52, ry: 1.12 },
    { x: 0.44, z: -0.94, ry: -0.45 },
  ]);

  addFlowers(root, M, [
    { x: -0.98, z: 0.76, h: 0.34, mat: M.chamomileMat, centerMat: M.chamCenterMat },
    { x: -0.84, z: 0.94, h: 0.26, mat: M.chamomileMat, centerMat: M.chamCenterMat },
    { x: 0.92, z: 0.82, h: 0.30, mat: M.cornflowerMat },
    { x: 1.04, z: 0.64, h: 0.24, mat: M.poppyMat },
  ]);

  // Деревянные сенные грабли, прислонённые к передней стенке тюка без пересечений (отступ + мягкий наклон)
  const rake = new THREE.Group();
  rake.position.set(-0.18, 0.04, 1.52);
  rake.rotation.set(-0.24, 0.18, -0.10);
  // Длинный черенок
  const rHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.023, 0.026, 1.92, 8), M.woodMat);
  rHandle.position.y = 0.96;
  rake.add(rHandle);
  // Поперечина граблей внизу у земли (зубьями вперёд-вниз, опирается на землю)
  const rBar = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.065, 0.055), M.woodMat);
  rBar.position.set(0, 0.09, 0.02);
  rake.add(rBar);
  // Два диагональных укоса крепления поперечины
  for (const sx of [-1, 1]) {
    const brace = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.28, 6), M.woodMat);
    brace.position.set(sx * 0.11, 0.20, 0.01);
    brace.rotation.z = sx * 0.68;
    rake.add(brace);
  }
  // 7 деревянных зубьев граблей
  for (let i = -3; i <= 3; i++) {
    const tooth = new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.014, 0.13, 5), M.woodMat);
    tooth.position.set(i * 0.095, 0.09, 0.095);
    tooth.rotation.x = Math.PI / 2;
    rake.add(tooth);
  }
  root.add(rake);
  return root;
}

/**
 * Вариант 3: Стоячий тюк-«бочка» (на торце) + соломенная шляпа с красной лентой сверху
 */
function buildVariant3_UprightHat(M) {
  const root = new THREE.Group();
  const bale = buildRollCore(M, { radius: 1.08, halfLen: 0.92, twineOffsets: [-0.46, 0.0, 0.46], knotAngle: 0.15 });
  // Ставим вертикально: ось X становится осью Y
  bale.rotation.z = Math.PI / 2;
  bale.position.y = 0.90;
  root.add(bale);

  // Пучки соломы по верхнему ободу и бокам
  addStrawTuft(root, M, 0.72, 1.78, 0.68, 0.55, 0.72, 0.50, 1.05, 5);
  addStrawTuft(root, M, -0.78, 1.76, 0.54, -0.60, 0.70, 0.42, 1.0, 4);
  addStrawTuft(root, M, -0.22, 1.80, -0.84, -0.15, 0.78, -0.60, 1.0, 4);
  addStrawTuft(root, M, 0.94, 0.95, 0.48, 0.85, 0.25, 0.42, 0.95, 4);
  addStrawTuft(root, M, -0.96, 0.72, -0.44, -0.85, 0.20, -0.40, 0.95, 4);

  addGroundStrawClusters(root, M, [
    { x: -0.94, z: 0.76, ry: 0.45 },
    { x: 0.14, z: 1.18, ry: -0.25 },
    { x: 1.02, z: 0.58, ry: 1.05 },
    { x: 0.88, z: -0.78, ry: -0.65 },
    { x: -0.72, z: -0.96, ry: 0.85 },
  ]);

  addFlowers(root, M, [
    { x: -1.16, z: 0.42, h: 0.34, mat: M.poppyMat },
    { x: -1.04, z: 0.62, h: 0.26, mat: M.chamomileMat, centerMat: M.chamCenterMat },
    { x: 1.12, z: -0.34, h: 0.30, mat: M.cornflowerMat },
  ]);

  // Соломенная фермерская шляпа с красной лентой, небрежно оставленная сверху на стоячем тюке!
  const hat = new THREE.Group();
  hat.position.set(0.16, 1.84, 0.12);
  hat.rotation.set(0.06, -0.42, -0.05);
  // Широкие поля шляпы (слегка изогнутый диск)
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.48, 0.032, 18), M.strawTuftMat);
  brim.position.y = 0.018;
  hat.add(brim);
  // Тулья шляпы
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.20, 14), M.strawWrapMat);
  crown.position.y = 0.12;
  hat.add(crown);
  const crownTop = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.42), M.strawWrapMat);
  crownTop.scale.set(1.0, 0.35, 1.0);
  crownTop.position.y = 0.215;
  hat.add(crownTop);
  // Красная тканевая лента вокруг тульи
  const ribbon = new THREE.Mesh(new THREE.CylinderGeometry(0.254, 0.265, 0.055, 14), M.ribbonMat);
  ribbon.position.y = 0.062;
  hat.add(ribbon);
  root.add(hat);

  return root;
}

/**
 * Вариант 4: Двойная пара тюков — крупный основной рулон + второй рулон поменьше рядом под углом
 */
function buildVariant4_DoubleStack(M) {
  const root = new THREE.Group();

  // Основной лежачий тюк сдвинут влево-назад
  const mainBale = buildRollCore(M, { radius: 0.96, halfLen: 0.84, twineOffsets: [-0.46, 0.0, 0.46], knotAngle: 0.5 });
  mainBale.position.set(-0.56, 0.91, -0.22);
  mainBale.rotation.y = 0.20;
  root.add(mainBale);

  // Второй компактный стоячий тюк стоит справа-спереди с чистым зазором без пересечения
  const secondBale = buildRollCore(M, { radius: 0.76, halfLen: 0.70, twineOffsets: [-0.36, 0.36], knotAngle: 0.4 });
  secondBale.rotation.z = Math.PI / 2;
  secondBale.position.set(1.18, 0.67, 0.42);
  secondBale.rotation.y = -0.5;
  root.add(secondBale);

  addStrawTuft(mainBale, M, -0.68, 0.78, 0.45, -0.45, 0.72, 0.42, 0.95, 4);
  addStrawTuft(mainBale, M, 0.28, 0.92, -0.25, 0.20, 0.90, -0.25, 0.95, 4);
  addStrawTuft(root, M, 1.20, 1.34, 0.96, 0.20, 0.72, 0.62, 0.85, 4);
  addStrawTuft(root, M, 1.72, 1.32, 0.22, 0.68, 0.68, -0.15, 0.85, 4);

  addGroundStrawClusters(root, M, [
    { x: -1.12, z: 0.56, ry: 0.42 },
    { x: -0.28, z: 0.88, ry: -0.35 },
    { x: 0.46, z: 1.06, ry: 0.72 },
    { x: 1.56, z: 0.78, ry: 1.25 },
    { x: -0.62, z: -1.08, ry: 0.28 },
    { x: 0.66, z: -0.84, ry: -0.55 },
  ]);

  addFlowers(root, M, [
    { x: -1.18, z: 0.42, h: 0.30, mat: M.poppyMat },
    { x: 0.32, z: 1.12, h: 0.26, mat: M.cornflowerMat },
    { x: 1.62, z: 0.62, h: 0.28, mat: M.chamomileMat, centerMat: M.chamCenterMat },
  ]);

  return root;
}

export function buildFieldHayBale370(variantIdx, makeMat, tex370) {
  const M = makeHayBaleMats(makeMat, tex370);
  const idx = ((variantIdx % 4) + 4) % 4;
  if (idx === 0) return buildVariant1_Pitchfork(M);
  if (idx === 1) return buildVariant2_CleanAndRake(M);
  if (idx === 2) return buildVariant3_UprightHat(M);
  return buildVariant4_DoubleStack(M);
}

function makeCastleMats(makeMat, tex370) {
  const mat = tex370.createMatFactory(makeMat, 'castle370');
  return {
    sandMat: mat(0xffffff, 1, { rep: [2, 2] }),
    sandLightMat: mat(0xfff4da, 1, { rep: [1, 1] }),
    wetSandMat: mat(0xffffff, 2, { rep: [2, 2] }),
    recessMat: mat(0x7c5624, 0),
    woodMat: mat(0xa86f38, 0),
    flagMat: mat(0xffffff, 3),
    goldMat: mat(0xf6c93f, 0),
    shellMat: mat(0xffffff, 4),
    starMat: mat(0xf27244, 0),
    pebbleMat: mat(0xb8c0c4, 0),
    moatWaterMat: mat(0x52c4e8, 0),
  };
}

function addStarfish(parent, M, x, y, z, scale = 0.09, rx = 0, ry = 0, rz = 0) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.set(rx, ry, rz);
  const center = new THREE.Mesh(new THREE.SphereGeometry(scale * 0.42, 8, 6), M.starMat);
  center.scale.set(1.0, 0.45, 1.0);
  g.add(center);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const arm = new THREE.Mesh(new THREE.ConeGeometry(scale * 0.28, scale * 1.05, 6), M.starMat);
    arm.rotation.z = -Math.PI / 2;
    arm.rotation.y = -a;
    arm.scale.set(1.0, 1.0, 0.45);
    arm.position.set(Math.cos(a) * scale * 0.52, 0, Math.sin(a) * scale * 0.52);
    g.add(arm);
  }
  parent.add(g);
}

function addScallopShell(parent, M, x, y, z, scale = 0.085, rx = 0, ry = 0, rz = 0) {
  const sh = new THREE.Mesh(new THREE.SphereGeometry(scale, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.55), M.shellMat);
  sh.scale.set(1.15, 0.45, 1.0);
  sh.position.set(x, y, z);
  sh.rotation.set(rx, ry, rz);
  parent.add(sh);
}

function addWavyFlag(parent, M, x, y, z, poleH = 0.34, flagLen = 0.24, tiltX = 0, tiltZ = 0) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.set(tiltX, 0, tiltZ);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.014, poleH, 6), M.woodMat);
  pole.position.y = poleH * 0.5;
  g.add(pole);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), M.goldMat);
  knob.position.y = poleH + 0.01;
  g.add(knob);
  // Треугольный вымпел из 2 сегментов для лёгкой «волны» на ветру
  const seg1 = new THREE.Mesh(new THREE.BoxGeometry(flagLen * 0.55, 0.115, 0.014), M.flagMat);
  seg1.position.set(flagLen * 0.28, poleH - 0.065, 0.008);
  seg1.rotation.y = 0.14;
  g.add(seg1);
  const seg2 = new THREE.Mesh(new THREE.ConeGeometry(0.062, flagLen * 0.58, 4), M.flagMat);
  seg2.rotation.z = -Math.PI / 2;
  seg2.scale.set(1.0, 1.0, 0.25);
  seg2.position.set(flagLen * 0.78, poleH - 0.065, -0.012);
  seg2.rotation.y = -0.18;
  g.add(seg2);
  parent.add(g);
}

/**
 * СОСТОЯНИЕ 1: ЦЕЛЫЙ ПЕСОЧНЫЙ ЗАМОК (~1.7 м в диаметре, ~1.28 м в высоту с флагом)
 * - Насыпной холм + внешний песчаный вал-ров с неглубокой лужицей воды и песчаным мостиком
 * - Крепостная стена с зубцами-мерлонами, арочными воротами и лесенкой
 * - 4 угловые круглые башни с зубчатыми коронами, конусными крышами и окошками
 * - Высокая центральная цитадель-донжон с главным флажком
 * - Морская звезда, ракушки-гребешки и мелкие камешки-декор
 */
function buildSandcastleIntact370(M) {
  const root = new THREE.Group();

  // 1. Внешний вал-ров вокруг замка
  const outerRim = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.085, 8, 24), M.sandLightMat);
  outerRim.rotation.x = Math.PI / 2;
  outerRim.scale.set(1.0, 1.0, 0.52);
  outerRim.position.y = 0.032;
  root.add(outerRim);

  // Неглубокая голубая водичка внутри рва
  const moatWater = new THREE.Mesh(new THREE.RingGeometry(0.56, 0.73, 24), M.moatWaterMat);
  moatWater.rotation.x = -Math.PI / 2;
  moatWater.position.y = 0.022;
  root.add(moatWater);

  // Внутренний влажный песчаный холм-основание замка
  const mound = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.68, 0.14, 18), M.wetSandMat);
  mound.position.y = 0.07;
  root.add(mound);

  // Песчаный мостик через ров к главным воротам (+Z)
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.075, 0.36), M.sandMat);
  bridge.position.set(0, 0.045, 0.64);
  root.add(bridge);

  // 2. Главная квадратная стена крепости (y = 0.14 .. 0.48)
  const walls = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.36, 0.76), M.sandMat);
  walls.position.y = 0.31;
  root.add(walls);

  // Зубцы-мерлоны по верху всех 4 стен
  for (let side = 0; side < 4; side++) {
    const a = side * Math.PI * 0.5;
    for (const off of [-0.15, 0.0, 0.15]) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.078, 0.085), M.sandLightMat);
      const rx = Math.cos(a) * 0.34 - Math.sin(a) * off;
      const rz = Math.sin(a) * 0.34 + Math.cos(a) * off;
      m.position.set(rx, 0.525, rz);
      root.add(m);
    }
  }

  // Арочные главные ворота на передней стене (+Z)
  const gateFrame = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.25, 0.10), M.sandLightMat);
  gateFrame.position.set(0, 0.26, 0.38);
  root.add(gateFrame);

  const gateArch = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.10, 12, 1, false, 0, Math.PI), M.sandLightMat);
  gateArch.rotation.z = Math.PI / 2;
  gateArch.rotation.y = Math.PI / 2;
  gateArch.position.set(0, 0.385, 0.38);
  root.add(gateArch);

  const gateHole = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.19, 0.04), M.recessMat);
  gateHole.position.set(0, 0.235, 0.425);
  root.add(gateHole);

  const gateHoleArch = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.04, 10), M.recessMat);
  gateHoleArch.rotation.x = Math.PI / 2;
  gateHoleArch.position.set(0, 0.33, 0.425);
  root.add(gateHoleArch);

  // 3. 4 угловые круглые башни (передние с конусными крышами и флажками, задние с зубчатой короной)
  const corners = [
    { x: -0.39, z: 0.39, h: 0.56, cone: true, flag: false },
    { x: 0.39, z: 0.39, h: 0.56, cone: true, flag: false },
    { x: -0.39, z: -0.39, h: 0.62, cone: false, flag: true },
    { x: 0.39, z: -0.39, h: 0.58, cone: true, flag: false },
  ];
  for (const c of corners) {
    const tw = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.18, c.h, 14), M.sandMat);
    tw.position.set(c.x, 0.12 + c.h * 0.5, c.z);
    root.add(tw);

    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.168, 0.150, 0.07, 14), M.sandLightMat);
    collar.position.set(c.x, 0.12 + c.h + 0.02, c.z);
    root.add(collar);

    // 6 зубчиков-мерлонов по кругу башни
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      const mb = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.064, 0.062), M.sandLightMat);
      mb.position.set(c.x + Math.cos(a) * 0.132, 0.12 + c.h + 0.082, c.z + Math.sin(a) * 0.132);
      mb.rotation.y = -a;
      root.add(mb);
    }

    if (c.cone) {
      const roof = new THREE.Mesh(new THREE.ConeGeometry(0.142, 0.24, 12), M.sandMat);
      roof.position.set(c.x, 0.12 + c.h + 0.16, c.z);
      root.add(roof);
    }
    if (c.flag) {
      addWavyFlag(root, M, c.x, 0.12 + c.h + 0.05, c.z, 0.26, 0.19, 0.04, -0.05);
    }

    // Узкое арочное окошко наружу
    const angOut = Math.atan2(c.x, c.z);
    const win = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.11, 0.03), M.recessMat);
    win.position.set(c.x + Math.sin(angOut) * 0.152, 0.12 + c.h * 0.62, c.z + Math.cos(angOut) * 0.152);
    win.rotation.y = angOut;
    root.add(win);
  }

  // 4. Высокая центральная башня-донжон (y = 0.48 .. 0.96 + главный флажок)
  const keepBase = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.42, 14), M.sandMat);
  keepBase.position.y = 0.66;
  root.add(keepBase);

  const keepCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.225, 0.085, 14), M.sandLightMat);
  keepCrown.position.y = 0.90;
  root.add(keepCrown);

  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2;
    const mb = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.075, 0.072), M.sandLightMat);
    mb.position.set(Math.cos(a) * 0.205, 0.975, Math.sin(a) * 0.205);
    mb.rotation.y = -a;
    root.add(mb);
  }

  const keepRoof = new THREE.Mesh(new THREE.ConeGeometry(0.20, 0.26, 14), M.sandMat);
  keepRoof.position.y = 1.04;
  root.add(keepRoof);

  // Окошко донжона спереди
  const kWin = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.13, 0.035), M.recessMat);
  kWin.position.set(0, 0.72, 0.232);
  root.add(kWin);

  // Главный волнистый флажок на самой вершине замка
  addWavyFlag(root, M, 0, 1.15, 0, 0.34, 0.26, 0.03, 0.02);

  // 5. Пляжный декор: морская звезда на переднем валу + ракушки на стенах и у мостика
  addStarfish(root, M, 0.48, 0.085, 0.62, 0.095, 0.15, 0.4, -0.1);
  addScallopShell(root, M, -0.42, 0.082, 0.64, 0.08, 0.1, 0.5, 0);
  addScallopShell(root, M, 0.0, 0.49, 0.42, 0.062, Math.PI / 2, 0, 0);
  addScallopShell(root, M, -0.68, 0.078, -0.32, 0.078, 0.08, -0.7, 0);
  addScallopShell(root, M, 0.64, 0.078, -0.44, 0.075, 0.08, 1.1, 0);

  return root;
}

/**
 * СОСТОЯНИЕ 2: РАЗРУШЕННЫЙ ПЕСОЧНЫЙ ЗАМОК (после того как игрок его сломал!)
 * - Осевшая неровная куча влажного песка вместо стен и башен
 * - 2 обломка полуразрушенных угловых башенок и отвалившиеся комья песка вокруг
 * - Погнутый, воткнутый набок флажок, торчащий из песчаной кучи
 * - Рассыпанные ракушки и перевёрнутая морская звезда
 */
function buildSandcastleRuined370(M) {
  const root = new THREE.Group();

  // Полузасыпанный внешний вал-ров
  const outerRim = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.072, 8, 22), M.sandLightMat);
  outerRim.rotation.x = Math.PI / 2;
  outerRim.scale.set(1.02, 0.96, 0.36);
  outerRim.position.y = 0.022;
  root.add(outerRim);

  // Осевшие песчаные кучи-насыпи (более плоские, чтобы обломки стен и башен чётко выступали сверху!)
  const mainHeap = new THREE.Mesh(new THREE.SphereGeometry(0.66, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), M.wetSandMat);
  mainHeap.scale.set(1.06, 0.25, 1.00);
  mainHeap.position.set(0.0, 0.008, 0.0);
  root.add(mainHeap);

  const sideHeap1 = new THREE.Mesh(new THREE.SphereGeometry(0.40, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), M.sandMat);
  sideHeap1.scale.set(1.12, 0.34, 0.96);
  sideHeap1.position.set(-0.24, 0.01, 0.22);
  root.add(sideHeap1);

  const sideHeap2 = new THREE.Mesh(new THREE.SphereGeometry(0.36, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), M.sandLightMat);
  sideHeap2.scale.set(1.04, 0.36, 1.08);
  sideHeap2.position.set(0.28, 0.01, -0.18);
  root.add(sideHeap2);

  // Остаток сломанной угловой башни слева-сзади с 3 уцелевшими зубцами
  const stump1 = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.175, 0.30, 12), M.sandMat);
  stump1.position.set(-0.34, 0.19, -0.28);
  stump1.rotation.set(0.16, 0.25, 0.22);
  root.add(stump1);
  for (let k = 0; k < 3; k++) {
    const a = k * 1.15 - 0.5;
    const mb = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.062, 0.062), M.sandLightMat);
    mb.position.set(-0.37 + Math.cos(a) * 0.11, 0.345, -0.26 + Math.sin(a) * 0.11);
    mb.rotation.set(0.16, -a, 0.22);
    root.add(mb);
  }

  // Надломленный кусок передней стены с остатком арки
  const wallStub = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.17, 0.12), M.sandMat);
  wallStub.position.set(-0.14, 0.17, 0.26);
  wallStub.rotation.set(0.28, -0.22, -0.12);
  root.add(wallStub);

  // Упавшая на бок конусная макушка башни лежит на переднем-правом склоне
  const fallenCone = new THREE.Mesh(new THREE.ConeGeometry(0.145, 0.26, 12), M.sandLightMat);
  fallenCone.position.set(0.36, 0.17, 0.24);
  fallenCone.rotation.set(1.22, 0.55, -0.35);
  root.add(fallenCone);

  // Второй опрокинутый барабан башни справа-сзади
  const fallenDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.135, 0.22, 10), M.sandMat);
  fallenDrum.position.set(0.34, 0.16, -0.24);
  fallenDrum.rotation.set(-0.95, 0.4, 0.65);
  root.add(fallenDrum);

  // Отбитые комья песка и зубцы-мерлоны разбросаны сверху и вокруг
  const clods = [
    { x: -0.54, y: 0.06, z: 0.42, sx: 0.11, sy: 0.07, sz: 0.095, ry: 0.4 },
    { x: 0.10, y: 0.11, z: 0.48, sx: 0.13, sy: 0.075, sz: 0.11, ry: 1.1 },
    { x: 0.58, y: 0.06, z: 0.14, sx: 0.10, sy: 0.065, sz: 0.09, ry: -0.6 },
    { x: -0.58, y: 0.06, z: -0.18, sx: 0.12, sy: 0.07, sz: 0.10, ry: 0.8 },
    { x: 0.18, y: 0.09, z: -0.52, sx: 0.11, sy: 0.065, sz: 0.10, ry: -0.9 },
    { x: -0.02, y: 0.18, z: -0.04, sx: 0.12, sy: 0.085, sz: 0.11, ry: 0.3 },
    { x: 0.16, y: 0.16, z: 0.08, sx: 0.085, sy: 0.075, sz: 0.085, ry: 0.7 },
  ];
  for (const cl of clods) {
    const chunk = new THREE.Mesh(new THREE.DodecahedronGeometry(1.0, 0), M.sandLightMat);
    chunk.scale.set(cl.sx, cl.sy, cl.sz);
    chunk.position.set(cl.x, cl.y, cl.z);
    chunk.rotation.y = cl.ry;
    root.add(chunk);
  }

  // Главный флажок погнут и торчит набок из вершины песчаной кучи
  addWavyFlag(root, M, 0.02, 0.17, -0.02, 0.38, 0.25, 0.32, -0.58);

  // Второй флажок упал рядом со сломанной башенкой
  addWavyFlag(root, M, -0.32, 0.16, 0.08, 0.26, 0.19, 0.65, 0.82);

  // Рассыпанные ракушки и морская звезда
  addStarfish(root, M, 0.48, 0.075, 0.56, 0.095, 0.22, 1.1, 0.18);
  addScallopShell(root, M, -0.28, 0.15, 0.38, 0.075, 0.35, 0.8, 0.2);
  addScallopShell(root, M, 0.14, 0.17, -0.26, 0.072, -0.25, -0.6, 0.25);
  addScallopShell(root, M, -0.56, 0.065, 0.58, 0.078, 0.12, 0.3, 0);

  return root;
}

export function buildDestructibleSandcastle370(makeMat, tex370) {
  const M = makeCastleMats(makeMat, tex370);
  const group = new THREE.Group();
  const intactGroup = buildSandcastleIntact370(M);
  const ruinedGroup = buildSandcastleRuined370(M);
  ruinedGroup.visible = false;
  group.add(intactGroup);
  group.add(ruinedGroup);
  return { group, intactGroup, ruinedGroup };
}


/**
 * Анимируемая полевая ворона v3.7.0 с переключением сложенных / расправленных крыльев и живыми шарнирами.
 */
export function buildFieldCrow370(makeMat, tex370) {
  const mat = tex370.createMatFactory(makeMat, 'fauna370');
  const root = new THREE.Group();

  const featherMat = mat(0xffffff, 1, { rep: [1, 1] });
  const wingTipMat = mat(0xc8d2e4, 1, { rep: [1, 1] });
  const chestMat = mat(0xdde4f2, 1, { rep: [1, 1] });
  const beakMat = mat(0xe6a832, 0);
  const beakTipMat = mat(0x4b4642, 0);
  const legMat = mat(0xc8882e, 0);
  const scleraMat = mat(0xfffbe6, 0);
  const pupilMat = mat(0x161820, 0);

  const bodyRoot = new THREE.Group();
  bodyRoot.position.y = 0.23;
  bodyRoot.rotation.x = -0.22;
  root.add(bodyRoot);

  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.115, 12, 8), featherMat);
  torso.scale.set(0.92, 0.88, 1.48);
  bodyRoot.add(torso);

  const chest = new THREE.Mesh(new THREE.SphereGeometry(0.092, 10, 8), chestMat);
  chest.scale.set(0.86, 0.88, 0.92);
  chest.position.set(0, -0.015, 0.085);
  bodyRoot.add(chest);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.072, 0.085, 8), featherMat);
  neck.position.set(0, 0.072, 0.115);
  neck.rotation.x = 0.28;
  bodyRoot.add(neck);

  const head = new THREE.Group();
  head.position.set(0, 0.125, 0.145);
  head.rotation.x = 0.22;
  bodyRoot.add(head);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.074, 10, 8), featherMat);
  skull.scale.set(0.95, 0.92, 1.06);
  head.add(skull);

  for (let i = 0; i < 2; i++) {
    const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.055, 5), featherMat);
    tuft.position.set(0, 0.068 - i * 0.008, -0.018 - i * 0.022);
    tuft.rotation.x = -0.72 - i * 0.22;
    head.add(tuft);
  }

  for (const sx of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.021, 8, 6), scleraMat);
    eye.position.set(sx * 0.056, 0.016, 0.036);
    head.add(eye);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.012, 6, 5), pupilMat);
    pupil.position.set(sx * 0.067, 0.017, 0.044);
    head.add(pupil);
  }

  const upperBeak = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.115, 6), beakMat);
  upperBeak.rotation.x = Math.PI / 2 + 0.08;
  upperBeak.scale.set(0.82, 1.0, 0.72);
  upperBeak.position.set(0, 0.004, 0.112);
  head.add(upperBeak);

  const lowerBeak = new THREE.Mesh(new THREE.ConeGeometry(0.021, 0.088, 6), beakTipMat);
  lowerBeak.rotation.x = Math.PI / 2 + 0.02;
  lowerBeak.scale.set(0.75, 1.0, 0.55);
  lowerBeak.position.set(0, -0.014, 0.095);
  head.add(lowerBeak);

  const tailGroup = new THREE.Group();
  tailGroup.position.set(0, -0.008, -0.145);
  tailGroup.rotation.x = -0.22;
  bodyRoot.add(tailGroup);
  for (let i = -2; i <= 2; i++) {
    const feather = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.012, 0.175), i % 2 === 0 ? featherMat : wingTipMat);
    feather.position.set(i * 0.020, 0, -0.082);
    feather.rotation.y = -i * 0.12;
    tailGroup.add(feather);
  }

  // Сложенные крылья (для земли)
  const foldedWings = new THREE.Group();
  bodyRoot.add(foldedWings);
  for (const sx of [-1, 1]) {
    const folded = new THREE.Mesh(new THREE.SphereGeometry(0.088, 10, 8), wingTipMat);
    folded.scale.set(0.38, 0.72, 1.58);
    folded.position.set(sx * 0.108, 0.010, -0.030);
    folded.rotation.y = -sx * 0.08;
    folded.rotation.x = -0.10;
    foldedWings.add(folded);
  }

  // Расправленные крылья с шарнирами (для полёта)
  const flyingWings = new THREE.Group();
  flyingWings.visible = false;
  bodyRoot.add(flyingWings);

  const wShape = new THREE.Shape();
  wShape.moveTo(0.0, 0.065);
  wShape.quadraticCurveTo(0.16, 0.095, 0.34, 0.045);
  wShape.quadraticCurveTo(0.38, 0.01, 0.33, -0.055);
  wShape.quadraticCurveTo(0.18, -0.095, 0.0, -0.068);
  wShape.closePath();
  const wGeo = new THREE.ExtrudeGeometry(wShape, { depth: 0.022, bevelEnabled: false, curveSegments: 8 });
  wGeo.rotateX(-Math.PI / 2);

  let leftWing = null;
  let rightWing = null;
  for (const sx of [-1, 1]) {
    const wingPivot = new THREE.Group();
    wingPivot.position.set(sx * 0.092, 0.028, 0.025);
    const wingMesh = new THREE.Mesh(wGeo, featherMat);
    wingMesh.scale.x = sx;
    wingMesh.position.y = -0.01;
    wingPivot.add(wingMesh);

    for (let f = 0; f < 5; f++) {
      const fan = (f - 2.0) * 0.15;
      const tip = new THREE.Mesh(new THREE.SphereGeometry(0.058, 6, 5), f % 2 === 0 ? featherMat : wingTipMat);
      tip.scale.set(1.25, 0.16, 0.28);
      tip.position.set(sx * (0.35 + Math.cos(fan) * 0.02), 0.004, -0.005 + (f - 2.0) * 0.028);
      tip.rotation.y = -sx * (0.12 + fan);
      wingPivot.add(tip);
    }
    flyingWings.add(wingPivot);
    if (sx < 0) leftWing = wingPivot; else rightWing = wingPivot;
  }

  // Лапки (единая группа, поджимается в полёте)
  const legsGroup = new THREE.Group();
  legsGroup.position.set(0, 0.16, 0.01);
  root.add(legsGroup);
  for (const sx of [-1, 1]) {
    const leg = new THREE.Group();
    leg.position.set(sx * 0.044, 0, 0);
    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.009, 0.155, 6), legMat);
    shin.position.y = -0.075;
    leg.add(shin);
    for (const ta of [-0.42, 0.0, 0.42]) {
      const toe = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.008, 0.068, 5), legMat);
      toe.rotation.x = Math.PI / 2;
      toe.rotation.z = -ta;
      toe.position.set(Math.sin(ta) * 0.032, -0.152, Math.cos(ta) * 0.034);
      leg.add(toe);
    }
    const backToe = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.008, 0.046, 5), legMat);
    backToe.rotation.x = Math.PI / 2;
    backToe.position.set(0, -0.152, -0.024);
    leg.add(backToe);
    legsGroup.add(leg);
  }

  return { group: root, bodyRoot, head, foldedWings, flyingWings, leftWing, rightWing, legsGroup };
}

let _bfForeGeo = null;
let _bfHindGeo = null;
function _getButterflyWingGeos() {
  if (_bfForeGeo && _bfHindGeo) return { foreGeo: _bfForeGeo, hindGeo: _bfHindGeo };
  const makeWingGeo = (pts) => {
    const shape = new THREE.Shape();
    shape.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) {
      shape.quadraticCurveTo(pts[i][0], pts[i][1], pts[i][2], pts[i][3]);
    }
    shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.006, bevelEnabled: false, curveSegments: 8 });
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    const uv = geo.attributes.uv;
    let minX = 1e9, maxX = -1e9, minZ = 1e9, maxZ = -1e9;
    for (let i = 0; i < pos.count; i++) {
      const px = pos.getX(i), pz = pos.getZ(i);
      if (px < minX) minX = px; if (px > maxX) maxX = px;
      if (pz < minZ) minZ = pz; if (pz > maxZ) maxZ = pz;
    }
    const dx = Math.max(1e-4, maxX - minX);
    const dz = Math.max(1e-4, maxZ - minZ);
    for (let i = 0; i < pos.count; i++) {
      uv.setXY(i, (pos.getX(i) - minX) / dx, (pos.getZ(i) - minZ) / dz);
    }
    uv.needsUpdate = true;
    return geo;
  };
  _bfForeGeo = makeWingGeo([
    [0.0, 0.0],
    [0.055, 0.085, 0.135, 0.095],
    [0.165, 0.075, 0.145, 0.005],
    [0.115, -0.025, 0.0, -0.015],
  ]);
  _bfHindGeo = makeWingGeo([
    [0.0, -0.01],
    [0.085, -0.012, 0.115, -0.068],
    [0.098, -0.125, 0.032, -0.115],
    [0.008, -0.095, 0.0, -0.02],
  ]);
  return { foreGeo: _bfForeGeo, hindGeo: _bfHindGeo };
}

/**
 * Анимируемая бабочка v3.7.0 (speciesIdx: 0 = Монарх, 1 = Голубянка, 2 = Лимонница)
 */
export function buildButterfly370(speciesIdx, makeMat, tex370) {
  const mat = tex370.createMatFactory(makeMat, 'fauna370');
  const wingTexId = 2 + (((speciesIdx % 3) + 3) % 3);
  const root = new THREE.Group();
  const bodyMat = mat(0x2d2420, 0);
  const wingMat = mat(0xffffff, wingTexId, { doubleSide: true });

  const thorax = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), bodyMat);
  thorax.scale.set(0.85, 0.90, 1.45);
  thorax.position.set(0, 0, 0.01);
  root.add(thorax);

  const abdomen = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.009, 0.095, 6), bodyMat);
  abdomen.rotation.x = Math.PI / 2 + 0.14;
  abdomen.position.set(0, -0.008, -0.058);
  root.add(abdomen);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.020, 8, 6), bodyMat);
  head.position.set(0, 0.008, 0.048);
  root.add(head);

  for (const sx of [-1, 1]) {
    const antCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx * 0.008, 0.018, 0.058),
      new THREE.Vector3(sx * 0.028, 0.048, 0.092),
      new THREE.Vector3(sx * 0.046, 0.065, 0.118),
    ]);
    root.add(new THREE.Mesh(new THREE.TubeGeometry(antCurve, 6, 0.0032, 4, false), bodyMat));
  }

  const { foreGeo, hindGeo } = _getButterflyWingGeos();
  let leftWing = null;
  let rightWing = null;
  for (const sx of [-1, 1]) {
    const wp = new THREE.Group();
    wp.position.set(sx * 0.012, 0.005, 0.012);
    wp.scale.x = sx;
    wp.add(new THREE.Mesh(foreGeo, wingMat));
    const hw = new THREE.Mesh(hindGeo, wingMat);
    hw.position.y = -0.003;
    wp.add(hw);
    root.add(wp);
    if (sx < 0) leftWing = wp; else rightWing = wp;
  }

  return { group: root, leftWing, rightWing };
}


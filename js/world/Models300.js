// Высокодетализированные одобренные 3D-модели v3.0.0:
// 1. GTA: San Andreas — NRG-500 (v4)
// 2. Обновлённый открытый павильон «МАГАЗИН» с 3D-эмблемой мешка монет
// 3. Обновлённый «Деревенский колодец» с полыми вёдрами с водой, мхом и флюгером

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


export function buildNrg500_300(makeMat, tex300) {
  const mat = tex300.createMatFactory(makeMat, 'nrg500');
/**
 * Профилированная деталь с фаской и аккуратной UV-проекцией по X/Y.
 */
function makeExtrudedProfile(points, depth, bevel = 0.022, normalizeUv = true) {
  const shape = new THREE.Shape();
  shape.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) shape.lineTo(points[i][0], points[i][1]);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
    curveSegments: 8,
  });
  geo.translate(0, 0, -depth * 0.5);

  if (normalizeUv) {
    geo.computeBoundingBox();
    const bb = geo.boundingBox;
    const dx = Math.max(1e-4, bb.max.x - bb.min.x);
    const dy = Math.max(1e-4, bb.max.y - bb.min.y);
    const pos = geo.attributes.position;
    const uv = geo.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      const u = (pos.getX(i) - bb.min.x) / dx;
      const v = (pos.getY(i) - bb.min.y) / dy;
      uv.setXY(i, u, v);
    }
    uv.needsUpdate = true;
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Создаёт объёмный скульптурный корпус (лофтинг) по массиву поперечных сечений.
 * Каждый элемент rings[i] — массив из N точек [x, y, z] по замкнутому или открытому контуру.
 */
function makeLoftedMesh(rings, closedRing = true, capEnds = true) {
  const nRings = rings.length;
  const nPts = rings[0].length;
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let i = 0; i < nRings; i++) {
    const u = i / Math.max(1, nRings - 1);
    for (let j = 0; j < nPts; j++) {
      const p = rings[i][j];
      positions.push(p[0], p[1], p[2]);
      const v = j / Math.max(1, closedRing ? nPts : (nPts - 1));
      uvs.push(u, v);
    }
  }

  const segCount = closedRing ? nPts : (nPts - 1);
  for (let i = 0; i < nRings - 1; i++) {
    for (let j = 0; j < segCount; j++) {
      const jNext = (j + 1) % nPts;
      const a = i * nPts + j;
      const b = (i + 1) * nPts + j;
      const c = (i + 1) * nPts + jNext;
      const d = i * nPts + jNext;
      indices.push(a, b, c, a, c, d);
    }
  }

  if (capEnds && closedRing) {
    // Заглушка первого торца
    let cx0 = 0, cy0 = 0, cz0 = 0;
    for (let j = 0; j < nPts; j++) {
      cx0 += rings[0][j][0]; cy0 += rings[0][j][1]; cz0 += rings[0][j][2];
    }
    const c0Idx = positions.length / 3;
    positions.push(cx0 / nPts, cy0 / nPts, cz0 / nPts);
    uvs.push(0, 0.5);
    for (let j = 0; j < nPts; j++) {
      const jNext = (j + 1) % nPts;
      indices.push(c0Idx, jNext, j);
    }
    // Заглушка последнего торца
    let cx1 = 0, cy1 = 0, cz1 = 0;
    const base = (nRings - 1) * nPts;
    for (let j = 0; j < nPts; j++) {
      cx1 += rings[nRings - 1][j][0]; cy1 += rings[nRings - 1][j][1]; cz1 += rings[nRings - 1][j][2];
    }
    const c1Idx = positions.length / 3;
    positions.push(cx1 / nPts, cy1 / nPts, cz1 / nPts);
    uvs.push(1, 0.5);
    for (let j = 0; j < nPts; j++) {
      const jNext = (j + 1) % nPts;
      indices.push(c1Idx, base + j, base + jNext);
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
 * Генерирует овал/скруглённый профиль в плоскости YZ для станции лофтинга.
 */
function makeOvalRing(x, yCenter, yRad, zHalf, topFlat = 0.0, botFlat = 0.0, n = 12) {
  const pts = [];
  for (let k = 0; k < n; k++) {
    const a = Math.PI + (k / n) * Math.PI * 2;
    let cy = Math.cos(a);
    let cz = Math.sin(a);
    if (cy > 0 && topFlat > 0) cy = Math.pow(cy, 1.0 - topFlat * 0.45);
    if (cy < 0 && botFlat > 0) cy = -Math.pow(-cy, 1.0 - botFlat * 0.45);
    pts.push([x, yCenter + cy * yRad, cz * zHalf]);
  }
  return pts;
}

/**
 * Скульптурная мультяшная 3D-модель NRG-500 из GTA: San Andreas v2
 * (строго по референсам: сине-голубая ливрея, минимум стикеров, массивная алюминиевая рама,
 *  банановый маятник с верхней дугой, белый моноамортизатор, правый серебристый глушитель +
 *  двойные трубы под хвостом, наклонный полупрозрачный гоночный ветровик).
 */
function buildNrg500({ parkedTilt = true } = {}) {
  const root = new THREE.Group();
  const bike = new THREE.Group();
  root.add(bike);

  // Текстурированные объёмные материалы (никакой плоской заливки!)
  const fairingSideMat = mat(0xffffff, 1);
  const fairingSideLeftMat = mat(0xffffff, 11);
  const noseCowlMat = mat(0xffffff, 2);
  const tireMat = mat(0xffffff, 3);
  const brushedAluMat = mat(0xffffff, 4);
  const gpBlueMat = mat(0xffffff, 5);
  const iceBlueMat = mat(0xffffff, 6);
  const brakeDiscMat = mat(0xffffff, 7);
  const radiatorMat = mat(0xffffff, 8);
  const windscreenMat = mat(0xffffff, 9, { opacity: 0.62, doubleSide: true });
  const tailCowlMat = mat(0xffffff, 10);

  const goldMat = mat(0xe0ad34, 4);
  const chromeMat = mat(0xeef2f6, 4);
  const darkMetalMat = mat(0xffffff, 15);
  const deepVentMat = mat(0x121820, 0);
  const seatMat = mat(0xffffff, 13);
  const whiteSpringMat = mat(0xebeae4, 0);
  const rimBlueMat = mat(0xffffff, 12);
  const headlightMat = mat(0xffffff, 14);
  const tailLightMat = mat(0xdc2824, 0);

  const wheelR = 0.33;
  const frontX = 0.72;
  const rearX = -0.68;

  // 1. ГОНОЧНЫЕ НИЗКОПРОФИЛЬНЫЕ КОЛЁСА (большие 17" синие 5-спицевые диски + низкопрофильные широкие полуслики WLF!)
  function buildWheel(isRear) {
    const wg = new THREE.Group();
    const tubeR = isRear ? 0.062 : 0.052;
    const majorR = wheelR - tubeR;
    const widthScale = isRear ? 1.58 : 1.18;

    // Низкопрофильная широкая гоночная шина (не толстый бублик!)
    const tire = new THREE.Mesh(new THREE.TorusGeometry(majorR, tubeR, 16, 32), tireMat);
    tire.scale.set(1.0, 1.0, widthScale);
    wg.add(tire);

    // Большой открытый синий литой обод (как на референсах GTA:SA!)
    const rimR = majorR - tubeR * 0.72;
    const rim = new THREE.Mesh(new THREE.TorusGeometry(rimR, 0.020, 10, 28), rimBlueMat);
    rim.scale.set(1.0, 1.0, isRear ? 1.45 : 1.15);
    wg.add(rim);

    // Широкая внутренняя полка обода (deep-dish barrel)
    const barrelW = isRear ? 0.155 : 0.100;
    const innerLip = new THREE.Mesh(new THREE.CylinderGeometry(rimR - 0.008, rimR - 0.008, barrelW, 24, 1, true), rimBlueMat);
    innerLip.rotation.x = Math.PI / 2;
    innerLip.material.side = THREE.DoubleSide;
    wg.add(innerLip);

    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.050, 0.050, isRear ? 0.175 : 0.130, 12), brushedAluMat);
    hub.rotation.x = Math.PI / 2;
    wg.add(hub);

    // 5 тонких изящных спортивных спиц с наклоном (открытый просвет диска как на фото!)
    const spokeLen = rimR - 0.042;
    for (let k = 0; k < 5; k++) {
      const ang = (k / 5) * Math.PI * 2;
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(spokeLen, 0.025, isRear ? 0.028 : 0.022), rimBlueMat);
      spoke.position.set(Math.cos(ang) * (spokeLen * 0.5 + 0.028), Math.sin(ang) * (spokeLen * 0.5 + 0.028), 0);
      spoke.rotation.z = ang + 0.10;
      wg.add(spoke);
    }

    if (!isRear) {
      for (const s of [-1, 1]) {
        const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.188, 0.188, 0.009, 22), brakeDiscMat);
        disc.rotation.x = Math.PI / 2;
        disc.position.z = s * 0.064;
        wg.add(disc);
      }
    } else {
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.142, 0.142, 0.009, 20), brakeDiscMat);
      disc.rotation.x = Math.PI / 2;
      disc.position.z = 0.088;
      wg.add(disc);
      const sprocket = new THREE.Mesh(new THREE.CylinderGeometry(0.132, 0.132, 0.011, 18), darkMetalMat);
      sprocket.rotation.x = Math.PI / 2;
      sprocket.position.z = -0.094;
      wg.add(sprocket);
    }
    return wg;
  }

  const frontWheel = buildWheel(false);
  frontWheel.position.set(frontX, wheelR, 0);
  bike.add(frontWheel);

  const rearWheel = buildWheel(true);
  rearWheel.position.set(rearX, wheelR, 0);
  bike.add(rearWheel);

  // 2. ПЕРЕДНЯЯ ВИЛКА-ПЕРЕВЁРТЫШ (золотые перья + хромированные штоки + суппорты + объёмное крыло)
  const forkAngle = 0.42;
  for (const s of [-1, 1]) {
    const zOff = s * 0.112;
    const lower = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.35, 10), chromeMat);
    lower.position.set(frontX - 0.055, wheelR + 0.14, zOff);
    lower.rotation.z = forkAngle;
    bike.add(lower);

    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.030, 0.42, 10), goldMat);
    upper.position.set(frontX - 0.205, wheelR + 0.47, zOff);
    upper.rotation.z = forkAngle;
    bike.add(upper);

    const caliper = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.092, 0.044), darkMetalMat);
    caliper.position.set(frontX - 0.11, wheelR + 0.06, s * 0.084);
    caliper.rotation.z = 0.35;
    bike.add(caliper);
  }

  // Объёмное переднее крыло (плотно охватывает переднее колесо, как на 1000039296.jpg)
  const fenderRings = [];
  for (let i = 0; i <= 7; i++) {
    const t = i / 7;
    const ang = 0.25 + t * 1.48; // от задней части колеса к переднему клюву
    const r = wheelR + 0.026;
    const cx = frontX + Math.cos(ang) * r;
    const cy = wheelR + Math.sin(ang) * r;
    const halfW = 0.092 - Math.abs(t - 0.45) * 0.024;
    const drop = 0.045 + (1.0 - t) * 0.025;
    const nx = Math.cos(ang), ny = Math.sin(ang);
    fenderRings.push([
      [cx - nx * drop, cy - ny * drop, -halfW],
      [cx + nx * 0.018, cy + ny * 0.018, -halfW * 0.65],
      [cx + nx * 0.030, cy + ny * 0.030, 0],
      [cx + nx * 0.018, cy + ny * 0.018, halfW * 0.65],
      [cx - nx * drop, cy - ny * drop, halfW],
    ]);
  }
  const frontFender = new THREE.Mesh(makeLoftedMesh(fenderRings, false, false), gpBlueMat);
  frontFender.material.side = THREE.DoubleSide;
  bike.add(frontFender);

  // 3. МАССИВНАЯ СКУЛЬПТУРНАЯ АЛЮМИНИЕВАЯ РАМА (TWIN-SPAR + C-ОБРАЗНЫЙ ШАРНИР, как на обоих фото!)
  for (const s of [-1, 1]) {
    const zSpar = s * 0.162;
    // Главная диагональная балка рамы от рулевой колонки к шарниру маятника
    const sparPts = [
      [-0.22, 0.38],
      [-0.08, 0.38],
      [-0.04, 0.62],
      [0.42, 0.88],
      [0.40, 0.96],
      [-0.14, 0.72],
      [-0.24, 0.60],
    ];
    const sparGeo = makeExtrudedProfile(sparPts, 0.046, 0.012, true);
    const sparMesh = new THREE.Mesh(sparGeo, brushedAluMat);
    sparMesh.position.z = zSpar;
    bike.add(sparMesh);

    // Боковая подножка-подножка водителя (footpeg) на алюминиевом кронштейне
    const pegBracket = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.055, 0.018), brushedAluMat);
    pegBracket.position.set(-0.22, 0.42, s * 0.195);
    pegBracket.rotation.z = -0.35;
    bike.add(pegBracket);
    const peg = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.085, 8), darkMetalMat);
    peg.rotation.x = Math.PI / 2;
    peg.position.set(-0.25, 0.40, s * 0.235);
    bike.add(peg);
  }

  // Блок двигателя + открытый сотовый радиатор спереди за передним колесом
  const engineBlock = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.34, 0.26), darkMetalMat);
  engineBlock.position.set(0.06, 0.44, 0);
  bike.add(engineBlock);
  const crankcase = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.30, 12), brushedAluMat);
  crankcase.rotation.x = Math.PI / 2;
  crankcase.position.set(-0.08, 0.42, 0);
  bike.add(crankcase);

  const radiator = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.31, 0.24), [radiatorMat, darkMetalMat, darkMetalMat, darkMetalMat, darkMetalMat, darkMetalMat]);
  radiator.position.set(0.41, 0.45, 0);
  radiator.rotation.z = 0.28;
  bike.add(radiator);

  // 4. АЛЮМИНИЕВЫЙ БАНАНОВЫЙ МАЯТНИК С ВЕРХНЕЙ ДУГОЙ + БЕЛЫЙ МОНОАМОРТИЗАТОР (как на фото!)
  for (const s of [-1, 1]) {
    const zArm = s * 0.138;
    // Нижняя толстая балка маятника
    const lowerArm = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.082, 0.044), brushedAluMat);
    lowerArm.position.set(rearX + 0.28, wheelR + 0.055, zArm);
    lowerArm.rotation.z = 0.18;
    bike.add(lowerArm);

    // Верхняя изогнутая усиливающая дуга (truss/banana brace — чётко видна на 1000039296.jpg!)
    const brace1 = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.042, 0.036), brushedAluMat);
    brace1.position.set(rearX + 0.36, wheelR + 0.175, zArm);
    brace1.rotation.z = -0.18;
    bike.add(brace1);
    const brace2 = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.038, 0.036), brushedAluMat);
    brace2.position.set(rearX + 0.13, wheelR + 0.125, zArm);
    brace2.rotation.z = 0.56;
    bike.add(brace2);

    // Осевой блок натяжителя цепи на конце маятника
    const axleBlock = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.095, 0.054), brushedAluMat);
    axleBlock.position.set(rearX, wheelR, zArm);
    bike.add(axleBlock);
  }

  // Цепь привода по левому борту (-Z)
  const chainTop = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.022, 0.016), darkMetalMat);
  chainTop.position.set(rearX + 0.27, wheelR + 0.105, -0.098);
  chainTop.rotation.z = 0.14;
  bike.add(chainTop);
  const chainBot = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.020, 0.016), darkMetalMat);
  chainBot.position.set(rearX + 0.27, wheelR - 0.065, -0.098);
  chainBot.rotation.z = 0.20;
  bike.add(chainBot);

  // Центральный моноамортизатор с БЕЛОЙ ПРУЖИНОЙ (хорошо виден в проёме рамы на 1000039297.jpg!)
  const shockCore = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.28, 8), darkMetalMat);
  shockCore.position.set(-0.24, 0.54, 0);
  shockCore.rotation.z = -0.22;
  bike.add(shockCore);
  for (let k = 0; k < 5; k++) {
    const coil = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.010, 6, 12), whiteSpringMat);
    coil.rotation.x = Math.PI / 2;
    coil.rotation.y = -0.22;
    coil.position.set(-0.24 + (k - 2) * 0.008, 0.47 + k * 0.036, 0);
    bike.add(coil);
  }

  // 5. КАНОНИЧНЫЙ ВЫХЛОП NRG-500 (чистая соосная сборка СНАРУЖИ от маятника, без пересечений!)
  // А) Правый шлифованный серебристый глушитель (+Z) с двумя подводящими трубами и двумя соосными соплами (как на 1000039297.jpg!)
  const exhaustGroup = new THREE.Group();
  exhaustGroup.position.set(-0.62, 0.57, 0.228);
  exhaustGroup.rotation.set(0.0, -0.06, 0.98); // локальная +Y смотрит строго НАЗАД-ВВЕРХ (-X, +Y)!
  bike.add(exhaustGroup);

  // Две параллельные тёмно-стальные подводящие трубы (входят снизу-спереди в банку, как на референсе!)
  for (const dx of [-0.022, 0.022]) {
    const midPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.018, 0.34, 10), darkMetalMat);
    midPipe.position.set(dx, -0.28, -0.022);
    exhaustGroup.add(midPipe);
  }
  // Конусный переходник-коллектор перед банкой
  const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.036, 0.075, 14), brushedAluMat);
  cone.position.set(0, -0.14, 0);
  exhaustGroup.add(cone);

  // Главная цилиндрическая банка глушителя из шлифованного алюминия
  const sideCan = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.056, 0.34, 16), brushedAluMat);
  sideCan.position.set(0, 0.05, 0);
  exhaustGroup.add(sideCan);

  // Металлический крепёжный хомут посередине банки
  const clampBand = new THREE.Mesh(new THREE.CylinderGeometry(0.061, 0.061, 0.026, 16), darkMetalMat);
  clampBand.position.set(0, 0.04, 0);
  exhaustGroup.add(clampBand);

  // Задняя крышка-заглушка + два идеально соосных хромированных сопла
  const endCap = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.058, 0.024, 16), chromeMat);
  endCap.position.set(0, 0.23, 0);
  exhaustGroup.add(endCap);

  for (const dx of [-0.020, 0.020]) {
    const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.016, 0.055, 10), chromeMat);
    tip.position.set(dx, 0.262, 0);
    exhaustGroup.add(tip);
    const bore = new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.010, 0.012, 8), deepVentMat);
    bore.position.set(dx, 0.288, 0);
    exhaustGroup.add(bore);
  }

  // Б) Две хромированные выхлопные трубки прямо ПОД ХВОСТОМ (under-tail twin pipes!)
  for (const s of [-1, 1]) {
    const uPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.020, 0.022, 0.16, 10), chromeMat);
    uPipe.position.set(-1.01, 0.96, s * 0.038);
    uPipe.rotation.z = -1.28;
    bike.add(uPipe);
    const uBore = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.012, 8), deepVentMat);
    uBore.position.set(-1.088, 0.982, s * 0.038);
    uBore.rotation.z = -1.28;
    bike.add(uBore);
  }

  // 6. ОБЪЁМНЫЙ БОКОВОЙ ОБТЕКАТЕЛЬ (сине-голубой с 3D-углублениями жабр и минимальными стикерами)
  const fairingPts = [
    [-0.14, 0.21],
    [0.44, 0.23],
    [0.64, 0.42],
    [0.68, 0.68],
    [0.42, 0.78],
    [0.06, 0.64],
    [-0.10, 0.44],
  ];
  const fairingGeo = makeExtrudedProfile(fairingPts, 0.34, 0.034, true);
  // Назначаем отдельную текстуру для левого борта (-Z), чтобы 24/7 был спереди, а Roqit/Drillo/Ichifani — сзади и читались слева направо!
  const fairingBodyR = new THREE.Mesh(fairingGeo, [fairingSideMat, gpBlueMat]);
  bike.add(fairingBodyR);
  // Левая накладка-обшивка с зеркально-читаемой текстурой (выступает на 1мм на -Z)
  const fairingLeftGeo = makeExtrudedProfile(fairingPts, 0.008, 0.0, true);
  const fairingBodyL = new THREE.Mesh(fairingLeftGeo, [fairingSideLeftMat, gpBlueMat]);
  fairingBodyL.position.z = -0.203;
  bike.add(fairingBodyL);

  // Реальные 3D-углубления/рёбра воздухозаборников на обоих бортах (для объёма и обводки!)
  for (const s of [-1, 1]) {
    const v1 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.065, 0.022), deepVentMat);
    v1.position.set(0.32, 0.58, s * 0.194);
    v1.rotation.z = 0.12;
    bike.add(v1);
    const v2 = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.055, 0.022), deepVentMat);
    v2.position.set(0.29, 0.47, s * 0.194);
    v2.rotation.z = 0.24;
    bike.add(v2);
  }

  // 7. СКУЛЬПТУРНЫЙ НОСОВОЙ ОБТЕКАТЕЛЬ (светло-голубой конус + жёлтый №46 + узкая фара)
  const noseRings = [
    makeOvalRing(0.40, 0.78, 0.16, 0.20, 0.4, 0.2, 12),
    makeOvalRing(0.58, 0.80, 0.155, 0.21, 0.4, 0.2, 12),
    makeOvalRing(0.76, 0.78, 0.135, 0.185, 0.5, 0.3, 12),
    makeOvalRing(0.92, 0.74, 0.095, 0.135, 0.6, 0.4, 12),
    makeOvalRing(0.98, 0.72, 0.055, 0.095, 0.6, 0.5, 12),
  ];
  const noseMesh = new THREE.Mesh(makeLoftedMesh(noseRings, true, true), noseCowlMat);
  bike.add(noseMesh);

  // Тёмная нижняя губа воздухозаборника под носом
  const noseChin = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.05, 0.22), gpBlueMat);
  noseChin.position.set(0.78, 0.66, 0);
  noseChin.rotation.z = 0.20;
  bike.add(noseChin);

  // Наклейка №46 впечена прямо в текстуру носа (без выступающего квадрата!)

  // Узкая скошенная гоночная фара под №46
  const headlight = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.052, 0.155), headlightMat);
  headlight.position.set(0.968, 0.725, 0);
  headlight.rotation.z = 0.42;
  bike.add(headlight);

  // 8. ПРАВИЛЬНЫЙ НАКЛОННЫЙ ПОЛУПРОЗРАЧНЫЙ ГОНОЧНЫЙ ВЕТРОВИК (как на 1000039296.jpg и 1000039297.jpg!)
  // Тонкая изогнутая аэродинамическая оболочка, плавно уходящая назад и вверх от кромки носа, открытая сзади!
  const wsStations = [
    // [xCenter, yBottom, yPeak, halfWidth]
    [0.82, 0.87, 0.90, 0.165],
    [0.72, 0.90, 1.00, 0.172],
    [0.60, 0.92, 1.09, 0.158],
    [0.49, 0.95, 1.15, 0.122],
    [0.41, 1.02, 1.17, 0.068],
  ];
  const wsRings = [];
  for (const [xc, yb, yp, hw] of wsStations) {
    const ring = [];
    const segs = 8;
    for (let j = 0; j <= segs; j++) {
      const s = -1 + (2 * j) / segs; // -1..+1
      const arch = Math.cos(s * Math.PI * 0.5);
      const y = yb + (yp - yb) * Math.pow(arch, 0.78);
      const z = s * hw;
      const x = xc - (1.0 - arch) * 0.075; // лёгкий аэродинамический стреловидный изгиб назад по бокам
      ring.push([x, y, z]);
    }
    wsRings.push(ring);
  }
  const windscreen = new THREE.Mesh(makeLoftedMesh(wsRings, false, false), windscreenMat);
  bike.add(windscreen);

  // 9. СКУЛЬПТУРНЫЙ ГОРБАТЫЙ ТОПЛИВНЫЙ БАК (тёмно-синие бока с выемками + светло-голубая верхняя крышка!)
  const tankLowerRings = [
    makeOvalRing(-0.18, 0.74, 0.095, 0.145, 0.3, 0.2, 12),
    makeOvalRing(-0.04, 0.81, 0.135, 0.185, 0.4, 0.2, 12),
    makeOvalRing(0.14, 0.85, 0.145, 0.195, 0.5, 0.2, 12),
    makeOvalRing(0.32, 0.84, 0.120, 0.170, 0.4, 0.2, 12),
    makeOvalRing(0.42, 0.81, 0.075, 0.125, 0.3, 0.2, 12),
  ];
  const tankBody = new THREE.Mesh(makeLoftedMesh(tankLowerRings, true, true), gpBlueMat);
  bike.add(tankBody);

  // Светло-голубая верхняя накладка-купол бака (чётко видна на обоих фото!)
  const tankTopRings = [
    makeOvalRing(-0.14, 0.865, 0.036, 0.115, 0.6, 0.2, 10),
    makeOvalRing(0.02, 0.948, 0.050, 0.154, 0.6, 0.2, 10),
    makeOvalRing(0.18, 0.975, 0.052, 0.160, 0.6, 0.2, 10),
    makeOvalRing(0.34, 0.942, 0.038, 0.130, 0.6, 0.2, 10),
  ];
  const tankTop = new THREE.Mesh(makeLoftedMesh(tankTopRings, true, true), iceBlueMat);
  bike.add(tankTop);

  // Крышка бензобака + маленькая гоночная эмблема на вершине бака
  const fuelCap = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.046, 0.018, 12), brushedAluMat);
  fuelCap.position.set(0.16, 1.005, 0);
  bike.add(fuelCap);

  // 10. ГЛУБОКОЕ СПОРТИВНОЕ СЕДЛО И ОСТРЫЙ ВЗДЁРНУТЫЙ ХВОСТ (TAIL COWL)
  const seatRings = [
    makeOvalRing(-0.54, 0.74, 0.046, 0.125, 0.6, 0.3, 10),
    makeOvalRing(-0.34, 0.72, 0.042, 0.132, 0.6, 0.3, 10),
    makeOvalRing(-0.16, 0.74, 0.040, 0.120, 0.6, 0.3, 10),
  ];
  const seatMesh = new THREE.Mesh(makeLoftedMesh(seatRings, true, true), seatMat);
  bike.add(seatMesh);

  // Скульптурный сужающийся кверху хвост GP (лофтинг — не плоский ящик!)
  const tailRings = [
    makeOvalRing(-0.36, 0.71, 0.055, 0.150, 0.4, 0.4, 12),
    makeOvalRing(-0.56, 0.79, 0.105, 0.165, 0.5, 0.3, 12),
    makeOvalRing(-0.74, 0.88, 0.125, 0.155, 0.6, 0.3, 12),
    makeOvalRing(-0.92, 0.94, 0.095, 0.122, 0.6, 0.3, 12),
    makeOvalRing(-1.05, 0.99, 0.050, 0.082, 0.7, 0.4, 12),
  ];
  const tailMesh = new THREE.Mesh(makeLoftedMesh(tailRings, true, true), tailCowlMat);
  bike.add(tailMesh);

  // Боковые наклейки №46 впечены прямо в текстуру хвоста!

  // Компактный красный стоп-сигнал над двойными подхвостными трубами
  const tailLight = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.042, 0.105), tailLightMat);
  tailLight.position.set(-1.045, 1.015, 0);
  tailLight.rotation.z = -0.35;
  bike.add(tailLight);

  // 11. КОКПИТ: ЗОЛОТАЯ ТРАВЕРСА, ПРИБОРКА ЗА ПРОЗРАЧНЫМ ВЕТРОВИКОМ, КЛИПОНЫ С ГРИПСАМИ И РЫЧАГАМИ
  const tripleClamp = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.034, 0.26), goldMat);
  tripleClamp.position.set(0.43, 0.89, 0);
  tripleClamp.rotation.z = forkAngle;
  bike.add(tripleClamp);

  // Без приборной панели — чистый открытый кокпит с траверсой и клипонами

  for (const s of [-1, 1]) {
    // Вынос клипона (алюминий)
    const clipArm = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.13, 8), brushedAluMat);
    clipArm.rotation.x = Math.PI / 2;
    clipArm.rotation.z = s * 0.22;
    clipArm.position.set(0.40, 0.92, s * 0.17);
    bike.add(clipArm);

    // Чёрная резиновая грипса
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.14, 10), seatMat);
    grip.rotation.x = Math.PI / 2;
    grip.rotation.z = s * 0.22;
    grip.position.set(0.36, 0.92, s * 0.28);
    bike.add(grip);

    // Рычаг тормоза/сцепления
    const lever = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.010, 0.11), brushedAluMat);
    lever.position.set(0.41, 0.915, s * 0.27);
    lever.rotation.y = s * -0.18;
    bike.add(lever);
  }

  // 12. БОКОВАЯ ПОДНОЖКА (парковочная опора слева -Z)
  if (parkedTilt) {
    const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.010, 0.36, 8), darkMetalMat);
    stand.position.set(-0.20, 0.18, -0.22);
    stand.rotation.x = 0.34;
    stand.rotation.z = 0.14;
    bike.add(stand);

    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.014, 0.045), darkMetalMat);
    foot.position.set(-0.22, 0.012, -0.28);
    bike.add(foot);

    bike.rotation.x = -0.12;
    bike.position.y = 0.018;
  }

  return root;
}
  const group = markTranslucentNoOutline(buildNrg500());
  return { group };
}

export function buildShop300(makeMat, tex300) {
  const mat = tex300.createMatFactory(makeMat, 'shop');
/**
 * Детализированная модель «МАГАЗИН» (Лавка улучшений) для Золотой Жатвы 3D.
 * Габариты полностью совпадают с посадочным местом в хабе (~4.8 x 2.7 м, высота ~4.4 м).
 * +Z — лицевая сторона (прилавок к игроку), +Y — вверх.
 */
function buildDetailedShop() {
  const root = new THREE.Group();

  const goldMat = mat(0xffffff, 1);
  const darkWoodMat = mat(0xffffff, 2);
  const counterMat = mat(0xffffff, 3, { rep: [2, 1] });
  const plasterMat = mat(0xffffff, 4, { rep: [2, 1] });
  const cobbleMat = mat(0xffffff, 5, { rep: [3, 1] });
  const awningMat = mat(0xffffff, 6, { rep: [2, 1] });
  const roofMat = mat(0xffffff, 7, { rep: [3, 2] });
  const signMat = mat(0xffffff, 8);
  const chalkMat = mat(0xffffff, 9);
  const crateMat = mat(0xffffff, 10);
  const barrelMat = mat(0xffffff, 11);
  const windowMat = mat(0xffffff, 12);
  const pouchMat = mat(0xffffff, 13);

  const counterTopMat = mat(0xc48a4c, 0);
  const ironMat = mat(0x3a3e48, 0);
  const lanternGlowMat = mat(0xffe68a, 0);
  const glassAmberMat = mat(0xe89c28, 0, { opacity: 0.72 });
  const glassGreenMat = mat(0x32a868, 0, { opacity: 0.72 });
  const appleMat = mat(0xd82e28, 0);
  const breadMat = mat(0xd89442, 0);
  const sackMat = mat(0xdfd0a8, 0);
  const pageMat = mat(0xf6ecd2, 0);
  const coverMat = mat(0x7c2222, 0);
  const flowerPotMat = mat(0xb85832, 0);
  const leafMat = mat(0x3f8f3a, 0);
  const flowerYellowMat = mat(0xffcf38, 0);
  const flowerPinkMat = mat(0xf05c84, 0);
  const steelMat = mat(0xc6d0dc, 0);

  // 1. КАМЕННЫЙ ЦОКОЛЬ-ФУНДАМЕНТ И СТУПЕНЬКА ПЕРЕД ПРИЛАВКОМ
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(4.85, 0.24, 2.55), cobbleMat);
  plinth.position.set(0, 0.12, 0);
  root.add(plinth);

  const frontStep = new THREE.Mesh(new THREE.BoxGeometry(2.60, 0.14, 0.42), cobbleMat);
  frontStep.position.set(0, 0.07, 1.44);
  root.add(frontStep);

  // 2. РЕЗНОЙ ДУБОВЫЙ ПРИЛАВОК (П-ОБРАЗНЫЙ / ФАСАДНЫЙ С ФИЛЁНКАМИ И СТОЛЕШНИЦЕЙ)
  const counterFront = new THREE.Mesh(new THREE.BoxGeometry(4.25, 1.04, 0.72), counterMat);
  counterFront.position.set(0, 0.76, 0.78);
  root.add(counterFront);

  // Боковые крылья прилавка
  for (const sx of [-1, 1]) {
    const sideCounter = new THREE.Mesh(new THREE.BoxGeometry(0.62, 1.04, 1.48), counterMat);
    sideCounter.position.set(sx * 1.82, 0.76, -0.20);
    root.add(sideCounter);
  }

  // Массивная дубовая столешница с нависающим краем и латунными уголками
  const counterSlab = new THREE.Mesh(new THREE.BoxGeometry(4.52, 0.14, 0.96), counterTopMat);
  counterSlab.position.set(0, 1.32, 0.84);
  root.add(counterSlab);

  for (const sx of [-1, 1]) {
    const cornerPlate = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.16, 0.18), goldMat);
    cornerPlate.position.set(sx * 2.20, 1.32, 1.26);
    root.add(cornerPlate);
  }

  // Нижняя полка-витрина спереди прилавка
  const frontShelf = new THREE.Mesh(new THREE.BoxGeometry(3.30, 0.08, 0.28), darkWoodMat);
  frontShelf.position.set(0, 0.56, 1.22);
  root.add(frontShelf);

  // 3. УЮТНАЯ ФАХВЕРКОВАЯ ЗАДНЯЯ СТЕНА, ОКОШКО И 3 ПОЛКИ С ТОВАРАМИ ВНУТРИ ЛАВКИ!
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(4.35, 2.75, 0.24), plasterMat);
  backWall.position.set(0, 1.62, -0.96);
  root.add(backWall);

  // Открытые боковые пролёты павильона: дубовые боковые столешницы, верхние балки и резные подкосы!
  for (const sx of [-1, 1]) {
    // Продолжение дубовой столешницы вдоль боковых крыльев прилавка
    const sideSlab = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.14, 1.56), counterTopMat);
    sideSlab.position.set(sx * 1.84, 1.32, -0.20);
    root.add(sideSlab);

    // Боковая верхняя балка-обвязка под скатом крыши
    const sideBeam = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 2.15), darkWoodMat);
    sideBeam.position.set(sx * 2.08, 3.12, 0.0);
    root.add(sideBeam);

    // Пара резных косых подкосов по бокам
    for (const sz of [-1, 1]) {
      const sideBrace = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.62, 0.13), darkWoodMat);
      sideBrace.position.set(sx * 2.08, 2.86, sz * 0.68);
      sideBrace.rotation.x = -sz * 0.78;
      root.add(sideBrace);
    }
  }

  // Полки на задней стене с баночками мёда, склянками, шестерёнками и мешочками!
  for (const sy of [1.52, 2.04]) {
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(3.60, 0.09, 0.38), darkWoodMat);
    shelf.position.set(0, sy, -0.66);
    root.add(shelf);
  }
  // Баночки на верхней полке (мёд / эликсиры скорости)
  const jarSpecs = [
    [-1.42, 2.22, glassAmberMat],
    [-1.12, 2.24, glassGreenMat],
    [-0.82, 2.21, glassAmberMat],
    [0.82, 2.22, glassGreenMat],
    [1.14, 2.24, glassAmberMat],
    [1.42, 2.21, glassAmberMat],
  ];
  for (const [jx, jy, jmat] of jarSpecs) {
    const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.10, 0.26, 10), jmat);
    jar.position.set(jx, jy, -0.64);
    root.add(jar);
    const cork = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.07, 8), darkWoodMat);
    cork.position.set(jx, jy + 0.16, -0.64);
    root.add(cork);
  }
  // Золотые шестерёнки (символ улучшений) в центре верхней полки
  const gear = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.045, 8, 12), goldMat);
  gear.position.set(0, 2.25, -0.66);
  root.add(gear);

  // Витринная коса-серп на креплении в центре задней стены (между полками!)
  const scytheHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.35, 8), darkWoodMat);
  scytheHandle.rotation.z = Math.PI / 2 - 0.14;
  scytheHandle.position.set(-0.08, 1.84, -0.76);
  root.add(scytheHandle);
  const scytheBlade = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.11, 0.03), steelMat);
  scytheBlade.rotation.z = -0.35;
  scytheBlade.position.set(0.52, 1.88, -0.76);
  root.add(scytheBlade);

  // Мешочки муки и караваи на нижней полке
  for (const sx of [-1.25, -0.75, 0.78, 1.28]) {
    const loaf = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), sx < 0 ? sackMat : breadMat);
    loaf.scale.set(1.15, 0.85, 0.90);
    loaf.position.set(sx, 1.72, -0.64);
    root.add(loaf);
  }

  // 4. ДЕТАЛИ ПРЯМО НА ПРИЛАВКЕ (ВЕСЫ, КНИГА УЧЁТА, КОРЗИНКА С ЯБЛОКАМИ, КАРАВАЙ)
  // Старинные латунные торговые весы слева на прилавке
  const scaleGroup = new THREE.Group();
  scaleGroup.position.set(-1.35, 1.39, 0.86);
  root.add(scaleGroup);
  const scaleBase = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.19, 0.09, 14), goldMat);
  scaleBase.position.y = 0.045;
  scaleGroup.add(scaleBase);
  const scaleStem = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.036, 0.44, 10), goldMat);
  scaleStem.position.y = 0.28;
  scaleGroup.add(scaleStem);
  const scaleBeam = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.035, 0.035), goldMat);
  scaleBeam.position.y = 0.49;
  scaleBeam.rotation.z = 0.08;
  scaleGroup.add(scaleBeam);
  for (const s of [-1, 1]) {
    const pan = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.08, 0.05, 14), goldMat);
    pan.position.set(s * 0.24, 0.30 + s * 0.02, 0);
    scaleGroup.add(pan);
    const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.19, 6), goldMat);
    chain.position.set(s * 0.24, 0.40 + s * 0.02, 0);
    scaleGroup.add(chain);
  }

  // Открытая торговая книга-гроссбух с золотой закладкой по центру-справа
  const bookCover = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.045, 0.38), coverMat);
  bookCover.position.set(0.15, 1.41, 0.88);
  bookCover.rotation.y = -0.18;
  root.add(bookCover);
  const bookPages = new THREE.Mesh(new THREE.BoxGeometry(0.50, 0.055, 0.34), pageMat);
  bookPages.position.set(0.15, 1.43, 0.88);
  bookPages.rotation.y = -0.18;
  root.add(bookPages);

  // Плетёная корзинка с яблоками и румяными буханками справа на прилавке
  const basket = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.24, 0.22, 14), crateMat);
  basket.position.set(1.38, 1.50, 0.86);
  root.add(basket);
  const appleOffsets = [
    [-0.10, 0.12, -0.06], [0.10, 0.12, -0.04], [0.0, 0.14, 0.10],
    [-0.12, 0.11, 0.09], [0.12, 0.11, 0.09], [0.0, 0.21, 0.0],
  ];
  for (const [ax, ay, az] of appleOffsets) {
    const ap = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), appleMat);
    ap.position.set(1.38 + ax, 1.52 + ay, 0.86 + az);
    root.add(ap);
  }

  // 5. РЕЗНЫЕ ОПОРНЫЕ СТОЛБЫ С ПОДКОСАМИ И ПОДВЕСНЫМИ ФОНАРЯМИ
  const postPos = [[-2.08, -0.94], [2.08, -0.94], [-2.08, 0.94], [2.08, 0.94]];
  for (const [px, pz] of postPos) {
    // Каменная база столба
    const pBase = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.26, 0.34), cobbleMat);
    pBase.position.set(px, 0.35, pz);
    root.add(pBase);

    const post = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.95, 0.24), darkWoodMat);
    post.position.set(px, 1.72, pz);
    root.add(post);

    // Декоративные косые подкосы у верхних углов (передние столбы)
    if (pz > 0) {
      const brace = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.68, 0.14), darkWoodMat);
      brace.position.set(px - Math.sign(px) * 0.26, 2.86, pz);
      brace.rotation.z = Math.sign(px) * 0.78;
      root.add(brace);

      // Кованый кронштейн + тёплый подвесной фонарь на передних столбах!
      const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.34), ironMat);
      bracket.position.set(px, 2.74, pz + 0.22);
      root.add(bracket);
      const lampCap = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.12, 8), ironMat);
      lampCap.position.set(px, 2.60, pz + 0.34);
      root.add(lampCap);
      const lampGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.08, 0.22, 8), lanternGlowMat);
      lampGlass.position.set(px, 2.44, pz + 0.34);
      root.add(lampGlass);
      const lampBot = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.06, 0.06, 8), ironMat);
      lampBot.position.set(px, 2.31, pz + 0.34);
      root.add(lampBot);
    }
  }

  // Верхняя резная балка-обвязка под крышей
  const topBeamFront = new THREE.Mesh(new THREE.BoxGeometry(4.60, 0.22, 0.26), darkWoodMat);
  topBeamFront.position.set(0, 3.12, 0.94);
  root.add(topBeamFront);

  // 6. ДВУСКАТНАЯ ЧЕРЕПИЧНАЯ КРЫША + ПОЛОСАТЫЙ ВОЛНИСТЫЙ КОЗЫРЁК НАД ПРИЛАВКОМ!
  // Треугольные фронтоны крыши слева и справа
  const roofGroup = new THREE.Group();
  roofGroup.position.set(0, 3.18, -0.05);
  root.add(roofGroup);

  // Задний и передний скаты черепичной крыши
  const slopeBack = new THREE.Mesh(new THREE.BoxGeometry(5.15, 0.16, 1.75), roofMat);
  slopeBack.position.set(0, 0.56, -0.68);
  slopeBack.rotation.x = -0.46;
  roofGroup.add(slopeBack);

  const slopeFront = new THREE.Mesh(new THREE.BoxGeometry(5.15, 0.16, 1.75), roofMat);
  slopeFront.position.set(0, 0.56, 0.68);
  slopeFront.rotation.x = 0.46;
  roofGroup.add(slopeFront);

  // Коньковая балка с золотыми навершиями по краям
  const ridgeBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 5.26, 10), darkWoodMat);
  ridgeBeam.rotation.z = Math.PI / 2;
  ridgeBeam.position.set(0, 0.98, 0);
  roofGroup.add(ridgeBeam);

  for (const sx of [-1, 1]) {
    const ridgeCap = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), goldMat);
    ridgeCap.position.set(sx * 2.66, 0.98, 0);
    roofGroup.add(ridgeCap);

    // Боковой треугольный щипец-фронтон из штукатурки
    const gable = new THREE.Mesh(new THREE.ConeGeometry(0.95, 0.84, 4), plasterMat);
    gable.rotation.y = Math.PI / 4;
    gable.scale.set(0.12, 1.0, 1.18);
    gable.position.set(sx * 2.06, 0.42, 0);
    roofGroup.add(gable);
  }

  // Яркий сине-кремовый полосатый козырёк, выступающий вперёд над прилавком (+Z)
  const awning = new THREE.Mesh(new THREE.BoxGeometry(4.78, 0.12, 1.18), awningMat);
  awning.position.set(0, 3.04, 1.48);
  awning.rotation.x = 0.34;
  root.add(awning);

  // Волнистая резная бахрома (фестоны) по переднему краю козырька!
  const scallopCount = 12;
  for (let i = 0; i < scallopCount; i++) {
    const x = -2.20 + (i + 0.5) * (4.40 / scallopCount);
    const sc = new THREE.Mesh(
      new THREE.CylinderGeometry(0.185, 0.185, 0.07, 12, 1, false, Math.PI / 2, Math.PI),
      i % 2 === 0 ? mat(0x2c86da, 0) : mat(0xfaf0d6, 0)
    );
    sc.rotation.x = Math.PI / 2;
    sc.position.set(x, 2.82, 2.01);
    root.add(sc);
  }

  // 7. ОБЪЁМНАЯ 3D-ЭМБЛЕМА МАГАЗИНА НА КРЫШЕ — ТУГОЙ МЕШОЧЕК ЗОЛОТА С МОНЕТАМИ И КОВАНЫМИ ЗАВИТКАМИ!
  const emblemGroup = new THREE.Group();
  emblemGroup.position.set(0, 3.62, 0.92);
  root.add(emblemGroup);

  const crimsonCordMat = mat(0xc4242c, 0);

  // Резная дубовая подставка-консоль с золотым кантом и коваными опорами на скат крыши
  const crestBase = new THREE.Mesh(new THREE.BoxGeometry(2.10, 0.18, 0.68), darkWoodMat);
  crestBase.position.set(0, 0.09, 0);
  emblemGroup.add(crestBase);

  const crestTrim = new THREE.Mesh(new THREE.BoxGeometry(2.18, 0.07, 0.74), goldMat);
  crestTrim.position.set(0, 0.19, 0);
  emblemGroup.add(crestTrim);

  for (const sx of [-0.78, 0.78]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.48, 8), ironMat);
    leg.position.set(sx, -0.18, 0);
    emblemGroup.add(leg);
  }

  // Тугой скульптурный мешочек с золотом в центре (LatheGeometry с перехватом горловины!)
  const pouchPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.32, 0.0),
    new THREE.Vector2(0.46, 0.14),
    new THREE.Vector2(0.49, 0.34),
    new THREE.Vector2(0.42, 0.56),
    new THREE.Vector2(0.24, 0.72),
    new THREE.Vector2(0.18, 0.80),
    new THREE.Vector2(0.29, 0.94),
    new THREE.Vector2(0.34, 1.02),
    new THREE.Vector2(0.24, 1.04),
    new THREE.Vector2(0.14, 0.86),
    new THREE.Vector2(0.0, 0.84),
  ];
  const pouch = new THREE.Mesh(new THREE.LatheGeometry(pouchPts, 24), pouchMat);
  pouch.position.set(0, 0.22, 0);
  emblemGroup.add(pouch);

  // Алый шнурок-перевязка на горловине мешочка с двумя золотыми кисточками спереди (+Z)
  const tieCord = new THREE.Mesh(new THREE.TorusGeometry(0.20, 0.042, 10, 22), crimsonCordMat);
  tieCord.rotation.x = Math.PI / 2;
  tieCord.position.set(0, 1.02, 0);
  emblemGroup.add(tieCord);

  const cordKnot = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 8), crimsonCordMat);
  cordKnot.position.set(0, 1.02, 0.21);
  emblemGroup.add(cordKnot);

  for (const s of [-1, 1]) {
    const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.030, 0.22, 8), crimsonCordMat);
    tail.position.set(s * 0.08, 0.91, 0.24);
    tail.rotation.z = s * 0.38;
    tail.rotation.x = 0.22;
    emblemGroup.add(tail);
    const tassel = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.09, 8), goldMat);
    tassel.position.set(s * 0.12, 0.80, 0.27);
    emblemGroup.add(tassel);
  }

  // Крупная золотая монета-медальон с ромбом прямо на пузе мешочка (+Z)
  const frontMedallion = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.06, 18), goldMat);
  frontMedallion.rotation.x = Math.PI / 2;
  frontMedallion.position.set(0, 0.58, 0.48);
  emblemGroup.add(frontMedallion);
  const frontStar = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), mat(0xfff2a8, 0));
  frontStar.scale.set(1.0, 1.0, 0.45);
  frontStar.position.set(0, 0.58, 0.52);
  emblemGroup.add(frontStar);

  // Веер из 3 блестящих золотых монет, выглядывающих сверху из горловины мешочка!
  const topCoins = [
    [0.0, 1.24, 0.0, 0.0],
    [-0.17, 1.18, -0.02, 0.32],
    [0.17, 1.18, 0.02, -0.32],
  ];
  for (const [cx, cy, cz, rz] of topCoins) {
    const c = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.055, 16), goldMat);
    c.rotation.x = Math.PI / 2;
    c.rotation.z = rz;
    c.position.set(cx, cy, cz);
    emblemGroup.add(c);
  }

  // Две аккуратные стопки золотых монет и кованые завитки по бокам от мешочка!
  for (const s of [-1, 1]) {
    // Стопка из 4 монет
    for (let k = 0; k < 4; k++) {
      const coin = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.055, 16), goldMat);
      coin.position.set(s * 0.72 + (k % 2) * 0.02, 0.25 + k * 0.065, 0.02);
      emblemGroup.add(coin);
    }
    // Кованый S-завиток с золотым шариком сбоку консоли
    const scrollCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(s * 1.04, 0.18, 0),
      new THREE.Vector3(s * 1.38, 0.28, 0),
      new THREE.Vector3(s * 1.48, 0.56, 0),
      new THREE.Vector3(s * 1.28, 0.76, 0),
      new THREE.Vector3(s * 1.10, 0.64, 0),
    ]);
    const scroll = new THREE.Mesh(new THREE.TubeGeometry(scrollCurve, 18, 0.042, 8, false), ironMat);
    emblemGroup.add(scroll);
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), goldMat);
    orb.position.set(s * 1.10, 0.64, 0);
    emblemGroup.add(orb);
  }

  // 8. БОКОВОЙ АНТУРАЖ (ЯЩИКИ С ЯБЛОКАМИ, МЕШОК МУКИ, ДУБОВАЯ БОЧКА И МЕЛОВАЯ ДОСКА-ШТЕНДЕР!)
  // Слева (-X): два ящика + мешок с зерном
  const crateBot = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.68, 0.84), crateMat);
  crateBot.position.set(-2.92, 0.34, 0.42);
  crateBot.rotation.y = 0.24;
  root.add(crateBot);

  const crateTop = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.52, 0.68), crateMat);
  crateTop.position.set(-2.88, 0.94, 0.38);
  crateTop.rotation.y = -0.18;
  root.add(crateTop);

  // Яблоки в верхнем ящике
  for (const [ax, az] of [[-0.14, -0.12], [0.14, -0.10], [-0.10, 0.14], [0.14, 0.14], [0, 0]]) {
    const ap = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), appleMat);
    ap.position.set(-2.88 + ax, 1.24, 0.38 + az);
    root.add(ap);
  }

  // Мешок пшеницы рядом с ящиком
  const sack = new THREE.Mesh(new THREE.SphereGeometry(0.36, 12, 10), sackMat);
  sack.scale.set(0.95, 1.26, 0.88);
  sack.position.set(-2.72, 0.42, 1.24);
  root.add(sack);

  // Справа (+X): дубовая бочка + меловая доска-штендер + горшок с цветами
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.34, 0.92, 14), barrelMat);
  barrel.position.set(2.90, 0.46, 0.32);
  root.add(barrel);

  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.14, 0.26, 10), flowerPotMat);
  pot.position.set(2.90, 1.05, 0.32);
  root.add(pot);
  const potBush = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), leafMat);
  potBush.position.set(2.90, 1.26, 0.32);
  root.add(potBush);
  for (const [fx, fz, fmat] of [[-0.08, 0.08, flowerYellowMat], [0.09, 0.06, flowerPinkMat], [0.0, -0.08, flowerYellowMat]]) {
    const fl = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), fmat);
    fl.position.set(2.90 + fx, 1.40, 0.32 + fz);
    root.add(fl);
  }

  // Двусторонний меловой штендер-меню справа спереди!
  const aFrame = new THREE.Group();
  aFrame.position.set(2.74, 0, 1.26);
  aFrame.rotation.y = -0.42;
  root.add(aFrame);
  const boardFront = new THREE.Mesh(
    new THREE.BoxGeometry(0.68, 0.98, 0.06),
    [darkWoodMat, darkWoodMat, darkWoodMat, darkWoodMat, chalkMat, darkWoodMat]
  );
  boardFront.position.set(0, 0.50, 0.14);
  boardFront.rotation.x = -0.22;
  aFrame.add(boardFront);
  const boardBack = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.98, 0.06), darkWoodMat);
  boardBack.position.set(0, 0.50, -0.14);
  boardBack.rotation.x = 0.22;
  aFrame.add(boardBack);

  return root;
}
  const group = markTranslucentNoOutline(buildDetailedShop());
  return { group };
}

export function buildWell300(makeMat, tex300) {
  const mat = tex300.createMatFactory(makeMat, 'well');
/**
 * Детализированный деревенский каменный колодец («Золотая Жатва 3D»).
 * Габариты полностью совпадают с текущим колодцем в хабе (~2.4 м диаметр основания, высота ~3.6 м).
 */
function buildDetailedWell() {
  const root = new THREE.Group();

  const goldMat = mat(0xffffff, 1);
  const darkWoodMat = mat(0xffffff, 2);
  const stoneMat = mat(0xffffff, 3, { rep: [2, 1] });
  const roofMat = mat(0xffffff, 4, { rep: [2, 2] });
  const waterMat = mat(0xffffff, 5);
  const bucketMat = mat(0xffffff, 6, { doubleSide: true });
  const ropeMat = mat(0xffffff, 7, { rep: [1, 3] });
  const timberMat = mat(0xffffff, 8);

  const copingStoneA = mat(0xcfc4ae, 0);
  const copingStoneB = mat(0xbfb39c, 0);
  const shaftMat = mat(0x28221e, 0, { doubleSide: true });
  const ironMat = mat(0x3a3e48, 0);
  const lanternGlowMat = mat(0xffe68a, 0);
  const copperMat = mat(0xc8743c, 0);
  const mossMat = mat(0x528f3d, 0);
  const mossHiMat = mat(0x74b24e, 0);
  const flowerYellowMat = mat(0xffcf38, 0);
  const flowerBlueMat = mat(0x58a4f0, 0);

  // 1. КАМЕННАЯ ОТМОСТКА И БУТОВЫЙ СРУБ КОЛОДЦА С 14 РЕЛЬЕФНЫМИ КАМНЯМИ ПО ОБОДУ
  const apron = new THREE.Mesh(new THREE.CylinderGeometry(1.36, 1.44, 0.14, 18), stoneMat);
  apron.position.y = 0.07;
  root.add(apron);

  // Внешняя цилиндрическая каменная стенка колодца
  const curbWall = new THREE.Mesh(new THREE.CylinderGeometry(1.06, 1.12, 0.92, 18, 1, true), stoneMat);
  curbWall.position.y = 0.56;
  root.add(curbWall);

  // Внутренняя тёмная шахта + бирюзовая водная гладь с рябью!
  const innerShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.88, 0.88, 0.90, 18, 1, true), shaftMat);
  innerShaft.position.y = 0.56;
  root.add(innerShaft);

  const waterDisc = new THREE.Mesh(new THREE.CircleGeometry(0.87, 20), waterMat);
  waterDisc.rotation.x = -Math.PI / 2;
  waterDisc.position.y = 0.72;
  root.add(waterDisc);

  // 14 скульптурных тёсаных камней по верхнему ободу колодца (живой рельеф вместо гладкого бублика!)
  const stoneCount = 14;
  for (let i = 0; i < stoneCount; i++) {
    const a = (i / stoneCount) * Math.PI * 2;
    const block = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.18, 0.28),
      i % 2 === 0 ? copingStoneA : copingStoneB
    );
    block.position.set(Math.cos(a) * 0.98, 1.04 + (i % 3 === 0 ? 0.012 : 0), Math.sin(a) * 0.98);
    block.rotation.y = -a + Math.PI / 2;
    root.add(block);
  }

  // Пучки зелёного мха и полевых цветочков у основания каменного сруба
  const mossSpots = [
    [-0.96, 0.18, 0.76, 1.0],
    [-0.74, 0.16, 0.98, 0.8],
    [0.88, 0.18, -0.82, 0.95],
    [1.14, 0.16, 0.42, 0.75],
    [-1.16, 0.17, -0.35, 0.85],
  ];
  for (let i = 0; i < mossSpots.length; i++) {
    const [mx, my, mz, sc] = mossSpots[i];
    const clump = new THREE.Mesh(new THREE.SphereGeometry(0.18 * sc, 8, 7), i % 2 === 0 ? mossMat : mossHiMat);
    clump.scale.set(1.25, 0.65, 1.1);
    clump.position.set(mx, my, mz);
    root.add(clump);
    if (i < 3) {
      const fl = new THREE.Mesh(new THREE.SphereGeometry(0.065, 7, 6), i === 1 ? flowerBlueMat : flowerYellowMat);
      fl.position.set(mx + 0.04, my + 0.12 * sc, mz + 0.04);
      root.add(fl);
    }
  }

  // Небольшая деревянная полочка на переднем ободе + медный ковшик для воды!
  const ledge = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.06, 0.34), timberMat);
  ledge.position.set(0.32, 1.15, 0.94);
  ledge.rotation.y = 0.32;
  root.add(ledge);

  const cupBody = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.072, 0.15, 12), copperMat);
  cupBody.position.set(0.32, 1.25, 0.94);
  root.add(cupBody);
  const cupHandle = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.012, 6, 12), copperMat);
  cupHandle.position.set(0.41, 1.25, 0.94);
  root.add(cupHandle);

  // 2. МАССИВНЫЕ РЕЗНЫЕ ДУБОВЫЕ СТОЙКИ, ПОДКОСЫ И ПОДВЕСНОЙ ФОНАРИК
  for (const sx of [-1, 1]) {
    // Каменный башмак опоры
    const socket = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.22, 0.28), copingStoneB);
    socket.position.set(sx * 1.06, 1.14, 0);
    root.add(socket);

    // Основная дубовая стойка
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.20, 1.88, 0.20), darkWoodMat);
    post.position.set(sx * 1.06, 1.98, 0);
    root.add(post);

    // Кованая железная обойма-крепеж под воротом
    const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.12, 0.24), ironMat);
    bracket.position.set(sx * 1.06, 1.88, 0);
    root.add(bracket);

    // Резные косые подкосы к крыше
    const brace = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.56, 0.11), timberMat);
    brace.position.set(sx * 0.84, 2.58, 0);
    brace.rotation.z = sx * 0.78;
    root.add(brace);
  }

  // Тёплый кованый фонарик, подвешенный на левой стойке (-X, чуть вперёд +Z)
  const lampArm = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.34), ironMat);
  lampArm.position.set(-1.06, 2.46, 0.22);
  root.add(lampArm);
  const lampCap = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.10, 8), ironMat);
  lampCap.position.set(-1.06, 2.34, 0.34);
  root.add(lampCap);
  const lampGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.072, 0.18, 8), lanternGlowMat);
  lampGlass.position.set(-1.06, 2.20, 0.34);
  root.add(lampGlass);
  const lampBot = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.05, 0.05, 8), ironMat);
  lampBot.position.set(-1.06, 2.09, 0.34);
  root.add(lampBot);

  // 3. ВОРОТ С НАМОТАННЫМ КАНАТОМ, КОВАНОЙ РУЧКОЙ И ОКОВАННЫМ ВЕДРОМ С ВОДОЙ
  // Деревянный барабан ворота
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 1.98, 14), timberMat);
  drum.rotation.z = Math.PI / 2;
  drum.position.set(0, 1.88, 0);
  root.add(drum);

  // Железные кольца по краям барабана
  for (const sx of [-0.90, 0.90]) {
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.132, 0.132, 0.08, 14), ironMat);
    band.rotation.z = Math.PI / 2;
    band.position.set(sx, 1.88, 0);
    root.add(band);
  }

  // 6 рельефных витков пенькового каната, намотанных по центру ворота!
  for (let c = -2.5; c <= 2.5; c += 1.0) {
    const coil = new THREE.Mesh(new THREE.TorusGeometry(0.138, 0.032, 8, 16), ropeMat);
    coil.rotation.y = Math.PI / 2;
    coil.position.set(c * 0.062, 1.88, 0);
    root.add(coil);
  }

  // Кованая S-рукоятка ворота справа (+X) с точёной деревянной ручкой
  const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.38, 10), ironMat);
  axle.rotation.z = Math.PI / 2;
  axle.position.set(1.22, 1.88, 0);
  root.add(axle);

  const crankArm = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.38, 0.06), ironMat);
  crankArm.position.set(1.38, 2.04, 0);
  root.add(crankArm);

  const crankGrip = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.28, 10), timberMat);
  crankGrip.rotation.z = Math.PI / 2;
  crankGrip.position.set(1.52, 2.20, 0);
  root.add(crankGrip);

  // Спускающийся канат и подвешенное дубовое ведро прямо над водой!
  const dropRope = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.42, 8), ropeMat);
  dropRope.position.set(0, 1.62, 0.06);
  root.add(dropRope);

  const hook = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.014, 6, 12), ironMat);
  hook.position.set(0, 1.40, 0.06);
  root.add(hook);

  // Ведро с водой на цепи/дужке
  const bucketGroup = new THREE.Group();
  bucketGroup.position.set(0, 1.18, 0.06);
  bucketGroup.rotation.z = 0.06;
  root.add(bucketGroup);

  const bucketBody = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.19, 0.34, 16, 1, true), bucketMat);
  bucketGroup.add(bucketBody);
  const bucketRim = new THREE.Mesh(new THREE.TorusGeometry(0.238, 0.016, 8, 16), timberMat);
  bucketRim.rotation.x = Math.PI / 2;
  bucketRim.position.y = 0.168;
  bucketGroup.add(bucketRim);
  const bucketBottom = new THREE.Mesh(new THREE.CircleGeometry(0.19, 14), darkWoodMat);
  bucketBottom.rotation.x = Math.PI / 2;
  bucketBottom.position.y = -0.17;
  bucketGroup.add(bucketBottom);
  const bucketWater = new THREE.Mesh(new THREE.CircleGeometry(0.228, 16), waterMat);
  bucketWater.rotation.x = -Math.PI / 2;
  bucketWater.position.y = 0.125;
  bucketGroup.add(bucketWater);
  const bucketBail = new THREE.Mesh(new THREE.TorusGeometry(0.23, 0.016, 6, 16, Math.PI), ironMat);
  bucketBail.position.y = 0.15;
  bucketGroup.add(bucketBail);

  // Второе наполненное ведро стоит на каменной отмостке рядом с колодцем!
  const spareBucket = new THREE.Group();
  spareBucket.position.set(-0.92, 0.30, 1.05);
  spareBucket.rotation.y = 0.4;
  root.add(spareBucket);
  const sbBody = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.17, 0.32, 16, 1, true), bucketMat);
  spareBucket.add(sbBody);
  const sbRim = new THREE.Mesh(new THREE.TorusGeometry(0.218, 0.015, 8, 16), timberMat);
  sbRim.rotation.x = Math.PI / 2;
  sbRim.position.y = 0.158;
  spareBucket.add(sbRim);
  const sbWater = new THREE.Mesh(new THREE.CircleGeometry(0.208, 16), waterMat);
  sbWater.rotation.x = -Math.PI / 2;
  sbWater.position.y = 0.115;
  spareBucket.add(sbWater);
  const sbBail = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.014, 6, 14, Math.PI), ironMat);
  sbBail.position.y = 0.14;
  sbBail.rotation.x = 0.45;
  spareBucket.add(sbBail);

  // 4. ДВУСКАТНАЯ ЧЕРЕПИЧНАЯ КРЫША С РЕЗНЫМИ ФРОНТОНАМИ, КОНЬКОМ И ФЛЮГЕРОМ-СТРЕЛОЙ!
  const roofGroup = new THREE.Group();
  roofGroup.position.set(0, 2.74, 0);
  root.add(roofGroup);

  // Верхняя балка-перекладина между стойками
  const tieBeam = new THREE.Mesh(new THREE.BoxGeometry(2.44, 0.18, 0.22), darkWoodMat);
  tieBeam.position.set(0, 0.06, 0);
  roofGroup.add(tieBeam);

  // Два ската черепичной крыши (с лёгким выносом вперёд и назад)
  const slopeFront = new THREE.Mesh(new THREE.BoxGeometry(2.74, 0.14, 1.56), roofMat);
  slopeFront.position.set(0, 0.46, 0.56);
  slopeFront.rotation.x = 0.54;
  roofGroup.add(slopeFront);

  const slopeBack = new THREE.Mesh(new THREE.BoxGeometry(2.74, 0.14, 1.56), roofMat);
  slopeBack.position.set(0, 0.46, -0.56);
  slopeBack.rotation.x = -0.54;
  roofGroup.add(slopeBack);

  // Треугольные дощатые фронтоны слева и справа (аккуратно под скатами!)
  for (const sx of [-1, 1]) {
    const gable = new THREE.Mesh(new THREE.ConeGeometry(0.72, 0.68, 4), timberMat);
    gable.rotation.y = Math.PI / 4;
    gable.scale.set(0.14, 1.0, 1.08);
    gable.position.set(sx * 1.06, 0.48, 0);
    roofGroup.add(gable);
  }

  // Резной коньковый брус с золотыми шарами по краям
  const ridge = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 2.86, 10), darkWoodMat);
  ridge.rotation.z = Math.PI / 2;
  ridge.position.set(0, 0.88, 0);
  roofGroup.add(ridge);

  for (const sx of [-1, 1]) {
    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), goldMat);
    finial.position.set(sx * 1.46, 0.88, 0);
    roofGroup.add(finial);
  }

  // Изящный золотой флюгер-стрела на макушке конька!
  const vaneStem = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.032, 0.44, 8), ironMat);
  vaneStem.position.set(0, 1.14, 0);
  roofGroup.add(vaneStem);
  const vaneOrb = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 8), goldMat);
  vaneOrb.position.set(0, 1.18, 0);
  roofGroup.add(vaneOrb);
  const vaneArrow = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.56, 8), goldMat);
  vaneArrow.rotation.z = Math.PI / 2;
  vaneArrow.position.set(0, 1.32, 0);
  roofGroup.add(vaneArrow);
  const vaneTip = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.16, 8), goldMat);
  vaneTip.rotation.z = -Math.PI / 2;
  vaneTip.position.set(0.32, 1.32, 0);
  roofGroup.add(vaneTip);
  const vaneTail = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 0.025), goldMat);
  vaneTail.position.set(-0.28, 1.32, 0);
  roofGroup.add(vaneTail);

  return root;
}
  const group = markTranslucentNoOutline(buildDetailedWell());
  return { group };
}

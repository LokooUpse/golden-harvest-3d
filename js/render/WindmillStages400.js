import * as THREE from 'three';

/**
 * Поэтапная постройка Ветряной мельницы в хабе (v4.0):
 * - Stage 0 (buildWindmillStage0_400): Работающая кирпичная печь + низкий каменный фундамент-остов
 *   с временным дощатым навесом и старым жёрновом (до постройки мельницы).
 * - Stage 1 (buildWindmillStage1_400): Идёт стройка — башня выложена до ~5.2м, 2-ярусные
 *   деревянные леса с лестницей, кран-лебёдка с верёвкой и грузом, стропила крыши,
 *   стопки досок/кирпичей и прислонённая рама будущей лопасти.
 * - Stage 2: Существующая полная buildRemasteredWindmill370 из HubModels370.js.
 *
 * Габариты и координаты печи/цоколя совпадают 1-в-1 с buildRemasteredWindmill370!
 */

function createStageMaterials(makeMat, tex370) {
  const mat = tex370?.createMatFactory
    ? tex370.createMatFactory(makeMat, 'mill370')
    : (color, _idx, opts = {}) => makeMat({
      color,
      side: opts.doubleSide ? THREE.DoubleSide : THREE.FrontSide
    });

  const tex = tex370?.millStageTex || {};
  const mTex = (color, key, rx = 1, ry = 1, doubleSide = false) => {
    const t = tex[key] || null;
    if (t && t.repeat) t.repeat.set(rx, ry);
    return makeMat({
      color: t ? 0xffffff : color,
      map: t,
      side: doubleSide ? THREE.DoubleSide : THREE.FrontSide
    });
  };

  return {
    creamStoneMat: tex.creamStone ? mTex(0xfff6e6, 'creamStone', 3, 2) : mat(0xfff6e6, 1, { rep: [4, 2] }),
    plinthStoneMat: tex.plinthStone ? mTex(0xdfd6c6, 'plinthStone', 4, 1) : mat(0xdfd6c6, 1, { rep: [4, 1] }),
    darkWoodMat: tex.darkWood ? mTex(0x6e4726, 'darkWood', 1, 2) : mat(0xffffff, 4, { rep: [1, 2] }),
    oakMat: tex.oak ? mTex(0xb88148, 'oak', 2, 1) : mat(0xffffff, 5, { rep: [2, 1] }),
    brickMat: tex.brick ? mTex(0xb8523a, 'brick', 2, 2) : mat(0xffffff, 7, { rep: [2, 2] }),
    tarpMat: tex.tarp ? mTex(0x4c7a96, 'tarp', 2, 2, true) : makeMat({ color: 0x52809c, side: THREE.DoubleSide }),
    ropeMat: tex.rope ? mTex(0xcba86e, 'rope', 4, 1) : makeMat({ color: 0xcba86e }),
    ironMat: makeMat({ color: 0x3a3e46 }),
    brassMat: makeMat({ color: 0xe2b13c }),
    sootMat: makeMat({ color: 0x28201c }),
    ovenGlowMat: makeMat({ color: 0xff7b1a, emissive: 0xff5a00, emissiveIntensity: 0.9 }),
    emberRedMat: makeMat({ color: 0xff4e16, emissive: 0xd93800, emissiveIntensity: 0.45 }),
    logBarkMat: makeMat({ color: 0x5c361c }),
    logCutMat: makeMat({ color: 0xe6c896 }),
    mortarMat: makeMat({ color: 0xc6c2b8 }),
    mossMat: makeMat({ color: 0x5a8c44 }),
    wheatMat: makeMat({ color: 0xf4c842 }),
    clothMat: makeMat({ color: 0xd64838 })
  };
}

/** Общая передняя работающая кирпичная печь (та же позиция z = +2.62, что и в финальной мельнице) */
function addWorkingBakeryOven(root, M) {
  const ovenPlinth = new THREE.Mesh(new THREE.BoxGeometry(2.74, 0.20, 2.16), M.plinthStoneMat);
  ovenPlinth.position.set(0, 0.10, 2.66);
  root.add(ovenPlinth);

  const ovenBody = new THREE.Mesh(new THREE.BoxGeometry(2.60, 2.06, 1.90), M.brickMat);
  ovenBody.position.set(0, 1.23, 2.62);
  root.add(ovenBody);

  // Каменные угловые колонны печи с рустами
  for (const sx of [-1.22, 1.22]) {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.30, 2.14, 0.32), M.creamStoneMat);
    pillar.position.set(sx, 1.22, 3.48);
    root.add(pillar);
    for (let r = 0; r < 4; r++) {
      const quoin = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.24, 0.36), M.plinthStoneMat);
      quoin.position.set(sx, 0.42 + r * 0.48, 3.48);
      root.add(quoin);
    }
  }

  // Дровница с поленьями
  const alcoveBg = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.56, 0.22), M.sootMat);
  alcoveBg.position.set(0, 0.48, 3.50);
  root.add(alcoveBg);
  const logGeo = new THREE.CylinderGeometry(0.072, 0.078, 0.34, 8);
  logGeo.rotateX(Math.PI / 2);
  const logEndGeo = new THREE.CylinderGeometry(0.065, 0.065, 0.02, 8);
  logEndGeo.rotateX(Math.PI / 2);
  for (const row of [
    { y: 0.28, count: 8, x0: -0.60, step: 0.17 },
    { y: 0.41, count: 7, x0: -0.51, step: 0.17 },
    { y: 0.54, count: 5, x0: -0.34, step: 0.17 }
  ]) {
    for (let k = 0; k < row.count; k++) {
      const lx = row.x0 + k * row.step;
      const lz = 3.57 + ((k * 7) % 3) * 0.02;
      const log = new THREE.Mesh(logGeo, M.logBarkMat);
      log.position.set(lx, row.y, lz);
      root.add(log);
      const cut = new THREE.Mesh(logEndGeo, M.logCutMat);
      cut.position.set(lx, row.y, lz + 0.17);
      root.add(cut);
    }
  }

  // Полка перед топкой
  const hearthLedge = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.16, 0.52), M.plinthStoneMat);
  hearthLedge.position.set(0, 0.74, 3.68);
  root.add(hearthLedge);
  const hearthTrim = new THREE.Mesh(new THREE.BoxGeometry(2.22, 0.06, 0.56), M.darkWoodMat);
  hearthTrim.position.set(0, 0.65, 3.68);
  root.add(hearthTrim);

  // Топка и светящиеся угли
  const firebox = new THREE.Mesh(new THREE.CylinderGeometry(0.60, 0.60, 0.24, 14, 1, false, 0, Math.PI), M.ovenGlowMat);
  firebox.rotation.z = Math.PI / 2;
  firebox.rotation.y = Math.PI / 2;
  firebox.position.set(0, 1.05, 3.52);
  root.add(firebox);

  // Каменная арка из 9 клиньев
  for (let k = 0; k < 9; k++) {
    const ang = Math.PI * (1 - k / 8);
    const isKey = k === 4;
    const wedge = new THREE.Mesh(
      new THREE.BoxGeometry(isKey ? 0.26 : 0.20, isKey ? 0.34 : 0.26, 0.26),
      isKey ? M.plinthStoneMat : M.creamStoneMat
    );
    wedge.position.set(Math.cos(ang) * 0.72, 1.12 + Math.sin(ang) * 0.72, 3.56);
    wedge.rotation.z = ang - Math.PI / 2;
    root.add(wedge);
  }

  // Карниз и небольшая кирпичная труба печи
  const ovenCap = new THREE.Mesh(new THREE.BoxGeometry(2.76, 0.18, 2.08), M.plinthStoneMat);
  ovenCap.position.set(0, 2.34, 2.64);
  root.add(ovenCap);

  const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.64, 1.10, 0.64), M.brickMat);
  chimney.position.set(0.75, 2.95, 2.45);
  root.add(chimney);
  const chimneyRim = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.14, 0.78), M.plinthStoneMat);
  chimneyRim.position.set(0.75, 3.52, 2.45);
  root.add(chimneyRim);

  // Бункер для пшеницы слева (hX = -2.66, hZ = 2.52 — точные координаты HubModels370)
  const hX = -2.66, hZ = 2.52;
  const hopperPad = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.14, 1.86), M.plinthStoneMat);
  hopperPad.position.set(hX, 0.07, hZ);
  root.add(hopperPad);
  const hopperBody = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.94, 1.60), M.oakMat);
  hopperBody.position.set(hX, 0.61, hZ);
  root.add(hopperBody);
  const hopperRim = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.12, 1.76), M.darkWoodMat);
  hopperRim.position.set(hX, 1.08, hZ);
  root.add(hopperRim);
  const hopperGrain = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.14, 1.40), M.wheatMat);
  hopperGrain.position.set(hX, 1.07, hZ);
  root.add(hopperGrain);

  // Прилавок для готового хлеба справа (cX = 2.60, cZ = 2.48 — точные координаты HubModels370)
  const cX = 2.60, cZ = 2.48;
  const counterPad = new THREE.Mesh(new THREE.BoxGeometry(2.36, 0.12, 1.62), M.plinthStoneMat);
  counterPad.position.set(cX, 0.06, cZ);
  root.add(counterPad);
  const counterBase = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.86, 1.24), M.oakMat);
  counterBase.position.set(cX, 0.55, cZ);
  root.add(counterBase);
  const counterTop = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.12, 1.38), M.darkWoodMat);
  counterTop.position.set(cX, 1.02, cZ);
  root.add(counterTop);
  const counterCloth = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.04, 1.42), M.clothMat);
  counterCloth.position.set(cX, 1.08, cZ);
  root.add(counterCloth);
}

/**
 * ЭТАП 0 — Мельница не построена (старт новой игры):
 * Работающая печь спереди + старый низкий каменный цоколь-остов (y = 0..2.55)
 * под временным дощато-брезентовым навесом, старый каменный жёрнов сбоку и вывеска стройки.
 */
export function buildWindmillStage0_400(makeMat, tex370) {
  const M = createStageMaterials(makeMat, tex370);
  const root = new THREE.Group();
  root.name = 'WindmillStage0_Unbuilt';

  // 1. Работающая печь спереди
  addWorkingBakeryOven(root, M);

  // 2. Каменный цоколь-юбка (точно как в финальной мельнице)
  const basePlinth = new THREE.Mesh(new THREE.CylinderGeometry(3.04, 3.22, 0.44, 8), M.plinthStoneMat);
  basePlinth.position.y = 0.22;
  root.add(basePlinth);

  // 3. Низкий каменный 1-й ярус (обрывается на высоте ~2.45м)
  const lowTower = new THREE.Mesh(new THREE.CylinderGeometry(2.68, 2.90, 2.15, 8), M.creamStoneMat);
  lowTower.position.y = 1.48;
  root.add(lowTower);

  // Угловые каменные русты у основания
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const quoinBase = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.92, 0.36), M.plinthStoneMat);
    quoinBase.position.set(Math.sin(ang) * 2.86, 0.86, Math.cos(ang) * 2.86);
    quoinBase.rotation.y = ang;
    quoinBase.rotation.x = -0.095;
    root.add(quoinBase);
  }

  // Неровные «ступеньки» недоложенной каменной кладки по верхнему краю
  const capSteps = [
    { ang: 0.4, h: 0.46, w: 1.15 },
    { ang: 1.2, h: 0.28, w: 0.95 },
    { ang: 2.1, h: 0.54, w: 1.25 },
    { ang: 3.1, h: 0.36, w: 1.10 },
    { ang: 4.0, h: 0.48, w: 1.05 },
    { ang: 5.1, h: 0.30, w: 0.95 }
  ];
  for (const st of capSteps) {
    const block = new THREE.Mesh(new THREE.BoxGeometry(st.w, st.h, 0.42), M.plinthStoneMat);
    block.position.set(Math.sin(st.ang) * 2.48, 2.55 + st.h * 0.5, Math.cos(st.ang) * 2.48);
    block.rotation.y = st.ang;
    root.add(block);
  }

  // 4. Временный дощатый настил и синий брезентовый тент сверху, защищающий пекарню от дождя
  for (let i = -3; i <= 3; i++) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(5.1, 0.14, 0.22), M.darkWoodMat);
    beam.position.set(0, 3.04, i * 0.68);
    root.add(beam);
  }
  // Небольшой коньковый брус под тент
  const ridge = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 4.4), M.oakMat);
  ridge.position.set(0, 3.62, -0.15);
  root.add(ridge);
  for (const rz of [-1.75, 1.45]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.62, 0.16), M.darkWoodMat);
    post.position.set(0, 3.30, rz);
    root.add(post);
  }
  // Два ската брезентового тента
  for (const side of [-1, 1]) {
    const tarp = new THREE.Mesh(new THREE.BoxGeometry(2.75, 0.06, 4.55), M.tarpMat);
    tarp.position.set(side * 1.28, 3.36, -0.15);
    tarp.rotation.z = side * -0.22;
    root.add(tarp);
  }

  // 5. Старый каменный жёрнов, прислонённый к цоколю справа (+X)
  const millstone = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.76, 0.24, 16), M.plinthStoneMat);
  millstone.rotation.z = Math.PI * 0.5 - 0.26;
  millstone.rotation.y = 0.25;
  millstone.position.set(3.26, 0.72, 0.65);
  root.add(millstone);
  const stoneHole = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.28, 12), M.sootMat);
  stoneHole.rotation.z = Math.PI * 0.5 - 0.26;
  stoneHole.rotation.y = 0.25;
  stoneHole.position.set(3.26, 0.72, 0.65);
  root.add(stoneHole);

  // Пара пучков мха/травы у старого фундамента
  for (const [mx, mz, r] of [[-2.95, 1.35, 0.26], [-2.55, -2.05, 0.30], [2.40, -2.25, 0.24]]) {
    const moss = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 0), M.mossMat);
    moss.scale.set(1.2, 0.55, 1.1);
    moss.position.set(mx, 0.14, mz);
    root.add(moss);
  }

  // 6. Деревянная стойка-табличка стройки слева от печи
  const signPost = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.35, 0.12), M.darkWoodMat);
  signPost.position.set(-4.15, 0.68, 2.55);
  root.add(signPost);
  const signBoard = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.58, 0.08), M.oakMat);
  signBoard.position.set(-4.15, 1.22, 2.58);
  signBoard.rotation.y = 0.25;
  root.add(signBoard);
  const signTrim = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.08, 0.11), M.darkWoodMat);
  signTrim.position.set(-4.15, 1.52, 2.58);
  signTrim.rotation.y = 0.25;
  root.add(signTrim);

  return root;
}

/**
 * ЭТАП 1 — Ветряная мельница в процессе постройки:
 * Башня выложена до ~5.2м с фирменным средним поясом, вокруг — 2-ярусные деревянные леса,
 * приставная лестница, кран-лебёдка с канатом и грузом, торчащие стропила крыши,
 * стопки досок/кирпичей и прислонённая деревянная рама будущей лопасти.
 */
export function buildWindmillStage1_400(makeMat, tex370) {
  const M = createStageMaterials(makeMat, tex370);
  const root = new THREE.Group();
  root.name = 'WindmillStage1_UnderConstruction';

  // 1. Работающая печь спереди
  addWorkingBakeryOven(root, M);

  // 2. Каменный цоколь и возведённая часть башни (до y = 5.25 вместо финальных 6.70)
  const basePlinth = new THREE.Mesh(new THREE.CylinderGeometry(3.04, 3.22, 0.44, 8), M.plinthStoneMat);
  basePlinth.position.y = 0.22;
  root.add(basePlinth);

  const midTower = new THREE.Mesh(new THREE.CylinderGeometry(2.40, 2.90, 4.95, 8), M.creamStoneMat);
  midTower.position.y = 2.68;
  root.add(midTower);

  // Угловые русты
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const quoinBase = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.92, 0.36), M.plinthStoneMat);
    quoinBase.position.set(Math.sin(ang) * 2.86, 0.86, Math.cos(ang) * 2.86);
    quoinBase.rotation.y = ang;
    quoinBase.rotation.x = -0.095;
    root.add(quoinBase);
  }

  // Фирменный средний деревянный пояс + кованое кольцо (y = 3.35)
  const ringBeam1 = new THREE.Mesh(new THREE.TorusGeometry(2.74, 0.14, 6, 8), M.darkWoodMat);
  ringBeam1.rotation.x = Math.PI / 2;
  ringBeam1.rotation.z = Math.PI / 8;
  ringBeam1.position.y = 3.35;
  root.add(ringBeam1);

  const ringIron1 = new THREE.Mesh(new THREE.TorusGeometry(2.78, 0.045, 6, 8), M.ironMat);
  ringIron1.rotation.x = Math.PI / 2;
  ringIron1.rotation.z = Math.PI / 8;
  ringIron1.position.y = 3.35;
  root.add(ringIron1);

  // Недоложенная ступенчатая кромка камня наверху (y ≈ 5.15..5.75)
  for (let i = 0; i < 6; i++) {
    const ang = i * 1.05 + 0.3;
    const h = 0.26 + (i % 3) * 0.16;
    const st = new THREE.Mesh(new THREE.BoxGeometry(0.95, h, 0.38), M.plinthStoneMat);
    st.position.set(Math.sin(ang) * 2.26, 5.15 + h * 0.5, Math.cos(ang) * 2.26);
    st.rotation.y = ang;
    root.add(st);
  }

  // 3. Деревянные стропила каркаса будущего купола крыши (8 наклонных балок + центральная стойка)
  const kingPost = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.18, 2.45, 8), M.darkWoodMat);
  kingPost.position.set(0, 6.20, 0);
  root.add(kingPost);
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2;
    const rafter = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.85, 0.14), M.oakMat);
    rafter.position.set(Math.sin(ang) * 1.18, 6.12, Math.cos(ang) * 1.18);
    rafter.rotation.order = 'YXZ';
    rafter.rotation.y = ang;
    rafter.rotation.x = -0.68;
    root.add(rafter);
  }
  // Верхнее кольцо обвязки стропил
  const topRing = new THREE.Mesh(new THREE.TorusGeometry(2.28, 0.11, 6, 8), M.oakMat);
  topRing.rotation.x = Math.PI / 2;
  topRing.position.y = 5.20;
  root.add(topRing);

  // 4. ДВУХЪЯРУСНЫЕ СТРОИТЕЛЬНЫЕ ЛЕСА (справа + сзади + слева, не перекрывая фасад печи)
  const scafAngles = [Math.PI * 0.35, Math.PI * 0.65, Math.PI * 0.95, Math.PI * 1.25, Math.PI * 1.55, Math.PI * 1.75];
  const scafRInner = 3.05;
  const scafROuter = 3.85;
  const deckHeights = [2.45, 4.75];

  // Вертикальные брёвна-стойки лесов
  const poleGeo = new THREE.CylinderGeometry(0.075, 0.085, 5.55, 7);
  for (const ang of scafAngles) {
    for (const r of [scafRInner, scafROuter]) {
      const pole = new THREE.Mesh(poleGeo, M.darkWoodMat);
      pole.position.set(Math.sin(ang) * r, 2.78, Math.cos(ang) * r);
      root.add(pole);
    }
    // Поперечины между внутренней и внешней стойкой
    for (const y of deckHeights) {
      const cross = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.10, scafROuter - scafRInner + 0.22), M.darkWoodMat);
      const rm = (scafRInner + scafROuter) * 0.5;
      cross.position.set(Math.sin(ang) * rm, y - 0.05, Math.cos(ang) * rm);
      cross.rotation.y = ang;
      root.add(cross);
    }
  }

  // Настилы из досок + перила + диагональные укосины между соседними секциями
  for (let i = 0; i < scafAngles.length - 1; i++) {
    const a1 = scafAngles[i];
    const a2 = scafAngles[i + 1];
    const am = (a1 + a2) * 0.5;
    const rm = (scafRInner + scafROuter) * 0.5;
    const span = 2 * rm * Math.sin((a2 - a1) * 0.5) + 0.18;

    for (const y of deckHeights) {
      // Настил из 3 досок
      const deck = new THREE.Mesh(new THREE.BoxGeometry(span, 0.07, 0.78), M.oakMat);
      deck.position.set(Math.sin(am) * rm, y + 0.03, Math.cos(am) * rm);
      deck.rotation.y = am;
      root.add(deck);

      // Перила снаружи
      const rail = new THREE.Mesh(new THREE.BoxGeometry(span, 0.075, 0.075), M.darkWoodMat);
      rail.position.set(Math.sin(am) * scafROuter, y + 0.78, Math.cos(am) * scafROuter);
      rail.rotation.y = am;
      root.add(rail);
    }

    // Диагональная крестовина на нижнем ярусе
    if (i % 2 === 0) {
      const diag = new THREE.Mesh(new THREE.BoxGeometry(span * 1.25, 0.07, 0.07), M.darkWoodMat);
      diag.position.set(Math.sin(am) * scafROuter, 1.25, Math.cos(am) * scafROuter);
      diag.rotation.order = 'YXZ';
      diag.rotation.y = am;
      diag.rotation.z = 0.72;
      root.add(diag);
    }
  }

  // 5. ПРИСТАВНАЯ ДЕРЕВЯННАЯ ЛЕСТНИЦА СЛЕВА (-X)
  const ladderGrp = new THREE.Group();
  ladderGrp.position.set(-3.75, 1.32, 1.15);
  ladderGrp.rotation.y = -0.35;
  ladderGrp.rotation.z = -0.26;
  for (const sx of [-0.26, 0.26]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.075, 2.95, 0.075), M.oakMat);
    rail.position.set(sx, 0, 0);
    ladderGrp.add(rail);
  }
  for (let r = 0; r < 8; r++) {
    const rung = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.055, 0.055), M.darkWoodMat);
    rung.position.set(0, -1.22 + r * 0.35, 0);
    ladderGrp.add(rung);
  }
  root.add(ladderGrp);

  // 6. КРАН-ЛЕБЁДКА СВЕРХУ СПРАВА (+X/+Z) С КАНАТОМ И ПОДВЕШЕННОЙ ПАЧКОЙ КИРПИЧЕЙ
  const craneGrp = new THREE.Group();
  craneGrp.position.set(1.78, 5.25, 1.50);
  craneGrp.rotation.y = Math.PI * 0.34;
  const cranePost = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.55, 0.16), M.darkWoodMat);
  cranePost.position.set(0, 0.75, 0);
  craneGrp.add(cranePost);
  const craneArm = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 2.25), M.darkWoodMat);
  craneArm.position.set(0, 1.48, 0.85);
  craneGrp.add(craneArm);
  const craneBrace = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.11, 1.25), M.oakMat);
  craneBrace.position.set(0, 1.05, 0.45);
  craneBrace.rotation.x = -0.78;
  craneGrp.add(craneBrace);
  // Ролик и канат
  const pulley = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.09, 12), M.ironMat);
  pulley.rotation.z = Math.PI / 2;
  pulley.position.set(0, 1.38, 1.85);
  craneGrp.add(pulley);
  const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 2.65, 8), M.ropeMat);
  rope.position.set(0, 0.05, 1.85);
  craneGrp.add(rope);
  // Подвешенный поддон с кирпичами
  const pallet = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.08, 0.68), M.oakMat);
  pallet.position.set(0, -1.25, 1.85);
  craneGrp.add(pallet);
  const loadBricks = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.42, 0.56), M.brickMat);
  loadBricks.position.set(0, -1.00, 1.85);
  craneGrp.add(loadBricks);
  root.add(craneGrp);

  // 7. СТРОЙМАТЕРИАЛЫ У ОСНОВАНИЯ: СТОПКА ДОСОК, ПАЛЛЕТА КИРПИЧЕЙ, БОЧКА С РАСТВОРОМ
  // Стопка досок справа спереди
  for (let layer = 0; layer < 4; layer++) {
    for (let k = 0; k < 3; k++) {
      const plank = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.08, 0.24), layer % 2 === 0 ? M.oakMat : M.darkWoodMat);
      plank.position.set(4.15, 0.06 + layer * 0.09, 0.35 + k * 0.27);
      plank.rotation.y = 0.22;
      root.add(plank);
    }
  }
  // Паллета с кирпичами слева спереди
  const groundBricks = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.62, 0.78), M.brickMat);
  groundBricks.position.set(-4.05, 0.31, 1.15);
  groundBricks.rotation.y = -0.18;
  root.add(groundBricks);
  // Бочка с известковым раствором
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.28, 0.76, 12), M.darkWoodMat);
  barrel.position.set(-4.25, 0.38, 0.25);
  root.add(barrel);
  const mortar = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.29, 0.06, 12), M.mortarMat);
  mortar.position.set(-4.25, 0.74, 0.25);
  root.add(mortar);

  // 8. ОДНА ПРИСЛОНЁННАЯ ДЕРЕВЯННАЯ РАМА БУДУЩЕЙ ЛОПАСТИ (сзади-справа, ждёт монтажа!)
  const spareBlade = new THREE.Group();
  spareBlade.position.set(3.45, 1.35, -1.65);
  spareBlade.rotation.y = -0.65;
  spareBlade.rotation.x = -0.24;
  const spar = new THREE.Mesh(new THREE.BoxGeometry(0.13, 3.05, 0.13), M.darkWoodMat);
  spareBlade.add(spar);
  const outerRail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.25, 0.08), M.oakMat);
  outerRail.position.set(0.86, 0.25, 0);
  spareBlade.add(outerRail);
  for (let r = 0; r < 6; r++) {
    const rung = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.065, 0.065), M.oakMat);
    rung.position.set(0.44, -0.75 + r * 0.38, 0);
    spareBlade.add(rung);
  }
  root.add(spareBlade);

  return root;
}

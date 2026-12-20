import * as THREE from 'three';

/**
 * Обновлённые 3D-модели хаба v3.7.0:
 * - buildTrophyBooth370: Палатка трофеев с 3D-кубком, 2-уровневой витриной и бархатом
 * - buildRemasteredWindmill370: Детализированная оригинальная Пекарня-мельница с шестерёнками и вынесенным валом
 * - buildHubLantern370: Кованый деревенский фонарный столб на каменной тумбе
 */

export function buildTrophyBooth370(makeMat, tex370) {
  const mat = tex370.createMatFactory(makeMat, 'booth370');
  const root = new THREE.Group();

  const cobbleMat = mat(0xffffff, 1, { rep: [3, 1] });
  const counterMat = mat(0xffffff, 2, { rep: [2, 1] });
  const darkWoodMat = mat(0xffffff, 3, { rep: [1, 2] });
  const velvetMat = mat(0xffffff, 4, { rep: [2, 1] });
  const canopyMat = mat(0xffffff, 5, { rep: [2, 1], doubleSide: true });
  const brassMat = mat(0xffffff, 6);
  const signMat = mat(0xffffff, 7);
  const catalogMat = mat(0xffffff, 8);

  const warmOakMat = mat(0xc48244, 0);
  const ironMat = mat(0x3a3d46, 0);
  const amberGlowMat = mat(0xffe488, 0);
  const leatherMat = mat(0x6e3b1e, 0);
  const ropeRedMat = mat(0x9b1f36, 0);
  const potMat = mat(0xb85e36, 0);
  const leafMat = mat(0x3f8f3c, 0);
  const flowerGoldMat = mat(0xffcf38, 0);
  const flowerBlueMat = mat(0x4a90e2, 0);

  // 1. КАМЕННЫЙ ПОДИУМ-ФУНДАМЕНТ И ДЕРЕВЯННАЯ ОБВЯЗКА
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(4.82, 0.18, 1.86), cobbleMat);
  plinth.position.set(0, 0.09, 0);
  root.add(plinth);

  const plinthTrim = new THREE.Mesh(new THREE.BoxGeometry(4.66, 0.06, 1.72), darkWoodMat);
  plinthTrim.position.set(0, 0.20, 0);
  root.add(plinthTrim);

  // Небольшая каменная ступенька перед витриной (+Z)
  const frontStep = new THREE.Mesh(new THREE.BoxGeometry(2.85, 0.10, 0.34), cobbleMat);
  frontStep.position.set(0, 0.05, 1.06);
  root.add(frontStep);

  // 2. РЕЗНОЙ ПРИЛАВОК-ВИТРИНА С БАРХАТОМ И БАХРОМОЙ
  const counterBody = new THREE.Mesh(new THREE.BoxGeometry(4.36, 0.78, 1.42), counterMat);
  counterBody.position.set(0, 0.61, 0);
  root.add(counterBody);

  // Выступающая резная столешница
  const counterTop = new THREE.Mesh(new THREE.BoxGeometry(4.52, 0.08, 1.56), darkWoodMat);
  counterTop.position.set(0, 1.02, 0);
  root.add(counterTop);

  // Бархатное покрывало поверх столешницы
  const velvetTop = new THREE.Mesh(new THREE.BoxGeometry(4.18, 0.05, 1.32), velvetMat);
  velvetTop.position.set(0, 1.075, 0);
  root.add(velvetTop);

  // Свисающий передний бархатный ламбрекен с фестонами и золотыми кисточками
  const skirtPanel = new THREE.Mesh(new THREE.BoxGeometry(3.86, 0.24, 0.04), velvetMat);
  skirtPanel.position.set(0, 0.92, 0.78);
  root.add(skirtPanel);

  const skirtTrim = new THREE.Mesh(new THREE.BoxGeometry(3.88, 0.04, 0.055), brassMat);
  skirtTrim.position.set(0, 0.80, 0.785);
  root.add(skirtTrim);

  for (let i = 0; i < 9; i++) {
    const tx = -1.76 + i * 0.44;
    const tassel = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.095, 8), brassMat);
    tassel.position.set(tx, 0.74, 0.79);
    tassel.rotation.x = Math.PI;
    root.add(tassel);
  }

  // Ступенчатая задняя полка (+0.22м) под задний ряд трофеев, чтобы все 8 были отлично видны!
  const backRiser = new THREE.Mesh(new THREE.BoxGeometry(3.92, 0.22, 0.56), darkWoodMat);
  backRiser.position.set(0, 1.19, -0.32);
  root.add(backRiser);

  const backRiserVelvet = new THREE.Mesh(new THREE.BoxGeometry(3.84, 0.04, 0.50), velvetMat);
  backRiserVelvet.position.set(0, 1.31, -0.32);
  root.add(backRiserVelvet);

  const backRiserTrim = new THREE.Mesh(new THREE.BoxGeometry(3.94, 0.03, 0.035), brassMat);
  backRiserTrim.position.set(0, 1.30, -0.03);
  root.add(backRiserTrim);

  // 3. 8 МУЗЕЙНЫХ ПОСТАМЕНТОВ С ЛАТУННЫМИ ТАБЛИЧКАМИ + ОГРАЖДЕНИЕ С КАНАТИКОМ
  for (let i = 0; i < 8; i++) {
    const col = i % 4;
    const row = Math.floor(i / 4);
    const px = -1.42 + col * 0.95;
    const pz = row === 0 ? 0.28 : -0.28;
    const baseY = row === 0 ? 1.10 : 1.33;

    const pedBase = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.29, 0.045, 16), darkWoodMat);
    pedBase.position.set(px, baseY + 0.022, pz);
    root.add(pedBase);

    const pedRing = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.016, 8, 20), brassMat);
    pedRing.rotation.x = Math.PI / 2;
    pedRing.position.set(px, baseY + 0.044, pz);
    root.add(pedRing);

    const pedTop = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.025, 16), velvetMat);
    pedTop.position.set(px, baseY + 0.052, pz);
    root.add(pedTop);

    // Маленькая латунная именная табличка перед каждым постаментом
    const plaque = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.065, 0.025), brassMat);
    plaque.position.set(px, baseY + 0.035, pz + 0.27);
    plaque.rotation.x = -0.35;
    root.add(plaque);
  }

  // Миниатюрные латунные столбики с бархатным канатиком по передней кромке витрины
  const stX = [-1.85, -0.92, 0.0, 0.92, 1.85];
  for (let i = 0; i < stX.length; i++) {
    const sx = stX[i];
    const stBase = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.048, 0.025, 10), brassMat);
    stBase.position.set(sx, 1.09, 0.67);
    root.add(stBase);
    const stPole = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.018, 0.24, 8), brassMat);
    stPole.position.set(sx, 1.22, 0.67);
    root.add(stPole);
    const stBall = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 8), brassMat);
    stBall.position.set(sx, 1.35, 0.67);
    root.add(stBall);

    if (i < stX.length - 1) {
      const x1 = stX[i], x2 = stX[i + 1];
      const curve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(x1, 1.31, 0.67),
        new THREE.Vector3((x1 + x2) * 0.5, 1.21, 0.69),
        new THREE.Vector3(x2, 1.31, 0.67)
      );
      const rope = new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 0.014, 8, false), ropeRedMat);
      root.add(rope);
    }
  }

  // 4. 4 ВОСЬМИГРАННЫЕ РЕЗНЫЕ КОЛОННЫ, ПОДКОСЫ И ЗАДНЯЯ АЖУРНАЯ РЕШЁТКА
  for (const sx of [-2.12, 2.12]) {
    for (const sz of [-0.68, 0.68]) {
      // Каменно-железный башмак
      const shoe = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.135, 0.16, 8), ironMat);
      shoe.position.set(sx, 0.29, sz);
      root.add(shoe);

      // Восьмигранный столб из тёмного ореха
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.098, 2.28, 8), darkWoodMat);
      post.position.set(sx, 1.44, sz);
      root.add(post);

      // Латунное кольцо-капитель
      const capRing = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.10, 0.09, 8), brassMat);
      capRing.position.set(sx, 2.52, sz);
      root.add(capRing);

      // Резные диагональные подкосы внутрь по X
      const braceX = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.085, 0.085), darkWoodMat);
      braceX.position.set(sx + (sx < 0 ? 0.22 : -0.22), 2.34, sz);
      braceX.rotation.z = sx < 0 ? 0.68 : -0.68;
      root.add(braceX);
    }
    // Боковой подкос по Z
    const sideBeam = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.11, 1.48), darkWoodMat);
    sideBeam.position.set(sx, 2.54, 0);
    root.add(sideBeam);
  }

  // Верхние продольные балки (обвязка крыши)
  for (const sz of [-0.68, 0.68]) {
    const topBeam = new THREE.Mesh(new THREE.BoxGeometry(4.56, 0.12, 0.12), darkWoodMat);
    topBeam.position.set(0, 2.56, sz);
    root.add(topBeam);
  }

  // Задняя ажурная деревянная решётка и бархатный гобелен (оставляя бока открытыми!)
  const backMidRail = new THREE.Mesh(new THREE.BoxGeometry(4.16, 0.09, 0.08), darkWoodMat);
  backMidRail.position.set(0, 1.88, -0.68);
  root.add(backMidRail);

  for (const bx of [-1.45, -0.72, 0.0, 0.72, 1.45]) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.48, 0.05), darkWoodMat);
    slat.position.set(bx, 1.82, -0.68);
    root.add(slat);
  }

  // Центральный бархатный гобелен-задник с золотой каймой
  const tapestry = new THREE.Mesh(new THREE.BoxGeometry(2.65, 1.28, 0.04), velvetMat);
  tapestry.position.set(0, 1.84, -0.59);
  root.add(tapestry);

  const tapRod = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 2.86, 10), brassMat);
  tapRod.rotation.z = Math.PI / 2;
  tapRod.position.set(0, 2.46, -0.57);
  root.add(tapRod);
  for (const rx of [-1.45, 1.45]) {
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.048, 10, 8), brassMat);
    knob.position.set(rx, 2.46, -0.57);
    root.add(knob);
  }

  // 5. ДВУСКАТНАЯ ШАТРОВАЯ ПОЛОСАТАЯ КРЫША С ФЕСТОНАМИ И КОНЬКОМ
  const roofW = 5.06;
  const ridgeY = 3.24;
  const eaveY = 2.52;
  const halfD = 1.12;
  const slopeLen = Math.hypot(halfD, ridgeY - eaveY);
  const slopeAng = Math.atan2(ridgeY - eaveY, halfD);

  // Два ската полосатого тента
  for (const side of [-1, 1]) {
    const panel = new THREE.Mesh(new THREE.BoxGeometry(roofW, 0.09, slopeLen + 0.08), canopyMat);
    panel.position.set(0, (ridgeY + eaveY) * 0.5, side * halfD * 0.5);
    panel.rotation.x = side * slopeAng;
    root.add(panel);
  }

  // Треугольные фронтоны слева и справа (под коньком)
  const gableShape = new THREE.Shape();
  gableShape.moveTo(-halfD * 0.88, 0);
  gableShape.lineTo(halfD * 0.88, 0);
  gableShape.lineTo(0, ridgeY - eaveY - 0.04);
  gableShape.closePath();
  const gableGeo = new THREE.ExtrudeGeometry(gableShape, { depth: 0.08, bevelEnabled: false });
  gableGeo.rotateY(Math.PI / 2);
  for (const gx of [-2.16, 2.08]) {
    const gable = new THREE.Mesh(gableGeo, darkWoodMat);
    gable.position.set(gx, eaveY + 0.02, 0);
    root.add(gable);
  }

  // Коньковая балка и золотые навершия
  const ridgeBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, roofW + 0.16, 10), darkWoodMat);
  ridgeBeam.rotation.z = Math.PI / 2;
  ridgeBeam.position.set(0, ridgeY + 0.03, 0);
  root.add(ridgeBeam);

  for (const fx of [-roofW * 0.5 - 0.08, 0, roofW * 0.5 + 0.08]) {
    const spikeBase = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.08, 0.14, 10), brassMat);
    spikeBase.position.set(fx, ridgeY + 0.12, 0);
    root.add(spikeBase);
    const orb = new THREE.Mesh(new THREE.SphereGeometry(fx === 0 ? 0.11 : 0.075, 12, 10), brassMat);
    orb.position.set(fx, ridgeY + (fx === 0 ? 0.25 : 0.22), 0);
    root.add(orb);
  }
  // Центральная вершина-корона на коньке
  const finialTip = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.18, 8), brassMat);
  finialTip.position.set(0, ridgeY + 0.42, 0);
  root.add(finialTip);

  // Резные полукруглые фестоны по передней и задней кромке тента (плоские, свисают вниз)
  const numScallops = 14;
  const scW = roofW / numScallops;
  const scR = scW * 0.49;
  const scShape = new THREE.Shape();
  scShape.moveTo(-scR, 0);
  scShape.absarc(0, 0, scR, Math.PI, 0, false);
  scShape.closePath();
  const scGeo = new THREE.ExtrudeGeometry(scShape, { depth: 0.035, bevelEnabled: false });
  scGeo.translate(0, 0, -0.0175);
  const creamFlapMat = mat(0xf4e8c8, 0);
  for (const side of [-1, 1]) {
    for (let i = 0; i < numScallops; i++) {
      const sx = -roofW * 0.5 + (i + 0.5) * scW;
      const isRed = i % 2 === 0;
      const flap = new THREE.Mesh(scGeo, isRed ? ropeRedMat : creamFlapMat);
      flap.position.set(sx, eaveY - 0.02, side * (halfD - 0.02));
      root.add(flap);
    }
  }

  // 6. ОБЪЁМНАЯ 3D-ЭМБЛЕМА «ЗОЛОТОЙ КУБОК» НА ЩИТЕ-МЕДАЛЬОНЕ НАД КАРНИЗОМ (БЕЗ ТЕКСТА!)
  const emblem = new THREE.Group();
  emblem.position.set(0, 2.96, 0.86);
  emblem.rotation.x = -0.14;

  // Резной щит-медальон из тёмного ореха + бордовая вставка + золотой обод
  const shieldOuter = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.09, 20), darkWoodMat);
  shieldOuter.rotation.x = Math.PI / 2;
  emblem.add(shieldOuter);

  const shieldRim = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.036, 10, 24), brassMat);
  shieldRim.position.z = 0.042;
  emblem.add(shieldRim);

  const shieldInner = new THREE.Mesh(new THREE.CylinderGeometry(0.39, 0.39, 0.04, 20), velvetMat);
  shieldInner.rotation.x = Math.PI / 2;
  shieldInner.position.z = 0.035;
  emblem.add(shieldInner);

  // Декоративные лавровые ветви по бокам щита
  for (const side of [-1, 1]) {
    for (let k = 0; k < 5; k++) {
      const ang = -0.65 + k * 0.34;
      const lx = side * Math.cos(ang) * 0.49;
      const ly = Math.sin(ang) * 0.46;
      const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.068, 8, 6), brassMat);
      leaf.scale.set(1.45, 0.65, 0.42);
      leaf.position.set(lx, ly, 0.055);
      leaf.rotation.z = side * (ang + 0.55);
      emblem.add(leaf);
    }
  }

  // Объёмный 3D Золотой Кубок-трофей в центре медальона
  const cup = new THREE.Group();
  cup.position.set(0, -0.02, 0.14);

  // Постамент и ножка кубка
  const cupBase = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.075, 14), brassMat);
  cupBase.position.y = -0.24;
  cup.add(cupBase);

  const cupStem = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.072, 0.15, 12), brassMat);
  cupStem.position.y = -0.13;
  cup.add(cupStem);

  const cupCollar = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.022, 8, 16), brassMat);
  cupCollar.rotation.x = Math.PI / 2;
  cupCollar.position.y = -0.08;
  cup.add(cupCollar);

  // Чаша кубка (сужающаяся книзу, расширяющаяся кверху)
  const cupBowl = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.11, 0.28, 16), brassMat);
  cupBowl.position.y = 0.07;
  cup.add(cupBowl);

  const cupLip = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.028, 8, 20), brassMat);
  cupLip.rotation.x = Math.PI / 2;
  cupLip.position.y = 0.21;
  cup.add(cupLip);

  // Тёмная глубина внутри чаши
  const cupInside = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.14, 0.04, 14), leatherMat);
  cupInside.position.y = 0.205;
  cup.add(cupInside);

  // Две фигурные изогнутые ручки по бокам чаши
  for (const side of [-1, 1]) {
    const hCurve = new THREE.CubicBezierCurve3(
      new THREE.Vector3(side * 0.19, 0.18, 0),
      new THREE.Vector3(side * 0.36, 0.18, 0),
      new THREE.Vector3(side * 0.34, -0.02, 0),
      new THREE.Vector3(side * 0.14, -0.03, 0)
    );
    const handle = new THREE.Mesh(new THREE.TubeGeometry(hCurve, 14, 0.026, 8, false), brassMat);
    cup.add(handle);
  }

  // Объёмная пятиконечная звезда-рубин в центре чаши
  const starGeo = new THREE.OctahedronGeometry(0.068, 0);
  const star = new THREE.Mesh(starGeo, amberGlowMat);
  star.position.set(0, 0.08, 0.18);
  star.scale.set(1.0, 1.15, 0.55);
  cup.add(star);

  emblem.add(cup);
  root.add(emblem);

  // 7. ДВА ПОДВЕСНЫХ ЛАТУННЫХ ФОНАРЯ ПОД ПЕРЕДНИМИ СВЕГАМИ
  for (const lx of [-1.72, 1.72]) {
    const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.24, 6), ironMat);
    chain.position.set(lx, 2.38, 0.86);
    root.add(chain);

    const lCap = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.12, 6), brassMat);
    lCap.position.set(lx, 2.26, 0.86);
    root.add(lCap);

    const lGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.08, 0.20, 6), amberGlowMat);
    lGlass.position.set(lx, 2.11, 0.86);
    root.add(lGlass);

    const lBot = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.05, 0.06, 6), brassMat);
    lBot.position.set(lx, 1.99, 0.86);
    root.add(lBot);
  }

  // 8. УЮТНЫЕ СЮЖЕТНЫЕ ПРОПСЫ ПО БОКАМ (СУНДУК ИССЛЕДОВАТЕЛЯ + ПЮПИТР С КАТАЛОГОМ)
  // Слева: деревянный сундук коллекционера с ремнями, застёжками и свёрнутой картой
  const trunk = new THREE.Group();
  trunk.position.set(-2.04, 0.0, 1.08);
  trunk.rotation.y = 0.28;
  const trunkBody = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.34, 0.38), warmOakMat);
  trunkBody.position.y = 0.17;
  trunk.add(trunkBody);
  const trunkLid = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.56, 12, 1, false, 0, Math.PI), warmOakMat);
  trunkLid.rotation.z = Math.PI / 2;
  trunkLid.position.y = 0.34;
  trunk.add(trunkLid);
  for (const sx of [-0.18, 0.18]) {
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.36, 0.40), leatherMat);
    strap.position.set(sx, 0.18, 0);
    trunk.add(strap);
  }
  const clasp = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.04), brassMat);
  clasp.position.set(0, 0.31, 0.20);
  trunk.add(clasp);
  // Свёрнутая карта сокровищ на сундуке
  const mapRoll = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.38, 10), catalogMat);
  mapRoll.rotation.z = Math.PI / 2;
  mapRoll.rotation.y = -0.35;
  mapRoll.position.set(0.04, 0.54, 0.02);
  trunk.add(mapRoll);
  root.add(trunk);

  // Справа: пюпитр-подставка с раскрытой книгой находок + кувшин с полевыми цветами
  const lectern = new THREE.Group();
  lectern.position.set(2.04, 0.0, 1.08);
  lectern.rotation.y = -0.34;
  const lecFoot = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.20, 0.08, 8), darkWoodMat);
  lecFoot.position.y = 0.04;
  lectern.add(lecFoot);
  const lecPost = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.78, 8), darkWoodMat);
  lecPost.position.y = 0.44;
  lectern.add(lecPost);
  const lecDesk = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.045, 0.38), darkWoodMat);
  lecDesk.position.set(0, 0.86, 0);
  lecDesk.rotation.x = 0.42;
  lectern.add(lecDesk);
  const bookCover = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.035, 0.31), ropeRedMat);
  bookCover.position.set(0, 0.895, 0.01);
  bookCover.rotation.x = 0.42;
  lectern.add(bookCover);
  const bookPages = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.28), catalogMat);
  bookPages.position.set(0, 0.916, 0.018);
  bookPages.rotation.x = -Math.PI / 2 + 0.42;
  lectern.add(bookPages);
  root.add(lectern);

  // Глиняный кувшин с цветами на правом краю прилавка
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.07, 0.18, 12), potMat);
  pot.position.set(1.94, 1.15, -0.42);
  root.add(pot);
  for (let f = 0; f < 5; f++) {
    const ang = (f / 5) * Math.PI * 2;
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.22, 5), leafMat);
    stem.position.set(1.94 + Math.cos(ang) * 0.04, 1.28, -0.42 + Math.sin(ang) * 0.04);
    stem.rotation.z = Math.cos(ang) * 0.28;
    stem.rotation.x = Math.sin(ang) * 0.28;
    root.add(stem);
    const bloom = new THREE.Mesh(new THREE.SphereGeometry(0.038, 8, 6), f % 2 === 0 ? flowerGoldMat : flowerBlueMat);
    bloom.position.set(1.94 + Math.cos(ang) * 0.08, 1.39, -0.42 + Math.sin(ang) * 0.08);
    root.add(bloom);
  }

  return root;
}

function buildDetailedCogwheel(radius, thickness, teeth, woodMat, darkWoodMat, ironMat, brassMat) {
  const g = new THREE.Group();
  const cogThin = 0.010;
  // Массивный дубовый обод с фаской (два кольца + боковой бандаж)
  const rimMain = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.80, radius * 0.18, 8, 20), woodMat);
  rimMain.rotation.y = Math.PI / 2;
  rimMain.scale.set(1, 1, 0.72);
  rimMain.userData.outlineThickness = cogThin;
  g.add(rimMain);

  // Кованое железное кольцо-стяжка с обеих сторон обода (без толстой обводки)
  for (const sx of [-thickness * 0.42, thickness * 0.42]) {
    const ironBand = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.80, 0.026, 6, 20), ironMat);
    ironBand.rotation.y = Math.PI / 2;
    ironBand.position.x = sx;
    ironBand.userData.noOutline = true;
    g.add(ironBand);
  }

  // 4 широкие резные спицы + латунные заклёпки на стыке с ободом
  for (let s = 0; s < 4; s++) {
    const ang = (s * Math.PI) / 4;
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(thickness * 0.72, radius * 1.56, 0.105), darkWoodMat);
    spoke.rotation.x = ang;
    spoke.userData.outlineThickness = cogThin;
    g.add(spoke);
    for (const dir of [-1, 1]) {
      const riv = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, thickness * 1.05, 6), brassMat);
      riv.rotation.z = Math.PI / 2;
      riv.position.set(0, Math.cos(ang) * dir * radius * 0.78, Math.sin(ang) * dir * radius * 0.78);
      riv.userData.noOutline = true;
      g.add(riv);
    }
  }

  // Усиленная ступица с железным фланцем и шестигранной гайкой
  const hubWood = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.34, radius * 0.36, thickness + 0.10, 12), darkWoodMat);
  hubWood.rotation.z = Math.PI / 2;
  hubWood.userData.outlineThickness = cogThin;
  g.add(hubWood);
  const hubFlange = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.25, radius * 0.25, thickness + 0.16, 10), ironMat);
  hubFlange.rotation.z = Math.PI / 2;
  hubFlange.userData.noOutline = true;
  g.add(hubFlange);
  const nut = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.14, radius * 0.14, thickness + 0.22, 6), brassMat);
  nut.rotation.z = Math.PI / 2;
  nut.userData.noOutline = true;
  g.add(nut);

  // Крупные трапециевидные деревянные зубья с коваными наконечниками
  for (let i = 0; i < teeth; i++) {
    const ang = (i / teeth) * Math.PI * 2;
    const tooth = new THREE.Mesh(new THREE.BoxGeometry(thickness * 0.94, 0.17, 0.14), darkWoodMat);
    tooth.position.set(0, Math.cos(ang) * (radius + 0.045), Math.sin(ang) * (radius + 0.045));
    tooth.rotation.x = -ang;
    tooth.userData.outlineThickness = cogThin;
    g.add(tooth);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(thickness * 0.98, 0.045, 0.115), ironMat);
    cap.position.set(0, Math.cos(ang) * (radius + 0.125), Math.sin(ang) * (radius + 0.125));
    cap.rotation.x = -ang;
    cap.userData.noOutline = true;
    g.add(cap);
  }
  return g;
}

/**
 * Верная детализация ОРИГИНАЛЬНОЙ мельницы-пекарни из игры (v3.7.0).
 * Полностью сохраняет узнаваемый силуэт v1:
 * - Цельная сужающаяся светло-каменная восьмигранная башня (r 2.9 -> 2.25, h 6.7м)
 * - Два фирменных тёмно-деревянных кольцевых пояса на y=3.35 и y=6.50 (теперь с ковкой и кронштейнами)
 * - Коническая терракотовая черепичная крыша (y=8.2) и каменная труба (1.5, 7.7, -0.8)
 * - Поднятые решётчатые лопасти на родной оси (0, 6.18, 2.74)
 * - Спереди: детализированная арочная печь с дровницей и 3D-кренделем, бункер зерна с ковкой и жёлобом,
 *   и открытый прилавок для хлеба со скатертью и корзинками (без единого пересечения!).
 */

export function buildRemasteredWindmill370(makeMat, tex370) {
  const mat = tex370.createMatFactory(makeMat, 'mill370');
  const root = new THREE.Group();

  // Светлый тёплый камень (как в оригинале 0xfff8eb!), черепица, дуб, тёмное дерево, паруса, кирпич, скатерть
  const creamStoneMat = mat(0xfff6e6, 1, { rep: [4, 4] });
  const plinthStoneMat = mat(0xdfd6c6, 1, { rep: [4, 1] });
  const roofMat = mat(0xffffff, 3, { rep: [4, 2] });
  const darkWoodMat = mat(0xffffff, 4, { rep: [1, 2] });
  const oakMat = mat(0xffffff, 5, { rep: [2, 1] });
  const sailMat = mat(0xffffff, 6, { rep: [1, 2], doubleSide: true });
  const brickMat = mat(0xffffff, 7, { rep: [2, 2] });
  const clothMat = mat(0xffffff, 8, { rep: [2, 1] });

  const ironMat = mat(0x3a3e46, 0);
  const brassMat = mat(0xe6b43c, 0);
  const goldMat = mat(0xf4be38, 0);
  const breadCrustMat = mat(0xe69838, 0);
  const saltMat = mat(0xfffaf0, 0);
  const ovenGlowMat = makeMat({ color: 0xff7b1a, emissive: 0xff5a00, emissiveIntensity: 0.95 });
  const emberRedMat = mat(0xff4e16, 0);
  const sootMat = mat(0x28201c, 0);
  const logBarkMat = mat(0x5c361c, 0);
  const logCutMat = mat(0xe6c896, 0);
  const windowGlowMat = mat(0xffe68a, 0);
  const sackMat = mat(0xe4d4ae, 0);
  const wheatMat = mat(0xf4c842, 0);
  const basketMat = mat(0xc98a42, 0);
  const crockMat = mat(0xc86438, 0);
  const crockGlazeMat = mat(0xf2e4c8, 0);
  const clothRedMat = mat(0xd63a34, 0);
  const leafMat = mat(0x3e8c3a, 0);
  const flowerRedMat = mat(0xe63946, 0);
  const flowerYellowMat = mat(0xffcf38, 0);
  const steelMat = mat(0xc4ccd6, 0);

  // =========================================================================
  // 1. ОРИГИНАЛЬНАЯ СВЕТЛО-КАМЕННАЯ БАШНЯ + 2 ДЕРЕВЯННЫХ ПОЯСА С КОВКОЙ
  // =========================================================================
  // Низкий каменный цоколь-юбка у земли
  const basePlinth = new THREE.Mesh(new THREE.CylinderGeometry(3.04, 3.22, 0.44, 8), plinthStoneMat);
  basePlinth.position.y = 0.22;
  root.add(basePlinth);

  // Родная сужающаяся 8-гранная башня из светлого тёплого камня (r 2.90 -> 2.25, h 6.70)
  const tower = new THREE.Mesh(new THREE.CylinderGeometry(2.25, 2.90, 6.70, 8), creamStoneMat);
  tower.position.y = 3.35;
  root.add(tower);

  // Угловые вертикальные каменные накладки-русты на нижнем ярусе для объёма
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const quoinBase = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.92, 0.36), plinthStoneMat);
    quoinBase.position.set(Math.sin(ang) * 2.86, 0.86, Math.cos(ang) * 2.86);
    quoinBase.rotation.y = ang;
    quoinBase.rotation.x = -0.095;
    root.add(quoinBase);
  }

  // Фирменный средний деревянный пояс (y=3.35) + кованые скобы и подкосы
  const ringBeam1 = new THREE.Mesh(new THREE.TorusGeometry(2.60, 0.14, 6, 8), darkWoodMat);
  ringBeam1.rotation.x = Math.PI / 2;
  ringBeam1.rotation.z = Math.PI / 8;
  ringBeam1.position.y = 3.35;
  root.add(ringBeam1);

  const ringIron1 = new THREE.Mesh(new THREE.TorusGeometry(2.64, 0.04, 6, 8), ironMat);
  ringIron1.rotation.x = Math.PI / 2;
  ringIron1.rotation.z = Math.PI / 8;
  ringIron1.position.y = 3.35;
  root.add(ringIron1);

  // Фирменный верхний деревянный пояс под крышей (y=6.50) + 8 резных кронштейнов
  const ringBeam2 = new THREE.Mesh(new THREE.TorusGeometry(2.29, 0.14, 6, 8), darkWoodMat);
  ringBeam2.rotation.x = Math.PI / 2;
  ringBeam2.rotation.z = Math.PI / 8;
  ringBeam2.position.y = 6.50;
  root.add(ringBeam2);

  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const corbel = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.36, 0.22), darkWoodMat);
    corbel.position.set(Math.sin(ang) * 2.34, 6.26, Math.cos(ang) * 2.34);
    corbel.rotation.y = ang;
    corbel.rotation.x = 0.42;
    root.add(corbel);
  }

  // Аккуратные врезанные окошки со ставнями на верхнем ярусе башни (слева, справа, сзади)
  for (const wAng of [Math.PI * 0.5, -Math.PI * 0.5, Math.PI]) {
    const winGrp = new THREE.Group();
    const r = 2.40;
    winGrp.position.set(Math.sin(wAng) * r, 4.78, Math.cos(wAng) * r);
    winGrp.rotation.y = wAng;

    const stoneFrame = new THREE.Mesh(new THREE.BoxGeometry(0.96, 1.12, 0.28), plinthStoneMat);
    winGrp.add(stoneFrame);
    const woodFrame = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.94, 0.32), darkWoodMat);
    winGrp.add(woodFrame);
    const pane = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.78, 0.34), windowGlowMat);
    winGrp.add(pane);
    const mullV = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.80, 0.36), darkWoodMat);
    winGrp.add(mullV);
    const mullH = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.055, 0.36), darkWoodMat);
    winGrp.add(mullH);
    for (const sx of [-0.52, 0.52]) {
      const shutter = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.92, 0.07), oakMat);
      shutter.position.set(sx, 0, 0.16);
      shutter.rotation.y = sx < 0 ? 0.35 : -0.35;
      winGrp.add(shutter);
    }
    const sill = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.14, 0.34), darkWoodMat);
    sill.position.set(0, -0.58, 0.08);
    winGrp.add(sill);
    for (let f = -1; f <= 1; f++) {
      const bush = new THREE.Mesh(new THREE.SphereGeometry(0.11, 7, 6), leafMat);
      bush.position.set(f * 0.24, -0.45, 0.16);
      winGrp.add(bush);
      const fl = new THREE.Mesh(new THREE.SphereGeometry(0.055, 6, 5), f === 0 ? flowerYellowMat : flowerRedMat);
      fl.position.set(f * 0.24, -0.36, 0.20);
      winGrp.add(fl);
    }
    root.add(winGrp);
  }

  // Компактная арочная дубовая дверь сзади (-Z), плотно вписанная в каменную башню
  const doorGrp = new THREE.Group();
  doorGrp.position.set(0, 0, -2.74);
  doorGrp.rotation.y = Math.PI;
  const doorPortal = new THREE.Mesh(new THREE.BoxGeometry(1.44, 2.22, 0.56), plinthStoneMat);
  doorPortal.position.set(0, 1.18, -0.14);
  doorGrp.add(doorPortal);
  const doorStep = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.14, 0.58), plinthStoneMat);
  doorStep.position.set(0, 0.07, 0.24);
  doorGrp.add(doorStep);
  const doorRect = new THREE.Mesh(new THREE.BoxGeometry(0.98, 1.48, 0.12), oakMat);
  doorRect.position.set(0, 0.92, 0.12);
  doorGrp.add(doorRect);
  const archShape = new THREE.Shape();
  archShape.moveTo(-0.49, 0);
  archShape.absarc(0, 0, 0.49, Math.PI, 0, true);
  archShape.closePath();
  const doorArchGeo = new THREE.ExtrudeGeometry(archShape, { depth: 0.12, bevelEnabled: false });
  doorArchGeo.translate(0, 0, -0.06);
  const doorTop = new THREE.Mesh(doorArchGeo, oakMat);
  doorTop.position.set(0, 1.66, 0.12);
  doorGrp.add(doorTop);
  for (const hy of [0.68, 1.46]) {
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.08, 0.04), ironMat);
    strap.position.set(-0.14, hy, 0.19);
    doorGrp.add(strap);
  }
  const dRing = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.018, 6, 12), brassMat);
  dRing.position.set(0.30, 1.06, 0.21);
  doorGrp.add(dRing);
  root.add(doorGrp);

  // =========================================================================
  // 2. ОРИГИНАЛЬНАЯ КОНИЧЕСКАЯ ЧЕРЕПИЧНАЯ КРЫША + КАМЕННАЯ ТРУБА + ЛОПАСТИ
  // =========================================================================
  const roof = new THREE.Mesh(new THREE.ConeGeometry(3.28, 3.25, 8), roofMat);
  roof.position.y = 8.20;
  root.add(roof);

  // Аккуратный деревянный обод по низу крыши + шпиль
  const roofRim = new THREE.Mesh(new THREE.TorusGeometry(3.22, 0.08, 6, 8), darkWoodMat);
  roofRim.rotation.x = Math.PI / 2;
  roofRim.rotation.z = Math.PI / 8;
  roofRim.position.y = 6.62;
  root.add(roofRim);

  const capFinial = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.28, 0.34, 8), darkWoodMat);
  capFinial.position.y = 9.86;
  root.add(capFinial);
  const capOrb = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), goldMat);
  capOrb.position.y = 10.10;
  root.add(capOrb);

  // Каменная труба на точном оригинальном месте (1.5, 7.7, -0.8) с колпаком
  const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.96, 2.35, 0.96), creamStoneMat);
  chimney.position.set(1.50, 7.70, -0.80);
  root.add(chimney);
  const chimneyCap = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.22, 1.16), darkWoodMat);
  chimneyCap.position.set(1.50, 8.90, -0.80);
  root.add(chimneyCap);
  const chimneyPot = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.20, 0.32, 8), roofMat);
  chimneyPot.position.set(1.50, 9.15, -0.80);
  root.add(chimneyPot);

  // Выносная балка-короба оси лопастей с подкосом — выносит лопасти ЧИСТО перед свесом крыши (0 пересечений!)
  const hubMount = new THREE.Mesh(new THREE.BoxGeometry(0.90, 0.90, 1.68), darkWoodMat);
  hubMount.position.set(0, 6.18, 2.66);
  root.add(hubMount);
  const hubMountCap = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.16, 1.78), roofMat);
  hubMountCap.position.set(0, 6.66, 2.68);
  root.add(hubMountCap);
  const hubBrace = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.86, 0.24), darkWoodMat);
  hubBrace.position.set(0, 5.56, 2.98);
  hubBrace.rotation.x = 0.68;
  root.add(hubBrace);

  const hub = new THREE.Group();
  hub.position.set(0, 6.18, 3.62);
  hub.rotation.z = 0.36;

  const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 0.68, 10), darkWoodMat);
  axle.rotation.x = Math.PI / 2;
  hub.add(axle);
  const noseCap = new THREE.Mesh(new THREE.ConeGeometry(0.30, 0.32, 10), ironMat);
  noseCap.rotation.x = Math.PI / 2;
  noseCap.position.z = 0.46;
  hub.add(noseCap);
  const hubRing = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.045, 8, 16), ironMat);
  hubRing.position.z = 0.18;
  hub.add(hubRing);

  for (let i = 0; i < 4; i++) {
    const arm = new THREE.Group();
    arm.rotation.z = (i * Math.PI) / 2;
    const spar = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.78, 0.14), darkWoodMat);
    spar.position.y = 1.40;
    arm.add(spar);
    const outerRail = new THREE.Mesh(new THREE.BoxGeometry(0.075, 2.08, 0.075), darkWoodMat);
    outerRail.position.set(0.92, 1.72, 0.04);
    arm.add(outerRail);
    for (let r = 0; r < 6; r++) {
      const ry = 0.76 + r * 0.37;
      const rung = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.07, 0.065), darkWoodMat);
      rung.position.set(0.48, ry, 0.04);
      arm.add(rung);
    }
    const sail = new THREE.Mesh(new THREE.BoxGeometry(0.84, 1.98, 0.04), sailMat);
    sail.position.set(0.50, 1.72, 0.085);
    sail.rotation.y = 0.07;
    arm.add(sail);
    hub.add(arm);
  }
  root.add(hub);

  // =========================================================================
  // 3. ДЕТАЛИЗИРОВАННАЯ ПЕЧЬ СПЕРЕДИ (БЕЗ ПЕРЕСЕЧЕНИЙ!)
  // =========================================================================
  const ovenPlinth = new THREE.Mesh(new THREE.BoxGeometry(2.74, 0.20, 2.16), plinthStoneMat);
  ovenPlinth.position.set(0, 0.10, 2.66);
  root.add(ovenPlinth);

  const ovenBody = new THREE.Mesh(new THREE.BoxGeometry(2.60, 2.06, 1.90), brickMat);
  ovenBody.position.set(0, 1.23, 2.62);
  root.add(ovenBody);

  for (const sx of [-1.22, 1.22]) {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.30, 2.14, 0.32), creamStoneMat);
    pillar.position.set(sx, 1.22, 3.48);
    root.add(pillar);
    for (let r = 0; r < 4; r++) {
      const quoin = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.24, 0.36), plinthStoneMat);
      quoin.position.set(sx, 0.42 + r * 0.48, 3.48);
      root.add(quoin);
    }
  }

  // Дровница с поленьями
  const alcoveBg = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.56, 0.22), sootMat);
  alcoveBg.position.set(0, 0.48, 3.50);
  root.add(alcoveBg);
  const logGeo = new THREE.CylinderGeometry(0.072, 0.078, 0.34, 8);
  logGeo.rotateX(Math.PI / 2);
  const logEndGeo = new THREE.CylinderGeometry(0.065, 0.065, 0.02, 8);
  logEndGeo.rotateX(Math.PI / 2);
  for (const row of [
    { y: 0.28, count: 8, x0: -0.60, step: 0.17 },
    { y: 0.41, count: 7, x0: -0.51, step: 0.17 },
    { y: 0.54, count: 5, x0: -0.34, step: 0.17 },
  ]) {
    for (let k = 0; k < row.count; k++) {
      const lx = row.x0 + k * row.step;
      const lz = 3.57 + ((k * 7) % 3) * 0.02;
      const log = new THREE.Mesh(logGeo, logBarkMat);
      log.position.set(lx, row.y, lz);
      root.add(log);
      const cut = new THREE.Mesh(logEndGeo, logCutMat);
      cut.position.set(lx, row.y, lz + 0.17);
      root.add(cut);
    }
  }

  const hearthLedge = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.16, 0.52), plinthStoneMat);
  hearthLedge.position.set(0, 0.74, 3.68);
  root.add(hearthLedge);
  const hearthTrim = new THREE.Mesh(new THREE.BoxGeometry(2.22, 0.06, 0.56), darkWoodMat);
  hearthTrim.position.set(0, 0.65, 3.68);
  root.add(hearthTrim);

  // Рельефная арка из 9 клиньев
  const archR = 0.72, archCenterY = 1.12;
  for (let k = 0; k < 9; k++) {
    const ang = Math.PI * (1 - k / 8);
    const isKey = k === 4;
    const vStone = new THREE.Mesh(new THREE.BoxGeometry(isKey ? 0.26 : 0.21, isKey ? 0.32 : 0.23, 0.26), creamStoneMat);
    vStone.position.set(Math.cos(ang) * archR, archCenterY + Math.sin(ang) * archR + (isKey ? 0.04 : 0), 3.56 + (isKey ? 0.03 : 0));
    vStone.rotation.z = ang - Math.PI / 2;
    root.add(vStone);
  }
  for (const sx of [-0.72, 0.72]) {
    const jamb = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.42, 0.24), creamStoneMat);
    jamb.position.set(sx, 0.96, 3.56);
    root.add(jamb);
  }

  const fireboxBack = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.94, 0.16), ovenGlowMat);
  fireboxBack.position.set(0, 1.24, 3.50);
  root.add(fireboxBack);
  for (let c = 0; c < 9; c++) {
    const ember = new THREE.Mesh(new THREE.DodecahedronGeometry(0.08, 0), c % 2 === 0 ? emberRedMat : ovenGlowMat);
    ember.scale.set(1.2, 0.65, 1.0);
    ember.position.set(-0.44 + c * 0.11, 0.86, 3.56 + (c % 2) * 0.05);
    root.add(ember);
  }

  // Заслонка, лопата, кочерга и 2 фонаря
  const ironDoor = new THREE.Group();
  ironDoor.position.set(-0.74, 1.16, 3.68);
  ironDoor.rotation.y = -1.62;
  const doorPlate = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.68, 0.04), ironMat);
  doorPlate.position.set(0.23, 0, 0);
  ironDoor.add(doorPlate);
  const doorHandle = new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.015, 6, 12), brassMat);
  doorHandle.position.set(0.38, 0, 0.038);
  ironDoor.add(doorHandle);
  root.add(ironDoor);

  const peel = new THREE.Group();
  peel.position.set(1.16, 0.96, 3.80);
  peel.rotation.z = -0.14;
  peel.rotation.x = -0.10;
  const peelHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.030, 1.50, 8), oakMat);
  peelHandle.position.y = 0.22;
  peel.add(peelHandle);
  const peelBlade = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.42, 0.035), oakMat);
  peelBlade.position.y = -0.66;
  peel.add(peelBlade);
  root.add(peel);

  const poker = new THREE.Group();
  poker.position.set(-1.26, 1.38, 3.74);
  const pHook = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.08, 6), ironMat);
  pHook.rotation.x = Math.PI / 2;
  pHook.position.y = 0.44;
  poker.add(pHook);
  const pShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.92, 6), ironMat);
  poker.add(pShaft);
  const pTip = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.036, 0.028), ironMat);
  pTip.position.set(0.06, -0.44, 0);
  poker.add(pTip);
  root.add(poker);

  for (const lx of [-1.20, 1.20]) {
    const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.34), ironMat);
    bracket.position.set(lx, 2.22, 3.72);
    root.add(bracket);
    const lCap = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.12, 6), ironMat);
    lCap.position.set(lx, 2.14, 3.84);
    root.add(lCap);
    const lGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.08, 0.20, 6), windowGlowMat);
    lGlass.position.set(lx, 1.99, 3.84);
    root.add(lGlass);
    const lBot = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.05, 0.06, 6), ironMat);
    lBot.position.set(lx, 1.87, 3.84);
    root.add(lBot);
  }

  for (const side of [-1, 1]) {
    const oRoof = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.14, 2.38), roofMat);
    oRoof.position.set(side * 0.72, 2.52, 2.66);
    oRoof.rotation.z = -side * 0.34;
    root.add(oRoof);
  }
  const oRidge = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.20, 2.44), darkWoodMat);
  oRidge.position.set(0, 2.82, 2.66);
  root.add(oRidge);

  // 3D-эмблема «Золотой крендель»
  const emblem = new THREE.Group();
  emblem.position.set(0, 3.02, 3.80);
  const shield = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.58, 0.10, 20), darkWoodMat);
  shield.rotation.x = Math.PI / 2;
  emblem.add(shield);
  const shieldRim = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.044, 8, 24), goldMat);
  shieldRim.position.z = 0.042;
  emblem.add(shieldRim);
  const pretzelLoopL = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.070, 10, 18), breadCrustMat);
  pretzelLoopL.position.set(-0.14, 0.06, 0.10);
  emblem.add(pretzelLoopL);
  const pretzelLoopR = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.070, 10, 18), breadCrustMat);
  pretzelLoopR.position.set(0.14, 0.06, 0.10);
  emblem.add(pretzelLoopR);
  const pretzelBot = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.070, 10, 18, Math.PI), breadCrustMat);
  pretzelBot.rotation.z = Math.PI;
  pretzelBot.position.set(0, -0.02, 0.11);
  emblem.add(pretzelBot);
  for (const [sx, sy] of [[-0.22, 0.16], [0.20, 0.18], [-0.08, -0.22], [0.10, -0.20], [0.0, 0.04]]) {
    const salt = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.045, 0.035), saltMat);
    salt.position.set(sx, sy, 0.175);
    salt.rotation.z = 0.4;
    emblem.add(salt);
  }
  for (const sx of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.CapsuleGeometry(0.058, 0.36, 4, 8), goldMat);
    ear.position.set(sx * 0.58, -0.02, 0.06);
    ear.rotation.z = -sx * 0.25;
    emblem.add(ear);
  }
  root.add(emblem);

  // =========================================================================
  // 4. ДЕТАЛИЗИРОВАННЫЙ БУНКЕР ЗЕРНА + ЖЁЛОБ + ШЕСТЕРЁНКИ (СЛЕВА)
  // =========================================================================
  const hX = -2.66, hZ = 2.52;
  const hopperPad = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.14, 1.86), plinthStoneMat);
  hopperPad.position.set(hX, 0.07, hZ);
  root.add(hopperPad);
  const hopperBody = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.94, 1.60), oakMat);
  hopperBody.position.set(hX, 0.61, hZ);
  root.add(hopperBody);
  for (const sx of [-0.88, 0.88]) {
    for (const sz of [-0.79, 0.79]) {
      const hPost = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.04, 0.14), darkWoodMat);
      hPost.position.set(hX + sx, 0.62, hZ + sz);
      root.add(hPost);
    }
  }
  for (const by of [0.34, 0.84]) {
    const strapFB = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.07, 1.68), ironMat);
    strapFB.position.set(hX, by, hZ);
    root.add(strapFB);
  }
  for (const fw of [
    { w: 2.02, h: 0.24, d: 0.10, x: 0, z: 0.84, rx: 0.32, rz: 0 },
    { w: 2.02, h: 0.24, d: 0.10, x: 0, z: -0.84, rx: -0.32, rz: 0 },
    { w: 0.10, h: 0.24, d: 1.80, x: -0.93, z: 0, rx: 0, rz: 0.32 },
    { w: 0.10, h: 0.24, d: 1.80, x: 0.93, z: 0, rx: 0, rz: -0.32 },
  ]) {
    const fMesh = new THREE.Mesh(new THREE.BoxGeometry(fw.w, fw.h, fw.d), darkWoodMat);
    fMesh.position.set(hX + fw.x, 1.14, hZ + fw.z);
    fMesh.rotation.set(fw.rx, 0, fw.rz);
    root.add(fMesh);
  }
  const hopperGrain = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.14, 1.40), wheatMat);
  hopperGrain.position.set(hX, 1.06, hZ);
  root.add(hopperGrain);
  const grainMound = new THREE.Mesh(new THREE.SphereGeometry(0.64, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), wheatMat);
  grainMound.scale.set(0.95, 0.26, 0.80);
  grainMound.position.set(hX, 1.10, hZ);
  root.add(grainMound);

  const gateFrame = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.42, 0.08), ironMat);
  gateFrame.position.set(hX, 0.56, hZ + 0.83);
  root.add(gateFrame);
  const gatePlate = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.30, 0.09), darkWoodMat);
  gatePlate.position.set(hX, 0.56, hZ + 0.84);
  root.add(gatePlate);
  const gateLever = new THREE.Mesh(new THREE.CylinderGeometry(0.020, 0.020, 0.40, 8), ironMat);
  gateLever.rotation.z = -0.55;
  gateLever.position.set(hX + 0.26, 0.72, hZ + 0.88);
  root.add(gateLever);
  const leverKnob = new THREE.Mesh(new THREE.SphereGeometry(0.052, 8, 6), brassMat);
  leverKnob.position.set(hX + 0.38, 0.88, hZ + 0.88);
  root.add(leverKnob);

  const wallPort = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.64, 0.56), darkWoodMat);
  wallPort.position.set(-1.72, 2.02, 2.08);
  wallPort.rotation.y = -0.62;
  root.add(wallPort);
  const chuteGrp = new THREE.Group();
  chuteGrp.position.set(-2.22, 1.72, 2.26);
  chuteGrp.rotation.y = -0.30;
  chuteGrp.rotation.z = 0.46;
  chuteGrp.add(new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.09, 0.52), darkWoodMat));
  for (const sz of [-0.23, 0.23]) {
    const sw = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.24, 0.065), oakMat);
    sw.position.set(0, 0.12, sz);
    chuteGrp.add(sw);
  }
  for (const cx of [-0.36, 0.0, 0.36]) {
    const br = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.055, 0.58), ironMat);
    br.position.set(cx, 0.24, 0);
    chuteGrp.add(br);
  }
  const chuteGrain = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.12, 0.34), wheatMat);
  chuteGrain.position.set(0, 0.10, 0);
  chuteGrp.add(chuteGrain);
  root.add(chuteGrp);

  const grainStream = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.17, 0.36, 8), wheatMat);
  grainStream.position.set(hX + 0.02, 1.36, hZ - 0.10);
  root.add(grainStream);

  // Кованые стенные подшипники-кронштейны + массивные зацепляющиеся шестерёнки!
  const cogMount1 = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.42, 0.42), ironMat);
  cogMount1.position.set(-2.46, 3.05, 0.55);
  root.add(cogMount1);
  const cogAxle1 = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.72, 8), darkWoodMat);
  cogAxle1.rotation.z = Math.PI / 2;
  cogAxle1.position.set(-2.72, 3.05, 0.55);
  root.add(cogAxle1);

  const cogMount2 = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.36, 0.36), ironMat);
  cogMount2.position.set(-2.52, 2.34, 1.28);
  root.add(cogMount2);
  const cogAxle2 = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.72, 8), darkWoodMat);
  cogAxle2.rotation.z = Math.PI / 2;
  cogAxle2.position.set(-2.76, 2.34, 1.28);
  root.add(cogAxle2);

  // Тёплые светлые материалы для шестерёнок, чтобы они чётко читались даже в тени башни
  const cogOakMat = mat(0xf7d8a4, 5, { rep: [2, 1] });
  const cogSpokeMat = mat(0xd49a56, 5, { rep: [1, 1] });
  const cogIronMat = mat(0x7c8694, 0);
  const cogBrassMat = mat(0xffd24c, 0);
  const cog1 = buildDetailedCogwheel(0.54, 0.18, 10, cogOakMat, cogSpokeMat, cogIronMat, cogBrassMat);
  cog1.position.set(-3.00, 3.05, 0.55);
  root.add(cog1);
  const cog2 = buildDetailedCogwheel(0.38, 0.18, 7, cogOakMat, cogSpokeMat, cogIronMat, cogBrassMat);
  cog2.position.set(-3.02, 2.34, 1.28);
  cog2.rotation.x = 0.25;
  root.add(cog2);

  // =========================================================================
  // 5. ДЕТАЛИЗИРОВАННЫЙ ПРИЛАВОК ДЛЯ ВЫПЕЧКИ (СПРАВА)
  // =========================================================================
  const cX = 2.60, cZ = 2.48;
  const counterPad = new THREE.Mesh(new THREE.BoxGeometry(2.36, 0.12, 1.62), plinthStoneMat);
  counterPad.position.set(cX, 0.06, cZ);
  root.add(counterPad);
  const counterBack = new THREE.Mesh(new THREE.BoxGeometry(2.18, 0.86, 0.12), oakMat);
  counterBack.position.set(cX, 0.55, cZ - 0.60);
  root.add(counterBack);
  for (const sx of [-1.04, 1.04]) {
    const sp = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.86, 1.28), oakMat);
    sp.position.set(cX + sx, 0.55, cZ);
    root.add(sp);
  }
  for (const sx of [-1.06, 0.0, 1.06]) {
    const fl = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.90, 0.12), darkWoodMat);
    fl.position.set(cX + sx, 0.56, cZ + 0.62);
    root.add(fl);
  }
  for (const sy of [0.22, 0.58]) {
    const sh = new THREE.Mesh(new THREE.BoxGeometry(2.06, 0.06, 1.18), darkWoodMat);
    sh.position.set(cX, sy, cZ);
    root.add(sh);
  }
  for (const bx of [-0.54, 0.54]) {
    const basket = new THREE.Mesh(new THREE.CylinderGeometry(0.30, 0.23, 0.23, 12), basketMat);
    basket.position.set(cX + bx, 0.365, cZ + 0.20);
    root.add(basket);
    const bRim = new THREE.Mesh(new THREE.TorusGeometry(0.30, 0.03, 6, 14), darkWoodMat);
    bRim.rotation.x = Math.PI / 2;
    bRim.position.set(cX + bx, 0.48, cZ + 0.20);
    root.add(bRim);
    for (const [ox, oz] of [[-0.08, 0.04], [0.09, -0.04], [0.0, 0.07]]) {
      const bun = new THREE.Mesh(new THREE.SphereGeometry(0.095, 8, 6), breadCrustMat);
      bun.scale.set(1.1, 0.72, 0.95);
      bun.position.set(cX + bx + ox, 0.49, cZ + 0.20 + oz);
      root.add(bun);
    }
  }
  for (const [kx, kz, sc] of [[-0.68, 0.22, 1.0], [-0.34, 0.26, 0.85]]) {
    const crock = new THREE.Mesh(new THREE.CylinderGeometry(0.095 * sc, 0.125 * sc, 0.23 * sc, 10), crockMat);
    crock.position.set(cX + kx, 0.61 + 0.115 * sc, cZ + kz);
    root.add(crock);
    const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.105 * sc, 0.105 * sc, 0.048 * sc, 10), crockGlazeMat);
    lid.position.set(cX + kx, 0.61 + 0.24 * sc, cZ + kz);
    root.add(lid);
  }
  for (let t = 0; t < 3; t++) {
    const tray = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.042, 0.44), oakMat);
    tray.position.set(cX + 0.54, 0.635 + t * 0.052, cZ + 0.18);
    tray.rotation.y = (t - 1) * 0.05;
    root.add(tray);
  }
  const counterTop = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.09, 1.48), darkWoodMat);
  counterTop.position.set(cX, 0.985, cZ);
  root.add(counterTop);
  const counterCloth = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.035, 1.30), clothMat);
  counterCloth.position.set(cX, 1.045, cZ);
  root.add(counterCloth);

  const scCount = 9, scW = 2.14 / scCount, scR = scW * 0.48;
  const scShape = new THREE.Shape();
  scShape.moveTo(-scR, 0);
  scShape.absarc(0, 0, scR, Math.PI, 0, false);
  scShape.closePath();
  const scGeo = new THREE.ExtrudeGeometry(scShape, { depth: 0.025, bevelEnabled: false });
  scGeo.translate(0, 0, -0.0125);
  for (let i = 0; i < scCount; i++) {
    const fx = cX - 1.07 + (i + 0.5) * scW;
    const flap = new THREE.Mesh(scGeo, i % 2 === 0 ? clothRedMat : crockGlazeMat);
    flap.position.set(fx, 0.96, cZ + 0.755);
    root.add(flap);
  }

  const ovenMouthMarker = new THREE.Object3D();
  ovenMouthMarker.position.set(0, 1.05, 3.68);
  root.add(ovenMouthMarker);
  return {
    group: root,
    windmillBlades: hub,
    bakeryCog1: cog1,
    bakeryCog2: cog2,
    ovenGlowMesh: fireboxBack,
    ovenMouthMarker,
    hopperWheatMesh: hopperGrain,
    chuteGrainMesh: chuteGrain,
  };
}

export function buildHubLantern370(makeMat, tex370) {
  const mat = tex370.createMatFactory(makeMat, 'lantern370');
  const root = new THREE.Group();

  const oakMat = mat(0xffffff, 1, { rep: [1, 2] });
  const oakBeamMat = mat(0xf6ebd8, 1, { rep: [1, 1] });
  const ironMat = mat(0xffffff, 2);
  const brassMat = mat(0xffffff, 3);
  const stoneMat = mat(0xffffff, 4, { rep: [2, 1] });
  const stoneCapMat = mat(0xf2ece0, 4, { rep: [1, 1] });
  const glassMat = new THREE.MeshBasicMaterial({ color: 0xffe4a0, map: tex370.get('lantern370', 5) });
  const flameMat = mat(0xfff7c8, 0, { flags: 3 }); // bright flame core (unlit + no outline)
  const grassMat = mat(0x5ea342, 0);

  // 1. Восьмигранная ступенчатая каменная тумба (y = 0 .. 0.50)
  const baseFoot = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.39, 0.14, 8), stoneMat);
  baseFoot.position.y = 0.07;
  baseFoot.rotation.y = Math.PI / 8;
  root.add(baseFoot);

  const plinthBody = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.29, 0.28, 8), stoneMat);
  plinthBody.position.y = 0.28;
  plinthBody.rotation.y = Math.PI / 8;
  root.add(plinthBody);

  const plinthCap = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.28, 0.08, 8), stoneCapMat);
  plinthCap.position.y = 0.46;
  plinthCap.rotation.y = Math.PI / 8;
  root.add(plinthCap);

  // Мелкие аккуратные булыжники и пучки травы у основания (без пересечения тумбы)
  const cobbles = [
    { a: 0.45, r: 0.39, sx: 0.085, sy: 0.05, sz: 0.075 },
    { a: 2.25, r: 0.40, sx: 0.095, sy: 0.055, sz: 0.08 },
    { a: 4.10, r: 0.38, sx: 0.08, sy: 0.048, sz: 0.07 },
  ];
  for (const cb of cobbles) {
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(1, 0), stoneCapMat);
    rock.scale.set(cb.sx, cb.sy, cb.sz);
    rock.position.set(Math.cos(cb.a) * cb.r, cb.sy * 0.65, Math.sin(cb.a) * cb.r);
    rock.rotation.y = cb.a;
    root.add(rock);
  }
  const tufts = [1.25, 3.25, 5.15];
  for (const a of tufts) {
    for (let k = -1; k <= 1; k++) {
      const blade = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.12, 4), grassMat);
      const r = 0.385;
      blade.position.set(Math.cos(a + k * 0.12) * r, 0.055, Math.sin(a + k * 0.12) * r);
      blade.rotation.z = Math.cos(a) * -0.25 + k * 0.12;
      blade.rotation.x = Math.sin(a) * 0.25;
      root.add(blade);
    }
  }

  // 2. Кованый чугунный башмак с 4 латунными заклёпками (y = 0.50 .. 0.68)
  const ironShoe = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.185, 0.18, 8), ironMat);
  ironShoe.position.y = 0.59;
  ironShoe.rotation.y = Math.PI / 8;
  root.add(ironShoe);

  const shoeRim = new THREE.Mesh(new THREE.TorusGeometry(0.148, 0.018, 6, 12), ironMat);
  shoeRim.rotation.x = Math.PI / 2;
  shoeRim.position.y = 0.68;
  root.add(shoeRim);

  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const rivet = new THREE.Mesh(new THREE.SphereGeometry(0.019, 6, 5), brassMat);
    rivet.position.set(Math.cos(a) * 0.165, 0.59, Math.sin(a) * 0.165);
    root.add(rivet);
  }

  // 3. Тёсаный восьмигранный дубовый столб (y = 0.64 .. 2.86)
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.122, 2.22, 8), oakMat);
  pole.position.y = 1.75;
  pole.rotation.y = Math.PI / 8;
  root.add(pole);

  // Два кованых обруча с латунными заклёпками на столбе
  for (const bandY of [1.42, 2.18]) {
    const rAtY = 0.122 - ((bandY - 0.64) / 2.22) * (0.122 - 0.088);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(rAtY + 0.014, rAtY + 0.014, 0.065, 8), ironMat);
    band.position.y = bandY;
    band.rotation.y = Math.PI / 8;
    root.add(band);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const rv = new THREE.Mesh(new THREE.SphereGeometry(0.015, 6, 5), brassMat);
      rv.position.set(Math.cos(a) * (rAtY + 0.018), bandY, Math.sin(a) * (rAtY + 0.018));
      root.add(rv);
    }
  }

  // Кованая верхушка столба + латунный шар-навершие (y = 2.86 .. 3.09)
  const capCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.105, 0.05, 8), ironMat);
  capCollar.position.y = 2.865;
  capCollar.rotation.y = Math.PI / 8;
  root.add(capCollar);

  const capDome = new THREE.Mesh(new THREE.ConeGeometry(0.125, 0.12, 8), ironMat);
  capDome.position.y = 2.95;
  capDome.rotation.y = Math.PI / 8;
  root.add(capDome);

  const finialNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.032, 0.04, 8), brassMat);
  finialNeck.position.y = 3.01;
  root.add(finialNeck);

  const finialBall = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), brassMat);
  finialBall.position.y = 3.06;
  root.add(finialBall);

  // 4. Резная дубовая консоль + кованые скобы + фигурный S-кронштейн (x = -0.14 .. 0.68, y = 2.74)
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.105, 0.105), oakBeamMat);
  arm.position.set(0.27, 2.75, 0);
  root.add(arm);

  // Кованый хомут крепления консоли к столбу
  const armCollar = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.13, 0.22), ironMat);
  armCollar.position.set(0.0, 2.75, 0);
  root.add(armCollar);

  // Кованый наконечник консоли (спереди и сзади)
  const armFrontCap = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.125, 0.125), ironMat);
  armFrontCap.position.set(0.685, 2.75, 0);
  root.add(armFrontCap);

  const armFrontTip = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 6), brassMat);
  armFrontTip.position.set(0.73, 2.75, 0);
  root.add(armFrontTip);

  const armBackCap = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.12, 0.12), ironMat);
  armBackCap.position.set(-0.145, 2.75, 0);
  root.add(armBackCap);

  // Кованый фигурный S-кронштейн под консолью (TubeGeometry — плавная ковка без заломов)
  const mainScrollCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.095, 2.18, 0),
    new THREE.Vector3(0.18, 2.34, 0),
    new THREE.Vector3(0.32, 2.52, 0),
    new THREE.Vector3(0.46, 2.66, 0),
    new THREE.Vector3(0.56, 2.70, 0),
  ]);
  const mainScroll = new THREE.Mesh(new THREE.TubeGeometry(mainScrollCurve, 18, 0.022, 8, false), ironMat);
  root.add(mainScroll);

  // Внутренний кованый завиток-волюта (придаёт характерный деревенский силуэт)
  const voluteCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.23, 2.42, 0),
    new THREE.Vector3(0.25, 2.54, 0),
    new THREE.Vector3(0.18, 2.60, 0),
    new THREE.Vector3(0.12, 2.55, 0),
    new THREE.Vector3(0.15, 2.49, 0),
  ]);
  const volute = new THREE.Mesh(new THREE.TubeGeometry(voluteCurve, 16, 0.016, 6, false), ironMat);
  root.add(volute);

  // Верхний маленький завиток возле крюка
  const hookVoluteCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.38, 2.58, 0),
    new THREE.Vector3(0.36, 2.66, 0),
    new THREE.Vector3(0.42, 2.68, 0),
  ]);
  const hookVolute = new THREE.Mesh(new THREE.TubeGeometry(hookVoluteCurve, 10, 0.014, 6, false), ironMat);
  root.add(hookVolute);

  // Крепёжная пластина на консоли под подвес (x = 0.54)
  const hookCollar = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.125, 0.125), ironMat);
  hookCollar.position.set(0.54, 2.75, 0);
  root.add(hookCollar);

  // 5. Подвес (кольцо + 2 звена цепи) на x = 0.54, y = 2.62 .. 2.70
  const topRing = new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.009, 6, 12), ironMat);
  topRing.position.set(0.54, 2.675, 0);
  root.add(topRing);

  const link1 = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.008, 6, 10), ironMat);
  link1.position.set(0.54, 2.642, 0);
  link1.rotation.y = Math.PI / 2;
  root.add(link1);

  const lanternRing = new THREE.Mesh(new THREE.TorusGeometry(0.024, 0.008, 6, 12), brassMat);
  lanternRing.position.set(0.54, 2.612, 0);
  root.add(lanternRing);

  // 6. Шестигранный деревенский кованый фонарь (центр x = 0.54, y = 2.34, z = 0)
  const lx = 0.54;
  const ly = 2.34;

  // Латунная корона-дымоход сверху (y = 2.55 .. 2.60)
  const ventCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.065, 0.055, 6), brassMat);
  ventCrown.position.set(lx, ly + 0.235, 0);
  root.add(ventCrown);

  // Кованая шестигранная крышка-зонтик (y = 2.48 .. 2.56)
  const hoodTop = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.165, 0.075, 6), ironMat);
  hoodTop.position.set(lx, ly + 0.175, 0);
  root.add(hoodTop);

  const hoodEave = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.215, 0.036, 6), ironMat);
  hoodEave.position.set(lx, ly + 0.132, 0);
  root.add(hoodEave);

  // Верхняя шестигранная рама
  const topFrame = new THREE.Mesh(new THREE.CylinderGeometry(0.185, 0.178, 0.028, 6), ironMat);
  topFrame.position.set(lx, ly + 0.105, 0);
  root.add(topFrame);

  // Янтарное витражное стекло (усечённый 6-гранник, чуть утоплен внутрь каркаса)
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.158, 0.125, 0.245, 6), glassMat);
  glass.position.set(lx, ly - 0.025, 0);
  glass.userData.noOutline = true;
  root.add(glass);

  // Яркое пламя свечи/фитиля внутри (видно как тёплое ядро)
  const flame = new THREE.Mesh(new THREE.SphereGeometry(0.052, 8, 6), flameMat);
  flame.scale.set(0.85, 1.45, 0.85);
  flame.position.set(lx, ly - 0.03, 0);
  flame.userData.noOutline = true;
  root.add(flame);

  // 6 угловых кованых стоек каркаса (наклонённых по граням фонаря)
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
    const pTop = new THREE.Vector3(lx + Math.cos(a) * 0.168, ly + 0.102, Math.sin(a) * 0.168);
    const pBot = new THREE.Vector3(lx + Math.cos(a) * 0.132, ly - 0.150, Math.sin(a) * 0.132);
    const dir = new THREE.Vector3().subVectors(pTop, pBot);
    const len = dir.length();
    const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, len, 6), ironMat);
    strut.position.copy(pBot).addScaledVector(dir, 0.5);
    strut.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
    root.add(strut);
  }

  // Тонкий латунный поясок-обод вокруг середины стекла
  const midRing = new THREE.Mesh(new THREE.TorusGeometry(0.150, 0.008, 6, 6), brassMat);
  midRing.rotation.x = Math.PI / 2;
  midRing.rotation.z = Math.PI / 6;
  midRing.position.set(lx, ly - 0.02, 0);
  root.add(midRing);

  // Нижняя шестигранная рама и чаша-донышко фонаря
  const botFrame = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.132, 0.032, 6), ironMat);
  botFrame.position.set(lx, ly - 0.162, 0);
  root.add(botFrame);

  const botCup = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.042, 0.068, 6), ironMat);
  botCup.position.set(lx, ly - 0.212, 0);
  root.add(botCup);

  const botDrop = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 6), brassMat);
  botDrop.position.set(lx, ly - 0.262, 0);
  root.add(botDrop);

  return { group: root, glassMat, glassMesh: glass, flameMesh: flame };
}

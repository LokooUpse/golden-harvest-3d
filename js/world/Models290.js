import * as THREE from 'three';

function createRoundedRectShape(w, h, r) {
  const hw = w * 0.5;
  const hh = h * 0.5;
  const rr = Math.min(r, hw * 0.95, hh * 0.95);
  const sh = new THREE.Shape();
  sh.moveTo(-hw + rr, -hh);
  sh.lineTo(hw - rr, -hh);
  sh.quadraticCurveTo(hw, -hh, hw, -hh + rr);
  sh.lineTo(hw, hh - rr);
  sh.quadraticCurveTo(hw, hh, hw - rr, hh);
  sh.lineTo(-hw + rr, hh);
  sh.quadraticCurveTo(-hw, hh, -hw, hh - rr);
  sh.lineTo(-hw, -hh + rr);
  sh.quadraticCurveTo(-hw, -hh, -hw + rr, -hh);
  return sh;
}

function makeRoundedBoxGeo(w, h, depth, radius, bevelSize = 0.02, bevelThickness = 0.022, bevelSegments = 4) {
  const sh = createRoundedRectShape(w, h, radius);
  const geo = new THREE.ExtrudeGeometry(sh, {
    depth,
    bevelEnabled: bevelSize > 0 && bevelThickness > 0,
    bevelSize,
    bevelThickness,
    bevelSegments,
    curveSegments: 12,
  });
  geo.translate(0, 0, -depth * 0.5);
  geo.computeBoundingBox();
  const bb = geo.boundingBox;
  const spanX = Math.max(1e-5, bb.max.x - bb.min.x);
  const spanY = Math.max(1e-5, bb.max.y - bb.min.y);
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  if (uv && pos) {
    for (let i = 0; i < pos.count; i++) {
      uv.setXY(i, (pos.getX(i) - bb.min.x) / spanX, (pos.getY(i) - bb.min.y) / spanY);
    }
    uv.needsUpdate = true;
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * 1. Переработанный указатель в хабе (v2.9.0):
 * Каменный цоколь с ромашками, тёсаный дубовый столб, кованые хомуты,
 * 3 ровные доски из натурального дуба с выжженными надписями (← ПЕКАРНЯ, МАГАЗИН →, ПОЛЕ ↑),
 * кованая пирамидка с латунным шаром и фонарь высоко над верхней табличкой.
 */
export function buildSignpost290(makeMat, tex290) {
  const root = new THREE.Group();

  const stoneMat = makeMat({ map: tex290.stonePlinth, color: 0xffffff });
  const oakMat = makeMat({ map: tex290.oakLight, color: 0xffffff });
  const darkMat = makeMat({ map: tex290.timberDark, color: 0xffffff });
  const ironMat = makeMat({ map: tex290.forgedIron, color: 0xffffff });
  const brassMat = makeMat({ color: 0xd4a448 });
  const glassMat = makeMat({ color: 0xffe69c, emissive: 0xffb848, emissiveIntensity: 0.72 });
  const petalMat = makeMat({ color: 0xfff8e8 });
  const centerMat = makeMat({ color: 0xf0b832 });
  const grassMat = makeMat({ color: 0x4f8c3e });

  // Каменный цоколь
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.50, 0.34, 8), stoneMat);
  plinth.position.y = 0.17;
  root.add(plinth);
  const plinthCap = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.43, 0.08, 8), stoneMat);
  plinthCap.position.y = 0.38;
  root.add(plinthCap);

  // Пучки травы и ромашки у основания
  const flowerSpots = [
    [-0.44, 0.14], [0.46, 0.08], [-0.28, -0.40], [0.32, -0.36],
  ];
  for (const [fx, fz] of flowerSpots) {
    const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.20, 6), grassMat);
    tuft.position.set(fx, 0.10, fz);
    root.add(tuft);
    const daisy = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.02, 7), petalMat);
    daisy.position.set(fx, 0.21, fz);
    root.add(daisy);
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.025, 6, 6), centerMat);
    core.position.set(fx, 0.225, fz);
    root.add(core);
  }

  // Тёсаный дубовый столб
  const post = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.74, 0.22), darkMat);
  post.position.y = 0.38 + 1.37;
  root.add(post);

  // Кованые хомуты на столбе
  for (const hy of [0.56, 1.32, 2.66]) {
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.075, 0.26), ironMat);
    band.position.y = hy;
    root.add(band);
  }

  // Три ровные таблички из натурального дуба с выжженным текстом (rotY = 0)
  const planks = [
    { y: 2.34, dir: -1, tex: tex290.signBakery },
    { y: 1.94, dir: 1, tex: tex290.signShop },
    { y: 1.54, dir: 0, tex: tex290.signField },
  ];
  for (const pl of planks) {
    const g = new THREE.Group();
    g.position.set(0, pl.y, 0.14);
    root.add(g);

    const w = 1.24;
    const h = 0.29;
    const d = 0.065;
    const faceMat = makeMat({ map: pl.tex, color: 0xffffff });
    const mats = [oakMat, oakMat, oakMat, oakMat, faceMat, faceMat];
    const board = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mats);
    board.position.x = pl.dir * 0.12;
    g.add(board);

    // Стрелочный наконечник с нужной стороны
    if (pl.dir !== 0) {
      const tip = new THREE.Mesh(new THREE.ConeGeometry(h * 0.50, 0.20, 4), oakMat);
      tip.rotation.z = -pl.dir * (Math.PI / 2);
      tip.rotation.y = Math.PI / 4;
      tip.scale.set(1, 1, 0.24);
      tip.position.set(pl.dir * (0.12 + w * 0.5 + 0.085), 0, 0);
      g.add(tip);
    }

    // Кованая скоба и 2 гвоздя крепления к столбу
    const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.31, 0.08), ironMat);
    bracket.position.set(0, 0, -0.02);
    g.add(bracket);
  }

  // Кованая пирамидка-навершие + латунный шар сверху столба
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.21, 0.18, 4), ironMat);
  cap.rotation.y = Math.PI / 4;
  cap.position.y = 3.21;
  root.add(cap);
  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 8), brassMat);
  finial.position.y = 3.34;
  root.add(finial);

  // Кронштейн и подвесной фонарь ВЫСОКО над верхней табличкой (полный воздушный зазор!)
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.055, 0.055), ironMat);
  arm.position.set(0.32, 3.04, 0);
  root.add(arm);
  const brace = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.04, 0.04), ironMat);
  brace.position.set(0.21, 2.91, 0);
  brace.rotation.z = 0.72;
  root.add(brace);

  const lantern = new THREE.Group();
  lantern.position.set(0.54, 2.84, 0);
  root.add(lantern);

  const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.14, 6), ironMat);
  chain.position.y = 0.13;
  lantern.add(chain);
  const lTop = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.11, 6), ironMat);
  lTop.position.y = 0.04;
  lantern.add(lTop);
  const lGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.075, 0.16, 6), glassMat);
  lGlass.position.y = -0.08;
  lantern.add(lGlass);
  const lBot = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.08, 0.04, 6), ironMat);
  lBot.position.y = -0.18;
  lantern.add(lBot);

  return { group: root, lanternGlassMat: glassMat };
}

/**
 * 2. Сельский дубовый стул со спинкой + Интерактивное скруглённое радио «Колос-FM» (v2.9.0).
 * БЕЗ летающих нот; плавная ритмичная пульсация (squash & stretch), двигающаяся красная стрелка FM
 * и вращающиеся крутилки настройки и громкости!
 */
export function buildChairWithRadio290(makeMat, tex290) {
  const root = new THREE.Group();

  const oakMat = makeMat({ map: tex290.oakLight, color: 0xffffff });
  const darkMat = makeMat({ map: tex290.timberDark, color: 0xffffff });
  const ironMat = makeMat({ map: tex290.forgedIron, color: 0xffffff });

  const seatY = 0.56;
  const seatThick = 0.055;
  const seatW = 0.64;
  const seatD = 0.58;

  // --- СТУЛ ---
  const chairGroup = new THREE.Group();
  root.add(chairGroup);

  const frontLegH = seatY - seatThick + 0.01;
  for (const sx of [-1, 1]) {
    const legF = new THREE.Mesh(new THREE.BoxGeometry(0.068, frontLegH, 0.068), darkMat);
    legF.position.set(sx * 0.255, frontLegH * 0.5, 0.225);
    legF.rotation.z = sx * 0.035;
    legF.rotation.x = -0.025;
    chairGroup.add(legF);

    const legB = new THREE.Mesh(new THREE.BoxGeometry(0.070, frontLegH, 0.070), darkMat);
    legB.position.set(sx * 0.255, frontLegH * 0.5, -0.225);
    legB.rotation.z = sx * 0.03;
    legB.rotation.x = 0.03;
    chairGroup.add(legB);
  }

  const apronY = seatY - seatThick - 0.038;
  for (const az of [-0.22, 0.22]) {
    const ap = new THREE.Mesh(new THREE.BoxGeometry(0.49, 0.075, 0.042), darkMat);
    ap.position.set(0, apronY, az);
    chairGroup.add(ap);
  }
  for (const sx of [-1, 1]) {
    const sap = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.075, 0.44), darkMat);
    sap.position.set(sx * 0.25, apronY, 0);
    chairGroup.add(sap);
  }

  for (const rz of [-0.232, 0.232]) {
    const rung = new THREE.Mesh(new THREE.BoxGeometry(0.51, 0.042, 0.042), oakMat);
    rung.position.set(0, 0.20, rz);
    chairGroup.add(rung);
  }
  for (const sx of [-1, 1]) {
    const srung = new THREE.Mesh(new THREE.BoxGeometry(0.040, 0.042, 0.46), oakMat);
    srung.position.set(sx * 0.26, 0.16, 0);
    chairGroup.add(srung);
  }

  const plankD = (seatD - 0.03) / 4;
  for (let i = 0; i < 4; i++) {
    const pz = -seatD * 0.5 + 0.015 + plankD * (i + 0.5);
    const plank = new THREE.Mesh(new THREE.BoxGeometry(seatW, seatThick, plankD - 0.008), oakMat);
    plank.position.set(0, seatY - seatThick * 0.5, pz);
    chairGroup.add(plank);
  }
  const frontLip = new THREE.Mesh(new THREE.CylinderGeometry(seatThick * 0.48, seatThick * 0.48, seatW, 10), oakMat);
  frontLip.rotation.z = Math.PI / 2;
  frontLip.position.set(0, seatY - seatThick * 0.5, seatD * 0.5 - 0.014);
  chairGroup.add(frontLip);

  const backGroup = new THREE.Group();
  backGroup.position.set(0, seatY - 0.02, -0.24);
  backGroup.rotation.x = -0.10;
  chairGroup.add(backGroup);

  const stileH = 0.66;
  for (const sx of [-1, 1]) {
    const stile = new THREE.Mesh(new THREE.BoxGeometry(0.068, stileH, 0.062), darkMat);
    stile.position.set(sx * 0.255, stileH * 0.5, 0);
    backGroup.add(stile);
    const capBase = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.048, 0.032, 10), oakMat);
    capBase.position.set(sx * 0.255, stileH + 0.016, 0);
    backGroup.add(capBase);
    const capKnob = new THREE.Mesh(new THREE.SphereGeometry(0.038, 10, 8), oakMat);
    capKnob.position.set(sx * 0.255, stileH + 0.048, 0);
    backGroup.add(capKnob);
  }
  const topRail = new THREE.Mesh(new THREE.BoxGeometry(0.50, 0.145, 0.038), oakMat);
  topRail.position.set(0, 0.54, 0);
  backGroup.add(topRail);
  const topCrest = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.036, 0.036), oakMat);
  topCrest.position.set(0, 0.625, 0);
  backGroup.add(topCrest);
  const midRail = new THREE.Mesh(new THREE.BoxGeometry(0.50, 0.115, 0.036), oakMat);
  midRail.position.set(0, 0.31, 0);
  backGroup.add(midRail);
  for (const vx of [-0.14, 0, 0.14]) {
    const sp = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.14, 0.026), darkMat);
    sp.position.set(vx, 0.425, 0);
    backGroup.add(sp);
  }

  // --- РАДИО «КОЛОС-FM» (пивот снизу в центре для squash & stretch пульсации!) ---
  const radioPivot = new THREE.Group();
  radioPivot.position.set(-0.02, seatY, 0.085);
  radioPivot.rotation.y = -0.08;
  radioPivot.scale.setScalar(0.68);
  root.add(radioPivot);

  const walnutMat = makeMat({ map: tex290.radioWalnut, color: 0xffffff });
  const grilleMat = makeMat({ map: tex290.radioGrille, color: 0xffffff });
  const creamMat = makeMat({ map: tex290.radioCream, color: 0xffffff });
  const backMat = makeMat({ map: tex290.radioBack, color: 0xffffff });
  const dialMat = makeMat({ map: tex290.radioDialOn, color: 0xffffff, emissive: 0xffd27a, emissiveIntensity: 0.35 });
  const brassMat = makeMat({ color: 0xdca846 });
  const chromeMat = makeMat({ color: 0xd6dce2 });
  const darkMatR = makeMat({ color: 0x26201a });
  const redMat = makeMat({ color: 0xc93424 });
  const ledMat = makeMat({ color: 0x45e86a, emissive: 0x38e05a, emissiveIntensity: 0.9 });

  // Резиновые ножки
  for (const fx of [-0.26, 0.26]) {
    for (const fz of [-0.11, 0.11]) {
      const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.038, 0.028, 10), darkMatR);
      foot.position.set(fx, 0.014, fz);
      radioPivot.add(foot);
    }
  }

  // Скруглённый деревянный корпус
  const body = new THREE.Mesh(makeRoundedBoxGeo(0.76, 0.48, 0.30, 0.11, 0.022, 0.024, 4), walnutMat);
  body.position.set(0, 0.275, 0);
  radioPivot.add(body);

  // Кремовая лицевая вставка
  const bezel = new THREE.Mesh(makeRoundedBoxGeo(0.66, 0.38, 0.024, 0.075, 0.01, 0.01, 3), creamMat);
  bezel.position.set(0, 0.275, 0.162);
  radioPivot.add(bezel);

  // Решётка динамика (слева) + латунная эмблема
  const grille = new THREE.Mesh(makeRoundedBoxGeo(0.32, 0.30, 0.016, 0.055, 0.006, 0.006, 2), grilleMat);
  grille.position.set(-0.15, 0.275, 0.178);
  radioPivot.add(grille);
  const badge = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.014, 12), brassMat);
  badge.rotation.x = Math.PI / 2;
  badge.position.set(-0.15, 0.275, 0.192);
  radioPivot.add(badge);

  // Окно FM-шкалы (справа сверху)
  const dialFrame = new THREE.Mesh(new THREE.BoxGeometry(0.255, 0.135, 0.016), darkMatR);
  dialFrame.position.set(0.165, 0.355, 0.178);
  radioPivot.add(dialFrame);
  const dialFace = new THREE.Mesh(new THREE.PlaneGeometry(0.235, 0.112), dialMat);
  dialFace.position.set(0.165, 0.355, 0.188);
  radioPivot.add(dialFace);

  // Физическая красная стрелка частоты (ездит вдоль шкалы 0.07 .. 0.26!)
  const dialNeedle = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.092, 0.008), redMat);
  dialNeedle.position.set(0.165, 0.352, 0.193);
  radioPivot.add(dialNeedle);

  // Зелёный индикатор питания
  const led = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 8), ledMat);
  led.position.set(0.272, 0.258, 0.184);
  radioPivot.add(led);

  // Две физические крутилки: Громкость (левая) и Настройка станции (правая)
  const makeKnob = (x) => {
    const g = new THREE.Group();
    g.position.set(x, 0.215, 0.184);
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.040, 0.044, 0.036, 14), brassMat);
    cyl.rotation.x = Math.PI / 2;
    g.add(cyl);
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.030, 0.030, 0.040, 12), darkMatR);
    rim.rotation.x = Math.PI / 2;
    g.add(rim);
    const pointer = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.026, 0.012), creamMat);
    pointer.position.set(0, 0.014, 0.020);
    g.add(pointer);
    radioPivot.add(g);
    return g;
  };
  const knobVol = makeKnob(0.105);
  const knobTune = makeKnob(0.215);

  // Три клавиши-переключателя под крутилками
  for (let i = 0; i < 3; i++) {
    const key = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.026, 0.024), creamMat);
    key.position.set(0.095 + i * 0.068, 0.135, 0.184);
    radioPivot.add(key);
  }

  // Задняя стенка с шильдой
  const backPanel = new THREE.Mesh(new THREE.PlaneGeometry(0.58, 0.36), backMat);
  backPanel.rotation.y = Math.PI;
  backPanel.position.set(0, 0.275, -0.175);
  radioPivot.add(backPanel);

  // Кожаная ручка сверху
  const handleMat = makeMat({ color: 0x5c2e14 });
  for (const hx of [-0.19, 0.19]) {
    const postH = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.075, 8), brassMat);
    postH.position.set(hx, 0.555, 0);
    radioPivot.add(postH);
  }
  const grip = new THREE.Mesh(new THREE.BoxGeometry(0.40, 0.034, 0.052), handleMat);
  grip.position.set(0, 0.595, 0);
  radioPivot.add(grip);

  // Телескопическая антенна
  const antPivot = new THREE.Group();
  antPivot.position.set(0.24, 0.525, -0.05);
  antPivot.rotation.z = -0.24;
  radioPivot.add(antPivot);
  const antBase = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.028, 0.04, 10), chromeMat);
  antBase.position.y = 0.02;
  antPivot.add(antBase);
  const antRod = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.013, 0.62, 8), chromeMat);
  antRod.position.y = 0.34;
  antPivot.add(antRod);
  const antTip = new THREE.Mesh(new THREE.SphereGeometry(0.020, 10, 8), redMat);
  antTip.position.y = 0.66;
  antPivot.add(antTip);

  // Плавное состояние анимации радио
  let pulsePhase = 0;
  let curNeedleX = 0.11;
  let curTuneAngle = 0;
  let curVolAngle = 0;

  function updateRadioVisuals(dt, { isOn = true, trackIndex = 0, trackCount = 3, volume = 0.45 } = {}) {
    const safeCount = Math.max(1, trackCount);
    const frac = safeCount > 1 ? (trackIndex % safeCount) / (safeCount - 1) : 0.5;
    const targetNeedleX = 0.078 + frac * 0.174;
    const targetTuneAngle = -(frac - 0.5) * 2.4;
    const targetVolAngle = -(Math.max(0, Math.min(1, volume)) - 0.5) * 2.8;

    const k = Math.min(1, dt * 10);
    curNeedleX += (targetNeedleX - curNeedleX) * k;
    curTuneAngle += (targetTuneAngle - curTuneAngle) * k;
    curVolAngle += (targetVolAngle - curVolAngle) * k;

    dialNeedle.position.x = curNeedleX;
    knobTune.rotation.z = curTuneAngle;
    knobVol.rotation.z = curVolAngle;

    // Вкл/Выкл подсветки шкалы и LED
    const active = Boolean(isOn && volume > 0.005);
    dialMat.map = active ? tex290.radioDialOn : tex290.radioDialOff;
    if (dialMat.emissiveIntensity !== undefined) {
      dialMat.emissiveIntensity = active ? 0.38 : 0.0;
    }
    ledMat.color.setHex(active ? 0x45e86a : 0x443a36);
    if (ledMat.emissiveIntensity !== undefined) {
      ledMat.emissiveIntensity = active ? 0.95 : 0.0;
    }

    // Плавная ритмичная пульсация (squash & stretch) во время игры — БЕЗ летающих нот!
    const baseScale = 0.68;
    if (active) {
      pulsePhase += dt * 7.8; // ~124 BPM
      const beat = Math.pow(Math.max(0, Math.sin(pulsePhase)), 3);
      const sxz = baseScale * (1 + 0.042 * beat);
      const sy = baseScale * (1 - 0.032 * beat);
      radioPivot.scale.set(sxz, sy, sxz);
    } else {
      radioPivot.scale.x += (baseScale - radioPivot.scale.x) * k;
      radioPivot.scale.y += (baseScale - radioPivot.scale.y) * k;
      radioPivot.scale.z += (baseScale - radioPivot.scale.z) * k;
    }
  }

  return { group: root, radioPivot, dialNeedle, knobTune, knobVol, updateRadioVisuals };
}

/**
 * 3. Старый квадратный ЭЛТ-телевизор «Колос-310» (v2.9.0, ТОЛЬКО выключенный).
 */
export function buildRetroTv290(makeMat, tex290) {
  const root = new THREE.Group();

  const plasticMat = makeMat({ map: tex290.tvPlastic, color: 0xffffff });
  const woodMat = makeMat({ map: tex290.tvWood, color: 0xffffff });
  const screenMat = makeMat({ map: tex290.tvScreenOff, color: 0xffffff });
  const grilleMat = makeMat({ map: tex290.tvGrille, color: 0xffffff });
  const backVentMat = makeMat({ map: tex290.tvBackVent, color: 0xffffff });
  const silverMat = makeMat({ map: tex290.tvSilver, color: 0xffffff });
  const darkRecessMat = makeMat({ color: 0x232528 });
  const rubberMat = makeMat({ color: 0x1f2022 });
  const redBtnMat = makeMat({ color: 0xb8362a });
  const darkLedMat = makeMat({ color: 0x4a2422 });

  for (const fx of [-0.30, 0.30]) {
    for (const fz of [-0.14, 0.14]) {
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.028, 0.08), rubberMat);
      foot.position.set(fx, 0.014, fz);
      root.add(foot);
    }
  }

  const outerShell = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.62, 0.34), woodMat);
  outerShell.position.set(0, 0.338, 0.03);
  root.add(outerShell);

  const frontFascia = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.58, 0.036), plasticMat);
  frontFascia.position.set(0, 0.338, 0.205);
  root.add(frontFascia);

  const trimD = 0.042;
  const trimTop = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.022, trimD), silverMat);
  trimTop.position.set(0, 0.626, 0.205);
  root.add(trimTop);
  const trimBot = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.022, trimD), silverMat);
  trimBot.position.set(0, 0.050, 0.205);
  root.add(trimBot);
  for (const tx of [-0.37, 0.37]) {
    const side = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.598, trimD), silverMat);
    side.position.set(tx, 0.338, 0.205);
    root.add(side);
  }

  const sCx = -0.095, sCy = 0.355, sW = 0.49, sH = 0.40, frameT = 0.038, frameD = 0.055;
  const fTop = new THREE.Mesh(new THREE.BoxGeometry(sW + frameT * 2, frameT, frameD), darkRecessMat);
  fTop.position.set(sCx, sCy + sH * 0.5 + frameT * 0.5, 0.214);
  root.add(fTop);
  const fBot = new THREE.Mesh(new THREE.BoxGeometry(sW + frameT * 2, frameT, frameD), darkRecessMat);
  fBot.position.set(sCx, sCy - sH * 0.5 - frameT * 0.5, 0.214);
  root.add(fBot);
  const fLeft = new THREE.Mesh(new THREE.BoxGeometry(frameT, sH, frameD), darkRecessMat);
  fLeft.position.set(sCx - sW * 0.5 - frameT * 0.5, sCy, 0.214);
  root.add(fLeft);
  const fRight = new THREE.Mesh(new THREE.BoxGeometry(frameT, sH, frameD), darkRecessMat);
  fRight.position.set(sCx + sW * 0.5 + frameT * 0.5, sCy, 0.214);
  root.add(fRight);

  const screenGlass = new THREE.Mesh(new THREE.PlaneGeometry(sW + 0.01, sH + 0.01), screenMat);
  screenGlass.position.set(sCx, sCy, 0.228);
  root.add(screenGlass);

  const brandBadge = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.024, 0.012), silverMat);
  brandBadge.position.set(sCx, 0.092, 0.225);
  root.add(brandBadge);

  const panelX = 0.272;
  const grille = new THREE.Mesh(new THREE.BoxGeometry(0.145, 0.21, 0.022), grilleMat);
  grille.position.set(panelX, 0.465, 0.220);
  root.add(grille);

  const ctrlBack = new THREE.Mesh(new THREE.BoxGeometry(0.145, 0.265, 0.016), darkRecessMat);
  ctrlBack.position.set(panelX, 0.215, 0.220);
  root.add(ctrlBack);

  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 3; col++) {
      const btn = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.022, 0.020), silverMat);
      btn.position.set(panelX - 0.040 + col * 0.040, 0.305 - row * 0.036, 0.232);
      root.add(btn);
    }
  }
  for (const kx of [-0.036, 0.036]) {
    const kBase = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.028, 0.024, 12), rubberMat);
    kBase.rotation.x = Math.PI / 2;
    kBase.position.set(panelX + kx, 0.195, 0.232);
    root.add(kBase);
    const kCap = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.010, 12), silverMat);
    kCap.rotation.x = Math.PI / 2;
    kCap.position.set(panelX + kx, 0.195, 0.245);
    root.add(kCap);
  }
  const pwrBtn = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.030, 0.024), redBtnMat);
  pwrBtn.position.set(panelX + 0.022, 0.118, 0.232);
  root.add(pwrBtn);
  const offLed = new THREE.Mesh(new THREE.SphereGeometry(0.010, 8, 8), darkLedMat);
  offLed.position.set(panelX - 0.038, 0.118, 0.230);
  root.add(offLed);

  const rearMid = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.48, 0.15), plasticMat);
  rearMid.position.set(0, 0.335, -0.205);
  root.add(rearMid);
  const rearTube = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.32, 0.14), backVentMat);
  rearTube.position.set(0, 0.335, -0.345);
  root.add(rearTube);
  const cord = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.012, 8, 12, Math.PI * 1.5), rubberMat);
  cord.position.set(0.22, 0.18, -0.285);
  root.add(cord);

  const antBase = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.032, 0.075), rubberMat);
  antBase.position.set(0, 0.664, 0.03);
  root.add(antBase);
  for (const side of [-1, 1]) {
    const piv = new THREE.Group();
    piv.position.set(side * 0.026, 0.678, 0.03);
    piv.rotation.z = -side * 0.46;
    piv.rotation.x = -0.10;
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.008, 0.32, 8), silverMat);
    rod.position.y = 0.16;
    piv.add(rod);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 8), darkRecessMat);
    tip.position.y = 0.325;
    piv.add(tip);
    root.add(piv);
  }

  return root;
}

/**
 * 4. Переработанная деревянная телега с круглыми игровыми тюками сена,
 * лёгким наклоном кузова вверх спереди (~8.5°) и ЭЛТ-теликом «Колос-310» на клетчатом пледе (v2.9.0).
 */
export function buildRemodeledCartWithTv290(makeMat, tex290, strawMat, ropeMat) {
  const cart = new THREE.Group();

  const oakMat = makeMat({ map: tex290.oakLight, color: 0xffffff });
  const darkMat = makeMat({ map: tex290.timberDark, color: 0xffffff });
  const ironMat = makeMat({ map: tex290.forgedIron, color: 0xffffff });
  const blanketMat = makeMat({ map: tex290.blanket, color: 0xffffff });
  const crateMat = makeMat({ map: tex290.crate, color: 0xffffff });

  const wheelY = 0.58;
  const axleZ = -0.08;

  // Ось и 8-спицевые колёса с железными шинами
  const axle = new THREE.Mesh(new THREE.BoxGeometry(2.16, 0.12, 0.12), darkMat);
  axle.position.set(0, wheelY, axleZ);
  cart.add(axle);

  for (const side of [-1, 1]) {
    const wg = new THREE.Group();
    wg.position.set(side * 1.02, wheelY, axleZ);
    cart.add(wg);

    const woodRim = new THREE.Mesh(new THREE.TorusGeometry(0.51, 0.055, 8, 18), oakMat);
    woodRim.rotation.y = Math.PI / 2;
    wg.add(woodRim);

    const ironTire = new THREE.Mesh(new THREE.TorusGeometry(0.562, 0.022, 6, 20), ironMat);
    ironTire.rotation.y = Math.PI / 2;
    wg.add(ironTire);

    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.145, 0.22, 10), darkMat);
    hub.rotation.z = Math.PI / 2;
    wg.add(hub);
    for (const hx of [-0.085, 0.085]) {
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.144, 0.144, 0.028, 10), ironMat);
      band.rotation.z = Math.PI / 2;
      band.position.x = hx;
      wg.add(band);
    }
    const axleTip = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.28, 8), ironMat);
    axleTip.rotation.z = Math.PI / 2;
    wg.add(axleTip);
    const linchpin = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.14, 0.024), ironMat);
    linchpin.position.set(side * 0.125, 0, 0);
    wg.add(linchpin);

    for (let sp = 0; sp < 8; sp++) {
      const a = (sp * Math.PI) / 4;
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.44, 0.052), oakMat);
      spoke.position.set(0, Math.cos(a) * 0.28, Math.sin(a) * 0.28);
      spoke.rotation.x = a;
      wg.add(spoke);
    }
  }

  // Поворотная группа кузова (наклонена слегка вверх спереди на -0.15 рад ≈ 8.5°)
  const bodyPivot = new THREE.Group();
  bodyPivot.position.set(0, wheelY, axleZ);
  bodyPivot.rotation.x = -0.15;
  cart.add(bodyPivot);

  const localBedY = 0.20;
  const plankH = 0.065;
  const localBedTopY = localBedY + plankH;
  const bedW = 1.66;
  const bedL = 2.46;
  const zOff = 0.08;

  for (const ax of [-0.62, 0.62]) {
    const block = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.16), darkMat);
    block.position.set(ax, 0.10, 0);
    bodyPivot.add(block);
    const clamp = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.05, 0.18), ironMat);
    clamp.position.set(ax, 0.06, 0);
    bodyPivot.add(clamp);
  }

  for (const rx of [-0.62, 0.62]) {
    const longBeam = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.11, bedL + 0.06), darkMat);
    longBeam.position.set(rx, localBedY - 0.055, zOff);
    bodyPivot.add(longBeam);
  }
  for (const rz of [-1.10, -0.36, 0.36, 1.10]) {
    const crossBeam = new THREE.Mesh(new THREE.BoxGeometry(bedW + 0.08, 0.09, 0.10), darkMat);
    crossBeam.position.set(0, localBedY - 0.05, rz + zOff);
    bodyPivot.add(crossBeam);
  }

  const pW = (bedW - 0.06) / 7;
  for (let i = 0; i < 7; i++) {
    const px = -bedW * 0.5 + 0.03 + pW * (i + 0.5);
    const plank = new THREE.Mesh(new THREE.BoxGeometry(pW - 0.012, plankH, bedL), oakMat);
    plank.position.set(px, localBedY + plankH * 0.5, zOff);
    bodyPivot.add(plank);
  }

  for (const side of [-1, 1]) {
    const wall = new THREE.Group();
    wall.position.set(side * (bedW * 0.5 - 0.02), localBedTopY, zOff);
    wall.rotation.z = -side * 0.16;
    bodyPivot.add(wall);

    for (const sz of [-1.12, -0.38, 0.38, 1.12]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.54, 0.075), darkMat);
      post.position.set(0, 0.25, sz);
      wall.add(post);
      const strap = new THREE.Mesh(new THREE.BoxGeometry(0.092, 0.08, 0.092), ironMat);
      strap.position.set(0, 0.05, sz);
      wall.add(strap);
    }
    for (const [ry, rh] of [[0.10, 0.11], [0.27, 0.10], [0.44, 0.115]]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.048, rh, bedL + 0.04), oakMat);
      rail.position.set(side * 0.018, ry, 0);
      wall.add(rail);
    }
  }

  const backWall = new THREE.Group();
  backWall.position.set(0, localBedTopY, -bedL * 0.5 + 0.03 + zOff);
  backWall.rotation.x = -0.10;
  bodyPivot.add(backWall);

  for (const bx of [-0.74, 0.0, 0.74]) {
    const bpost = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.52, 0.075), darkMat);
    bpost.position.set(bx, 0.24, 0);
    backWall.add(bpost);
  }
  for (const [ry, rh] of [[0.10, 0.11], [0.27, 0.10], [0.43, 0.11]]) {
    const brail = new THREE.Mesh(new THREE.BoxGeometry(bedW + 0.10, rh, 0.048), oakMat);
    brail.position.set(0, ry, -0.018);
    backWall.add(brail);
  }
  for (const sx of [-1, 1]) {
    const cornerIron = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.09), ironMat);
    cornerIron.position.set(sx * (bedW * 0.5 + 0.01), 0.43, 0.01);
    backWall.add(cornerIron);
  }

  const frontLip = new THREE.Mesh(new THREE.BoxGeometry(bedW, 0.11, 0.065), darkMat);
  frontLip.position.set(0, localBedTopY + 0.055, bedL * 0.5 - 0.035 + zOff);
  bodyPivot.add(frontLip);

  for (const sx of [-0.48, 0.48]) {
    const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.095, 1.56), darkMat);
    shaft.position.set(sx, localBedY - 0.04, 1.94);
    bodyPivot.add(shaft);
    const tipBand = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.11, 0.10), ironMat);
    tipBand.position.set(sx, localBedY - 0.04, 2.66);
    bodyPivot.add(tipBand);
  }
  const shaftCross = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.075, 0.085), oakMat);
  shaftCross.position.set(0, localBedY - 0.04, 1.62);
  bodyPivot.add(shaftCross);

  for (const px of [-0.62, 0.62]) {
    const rearLeg = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.56, 0.075), darkMat);
    rearLeg.position.set(px, 0.28, -1.08);
    rearLeg.rotation.x = 0.08;
    cart.add(rearLeg);
  }

  // Круглые цилиндрические игровые тюки сена с двойной обвязкой
  const makeRoundGameBale = (radius = 0.33, length = 0.68) => {
    const g = new THREE.Group();
    const cylGeo = new THREE.CylinderGeometry(radius, radius, length, 12);
    cylGeo.rotateZ(Math.PI / 2);
    g.add(new THREE.Mesh(cylGeo, strawMat));
    const bandGeo = new THREE.TorusGeometry(radius + 0.008, 0.024, 6, 14);
    bandGeo.rotateY(Math.PI / 2);
    for (const bx of [-length * 0.24, length * 0.24]) {
      const band = new THREE.Mesh(bandGeo, ropeMat);
      band.position.x = bx;
      g.add(band);
    }
    return g;
  };

  const b1 = makeRoundGameBale(0.33, 0.68);
  b1.position.set(-0.36, localBedTopY + 0.33, -0.74 + zOff);
  b1.rotation.y = 0.08;
  bodyPivot.add(b1);

  const b2 = makeRoundGameBale(0.33, 0.66);
  b2.position.set(0.36, localBedTopY + 0.33, -0.72 + zOff);
  b2.rotation.y = -0.10;
  bodyPivot.add(b2);

  const b3 = makeRoundGameBale(0.31, 0.66);
  b3.position.set(0.02, localBedTopY + 0.33 * 1.82 + 0.31 * 0.86, -0.75 + zOff);
  b3.rotation.y = 0.14;
  bodyPivot.add(b3);

  const blanket = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.055, 0.72), blanketMat);
  blanket.position.set(-0.18, localBedTopY + 0.0275, 0.50 + zOff);
  blanket.rotation.y = 0.18;
  bodyPivot.add(blanket);

  const tv = buildRetroTv290(makeMat, tex290);
  tv.scale.setScalar(1.04);
  tv.position.set(-0.18, localBedTopY + 0.055, 0.50 + zOff);
  tv.rotation.y = 0.18;
  bodyPivot.add(tv);

  const crate = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.28, 0.40), crateMat);
  crate.position.set(0.50, localBedTopY + 0.14, 0.46 + zOff);
  crate.rotation.y = -0.14;
  bodyPivot.add(crate);

  return { group: cart, tv };
}

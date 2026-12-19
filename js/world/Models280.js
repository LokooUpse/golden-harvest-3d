// Модели v2.8.0: Пугала (3 вида), Заборы хаба (3 стиля), Доска достижений,
// 15-суставной аватар фермера с процедурной скелетной анимацией для коопа,
// Мини-трактор «Колосок», Комбайн «Колос-3000» и Двухосный прицеп для тюков.

import * as THREE from 'three';

function noOut(mesh) {
  mesh.userData.noOutline = true;
  return mesh;
}

function lerp(a, b, t) {
  return a + (b - a) * Math.min(1, Math.max(0, t));
}

// =========================================================================
// 1. ПУГАЛА (3 БЕЗЛИКИХ ВАРИАНТА)
// =========================================================================
export function buildScarecrow280(variantIdx, matFactory, tex) {
  const g = new THREE.Group();
  const variant = ((variantIdx % 3) + 3) % 3;

  const woodMat = matFactory({ map: tex.woodBark, color: 0xffffff });
  const ropeMat = matFactory({ map: tex.ropeTwine, color: 0xffffff });
  const strawMat = matFactory({ map: tex.strawHat, color: 0xffffff });
  const burlapMat = matFactory({ map: tex.burlap, color: 0xffffff });
  const flannelMat = matFactory({ map: tex.flannelPlaid, color: 0xffffff });
  const denimMat = matFactory({ map: tex.denim, color: 0xffffff });
  const linenMat = matFactory({ map: tex.linenBlue, color: 0xffffff });
  const woolMat = matFactory({ map: tex.woolGreen, color: 0xffffff });
  const bandanaMat = matFactory({ map: tex.bandanaFolk, color: 0xffffff });
  const pumpkinMat = matFactory({ map: tex.pumpkinRind, color: 0xffffff });
  const dirtMat = matFactory({ color: 0x6b4b2a });
  const crowMat = matFactory({ color: 0x1e222a });
  const beakMat = matFactory({ color: 0xf0a828 });

  // Земляная насыпь у основания
  const mound = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.72, 0.24, 10), dirtMat);
  mound.position.y = 0.12;
  g.add(mound);

  // Опорный столб и поперечина
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 3.35, 8), woodMat);
  pole.position.y = 1.68;
  g.add(pole);

  const cross = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, 2.35, 8), woodMat);
  cross.rotation.z = Math.PI / 2;
  cross.position.y = 2.48;
  g.add(cross);

  // Выбор костюма и головы по варианту (все 3 варианта БЕЗ ЛИЦА)
  const shirtMat = variant === 0 ? flannelMat : variant === 1 ? woolMat : linenMat;
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.56, 1.15, 10), shirtMat);
  torso.position.y = 2.08;
  g.add(torso);

  // Рукава + торчащие пучки соломы из манжет
  for (const sx of [-1, 1]) {
    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.13, 0.88, 8), shirtMat);
    sleeve.rotation.z = Math.PI / 2;
    sleeve.position.set(sx * 0.64, 2.46, 0);
    g.add(sleeve);

    for (let k = 0; k < 4; k++) {
      const stalk = noOut(new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.28, 5), strawMat));
      stalk.position.set(sx * 1.14, 2.46 + (k - 1.5) * 0.04, (k % 2 - 0.5) * 0.06);
      stalk.rotation.z = -sx * (Math.PI / 2 + (k - 1.5) * 0.16);
      g.add(stalk);
    }
  }

  // Комбинезон / фартук + верёвочный пояс
  const overalls = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.52, 0.58, 10), denimMat);
  overalls.position.y = 1.62;
  g.add(overalls);

  const belt = noOut(new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.055, 6, 14), ropeMat));
  belt.rotation.x = Math.PI / 2;
  belt.position.y = 1.86;
  g.add(belt);

  // Шейная бандана
  const bandana = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.36, 8), bandanaMat);
  bandana.rotation.x = Math.PI;
  bandana.position.set(0, 2.60, 0.10);
  g.add(bandana);

  // Безликая голова (мешковина или тыква для варианта 1)
  if (variant === 1) {
    const pumpkin = new THREE.Mesh(new THREE.SphereGeometry(0.40, 12, 10), pumpkinMat);
    pumpkin.scale.set(1.06, 0.90, 1.06);
    pumpkin.position.y = 3.06;
    g.add(pumpkin);
    const stem = noOut(new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.065, 0.22, 6), woolMat));
    stem.position.set(0.03, 3.46, 0);
    stem.rotation.z = -0.25;
    g.add(stem);
  } else {
    const sackHead = new THREE.Mesh(new THREE.SphereGeometry(0.36, 12, 10), burlapMat);
    sackHead.scale.set(0.96, 1.08, 0.96);
    sackHead.position.y = 3.06;
    g.add(sackHead);

    // Верёвочная перевязка на шее
    const neckTie = noOut(new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.045, 6, 12), ropeMat));
    neckTie.rotation.x = Math.PI / 2;
    neckTie.position.y = 2.74;
    g.add(neckTie);

    // Соломенная шляпа с широкими полями
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.84, 0.09, 14), strawMat);
    brim.position.set(0, 3.38, 0);
    brim.rotation.z = variant === 0 ? 0.08 : -0.07;
    g.add(brim);

    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.30, 0.40, 0.44, 12), strawMat);
    crown.position.set(variant === 0 ? -0.02 : 0.02, 3.60, 0);
    crown.rotation.z = variant === 0 ? 0.08 : -0.07;
    g.add(crown);

    const hatBand = noOut(new THREE.Mesh(new THREE.CylinderGeometry(0.41, 0.42, 0.10, 12), bandanaMat));
    hatBand.position.set(variant === 0 ? -0.01 : 0.01, 3.45, 0);
    hatBand.rotation.z = variant === 0 ? 0.08 : -0.07;
    g.add(hatBand);
  }

  // Сидящая на плече ворона (для живости силуэта)
  if (variant !== 2) {
    const crow = new THREE.Group();
    crow.position.set(variant === 0 ? 0.88 : -0.88, 2.66, 0);
    crow.rotation.y = variant === 0 ? -0.6 : 0.6;
    const cBody = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 8), crowMat);
    cBody.scale.set(0.9, 0.85, 1.35);
    crow.add(cBody);
    const cHead = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), crowMat);
    cHead.position.set(0, 0.11, 0.12);
    crow.add(cHead);
    const beak = noOut(new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.11, 6), beakMat));
    beak.rotation.x = Math.PI / 2;
    beak.position.set(0, 0.10, 0.22);
    crow.add(beak);
    g.add(crow);
  }

  return g;
}

// =========================================================================
// 2. ЗАБОРЫ ХАБА (3 НАСТРАИВАЕМЫХ СТИЛЯ)
// =========================================================================
export function buildHubFenceRing280(styleId, matFactory, tex) {
  const fenceGroup = new THREE.Group();
  const r = 13.8;
  const cornerAngles = [Math.PI * 0.25, Math.PI * 0.75, Math.PI * 1.25, Math.PI * 1.75];

  const timberMat = matFactory({ map: tex.hewnTimber, color: 0xffffff });
  const stoneMat = matFactory({ map: tex.fieldstoneWall, color: 0xffffff });
  const ironMat = matFactory({ map: tex.castIron, color: 0xffffff });
  const picketMat = matFactory({ map: tex.paintedPicket, color: 0xffffff });
  const wattleMat = matFactory({ map: tex.wattleWeave, color: 0xffffff });
  const barkMat = matFactory({ map: tex.woodBark, color: 0xffffff });
  const ropeMat = matFactory({ map: tex.ropeTwine, color: 0xffffff });
  const flowerRed = matFactory({ color: 0xe64838 });
  const flowerGold = matFactory({ color: 0xf4be2a });
  const leafMat = matFactory({ color: 0x4ca64c });

  for (const baseA of cornerAngles) {
    for (let s = -1; s <= 1; s++) {
      const a = baseA + s * 0.20;
      const px = Math.cos(a) * r;
      const pz = Math.sin(a) * r;

      // Столб под выбранный стиль
      if (styleId === 'picket_white') {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.26, 0.24), picketMat);
        post.position.set(px, 0.63, pz);
        fenceGroup.add(post);
        const cap = new THREE.Mesh(new THREE.ConeGeometry(0.20, 0.18, 4), picketMat);
        cap.rotation.y = Math.PI / 4;
        cap.position.set(px, 1.34, pz);
        fenceGroup.add(cap);
      } else if (styleId === 'wattle_log') {
        const log = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.16, 1.36, 8), barkMat);
        log.position.set(px, 0.68, pz);
        fenceGroup.add(log);
        const tie = noOut(new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.035, 5, 10), ropeMat));
        tie.rotation.x = Math.PI / 2;
        tie.position.set(px, 1.12, pz);
        fenceGroup.add(tie);
      } else {
        // classic_ranch: каменный цоколь + тёсаный брус + кованая накладка
        const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.42), stoneMat);
        plinth.position.set(px, 0.21, pz);
        fenceGroup.add(plinth);
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.26, 1.18, 0.26), timberMat);
        post.position.set(px, 0.92, pz);
        fenceGroup.add(post);
        const cap = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.08, 0.34), ironMat);
        cap.position.set(px, 1.54, pz);
        fenceGroup.add(cap);
      }

      // Пролёт между столбами
      if (s < 1) {
        const nextA = baseA + (s + 1) * 0.20;
        const nx = Math.cos(nextA) * r;
        const nz = Math.sin(nextA) * r;
        const mx = (px + nx) * 0.5;
        const mz = (pz + nz) * 0.5;
        const segLen = Math.hypot(nx - px, nz - pz);
        const ang = Math.atan2(nz - pz, nx - px);

        const bay = new THREE.Group();
        bay.position.set(mx, 0, mz);
        bay.rotation.y = -ang;

        if (styleId === 'picket_white') {
          // Горизонтальные прожилины + 9 фигурных штакетин
          for (const ry of [0.36, 0.88]) {
            const rail = new THREE.Mesh(new THREE.BoxGeometry(segLen, 0.10, 0.07), picketMat);
            rail.position.set(0, ry, 0);
            bay.add(rail);
          }
          const count = 9;
          for (let i = 0; i < count; i++) {
            const lx = -segLen * 0.42 + (i / (count - 1)) * segLen * 0.84;
            const pMesh = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.06, 0.05), picketMat);
            pMesh.position.set(lx, 0.58, 0.04);
            bay.add(pMesh);
            const tip = noOut(new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.14, 4), picketMat));
            tip.rotation.y = Math.PI / 4;
            tip.position.set(lx, 1.18, 0.04);
            bay.add(tip);
          }
          // Небольшие кустики-цветочки у основания
          const bush = noOut(new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), leafMat));
          bush.scale.set(1.4, 0.7, 0.9);
          bush.position.set(0, 0.14, 0.22);
          bay.add(bush);
          for (const fx of [-0.14, 0.02, 0.16]) {
            const fl = noOut(new THREE.Mesh(new THREE.SphereGeometry(0.055, 6, 6), fx > 0 ? flowerGold : flowerRed));
            fl.position.set(fx, 0.26, 0.26);
            bay.add(fl);
          }
        } else if (styleId === 'wattle_log') {
          // Плетень-панель + верхняя жердь
          const panel = new THREE.Mesh(new THREE.BoxGeometry(segLen - 0.12, 0.88, 0.12), wattleMat);
          panel.position.set(0, 0.52, 0);
          bay.add(panel);
          const topLog = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.085, segLen, 8), barkMat);
          topLog.rotation.z = Math.PI / 2;
          topLog.position.set(0, 1.08, 0);
          bay.add(topLog);
        } else {
          // classic_ranch: две массивные перекладины + крест-укосина + железные скобы
          for (const ry of [0.46, 0.98]) {
            const rail = new THREE.Mesh(new THREE.BoxGeometry(segLen, 0.16, 0.11), timberMat);
            rail.position.set(0, ry, 0);
            bay.add(rail);
          }
          const diag = new THREE.Mesh(new THREE.BoxGeometry(segLen * 0.74, 0.11, 0.08), timberMat);
          diag.position.set(0, 0.72, 0.02);
          diag.rotation.z = 0.24;
          bay.add(diag);
          for (const bx of [-segLen * 0.42, segLen * 0.42]) {
            const bracket = noOut(new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.20, 0.14), ironMat));
            bracket.position.set(bx, 0.98, 0);
            bay.add(bracket);
          }
        }

        fenceGroup.add(bay);
      }
    }
  }

  return fenceGroup;
}

// =========================================================================
// 3. ДОСКА ДОСТИЖЕНИЙ
// =========================================================================
export function buildAchievementsBoard280(matFactory, tex) {
  const g = new THREE.Group();

  const timberMat = matFactory({ map: tex.hewnTimber, color: 0xffffff });
  const barkMat = matFactory({ map: tex.woodBark, color: 0xffffff });
  const stoneMat = matFactory({ map: tex.fieldstoneWall, color: 0xffffff });
  const corkMat = matFactory({ map: tex.corkboard, color: 0xffffff });
  const shingleMat = matFactory({ map: tex.roofShingles, color: 0xffffff });
  const awardMat = matFactory({ map: tex.parchmentAward, color: 0xffffff });
  const ironMat = matFactory({ map: tex.castIron, color: 0xffffff });
  const goldMat = matFactory({ color: 0xffcf38, emissive: 0xffb703, emissiveIntensity: 0.28 });
  const lampGlow = matFactory({ color: 0xfff6be, emissive: 0xffd66b, emissiveIntensity: 0.65 });
  const signMat = new THREE.MeshBasicMaterial({ map: tex.signAchievements });
  const leafMat = matFactory({ color: 0x4ca64c });
  const flowerMat = matFactory({ color: 0xf4be2a });

  // Каменные тумбы + 2 мощных резных столба
  for (const px of [-1.28, 1.28]) {
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.42, 0.46), stoneMat);
    plinth.position.set(px, 0.21, 0);
    g.add(plinth);

    const post = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.55, 0.24), barkMat);
    post.position.set(px, 1.56, 0);
    g.add(post);

    // Кованая подпорка-укосина под крышу
    const brace = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.54, 0.12), timberMat);
    brace.position.set(px - Math.sign(px) * 0.20, 2.52, 0);
    brace.rotation.z = Math.sign(px) * 0.62;
    g.add(brace);
  }

  // Рама и утопленный пробковый щит
  const frameBack = new THREE.Mesh(new THREE.BoxGeometry(2.54, 1.62, 0.16), timberMat);
  frameBack.position.set(0, 1.66, 0);
  g.add(frameBack);

  const cork = new THREE.Mesh(new THREE.BoxGeometry(2.26, 1.36, 0.06), corkMat);
  cork.position.set(0, 1.66, 0.08);
  g.add(cork);

  // Нижняя полочка-цветочница
  const planter = new THREE.Mesh(new THREE.BoxGeometry(2.22, 0.28, 0.34), timberMat);
  planter.position.set(0, 0.64, 0.14);
  g.add(planter);
  for (const fx of [-0.72, -0.24, 0.24, 0.72]) {
    const tuft = noOut(new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 6), leafMat));
    tuft.position.set(fx, 0.84, 0.16);
    g.add(tuft);
    const fl = noOut(new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 6), flowerMat));
    fl.position.set(fx + 0.04, 0.96, 0.20);
    g.add(fl);
  }

  // Двускатная черепичная крыша
  for (const side of [-1, 1]) {
    const slope = new THREE.Mesh(new THREE.BoxGeometry(3.16, 0.14, 0.78), shingleMat);
    slope.position.set(0, 2.98, side * 0.30);
    slope.rotation.x = side * 0.42;
    g.add(slope);
  }
  const ridge = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.10, 3.22, 8), timberMat);
  ridge.rotation.z = Math.PI / 2;
  ridge.position.set(0, 3.18, 0);
  g.add(ridge);

  // Золотой кубок-навершие на коньке
  const cupBase = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.10, 10), goldMat);
  cupBase.position.set(0, 3.28, 0);
  g.add(cupBase);
  const cupStem = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 0.16, 8), goldMat);
  cupStem.position.set(0, 3.40, 0);
  g.add(cupStem);
  const cupBowl = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.10, 0.26, 12), goldMat);
  cupBowl.position.set(0, 3.58, 0);
  g.add(cupBowl);

  // Табличка «ДОСТИЖЕНИЯ»
  const titleSign = new THREE.Mesh(new THREE.BoxGeometry(2.12, 0.46, 0.10), [
    barkMat, barkMat, barkMat, barkMat, signMat, barkMat
  ]);
  titleSign.position.set(0, 2.58, 0.14);
  g.add(titleSign);

  // Грамоты с сургучными печатями и золотыми кнопками
  const awards = [
    [-0.74, 1.88, 0.07], [0.0, 1.90, -0.04], [0.74, 1.84, 0.06],
    [-0.50, 1.28, -0.06], [0.48, 1.30, 0.08]
  ];
  for (const [nx, ny, rot] of awards) {
    const note = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.46, 0.03), awardMat);
    note.position.set(nx, ny, 0.12);
    note.rotation.z = rot;
    g.add(note);
    const pin = noOut(new THREE.Mesh(new THREE.SphereGeometry(0.048, 6, 6), goldMat));
    pin.position.set(nx, ny + 0.18, 0.145);
    g.add(pin);
  }

  // Подвесной фонарик сбоку на кованом кронштейне
  const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.06, 0.06), ironMat);
  bracket.position.set(1.56, 2.48, 0.08);
  g.add(bracket);
  const lantern = noOut(new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.09, 0.24, 8), lampGlow));
  lantern.position.set(1.72, 2.28, 0.08);
  g.add(lantern);
  const lCap = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.10, 8), ironMat);
  lCap.position.set(1.72, 2.44, 0.08);
  g.add(lCap);

  return g;
}

// =========================================================================
// 4. 15-СУСТАВНОЙ АВАТАР ФЕРМЕРА ДЛЯ КООПА + ПРОЦЕДУРНАЯ СКЕЛЕТНАЯ АНИМАЦИЯ
// =========================================================================
export function buildRiggedFarmer280(matFactory, tex) {
  const root = new THREE.Group();

  const skinMat = matFactory({ map: tex.cleanSkin, color: 0xffffff });
  const hairMat = matFactory({ map: tex.styledHair, color: 0xffffff });
  const shirtMat = matFactory({ map: tex.flannelPlaid, color: 0xffffff });
  const overallMat = matFactory({ map: tex.denim, color: 0xffffff });
  const hatMat = matFactory({ map: tex.strawHat, color: 0xffffff });
  const bandanaMat = matFactory({ map: tex.bandanaFolk, color: 0xffffff });
  const gloveMat = matFactory({ map: tex.workGlove, color: 0xffffff });
  const bootMat = matFactory({ map: tex.oiledLeather, color: 0xffffff });
  const steelMat = matFactory({ map: tex.steelSheen, color: 0xffffff });
  const woodMat = matFactory({ map: tex.hewnTimber, color: 0xffffff });
  const packMat = matFactory({ map: tex.burlap, color: 0xffffff });
  const blanketMat = matFactory({ map: tex.woolGreen, color: 0xffffff });
  const ropeMat = matFactory({ map: tex.ropeTwine, color: 0xffffff });
  const hayMat = matFactory({ map: tex.baleGolden, color: 0xffffff });
  const brassMat = matFactory({ color: 0xf0be34 });
  const eyeWhite = matFactory({ color: 0xffffff });
  const eyeIris = matFactory({ color: 0x2a6e38 });
  const eyePupil = matFactory({ color: 0x16181e });
  const mouthMat = matFactory({ color: 0x8a3a2c });

  // --- СКЕЛЕТ: 15 СУСТАВОВ ---
  const hips = new THREE.Group();
  hips.position.set(0, 0.86, 0);
  root.add(hips);

  // Таз + ремень с пряжкой
  const pelvis = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.22, 0.28), overallMat);
  hips.add(pelvis);
  const belt = new THREE.Mesh(new THREE.BoxGeometry(0.49, 0.08, 0.30), bootMat);
  belt.position.y = 0.08;
  hips.add(belt);
  const buckle = noOut(new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.09, 0.04), brassMat));
  buckle.position.set(0, 0.08, 0.16);
  hips.add(buckle);

  const spine = new THREE.Group();
  spine.position.set(0, 0.10, 0);
  hips.add(spine);

  const chest = new THREE.Group();
  chest.position.set(0, 0.22, 0);
  spine.add(chest);

  // Торс (клетчатая рубаха + нагрудник комбинезона + лямки + бандана)
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.44, 0.27), shirtMat);
  torso.position.y = 0.10;
  chest.add(torso);

  const bib = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.32, 0.04), overallMat);
  bib.position.set(0, 0.06, 0.14);
  chest.add(bib);

  for (const sx of [-0.13, 0.13]) {
    const strap = noOut(new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.38, 0.29), overallMat));
    strap.position.set(sx, 0.16, 0);
    chest.add(strap);
    const btn = noOut(new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.03, 8), brassMat));
    btn.rotation.x = Math.PI / 2;
    btn.position.set(sx, 0.18, 0.165);
    chest.add(btn);
  }

  const bandana = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.22, 0.12, 10), bandanaMat);
  bandana.position.set(0, 0.34, 0.02);
  chest.add(bandana);

  // Полевой рюкзак на спине со скаткой пледа и верёвкой
  const backpack = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.42, 0.18), packMat);
  backpack.position.set(0, 0.10, -0.22);
  chest.add(backpack);
  const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.38, 10), blanketMat);
  roll.rotation.z = Math.PI / 2;
  roll.position.set(0, 0.34, -0.22);
  chest.add(roll);
  const coil = noOut(new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.026, 6, 12), ropeMat));
  coil.rotation.y = Math.PI / 2;
  coil.position.set(0.20, 0.08, -0.22);
  chest.add(coil);

  // Шея и Голова
  const neck = new THREE.Group();
  neck.position.set(0, 0.36, 0);
  chest.add(neck);

  const neckMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.095, 0.12, 8), skinMat);
  neckMesh.position.y = 0.05;
  neck.add(neckMesh);

  const head = new THREE.Group();
  head.position.set(0, 0.10, 0);
  neck.add(head);

  const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.23, 14, 12), skinMat);
  headMesh.scale.set(0.98, 1.04, 0.96);
  headMesh.position.y = 0.18;
  head.add(headMesh);

  // Густая шапка волос (затылок + виски + объёмная чёлка — без залысин)
  const hairBack = new THREE.Mesh(new THREE.SphereGeometry(0.242, 14, 12), hairMat);
  hairBack.position.set(0, 0.21, -0.03);
  head.add(hairBack);

  const bangs = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.10, 0.14), hairMat);
  bangs.position.set(0, 0.31, 0.15);
  head.add(bangs);

  // Глаза, носик и улыбка
  for (const ex of [-0.085, 0.085]) {
    const ew = noOut(new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), eyeWhite));
    ew.position.set(ex, 0.20, 0.20);
    head.add(ew);
    const ei = noOut(new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), eyeIris));
    ei.position.set(ex, 0.20, 0.225);
    head.add(ei);
    const ep = noOut(new THREE.Mesh(new THREE.SphereGeometry(0.015, 6, 6), eyePupil));
    ep.position.set(ex, 0.20, 0.242);
    head.add(ep);
  }
  const nose = noOut(new THREE.Mesh(new THREE.SphereGeometry(0.026, 6, 6), skinMat));
  nose.position.set(0, 0.155, 0.23);
  head.add(nose);
  const smile = noOut(new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.011, 5, 10, Math.PI), mouthMat));
  smile.rotation.z = Math.PI;
  smile.position.set(0, 0.12, 0.218);
  head.add(smile);

  // Соломенная шляпа
  const hatBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.50, 0.05, 16), hatMat);
  hatBrim.position.set(0, 0.37, 0);
  head.add(hatBrim);
  const hatCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.27, 0.20, 14), hatMat);
  hatCrown.position.set(0, 0.47, 0);
  head.add(hatCrown);
  const hatBand = noOut(new THREE.Mesh(new THREE.CylinderGeometry(0.275, 0.275, 0.055, 14), bootMat));
  hatBand.position.set(0, 0.40, 0);
  head.add(hatBand);

  // --- РУКИ (плечо -> предплечье -> кисть в перчатке) ---
  const buildArm = (side) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.30, 0.26, 0);
    chest.add(shoulder);

    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.075, 0.26, 10), shirtMat);
    upper.position.y = -0.12;
    shoulder.add(upper);

    const elbow = new THREE.Group();
    elbow.position.set(0, -0.25, 0);
    shoulder.add(elbow);

    const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.066, 0.058, 0.22, 10), skinMat);
    forearm.position.y = -0.10;
    elbow.add(forearm);

    const hand = new THREE.Group();
    hand.position.set(0, -0.22, 0);
    elbow.add(hand);

    const glove = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.12, 0.11), gloveMat);
    glove.position.y = -0.04;
    hand.add(glove);

    return { shoulder, elbow, hand };
  };

  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);

  // Реальные ручные инструменты в правой руке (toolSocket): переключаются по rec.toolId!
  const toolSocket = new THREE.Group();
  toolSocket.position.set(0, -0.06, 0.04);
  // Наклон вниз-вперёд, чтобы инструмент смотрел к пшенице, а не торчал вверх в лицо!
  toolSocket.rotation.x = 0.58;
  rightArm.hand.add(toolSocket);

  const rustyMat = matFactory({ color: 0x8b5a3c });
  const goldBladeMat = matFactory({ color: 0xffd23f, emissive: 0xd99b18, emissiveIntensity: 0.25 });
  const trimmerRedMat = matFactory({ color: 0xe64833 });
  const trimmerDarkMat = matFactory({ map: tex.castIron, color: 0xffffff });

  const makeCurvedBladeGeo = (mirror = 1) => {
    const sh = new THREE.Shape();
    sh.moveTo(0, 0);
    sh.quadraticCurveTo(-0.28 * mirror, 0.02, -0.66 * mirror, -0.22);
    sh.quadraticCurveTo(-0.34 * mirror, -0.08, -0.02 * mirror, -0.11);
    sh.closePath();
    const geo = new THREE.ExtrudeGeometry(sh, {
      depth: 0.022,
      bevelEnabled: false,
      curveSegments: 10
    });
    geo.rotateX(Math.PI / 2);
    return geo;
  };
  const bladeGeoL = makeCurvedBladeGeo(1);
  const bladeGeoR = makeCurvedBladeGeo(-1);

  const buildScytheTool = (bladeMat, isDouble = false) => {
    const tg = new THREE.Group();
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 1.38, 8), woodMat);
    shaft.rotation.x = Math.PI / 2;
    shaft.position.set(0, 0, 0.42);
    tg.add(shaft);
    // Поперечная рукоятка (лучок)
    const nib = noOut(new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.18, 6), woodMat));
    nib.rotation.z = Math.PI / 2;
    nib.position.set(-0.08, 0.02, 0.18);
    tg.add(nib);
    // Железное кольцо-муфта крепления лезвия
    const ferrule = noOut(new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.038, 0.09, 8), trimmerDarkMat));
    ferrule.rotation.x = Math.PI / 2;
    ferrule.position.set(0, 0, 1.08);
    tg.add(ferrule);
    // Изогнутое заострённое лезвие косы (полумесяц, а не клюшка!)
    const blade = new THREE.Mesh(bladeGeoL, bladeMat);
    blade.position.set(0, 0.012, 1.09);
    tg.add(blade);
    if (isDouble) {
      const blade2 = new THREE.Mesh(bladeGeoR, bladeMat);
      blade2.position.set(0, 0.012, 1.09);
      tg.add(blade2);
    }
    return tg;
  };

  // 4. Электротриммер (brushcutter)
  const buildTrimmerTool = () => {
    const tg = new THREE.Group();
    // Красный моторный блок сзади у локтя
    const motor = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 0.26), trimmerRedMat);
    motor.position.set(0, 0.04, -0.18);
    tg.add(motor);
    // Длинная алюминиевая штанга
    const boom = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 1.32, 8), steelMat);
    boom.rotation.x = Math.PI / 2;
    boom.position.set(0, 0, 0.44);
    tg.add(boom);
    // D-образная рукоятка
    const handleLoop = noOut(new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.018, 6, 12), trimmerDarkMat));
    handleLoop.position.set(0, 0.08, 0.24);
    tg.add(handleLoop);
    // Красный защитный кожух у земли
    const guard = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.21, 0.06, 12, 1, false, -Math.PI * 0.6, Math.PI * 1.2), trimmerRedMat);
    guard.position.set(0, -0.02, 1.08);
    tg.add(guard);
    // Вращающаяся режущая головка с леской
    const head = new THREE.Group();
    head.position.set(0, -0.06, 1.08);
    const spool = noOut(new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.06, 10), trimmerDarkMat));
    head.add(spool);
    const line = noOut(new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.012, 0.016), goldBladeMat));
    head.add(line);
    tg.add(head);
    tg.userData.trimmerHead = head;
    return tg;
  };

  const toolMeshes = {
    rusty_scythe: buildScytheTool(rustyMat, false),
    steel_scythe: buildScytheTool(steelMat, false),
    golden_scythe: buildScytheTool(goldBladeMat, true),
    brushcutter: buildTrimmerTool(),
  };
  for (const [id, mesh] of Object.entries(toolMeshes)) {
    mesh.visible = id === 'rusty_scythe';
    toolSocket.add(mesh);
  }

  // --- НОГИ (бедро -> голень -> сапог) ---
  const buildLeg = (side) => {
    const thighPivot = new THREE.Group();
    thighPivot.position.set(side * 0.14, -0.08, 0);
    hips.add(thighPivot);

    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.082, 0.36, 10), overallMat);
    thigh.position.y = -0.18;
    thighPivot.add(thigh);

    const knee = new THREE.Group();
    knee.position.set(0, -0.36, 0);
    thighPivot.add(knee);

    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.080, 0.075, 0.32, 10), overallMat);
    shin.position.y = -0.15;
    knee.add(shin);

    const foot = new THREE.Group();
    foot.position.set(0, -0.32, 0);
    knee.add(foot);

    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 0.28), bootMat);
    boot.position.set(0, -0.03, 0.04);
    foot.add(boot);

    return { thigh: thighPivot, knee, foot };
  };

  const leftLeg = buildLeg(-1);
  const rightLeg = buildLeg(1);

  // --- СТОПКА ТЮКОВ В РУКАХ (до 6 шт., привязана к груди) ---
  const baleGroup = new THREE.Group();
  baleGroup.position.set(0, -0.02, 0.42);
  chest.add(baleGroup);

  const baleGeo = new THREE.CylinderGeometry(0.19, 0.19, 0.50, 10);
  baleGeo.rotateZ(Math.PI / 2);
  const bandGeo = new THREE.TorusGeometry(0.196, 0.016, 5, 12);
  bandGeo.rotateY(Math.PI / 2);
  const baleMeshes = [];
  for (let i = 0; i < 6; i++) {
    const bg = new THREE.Group();
    bg.position.set(0, i * 0.27, 0);
    bg.add(new THREE.Mesh(baleGeo, hayMat));
    for (const bx of [-0.14, 0.14]) {
      const bnd = noOut(new THREE.Mesh(bandGeo, ropeMat));
      bnd.position.x = bx;
      bg.add(bnd);
    }
    bg.visible = false;
    baleGroup.add(bg);
    baleMeshes.push(bg);
  }

  return {
    group: root,
    joints: { hips, spine, chest, neck, head, leftArm, rightArm, leftLeg, rightLeg, toolSocket },
    toolMeshes,
    // Обратная совместимость со старыми полями RemotePlayerManager
    leftLeg: leftLeg.thigh,
    rightLeg: rightLeg.thigh,
    armPivot: rightArm.shoulder,
    baleMeshes,
    shirtMat,
    overallMat,
    hatMat,
    animTime: 0,
    walkPhase: 0,
  };
}

/**
 * Плавная процедурная скелетная анимация 15-суставного аватара в реальном времени (Idle / Run / Mow / Carry).
 */
export function updateRiggedFarmerAnimation(rig, dt, state = {}) {
  const j = rig?.joints;
  if (!j) return;

  const safeDt = Math.min(0.1, Math.max(0.001, dt || 0.016));
  rig.animTime = (rig.animTime || 0) + safeDt;
  const isMoving = Boolean(state.isMoving);
  const isSwinging = Boolean(state.isSwinging);
  const swingT = Math.min(1, Math.max(0, Number(state.swingProgress) || 0));
  const carrying = (Number(state.carriedBales) || 0) > 0;

  if (isMoving) {
    rig.walkPhase = (rig.walkPhase || 0) + safeDt * 10.5;
  }

  const blend = Math.min(1, safeDt * 14);
  const wSin = isMoving ? Math.sin(rig.walkPhase) : 0;
  const wCos = isMoving ? Math.cos(rig.walkPhase) : 0;
  const breath = Math.sin(rig.animTime * 2.4);

  // 1. Таз и корпус: пружинистый бег или плавное дыхание
  const targetHipY = isMoving ? 0.86 + Math.abs(wSin) * 0.065 : 0.86 + breath * 0.012;
  j.hips.position.y = lerp(j.hips.position.y, targetHipY, blend);
  j.hips.rotation.y = lerp(j.hips.rotation.y, isMoving ? wSin * 0.14 : 0, blend);
  j.spine.rotation.x = lerp(j.spine.rotation.x, isMoving ? 0.14 : (carrying ? -0.06 : 0.02), blend);

  // Скручивание груди при косьбе или беге
  let chestYaw = isMoving ? -wSin * 0.18 : 0;
  if (isSwinging) {
    if (swingT < 0.20) {
      chestYaw = lerp(0, -0.52, swingT / 0.20);
    } else if (swingT < 0.58) {
      const k = (swingT - 0.20) / 0.38;
      chestYaw = lerp(-0.52, 0.68, 1 - Math.pow(1 - k, 3));
    } else {
      chestYaw = lerp(0.68, 0, (swingT - 0.58) / 0.42);
    }
  }
  j.chest.rotation.y = lerp(j.chest.rotation.y, chestYaw, Math.min(1, safeDt * 20));
  j.chest.rotation.x = lerp(j.chest.rotation.x, isSwinging ? 0.16 : breath * 0.02, blend);

  // Голова: лёгкий компенсаторный поворот и живой взгляд
  j.head.rotation.y = lerp(j.head.rotation.y, isSwinging ? -chestYaw * 0.45 : Math.sin(rig.animTime * 0.9) * 0.08, blend);
  j.head.rotation.x = lerp(j.head.rotation.x, isMoving ? -0.08 : breath * 0.025, blend);

  // 2. Ноги: бедро + сгиб колена + стопа
  const lThigh = isMoving ? wSin * 0.62 : 0;
  const rThigh = isMoving ? -wSin * 0.62 : 0;
  const lKnee = isMoving ? Math.max(0, -wCos) * 0.78 : 0;
  const rKnee = isMoving ? Math.max(0, wCos) * 0.78 : 0;

  j.leftLeg.thigh.rotation.x = lerp(j.leftLeg.thigh.rotation.x, lThigh, blend);
  j.rightLeg.thigh.rotation.x = lerp(j.rightLeg.thigh.rotation.x, rThigh, blend);
  j.leftLeg.knee.rotation.x = lerp(j.leftLeg.knee.rotation.x, lKnee, blend);
  j.rightLeg.knee.rotation.x = lerp(j.rightLeg.knee.rotation.x, rKnee, blend);
  j.leftLeg.foot.rotation.x = lerp(j.leftLeg.foot.rotation.x, -lKnee * 0.35, blend);
  j.rightLeg.foot.rotation.x = lerp(j.rightLeg.foot.rotation.x, -rKnee * 0.35, blend);

  // 3. Руки и активный инструмент: перенос тюков / замах косой / триммер / бег / стойка Idle
  const activeToolId = state.toolId || 'rusty_scythe';
  j.toolSocket.visible = !carrying;
  if (rig.toolMeshes) {
    for (const [tid, tMesh] of Object.entries(rig.toolMeshes)) {
      const show = !carrying && tid === activeToolId;
      tMesh.visible = show;
      if (show && tMesh.userData?.trimmerHead) {
        tMesh.userData.trimmerHead.rotation.y += safeDt * (isMoving || isSwinging ? 26 : 8);
      }
    }
  }

  if (carrying) {
    // Обе руки сгибаются в локтях и обхватывают стопку тюков перед грудью
    j.leftArm.shoulder.rotation.x = lerp(j.leftArm.shoulder.rotation.x, -0.68, blend);
    j.rightArm.shoulder.rotation.x = lerp(j.rightArm.shoulder.rotation.x, -0.68, blend);
    j.leftArm.shoulder.rotation.z = lerp(j.leftArm.shoulder.rotation.z, -0.18, blend);
    j.rightArm.shoulder.rotation.z = lerp(j.rightArm.shoulder.rotation.z, 0.18, blend);
    j.leftArm.elbow.rotation.x = lerp(j.leftArm.elbow.rotation.x, -1.05, blend);
    j.rightArm.elbow.rotation.x = lerp(j.rightArm.elbow.rotation.x, -1.05, blend);
    j.rightArm.shoulder.rotation.y = lerp(j.rightArm.shoulder.rotation.y, -0.22, blend);
    j.leftArm.shoulder.rotation.y = lerp(j.leftArm.shoulder.rotation.y, 0.22, blend);
  } else if (isSwinging) {
    // Энергичный двуручный замах косой
    const swRotY = chestYaw * 1.45;
    j.rightArm.shoulder.rotation.x = lerp(j.rightArm.shoulder.rotation.x, -0.82, Math.min(1, safeDt * 22));
    j.rightArm.shoulder.rotation.y = lerp(j.rightArm.shoulder.rotation.y, swRotY, Math.min(1, safeDt * 24));
    j.rightArm.shoulder.rotation.z = lerp(j.rightArm.shoulder.rotation.z, 0.12, blend);
    j.rightArm.elbow.rotation.x = lerp(j.rightArm.elbow.rotation.x, -0.35, blend);

    j.leftArm.shoulder.rotation.x = lerp(j.leftArm.shoulder.rotation.x, -0.72, Math.min(1, safeDt * 22));
    j.leftArm.shoulder.rotation.y = lerp(j.leftArm.shoulder.rotation.y, swRotY * 0.75 + 0.35, Math.min(1, safeDt * 24));
    j.leftArm.shoulder.rotation.z = lerp(j.leftArm.shoulder.rotation.z, -0.14, blend);
    j.leftArm.elbow.rotation.x = lerp(j.leftArm.elbow.rotation.x, -0.58, blend);
  } else {
    // Естественный противофазный мах руками при беге или спокойная стойка с косой
    const lArmX = isMoving ? -wSin * 0.56 : 0.05 + breath * 0.03;
    const rArmX = isMoving ? wSin * 0.38 - 0.28 : -0.22 + breath * 0.025;
    j.leftArm.shoulder.rotation.x = lerp(j.leftArm.shoulder.rotation.x, lArmX, blend);
    j.rightArm.shoulder.rotation.x = lerp(j.rightArm.shoulder.rotation.x, rArmX, blend);
    j.leftArm.shoulder.rotation.y = lerp(j.leftArm.shoulder.rotation.y, 0, blend);
    j.rightArm.shoulder.rotation.y = lerp(j.rightArm.shoulder.rotation.y, 0, blend);
    j.leftArm.shoulder.rotation.z = lerp(j.leftArm.shoulder.rotation.z, 0.08, blend);
    j.rightArm.shoulder.rotation.z = lerp(j.rightArm.shoulder.rotation.z, -0.08, blend);
    j.leftArm.elbow.rotation.x = lerp(j.leftArm.elbow.rotation.x, isMoving ? -0.45 : -0.15, blend);
    j.rightArm.elbow.rotation.x = lerp(j.rightArm.elbow.rotation.x, isMoving ? -0.52 : -0.34, blend);
  }
}

// =========================================================================
// 5. ОБЩИЙ ГЕНЕРАТОР КОЛЁС С 3D-ПРОТЕКТОРОМ «ЁЛОЧКА»
// =========================================================================
function buildFarmWheel280(radius, width, lugCount, mats, hubMat) {
  const wg = new THREE.Group();
  const tireGeo = new THREE.CylinderGeometry(radius, radius, width, 16);
  tireGeo.rotateZ(Math.PI / 2);
  wg.add(new THREE.Mesh(tireGeo, mats.tire));

  const lugW = width * 0.44;
  const lugH = radius * 0.072;
  const lugD = radius * 0.12;
  const lugGeo = new THREE.BoxGeometry(lugW, lugH, lugD);
  for (let i = 0; i < lugCount; i++) {
    const a = (i / lugCount) * Math.PI * 2;
    const l1 = noOut(new THREE.Mesh(lugGeo, mats.tire));
    l1.position.set(-width * 0.21, Math.cos(a) * (radius + lugH * 0.32), Math.sin(a) * (radius + lugH * 0.32));
    l1.rotation.x = -a;
    l1.rotation.y = 0.26;
    wg.add(l1);

    const a2 = a + Math.PI / lugCount;
    const l2 = noOut(new THREE.Mesh(lugGeo, mats.tire));
    l2.position.set(width * 0.21, Math.cos(a2) * (radius + lugH * 0.32), Math.sin(a2) * (radius + lugH * 0.32));
    l2.rotation.x = -a2;
    l2.rotation.y = -0.26;
    wg.add(l2);
  }

  const rimR = radius * 0.56;
  const rimGeo = new THREE.CylinderGeometry(rimR, rimR, width * 1.12, 14);
  rimGeo.rotateZ(Math.PI / 2);
  wg.add(new THREE.Mesh(rimGeo, mats.accent));

  const hubGeo = new THREE.CylinderGeometry(rimR * 0.38, rimR * 0.44, width * 1.22, 10);
  hubGeo.rotateZ(Math.PI / 2);
  wg.add(new THREE.Mesh(hubGeo, hubMat || mats.paint));

  const boltGeo = new THREE.CylinderGeometry(radius * 0.04, radius * 0.04, width * 1.18, 6);
  boltGeo.rotateZ(Math.PI / 2);
  for (let b = 0; b < 6; b++) {
    const ba = (b / 6) * Math.PI * 2;
    const bolt = noOut(new THREE.Mesh(boltGeo, mats.steel));
    bolt.position.set(0, Math.cos(ba) * rimR * 0.62, Math.sin(ba) * rimR * 0.62);
    wg.add(bolt);
  }
  return wg;
}

// =========================================================================
// 6. МИНИ-ТРАКТОР «КОЛОСОК» (С ПОДДЕРЖКОЙ ВСЕХ 4 ПОКРАСОК)
// =========================================================================
function getTractorPaintTex(paintId, tex) {
  if (paintId === 'emerald_farm') return tex.tractorPaintEmerald;
  if (paintId === 'sky_blue') return tex.tractorPaintBlue;
  if (paintId === 'prestige_gold') return tex.tractorPaintGold;
  return tex.tractorPaintRed;
}

export function applyTractorPaint280(tractor, paintId, tex) {
  if (!tractor?.paintMat || !tex) return;
  tractor.paintMat.map = getTractorPaintTex(paintId, tex);
  tractor.paintMat.color.setHex(0xffffff);
  tractor.paintMat.needsUpdate = true;
}

export function buildTractor280(matFactory, tex, paintId = 'classic_red') {
  const mats = {
    paint: matFactory({ map: getTractorPaintTex(paintId, tex), color: 0xffffff, rimStrength: 0.25 }),
    accent: matFactory({ map: tex.accentYellow, color: 0xffffff, rimStrength: 0.28 }),
    tire: matFactory({ map: tex.tireRubber, color: 0xffffff }),
    grille: matFactory({ map: tex.radiatorGrille, color: 0xffffff }),
    castIron: matFactory({ map: tex.castIron, color: 0xffffff }),
    cabGlass: matFactory({ map: tex.cabGlass, color: 0xffffff, rimStrength: 0.45 }),
    hazard: matFactory({ map: tex.hazardStripe, color: 0xffffff }),
    steel: matFactory({ map: tex.steelSheen, color: 0xffffff }),
    lampGlow: new THREE.MeshStandardMaterial({ color: 0xfff7c4, emissive: 0xffe484, emissiveIntensity: 0.35, roughness: 0.3 }),
    beaconOrange: matFactory({ color: 0xff8c1a, emissive: 0xff6b00, emissiveIntensity: 0.4 }),
    tailRed: matFactory({ color: 0xe82828, emissive: 0xc41414, emissiveIntensity: 0.3 }),
  };

  const root = new THREE.Group();

  // Рама, мосты, фаркоп, бампер и подножки
  const frame = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.34, 2.28), mats.castIron);
  frame.position.set(0, 0.58, -0.02);
  root.add(frame);

  const rearAxle = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 1.52, 10), mats.castIron);
  rearAxle.rotation.z = Math.PI / 2;
  rearAxle.position.set(0, 0.62, -0.58);
  root.add(rearAxle);

  const hitch = new THREE.Mesh(new THREE.BoxGeometry(0.40, 0.14, 0.30), mats.castIron);
  hitch.position.set(0, 0.56, -1.24);
  root.add(hitch);
  const hitchPin = noOut(new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.24, 6), mats.accent));
  hitchPin.position.set(0, 0.64, -1.32);
  root.add(hitchPin);

  const bumper = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.24, 0.22), mats.castIron);
  bumper.position.set(0, 0.64, 1.18);
  root.add(bumper);
  for (const bx of [-0.46, 0.46]) {
    const hp = noOut(new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.16, 0.05), mats.hazard));
    hp.position.set(bx, 0.64, 1.29);
    root.add(hp);
  }

  // Скруглённый капот, решётка, фары и выхлопная труба с крышкой
  const hood = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.58, 1.26), mats.paint);
  hood.position.set(0, 1.14, 0.46);
  hood.rotation.x = 0.06;
  root.add(hood);

  const hoodCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.50, 1.24, 12), mats.paint);
  hoodCrown.rotation.x = Math.PI / 2 + 0.06;
  hoodCrown.scale.set(1.12, 1.0, 0.36);
  hoodCrown.position.set(0, 1.42, 0.46);
  root.add(hoodCrown);

  for (const sx of [-1, 1]) {
    const stripe = noOut(new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.12, 1.28), mats.accent));
    stripe.position.set(sx * 0.54, 1.18, 0.46);
    stripe.rotation.x = 0.06;
    root.add(stripe);

    const bucket = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.10, 0.18, 10), mats.castIron);
    bucket.rotation.x = Math.PI / 2;
    bucket.position.set(sx * 0.70, 1.16, 1.06);
    root.add(bucket);

    const lens = noOut(new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.04, 10), mats.lampGlow));
    lens.rotation.x = Math.PI / 2;
    lens.position.set(sx * 0.70, 1.16, 1.15);
    root.add(lens);
  }

  const grille = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.48, 0.08), mats.grille);
  grille.position.set(0, 1.06, 1.14);
  grille.rotation.x = 0.10;
  root.add(grille);

  const exhPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.068, 0.96, 8), mats.castIron);
  exhPipe.position.set(0.42, 1.88, 0.72);
  root.add(exhPipe);
  const exhShield = noOut(new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.28, 8), mats.steel));
  exhShield.position.set(0.42, 1.72, 0.72);
  root.add(exhShield);
  const flapper = noOut(new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.072, 0.025, 8), mats.steel));
  flapper.position.set(0.46, 2.38, 0.72);
  flapper.rotation.z = -0.45;
  root.add(flapper);

  // Кабина с зеркалами, крышей и маячком
  const cabGlass = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.88, 0.96), mats.cabGlass);
  cabGlass.position.set(0, 1.84, -0.55);
  root.add(cabGlass);

  for (const [px, pz] of [[-0.57, -1.03], [0.57, -1.03], [-0.57, -0.07], [0.57, -0.07]]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.94, 0.09), mats.castIron);
    post.position.set(px, 1.84, pz);
    root.add(post);
  }

  for (const sx of [-1, 1]) {
    const mHead = noOut(new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.22, 0.14), mats.castIron));
    mHead.position.set(sx * 0.82, 1.98, -0.08);
    root.add(mHead);
    // Изогнутые задние крылья + фонари
    for (let i = 0; i < 5; i++) {
      const am = -1.35 + (i / 4) * 2.15;
      const seg = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.075, 0.34), mats.paint);
      seg.position.set(sx * 0.86, 0.62 + Math.cos(am) * 0.70, -0.58 + Math.sin(am) * 0.70);
      seg.rotation.x = am;
      root.add(seg);
    }
    const tail = noOut(new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.10, 0.06), mats.tailRed));
    tail.position.set(sx * 0.86, 1.02, -1.26);
    root.add(tail);
    const mudflap = noOut(new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.22, 0.04), mats.hazard));
    mudflap.position.set(sx * 0.86, 0.68, -1.28);
    root.add(mudflap);
  }

  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.14, 1.22), mats.accent);
  roof.position.set(0, 2.34, -0.54);
  root.add(roof);
  const roofCap = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.09, 1.02), mats.paint);
  roofCap.position.set(0, 2.43, -0.56);
  root.add(roofCap);

  const beacon = noOut(new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.09, 0.18, 10), mats.beaconOrange));
  beacon.position.set(0, 2.57, -0.54);
  root.add(beacon);

  // Колёса (анимируются)
  const wheels = [];
  for (const sx of [-1, 1]) {
    const rw = buildFarmWheel280(0.62, 0.42, 12, mats);
    rw.position.set(sx * 0.86, 0.62, -0.58);
    root.add(rw);
    wheels.push(rw);

    const fw = buildFarmWheel280(0.40, 0.28, 10, mats);
    fw.position.set(sx * 0.78, 0.40, 0.78);
    root.add(fw);
    wheels.push(fw);
  }

  // Роторная передняя жатка с вращающимся барабаном
  const cutterBack = new THREE.Mesh(new THREE.BoxGeometry(2.58, 0.36, 0.10), mats.paint);
  cutterBack.position.set(0, 0.48, 1.56);
  root.add(cutterBack);
  const cutterDeck = new THREE.Mesh(new THREE.BoxGeometry(2.60, 0.08, 0.42), mats.accent);
  cutterDeck.position.set(0, 0.68, 1.72);
  cutterDeck.rotation.x = 0.14;
  root.add(cutterDeck);
  for (const sx of [-1, 1]) {
    const shield = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.44, 0.60), mats.paint);
    shield.position.set(sx * 1.32, 0.42, 1.76);
    root.add(shield);
    const div = noOut(new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.30, 8), mats.accent));
    div.rotation.x = Math.PI / 2;
    div.position.set(sx * 1.32, 0.24, 2.16);
    root.add(div);
  }

  const cutter = new THREE.Group();
  cutter.position.set(0, 0.44, 1.84);
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.56, 8), mats.castIron);
  shaft.rotation.z = Math.PI / 2;
  cutter.add(shaft);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const bar = noOut(new THREE.Mesh(new THREE.BoxGeometry(2.48, 0.05, 0.04), mats.steel));
    bar.position.set(0, Math.cos(a) * 0.20, Math.sin(a) * 0.20);
    bar.rotation.x = -a;
    cutter.add(bar);
  }
  root.add(cutter);

  return {
    group: root,
    paintMat: mats.paint,
    bodyMat: mats.paint,
    accentMat: mats.accent,
    headlightMat: mats.lampGlow,
    wheels,
    cutter,
  };
}

// =========================================================================
// 7. КОМБАЙН «КОЛОС-3000» (С ПОДДЕРЖКОЙ ВСЕХ 4 ПОКРАСОК)
// =========================================================================
function getCombinePaintTex(paintId, tex) {
  if (paintId === 'emerald_farm') return { body: tex.combinePaintEmerald, accent: tex.accentYellow };
  if (paintId === 'sky_blue') return { body: tex.combinePaintBlue, accent: tex.accentYellow };
  if (paintId === 'prestige_gold') return { body: tex.combinePaintPrestige, accent: tex.tractorPaintRed };
  return { body: tex.combinePaintAmber, accent: tex.tractorPaintRed };
}

export function applyCombinePaint280(combine, paintId, tex) {
  if (!combine?.paintMat || !tex) return;
  const pair = getCombinePaintTex(paintId, tex);
  combine.paintMat.map = pair.body;
  combine.paintMat.color.setHex(0xffffff);
  combine.paintMat.needsUpdate = true;
  if (combine.accentMat) {
    combine.accentMat.map = pair.accent;
    combine.accentMat.color.setHex(0xffffff);
    combine.accentMat.needsUpdate = true;
  }
}

export function buildCombine280(matFactory, tex, paintId = 'classic_red') {
  const pair = getCombinePaintTex(paintId, tex);
  const mats = {
    paint: matFactory({ map: pair.body, color: 0xffffff, rimStrength: 0.25 }),
    accent: matFactory({ map: pair.accent, color: 0xffffff, rimStrength: 0.26 }),
    grain: matFactory({ map: tex.grainPile, color: 0xffffff }),
    vent: matFactory({ map: tex.ventGrille, color: 0xffffff }),
    tread: matFactory({ map: tex.treadplate, color: 0xffffff }),
    tire: matFactory({ map: tex.tireRubber, color: 0xffffff }),
    castIron: matFactory({ map: tex.castIron, color: 0xffffff }),
    cabGlass: matFactory({ map: tex.cabGlass, color: 0xffffff, rimStrength: 0.45 }),
    hazard: matFactory({ map: tex.hazardStripe, color: 0xffffff }),
    steel: matFactory({ map: tex.steelSheen, color: 0xffffff }),
    lampGlow: new THREE.MeshStandardMaterial({ color: 0xfff7c4, emissive: 0xffe484, emissiveIntensity: 0.35, roughness: 0.3 }),
    beaconOrange: matFactory({ color: 0xff8c1a, emissive: 0xff6b00, emissiveIntensity: 0.42 }),
    tailRed: matFactory({ color: 0xe82828, emissive: 0xc41414, emissiveIntensity: 0.3 }),
  };

  const root = new THREE.Group();

  // Рама, задний разбрасыватель и корпус молотилки
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.44, 3.65), mats.castIron);
  chassis.position.set(0, 0.86, -0.35);
  root.add(chassis);

  const mainHull = new THREE.Mesh(new THREE.BoxGeometry(2.18, 1.38, 3.55), mats.paint);
  mainHull.position.set(0, 1.66, -0.38);
  root.add(mainHull);

  const sideStripe = noOut(new THREE.Mesh(new THREE.BoxGeometry(2.24, 0.24, 3.60), mats.accent));
  sideStripe.position.set(0, 1.84, -0.38);
  root.add(sideStripe);

  const rearCowl = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.62, 1.24), mats.paint);
  rearCowl.position.set(0, 2.48, -1.52);
  rearCowl.rotation.x = 0.14;
  root.add(rearCowl);

  for (const sx of [-1, 1]) {
    const sg = noOut(new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.70, 1.10), mats.vent));
    sg.position.set(sx * 1.09, 1.68, -1.42);
    root.add(sg);
    const hs = noOut(new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.16, 0.05), mats.hazard));
    hs.position.set(sx * 0.74, 1.38, -2.36);
    root.add(hs);
    const tl = noOut(new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.10, 0.06), mats.tailRed));
    tl.position.set(sx * 0.74, 1.62, -2.32);
    root.add(tl);
  }
  const rearGrille = noOut(new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.66, 0.08), mats.vent));
  rearGrille.position.set(0, 2.08, -2.18);
  root.add(rearGrille);

  // Открытый бункер с золотым зерном
  const hopperWalls = new THREE.Mesh(new THREE.BoxGeometry(2.00, 0.50, 1.68), mats.paint);
  hopperWalls.position.set(0, 2.66, -0.32);
  root.add(hopperWalls);
  const grainMound = new THREE.Mesh(new THREE.SphereGeometry(0.84, 12, 8), mats.grain);
  grainMound.scale.set(1.02, 0.36, 0.88);
  grainMound.position.set(0, 2.90, -0.32);
  root.add(grainMound);

  // Выгрузной шнек вдоль левого борта
  const augerPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.15, 2.72, 10), mats.accent);
  augerPipe.rotation.x = Math.PI / 2 - 0.06;
  augerPipe.position.set(-1.16, 2.52, -1.22);
  root.add(augerPipe);
  const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.10, 0.32, 8), mats.castIron);
  spout.position.set(-1.16, 2.42, -2.54);
  spout.rotation.x = 0.25;
  root.add(spout);

  // Выхлопная труба
  const exhPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.09, 1.15, 8), mats.castIron);
  exhPipe.position.set(0.76, 3.16, -1.78);
  root.add(exhPipe);

  // Площадка оператора, боковая лесенка, панорамная кабина, 4 фары и двойные маячки
  const cabDeck = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.16, 1.48), mats.tread);
  cabDeck.position.set(0, 2.28, 1.02);
  root.add(cabDeck);

  for (const lz of [0.64, 1.04]) {
    const rail = noOut(new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 1.68, 6), mats.steel));
    rail.position.set(-1.14, 1.46, lz);
    root.add(rail);
  }
  for (let step = 0; step < 5; step++) {
    const rung = noOut(new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.04, 0.42), mats.tread));
    rung.position.set(-1.15, 0.78 + step * 0.34, 0.84);
    root.add(rung);
  }

  const cabGlass = new THREE.Mesh(new THREE.BoxGeometry(1.68, 1.04, 1.12), mats.cabGlass);
  cabGlass.position.set(0, 2.92, 1.00);
  root.add(cabGlass);

  for (const [px, pz] of [[-0.85, 0.44], [0.85, 0.44], [-0.85, 1.56], [0.85, 1.56]]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.12, 0.11), mats.castIron);
    post.position.set(px, 2.92, pz);
    root.add(post);
  }

  const roof = new THREE.Mesh(new THREE.BoxGeometry(2.06, 0.18, 1.48), mats.accent);
  roof.position.set(0, 3.52, 1.02);
  root.add(roof);
  const roofCap = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.12, 1.24), mats.paint);
  roofCap.position.set(0, 3.64, 0.98);
  root.add(roofCap);

  for (const lx of [-0.74, -0.32, 0.32, 0.74]) {
    const lens = noOut(new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.10, 0.06), mats.lampGlow));
    lens.position.set(lx, 3.52, 1.78);
    root.add(lens);
  }
  for (const bx of [-0.76, 0.76]) {
    const bcn = noOut(new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.22, 10), mats.beaconOrange));
    bcn.position.set(bx, 3.78, 0.96);
    root.add(bcn);
  }

  // Колёса (огромные передние + поворотные задние)
  const wheels = [];
  for (const sx of [-1, 1]) {
    const fw = buildFarmWheel280(0.78, 0.54, 14, mats, mats.castIron);
    fw.position.set(sx * 1.26, 0.78, 0.65);
    root.add(fw);
    wheels.push(fw);

    const rw = buildFarmWheel280(0.50, 0.36, 10, mats, mats.castIron);
    rw.position.set(sx * 1.14, 0.50, -1.48);
    root.add(rw);
    wheels.push(rw);
  }

  // Широкая жатка со спиральным шнеком и 6-лучевым мотовилом
  const hW = 4.46;
  const throat = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.68, 1.15), mats.castIron);
  throat.position.set(0, 1.06, 1.54);
  throat.rotation.x = 0.32;
  root.add(throat);

  const troughBack = new THREE.Mesh(new THREE.BoxGeometry(hW, 0.64, 0.14), mats.paint);
  troughBack.position.set(0, 0.64, 1.92);
  root.add(troughBack);
  const troughFloor = new THREE.Mesh(new THREE.BoxGeometry(hW, 0.10, 0.92), mats.castIron);
  troughFloor.position.set(0, 0.32, 2.34);
  root.add(troughFloor);

  for (const sx of [-1, 1]) {
    const endShield = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.72, 1.18), mats.accent);
    endShield.position.set(sx * (hW * 0.5), 0.66, 2.40);
    root.add(endShield);
    const divider = noOut(new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.60, 8), mats.paint));
    divider.rotation.x = Math.PI / 2;
    divider.position.set(sx * (hW * 0.5), 0.42, 3.22);
    root.add(divider);
  }

  const intakeAuger = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, hW - 0.18, 10), mats.steel);
  intakeAuger.rotation.z = Math.PI / 2;
  intakeAuger.position.set(0, 0.56, 2.24);
  root.add(intakeAuger);

  const cutter = new THREE.Group();
  cutter.position.set(0, 1.16, 2.68);
  const reelTube = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, hW - 0.12, 10), mats.accent);
  reelTube.rotation.z = Math.PI / 2;
  cutter.add(reelTube);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const bar = noOut(new THREE.Mesh(new THREE.BoxGeometry(hW - 0.22, 0.065, 0.065), mats.steel));
    bar.position.set(0, Math.cos(a) * 0.40, Math.sin(a) * 0.40);
    bar.rotation.x = -a;
    cutter.add(bar);
  }
  root.add(cutter);

  return {
    group: root,
    paintMat: mats.paint,
    bodyMat: mats.paint,
    accentMat: mats.accent,
    headlightMat: mats.lampGlow,
    wheels,
    cutter,
    intakeAuger,
  };
}

// =========================================================================
// 8. ДВУХОСНЫЙ ФЕРМЕРСКИЙ ПРИЦЕП ДЛЯ ТЮКОВ (12 СЛОТОВ)
// =========================================================================
export function buildTrailer280(matFactory, tex) {
  const mats = {
    deck: matFactory({ map: tex.deckPlanks, color: 0xffffff }),
    slat: matFactory({ map: tex.paintedSlats, color: 0xffffff }),
    galv: matFactory({ map: tex.galvSteel, color: 0xffffff }),
    bale: matFactory({ map: tex.baleGolden, color: 0xffffff }),
    accent: matFactory({ map: tex.accentYellow, color: 0xffffff }),
    tire: matFactory({ map: tex.tireRubber, color: 0xffffff }),
    castIron: matFactory({ map: tex.castIron, color: 0xffffff }),
    hazard: matFactory({ map: tex.hazardStripe, color: 0xffffff }),
    steel: matFactory({ map: tex.steelSheen, color: 0xffffff }),
    twine: matFactory({ map: tex.ropeTwine, color: 0xffffff }),
    tailRed: matFactory({ color: 0xe82828, emissive: 0xc41414, emissiveIntensity: 0.35 }),
    amberGlow: matFactory({ color: 0xff9c1a, emissive: 0xe67e00, emissiveIntensity: 0.35 }),
  };

  const root = new THREE.Group();

  // Стальные балки рамы и двухосная ходовая (4 колеса)
  for (const bx of [-0.68, 0.68]) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.16, 3.04), mats.galv);
    beam.position.set(bx, 0.58, 0);
    root.add(beam);
  }

  const wheels = [];
  for (const az of [-0.62, 0.32]) {
    const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.22, 8), mats.castIron);
    axle.rotation.z = Math.PI / 2;
    axle.position.set(0, 0.40, az);
    root.add(axle);
    for (const wx of [-1.14, 1.14]) {
      const wh = buildFarmWheel280(0.40, 0.26, 10, mats, mats.slat);
      wh.position.set(wx, 0.40, az);
      root.add(wh);
      wheels.push(wh);
    }
  }

  // Крылья над сдвоенными колёсами + брызговики
  for (const sx of [-1, 1]) {
    const fTop = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.07, 1.86), mats.galv);
    fTop.position.set(sx * 1.14, 0.88, -0.15);
    root.add(fTop);
    const flap = noOut(new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.22, 0.04), mats.hazard));
    flap.position.set(sx * 1.14, 0.48, -1.16);
    root.add(flap);
  }

  // A-образное дышло с проушиной и опорным колесом
  for (const sx of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.13, 1.38), mats.galv);
    arm.position.set(sx * 0.34, 0.56, 2.04);
    arm.rotation.y = -sx * 0.46;
    root.add(arm);
  }
  const hitchRing = noOut(new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.03, 6, 12), mats.steel));
  hitchRing.rotation.x = Math.PI / 2;
  hitchRing.position.set(0, 0.56, 2.74);
  root.add(hitchRing);
  const jackTube = noOut(new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.54, 6), mats.castIron));
  jackTube.position.set(-0.18, 0.56, 2.18);
  root.add(jackTube);

  // Дубовый настил кузова + открытые реечные борта + стойки
  const bed = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.16, 3.06), mats.deck);
  bed.position.set(0, 0.74, 0);
  root.add(bed);

  for (const sx of [-1, 1]) {
    for (const sz of [-1.46, -0.49, 0.49, 1.46]) {
      const stake = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.76, 0.08), mats.galv);
      stake.position.set(sx * 1.06, 1.14, sz);
      root.add(stake);
    }
    for (const ry of [0.94, 1.18, 1.42]) {
      const plank = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.16, 3.02), mats.slat);
      plank.position.set(sx * 1.03, ry, 0);
      root.add(plank);
    }
  }
  for (const ry of [0.94, 1.18, 1.42, 1.62]) {
    const fPlank = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.15, 0.065), mats.slat);
    fPlank.position.set(0, ry, 1.47);
    root.add(fPlank);
  }
  for (const ry of [0.94, 1.18, 1.42]) {
    const rPlank = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.16, 0.065), mats.slat);
    rPlank.position.set(0, ry, -1.48);
    root.add(rPlank);
  }

  // Задняя балка с фонарями и светоотражающим треугольником
  const lightBar = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.16, 0.10), mats.castIron);
  lightBar.position.set(0, 0.56, -1.54);
  root.add(lightBar);
  for (const sx of [-1, 1]) {
    const tr = noOut(new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.10, 0.04), mats.tailRed));
    tr.position.set(sx * 0.72, 0.56, -1.60);
    root.add(tr);
    const ta = noOut(new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.10, 0.04), mats.amberGlow));
    ta.position.set(sx * 0.88, 0.56, -1.60);
    root.add(ta);
  }
  const smv = noOut(new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.04, 3), mats.tailRed));
  smv.rotation.x = Math.PI / 2;
  smv.position.set(0, 1.18, -1.54);
  root.add(smv);

  // 16 детализированных золотых тюков (2x3 нижний, 2x3 средний + 2x2 верхний ярус от бонуса Рюкзака)
  const baleMeshes = [];
  const baleGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.72, 12);
  baleGeo.rotateZ(Math.PI / 2);
  const bandGeo = new THREE.TorusGeometry(0.328, 0.024, 5, 14);
  bandGeo.rotateY(Math.PI / 2);
  for (let i = 0; i < 16; i++) {
    const bg = new THREE.Group();
    if (i < 12) {
      const layer = Math.floor(i / 6);
      const idx = i % 6;
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      bg.position.set(col === 0 ? -0.46 : 0.46, 1.14 + layer * 0.58, -0.90 + row * 0.90);
    } else {
      const topIdx = i - 12;
      const col = topIdx % 2;
      const row = Math.floor(topIdx / 2);
      bg.position.set(col === 0 ? -0.38 : 0.38, 1.14 + 2 * 0.58, -0.45 + row * 0.90);
    }
    bg.add(new THREE.Mesh(baleGeo, mats.bale));
    for (const bx of [-0.19, 0.19]) {
      const bnd = noOut(new THREE.Mesh(bandGeo, mats.twine));
      bnd.position.x = bx;
      bg.add(bnd);
    }
    bg.visible = false;
    root.add(bg);
    baleMeshes.push(bg);
  }

  return { group: root, wheels, baleMeshes };
}

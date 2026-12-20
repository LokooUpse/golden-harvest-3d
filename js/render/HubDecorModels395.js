// Высокодетализированные мультяшные 3D-модели и процедурные текстуры декора хаба (v3.9.5):
// 1. flower_beds — дубовые кадки с дощатой текстурой, коваными обручами, прожилками на листьях/лепестках,
//    фактурными семечками подсолнухов, чашевидными тюльпанами и ромашками.
// 2. fair_flags — (следующая итерация)
// 3. evening_garlands — (следующая итерация)

import * as THREE from 'three';

function makeCanvas(w, h) {
  if (typeof document !== 'undefined' && document.createElement) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }
  return null;
}

function toCanvasTex(canvas, repeatX = 1, repeatY = 1) {
  if (!canvas) return null;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Генерирует детализированные мультяшные текстуры для декора хаба
 * (дубовые клёпки кадки, кованое железо, семечки подсолнуха, прожилки лепестков и листьев, почва).
 */
export function createHubDecorTextures395() {
  const out = {};

  // 1. Дубовые клёпки бочки-кадки (512×512)
  const woodC = makeCanvas(512, 512);
  if (woodC) {
    const ctx = woodC.getContext('2d');
    const staves = 12;
    const sw = 512 / staves;
    const baseTones = ['#b67238', '#a8652e', '#be7b40', '#9f5d29', '#b26d35', '#aa6730'];
    for (let i = 0; i < staves; i++) {
      const x0 = i * sw;
      const g = ctx.createLinearGradient(x0, 0, x0 + sw, 0);
      g.addColorStop(0.0, '#6e3d19');
      g.addColorStop(0.12, baseTones[i % baseTones.length]);
      g.addColorStop(0.55, '#c88446');
      g.addColorStop(0.88, baseTones[(i + 2) % baseTones.length]);
      g.addColorStop(1.0, '#5a3012');
      ctx.fillStyle = g;
      ctx.fillRect(x0, 0, sw + 0.5, 512);

      // Волокна древесины вдоль клёпки
      ctx.strokeStyle = 'rgba(72, 36, 12, 0.24)';
      ctx.lineWidth = 2;
      for (let k = 0; k < 5; k++) {
        const gx = x0 + 6 + k * ((sw - 12) / 4);
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        for (let y = 0; y <= 512; y += 32) {
          const wave = Math.sin(y * 0.025 + i * 1.7 + k) * 2.4;
          ctx.lineTo(gx + wave, y);
        }
        ctx.stroke();
      }

      // Небольшой сучок на каждой 3-й доске
      if (i % 3 === 1) {
        const ky = 110 + ((i * 97) % 280);
        const kx = x0 + sw * 0.52;
        ctx.fillStyle = '#5e3112';
        ctx.beginPath();
        ctx.ellipse(kx, ky, 5, 11, 0.1, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(56, 28, 10, 0.45)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(kx, ky, 9, 18, 0.1, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Чёткий тёмный стык между клёпками
      ctx.fillStyle = '#3b1e0a';
      ctx.fillRect(x0, 0, 2.5, 512);
    }
    // Лёгкое затемнение у дна и мягкий тёплый свет сверху
    const vGrad = ctx.createLinearGradient(0, 0, 0, 512);
    vGrad.addColorStop(0, 'rgba(255, 232, 188, 0.12)');
    vGrad.addColorStop(0.5, 'rgba(0,0,0,0)');
    vGrad.addColorStop(1, 'rgba(38, 18, 6, 0.28)');
    ctx.fillStyle = vGrad;
    ctx.fillRect(0, 0, 512, 512);
    out.barrelWood = toCanvasTex(woodC, 1, 1);
  }

  // 2. Кованое железо с лёгкой чеканкой (256×256)
  const ironC = makeCanvas(256, 256);
  if (ironC) {
    const ctx = ironC.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, '#4a5260');
    g.addColorStop(0.35, '#2f3540');
    g.addColorStop(0.7, '#3d4452');
    g.addColorStop(1, '#232830');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 90; i++) {
      const x = (i * 73) % 256;
      const y = (i * 137) % 256;
      const r = 4 + (i % 7);
      ctx.fillStyle = i % 2 === 0 ? 'rgba(130, 145, 168, 0.16)' : 'rgba(15, 18, 24, 0.22)';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    out.iron = toCanvasTex(ironC, 2, 1);
  }

  // 3. Серединка подсолнуха со спиралью семечек и пыльцой (256×256)
  const seedC = makeCanvas(256, 256);
  if (seedC) {
    const ctx = seedC.getContext('2d');
    const rg = ctx.createRadialGradient(128, 128, 12, 128, 128, 128);
    rg.addColorStop(0.0, '#2e1608');
    rg.addColorStop(0.55, '#4c260e');
    rg.addColorStop(0.82, '#733d14');
    rg.addColorStop(0.95, '#b8761c');
    rg.addColorStop(1.0, '#46220a');
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, 256, 256);

    // Спираль Фибоначчи (семечки подсолнуха)
    const goldenAngle = 2.39996323;
    for (let i = 1; i <= 150; i++) {
      const r = Math.sqrt(i / 150) * 116;
      const a = i * goldenAngle;
      const x = 128 + Math.cos(a) * r;
      const y = 128 + Math.sin(a) * r;
      const sr = 3.2 + (r / 116) * 2.4;
      ctx.fillStyle = r > 86 ? '#d99a26' : (i % 3 === 0 ? '#6e3c18' : '#261206');
      ctx.beginPath();
      ctx.arc(x, y, sr, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 224, 150, 0.35)';
      ctx.beginPath();
      ctx.arc(x - sr * 0.28, y - sr * 0.28, sr * 0.35, 0, Math.PI * 2);
      ctx.fill();
    }
    out.sunflowerCenter = toCanvasTex(seedC, 1, 1);
  }

  // 4. Лепесток с мягким градиентом и тонкими прожилками (белый базовый — красится через material.color)
  const petC = makeCanvas(256, 256);
  if (petC) {
    const ctx = petC.getContext('2d');
    // v=0 основание (чуть глубже/теплее), v=1 кончик (светлее)
    const g = ctx.createLinearGradient(0, 256, 0, 0);
    g.addColorStop(0.0, '#b8a088');
    g.addColorStop(0.28, '#e6ded2');
    g.addColorStop(0.75, '#ffffff');
    g.addColorStop(1.0, '#fffdf5');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);

    // Прожилки вдоль лепестка
    ctx.strokeStyle = 'rgba(120, 88, 52, 0.26)';
    ctx.lineWidth = 3;
    for (let k = -3; k <= 3; k++) {
      ctx.beginPath();
      ctx.moveTo(128 + k * 8, 256);
      ctx.quadraticCurveTo(128 + k * 28, 128, 128 + k * 14, 12);
      ctx.stroke();
    }
    // Мягкий блик по центру
    const hg = ctx.createRadialGradient(128, 92, 8, 128, 92, 95);
    hg.addColorStop(0, 'rgba(255,255,255,0.42)');
    hg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = hg;
    ctx.fillRect(0, 0, 256, 256);
    out.petal = toCanvasTex(petC, 1, 1);
  }

  // 5. Сочный лист с центральной жилкой и боковыми прожилками (256×256)
  const leafC = makeCanvas(256, 256);
  if (leafC) {
    const ctx = leafC.getContext('2d');
    const g = ctx.createLinearGradient(0, 256, 0, 0);
    g.addColorStop(0.0, '#226628');
    g.addColorStop(0.45, '#3b963a');
    g.addColorStop(1.0, '#62be4d');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);

    // Центральная жилка
    ctx.strokeStyle = '#8be068';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(128, 256);
    ctx.lineTo(128, 18);
    ctx.stroke();

    // Боковые прожилки ёлочкой
    ctx.strokeStyle = 'rgba(156, 238, 112, 0.55)';
    ctx.lineWidth = 3.5;
    for (let i = 0; i < 6; i++) {
      const y = 220 - i * 34;
      ctx.beginPath();
      ctx.moveTo(128, y);
      ctx.quadraticCurveTo(84, y - 10, 32, y - 34);
      ctx.moveTo(128, y);
      ctx.quadraticCurveTo(172, y - 10, 224, y - 34);
      ctx.stroke();
    }
    // Тёмная окантовка по краям листа
    ctx.strokeStyle = 'rgba(20, 62, 22, 0.35)';
    ctx.lineWidth = 10;
    ctx.strokeRect(0, 0, 256, 256);
    out.leaf = toCanvasTex(leafC, 1, 1);
  }

  // 6. Плодородная рыхлая почва с камешками (256×256)
  const soilC = makeCanvas(256, 256);
  if (soilC) {
    const ctx = soilC.getContext('2d');
    ctx.fillStyle = '#4e3019';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 240; i++) {
      const x = (i * 89 + 17) % 256;
      const y = (i * 151 + 43) % 256;
      const r = 2 + (i % 6);
      ctx.fillStyle = i % 5 === 0 ? '#6e4928' : (i % 3 === 0 ? '#361e0e' : '#5b391e');
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    out.soil = toCanvasTex(soilC, 2, 2);
  }

  // 7. Пятнистая садовая листва/мох для кустиков у основания (без полосок, как у одиночного листа)
  const mossC = makeCanvas(256, 256);
  if (mossC) {
    const ctx = mossC.getContext('2d');
    ctx.fillStyle = '#2c7630';
    ctx.fillRect(0, 0, 256, 256);
    const cols = ['#1f5e24', '#388e36', '#4da842', '#266c2a', '#61bd4c'];
    for (let i = 0; i < 160; i++) {
      const x = (i * 97 + 23) % 256;
      const y = (i * 163 + 41) % 256;
      const rx = 10 + (i % 12);
      const ry = 7 + ((i * 3) % 9);
      ctx.fillStyle = cols[i % cols.length];
      ctx.beginPath();
      ctx.ellipse(x, y, rx, ry, (i * 0.7) % Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }
    out.mossFoliage = toCanvasTex(mossC, 2, 2);
  }

  // 8. Текстура столба (тёплое резное дерево с годовыми кольцами и пазами)
  const poleC = makeCanvas(256, 512);
  if (poleC) {
    const ctx = poleC.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, 256, 0);
    g.addColorStop(0.0, '#6b3c1b');
    g.addColorStop(0.25, '#8f5529');
    g.addColorStop(0.55, '#a46434');
    g.addColorStop(0.85, '#864e24');
    g.addColorStop(1.0, '#5e3315');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 512);
    ctx.strokeStyle = 'rgba(54, 26, 8, 0.32)';
    ctx.lineWidth = 2.5;
    for (let x = 14; x < 256; x += 22) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      for (let y = 0; y <= 512; y += 32) {
        ctx.lineTo(x + Math.sin(y * 0.02 + x) * 3.5, y);
      }
      ctx.stroke();
    }
    // Декоративные резные кольца-пояски
    for (const ry of [90, 410]) {
      ctx.fillStyle = 'rgba(42, 20, 8, 0.45)';
      ctx.fillRect(0, ry, 256, 8);
      ctx.fillStyle = 'rgba(235, 185, 110, 0.25)';
      ctx.fillRect(0, ry + 8, 256, 5);
    }
    out.poleWood = toCanvasTex(poleC, 1, 2);
  }

  // 9. Плетёный пеньковый канат (256x128)
  const ropeC = makeCanvas(256, 128);
  if (ropeC) {
    const ctx = ropeC.getContext('2d');
    ctx.fillStyle = '#9c7544';
    ctx.fillRect(0, 0, 256, 128);
    for (let x = -128; x < 384; x += 20) {
      ctx.strokeStyle = '#684822';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + 64, 128);
      ctx.stroke();
      ctx.strokeStyle = '#cca268';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x + 7, 0);
      ctx.lineTo(x + 71, 128);
      ctx.stroke();
    }
    out.rope = toCanvasTex(ropeC, 10, 1);
  }

  // 10. Тканевый ярмарочный флажок (льняное плетение + кремовая строчка + золотой ромб)
  const flagC = makeCanvas(256, 256);
  if (flagC) {
    const ctx = flagC.getContext('2d');
    // v=1 верхний край (у каната), v=0 нижний кончик
    const g = ctx.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0.0, '#d8d2c6');
    g.addColorStop(0.18, '#ffffff');
    g.addColorStop(0.75, '#f2ece2');
    g.addColorStop(1.0, '#cec5b6');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);

    // Тонкое плетение ткани
    ctx.strokeStyle = 'rgba(80, 60, 40, 0.11)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 256; i += 10) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 256); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(256, i); ctx.stroke();
    }
    // Верхняя тканевая кулиска (подгиб вокруг каната)
    ctx.fillStyle = 'rgba(55, 38, 22, 0.22)';
    ctx.fillRect(0, 0, 256, 28);
    // Кремовый декоративный пунктир-строчка вдоль боков
    ctx.strokeStyle = 'rgba(255, 250, 232, 0.78)';
    ctx.lineWidth = 5;
    ctx.setLineDash([12, 8]);
    ctx.beginPath();
    ctx.moveTo(22, 24); ctx.lineTo(128, 236); ctx.lineTo(234, 24);
    ctx.stroke();
    ctx.setLineDash([]);
    // Светлый ярмарочный ромб-орнамент по центру
    ctx.fillStyle = 'rgba(255, 248, 220, 0.45)';
    ctx.beginPath();
    ctx.moveTo(128, 56); ctx.lineTo(162, 102); ctx.lineTo(128, 148); ctx.lineTo(94, 102);
    ctx.closePath();
    ctx.fill();
    out.flagFabric = toCanvasTex(flagC, 1, 1);
  }

  // 11. Тёплое стекло лампы Эдисона с нитью накаливания и мягким бликом (256x256)
  const bulbC = makeCanvas(256, 256);
  if (bulbC) {
    const ctx = bulbC.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0.0, '#ffca52');
    g.addColorStop(0.35, '#fff0a8');
    g.addColorStop(0.68, '#fff7cc');
    g.addColorStop(1.0, '#ffba38');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);

    // Декоративная светящаяся нить накаливания внутри колбы
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(92, 22);
    ctx.lineTo(106, 148);
    ctx.quadraticCurveTo(128, 178, 150, 148);
    ctx.lineTo(164, 22);
    ctx.stroke();

    // Мягкий вертикальный стеклянный блик
    const hg = ctx.createLinearGradient(50, 0, 96, 0);
    hg.addColorStop(0, 'rgba(255,255,255,0)');
    hg.addColorStop(0.5, 'rgba(255,255,255,0.55)');
    hg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = hg;
    ctx.fillRect(50, 35, 46, 175);
    out.edisonGlass = toCanvasTex(bulbC, 1, 1);
  }

  return out;
}

/**
 * Создаёт округлый, плавно изогнутый мультяшный лепесток или лист с чистой UV-развёрткой (v=0 основание -> v=1 кончик).
 */
function createRoundedPetalGeo(length = 0.22, width = 0.11, arch = 0.04, droop = 0.01) {
  const geo = new THREE.BufferGeometry();
  const hw = width * 0.5;
  const positions = new Float32Array([
    -hw * 0.34, 0, 0,
    hw * 0.34, 0, 0,
    -hw * 0.92, arch * 0.72, length * 0.34,
    0, arch * 0.92, length * 0.36,
    hw * 0.92, arch * 0.72, length * 0.34,
    -hw * 0.80, arch * 0.95 - droop * 0.3, length * 0.72,
    0, arch * 1.12 - droop * 0.25, length * 0.76,
    hw * 0.80, arch * 0.95 - droop * 0.3, length * 0.72,
    0, arch * 0.55 - droop, length
  ]);
  const uvs = new Float32Array([
    0.33, 0.0,
    0.67, 0.0,
    0.04, 0.34,
    0.50, 0.36,
    0.96, 0.34,
    0.10, 0.72,
    0.50, 0.76,
    0.90, 0.72,
    0.50, 1.0
  ]);
  const indices = [
    0, 2, 3,  0, 3, 1,  1, 3, 4,
    2, 5, 6,  2, 6, 3,  3, 6, 7,  3, 7, 4,
    5, 8, 6,  6, 8, 7
  ];
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Изогнутый стебель из 2 сегментов + пара листьев.
 */
function addCurvedStemWithLeaves(g, { height, leanX, leanZ, baseR = 0.036, topR = 0.022, faceAngle = 0, stemMat, leafMat }) {
  const midX = leanX * 0.42;
  const midZ = leanZ * 0.42;
  const midY = height * 0.52;
  const seg1Len = Math.hypot(midX, midY, midZ);
  const seg1 = new THREE.Mesh(new THREE.CylinderGeometry(baseR * 0.78, baseR, seg1Len, 7), stemMat);
  seg1.position.set(midX * 0.5, midY * 0.5, midZ * 0.5);
  seg1.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(midX, midY, midZ).normalize());
  g.add(seg1);

  const dx2 = leanX - midX;
  const dy2 = height - midY;
  const dz2 = leanZ - midZ;
  const seg2Len = Math.hypot(dx2, dy2, dz2);
  const seg2 = new THREE.Mesh(new THREE.CylinderGeometry(topR, baseR * 0.78, seg2Len, 7), stemMat);
  seg2.position.set(midX + dx2 * 0.5, midY + dy2 * 0.5, midZ + dz2 * 0.5);
  seg2.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(dx2, dy2, dz2).normalize());
  g.add(seg2);

  const stemLeafGeo = createRoundedPetalGeo(0.24, 0.13, 0.055, 0.03);
  for (let l = 0; l < 2; l++) {
    const lf = new THREE.Mesh(stemLeafGeo, leafMat);
    const t = l === 0 ? 0.36 : 0.62;
    lf.position.set(leanX * t, height * t, leanZ * t);
    lf.rotation.set(-0.24, faceAngle + (l === 0 ? 1.45 : -1.45), 0);
    g.add(lf);
  }
}

/**
 * Подсолнух или ромашка с плотным 2-слойным венчиком, текстурированной серединкой и чашелистиком.
 */
function buildDetailedFlower({
  height = 0.82,
  leanX = 0.08,
  leanZ = 0.05,
  petalCount = 14,
  petalLen = 0.175,
  petalWidth = 0.088,
  centerRadius = 0.115,
  tiltUp = 0.36,
  faceAngle = 0,
  stemMat,
  leafMat,
  petalMat,
  petalAltMat = null,
  centerMat
}) {
  const g = new THREE.Group();
  addCurvedStemWithLeaves(g, { height, leanX, leanZ, faceAngle, stemMat, leafMat });

  const head = new THREE.Group();
  head.position.set(leanX, height, leanZ);
  head.rotation.set(0, faceAngle, 0);

  const headTilt = new THREE.Group();
  headTilt.rotation.x = -tiltUp;
  head.add(headTilt);

  // Зелёный чашелистик сзади
  const calyx = new THREE.Mesh(new THREE.ConeGeometry(centerRadius * 1.15, centerRadius * 0.78, 9), stemMat);
  calyx.rotation.x = -Math.PI * 0.5;
  calyx.position.z = -centerRadius * 0.32;
  headTilt.add(calyx);

  // 2-слойный венчик округлых лепестков с прожилками
  const pGeo = createRoundedPetalGeo(petalLen, petalWidth, petalLen * 0.14, petalLen * 0.06);
  for (let i = 0; i < petalCount; i++) {
    const ang = (i / petalCount) * Math.PI * 2;
    const isBack = i % 2 === 1;
    const pWrap = new THREE.Group();
    pWrap.rotation.z = ang;
    const pMesh = new THREE.Mesh(pGeo, (petalAltMat && isBack) ? petalAltMat : petalMat);
    pMesh.rotation.set(-Math.PI * 0.5 + (isBack ? 0.06 : 0.14), 0, 0);
    pMesh.position.set(0, centerRadius * 0.70, isBack ? -0.012 : 0.008);
    pWrap.add(pMesh);
    headTilt.add(pWrap);
  }

  // Текстурированная выпуклая серединка (с плоской фронтальной UV-проекцией для спирали семечек)
  const centerGeo = new THREE.SphereGeometry(centerRadius, 12, 8);
  const posAttr = centerGeo.getAttribute('position');
  const uvAttr = centerGeo.getAttribute('uv');
  for (let i = 0; i < posAttr.count; i++) {
    const ux = posAttr.getX(i) / (centerRadius * 2) + 0.5;
    const uy = posAttr.getY(i) / (centerRadius * 2) + 0.5;
    uvAttr.setXY(i, ux, uy);
  }
  uvAttr.needsUpdate = true;

  const center = new THREE.Mesh(centerGeo, centerMat);
  center.scale.set(1.0, 1.0, 0.44);
  center.position.z = 0.014;
  headTilt.add(center);

  g.add(head);
  return g;
}

/**
 * Объёмный чашевидный 3D-тюльпан (6 широких вогнутых лепестков бутоном — смотрится красиво со всех 360°!).
 */
function buildCartoonTulip({
  height = 0.42,
  leanX = -0.07,
  leanZ = 0.08,
  budScale = 1.0,
  faceAngle = 0,
  stemMat,
  leafMat,
  petalMat,
  petalInnerMat,
  stamenMat
}) {
  const g = new THREE.Group();
  addCurvedStemWithLeaves(g, { height, leanX, leanZ, baseR: 0.028, topR: 0.019, faceAngle, stemMat, leafMat });

  const bud = new THREE.Group();
  bud.position.set(leanX, height, leanZ);
  // Лёгкий естественный наклон бутона по направлению стебля
  bud.rotation.set(leanZ * 1.1, faceAngle, -leanX * 1.1);
  bud.scale.setScalar(budScale);

  // Зелёная чашечка у основания бутона
  const cupBase = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), stemMat);
  cupBase.scale.set(1.0, 0.72, 1.0);
  bud.add(cupBase);

  // Внутренний ряд из 3 лепестков (собранных плотнее)
  const innerGeo = createRoundedPetalGeo(0.19, 0.135, 0.055, -0.025);
  for (let i = 0; i < 3; i++) {
    const ang = (i / 3) * Math.PI * 2;
    const wrap = new THREE.Group();
    wrap.rotation.y = ang;
    const pm = new THREE.Mesh(innerGeo, petalInnerMat || petalMat);
    // Лепесток загибается вверх, образуя чашу тюльпана
    pm.rotation.x = -Math.PI * 0.42;
    pm.position.set(0, 0.015, 0.042);
    wrap.add(pm);
    bud.add(wrap);
  }

  // Внешний ряд из 3 чуть более раскрытых лепестков (со сдвигом на 60°)
  const outerGeo = createRoundedPetalGeo(0.21, 0.145, 0.062, -0.012);
  for (let i = 0; i < 3; i++) {
    const ang = (i / 3) * Math.PI * 2 + Math.PI / 3;
    const wrap = new THREE.Group();
    wrap.rotation.y = ang;
    const pm = new THREE.Mesh(outerGeo, petalMat);
    pm.rotation.x = -Math.PI * 0.36;
    pm.position.set(0, 0.01, 0.054);
    wrap.add(pm);
    bud.add(wrap);
  }

  // Золотистая сердцевина внутри чаши тюльпана
  const stamen = new THREE.Mesh(new THREE.SphereGeometry(0.036, 7, 6), stamenMat);
  stamen.position.y = 0.085;
  bud.add(stamen);

  g.add(bud);
  return g;
}

/**
 * Модель 1: «Цветущие клумбы» (flower_beds) — дубовая кадка с дощатой текстурой,
 * коваными обручами, пышной листвой с прожилками, подсолнухами, тюльпанами и ромашкой.
 */
export function buildFlowerBedPlanter395(makeMat, textures, variantSeed = 0) {
  const planter = new THREE.Group();
  const dTex = textures?.hubDecor395 || createHubDecorTextures395();

  const woodMat = makeMat({ map: dTex.barrelWood || textures?.wood || null, color: 0xffffff });
  const rimWoodMat = makeMat({ map: dTex.barrelWood || textures?.wood || null, color: 0xd9a777 });
  const ironMat = makeMat({ map: dTex.iron || null, color: dTex.iron ? 0xffffff : 0x343a44 });
  const rivetMat = makeMat({ map: dTex.iron || null, color: 0x8a95a6 });
  const soilMat = makeMat({ map: dTex.soil || null, color: dTex.soil ? 0xffffff : 0x4b2e19 });
  const bushDarkMat = makeMat({ map: dTex.mossFoliage || null, color: 0xdff5d8 });
  const bushMidMat = makeMat({ map: dTex.mossFoliage || null, color: 0xffffff });
  const stemMat = makeMat({ color: 0x348436 });
  const leafDarkMat = makeMat({ map: dTex.leaf || null, color: 0xd8f5d0, side: THREE.DoubleSide });
  const leafLightMat = makeMat({ map: dTex.leaf || null, color: 0xffffff, side: THREE.DoubleSide });

  const sunPetalMat = makeMat({ map: dTex.petal || null, color: 0xffd22e, side: THREE.DoubleSide });
  const sunPetalAltMat = makeMat({ map: dTex.petal || null, color: 0xf4a414, side: THREE.DoubleSide });
  const sunCenterMat = makeMat({ map: dTex.sunflowerCenter || null, color: dTex.sunflowerCenter ? 0xffffff : 0x46240e });

  const tulipPinkMat = makeMat({ map: dTex.petal || null, color: 0xff6289, side: THREE.DoubleSide });
  const tulipPinkInnerMat = makeMat({ map: dTex.petal || null, color: 0xff89a8, side: THREE.DoubleSide });
  const tulipCoralMat = makeMat({ map: dTex.petal || null, color: 0xff7b47, side: THREE.DoubleSide });
  const tulipCoralInnerMat = makeMat({ map: dTex.petal || null, color: 0xffa06b, side: THREE.DoubleSide });
  const daisyBlueMat = makeMat({ map: dTex.petal || null, color: 0x5ca8ff, side: THREE.DoubleSide });
  const daisyBlueAltMat = makeMat({ map: dTex.petal || null, color: 0x3f89eb, side: THREE.DoubleSide });
  const daisyCenterMat = makeMat({ map: dTex.petal || null, color: 0xffd447 });

  // 1. Дубовая кадка с пузатым профилем и толстым верхним ободом
  const barrelPts = [
    new THREE.Vector2(0.00, 0.02),
    new THREE.Vector2(0.56, 0.02),
    new THREE.Vector2(0.60, 0.05),
    new THREE.Vector2(0.68, 0.24),
    new THREE.Vector2(0.74, 0.44),
    new THREE.Vector2(0.76, 0.56),
    new THREE.Vector2(0.80, 0.58),
    new THREE.Vector2(0.80, 0.65),
    new THREE.Vector2(0.71, 0.65),
    new THREE.Vector2(0.69, 0.55)
  ];
  const barrel = new THREE.Mesh(new THREE.LatheGeometry(barrelPts, 14), woodMat);
  planter.add(barrel);

  const baseRing = new THREE.Mesh(new THREE.CylinderGeometry(0.60, 0.62, 0.05, 14), rimWoodMat);
  baseRing.position.y = 0.025;
  planter.add(baseRing);

  const rimCap = new THREE.Mesh(new THREE.TorusGeometry(0.755, 0.042, 6, 14), rimWoodMat);
  rimCap.rotation.x = Math.PI * 0.5;
  rimCap.position.y = 0.63;
  planter.add(rimCap);

  // 2. Два кованых железных обруча с заклёпками
  const hoopSpecs = [
    { y: 0.17, r: 0.665, h: 0.055 },
    { y: 0.48, r: 0.752, h: 0.060 }
  ];
  const rivetGeo = new THREE.SphereGeometry(0.024, 6, 5);
  for (const hs of hoopSpecs) {
    const hoopSolid = new THREE.Mesh(new THREE.TorusGeometry(hs.r, hs.h * 0.44, 6, 14), ironMat);
    hoopSolid.rotation.x = Math.PI * 0.5;
    hoopSolid.position.y = hs.y;
    planter.add(hoopSolid);

    for (let r = 0; r < 6; r++) {
      const a = (r / 6) * Math.PI * 2 + 0.25;
      const rv = new THREE.Mesh(rivetGeo, rivetMat);
      rv.position.set(Math.cos(a) * (hs.r + 0.022), hs.y, Math.sin(a) * (hs.r + 0.022));
      planter.add(rv);
    }
  }

  // 3. Холмик фактурной почвы
  const soil = new THREE.Mesh(new THREE.SphereGeometry(0.69, 12, 6, 0, Math.PI * 2, 0, Math.PI * 0.42), soilMat);
  soil.scale.set(1.0, 0.26, 1.0);
  soil.position.y = 0.50;
  planter.add(soil);

  // 4. Пышная зелёная подушка-кустик у основания
  const bushSpecs = [
    { x: 0.0, y: 0.65, z: 0.0, r: 0.30, sy: 0.62, m: bushDarkMat },
    { x: -0.32, y: 0.63, z: 0.18, r: 0.24, sy: 0.68, m: bushMidMat },
    { x: 0.30, y: 0.64, z: 0.22, r: 0.23, sy: 0.65, m: bushDarkMat },
    { x: 0.28, y: 0.63, z: -0.24, r: 0.25, sy: 0.64, m: bushMidMat },
    { x: -0.26, y: 0.64, z: -0.25, r: 0.24, sy: 0.66, m: bushMidMat }
  ];
  for (const bs of bushSpecs) {
    const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(bs.r, 1), bs.m);
    puff.scale.set(1.08, bs.sy, 1.05);
    puff.position.set(bs.x, bs.y, bs.z);
    planter.add(puff);
  }

  // 5. Веер из 8 листьев с прожилками поверх края кадки
  const rimLeafGeo = createRoundedPetalGeo(0.46, 0.22, 0.14, 0.08);
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2 + variantSeed * 0.4;
    const lf = new THREE.Mesh(rimLeafGeo, i % 2 === 0 ? leafDarkMat : leafLightMat);
    const rad = 0.40;
    lf.position.set(Math.cos(ang) * rad, 0.67, Math.sin(ang) * rad);
    lf.rotation.set(-0.20, ang, 0);
    planter.add(lf);
  }

  // 6. Два крупных подсолнуха с текстурированными семечками и прожилками лепестков
  const sun1 = buildDetailedFlower({
    height: 0.74,
    leanX: -0.07,
    leanZ: 0.06,
    petalCount: 14,
    petalLen: 0.175,
    petalWidth: 0.088,
    centerRadius: 0.118,
    tiltUp: 0.34,
    faceAngle: 0.45 + variantSeed * 0.6,
    stemMat,
    leafMat: leafLightMat,
    petalMat: sunPetalMat,
    petalAltMat: sunPetalAltMat,
    centerMat: sunCenterMat
  });
  sun1.position.set(-0.08, 0.58, -0.04);
  planter.add(sun1);

  const sun2 = buildDetailedFlower({
    height: 0.56,
    leanX: 0.12,
    leanZ: 0.04,
    petalCount: 12,
    petalLen: 0.155,
    petalWidth: 0.078,
    centerRadius: 0.100,
    tiltUp: 0.38,
    faceAngle: 1.05 + variantSeed * 0.6,
    stemMat,
    leafMat: leafDarkMat,
    petalMat: sunPetalMat,
    petalAltMat: sunPetalAltMat,
    centerMat: sunCenterMat
  });
  sun2.position.set(0.14, 0.58, -0.08);
  planter.add(sun2);

  // 7. Вместо плоского розового цветка — два объёмных чашевидных 3D-тюльпана + пышная голубая ромашка!
  const tulip1 = buildCartoonTulip({
    height: 0.36,
    leanX: -0.08,
    leanZ: 0.08,
    budScale: 1.08,
    faceAngle: 0.4,
    stemMat,
    leafMat: leafLightMat,
    petalMat: tulipPinkMat,
    petalInnerMat: tulipPinkInnerMat,
    stamenMat: daisyCenterMat
  });
  tulip1.position.set(-0.26, 0.58, 0.22);
  planter.add(tulip1);

  const tulip2 = buildCartoonTulip({
    height: 0.40,
    leanX: -0.04,
    leanZ: -0.08,
    budScale: 1.02,
    faceAngle: 2.1,
    stemMat,
    leafMat: leafDarkMat,
    petalMat: variantSeed % 2 === 0 ? tulipCoralMat : tulipPinkMat,
    petalInnerMat: variantSeed % 2 === 0 ? tulipCoralInnerMat : tulipPinkInnerMat,
    stamenMat: daisyCenterMat
  });
  tulip2.position.set(-0.08, 0.58, -0.28);
  planter.add(tulip2);

  const blueDaisy = buildDetailedFlower({
    height: 0.36,
    leanX: 0.10,
    leanZ: 0.10,
    petalCount: 10,
    petalLen: 0.125,
    petalWidth: 0.072,
    centerRadius: 0.062,
    tiltUp: 0.48,
    faceAngle: 0.72,
    stemMat,
    leafMat: leafLightMat,
    petalMat: daisyBlueMat,
    petalAltMat: daisyBlueAltMat,
    centerMat: daisyCenterMat
  });
  blueDaisy.position.set(0.24, 0.58, 0.22);
  planter.add(blueDaisy);

  planter.rotation.y = variantSeed * 1.15;
  return planter;
}


/**
 * Создаёт объёмный слегка развевающийся тканевый флажок (обычный треугольный или ласточкин хвост)
 * с чистой UV-развёрткой (v=1 у каната сверху -> v=0 кончик снизу).
 * Локально: X = вдоль каната [-w/2..+w/2], Y = вниз [0..-h], Z = мягкая волна на ветру.
 */
function createPennantFlagGeo(width = 0.48, height = 0.64, swallowtail = false, waveSign = 1) {
  const hw = width * 0.5;
  const w1 = 0.035 * waveSign;
  const w2 = -0.045 * waveSign;
  const geo = new THREE.BufferGeometry();

  if (!swallowtail) {
    // 3 ряда по высоте для мягкого изгиба ткани на ветру
    const positions = new Float32Array([
      // Верхний край на канате (y = 0)
      -hw, 0.0, 0.0,
      0.0, 0.0, 0.0,
      hw, 0.0, 0.0,
      // Середина (y = -0.45h)
      -hw * 0.56, -height * 0.45, w1,
      0.0, -height * 0.45, w1 * 1.15,
      hw * 0.56, -height * 0.45, w1,
      // Нижний кончик (y = -h)
      0.0, -height, w2
    ]);
    const uvs = new Float32Array([
      0.0, 1.0,  0.5, 1.0,  1.0, 1.0,
      0.22, 0.55, 0.5, 0.55, 0.78, 0.55,
      0.5, 0.0
    ]);
    const indices = [
      0, 3, 4,  0, 4, 1,  1, 4, 5,  1, 5, 2,
      3, 6, 4,  4, 6, 5
    ];
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    geo.setIndex(indices);
  } else {
    // Ярмарочный вымпел «ласточкин хвост» с вырезом снизу
    const positions = new Float32Array([
      -hw, 0.0, 0.0,
      0.0, 0.0, 0.0,
      hw, 0.0, 0.0,
      -hw * 0.78, -height * 0.50, w1,
      0.0, -height * 0.50, w1 * 1.1,
      hw * 0.78, -height * 0.50, w1,
      -hw * 0.62, -height, w2,
      0.0, -height * 0.74, w2 * 0.5,
      hw * 0.62, -height, w2
    ]);
    const uvs = new Float32Array([
      0.0, 1.0,  0.5, 1.0,  1.0, 1.0,
      0.11, 0.50, 0.5, 0.50, 0.89, 0.50,
      0.18, 0.0,  0.5, 0.26, 0.82, 0.0
    ]);
    const indices = [
      0, 3, 4,  0, 4, 1,  1, 4, 5,  1, 5, 2,
      3, 6, 7,  3, 7, 4,  4, 7, 8,  4, 8, 5
    ];
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    geo.setIndex(indices);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Резной ярмарочный столб с каменным цоколем, кованым хомутом,
 * проушинами для каната и деревянным навершием с латунным шаром.
 */
export function buildFestivalPole395(mats, poleHeight = 5.2) {
  const g = new THREE.Group();

  // 1. Восьмигранный каменный цоколь в основании столба
  const plinthPts = [
    new THREE.Vector2(0.00, 0.00),
    new THREE.Vector2(0.32, 0.00),
    new THREE.Vector2(0.30, 0.14),
    new THREE.Vector2(0.24, 0.22),
    new THREE.Vector2(0.22, 0.36),
    new THREE.Vector2(0.16, 0.42)
  ];
  const plinth = new THREE.Mesh(new THREE.LatheGeometry(plinthPts, 8), mats.stone);
  g.add(plinth);

  // Нижний железный хомут с 4 болтами
  const lowCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.175, 0.185, 0.14, 8), mats.iron);
  lowCollar.position.y = 0.46;
  g.add(lowCollar);

  // 2. Основной резной деревянный столб (слегка сужается кверху)
  const shaftH = poleHeight - 0.38;
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.155, shaftH, 10), mats.poleWood);
  shaft.position.y = 0.38 + shaftH * 0.5;
  g.add(shaft);

  // Декоративное кольцо в средней части
  const midBand = new THREE.Mesh(new THREE.TorusGeometry(0.142, 0.024, 6, 10), mats.iron);
  midBand.rotation.x = Math.PI * 0.5;
  midBand.position.y = poleHeight * 0.56;
  g.add(midBand);

  // 3. Верхний кованый хомут крепления канатов (на высоте attachY = poleHeight - 0.28)
  const attachY = poleHeight - 0.28;
  const topCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.138, 0.132, 0.18, 10), mats.iron);
  topCollar.position.y = attachY;
  g.add(topCollar);

  // 4 кованые проушины-кольца по сторонам света
  const eyeGeo = new THREE.TorusGeometry(0.055, 0.015, 5, 8);
  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * Math.PI * 2;
    const eye = new THREE.Mesh(eyeGeo, mats.iron);
    eye.position.set(Math.cos(a) * 0.165, attachY, Math.sin(a) * 0.165);
    eye.rotation.y = a + Math.PI * 0.5;
    g.add(eye);
  }

  // 4. Резная маковка + латунный шар-навершие
  const capNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.115, 0.14, 10), mats.poleWood);
  capNeck.position.y = poleHeight + 0.04;
  g.add(capNeck);

  const finialRing = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.028, 6, 10), mats.brass);
  finialRing.rotation.x = Math.PI * 0.5;
  finialRing.position.y = poleHeight + 0.12;
  g.add(finialRing);

  const finialBall = new THREE.Mesh(new THREE.SphereGeometry(0.125, 10, 8), mats.brass);
  finialBall.scale.set(1.0, 1.18, 1.0);
  finialBall.position.y = poleHeight + 0.25;
  g.add(finialBall);

  const finialTip = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.11, 8), mats.brass);
  finialTip.position.y = poleHeight + 0.41;
  g.add(finialTip);

  return g;
}

/**
 * Пролёт провисшего плетёного каната с тканевыми флажками и узлами на концах.
 */
function addFlagSpan(root, pA, pB, { attachY = 4.92, sag = 0.88, flagCount = 10, mats, flagMats, seedOffset = 0 }) {
  const curvePts = [];
  const segs = 16;
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const x = pA[0] + (pB[0] - pA[0]) * t;
    const z = pA[1] + (pB[1] - pA[1]) * t;
    const y = attachY - Math.sin(t * Math.PI) * sag;
    curvePts.push(new THREE.Vector3(x, y, z));
  }
  const curve = new THREE.CatmullRomCurve3(curvePts);

  // Реальный объёмный плетёный канат (TubeGeometry) — флажки больше не висят в воздухе!
  const ropeMesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 18, 0.034, 6, false), mats.rope);
  root.add(ropeMesh);

  // Узлы-обмотки на концах пролёта у столбов
  const knotGeo = new THREE.SphereGeometry(0.058, 7, 5);
  for (const endT of [0.015, 0.985]) {
    const pt = curve.getPoint(endT);
    const knot = new THREE.Mesh(knotGeo, mats.rope);
    knot.scale.set(1.15, 0.85, 1.15);
    knot.position.copy(pt);
    root.add(knot);
  }

  // Ориентация вдоль пролёта
  const spanAngle = Math.atan2(pB[0] - pA[0], pB[1] - pA[1]) + Math.PI * 0.5;
  const triGeoA = createPennantFlagGeo(0.52, 0.66, false, 1);
  const triGeoB = createPennantFlagGeo(0.50, 0.64, true, -1);
  const sleeveGeo = new THREE.CylinderGeometry(0.044, 0.044, 0.50, 6);
  sleeveGeo.rotateZ(Math.PI * 0.5);

  for (let i = 1; i <= flagCount; i++) {
    const t = i / (flagCount + 1);
    const pt = curve.getPoint(t);
    const tang = curve.getTangent(t);
    const slopePitch = Math.atan2(tang.y, Math.hypot(tang.x, tang.z));

    const fWrap = new THREE.Group();
    fWrap.position.copy(pt);
    fWrap.rotation.y = spanAngle;

    const fMat = flagMats[(i + seedOffset) % flagMats.length];
    const isSwallow = (i + seedOffset) % 3 === 0;
    const flagMesh = new THREE.Mesh(isSwallow ? triGeoB : triGeoA, fMat);
    flagMesh.rotation.z = -slopePitch;
    flagMesh.position.y = -0.025;
    fWrap.add(flagMesh);

    // Аккуратная кулиска-петля вокруг каната сверху каждого флажка
    const sleeve = new THREE.Mesh(sleeveGeo, fMat);
    sleeve.rotation.z = -slopePitch;
    fWrap.add(sleeve);

    root.add(fWrap);
  }
}

/**
 * Модель 2: «Ярмарочные флажки» (fair_flags) — полный комплект для площади хаба.
 */
export function buildFairFlagsGroup395(makeMat, textures, poles, spans) {
  const grp = new THREE.Group();
  const dTex = textures?.hubDecor395 || createHubDecorTextures395();

  const mats = {
    poleWood: makeMat({ map: dTex.poleWood || textures?.wood || null, color: 0xffffff }),
    stone: makeMat({ color: 0x8c877c }),
    iron: makeMat({ map: dTex.iron || null, color: dTex.iron ? 0xffffff : 0x333942 }),
    brass: makeMat({ color: 0xebb938 }),
    rope: makeMat({ map: dTex.rope || null, color: dTex.rope ? 0xffffff : 0x9c7544 })
  };

  const flagPalette = [0xe63946, 0xffbe0b, 0x2a9d8f, 0x3a86ff, 0xf77f00];
  const flagMats = flagPalette.map((c) => makeMat({
    map: dTex.flagFabric || null,
    color: c,
    side: THREE.DoubleSide
  }));

  for (const [px, pz] of poles) {
    const pole = buildFestivalPole395(mats, 5.2);
    pole.position.set(px, 0, pz);
    grp.add(pole);
  }

  spans.forEach(([a, b], idx) => {
    addFlagSpan(grp, a, b, {
      attachY: 4.92,
      sag: 0.90,
      flagCount: 10,
      mats,
      flagMats,
      seedOffset: idx * 2
    });
  });

  return grp;
}

/**
 * Компактная сцена-превью для модели 2 (два резных столба на расстоянии 7.6м + пролёт с флажками).
 */
export function buildFairFlagsPreview395(makeMat, textures) {
  const poles = [[-3.8, 0.0], [3.8, 0.0]];
  const spans = [[poles[0], poles[1]]];
  return buildFairFlagsGroup395(makeMat, textures, poles, spans);
}


/**
 * Грушевидная колба лампы Эдисона (LatheGeometry, растёт вниз от y=0 до y=-0.24).
 */
function createEdisonBulbGeo() {
  const pts = [
    new THREE.Vector2(0.036, 0.00),
    new THREE.Vector2(0.040, -0.035),
    new THREE.Vector2(0.068, -0.085),
    new THREE.Vector2(0.095, -0.145),
    new THREE.Vector2(0.092, -0.195),
    new THREE.Vector2(0.064, -0.232),
    new THREE.Vector2(0.022, -0.248),
    new THREE.Vector2(0.001, -0.252)
  ];
  return new THREE.LatheGeometry(pts, 10);
}

/**
 * Модель 3: «Вечерние гирлянды» (evening_garlands) — провисший тёмный кабель,
 * Т-образные зажимы, ретро-козырьки, латунные цоколи и грушевидные лампы Эдисона.
 * Возвращает { group, bulbMeshes, bulbMat }.
 */
export function buildEveningGarlandsGroup395(makeMat, textures, spans, { includePoles = false, poles = [] } = {}) {
  const grp = new THREE.Group();
  const dTex = textures?.hubDecor395 || createHubDecorTextures395();

  const wireMat = makeMat({ color: 0x222730 });
  const hoodMat = makeMat({ map: dTex.iron || null, color: dTex.iron ? 0xffffff : 0x2f3642 });
  const brassMat = makeMat({ color: 0xe3b136 });
  const bulbMat = makeMat({
    map: dTex.edisonGlass || null,
    color: 0xffe89c,
    emissive: 0xffa726,
    emissiveIntensity: 0.92
  });
  bulbMat.userData.noColorBatch = true;

  if (includePoles && poles.length > 0) {
    const poleMats = {
      poleWood: makeMat({ map: dTex.poleWood || textures?.wood || null, color: 0xffffff }),
      stone: makeMat({ color: 0x8c877c }),
      iron: hoodMat,
      brass: brassMat
    };
    for (const [px, pz] of poles) {
      const pole = buildFestivalPole395(poleMats, 5.2);
      pole.position.set(px, 0, pz);
      grp.add(pole);
    }
  }

  const bulbGeo = createEdisonBulbGeo();
  const clampGeo = new THREE.CylinderGeometry(0.036, 0.036, 0.075, 7);
  clampGeo.rotateZ(Math.PI * 0.5);
  const dropGeo = new THREE.CylinderGeometry(0.014, 0.014, 0.13, 6);
  const hoodPts = [
    new THREE.Vector2(0.038, 0.03),
    new THREE.Vector2(0.060, 0.025),
    new THREE.Vector2(0.145, -0.022),
    new THREE.Vector2(0.155, -0.034),
    new THREE.Vector2(0.140, -0.036),
    new THREE.Vector2(0.052, 0.008)
  ];
  const hoodGeo = new THREE.LatheGeometry(hoodPts, 10);
  const socketGeo = new THREE.CylinderGeometry(0.042, 0.038, 0.068, 8);
  const bulbMeshes = [];

  for (const [pA, pB] of spans) {
    const attachY = 4.66;
    const sag = 1.00;
    const curvePts = [];
    const segs = 16;
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      curvePts.push(new THREE.Vector3(
        pA[0] + (pB[0] - pA[0]) * t,
        attachY - Math.sin(t * Math.PI) * sag,
        pA[1] + (pB[1] - pA[1]) * t
      ));
    }
    const curve = new THREE.CatmullRomCurve3(curvePts);

    // Тёмный изолированный кабель пролёта
    const cable = new THREE.Mesh(new THREE.TubeGeometry(curve, 18, 0.024, 6, false), wireMat);
    grp.add(cable);

    const spanAngle = Math.atan2(pB[0] - pA[0], pB[1] - pA[1]) + Math.PI * 0.5;
    const lampCount = 8;
    for (let i = 1; i <= lampCount; i++) {
      const t = i / (lampCount + 1);
      const pt = curve.getPoint(t);
      const tang = curve.getTangent(t);
      const slopePitch = Math.atan2(tang.y, Math.hypot(tang.x, tang.z));

      // Т-образный зажим на кабеле
      const clamp = new THREE.Mesh(clampGeo, wireMat);
      clamp.position.copy(pt);
      clamp.rotation.y = spanAngle;
      clamp.rotation.z = -slopePitch;
      grp.add(clamp);

      // Подвес строго вертикально вниз под силой тяжести
      const lamp = new THREE.Group();
      lamp.position.copy(pt);

      const drop = new THREE.Mesh(dropGeo, wireMat);
      drop.position.y = -0.065;
      lamp.add(drop);

      // Ретро-козырёк (абажур-тарелочка)
      const hood = new THREE.Mesh(hoodGeo, hoodMat);
      hood.position.y = -0.145;
      lamp.add(hood);

      // Латунный цоколь
      const socket = new THREE.Mesh(socketGeo, brassMat);
      socket.position.y = -0.165;
      lamp.add(socket);

      // Грушевидная лампа Эдисона (без чёрного контура, чтобы мягко светилась!)
      const bulb = new THREE.Mesh(bulbGeo, bulbMat);
      bulb.position.y = -0.192;
      bulb.userData.noOutline = true;
      bulb.userData.noShadow = true;
      lamp.add(bulb);
      bulbMeshes.push(bulb);

      grp.add(lamp);
    }
  }

  return { group: grp, bulbMeshes, bulbMat };
}

/**
 * Компактная сцена-превью для модели 3 (вечерний свет, два столба + пролёт с лампами Эдисона).
 */
export function buildEveningGarlandsPreview395(makeMat, textures) {
  const poles = [[-3.8, 0.0], [3.8, 0.0]];
  const spans = [[poles[0], poles[1]]];
  return buildEveningGarlandsGroup395(makeMat, textures, spans, { includePoles: true, poles }).group;
}

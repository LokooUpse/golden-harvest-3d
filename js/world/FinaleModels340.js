// Праздничные 3D-модели финала «Золотой триумф» (v3.4.0):
// 1) Кубок Золотой Жатвы v2 (чеканное золото + резной поясок + ореховый пьедестал + табличка СЕЗОН I/II/III + 5 колосьев)
// 2) Праздничные гирлянды с объёмными льняными флажками (4 урожайных принта) и тёплыми лампочками Эдисона
// 3) Золотой флюгер-колос v3 на крышу амбара (витая стрела, гранёный наконечник, гравировка оперения, кованая роза ветров)

import * as THREE from 'three';

function toRoman(num) {
  const n = Math.max(1, Math.floor(Number(num) || 1));
  const map = [
    [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']
  ];
  let rem = n;
  let out = '';
  for (const [val, sym] of map) {
    while (rem >= val) {
      out += sym;
      rem -= val;
    }
  }
  return out;
}

function makeCanvasTex(w, h, drawFn, repeatX = 1, repeatY = 1) {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  drawFn(ctx, w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  return tex;
}

// ============================================================================
// Процедурные текстуры (1-в-1 с утверждёнными рендерами v3.4.0)
// ============================================================================
function createGoldFiligreeTexture() {
  return makeCanvasTex(512, 512, (ctx, w, h) => {
    const grad = ctx.createLinearGradient(0, 0, w, 0);
    grad.addColorStop(0.0, '#f0ba2e');
    grad.addColorStop(0.25, '#ffd858');
    grad.addColorStop(0.5, '#e6ad24');
    grad.addColorStop(0.75, '#ffdc64');
    grad.addColorStop(1.0, '#f0ba2e');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Тонкая горизонтальная шлифовка и лёгкая чеканка
    ctx.fillStyle = 'rgba(255,244,185,0.14)';
    for (let y = 0; y < h; y += 6) {
      ctx.fillRect(0, y, w, 2);
    }

    // Резной поясок с ромбами и зёрнами
    const yTop = Math.floor(h * 0.44);
    const yBot = Math.floor(h * 0.58);
    ctx.fillStyle = '#d6981c';
    ctx.fillRect(0, yTop, w, yBot - yTop);
    ctx.strokeStyle = '#9e6210';
    ctx.lineWidth = 3;
    for (const ly of [yTop + 2, yTop + 7, yBot - 7, yBot - 2]) {
      ctx.beginPath();
      ctx.moveTo(0, ly);
      ctx.lineTo(w, ly);
      ctx.stroke();
    }
    const nRep = 12;
    const step = w / nRep;
    const midY = (yTop + yBot) * 0.5;
    for (let i = 0; i < nRep; i++) {
      const cx = (i + 0.5) * step;
      ctx.fillStyle = '#ffdc58';
      ctx.strokeStyle = '#92580e';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx, midY - 15);
      ctx.lineTo(cx + 12, midY);
      ctx.lineTo(cx, midY + 15);
      ctx.lineTo(cx - 12, midY);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#f8ce48';
      for (const sx of [-1, 1]) {
        ctx.beginPath();
        ctx.ellipse(cx + sx * 17, midY, 5, 7, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }

    // Бисерный ободок у верхнего края чаши
    const yRim = Math.floor(h * 0.14);
    ctx.strokeStyle = '#b07214';
    ctx.lineWidth = 2;
    for (const ly of [yRim - 6, yRim + 6]) {
      ctx.beginPath();
      ctx.moveTo(0, ly);
      ctx.lineTo(w, ly);
      ctx.stroke();
    }
    for (let i = 0; i < 32; i++) {
      const bx = (i + 0.5) * (w / 32);
      ctx.fillStyle = '#ffe880';
      ctx.beginPath();
      ctx.arc(bx, yRim, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  });
}

function createWalnutWoodTexture() {
  return makeCanvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#5c341e';
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 3) {
      const wave = Math.sin(y * 0.14) * 0.5 + 0.5;
      ctx.fillStyle = wave > 0.5 ? 'rgba(132,78,44,0.38)' : 'rgba(42,22,12,0.34)';
      ctx.fillRect(0, y, w, 2);
    }
    ctx.strokeStyle = 'rgba(34,16,8,0.28)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 14; i++) {
      const y0 = (i / 14) * h;
      ctx.beginPath();
      for (let x = 0; x <= w; x += 16) {
        const yy = y0 + Math.sin(x * 0.04 + i) * 5;
        if (x === 0) ctx.moveTo(x, yy);
        else ctx.lineTo(x, yy);
      }
      ctx.stroke();
    }
  });
}

function createPlaqueTexture(seasonNumber = 1) {
  return makeCanvasTex(512, 220, (ctx, w, h) => {
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#fae084');
    grad.addColorStop(0.5, '#f2c856');
    grad.addColorStop(1, '#e6b23c');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = '#88500e';
    ctx.lineWidth = 6;
    ctx.strokeRect(8, 8, w - 16, h - 16);
    ctx.strokeStyle = '#ac7018';
    ctx.lineWidth = 2;
    ctx.strokeRect(18, 18, w - 36, h - 36);

    // 4 латунные заклёпки по углам
    for (const rx of [30, w - 30]) {
      for (const ry of [30, h - 30]) {
        ctx.fillStyle = '#c4881a';
        ctx.strokeStyle = '#663a0a';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(rx, ry, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#fff4b2';
        ctx.beginPath();
        ctx.arc(rx - 2, ry - 2, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#60340a';
    ctx.font = 'bold 28px GoldenHarvestUI, sans-serif';
    ctx.fillText('ЗОЛОТАЯ ЖАТВА', w * 0.5, h * 0.36);

    ctx.fillStyle = '#743e0c';
    ctx.font = 'bold 46px GoldenHarvestDisplay, GoldenHarvestUI, sans-serif';
    ctx.fillText(`СЕЗОН ${toRoman(seasonNumber)}`, w * 0.5, h * 0.66);
  });
}

function createWheatKernelTexture() {
  return makeCanvasTex(128, 128, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, 0);
    g.addColorStop(0, '#e8a822');
    g.addColorStop(0.5, '#ffdf66');
    g.addColorStop(1, '#e29e1e');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(156,96,14,0.32)';
    ctx.lineWidth = 3;
    for (let x = 8; x < w; x += 14) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
  });
}

function createLinenFlagTexture(baseHex, accentHex, pattern = 'wheat') {
  return makeCanvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, w, h);

    // Переплетение льняной ткани
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    for (let i = 0; i < w; i += 6) {
      ctx.fillRect(i, 0, 2, h);
      ctx.fillRect(0, i, w, 2);
    }

    // Верхняя кайма под канат
    ctx.fillStyle = '#f2e4c6';
    ctx.fillRect(0, 0, w, 24);
    ctx.strokeStyle = '#9c8056';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 24);
    ctx.lineTo(w, 24);
    ctx.stroke();

    // Декоративная строчка вдоль кромок
    ctx.strokeStyle = '#f8ecce';
    ctx.lineWidth = 3;
    ctx.setLineDash([7, 7]);
    ctx.beginPath();
    ctx.moveTo(14, 30);
    ctx.lineTo(w * 0.5, h - 16);
    ctx.lineTo(w - 14, 30);
    ctx.stroke();
    ctx.setLineDash([]);

    const cx = w * 0.5;
    const cy = h * 0.44;
    ctx.fillStyle = accentHex;
    ctx.strokeStyle = accentHex;

    if (pattern === 'wheat') {
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(cx, cy + 44);
      ctx.lineTo(cx, cy - 34);
      ctx.stroke();
      for (let k = -2; k <= 2; k++) {
        const ky = cy + k * 14;
        ctx.beginPath();
        ctx.ellipse(cx - 13, ky, 9, 6, -0.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(cx + 13, ky, 9, 6, 0.3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.beginPath();
      ctx.ellipse(cx, cy - 38, 7, 10, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (pattern === 'sun') {
      ctx.lineWidth = 5;
      for (let i = 0; i < 12; i++) {
        const a = (i * Math.PI) / 6;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * 24, cy + Math.sin(a) * 24);
        ctx.lineTo(cx + Math.cos(a) * 44, cy + Math.sin(a) * 44);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(cx, cy, 22, 0, Math.PI * 2);
      ctx.fill();
    } else if (pattern === 'leaf') {
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(cx, cy, 32, 0.35, Math.PI * 2 - 0.35);
      ctx.stroke();
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        ctx.beginPath();
        ctx.arc(cx + Math.cos(a) * 32, cy + Math.sin(a) * 32, 9, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      ctx.beginPath();
      ctx.moveTo(cx, cy - 38);
      ctx.lineTo(cx + 34, cy);
      ctx.lineTo(cx, cy + 38);
      ctx.lineTo(cx - 34, cy);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = baseHex;
      ctx.beginPath();
      ctx.moveTo(cx, cy - 18);
      ctx.lineTo(cx + 16, cy);
      ctx.lineTo(cx, cy + 18);
      ctx.lineTo(cx - 16, cy);
      ctx.closePath();
      ctx.fill();
    }
  });
}

function createArrowFeatherTexture() {
  return makeCanvasTex(256, 128, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#c88c1a');
    g.addColorStop(0.5, '#ffd452');
    g.addColorStop(1, '#c88c1a');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    const mid = h * 0.5;
    ctx.fillStyle = '#ffe270';
    ctx.fillRect(0, mid - 5, w, 10);
    ctx.strokeStyle = '#92540e';
    ctx.lineWidth = 2.5;
    for (let x = 14; x < w - 8; x += 14) {
      ctx.beginPath();
      ctx.moveTo(x, mid - 5);
      ctx.lineTo(x - 24, 8);
      ctx.moveTo(x, mid + 5);
      ctx.lineTo(x - 24, h - 8);
      ctx.stroke();
    }
  });
}

// ============================================================================
// 1. КУБОК ЗОЛОТОЙ ЖАТВЫ v2 (на каменном постаменте во дворе)
// ============================================================================
export function buildGoldenTrophyModel(seasonNumber = 1) {
  const root = new THREE.Group();
  root.name = 'GoldenHarvestTrophyMonument';

  // Каменный постамент во дворе (высота 0.92м)
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0xbcb5a8, roughness: 0.88, metalness: 0.04 });
  const stoneTrimMat = new THREE.MeshStandardMaterial({ color: 0xd9d2c5, roughness: 0.82, metalness: 0.06 });
  const step1 = new THREE.Mesh(new THREE.CylinderGeometry(1.08, 1.18, 0.22, 8), stoneMat);
  step1.position.y = 0.11;
  step1.rotation.y = Math.PI / 8;
  root.add(step1);

  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.92, 0.58, 8), stoneMat);
  plinth.position.y = 0.51;
  plinth.rotation.y = Math.PI / 8;
  root.add(plinth);

  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.88, 0.14, 8), stoneTrimMat);
  cap.position.y = 0.86;
  cap.rotation.y = Math.PI / 8;
  root.add(cap);

  // Сам Кубок (стоит на постаменте с y = 0.93)
  const trophyGroup = new THREE.Group();
  trophyGroup.position.y = 0.93;
  trophyGroup.scale.setScalar(0.68);
  root.add(trophyGroup);

  const goldTex = createGoldFiligreeTexture();
  const woodTex = createWalnutWoodTexture();
  const wheatTex = createWheatKernelTexture();

  const matWood = new THREE.MeshStandardMaterial({ map: woodTex, color: 0xffffff, roughness: 0.58, metalness: 0.08 });
  const matGoldFil = new THREE.MeshStandardMaterial({ map: goldTex, color: 0xffffff, roughness: 0.26, metalness: 0.72 });
  const matGoldMain = new THREE.MeshStandardMaterial({ color: 0xf4bd2c, roughness: 0.24, metalness: 0.78 });
  const matGoldDeep = new THREE.MeshStandardMaterial({ color: 0xd4921a, roughness: 0.30, metalness: 0.75 });
  const matGoldInner = new THREE.MeshStandardMaterial({ color: 0xb07212, roughness: 0.42, metalness: 0.65, side: THREE.DoubleSide });
  const matWheat = new THREE.MeshStandardMaterial({ map: wheatTex, color: 0xffffff, roughness: 0.34, metalness: 0.48 });

  // Восьмигранное ореховое основание (грань ровно на +Z)
  const basePts = [
    [0.01, 0.00], [0.85, 0.00], [0.85, 0.11], [0.76, 0.16],
    [0.72, 0.17], [0.68, 0.46], [0.62, 0.52], [0.56, 0.55], [0.01, 0.55]
  ].map(([r, y]) => new THREE.Vector2(r, y));
  const baseMesh = new THREE.Mesh(new THREE.LatheGeometry(basePts, 8), matWood);
  baseMesh.rotation.y = Math.PI / 8;
  trophyGroup.add(baseMesh);

  // Латунные ободки основания
  const trimMesh = new THREE.Mesh(
    new THREE.LatheGeometry([[0.73, 0.145], [0.775, 0.16], [0.775, 0.185], [0.71, 0.195]].map(([r, y]) => new THREE.Vector2(r, y)), 8),
    matGoldDeep
  );
  trimMesh.rotation.y = Math.PI / 8;
  trophyGroup.add(trimMesh);

  const collarMesh = new THREE.Mesh(
    new THREE.LatheGeometry([[0.57, 0.52], [0.61, 0.55], [0.58, 0.60], [0.48, 0.63], [0.01, 0.63]].map(([r, y]) => new THREE.Vector2(r, y)), 24),
    matGoldMain
  );
  trophyGroup.add(collarMesh);

  // Именная латунная табличка спереди (+Z)
  const plaqueMat = new THREE.MeshStandardMaterial({ map: createPlaqueTexture(seasonNumber), roughness: 0.28, metalness: 0.62 });
  const plaqueFrame = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.23, 0.045), matGoldDeep);
  plaqueFrame.position.set(0, 0.315, 0.654);
  trophyGroup.add(plaqueFrame);
  const plaqueFace = new THREE.Mesh(new THREE.PlaneGeometry(0.49, 0.19), plaqueMat);
  plaqueFace.position.set(0, 0.315, 0.678);
  trophyGroup.add(plaqueFace);

  // Ножка кубка
  const stemPts = [
    [0.45, 0.62], [0.36, 0.67], [0.22, 0.74], [0.17, 0.85],
    [0.25, 0.94], [0.30, 0.99], [0.25, 1.04], [0.16, 1.13],
    [0.20, 1.24], [0.34, 1.31]
  ].map(([r, y]) => new THREE.Vector2(r, y));
  trophyGroup.add(new THREE.Mesh(new THREE.LatheGeometry(stemPts, 24), matGoldMain));

  // Чаша кубка с чеканным орнаментом
  const bowlPts = [
    [0.32, 1.30], [0.46, 1.36], [0.58, 1.48], [0.66, 1.66],
    [0.70, 1.88], [0.74, 2.12], [0.83, 2.32], [0.88, 2.39],
    [0.85, 2.44], [0.77, 2.43], [0.73, 2.34]
  ].map(([r, y]) => new THREE.Vector2(r, y));
  trophyGroup.add(new THREE.Mesh(new THREE.LatheGeometry(bowlPts, 32), matGoldFil));

  const innerPts = [[0.73, 2.34], [0.64, 2.02], [0.50, 1.72], [0.01, 1.62]].map(([r, y]) => new THREE.Vector2(r, y));
  trophyGroup.add(new THREE.Mesh(new THREE.LatheGeometry(innerPts, 24), matGoldInner));

  // Парные S-образные ручки-завитки
  for (const side of [-1, 1]) {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.79, 2.27, 0),
      new THREE.Vector3(side * 1.04, 2.34, 0),
      new THREE.Vector3(side * 1.19, 2.16, 0),
      new THREE.Vector3(side * 1.12, 1.88, 0),
      new THREE.Vector3(side * 0.88, 1.61, 0),
      new THREE.Vector3(side * 0.58, 1.46, 0)
    ]);
    trophyGroup.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 22, 0.058, 10, false), matGoldMain));
    const topBall = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), matGoldMain);
    topBall.position.set(side * 1.08, 2.31, 0);
    trophyGroup.add(topBall);
    const botBall = new THREE.Mesh(new THREE.SphereGeometry(0.072, 10, 8), matGoldDeep);
    botBall.position.set(side * 0.62, 1.47, 0);
    trophyGroup.add(botBall);
  }

  // Веер из 5 золотых колосьев (без звёзд!)
  const kernelGeo = new THREE.SphereGeometry(0.048, 8, 6);
  const stalkSpecs = [
    [0.0, 0.0, 0.0, 1.14],
    [-0.27, 0.04, 0.27, 0.94],
    [0.27, 0.04, -0.27, 0.94],
    [-0.52, -0.06, 0.48, 0.80],
    [0.52, -0.06, -0.48, 0.80]
  ];
  for (const [dx, dz, tilt, sc] of stalkSpecs) {
    const earG = new THREE.Group();
    earG.position.set(dx * 0.62, 1.98, dz * 0.62);
    earG.rotation.z = -tilt * 0.78;
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.022 * sc, 0.028 * sc, 0.96 * sc, 7), matGoldDeep);
    stem.position.y = 0.48 * sc;
    earG.add(stem);
    for (let g = 0; g < 6; g++) {
      const gy = (0.34 + g * 0.115) * sc;
      for (const sside of [-1, 1]) {
        const k = new THREE.Mesh(kernelGeo, matWheat);
        k.scale.set(sc, 1.85 * sc, 0.92 * sc);
        k.position.set(sside * 0.052 * sc, gy, 0);
        k.rotation.z = -sside * 0.42;
        earG.add(k);
      }
    }
    const tip = new THREE.Mesh(kernelGeo, matWheat);
    tip.scale.set(0.95 * sc, 1.9 * sc, 0.95 * sc);
    tip.position.set(0, 1.04 * sc, 0);
    earG.add(tip);
    trophyGroup.add(earG);
  }

  let currentSeason = seasonNumber;
  return {
    group: root,
    trophyGroup,
    updateSeason(nextSeason) {
      const clean = Math.max(1, Math.floor(Number(nextSeason) || 1));
      if (clean === currentSeason) return;
      currentSeason = clean;
      if (plaqueMat.map) plaqueMat.map.dispose();
      plaqueMat.map = createPlaqueTexture(clean);
      plaqueMat.needsUpdate = true;
    }
  };
}

// ============================================================================
// 2. ПРАЗДНИЧНЫЕ ГИРЛЯНДЫ С ЛЬНЯНЫМИ ФЛАЖКАМИ И ЛАМПОЧКАМИ ЭДИСОНА
// ============================================================================
export function buildFestiveGarlandsModel(spans = []) {
  const root = new THREE.Group();
  root.name = 'FestiveGarlands';

  const ropeMat = new THREE.MeshStandardMaterial({ color: 0xb68d54, roughness: 0.92 });
  const clipMat = new THREE.MeshStandardMaterial({ color: 0xc4984a, roughness: 0.72 });
  const socketMat = new THREE.MeshStandardMaterial({ color: 0x4c4438, roughness: 0.6, metalness: 0.4 });
  const bulbMat = new THREE.MeshStandardMaterial({
    color: 0xffe696,
    emissive: new THREE.Color(0xffb838),
    emissiveIntensity: 0.65,
    roughness: 0.22
  });

  const flagMats = [
    new THREE.MeshStandardMaterial({ map: createLinenFlagTexture('#d43e36', '#ffda5c', 'wheat'), roughness: 0.85, side: THREE.DoubleSide }),
    new THREE.MeshStandardMaterial({ map: createLinenFlagTexture('#f4bc2e', '#a84816', 'sun'), roughness: 0.85, side: THREE.DoubleSide }),
    new THREE.MeshStandardMaterial({ map: createLinenFlagTexture('#38924e', '#fae286', 'leaf'), roughness: 0.85, side: THREE.DoubleSide }),
    new THREE.MeshStandardMaterial({ map: createLinenFlagTexture('#3476c6', '#ffde6c', 'diamond'), roughness: 0.85, side: THREE.DoubleSide })
  ];

  // Общая геометрия объёмного флажка с лёгким изгибом от ветра
  const flagGeo = new THREE.BufferGeometry();
  const fPos = [];
  const fUv = [];
  const fIdx = [];
  const rows = 4;
  const cols = 3;
  const fw = 0.56;
  const fh = 0.74;
  for (let r = 0; r <= rows; r++) {
    const vr = r / rows;
    const hw = (fw * 0.5) * (1.0 - vr * 0.94);
    for (let c = 0; c <= cols; c++) {
      const uc = c / cols;
      const lx = (uc - 0.5) * 2.0 * hw;
      const ly = -vr * fh;
      const lz = Math.sin(vr * Math.PI * 0.85) * 0.08;
      fPos.push(lx, ly, lz);
      fUv.push(uc, 1.0 - vr);
    }
  }
  const stride = cols + 1;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const a = r * stride + c;
      const b = a + 1;
      const d = (r + 1) * stride + c;
      const cc = d + 1;
      fIdx.push(a, cc, b, a, d, cc);
    }
  }
  flagGeo.setAttribute('position', new THREE.Float32BufferAttribute(fPos, 3));
  flagGeo.setAttribute('uv', new THREE.Float32BufferAttribute(fUv, 2));
  flagGeo.setIndex(fIdx);
  flagGeo.computeVertexNormals();

  const bulbGeo = new THREE.SphereGeometry(0.068, 8, 6);
  const socketGeo = new THREE.CylinderGeometry(0.032, 0.038, 0.05, 7);
  const clipGeo = new THREE.BoxGeometry(0.035, 0.08, 0.05);

  bulbMat.userData = { ...(bulbMat.userData || {}), noColorBatch: true };
  const flagEntries = [];
  let globalFlagIdx = 0;

  for (const span of spans) {
    const start = span.start;
    const end = span.end;
    const sag = span.sag ?? 1.05;
    const dist = start.distanceTo(end);
    const nFlags = Math.max(5, Math.min(18, Math.floor(dist / 0.92)));

    // Провисший канат
    const pts = [];
    const segs = 22;
    for (let i = 0; i <= segs; i++) {
      const u = i / segs;
      const p = new THREE.Vector3().lerpVectors(start, end, u);
      p.y -= 4.0 * u * (1.0 - u) * sag;
      pts.push(p);
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    root.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.032, 7, false), ropeMat));

    const yaw = Math.atan2(end.z - start.z, end.x - start.x);
    for (let i = 0; i < nFlags; i++) {
      const u = (i + 0.5) / nFlags;
      const pos = curve.getPoint(u);
      const srcMat = flagMats[globalFlagIdx % flagMats.length];
      flagEntries.push({
        pos: pos.clone(),
        yaw: -yaw,
        phase: globalFlagIdx * 0.72,
        color: srcMat.color ? srcMat.color.clone() : new THREE.Color(0xf6c133)
      });
      globalFlagIdx++;

      // Прищепка
      const clip = new THREE.Mesh(clipGeo, clipMat);
      clip.position.set(pos.x, pos.y + 0.02, pos.z);
      clip.rotation.y = -yaw;
      root.add(clip);

      // Лампочка Эдисона между флажками
      if (i < nFlags - 1) {
        const bp = curve.getPoint((i + 1.0) / nFlags);
        const sock = new THREE.Mesh(socketGeo, socketMat);
        sock.position.set(bp.x, bp.y - 0.035, bp.z);
        root.add(sock);
        const bulb = new THREE.Mesh(bulbGeo, bulbMat);
        bulb.scale.set(1, 1.25, 1);
        bulb.position.set(bp.x, bp.y - 0.12, bp.z);
        root.add(bulb);
      }
    }
  }

  // Один InstancedMesh для всех праздничных флажков (304 -> ~5 draw calls с сохранением колыхания на ветру!)
  const flagInstMat = new THREE.MeshLambertMaterial({ color: 0xffffff, side: THREE.DoubleSide });
  const flagsInst = new THREE.InstancedMesh(flagGeo, flagInstMat, Math.max(1, flagEntries.length));
  flagsInst.frustumCulled = false;
  flagsInst.userData.noOutline = true;
  const _dummy = new THREE.Object3D();
  for (let i = 0; i < flagEntries.length; i++) {
    const f = flagEntries[i];
    _dummy.position.copy(f.pos);
    _dummy.rotation.set(0, f.yaw, 0);
    _dummy.scale.set(1, 1, 1);
    _dummy.updateMatrix();
    flagsInst.setMatrixAt(i, _dummy.matrix);
    flagsInst.setColorAt(i, f.color);
  }
  flagsInst.instanceMatrix.needsUpdate = true;
  if (flagsInst.instanceColor) flagsInst.instanceColor.needsUpdate = true;
  root.add(flagsInst);

  return {
    group: root,
    flags: flagEntries,
    flagsInst,
    bulbMat,
    update(elapsed, eveningLevel = 0, celebrationBoost = false) {
      const glow = celebrationBoost ? 1.85 : (0.55 + eveningLevel * 1.25);
      bulbMat.emissiveIntensity = glow;
      for (let i = 0; i < flagEntries.length; i++) {
        const f = flagEntries[i];
        _dummy.position.copy(f.pos);
        _dummy.rotation.set(Math.sin(elapsed * 2.1 + f.phase) * 0.16, f.yaw, 0);
        _dummy.scale.set(1, 1, 1);
        _dummy.updateMatrix();
        flagsInst.setMatrixAt(i, _dummy.matrix);
      }
      flagsInst.instanceMatrix.needsUpdate = true;
    }
  };
}

// ============================================================================
// 3. ЗОЛОТОЙ ФЛЮГЕР-КОЛОС v3 (на конёк крыши амбара)
// ============================================================================
export function buildGoldenWeathervaneModel() {
  const root = new THREE.Group();
  root.name = 'GoldenHarvestWeathervane';

  const matIron = new THREE.MeshStandardMaterial({ color: 0x3a3632, roughness: 0.56, metalness: 0.65 });
  const matGold = new THREE.MeshStandardMaterial({ color: 0xf6c232, roughness: 0.22, metalness: 0.84 });
  const matGoldDeep = new THREE.MeshStandardMaterial({ color: 0xd6941c, roughness: 0.28, metalness: 0.78 });
  const matTail = new THREE.MeshStandardMaterial({ map: createArrowFeatherTexture(), roughness: 0.26, metalness: 0.76, side: THREE.DoubleSide });
  const matWheat = new THREE.MeshStandardMaterial({ map: createWheatKernelTexture(), roughness: 0.30, metalness: 0.58 });

  // Чугунный куполок и 4 кованые дуги-скобы
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.32, 0.28, 12), matIron);
  cup.position.y = 0.14;
  root.add(cup);
  for (let k = 0; k < 4; k++) {
    const a = k * Math.PI * 0.5 + Math.PI * 0.25;
    const scCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(a) * 0.28, 0.08, Math.sin(a) * 0.28),
      new THREE.Vector3(Math.cos(a) * 0.35, 0.26, Math.sin(a) * 0.35),
      new THREE.Vector3(Math.cos(a) * 0.10, 0.52, Math.sin(a) * 0.10)
    ]);
    root.add(new THREE.Mesh(new THREE.TubeGeometry(scCurve, 10, 0.022, 6, false), matIron));
  }

  // Вертикальный шток (заканчивается ровно у центрального узла y = 1.68)
  const spindle = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.052, 1.56, 10), matIron);
  spindle.position.y = 0.90;
  root.add(spindle);
  for (const [yy, rr] of [[0.62, 0.10], [1.10, 0.13], [1.68, 0.13]]) {
    const orb = new THREE.Mesh(new THREE.SphereGeometry(rr, 10, 8), matGold);
    orb.position.y = yy;
    root.add(orb);
  }

  // Чистая кованая роза ветров (4 луча с золотыми наконечниками — без квадратных табличек!)
  const spearTipGeo = new THREE.ConeGeometry(0.075, 0.26, 4);
  spearTipGeo.rotateZ(-Math.PI * 0.5);
  for (let k = 0; k < 4; k++) {
    const armG = new THREE.Group();
    armG.position.y = 1.10;
    armG.rotation.y = k * Math.PI * 0.5;
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.028, 0.95, 7), matIron);
    rod.rotation.z = -Math.PI * 0.5;
    rod.position.x = 0.52;
    armG.add(rod);
    const bead = new THREE.Mesh(new THREE.SphereGeometry(0.044, 8, 6), matGold);
    bead.position.x = 0.92;
    armG.add(bead);
    const tip = new THREE.Mesh(spearTipGeo, matGold);
    tip.position.x = 1.09;
    armG.add(tip);
    root.add(armG);
  }

  // Поворотный верхний флюгер (чистая стрела + 3 золотых колоса из центрального узла)
  const vanePivot = new THREE.Group();
  vanePivot.position.y = 1.68;
  root.add(vanePivot);

  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 2.38, 10), matGold);
  shaft.rotation.z = -Math.PI * 0.5;
  vanePivot.add(shaft);

  // Муфты у наконечника и хвоста
  for (const sx of [-0.84, 0.92]) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.072, 10, 8), matGoldDeep);
    m.position.x = sx;
    vanePivot.add(m);
  }

  // Объёмный гранёный наконечник стрелы (+X)
  const headGeo = new THREE.ConeGeometry(0.24, 0.62, 4);
  headGeo.scale(1.0, 1.0, 0.34);
  headGeo.rotateZ(-Math.PI * 0.5);
  const headMesh = new THREE.Mesh(headGeo, matGold);
  headMesh.position.x = 1.24;
  vanePivot.add(headMesh);

  // Рельефное хвостовое оперение (-X) с гравировкой перьев
  const tailShape = new THREE.Shape();
  tailShape.moveTo(0.22, 0.07);
  tailShape.lineTo(-0.56, 0.30);
  tailShape.lineTo(-0.36, 0.0);
  tailShape.lineTo(-0.56, -0.30);
  tailShape.lineTo(0.22, -0.07);
  tailShape.closePath();
  const tailGeo = new THREE.ExtrudeGeometry(tailShape, { depth: 0.04, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.015, bevelSegments: 1 });
  tailGeo.center();
  const tailMesh = new THREE.Mesh(tailGeo, matTail);
  tailMesh.position.x = -1.12;
  vanePivot.add(tailMesh);

  // 3 золотых колоса прямо из центрального узла (чистый силуэт без лишних дуг)
  const kernelGeo = new THREE.SphereGeometry(0.046, 8, 6);
  for (const [tilt, sc] of [[-0.10, 1.12], [0.36, 0.92], [-0.48, 0.88]]) {
    const earG = new THREE.Group();
    earG.position.y = 0.05;
    earG.rotation.z = -tilt;
    const st = new THREE.Mesh(new THREE.CylinderGeometry(0.022 * sc, 0.026 * sc, 0.92 * sc, 7), matGoldDeep);
    st.position.y = 0.46 * sc;
    earG.add(st);
    for (let g = 0; g < 6; g++) {
      const gy = (0.34 + g * 0.11) * sc;
      for (const ss of [-1, 1]) {
        const k = new THREE.Mesh(kernelGeo, matWheat);
        k.scale.set(sc, 1.85 * sc, 0.9 * sc);
        k.position.set(ss * 0.05 * sc, gy, 0);
        k.rotation.z = -ss * 0.42;
        earG.add(k);
      }
    }
    const tp = new THREE.Mesh(kernelGeo, matWheat);
    tp.scale.set(0.95 * sc, 1.9 * sc, 0.95 * sc);
    tp.position.y = 1.02 * sc;
    earG.add(tp);
    vanePivot.add(earG);
  }

  return {
    group: root,
    vanePivot
  };
}

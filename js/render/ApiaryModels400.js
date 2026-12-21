import * as THREE from 'three';

function createDeterministicRng(seed = 4001) {
  let s = seed | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeCanvasTex(size, drawFn, repeatX = 1, repeatY = 1) {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  drawFn(ctx, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.needsUpdate = true;
  return tex;
}

export function createApiaryTextures400() {
  const rng = createDeterministicRng(4007);

  // 1. Крашеная сливочно-кремовая вагонка корпуса улья с волокнами и потёртостями
  const hiveCreamWood = makeCanvasTex(256, (ctx, S) => {
    ctx.fillStyle = '#f2e4c2';
    ctx.fillRect(0, 0, S, S);
    const planks = 6;
    const ph = S / planks;
    for (let i = 0; i < planks; i++) {
      const y0 = i * ph;
      const tone = (rng() - 0.5) * 14;
      ctx.fillStyle = `rgb(${Math.round(242 + tone)}, ${Math.round(226 + tone)}, ${Math.round(188 + tone)})`;
      ctx.fillRect(0, y0, S, ph);
      // Тёплая тень под фаской доски
      const g = ctx.createLinearGradient(0, y0, 0, y0 + ph);
      g.addColorStop(0, 'rgba(130, 95, 52, 0.28)');
      g.addColorStop(0.14, 'rgba(255, 250, 234, 0.16)');
      g.addColorStop(0.86, 'rgba(180, 145, 92, 0.08)');
      g.addColorStop(1, 'rgba(105, 74, 38, 0.34)');
      ctx.fillStyle = g;
      ctx.fillRect(0, y0, S, ph);
      // Горизонтальные древесные волокна
      for (let k = 0; k < 14; k++) {
        ctx.strokeStyle = `rgba(155, 118, 68, ${(0.08 + rng() * 0.12).toFixed(2)})`;
        ctx.lineWidth = 1 + rng() * 1.4;
        ctx.beginPath();
        const yy = y0 + 4 + rng() * (ph - 8);
        ctx.moveTo(0, yy);
        ctx.bezierCurveTo(S * 0.33, yy + (rng() - 0.5) * 3, S * 0.66, yy + (rng() - 0.5) * 3, S, yy);
        ctx.stroke();
      }
      // Тёмный шов между досками
      ctx.fillStyle = 'rgba(72, 48, 24, 0.72)';
      ctx.fillRect(0, y0, S, 2.2);
      // Гвоздики по краям доски
      ctx.fillStyle = 'rgba(78, 66, 54, 0.75)';
      ctx.beginPath();
      ctx.arc(14, y0 + ph * 0.5, 2.6, 0, Math.PI * 2);
      ctx.arc(S - 14, y0 + ph * 0.5, 2.6, 0, Math.PI * 2);
      ctx.fill();
    }
  });

  // 2. Шалфейно-зелёное крашеное дерево (угловые накладки, козырёк, прилётная доска)
  const hiveSageWood = makeCanvasTex(256, (ctx, S) => {
    ctx.fillStyle = '#6f9b6d';
    ctx.fillRect(0, 0, S, S);
    for (let i = 0; i < 42; i++) {
      ctx.strokeStyle = i % 2 === 0 ? 'rgba(42, 70, 44, 0.22)' : 'rgba(176, 212, 165, 0.18)';
      ctx.lineWidth = 1.5 + rng() * 2.2;
      const x = rng() * S;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + (rng() - 0.5) * 6, S);
      ctx.stroke();
    }
    // Лёгкие потёртости краски по кромкам
    ctx.strokeStyle = 'rgba(222, 200, 152, 0.28)';
    ctx.lineWidth = 5;
    ctx.strokeRect(3, 3, S - 6, S - 6);
  });

  // 3. Тёмный медовый дуб (ножки, рама основания, конёк)
  const hiveOakWood = makeCanvasTex(256, (ctx, S) => {
    ctx.fillStyle = '#8d5b32';
    ctx.fillRect(0, 0, S, S);
    for (let i = 0; i < 55; i++) {
      ctx.strokeStyle = i % 3 === 0 ? 'rgba(52, 28, 12, 0.34)' : 'rgba(182, 130, 74, 0.22)';
      ctx.lineWidth = 1.2 + rng() * 2.5;
      const x = rng() * S;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.bezierCurveTo(x + (rng() - 0.5) * 10, S * 0.33, x + (rng() - 0.5) * 10, S * 0.66, x, S);
      ctx.stroke();
    }
    // Пара дубовых сучков
    for (let k = 0; k < 2; k++) {
      const kx = 56 + k * 140;
      const ky = 80 + k * 95;
      ctx.strokeStyle = 'rgba(48, 24, 10, 0.45)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.ellipse(kx, ky, 9, 17, 0.1, 0, Math.PI * 2);
      ctx.stroke();
    }
  });

  // 4. Крыша из деревянной/медно-терракотовой дранки (чешуйки в шахматном порядке)
  const hiveShingles = makeCanvasTex(256, (ctx, S) => {
    ctx.fillStyle = '#a85134';
    ctx.fillRect(0, 0, S, S);
    const rows = 6;
    const cols = 5;
    const rh = S / rows;
    const cw = S / cols;
    for (let r = 0; r < rows; r++) {
      const y = r * rh;
      const shift = (r % 2) * (cw * 0.5);
      for (let c = -1; c <= cols; c++) {
        const x = c * cw + shift;
        const delta = (rng() - 0.5) * 24;
        const cr = Math.max(95, Math.min(220, Math.round(178 + delta)));
        const cg = Math.max(55, Math.min(155, Math.round(88 + delta * 0.6)));
        const cb = Math.max(35, Math.min(115, Math.round(54 + delta * 0.4)));
        ctx.fillStyle = `rgb(${cr},${cg},${cb})`;
        const rx = x + 2, ry = y + 2, rw = cw - 4, rhh = rh - 2, rt = 3, rb = 9;
        const traceShingle = () => {
          ctx.beginPath();
          ctx.moveTo(rx + rt, ry);
          ctx.lineTo(rx + rw - rt, ry);
          ctx.quadraticCurveTo(rx + rw, ry, rx + rw, ry + rt);
          ctx.lineTo(rx + rw, ry + rhh - rb);
          ctx.quadraticCurveTo(rx + rw, ry + rhh, rx + rw - rb, ry + rhh);
          ctx.lineTo(rx + rb, ry + rhh);
          ctx.quadraticCurveTo(rx, ry + rhh, rx, ry + rhh - rb);
          ctx.lineTo(rx, ry + rt);
          ctx.quadraticCurveTo(rx, ry, rx + rt, ry);
          ctx.closePath();
        };
        traceShingle();
        ctx.fill();
        // Светлый блик сверху и тёмная тень нахлёста снизу
        ctx.fillStyle = 'rgba(255, 224, 175, 0.18)';
        ctx.fillRect(x + 5, y + 4, cw - 10, 5);
        ctx.strokeStyle = 'rgba(58, 22, 12, 0.68)';
        ctx.lineWidth = 2.2;
        traceShingle();
        ctx.stroke();
      }
    }
  }, 1, 1);

  // 5. Янтарный мёд с мягким гексагональным рисунком сот
  const honeyAmber = makeCanvasTex(256, (ctx, S) => {
    const g = ctx.createLinearGradient(0, 0, 0, S);
    g.addColorStop(0, '#ffd65a');
    g.addColorStop(0.5, '#f2a51d');
    g.addColorStop(1, '#c96f0a');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, S, S);
    // Лёгкий узор сот
    const rad = 18;
    const dx = rad * 1.5;
    const dy = rad * Math.sqrt(3);
    ctx.strokeStyle = 'rgba(255, 240, 170, 0.34)';
    ctx.lineWidth = 2;
    for (let row = -1; row < S / dy + 2; row++) {
      for (let col = -1; col < S / dx + 2; col++) {
        const cx = col * dx;
        const cy = row * dy + (col % 2 ? dy * 0.5 : 0);
        ctx.beginPath();
        for (let a = 0; a < 6; a++) {
          const ang = (Math.PI / 3) * a;
          const px = cx + Math.cos(ang) * (rad - 2);
          const py = cy + Math.sin(ang) * (rad - 2);
          if (a === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.stroke();
      }
    }
  });

  // 6. Кованое железо и латунь
  const hiveIron = makeCanvasTex(128, (ctx, S) => {
    ctx.fillStyle = '#3c4048';
    ctx.fillRect(0, 0, S, S);
    for (let i = 0; i < 60; i++) {
      ctx.fillStyle = i % 2 ? 'rgba(130, 140, 155, 0.16)' : 'rgba(18, 20, 24, 0.22)';
      ctx.beginPath();
      ctx.arc(rng() * S, rng() * S, 2 + rng() * 5, 0, Math.PI * 2);
      ctx.fill();
    }
  });

  const hiveBrass = makeCanvasTex(128, (ctx, S) => {
    const g = ctx.createLinearGradient(0, 0, S, S);
    g.addColorStop(0, '#e8c468');
    g.addColorStop(0.5, '#c49334');
    g.addColorStop(1, '#966b1e');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, S, S);
  });

  // 7. Полосатая текстура пчёлки
  const beeStripes = makeCanvasTex(128, (ctx, S) => {
    ctx.fillStyle = '#f8c62c';
    ctx.fillRect(0, 0, S, S);
    ctx.fillStyle = '#241c18';
    ctx.fillRect(0, S * 0.22, S, S * 0.16);
    ctx.fillRect(0, S * 0.50, S, S * 0.16);
    ctx.fillRect(0, S * 0.78, S, S * 0.18);
  });

  return {
    hiveCreamWood,
    hiveSageWood,
    hiveOakWood,
    hiveShingles,
    honeyAmber,
    hiveIron,
    hiveBrass,
    beeStripes
  };
}

/**
 * Улей «Домик-павильон» (Tier 1) — детализированная мультяшная 3D-модель.
 * Опора на y = 0, габариты ~1.15м × 1.52м × 1.05м.
 * Возвращает Group с userData: { honeyFillMesh, honeyDropsGroup, beesGroup }.
 */
export function buildBeehivePavilion400(makeMat, textures, options = {}) {
  const fillRatio = Math.max(0, Math.min(1, options.fillRatio ?? 0.85));
  const includeBees = options.includeBees !== false;
  const tex = textures?.apiary400 || {};

  const g = new THREE.Group();
  g.name = 'BeehivePavilion400';

  const matCream = makeMat({ color: 0xffffff, map: tex.hiveCreamWood || null });
  if (!tex.hiveCreamWood) matCream.color.setHex(0xf2e4c2);

  const matSage = makeMat({ color: 0xffffff, map: tex.hiveSageWood || null });
  if (!tex.hiveSageWood) matSage.color.setHex(0x6f9b6d);

  const matOak = makeMat({ color: 0xffffff, map: tex.hiveOakWood || null });
  if (!tex.hiveOakWood) matOak.color.setHex(0x8d5b32);

  const matRoof = makeMat({ color: 0xffffff, map: tex.hiveShingles || null });
  if (!tex.hiveShingles) matRoof.color.setHex(0xb45636);

  const matIron = makeMat({ color: 0xffffff, map: tex.hiveIron || null });
  if (!tex.hiveIron) matIron.color.setHex(0x3c4048);

  const matBrass = makeMat({ color: 0xffffff, map: tex.hiveBrass || null });
  if (!tex.hiveBrass) matBrass.color.setHex(0xd6a846);

  const matHoney = makeMat({
    color: 0xffffff,
    map: tex.honeyAmber || null,
    emissive: 0xd9820c,
    emissiveIntensity: 0.18
  });
  if (!tex.honeyAmber) matHoney.color.setHex(0xf4aa22);

  const matDarkSlot = makeMat({ color: 0x241710 });

  const matGlass = new THREE.MeshStandardMaterial({
    color: 0xdff6ff,
    transparent: true,
    opacity: 0.26,
    roughness: 0.14,
    metalness: 0.05,
    depthWrite: false
  });
  matGlass.userData = { isGlass: true };

  const matBeeBody = makeMat({ color: 0xffffff, map: tex.beeStripes || null });
  if (!tex.beeStripes) matBeeBody.color.setHex(0xf7c52d);

  const matWing = new THREE.MeshBasicMaterial({
    color: 0xf4fbff,
    transparent: true,
    opacity: 0.72,
    side: THREE.DoubleSide,
    depthWrite: false
  });

  const addBox = (w, h, d, mat, x, y, z, rx = 0, ry = 0, rz = 0, parent = g) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, rz);
    m.castShadow = true;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  };

  // === 1. ПОДСТАВКА НА 4 ТОЛСТЫХ ДУБОВЫХ НОЖКАХ (y = 0 .. 0.38) ===
  const legPositions = [
    [-0.36, -0.30],
    [0.36, -0.30],
    [-0.36, 0.30],
    [0.36, 0.30]
  ];
  const legGeo = new THREE.CylinderGeometry(0.052, 0.068, 0.38, 8);
  for (const [lx, lz] of legPositions) {
    const leg = new THREE.Mesh(legGeo, matOak);
    leg.position.set(lx, 0.19, lz);
    leg.castShadow = true;
    leg.receiveShadow = true;
    g.add(leg);

    // Кованый башмачок внизу ножки
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.071, 0.074, 0.05, 8), matIron);
    foot.position.set(lx, 0.025, lz);
    g.add(foot);
  }
  // Горизонтальные перекладины рамы
  addBox(0.76, 0.055, 0.055, matOak, 0, 0.15, 0.30);
  addBox(0.76, 0.055, 0.055, matOak, 0, 0.15, -0.30);
  addBox(0.055, 0.055, 0.64, matOak, -0.36, 0.15, 0);
  addBox(0.055, 0.055, 0.64, matOak, 0.36, 0.15, 0);

  // Платформа-дно улья
  addBox(0.92, 0.075, 0.80, matOak, 0, 0.39, 0);

  // === 2. ДВУХЪЯРУСНЫЙ КОРПУС УЛЬЯ (y = 0.43 .. 1.13) ===
  // Нижний гнездовой ярус
  addBox(0.82, 0.38, 0.70, matCream, 0, 0.62, 0);
  // Шалфейный пояс-разделитель между ярусами
  addBox(0.86, 0.055, 0.74, matSage, 0, 0.82, 0);
  // Верхний медовый магазин
  addBox(0.80, 0.28, 0.68, matCream, 0, 0.985, 0);

  // Угловые шалфейные накладки на корпус + железные уголки с заклёпками
  const cornerCoords = [
    [-0.41, -0.35],
    [0.41, -0.35],
    [-0.41, 0.35],
    [0.41, 0.35]
  ];
  for (const [cx, cz] of cornerCoords) {
    addBox(0.075, 0.69, 0.075, matSage, cx, 0.775, cz);
    // Железные накладки сверху и снизу
    addBox(0.084, 0.042, 0.084, matIron, cx, 0.48, cz);
    addBox(0.084, 0.042, 0.084, matIron, cx, 1.07, cz);
  }

  // === 3. ПРИЛЁТНАЯ ДОСКА, ЛЕТОК И КОЗЫРЁК (фасад +Z) ===
  // Тёмная щель летка
  addBox(0.36, 0.055, 0.04, matDarkSlot, 0, 0.50, 0.355);
  // Латунная задвижка-заградитель
  addBox(0.40, 0.022, 0.018, matBrass, 0, 0.535, 0.366);
  // Наклонная прилётная доска
  addBox(0.52, 0.038, 0.20, matSage, 0, 0.455, 0.44, 0.14, 0, 0);
  // Подпорки под прилётную доску
  addBox(0.045, 0.06, 0.14, matOak, -0.19, 0.425, 0.42);
  addBox(0.045, 0.06, 0.14, matOak, 0.19, 0.425, 0.42);

  // Капли свежего янтарного мёда на краю прилётной доски (видны при наполнении)
  const honeyDropsGroup = new THREE.Group();
  const dropGeo = new THREE.SphereGeometry(0.022, 10, 8);
  const dropSpots = [
    [-0.12, 0.44, 0.535, 1.0, 1.45, 0.9],
    [0.06, 0.435, 0.538, 0.85, 1.65, 0.85],
    [0.14, 0.445, 0.532, 0.72, 1.25, 0.75]
  ];
  for (const [dx, dy, dz, sx, sy, sz] of dropSpots) {
    const drop = new THREE.Mesh(dropGeo, matHoney);
    drop.position.set(dx, dy, dz);
    drop.scale.set(sx, sy, sz);
    honeyDropsGroup.add(drop);
  }
  honeyDropsGroup.visible = fillRatio >= 0.75;
  g.add(honeyDropsGroup);

  // Козырёк над летком на двух точёных кронштейнах
  addBox(0.54, 0.036, 0.18, matRoof, 0, 0.655, 0.42, 0.28, 0, 0);
  addBox(0.035, 0.11, 0.10, matOak, -0.22, 0.60, 0.38, -0.35, 0, 0);
  addBox(0.035, 0.11, 0.10, matOak, 0.22, 0.60, 0.38, -0.35, 0, 0);

  // === 4. РЕЗНАЯ ЭМБЛЕМА ПЧЁЛКИ НА ФАСАДЕ (верхний ярус, +Z) ===
  const badgeGroup = new THREE.Group();
  badgeGroup.position.set(0, 0.985, 0.355);
  // Круглый дубовый медальон с латунным ободком
  const medalRim = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.024, 18), matBrass);
  medalRim.rotation.x = Math.PI * 0.5;
  badgeGroup.add(medalRim);
  const medalFace = new THREE.Mesh(new THREE.CylinderGeometry(0.098, 0.098, 0.028, 18), matOak);
  medalFace.rotation.x = Math.PI * 0.5;
  badgeGroup.add(medalFace);
  // Объёмная пчёлка на медальоне
  const bBody = new THREE.Mesh(new THREE.SphereGeometry(0.048, 12, 10), matBeeBody);
  bBody.scale.set(0.75, 1.15, 0.55);
  bBody.position.set(0, -0.008, 0.024);
  badgeGroup.add(bBody);
  const bHead = new THREE.Mesh(new THREE.SphereGeometry(0.026, 10, 8), matDarkSlot);
  bHead.position.set(0, 0.050, 0.026);
  badgeGroup.add(bHead);
  const bWingGeo = new THREE.SphereGeometry(0.034, 10, 8);
  const bWingL = new THREE.Mesh(bWingGeo, matWing);
  bWingL.scale.set(1.25, 0.65, 0.25);
  bWingL.position.set(-0.044, 0.016, 0.026);
  bWingL.rotation.z = 0.32;
  badgeGroup.add(bWingL);
  const bWingR = new THREE.Mesh(bWingGeo, matWing);
  bWingR.scale.set(1.25, 0.65, 0.25);
  bWingR.position.set(0.044, 0.016, 0.026);
  bWingR.rotation.z = -0.32;
  badgeGroup.add(bWingR);
  g.add(badgeGroup);

  // === 5. ДВУСКАТНАЯ КРЫША С ДРАНКОЙ И КОНЬКОМ (y = 1.12 .. 1.56) ===
  // Фронтонные треугольники (спереди и сзади)
  const gableShape = new THREE.Shape();
  gableShape.moveTo(-0.44, 0);
  gableShape.lineTo(0.44, 0);
  gableShape.lineTo(0, 0.34);
  gableShape.closePath();
  const gableGeo = new THREE.ExtrudeGeometry(gableShape, { depth: 0.72, bevelEnabled: false });
  gableGeo.translate(0, 0, -0.36);
  const gableMesh = new THREE.Mesh(gableGeo, matCream);
  gableMesh.position.set(0, 1.125, 0);
  gableMesh.castShadow = true;
  gableMesh.receiveShadow = true;
  g.add(gableMesh);

  // Декоративное слуховое окошко-соты на фронтоне
  const atticHex = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.03, 6), matBrass);
  atticHex.rotation.x = Math.PI * 0.5;
  atticHex.position.set(0, 1.255, 0.362);
  g.add(atticHex);
  const atticCore = new THREE.Mesh(new THREE.CylinderGeometry(0.050, 0.050, 0.036, 6), matDarkSlot);
  atticCore.rotation.x = Math.PI * 0.5;
  atticCore.position.set(0, 1.255, 0.364);
  g.add(atticCore);

  // Два ската крыши с щедрым свесом
  const slopeAngle = Math.atan2(0.34, 0.44); // ~0.658 rad
  const slopeLen = 0.68;
  addBox(slopeLen, 0.065, 0.94, matRoof, -0.265, 1.285, 0.02, 0, 0, slopeAngle);
  addBox(slopeLen, 0.065, 0.94, matRoof, 0.265, 1.285, 0.02, 0, 0, -slopeAngle);

  // Подшивка лобовых досок (шалфейный акцент по краю скатов)
  addBox(slopeLen + 0.02, 0.038, 0.042, matSage, -0.265, 1.255, 0.475, 0, 0, slopeAngle);
  addBox(slopeLen + 0.02, 0.038, 0.042, matSage, 0.265, 1.255, 0.475, 0, 0, -slopeAngle);

  // Массивный дубовый конёк + латунные навершия
  addBox(0.11, 0.095, 0.98, matOak, 0, 1.475, 0.02);
  const finialGeo = new THREE.SphereGeometry(0.046, 12, 10);
  const finialF = new THREE.Mesh(finialGeo, matBrass);
  finialF.position.set(0, 1.50, 0.515);
  g.add(finialF);
  const finialB = new THREE.Mesh(finialGeo, matBrass);
  finialB.position.set(0, 1.50, -0.475);
  g.add(finialB);

  // === 6. ЛЕВАЯ СТОРОНА (-X): КОВАНАЯ РУЧКА И ТАБЛИЧКА ===
  const handleGroup = new THREE.Group();
  handleGroup.position.set(-0.42, 0.72, 0);
  addBox(0.03, 0.08, 0.24, matIron, 0, 0, 0, 0, 0, 0, handleGroup);
  // Дуга ручки
  const barTop = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.18, 8), matIron);
  barTop.rotation.x = Math.PI * 0.5;
  barTop.position.set(-0.055, -0.02, 0);
  handleGroup.add(barTop);
  addBox(0.055, 0.024, 0.024, matIron, -0.028, -0.01, -0.085, 0, 0, 0, handleGroup);
  addBox(0.055, 0.024, 0.024, matIron, -0.028, -0.01, 0.085, 0, 0, 0, handleGroup);
  g.add(handleGroup);

  // Деревянная бирка на верхнем ярусе слева
  addBox(0.024, 0.11, 0.18, matOak, -0.415, 0.985, 0);
  addBox(0.030, 0.075, 0.14, matBrass, -0.418, 0.985, 0);

  // === 7. ПРАВАЯ СТОРОНА (+X): СТЕКЛЯННАЯ БАНОЧКА-УРОВЕНЬ МЁДА ===
  const gaugeGroup = new THREE.Group();
  gaugeGroup.position.set(0.515, 0.72, 0.04);

  // Медная/латунная трубка от корпуса улья в крышку банки
  const pipeH = new THREE.Mesh(new THREE.CylinderGeometry(0.020, 0.020, 0.14, 10), matBrass);
  pipeH.rotation.z = Math.PI * 0.5;
  pipeH.position.set(-0.06, 0.175, 0);
  gaugeGroup.add(pipeH);
  const pipeV = new THREE.Mesh(new THREE.CylinderGeometry(0.020, 0.020, 0.07, 10), matBrass);
  pipeV.position.set(0, 0.145, 0);
  gaugeGroup.add(pipeV);

  // Крепёжные кронштейны и латунные хомуты вокруг банки
  addBox(0.11, 0.035, 0.05, matIron, -0.06, -0.145, 0, 0, 0, 0, gaugeGroup);
  addBox(0.11, 0.028, 0.05, matIron, -0.06, 0.085, 0, 0, 0, 0, gaugeGroup);
  const shelfPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.112, 0.028, 16), matOak);
  shelfPlate.position.set(0, -0.152, 0);
  gaugeGroup.add(shelfPlate);
  const clampRing = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.011, 8, 18), matBrass);
  clampRing.rotation.x = Math.PI * 0.5;
  clampRing.position.set(0, 0.085, 0);
  gaugeGroup.add(clampRing);

  // Латунная крышечка банки
  const jarCap = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.082, 0.042, 16), matBrass);
  jarCap.position.set(0, 0.125, 0);
  gaugeGroup.add(jarCap);

  // Внутренний столб янтарного мёда (масштабируется от 0 до 1)
  const maxHoneyH = 0.22;
  const honeyFillMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.076, 0.076, maxHoneyH, 16),
    matHoney
  );
  // Сдвигаем геометрию так, чтобы pivot был у дна банки
  honeyFillMesh.geometry.translate(0, maxHoneyH * 0.5, 0);
  honeyFillMesh.position.set(0, -0.132, 0);
  honeyFillMesh.scale.y = Math.max(0.02, fillRatio);
  honeyFillMesh.visible = fillRatio > 0.01;
  honeyFillMesh.renderOrder = 2;
  honeyFillMesh.userData.noOutline = true;
  gaugeGroup.add(honeyFillMesh);

  // Внешний стеклянный корпус баночки (прозрачный, без контура, чтобы мёд внутри был отлично виден)
  const jarGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.090, 0.092, 0.255, 18), matGlass);
  jarGlass.position.set(0, -0.012, 0);
  jarGlass.renderOrder = 3;
  jarGlass.userData.noOutline = true;
  gaugeGroup.add(jarGlass);

  // Деления шкалы на банке (3 маленькие латунные метки спереди)
  for (let i = 0; i < 3; i++) {
    addBox(0.028, 0.008, 0.010, matBrass, 0, -0.075 + i * 0.065, 0.092, 0, 0, 0, gaugeGroup);
  }

  g.add(gaugeGroup);

  // === 8. КРУЖАЩИЕ ПЧЁЛКИ ВОКРУГ ЛЕТКА И КРЫШИ ===
  const beesGroup = new THREE.Group();
  if (includeBees) {
    const beeSpecs = [
      { cx: 0.0, cy: 0.74, cz: 0.62, rx: 0.34, ry: 0.11, rz: 0.24, speed: 1.45, phase: 0.2, fig8: true, s: 1.0 },
      { cx: 0.08, cy: 0.92, cz: 0.56, rx: 0.42, ry: 0.14, rz: 0.28, speed: 1.18, phase: 2.1, fig8: false, s: 0.92 },
      { cx: 0.48, cy: 0.88, cz: 0.26, rx: 0.26, ry: 0.13, rz: 0.32, speed: 1.62, phase: 4.0, fig8: true, s: 0.88 },
      { cx: -0.22, cy: 1.14, cz: 0.44, rx: 0.38, ry: 0.10, rz: 0.30, speed: 1.05, phase: 5.2, fig8: false, s: 0.86 }
    ];
    for (const sp of beeSpecs) {
      const bee = new THREE.Group();
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 8), matBeeBody);
      body.rotation.x = Math.PI * 0.5;
      body.scale.set(0.85, 1.35, 0.85);
      bee.add(body);
      const wL = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 6), matWing);
      wL.scale.set(1.2, 0.25, 0.7);
      wL.position.set(-0.028, 0.024, 0.004);
      wL.rotation.z = 0.45;
      bee.add(wL);
      const wR = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 6), matWing);
      wR.scale.set(1.2, 0.25, 0.7);
      wR.position.set(0.028, 0.024, 0.004);
      wR.rotation.z = -0.45;
      bee.add(wR);
      bee.position.set(sp.cx, sp.cy, sp.cz);
      bee.scale.setScalar(sp.s);
      bee.userData = { ...sp, wL, wR };
      beesGroup.add(bee);
    }
  }
  g.add(beesGroup);

  g.userData = {
    honeyFillMesh,
    jarGlass,
    honeyDropsGroup,
    beesGroup
  };

  return g;
}

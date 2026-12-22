import * as THREE from 'three';

/**
 * Детализированная 3D-модель винтажного ярмарочного пробочного ружья «ЯРМАРКА-72» (v4.5.0).
 * - Анатомичный ореховый приклад с процедурной текстурой дерева, полупистолетной шейкой и латунным затыльником.
 * - Гравированная латунная ствольная коробка с заклёпками, рычагом взвода, курком и S-образной скобой.
 * - Воронёный ствол с открытым целиком, намушником с красной бусинкой, рифлёным цевьём и пробкой на верёвочке.
 */

function makeRng(seed = 45072) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function makeCanvasTex(width, height, drawFn, repeatX = 1, repeatY = 1) {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  drawFn(ctx, width, height);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

export function createCorkRifleTextures450() {
  const rng = makeRng(45072);

  // 1. Богатая текстура полированного орехового дерева (512x256)
  const walnutTex = makeCanvasTex(512, 256, (ctx, W, H) => {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#78401e');
    g.addColorStop(0.5, '#643216');
    g.addColorStop(1, '#4c240e');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 65; i++) {
      ctx.strokeStyle = i % 3 === 0 ? 'rgba(32,14,6,0.34)' : 'rgba(182,118,62,0.20)';
      ctx.lineWidth = 1.2 + rng() * 2.4;
      const y0 = rng() * H;
      ctx.beginPath();
      ctx.moveTo(0, y0);
      ctx.bezierCurveTo(
        W * 0.33, y0 + (rng() - 0.5) * 28,
        W * 0.66, y0 + (rng() - 0.5) * 28,
        W, y0 + (rng() - 0.5) * 14
      );
      ctx.stroke();
    }
    // Тёплый лаковый блик
    const sheen = ctx.createLinearGradient(0, H * 0.15, 0, H * 0.55);
    sheen.addColorStop(0, 'rgba(255,210,150,0.0)');
    sheen.addColorStop(0.5, 'rgba(255,210,150,0.12)');
    sheen.addColorStop(1, 'rgba(255,210,150,0.0)');
    ctx.fillStyle = sheen;
    ctx.fillRect(0, 0, W, H);
  }, 1, 1);

  // 2. Гравированная винтажная латунь для ресивера (256x128)
  const brassEngraveTex = makeCanvasTex(256, 128, (ctx, W, H) => {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#eac15a');
    g.addColorStop(0.45, '#d69e2e');
    g.addColorStop(1, '#a97218');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    // Орнаментальная гравированная рамка
    ctx.strokeStyle = 'rgba(72,40,10,0.68)';
    ctx.lineWidth = 4;
    ctx.strokeRect(14, 14, W - 28, H - 28);
    ctx.lineWidth = 2;
    ctx.strokeRect(22, 22, W - 44, H - 44);

    // Винтажные завитки по углам и звезда в центре
    for (const [cx, cy] of [[42, 42], [W - 42, 42], [42, H - 42], [W - 42, H - 42]]) {
      ctx.beginPath();
      ctx.arc(cx, cy, 10, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(W * 0.5 - 26, H * 0.5);
    ctx.lineTo(W * 0.5, H * 0.5 - 16);
    ctx.lineTo(W * 0.5 + 26, H * 0.5);
    ctx.lineTo(W * 0.5, H * 0.5 + 16);
    ctx.closePath();
    ctx.stroke();
  }, 1, 1);

  return { walnutTex, brassEngraveTex };
}

function addMesh(parent, geo, mat, pos = [0, 0, 0], rot = [0, 0, 0], scale = [1, 1, 1]) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(pos[0], pos[1], pos[2]);
  m.rotation.set(rot[0], rot[1], rot[2]);
  m.scale.set(scale[0], scale[1], scale[2]);
  parent.add(m);
  return m;
}

export function buildCorkRifle450(matFn, textures = null) {
  const tex = textures || createCorkRifleTextures450() || {};
  const root = new THREE.Group();
  root.name = 'cork_rifle_450';

  const walnutMat = matFn({ map: tex.walnutTex || null, color: tex.walnutTex ? 0xffffff : 0x6f3c1e, roughness: 0.48 });
  const darkWalnutMat = matFn({ color: 0x43200d, roughness: 0.58 });
  const gunmetalMat = matFn({ color: 0x2b313b, roughness: 0.32, metalness: 0.68 });
  const steelMat = matFn({ color: 0x4b5360, roughness: 0.28, metalness: 0.72 });
  const brassMat = matFn({ color: 0xdfa635, roughness: 0.26, metalness: 0.72 });
  const brassEngravedMat = matFn({ map: tex.brassEngraveTex || null, color: tex.brassEngraveTex ? 0xffffff : 0xdfa635, roughness: 0.28, metalness: 0.68 });
  const redSightMat = matFn({ color: 0xef4444, emissive: 0xaa1111, emissiveIntensity: 0.55, roughness: 0.25 });
  const corkMat = matFn({ color: 0xc9965b, roughness: 0.85 });
  const stringMat = matFn({ color: 0xefe3c8, roughness: 0.88 });

  // Ствол направлен вдоль -Z (стандарт камеры от 1-го лица)
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  // 1. Анатомичный ореховый приклад (классический силуэт без «бульбы», плавная шейка + гребень)
  const stockShape = new THREE.Shape();
  stockShape.moveTo(0.0, 0.028);                        // верхний стык с ресивером
  stockShape.quadraticCurveTo(0.055, 0.025, 0.11, 0.014); // плавный спуск к шейке
  stockShape.quadraticCurveTo(0.18, 0.018, 0.34, 0.008);  // верхний гребень приклада
  stockShape.lineTo(0.365, -0.108);                       // задний срез под затыльник
  stockShape.quadraticCurveTo(0.24, -0.072, 0.145, -0.044); // нижняя линия приклада
  stockShape.quadraticCurveTo(0.10, -0.036, 0.072, -0.062); // аккуратная полупистолетная пятка
  stockShape.quadraticCurveTo(0.052, -0.066, 0.035, -0.036); // выемка под палец
  stockShape.lineTo(0.0, -0.022);                         // нижний стык с ресивером
  stockShape.closePath();

  const stockGeo = new THREE.ExtrudeGeometry(stockShape, {
    depth: 0.040,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.007,
    bevelSegments: 3
  });
  stockGeo.translate(0, 0, -0.020);
  // Поворачиваем так, чтобы +X формы стал +Z (назад к плечу)
  addMesh(bodyGroup, stockGeo, walnutMat, [0, -0.004, 0.065], [0, -Math.PI * 0.5, 0]);

  // Латунный затыльник приклада (повторяет угол среза) + два винтика
  addMesh(bodyGroup, new THREE.BoxGeometry(0.052, 0.124, 0.015), brassMat, [0, -0.054, 0.425], [0.20, 0, 0]);
  addMesh(bodyGroup, new THREE.SphereGeometry(0.006, 8, 6), steelMat, [0, -0.018, 0.431]);
  addMesh(bodyGroup, new THREE.SphereGeometry(0.006, 8, 6), steelMat, [0, -0.092, 0.416]);
  // Латунная накладка на пятку полупистолетной рукоятки
  addMesh(bodyGroup, new THREE.BoxGeometry(0.044, 0.010, 0.032), brassMat, [0, -0.070, 0.128], [0.25, 0, 0]);

  // 2. Гравированная латунная ствольная коробка (ресивер) + верхняя крышка + окно
  addMesh(bodyGroup, new THREE.BoxGeometry(0.050, 0.058, 0.168), brassEngravedMat, [0, 0.006, -0.015]);
  addMesh(bodyGroup, new THREE.CylinderGeometry(0.025, 0.025, 0.168, 12), brassMat, [0, 0.032, -0.015], [Math.PI * 0.5, 0, 0]);
  // Тёмная прорезь окна затвора сверху
  addMesh(bodyGroup, new THREE.BoxGeometry(0.022, 0.012, 0.065), gunmetalMat, [0.008, 0.054, -0.015]);
  // Скошенная передняя муфта ствола
  addMesh(bodyGroup, new THREE.CylinderGeometry(0.021, 0.026, 0.048, 12), brassMat, [0, 0.033, -0.118], [Math.PI * 0.5, 0, 0]);
  // Боковой латунный рычаг взвода справа
  addMesh(bodyGroup, new THREE.CylinderGeometry(0.0055, 0.0055, 0.038, 8), steelMat, [0.036, 0.028, -0.012], [0, 0, Math.PI * 0.5]);
  addMesh(bodyGroup, new THREE.SphereGeometry(0.012, 10, 8), brassMat, [0.056, 0.028, -0.012]);
  // Декоративные винты на ресивере
  for (const sx of [-1, 1]) {
    for (const [ry, rz] of [[0.018, -0.062], [-0.008, -0.062], [0.018, 0.032], [-0.008, 0.032]]) {
      addMesh(bodyGroup, new THREE.SphereGeometry(0.0048, 8, 6), steelMat, [sx * 0.026, ry, rz]);
    }
  }

  // Спусковая скоба, спусковой крючок и взводной курок
  addMesh(bodyGroup, new THREE.TorusGeometry(0.029, 0.0048, 8, 16, Math.PI), brassMat, [0, -0.028, 0.022], [0, Math.PI * 0.5, Math.PI]);
  addMesh(bodyGroup, new THREE.BoxGeometry(0.007, 0.025, 0.009), steelMat, [0, -0.034, 0.024], [0.28, 0, 0]);
  // Взводной курок с насечкой
  addMesh(bodyGroup, new THREE.BoxGeometry(0.013, 0.032, 0.017), steelMat, [0, 0.056, 0.052], [-0.48, 0, 0]);
  addMesh(bodyGroup, new THREE.CylinderGeometry(0.008, 0.008, 0.016, 8), brassMat, [0, 0.070, 0.064], [0, 0, Math.PI * 0.5]);

  // 3. Воронёный ствол + нижняя трубка + латунные хомуты
  addMesh(bodyGroup, new THREE.CylinderGeometry(0.0165, 0.021, 0.62, 14), gunmetalMat, [0, 0.035, -0.42], [Math.PI * 0.5, 0, 0]);
  // Дульный латунный раструб (для пробки!)
  addMesh(bodyGroup, new THREE.CylinderGeometry(0.025, 0.0185, 0.048, 14), brassMat, [0, 0.035, -0.735], [Math.PI * 0.5, 0, 0]);
  addMesh(bodyGroup, new THREE.TorusGeometry(0.024, 0.004, 8, 14), brassMat, [0, 0.035, -0.755]);
  // Нижняя трубка магазина
  addMesh(bodyGroup, new THREE.CylinderGeometry(0.0115, 0.0115, 0.54, 10), steelMat, [0, 0.006, -0.38], [Math.PI * 0.5, 0, 0]);
  // Латунный хомут у конца ствола + колечко для привязи верёвочки
  addMesh(bodyGroup, new THREE.BoxGeometry(0.038, 0.056, 0.024), brassMat, [0, 0.020, -0.60]);
  addMesh(bodyGroup, new THREE.TorusGeometry(0.008, 0.0025, 6, 10), brassMat, [0, -0.012, -0.60], [0, Math.PI * 0.5, 0]);

  // 4. Открытый целик (U-образная прорезь) и мушка в защитном кольце с красной бусинкой
  addMesh(bodyGroup, new THREE.BoxGeometry(0.034, 0.010, 0.024), gunmetalMat, [0, 0.056, -0.155]);
  addMesh(bodyGroup, new THREE.BoxGeometry(0.009, 0.016, 0.018), gunmetalMat, [-0.012, 0.066, -0.155]);
  addMesh(bodyGroup, new THREE.BoxGeometry(0.009, 0.016, 0.018), gunmetalMat, [0.012, 0.066, -0.155]);
  // Мушка + защитное кольцо-намушник + красная бусинка
  addMesh(bodyGroup, new THREE.BoxGeometry(0.008, 0.022, 0.014), brassMat, [0, 0.058, -0.69]);
  addMesh(bodyGroup, new THREE.TorusGeometry(0.019, 0.0032, 8, 16), gunmetalMat, [0, 0.068, -0.69]);
  addMesh(bodyGroup, new THREE.SphereGeometry(0.0072, 10, 8), redSightMat, [0, 0.070, -0.69]);

  // 5. Подвижное рифлёное ореховое цевьё с латунными обжимными кольцами
  const pumpGroup = new THREE.Group();
  pumpGroup.position.set(0, 0.005, -0.34);
  addMesh(pumpGroup, new THREE.CylinderGeometry(0.025, 0.027, 0.22, 12), walnutMat, [0, 0, 0], [Math.PI * 0.5, 0, 0]);
  for (let i = -3; i <= 3; i++) {
    addMesh(pumpGroup, new THREE.TorusGeometry(0.0265, 0.0032, 6, 12), darkWalnutMat, [0, 0, i * 0.026]);
  }
  addMesh(pumpGroup, new THREE.CylinderGeometry(0.027, 0.027, 0.016, 12), brassMat, [0, 0, -0.112], [Math.PI * 0.5, 0, 0]);
  addMesh(pumpGroup, new THREE.CylinderGeometry(0.028, 0.028, 0.016, 12), brassMat, [0, 0, 0.112], [Math.PI * 0.5, 0, 0]);
  bodyGroup.add(pumpGroup);

  // 6. Дубовая пробка в дуле + естественно провисающая дугой верёвочка (TubeGeometry)
  const corkGroup = new THREE.Group();
  corkGroup.position.set(0, 0.035, -0.768);
  addMesh(corkGroup, new THREE.CylinderGeometry(0.022, 0.016, 0.046, 12), corkMat, [0, 0, 0], [Math.PI * 0.5, 0, 0]);
  addMesh(corkGroup, new THREE.CylinderGeometry(0.0235, 0.022, 0.010, 12), brassMat, [0, 0, -0.022], [Math.PI * 0.5, 0, 0]);
  addMesh(corkGroup, new THREE.TorusGeometry(0.007, 0.0022, 6, 10), brassMat, [0, -0.016, -0.008], [0, Math.PI * 0.5, 0]);
  bodyGroup.add(corkGroup);

  const ropeCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.014, -0.602),
    new THREE.Vector3(0, -0.048, -0.665),
    new THREE.Vector3(0, -0.042, -0.728),
    new THREE.Vector3(0, 0.016, -0.774)
  ]);
  const stringMesh = addMesh(bodyGroup, new THREE.TubeGeometry(ropeCurve, 14, 0.0032, 6, false), stringMat);

  root.userData.rifleParts = {
    bodyGroup,
    pumpGroup,
    corkGroup,
    stringMesh,
    recoilT: 0
  };
  return root;
}

export function applyCorkRifleAnim450(rifle, recoilT = 0) {
  const rp = rifle?.userData?.rifleParts;
  if (!rp) return;
  const t = Math.max(0, Math.min(1, recoilT));
  const kick = Math.sin(t * Math.PI);
  rp.bodyGroup.position.z = kick * 0.075;
  rp.bodyGroup.rotation.x = kick * 0.16;
  const pumpPhase = t > 0.35 ? Math.sin(((t - 0.35) / 0.65) * Math.PI) : 0;
  rp.pumpGroup.position.z = -0.34 + pumpPhase * 0.072;
  const pop = t < 0.55 ? Math.sin((t / 0.55) * Math.PI) : 0;
  rp.corkGroup.position.z = -0.768 - pop * 0.24;
  rp.corkGroup.rotation.x = pop * 0.55;
  rp.stringMesh.scale.z = 1 + pop * 0.38;
}

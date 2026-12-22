import * as THREE from 'three';
import { mergeStaticGroupByMaterial, freezeStaticMatrices } from '../render/StaticBatcher.js';

/**
 * Золотая Жатва 3D v3.5.0 — Детализированный солнечный пляж, камыши, фонарь на пирсе,
 * зона отдыха (лодка, зонт, шезлонг, полотенце с аксессуарами, ведёрко, замок, флора)
 * и живая 5-слойная анимированная вода озера (совместимо с WebGL и WebGPU/TSL).
 */

function makeAdapter(makeMat, textures300, prefix) {
  const baseMat = textures300.createMatFactory(makeMat, prefix);
  return function mat(hex, texId = 0, opts = {}) {
    const flags = opts.flags || 0;
    const adapted = {
      rep: opts.rep,
      opacity: opts.opacity,
      doubleSide: opts.doubleSide,
    };
    if (flags & 1) {
      adapted.emissive = hex === 0xffffff ? 0xffb84d : hex;
      adapted.emissiveIntensity = 1.05;
    }
    const m = baseMat(hex, texId, adapted);
    if (flags & 2) {
      m.userData = m.userData || {};
      m.userData.noOutline = true;
    }
    return m;
  };
}

// Органичная волнистая береговая линия озера (масштабирована под LAKE_ZONE.waterRadius = 9.8)
export function beachShoreRadiusAt(angle, baseR = 9.8) {
  return baseR
    + Math.sin(angle * 2.0 + 0.6) * 0.68
    + Math.cos(angle * 3.0 - 0.8) * 0.44
    + Math.sin(angle * 5.0 + 1.2) * 0.22;
}

// Волновая высота живой 3D-воды в локальных координатах озера
export function evalLivingWaterY(x, z, elapsed, baseR = 9.8) {
  const p = elapsed * 2.05;
  const w1 = Math.sin(x * 0.56 + z * 0.34 + p) * 0.028;
  const w2 = Math.cos(x * 0.40 - z * 0.68 - p * 0.85) * 0.020;
  const w3 = Math.sin(Math.hypot(x, z) * 0.85 - p * 1.45) * 0.011;
  const ang = Math.atan2(z, x);
  const rEdge = beachShoreRadiusAt(ang, baseR);
  const r = Math.hypot(x, z);
  const shoreFade = Math.max(0.0, Math.min(1.0, (rEdge - r) / 2.2));
  return 0.145 + (w1 + w2 + w3) * (0.28 + 0.72 * shoreFade);
}

// Органичное кольцо с правильными нормалями +Y (CCW сверху)
function buildOrganicRingGeo(rInnerFn, rOuterFn, yInner, yOuter, segs = 56, uvScale = 0.14) {
  const positions = [];
  const uvs = [];
  const indices = [];
  for (let i = 0; i <= segs; i++) {
    const a = (i / segs) * Math.PI * 2.0;
    const ca = Math.cos(a), sa = Math.sin(a);
    const r0 = rInnerFn(a), r1 = rOuterFn(a);
    positions.push(ca * r0, yInner, sa * r0);
    uvs.push(ca * r0 * uvScale + 0.5, sa * r0 * uvScale + 0.5);
    positions.push(ca * r1, yOuter, sa * r1);
    uvs.push(ca * r1 * uvScale + 0.5, sa * r1 * uvScale + 0.5);
  }
  for (let i = 0; i < segs; i++) {
    const i00 = i * 2;
    const i01 = i * 2 + 1;
    const i10 = (i + 1) * 2;
    const i11 = (i + 1) * 2 + 1;
    indices.push(i00, i11, i01);
    indices.push(i00, i10, i11);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function buildWaterLilyMesh(lilyMat, petalMat, centerMat, scale = 1.0, hasFlower = true) {
  const g = new THREE.Group();
  const shape = new THREE.Shape();
  const r = 0.44 * scale;
  shape.moveTo(0, 0);
  const startA = 0.24, endA = Math.PI * 2.0 - 0.24;
  for (let i = 0; i <= 16; i++) {
    const a = startA + (i / 16) * (endA - startA);
    shape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  shape.closePath();
  const padGeo = new THREE.ExtrudeGeometry(shape, { depth: 0.022, bevelEnabled: false });
  padGeo.rotateX(-Math.PI * 0.5);
  const pos = padGeo.attributes.position;
  const uv = padGeo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    uv.setXY(i, pos.getX(i) / (r * 2.0) + 0.5, pos.getZ(i) / (r * 2.0) + 0.5);
  }
  const padMesh = new THREE.Mesh(padGeo, lilyMat);
  padMesh.userData.noOutline = true;
  g.add(padMesh);

  if (hasFlower) {
    const fl = new THREE.Group();
    fl.position.set(-0.04 * scale, 0.026, 0.02 * scale);
    for (let tier = 0; tier < 2; tier++) {
      const cnt = tier === 0 ? 7 : 5;
      const rad = (tier === 0 ? 0.105 : 0.068) * scale;
      const tilt = tier === 0 ? 0.72 : 0.38;
      for (let k = 0; k < cnt; k++) {
        const a = (k / cnt) * Math.PI * 2 + tier * 0.45;
        const p = new THREE.Mesh(new THREE.SphereGeometry(0.056 * scale, 6, 5), petalMat);
        p.scale.set(0.55, 1.35, 0.35);
        p.position.set(Math.cos(a) * rad, 0.052 * scale, Math.sin(a) * rad);
        p.rotation.y = -a + Math.PI * 0.5;
        p.rotation.x = tilt;
        p.userData.noOutline = true;
        fl.add(p);
      }
    }
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.05 * scale, 6, 5), centerMat);
    core.position.y = 0.065 * scale;
    core.userData.noOutline = true;
    fl.add(core);
    g.add(fl);
  }
  return g;
}

function buildSparkleStarMesh(sparkleMat, size = 0.22) {
  const s = new THREE.Shape();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const r = i % 2 === 0 ? size : size * 0.24;
    if (i === 0) s.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else s.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: false });
  geo.rotateX(-Math.PI * 0.5);
  const mesh = new THREE.Mesh(geo, sparkleMat);
  mesh.userData.noOutline = true;
  mesh.userData.noShadow = true;
  return mesh;
}


export function buildBeachAndLake350(makeMat, textures300, outlineMgr, LAKE_ZONE, distanceCulledGroups = []) {
  const lx = LAKE_ZONE.x;
  const lz = LAKE_ZONE.z;
  const waterR = LAKE_ZONE.waterRadius || 9.8;
  const shoreR = LAKE_ZONE.shoreRadius || 14.6;

  const matReeds = makeAdapter(makeMat, textures300, 'reeds350');
  const matLantern = makeAdapter(makeMat, textures300, 'lantern350');
  const matProps = makeAdapter(makeMat, textures300, 'bprops350');
  const matTowel = makeAdapter(makeMat, textures300, 'towel350');
  const matWater = makeAdapter(makeMat, textures300, 'water350');
  const matSand = makeAdapter(makeMat, textures300, 'sand350');

  // --- Локальные фабрики одобренных моделей ---

  function createArchedBladeGeometry(length = 0.95, baseWidth = 0.088, arch = 0.34, droop = 0.16, segs = 8) {
    const positions = [];
    const uvs = [];
    const indices = [];

    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const wProfile = Math.sin(Math.pow(1.0 - t, 0.78) * Math.PI * 0.85 + 0.15) * (1.0 - 0.88 * t * t);
      const halfW = Math.max(0.004, baseWidth * 0.5 * wProfile);
      const thickness = Math.max(0.003, 0.015 * (1.0 - t * 0.75));

      const y = length * (t - droop * t * t * t);
      const z = arch * (t * t * 1.15);

      positions.push(
        -halfW, y, z,
        0, y + thickness * 0.35, z - thickness,
        halfW, y, z,
        0, y - thickness * 0.35, z + thickness
      );
      uvs.push(
        0.0, t,
        0.5, t,
        1.0, t,
        0.5, t
      );
    }

    for (let i = 0; i < segs; i++) {
      const a = i * 4;
      const b = (i + 1) * 4;
      for (let k = 0; k < 4; k++) {
        const kNext = (k + 1) % 4;
        indices.push(a + k, b + k, b + kNext);
        indices.push(a + k, b + kNext, a + kNext);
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
   * Создаёт заострённый волокнистый пучок/пёрышко пуха (вместо гладких сфер!).
   * Вытянутая, слегка изогнутая и гранёная форма капли-пёрышка, уходящая от стебля по ветру.
   */
  function createFluffTuftGeometry(length = 0.15, width = 0.055, curl = 0.045, segs = 5) {
    const positions = [];
    const uvs = [];
    const indices = [];
    const ringPts = 6;

    for (let i = 0; i <= segs; i++) {
      const t = i / segs; // 0 = основание у початка, 1 = пушистый кончик
      // Расширяется в первой трети, затем сужается в мягкий пушистый «хвост»
      const rProf = Math.sin(Math.pow(t, 0.65) * Math.PI) * 0.95 + (1.0 - t) * 0.18;
      const rad = Math.max(0.004, width * 0.5 * rProf);
      const y = length * t;
      const z = curl * (t * t);

      for (let j = 0; j < ringPts; j++) {
        const a = (j / ringPts) * Math.PI * 2;
        // Лёгкая «лохматость» по окружности (чередование радиуса)
        const jag = (j % 2 === 0 ? 1.15 : 0.82);
        const px = Math.cos(a) * rad * jag;
        const pz = z + Math.sin(a) * rad * jag * 0.78;
        positions.push(px, y, pz);
        uvs.push(j / ringPts, t);
      }
    }

    for (let i = 0; i < segs; i++) {
      const rowA = i * ringPts;
      const rowB = (i + 1) * ringPts;
      for (let j = 0; j < ringPts; j++) {
        const jNext = (j + 1) % ringPts;
        indices.push(rowA + j, rowB + j, rowB + jNext);
        indices.push(rowA + j, rowB + jNext, rowA + jNext);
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
   * Органичная прибрежная кочка с корнями, мшистым холмиком, мелкой галькой и короткой травкой (вместо плоской «шайбы»).
   */
  function addOrganicShoreMound(parent, moundMat, stoneMat, grassMat, scale = 1.0) {
    const g = new THREE.Group();
    parent.add(g);

    // Главный мягкий холмик
    const main = new THREE.Mesh(new THREE.DodecahedronGeometry(0.28 * scale, 1), moundMat);
    main.scale.set(1.25, 0.34, 1.18);
    main.position.y = 0.04 * scale;
    g.add(main);

    // 2 боковых неровных комка-корешка
    const sub1 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.18 * scale, 1), moundMat);
    sub1.scale.set(1.2, 0.32, 1.05);
    sub1.position.set(0.18 * scale, 0.03 * scale, 0.12 * scale);
    sub1.rotation.y = 0.9;
    g.add(sub1);

    const sub2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.16 * scale, 1), moundMat);
    sub2.scale.set(1.15, 0.30, 1.1);
    sub2.position.set(-0.17 * scale, 0.028 * scale, -0.10 * scale);
    sub2.rotation.y = -1.2;
    g.add(sub2);

    // Пара мелких прибрежных камушков у корней
    const peb1 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.085 * scale, 1), stoneMat);
    peb1.scale.set(1.15, 0.62, 0.95);
    peb1.position.set(-0.22 * scale, 0.045 * scale, 0.14 * scale);
    peb1.rotation.y = 0.5;
    g.add(peb1);

    const peb2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.065 * scale, 1), stoneMat);
    peb2.scale.set(1.1, 0.58, 0.9);
    peb2.position.set(0.23 * scale, 0.038 * scale, -0.11 * scale);
    peb2.rotation.y = 1.8;
    g.add(peb2);

    // 6 коротких прикорневых травинок-пучков
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.35;
      const tuft = new THREE.Mesh(
        createArchedBladeGeometry(0.26 * scale, 0.045 * scale, 0.14 * scale, 0.25, 4),
        grassMat
      );
      tuft.position.set(Math.sin(a) * 0.20 * scale, 0.04 * scale, Math.cos(a) * 0.20 * scale);
      tuft.rotation.y = a;
      tuft.rotation.x = 0.38;
      g.add(tuft);
    }
  }

  /**
   * Изогнутый текстурированный стебель рогоза с узелками и детализированным початком.
   * state: 'classic' | 'young' | 'burst' | 'half_burst'
   */
  function addCattailStalk(parent, {
    x = 0, z = 0, y0 = 0.04,
    height = 1.45,
    lean = 0.16,
    rotY = 0,
    headScale = 1.0,
    state = 'classic',
    stemMat, nodeMat, headMat, tipMat, fluffMat
  }) {
    const g = new THREE.Group();
    g.position.set(x, y0, z);
    g.rotation.y = rotY;
    parent.add(g);

    const evalPt = (t) => ({
      x: lean * (t * t * 1.25),
      y: height * (t - 0.05 * t * t * t)
    });

    // 4 сегмента стебля с текстурой волокон (texId = 4)
    const ts = [0.0, 0.22, 0.45, 0.67, 0.86];
    for (let i = 0; i < ts.length - 1; i++) {
      const pA = evalPt(ts[i]);
      const pB = evalPt(ts[i + 1]);
      const dx = pB.x - pA.x;
      const dy = pB.y - pA.y;
      const len = Math.hypot(dx, dy);
      const rBot = (0.028 - i * 0.0032) * (state === 'young' ? 0.86 : 1.0);
      const rTop = (0.025 - i * 0.0032) * (state === 'young' ? 0.86 : 1.0);
      const seg = new THREE.Mesh(
        new THREE.CylinderGeometry(rTop, rBot, len * 1.04, 8),
        stemMat
      );
      seg.position.set((pA.x + pB.x) * 0.5, (pA.y + pB.y) * 0.5, 0);
      seg.rotation.z = -Math.atan2(dx, dy);
      g.add(seg);

      // Аккуратный узелок-кольцо
      if (i === 1 || i === 2) {
        const node = new THREE.Mesh(
          new THREE.TorusGeometry(rTop * 1.06, 0.006, 5, 8),
          nodeMat
        );
        node.position.set(pB.x, pB.y, 0);
        node.rotation.x = Math.PI * 0.5;
        node.rotation.y = Math.atan2(dx, dy);
        g.add(node);
      }
    }

    // Початок на t = 0.79
    const pHead = evalPt(0.79);
    const pPrev = evalPt(0.68);
    const pTop = evalPt(0.92);
    const ang = Math.atan2(pTop.x - pPrev.x, pTop.y - pPrev.y);

    const headGroup = new THREE.Group();
    headGroup.position.set(pHead.x, pHead.y, 0);
    headGroup.rotation.z = -ang;
    g.add(headGroup);

    const hLen = (state === 'young' ? 0.21 : 0.29) * headScale;
    const hRad = (state === 'young' ? 0.044 : 0.056) * headScale;

    // Воротничок под початком
    const collar = new THREE.Mesh(
      new THREE.CylinderGeometry(hRad * 0.64, hRad * 0.36, 0.036, 8),
      nodeMat
    );
    collar.position.y = -hLen * 0.52;
    headGroup.add(collar);

    if (state === 'burst' || state === 'half_burst') {
      // Расщеплённый зрелый початок: нижняя часть целая, а верхняя/боковая растрескалась и выпускает волокнистые пёрышки пуха!
      const intactFrac = state === 'burst' ? 0.52 : 0.68;
      const intactLen = hLen * 0.74 * intactFrac;
      const intactBotY = -hLen * 0.37;

      const lowerBody = new THREE.Mesh(
        new THREE.CylinderGeometry(hRad * 1.04, hRad * 1.00, intactLen, 10),
        headMat
      );
      lowerBody.position.y = intactBotY + intactLen * 0.5;
      headGroup.add(lowerBody);

      const capBot = new THREE.Mesh(new THREE.SphereGeometry(hRad * 1.00, 10, 6), headMat);
      capBot.position.y = intactBotY;
      capBot.scale.set(1.0, 0.72, 1.0);
      headGroup.add(capBot);

      // Оголённый внутренний стерженёк початка в зоне разрыва
      const coreH = hLen * 0.76;
      const core = new THREE.Mesh(
        new THREE.CylinderGeometry(0.011 * headScale, 0.015 * headScale, coreH, 6),
        tipMat
      );
      core.position.y = intactBotY + coreH * 0.5;
      headGroup.add(core);

      // Остаток коричневой макушки сверху (у half_burst побольше, у burst — маленькая шапочка-лохмотье)
      const topRemY = intactBotY + hLen * 0.68;
      const topRem = new THREE.Mesh(
        new THREE.CylinderGeometry(hRad * 0.76, hRad * 0.88, hLen * (state === 'burst' ? 0.14 : 0.22), 9),
        headMat
      );
      topRem.position.set(-0.008 * headScale, topRemY, 0);
      topRem.rotation.z = 0.12;
      headGroup.add(topRem);

      // 3–4 отогнутых рваных коричневых «чешуйки» оболочки по краю трещины
      const peelY = intactBotY + intactLen;
      for (let k = 0; k < 4; k++) {
        const pa = k * 1.55 + 0.3;
        const peel = new THREE.Mesh(
          new THREE.ConeGeometry(hRad * 0.36, 0.085 * headScale, 5),
          headMat
        );
        peel.position.set(Math.cos(pa) * hRad * 0.72, peelY + 0.018 * headScale, Math.sin(pa) * hRad * 0.72);
        peel.rotation.z = -Math.cos(pa) * 0.68;
        peel.rotation.x = Math.sin(pa) * 0.68;
        headGroup.add(peel);
      }

      // Скульптурные волокнистые пёрышки пуха (feathered wisps), выдуваемые ветром в +X!
      const tuftSpecs = state === 'burst'
        ? [
            { y: 0.015, rotY: 0.15, tiltZ: -0.92, len: 0.19, w: 0.072, curl: 0.04 },
            { y: 0.055, rotY: 0.55, tiltZ: -1.08, len: 0.22, w: 0.076, curl: 0.055 },
            { y: 0.095, rotY: -0.35, tiltZ: -0.86, len: 0.18, w: 0.068, curl: 0.045 },
            { y: 0.035, rotY: -0.85, tiltZ: -0.72, len: 0.15, w: 0.062, curl: 0.035 },
            { y: 0.075, rotY: 1.25, tiltZ: -0.65, len: 0.14, w: 0.058, curl: 0.03 },
            { y: 0.115, rotY: 0.10, tiltZ: -0.52, len: 0.15, w: 0.056, curl: 0.035 },
            { y: 0.005, rotY: 2.30, tiltZ: -0.58, len: 0.12, w: 0.052, curl: 0.025 },
          ]
        : [
            { y: 0.045, rotY: 0.20, tiltZ: -0.95, len: 0.16, w: 0.062, curl: 0.04 },
            { y: 0.080, rotY: -0.40, tiltZ: -0.82, len: 0.14, w: 0.056, curl: 0.035 },
            { y: 0.060, rotY: 0.95, tiltZ: -0.68, len: 0.12, w: 0.050, curl: 0.03 },
          ];

      for (const tf of tuftSpecs) {
        const tuft = new THREE.Mesh(
          createFluffTuftGeometry(tf.len * headScale, tf.w * headScale, tf.curl * headScale, 5),
          fluffMat
        );
        tuft.position.set(0.012 * headScale, intactBotY + intactLen + tf.y * headScale - 0.02, 0);
        tuft.rotation.y = tf.rotY;
        tuft.rotation.z = tf.tiltZ;
        headGroup.add(tuft);
      }

      // 2 крошечных оторвавшихся пушинки-пёрышка, летящих по ветру рядом с початком
      if (state === 'burst') {
        const wisp1 = new THREE.Mesh(createFluffTuftGeometry(0.065 * headScale, 0.026 * headScale, 0.015, 4), fluffMat);
        wisp1.position.set(0.24 * headScale, intactBotY + intactLen + 0.10 * headScale, 0.05 * headScale);
        wisp1.rotation.z = -1.25;
        wisp1.rotation.y = 0.4;
        headGroup.add(wisp1);

        const wisp2 = new THREE.Mesh(createFluffTuftGeometry(0.050 * headScale, 0.022 * headScale, 0.012, 4), fluffMat);
        wisp2.position.set(0.19 * headScale, intactBotY + intactLen + 0.19 * headScale, -0.04 * headScale);
        wisp2.rotation.z = -1.05;
        wisp2.rotation.y = -0.3;
        headGroup.add(wisp2);
      }
    } else {
      // Цельный бархатный початок (classic / young)
      const bodyLen = hLen * 0.72;
      const headBody = new THREE.Mesh(
        new THREE.CylinderGeometry(hRad * 0.96, hRad * 1.02, bodyLen, 12),
        headMat
      );
      headGroup.add(headBody);

      const capTop = new THREE.Mesh(new THREE.SphereGeometry(hRad * 0.96, 12, 7), headMat);
      capTop.position.y = bodyLen * 0.5;
      capTop.scale.set(1.0, 0.75, 1.0);
      headGroup.add(capTop);

      const capBot = new THREE.Mesh(new THREE.SphereGeometry(hRad * 1.02, 12, 7), headMat);
      capBot.position.y = -bodyLen * 0.5;
      capBot.scale.set(1.0, 0.72, 1.0);
      headGroup.add(capBot);
    }

    // Тонкий острый шпиль сверху
    const spikeLen = (state === 'young' ? 0.14 : 0.18) * headScale;
    const spike = new THREE.Mesh(
      new THREE.ConeGeometry(0.011, spikeLen, 6),
      tipMat
    );
    spike.position.y = hLen * 0.36 + hRad * 0.55 + spikeLen * 0.45;
    headGroup.add(spike);
  }

  /**
   * Вариант 1: Классический пышный рогоз (~1.55 м)
   */
  function buildReedVariant1_Classic() {
    const root = new THREE.Group();
    const moundMat = matReeds(0xffffff, 9);
    const stoneMat = matReeds(0xffffff, 6);
    const stemMat = matReeds(0xffffff, 4);
    const nodeMat = matReeds(0xd8e8a8, 4);
    const headMat = matReeds(0xffffff, 1);
    const tipMat = matReeds(0xc4b262, 4);
    const leafMat = matReeds(0xffffff, 2);

    addOrganicShoreMound(root, moundMat, stoneMat, leafMat, 1.0);

    const stalks = [
      { x: 0.00, z: 0.00, height: 1.56, lean: 0.13, rotY: 0.35, headScale: 1.06 },
      { x: -0.11, z: 0.08, height: 1.38, lean: 0.20, rotY: 2.35, headScale: 0.96 },
      { x: 0.12, z: 0.07, height: 1.44, lean: 0.19, rotY: -0.55, headScale: 1.00 },
      { x: -0.08, z: -0.11, height: 1.24, lean: 0.22, rotY: 3.85, headScale: 0.90 },
      { x: 0.10, z: -0.10, height: 1.30, lean: 0.21, rotY: -2.05, headScale: 0.94 },
    ];
    for (const s of stalks) {
      addCattailStalk(root, { ...s, stemMat, nodeMat, headMat, tipMat });
    }

    const leaves = [
      { rotY: 0.10, len: 1.04, w: 0.095, arch: 0.42, tilt: 0.14 },
      { rotY: 0.78, len: 0.88, w: 0.086, arch: 0.48, tilt: 0.22 },
      { rotY: 1.42, len: 1.14, w: 0.098, arch: 0.36, tilt: 0.10 },
      { rotY: 2.08, len: 0.94, w: 0.088, arch: 0.45, tilt: 0.18 },
      { rotY: 2.75, len: 1.06, w: 0.092, arch: 0.38, tilt: 0.12 },
      { rotY: 3.42, len: 0.84, w: 0.082, arch: 0.50, tilt: 0.24 },
      { rotY: 4.10, len: 1.08, w: 0.094, arch: 0.40, tilt: 0.15 },
      { rotY: 4.78, len: 0.90, w: 0.085, arch: 0.46, tilt: 0.20 },
      { rotY: 5.45, len: 0.98, w: 0.088, arch: 0.42, tilt: 0.16 },
      { rotY: 5.98, len: 0.76, w: 0.078, arch: 0.52, tilt: 0.28 },
    ];
    for (const lf of leaves) {
      const blade = new THREE.Mesh(
        createArchedBladeGeometry(lf.len, lf.w, lf.arch, 0.18, 8),
        leafMat
      );
      blade.position.set(Math.sin(lf.rotY) * 0.09, 0.06, Math.cos(lf.rotY) * 0.09);
      blade.rotation.y = lf.rotY;
      blade.rotation.x = lf.tilt;
      root.add(blade);
    }

    return root;
  }

  /**
   * Вариант 2: Распушившийся зрелый камыш с волокнистым пухом на ветру (~1.46 м)
   */
  function buildReedVariant2_Fluffy() {
    const root = new THREE.Group();
    const moundMat = matReeds(0xffffff, 9);
    const stoneMat = matReeds(0xffffff, 6);
    const stemMat = matReeds(0xe6dfaa, 4); // чуть более тёплый зрелый оливковый оттенок стебля
    const nodeMat = matReeds(0xebe29c, 4);
    const headMat = matReeds(0xf4e4d4, 1);
    const tipMat = matReeds(0xcfb86c, 4);
    const fluffMat = matReeds(0xffffff, 5);
    const leafGreenMat = matReeds(0xffffff, 2);
    const leafAutumnMat = matReeds(0xffffff, 3);

    addOrganicShoreMound(root, moundMat, stoneMat, leafAutumnMat, 0.96);

    // Стебли мягко наклонены в одну сторону по ветру, 2 расщеплены с пёрышками пуха, 1 надломлен, 1 цельный
    const stalks = [
      { x: -0.02, z: 0.02, height: 1.48, lean: 0.28, rotY: 0.18, headScale: 1.05, state: 'burst' },
      { x: 0.12, z: -0.06, height: 1.34, lean: 0.30, rotY: 0.02, headScale: 0.98, state: 'half_burst' },
      { x: -0.13, z: -0.08, height: 1.28, lean: 0.23, rotY: 0.40, headScale: 0.95, state: 'classic' },
      { x: 0.06, z: 0.11, height: 1.18, lean: 0.32, rotY: -0.14, headScale: 0.92, state: 'burst' },
    ];
    for (const s of stalks) {
      addCattailStalk(root, { ...s, stemMat, nodeMat, headMat, tipMat, fluffMat });
    }

    const leaves = [
      { rotY: 0.25, len: 1.04, w: 0.092, arch: 0.46, tilt: 0.18, autumn: true },
      { rotY: 0.95, len: 0.92, w: 0.085, arch: 0.48, tilt: 0.20, autumn: false },
      { rotY: 1.65, len: 1.08, w: 0.094, arch: 0.42, tilt: 0.15, autumn: true },
      { rotY: 2.38, len: 0.86, w: 0.082, arch: 0.52, tilt: 0.26, autumn: false },
      { rotY: 3.10, len: 0.98, w: 0.088, arch: 0.44, tilt: 0.16, autumn: true },
      { rotY: 3.85, len: 0.88, w: 0.084, arch: 0.48, tilt: 0.22, autumn: false },
      { rotY: 4.58, len: 1.02, w: 0.090, arch: 0.45, tilt: 0.18, autumn: true },
      { rotY: 5.32, len: 0.82, w: 0.080, arch: 0.50, tilt: 0.24, autumn: false },
      { rotY: 5.95, len: 0.95, w: 0.088, arch: 0.46, tilt: 0.18, autumn: true },
    ];
    for (const lf of leaves) {
      const blade = new THREE.Mesh(
        createArchedBladeGeometry(lf.len, lf.w, lf.arch, 0.20, 8),
        lf.autumn ? leafAutumnMat : leafGreenMat
      );
      blade.position.set(Math.sin(lf.rotY) * 0.08, 0.055, Math.cos(lf.rotY) * 0.08);
      blade.rotation.y = lf.rotY;
      blade.rotation.x = lf.tilt;
      root.add(blade);
    }

    return root;
  }

  /**
   * Вариант 3: Прибрежная осока с молодыми побегами и мшистыми камнями (~1.05 м)
   */
  function buildReedVariant3_SedgeRocks() {
    const root = new THREE.Group();
    const stoneMat = matReeds(0xffffff, 6);
    const stemMat = matReeds(0xffffff, 4);
    const nodeMat = matReeds(0xd8ee98, 4);
    const youngHeadMat = matReeds(0xe6ccb0, 1);
    const tipMat = matReeds(0xb8d468, 4);
    const leafMat = matReeds(0xffffff, 2);
    const brightLeafMat = matReeds(0xddf2a4, 2);

    const pebbles = [
      { x: -0.22, y: 0.075, z: 0.14, sx: 0.19, sy: 0.105, sz: 0.155, ry: 0.4 },
      { x: 0.21, y: 0.065, z: 0.16, sx: 0.15, sy: 0.090, sz: 0.125, ry: -0.8 },
      { x: 0.16, y: 0.085, z: -0.18, sx: 0.21, sy: 0.115, sz: 0.165, ry: 1.2 },
      { x: -0.14, y: 0.055, z: -0.20, sx: 0.14, sy: 0.080, sz: 0.115, ry: 2.1 },
      { x: 0.02, y: 0.048, z: 0.24, sx: 0.105, sy: 0.068, sz: 0.095, ry: 0.9 },
    ];
    for (const pb of pebbles) {
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(1.0, 1), stoneMat);
      rock.position.set(pb.x, pb.y, pb.z);
      rock.scale.set(pb.sx, pb.sy, pb.sz);
      rock.rotation.y = pb.ry;
      root.add(rock);
    }

    const stalks = [
      { x: 0.00, z: 0.00, height: 1.06, lean: 0.12, rotY: 0.6, headScale: 0.86, state: 'young' },
      { x: -0.09, z: 0.05, height: 0.92, lean: 0.16, rotY: 2.5, headScale: 0.80, state: 'young' },
      { x: 0.09, z: -0.05, height: 0.98, lean: 0.15, rotY: -1.1, headScale: 0.82, state: 'young' },
    ];
    for (const s of stalks) {
      addCattailStalk(root, { ...s, y0: 0.03, stemMat, nodeMat, headMat: youngHeadMat, tipMat });
    }

    const count = 15;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + (i % 2) * 0.12;
      const isOuter = i % 2 === 0;
      const len = isOuter ? 0.74 + (i % 3) * 0.08 : 0.92 + (i % 3) * 0.06;
      const arch = isOuter ? 0.44 : 0.30;
      const tilt = isOuter ? 0.32 : 0.14;
      const blade = new THREE.Mesh(
        createArchedBladeGeometry(len, isOuter ? 0.072 : 0.064, arch, 0.22, 7),
        i % 3 === 0 ? brightLeafMat : leafMat
      );
      blade.position.set(Math.sin(a) * 0.07, 0.04, Math.cos(a) * 0.07);
      blade.rotation.y = a;
      blade.rotation.x = tilt;
      root.add(blade);
    }

    return root;
  }

  /**
   * Лист кувшинки с V-образным вырезом и чистой радиальной UV-развёрткой
   */
  function createLilyPadMesh(radius, thickness, material) {
    const shape = new THREE.Shape();
    const notch = 0.28;
    shape.moveTo(0, 0);
    const segs = 24;
    for (let i = 0; i <= segs; i++) {
      const a = notch + (i / segs) * (Math.PI * 2 - notch * 2);
      const r = radius * (1.0 + 0.03 * Math.sin(a * 5.0));
      shape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    shape.lineTo(0, 0);

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: thickness,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.008,
      bevelSegments: 2,
      curveSegments: 1
    });
    const pos = geo.attributes.position;
    const uv = geo.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      const px = pos.getX(i);
      const py = pos.getY(i);
      uv.setXY(i, 0.5 + px / (radius * 2.08), 0.5 + py / (radius * 2.08));
    }
    geo.rotateX(-Math.PI * 0.5);
    return new THREE.Mesh(geo, material);
  }

  /**
   * Вариант 4: Водная заросль у кромки с кувшинкой (~1.44 м)
   */
  function buildReedVariant4_WaterLily() {
    const root = new THREE.Group();
    const waterRingMat = matReeds(0x52b6e8, 0, { flags: 2 });
    const foamRingMat = matReeds(0xdcf6ff, 0, { flags: 2 });
    const stemMat = matReeds(0xe6f6e0, 4);
    const nodeMat = matReeds(0xd8eeaa, 4);
    const headMat = matReeds(0xffffff, 1);
    const tipMat = matReeds(0xbca858, 4);
    const leafMat = matReeds(0xffffff, 2);
    const padMat = matReeds(0xffffff, 7);
    const petalOuterMat = matReeds(0xffffff, 8);
    const petalInnerMat = matReeds(0xfff6fa, 8);
    const stamenMat = matReeds(0xffca3a, 0);

    // (живая вода озера уже под камышом)

    const ripple = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.012, 5, 20), foamRingMat);
    ripple.position.set(-0.08, 0.022, -0.05);
    ripple.rotation.x = Math.PI * 0.5;
    root.add(ripple);

    const stalks = [
      { x: -0.10, z: -0.08, height: 1.44, lean: 0.20, rotY: 0.45, headScale: 1.02 },
      { x: -0.22, z: 0.02, height: 1.28, lean: 0.24, rotY: 2.25, headScale: 0.94 },
      { x: 0.04, z: -0.16, height: 1.34, lean: 0.18, rotY: -0.75, headScale: 0.98 },
    ];
    for (const s of stalks) {
      addCattailStalk(root, { ...s, y0: 0.015, stemMat, nodeMat, headMat, tipMat });
    }

    const leaves = [
      { rotY: 0.3, len: 1.02, w: 0.090, arch: 0.38, tilt: 0.14 },
      { rotY: 1.2, len: 0.92, w: 0.084, arch: 0.42, tilt: 0.18 },
      { rotY: 2.1, len: 1.06, w: 0.092, arch: 0.36, tilt: 0.12 },
      { rotY: 3.0, len: 0.86, w: 0.082, arch: 0.46, tilt: 0.22 },
      { rotY: 3.9, len: 0.98, w: 0.088, arch: 0.40, tilt: 0.16 },
      { rotY: 4.8, len: 0.88, w: 0.084, arch: 0.44, tilt: 0.20 },
      { rotY: 5.6, len: 0.94, w: 0.086, arch: 0.38, tilt: 0.15 },
    ];
    for (const lf of leaves) {
      const blade = new THREE.Mesh(
        createArchedBladeGeometry(lf.len, lf.w, lf.arch, 0.18, 8),
        leafMat
      );
      blade.position.set(-0.10 + Math.sin(lf.rotY) * 0.08, 0.02, -0.06 + Math.cos(lf.rotY) * 0.08);
      blade.rotation.y = lf.rotY;
      blade.rotation.x = lf.tilt;
      root.add(blade);
    }

    const pad1 = createLilyPadMesh(0.25, 0.022, padMat);
    pad1.position.set(0.18, 0.024, 0.16);
    pad1.rotation.y = 0.85;
    root.add(pad1);

    const pad2 = createLilyPadMesh(0.165, 0.018, padMat);
    pad2.position.set(-0.18, 0.022, 0.28);
    pad2.rotation.y = -1.65;
    root.add(pad2);

    // Цветок кувшинки с текстурированными лепестками (texId = 8)
    const flower = new THREE.Group();
    flower.position.set(0.17, 0.052, 0.15);
    root.add(flower);

    const petalGeo = new THREE.SphereGeometry(0.058, 8, 6);
    petalGeo.scale(0.52, 0.34, 1.48);

    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      const p = new THREE.Mesh(petalGeo, petalOuterMat);
      p.position.set(Math.sin(a) * 0.070, 0.012, Math.cos(a) * 0.070);
      p.rotation.y = a;
      p.rotation.x = -0.32;
      flower.add(p);
    }
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.26;
      const p = new THREE.Mesh(petalGeo, petalInnerMat);
      p.scale.setScalar(0.76);
      p.position.set(Math.sin(a) * 0.046, 0.038, Math.cos(a) * 0.046);
      p.rotation.y = a;
      p.rotation.x = -0.72;
      flower.add(p);
    }
    const center = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 6), stamenMat);
    center.position.y = 0.035;
    center.scale.set(1.0, 0.72, 1.0);
    flower.add(center);

    return root;
  }

  function buildPierLanternPost350() {
    const root = new THREE.Group();

    const woodMat = matLantern(0xffffff, 1, { rep: [1, 2] });
    const woodBeamMat = matLantern(0xf6eadc, 1, { rep: [1, 1] });
    const ironMat = matLantern(0xffffff, 2);
    const copperMat = matLantern(0xffffff, 3);
    const ropeMat = matLantern(0xffffff, 4, { rep: [3, 1] });
    const glassMat = matLantern(0xffffff, 5, { flags: 1 }); // unlit/glowing warm amber glass
    const flameMat = matLantern(0xfff6c2, 0, { flags: 3 }); // bright flame core (unlit + no outline)
    const stoneMat = matLantern(0xffffff, 6);

    // 1. Прибрежное каменное основание (кольцо обтёсанных камней-валунов + центральная тумба)
    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.36, 0.24, 8), stoneMat);
    plinth.position.y = 0.12;
    root.add(plinth);

    const ringRocks = [
      { a: 0.2, r: 0.30, sx: 0.16, sy: 0.10, sz: 0.14 },
      { a: 1.35, r: 0.31, sx: 0.18, sy: 0.11, sz: 0.15 },
      { a: 2.55, r: 0.29, sx: 0.15, sy: 0.09, sz: 0.13 },
      { a: 3.75, r: 0.32, sx: 0.17, sy: 0.10, sz: 0.14 },
      { a: 5.05, r: 0.30, sx: 0.16, sy: 0.095, sz: 0.14 },
    ];
    for (const rk of ringRocks) {
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(1.0, 1), stoneMat);
      rock.scale.set(rk.sx, rk.sy, rk.sz);
      rock.position.set(Math.cos(rk.a) * rk.r, rk.sy * 0.72, Math.sin(rk.a) * rk.r);
      rock.rotation.y = rk.a;
      root.add(rock);
    }

    // Кованый башмак-стакан в основании столба с заклёпками
    const shoe = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.19, 0.22, 8), ironMat);
    shoe.position.y = 0.32;
    root.add(shoe);

    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
      const rivet = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 5), ironMat);
      rivet.position.set(Math.cos(a) * 0.175, 0.33, Math.sin(a) * 0.175);
      root.add(rivet);
    }

    // 2. Главный тёсаный деревянный столб (восьмигранный, лёгкое сужение вверх)
    const postH = 2.56;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.15, postH, 8), woodMat);
    post.position.y = 0.24 + postH * 0.5;
    root.add(post);

    // 3. Обмотка толстым пеньковым канатом (4 плотных витка + боковой свисающий узел)
    const ropeBaseY = 0.78;
    for (let i = 0; i < 4; i++) {
      const rTorus = new THREE.Mesh(
        new THREE.TorusGeometry(0.148 - i * 0.002, 0.032, 8, 18),
        ropeMat
      );
      rTorus.position.y = ropeBaseY + i * 0.056;
      rTorus.rotation.x = Math.PI * 0.5 + (i % 2 === 0 ? 0.035 : -0.03);
      root.add(rTorus);
    }
    // Узел и короткий свисающий хвостик каната
    const knot = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 6), ropeMat);
    knot.scale.set(1.1, 0.9, 1.0);
    knot.position.set(-0.155, ropeBaseY + 0.06, 0.075);
    root.add(knot);

    const tail1 = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.024, 0.20, 7), ropeMat);
    tail1.position.set(-0.175, ropeBaseY - 0.05, 0.09);
    tail1.rotation.z = -0.14;
    root.add(tail1);

    const tailEnd = new THREE.Mesh(new THREE.ConeGeometry(0.030, 0.065, 7), ropeMat);
    tailEnd.position.set(-0.19, ropeBaseY - 0.17, 0.095);
    tailEnd.rotation.z = Math.PI - 0.14;
    root.add(tailEnd);

    // 4. Кованый хомут на уровне подкоса и вверху столба
    for (const bandY of [1.84, 2.52]) {
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.136, 0.138, 0.075, 8), ironMat);
      band.position.y = bandY;
      root.add(band);
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
        const bolt = new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 5), ironMat);
        bolt.position.set(Math.cos(a) * 0.142, bandY, Math.sin(a) * 0.142);
        root.add(bolt);
      }
    }

    // 5. Медный колпак-навершие на макушке столба (защита от дождя)
    const capFlange = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.175, 0.045, 8), copperMat);
    capFlange.position.y = 2.81;
    root.add(capFlange);

    const capRoof = new THREE.Mesh(new THREE.ConeGeometry(0.165, 0.14, 8), copperMat);
    capRoof.position.y = 2.90;
    root.add(capRoof);

    const capFinial = new THREE.Mesh(new THREE.SphereGeometry(0.038, 8, 6), copperMat);
    capFinial.position.y = 2.98;
    root.add(capFinial);

    // 6. Деревянная горизонтальная консоль + резной скос на конце + диагональный подкос (укосина)
    const armLen = 0.88;
    const armY = 2.58;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(armLen, 0.115, 0.115), woodBeamMat);
    arm.position.set(armLen * 0.5 - 0.06, armY, 0);
    root.add(arm);

    // Скошенный резной наконечник консоли
    const armTip = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.082, 0.12, 4), woodBeamMat);
    armTip.rotation.z = -Math.PI * 0.5;
    armTip.rotation.x = Math.PI * 0.25;
    armTip.position.set(armLen - 0.02, armY, 0);
    root.add(armTip);

    // Кованая накладка-обжим на конце консоли
    const armCollar = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.132, 0.132), ironMat);
    armCollar.position.set(0.68, armY, 0);
    root.add(armCollar);

    // Диагональная деревянная укосина (от столба y=1.90 к консоли x=0.52, y=2.54)
    const braceLen = Math.hypot(0.50, 0.62);
    const brace = new THREE.Mesh(new THREE.BoxGeometry(0.095, braceLen, 0.095), woodBeamMat);
    brace.position.set(0.27, 2.23, 0);
    brace.rotation.z = -Math.atan2(0.50, 0.62);
    root.add(brace);

    // Кованая декоративная скоба-завиток под консолью (аккуратная дуга)
    const scroll = new THREE.Mesh(
      new THREE.TorusGeometry(0.11, 0.015, 6, 12, Math.PI * 1.15),
      ironMat
    );
    scroll.position.set(0.54, 2.43, 0);
    scroll.rotation.z = Math.PI * 0.9;
    root.add(scroll);

    // 7. Крюк и короткая кованая цепочка (3 звена)
    const hangX = 0.68;
    const hookEye = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.012, 6, 10), ironMat);
    hookEye.position.set(hangX, armY - 0.09, 0);
    root.add(hookEye);

    const link1 = new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.010, 6, 10), ironMat);
    link1.position.set(hangX, armY - 0.145, 0);
    link1.rotation.y = Math.PI * 0.5;
    root.add(link1);

    const link2 = new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.010, 6, 10), ironMat);
    link2.position.set(hangX, armY - 0.20, 0);
    root.add(link2);

    // 8. Подвесной рыбацкий штормовой фонарь!
    const lantern = new THREE.Group();
    lantern.position.set(hangX, armY - 0.44, 0);
    root.add(lantern);

    // Верхнее кольцо фонаря
    const lRing = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.011, 6, 12), ironMat);
    lRing.position.y = 0.21;
    lRing.rotation.y = Math.PI * 0.5;
    lantern.add(lRing);

    // Дымовая медная трубка-вентиляция на макушке фонаря
    const chimney = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.068, 0.085, 8), copperMat);
    chimney.position.y = 0.15;
    lantern.add(chimney);

    const chimneyCap = new THREE.Mesh(new THREE.ConeGeometry(0.072, 0.045, 8), ironMat);
    chimneyCap.position.y = 0.20;
    lantern.add(chimneyCap);

    // Широкий защитный козырёк-зонтик фонаря (медный, шестигранный/восьмигранный)
    const hood = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.11, 8), copperMat);
    hood.position.y = 0.095;
    lantern.add(hood);

    const hoodRim = new THREE.Mesh(new THREE.TorusGeometry(0.215, 0.014, 6, 16), ironMat);
    hoodRim.position.y = 0.042;
    hoodRim.rotation.x = Math.PI * 0.5;
    lantern.add(hoodRim);

    // Тёплая янтарная стеклянная колба (чуть выпуклая бочкообразная форма!)
    const glassMid = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.112, 0.24, 12), glassMat);
    glassMid.position.y = -0.095;
    lantern.add(glassMid);

    // Внутренний яркий огонёк-фитиль (видно на просвет/в объёме)
    const flame = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 6), flameMat);
    flame.scale.set(0.85, 1.35, 0.85);
    flame.position.y = -0.105;
    lantern.add(flame);

    // Защитная кованая решётка вокруг стекла: 4 вертикальных прутка + среднее кольцо
    const midGuard = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.011, 6, 16), ironMat);
    midGuard.position.y = -0.095;
    midGuard.rotation.x = Math.PI * 0.5;
    lantern.add(midGuard);

    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.28, 6), ironMat);
      bar.position.set(Math.cos(a) * 0.148, -0.095, Math.sin(a) * 0.148);
      bar.rotation.z = Math.cos(a) * 0.08;
      bar.rotation.x = -Math.sin(a) * 0.08;
      lantern.add(bar);
    }

    // Нижний медный резервуар-поддон фонаря + кованая окантовка + нижняя пимпочка
    const tankTop = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.165, 0.045, 8), ironMat);
    tankTop.position.y = -0.235;
    lantern.add(tankTop);

    const tankBody = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.115, 0.085, 8), copperMat);
    tankBody.position.y = -0.295;
    lantern.add(tankBody);

    const bottomFinial = new THREE.Mesh(new THREE.SphereGeometry(0.032, 7, 5), ironMat);
    bottomFinial.position.y = -0.35;
    lantern.add(bottomFinial);

    root.userData.hangingLantern = lantern;
    return root;
  }

  function createArchedBladeGeo(length = 0.9, baseWidth = 0.11, arch = 0.36, droop = 0.24, segs = 7) {
    const positions = [];
    const uvs = [];
    const indices = [];
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const wProf = Math.sin(Math.pow(1.0 - t, 0.72) * Math.PI * 0.85 + 0.15) * (1.0 - 0.86 * t * t);
      const halfW = Math.max(0.005, baseWidth * 0.5 * wProf);
      const thick = Math.max(0.004, 0.016 * (1.0 - t * 0.75));
      const y = length * (t - droop * t * t * t);
      const z = arch * (t * t * 1.18);
      positions.push(
        -halfW, y, z,
        0, y + thick * 0.35, z - thick,
        halfW, y, z,
        0, y - thick * 0.35, z + thick
      );
      uvs.push(0.0, t, 0.5, t, 1.0, t, 0.5, t);
    }
    for (let i = 0; i < segs; i++) {
      const a = i * 4, b = (i + 1) * 4;
      for (let k = 0; k < 4; k++) {
        const kn = (k + 1) % 4;
        indices.push(a + k, b + k, b + kn);
        indices.push(a + k, b + kn, a + kn);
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
   * Пушистое волокнистое пёрышко для метёлок пампасов (никаких гладких конусов!)
   */
  function createPlumeTuftGeo(length = 0.22, width = 0.068, curl = 0.045, segs = 5) {
    const positions = [];
    const uvs = [];
    const indices = [];
    const ringPts = 6;
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const rProf = Math.sin(Math.pow(t, 0.62) * Math.PI) * 0.95 + (1.0 - t) * 0.16;
      const rad = Math.max(0.004, width * 0.5 * rProf);
      const y = length * t;
      const z = curl * (t * t);
      for (let j = 0; j < ringPts; j++) {
        const a = (j / ringPts) * Math.PI * 2;
        const jag = j % 2 === 0 ? 1.18 : 0.80;
        positions.push(Math.cos(a) * rad * jag, y, z + Math.sin(a) * rad * jag * 0.82);
        uvs.push(j / ringPts, t);
      }
    }
    for (let i = 0; i < segs; i++) {
      const rA = i * ringPts, rB = (i + 1) * ringPts;
      for (let j = 0; j < ringPts; j++) {
        const jn = (j + 1) % ringPts;
        indices.push(rA + j, rB + j, rB + jn);
        indices.push(rA + j, rB + jn, rA + jn);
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
   * 1. ЛОДКА НА БЕРЕГУ v2 — НОЛЬ ПЕРЕСЕЧЕНИЙ!
   * Все вёсла, бухта каната и ведёрко уложены строго внутри кокпита лодки без малейшего выхода сквозь борта.
   */

  function buildDetailedBeachBoat350(withPad = true) {
    const root = new THREE.Group();
    const hullMat = matProps(0xffffff, 1, { rep: [1, 1] });
    const woodMat = matProps(0xffffff, 2);
    const darkWoodMat = matProps(0xcfa878, 2);
    const ironMat = matProps(0x464a52, 0);
    const ropeMat = matProps(0xffffff, 9, { rep: [3, 1] });
    const paddleRedMat = matProps(0xef5e48, 0);
    const bucketMat = matProps(0x4cb8e8, 0);
    const sandPadMat = matProps(0xffffff, 8, { flags: 2 });

    if (withPad) {
      const sandPad = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.65, 0.04, 24), sandPadMat);
      sandPad.position.y = 0.02;
      root.add(sandPad);
    }

    const boat = new THREE.Group();
    boat.position.y = 0.04;
    boat.rotation.z = -0.05;
    root.add(boat);

    const makeHullShape = (scaleX, scaleZ) => {
      const s = new THREE.Shape();
      s.moveTo(-1.26 * scaleX, 0.0);
      s.quadraticCurveTo(-0.68 * scaleX, 0.62 * scaleZ, 0.42 * scaleX, 0.56 * scaleZ);
      s.lineTo(1.12 * scaleX, 0.38 * scaleZ);
      s.lineTo(1.12 * scaleX, -0.38 * scaleZ);
      s.lineTo(0.42 * scaleX, -0.56 * scaleZ);
      s.quadraticCurveTo(-0.68 * scaleX, -0.62 * scaleZ, -1.26 * scaleX, 0.0);
      return s;
    };

    const bottomGeo = new THREE.ExtrudeGeometry(makeHullShape(0.95, 0.94), {
      depth: 0.12,
      bevelEnabled: true,
      bevelThickness: 0.03,
      bevelSize: 0.03,
      bevelSegments: 2
    });
    bottomGeo.rotateX(-Math.PI * 0.5);
    const bottom = new THREE.Mesh(bottomGeo, hullMat);
    bottom.position.y = 0.02;
    boat.add(bottom);

    const wallOuter = makeHullShape(1.0, 1.0);
    const wallHole = new THREE.Path();
    wallHole.moveTo(-1.02, 0.0);
    wallHole.quadraticCurveTo(-0.52, 0.48, 0.40, 0.44);
    wallHole.lineTo(0.98, 0.28);
    wallHole.lineTo(0.98, -0.28);
    wallHole.lineTo(0.40, -0.44);
    wallHole.quadraticCurveTo(-0.52, -0.48, -1.02, 0.0);
    wallOuter.holes.push(wallHole);

    const wallGeo = new THREE.ExtrudeGeometry(wallOuter, {
      depth: 0.36,
      bevelEnabled: true,
      bevelThickness: 0.025,
      bevelSize: 0.02,
      bevelSegments: 2
    });
    const wPos = wallGeo.attributes.position;
    const wUv = wallGeo.attributes.uv;
    for (let i = 0; i < wPos.count; i++) {
      const px = wPos.getX(i), py = wPos.getY(i), pz = wPos.getZ(i);
      wUv.setXY(i, (px + py) * 0.45 + 0.5, pz / 0.40);
    }
    wallGeo.rotateX(-Math.PI * 0.5);
    const walls = new THREE.Mesh(wallGeo, hullMat);
    walls.position.y = 0.11;
    boat.add(walls);

    const gunwaleGeo = new THREE.ExtrudeGeometry(wallOuter, {
      depth: 0.045,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.014,
      bevelSegments: 1
    });
    gunwaleGeo.rotateX(-Math.PI * 0.5);
    const gunwale = new THREE.Mesh(gunwaleGeo, woodMat);
    gunwale.position.y = 0.47;
    boat.add(gunwale);

    // Дощатый настил строго внутри кокпита (X: -0.78..+0.88, Z: -0.34..+0.34)
    for (let i = -2; i <= 2; i++) {
      const pLen = 1.44 - Math.abs(i) * 0.16;
      const floorBoard = new THREE.Mesh(new THREE.BoxGeometry(pLen, 0.03, 0.115), darkWoodMat);
      floorBoard.position.set(0.06, 0.16, i * 0.13);
      boat.add(floorBoard);
    }
    // 4 внутренних шпангоута (подогнаны точно под внутреннюю ширину)
    const ribSpecs = [
      { x: -0.52, w: 0.62 },
      { x: -0.10, w: 0.80 },
      { x: 0.34, w: 0.78 },
      { x: 0.72, w: 0.58 },
    ];
    for (const rb of ribSpecs) {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.055, rb.w), woodMat);
      rib.position.set(rb.x, 0.18, 0);
      boat.add(rib);
    }

    // Носовая площадка строго внутри носа + аккуратная бухта каната по центру (не касается бортов!)
    const bowDeckShape = new THREE.Shape();
    bowDeckShape.moveTo(-1.00, 0.0);
    bowDeckShape.quadraticCurveTo(-0.78, 0.24, -0.58, 0.32);
    bowDeckShape.lineTo(-0.58, -0.32);
    bowDeckShape.quadraticCurveTo(-0.78, -0.24, -1.00, 0.0);
    const bowDeckGeo = new THREE.ExtrudeGeometry(bowDeckShape, { depth: 0.04, bevelEnabled: false });
    bowDeckGeo.rotateX(-Math.PI * 0.5);
    const bowDeck = new THREE.Mesh(bowDeckGeo, woodMat);
    bowDeck.position.y = 0.42;
    boat.add(bowDeck);

    // Кованое швартовое кольцо на внешнем носу
    const bowRing = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.013, 6, 12), ironMat);
    bowRing.position.set(-1.31, 0.43, 0);
    bowRing.rotation.y = Math.PI * 0.5;
    boat.add(bowRing);

    // Бухта каната строго на носовой палубе (x = -0.74, r <= 0.10)
    for (let i = 0; i < 3; i++) {
      const coil = new THREE.Mesh(new THREE.TorusGeometry(0.095 - i * 0.022, 0.019, 6, 14), ropeMat);
      coil.rotation.x = Math.PI * 0.5;
      coil.position.set(-0.74, 0.475 + i * 0.014, 0.0);
      boat.add(coil);
    }

    // 2 деревянные лавки-банки (ширина точно до внутренних стенок — ничего не выпирает!)
    const seat1 = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.05, 0.84), woodMat);
    seat1.position.set(-0.14, 0.41, 0);
    boat.add(seat1);

    const seat2 = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.05, 0.68), woodMat);
    seat2.position.set(0.54, 0.41, 0);
    boat.add(seat2);

    // Кованые уключины ровно на привальном брусе
    for (const sz of [-0.50, 0.50]) {
      const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.017, 0.075, 6), ironMat);
      pin.position.set(-0.08, 0.55, sz);
      boat.add(pin);
      const fork = new THREE.Mesh(new THREE.TorusGeometry(0.034, 0.010, 5, 10, Math.PI), ironMat);
      fork.position.set(-0.08, 0.585, sz);
      fork.rotation.z = Math.PI;
      boat.add(fork);
    }

    // 2 аккуратных весла — лежат СТРОГО ВНУТРИ лодки поверх двух лавок!
    // Диапазон X от -0.58 (рукоятка) до +0.86 (конец лопасти) — внутри кормы (+0.98) с запасом 12 см!
    const oarConfigs = [
      { z: -0.15, rotY: 0.05, y: 0.465 },
      { z: 0.16, rotY: -0.06, y: 0.465 },
    ];
    for (const oc of oarConfigs) {
      const oar = new THREE.Group();
      oar.position.set(0.06, oc.y, oc.z);
      oar.rotation.y = oc.rotY;
      boat.add(oar);

      // Древко: от x = -0.60 до x = +0.46 (длина 1.06 м)
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.020, 0.022, 1.06, 7), woodMat);
      shaft.rotation.z = Math.PI * 0.5;
      shaft.position.x = -0.07;
      oar.add(shaft);

      const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.024, 0.15, 7), darkWoodMat);
      grip.rotation.z = Math.PI * 0.5;
      grip.position.x = -0.56;
      oar.add(grip);

      // Лопасть: от x = +0.44 до x = +0.80 (длина 0.36 м, полностью внутри кормы!)
      const paddle = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.024, 0.125), paddleRedMat);
      paddle.position.set(0.62, 0, 0);
      oar.add(paddle);
    }

    // Рыбацкое ведёрко стоит чисто на полу между двумя лавками (x = +0.20, z = 0.0, y от 0.175 до 0.38)
    const bkt = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.090, 0.20, 10), bucketMat);
    bkt.position.set(0.20, 0.275, 0.0);
    boat.add(bkt);
    const bktRim = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.011, 5, 14), ironMat);
    bktRim.rotation.x = Math.PI * 0.5;
    bktRim.position.set(0.20, 0.375, 0.0);
    boat.add(bktRim);

    return root;
  }

  /**
   * 2. ПРОРАБОТАННАЯ ЗОНА ОТДЫХА v2 — НОЛЬ ПЕРЕСЕЧЕНИЙ + НОРМАЛЬНЫЙ ДЕТАЛЬНЫЙ ШЕЗЛОНГ И ДВУХЪЯРУСНЫЙ ЗОНТ!
   */

  function buildDetailedBeachLounge350(withPad = true) {
    const root = new THREE.Group();
    const umbMat = matProps(0xffffff, 3);
    const fabricMat = matProps(0xffffff, 4);
    const woodMat = matProps(0xffffff, 2);
    const brassMat = matProps(0xdca83c, 0);
    const sandMat = matProps(0xffffff, 8, { flags: 2 });
    const castleSandMat = matProps(0xffe49e, 8);
    const redMat = matProps(0xf05242, 0);
    const blueMat = matProps(0x3ab6f2, 0);
    const yellowMat = matProps(0xffd24c, 0);
    const creamMat = matProps(0xfff4d8, 0);

    if (withPad) {
      const pad = new THREE.Mesh(new THREE.CylinderGeometry(2.05, 2.15, 0.04, 28), sandMat);
      pad.position.y = 0.02;
      root.add(pad);
    }

    // 2A. Премиальный двухъярусный пляжный зонтик с латунной муфтой, 8 спицами и оборкой
    const umb = new THREE.Group();
    umb.position.set(-0.38, 0.035, -0.45);
    umb.rotation.z = -0.08;
    umb.rotation.x = 0.05;
    root.add(umb);

    // Резной песчаный якорь-подставка
    const anchor = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.16, 0.13, 8), woodMat);
    anchor.position.y = 0.065;
    umb.add(anchor);
    const anchorRing = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.016, 6, 12), brassMat);
    anchorRing.rotation.x = Math.PI * 0.5;
    anchorRing.position.y = 0.125;
    umb.add(anchorRing);

    // Деревянная стойка с латунной соединительной муфтой посередине
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.042, 2.08, 10), woodMat);
    pole.position.y = 1.04;
    umb.add(pole);

    const midCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.050, 0.050, 0.12, 10), brassMat);
    midCollar.position.y = 1.08;
    umb.add(midCollar);

    // Механизм раскрытия (слайдер + 8 чётких спиц, точно доходящих до 8 граней купола)
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.066, 0.066, 0.09, 8), brassMat);
    hub.position.y = 1.66;
    umb.add(hub);

    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.06, 5), woodMat);
      spoke.position.set(Math.cos(a) * 0.50, 1.78, Math.sin(a) * 0.50);
      spoke.rotation.z = Math.PI * 0.5 - 0.19;
      spoke.rotation.y = -a;
      umb.add(spoke);
    }

    // Главный купол (16 граней, чёткие красно-кремовые полосы + золотой кант)
    const canopy = new THREE.Mesh(new THREE.ConeGeometry(1.26, 0.44, 16, 1, false), umbMat);
    canopy.position.y = 2.02;
    umb.add(canopy);

    // Второй верхний вентиляционный купол-ярус (wind-vent cap) — сразу делает зонт дорогим и проработанным!
    const ventCap = new THREE.Mesh(new THREE.ConeGeometry(0.46, 0.17, 16, 1, false), umbMat);
    ventCap.position.y = 2.24;
    umb.add(ventCap);

    // Золотое кольцо-кантик по краю купола
    const rimTrim = new THREE.Mesh(new THREE.TorusGeometry(1.255, 0.016, 6, 32), brassMat);
    rimTrim.rotation.x = Math.PI * 0.5;
    rimTrim.position.y = 1.80;
    umb.add(rimTrim);

    // 16 волнистых фестонов-оборок строго по касательной вниз от края
    const flapShape = new THREE.Shape();
    flapShape.moveTo(-0.24, 0);
    flapShape.absarc(0, 0, 0.24, Math.PI, 0, false);
    flapShape.lineTo(-0.24, 0);
    const flapGeo = new THREE.ExtrudeGeometry(flapShape, { depth: 0.020, bevelEnabled: false });
    flapGeo.scale(1.0, 0.52, 1.0);
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2 + Math.PI / 16;
      const flap = new THREE.Mesh(flapGeo, i % 2 === 0 ? redMat : creamMat);
      flap.position.set(Math.cos(a) * 1.245, 1.80, Math.sin(a) * 1.245);
      flap.rotation.y = -a + Math.PI * 0.5;
      umb.add(flap);
    }

    // Точёный деревянно-латунный наконечник сверху
    const finialBase = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.065, 0.06, 8), brassMat);
    finialBase.position.y = 2.34;
    umb.add(finialBase);
    const finialBall = new THREE.Mesh(new THREE.SphereGeometry(0.072, 10, 7), woodMat);
    finialBall.position.y = 2.41;
    umb.add(finialBall);

    // 2B. ДЕТАЛИЗИРОВАННЫЙ ДЕРЕВЯННЫЙ ПЛЯЖНЫЙ ШЕЗЛОНГ-ЛЕЖАК (4 ножки, рама, подлокотники, стёганый матрас поверх рамы!)
    const lounger = new THREE.Group();
    lounger.position.set(-0.78, 0.04, 0.42);
    lounger.rotation.y = 0.28;
    root.add(lounger);

    // 4 устойчивые деревянные ножки + нижние продольные царги (H = 0.28 м)
    for (const lx of [-0.58, 0.56]) {
      for (const lz of [-0.34, 0.34]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.28, 0.065), woodMat);
        leg.position.set(lx, 0.14, lz);
        lounger.add(leg);
      }
    }
    // Горизонтальная рама сиденья (y = 0.28..0.34)
    for (const lz of [-0.34, 0.34]) {
      const sideRail = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.065, 0.055), woodMat);
      sideRail.position.set(0, 0.30, lz);
      lounger.add(sideRail);
    }
    for (const lx of [-0.58, -0.20, 0.18, 0.56]) {
      const cross = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.045, 0.64), woodMat);
      cross.position.set(lx, 0.295, 0);
      lounger.add(cross);
    }
    // Аккуратные деревянные подлокотники со стойками (y = 0.48)
    for (const lz of [-0.36, 0.36]) {
      const postF = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.18, 0.045), woodMat);
      postF.position.set(-0.12, 0.40, lz);
      lounger.add(postF);
      const postB = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.18, 0.045), woodMat);
      postB.position.set(0.32, 0.40, lz);
      lounger.add(postB);
      const armRest = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.042, 0.075), woodMat);
      armRest.position.set(0.10, 0.49, lz);
      lounger.add(armRest);
    }
    // Наклонная деревянная рама спинки (крепится шарниром на x = +0.16, уходит вверх-назад до x = +0.62, y = 0.72)
    const backGroup = new THREE.Group();
    backGroup.position.set(0.16, 0.32, 0);
    backGroup.rotation.z = 0.68; // удобный угол наклона ~39°
    lounger.add(backGroup);

    for (const lz of [-0.33, 0.33]) {
      const bRail = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.05, 0.05), woodMat);
      bRail.position.set(0.34, 0, lz);
      backGroup.add(bRail);
    }
    const bTop = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.055, 0.71), woodMat);
    bTop.position.set(0.68, 0, 0);
    backGroup.add(bTop);
    // Задняя упорная ножка спинки
    const bProp = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.34, 0.62), woodMat);
    bProp.position.set(0.42, -0.17, 0);
    bProp.rotation.z = -0.68;
    backGroup.add(bProp);

    // Мягкий стёганый полосатый матрасик СТРОГО ПОВЕРХ деревянной рамы (никаких протыканий!)
    const seatCushion = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.075, 0.62), fabricMat);
    seatCushion.position.set(-0.22, 0.37, 0);
    lounger.add(seatCushion);

    const backCushion = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.075, 0.62), fabricMat);
    backCushion.position.set(0.34, 0.062, 0);
    backGroup.add(backCushion);

    // Мягкий жёлтый валик-подголовник сверху матраса спинки
    const pillowRoll = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.54, 10), yellowMat);
    pillowRoll.rotation.x = Math.PI * 0.5;
    pillowRoll.position.set(0.56, 0.14, 0);
    backGroup.add(pillowRoll);
    return root;
  }

  function buildCoastalBush350() {
    const g = new THREE.Group();
    const foliageMat = matProps(0xffffff, 5, { rep: [2, 2] });
    const brightFoliageMat = matProps(0xebffc6, 5, { rep: [2, 2] });
    const leaf3dMat = matProps(0xffffff, 6);
    const woodMat = matProps(0x9a6c3e, 2);
    const pinkFlowerMat = matProps(0xff7ca4, 0);
    const whiteFlowerMat = matProps(0xfff9e6, 0);
    const coreMat = matProps(0xffc828, 0);

    // Деревянистые ветки у основания
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.4;
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.062, 0.48, 6), woodMat);
      stem.position.set(Math.cos(a) * 0.14, 0.22, Math.sin(a) * 0.14);
      stem.rotation.z = -Math.cos(a) * 0.30;
      stem.rotation.x = Math.sin(a) * 0.30;
      g.add(stem);
    }

    // Многослойная объёмная крона с чёткой мозаикой отдельных листьев (texId = 5)
    const puffs = [
      { x: 0.00, y: 0.62, z: 0.00, r: 0.46, hi: false },
      { x: -0.36, y: 0.44, z: 0.22, r: 0.37, hi: true },
      { x: 0.38, y: 0.46, z: 0.18, r: 0.39, hi: false },
      { x: -0.24, y: 0.42, z: -0.34, r: 0.36, hi: false },
      { x: 0.28, y: 0.44, z: -0.30, r: 0.35, hi: true },
      { x: 0.00, y: 0.88, z: 0.04, r: 0.35, hi: true },
      { x: -0.22, y: 0.72, z: 0.24, r: 0.30, hi: true },
      { x: 0.24, y: 0.70, z: -0.16, r: 0.31, hi: false },
      { x: 0.05, y: 0.38, z: 0.36, r: 0.32, hi: true },
    ];
    for (const p of puffs) {
      const m = new THREE.Mesh(new THREE.IcosahedronGeometry(p.r, 1), p.hi ? brightFoliageMat : foliageMat);
      m.scale.set(1.08, 0.86, 1.05);
      m.position.set(p.x, p.y, p.z);
      g.add(m);
    }

    // Выступающие по краям кроны объёмные 3D-веточки-листики (разбивают «шарообразность» силуэта!)
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + 0.2;
      const h = 0.28 + (i % 3) * 0.24;
      const rad = h > 0.65 ? 0.34 : 0.46;
      const sprig = new THREE.Mesh(createArchedBladeGeo(0.28, 0.12, 0.16, 0.18, 4), leaf3dMat);
      sprig.position.set(Math.cos(a) * rad, h, Math.sin(a) * rad);
      sprig.rotation.y = Math.atan2(Math.cos(a), Math.sin(a));
      sprig.rotation.x = 0.55;
      g.add(sprig);
    }

    // Яркие 5-лепестковые цветы шиповника и жасмина
    const flowers = [
      [-0.42, 0.62, 0.38, true], [0.46, 0.64, 0.30, false], [0.06, 1.06, 0.24, true],
      [-0.18, 0.88, 0.40, false], [0.32, 0.84, 0.18, true], [-0.48, 0.44, 0.08, false],
      [0.14, 0.56, 0.54, true], [-0.28, 0.66, -0.44, true], [0.36, 0.60, -0.40, false],
      [0.02, 0.96, -0.22, false]
    ];
    for (const [fx, fy, fz, isPink] of flowers) {
      const fl = new THREE.Group();
      fl.position.set(fx, fy, fz);
      fl.lookAt(fx * 2.0, fy + 0.3, fz * 2.0);
      g.add(fl);
      const fMat = isPink ? pinkFlowerMat : whiteFlowerMat;
      for (let k = 0; k < 5; k++) {
        const a = (k / 5) * Math.PI * 2;
        const pet = new THREE.Mesh(new THREE.SphereGeometry(0.056, 6, 5), fMat);
        pet.scale.set(1.0, 1.0, 0.45);
        pet.position.set(Math.cos(a) * 0.058, Math.sin(a) * 0.058, 0);
        fl.add(pet);
      }
      const cr = new THREE.Mesh(new THREE.SphereGeometry(0.038, 6, 5), coreMat);
      cr.position.z = 0.02;
      fl.add(cr);
    }
    return g;
  }

  function buildPampasClump350() {
    const g = new THREE.Group();
    const frondMat = matProps(0xffffff, 6);
    const plumeMat = matProps(0xffffff, 7);
    const stemMat = matProps(0x96b852, 0);
    const moundMat = matProps(0xc8aa6e, 8);

    // Небольшая песчано-корневая кочка у основания
    const mound = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24, 1), moundMat);
    mound.scale.set(1.2, 0.34, 1.15);
    mound.position.y = 0.04;
    g.add(mound);

    // 16 грациозных изогнутых листьев с прожилками
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2 + (i % 2) * 0.12;
      const len = 0.70 + (i % 3) * 0.16;
      const blade = new THREE.Mesh(
        createArchedBladeGeo(len, 0.088, 0.40 + (i % 3) * 0.08, 0.28, 7),
        frondMat
      );
      blade.position.set(Math.sin(a) * 0.08, 0.04, Math.cos(a) * 0.08);
      blade.rotation.y = a;
      blade.rotation.x = 0.18 + (i % 2) * 0.14;
      g.add(blade);
    }

    // 4 пушистые перьевые метёлки (из 5–6 скульптурных пёрышек вместо гладких конусов!)
    const plumes = [
      { x: 0.00, z: 0.00, h: 1.26, lean: 0.20, ry: 0.4 },
      { x: -0.10, z: 0.08, h: 1.10, lean: 0.25, ry: 2.3 },
      { x: 0.11, z: -0.06, h: 1.16, lean: 0.22, ry: -0.9 },
      { x: -0.06, z: -0.11, h: 1.00, lean: 0.26, ry: 3.9 },
    ];
    for (const pm of plumes) {
      const sg = new THREE.Group();
      sg.position.set(pm.x, 0.04, pm.z);
      sg.rotation.y = pm.ry;
      g.add(sg);

      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.019, pm.h * 0.72, 6), stemMat);
      stem.position.set(pm.lean * 0.24, pm.h * 0.36, 0);
      stem.rotation.z = -pm.lean * 0.62;
      sg.add(stem);

      const head = new THREE.Group();
      head.position.set(pm.lean * 0.56, pm.h * 0.74, 0);
      head.rotation.z = -pm.lean * 1.15;
      sg.add(head);

      // 5 многоярусных резных пушистых пёрышек-пучков!
      const tufts = [
        { y: -0.04, ry: 0.0, tz: 0.24, len: 0.22, w: 0.075 },
        { y: -0.02, ry: 2.1, tz: 0.24, len: 0.21, w: 0.072 },
        { y: 0.00, ry: 4.2, tz: 0.24, len: 0.21, w: 0.072 },
        { y: 0.06, ry: 1.0, tz: 0.14, len: 0.24, w: 0.068 },
        { y: 0.10, ry: 3.2, tz: 0.10, len: 0.22, w: 0.058 },
        { y: 0.15, ry: 0.4, tz: 0.04, len: 0.20, w: 0.046 },
      ];
      for (const tf of tufts) {
        const m = new THREE.Mesh(createPlumeTuftGeo(tf.len, tf.w, 0.04, 5), plumeMat);
        m.position.y = tf.y;
        m.rotation.y = tf.ry;
        m.rotation.z = tf.tz;
        head.add(m);
      }
    }
    return g;
  }

  /**
   * Настоящий перистый 3D-папоротник: каждая вайя состоит из изогнутого черешка и 6 пар боковых листочков!
   */
  function buildCoastalFern350() {
    const g = new THREE.Group();
    const frondMat = matProps(0xffffff, 6);
    const stemMat = matProps(0x52a838, 0);
    const daisyMat = matProps(0xfffdf2, 0);
    const coreMat = matProps(0xffc628, 0);
    const stoneMat = matProps(0xd8ccb4, 8);

    // Пара светлых камушков у корней
    for (const [rx, rz, rs] of [[-0.22, 0.16, 0.11], [0.20, -0.18, 0.095]]) {
      const rk = new THREE.Mesh(new THREE.DodecahedronGeometry(rs, 1), stoneMat);
      rk.scale.set(1.2, 0.65, 1.0);
      rk.position.set(rx, rs * 0.45, rz);
      g.add(rk);
    }

    // 9 перистых вай (5 внешних + 4 внутренних)
    const leafletGeo = createArchedBladeGeo(0.18, 0.068, 0.06, 0.15, 4);
    for (let i = 0; i < 9; i++) {
      const isOuter = i < 5;
      const a = (isOuter ? i / 5 : (i - 5) / 4) * Math.PI * 2 + (isOuter ? 0.1 : 0.45);
      const len = isOuter ? 0.72 : 0.54;
      const arch = isOuter ? 0.48 : 0.30;

      const fg = new THREE.Group();
      fg.position.set(Math.sin(a) * 0.05, 0.04, Math.cos(a) * 0.05);
      fg.rotation.y = a;
      fg.rotation.x = isOuter ? 0.30 : 0.12;
      g.add(fg);

      // Центральный черешок-ось
      const spine = new THREE.Mesh(createArchedBladeGeo(len, 0.042, arch, 0.30, 6), frondMat);
      fg.add(spine);

      // 5 пар боковых резных листочков вдоль вайи!
      const pairs = 5;
      for (let k = 1; k <= pairs; k++) {
        const t = k / (pairs + 1);
        const y = len * (t - 0.30 * t * t * t);
        const z = arch * (t * t * 1.18);
        const sc = (1.0 - t * 0.55) * (isOuter ? 1.0 : 0.82);
        for (const side of [-1, 1]) {
          const lf = new THREE.Mesh(leafletGeo, frondMat);
          lf.scale.setScalar(sc);
          lf.position.set(side * 0.015, y, z);
          lf.rotation.z = -side * 1.15;
          lf.rotation.x = 0.25;
          fg.add(lf);
        }
      }
    }

    // 4 солнечные ромашки на тонких стебельках
    for (const [fx, fy, fz] of [[0.24, 0.40, 0.22], [-0.24, 0.36, 0.18], [0.06, 0.46, -0.24], [-0.08, 0.32, 0.28]]) {
      const st = new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.012, fy, 5), stemMat);
      st.position.set(fx, fy * 0.5, fz);
      g.add(st);
      for (let k = 0; k < 6; k++) {
        const pa = (k / 6) * Math.PI * 2;
        const pet = new THREE.Mesh(new THREE.SphereGeometry(0.036, 5, 4), daisyMat);
        pet.scale.set(1.2, 0.35, 0.65);
        pet.position.set(fx + Math.cos(pa) * 0.048, fy, fz + Math.sin(pa) * 0.048);
        pet.rotation.y = -pa;
        g.add(pet);
      }
      const cr = new THREE.Mesh(new THREE.SphereGeometry(0.032, 6, 5), coreMat);
      cr.position.set(fx, fy + 0.014, fz);
      g.add(cr);
    }
    return g;
  }

  function buildDetailedBucketAndTools350() {
    const root = new THREE.Group();
    const bucketMat = matTowel(0xffffff, 4);
    const sandFillMat = matTowel(0xffffff, 5);
    const sandPadMat = matTowel(0xffffff, 6, { flags: 2 });
    const rimBlueMat = matTowel(0x2892d8, 0);
    const yellowMat = matTowel(0xffd23f, 0);
    const redMat = matTowel(0xf25242, 0);
    const coralStarMat = matTowel(0xff7c48, 0);


    // 2A. Рельефное пляжное ведёрко с волнами-рисунком, утолщённым ободком, ушками, ручкой и горкой песка внутри!
    const bkt = new THREE.Group();
    bkt.position.set(-0.14, 0.035, -0.04);
    root.add(bkt);

    // Корпус ведёрка
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.155, 0.34, 18), bucketMat);
    body.position.y = 0.17;
    bkt.add(body);

    // Нижний и верхний декоративные рельефные валики
    const botRing = new THREE.Mesh(new THREE.TorusGeometry(0.158, 0.015, 6, 20), rimBlueMat);
    botRing.rotation.x = Math.PI * 0.5;
    botRing.position.y = 0.018;
    bkt.add(botRing);

    const topRim = new THREE.Mesh(new THREE.TorusGeometry(0.214, 0.022, 8, 22), rimBlueMat);
    topRim.rotation.x = Math.PI * 0.5;
    topRim.position.y = 0.34;
    bkt.add(topRim);

    // Горка влажного золотого песка внутри ведёрка!
    const sandMound = new THREE.Mesh(new THREE.SphereGeometry(0.195, 14, 8), sandFillMat);
    sandMound.scale.set(1.0, 0.48, 1.0);
    sandMound.position.y = 0.31;
    bkt.add(sandMound);

    // Ушки крепления и жёлтая дуговая ручка с удобной накладкой-грипом сверху
    for (const sx of [-0.22, 0.22]) {
      const lug = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.028, 8), rimBlueMat);
      lug.rotation.z = Math.PI * 0.5;
      lug.position.set(sx, 0.315, 0);
      bkt.add(lug);
    }
    const handleGroup = new THREE.Group();
    handleGroup.position.y = 0.315;
    handleGroup.rotation.x = 0.38; // ручка чуть откинута вперёд — выглядит очень естественно!
    bkt.add(handleGroup);

    const wire = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.013, 6, 18, Math.PI), yellowMat);
    handleGroup.add(wire);

    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.14, 10), yellowMat);
    grip.rotation.z = Math.PI * 0.5;
    grip.position.y = 0.22;
    handleGroup.add(grip);

    // 2B. Объёмная мультяшная лопатка-совок с бортиками и D-образной ручкой (прислонена к ведёрку и песку!)
    const shovel = new THREE.Group();
    shovel.position.set(0.32, 0.055, 0.15);
    shovel.rotation.y = -0.55;
    shovel.rotation.z = 0.18;
    root.add(shovel);

    // Глубокий вогнутый совок (дно + 2 боковых бортика + задняя стенка)
    const scoopFloor = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.020, 0.14), redMat);
    scoopFloor.position.set(0.14, 0.0, 0);
    shovel.add(scoopFloor);
    for (const sz of [-0.068, 0.068]) {
      const sideWall = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.044, 0.016), redMat);
      sideWall.position.set(0.135, 0.022, sz);
      shovel.add(sideWall);
    }
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.044, 0.148), redMat);
    backWall.position.set(0.042, 0.022, 0);
    shovel.add(backWall);

    // Черенок
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.020, 0.26, 8), redMat);
    shaft.rotation.z = Math.PI * 0.5;
    shaft.position.set(-0.08, 0.025, 0);
    shovel.add(shaft);

    // Удобная D-образная рукоятка на конце черенка
    const dRing = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.015, 6, 14), yellowMat);
    dRing.rotation.x = Math.PI * 0.5;
    dRing.position.set(-0.24, 0.025, 0);
    shovel.add(dRing);

    // 2C. Яркая коралловая формочка-звёздочка для песка рядом на переднем плане
    const moldShape = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const r = i % 2 === 0 ? 0.15 : 0.072;
      if (i === 0) moldShape.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else moldShape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    moldShape.closePath();
    const moldGeo = new THREE.ExtrudeGeometry(moldShape, {
      depth: 0.065,
      bevelEnabled: true,
      bevelThickness: 0.014,
      bevelSize: 0.012,
      bevelSegments: 2
    });
    moldGeo.rotateX(-Math.PI * 0.5);
    const mold = new THREE.Mesh(moldGeo, coralStarMat);
    mold.position.set(0.18, 0.036, -0.26);
    mold.rotation.y = 0.4;
    root.add(mold);

    return root;
  }

  /**
   * 3. ДЕТАЛИЗИРОВАННЫЙ ПЕСОЧНЫЙ ЗАМОК (настоящая лепная крепость с холмиком, зубцами, аркой, окнами, ракушками и волнистым флагом!)
   */

  function buildDetailedSandcastle350() {
    const root = new THREE.Group();
    const sandMat = matTowel(0xffffff, 5);
    const floorSandMat = matTowel(0xffffff, 6, { flags: 2 });
    const darkRecessMat = matTowel(0x9a6e32, 0);
    const woodMat = matTowel(0xb87c40, 0);
    const flagRedMat = matTowel(0xf24c3e, 0);
    const flagGoldMat = matTowel(0xffd23f, 0);
    const shellPinkMat = matTowel(0xffc6bc, 0);
    const starCoralMat = matTowel(0xff7844, 0);


    // Органичный песчаный холм-насыпь, из которого вырастает замок!
    const mound = new THREE.Mesh(new THREE.CylinderGeometry(0.64, 0.84, 0.14, 16), sandMat);
    mound.position.y = 0.09;
    root.add(mound);

    // Главный квадратный двор-стены крепости (слегка расширяющиеся книзу!)
    const walls = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.54, 0.34, 4), sandMat);
    walls.rotation.y = Math.PI * 0.25;
    walls.position.y = 0.30;
    root.add(walls);

    // Зубцы-мерлоны вдоль всех 4 верхних граней крепостной стены!
    for (let side = 0; side < 4; side++) {
      const a = side * Math.PI * 0.5;
      for (const off of [-0.14, 0.0, 0.14]) {
        const m = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.075, 0.085), sandMat);
        const rx = Math.cos(a) * 0.32 - Math.sin(a) * off;
        const rz = Math.sin(a) * 0.32 + Math.cos(a) * off;
        m.position.set(rx, 0.50, rz);
        root.add(m);
      }
    }

    // Углублённые арочные ворота спереди + песчаный свод-арка + ступеньки-мостик!
    const gateFrame = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.22, 0.09), sandMat);
    gateFrame.position.set(0, 0.25, 0.36);
    root.add(gateFrame);

    const gateArch = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.09, 10, 1, false, 0, Math.PI), sandMat);
    gateArch.rotation.z = Math.PI * 0.5;
    gateArch.rotation.y = Math.PI * 0.5;
    gateArch.position.set(0, 0.35, 0.36);
    root.add(gateArch);

    const gateHole = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.17, 0.04), darkRecessMat);
    gateHole.position.set(0, 0.23, 0.40);
    root.add(gateHole);

    const gateHoleTop = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.04, 10), darkRecessMat);
    gateHoleTop.rotation.x = Math.PI * 0.5;
    gateHoleTop.position.set(0, 0.315, 0.40);
    root.add(gateHoleTop);

    // 2 песчаные ступеньки перед воротами
    const step1 = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.055, 0.14), sandMat);
    step1.position.set(0, 0.14, 0.48);
    root.add(step1);
    const step2 = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.045, 0.12), sandMat);
    step2.position.set(0, 0.09, 0.58);
    root.add(step2);

    // 4 угловые круглые башни с расширяющимися парапетами, зубцами, окошками и конусными крышами!
    const corners = [
      [-0.36, 0.36, 0.54, true],
      [0.36, 0.36, 0.54, true],
      [-0.36, -0.36, 0.58, false],
      [0.36, -0.36, 0.52, false],
    ];
    for (const [cx, cz, th, isFront] of corners) {
      const tw = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.165, th, 12), sandMat);
      tw.position.set(cx, 0.12 + th * 0.5, cz);
      root.add(tw);

      // Выступающий верхний пояс башни
      const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.140, 0.075, 12), sandMat);
      crown.position.set(cx, 0.12 + th, cz);
      root.add(crown);

      // 6 зубцов по кругу башни
      for (let k = 0; k < 6; k++) {
        const ka = (k / 6) * Math.PI * 2;
        const mer = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.055, 0.055), sandMat);
        mer.position.set(cx + Math.cos(ka) * 0.122, 0.12 + th + 0.055, cz + Math.sin(ka) * 0.122);
        mer.rotation.y = -ka;
        root.add(mer);
      }

      // Конусная песчаная крыша-шпиль (на 2 задних + 1 передней, а одна башня со смотровой площадкой!)
      if (!isFront || cx < 0) {
        const roof = new THREE.Mesh(new THREE.ConeGeometry(0.135, 0.22, 12), sandMat);
        roof.position.set(cx, 0.12 + th + 0.14, cz);
        root.add(roof);
      }

      // Маленькое арочное окошко-бойница на башне
      const winAng = Math.atan2(cx, cz);
      const win = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.095, 0.03), darkRecessMat);
      win.position.set(cx + Math.sin(winAng) * 0.14, 0.44, cz + Math.cos(winAng) * 0.14);
      win.rotation.y = winAng;
      root.add(win);
    }

    // Главный центральный донжон (высокая башня) с окошком, конусным шпилем и волнистым флажком!
    const keep = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.21, 0.72, 14), sandMat);
    keep.position.y = 0.46;
    root.add(keep);

    const keepParapet = new THREE.Mesh(new THREE.CylinderGeometry(0.205, 0.185, 0.085, 14), sandMat);
    keepParapet.position.y = 0.83;
    root.add(keepParapet);

    for (let k = 0; k < 8; k++) {
      const ka = (k / 8) * Math.PI * 2;
      const mer = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.06, 0.062), sandMat);
      mer.position.set(Math.cos(ka) * 0.165, 0.895, Math.sin(ka) * 0.165);
      mer.rotation.y = -ka;
      root.add(mer);
    }

    const keepRoof = new THREE.Mesh(new THREE.ConeGeometry(0.175, 0.28, 14), sandMat);
    keepRoof.position.y = 1.00;
    root.add(keepRoof);

    // Окошко донжона
    const keepWin = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.12, 0.03), darkRecessMat);
    keepWin.position.set(0, 0.66, 0.185);
    root.add(keepWin);

    // Деревянный флагшток с золотым шариком и волнистым 3D-флажком!
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.015, 0.36, 6), woodMat);
    pole.position.y = 1.28;
    root.add(pole);

    const poleBall = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 6), flagGoldMat);
    poleBall.position.y = 1.47;
    root.add(poleBall);

    // Волнистый вымпел-флажок (сегментированный, слегка развевается!)
    const flagGeo = new THREE.BoxGeometry(0.28, 0.14, 0.016, 6, 1, 1);
    const fPos = flagGeo.attributes.position;
    for (let i = 0; i < fPos.count; i++) {
      const fx = fPos.getX(i); // -0.14..+0.14
      const fy = fPos.getY(i);
      const t = (fx + 0.14) / 0.28; // 0 у древка, 1 на кончике
      // Сужение в треугольный вымпел + мягкая волна по Z
      fPos.setY(i, fy * (1.0 - t * 0.55));
      fPos.setZ(i, fPos.getZ(i) + Math.sin(t * Math.PI * 1.8) * 0.032 * t);
    }
    flagGeo.computeVertexNormals();
    const flag = new THREE.Mesh(flagGeo, flagRedMat);
    flag.position.set(0.145, 1.38, 0);
    root.add(flag);

    // Декоративные маленькие ракушки и морская звёздочка, украшающие стены замка!
    const dec1 = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 6), shellPinkMat);
    dec1.scale.set(1.2, 0.9, 0.45);
    dec1.position.set(0, 0.44, 0.39);
    root.add(dec1);

    const miniStarShape = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + Math.PI * 0.1;
      const r = i % 2 === 0 ? 0.062 : 0.028;
      if (i === 0) miniStarShape.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else miniStarShape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    miniStarShape.closePath();
    const miniStarGeo = new THREE.ExtrudeGeometry(miniStarShape, {
      depth: 0.018, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.005, bevelSegments: 1
    });
    const dec2 = new THREE.Mesh(miniStarGeo, starCoralMat);
    dec2.position.set(-0.36, 0.28, 0.505);
    root.add(dec2);

    return root;
  }

  function buildDetailedBeachPillow350() {
    const pillowGroup = new THREE.Group();
    const pillowMat = matTowel(0xffffff, 3);
    const seamMat = matTowel(0x3a9ec8, 0);
    const tasselMat = matTowel(0xf2644e, 0);

    // Создаём реальную 3D-подушку из плотного BoxGeometry (16×4×12), деформируя в пухлую форму с приплюснутыми швами и ушками!
    const pw = 0.50, ph = 0.145, pd = 0.34;
    const pGeo = new THREE.BoxGeometry(pw, ph, pd, 16, 4, 12);
    const pos = pGeo.attributes.position;
    const uv = pGeo.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i);
      let y = pos.getY(i);
      let z = pos.getZ(i);
      const nx = x / (pw * 0.5); // -1..1
      const ny = y / (ph * 0.5); // -1..1
      const nz = z / (pd * 0.5); // -1..1

      // Пухлый профиль: максимальная толщина в центре, мягко сходится к шву по периметру
      const puffX = Math.cos(Math.min(1.0, Math.abs(nx)) * Math.PI * 0.5);
      const puffZ = Math.cos(Math.min(1.0, Math.abs(nz)) * Math.PI * 0.5);
      const puff = Math.pow(Math.max(0.0, puffX * puffZ), 0.58);

      // Лёгкое «прищипывание» по краю + мягкое вытягивание 4 уголков-ушек подушки
      const cornerFactor = Math.pow(Math.abs(nx * nz), 2.2);
      x *= (1.0 + cornerFactor * 0.09);
      z *= (1.0 + cornerFactor * 0.09);

      // Верхняя сторона чуть более выпуклая, нижняя — чуть более плоская, чтобы естественно лежать на полотенце
      const thickness = 0.12 + 0.88 * puff;
      let newY = y * thickness;
      if (ny > 0) {
        // Лёгкая уютная складка-ямочка в самом центре, как у мягкой набивной подушки
        const r2 = nx * nx + nz * nz;
        newY += Math.exp(-r2 * 1.4) * 0.012 - Math.exp(-r2 * 12.0) * 0.008;
      } else {
        newY *= 0.65;
      }

      pos.setXYZ(i, x, newY + 0.048, z);

      // Планарная UV-развёртка сверху/снизу, чтобы тканевые полоски и лён ложились идеально ровно без растяжек!
      uv.setXY(i, (nx + 1.0) * 0.5, (nz + 1.0) * 0.5);
    }
    pGeo.computeVertexNormals();
    pillowGroup.add(new THREE.Mesh(pGeo, pillowMat));

    // Аккуратный прошитый кант-шнурок по всему прямоугольному периметру подушки
    const seamPts = [];
    const segs = 40;
    for (let i = 0; i <= segs; i++) {
      const t = (i / segs) * Math.PI * 2;
      // Суперэллипс (скруглённый прямоугольник) с лёгким расширением на уголках
      const ct = Math.cos(t), st = Math.sin(t);
      const sx = Math.sign(ct) * Math.pow(Math.abs(ct), 0.35) * (pw * 0.52);
      const sz = Math.sign(st) * Math.pow(Math.abs(st), 0.35) * (pd * 0.52);
      seamPts.push(new THREE.Vector3(sx, 0.048, sz));
    }
    const seamCurve = new THREE.CatmullRomCurve3(seamPts, true);
    const seamTube = new THREE.Mesh(new THREE.TubeGeometry(seamCurve, 44, 0.010, 6, true), seamMat);
    pillowGroup.add(seamTube);

    // 4 симпатичные коралловые кисточки-помпоны на уголках подушки!
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const pom = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 6), tasselMat);
        pom.position.set(sx * (pw * 0.545), 0.042, sz * (pd * 0.545));
        pillowGroup.add(pom);
      }
    }

    return pillowGroup;
  }

  /**
   * 2. СТИЛЬНЫЕ ПЛЯЖНЫЕ СОЛНЦЕЗАЩИТНЫЕ ОЧКИ WAYFARER (толстая коралловая оправа, градиентные линзы с бликами, сложенные дужки!)
   */
  function buildDetailedSunglasses350() {
    const shades = new THREE.Group();
    const frameMat = matTowel(0xf05642, 0);     // Яркая летняя кораллово-красная оправа!
    const rivetMat = matTowel(0xf4f7fa, 0);     // Серебристые заклёпки-шарниры
    const lensMat = matTowel(0xffffff, 7);      // Глянцевая поляризационная линза с градиентом и бликом (Tex 7)

    // Вспомогательная форма для стильной трапециевидной оправы Wayfarer
    function makeLensShape(w, h) {
      const s = new THREE.Shape();
      s.moveTo(-w * 0.92, h * 0.72);
      s.quadraticCurveTo(0, h * 1.02, w * 0.95, h * 0.78);
      s.quadraticCurveTo(w * 1.06, 0.0, w * 0.76, -h * 0.82);
      s.quadraticCurveTo(0, -h * 1.06, -w * 0.74, -h * 0.78);
      s.quadraticCurveTo(-w * 1.04, 0.0, -w * 0.92, h * 0.72);
      return s;
    }

    // Очки лежат на полотенце (слегка приподняты на толщину оправы + естественный наклон вперёд)
    const frameGroup = new THREE.Group();
    frameGroup.position.set(0, 0.056, 0.065);
    frameGroup.rotation.x = -0.18; // чуть откинуты назад, опираясь на дужки!
    shades.add(frameGroup);

    for (const side of [-1, 1]) {
      const cx = side * 0.086;

      // Внешняя толстая скульптурная оправа (Shape с отверстием под линзу)
      const outer = makeLensShape(0.074, 0.058);
      const hole = makeLensShape(0.056, 0.042);
      outer.holes.push(hole);

      const rimGeo = new THREE.ExtrudeGeometry(outer, {
        depth: 0.016,
        bevelEnabled: true,
        bevelThickness: 0.004,
        bevelSize: 0.004,
        bevelSegments: 2
      });
      rimGeo.center();
      const rimMesh = new THREE.Mesh(rimGeo, frameMat);
      rimMesh.position.set(cx, 0, 0);
      if (side < 0) rimMesh.scale.x = -1;
      frameGroup.add(rimMesh);

      // Поляризационная линза с правильной 0..1 UV-развёрткой для красивого диагонального блика!
      const lensShape = makeLensShape(0.060, 0.046);
      const lensGeo = new THREE.ExtrudeGeometry(lensShape, {
        depth: 0.008,
        bevelEnabled: false
      });
      lensGeo.center();
      const lPos = lensGeo.attributes.position;
      const lUv = lensGeo.attributes.uv;
      for (let i = 0; i < lPos.count; i++) {
        lUv.setXY(i, (lPos.getX(i) / 0.12) + 0.5, (lPos.getY(i) / 0.095) + 0.5);
      }
      const lensMesh = new THREE.Mesh(lensGeo, lensMat);
      lensMesh.position.set(cx, 0, 0.002);
      if (side < 0) lensMesh.scale.x = -1;
      frameGroup.add(lensMesh);

      // Выступающий уголок-шарнир с серебристой заклёпкой!
      const wing = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.024, 0.018), frameMat);
      wing.position.set(side * 0.158, 0.028, -0.002);
      frameGroup.add(wing);

      const rivet = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.006, 0.006), rivetMat);
      rivet.position.set(side * 0.158, 0.028, 0.010);
      frameGroup.add(rivet);

      // Объёмная сужающаяся дужка с загнутым заушником, уходящая назад и опирающаяся на полотенце!
      const armCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.162, 0.028, -0.006),
        new THREE.Vector3(side * 0.160, 0.016, -0.105),
        new THREE.Vector3(side * 0.146, -0.002, -0.205),
        new THREE.Vector3(side * 0.132, -0.046, -0.245),
      ]);
      const armGeo = new THREE.TubeGeometry(armCurve, 14, 0.0095, 6, false);
      const armMesh = new THREE.Mesh(armGeo, frameMat);
      frameGroup.add(armMesh);
    }

    // Скульптурная переносица-мостик (Keyhole bridge)
    const bridgeCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.022, 0.024, 0.0),
      new THREE.Vector3(0.0, 0.032, 0.005),
      new THREE.Vector3(0.022, 0.024, 0.0),
    ]);
    const bridge = new THREE.Mesh(new THREE.TubeGeometry(bridgeCurve, 8, 0.010, 6, false), frameMat);
    frameGroup.add(bridge);

    return shades;
  }

  /**
   * 3. СОЧНЫЙ ЛЕТНИЙ КОКТЕЙЛЬ / СТАКАН ЛИМОНАДА (гранёный стакан с оранжево-жёлтым лимонадом, 3D-льдом, сочной долькой лимона, полосатой трубочкой и зонтиком!)
   */
  function buildDetailedTropicalDrink350() {
    const drink = new THREE.Group();
    const glassTexMat = matTowel(0xffffff, 8);       // Градиентный лимонад со льдом и пузырьками (Tex 8)
    const rimGlassMat = matTowel(0xd8f2fc, 0);       // Гладкий стеклянный ободок и толстое дно
    const liquidTopMat = matTowel(0xffd23a, 0);      // Яркая золотистая поверхность лимонада сверху
    const iceMat = matTowel(0xe6f8ff, 0);            // Прохладные 3D-кубики льда
    const lemonFaceMat = matTowel(0xffffff, 9);      // Детализированная сочная долька лимона (Tex 9)
    const lemonRindMat = matTowel(0xf6cc18, 0);      // Цедра лимона по торцу
    const strawRedMat = matTowel(0xf2483c, 0);       // Красные полосы трубочки
    const strawWhiteMat = matTowel(0xfffaf0, 0);     // Белые полосы трубочки
    const woodMat = matTowel(0xd4a058, 0);           // Деревянная шпажка зонтика
    const umbPinkMat = matTowel(0xff5a8a, 0);        // Яркий коктейльный мини-зонтик!
    const umbYellowMat = matTowel(0xffdc42, 0);      // Полосы мини-зонтика

    // Толстое стеклянное донышко (тяжёлый устойчивый коктейльный бокал)
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.060, 0.026, 14), rimGlassMat);
    base.position.y = 0.013;
    drink.add(base);

    // Основной высокий 14-гранный летний стакан с текстурой золотого лимонада, пузырьков и бликов!
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.064, 0.225, 14), glassTexMat);
    cup.position.y = 0.135;
    drink.add(cup);

    // Гладкий стеклянный ободок сверху
    const topRim = new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.0085, 8, 20), rimGlassMat);
    topRim.rotation.x = Math.PI * 0.5;
    topRim.position.y = 0.246;
    drink.add(topRim);

    // Поверхность золотистого лимонада внутри (чуть ниже ободка, чтобы было видно глубину стакана!)
    const liqSurface = new THREE.Mesh(new THREE.CylinderGeometry(0.080, 0.078, 0.016, 14), liquidTopMat);
    liqSurface.position.y = 0.212;
    drink.add(liqSurface);

    // 3 выступающих 3D-кубика льда, плавающих на поверхности лимонада!
    const iceConfigs = [
      [-0.028, 0.224, 0.018, 0.28, 0.45, 0.18],
      [0.028, 0.220, -0.022, -0.22, 1.10, -0.25],
      [0.012, 0.226, 0.032, 0.15, -0.60, 0.30],
    ];
    for (const [ix, iy, iz, rx, ry, rz] of iceConfigs) {
      const ice = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.036, 0.044), iceMat);
      ice.position.set(ix, iy, iz);
      ice.rotation.set(rx, ry, rz);
      drink.add(ice);
    }

    // Детализированная 3D-долька лимона на краешке стакана (текстура с 8 дольками и белой прослойкой!)
    const lemonGroup = new THREE.Group();
    lemonGroup.position.set(-0.082, 0.248, 0.015);
    lemonGroup.rotation.set(0.18, 0.25, 0.42);
    drink.add(lemonGroup);

    const lemonRind = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.056, 0.016, 16), lemonRindMat);
    lemonRind.rotation.x = Math.PI * 0.5;
    lemonGroup.add(lemonRind);

    // Две текстурированные грани дольки лимона (спереди и сзади)
    for (const sz of [-0.0085, 0.0085]) {
      const disc = new THREE.Mesh(new THREE.CircleGeometry(0.055, 16), lemonFaceMat);
      disc.position.z = sz;
      if (sz < 0) disc.rotation.y = Math.PI;
      lemonGroup.add(disc);
    }

    // Полосатая красно-белая изогнутая трубочка (сегменты с чередованием цвета!)
    const strawGroup = new THREE.Group();
    strawGroup.position.set(0.020, 0.19, 0.005);
    strawGroup.rotation.z = -0.18;
    drink.add(strawGroup);

    for (let i = 0; i < 6; i++) {
      const seg = new THREE.Mesh(
        new THREE.CylinderGeometry(0.009, 0.009, 0.026, 8),
        i % 2 === 0 ? strawRedMat : strawWhiteMat
      );
      seg.position.y = i * 0.025;
      strawGroup.add(seg);
    }
    // Верхняя согнутая часть трубочки
    const bendGroup = new THREE.Group();
    bendGroup.position.set(0, 0.145, 0);
    bendGroup.rotation.z = -0.88;
    strawGroup.add(bendGroup);
    for (let i = 0; i < 4; i++) {
      const seg = new THREE.Mesh(
        new THREE.CylinderGeometry(0.009, 0.009, 0.024, 8),
        i % 2 === 0 ? strawWhiteMat : strawRedMat
      );
      seg.position.y = 0.012 + i * 0.023;
      bendGroup.add(seg);
    }

    // Милый коктейльный бумажный мини-зонтик на деревянной шпажке!
    const umbGroup = new THREE.Group();
    umbGroup.position.set(-0.012, 0.215, -0.025);
    umbGroup.rotation.set(-0.22, 0.3, 0.36);
    drink.add(umbGroup);

    const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.0038, 0.0038, 0.16, 6), woodMat);
    stick.position.y = 0.075;
    umbGroup.add(stick);

    // Восьмиугольный полосатый купол зонтика
    const canopy = new THREE.Mesh(new THREE.ConeGeometry(0.078, 0.042, 8), umbPinkMat);
    canopy.position.y = 0.145;
    umbGroup.add(canopy);
    const canopyTop = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.022, 8), umbYellowMat);
    canopyTop.position.y = 0.158;
    umbGroup.add(canopyTop);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.008, 6, 5), woodMat);
    tip.position.y = 0.172;
    umbGroup.add(tip);

    return drink;
  }

  /**
   * ПОЛНЫЙ КОМПЛЕКТ ПОЛОТЕНЦА С ОБНОВЛЁННЫМИ ПОДУШКОЙ, ОЧКАМИ И ЛИМОНАДОМ!
   */
  function buildDetailedBeachTowelSetV2_350() {
    const root = new THREE.Group();
    const towelMat = matTowel(0xffffff, 1);
    const hatMat = matTowel(0xffffff, 2);
    const sandPadMat = matTowel(0xffffff, 6, { flags: 2 });
    const fringeMat = matTowel(0xfff6dc, 0);
    const ribbonMat = matTowel(0xee5544, 0);


    // Волнистое махровое полотенце (16×12) с загнутым уголком и бахромой
    const tw = 1.62, td = 1.04;
    function evalTowelY(u, v) {
      const wave = Math.sin(u * 4.5) * 0.011 + Math.cos(v * 3.8 + u * 2.0) * 0.008;
      const cornerT = Math.max(0, (u - 0.72) / 0.28) * Math.max(0, (v - 0.65) / 0.35);
      const curl = cornerT * cornerT * 0.085;
      return 0.056 + wave + curl;
    }

    const towelGeo = new THREE.BoxGeometry(tw, 0.024, td, 16, 1, 12);
    const tPos = towelGeo.attributes.position;
    for (let i = 0; i < tPos.count; i++) {
      const px = tPos.getX(i), py = tPos.getY(i), pz = tPos.getZ(i);
      const u = px / tw + 0.5;
      const v = pz / td + 0.5;
      tPos.setY(i, py + evalTowelY(u, v));
    }
    towelGeo.computeVertexNormals();
    root.add(new THREE.Mesh(towelGeo, towelMat));

    // Бахрома на коротких сторонах
    for (const side of [-1, 1]) {
      const uEdge = side < 0 ? 0.0 : 1.0;
      for (let i = 0; i < 11; i++) {
        const v = (i + 0.5) / 11;
        const pz = (v - 0.5) * (td - 0.06);
        const py = evalTowelY(uEdge, v);
        const tassel = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.008, 0.095, 5), fringeMat);
        tassel.rotation.z = Math.PI * 0.5 + side * 0.14;
        tassel.rotation.y = (i % 3 - 1) * 0.08;
        tassel.position.set(side * (tw * 0.5 + 0.030), py - 0.004, pz);
        root.add(tassel);
      }
    }

    // Новая прямоугольная пляжная подушка
    const pillow = buildDetailedBeachPillow350();
    pillow.position.set(-0.42, 0.052, -0.17);
    pillow.rotation.y = 0.22;
    root.add(pillow);

    // Одобренная соломенная шляпа
    const hat = new THREE.Group();
    hat.position.set(0.24, 0.065, -0.17);
    hat.rotation.y = -0.45;
    hat.rotation.z = 0.05;
    root.add(hat);

    const brimSolidGeo = new THREE.CylinderGeometry(0.34, 0.34, 0.024, 28, 1);
    const bsPos = brimSolidGeo.attributes.position;
    for (let i = 0; i < bsPos.count; i++) {
      const bx = bsPos.getX(i), bz = bsPos.getZ(i), by = bsPos.getY(i);
      const r = Math.hypot(bx, bz);
      const ang = Math.atan2(bz, bx);
      const edgeT = Math.max(0, (r - 0.14) / 0.20);
      const wave = Math.sin(ang * 3.0 + 0.5) * 0.024 * edgeT;
      bsPos.setY(i, by + 0.022 + wave);
    }
    brimSolidGeo.computeVertexNormals();
    hat.add(new THREE.Mesh(brimSolidGeo, hatMat));

    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.175, 0.15, 16), hatMat);
    crown.position.y = 0.095;
    hat.add(crown);
    const crownTop = new THREE.Mesh(new THREE.SphereGeometry(0.145, 16, 8), hatMat);
    crownTop.scale.set(1.0, 0.42, 1.0);
    crownTop.position.y = 0.17;
    hat.add(crownTop);

    const ribbon = new THREE.Mesh(new THREE.CylinderGeometry(0.172, 0.179, 0.044, 16), ribbonMat);
    ribbon.position.y = 0.056;
    hat.add(ribbon);
    const bowKnot = new THREE.Mesh(new THREE.SphereGeometry(0.024, 6, 5), ribbonMat);
    bowKnot.position.set(0.178, 0.058, 0.03);
    hat.add(bowKnot);
    for (const sgn of [-1, 1]) {
      const loop = new THREE.Mesh(new THREE.SphereGeometry(0.038, 7, 5), ribbonMat);
      loop.scale.set(0.45, 0.65, 1.15);
      loop.position.set(0.185, 0.062, 0.03 + sgn * 0.045);
      hat.add(loop);
    }

    // Новые стильные очки Wayfarer
    const shades = buildDetailedSunglasses350();
    shades.position.set(-0.14, 0.060, 0.26);
    shades.rotation.y = 0.34;
    root.add(shades);

    // Новый тропический коктейль-лимонад
    const drink = buildDetailedTropicalDrink350();
    drink.position.set(0.60, 0.056, 0.30);
    drink.rotation.y = 2.65;
    root.add(drink);

    return root;
  }

  const root = new THREE.Group();
  const lakeGroup = new THREE.Group();
  lakeGroup.position.set(lx, 0, lz);
  root.add(lakeGroup);

  // =========================================================================
  // 1. ТРЁХЗОННЫЙ СОЛНЕЧНЫЙ ОРГАНИЧНЫЙ ПЛЯЖ (влажный песок + сухой золотой + травяная кайма)
  // =========================================================================
  const drySandMat = matSand(0xffffff, 1, { flags: 2 });
  const wetSandMat = matSand(0xffffff, 2, { flags: 2 });
  const grassRimMat = matSand(0xffffff, 3, { flags: 2 });

  // Непрозрачное дно озера на y=0.045 — полностью перекрывает вспаханную землю под водой!
  const lakebedGeo = new THREE.CircleGeometry(waterR + 1.6, 40);
  lakebedGeo.rotateX(-Math.PI * 0.5);
  const lakebedMat = new THREE.MeshBasicMaterial({ color: 0x16789c });
  const lakebedMesh = new THREE.Mesh(lakebedGeo, lakebedMat);
  lakebedMesh.position.y = 0.045;
  lakebedMesh.userData.noOutline = true;
  lakebedMesh.userData.noShadow = true;
  lakeGroup.add(lakebedMesh);

  const wetGeo = buildOrganicRingGeo(
    (a) => beachShoreRadiusAt(a, waterR) - 0.45,
    (a) => beachShoreRadiusAt(a, waterR) + 1.35,
    0.06, 0.155, 56, 0.16
  );
  const wetMesh = new THREE.Mesh(wetGeo, wetSandMat);
  wetMesh.receiveShadow = true;
  wetMesh.userData.noOutline = true;
  lakeGroup.add(wetMesh);

  const dryGeo = buildOrganicRingGeo(
    (a) => beachShoreRadiusAt(a, waterR) + 1.25,
    (a) => beachShoreRadiusAt(a, shoreR),
    0.152, 0.21, 56, 0.14
  );
  const dryMesh = new THREE.Mesh(dryGeo, drySandMat);
  dryMesh.receiveShadow = true;
  dryMesh.userData.noOutline = true;
  lakeGroup.add(dryMesh);

  const rimGeo = buildOrganicRingGeo(
    (a) => beachShoreRadiusAt(a, shoreR) - 0.15,
    (a) => beachShoreRadiusAt(a, shoreR + 2.1),
    0.205, 0.025, 56, 0.18
  );
  const rimMesh = new THREE.Mesh(rimGeo, grassRimMat);
  rimMesh.receiveShadow = true;
  rimMesh.userData.noOutline = true;
  lakeGroup.add(rimMesh);

  // =========================================================================
  // 2. ЖИВАЯ 5-СЛОЙНАЯ АНИМИРОВАННАЯ ВОДА ОЗЕРА (WebGL + WebGPU)
  // =========================================================================
  const angSegs = 36, radSegs = 10;
  const wPos = [];
  const wUvs = [];
  const wIdx = [];
  const wBaseXY = [];
  for (let ir = 0; ir <= radSegs; ir++) {
    const rt = ir / radSegs;
    for (let ia = 0; ia <= angSegs; ia++) {
      const a = (ia / angSegs) * Math.PI * 2.0;
      const rEdge = beachShoreRadiusAt(a, waterR) + 0.25;
      const r = rt * rEdge;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      const y = evalLivingWaterY(x, z, 0, waterR);
      wPos.push(x, y, z);
      wBaseXY.push(x, z);
      wUvs.push(0.5 + Math.cos(a) * (rt * 0.49), 0.5 + Math.sin(a) * (rt * 0.49));
    }
  }
  const stride = angSegs + 1;
  for (let ir = 0; ir < radSegs; ir++) {
    for (let ia = 0; ia < angSegs; ia++) {
      const i00 = ir * stride + ia;
      const i10 = (ir + 1) * stride + ia;
      const i01 = ir * stride + ia + 1;
      const i11 = (ir + 1) * stride + ia + 1;
      wIdx.push(i00, i01, i11);
      wIdx.push(i00, i11, i10);
    }
  }
  const waterGeo = new THREE.BufferGeometry();
  waterGeo.setAttribute('position', new THREE.Float32BufferAttribute(wPos, 3));
  waterGeo.setAttribute('uv', new THREE.Float32BufferAttribute(wUvs, 2));
  waterGeo.setIndex(wIdx);
  waterGeo.computeVertexNormals();

  const waterBaseTex = textures300.get('water350', 1);
  const waterSurfaceMat = makeMat({
    map: waterBaseTex,
    color: 0xffffff,
    rimColor: 0xbef6ff,
    rimStrength: 0.26,
    usePbr: false,
  });
  const waterMesh = new THREE.Mesh(waterGeo, waterSurfaceMat);
  waterMesh.receiveShadow = true;
  waterMesh.userData.noOutline = true;
  lakeGroup.add(waterMesh);

  // Слой 2B: Скользящая сетка солнечных каустик Вороного (плавный скролл UV каждый кадр!)
  const causticTex = textures300.get('water350', 7, [2.6, 2.6]);
  const causticMat = new THREE.MeshBasicMaterial({
    map: causticTex,
    color: 0xdcfcff,
    transparent: true,
    opacity: 0.42,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const causticGeo = waterGeo.clone();
  const cPosInit = causticGeo.attributes.position;
  for (let i = 0; i < cPosInit.count; i++) {
    cPosInit.setY(i, cPosInit.getY(i) + 0.016);
  }
  const causticMesh = new THREE.Mesh(causticGeo, causticMat);
  causticMesh.userData.noOutline = true;
  causticMesh.userData.noShadow = true;
  lakeGroup.add(causticMesh);

  // Слой 3: Дышащий прибой у кромки берега (динамическая белая пенная лента!)
  const foamSegs = 56;
  const foamPositions = new Float32Array((foamSegs + 1) * 2 * 3);
  const foamUvs = new Float32Array((foamSegs + 1) * 2 * 2);
  const foamIdx = [];
  for (let i = 0; i <= foamSegs; i++) {
    const a = (i / foamSegs) * Math.PI * 2.0;
    const u = i / foamSegs;
    foamUvs[i * 4 + 0] = u * 8.0; foamUvs[i * 4 + 1] = 0.0;
    foamUvs[i * 4 + 2] = u * 8.0; foamUvs[i * 4 + 3] = 1.0;
  }
  for (let i = 0; i < foamSegs; i++) {
    const i00 = i * 2, i01 = i * 2 + 1, i10 = (i + 1) * 2, i11 = (i + 1) * 2 + 1;
    foamIdx.push(i00, i11, i01);
    foamIdx.push(i00, i10, i11);
  }
  const foamGeo = new THREE.BufferGeometry();
  foamGeo.setAttribute('position', new THREE.BufferAttribute(foamPositions, 3));
  foamGeo.setAttribute('uv', new THREE.BufferAttribute(foamUvs, 2));
  foamGeo.setIndex(foamIdx);

  const foamMat = new THREE.MeshBasicMaterial({
    color: 0xf4feff,
    transparent: true,
    opacity: 0.84,
    depthWrite: false,
  });
  const foamMesh = new THREE.Mesh(foamGeo, foamMat);
  foamMesh.userData.noOutline = true;
  foamMesh.userData.noShadow = true;
  lakeGroup.add(foamMesh);

  function updateFoamRibbon(elapsed) {
    const pRad = elapsed * 1.9;
    const posAttr = foamGeo.attributes.position;
    for (let i = 0; i <= foamSegs; i++) {
      const a = (i / foamSegs) * Math.PI * 2.0;
      const ca = Math.cos(a), sa = Math.sin(a);
      const baseEdge = beachShoreRadiusAt(a, waterR);
      const surge = Math.sin(pRad + a * 2.0) * 0.28 + Math.cos(pRad * 1.6 - a * 4.0) * 0.11;
      const rIn = baseEdge - 0.26 + surge;
      const rOut = rIn + 0.36 + 0.12 * Math.sin(a * 7.0 + pRad);
      const idx0 = i * 2;
      posAttr.setXYZ(idx0, ca * rIn, 0.162, sa * rIn);
      posAttr.setXYZ(idx0 + 1, ca * rOut, 0.148, sa * rOut);
    }
    posAttr.needsUpdate = true;
  }
  updateFoamRibbon(0);

  // Слой 4: Расходящиеся круги по воде (3 пары колец в разных фазах)
  const rippleSpots = [
    { x: 1.8, z: 1.2, ph: 0.0 },
    { x: -2.2, z: 3.6, ph: 0.34 },
    { x: 3.9, z: -2.8, ph: 0.67 },
  ];
  const rippleRings = [];
  const baseRingGeo = new THREE.RingGeometry(0.86, 1.0, 24);
  baseRingGeo.rotateX(-Math.PI * 0.5);
  for (const sp of rippleSpots) {
    const rm1 = new THREE.MeshBasicMaterial({ color: 0xe6fcff, transparent: true, opacity: 0.75, depthWrite: false, side: THREE.DoubleSide });
    const m1 = new THREE.Mesh(baseRingGeo, rm1);
    m1.userData.noOutline = true; m1.userData.noShadow = true;
    lakeGroup.add(m1);

    const rm2 = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide });
    const m2 = new THREE.Mesh(baseRingGeo, rm2);
    m2.userData.noOutline = true; m2.userData.noShadow = true;
    lakeGroup.add(m2);

    rippleRings.push({ x: sp.x, z: sp.z, ph: sp.ph, m1, m2 });
  }

  // Слой 4B: Мерцающие солнечные блики-звёздочки
  const sparkleMat = new THREE.MeshBasicMaterial({ color: 0xfffde6, transparent: true, opacity: 0.9, depthWrite: false });
  const sparkleCoords = [
    [0.5, -1.8, 0.0], [3.1, 1.4, 0.22], [-0.9, 2.2, 0.48],
    [4.6, 0.2, 0.71], [-2.8, -0.6, 0.14], [2.1, -4.4, 0.60],
    [-0.4, 4.9, 0.85], [5.2, -3.2, 0.36],
  ];
  const sparkles = [];
  for (const [sx, sz, ph] of sparkleCoords) {
    const star = buildSparkleStarMesh(sparkleMat, 0.22);
    star.position.set(sx, 0.11, sz);
    lakeGroup.add(star);
    sparkles.push({ mesh: star, x: sx, z: sz, ph });
  }

  // Слой 5: Плавающие покачивающиеся кувшинки с цветущими лотосами!
  const lilyTexMat = matWater(0xffffff, 4);
  const petalPinkMat = makeMat({ color: 0xff8cb4 });
  const petalCreamMat = makeMat({ color: 0xfff2d2 });
  const flowerGoldMat = makeMat({ color: 0xffcf38 });
  const lilyConfigs = [
    [4.4, 3.3, 0.82, true, petalPinkMat, 0.4],
    [5.5, 2.3, 0.65, false, petalPinkMat, 2.1],
    [3.4, 4.4, 0.72, true, petalCreamMat, 4.2],
    [-4.6, 4.1, 0.78, true, petalPinkMat, 1.2],
    [-3.5, 5.1, 0.62, false, petalPinkMat, 3.6],
    [5.1, -4.2, 0.74, true, petalCreamMat, 5.1],
  ];
  const floatingLilies = [];
  for (const [fx, fz, sc, hasFl, pMat, rotY] of lilyConfigs) {
    const pad = buildWaterLilyMesh(lilyTexMat, pMat, flowerGoldMat, sc, hasFl);
    mergeStaticGroupByMaterial(pad, { castShadowMinSize: 999, buildOutlineGeo: false, receiveShadow: false });
    pad.position.set(fx, 0.09, fz);
    pad.rotation.y = rotY;
    lakeGroup.add(pad);
    floatingLilies.push({ mesh: pad, x: fx, z: fz, baseRotY: rotY });
  }

  // =========================================================================
  // 3. ДЕРЕВЯННЫЙ ПИРС + ОДОБРЕННЫЙ ФОНАРНЫЙ СТОЛБ + ПЕННЫЕ КОЛЬЦА У СВАЙ
  // =========================================================================
  const pierWoodMat = matWater(0xffffff, 5);
  const pierPostMat = makeMat({ map: textures300.get('water350', 5), color: 0x8d5a32 });

  const pierGroup = new THREE.Group();
  const pierYaw = Math.atan2(lx - 48.0, lz - 40.0);
  pierGroup.position.set(49.2, 0, 41.2);
  pierGroup.rotation.y = pierYaw;

  const pierStatic = new THREE.Group();
  for (let i = 0; i < 10; i++) {
    const plank = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.12, 0.48), pierWoodMat);
    plank.position.set(0, 0.22, -2.2 + i * 0.52);
    plank.receiveShadow = true;
    plank.castShadow = true;
    pierStatic.add(plank);
  }
  const pierPilingCollars = [];
  const collarMat = new THREE.MeshBasicMaterial({ color: 0xf4feff, transparent: true, opacity: 0.80, depthWrite: false });
  const pilingPositions = [];
  for (const sx of [-2.05, 2.05]) {
    for (const sz of [-2.0, 0.3, 2.55]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 1.05, 8), pierPostMat);
      post.position.set(sx, 0.38, sz);
      pierStatic.add(post);
      pilingPositions.push([sx, sz]);
    }
  }
  mergeStaticGroupByMaterial(pierStatic, { castShadowMinSize: 0.35 , buildOutlineGeo: true });
  outlineMgr.addOutlineToGroup(pierStatic, 0.024);
  freezeStaticMatrices(pierStatic);
  pierGroup.add(pierStatic);

  // Живые пенные колечки вокруг передних свай пирса, стоящих в воде!
  for (let i = 0; i < pilingPositions.length; i++) {
    const [sx, sz] = pilingPositions[i];
    if (sz < 0.0) continue; // задние сваи на сухом песке
    const colMesh = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.035, 5, 16), collarMat);
    colMesh.rotation.x = Math.PI * 0.5;
    colMesh.position.set(sx, 0.168, sz);
    colMesh.userData.noOutline = true;
    colMesh.userData.noShadow = true;
    pierGroup.add(colMesh);
    pierPilingCollars.push({ mesh: colMesh, ph: i * 1.1 });
  }

  // Одобренный детализированный фонарный столб на краю пирса (сбатченный без потери покачивания фонаря)!
  const pierLantern = buildPierLanternPost350();
  const hangingLantern = pierLantern.userData.hangingLantern || null;
  pierLantern.updateMatrixWorld(true);
  if (hangingLantern) {
    if (hangingLantern.parent !== pierLantern) pierLantern.attach(hangingLantern);
    pierLantern.remove(hangingLantern);
  }
  mergeStaticGroupByMaterial(pierLantern, { castShadowMinSize: 0.35, buildOutlineGeo: true });
  if (hangingLantern) {
    mergeStaticGroupByMaterial(hangingLantern, { castShadowMinSize: 0.99, buildOutlineGeo: true });
    pierLantern.add(hangingLantern);
  }
  pierLantern.position.set(-2.15, 0.14, -2.0);
  pierLantern.rotation.y = 0.45;
  pierLantern.scale.setScalar(0.76);
  outlineMgr.addOutlineToGroup(pierLantern, 0.018);
  pierGroup.add(pierLantern);

  const pierLight = new THREE.PointLight(0xffcf70, 1.5, 16, 1.5);
  pierLight.position.set(-1.55, 2.55, -1.75);
  pierGroup.add(pierLight);

  root.add(pierGroup);

  // =========================================================================
  // 4. ОДОБРЕННЫЕ КАМЫШИ (4 ВАРИАНТА) И ПРИБРЕЖНЫЕ ВАЛУНЫ ПО ПЕРИМЕТРУ ОЗЕРА
  // =========================================================================
  const reedBuilders = [
    buildReedVariant1_Classic,
    buildReedVariant2_Fluffy,
    buildReedVariant3_SedgeRocks,
    buildReedVariant4_WaterLily,
  ];
  const swayingReeds = [];
  const shoreStatic = new THREE.Group();
  const stoneMat = makeMat({ color: 0x9aa4aa });

  for (let i = 0; i < 16; i++) {
    const ang = (i / 16) * Math.PI * 2;
    // Оставляем свободным подход к пирсу (-2.35 рад) и передний пляж зоны отдыха (0.4..1.55 рад)!
    const diffPier = Math.atan2(Math.sin(ang + 2.35), Math.cos(ang + 2.35));
    if (Math.abs(diffPier) < 0.58) continue;
    const diffLounge = Math.atan2(Math.sin(ang - 0.95), Math.cos(ang - 0.95));
    if (Math.abs(diffLounge) < 0.65) continue;

    const rShore = beachShoreRadiusAt(ang, waterR);
    const rr = rShore + (i % 4 === 3 ? -0.35 : 0.45 + (i % 3) * 0.45);
    const rx = Math.cos(ang) * rr;
    const rz = Math.sin(ang) * rr;

    const reed = reedBuilders[i % 4]();
    reed.position.set(rx, 0.12, rz);
    reed.rotation.y = ang + i * 0.7;
    reed.scale.setScalar(0.58 + (i % 3) * 0.08);
    mergeStaticGroupByMaterial(reed, { castShadowMinSize: 0.45 , buildOutlineGeo: true });
    outlineMgr.addOutlineToGroup(reed, 0.018);
    lakeGroup.add(reed);
    swayingReeds.push({ mesh: reed, ph: i * 0.9, baseRotY: reed.rotation.y });

    if (i % 3 === 0) {
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.55 + (i % 2) * 0.2, 1), stoneMat);
      rock.scale.set(1.25, 0.58, 1.05);
      rock.position.set(rx + Math.cos(ang + 0.2) * 0.85, 0.22, rz + Math.sin(ang + 0.2) * 0.85);
      rock.rotation.y = ang;
      shoreStatic.add(rock);
    }
  }
  mergeStaticGroupByMaterial(shoreStatic, { castShadowMinSize: 0.4 , buildOutlineGeo: true });
  outlineMgr.addOutlineToGroup(shoreStatic, 0.024);
  freezeStaticMatrices(shoreStatic);
  lakeGroup.add(shoreStatic);

  // =========================================================================
  // 5. ОДОБРЕННАЯ ЗОНА ОТДЫХА НА СОЛНЕЧНОМ ПЛЯЖЕ:
  //    Лодка + Зонт с шезлонгом + Полотенце v2 с аксессуарами + Ведёрко + Замок + Пышная флора!
  // =========================================================================
  const beachPropsGroup = new THREE.Group();

  // 5A. Одобренная полая бирюзовая лодка на песке (без клиппинга!)
  const boat = buildDetailedBeachBoat350(false);
  boat.position.set(lx + 11.2, 0.16, lz - 3.4);
  boat.rotation.y = -2.15;
  boat.scale.setScalar(0.82);
  mergeStaticGroupByMaterial(boat, { castShadowMinSize: 0.35 , buildOutlineGeo: true });
  outlineMgr.addOutlineToGroup(boat, 0.022);
  freezeStaticMatrices(boat);
  beachPropsGroup.add(boat);
  distanceCulledGroups.push({ group: boat, x: lx + 11.4, z: lz - 3.6, maxDist: 82 });

  // 5B. Одобренные двухъярусный зонт + деревянный шезлонг с матрасиком
  const lounge = buildDetailedBeachLounge350(false);
  lounge.position.set(lx + 6.2, 0.16, lz + 9.6);
  lounge.rotation.y = -2.45;
  lounge.scale.setScalar(0.75);
  mergeStaticGroupByMaterial(lounge, { castShadowMinSize: 0.35 , buildOutlineGeo: true });
  outlineMgr.addOutlineToGroup(lounge, 0.020);
  freezeStaticMatrices(lounge);
  beachPropsGroup.add(lounge);
  distanceCulledGroups.push({ group: lounge, x: lx + 6.4, z: lz + 9.8, maxDist: 78 });

  // 5C. Одобренное полотенце v2 (новая прямоугольная подушка, очки Wayfarer, коктейль-лимонад, соломенная шляпа)
  const towelSet = buildDetailedBeachTowelSetV2_350();
  towelSet.position.set(lx + 3.2, 0.16, lz + 11.1);
  towelSet.rotation.y = -2.75;
  towelSet.scale.setScalar(0.72);
  mergeStaticGroupByMaterial(towelSet, { castShadowMinSize: 0.45 , buildOutlineGeo: true });
  outlineMgr.addOutlineToGroup(towelSet, 0.015);
  freezeStaticMatrices(towelSet);
  beachPropsGroup.add(towelSet);
  distanceCulledGroups.push({ group: towelSet, x: lx + 3.2, z: lz + 11.3, maxDist: 66 });

  // 5D. Одобренные ведёрко с песком, лопатка и формочка-звёздочка
  const bucketTools = buildDetailedBucketAndTools350();
  bucketTools.position.set(lx + 8.2, 0.16, lz + 8.2);
  bucketTools.rotation.y = -2.1;
  bucketTools.scale.setScalar(0.56);
  mergeStaticGroupByMaterial(bucketTools, { castShadowMinSize: 0.45 , buildOutlineGeo: true });
  outlineMgr.addOutlineToGroup(bucketTools, 0.016);
  freezeStaticMatrices(bucketTools);
  beachPropsGroup.add(bucketTools);
  distanceCulledGroups.push({ group: bucketTools, x: lx + 8.6, z: lz + 8.4, maxDist: 62 });

  // 5E. Интерактивный разрушаемый песочный замок v3.7.0 создаётся в FarmWorld._buildDestructibleSandcastle()

  // 5F. Одобренная пышная прибрежная растительность (цветущие кусты, пампасы, перистые папоротники)
  const floraSpots = [
    { type: 'bush', ang: 0.15, rOff: 0.3, sc: 1.05 },
    { type: 'pampas', ang: 0.36, rOff: -0.2, sc: 1.08 },
    { type: 'fern', ang: 0.56, rOff: -0.6, sc: 1.02 },
    { type: 'bush', ang: 1.62, rOff: 0.1, sc: 1.00 },
    { type: 'pampas', ang: 1.92, rOff: 0.4, sc: 1.12 },
    { type: 'fern', ang: 2.25, rOff: -0.4, sc: 0.98 },
    { type: 'bush', ang: 2.75, rOff: 0.2, sc: 1.06 },
    { type: 'pampas', ang: -1.35, rOff: 0.3, sc: 1.10 },
    { type: 'fern', ang: -0.95, rOff: -0.5, sc: 1.00 },
    { type: 'bush', ang: -0.55, rOff: 0.1, sc: 1.02 },
  ];
  const floraBatch = new THREE.Group();
  for (let i = 0; i < floraSpots.length; i++) {
    const fl = floraSpots[i];
    const r = beachShoreRadiusAt(fl.ang, shoreR) + fl.rOff;
    const fx = lx + Math.cos(fl.ang) * r;
    const fz = lz + Math.sin(fl.ang) * r;
    const mesh = fl.type === 'bush'
      ? buildCoastalBush350()
      : (fl.type === 'pampas' ? buildPampasClump350() : buildCoastalFern350());
    mesh.position.set(fx, 0.16, fz);
    mesh.rotation.y = fl.ang + i * 1.1;
    mesh.scale.setScalar(fl.sc * 0.68);
    floraBatch.add(mesh);
  }
  mergeStaticGroupByMaterial(floraBatch, { castShadowMinSize: 0.45 , buildOutlineGeo: true });
  outlineMgr.addOutlineToGroup(floraBatch, 0.018);
  freezeStaticMatrices(floraBatch);
  beachPropsGroup.add(floraBatch);

  root.add(beachPropsGroup);

  // =========================================================================
  // 6. ПЛАВНАЯ АНИМАЦИЯ ЖИВОЙ ВОДЫ, ПРИБОЯ, КРУГОВ, БЛИКОВ, КУВШИНОК И ВЕТРА
  // =========================================================================
  let waveAccum = 0;
  function update(dt, elapsed, eveningLevel = 0) {
    if (!root.visible) return;
    // Плавный скролл каустик Вороного
    if (causticTex) {
      causticTex.offset.x = (elapsed * 0.042) % 1.0;
      causticTex.offset.y = (elapsed * 0.024 + Math.sin(elapsed * 0.35) * 0.04) % 1.0;
    }

    // Обновление 3D-вершин волн + дышащей пенной кромки (~30 Гц для лёгкости на мобильном Firefox!)
    waveAccum += dt;
    if (waveAccum >= 0.050) {
      waveAccum = 0;
      const posAttr = waterGeo.attributes.position;
      const cPosAttr = causticGeo.attributes.position;
      for (let i = 0; i < posAttr.count; i++) {
        const vx = wBaseXY[i * 2];
        const vz = wBaseXY[i * 2 + 1];
        const wy = evalLivingWaterY(vx, vz, elapsed, waterR);
        posAttr.setY(i, wy);
        cPosAttr.setY(i, wy + 0.016);
      }
      posAttr.needsUpdate = true;
      cPosAttr.needsUpdate = true;
      updateFoamRibbon(elapsed);
    }

    // Пульсация пенных колечек у свай пирса
    for (let i = 0; i < pierPilingCollars.length; i++) {
      const c = pierPilingCollars[i];
      const sc = 1.0 + Math.sin(elapsed * 2.4 + c.ph) * 0.16;
      c.mesh.scale.set(sc, sc, 1.0);
    }

    // Расходящиеся круги по воде
    for (let i = 0; i < rippleRings.length; i++) {
      const rp = rippleRings[i];
      const t = (elapsed * 0.38 + rp.ph) % 1.0;
      const wy = evalLivingWaterY(rp.x, rp.z, elapsed, waterR) + 0.035;
      const s1 = 0.25 + t * 1.45;
      rp.m1.position.set(rp.x, wy, rp.z);
      rp.m1.scale.setScalar(s1);
      rp.m1.material.opacity = Math.sin(t * Math.PI) * 0.72;

      const t2 = (t + 0.75) % 1.0;
      const s2 = 0.20 + t2 * 1.15;
      rp.m2.position.set(rp.x, wy + 0.005, rp.z);
      rp.m2.scale.setScalar(s2);
      rp.m2.material.opacity = Math.sin(t2 * Math.PI) * 0.50;
    }

    // Мерцающие солнечные звёздочки-блики (притухают вечером)
    const dayVis = Math.max(0.15, 1.0 - eveningLevel * 0.85);
    for (let i = 0; i < sparkles.length; i++) {
      const sp = sparkles[i];
      const tw = Math.pow(0.5 + 0.5 * Math.sin(elapsed * 2.6 + sp.ph * Math.PI * 2.0), 2.4);
      sp.mesh.visible = tw > 0.12;
      if (sp.mesh.visible) {
        const sc = 0.35 + tw * 0.95 * dayVis;
        sp.mesh.scale.setScalar(sc);
        sp.mesh.position.y = evalLivingWaterY(sp.x, sp.z, elapsed, waterR) + 0.04;
        sp.mesh.rotation.y = elapsed * 0.6 + sp.ph * 5.0;
      }
    }

    // Покачивание кувшинок в такт 3D-волне
    for (let i = 0; i < floatingLilies.length; i++) {
      const fl = floatingLilies[i];
      fl.mesh.position.y = evalLivingWaterY(fl.x, fl.z, elapsed, waterR) + 0.018;
      fl.mesh.rotation.x = Math.sin(elapsed * 1.8 + fl.x * 0.6) * 0.065;
      fl.mesh.rotation.z = Math.cos(elapsed * 1.6 + fl.z * 0.6) * 0.065;
    }

    // Лёгкое покачивание камышей и подвесного фонаря на ветру
    for (let i = 0; i < swayingReeds.length; i++) {
      const rd = swayingReeds[i];
      rd.mesh.rotation.z = Math.sin(elapsed * 1.55 + rd.ph) * 0.032;
    }
    if (hangingLantern) {
      hangingLantern.rotation.z = Math.sin(elapsed * 1.8) * 0.055;
      hangingLantern.rotation.x = Math.cos(elapsed * 1.35) * 0.035;
    }
    if (pierLight) {
      pierLight.intensity = 1.15 + eveningLevel * 1.2 + Math.sin(elapsed * 7.5) * 0.08;
    }
  }

  return {
    group: root,
    waterMesh,
    pierYaw,
    pierLight,
    update,
    obstacles: [
      { x: lx + 0.4, z: lz + 0.4, r: 9.35 },
      { x: lx - 7.6, z: lz + 2.2, r: 3.0 },
      { x: lx + 2.2, z: lz - 7.6, r: 3.0 },
      { x: lx + 11.4, z: lz - 3.6, r: 1.35 }, // лодка
      { x: lx + 6.4, z: lz + 9.8, r: 1.15 },  // зонт и шезлонг
      { x: lx + 9.6, z: lz + 6.6, r: 0.85 },  // песочный замок
    ],
  };
}

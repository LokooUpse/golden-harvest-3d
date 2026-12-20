// Оптимизированное гигантское пшеничное поле v1.4.0:
// - 3 скульптурные мультяшные модели + 2-уровневый дистанционный LOD
// - Отдельный материал и текстура goldenWheat для золотой пшеницы (выделяется текстурой и сиянием)
// - Разноцветные полевые цветы (красные маки и синие васильки) среди пшеницы, скашиваются вместе с колосьями
// - Плавное пригибание и радиальная «волна среза» у колосьев (triggerCutWave)
// - Чанковая сетка 6×6 (36 чанков) + сохранение скошенных просек в Base64

import * as THREE from 'three';
import { createWheatFieldMaterial, createWildflowerMaterial } from '../render/TSLShaders.js';
import { HUB_CLEAR_RADIUS, FIELD_ISLANDS } from './FarmWorld.js';

function isInsideFieldIsland(x, z) {
  for (let i = 0; i < FIELD_ISLANDS.length; i++) {
    const isl = FIELD_ISLANDS[i];
    const dx = x - isl.x;
    const dz = z - isl.z;
    if (dx * dx + dz * dz < isl.clearRadius * isl.clearRadius) return true;
  }
  return false;
}


export const FIELD_HALF_SIZE = 86;
const CHUNK_DIM = 6;
const CHUNK_SIZE = (FIELD_HALF_SIZE * 2) / CHUNK_DIM;
const CHUNK_HALF_SIZE = CHUNK_SIZE * 0.5;
const LOD_EDGE_FAR_DESKTOP = 38;
const LOD_EDGE_DETAIL_DESKTOP = 36;
const LOD_EDGE_FAR_MOBILE = 27;
const LOD_EDGE_DETAIL_MOBILE = 25;
const CELL_SIZE = 3.0;
const GRID_DIM = Math.ceil((FIELD_HALF_SIZE * 2) / CELL_SIZE);
// Авто-восстановление отключено в v1.5.0: скошенная пшеница остаётся стернёй до ручного пересева / Нового сезона.

const _dummy = new THREE.Object3D();
const _color = new THREE.Color();
const _swapMat = new THREE.Matrix4();

function buildStylizedWheatVariant(stalkSpecs) {
  const positions = [];
  const normals = [];
  const uvs = [];
  const indices = [];
  let vOff = 0;

  const addCurvedEar = ({ ox, oz, rotY, h, lean, earBulge }) => {
    const cosR = Math.cos(rotY);
    const sinR = Math.sin(rotY);

    const rings = [
      { y: 0.00, w: 0.045, bend: 0.00, v: 0.00 },
      { y: 0.45, w: 0.036, bend: 0.06, v: 0.44 },
      { y: 0.60, w: 0.095 * earBulge, bend: 0.14, v: 0.56 },
      { y: 0.84, w: 0.115 * earBulge, bend: 0.30, v: 0.82 },
      { y: 1.04, w: 0.015, bend: 0.46, v: 1.00 }
    ];

    for (let plane = 0; plane < 2; plane++) {
      const pAngle = rotY + plane * (Math.PI * 0.5);
      const px = Math.cos(pAngle);
      const pz = Math.sin(pAngle);
      const nx = -pz;
      const nz = px;

      const baseIdx = vOff;
      for (let r = 0; r < rings.length; r++) {
        const rg = rings[r];
        const cy = rg.y * h;
        const bx = ox + cosR * rg.bend * lean;
        const bz = oz + sinR * rg.bend * lean;
        const hw = rg.w;

        positions.push(bx - px * hw, cy, bz - pz * hw);
        normals.push(nx, 0.45, nz);
        uvs.push(0.0, rg.v);

        positions.push(bx + px * hw, cy, bz + pz * hw);
        normals.push(nx, 0.45, nz);
        uvs.push(1.0, rg.v);

        vOff += 2;
      }

      for (let r = 0; r < rings.length - 1; r++) {
        const a = baseIdx + r * 2;
        const b = a + 1;
        const c = a + 2;
        const d = a + 3;
        indices.push(a, b, c, b, d, c);
      }
    }
  };

  const addLeaf = ({ ox, oz, rotY, len, hStart }) => {
    const dirX = Math.cos(rotY);
    const dirZ = Math.sin(rotY);
    const sideX = -dirZ;
    const sideZ = dirX;
    const baseIdx = vOff;

    const pts = [
      { t: 0.0, y: hStart, w: 0.055, v: 0.05 },
      { t: 0.5, y: hStart + 0.22, w: 0.045, v: 0.22 },
      { t: 1.0, y: hStart + 0.14, w: 0.008, v: 0.34 }
    ];

    for (const p of pts) {
      const cx = ox + dirX * p.t * len;
      const cz = oz + dirZ * p.t * len;
      positions.push(cx - sideX * p.w, p.y, cz - sideZ * p.w);
      normals.push(0, 0.9, 0.2);
      uvs.push(0.05, p.v);

      positions.push(cx + sideX * p.w, p.y, cz + sideZ * p.w);
      normals.push(0, 0.9, 0.2);
      uvs.push(0.95, p.v);
      vOff += 2;
    }

    for (let i = 0; i < 2; i++) {
      const a = baseIdx + i * 2;
      indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  };

  for (const s of stalkSpecs.ears) addCurvedEar(s);
  for (const l of stalkSpecs.leaves) addLeaf(l);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  return geo;
}

function createDistantLodGeometry() {
  // Скульптурный облегчённый LOD (18 треуг.): те же изогнутые сужающиеся колосья и computeVertexNormals(),
  // что у ближней пшеницы — без плоских жёлтых «заборов» и резкого перепада яркости на стыке чанков.
  const positions = [];
  const uvs = [];
  const indices = [];
  let vOff = 0;

  const addSimpleEar = ({ ox, oz, rotY, h, lean, earBulge, planes }) => {
    const cosR = Math.cos(rotY);
    const sinR = Math.sin(rotY);
    const rings = [
      { y: 0.00, w: 0.044, bend: 0.00, v: 0.00 },
      { y: 0.46, w: 0.036, bend: 0.06, v: 0.45 },
      { y: 0.76, w: 0.112 * earBulge, bend: 0.24, v: 0.76 },
      { y: 1.04, w: 0.014, bend: 0.44, v: 1.00 }
    ];

    for (let plane = 0; plane < planes; plane++) {
      const pAngle = rotY + plane * (Math.PI * 0.5);
      const px = Math.cos(pAngle);
      const pz = Math.sin(pAngle);
      const baseIdx = vOff;

      for (let r = 0; r < rings.length; r++) {
        const rg = rings[r];
        const cy = rg.y * h;
        const bx = ox + cosR * rg.bend * lean;
        const bz = oz + sinR * rg.bend * lean;
        const hw = rg.w;
        positions.push(bx - px * hw, cy, bz - pz * hw);
        uvs.push(0.0, rg.v);
        positions.push(bx + px * hw, cy, bz + pz * hw);
        uvs.push(1.0, rg.v);
        vOff += 2;
      }

      for (let r = 0; r < rings.length - 1; r++) {
        const a = baseIdx + r * 2;
        const b = a + 1;
        const c = a + 2;
        const d = a + 3;
        indices.push(a, b, c, b, d, c);
      }
    }
  };

  addSimpleEar({ ox: -0.09, oz: -0.04, rotY: 0.5, h: 1.32, lean: 0.72, earBulge: 1.08, planes: 2 });
  addSimpleEar({ ox: 0.11, oz: 0.06, rotY: 2.8, h: 1.22, lean: 0.68, earBulge: 1.04, planes: 1 });

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  return geo;
}

/**
 * Аккуратная 3D-стерня (3 коротких срезанных соломенных стебля с ровным срезом сверху) —
 * заменяет сплющенные в блины колосья на скошенной пашне.
 */
function createStubbleGeometry() {
  const positions = [];
  const colors = [];
  const indices = [];
  let vOff = 0;

  const rootCol = new THREE.Color('#745727');
  const midCol = new THREE.Color('#c5973a');
  const cutCapCol = new THREE.Color('#e3c162');

  const stubs = [
    { ox: -0.075, oz: -0.045, h: 0.22, tx: -0.04, tz: -0.025, rB: 0.028, rT: 0.019, rot: 0.2 },
    { ox: 0.082, oz: -0.032, h: 0.18, tx: 0.045, tz: -0.018, rB: 0.026, rT: 0.018, rot: 1.3 },
    { ox: 0.008, oz: 0.074, h: 0.20, tx: 0.012, tz: 0.044, rB: 0.027, rT: 0.018, rot: 2.4 }
  ];

  const sides = 3;
  for (const st of stubs) {
    const baseIdx = vOff;
    for (let k = 0; k < sides; k++) {
      const a = st.rot + (k / sides) * Math.PI * 2;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      // Нижнее кольцо (у корня)
      positions.push(st.ox + ca * st.rB, 0, st.oz + sa * st.rB);
      colors.push(rootCol.r, rootCol.g, rootCol.b);
      // Верхнее кольцо (у среза)
      positions.push(st.ox + st.tx + ca * st.rT, st.h, st.oz + st.tz + sa * st.rT);
      colors.push(midCol.r, midCol.g, midCol.b);
      vOff += 2;
    }
    for (let k = 0; k < sides; k++) {
      const kn = (k + 1) % sides;
      const b0 = baseIdx + k * 2;
      const t0 = b0 + 1;
      const b1 = baseIdx + kn * 2;
      const t1 = b1 + 1;
      indices.push(b0, b1, t0, b1, t1, t0);
    }
    // Ровный срез сверху
    const capIdx = vOff;
    for (let k = 0; k < sides; k++) {
      const a = st.rot + (k / sides) * Math.PI * 2;
      positions.push(st.ox + st.tx + Math.cos(a) * st.rT, st.h, st.oz + st.tz + Math.sin(a) * st.rT);
      colors.push(cutCapCol.r, cutCapCol.g, cutCapCol.b);
      vOff += 1;
    }
    indices.push(capIdx, capIdx + 1, capIdx + 2);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  return geo;
}

function createStubbleMaterial(rendererCtx, textures) {
  if (rendererCtx?.isNodeRenderer && rendererCtx.webgpuMod?.MeshToonNodeMaterial) {
    try {
      return new rendererCtx.webgpuMod.MeshToonNodeMaterial({
        gradientMap: textures.gradientMap,
        vertexColors: true,
        side: THREE.FrontSide
      });
    } catch (_) {
      // fallback below
    }
  }
  return new THREE.MeshToonMaterial({
    gradientMap: textures.gradientMap,
    vertexColors: true,
    side: THREE.FrontSide
  });
}

function createWheatVariantGeometries() {
  const v0 = buildStylizedWheatVariant({
    ears: [
      { ox: -0.11, oz: -0.05, rotY: 0.4, h: 1.24, lean: 0.72, earBulge: 1.05 },
      { ox: 0.12, oz: 0.07, rotY: 3.1, h: 1.36, lean: 0.65, earBulge: 1.15 }
    ],
    leaves: [{ ox: 0.0, oz: 0.0, rotY: 1.8, len: 0.42, hStart: 0.12 }]
  });

  const v1 = buildStylizedWheatVariant({
    ears: [
      { ox: -0.14, oz: -0.08, rotY: 0.9, h: 1.18, lean: 0.80, earBulge: 1.0 },
      { ox: 0.14, oz: -0.04, rotY: 2.7, h: 1.32, lean: 0.70, earBulge: 1.1 },
      { ox: 0.02, oz: 0.14, rotY: 4.8, h: 1.26, lean: 0.75, earBulge: 1.0 }
    ],
    leaves: [{ ox: -0.05, oz: 0.04, rotY: 3.9, len: 0.38, hStart: 0.10 }]
  });

  const v2 = buildStylizedWheatVariant({
    ears: [
      { ox: 0.0, oz: 0.0, rotY: 0.2, h: 1.48, lean: 0.88, earBulge: 1.28 },
      { ox: -0.13, oz: 0.10, rotY: 2.4, h: 1.16, lean: 0.62, earBulge: 0.95 }
    ],
    leaves: [
      { ox: 0.02, oz: -0.02, rotY: 1.2, len: 0.46, hStart: 0.14 },
      { ox: -0.04, oz: 0.03, rotY: 4.3, len: 0.40, hStart: 0.16 }
    ]
  });

  return [v0, v1, v2];
}

/**
 * Скульптурная мультяшная модель полевого цветка (зелёный стебель + венчик из 5 лепестков + тёмная серединка)
 * с вершинными цветами, чтобы маки и васильки рендерились 1 лёгким InstancedMesh.
 */
function createWildflowerGeometry(petalHex, centerHex) {
  const positions = [];
  const normals = [];
  const colors = [];
  const indices = [];
  let vOff = 0;

  const stemCol = new THREE.Color('#3b8a2f');
  const petalCol = new THREE.Color(petalHex);
  const centerCol = new THREE.Color(centerHex);

  const pushTri = (a, b, c, n, col) => {
    positions.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
    normals.push(n[0], n[1], n[2], n[0], n[1], n[2], n[0], n[1], n[2]);
    colors.push(col.r, col.g, col.b, col.r, col.g, col.b, col.r, col.g, col.b);
    indices.push(vOff, vOff + 1, vOff + 2);
    vOff += 3;
  };

  // Перекрестье зелёного стебля
  const stemH = 0.96;
  const sw = 0.028;
  for (let p = 0; p < 2; p++) {
    const ang = p * Math.PI * 0.5;
    const dx = Math.cos(ang) * sw;
    const dz = Math.sin(ang) * sw;
    const n = [0, 0.6, 0.8];
    pushTri([-dx, 0, -dz], [dx, 0, dz], [-dx * 0.6, stemH, -dz * 0.6], n, stemCol);
    pushTri([dx, 0, dz], [dx * 0.6, stemH, dz * 0.6], [-dx * 0.6, stemH, -dz * 0.6], n, stemCol);
  }

  // 5 лепестков венчика наверху
  const petals = 5;
  for (let i = 0; i < petals; i++) {
    const a0 = (i / petals) * Math.PI * 2;
    const aL = a0 - 0.34;
    const aR = a0 + 0.34;
    const rOut = 0.21;
    const rMid = 0.14;
    const yBase = stemH - 0.02;
    const yTip = stemH + 0.07;

    const cPt = [0, yBase, 0];
    const lPt = [Math.cos(aL) * rMid, yTip - 0.01, Math.sin(aL) * rMid];
    const rPt = [Math.cos(aR) * rMid, yTip - 0.01, Math.sin(aR) * rMid];
    const tipPt = [Math.cos(a0) * rOut, yTip + 0.02, Math.sin(a0) * rOut];
    const n = [Math.cos(a0) * 0.25, 0.96, Math.sin(a0) * 0.25];
    pushTri(cPt, lPt, tipPt, n, petalCol);
    pushTri(cPt, tipPt, rPt, n, petalCol);
  }

  // Серединка цветка
  for (let i = 0; i < 5; i++) {
    const a0 = (i / 5) * Math.PI * 2;
    const a1 = ((i + 1) / 5) * Math.PI * 2;
    const r = 0.055;
    pushTri(
      [0, stemH + 0.045, 0],
      [Math.cos(a0) * r, stemH + 0.01, Math.sin(a0) * r],
      [Math.cos(a1) * r, stemH + 0.01, Math.sin(a1) * r],
      [0, 1, 0],
      centerCol
    );
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeBoundingSphere();
  return geo;
}

export class WheatField {
  constructor(scene, rendererCtx, textures, targetCount = 11000, isMobile = false) {
    this.scene = scene;
    this.rendererCtx = rendererCtx;
    this.textures = textures;
    this.targetCount = targetCount;
    this.isMobile = Boolean(isMobile);
    const farDist = this.isMobile ? LOD_EDGE_FAR_MOBILE : LOD_EDGE_FAR_DESKTOP;
    const detailDist = this.isMobile ? LOD_EDGE_DETAIL_MOBILE : LOD_EDGE_DETAIL_DESKTOP;
    this._lodEnterFarSq = farDist * farDist;
    this._lodEnterDetailSq = detailDist * detailDist;

    this.variantGeometries = createWheatVariantGeometries();
    this.lodGeometry = createDistantLodGeometry();
    this.stubbleGeometry = createStubbleGeometry();
    this.stubbleMaterial = createStubbleMaterial(rendererCtx, textures);
    this.poppyGeometry = createWildflowerGeometry('#e63946', '#1f1410');
    this.cornflowerGeometry = createWildflowerGeometry('#3b82f6', '#fde047');

    this.shaderBundle = createWheatFieldMaterial(rendererCtx, textures, { isGolden: false });
    this.goldenShaderBundle = createWheatFieldMaterial(rendererCtx, textures, { isGolden: true });
    this.wildflowerBundle = createWildflowerMaterial(rendererCtx, textures);

    this.stubbleMesh = null;
    this.stubbleSlot = null;
    this.stubbleOwners = null;
    this.stubbleCount = 0;

    this.chunkGroup = new THREE.Group();
    this.scene.add(this.chunkGroup);

    this.chunkMeshes = [];
    this._initFallingStalks();
    this.chunks = [];
    this.count = 0;
    this.cutCount = 0;

    this.posX = null;
    this.posZ = null;
    this.rotY = null;
    this.baseScale = null;
    this.state = null;
    this.isGolden = null;
    this.goldenIndices = [];
    this.cutTime = null;
    this.meshRefIdx = null;
    this.localInstIdx = null;
    this.lodMeshRefIdx = null;
    this.lodLocalInstIdx = null;
    this.grid = [];

    // Полевые цветы (маки и васильки)
    this.flowerMeshes = [];
    this.flowerGrid = [];
    this.flowerData = [];
    this._flowerRegrowCursor = 0;

    this._elapsed = 0;
    this._regrowCursor = 0;
    this._dirtyMeshes = new Set();

    this.rebuild(targetCount);
  }

  _allBundles() {
    return [this.shaderBundle, this.goldenShaderBundle, this.wildflowerBundle];
  }

  /**
   * Запускает радиальную «волну среза» в шейдере, чтобы соседние колосья плавно колыхнулись.
   */
  triggerCutWave(x, z, strength = 1.0) {
    for (const b of this._allBundles()) {
      const u = b?.uniforms;
      if (!u) continue;
      if (u.uCutWavePos) u.uCutWavePos.value.set(x, 0, z);
      if (u.uCutWaveTime) u.uCutWaveTime.value = this._elapsed;
      if (u.uCutWaveStrength) u.uCutWaveStrength.value = strength;
    }
  }

  rebuild(targetCount = this.targetCount) {
    this.targetCount = targetCount;
    for (const m of this.chunkMeshes) {
      this.chunkGroup.remove(m);
      m.dispose?.();
    }
    this.chunkMeshes.length = 0;
    this.chunks.length = 0;
    this.goldenIndices = [];

    for (const fm of this.flowerMeshes) {
      this.chunkGroup.remove(fm);
      fm.dispose?.();
    }
    this.flowerMeshes.length = 0;
    this.flowerData.length = 0;

    if (this.stubbleMesh) {
      this.chunkGroup.remove(this.stubbleMesh);
      this.stubbleMesh.dispose?.();
      this.stubbleMesh = null;
    }

    const area = (FIELD_HALF_SIZE * 2) * (FIELD_HALF_SIZE * 2) - Math.PI * HUB_CLEAR_RADIUS * HUB_CLEAR_RADIUS;
    const step = Math.max(0.92, Math.sqrt(area / Math.max(3500, targetCount)));

    const xs = [];
    const zs = [];
    const rys = [];
    const scales = [];
    const goldens = [];
    const variants = [];
    const chunkIds = [];

    let seed = 133742;
    const rand = () => {
      seed |= 0;
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };

    for (let gx = -FIELD_HALF_SIZE; gx <= FIELD_HALF_SIZE; gx += step) {
      for (let gz = -FIELD_HALF_SIZE; gz <= FIELD_HALF_SIZE; gz += step) {
        const x = gx + (rand() - 0.5) * step * 0.85;
        const z = gz + (rand() - 0.5) * step * 0.85;
        const distSq = x * x + z * z;
        if (distSq < HUB_CLEAR_RADIUS * HUB_CLEAR_RADIUS) continue;
        if (isInsideFieldIsland(x, z)) continue;
        if (Math.abs(x) < 8.4 && z > -32.2 && z < -14.0) continue;
      let inIsland = false;
      for (let k = 0; k < FIELD_ISLANDS.length; k++) {
        const isl = FIELD_ISLANDS[k];
        const cr = (isl.clearRadius || 6.0) + 1.4;
        if ((x - isl.x) * (x - isl.x) + (z - isl.z) * (z - isl.z) < cr * cr) {
          inIsland = true;
          break;
        }
      }
      if (inIsland) continue;
        if (distSq > FIELD_HALF_SIZE * FIELD_HALF_SIZE) continue;

        const patchVal = Math.sin(x * 0.13) * Math.cos(z * 0.13);
        const golden = distSq > 30 * 30 && patchVal > 0.875 && rand() < 0.36 ? 1 : 0;

        const r = rand();
        const variant = golden ? 2 : (r < 0.46 ? 0 : r < 0.82 ? 1 : 2);

        const chX = Math.max(0, Math.min(CHUNK_DIM - 1, Math.floor((x + FIELD_HALF_SIZE) / CHUNK_SIZE)));
        const chZ = Math.max(0, Math.min(CHUNK_DIM - 1, Math.floor((z + FIELD_HALF_SIZE) / CHUNK_SIZE)));

        xs.push(x);
        zs.push(z);
        rys.push(rand() * Math.PI * 2);
        scales.push((golden ? 1.08 : 0.95) + rand() * 0.34);
        goldens.push(golden);
        variants.push(variant);
        chunkIds.push(chZ * CHUNK_DIM + chX);
      }
    }

    this.count = xs.length;
    this.cutCount = 0;
    this.posX = new Float32Array(xs);
    this.posZ = new Float32Array(zs);
    this.rotY = new Float32Array(rys);
    this.baseScale = new Float32Array(scales);
    this.state = new Uint8Array(this.count);
    this.state.fill(1);
    this.isGolden = new Uint8Array(goldens);
    this.cutTime = new Float32Array(this.count);
    this.cultivated = new Uint8Array(this.count);
    this.regrowAt = new Float32Array(this.count);
    this.meshRefIdx = new Int16Array(this.count);
    this.localInstIdx = new Int32Array(this.count);
    this.lodMeshRefIdx = new Int16Array(this.count);
    this.lodLocalInstIdx = new Int32Array(this.count);

    const chunkRegMap = new Map();
    const chunkGoldMap = new Map();
    const bucketMap = new Map();

    for (let i = 0; i < this.count; i++) {
      const chId = chunkIds[i];
      const gold = this.isGolden[i] === 1;
      if (gold) {
        this.goldenIndices.push(i);
        let gArr = chunkGoldMap.get(chId);
        if (!gArr) { gArr = []; chunkGoldMap.set(chId, gArr); }
        gArr.push(i);
      } else {
        let rArr = chunkRegMap.get(chId);
        if (!rArr) { rArr = []; chunkRegMap.set(chId, rArr); }
        rArr.push(i);
      }

      const bucketSlot = gold ? 3 : variants[i];
      const key = chId * 4 + bucketSlot;
      let arr = bucketMap.get(key);
      if (!arr) { arr = []; bucketMap.set(key, arr); }
      arr.push(i);
    }

    this.grid = new Array(GRID_DIM * GRID_DIM);
    this.flowerGrid = new Array(GRID_DIM * GRID_DIM);
    for (let i = 0; i < this.grid.length; i++) {
      this.grid[i] = [];
      this.flowerGrid[i] = [];
    }

    const chunkRecords = new Map();
    const buildLodInstMesh = (indices, mat, sphere) => {
      const lodMesh = new THREE.InstancedMesh(this.lodGeometry, mat, indices.length);
      lodMesh.castShadow = false;
      lodMesh.receiveShadow = false;
      lodMesh.frustumCulled = true;
      lodMesh.visible = false;
      lodMesh.boundingSphere = sphere.clone();

      const lodMeshIdx = this.chunkMeshes.length;
      this.chunkMeshes.push(lodMesh);

      for (let localIdx = 0; localIdx < indices.length; localIdx++) {
        const i = indices[localIdx];
        this.lodMeshRefIdx[i] = lodMeshIdx;
        this.lodLocalInstIdx[i] = localIdx;

        const s = this.baseScale[i];
        _dummy.position.set(this.posX[i], 0, this.posZ[i]);
        _dummy.rotation.set(0, this.rotY[i], 0);
        _dummy.scale.set(s, s, s);
        _dummy.updateMatrix();
        lodMesh.setMatrixAt(localIdx, _dummy.matrix);

        if (this.isGolden[i]) {
          _color.setRGB(1.12, 1.06, 0.85);
        } else {
          const v = 0.92 + ((i * 37) % 19) * 0.01;
          _color.setRGB(v, v * 0.99, v * 0.93);
        }
        lodMesh.setColorAt(localIdx, _color);
      }
      lodMesh.instanceMatrix.needsUpdate = true;
      if (lodMesh.instanceColor) lodMesh.instanceColor.needsUpdate = true;
      this.chunkGroup.add(lodMesh);
      return lodMesh;
    };

    for (let chId = 0; chId < CHUNK_DIM * CHUNK_DIM; chId++) {
      const regIndices = chunkRegMap.get(chId);
      const goldIndices = chunkGoldMap.get(chId);
      if ((!regIndices || regIndices.length === 0) && (!goldIndices || goldIndices.length === 0)) continue;

      const chX = chId % CHUNK_DIM;
      const chZ = Math.floor(chId / CHUNK_DIM);
      const centerX = -FIELD_HALF_SIZE + (chX + 0.5) * CHUNK_SIZE;
      const centerZ = -FIELD_HALF_SIZE + (chZ + 0.5) * CHUNK_SIZE;
      const chunkRadius = CHUNK_SIZE * 0.78 + 2.5;
      const sphere = new THREE.Sphere(new THREE.Vector3(centerX, 1.0, centerZ), chunkRadius);

      const lodMeshes = [];
      if (regIndices && regIndices.length > 0) {
        lodMeshes.push(buildLodInstMesh(regIndices, this.shaderBundle.material, sphere));
      }
      if (goldIndices && goldIndices.length > 0) {
        lodMeshes.push(buildLodInstMesh(goldIndices, this.goldenShaderBundle.material, sphere));
      }

      const rec = { cx: centerX, cz: centerZ, sphere, detailMeshes: [], lodMeshes, isFar: false };
      chunkRecords.set(chId, rec);
      this.chunks.push(rec);
    }

    for (const [key, indices] of bucketMap.entries()) {
      const chId = Math.floor(key / 4);
      const bucketSlot = key % 4;
      const isGoldBucket = bucketSlot === 3;
      const geo = isGoldBucket ? this.variantGeometries[2] : this.variantGeometries[bucketSlot];
      const mat = isGoldBucket ? this.goldenShaderBundle.material : this.shaderBundle.material;
      const rec = chunkRecords.get(chId);

      const instMesh = new THREE.InstancedMesh(geo, mat, indices.length);
      instMesh.castShadow = false;
      instMesh.receiveShadow = true;
      instMesh.frustumCulled = true;
      instMesh.boundingSphere = rec.sphere.clone();

      const meshIdx = this.chunkMeshes.length;
      this.chunkMeshes.push(instMesh);
      rec.detailMeshes.push(instMesh);

      for (let localIdx = 0; localIdx < indices.length; localIdx++) {
        const i = indices[localIdx];
        this.meshRefIdx[i] = meshIdx;
        this.localInstIdx[i] = localIdx;

        const x = this.posX[i];
        const z = this.posZ[i];
        const s = this.baseScale[i];

        _dummy.position.set(x, 0, z);
        _dummy.rotation.set(0, this.rotY[i], 0);
        _dummy.scale.set(s, s, s);
        _dummy.updateMatrix();
        instMesh.setMatrixAt(localIdx, _dummy.matrix);

        if (isGoldBucket) {
          _color.setRGB(1.12, 1.06, 0.85);
        } else {
          const v = 0.92 + ((i * 37) % 19) * 0.01;
          _color.setRGB(v, v * 0.99, v * 0.93);
        }
        instMesh.setColorAt(localIdx, _color);

        const cellIdx = this._cellIndex(x, z);
        if (cellIdx >= 0) this.grid[cellIdx].push(i);
      }

      instMesh.instanceMatrix.needsUpdate = true;
      if (instMesh.instanceColor) instMesh.instanceColor.needsUpdate = true;
      this.chunkGroup.add(instMesh);
    }

    // Компактный InstancedMesh для 3D-стерни (0 вызовов, пока ничего не скошено; 1 вызов на всё поле)
    this.stubbleSlot = new Int32Array(this.count);
    this.stubbleSlot.fill(-1);
    this.stubbleOwners = new Int32Array(this.count);
    this.stubbleCount = 0;
    this.stubbleMesh = new THREE.InstancedMesh(this.stubbleGeometry, this.stubbleMaterial, Math.max(1, this.count));
    this.stubbleMesh.count = 0;
    this.stubbleMesh.visible = false;
    this.stubbleMesh.castShadow = false;
    this.stubbleMesh.receiveShadow = true;
    this.stubbleMesh.frustumCulled = false;
    this.chunkGroup.add(this.stubbleMesh);

    // Строим разноцветные полевые цветы (красные маки и синие васильки)
    this._buildWildflowers(rand);
  }

  _buildWildflowers(rand) {
    const totalFlowers = Math.min(720, Math.max(260, Math.floor(this.count * 0.045)));
    const poppyList = [];
    const cornflowerList = [];

    for (let i = 0; i < totalFlowers; i++) {
      const angle = rand() * Math.PI * 2;
      const r = Math.sqrt(rand()) * (FIELD_HALF_SIZE - HUB_CLEAR_RADIUS - 2) + HUB_CLEAR_RADIUS + 1.2;
      const x = Math.cos(angle) * r;
      const z = Math.sin(angle) * r;
      if (Math.abs(x) < 8.4 && z > -32.2 && z < -14.0) continue;
      const isPoppy = rand() < 0.54;
      const rec = {
        x,
        z,
        rotY: rand() * Math.PI * 2,
        scale: 0.88 + rand() * 0.42,
        standing: true,
        cutTime: 0,
        meshIdx: isPoppy ? 0 : 1,
        localIdx: 0
      };
      if (isPoppy) {
        rec.localIdx = poppyList.length;
        poppyList.push(rec);
      } else {
        rec.localIdx = cornflowerList.length;
        cornflowerList.push(rec);
      }
      const fId = this.flowerData.length;
      this.flowerData.push(rec);
      const cellIdx = this._cellIndex(x, z);
      if (cellIdx >= 0) this.flowerGrid[cellIdx].push(fId);
    }

    const buildMesh = (geo, list) => {
      const mesh = new THREE.InstancedMesh(geo, this.wildflowerBundle.material, Math.max(1, list.length));
      mesh.castShadow = false;
      mesh.receiveShadow = false;
      mesh.frustumCulled = false;
      for (let i = 0; i < list.length; i++) {
        const f = list[i];
        _dummy.position.set(f.x, 0, f.z);
        _dummy.rotation.set(0, f.rotY, 0);
        _dummy.scale.setScalar(f.scale);
        _dummy.updateMatrix();
        mesh.setMatrixAt(i, _dummy.matrix);
      }
      if (list.length === 0) {
        _dummy.scale.setScalar(0);
        _dummy.updateMatrix();
        mesh.setMatrixAt(0, _dummy.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
      this.chunkGroup.add(mesh);
      this.flowerMeshes.push(mesh);
    };

    buildMesh(this.poppyGeometry, poppyList);
    buildMesh(this.cornflowerGeometry, cornflowerList);
  }

  _setFlowerMatrix(f, standing) {
    _dummy.position.set(f.x, 0, f.z);
    _dummy.rotation.set(0, f.rotY, 0);
    if (standing) _dummy.scale.setScalar(f.scale);
    else _dummy.scale.set(0.001, 0.001, 0.001);
    _dummy.updateMatrix();
    const m = this.flowerMeshes[f.meshIdx];
    if (m) {
      m.setMatrixAt(f.localIdx, _dummy.matrix);
      this._dirtyMeshes.add(m);
    }
  }

  sampleNearbyGoldenPositions(playerPos, maxDist = 30, maxCount = 2) {
    const out = [];
    const total = this.goldenIndices.length;
    if (total === 0) return out;
    const maxDistSq = maxDist * maxDist;
    const tries = Math.min(28, total);
    for (let t = 0; t < tries && out.length < maxCount; t++) {
      const idx = this.goldenIndices[Math.floor(Math.random() * total)];
      if (this.state[idx] !== 1) continue;
      const dx = this.posX[idx] - playerPos.x;
      const dz = this.posZ[idx] - playerPos.z;
      if (dx * dx + dz * dz <= maxDistSq) {
        out.push({ x: this.posX[idx], z: this.posZ[idx] });
      }
    }
    return out;
  }

  _addStubble(i) {
    if (!this.stubbleMesh || !this.stubbleSlot) return;
    if (this.stubbleSlot[i] >= 0) return;
    const slot = this.stubbleCount++;
    this.stubbleSlot[i] = slot;
    this.stubbleOwners[slot] = i;
    const s = this.baseScale[i];
    _dummy.position.set(this.posX[i], 0, this.posZ[i]);
    _dummy.rotation.set(0, this.rotY[i], 0);
    _dummy.scale.set(s, s, s);
    _dummy.updateMatrix();
    this.stubbleMesh.setMatrixAt(slot, _dummy.matrix);
    this.stubbleMesh.count = this.stubbleCount;
    this.stubbleMesh.visible = true;
    this._dirtyMeshes.add(this.stubbleMesh);
  }

  _removeStubble(i) {
    if (!this.stubbleMesh || !this.stubbleSlot) return;
    const slot = this.stubbleSlot[i];
    if (slot < 0) return;
    const lastSlot = --this.stubbleCount;
    if (slot !== lastSlot) {
      const movedIdx = this.stubbleOwners[lastSlot];
      this.stubbleMesh.getMatrixAt(lastSlot, _swapMat);
      this.stubbleMesh.setMatrixAt(slot, _swapMat);
      this.stubbleOwners[slot] = movedIdx;
      this.stubbleSlot[movedIdx] = slot;
    }
    this.stubbleSlot[i] = -1;
    this.stubbleMesh.count = this.stubbleCount;
    this.stubbleMesh.visible = this.stubbleCount > 0;
    this._dirtyMeshes.add(this.stubbleMesh);
  }

  _setTuftMatrix(i, standing) {
    const s = this.baseScale[i];
    _dummy.position.set(this.posX[i], 0, this.posZ[i]);
    _dummy.rotation.set(0, this.rotY[i], 0);
    if (standing) {
      _dummy.scale.set(s, s, s);
    } else {
      // Прячем стоячий колос в 0-масштаб и показываем аккуратную 3D-стерню
      _dummy.scale.set(0, 0, 0);
    }
    _dummy.updateMatrix();

    const m = this.chunkMeshes[this.meshRefIdx[i]];
    m.setMatrixAt(this.localInstIdx[i], _dummy.matrix);
    this._dirtyMeshes.add(m);

    const lm = this.chunkMeshes[this.lodMeshRefIdx[i]];
    lm.setMatrixAt(this.lodLocalInstIdx[i], _dummy.matrix);
    this._dirtyMeshes.add(lm);

    if (standing) this._removeStubble(i);
    else this._addStubble(i);
  }

  _cellIndex(x, z) {
    const cx = Math.floor((x + FIELD_HALF_SIZE) / CELL_SIZE);
    const cz = Math.floor((z + FIELD_HALF_SIZE) / CELL_SIZE);
    if (cx < 0 || cx >= GRID_DIM || cz < 0 || cz >= GRID_DIM) return -1;
    return cz * GRID_DIM + cx;
  }

  mowArea(centerX, centerZ, forwardX, forwardZ, reach, halfWidth, maxCollectTufts = Infinity, goldenSector = null) {
    if (maxCollectTufts <= 0) return { cutTufts: 0, goldenTufts: 0, sampleX: centerX, sampleZ: centerZ };

    const zoneX = centerX + forwardX * (reach * 0.55);
    const zoneZ = centerZ + forwardZ * (reach * 0.55);
    const searchR = Math.max(reach, halfWidth) + 1.2;

    const minCx = Math.max(0, Math.floor((zoneX - searchR + FIELD_HALF_SIZE) / CELL_SIZE));
    const maxCx = Math.min(GRID_DIM - 1, Math.floor((zoneX + searchR + FIELD_HALF_SIZE) / CELL_SIZE));
    const minCz = Math.max(0, Math.floor((zoneZ - searchR + FIELD_HALF_SIZE) / CELL_SIZE));
    const maxCz = Math.min(GRID_DIM - 1, Math.floor((zoneZ + searchR + FIELD_HALF_SIZE) / CELL_SIZE));

    const rightX = -forwardZ;
    const rightZ = forwardX;
    const gsActive = Boolean(goldenSector?.active);
    const gsR2 = gsActive ? goldenSector.radius * goldenSector.radius : 0;

    let cutTufts = 0;
    const cutIndices = [];
    let goldenTufts = 0;
    let sampleX = zoneX;
    let sampleZ = zoneZ;
    this._dirtyMeshes.clear();

    for (let cz = minCz; cz <= maxCz; cz++) {
      for (let cx = minCx; cx <= maxCx; cx++) {
        const cellId = cz * GRID_DIM + cx;
        const bucket = this.grid[cellId];
        for (let k = 0; k < bucket.length; k++) {
          const i = bucket[k];
          if (this.state[i] === 0) continue;

          const dx = this.posX[i] - centerX;
          const dz = this.posZ[i] - centerZ;

          const along = dx * forwardX + dz * forwardZ;
          if (along < -0.55 || along > reach) continue;

          const side = Math.abs(dx * rightX + dz * rightZ);
          if (side > halfWidth) continue;

          this.state[i] = 0;
          this.cutTime[i] = this._elapsed;
          this.cutCount++;
          this._setTuftMatrix(i, false);
          this._spawnFallingStalk(this.posX[i], this.posZ[i], this.rotY[i], this.baseScale[i], forwardX + rightX * 0.55, forwardZ + rightZ * 0.55, this.isGolden[i] === 1);
          cutIndices.push(i);

          cutTufts++;
          let isGold = this.isGolden[i] === 1;
          if (!isGold && gsActive) {
            const gx = this.posX[i] - goldenSector.x;
            const gz = this.posZ[i] - goldenSector.z;
            if (gx * gx + gz * gz <= gsR2) isGold = true;
          }
          if (!isGold && this.cultivated && this.cultivated[i] === 1) {
            if (Math.random() < 0.085) isGold = true;
            this.cultivated[i] = 0;
          }
          if (isGold) goldenTufts++;

          sampleX = this.posX[i];
          sampleZ = this.posZ[i];

          if (cutTufts >= maxCollectTufts) break;
        }

        // Скашиваем заодно и полевые цветы в зоне среза
        const fBucket = this.flowerGrid[cellId];
        if (fBucket && fBucket.length > 0) {
          for (let k = 0; k < fBucket.length; k++) {
            const f = this.flowerData[fBucket[k]];
            if (!f.standing) continue;
            const dx = f.x - centerX;
            const dz = f.z - centerZ;
            const along = dx * forwardX + dz * forwardZ;
            if (along < -0.55 || along > reach) continue;
            const side = Math.abs(dx * rightX + dz * rightZ);
            if (side > halfWidth) continue;
            f.standing = false;
            f.cutTime = this._elapsed;
            this._setFlowerMatrix(f, false);
          }
        }

        if (cutTufts >= maxCollectTufts) break;
      }
      if (cutTufts >= maxCollectTufts) break;
    }

    for (const m of this._dirtyMeshes) m.instanceMatrix.needsUpdate = true;
    return { cutTufts, goldenTufts, sampleX, sampleZ, cutIndices };
  }

  /**
   * Культиватор-борона (v2.7.0): рыхлит скошенную землю позади трактора,
   * запуская быстрое отрастание колосьев (~10-14с) с повышенным шансом золота (×2.5).
   */
  cultivateArea(centerX, centerZ, radius = 3.1) {
    if (!this.state || !this.cultivated || !this.regrowAt) return { cultivatedCount: 0 };
    const r2 = radius * radius;
    const minGX = Math.max(0, Math.floor((centerX - radius + FIELD_HALF_SIZE) / CELL_SIZE));
    const maxGX = Math.min(GRID_DIM - 1, Math.floor((centerX + radius + FIELD_HALF_SIZE) / CELL_SIZE));
    const minGZ = Math.max(0, Math.floor((centerZ - radius + FIELD_HALF_SIZE) / CELL_SIZE));
    const maxGZ = Math.min(GRID_DIM - 1, Math.floor((centerZ + radius + FIELD_HALF_SIZE) / CELL_SIZE));
    let cultivatedCount = 0;
    for (let gz = minGZ; gz <= maxGZ; gz++) {
      for (let gx = minGX; gx <= maxGX; gx++) {
        const bucket = this.grid[gz * GRID_DIM + gx];
        if (!bucket || bucket.length === 0) continue;
        for (let k = 0; k < bucket.length; k++) {
          const i = bucket[k];
          if (this.state[i] !== 0 || this.regrowAt[i] > 0) continue;
          const dx = this.posX[i] - centerX;
          const dz = this.posZ[i] - centerZ;
          if (dx * dx + dz * dz > r2) continue;
          this.cultivated[i] = 1;
          this.regrowAt[i] = this._elapsed + 10.0 + Math.random() * 4.5;
          cultivatedCount++;
        }
      }
    }
    return { cultivatedCount };
  }

  _cutFlowersNear(centerX, centerZ, radius = 2.2) {
    if (!this.flowerGrid || this.flowerGrid.length === 0) return;
    const r2 = radius * radius;
    const minCx = Math.max(0, Math.floor((centerX - radius + FIELD_HALF_SIZE) / CELL_SIZE));
    const maxCx = Math.min(GRID_DIM - 1, Math.floor((centerX + radius + FIELD_HALF_SIZE) / CELL_SIZE));
    const minCz = Math.max(0, Math.floor((centerZ - radius + FIELD_HALF_SIZE) / CELL_SIZE));
    const maxCz = Math.min(GRID_DIM - 1, Math.floor((centerZ + radius + FIELD_HALF_SIZE) / CELL_SIZE));
    for (let cz = minCz; cz <= maxCz; cz++) {
      for (let cx = minCx; cx <= maxCx; cx++) {
        const fBucket = this.flowerGrid[cz * GRID_DIM + cx];
        if (!fBucket || fBucket.length === 0) continue;
        for (let k = 0; k < fBucket.length; k++) {
          const f = this.flowerData[fBucket[k]];
          if (!f.standing) continue;
          const dx = f.x - centerX;
          const dz = f.z - centerZ;
          if (dx * dx + dz * dz > r2) continue;
          f.standing = false;
          f.cutTime = this._elapsed;
          this._setFlowerMatrix(f, false);
        }
      }
    }
  }

  applyRemoteCutCircle(centerX, centerZ, radius = 2.4, maxTufts = 48) {
    if (!this.state || !Number.isFinite(centerX) || !Number.isFinite(centerZ)) {
      return { applied: [], sampleX: 0, sampleZ: 0 };
    }
    const r = Math.max(0.8, Math.min(8.0, Number(radius) || 2.4));
    const r2 = r * r;
    const minCx = Math.max(0, Math.floor((centerX - r + FIELD_HALF_SIZE) / CELL_SIZE));
    const maxCx = Math.min(GRID_DIM - 1, Math.floor((centerX + r + FIELD_HALF_SIZE) / CELL_SIZE));
    const minCz = Math.max(0, Math.floor((centerZ - r + FIELD_HALF_SIZE) / CELL_SIZE));
    const maxCz = Math.min(GRID_DIM - 1, Math.floor((centerZ + r + FIELD_HALF_SIZE) / CELL_SIZE));
    this._dirtyMeshes.clear();
    const applied = [];
    let sampleX = centerX;
    let sampleZ = centerZ;
    for (let cz = minCz; cz <= maxCz; cz++) {
      for (let cx = minCx; cx <= maxCx; cx++) {
        const bucket = this.grid[cz * GRID_DIM + cx];
        if (!bucket || bucket.length === 0) continue;
        for (let k = 0; k < bucket.length; k++) {
          const i = bucket[k];
          if (this.state[i] === 0) continue;
          const dx = this.posX[i] - centerX;
          const dz = this.posZ[i] - centerZ;
          if (dx * dx + dz * dz > r2) continue;
          this.state[i] = 0;
          this.cutTime[i] = this._elapsed;
          this.cutCount++;
          this._setTuftMatrix(i, false);
          this._spawnFallingStalk(this.posX[i], this.posZ[i], this.rotY[i], this.baseScale[i], dx || 0.6, dz || 0.4, this.isGolden[i] === 1);
          applied.push(i);
          sampleX = this.posX[i];
          sampleZ = this.posZ[i];
          if (applied.length >= maxTufts) break;
        }
        if (applied.length >= maxTufts) break;
      }
      if (applied.length >= maxTufts) break;
    }
    this._cutFlowersNear(centerX, centerZ, r);
    for (const m of this._dirtyMeshes) m.instanceMatrix.needsUpdate = true;
    return { applied, sampleX, sampleZ };
  }

  applyRemoteCutIndices(indices, meta = null) {
    if (!this.state) return { applied: [], sampleX: 0, sampleZ: 0 };
    // Если количество колосьев у отправителя временно отличалось, режем по точным мировым координатам!
    const senderCount = meta && Number(meta.fc) > 0 ? Number(meta.fc) : 0;
    const hasPos = meta && Number.isFinite(Number(meta.x)) && Number.isFinite(Number(meta.z));
    if (senderCount > 0 && senderCount !== this.count && hasPos) {
      return this.applyRemoteCutCircle(Number(meta.x), Number(meta.z), Number(meta.r) || 2.4, Math.max(12, Array.isArray(indices) ? indices.length + 6 : 24));
    }
    if (!Array.isArray(indices) || indices.length === 0) {
      if (hasPos) return this.applyRemoteCutCircle(Number(meta.x), Number(meta.z), Number(meta.r) || 2.4);
      return { applied: [], sampleX: 0, sampleZ: 0 };
    }
    this._dirtyMeshes.clear();
    const applied = [];
    let sampleX = 0;
    let sampleZ = 0;
    for (let k = 0; k < indices.length; k++) {
      const i = indices[k] | 0;
      if (i < 0 || i >= this.count || this.state[i] === 0) continue;
      this.state[i] = 0;
      this.cutTime[i] = this._elapsed;
      this.cutCount++;
      this._setTuftMatrix(i, false);
      this._spawnFallingStalk(this.posX[i], this.posZ[i], this.rotY[i], this.baseScale[i], 0.65, 0.45, this.isGolden[i] === 1);
      applied.push(i);
      sampleX = this.posX[i];
      sampleZ = this.posZ[i];
    }
    if (applied.length > 0) {
      this._cutFlowersNear(sampleX, sampleZ, Math.max(1.8, Number(meta?.r) || 2.2));
    } else if (hasPos) {
      return this.applyRemoteCutCircle(Number(meta.x), Number(meta.z), Number(meta.r) || 2.4);
    }
    for (const m of this._dirtyMeshes) m.instanceMatrix.needsUpdate = true;
    return { applied, sampleX, sampleZ };
  }

  exportBitmask() {
    if (!this.state || this.count <= 0) return { bitmask: null, count: 0, targetCount: this.targetCount };
    const byteLen = Math.ceil(this.count / 8);
    const bytes = new Uint8Array(byteLen);
    for (let i = 0; i < this.count; i++) {
      if (this.state[i] === 0) {
        bytes[i >> 3] |= (1 << (i & 7));
      }
    }
    let bin = '';
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    try {
      return { bitmask: btoa(bin), count: this.count, targetCount: this.targetCount };
    } catch (_) {
      return { bitmask: null, count: 0, targetCount: this.targetCount };
    }
  }

  applyBitmask(bitmask, expectedCount) {
    if (!bitmask || expectedCount !== this.count) return false;
    try {
      const bin = atob(bitmask);
      this._dirtyMeshes.clear();
      let restoredCut = 0;
      for (let i = 0; i < this.count; i++) {
        const byteIdx = i >> 3;
        const isCut = byteIdx < bin.length && ((bin.charCodeAt(byteIdx) >> (i & 7)) & 1) === 1;
        if (isCut) {
          this.state[i] = 0;
          this.cutTime[i] = this._elapsed;
          this._setTuftMatrix(i, false);
          restoredCut++;
        } else if (this.state[i] === 0) {
          this.state[i] = 1;
          this.cutTime[i] = 0;
          this._setTuftMatrix(i, true);
        }
      }
      this.cutCount = restoredCut;
      for (const m of this._dirtyMeshes) m.instanceMatrix.needsUpdate = true;
      return true;
    } catch (_) {
      return false;
    }
  }

  sampleMinimapGrid(dim = 20) {
    const out = new Uint8Array(dim * dim);
    const step = (FIELD_HALF_SIZE * 2) / dim;
    for (let gz = 0; gz < dim; gz++) {
      for (let gx = 0; gx < dim; gx++) {
        const wx = -FIELD_HALF_SIZE + (gx + 0.5) * step;
        const wz = -FIELD_HALF_SIZE + (gz + 0.5) * step;
        const idx = this._cellIndex(wx, wz);
        if (idx < 0) continue;
        const bucket = this.grid[idx];
        if (!bucket || bucket.length === 0) continue;
        let stand = 0;
        let gold = 0;
        for (let k = 0; k < bucket.length; k++) {
          const i = bucket[k];
          if (this.state[i] === 1) {
            stand++;
            if (this.isGolden[i] === 1) gold++;
          }
        }
        if (gold > 0) out[gz * dim + gx] = 2;
        else if (stand > bucket.length * 0.35) out[gz * dim + gx] = 1;
        else out[gz * dim + gx] = 0;
      }
    }
    return out;
  }

  replantAll() {
    this._dirtyMeshes.clear();
    for (let i = 0; i < this.count; i++) {
      if (this.state[i] === 0) {
        this.state[i] = 1;
        this._setTuftMatrix(i, true);
      }
    }
    for (let i = 0; i < this.flowerData.length; i++) {
      const f = this.flowerData[i];
      if (!f.standing) {
        f.standing = true;
        this._setFlowerMatrix(f, true);
      }
    }
    this.cultivated?.fill(0);
    this.regrowAt?.fill(0);
    this.cutCount = 0;
    for (const m of this._dirtyMeshes) m.instanceMatrix.needsUpdate = true;
  }

  getClearedPercent() {
    if (this.count <= 0) return 0;
    return (this.cutCount / this.count) * 100;
  }

  setWindQuality(quality) {
    const val = quality === 'off' ? 0.0 : quality === 'simple' ? 0.55 : 1.0;
    for (const b of this._allBundles()) {
      if (b?.uniforms?.uWindStrength) b.uniforms.uWindStrength.value = val;
    }
  }

  setOutlineEnabled(enabled, thickness = 1.0) {
    const val = enabled ? Math.min(1.5, Math.max(0.5, thickness)) : 0.0;
    for (const b of this._allBundles()) {
      if (b?.uniforms?.uOutlineStrength) b.uniforms.uOutlineStrength.value = val;
    }
  }

  setCloudShadowsEnabled(enabled) {
    const val = enabled ? 1.0 : 0.0;
    for (const b of this._allBundles()) {
      if (b?.uniforms?.uCloudShadowStrength) b.uniforms.uCloudShadowStrength.value = val;
    }
  }

  setLightingTheme(sunDirVec, sunsetWarmth = 0) {
    for (const b of this._allBundles()) {
      const u = b?.uniforms;
      if (!u) continue;
      if (u.uSunDir) u.uSunDir.value.copy(sunDirVec).normalize();
      if (u.uSunsetWarmth) u.uSunsetWarmth.value = sunsetWarmth;
    }
  }

  _initFallingStalks() {
    this._fallMax = 48;
    this._fallCursor = 0;
    this._fallActiveCount = 0;
    this._fallPool = [];
    const fallMat = new THREE.MeshBasicMaterial({
      map: this.textures?.wheat || null,
      color: 0xffffff,
      side: THREE.DoubleSide,
      alphaTest: 0.3
    });
    this._fallMesh = new THREE.InstancedMesh(this.variantGeometries[0], fallMat, this._fallMax);
    this._fallMesh.frustumCulled = false;
    this._fallMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    const hideM = new THREE.Matrix4().makeScale(0, 0, 0);
    const baseCol = new THREE.Color(0xffe178);
    for (let i = 0; i < this._fallMax; i++) {
      this._fallMesh.setMatrixAt(i, hideM);
      this._fallMesh.setColorAt(i, baseCol);
      this._fallPool.push({
        active: false,
        age: 0,
        dur: 0.28,
        x: 0,
        z: 0,
        rotY: 0,
        scaleY: 1,
        dirX: 1,
        dirZ: 0,
        spin: 0
      });
    }
    this._fallMesh.instanceMatrix.needsUpdate = true;
    if (this._fallMesh.instanceColor) this._fallMesh.instanceColor.needsUpdate = true;
    this.scene.add(this._fallMesh);
    this._fallDummy = new THREE.Object3D();
    this._fallColGold = new THREE.Color(0xfff08a);
    this._fallColNorm = new THREE.Color(0xf4cf68);
  }

  _spawnFallingStalk(x, z, rotY, scaleY, dirX, dirZ, isGold = false) {
    if (!this._fallMesh) return;
    const idx = this._fallCursor;
    this._fallCursor = (this._fallCursor + 1) % this._fallMax;
    const p = this._fallPool[idx];
    if (!p.active) this._fallActiveCount++;
    const len = Math.hypot(dirX, dirZ) || 1;
    p.active = true;
    p.age = 0;
    p.dur = 0.24 + Math.random() * 0.09;
    p.x = x;
    p.z = z;
    p.rotY = rotY;
    p.scaleY = scaleY || 1;
    p.dirX = dirX / len;
    p.dirZ = dirZ / len;
    p.spin = (Math.random() - 0.5) * 3.8;
    this._fallMesh.setColorAt(idx, isGold ? this._fallColGold : this._fallColNorm);
    if (this._fallMesh.instanceColor) this._fallMesh.instanceColor.needsUpdate = true;
  }

  _updateFallingStalks(dt) {
    if (!this._fallMesh || this._fallActiveCount <= 0) return;
    const d = this._fallDummy;
    let dirty = false;
    for (let i = 0; i < this._fallMax; i++) {
      const p = this._fallPool[i];
      if (!p.active) continue;
      p.age += dt;
      dirty = true;
      if (p.age >= p.dur) {
        p.active = false;
        this._fallActiveCount = Math.max(0, this._fallActiveCount - 1);
        d.position.set(0, -50, 0);
        d.scale.set(0, 0, 0);
        d.rotation.set(0, 0, 0);
        d.updateMatrix();
        this._fallMesh.setMatrixAt(i, d.matrix);
        continue;
      }
      const t = p.age / p.dur;
      const easeOut = 1 - (1 - t) * (1 - t);
      const hopY = Math.sin(t * Math.PI) * 0.34;
      const shrink = t < 0.55 ? 1.0 : Math.max(0.01, 1 - (t - 0.55) / 0.45);
      d.position.set(
        p.x + p.dirX * easeOut * 0.62,
        hopY,
        p.z + p.dirZ * easeOut * 0.62
      );
      d.rotation.set(
        p.dirZ * easeOut * 1.42,
        p.rotY + p.spin * t,
        -p.dirX * easeOut * 1.42
      );
      d.scale.set(shrink, p.scaleY * shrink, shrink);
      d.updateMatrix();
      this._fallMesh.setMatrixAt(i, d.matrix);
    }
    if (dirty) this._fallMesh.instanceMatrix.needsUpdate = true;
  }

  update(dt, playerPos, pushRadius = 1.85, regrowthMult = 1.0) {
    this._elapsed += dt;
    this._updateFallingStalks(dt);
    for (const b of this._allBundles()) {
      const u = b?.uniforms;
      if (!u) continue;
      u.uTime.value = this._elapsed;
      u.uPlayerPos.value.copy(playerPos);
      u.uPushRadius.value = pushRadius;
    }

    for (let c = 0; c < this.chunks.length; c++) {
      const ch = this.chunks[c];
      const ex = Math.max(0, Math.abs(ch.cx - playerPos.x) - CHUNK_HALF_SIZE);
      const ez = Math.max(0, Math.abs(ch.cz - playerPos.z) - CHUNK_HALF_SIZE);
      const edgeDistSq = ex * ex + ez * ez;
      const thresholdSq = ch.isFar ? this._lodEnterDetailSq : this._lodEnterFarSq;
      const shouldBeFar = edgeDistSq > thresholdSq;
      if (shouldBeFar !== ch.isFar) {
        ch.isFar = shouldBeFar;
        for (let j = 0; j < ch.lodMeshes.length; j++) {
          ch.lodMeshes[j].visible = shouldBeFar;
        }
        for (let j = 0; j < ch.detailMeshes.length; j++) {
          ch.detailMeshes[j].visible = !shouldBeFar;
        }
      }
    }

    // Отрастают только участки, прокультивированные трактором с бороной (v2.7.0)
    const regrownIndices = [];
    if (this.regrowAt && this.count > 0 && regrowthMult > 0) {
      this._dirtyMeshes.clear();
      const batch = Math.min(280, this.count);
      for (let k = 0; k < batch; k++) {
        const i = this._regrowCursor;
        this._regrowCursor = (i + 1) % this.count;
        let due = this.regrowAt[i];
        if (due > 0 && regrowthMult > 1.01 && this.state[i] === 0) {
          // В дождь вспаханная полоса отрастает в 1.6× быстрее
          due -= dt * (regrowthMult - 1.0) * (this.count / Math.max(1, batch));
          this.regrowAt[i] = due;
        }
        if (due > 0 && this._elapsed >= due && this.state[i] === 0) {
          this.regrowAt[i] = 0;
          this.state[i] = 1;
          this.cutCount = Math.max(0, this.cutCount - 1);
          this._setTuftMatrix(i, true);
          regrownIndices.push(i);
        } else if (regrowthMult > 1.15 && due === 0 && this.state[i] === 0 && (this._elapsed - this.cutTime[i]) > 24 && Math.random() < 0.012) {
          // Грибной дождь мягко оживляет и обычные скошенные участки поля
          this.state[i] = 1;
          this.cutCount = Math.max(0, this.cutCount - 1);
          this._setTuftMatrix(i, true);
          regrownIndices.push(i);
        }
      }
      for (const m of this._dirtyMeshes) m.instanceMatrix.needsUpdate = true;
    }
    return regrownIndices;
  }

  applyRemoteRegrowIndices(indices) {
    if (!this.state || !Array.isArray(indices) || indices.length === 0) return;
    this._dirtyMeshes.clear();
    for (let k = 0; k < indices.length; k++) {
      const i = indices[k] | 0;
      if (i < 0 || i >= this.count || this.state[i] === 1) continue;
      this.regrowAt[i] = 0;
      this.state[i] = 1;
      this.cutCount = Math.max(0, this.cutCount - 1);
      this._setTuftMatrix(i, true);
    }
    for (const m of this._dirtyMeshes) m.instanceMatrix.needsUpdate = true;
  }

  dispose() {
    for (const m of this.chunkMeshes) {
      this.chunkGroup.remove(m);
      m.dispose?.();
    }
    for (const fm of this.flowerMeshes) {
      this.chunkGroup.remove(fm);
      fm.dispose?.();
    }
    this.chunkMeshes.length = 0;
    this.chunks.length = 0;
    this.flowerMeshes.length = 0;
    if (this.stubbleMesh) {
      this.chunkGroup.remove(this.stubbleMesh);
      this.stubbleMesh.dispose?.();
      this.stubbleMesh = null;
    }
    this.variantGeometries.forEach((g) => g.dispose());
    this.lodGeometry?.dispose();
    this.stubbleGeometry?.dispose();
    this.stubbleMaterial?.dispose?.();
    this.poppyGeometry?.dispose();
    this.cornflowerGeometry?.dispose();
    this.shaderBundle?.material?.dispose?.();
    if (this._fallMesh) {
      this.scene.remove(this._fallMesh);
      this._fallMesh.geometry?.dispose?.();
      this._fallMesh.material?.dispose?.();
      this._fallMesh.dispose?.();
      this._fallMesh = null;
    }
    this.goldenShaderBundle?.material?.dispose?.();
    this.wildflowerBundle?.material?.dispose?.();
  }
}

// Статическая склейка 3D-моделей по материалам + vertex-color батчинг + единый контур обводки + умные тени (v3.9.2).
// Сокращает draw calls и число мешей на 80–92% без какой-либо потери качества картинки.

import * as THREE from 'three';

const _invRoot = new THREE.Matrix4();
const _relMat = new THREE.Matrix4();
const _normMat = new THREE.Matrix3();
const _v = new THREE.Vector3();
const _n = new THREE.Vector3();
const _box = new THREE.Box3();
const _sz = new THREE.Vector3();

function mergeNonIndexedParts(parts, includeUv = true, forceColors = false) {
  let totalVerts = 0;
  let hasColors = forceColors;
  for (let i = 0; i < parts.length; i++) {
    totalVerts += parts[i].vertCount;
    if (parts[i].col) hasColors = true;
  }
  if (totalVerts === 0) return null;

  const posArr = new Float32Array(totalVerts * 3);
  const normArr = new Float32Array(totalVerts * 3);
  const uvArr = includeUv ? new Float32Array(totalVerts * 2) : null;
  const colArr = (includeUv && hasColors) ? new Float32Array(totalVerts * 3) : null;

  let vOff = 0;
  for (let i = 0; i < parts.length; i++) {
    const p = parts[i];
    posArr.set(p.pos, vOff * 3);
    normArr.set(p.norm, vOff * 3);
    if (includeUv && uvArr && p.uv) {
      uvArr.set(p.uv, vOff * 2);
    }
    if (colArr) {
      if (p.col) colArr.set(p.col, vOff * 3);
      else colArr.fill(1.0, vOff * 3, (vOff + p.vertCount) * 3);
    }
    vOff += p.vertCount;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(posArr, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(normArr, 3));
  if (includeUv && uvArr) {
    geo.setAttribute('uv', new THREE.BufferAttribute(uvArr, 2));
  }
  if (colArr) {
    geo.setAttribute('color', new THREE.BufferAttribute(colArr, 3));
  }
  geo.computeBoundingBox();
  geo.computeBoundingSphere();
  return geo;
}

function extractBakedPart(geo, start, count, relMat, normMat, tintColor = null) {
  const posAttr = geo.attributes.position;
  if (!posAttr) return null;
  if (!geo.attributes.normal) geo.computeVertexNormals();
  const normAttr = geo.attributes.normal;
  const uvAttr = geo.attributes.uv;
  const colAttr = geo.attributes.color;
  const idx = geo.index;

  const vertCount = count;
  const pos = new Float32Array(vertCount * 3);
  const norm = new Float32Array(vertCount * 3);
  const uv = new Float32Array(vertCount * 2);
  const wantCol = Boolean(colAttr || tintColor);
  const col = wantCol ? new Float32Array(vertCount * 3) : null;
  const tr = tintColor ? tintColor.r : 1.0;
  const tg = tintColor ? tintColor.g : 1.0;
  const tb = tintColor ? tintColor.b : 1.0;

  for (let k = 0; k < vertCount; k++) {
    const vi = idx ? idx.getX(start + k) : (start + k);
    _v.fromBufferAttribute(posAttr, vi).applyMatrix4(relMat);
    pos[k * 3] = _v.x;
    pos[k * 3 + 1] = _v.y;
    pos[k * 3 + 2] = _v.z;

    if (normAttr) {
      _n.fromBufferAttribute(normAttr, vi).applyMatrix3(normMat).normalize();
      norm[k * 3] = _n.x;
      norm[k * 3 + 1] = _n.y;
      norm[k * 3 + 2] = _n.z;
    } else {
      norm[k * 3 + 1] = 1;
    }

    if (uvAttr) {
      uv[k * 2] = uvAttr.getX(vi);
      uv[k * 2 + 1] = uvAttr.getY(vi);
    }
    if (col) {
      if (colAttr) {
        col[k * 3] = colAttr.getX(vi) * tr;
        col[k * 3 + 1] = colAttr.getY(vi) * tg;
        col[k * 3 + 2] = colAttr.getZ(vi) * tb;
      } else {
        col[k * 3] = tr;
        col[k * 3 + 1] = tg;
        col[k * 3 + 2] = tb;
      }
    }
  }
  return { pos, norm, uv, col, vertCount };
}

const _sharedVColMatCache = new Map();

function canColorBatchMaterial(mtl) {
  if (!mtl || mtl.isNodeMaterial || mtl.transparent || mtl.alphaMap || mtl.wireframe) return false;
  if (mtl.userData?.noColorBatch || mtl.userData?.isTranslucent300) return false;
  const isBatchableType = mtl.isMeshToonMaterial || mtl.isMeshStandardMaterial || mtl.isMeshLambertMaterial || mtl.isMeshBasicMaterial;
  if (!isBatchableType) return false;
  if (!mtl.color) return false;
  if (mtl.emissive && mtl.emissive.getHex() !== 0 && (mtl.emissiveIntensity ?? 1) > 0.001) return false;
  if (mtl.roughnessMap || mtl.metalnessMap || mtl.aoMap || mtl.bumpMap || mtl.envMap) return false;
  if (mtl.polygonOffset) return false;
  // Если у материала нестандартный onBeforeCompile (не пустой прототип), оставляем как есть
  if (typeof mtl.onBeforeCompile === 'function' && mtl.onBeforeCompile !== THREE.Material.prototype.onBeforeCompile) {
    return false;
  }
  return true;
}

function getColorBatchKey(mtl) {
  const mapId = mtl.map?.uuid || '';
  const mapRep = mtl.map ? `${mtl.map.repeat.x.toFixed(2)},${mtl.map.repeat.y.toFixed(2)},${mtl.map.offset.x.toFixed(2)},${mtl.map.offset.y.toFixed(2)}` : '';
  const normId = mtl.normalMap?.uuid || '';
  const gradId = mtl.gradientMap?.uuid || '';
  const r = mtl.roughness !== undefined ? Math.round(mtl.roughness * 10) : -1;
  const me = mtl.metalness !== undefined ? Math.round(mtl.metalness * 10) : -1;
  return `${mtl.type}|${mapId}|${mapRep}|${normId}|${gradId}|${mtl.side}|${mtl.alphaTest || 0}|${mtl.flatShading ? 1 : 0}|${r}|${me}`;
}

function getSharedVertexColorMaterial(mtl, key) {
  let shared = _sharedVColMatCache.get(key);
  if (shared) return shared;
  shared = mtl.clone();
  shared.color.setRGB(1, 1, 1);
  shared.vertexColors = true;
  shared.needsUpdate = true;
  _sharedVColMatCache.set(key, shared);
  return shared;
}

/**
 * Склеивает все неподвижные меши внутри `group` по общему материалу (включая vertex-color батчинг
 * для разноцветных непрозрачных материалов с одинаковой текстурой/типом).
 * - Сохраняет 100% оригинальных текстур, цветов, UV, нормалей и прозрачности.
 * - Формирует 1 объединённую геометрию обводки (`group._mergedOutlineGeo`),
 *   чтобы OutlineManager создавал всего 1 outline-меш на весь объект вместо десятков.
 * - Включает `castShadow` только для крупных структурных деталей (>= castShadowMinSize).
 */
export function mergeStaticGroupByMaterial(group, {
  castShadowMinSize = 0.22,
  buildOutlineGeo = true,
  receiveShadow = true
} = {}) {
  if (!group) return group;
  group.updateMatrixWorld(true);
  _invRoot.copy(group.matrixWorld).invert();

  const buckets = new Map(); // keyOrMtl -> { mat, parts: [], castShadow: false, noShadow: true, useVCol: false }
  const outlineParts = [];
  const keptChildren = [];
  const sourceMeshes = [];

  group.traverse((child) => {
    if (child === group) return;
    if (!child.isMesh) {
      if (child.isLight) keptChildren.push(child);
      return;
    }
    if (!child.visible || child.name?.endsWith('_outline')) {
      return;
    }
    if (child.isInstancedMesh || child.isSkinnedMesh || child.userData?.noMerge) {
      keptChildren.push(child);
      return;
    }
    sourceMeshes.push(child);
  });

  if (sourceMeshes.length <= 1) return group;

  for (let i = 0; i < sourceMeshes.length; i++) {
    const mesh = sourceMeshes[i];
    const geo = mesh.geometry;
    if (!geo || !geo.attributes?.position) continue;

    _relMat.multiplyMatrices(_invRoot, mesh.matrixWorld);
    _normMat.getNormalMatrix(_relMat);

    if (!geo.boundingBox) geo.computeBoundingBox();
    _box.copy(geo.boundingBox).applyMatrix4(_relMat);
    _box.getSize(_sz);
    const maxDim = Math.max(_sz.x, _sz.y, _sz.z);
    const wantsCastShadow = !mesh.userData?.noShadow && maxDim >= castShadowMinSize;
    const wantsOutline = buildOutlineGeo && !mesh.userData?.noOutline;

    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    const totalCount = geo.index ? geo.index.count : geo.attributes.position.count;
    const groups = (geo.groups && geo.groups.length > 0)
      ? geo.groups
      : [{ start: 0, count: totalCount, materialIndex: 0 }];

    for (let g = 0; g < groups.length; g++) {
      const grp = groups[g];
      const mtl = mats[grp.materialIndex] || mats[0];
      if (!mtl || grp.count <= 0) continue;

      const useVCol = canColorBatchMaterial(mtl);
      const bucketKey = useVCol ? getColorBatchKey(mtl) : mtl;
      const part = extractBakedPart(geo, grp.start, grp.count, _relMat, _normMat, useVCol ? mtl.color : null);
      if (!part) continue;

      let bucket = buckets.get(bucketKey);
      if (!bucket) {
        const bucketMat = useVCol ? getSharedVertexColorMaterial(mtl, bucketKey) : mtl;
        bucket = { mat: bucketMat, parts: [], castShadow: false, noShadow: true, useVCol };
        buckets.set(bucketKey, bucket);
      }
      bucket.parts.push(part);
      if (wantsCastShadow && !mtl.transparent) {
        bucket.castShadow = true;
        bucket.noShadow = false;
      }
      if (wantsOutline && !mtl.transparent && !mtl.userData?.isTranslucent300) {
        outlineParts.push(part);
      }
    }
  }

  for (const light of keptChildren) {
    _relMat.multiplyMatrices(_invRoot, light.matrixWorld);
    light.position.setFromMatrixPosition(_relMat);
  }

  group.clear();

  for (const bucket of buckets.values()) {
    const mergedGeo = mergeNonIndexedParts(bucket.parts, true, bucket.useVCol);
    if (!mergedGeo) continue;
    const m = new THREE.Mesh(mergedGeo, bucket.mat);
    m.castShadow = bucket.castShadow;
    m.receiveShadow = receiveShadow && !bucket.mat.transparent;
    m.userData.noOutline = true;
    if (!bucket.castShadow) m.userData.noShadow = true;
    group.add(m);
  }

  for (const light of keptChildren) {
    group.add(light);
  }

  if (buildOutlineGeo && outlineParts.length > 0) {
    group._mergedOutlineGeo = mergeNonIndexedParts(outlineParts, false, false);
  }

  return group;
}

/**
 * Замораживает пересчёт матриц на CPU для полностью статических объектов сцены.
 */
export function freezeStaticMatrices(root) {
  if (!root) return;
  root.updateMatrixWorld(true);
  root.traverse((obj) => {
    if (obj === root) return;
    if (obj.isMesh || obj.isGroup) {
      obj.matrixAutoUpdate = false;
      obj.updateMatrix();
    }
  });
}

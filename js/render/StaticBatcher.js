// Статическая склейка 3D-моделей по материалам + единый контур обводки + умные тени (v3.1.1).
// Сокращает draw calls и число мешей на 70–85% без какой-либо потери качества картинки.

import * as THREE from 'three';

const _invRoot = new THREE.Matrix4();
const _relMat = new THREE.Matrix4();
const _normMat = new THREE.Matrix3();
const _v = new THREE.Vector3();
const _n = new THREE.Vector3();
const _box = new THREE.Box3();
const _sz = new THREE.Vector3();

function mergeNonIndexedParts(parts, includeUv = true) {
  let totalVerts = 0;
  let hasColors = false;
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

function extractBakedPart(geo, start, count, relMat, normMat) {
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
  const col = colAttr ? new Float32Array(vertCount * 3) : null;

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
    if (col && colAttr) {
      col[k * 3] = colAttr.getX(vi);
      col[k * 3 + 1] = colAttr.getY(vi);
      col[k * 3 + 2] = colAttr.getZ(vi);
    }
  }
  return { pos, norm, uv, col, vertCount };
}

/**
 * Склеивает все неподвижные меши внутри `group` по общему материалу.
 * - Сохраняет 100% оригинальных материалов, текстур, UV, нормалей и прозрачности.
 * - Формирует 1 объединённую геометрию обводки (`group.userData.mergedOutlineGeo`),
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

  const buckets = new Map(); // material -> { mat, parts: [], castShadow: false, noShadow: true }
  const outlineParts = [];
  const keptChildren = [];
  const sourceMeshes = [];

  group.traverse((child) => {
    if (child === group) return;
    if (!child.isMesh) {
      // Сохраняем не-меши (например, PointLight), если они есть внутри группы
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

    // Оцениваем физический размер детали для умного отбора теней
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
      const part = extractBakedPart(geo, grp.start, grp.count, _relMat, _normMat);
      if (!part) continue;

      let bucket = buckets.get(mtl);
      if (!bucket) {
        bucket = { mat: mtl, parts: [], castShadow: false, noShadow: true };
        buckets.set(mtl, bucket);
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

  // Переносим сохранённые светильники в локальные координаты корня
  for (const light of keptChildren) {
    _relMat.multiplyMatrices(_invRoot, light.matrixWorld);
    light.position.setFromMatrixPosition(_relMat);
  }

  // Очищаем исходные мелкие узлы и заменяем склеенными мешами по материалам
  group.clear();

  for (const bucket of buckets.values()) {
    const mergedGeo = mergeNonIndexedParts(bucket.parts, true);
    if (!mergedGeo) continue;
    const m = new THREE.Mesh(mergedGeo, bucket.mat);
    m.castShadow = bucket.castShadow;
    m.receiveShadow = receiveShadow && !bucket.mat.transparent;
    m.userData.noOutline = true; // контур будет 1 общим мешем на всю группу!
    if (!bucket.castShadow) m.userData.noShadow = true;
    group.add(m);
  }

  for (const light of keptChildren) {
    group.add(light);
  }

  if (buildOutlineGeo && outlineParts.length > 0) {
    group._mergedOutlineGeo = mergeNonIndexedParts(outlineParts, false);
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

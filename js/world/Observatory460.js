// 3D-локация v4.6.3 — Углублённая 3D-детализация обсерватории «Звёздный Колос»:
// ступенчатые контрфорсы с рустовкой, водосточные трубы, фасадный солнечный циферблат,
// крыльцо с перилами, вазонами, кованым окошком в двери и резным фронтоном,
// балкон с подзорной трубой на треноге и коваными узорами,
// купол с раздвижными створками, рефрактор с тягами, маховиками и зажимами,
// оррерий с флюгером-розой ветров и дугами планет, викторианские фонари и пропсы двора.

import * as THREE from 'three';
import { createObservatoryTextures460 } from '../render/ObservatoryTextures460.js';
import { mergeStaticGroupByMaterial } from '../render/StaticBatcher.js';

function createSmoothOutlineGeo(sourceGeo, thickness = 0.032) {
  const geo = sourceGeo.index ? sourceGeo.toNonIndexed() : sourceGeo.clone();
  const pos = geo.attributes.position;
  if (!pos) return geo;
  geo.computeVertexNormals();
  const norm = geo.attributes.normal;

  const map = new Map();
  for (let i = 0; i < pos.count; i++) {
    const key = `${Math.round(pos.getX(i) * 500)}_${Math.round(pos.getY(i) * 500)}_${Math.round(pos.getZ(i) * 500)}`;
    let acc = map.get(key);
    if (!acc) {
      acc = [0, 0, 0];
      map.set(key, acc);
    }
    acc[0] += norm.getX(i);
    acc[1] += norm.getY(i);
    acc[2] += norm.getZ(i);
  }
  for (const acc of map.values()) {
    const l = Math.hypot(acc[0], acc[1], acc[2]) || 1;
    acc[0] /= l;
    acc[1] /= l;
    acc[2] /= l;
  }
  for (let i = 0; i < pos.count; i++) {
    const key = `${Math.round(pos.getX(i) * 500)}_${Math.round(pos.getY(i) * 500)}_${Math.round(pos.getZ(i) * 500)}`;
    const acc = map.get(key);
    pos.setXYZ(
      i,
      pos.getX(i) + acc[0] * thickness,
      pos.getY(i) + acc[1] * thickness,
      pos.getZ(i) + acc[2] * thickness
    );
  }
  pos.needsUpdate = true;
  if (geo.attributes.uv) geo.deleteAttribute('uv');
  if (geo.attributes.color) geo.deleteAttribute('color');
  geo.computeBoundingSphere();
  return geo;
}

function addSmoothOutline(mesh, outlineMgr, outlineMat, thickness = 0.032) {
  if (!mesh || !mesh.geometry) return null;
  const oGeo = createSmoothOutlineGeo(mesh.geometry, thickness);
  const oMesh = new THREE.Mesh(oGeo, outlineMat);
  oMesh.userData.isOutline = true;
  oMesh.userData.noOutline = true;
  oMesh.userData.noShadow = true;
  oMesh.castShadow = false;
  oMesh.receiveShadow = false;
  oMesh.visible = outlineMgr ? outlineMgr.enabled !== false : true;
  mesh.add(oMesh);
  if (outlineMgr && Array.isArray(outlineMgr.outlineMeshes)) {
    outlineMgr.outlineMeshes.push(oMesh);
  }
  return oMesh;
}

function addCatenaryChain(parent, p0, p1, sag, links, mat) {
  const dist = Math.hypot(p1.x - p0.x, p1.z - p0.z);
  const count = Math.max(links, Math.ceil(dist / 0.115));
  const yaw = Math.atan2(p1.x - p0.x, p1.z - p0.z);
  const linkGeo = new THREE.TorusGeometry(0.068, 0.018, 4, 6);
  for (let i = 0; i <= count; i++) {
    const t = i / count;
    const x = p0.x + (p1.x - p0.x) * t;
    const z = p0.z + (p1.z - p0.z) * t;
    const y = p0.y + (p1.y - p0.y) * t - Math.sin(t * Math.PI) * sag;
    const link = new THREE.Mesh(linkGeo, mat);
    link.position.set(x, y, z);
    link.rotation.y = yaw + (i % 2 === 0 ? 0 : Math.PI / 2);
    parent.add(link);
  }
}

export function buildObservatory460(makeMat, outlineMgr, worldPos, rotY = 2.33, initialTier = 0) {
  const root = new THREE.Group();
  root.name = 'observatory_460_root';
  if (worldPos) root.position.copy(worldPos);
  root.rotation.y = rotY;

  let currentTier = Math.max(0, Math.min(3, Math.floor(Number(initialTier) || 0)));

  const outlineMat = new THREE.MeshBasicMaterial({
    color: 0x1b140d,
    side: THREE.BackSide
  });

  // Богатая тёплая мультяшная палитра + процедурные текстуры
  const tex = createObservatoryTextures460();
  const stoneMat = makeMat({ map: tex.stoneTex, color: 0xf6eedf, roughness: 0.86, metalness: 0.04 });
  const cobbleMat = makeMat({ map: tex.cobbleTex, color: 0xe6dac4, roughness: 0.88, metalness: 0.03 });
  const darkStoneMat = makeMat({ map: tex.stoneTex, color: 0xa69882, roughness: 0.90, metalness: 0.05 });
  const trimStoneMat = makeMat({ map: tex.trimStoneTex, color: 0xeee2cc, roughness: 0.84, metalness: 0.04 });
  const timberMat = makeMat({ map: tex.timberTex, color: 0xb8865c, roughness: 0.80, metalness: 0.04 });
  const warmWoodMat = makeMat({ map: tex.timberTex, color: 0xf2d4b4, roughness: 0.76, metalness: 0.05 });
  const darkWoodMat = makeMat({ map: tex.timberTex, color: 0x684228, roughness: 0.78, metalness: 0.06 });
  const mahoganyMat = makeMat({ map: tex.mahoganyTex, color: 0xffffff, roughness: 0.36, metalness: 0.16 });
  const copperMat = makeMat({ map: tex.copperTex, color: 0xd8fff4, roughness: 0.38, metalness: 0.38 });
  const darkCopperMat = makeMat({ map: tex.copperTex, color: 0x5c9689, roughness: 0.48, metalness: 0.38 });
  const brassMat = makeMat({ map: tex.brassTex, color: 0xffffff, roughness: 0.24, metalness: 0.68 });
  const darkBrassMat = makeMat({ map: tex.brassTex, color: 0xbd8d38, roughness: 0.34, metalness: 0.58 });
  const ironMat = makeMat({ map: tex.ironTex, color: 0xb8c0cc, roughness: 0.50, metalness: 0.54 });
  const parchmentMat = makeMat({ map: tex.parchmentTex, color: 0xffffff, roughness: 0.86, metalness: 0.02 });
  const leatherMat = makeMat({ color: 0x7c2d20, roughness: 0.68, metalness: 0.06 });
  const terracottaMat = makeMat({ map: tex.terracottaTex, color: 0xffffff, roughness: 0.82, metalness: 0.04 });
  const shrubMat = makeMat({ color: 0x488a30, roughness: 0.88, metalness: 0.02 });
  const shrubLightMat = makeMat({ color: 0x62a840, roughness: 0.86, metalness: 0.02 });
  const flowerGoldMat = makeMat({ color: 0xf5c842, roughness: 0.72, metalness: 0.02 });
  const flowerBlueMat = makeMat({ color: 0x6ea8f0, roughness: 0.72, metalness: 0.02 });

  const windowGlowMat = makeMat({
    color: 0xffe89e,
    emissive: 0xffb63b,
    emissiveIntensity: 0.22,
    roughness: 0.26,
    metalness: 0.05
  });
  const lensGlowMat = makeMat({
    color: 0x68c0ff,
    emissive: 0x3b9eff,
    emissiveIntensity: 0.22,
    roughness: 0.10,
    metalness: 0.26
  });
  const chartMat = makeMat({
    map: tex.chartTex,
    color: 0xffffff,
    emissive: 0x3a64b0,
    emissiveMap: tex.chartTex,
    emissiveIntensity: 0.18,
    roughness: 0.50,
    metalness: 0.08
  });
  const haloMat = new THREE.MeshBasicMaterial({
    color: 0xffcf6e,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const skyBeamMat = new THREE.MeshBasicMaterial({
    color: 0x9bd6ff,
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });

  // =========================================================================
  // 1. МОЩЁНАЯ ПЛОЩАДКА, БОРДЮР, РОЗА ВЕТРОВ И ВХОДНЫЕ ТУМБЫ С ЦЕПЯМИ
  // =========================================================================
  const plazaBase = new THREE.Mesh(new THREE.CylinderGeometry(8.95, 9.45, 0.16, 32), darkStoneMat);
  plazaBase.position.y = 0.08;
  plazaBase.receiveShadow = true;
  root.add(plazaBase);

  const plazaRim = new THREE.Mesh(new THREE.CylinderGeometry(8.62, 8.85, 0.06, 32), trimStoneMat);
  plazaRim.position.y = 0.16;
  plazaRim.receiveShadow = true;
  root.add(plazaRim);

  const plazaTop = new THREE.Mesh(new THREE.CylinderGeometry(8.32, 8.42, 0.05, 32), cobbleMat);
  plazaTop.position.y = 0.19;
  plazaTop.receiveShadow = true;
  root.add(plazaTop);

  // Каменное и латунное кольца компаса + 8 лучей + декоративные ромбы
  const compassRing = new THREE.Mesh(new THREE.RingGeometry(4.42, 4.84, 36), trimStoneMat);
  compassRing.rotation.x = -Math.PI / 2;
  compassRing.position.y = 0.218;
  compassRing.receiveShadow = true;
  root.add(compassRing);

  const compassBrass = new THREE.Mesh(new THREE.RingGeometry(4.56, 4.70, 36), darkBrassMat);
  compassBrass.rotation.x = -Math.PI / 2;
  compassBrass.position.y = 0.222;
  root.add(compassBrass);

  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const isCard = i % 2 === 0;
    const ray = new THREE.Mesh(
      new THREE.BoxGeometry(isCard ? 0.18 : 0.11, 0.014, isCard ? 3.2 : 2.4),
      isCard ? darkBrassMat : trimStoneMat
    );
    ray.position.set(Math.sin(a) * 6.3, 0.218, Math.cos(a) * 6.3);
    ray.rotation.y = a;
    root.add(ray);

    const diamond = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.02, 4), isCard ? brassMat : darkStoneMat);
    diamond.position.set(Math.sin(a) * 4.63, 0.224, Math.cos(a) * 4.63);
    diamond.rotation.y = a;
    root.add(diamond);
  }

  // Декоративное каменное кольцо мозаики из 24 чередующихся плит и внутренний бордюр башни
  const innerCurb = new THREE.Mesh(new THREE.TorusGeometry(4.26, 0.09, 6, 32), darkStoneMat);
  innerCurb.rotation.x = Math.PI / 2;
  innerCurb.position.y = 0.22;
  root.add(innerCurb);

  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const tile = new THREE.Mesh(
      new THREE.BoxGeometry(0.74, 0.022, 0.56),
      i % 2 === 0 ? trimStoneMat : darkStoneMat
    );
    tile.position.set(Math.sin(a) * 6.85, 0.218, Math.cos(a) * 6.85);
    tile.rotation.y = a;
    tile.receiveShadow = true;
    root.add(tile);
  }

  // Объёмные плиты-дорожки ко входу, скамейкам и армиллярной сфере
  for (const [fx, fz, fw, fd, fry] of [
    [0, 7.25, 1.45, 0.62, 0],
    [0, 6.45, 1.32, 0.56, 0.03],
    [0, 8.15, 1.56, 0.64, -0.02],
    [2.85, 1.35, 0.72, 0.46, -0.45],
    [3.85, 0.25, 0.68, 0.44, -0.72],
    [-2.95, 1.45, 0.72, 0.46, 0.48],
    [-4.10, 0.15, 0.68, 0.44, 0.78]
  ]) {
    const flag = new THREE.Mesh(new THREE.BoxGeometry(fw, 0.032, fd), trimStoneMat);
    flag.position.set(fx, 0.222, fz);
    flag.rotation.y = fry;
    flag.receiveShadow = true;
    root.add(flag);
  }

  // Ступенчатая каменная дорожка к входу
  const approachPath = new THREE.Mesh(new THREE.BoxGeometry(3.35, 0.12, 3.8), cobbleMat);
  approachPath.position.set(0, 0.062, 7.8);
  approachPath.receiveShadow = true;
  root.add(approachPath);
  for (const sx of [-1.72, 1.72]) {
    const curb = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.18, 3.85), trimStoneMat);
    curb.position.set(sx, 0.11, 7.8);
    root.add(curb);
  }

  // Входные каменные тумбы с латунными сферами и коваными цепями к парапету
  for (const sx of [-1.85, 1.85]) {
    const bFoot = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.22, 0.78), darkStoneMat);
    bFoot.position.set(sx, 0.20, 8.65);
    root.add(bFoot);

    const bollard = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.76, 0.56), stoneMat);
    bollard.position.set(sx, 0.68, 8.65);
    bollard.castShadow = true;
    addSmoothOutline(bollard, outlineMgr, outlineMat, 0.025);
    root.add(bollard);

    const bCap = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.14, 0.74), trimStoneMat);
    bCap.position.set(sx, 1.12, 8.65);
    root.add(bCap);

    const orbNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.18, 0.12, 8), darkBrassMat);
    orbNeck.position.set(sx, 1.24, 8.65);
    root.add(orbNeck);

    for (let f = 0; f < 4; f++) {
      const fa = (f / 4) * Math.PI * 2;
      const bPanel = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.48, 0.04), darkStoneMat);
      bPanel.position.set(sx + Math.sin(fa) * 0.28, 0.68, 8.65 + Math.cos(fa) * 0.28);
      bPanel.rotation.y = fa;
      root.add(bPanel);
    }
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), windowGlowMat);
    orb.position.set(sx, 1.44, 8.65);
    root.add(orb);
    for (let c = 0; c < 4; c++) {
      const cage = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.018, 5, 14), ironMat);
      cage.position.set(sx, 1.44, 8.65);
      cage.rotation.y = (c / 4) * Math.PI;
      root.add(cage);
    }
    const orbTip = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.16, 6), brassMat);
    orbTip.position.set(sx, 1.70, 8.65);
    root.add(orbTip);
  }

  // =========================================================================
  // 2. НИЖНИЙ КАМЕННЫЙ ЯРУС: ЦОКОЛЬ, КОНТРФОРСЫ, АРОЧНЫЕ ОКНА, ВОДОСТОКИ И СОЛНЕЧНЫЕ ЧАСЫ
  // =========================================================================
  const towerPlinthBot = new THREE.Mesh(new THREE.CylinderGeometry(3.88, 4.18, 0.44, 8), darkStoneMat);
  towerPlinthBot.position.y = 0.40;
  towerPlinthBot.rotation.y = Math.PI / 8;
  towerPlinthBot.castShadow = true;
  towerPlinthBot.receiveShadow = true;
  addSmoothOutline(towerPlinthBot, outlineMgr, outlineMat, 0.036);
  root.add(towerPlinthBot);

  const towerPlinthMolding = new THREE.Mesh(new THREE.CylinderGeometry(3.64, 3.88, 0.26, 8), trimStoneMat);
  towerPlinthMolding.position.y = 0.74;
  towerPlinthMolding.rotation.y = Math.PI / 8;
  root.add(towerPlinthMolding);

  const lowerTower = new THREE.Mesh(new THREE.CylinderGeometry(3.18, 3.56, 3.68, 8), stoneMat);
  lowerTower.position.y = 2.68;
  lowerTower.rotation.y = Math.PI / 8;
  lowerTower.castShadow = true;
  lowerTower.receiveShadow = true;
  addSmoothOutline(lowerTower, outlineMgr, outlineMat, 0.04);
  root.add(lowerTower);

  const midBelt = new THREE.Mesh(new THREE.CylinderGeometry(3.58, 3.63, 0.20, 8), trimStoneMat);
  midBelt.position.y = 1.72;
  midBelt.rotation.y = Math.PI / 8;
  root.add(midBelt);

  const topStoneCornice = new THREE.Mesh(new THREE.CylinderGeometry(3.44, 3.24, 0.24, 8), trimStoneMat);
  topStoneCornice.position.y = 4.44;
  topStoneCornice.rotation.y = Math.PI / 8;
  root.add(topStoneCornice);

  // 32 каменных зубчика-сухарика (дентикулы) под верхним карнизом башни
  for (let d = 0; d < 32; d++) {
    const da = (d / 32) * Math.PI * 2;
    const dentil = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.20), darkStoneMat);
    dentil.position.set(Math.sin(da) * 3.32, 4.30, Math.cos(da) * 3.32);
    dentil.rotation.y = da;
    root.add(dentil);
  }

  // Цокольные вентиляционные решётки подвала на 4 гранях башни
  for (const va of [Math.PI * 0.5, -Math.PI * 0.5, Math.PI * 0.75, -Math.PI * 0.75]) {
    const vGrp = new THREE.Group();
    vGrp.position.set(Math.sin(va) * 3.74, 0.46, Math.cos(va) * 3.74);
    vGrp.rotation.y = va;
    const vFrame = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.34, 0.12), trimStoneMat);
    vGrp.add(vFrame);
    const vHole = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.22, 0.13), darkWoodMat);
    vGrp.add(vHole);
    for (const bx of [-0.16, 0, 0.16]) {
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.24, 6), ironMat);
      bar.position.set(bx, 0, 0.06);
      vGrp.add(bar);
    }
    root.add(vGrp);
  }

  // 8 ступенчатых каменных контрфорсов с рустовкой
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const sinA = Math.sin(a);
    const cosA = Math.cos(a);

    const bLow = new THREE.Mesh(new THREE.BoxGeometry(0.66, 1.55, 0.86), darkStoneMat);
    bLow.position.set(sinA * 3.58, 1.02, cosA * 3.58);
    bLow.rotation.y = a;
    bLow.castShadow = true;
    root.add(bLow);

    const bStep = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.16, 0.92), trimStoneMat);
    bStep.position.set(sinA * 3.58, 1.84, cosA * 3.58);
    bStep.rotation.y = a;
    root.add(bStep);

    const bHigh = new THREE.Mesh(new THREE.BoxGeometry(0.50, 2.55, 0.58), darkStoneMat);
    bHigh.position.set(sinA * 3.36, 3.16, cosA * 3.36);
    bHigh.rotation.y = a;
    bHigh.castShadow = true;
    root.add(bHigh);

    for (let q = 0; q < 4; q++) {
      const qBlock = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.24, 0.64), trimStoneMat);
      qBlock.position.set(sinA * 3.38, 2.20 + q * 0.62, cosA * 3.38);
      qBlock.rotation.y = a;
      root.add(qBlock);
    }

    const bCap = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.22, 0.72), trimStoneMat);
    bCap.position.set(sinA * 3.36, 4.46, cosA * 3.36);
    bCap.rotation.y = a;
    root.add(bCap);
  }

  // Фасадные настенные солнечные часы-астролябия на правой передней грани башни
  const sundialAngle = Math.PI * 0.25;
  const sundialGrp = new THREE.Group();
  sundialGrp.position.set(Math.sin(sundialAngle) * 3.22, 3.05, Math.cos(sundialAngle) * 3.22);
  sundialGrp.rotation.y = sundialAngle;
  const sdBack = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.66, 0.10, 16), trimStoneMat);
  sdBack.rotation.x = Math.PI / 2;
  sundialGrp.add(sdBack);
  const sdRing = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.055, 8, 20), brassMat);
  sdRing.position.z = 0.06;
  sundialGrp.add(sdRing);
  const sdFace = new THREE.Mesh(new THREE.CircleGeometry(0.52, 16), darkCopperMat);
  sdFace.position.z = 0.06;
  sundialGrp.add(sdFace);
  for (let h = 0; h < 12; h++) {
    const ha = (h / 12) * Math.PI * 2;
    const tick = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.11, 0.03), brassMat);
    tick.position.set(Math.sin(ha) * 0.42, Math.cos(ha) * 0.42, 0.075);
    tick.rotation.z = -ha;
    sundialGrp.add(tick);
  }
  const gnomon = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.48, 0.36), brassMat);
  gnomon.position.set(0, -0.04, 0.22);
  gnomon.rotation.x = 0.52;
  sundialGrp.add(gnomon);
  root.add(sundialGrp);

  // Медные водосточные трубы с коваными хомутами по бокам башни
  for (const pipeA of [Math.PI * 0.36, -Math.PI * 0.36]) {
    const px = Math.sin(pipeA) * 3.42;
    const pz = Math.cos(pipeA) * 3.42;
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 4.10, 8), darkCopperMat);
    pipe.position.set(px, 2.48, pz);
    root.add(pipe);
    const hopper = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.08, 0.24, 8), copperMat);
    hopper.position.set(px, 4.50, pz);
    root.add(hopper);
    for (const cy of [1.1, 2.3, 3.5]) {
      const clamp = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.02, 5, 10), ironMat);
      clamp.rotation.x = Math.PI / 2;
      clamp.position.set(px, cy, pz);
      root.add(clamp);
    }

    // Выпускной носик водостока + деревянная бочка с обручами и краном (снаружи цоколя)
    const elbow = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.42, 8), darkCopperMat);
    elbow.position.set(Math.sin(pipeA) * 3.60, 0.96, Math.cos(pipeA) * 3.60);
    elbow.rotation.y = pipeA;
    elbow.rotation.x = 0.85;
    root.add(elbow);

    const bGrp = new THREE.Group();
    bGrp.position.set(Math.sin(pipeA) * 4.10, 0.21, Math.cos(pipeA) * 4.10);
    bGrp.rotation.y = pipeA;
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.30, 0.26, 0.76, 12), timberMat);
    barrel.position.y = 0.38;
    barrel.castShadow = true;
    bGrp.add(barrel);
    for (const hy of [0.16, 0.38, 0.62]) {
      const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.295, 0.022, 5, 14), ironMat);
      hoop.rotation.x = Math.PI / 2;
      hoop.position.y = hy;
      bGrp.add(hoop);
    }
    const waterDisc = new THREE.Mesh(new THREE.CircleGeometry(0.26, 12), lensGlowMat);
    waterDisc.rotation.x = -Math.PI / 2;
    waterDisc.position.y = 0.74;
    bGrp.add(waterDisc);
    const spigot = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.14, 6), brassMat);
    spigot.rotation.x = Math.PI / 2;
    spigot.position.set(0, 0.24, 0.30);
    bGrp.add(spigot);
    root.add(bGrp);
  }

  // Фасадная доска звёздных расписаний на левой передней грани башни (симметрично солнечным часам)
  const boardAngle = -Math.PI * 0.25;
  const boardGrp = new THREE.Group();
  boardGrp.position.set(Math.sin(boardAngle) * 3.24, 2.88, Math.cos(boardAngle) * 3.24);
  boardGrp.rotation.y = boardAngle;
  const bBack = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.92, 0.09), darkWoodMat);
  boardGrp.add(bBack);
  const bInner = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.76, 0.11), timberMat);
  boardGrp.add(bInner);
  const bRoof = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.08, 0.34), copperMat);
  bRoof.position.set(0, 0.50, 0.10);
  bRoof.rotation.x = 0.28;
  boardGrp.add(bRoof);
  for (const [nx, ny, nw, nh, rz] of [[-0.26, 0.10, 0.36, 0.42, 0.05], [0.22, 0.12, 0.38, 0.36, -0.06], [0.02, -0.20, 0.46, 0.22, 0.02]]) {
    const note = new THREE.Mesh(new THREE.BoxGeometry(nw, nh, 0.02), parchmentMat);
    note.position.set(nx, ny, 0.065);
    note.rotation.z = rz;
    boardGrp.add(note);
    const pin = new THREE.Mesh(new THREE.SphereGeometry(0.028, 5, 4), brassMat);
    pin.position.set(nx, ny + nh * 0.38, 0.085);
    boardGrp.add(pin);
  }
  root.add(boardGrp);

  // Вьющийся плющ на 3 каменных контрфорсах башни
  for (const ivyIdx of [1, 3, 6]) {
    const ia = (ivyIdx / 8) * Math.PI * 2 + Math.PI / 8;
    for (let k = 0; k < 7; k++) {
      const h = 0.65 + k * 0.42;
      const off = Math.sin(k * 1.4) * 0.22;
      const rad = 3.84 - (h > 1.8 ? 0.14 : 0);
      const lx = Math.sin(ia) * rad + Math.cos(ia) * off;
      const lz = Math.cos(ia) * rad - Math.sin(ia) * off;
      const leaf = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.19 - k * 0.012, 0),
        k % 2 === 0 ? shrubMat : shrubLightMat
      );
      leaf.position.set(lx, h, lz);
      root.add(leaf);
      if (k % 3 === 1) {
        const bud = new THREE.Mesh(new THREE.SphereGeometry(0.045, 5, 4), k === 1 ? flowerGoldMat : flowerBlueMat);
        bud.position.set(lx + Math.sin(ia) * 0.14, h + 0.05, lz + Math.cos(ia) * 0.14);
        root.add(bud);
      }
    }
  }

  // 3 глубоких арочных окна (слева, справа, сзади) с замковым камнем и переплётом
  for (const winAngle of [Math.PI * 0.5, Math.PI, -Math.PI * 0.5]) {
    const wGrp = new THREE.Group();
    wGrp.position.set(Math.sin(winAngle) * 3.12, 2.75, Math.cos(winAngle) * 3.12);
    wGrp.rotation.y = winAngle;

    for (const sx of [-0.54, 0.54]) {
      const jamb = new THREE.Mesh(new THREE.BoxGeometry(0.20, 1.38, 0.34), trimStoneMat);
      jamb.position.set(sx, -0.14, 0.04);
      wGrp.add(jamb);
    }
    const sill = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.16, 0.48), darkStoneMat);
    sill.position.set(0, -0.88, 0.10);
    wGrp.add(sill);
    for (const sx of [-0.48, 0.48]) {
      const br = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.22, 0.32), trimStoneMat);
      br.position.set(sx, -1.04, 0.06);
      wGrp.add(br);
    }
    const archRing = new THREE.Mesh(new THREE.TorusGeometry(0.54, 0.11, 8, 16, Math.PI), trimStoneMat);
    archRing.position.set(0, 0.54, 0.10);
    wGrp.add(archRing);
    const wKey = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.32, 0.36), darkStoneMat);
    wKey.position.set(0, 1.12, 0.10);
    wGrp.add(wKey);

    const glassRect = new THREE.Mesh(new THREE.BoxGeometry(0.88, 1.32, 0.08), windowGlowMat);
    glassRect.position.set(0, -0.12, 0.08);
    wGrp.add(glassRect);
    const glassArch = new THREE.Mesh(new THREE.CircleGeometry(0.45, 14, 0, Math.PI), windowGlowMat);
    glassArch.position.set(0, 0.54, 0.13);
    wGrp.add(glassArch);

    const mV = new THREE.Mesh(new THREE.BoxGeometry(0.07, 1.82, 0.12), darkWoodMat);
    mV.position.set(0, 0.10, 0.12);
    wGrp.add(mV);
    for (const my of [-0.36, 0.12, 0.54]) {
      const mH = new THREE.Mesh(new THREE.BoxGeometry(0.90, 0.07, 0.12), darkWoodMat);
      mH.position.set(0, my, 0.12);
      wGrp.add(mH);
    }
    // Распахнутые деревянные ставни с планками и коваными петлями
    for (const sx of [-1, 1]) {
      const shGrp = new THREE.Group();
      shGrp.position.set(sx * 0.72, -0.14, 0.18);
      shGrp.rotation.y = sx * -0.42;
      const shPanel = new THREE.Mesh(new THREE.BoxGeometry(0.38, 1.32, 0.06), timberMat);
      shPanel.position.x = sx * 0.16;
      shGrp.add(shPanel);
      for (let sl = 0; sl < 5; sl++) {
        const louver = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.06, 0.08), darkWoodMat);
        louver.position.set(sx * 0.16, -0.48 + sl * 0.24, 0.01);
        shGrp.add(louver);
      }
      for (const hy of [-0.42, 0.42]) {
        const hinge = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.05, 0.08), ironMat);
        hinge.position.set(sx * 0.08, hy, 0.015);
        shGrp.add(hinge);
      }
      wGrp.add(shGrp);
    }
    // Цветочный ящик на подоконнике с зеленью и цветочками
    const fBox = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.24, 0.28), terracottaMat);
    fBox.position.set(0, -0.74, 0.28);
    wGrp.add(fBox);
    for (let fb = -2; fb <= 2; fb++) {
      const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.15, 0), fb % 2 === 0 ? shrubMat : shrubLightMat);
      bush.position.set(fb * 0.22, -0.56, 0.28);
      wGrp.add(bush);
      const flw = new THREE.Mesh(new THREE.SphereGeometry(0.048, 5, 4), fb % 2 === 0 ? flowerGoldMat : flowerBlueMat);
      flw.position.set(fb * 0.22, -0.44, 0.30);
      wGrp.add(flw);
    }
    root.add(wGrp);
  }

  // =========================================================================
  // 3. ПАРАДНОЕ КРЫЛЬЦО: КОЛОННЫ, ПЕРИЛА, ВАЗОНЫ, АРОЧНАЯ ДВЕРЬ С ОКОШКОМ И ДВУСКАТНАЯ КРЫША
  // =========================================================================
  const porchGroup = new THREE.Group();
  porchGroup.position.set(0, 0.20, 3.28);

  const stepSpecs = [
    { w: 2.88, d: 1.88, y: 0.07, z: 0.62, mat: darkStoneMat },
    { w: 2.50, d: 1.44, y: 0.21, z: 0.42, mat: trimStoneMat },
    { w: 2.18, d: 1.04, y: 0.35, z: 0.22, mat: darkStoneMat }
  ];
  for (const st of stepSpecs) {
    const sMesh = new THREE.Mesh(new THREE.BoxGeometry(st.w, 0.14, st.d), st.mat);
    sMesh.position.set(0, st.y, st.z);
    sMesh.receiveShadow = true;
    porchGroup.add(sMesh);
  }

  // Кованые перила по бокам ступеней + терракотовые вазоны с цветами
  for (const sx of [-1.26, 1.26]) {
    const rPostBot = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.045, 0.86, 8), ironMat);
    rPostBot.position.set(sx, 0.50, 1.42);
    porchGroup.add(rPostBot);
    const rBall = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 6), brassMat);
    rBall.position.set(sx, 0.96, 1.42);
    porchGroup.add(rBall);
    const rPostTop = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.045, 0.78, 8), ironMat);
    rPostTop.position.set(sx, 0.78, 0.66);
    porchGroup.add(rPostTop);
    const handRail = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.045, 0.86), ironMat);
    handRail.position.set(sx, 1.04, 1.04);
    handRail.rotation.x = 0.34;
    porchGroup.add(handRail);

    // Терракотовый вазон рядом со ступенями
    const px = sx * 1.38;
    const pz = 1.12;
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.20, 0.38, 10), terracottaMat);
    pot.position.set(px, 0.19, pz);
    porchGroup.add(pot);
    const potRim = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.04, 6, 12), terracottaMat);
    potRim.rotation.x = Math.PI / 2;
    potRim.position.set(px, 0.38, pz);
    porchGroup.add(potRim);
    const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.26, 1), shrubMat);
    bush.position.set(px, 0.52, pz);
    porchGroup.add(bush);
    for (let f = 0; f < 4; f++) {
      const fa = (f / 4) * Math.PI * 2 + 0.4;
      const fl = new THREE.Mesh(new THREE.SphereGeometry(0.055, 6, 5), f % 2 === 0 ? flowerGoldMat : flowerBlueMat);
      fl.position.set(px + Math.cos(fa) * 0.16, 0.66 + (f % 2) * 0.06, pz + Math.sin(fa) * 0.16);
      porchGroup.add(fl);
    }
  }

  const porchBody = new THREE.Mesh(new THREE.BoxGeometry(2.54, 2.95, 1.18), stoneMat);
  porchBody.position.set(0, 1.72, -0.02);
  porchBody.castShadow = true;
  addSmoothOutline(porchBody, outlineMgr, outlineMat, 0.03);
  porchGroup.add(porchBody);

  for (const sx of [-1.06, 1.06]) {
    const colBase = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.26, 0.46), darkStoneMat);
    colBase.position.set(sx, 0.54, 0.56);
    porchGroup.add(colBase);

    const colShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.19, 2.15, 12), trimStoneMat);
    colShaft.position.set(sx, 1.72, 0.56);
    colShaft.castShadow = true;
    porchGroup.add(colShaft);

    const colNeck = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.03, 6, 12), darkBrassMat);
    colNeck.rotation.x = Math.PI / 2;
    colNeck.position.set(sx, 2.74, 0.56);
    porchGroup.add(colNeck);

    const colCap = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.22, 0.46), darkStoneMat);
    colCap.position.set(sx, 2.88, 0.56);
    porchGroup.add(colCap);
  }

  const doorArch = new THREE.Mesh(new THREE.TorusGeometry(0.84, 0.14, 8, 18, Math.PI), trimStoneMat);
  doorArch.position.set(0, 2.02, 0.56);
  porchGroup.add(doorArch);

  const keystone = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.42, 0.36), darkStoneMat);
  keystone.position.set(0, 2.90, 0.58);
  porchGroup.add(keystone);

  const doorLeaf = new THREE.Mesh(new THREE.BoxGeometry(1.48, 2.34, 0.18), timberMat);
  doorLeaf.position.set(0, 1.56, 0.50);
  porchGroup.add(doorLeaf);

  const doorArchTop = new THREE.Mesh(new THREE.CylinderGeometry(0.74, 0.74, 0.18, 16, 1, false, 0, Math.PI), timberMat);
  doorArchTop.rotation.z = Math.PI / 2;
  doorArchTop.rotation.y = Math.PI / 2;
  doorArchTop.position.set(0, 2.02, 0.50);
  porchGroup.add(doorArchTop);

  // Арочное светящееся окошко с кованой решёткой в верхней части двери
  const doorWinGlass = new THREE.Mesh(new THREE.CircleGeometry(0.24, 14), windowGlowMat);
  doorWinGlass.position.set(0, 2.22, 0.60);
  porchGroup.add(doorWinGlass);
  const doorWinRim = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.032, 6, 16), ironMat);
  doorWinRim.position.set(0, 2.22, 0.605);
  porchGroup.add(doorWinRim);
  for (const ang of [0, Math.PI / 2]) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.48, 0.03), ironMat);
    bar.position.set(0, 2.22, 0.61);
    bar.rotation.z = ang;
    porchGroup.add(bar);
  }

  for (const dx of [-0.46, -0.15, 0.15, 0.46]) {
    const seam = new THREE.Mesh(new THREE.BoxGeometry(0.035, 2.28, 0.04), darkWoodMat);
    seam.position.set(dx, 1.56, 0.59);
    porchGroup.add(seam);
  }
  for (const hy of [0.82, 1.48, 2.02]) {
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.10, 0.05), ironMat);
    strap.position.set(-0.28, hy, 0.61);
    porchGroup.add(strap);
    const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.05, 6), ironMat);
    tip.rotation.x = Math.PI / 2;
    tip.position.set(0.16, hy, 0.61);
    porchGroup.add(tip);
  }
  const knockerPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.05, 10), darkBrassMat);
  knockerPlate.rotation.x = Math.PI / 2;
  knockerPlate.position.set(0.46, 1.50, 0.60);
  porchGroup.add(knockerPlate);
  const knocker = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.026, 8, 14), brassMat);
  knocker.position.set(0.46, 1.44, 0.64);
  porchGroup.add(knocker);

  // Двускатная медная крыша крыльца со стропилами, резными карнизами, коньком и шпилем
  const roofSlopeLen = 1.92;
  const roofDepth = 2.02;
  const roofPitch = 0.56;
  for (const side of [-1, 1]) {
    const slope = new THREE.Mesh(new THREE.BoxGeometry(roofSlopeLen, 0.14, roofDepth), copperMat);
    slope.position.set(side * 0.78, 3.58, 0.24);
    slope.rotation.z = -side * roofPitch;
    slope.castShadow = true;
    addSmoothOutline(slope, outlineMgr, outlineMat, 0.026);
    porchGroup.add(slope);

    const barge = new THREE.Mesh(new THREE.BoxGeometry(roofSlopeLen + 0.08, 0.16, 0.10), darkWoodMat);
    barge.position.set(side * 0.78, 3.53, 1.24);
    barge.rotation.z = -side * roofPitch;
    porchGroup.add(barge);

    // 4 выступающих медных шва-фальца по скату крыши крыльца
    for (const rz of [-0.55, 0.0, 0.55, 1.05]) {
      const rSeam = new THREE.Mesh(new THREE.BoxGeometry(roofSlopeLen - 0.06, 0.05, 0.05), darkCopperMat);
      rSeam.position.set(side * 0.78, 3.66, rz);
      rSeam.rotation.z = -side * roofPitch;
      porchGroup.add(rSeam);
    }
  }
  const ridge = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, roofDepth + 0.16, 10), darkCopperMat);
  ridge.rotation.x = Math.PI / 2;
  ridge.position.set(0, 4.08, 0.24);
  porchGroup.add(ridge);

  const gableBeam = new THREE.Mesh(new THREE.BoxGeometry(2.80, 0.18, 0.24), darkWoodMat);
  gableBeam.position.set(0, 3.06, 1.14);
  porchGroup.add(gableBeam);

  const kingPost = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.92, 0.16), darkWoodMat);
  kingPost.position.set(0, 3.54, 1.14);
  porchGroup.add(kingPost);

  for (const side of [-1, 1]) {
    const strut = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.10, 0.12), timberMat);
    strut.position.set(side * 0.42, 3.34, 1.14);
    strut.rotation.z = side * 0.56;
    porchGroup.add(strut);
  }

  const sunMedallion = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.045, 8, 16), brassMat);
  sunMedallion.position.set(0, 3.48, 1.24);
  porchGroup.add(sunMedallion);
  const sunCenter = new THREE.Mesh(new THREE.SphereGeometry(0.10, 10, 8), brassMat);
  sunCenter.position.set(0, 3.48, 1.24);
  porchGroup.add(sunCenter);

  const porchFinial = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.48, 8), brassMat);
  porchFinial.position.set(0, 4.34, 1.20);
  porchGroup.add(porchFinial);

  // 2 подвесных кованых фонаря по бокам входа
  const lanternGlowMeshes = [];
  for (const sx of [-1.22, 1.22]) {
    const wallPlate = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.42, 0.08), ironMat);
    wallPlate.position.set(sx * 0.96, 2.48, 0.62);
    porchGroup.add(wallPlate);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.06, 0.06), ironMat);
    arm.position.set(sx * 1.12, 2.62, 0.66);
    porchGroup.add(arm);
    const brace = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.05, 0.05), ironMat);
    brace.position.set(sx * 1.06, 2.46, 0.66);
    brace.rotation.z = sx > 0 ? 0.68 : -0.68;
    porchGroup.add(brace);

    const lx = sx * 1.24;
    const lz = 0.66;
    const lCap = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.18, 6), copperMat);
    lCap.position.set(lx, 2.50, lz);
    porchGroup.add(lCap);
    const lBulb = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.10, 0.28, 6), windowGlowMat);
    lBulb.position.set(lx, 2.28, lz);
    porchGroup.add(lBulb);
    const lBase = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.14, 6), ironMat);
    lBase.rotation.x = Math.PI;
    lBase.position.set(lx, 2.08, lz);
    porchGroup.add(lBase);
    for (let r = 0; r < 4; r++) {
      const ra = (r / 4) * Math.PI * 2 + Math.PI / 4;
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.30, 0.025), ironMat);
      rib.position.set(lx + Math.cos(ra) * 0.14, 2.28, lz + Math.sin(ra) * 0.14);
      porchGroup.add(rib);
    }
    const lHalo = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 8), haloMat);
    lHalo.position.set(lx, 2.28, lz);
    lHalo.userData.noOutline = true;
    lHalo.userData.noShadow = true;
    porchGroup.add(lHalo);
    lanternGlowMeshes.push(lBulb);
  }

  // Декоративный гребень из 4 латунных шпилей вдоль конька крыльца
  for (let r = 0; r < 4; r++) {
    const cr = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.22, 6), brassMat);
    cr.position.set(0, 3.64, -0.48 + r * 0.48);
    porchGroup.add(cr);
  }
  // Плетёный коврик на верхней ступени крыльца
  const doormat = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.035, 0.62), warmWoodMat);
  doormat.position.set(0, 0.435, 0.34);
  porchGroup.add(doormat);

  // Вывеска-эмблема «Звёздный Колос» на кованом кронштейне справа от крыльца
  const signGrp = new THREE.Group();
  signGrp.position.set(1.42, 2.52, 0.88);
  const sArm = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.055, 0.055), ironMat);
  sArm.position.x = 0.36;
  signGrp.add(sArm);
  const sBrace = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.04, 0.04), ironMat);
  sBrace.position.set(0.24, -0.18, 0);
  sBrace.rotation.z = 0.68;
  signGrp.add(sBrace);
  const sBoard = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.06, 16), darkCopperMat);
  sBoard.rotation.x = Math.PI / 2;
  sBoard.position.set(0.56, -0.34, 0);
  signGrp.add(sBoard);
  const sRim = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.035, 6, 18), brassMat);
  sRim.position.set(0.56, -0.34, 0);
  signGrp.add(sRim);
  for (let st = 0; st < 4; st++) {
    const starRay = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.07, 0.08), brassMat);
    starRay.position.set(0.56, -0.34, 0);
    starRay.rotation.z = (st / 4) * Math.PI;
    signGrp.add(starRay);
  }
  porchGroup.add(signGrp);

  const porchLight = new THREE.PointLight(0xffc970, 0, 14, 2);
  porchLight.position.set(0, 2.5, 1.45);
  porchGroup.add(porchLight);
  root.add(porchGroup);

  // =========================================================================
  // 4. БАЛКОН С ПОДЗОРНОЙ ТРУБОЙ, ФАХВЕРКОВЫЙ БАРАБАН, ИЛЛЮМИНАТОРЫ И ЗУБЧАТЫЙ ВЕНЕЦ
  // =========================================================================
  const balconyDeck = new THREE.Mesh(new THREE.CylinderGeometry(4.28, 4.02, 0.36, 24), timberMat);
  balconyDeck.position.y = 4.68;
  balconyDeck.castShadow = true;
  balconyDeck.receiveShadow = true;
  addSmoothOutline(balconyDeck, outlineMgr, outlineMat, 0.036);
  root.add(balconyDeck);

  const balconyTrim = new THREE.Mesh(new THREE.TorusGeometry(4.28, 0.06, 8, 36), darkBrassMat);
  balconyTrim.rotation.x = Math.PI / 2;
  balconyTrim.position.y = 4.82;
  root.add(balconyTrim);

  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const sinA = Math.sin(a);
    const cosA = Math.cos(a);
    const corbel = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.68, 0.24), darkWoodMat);
    corbel.position.set(sinA * 3.60, 4.30, cosA * 3.60);
    corbel.rotation.y = a;
    corbel.rotation.x = 0.56;
    root.add(corbel);
    const corbelWall = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.54, 0.22), timberMat);
    corbelWall.position.set(sinA * 3.26, 4.24, cosA * 3.26);
    corbelWall.rotation.y = a;
    root.add(corbelWall);
  }

  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const sinA = Math.sin(a);
    const cosA = Math.cos(a);
    const isMajor = i % 3 === 0;
    const post = new THREE.Mesh(
      new THREE.CylinderGeometry(isMajor ? 0.085 : 0.052, isMajor ? 0.10 : 0.065, isMajor ? 1.06 : 0.92, 8),
      isMajor ? timberMat : warmWoodMat
    );
    post.position.set(sinA * 4.08, isMajor ? 5.36 : 5.30, cosA * 4.08);
    root.add(post);
    if (isMajor) {
      const finial = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), brassMat);
      finial.position.set(sinA * 4.08, 5.95, cosA * 4.08);
      root.add(finial);
    } else {
      // Декоративное кованое колечко в пролёте перил
      const scrollRing = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.022, 6, 12), ironMat);
      scrollRing.position.set(sinA * 4.08, 5.42, cosA * 4.08);
      scrollRing.rotation.y = a;
      root.add(scrollRing);
    }
  }

  for (const [ry, rad] of [[5.06, 0.055], [5.76, 0.08]]) {
    const rail = new THREE.Mesh(new THREE.TorusGeometry(4.08, rad, 8, 36), darkWoodMat);
    rail.rotation.x = Math.PI / 2;
    rail.position.y = ry;
    root.add(rail);
  }

  // На балконе справа стоит переносная латунная подзорная труба на деревянной треноге!
  const spyGrp = new THREE.Group();
  spyGrp.position.set(2.85, 4.86, 2.25);
  spyGrp.rotation.y = 0.65;
  for (let l = 0; l < 3; l++) {
    const la = (l / 3) * Math.PI * 2;
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.035, 1.18, 6), darkWoodMat);
    leg.position.set(Math.cos(la) * 0.22, 0.54, Math.sin(la) * 0.22);
    leg.rotation.z = Math.cos(la) * 0.26;
    leg.rotation.x = -Math.sin(la) * 0.26;
    spyGrp.add(leg);
  }
  const spyHead = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.12, 8), brassMat);
  spyHead.position.y = 1.10;
  spyGrp.add(spyHead);
  const spyBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.085, 1.05, 12), brassMat);
  spyBarrel.rotation.x = Math.PI / 2 - 0.36;
  spyBarrel.position.set(0, 1.24, 0.14);
  spyGrp.add(spyBarrel);
  const spyLens = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.04, 10), lensGlowMat);
  spyLens.rotation.x = Math.PI / 2 - 0.36;
  spyLens.position.set(0, 1.43, 0.62);
  spyGrp.add(spyLens);
  root.add(spyGrp);

  // Табурет наблюдателя и латунный чемоданчик с окулярами на балконе рядом с трубой
  const stoolGrp = new THREE.Group();
  stoolGrp.position.set(2.15, 4.86, 2.82);
  const stoolTop = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.06, 12), warmWoodMat);
  stoolTop.position.y = 0.56;
  stoolGrp.add(stoolTop);
  for (let l = 0; l < 4; l++) {
    const la = (l / 4) * Math.PI * 2 + Math.PI / 4;
    const sLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.032, 0.58, 6), darkWoodMat);
    sLeg.position.set(Math.cos(la) * 0.16, 0.28, Math.sin(la) * 0.16);
    sLeg.rotation.z = Math.cos(la) * 0.14;
    sLeg.rotation.x = -Math.sin(la) * 0.14;
    stoolGrp.add(sLeg);
  }
  root.add(stoolGrp);

  const eyeCase = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.22, 0.30), leatherMat);
  eyeCase.position.set(3.22, 4.97, 1.48);
  eyeCase.rotation.y = 0.48;
  root.add(eyeCase);
  const eyeLatch = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.06, 0.32), brassMat);
  eyeLatch.position.set(3.22, 4.99, 1.48);
  eyeLatch.rotation.y = 0.48;
  root.add(eyeLatch);

  // Вращающийся 3-чашечный латунный анемометр на мачте балкона слева
  const anemMast = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.048, 1.65, 8), ironMat);
  anemMast.position.set(-3.45, 5.68, 2.05);
  root.add(anemMast);
  const anemometerPivot = new THREE.Group();
  anemometerPivot.position.set(-3.45, 6.52, 2.05);
  const anemHub = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.12, 8), brassMat);
  anemometerPivot.add(anemHub);
  for (let c = 0; c < 3; c++) {
    const ca = (c / 3) * Math.PI * 2;
    const cArm = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.34, 6), darkBrassMat);
    cArm.rotation.z = Math.PI / 2;
    cArm.rotation.y = ca;
    cArm.position.set(Math.cos(ca) * 0.17, 0.02, Math.sin(ca) * 0.17);
    anemometerPivot.add(cArm);
    const cup = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 6, 0, Math.PI), copperMat);
    cup.position.set(Math.cos(ca) * 0.36, 0.02, Math.sin(ca) * 0.36);
    cup.rotation.y = ca + Math.PI / 2;
    anemometerPivot.add(cup);
  }
  root.add(anemometerPivot);

  // Верхний деревянно-фахверковый барабан
  const upperDrum = new THREE.Mesh(new THREE.CylinderGeometry(3.04, 3.12, 1.92, 24), warmWoodMat);
  upperDrum.position.y = 5.78;
  upperDrum.castShadow = true;
  upperDrum.receiveShadow = true;
  addSmoothOutline(upperDrum, outlineMgr, outlineMat, 0.036);
  root.add(upperDrum);

  for (const by of [4.94, 6.62]) {
    const band = new THREE.Mesh(new THREE.TorusGeometry(3.10, 0.075, 8, 32), darkWoodMat);
    band.rotation.x = Math.PI / 2;
    band.position.y = by;
    root.add(band);
  }
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.88, 0.16), darkWoodMat);
    rib.position.set(Math.sin(a) * 3.07, 5.78, Math.cos(a) * 3.07);
    rib.rotation.y = a;
    root.add(rib);

    if (i % 3 !== 1) {
      const aMid = ((i + 0.5) / 12) * Math.PI * 2;
      const brace = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.92, 0.10), timberMat);
      brace.position.set(Math.sin(aMid) * 3.06, 5.78, Math.cos(aMid) * 3.06);
      brace.rotation.y = aMid;
      brace.rotation.z = (i % 2 === 0 ? 0.52 : -0.52);
      root.add(brace);
    }
  }

  // 4 углублённых корабельных иллюминатора с болтами, переплётом и медным козырьком
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const pGrp = new THREE.Group();
    pGrp.position.set(Math.sin(a) * 3.08, 5.82, Math.cos(a) * 3.08);
    pGrp.rotation.y = a;

    const pBezel = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.085, 10, 20), brassMat);
    pGrp.add(pBezel);
    const pHood = new THREE.Mesh(new THREE.TorusGeometry(0.50, 0.06, 6, 14, Math.PI), darkCopperMat);
    pHood.position.set(0, 0.06, 0.06);
    pGrp.add(pHood);
    const pGlass = new THREE.Mesh(new THREE.CircleGeometry(0.38, 16), windowGlowMat);
    pGlass.position.z = 0.02;
    pGrp.add(pGlass);
    const cV = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.76, 0.06), darkBrassMat);
    cV.position.z = 0.04;
    pGrp.add(cV);
    const cH = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.055, 0.06), darkBrassMat);
    cH.position.z = 0.04;
    pGrp.add(cH);
    for (let r = 0; r < 8; r++) {
      const ra = (r / 8) * Math.PI * 2;
      const bolt = new THREE.Mesh(new THREE.SphereGeometry(0.032, 5, 4), darkBrassMat);
      bolt.position.set(Math.cos(ra) * 0.42, Math.sin(ra) * 0.42, 0.085);
      pGrp.add(bolt);
    }
    root.add(pGrp);
  }

  // Латунный зубчатый венец + рельс + 6 роликовых тележек купола
  const domeTrack = new THREE.Mesh(new THREE.CylinderGeometry(3.36, 3.24, 0.36, 32), darkBrassMat);
  domeTrack.position.y = 6.78;
  domeTrack.castShadow = true;
  addSmoothOutline(domeTrack, outlineMgr, outlineMat, 0.032);
  root.add(domeTrack);

  const domeBrassRim = new THREE.Mesh(new THREE.TorusGeometry(3.32, 0.075, 8, 36), brassMat);
  domeBrassRim.rotation.x = Math.PI / 2;
  domeBrassRim.position.y = 6.94;
  root.add(domeBrassRim);

  for (let i = 0; i < 32; i++) {
    const a = (i / 32) * Math.PI * 2;
    const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.16), ironMat);
    tooth.position.set(Math.sin(a) * 3.38, 6.78, Math.cos(a) * 3.38);
    tooth.rotation.y = a;
    root.add(tooth);
  }
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const bogie = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.24, 0.30), ironMat);
    bogie.position.set(Math.sin(a) * 3.40, 6.98, Math.cos(a) * 3.40);
    bogie.rotation.y = a;
    root.add(bogie);
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.34, 8), brassMat);
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(Math.sin(a) * 3.44, 6.96, Math.cos(a) * 3.44);
    wheel.rotation.y = a;
    root.add(wheel);
  }

  // =========================================================================
  // 5. ВРАЩАЮЩИЙСЯ МЕДНЫЙ КУПОЛ (36×20), СТВОРКИ, РЕФРАКТОР И ОРРЕРИЙ С ФЛЮГЕРОМ
  // =========================================================================
  const domePivot = new THREE.Group();
  domePivot.position.y = 6.96;
  root.add(domePivot);

  const domeShell = new THREE.Mesh(
    new THREE.SphereGeometry(3.22, 28, 16, 0, Math.PI * 2, 0, Math.PI * 0.51),
    copperMat
  );
  domeShell.castShadow = true;
  addSmoothOutline(domeShell, outlineMgr, outlineMat, 0.044);
  domePivot.add(domeShell);

  const domeBaseBand = new THREE.Mesh(new THREE.CylinderGeometry(3.25, 3.27, 0.26, 36), darkCopperMat);
  domeBaseBand.position.y = 0.11;
  domePivot.add(domeBaseBand);

  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const rivet = new THREE.Mesh(new THREE.SphereGeometry(0.045, 5, 4), brassMat);
    rivet.position.set(Math.sin(a) * 3.29, 0.13, Math.cos(a) * 3.29);
    domePivot.add(rivet);
  }

  // 12 рельефных медных фальцев купола
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    if (Math.abs(Math.sin(a)) < 0.30 && Math.cos(a) > 0) continue;
    const seam = new THREE.Mesh(
      new THREE.TorusGeometry(3.23, 0.052, 8, 22, Math.PI * 0.5),
      darkCopperMat
    );
    seam.rotation.y = a - Math.PI / 2;
    domePivot.add(seam);
  }

  // Проработанная меридианная щель: заглублённый тёмный канал + рельефные латунные рельсы + раздвинутые створки + ролики
  const slitChannel = new THREE.Mesh(
    new THREE.TorusGeometry(3.16, 0.52, 8, 20, Math.PI * 0.45),
    ironMat
  );
  slitChannel.rotation.y = -Math.PI / 2;
  slitChannel.scale.set(1.0, 1.0, 1.03);
  domePivot.add(slitChannel);

  for (const sx of [-0.62, 0.62]) {
    const rail = new THREE.Mesh(
      new THREE.TorusGeometry(3.27, 0.09, 8, 22, Math.PI * 0.48),
      brassMat
    );
    rail.rotation.y = -Math.PI / 2;
    rail.position.x = sx;
    domePivot.add(rail);

    // Сдвинутая медная створка с поперечными рёбрами жёсткости
    const shutterWing = new THREE.Mesh(
      new THREE.TorusGeometry(3.25, 0.085, 6, 20, Math.PI * 0.44),
      darkCopperMat
    );
    shutterWing.rotation.y = -Math.PI / 2;
    shutterWing.position.x = sx * 1.32;
    domePivot.add(shutterWing);

    // Поперечные рёбра жёсткости на раздвижных створках купола
    for (let sr = 1; sr <= 7; sr++) {
      const phi = (sr / 8) * Math.PI * 0.43;
      const ribBar = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.06, 0.08), darkBrassMat);
      ribBar.position.set(sx * 1.18, Math.sin(phi) * 3.26, Math.cos(phi) * 3.26);
      ribBar.rotation.x = -phi;
      domePivot.add(ribBar);
    }

    // Нижний латунный приводной маховик створки со спицей
    const driveWheel = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.032, 6, 14), brassMat);
    driveWheel.position.set(sx * 1.15, 0.34, 3.16);
    driveWheel.rotation.y = sx > 0 ? 0.35 : -0.35;
    domePivot.add(driveWheel);
    const driveSpoke = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.035, 0.035), darkBrassMat);
    driveSpoke.position.set(sx * 1.15, 0.34, 3.16);
    driveSpoke.rotation.y = sx > 0 ? 0.35 : -0.35;
    domePivot.add(driveSpoke);
  }

  // Изогнутая техническая лестница обслуживания вдоль склона купола + 2 ревизионных люка
  const ladderYaw = Math.PI * 0.62;
  for (const lOff of [-0.18, 0.18]) {
    const lRail = new THREE.Mesh(new THREE.TorusGeometry(3.34, 0.024, 6, 20, Math.PI * 0.42), ironMat);
    lRail.rotation.y = ladderYaw - Math.PI / 2;
    lRail.position.set(Math.cos(ladderYaw) * lOff, 0, -Math.sin(ladderYaw) * lOff);
    domePivot.add(lRail);
  }
  for (let rg = 1; rg <= 9; rg++) {
    const phi = (rg / 10) * Math.PI * 0.40;
    const rung = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.38, 6), ironMat);
    rung.position.set(Math.sin(ladderYaw) * Math.cos(phi) * 3.34, Math.sin(phi) * 3.34, Math.cos(ladderYaw) * Math.cos(phi) * 3.34);
    rung.rotation.z = Math.PI / 2;
    rung.rotation.y = ladderYaw;
    domePivot.add(rung);
  }
  for (const hYaw of [-Math.PI * 0.55, Math.PI * 0.92]) {
    const hGrp = new THREE.Group();
    const phi = 0.42;
    hGrp.position.set(Math.sin(hYaw) * Math.cos(phi) * 3.22, Math.sin(phi) * 3.22, Math.cos(hYaw) * Math.cos(phi) * 3.22);
    hGrp.rotation.y = hYaw;
    hGrp.rotation.x = -phi;
    const hRim = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.04, 6, 14), darkBrassMat);
    hGrp.add(hRim);
    const hLid = new THREE.Mesh(new THREE.CircleGeometry(0.26, 12), darkCopperMat);
    hLid.position.z = 0.01;
    hGrp.add(hLid);
    const hHandle = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.04, 0.06), brassMat);
    hHandle.position.z = 0.04;
    hGrp.add(hHandle);
    domePivot.add(hGrp);
  }

  // Главный латунно-махагоновый телескоп-рефрактор
  const telescopePivot = new THREE.Group();
  telescopePivot.position.set(0, 1.56, 0.72);
  telescopePivot.rotation.x = -0.58;
  domePivot.add(telescopePivot);

  const mountHub = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.92, 14), ironMat);
  mountHub.rotation.z = Math.PI / 2;
  mountHub.position.set(0, -0.34, 0.75);
  telescopePivot.add(mountHub);

  const declCircle = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.58, 0.06, 22), brassMat);
  declCircle.rotation.z = Math.PI / 2;
  declCircle.position.set(0.48, -0.34, 0.75);
  telescopePivot.add(declCircle);

  const cwRod = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 1.25, 8), ironMat);
  cwRod.position.set(0, -0.88, 0.75);
  telescopePivot.add(cwRod);
  for (const cy of [-1.18, -1.40]) {
    const cwDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.14, 14), brassMat);
    cwDisc.position.set(0, cy, 0.75);
    telescopePivot.add(cwDisc);
  }

  const rearTube = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.52, 1.55, 20), brassMat);
  rearTube.rotation.x = Math.PI / 2;
  rearTube.position.z = 0.70;
  telescopePivot.add(rearTube);

  const focuserBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.65, 14), darkBrassMat);
  focuserBarrel.rotation.x = Math.PI / 2;
  focuserBarrel.position.z = -0.35;
  telescopePivot.add(focuserBarrel);

  // Махагоновый корпус трубы + 4 бандажных кольца + 2 продольные латунные тяги жесткости
  const midTube = new THREE.Mesh(new THREE.CylinderGeometry(0.37, 0.45, 2.75, 22), mahoganyMat);
  midTube.rotation.x = Math.PI / 2;
  midTube.position.z = 2.72;
  midTube.castShadow = true;
  addSmoothOutline(midTube, outlineMgr, outlineMat, 0.032);
  telescopePivot.add(midTube);

  for (const cz of [1.48, 2.28, 3.12, 3.92]) {
    const r = 0.44 - (cz - 1.48) * 0.025;
    const collar = new THREE.Mesh(new THREE.TorusGeometry(r, 0.054, 10, 22), brassMat);
    collar.position.z = cz;
    telescopePivot.add(collar);
  }
  for (const sx of [-0.46, 0.46]) {
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 2.52, 8), darkBrassMat);
    rod.rotation.x = Math.PI / 2;
    rod.position.set(sx, 0, 2.72);
    telescopePivot.add(rod);
  }

  // Бленда из патинированной меди с двойным латунным ободом и 8 юстировочными винтами
  const dewShield = new THREE.Mesh(new THREE.CylinderGeometry(0.51, 0.41, 1.14, 22), copperMat);
  dewShield.rotation.x = Math.PI / 2;
  dewShield.position.z = 4.54;
  addSmoothOutline(dewShield, outlineMgr, outlineMat, 0.03);
  telescopePivot.add(dewShield);

  const frontRim = new THREE.Mesh(new THREE.TorusGeometry(0.51, 0.056, 10, 24), brassMat);
  frontRim.position.z = 5.08;
  telescopePivot.add(frontRim);

  // Откинутая на шарнире защитная крышка объектива рефрактора + ручки фокусировки
  const capPivot = new THREE.Group();
  capPivot.position.set(0, 0.54, 5.05);
  capPivot.rotation.x = 0.68;
  const capHinge = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.26, 8), darkBrassMat);
  capHinge.rotation.z = Math.PI / 2;
  capPivot.add(capHinge);
  const capArm = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.05, 0.22), brassMat);
  capArm.position.set(0, 0.02, -0.10);
  capPivot.add(capArm);
  const dustCap = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.05, 18), darkCopperMat);
  dustCap.position.set(0, 0.03, -0.48);
  capPivot.add(dustCap);
  const dustCapRim = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.034, 6, 18), brassMat);
  dustCapRim.position.set(0, 0.03, -0.48);
  dustCapRim.rotation.x = Math.PI / 2;
  capPivot.add(dustCapRim);
  telescopePivot.add(capPivot);
  for (const fx of [-0.34, 0.34]) {
    const fKnob = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.10, 0.06, 12), brassMat);
    fKnob.rotation.z = Math.PI / 2;
    fKnob.position.set(fx, -0.10, -0.22);
    telescopePivot.add(fKnob);
  }

  for (let b = 0; b < 8; b++) {
    const ba = (b / 8) * Math.PI * 2;
    const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.08, 6), darkBrassMat);
    bolt.position.set(Math.cos(ba) * 0.51, Math.sin(ba) * 0.51, 4.96);
    bolt.rotation.z = ba + Math.PI / 2;
    telescopePivot.add(bolt);
  }

  const innerBaffle = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.035, 8, 20), darkBrassMat);
  innerBaffle.position.z = 5.00;
  telescopePivot.add(innerBaffle);

  const objectiveLens = new THREE.Mesh(new THREE.CylinderGeometry(0.43, 0.43, 0.08, 22), lensGlowMat);
  objectiveLens.rotation.x = Math.PI / 2;
  objectiveLens.position.z = 4.94;
  telescopePivot.add(objectiveLens);

  const skyBeam = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 0.38, 15.0, 16, 1, true), skyBeamMat);
  skyBeam.rotation.x = Math.PI / 2;
  skyBeam.position.z = 12.55;
  skyBeam.userData.noOutline = true;
  skyBeam.userData.noShadow = true;
  skyBeam.visible = currentTier >= 2;
  telescopePivot.add(skyBeam);

  // Параллельная труба-искатель (finder scope) с блендой и зажимами
  const finderTube = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 1.98, 12), brassMat);
  finderTube.rotation.x = Math.PI / 2;
  finderTube.position.set(0.38, 0.52, 3.05);
  telescopePivot.add(finderTube);
  const finderDew = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.095, 0.26, 12), copperMat);
  finderDew.rotation.x = Math.PI / 2;
  finderDew.position.set(0.38, 0.52, 4.10);
  telescopePivot.add(finderDew);
  const finderLens = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.05, 12), lensGlowMat);
  finderLens.rotation.x = Math.PI / 2;
  finderLens.position.set(0.38, 0.52, 4.21);
  telescopePivot.add(finderLens);
  for (const fz of [2.40, 3.65]) {
    const fRing = new THREE.Mesh(new THREE.TorusGeometry(0.125, 0.026, 6, 14), ironMat);
    fRing.position.set(0.38, 0.52, fz);
    telescopePivot.add(fRing);
    const fPost = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.30, 6), ironMat);
    fPost.position.set(0.25, 0.35, fz);
    fPost.rotation.z = -0.58;
    telescopePivot.add(fPost);
  }

  // Верхушка купола: профилированный шпиль + 4-лучевой флюгер + многопланетный оррерий с дугами
  const spirePlinth = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.58, 0.26, 12), darkBrassMat);
  spirePlinth.position.y = 3.24;
  domePivot.add(spirePlinth);

  const spireBase = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.38, 0.44, 12), brassMat);
  spireBase.position.y = 3.56;
  domePivot.add(spireBase);

  // 4-лучевая роза ветров у основания оррерия
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.68, 6), darkBrassMat);
    arm.rotation.z = Math.PI / 2;
    arm.rotation.y = a;
    arm.position.set(Math.cos(a) * 0.34, 3.74, Math.sin(a) * 0.34);
    domePivot.add(arm);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.16, 4), brassMat);
    tip.rotation.z = -Math.PI / 2;
    tip.rotation.y = a;
    tip.position.set(Math.cos(a) * 0.72, 3.74, Math.sin(a) * 0.72);
    domePivot.add(tip);
  }

  const spireRod = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.075, 1.55, 10), brassMat);
  spireRod.position.y = 4.42;
  domePivot.add(spireRod);

  const spireBall = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), brassMat);
  spireBall.position.y = 5.24;
  domePivot.add(spireBall);

  const orreryPivot = new THREE.Group();
  orreryPivot.position.y = 4.42;
  orreryPivot.visible = currentTier >= 2;

  const orrerySun = new THREE.Mesh(new THREE.SphereGeometry(0.19, 12, 10), windowGlowMat);
  orreryPivot.add(orrerySun);

  const orreryRing1 = new THREE.Mesh(new THREE.TorusGeometry(0.86, 0.044, 8, 28), brassMat);
  orreryRing1.rotation.x = 0.62;
  orreryPivot.add(orreryRing1);

  const orreryRing2 = new THREE.Mesh(new THREE.TorusGeometry(0.66, 0.038, 8, 24), copperMat);
  orreryRing2.rotation.y = 0.85;
  orreryRing2.rotation.x = -0.52;
  orreryPivot.add(orreryRing2);

  const orreryRing3 = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.030, 8, 20), darkBrassMat);
  orreryRing3.rotation.x = Math.PI / 2 - 0.25;
  orreryPivot.add(orreryRing3);

  // Планеты на тонких латунных стержнях-кронштейнах
  const planetDefs = [
    { pos: [0.86, 0, 0], r: 0.115, mat: windowGlowMat },
    { pos: [-0.46, 0.36, 0.26], r: 0.098, mat: lensGlowMat },
    { pos: [0.20, -0.22, -0.36], r: 0.085, mat: copperMat }
  ];
  for (const pd of planetDefs) {
    const pVec = new THREE.Vector3(...pd.pos);
    const len = pVec.length();
    const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, len, 6), darkBrassMat);
    stalk.position.copy(pVec).multiplyScalar(0.5);
    stalk.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), pVec.clone().normalize());
    orreryPivot.add(stalk);

    const sphere = new THREE.Mesh(new THREE.SphereGeometry(pd.r, 10, 8), pd.mat);
    sphere.position.copy(pVec);
    orreryPivot.add(sphere);
  }
  domePivot.add(orreryPivot);

  // =========================================================================
  // 6. ПЮПИТР СО ЗВЁЗДНОЙ КАРТОЙ, СВИТКОМ, ЖУРНАЛОМ И БАНКОВСКОЙ ЛАМПОЙ
  // =========================================================================
  const lecternGroup = new THREE.Group();
  lecternGroup.position.set(0, 0.21, 5.30);

  const lecternBase = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.54, 0.14, 8), darkStoneMat);
  lecternBase.position.y = 0.07;
  lecternGroup.add(lecternBase);

  const lecternPlinth = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.38, 0.16, 8), trimStoneMat);
  lecternPlinth.position.y = 0.22;
  lecternGroup.add(lecternPlinth);

  const lecternPost = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.20, 0.92, 10), darkWoodMat);
  lecternPost.position.y = 0.72;
  lecternPost.castShadow = true;
  addSmoothOutline(lecternPost, outlineMgr, outlineMat, 0.022);
  lecternGroup.add(lecternPost);

  for (const cy of [0.42, 1.04]) {
    const colRing = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.032, 8, 16), brassMat);
    colRing.rotation.x = Math.PI / 2;
    colRing.position.y = cy;
    lecternGroup.add(colRing);
  }
  // Боковые резные кронштейны под столешницей пюпитра
  for (const sx of [-0.36, 0.36]) {
    const lBrace = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.34, 0.10), brassMat);
    lBrace.position.set(sx * 0.7, 1.06, 0.02);
    lBrace.rotation.z = sx > 0 ? -0.68 : 0.68;
    lecternGroup.add(lBrace);
  }

  const lecternDesk = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.11, 0.86), mahoganyMat);
  lecternDesk.position.set(0, 1.22, 0.04);
  lecternDesk.rotation.x = 0.42;
  addSmoothOutline(lecternDesk, outlineMgr, outlineMat, 0.02);
  lecternGroup.add(lecternDesk);

  const lecternLip = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.08, 0.07), brassMat);
  lecternLip.position.set(0, 1.09, 0.43);
  lecternLip.rotation.x = 0.42;
  lecternGroup.add(lecternLip);

  const chartSurface = new THREE.Mesh(new THREE.PlaneGeometry(1.02, 0.68), chartMat);
  chartSurface.position.set(0, 1.28, 0.068);
  chartSurface.rotation.x = -Math.PI / 2 + 0.42;
  lecternGroup.add(chartSurface);

  // Пергаментный свиток + кожаный журнал наблюдений + латунная лупа
  const scroll = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.36, 10), parchmentMat);
  scroll.rotation.z = Math.PI / 2 - 0.14;
  scroll.position.set(0.32, 1.18, 0.35);
  lecternGroup.add(scroll);

  const journal = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.045, 0.30), leatherMat);
  journal.position.set(-0.36, 1.22, 0.24);
  journal.rotation.x = 0.42;
  journal.rotation.y = 0.16;
  lecternGroup.add(journal);

  // Латунный циркуль-измеритель на пюпитре и нижняя полка со свитками карт
  for (const ca of [-0.18, 0.18]) {
    const cLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.006, 0.28, 6), brassMat);
    cLeg.position.set(0.18 + ca * 0.22, 1.32, 0.02);
    cLeg.rotation.x = -Math.PI / 2 + 0.42;
    cLeg.rotation.z = ca;
    lecternGroup.add(cLeg);
  }
  const lShelf = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.05, 8), timberMat);
  lShelf.position.y = 0.58;
  lecternGroup.add(lShelf);
  for (let sIdx = 0; sIdx < 3; sIdx++) {
    const sRoll = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.42, 8), parchmentMat);
    sRoll.rotation.z = Math.PI / 2;
    sRoll.rotation.y = 0.25 * (sIdx - 1);
    sRoll.position.set(0, 0.63 + (sIdx === 2 ? 0.055 : 0), -0.06 + sIdx * 0.06);
    lecternGroup.add(sRoll);
  }

  const lampNeck = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.024, 8, 14, Math.PI), brassMat);
  lampNeck.position.set(0, 1.46, -0.26);
  lampNeck.rotation.y = Math.PI / 2;
  lecternGroup.add(lampNeck);
  const lampShade = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.13, 10), copperMat);
  lampShade.position.set(0, 1.54, -0.10);
  lampShade.rotation.x = 0.35;
  lecternGroup.add(lampShade);
  const lampGlow = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), windowGlowMat);
  lampGlow.position.set(0, 1.49, -0.09);
  lecternGroup.add(lampGlow);
  root.add(lecternGroup);

  // =========================================================================
  // 7. ОКРУЖЕНИЕ ДВОРИКА: ПАРАПЕТ С ТУМБАМИ, ЦЕПИ, СКАМЕЙКИ, ЯЩИКИ, ФОНАРИ, АРМИЛЛЯРНАЯ СФЕРА
  // =========================================================================
  const courtyardStatic = new THREE.Group();
  root.add(courtyardStatic);

  const wallAngles = [-2.55, -2.02, -1.49, -0.96, 0.96, 1.49, 2.02, 2.55, Math.PI];
  for (let i = 0; i < wallAngles.length; i++) {
    const a = wallAngles[i];
    const wx = Math.sin(a) * 8.20;
    const wz = Math.cos(a) * 8.20;
    const seg = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.78, 0.44), stoneMat);
    seg.position.set(wx, 0.58, wz);
    seg.rotation.y = a;
    seg.castShadow = true;
    seg.receiveShadow = true;
    courtyardStatic.add(seg);

    const coping = new THREE.Mesh(new THREE.BoxGeometry(2.68, 0.14, 0.56), trimStoneMat);
    coping.position.set(wx, 1.02, wz);
    coping.rotation.y = a;
    courtyardStatic.add(coping);

    // Рельефная каменная филёнка и кованая ограда с пиками поверх сегмента парапета
    const panelIn = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.44, 0.50), darkStoneMat);
    panelIn.position.set(wx, 0.58, wz);
    panelIn.rotation.y = a;
    courtyardStatic.add(panelIn);

    const fRail = new THREE.Mesh(new THREE.BoxGeometry(2.44, 0.045, 0.045), ironMat);
    fRail.position.set(wx, 1.44, wz);
    fRail.rotation.y = a;
    courtyardStatic.add(fRail);
    for (let pk = -3; pk <= 3; pk++) {
      const off = pk * 0.34;
      const px = wx + Math.cos(a) * off;
      const pz = wz - Math.sin(a) * off;
      const picket = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.48, 4), ironMat);
      picket.position.set(px, 1.32, pz);
      courtyardStatic.add(picket);
      const spear = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.12, 4), pk % 2 === 0 ? brassMat : ironMat);
      spear.position.set(px, 1.60, pz);
      courtyardStatic.add(spear);
    }
  }
  const pierAngles = [-2.82, -2.28, -1.75, -1.22, -0.68, 0.68, 1.22, 1.75, 2.28, 2.82];
  for (const a of pierAngles) {
    const px = Math.sin(a) * 8.20;
    const pz = Math.cos(a) * 8.20;
    const pier = new THREE.Mesh(new THREE.BoxGeometry(0.62, 1.14, 0.62), darkStoneMat);
    pier.position.set(px, 0.76, pz);
    pier.rotation.y = a;
    pier.castShadow = true;
    courtyardStatic.add(pier);

    const pierCap = new THREE.Mesh(new THREE.ConeGeometry(0.46, 0.24, 4), trimStoneMat);
    pierCap.position.set(px, 1.44, pz);
    pierCap.rotation.y = a + Math.PI / 4;
    courtyardStatic.add(pierCap);
  }

  // Кованые провисающие цепи между входными тумбами и крайними столбами парапета
  addCatenaryChain(
    courtyardStatic,
    new THREE.Vector3(-1.85, 0.94, 8.65),
    new THREE.Vector3(Math.sin(-0.68) * 8.20, 1.06, Math.cos(-0.68) * 8.20),
    0.34, 14, ironMat
  );
  addCatenaryChain(
    courtyardStatic,
    new THREE.Vector3(1.85, 0.94, 8.65),
    new THREE.Vector3(Math.sin(0.68) * 8.20, 1.06, Math.cos(0.68) * 8.20),
    0.34, 14, ironMat
  );

  // 2 парковые скамейки с рейками, коваными ножками и подлокотниками
  for (const [bx, bz, bry] of [[-5.2, 2.35, 1.15], [5.2, 2.35, -1.15]]) {
    const bench = new THREE.Group();
    bench.position.set(bx, 0.21, bz);
    bench.rotation.y = bry;
    for (const sz of [-0.16, 0.0, 0.16]) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.06, 0.13), warmWoodMat);
      slat.position.set(0, 0.48, sz);
      bench.add(slat);
    }
    for (const [sy, sz] of [[0.68, -0.22], [0.86, -0.25]]) {
      const bSlat = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.13, 0.055), warmWoodMat);
      bSlat.position.set(0, sy, sz);
      bSlat.rotation.x = -0.15;
      bench.add(bSlat);
    }
    for (const lx of [-0.74, 0.74]) {
      const frontLeg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.48, 0.08), ironMat);
      frontLeg.position.set(lx, 0.24, 0.18);
      bench.add(frontLeg);
      const backLeg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.94, 0.08), ironMat);
      backLeg.position.set(lx, 0.46, -0.22);
      backLeg.rotation.x = -0.10;
      bench.add(backLeg);
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.07, 0.48), ironMat);
      rail.position.set(lx, 0.44, -0.02);
      bench.add(rail);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.06, 0.42), darkWoodMat);
      arm.position.set(lx, 0.68, 0.0);
      bench.add(arm);
      const armPost = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.24, 0.06), ironMat);
      armPost.position.set(lx, 0.56, 0.18);
      bench.add(armPost);
    }
    courtyardStatic.add(bench);
  }

  // Ящик со звёздными приборами, свёрнутыми картами и фонариком слева во дворе
  const crateGrp = new THREE.Group();
  crateGrp.position.set(-5.35, 0.21, -1.65);
  crateGrp.rotation.y = 0.42;
  const crateBig = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.68, 0.74), timberMat);
  crateBig.position.y = 0.34;
  crateBig.castShadow = true;
  crateGrp.add(crateBig);
  for (const fy of [0.10, 0.58]) {
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.06, 0.78), ironMat);
    band.position.y = fy;
    crateGrp.add(band);
  }
  const crateSmall = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.42, 0.48), warmWoodMat);
  crateSmall.position.set(-0.14, 0.89, -0.06);
  crateSmall.rotation.y = -0.28;
  crateGrp.add(crateSmall);
  for (const sx of [0.22, 0.34]) {
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.52, 8), parchmentMat);
    tube.rotation.x = Math.PI / 2;
    tube.position.set(sx, 0.74, 0.04);
    crateGrp.add(tube);
  }
  courtyardStatic.add(crateGrp);

  // Полевой рабочий стол астронома с развёрнутой картой, стопкой книг и песочными часами
  const deskGrp = new THREE.Group();
  deskGrp.position.set(-4.65, 0.21, -3.45);
  deskGrp.rotation.y = 0.78;
  const dTop = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.09, 0.82), warmWoodMat);
  dTop.position.y = 0.82;
  dTop.castShadow = true;
  deskGrp.add(dTop);
  for (const [lx, lz] of [[-0.60, -0.32], [0.60, -0.32], [-0.60, 0.32], [0.60, 0.32]]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.80, 0.08), darkWoodMat);
    leg.position.set(lx, 0.40, lz);
    deskGrp.add(leg);
  }
  const dStretch = new THREE.Mesh(new THREE.BoxGeometry(1.20, 0.06, 0.06), darkWoodMat);
  dStretch.position.y = 0.24;
  deskGrp.add(dStretch);
  const dMap = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.018, 0.54), parchmentMat);
  dMap.position.set(-0.14, 0.875, 0.04);
  dMap.rotation.y = 0.08;
  deskGrp.add(dMap);
  for (let bk = 0; bk < 3; bk++) {
    const book = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.065, 0.24), bk === 1 ? darkCopperMat : leatherMat);
    book.position.set(0.44, 0.90 + bk * 0.068, -0.14);
    book.rotation.y = -0.18 + bk * 0.14;
    deskGrp.add(book);
  }
  const hgBase = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.03, 10), brassMat);
  hgBase.position.set(0.46, 0.88, 0.22);
  deskGrp.add(hgBase);
  const hgTop = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.03, 10), brassMat);
  hgTop.position.set(0.46, 1.12, 0.22);
  deskGrp.add(hgTop);
  const hgGlass1 = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.11, 8), windowGlowMat);
  hgGlass1.position.set(0.46, 0.94, 0.22);
  deskGrp.add(hgGlass1);
  const hgGlass2 = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.11, 8), windowGlowMat);
  hgGlass2.rotation.x = Math.PI;
  hgGlass2.position.set(0.46, 1.06, 0.22);
  deskGrp.add(hgGlass2);
  courtyardStatic.add(deskGrp);

  // 2 викторианских кованых фонарных столба у входа во дворик
  for (const sx of [-3.65, 3.65]) {
    const fBase = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 0.42, 8), darkStoneMat);
    fBase.position.set(sx, 0.42, 6.25);
    courtyardStatic.add(fBase);

    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.15, 2.30, 10), ironMat);
    post.position.set(sx, 1.72, 6.25);
    post.castShadow = true;
    courtyardStatic.add(post);

    const midCollar = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.035, 6, 12), darkBrassMat);
    midCollar.rotation.x = Math.PI / 2;
    midCollar.position.set(sx, 1.52, 6.25);
    courtyardStatic.add(midCollar);

    const crossBar = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.055, 0.055), ironMat);
    crossBar.position.set(sx, 2.66, 6.25);
    courtyardStatic.add(crossBar);

    const lampDeck = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.14, 0.12, 6), ironMat);
    lampDeck.position.set(sx, 2.84, 6.25);
    courtyardStatic.add(lampDeck);

    const bulb = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.13, 0.34, 6), windowGlowMat);
    bulb.position.set(sx, 3.06, 6.25);
    courtyardStatic.add(bulb);

    for (let r = 0; r < 6; r++) {
      const ra = (r / 6) * Math.PI * 2;
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.36, 0.028), ironMat);
      rib.position.set(sx + Math.cos(ra) * 0.17, 3.06, 6.25 + Math.sin(ra) * 0.17);
      courtyardStatic.add(rib);
    }

    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.24, 6), copperMat);
    cap.position.set(sx, 3.34, 6.25);
    courtyardStatic.add(cap);

    const spire = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.20, 6), brassMat);
    spire.position.set(sx, 3.54, 6.25);
    courtyardStatic.add(spire);

    const pHalo = new THREE.Mesh(new THREE.SphereGeometry(0.48, 10, 8), haloMat);
    pHalo.position.set(sx, 3.06, 6.25);
    pHalo.userData.noOutline = true;
    pHalo.userData.noShadow = true;
    root.add(pHalo);
  }

  // Детализированная латунная армиллярная сфера на резном каменном постаменте
  const armX = 5.35, armZ = -1.85;
  const armFoot = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.80, 0.18, 8), darkStoneMat);
  armFoot.position.set(armX, 0.30, armZ);
  courtyardStatic.add(armFoot);

  const armPedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.40, 0.50, 0.96, 8), stoneMat);
  armPedestal.position.set(armX, 0.86, armZ);
  armPedestal.castShadow = true;
  addSmoothOutline(armPedestal, outlineMgr, outlineMat, 0.026);
  courtyardStatic.add(armPedestal);

  const armCap = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.44, 0.18, 8), trimStoneMat);
  armCap.position.set(armX, 1.42, armZ);
  courtyardStatic.add(armCap);
  for (let pIdx = 0; pIdx < 4; pIdx++) {
    const pa = (pIdx / 4) * Math.PI * 2;
    const plaque = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.42, 0.04), darkBrassMat);
    plaque.position.set(armX + Math.sin(pa) * 0.44, 0.86, armZ + Math.cos(pa) * 0.44);
    plaque.rotation.y = pa;
    courtyardStatic.add(plaque);
  }

  const armCradle = new THREE.Mesh(new THREE.TorusGeometry(0.70, 0.05, 8, 22, Math.PI), darkBrassMat);
  armCradle.rotation.z = Math.PI;
  armCradle.position.set(armX, 2.22, armZ);
  courtyardStatic.add(armCradle);

  const armillaryPivot = new THREE.Group();
  armillaryPivot.position.set(armX, 2.22, armZ);
  const armRingA = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.044, 8, 24), brassMat);
  armillaryPivot.add(armRingA);
  const armRingB = new THREE.Mesh(new THREE.TorusGeometry(0.54, 0.038, 8, 22), brassMat);
  armRingB.rotation.y = Math.PI / 2;
  armRingB.rotation.x = 0.42;
  armillaryPivot.add(armRingB);
  const armRingC = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.034, 8, 20), copperMat);
  armRingC.rotation.x = Math.PI / 2 - 0.35;
  armillaryPivot.add(armRingC);
  // 8 латунных делений-заклёпок по внешнему эклиптическому кольцу
  for (let s = 0; s < 8; s++) {
    const sa = (s / 8) * Math.PI * 2;
    const stud = new THREE.Mesh(new THREE.SphereGeometry(0.04, 5, 4), darkBrassMat);
    stud.position.set(Math.cos(sa) * 0.62, Math.sin(sa) * 0.62, 0);
    armillaryPivot.add(stud);
  }
  const armArrow = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 1.58, 8), darkBrassMat);
  armArrow.rotation.z = -0.58;
  armillaryPivot.add(armArrow);
  const armArrowTip = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.20, 6), brassMat);
  armArrowTip.position.set(0.46, 0.68, 0);
  armArrowTip.rotation.z = -0.58;
  armillaryPivot.add(armArrowTip);
  const armCore = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 10), windowGlowMat);
  armillaryPivot.add(armCore);
  root.add(armillaryPivot);

  // Пышные кустики с цветочками по периметру ограды
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + 0.25;
    if (Math.abs(Math.sin(a)) < 0.28 && Math.cos(a) > 0) continue;
    const gx = Math.sin(a) * 9.15;
    const gz = Math.cos(a) * 9.15;
    const bushMain = new THREE.Mesh(new THREE.DodecahedronGeometry(0.46, 1), shrubMat);
    bushMain.position.set(gx, 0.32, gz);
    bushMain.scale.set(1.15, 0.82, 1.15);
    courtyardStatic.add(bushMain);
    const bushSide = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32, 1), shrubLightMat);
    bushSide.position.set(gx + Math.cos(a) * 0.34, 0.24, gz - Math.sin(a) * 0.34);
    courtyardStatic.add(bushSide);
    const fl = new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 5), i % 2 === 0 ? flowerGoldMat : flowerBlueMat);
    fl.position.set(gx, 0.66, gz);
    courtyardStatic.add(fl);
  }

  // Золотистое кольцо взаимодействия у пюпитра
  const interactRing = new THREE.Mesh(
    new THREE.RingGeometry(0.75, 0.98, 32),
    new THREE.MeshBasicMaterial({
      color: 0xffd166,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.65,
      depthWrite: false
    })
  );
  interactRing.rotation.x = -Math.PI / 2;
  interactRing.position.set(0, 0.225, 6.30);
  interactRing.userData.noOutline = true;
  interactRing.userData.noShadow = true;
  root.add(interactRing);

  // =========================================================================
  // ГЛУБОКИЙ СТАТИЧЕСКИЙ И ИЕРАРХИЧЕСКИЙ БАТЧИНГ (для 60 FPS на мобильных GPU)
  // =========================================================================
  function mergeOutlinesIntoOne(containerGroup, targetParent) {
    const found = [];
    containerGroup.updateMatrixWorld(true);
    const invParent = new THREE.Matrix4().copy(targetParent.matrixWorld).invert();
    const relMat = new THREE.Matrix4();
    let totalVerts = 0;
    containerGroup.traverse((obj) => {
      if (obj.isMesh && obj.userData?.isOutline && obj.geometry?.attributes?.position) {
        found.push(obj);
        const g = obj.geometry.index ? obj.geometry.toNonIndexed() : obj.geometry;
        totalVerts += g.attributes.position.count;
      }
    });
    if (found.length === 0 || totalVerts === 0) return;

    const mergedPos = new Float32Array(totalVerts * 3);
    const vTmp = new THREE.Vector3();
    let off = 0;
    for (const orig of found) {
      relMat.multiplyMatrices(invParent, orig.matrixWorld);
      const g = orig.geometry.index ? orig.geometry.toNonIndexed() : orig.geometry;
      const pAttr = g.attributes.position;
      for (let i = 0; i < pAttr.count; i++) {
        vTmp.fromBufferAttribute(pAttr, i).applyMatrix4(relMat);
        mergedPos[off++] = vTmp.x;
        mergedPos[off++] = vTmp.y;
        mergedPos[off++] = vTmp.z;
      }
      if (g !== orig.geometry) g.dispose();
      orig.parent?.remove(orig);
      orig.geometry.dispose();
      if (outlineMgr && Array.isArray(outlineMgr.outlineMeshes)) {
        const idx = outlineMgr.outlineMeshes.indexOf(orig);
        if (idx >= 0) outlineMgr.outlineMeshes.splice(idx, 1);
      }
    }
    const mergedGeo = new THREE.BufferGeometry();
    mergedGeo.setAttribute('position', new THREE.BufferAttribute(mergedPos, 3));
    mergedGeo.computeBoundingSphere();
    const mergedOutline = new THREE.Mesh(mergedGeo, outlineMat);
    mergedOutline.userData.isOutline = true;
    mergedOutline.userData.noOutline = true;
    mergedOutline.userData.noShadow = true;
    mergedOutline.castShadow = false;
    mergedOutline.receiveShadow = false;
    mergedOutline.visible = outlineMgr ? outlineMgr.enabled !== false : true;
    targetParent.add(mergedOutline);
    if (outlineMgr && Array.isArray(outlineMgr.outlineMeshes)) {
      outlineMgr.outlineMeshes.push(mergedOutline);
    }
  }

  function batchSubGroup(pivot, excludeSet, castShadowMinSize = 1.25) {
    const subBatch = new THREE.Group();
    const movers = [];
    for (const ch of [...pivot.children]) {
      if (excludeSet && excludeSet.has(ch)) continue;
      if (ch.isMesh && (ch.material === haloMat || ch.material === skyBeamMat)) continue;
      movers.push(ch);
    }
    for (const m of movers) {
      pivot.remove(m);
      subBatch.add(m);
    }
    pivot.add(subBatch);
    root.updateMatrixWorld(true);
    mergeOutlinesIntoOne(subBatch, pivot);
    mergeStaticGroupByMaterial(subBatch, { castShadowMinSize });
  }

  // 1) Склеиваем статичные части башни, крыльца, балкона и двора + 1 единый меш контура
  const dynamicKeep = new Set([domePivot, armillaryPivot, interactRing, anemometerPivot]);
  const staticBatchRoot = new THREE.Group();
  const toMove = [];
  for (const child of [...root.children]) {
    if (dynamicKeep.has(child)) continue;
    if (child.isMesh && child.material === haloMat) continue;
    toMove.push(child);
  }
  for (const c of toMove) {
    if (c === porchGroup) {
      porchGroup.remove(porchLight);
      porchLight.position.set(0, 2.70, 4.73);
      root.add(porchLight);
      for (const pc of [...porchGroup.children]) {
        if (pc.isMesh && pc.material === haloMat) {
          const wp = pc.position.clone().add(porchGroup.position);
          porchGroup.remove(pc);
          pc.position.copy(wp);
          root.add(pc);
        }
      }
    }
    root.remove(c);
    staticBatchRoot.add(c);
  }
  root.add(staticBatchRoot);
  root.updateMatrixWorld(true);
  mergeOutlinesIntoOne(staticBatchRoot, root);
  mergeStaticGroupByMaterial(staticBatchRoot, { castShadowMinSize: 1.25 });

  // 2) Склеиваем вращающиеся узлы внутри их локальных осей (сохраняем 100% анимаций, убираем ~135 draw calls!)
  batchSubGroup(telescopePivot, new Set([skyBeam]), 1.6);
  batchSubGroup(orreryPivot, new Set([orreryRing2]), 9.9);
  batchSubGroup(domePivot, new Set([telescopePivot, orreryPivot]), 1.5);
  batchSubGroup(armillaryPivot, new Set([armRingB]), 9.9);
  batchSubGroup(anemometerPivot, null, 9.9);

  // 3) Оптимизация теневой карты для Mali-G57 MC2: мелкие декоративные батчи (цепи, пики, заклёпки, брусчатка, пергамент)
  //    не рендерятся в shadow map, а крупные объёмы (башня, крыльцо, балкон, купол, телескоп) дают чёткую тень!
  const noShadowTexNames = new Set(['cobbleTex', 'ironTex', 'brassTex', 'parchmentTex', 'terracottaTex', 'chartTex', 'trimStoneTex']);
  root.traverse((obj) => {
    if (!obj.isMesh || obj.userData?.isOutline) return;
    const mat = Array.isArray(obj.material) ? obj.material[0] : obj.material;
    if (!mat) return;
    if (!mat.map || noShadowTexNames.has(mat.map.name)) {
      obj.castShadow = false;
    }
  });

  // Коллизии в мировых координатах
  const cosR = Math.cos(rotY);
  const sinR = Math.sin(rotY);
  const toWorld = (lx, lz) => ({
    x: (worldPos?.x || 0) + lx * cosR + lz * sinR,
    z: (worldPos?.z || 0) - lx * sinR + lz * cosR
  });

  const towerCenter = toWorld(0, 0);
  const porchCenter = toWorld(0, 3.28);
  const lecternCenter = toWorld(0, 5.30);
  const armCenter = toWorld(armX, armZ);
  const crateCenter = toWorld(-5.35, -1.65);
  const deskCenter = toWorld(-4.65, -3.45);
  const benchL = toWorld(-5.2, 2.35);
  const benchR = toWorld(5.2, 2.35);
  const obstacles = [
    { x: towerCenter.x, z: towerCenter.z, r: 3.95 },
    { x: porchCenter.x, z: porchCenter.z, r: 1.40 },
    { x: lecternCenter.x, z: lecternCenter.z, r: 0.65 },
    { x: armCenter.x, z: armCenter.z, r: 0.78 },
    { x: crateCenter.x, z: crateCenter.z, r: 0.72 },
    { x: deskCenter.x, z: deskCenter.z, r: 0.86 },
    { x: benchL.x, z: benchL.z, r: 0.88 },
    { x: benchR.x, z: benchR.z, r: 0.88 }
  ];

  // Анимация и наведение
  let animTime = 0;
  let manualAim = null;
  function setManualAim(azDeg, elDeg) {
    manualAim = {
      azRad: ((Number(azDeg) || 0) * Math.PI) / 180,
      elRad: -Math.max(0.2, Math.min(1.3, ((Number(elDeg) || 35) * Math.PI) / 180))
    };
  }
  function clearManualAim() {
    manualAim = null;
  }
  function update(dt, gameHour = 10, duskLevel = 0) {
    animTime += dt;
    if (manualAim) {
      domePivot.rotation.y = manualAim.azRad;
      telescopePivot.rotation.x = manualAim.elRad;
    } else {
      domePivot.rotation.y = Math.sin(animTime * 0.11) * 0.68;
      telescopePivot.rotation.x = -0.58 + Math.sin(animTime * 0.18) * 0.08;
    }
    armillaryPivot.rotation.y += dt * (currentTier >= 1 ? 0.42 : 0.14);
    anemometerPivot.rotation.y += dt * 2.4;
    armRingB.rotation.z += dt * (currentTier >= 1 ? 0.28 : 0.08);
    if (orreryPivot.visible) {
      orreryPivot.rotation.y += dt * 0.55;
      orreryRing2.rotation.z += dt * 0.38;
    }
    const dl = Math.max(0, Math.min(1, Number(duskLevel) || 0));
    windowGlowMat.emissiveIntensity = 0.18 + dl * 1.25;
    lensGlowMat.emissiveIntensity = 0.16 + dl * 0.92;
    chartMat.emissiveIntensity = 0.16 + dl * 0.85;
    haloMat.opacity = dl > 0.15 ? (dl - 0.15) * 0.48 : 0.0;
    porchLight.visible = dl > 0.08;
    porchLight.intensity = dl > 0.08 ? dl * 4.8 : 0;
    const beamOn = currentTier >= 2 && dl > 0.25;
    skyBeam.visible = beamOn;
    skyBeamMat.opacity = beamOn ? Math.min(0.22, (dl - 0.25) * 0.28) : 0;
  }

  function setTier(tier) {
    currentTier = Math.max(0, Math.min(3, Math.floor(Number(tier) || 0)));
    orreryPivot.visible = currentTier >= 2;
    skyBeam.visible = currentTier >= 2 && skyBeamMat.opacity > 0.005;
    brassMat.roughness = currentTier >= 1 ? 0.20 : 0.28;
    brassMat.metalness = currentTier >= 1 ? 0.72 : 0.62;
  }

  return {
    group: root,
    domePivot,
    telescopePivot,
    obstacles,
    lanternGlowMeshes,
    getTier: () => currentTier,
    setTier,
    setManualAim,
    clearManualAim,
    update
  };
}

// Система 3-слойного мультяшного дождя (v3.3.0):
// Ровно 3 InstancedMesh (3 Draw Calls):
// 1) Конусные наклонные капли-штрихи в цилиндре 28 м вокруг игрока
// 2) Двойные расширяющиеся кольца ряби на земле и озере
// 3) 3-капельные короны отскока при касании поверхности
// Работает одинаково в WebGPU, WebGL2 и Legacy WebGL без тяжёлых шейдеров.

import * as THREE from 'three';
import { LAKE_ZONE } from '../world/FarmWorld.js';

const QUALITY_BUDGETS = {
  high:   { drops: 520, rings: 110, crowns: 90 },
  medium: { drops: 320, rings: 68,  crowns: 54 },
  low:    { drops: 160, rings: 32,  crowns: 24 },
  off:    { drops: 0,   rings: 0,   crowns: 0 }
};

function createDropTexture() {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 32;
  c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 128);
  g.addColorStop(0.0, 'rgba(175, 228, 255, 0.0)');
  g.addColorStop(0.28, 'rgba(175, 228, 255, 0.42)');
  g.addColorStop(0.76, 'rgba(226, 248, 255, 0.92)');
  g.addColorStop(0.93, 'rgba(255, 255, 255, 1.0)');
  g.addColorStop(1.0, 'rgba(205, 242, 255, 0.15)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 32, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createRippleRingTexture() {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 128, 128);
  ctx.strokeStyle = 'rgba(228, 248, 255, 0.96)';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(64, 64, 50, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(165, 226, 255, 0.62)';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.arc(64, 64, 29, 0, Math.PI * 2);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class RainSystem {
  constructor(scene, quality = 'high') {
    this.scene = scene;
    this.root = new THREE.Group();
    this.root.visible = false;
    this.scene.add(this.root);

    this.maxDrops = QUALITY_BUDGETS.high.drops;
    this.maxRings = QUALITY_BUDGETS.high.rings;
    this.maxCrowns = QUALITY_BUDGETS.high.crowns;
    this.radius = 28;
    this.height = 17;
    this.windX = 3.8;
    this.windZ = 1.2;

    this._quality = quality in QUALITY_BUDGETS ? quality : 'high';
    this._activeDrops = QUALITY_BUDGETS[this._quality].drops;
    this._activeRings = QUALITY_BUDGETS[this._quality].rings;
    this._activeCrowns = QUALITY_BUDGETS[this._quality].crowns;

    this._dummy = new THREE.Object3D();
    this._dropQuat = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.06, 0, -0.18));
    this._zeroMatrix = new THREE.Matrix4().makeScale(0, 0, 0);

    // 1. Конусные стеклянные капли-штрихи
    const dropTex = createDropTexture();
    const dropGeo = new THREE.CylinderGeometry(0.008, 0.026, 1.05, 5, 1, true);
    this.dropMat = new THREE.MeshBasicMaterial({
      map: dropTex,
      color: 0xdff5ff,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
      side: THREE.DoubleSide
    });
    this.dropMesh = new THREE.InstancedMesh(dropGeo, this.dropMat, this.maxDrops);
    this.dropMesh.frustumCulled = false;

    // 2. Двойные расширяющиеся кольца ряби
    const ringTex = createRippleRingTexture();
    const ringGeo = new THREE.PlaneGeometry(0.58, 0.58);
    ringGeo.rotateX(-Math.PI / 2);
    this.ringMat = new THREE.MeshBasicMaterial({
      map: ringTex,
      color: 0xe6f8ff,
      transparent: true,
      opacity: 0.80,
      depthWrite: false
    });
    this.ringMesh = new THREE.InstancedMesh(ringGeo, this.ringMat, this.maxRings);
    this.ringMesh.frustumCulled = false;

    // 3. 3-капельные короны отскока
    const crownGeo = new THREE.OctahedronGeometry(0.036, 0);
    this.crownMat = new THREE.MeshBasicMaterial({
      color: 0xf2fbff,
      transparent: true,
      opacity: 0.88,
      depthWrite: false
    });
    this.crownMesh = new THREE.InstancedMesh(crownGeo, this.crownMat, this.maxCrowns * 3);
    this.crownMesh.frustumCulled = false;

    this.root.add(this.dropMesh, this.ringMesh, this.crownMesh);

    // Инициализируем пулы без аллокаций в игровом цикле
    this._drops = [];
    for (let i = 0; i < this.maxDrops; i++) {
      this._drops.push({
        ox: (Math.random() * 2 - 1) * this.radius,
        oy: Math.random() * this.height,
        oz: (Math.random() * 2 - 1) * this.radius,
        speed: 19 + Math.random() * 7.5,
        scale: 0.72 + Math.random() * 0.56
      });
    }

    this._rings = [];
    for (let i = 0; i < this.maxRings; i++) {
      this._rings.push({
        x: 0,
        y: 0.04,
        z: 0,
        age: Math.random() * 0.38,
        maxAge: 0.34 + Math.random() * 0.14,
        rotY: Math.random() * Math.PI * 2,
        active: false
      });
    }
    this._ringCursor = 0;

    this._crowns = [];
    for (let i = 0; i < this.maxCrowns; i++) {
      this._crowns.push({
        x: 0,
        y: 0.04,
        z: 0,
        age: 1,
        maxAge: 0.24,
        baseAng: Math.random() * Math.PI * 2,
        active: false
      });
    }
    this._crownCursor = 0;
  }

  setQuality(quality) {
    const q = quality in QUALITY_BUDGETS ? quality : 'high';
    this._quality = q;
    this._activeDrops = QUALITY_BUDGETS[q].drops;
    this._activeRings = QUALITY_BUDGETS[q].rings;
    this._activeCrowns = QUALITY_BUDGETS[q].crowns;
    this.dropMesh.count = this._activeDrops;
    this.ringMesh.count = this._activeRings;
    this.crownMesh.count = this._activeCrowns * 3;
  }

  _surfaceY(x, z) {
    const dx = x - LAKE_ZONE.x;
    const dz = z - LAKE_ZONE.z;
    if (dx * dx + dz * dz <= (LAKE_ZONE.waterRadius + 0.4) * (LAKE_ZONE.waterRadius + 0.4)) {
      return 0.07;
    }
    return 0.04;
  }

  _spawnImpact(x, z) {
    const sy = this._surfaceY(x, z);
    if (this._activeRings > 0) {
      const r = this._rings[this._ringCursor % this._activeRings];
      this._ringCursor = (this._ringCursor + 1) % this._activeRings;
      r.x = x;
      r.y = sy;
      r.z = z;
      r.age = 0;
      r.maxAge = 0.32 + Math.random() * 0.14;
      r.rotY = Math.random() * Math.PI * 2;
      r.active = true;
    }
    if (this._activeCrowns > 0 && Math.random() < 0.72) {
      const c = this._crowns[this._crownCursor % this._activeCrowns];
      this._crownCursor = (this._crownCursor + 1) % this._activeCrowns;
      c.x = x;
      c.y = sy;
      c.z = z;
      c.age = 0;
      c.maxAge = 0.21 + Math.random() * 0.06;
      c.baseAng = Math.random() * Math.PI * 2;
      c.active = true;
    }
  }

  update(dt, playerPos, intensity = 0, quality = null) {
    if (quality && quality !== this._quality) {
      this.setQuality(quality);
    }
    const clamped = Math.max(0, Math.min(1, intensity));
    if (clamped <= 0.01 || this._activeDrops <= 0) {
      this.root.visible = false;
      return;
    }
    this.root.visible = true;

    const safeDt = Math.min(0.05, Math.max(0, dt));
    const px = playerPos?.x || 0;
    const pz = playerPos?.z || 0;
    const rad = this.radius;
    const diam = rad * 2;

    this.dropMat.opacity = 0.78 * clamped;
    this.ringMat.opacity = 0.80 * clamped;
    this.crownMat.opacity = 0.88 * clamped;

    const visibleDrops = Math.max(1, Math.floor(this._activeDrops * (0.25 + 0.75 * clamped)));
    this.dropMesh.count = visibleDrops;

    // 1. Обновляем падающие капли
    for (let i = 0; i < visibleDrops; i++) {
      const d = this._drops[i];
      d.oy -= d.speed * safeDt;
      d.ox += this.windX * safeDt;
      d.oz += this.windZ * safeDt;

      // Бесшовный wrap в цилиндре вокруг игрока
      if (d.ox > rad) d.ox -= diam;
      else if (d.ox < -rad) d.ox += diam;
      if (d.oz > rad) d.oz -= diam;
      else if (d.oz < -rad) d.oz += diam;

      if (d.oy <= 0.12) {
        const wx = px + d.ox;
        const wz = pz + d.oz;
        if (d.ox * d.ox + d.oz * d.oz < (rad * 0.75) * (rad * 0.75)) {
          this._spawnImpact(wx, wz);
        }
        d.oy = this.height * (0.82 + Math.random() * 0.25);
        d.ox = (Math.random() * 2 - 1) * rad;
        d.oz = (Math.random() * 2 - 1) * rad;
      }

      this._dummy.position.set(px + d.ox, d.oy, pz + d.oz);
      this._dummy.quaternion.copy(this._dropQuat);
      this._dummy.scale.set(d.scale, d.scale * (0.95 + clamped * 0.25), d.scale);
      this._dummy.updateMatrix();
      this.dropMesh.setMatrixAt(i, this._dummy.matrix);
    }
    this.dropMesh.instanceMatrix.needsUpdate = true;

    // 2. Обновляем расширяющиеся двойные кольца ряби
    for (let i = 0; i < this._activeRings; i++) {
      const r = this._rings[i];
      if (!r.active) {
        this.ringMesh.setMatrixAt(i, this._zeroMatrix);
        continue;
      }
      r.age += safeDt;
      if (r.age >= r.maxAge) {
        r.active = false;
        this.ringMesh.setMatrixAt(i, this._zeroMatrix);
        continue;
      }
      const t = r.age / r.maxAge;
      const sc = 0.24 + t * 1.25;
      // Плавное исчезновение масштабом в последние 20% жизни
      const fade = t > 0.8 ? (1 - (t - 0.8) / 0.2) : 1.0;
      this._dummy.position.set(r.x, r.y, r.z);
      this._dummy.rotation.set(0, r.rotY, 0);
      this._dummy.scale.set(sc * fade, 1, sc * fade);
      this._dummy.updateMatrix();
      this.ringMesh.setMatrixAt(i, this._dummy.matrix);
    }
    this.ringMesh.instanceMatrix.needsUpdate = true;

    // 3. Обновляем 3-капельные короны отскока
    for (let i = 0; i < this._activeCrowns; i++) {
      const c = this._crowns[i];
      if (!c.active) {
        this.crownMesh.setMatrixAt(i * 3, this._zeroMatrix);
        this.crownMesh.setMatrixAt(i * 3 + 1, this._zeroMatrix);
        this.crownMesh.setMatrixAt(i * 3 + 2, this._zeroMatrix);
        continue;
      }
      c.age += safeDt;
      if (c.age >= c.maxAge) {
        c.active = false;
        this.crownMesh.setMatrixAt(i * 3, this._zeroMatrix);
        this.crownMesh.setMatrixAt(i * 3 + 1, this._zeroMatrix);
        this.crownMesh.setMatrixAt(i * 3 + 2, this._zeroMatrix);
        continue;
      }
      const t = c.age / c.maxAge;
      const arcY = Math.sin(t * Math.PI) * 0.23;
      const spread = 0.05 + t * 0.17;
      const sc = Math.max(0.01, (1 - t * 0.72) * 1.05);
      for (let k = 0; k < 3; k++) {
        const ang = c.baseAng + (k * Math.PI * 2) / 3;
        this._dummy.position.set(
          c.x + Math.cos(ang) * spread,
          c.y + 0.03 + arcY,
          c.z + Math.sin(ang) * spread
        );
        this._dummy.rotation.set(0, ang, 0);
        this._dummy.scale.set(sc, sc * 1.4, sc);
        this._dummy.updateMatrix();
        this.crownMesh.setMatrixAt(i * 3 + k, this._dummy.matrix);
      }
    }
    this.crownMesh.instanceMatrix.needsUpdate = true;
  }
}

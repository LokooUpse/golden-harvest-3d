// Лёгкая 3D-система праздничных фейерверков для финала «Золотой триумф» (v3.4.0):
// Ровно 2 InstancedMesh (2 Draw Calls):
// 1) Взлетающие кометы-ракеты с золотым шлейфом
// 2) 3D-сферы и золотые «ивы» искр (золото, алый, небесный, изумрудный)
// Нулевые аллокации в кадре, работает одинаково в WebGPU, WebGL2 и Legacy WebGL.

import * as THREE from 'three';

const PALETTES = [
  [0xffcc3a, 0xfff4ae], // Золотой триумф
  [0xff5c4c, 0xffe080], // Алый + золото
  [0x48d4ff, 0xebfafc], // Небесная ива
  [0x74ee7c, 0xfff498]  // Изумруд + золото
];

const BUDGETS = {
  high:   { rockets: 12, sparks: 420 },
  medium: { rockets: 8,  sparks: 260 },
  low:    { rockets: 5,  sparks: 140 },
  off:    { rockets: 0,  sparks: 0 }
};

export class FireworksSystem {
  constructor(scene, quality = 'high') {
    this.scene = scene;
    this.root = new THREE.Group();
    this.root.visible = false;
    this.scene.add(this.root);

    this.maxRockets = BUDGETS.high.rockets;
    this.maxSparks = BUDGETS.high.sparks;
    this._quality = quality in BUDGETS ? quality : 'high';
    this._activeRockets = BUDGETS[this._quality].rockets;
    this._activeSparks = BUDGETS[this._quality].sparks;

    this._dummy = new THREE.Object3D();
    this._zeroMatrix = new THREE.Matrix4().makeScale(0, 0, 0);
    this._tmpColor = new THREE.Color();

    // 1. Ракеты-кометы
    const rocketGeo = new THREE.ConeGeometry(0.14, 1.35, 6);
    rocketGeo.rotateX(Math.PI); // остриём вниз как шлейф
    const rocketMat = new THREE.MeshBasicMaterial({
      color: 0xffdf7a,
      transparent: true,
      opacity: 0.94,
      depthWrite: false
    });
    this.rocketMesh = new THREE.InstancedMesh(rocketGeo, rocketMat, this.maxRockets);
    this.rocketMesh.frustumCulled = false;
    this.root.add(this.rocketMesh);

    // 2. Искры 3D-взрывов
    const sparkGeo = new THREE.OctahedronGeometry(0.15, 0);
    const sparkMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.96,
      depthWrite: false
    });
    this.sparkMesh = new THREE.InstancedMesh(sparkGeo, sparkMat, this.maxSparks);
    this.sparkMesh.frustumCulled = false;
    this.root.add(this.sparkMesh);

    this._rockets = Array.from({ length: this.maxRockets }, () => ({
      active: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, age: 0, fuse: 1.0, paletteIdx: 0
    }));
    this._sparks = Array.from({ length: this.maxSparks }, () => ({
      active: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, age: 0, maxAge: 1.4, size: 1.0
    }));
    this._sparkCursor = 0;

    // Состояние праздничного шоу
    this._showTimeLeft = 0;
    this._nextSalvoIn = 0;
    this._center = new THREE.Vector3(0, 0, -22);

    this._clearAllInstances();
  }

  _clearAllInstances() {
    for (let i = 0; i < this.maxRockets; i++) this.rocketMesh.setMatrixAt(i, this._zeroMatrix);
    for (let i = 0; i < this.maxSparks; i++) {
      this.sparkMesh.setMatrixAt(i, this._zeroMatrix);
      this.sparkMesh.setColorAt(i, this._tmpColor.setHex(0xffcc3a));
    }
    this.rocketMesh.instanceMatrix.needsUpdate = true;
    this.sparkMesh.instanceMatrix.needsUpdate = true;
    if (this.sparkMesh.instanceColor) this.sparkMesh.instanceColor.needsUpdate = true;
  }

  setQuality(quality = 'high') {
    const q = quality in BUDGETS ? quality : 'high';
    this._quality = q;
    this._activeRockets = BUDGETS[q].rockets;
    this._activeSparks = BUDGETS[q].sparks;
    if (this._activeSparks <= 0) {
      this.root.visible = false;
    }
  }

  startCelebration(centerPos = { x: 0, y: 0, z: -22 }, durationSec = 9.5) {
    this._center.set(centerPos.x || 0, centerPos.y || 0, centerPos.z || -22);
    this._showTimeLeft = Math.max(2.0, durationSec);
    this._nextSalvoIn = 0.05;
    this.root.visible = this._activeSparks > 0;
  }

  isActive() {
    return this._showTimeLeft > 0 || this.root.visible;
  }

  launchRocket(originX, originZ, paletteIdx = -1) {
    if (this._activeRockets <= 0) return false;
    let slot = null;
    for (let i = 0; i < this._activeRockets; i++) {
      if (!this._rockets[i].active) {
        slot = this._rockets[i];
        break;
      }
    }
    if (!slot) return false;
    slot.active = true;
    slot.x = originX;
    slot.y = 2.2;
    slot.z = originZ;
    slot.vx = (Math.random() - 0.5) * 4.5;
    slot.vy = 16.5 + Math.random() * 5.0;
    slot.vz = (Math.random() - 0.5) * 4.5;
    slot.age = 0;
    slot.fuse = 0.85 + Math.random() * 0.40;
    slot.paletteIdx = paletteIdx >= 0 ? (paletteIdx % PALETTES.length) : Math.floor(Math.random() * PALETTES.length);
    this.root.visible = true;
    return true;
  }

  _burst(x, y, z, paletteIdx) {
    if (this._activeSparks <= 0) return;
    const count = Math.min(54, Math.max(20, Math.floor(this._activeSparks / 7)));
    const pal = PALETTES[paletteIdx % PALETTES.length];
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));
    let colorDirty = false;

    for (let i = 0; i < count; i++) {
      const idx = this._sparkCursor % this._activeSparks;
      this._sparkCursor = (this._sparkCursor + 1) % this._activeSparks;
      const sp = this._sparks[idx];
      const y3 = 1 - (i / Math.max(1, count - 1)) * 2;
      const radXZ = Math.sqrt(Math.max(0, 1 - y3 * y3));
      const th = goldenAngle * i + (Math.random() - 0.5) * 0.2;
      const spd = 7.2 + Math.random() * 4.6;
      sp.active = true;
      sp.x = x;
      sp.y = y;
      sp.z = z;
      sp.vx = Math.cos(th) * radXZ * spd;
      sp.vy = y3 * spd;
      sp.vz = Math.sin(th) * radXZ * spd;
      sp.age = 0;
      sp.maxAge = 1.15 + Math.random() * 0.55;
      sp.size = 0.85 + Math.random() * 0.55;
      this.sparkMesh.setColorAt(idx, this._tmpColor.setHex(i % 4 === 0 ? pal[1] : pal[0]));
      colorDirty = true;
    }
    if (colorDirty && this.sparkMesh.instanceColor) {
      this.sparkMesh.instanceColor.needsUpdate = true;
    }
  }

  update(dt, quality = null) {
    if (quality && quality !== this._quality) this.setQuality(quality);
    if (this._activeSparks <= 0) {
      this.root.visible = false;
      return;
    }

    const safeDt = Math.min(0.05, Math.max(0, dt));
    if (this._showTimeLeft > 0) {
      this._showTimeLeft -= safeDt;
      this._nextSalvoIn -= safeDt;
      if (this._nextSalvoIn <= 0) {
        this._nextSalvoIn = 0.55 + Math.random() * 0.50;
        const ang = Math.random() * Math.PI * 2;
        const rad = 5.0 + Math.random() * 11.0;
        this.launchRocket(this._center.x + Math.cos(ang) * rad, this._center.z + Math.sin(ang) * rad);
      }
    }

    if (!this.root.visible) return;

    let anyAlive = this._showTimeLeft > 0;

    // 1. Обновляем ракеты
    for (let i = 0; i < this.maxRockets; i++) {
      const r = this._rockets[i];
      if (!r.active || i >= this._activeRockets) {
        this.rocketMesh.setMatrixAt(i, this._zeroMatrix);
        continue;
      }
      r.age += safeDt;
      r.x += r.vx * safeDt;
      r.y += r.vy * safeDt;
      r.z += r.vz * safeDt;
      r.vy -= 4.2 * safeDt;
      if (r.age >= r.fuse) {
        r.active = false;
        this._burst(r.x, r.y, r.z, r.paletteIdx);
        this.rocketMesh.setMatrixAt(i, this._zeroMatrix);
        continue;
      }
      anyAlive = true;
      this._dummy.position.set(r.x, r.y, r.z);
      this._dummy.rotation.set(0, 0, -r.vx * 0.03);
      this._dummy.scale.set(1, 1.25, 1);
      this._dummy.updateMatrix();
      this.rocketMesh.setMatrixAt(i, this._dummy.matrix);
    }
    this.rocketMesh.instanceMatrix.needsUpdate = true;

    // 2. Обновляем 3D-искры с ивовым падением
    const drag = Math.exp(-1.9 * safeDt);
    for (let i = 0; i < this.maxSparks; i++) {
      const s = this._sparks[i];
      if (!s.active || i >= this._activeSparks) {
        this.sparkMesh.setMatrixAt(i, this._zeroMatrix);
        continue;
      }
      s.age += safeDt;
      if (s.age >= s.maxAge) {
        s.active = false;
        this.sparkMesh.setMatrixAt(i, this._zeroMatrix);
        continue;
      }
      anyAlive = true;
      s.vx *= drag;
      s.vy = s.vy * drag - 5.2 * safeDt;
      s.vz *= drag;
      s.x += s.vx * safeDt;
      s.y += s.vy * safeDt;
      s.z += s.vz * safeDt;

      const t = s.age / s.maxAge;
      const flicker = t > 0.55 ? (0.65 + 0.35 * Math.sin(s.age * 38 + i)) : 1.0;
      const sc = Math.max(0.01, (1.0 - t * 0.85) * s.size * flicker);
      this._dummy.position.set(s.x, s.y, s.z);
      this._dummy.rotation.set(s.age * 4, s.age * 3, 0);
      this._dummy.scale.set(sc, sc * 1.9, sc);
      this._dummy.updateMatrix();
      this.sparkMesh.setMatrixAt(i, this._dummy.matrix);
    }
    this.sparkMesh.instanceMatrix.needsUpdate = true;

    if (!anyAlive) {
      this.root.visible = false;
    }
  }
}

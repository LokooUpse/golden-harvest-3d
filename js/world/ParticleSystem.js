// Пулированная мультяшная система VFX-частиц v1.4.0 (0 аллокаций в игровом цикле):
// 1. Срезанные золотые колосья (chaff)
// 2. Мультяшные 4-лучевые золотые звёздочки-искры (взрывы + парящие частицы вокруг золотой пшеницы и сундуков)
// 3. Пар из пекарни + пыль из-под колёс + дымок выхлопа техники
// 4. Физические перелёты снопов пшеницы в печь и золотых монет к игроку (arc transfers)
// 5. Порхающие над полем мультяшные бабочки
// 6. Следы-колеи на земле от трактора и комбайна (постепенно затухают)
// 7. Стая мультяшных птиц высоко в небе + солнечный ветряной пух над полем

import * as THREE from 'three';
import { createCartoonMaterial, createSoftParticleMaterial } from '../render/TSLShaders.js';

const MAX_CHAFF = 260;
const MAX_STARS = 160;
const MAX_PUFFS = 96;
const MAX_TRANSFERS = 48;
const MAX_BUTTERFLIES = 18;
const MAX_TRACKS = 140;
const MAX_BIRDS = 10;
const MAX_FLUFF = 44;

const _dummy = new THREE.Object3D();
const _col = new THREE.Color();

function createStarGeometry() {
  const s = new THREE.Shape();
  const outer = 0.16;
  const inner = 0.055;
  for (let i = 0; i < 8; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = (i / 8) * Math.PI * 2;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) s.moveTo(x, y);
    else s.lineTo(x, y);
  }
  s.closePath();
  return new THREE.ShapeGeometry(s);
}

function createButterflyGeometry() {
  const geo = new THREE.BufferGeometry();
  const positions = [
    0, 0, 0.06,  -0.18, 0.06, 0.12,  -0.15, 0.02, -0.10,
    0, 0, 0.06,   0.15, 0.02, -0.10,  0.18, 0.06, 0.12
  ];
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.computeVertexNormals();
  return geo;
}

function createBirdGeometry() {
  const geo = new THREE.BufferGeometry();
  const positions = [
    // Левое крыло
    0, 0, 0.25,   -0.95, 0.22, -0.10,   0, 0, -0.35,
    // Правое крыло
    0, 0, 0.25,    0, 0, -0.35,          0.95, 0.22, -0.10
  ];
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.computeVertexNormals();
  return geo;
}

export class ParticleSystem {
  constructor(scene, rendererCtx, textures) {
    this.scene = scene;
    this.quality = 'high';

    const chaffGeo = new THREE.CylinderGeometry(0.05, 0.025, 0.46, 5);
    const chaffMat = createCartoonMaterial(rendererCtx, textures, {
      color: 0xffd23f,
      rimColor: 0xfff8cc,
      rimStrength: 0.35
    });
    this.chaffMesh = new THREE.InstancedMesh(chaffGeo, chaffMat, MAX_CHAFF);
    this.chaffMesh.frustumCulled = false;
    this.scene.add(this.chaffMesh);

    this.chaff = Array.from({ length: MAX_CHAFF }, () => ({
      active: false, x: 0, y: -10, z: 0,
      vx: 0, vy: 0, vz: 0, rx: 0, ry: 0, rz: 0, vrx: 0, vry: 0,
      life: 0, maxLife: 0.72
    }));
    this._chaffCursor = 0;

    // 2. Звёздочки-искры
    const starGeo = createStarGeometry();
    const starMat = new THREE.MeshBasicMaterial({ color: 0xffe866, side: THREE.DoubleSide });
    this.starMesh = new THREE.InstancedMesh(starGeo, starMat, MAX_STARS);
    this.starMesh.frustumCulled = false;
    this.scene.add(this.starMesh);

    this.stars = Array.from({ length: MAX_STARS }, () => ({
      active: false, x: 0, y: -10, z: 0,
      vx: 0, vy: 0, vz: 0, spin: 0, spinSpeed: 7,
      gravity: 4.5, swayPhase: 0, isAmbient: false,
      life: 0, maxLife: 0.85, scale: 1
    }));
    this._starCursor = 0;

    // 3. Облачка пара, пыли и выхлопа
    const puffGeo = new THREE.PlaneGeometry(1.15, 1.15);
    const puffMat = createSoftParticleMaterial(rendererCtx, 0xffffff, 0.80);
    this.puffMesh = new THREE.InstancedMesh(puffGeo, puffMat, MAX_PUFFS);
    this.puffMesh.frustumCulled = false;
    this.scene.add(this.puffMesh);

    this.puffs = Array.from({ length: MAX_PUFFS }, () => ({
      active: false, x: 0, y: -10, z: 0,
      vx: 0, vy: 0, vz: 0, life: 0, maxLife: 1.5, scale: 0.65
    }));
    this._puffCursor = 0;

    // 4. Физические перелёты снопов и золотых монет в хабе
    const sheafGeo = new THREE.CylinderGeometry(0.14, 0.14, 0.45, 7);
    const sheafMat = createCartoonMaterial(rendererCtx, textures, {
      color: 0xffd23f,
      emissive: 0xffb703,
      emissiveIntensity: 0.35
    });
    this.transferMesh = new THREE.InstancedMesh(sheafGeo, sheafMat, MAX_TRANSFERS);
    this.transferMesh.frustumCulled = false;
    this.scene.add(this.transferMesh);

    this.transfers = Array.from({ length: MAX_TRANSFERS }, () => ({
      active: false,
      sx: 0, sy: 0, sz: 0,
      ex: 0, ey: 0, ez: 0,
      arcH: 2.2,
      life: 0, maxLife: 0.6,
      delay: 0,
      isCoin: false
    }));
    this._transferCursor = 0;

    // 5. Порхающие мультяшные бабочки над полем
    const bfGeo = createButterflyGeometry();
    const bfMat = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide });
    this.butterflyMesh = new THREE.InstancedMesh(bfGeo, bfMat, MAX_BUTTERFLIES);
    this.butterflyMesh.frustumCulled = false;
    this.scene.add(this.butterflyMesh);

    const bfPalette = [0xffe066, 0xff9e64, 0x72efdd, 0xffb3c6, 0xfff8dc];
    this.butterflies = Array.from({ length: MAX_BUTTERFLIES }, (_, idx) => {
      const a = (idx / MAX_BUTTERFLIES) * Math.PI * 2;
      const r = 18 + (idx % 5) * 11;
      _col.setHex(bfPalette[idx % bfPalette.length]);
      this.butterflyMesh.setColorAt(idx, _col);
      return {
        cx: Math.cos(a) * r,
        cz: Math.sin(a) * r,
        phase: idx * 1.7,
        radius: 3.5 + (idx % 4) * 1.6,
        speed: 0.65 + (idx % 3) * 0.25,
        baseY: 1.7 + (idx % 3) * 0.45
      };
    });
    if (this.butterflyMesh.instanceColor) this.butterflyMesh.instanceColor.needsUpdate = true;

    // 6. Следы-колеи от трактора и комбайна на земле
    const trackGeo = new THREE.PlaneGeometry(0.42, 0.92);
    trackGeo.rotateX(-Math.PI / 2);
    const trackMat = new THREE.MeshBasicMaterial({
      color: 0x4f351e,
      transparent: true,
      opacity: 0.52,
      depthWrite: false
    });
    this.trackMesh = new THREE.InstancedMesh(trackGeo, trackMat, MAX_TRACKS);
    this.trackMesh.frustumCulled = false;
    this.scene.add(this.trackMesh);

    this.tracks = Array.from({ length: MAX_TRACKS }, () => ({
      active: false, x: 0, z: 0, yaw: 0, life: 0, maxLife: 24.0, width: 1.0
    }));
    this._trackCursor = 0;

    // 7. Стая мультяшных птиц высоко в небе
    const birdGeo = createBirdGeometry();
    const birdMat = new THREE.MeshBasicMaterial({ color: 0x2a2420, side: THREE.DoubleSide });
    this.birdMesh = new THREE.InstancedMesh(birdGeo, birdMat, MAX_BIRDS);
    this.birdMesh.frustumCulled = false;
    this.scene.add(this.birdMesh);

    this.birds = Array.from({ length: MAX_BIRDS }, (_, idx) => ({
      orbitR: 28 + (idx % 4) * 14,
      speed: 0.14 + (idx % 3) * 0.04,
      phase: (idx / MAX_BIRDS) * Math.PI * 2,
      baseY: 25 + (idx % 4) * 3.8,
      flapSpeed: 6.5 + (idx % 3) * 1.4,
      scale: 0.85 + (idx % 3) * 0.22
    }));

    // 8. Солнечный ветряной пух / пыльца над пшеницей
    const fluffGeo = new THREE.PlaneGeometry(0.18, 0.18);
    const fluffMat = createSoftParticleMaterial(rendererCtx, 0xfff9e2, 0.72);
    this.fluffMesh = new THREE.InstancedMesh(fluffGeo, fluffMat, MAX_FLUFF);
    this.fluffMesh.frustumCulled = false;
    this.scene.add(this.fluffMesh);

    this.fluff = Array.from({ length: MAX_FLUFF }, (_, idx) => ({
      ox: (Math.random() - 0.5) * 44,
      oy: 0.8 + Math.random() * 4.5,
      oz: (Math.random() - 0.5) * 44,
      speed: 1.4 + Math.random() * 1.6,
      phase: idx * 0.91,
      scale: 0.65 + Math.random() * 0.7
    }));

    _dummy.position.set(0, -100, 0);
    _dummy.scale.set(0, 0, 0);
    _dummy.updateMatrix();
    for (let i = 0; i < MAX_CHAFF; i++) this.chaffMesh.setMatrixAt(i, _dummy.matrix);
    for (let i = 0; i < MAX_STARS; i++) {
      this.starMesh.setMatrixAt(i, _dummy.matrix);
      _col.setHex(0xffe866);
      this.starMesh.setColorAt(i, _col);
    }
    for (let i = 0; i < MAX_PUFFS; i++) {
      this.puffMesh.setMatrixAt(i, _dummy.matrix);
      _col.setHex(0xfffaf0);
      this.puffMesh.setColorAt(i, _col);
    }
    for (let i = 0; i < MAX_TRANSFERS; i++) {
      this.transferMesh.setMatrixAt(i, _dummy.matrix);
      _col.setHex(0xffd23f);
      this.transferMesh.setColorAt(i, _col);
    }
    for (let i = 0; i < MAX_TRACKS; i++) this.trackMesh.setMatrixAt(i, _dummy.matrix);

    this.chaffMesh.instanceMatrix.needsUpdate = true;
    this.starMesh.instanceMatrix.needsUpdate = true;
    if (this.starMesh.instanceColor) this.starMesh.instanceColor.needsUpdate = true;
    this.puffMesh.instanceMatrix.needsUpdate = true;
    if (this.puffMesh.instanceColor) this.puffMesh.instanceColor.needsUpdate = true;
    this.transferMesh.instanceMatrix.needsUpdate = true;
    if (this.transferMesh.instanceColor) this.transferMesh.instanceColor.needsUpdate = true;
    this.trackMesh.instanceMatrix.needsUpdate = true;
  }

  setQuality(q) {
    this.quality = q;
    const vis = q !== 'off';
    this.chaffMesh.visible = vis;
    this.starMesh.visible = vis;
    this.puffMesh.visible = vis;
    this.transferMesh.visible = vis;
    this.trackMesh.visible = vis;
    this.butterflyMesh.visible = q === 'high' || q === 'medium';
    this.birdMesh.visible = vis;
    this.fluffMesh.visible = q === 'high' || q === 'medium';
  }

  /**
   * Оставляет пару следов-колей позади трактора или комбайна.
   */
  spawnTireTrack(x, z, yaw, halfAxle = 0.82, widthScale = 1.0) {
    if (this.quality === 'off') return;
    const rightX = Math.cos(yaw);
    const rightZ = -Math.sin(yaw);
    for (const side of [-1, 1]) {
      const idx = this._trackCursor;
      this._trackCursor = (this._trackCursor + 1) % MAX_TRACKS;
      const tr = this.tracks[idx];
      tr.active = true;
      tr.x = x + rightX * halfAxle * side;
      tr.z = z + rightZ * halfAxle * side;
      tr.yaw = yaw;
      tr.life = 0;
      tr.maxLife = 24.0;
      tr.width = widthScale;

      _dummy.position.set(tr.x, 0.035, tr.z);
      _dummy.rotation.set(0, tr.yaw, 0);
      _dummy.scale.set(tr.width, 1, 1);
      _dummy.updateMatrix();
      this.trackMesh.setMatrixAt(idx, _dummy.matrix);
    }
    this.trackMesh.instanceMatrix.needsUpdate = true;
  }

  spawnWheatBurst(x, z, count = 12) {
    if (this.quality === 'off') return;
    const mult = this.quality === 'low' ? 0.4 : this.quality === 'medium' ? 0.7 : 1.0;
    const n = Math.max(2, Math.min(32, Math.round(count * mult)));

    for (let k = 0; k < n; k++) {
      const p = this.chaff[this._chaffCursor];
      this._chaffCursor = (this._chaffCursor + 1) % MAX_CHAFF;
      const angle = Math.random() * Math.PI * 2;
      const spd = 2.0 + Math.random() * 3.8;
      p.active = true;
      p.x = x + (Math.random() - 0.5) * 1.25;
      p.y = 0.55 + Math.random() * 0.65;
      p.z = z + (Math.random() - 0.5) * 1.25;
      p.vx = Math.cos(angle) * spd;
      p.vy = 3.2 + Math.random() * 3.4;
      p.vz = Math.sin(angle) * spd;
      p.rx = Math.random() * 3;
      p.ry = Math.random() * 3;
      p.rz = Math.random() * 3;
      p.vrx = (Math.random() - 0.5) * 14;
      p.vry = (Math.random() - 0.5) * 14;
      p.life = 0;
      p.maxLife = 0.52 + Math.random() * 0.36;
    }
  }

  spawnStarBurst(x, y, z, count = 12) {
    if (this.quality === 'off') return;
    const n = Math.min(20, count);
    for (let k = 0; k < n; k++) {
      const idx = this._starCursor;
      this._starCursor = (this._starCursor + 1) % MAX_STARS;
      const p = this.stars[idx];
      const a = Math.random() * Math.PI * 2;
      const spd = 1.4 + Math.random() * 2.8;
      p.active = true;
      p.isAmbient = false;
      p.gravity = 4.5;
      p.spinSpeed = 7;
      p.x = x + (Math.random() - 0.5) * 0.6;
      p.y = y + Math.random() * 0.4;
      p.z = z + (Math.random() - 0.5) * 0.6;
      p.vx = Math.cos(a) * spd;
      p.vy = 2.6 + Math.random() * 2.6;
      p.vz = Math.sin(a) * spd;
      p.spin = Math.random() * 6;
      p.life = 0;
      p.maxLife = 0.65 + Math.random() * 0.35;
      p.scale = 0.8 + Math.random() * 0.7;
      _col.setHex(0xffe866);
      this.starMesh.setColorAt(idx, _col);
    }
    if (this.starMesh.instanceColor) this.starMesh.instanceColor.needsUpdate = true;
  }

  spawnAmbientGoldenSparkle(x, z, spread = 0.85, scaleBoost = 1.0) {
    if (this.quality === 'off') return;
    const idx = this._starCursor;
    this._starCursor = (this._starCursor + 1) % MAX_STARS;
    const p = this.stars[idx];
    p.active = true;
    p.isAmbient = true;
    p.gravity = 0;
    p.spinSpeed = 2.2 + Math.random() * 2.0;
    p.swayPhase = Math.random() * Math.PI * 2;
    p.x = x + (Math.random() - 0.5) * spread * 2;
    p.y = 0.55 + Math.random() * 1.15;
    p.z = z + (Math.random() - 0.5) * spread * 2;
    p.vx = (Math.random() - 0.5) * 0.35;
    p.vy = 0.75 + Math.random() * 0.85;
    p.vz = (Math.random() - 0.5) * 0.35;
    p.spin = Math.random() * Math.PI;
    p.life = 0;
    p.maxLife = 1.25 + Math.random() * 0.9;
    p.scale = (0.65 + Math.random() * 0.65) * scaleBoost;

    _col.setHex(Math.random() < 0.35 ? 0xfff9c4 : 0xffd43b);
    this.starMesh.setColorAt(idx, _col);
    if (this.starMesh.instanceColor) this.starMesh.instanceColor.needsUpdate = true;
  }

  _spawnColoredPuff(x, y, z, vx, vy, vz, scale, maxLife, hexColor) {
    if (this.quality === 'off') return;
    const idx = this._puffCursor;
    this._puffCursor = (this._puffCursor + 1) % MAX_PUFFS;
    const p = this.puffs[idx];
    p.active = true;
    p.x = x; p.y = y; p.z = z;
    p.vx = vx; p.vy = vy; p.vz = vz;
    p.life = 0;
    p.maxLife = maxLife;
    p.scale = scale;
    _col.setHex(hexColor);
    this.puffMesh.setColorAt(idx, _col);
    if (this.puffMesh.instanceColor) this.puffMesh.instanceColor.needsUpdate = true;
  }

  spawnSteamPuff(x, y, z) {
    this._spawnColoredPuff(
      x + (Math.random() - 0.5) * 0.35, y, z + (Math.random() - 0.5) * 0.35,
      0.45 + Math.random() * 0.35, 1.3 + Math.random() * 0.5, (Math.random() - 0.5) * 0.35,
      0.68, 1.7 + Math.random() * 0.5, 0xfffaf0
    );
  }

  /**
   * Сочный взрыв разлетающегося песка и песчаной пыли при разрушении песочного замка (v3.7.0).
   */
  spawnSandBurst(x, y, z, count = 28) {
    if (this.quality === 'off') return;
    const mult = this.quality === 'low' ? 0.5 : this.quality === 'medium' ? 0.78 : 1.0;
    const nGrains = Math.max(8, Math.min(36, Math.round(count * mult)));
    const sandColors = [0xf5d88e, 0xe8c16c, 0xd4a44c, 0xc28f3a];

    // Летящие песчаные комья и брызги (высокая гравитация для дуги осыпания песка)
    for (let k = 0; k < nGrains; k++) {
      const idx = this._starCursor;
      this._starCursor = (this._starCursor + 1) % MAX_STARS;
      const p = this.stars[idx];
      const a = Math.random() * Math.PI * 2;
      const spd = 1.4 + Math.random() * 3.8;
      p.active = true;
      p.isAmbient = false;
      p.gravity = 9.2;
      p.spinSpeed = 10 + Math.random() * 8;
      p.x = x + (Math.random() - 0.5) * 0.95;
      p.y = y + 0.15 + Math.random() * 0.65;
      p.z = z + (Math.random() - 0.5) * 0.95;
      p.vx = Math.cos(a) * spd;
      p.vy = 2.4 + Math.random() * 3.6;
      p.vz = Math.sin(a) * spd;
      p.spin = Math.random() * 6;
      p.life = 0;
      p.maxLife = 0.55 + Math.random() * 0.42;
      p.scale = 0.55 + Math.random() * 0.95;
      _col.setHex(sandColors[k % sandColors.length]);
      this.starMesh.setColorAt(idx, _col);
    }
    if (this.starMesh.instanceColor) this.starMesh.instanceColor.needsUpdate = true;

    // Разлетающиеся куски-щепки песка из пула chaff
    const nChunks = Math.max(4, Math.min(18, Math.round(14 * mult)));
    for (let k = 0; k < nChunks; k++) {
      const c = this.chaff[this._chaffCursor];
      this._chaffCursor = (this._chaffCursor + 1) % MAX_CHAFF;
      const a = Math.random() * Math.PI * 2;
      const spd = 1.6 + Math.random() * 3.2;
      c.active = true;
      c.x = x + (Math.random() - 0.5) * 0.85;
      c.y = y + 0.18 + Math.random() * 0.55;
      c.z = z + (Math.random() - 0.5) * 0.85;
      c.vx = Math.cos(a) * spd;
      c.vy = 2.6 + Math.random() * 2.9;
      c.vz = Math.sin(a) * spd;
      c.rx = Math.random() * 3;
      c.ry = Math.random() * 3;
      c.rz = Math.random() * 3;
      c.vrx = (Math.random() - 0.5) * 16;
      c.vry = (Math.random() - 0.5) * 16;
      c.life = 0;
      c.maxLife = 0.48 + Math.random() * 0.34;
    }

    // Облака золотистой песчаной пыли, расходящиеся кольцом
    const nPuffs = Math.max(4, Math.round(12 * mult));
    for (let k = 0; k < nPuffs; k++) {
      const a = (k / nPuffs) * Math.PI * 2 + Math.random() * 0.35;
      const spd = 0.9 + Math.random() * 1.9;
      this._spawnColoredPuff(
        x + Math.cos(a) * 0.35,
        y + 0.22 + Math.random() * 0.28,
        z + Math.sin(a) * 0.35,
        Math.cos(a) * spd,
        0.85 + Math.random() * 1.25,
        Math.sin(a) * spd,
        0.28 + Math.random() * 0.22,
        0.65 + Math.random() * 0.42,
        sandColors[k % 3]
      );
    }
  }

  spawnSandRebuildPuff(x, y, z) {
    if (this.quality === 'off') return;
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      this._spawnColoredPuff(
        x + Math.cos(a) * 0.55,
        y + 0.25,
        z + Math.sin(a) * 0.55,
        Math.cos(a) * 0.65,
        0.95 + Math.random() * 0.5,
        Math.sin(a) * 0.65,
        0.24,
        0.55,
        0xf2d68a
      );
    }
  }

  spawnDustPuff(x, z) {
    this._spawnColoredPuff(
      x + (Math.random() - 0.5) * 0.9, 0.32, z + (Math.random() - 0.5) * 0.9,
      (Math.random() - 0.5) * 1.1, 0.65 + Math.random() * 0.45, (Math.random() - 0.5) * 1.1,
      0.55, 0.75 + Math.random() * 0.3, 0xd8b482
    );
  }

  spawnExhaustPuff(x, y, z) {
    this._spawnColoredPuff(
      x, y, z,
      (Math.random() - 0.5) * 0.5, 1.8 + Math.random() * 0.6, (Math.random() - 0.5) * 0.5,
      0.34, 0.85 + Math.random() * 0.35, 0x5c5b63
    );
  }

  spawnArcTransfer(kind, fromPos, toPos, count = 8) {
    if (this.quality === 'off') return;
    const n = Math.max(3, Math.min(14, count));
    const isCoin = kind === 'coin';
    for (let k = 0; k < n; k++) {
      const idx = this._transferCursor;
      this._transferCursor = (this._transferCursor + 1) % MAX_TRANSFERS;
      const tr = this.transfers[idx];
      tr.active = true;
      tr.sx = fromPos.x + (Math.random() - 0.5) * 0.5;
      tr.sy = fromPos.y + (Math.random() - 0.5) * 0.3;
      tr.sz = fromPos.z + (Math.random() - 0.5) * 0.5;
      tr.ex = toPos.x + (Math.random() - 0.5) * 0.4;
      tr.ey = toPos.y + (Math.random() - 0.5) * 0.25;
      tr.ez = toPos.z + (Math.random() - 0.5) * 0.4;
      tr.arcH = 1.6 + Math.random() * 1.1;
      tr.delay = k * 0.045;
      tr.life = 0;
      tr.maxLife = 0.52 + Math.random() * 0.16;
      tr.isCoin = isCoin;

      _col.setHex(isCoin ? 0xffe44d : 0xf4c430);
      this.transferMesh.setColorAt(idx, _col);
    }
    if (this.transferMesh.instanceColor) this.transferMesh.instanceColor.needsUpdate = true;
  }

  update(dt, camera, elapsed = 0, playerPos = null) {
    if (this.quality === 'off') return;
    const camQuat = camera?.quaternion;

    let chaffDirty = false;
    for (let i = 0; i < MAX_CHAFF; i++) {
      const p = this.chaff[i];
      if (!p.active) continue;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        _dummy.position.set(0, -100, 0);
        _dummy.scale.set(0, 0, 0);
        _dummy.updateMatrix();
        this.chaffMesh.setMatrixAt(i, _dummy.matrix);
        chaffDirty = true;
        continue;
      }
      p.vy -= 13.0 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      if (p.y < 0.08) {
        p.y = 0.08;
        p.vx *= 0.55;
        p.vz *= 0.55;
      }
      p.rx += p.vrx * dt;
      p.ry += p.vry * dt;

      const s = 1.0 - (p.life / p.maxLife) * 0.55;
      _dummy.position.set(p.x, p.y, p.z);
      _dummy.rotation.set(p.rx, p.ry, p.rz);
      _dummy.scale.set(s, s, s);
      _dummy.updateMatrix();
      this.chaffMesh.setMatrixAt(i, _dummy.matrix);
      chaffDirty = true;
    }
    if (chaffDirty) this.chaffMesh.instanceMatrix.needsUpdate = true;

    let starDirty = false;
    for (let i = 0; i < MAX_STARS; i++) {
      const p = this.stars[i];
      if (!p.active) continue;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        _dummy.position.set(0, -100, 0);
        _dummy.scale.set(0, 0, 0);
        _dummy.updateMatrix();
        this.starMesh.setMatrixAt(i, _dummy.matrix);
        starDirty = true;
        continue;
      }
      if (p.isAmbient) {
        p.x += (p.vx + Math.sin(elapsed * 3.2 + p.swayPhase) * 0.45) * dt;
        p.y += p.vy * dt;
        p.z += (p.vz + Math.cos(elapsed * 2.8 + p.swayPhase) * 0.45) * dt;
      } else {
        p.vy -= p.gravity * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.z += p.vz * dt;
      }
      p.spin += dt * p.spinSpeed;

      const t = p.life / p.maxLife;
      const twinkle = p.isAmbient ? (0.75 + Math.sin(elapsed * 12 + p.swayPhase) * 0.25) : 1.0;
      const s = p.scale * Math.sin(t * Math.PI) * twinkle;
      _dummy.position.set(p.x, p.y, p.z);
      if (camQuat) _dummy.quaternion.copy(camQuat);
      _dummy.rotateZ(p.spin);
      _dummy.scale.set(s, s, s);
      _dummy.updateMatrix();
      this.starMesh.setMatrixAt(i, _dummy.matrix);
      starDirty = true;
    }
    if (starDirty) this.starMesh.instanceMatrix.needsUpdate = true;

    let puffDirty = false;
    for (let i = 0; i < MAX_PUFFS; i++) {
      const p = this.puffs[i];
      if (!p.active) continue;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        _dummy.position.set(0, -100, 0);
        _dummy.scale.set(0, 0, 0);
        _dummy.updateMatrix();
        this.puffMesh.setMatrixAt(i, _dummy.matrix);
        puffDirty = true;
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      const t = p.life / p.maxLife;
      const s = p.scale * (0.6 + t * 1.45) * (1 - t * 0.6);
      _dummy.position.set(p.x, p.y, p.z);
      if (camQuat) _dummy.quaternion.copy(camQuat);
      _dummy.scale.set(s, s, s);
      _dummy.updateMatrix();
      this.puffMesh.setMatrixAt(i, _dummy.matrix);
      puffDirty = true;
    }
    if (puffDirty) this.puffMesh.instanceMatrix.needsUpdate = true;

    let transferDirty = false;
    for (let i = 0; i < MAX_TRANSFERS; i++) {
      const tr = this.transfers[i];
      if (!tr.active) continue;
      if (tr.delay > 0) {
        tr.delay -= dt;
        continue;
      }
      tr.life += dt;
      if (tr.life >= tr.maxLife) {
        tr.active = false;
        _dummy.position.set(0, -100, 0);
        _dummy.scale.set(0, 0, 0);
        _dummy.updateMatrix();
        this.transferMesh.setMatrixAt(i, _dummy.matrix);
        transferDirty = true;
        continue;
      }
      const t = tr.life / tr.maxLife;
      const x = tr.sx + (tr.ex - tr.sx) * t;
      const z = tr.sz + (tr.ez - tr.sz) * t;
      const y = tr.sy + (tr.ey - tr.sy) * t + Math.sin(t * Math.PI) * tr.arcH;
      _dummy.position.set(x, y, z);
      if (tr.isCoin) {
        _dummy.rotation.set(Math.PI * 0.5, t * 12, 0);
        _dummy.scale.set(1.15, 0.25, 1.15);
      } else {
        _dummy.rotation.set(t * 7, t * 5, 0.4);
        _dummy.scale.set(1.0, 1.0, 1.0);
      }
      _dummy.updateMatrix();
      this.transferMesh.setMatrixAt(i, _dummy.matrix);
      transferDirty = true;
    }
    if (transferDirty) this.transferMesh.instanceMatrix.needsUpdate = true;

    // Постепенное исчезновение следов-колей
    let trackDirty = false;
    for (let i = 0; i < MAX_TRACKS; i++) {
      const tr = this.tracks[i];
      if (!tr.active) continue;
      tr.life += dt;
      if (tr.life >= tr.maxLife) {
        tr.active = false;
        _dummy.position.set(0, -100, 0);
        _dummy.scale.set(0, 0, 0);
        _dummy.updateMatrix();
        this.trackMesh.setMatrixAt(i, _dummy.matrix);
        trackDirty = true;
      } else if (tr.life > tr.maxLife * 0.72) {
        const fade = 1 - (tr.life - tr.maxLife * 0.72) / (tr.maxLife * 0.28);
        _dummy.position.set(tr.x, 0.035, tr.z);
        _dummy.rotation.set(0, tr.yaw, 0);
        _dummy.scale.set(tr.width * fade, 1, fade);
        _dummy.updateMatrix();
        this.trackMesh.setMatrixAt(i, _dummy.matrix);
        trackDirty = true;
      }
    }
    if (trackDirty) this.trackMesh.instanceMatrix.needsUpdate = true;

    if (this.butterflyMesh.visible) {
      for (let i = 0; i < MAX_BUTTERFLIES; i++) {
        const bf = this.butterflies[i];
        const a = elapsed * bf.speed + bf.phase;
        const bx = bf.cx + Math.cos(a) * bf.radius;
        const bz = bf.cz + Math.sin(a * 1.3) * bf.radius;
        const by = bf.baseY + Math.sin(elapsed * 3.8 + bf.phase) * 0.35;
        const flap = 0.35 + Math.abs(Math.sin(elapsed * 16 + bf.phase)) * 0.85;
        _dummy.position.set(bx, by, bz);
        _dummy.rotation.set(0, -a, 0);
        _dummy.scale.set(flap, 1, 1);
        _dummy.updateMatrix();
        this.butterflyMesh.setMatrixAt(i, _dummy.matrix);
      }
      this.butterflyMesh.instanceMatrix.needsUpdate = true;
    }

    // Стая птиц в небе
    if (this.birdMesh.visible) {
      for (let i = 0; i < MAX_BIRDS; i++) {
        const bd = this.birds[i];
        const a = elapsed * bd.speed + bd.phase;
        const bx = Math.cos(a) * bd.orbitR;
        const bz = Math.sin(a) * bd.orbitR;
        const by = bd.baseY + Math.sin(elapsed * 1.2 + bd.phase) * 1.4;
        const flapY = Math.sin(elapsed * bd.flapSpeed + bd.phase) * 0.85;
        _dummy.position.set(bx, by, bz);
        _dummy.rotation.set(0, -a, 0);
        _dummy.scale.set(bd.scale, bd.scale * (0.45 + Math.abs(flapY) * 0.75), bd.scale);
        _dummy.updateMatrix();
        this.birdMesh.setMatrixAt(i, _dummy.matrix);
      }
      this.birdMesh.instanceMatrix.needsUpdate = true;
    }

    // Солнечный ветряной пух вокруг игрока
    if (this.fluffMesh.visible) {
      const cx = playerPos ? playerPos.x : 0;
      const cz = playerPos ? playerPos.z : 0;
      for (let i = 0; i < MAX_FLUFF; i++) {
        const fl = this.fluff[i];
        const wx = ((fl.ox + elapsed * fl.speed - cx + 22) % 44 + 44) % 44 - 22 + cx;
        const wz = ((fl.oz + elapsed * fl.speed * 0.35 - cz + 22) % 44 + 44) % 44 - 22 + cz;
        const wy = fl.oy + Math.sin(elapsed * 1.7 + fl.phase) * 0.55;
        _dummy.position.set(wx, wy, wz);
        if (camQuat) _dummy.quaternion.copy(camQuat);
        _dummy.scale.setScalar(fl.scale);
        _dummy.updateMatrix();
        this.fluffMesh.setMatrixAt(i, _dummy.matrix);
      }
      this.fluffMesh.instanceMatrix.needsUpdate = true;
    }
  }

  dispose() {
    const meshes = [
      this.chaffMesh, this.starMesh, this.puffMesh, this.transferMesh,
      this.butterflyMesh, this.trackMesh, this.birdMesh, this.fluffMesh
    ];
    for (const m of meshes) {
      this.scene.remove(m);
      m.geometry.dispose();
      m.material.dispose();
    }
  }
}

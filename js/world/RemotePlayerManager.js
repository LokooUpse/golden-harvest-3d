// 3D-аватары друзей в кооперативе v2.0.0:
// - Мультяшный фермер в соломенной шляпе с чёрной обводкой, ником над головой, косой/триммером и стопкой тюков
// - При езде на тракторе или комбайне переключается на живую 3D-модель техники с водителем и крутящейся жаткой
// - Плавная интерполяция (lerp) позиции и угла без рывков

import * as THREE from 'three';
import { createCartoonMaterial } from '../render/TSLShaders.js';
import { getFarmerOutfitById, getVehiclePaintById } from '../config/balance.js';

function createNameTagSprite(name) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 64;
  const ctx = c.getContext('2d');

  ctx.fillStyle = 'rgba(255, 248, 228, 0.94)';
  ctx.strokeStyle = '#1c120b';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.roundRect(10, 10, 236, 44, 18);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#1c120b';
  ctx.font = '900 24px "GoldenHarvestUI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(name || 'Друг').slice(0, 14), 128, 33);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;

  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: true });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(2.1, 0.52, 1);
  return sprite;
}

export class RemotePlayerManager {
  constructor(scene, rendererCtx, textures, outlineMgr) {
    this.scene = scene;
    this.rendererCtx = rendererCtx;
    this.textures = textures;
    this.outlineMgr = outlineMgr;
    this.avatars = new Map(); // pid -> avatar record
    this._vehiclePaintId = 'classic_red';
  }

  _mat(opts) {
    return createCartoonMaterial(this.rendererCtx, this.textures, opts);
  }

  _buildFarmerGroup() {
    const g = new THREE.Group();
    const shirtMat = this._mat({ color: 0xe64833 });
    const overallMat = this._mat({ color: 0x3b72b8 });
    const skinMat = this._mat({ color: 0xffd1a4 });
    const hatMat = this._mat({ color: 0xf4c430 });
    const hatBandMat = this._mat({ color: 0x9b2d1f });
    const bootMat = this._mat({ color: 0x5c381c });
    const woodMat = this._mat({ color: 0x8f5522 });
    const steelMat = this._mat({ color: 0xdbe5f0 });
    const hayMat = this._mat({ map: this.textures.hayBale || this.textures.wheat, color: 0xf7c948 });

    // Ноги
    const legGeo = new THREE.CylinderGeometry(0.11, 0.10, 0.56, 7);
    const leftLeg = new THREE.Mesh(legGeo, overallMat);
    leftLeg.position.set(-0.15, 0.32, 0);
    g.add(leftLeg);
    const rightLeg = new THREE.Mesh(legGeo, overallMat);
    rightLeg.position.set(0.15, 0.32, 0);
    g.add(rightLeg);

    // Ботинки
    const bootGeo = new THREE.BoxGeometry(0.18, 0.14, 0.28);
    for (const bx of [-0.15, 0.15]) {
      const b = new THREE.Mesh(bootGeo, bootMat);
      b.position.set(bx, 0.07, 0.04);
      g.add(b);
    }

    // Торс
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.72, 9), overallMat);
    torso.position.y = 0.94;
    g.add(torso);
    const shoulders = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.24, 0.36), shirtMat);
    shoulders.position.y = 1.24;
    g.add(shoulders);

    // Голова и соломенная шляпа
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.26, 10, 8), skinMat);
    head.position.y = 1.62;
    g.add(head);

    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.50, 0.05, 12), hatMat);
    brim.position.y = 1.80;
    g.add(brim);
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.22, 10), hatMat);
    crown.position.y = 1.92;
    g.add(crown);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.285, 0.285, 0.06, 10), hatBandMat);
    band.position.y = 1.84;
    g.add(band);

    // Правая рука с косой/инструментом
    const armPivot = new THREE.Group();
    armPivot.position.set(0.38, 1.22, 0.05);
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.52, 6), shirtMat);
    arm.position.set(0, -0.20, 0.12);
    arm.rotation.x = 0.55;
    armPivot.add(arm);

    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.036, 1.45, 6), woodMat);
    handle.position.set(0.04, -0.15, 0.55);
    handle.rotation.x = Math.PI * 0.42;
    armPivot.add(handle);

    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.03, 0.14), steelMat);
    blade.position.set(-0.30, -0.32, 1.15);
    blade.rotation.y = 0.25;
    armPivot.add(blade);
    g.add(armPivot);

    // Стопка тюков в руках (до 6 шт.)
    const baleGroup = new THREE.Group();
    baleGroup.position.set(0, 0.95, 0.52);
    const baleGeo = new THREE.CylinderGeometry(0.20, 0.20, 0.48, 8);
    baleGeo.rotateZ(Math.PI / 2);
    const baleMeshes = [];
    for (let i = 0; i < 6; i++) {
      const bm = new THREE.Mesh(baleGeo, hayMat);
      bm.position.set(0, i * 0.28, 0);
      bm.visible = false;
      baleGroup.add(bm);
      baleMeshes.push(bm);
    }
    g.add(baleGroup);

    this.outlineMgr.addOutlineToGroup(g, 0.032);
    return { group: g, leftLeg, rightLeg, armPivot, baleMeshes, shirtMat, overallMat, hatMat };
  }

  _buildVehicleAvatar(isCombine) {
    const g = new THREE.Group();
    const bodyMat = this._mat({ color: isCombine ? 0xf0a818 : 0xd93829 });
    const darkMat = this._mat({ color: 0x2a2a30 });
    const rimMat = this._mat({ color: 0xffd23f });
    const hatMat = this._mat({ color: 0xf4c430 });

    const w = isCombine ? 2.5 : 1.55;
    const h = isCombine ? 2.1 : 1.15;
    const l = isCombine ? 3.8 : 2.35;

    const hull = new THREE.Mesh(new THREE.BoxGeometry(w, h, l), bodyMat);
    hull.position.y = h * 0.5 + 0.45;
    g.add(hull);

    // Водитель в соломенной шляпе в кабине
    const driverHat = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.40, 0.08, 10), hatMat);
    driverHat.position.set(0, h + 0.85, isCombine ? 0.5 : -0.15);
    g.add(driverHat);

    // Жатка спереди (+Z)
    const cutterW = isCombine ? 5.2 : 2.8;
    const cutter = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, cutterW, 8), rimMat);
    cutter.rotation.z = Math.PI / 2;
    cutter.position.set(0, 0.65, l * 0.5 + 0.65);
    g.add(cutter);

    // Колёса
    const wheelGeo = new THREE.CylinderGeometry(isCombine ? 0.68 : 0.48, isCombine ? 0.68 : 0.48, 0.32, 10);
    wheelGeo.rotateZ(Math.PI / 2);
    for (const wx of [-w * 0.54, w * 0.54]) {
      for (const wz of [-l * 0.32, l * 0.32]) {
        const wh = new THREE.Mesh(wheelGeo, darkMat);
        wh.position.set(wx, isCombine ? 0.68 : 0.48, wz);
        g.add(wh);
      }
    }

    this.outlineMgr.addOutlineToGroup(g, 0.045);
    g.visible = false;
    return { group: g, cutter, bodyMat };
  }

  upsertPeer(peer) {
    let rec = this.avatars.get(peer.pid);
    if (!rec) {
      const root = new THREE.Group();
      const farmer = this._buildFarmerGroup();
      const tractor = this._buildVehicleAvatar(false);
      const combine = this._buildVehicleAvatar(true);
      const nameTag = createNameTagSprite(peer.name);
      nameTag.position.set(0, 2.45, 0);

      root.add(farmer.group);
      root.add(tractor.group);
      root.add(combine.group);
      root.add(nameTag);
      root.position.set(peer.x || 0, 0, peer.z || 0);
      this.scene.add(root);

      rec = {
        pid: peer.pid,
        name: peer.name,
        root,
        farmer,
        tractor,
        combine,
        nameTag,
        targetX: peer.x || 0,
        targetZ: peer.z || 0,
        targetYaw: (peer.yaw || 0) + Math.PI,
        curYaw: (peer.yaw || 0) + Math.PI,
        toolId: peer.toolId || 'rusty_scythe',
        carriedBales: peer.carriedBales || 0,
        isMoving: Boolean(peer.isMoving),
        walkPhase: 0,
        isSwinging: false,
        swingTime: 0,
        swingDuration: 0.44
      };
      this.avatars.set(peer.pid, rec);
    }

    rec.targetX = peer.x || 0;
    rec.targetZ = peer.z || 0;
    rec.targetYaw = (peer.yaw || 0) + Math.PI;
    rec.toolId = peer.toolId || 'rusty_scythe';
    rec.carriedBales = peer.carriedBales || 0;
    rec.isMoving = Boolean(peer.isMoving);
    const nextOutfit = peer.outfitId || 'classic';
    if (rec.outfitId !== nextOutfit) {
      rec.outfitId = nextOutfit;
      const o = getFarmerOutfitById(nextOutfit);
      rec.farmer.shirtMat?.color?.setHex(o.shirtHex);
      rec.farmer.overallMat?.color?.setHex(o.overallHex);
      rec.farmer.hatMat?.color?.setHex(o.hatHex);
    }
    this._applyPaintToAvatar(rec);
  }

  _applyPaintToAvatar(rec) {
    const p = getVehiclePaintById(this._vehiclePaintId);
    rec.tractor?.bodyMat?.color?.setHex(p.tractorHex);
    rec.combine?.bodyMat?.color?.setHex(p.combineHex);
  }

  setVehiclePaint(paintId) {
    this._vehiclePaintId = paintId || 'classic_red';
    for (const rec of this.avatars.values()) this._applyPaintToAvatar(rec);
  }

  triggerSwing(pid, duration = 0.44) {
    const rec = this.avatars.get(pid);
    if (rec) {
      rec.isSwinging = true;
      rec.swingTime = 0;
      rec.swingDuration = Math.max(0.22, Number(duration) || 0.44);
    }
  }

  removePeer(pid) {
    const rec = this.avatars.get(pid);
    if (!rec) return;
    this.scene.remove(rec.root);
    this.avatars.delete(pid);
  }

  clearAll() {
    for (const pid of Array.from(this.avatars.keys())) {
      this.removePeer(pid);
    }
  }

  update(dt) {
    const k = Math.min(1, dt * 12);
    for (const rec of this.avatars.values()) {
      rec.root.position.x += (rec.targetX - rec.root.position.x) * k;
      rec.root.position.z += (rec.targetZ - rec.root.position.z) * k;

      // Кратчайшая угловая интерполяция
      let diff = rec.targetYaw - rec.curYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      rec.curYaw += diff * k;
      rec.root.rotation.y = rec.curYaw;

      const isTr = rec.toolId === 'mini_tractor';
      const isCb = rec.toolId === 'combine_harvester';
      rec.farmer.group.visible = !isTr && !isCb;
      rec.tractor.group.visible = isTr;
      rec.combine.group.visible = isCb;
      rec.nameTag.position.y = isCb ? 3.8 : isTr ? 2.85 : 2.45;

      if (isTr) {
        rec.tractor.cutter.rotation.x -= (rec.isMoving ? 7.5 : 1.5) * dt;
      } else if (isCb) {
        rec.combine.cutter.rotation.x -= (rec.isMoving ? 8.5 : 1.5) * dt;
      } else {
        if (rec.isMoving) {
          rec.walkPhase += dt * 10;
          rec.farmer.leftLeg.rotation.x = Math.sin(rec.walkPhase) * 0.45;
          rec.farmer.rightLeg.rotation.x = -Math.sin(rec.walkPhase) * 0.45;
        } else {
          rec.farmer.leftLeg.rotation.x *= 0.8;
          rec.farmer.rightLeg.rotation.x *= 0.8;
        }

        if (rec.isSwinging) {
          rec.swingTime += dt;
          const t = Math.min(1, rec.swingTime / rec.swingDuration);
          if (t >= 1) {
            rec.isSwinging = false;
            rec.farmer.armPivot.rotation.y = 0;
          } else if (t < 0.15) {
            const k = t / 0.15;
            rec.farmer.armPivot.rotation.y = -0.45 * (k * k);
          } else if (t < 0.54) {
            const k = (t - 0.15) / 0.39;
            const ease = 1 - Math.pow(1 - k, 3);
            rec.farmer.armPivot.rotation.y = -0.45 + 1.95 * ease;
          } else {
            const k = (t - 0.54) / 0.46;
            const ease = 1 - Math.pow(1 - k, 2);
            rec.farmer.armPivot.rotation.y = 1.50 * (1 - ease);
          }
        } else {
          rec.farmer.armPivot.rotation.y *= 0.8;
        }

        for (let i = 0; i < rec.farmer.baleMeshes.length; i++) {
          rec.farmer.baleMeshes[i].visible = i < rec.carriedBales;
        }
      }
    }
  }
}

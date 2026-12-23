// 3D-аватары друзей в кооперативе v2.0.0:
// - Мультяшный фермер в соломенной шляпе с чёрной обводкой, ником над головой, косой/триммером и стопкой тюков
// - При езде на тракторе или комбайне переключается на живую 3D-модель техники с водителем и крутящейся жаткой
// - Плавная интерполяция (lerp) позиции и угла без рывков

import * as THREE from 'three';
import { createTextures280 } from '../render/CartoonTextures280.js';
import {
  buildRiggedFarmer280,
  updateRiggedFarmerAnimation,
  buildTractor280,
  applyTractorPaint280,
  buildCombine280,
  applyCombinePaint280
} from './Models280.js';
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
  if (typeof ctx.roundRect === 'function') ctx.roundRect(10, 10, 236, 44, 18);
  else ctx.rect(10, 10, 236, 44);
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
    this.textures280 = createTextures280(4);
  }

  _mat(opts) {
    return createCartoonMaterial(this.rendererCtx, this.textures, opts);
  }

  _enableAvatarShadows(group) {
    group.traverse((obj) => {
      if (obj.isMesh && !obj.userData?.isOutline) {
        obj.castShadow = true;
        obj.receiveShadow = true;
      }
    });
  }

  _createContactShadow() {
    const geo = new THREE.CircleGeometry(0.56, 20);
    geo.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({
      color: 0x1a140d,
      transparent: true,
      opacity: 0.34,
      depthWrite: false
    });
    const m = new THREE.Mesh(geo, mat);
    m.position.y = 0.03;
    m.userData.noOutline = true;
    return m;
  }

  _buildFarmerGroup() {
    const rig = buildRiggedFarmer280((opts) => this._mat(opts), this.textures280);
    this._enableAvatarShadows(rig.group);
    this.outlineMgr.addOutlineToGroup(rig.group, 0.030);
    return rig;
  }

  _buildVehicleAvatar(isCombine) {
    const built = isCombine
      ? buildCombine280((opts) => this._mat(opts), this.textures280, this._vehiclePaintId)
      : buildTractor280((opts) => this._mat(opts), this.textures280, this._vehiclePaintId);
    this._enableAvatarShadows(built.group);
    this.outlineMgr.addOutlineToGroup(built.group, isCombine ? 0.042 : 0.036);
    built.group.visible = false;
    return built;
  }

  _buildHeldBaleMesh() {
    const g = new THREE.Group();
    const strawMat = new THREE.MeshToonMaterial({ color: 0xe6b84c });
    const twineMat = new THREE.MeshToonMaterial({ color: 0x8c5a2b });
    const cyl = new THREE.CylinderGeometry(0.32, 0.32, 0.62, 10);
    cyl.rotateZ(Math.PI / 2);
    g.add(new THREE.Mesh(cyl, strawMat));
    const bandGeo = new THREE.TorusGeometry(0.328, 0.024, 6, 12);
    bandGeo.rotateY(Math.PI / 2);
    for (const bx of [-0.15, 0.15]) {
      const b = new THREE.Mesh(bandGeo, twineMat);
      b.position.x = bx;
      g.add(b);
    }
    g.position.set(0, 1.15, 0.56);
    g.visible = false;
    this._enableAvatarShadows(g);
    this.outlineMgr.addOutlineToGroup(g, 0.025);
    return g;
  }

  setHeldBale(pid, { visible = false, isHeavy = false } = {}) {
    const rec = this.avatars.get(pid);
    if (!rec || !rec.heldBaleGroup) return;
    rec.holdingBale = Boolean(visible);
    rec.heldBaleGroup.visible = rec.holdingBale;
    rec.heldBaleGroup.scale.setScalar(isHeavy ? 1.12 : 0.92);
  }

  getPeerTargets() {
    const out = [];
    for (const rec of this.avatars.values()) {
      const inVehicle = rec.toolId === 'mini_tractor' || rec.toolId === 'combine_harvester';
      out.push({
        pid: rec.pid,
        name: rec.name || 'Напарник',
        x: rec.root.position.x,
        y: rec.root.position.y,
        z: rec.root.position.z,
        vx: rec.vx || 0,
        vy: rec.vy || 0,
        vz: rec.vz || 0,
        inVehicle,
        holdingBale: Boolean(rec.holdingBale),
      });
    }
    return out;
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

      const heldBaleGroup = this._buildHeldBaleMesh();
      farmer.group.add(heldBaleGroup);
      root.add(farmer.group);
      root.add(tractor.group);
      root.add(combine.group);
      const contactShadow = this._createContactShadow();
      root.add(contactShadow);
      root.add(nameTag);
      root.position.set(peer.x || 0, Number.isFinite(peer.y) ? peer.y : 0, peer.z || 0);
      this.scene.add(root);

      rec = {
        pid: peer.pid,
        name: peer.name,
        root,
        farmer,
        tractor,
        combine,
        nameTag,
        contactShadow,
        targetX: peer.x || 0,
        targetY: peer.y || 0,
        targetZ: peer.z || 0,
        targetYaw: (peer.yaw || 0) + Math.PI,
        curYaw: (peer.yaw || 0) + Math.PI,
        toolId: peer.toolId || 'rusty_scythe',
        carriedBales: peer.carriedBales || 0,
        heldBaleGroup,
        holdingBale: false,
        vx: 0,
        vy: 0,
        vz: 0,
        isMoving: Boolean(peer.isMoving),
        walkPhase: 0,
        isSwinging: false,
        swingTime: 0,
        swingDuration: 0.44
      };
      const initGlow = 0.22 + Math.max(0, Math.min(1, this._nightFactor || 0)) * 2.2;
      if (rec.tractor?.headlightMat) rec.tractor.headlightMat.emissiveIntensity = initGlow;
      if (rec.combine?.headlightMat) rec.combine.headlightMat.emissiveIntensity = initGlow;
      this.avatars.set(peer.pid, rec);
    }

    rec.targetX = peer.x || 0;
    rec.targetY = Number.isFinite(peer.y) ? peer.y : 0;
    rec.targetZ = peer.z || 0;
    rec.targetYaw = (peer.yaw || 0) + Math.PI;
    rec.toolId = peer.toolId || 'rusty_scythe';
    rec.carriedBales = peer.carriedBales || 0;
    rec.isMoving = Boolean(peer.isMoving);
    rec.fishSeatIndex = typeof peer.fishSeatIndex === 'number' ? peer.fishSeatIndex : -1;
    rec.fishingRodState = typeof peer.fishingRodState === 'string' ? peer.fishingRodState : null;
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
    if (rec.tractor) applyTractorPaint280(rec.tractor, p.id, this.textures280);
    if (rec.combine) applyCombinePaint280(rec.combine, p.id, this.textures280);
  }

  setVehiclePaint(paintId) {
    this._vehiclePaintId = paintId || 'classic_red';
    for (const rec of this.avatars.values()) this._applyPaintToAvatar(rec);
  }

  setNightFactor(nightFactor = 0) {
    this._nightFactor = Math.max(0, Math.min(1, Number(nightFactor) || 0));
    const glow = 0.22 + this._nightFactor * 2.2;
    for (const rec of this.avatars.values()) {
      if (rec.tractor?.headlightMat) rec.tractor.headlightMat.emissiveIntensity = glow;
      if (rec.combine?.headlightMat) rec.combine.headlightMat.emissiveIntensity = glow;
    }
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
    this.outlineMgr?.removeOutlinesInGroup?.(rec.root);
    if (rec.nameTag?.material) {
      rec.nameTag.material.map?.dispose?.();
      rec.nameTag.material.dispose?.();
    }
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
      const prevX = rec.root.position.x;
      const prevY = rec.root.position.y;
      const prevZ = rec.root.position.z;
      rec.root.position.x += (rec.targetX - rec.root.position.x) * k;
      rec.root.position.y += ((rec.targetY || 0) - rec.root.position.y) * k;
      rec.root.position.z += (rec.targetZ - rec.root.position.z) * k;
      if (dt > 0.001) {
        const inv = 1 / dt;
        rec.vx = (rec.vx || 0) * 0.65 + ((rec.root.position.x - prevX) * inv) * 0.35;
        rec.vy = (rec.vy || 0) * 0.65 + ((rec.root.position.y - prevY) * inv) * 0.35;
        rec.vz = (rec.vz || 0) * 0.65 + ((rec.root.position.z - prevZ) * inv) * 0.35;
      }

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
      if (rec.contactShadow) {
        const sx = isCb ? 3.4 : isTr ? 2.4 : 1.0;
        const sz = isCb ? 4.4 : isTr ? 3.0 : 1.0;
        rec.contactShadow.scale.set(sx, 1, sz);
      }

      if (isTr) {
        rec.tractor.cutter.rotation.x -= (rec.isMoving ? 7.5 : 1.5) * dt;
        if (rec.isMoving && rec.tractor.wheels) {
          for (const wh of rec.tractor.wheels) wh.rotation.x += 5.5 * dt;
        }
      } else if (isCb) {
        rec.combine.cutter.rotation.x -= (rec.isMoving ? 8.5 : 1.5) * dt;
        if (rec.combine.intakeAuger) rec.combine.intakeAuger.rotation.x -= (rec.isMoving ? 6.5 : 1.0) * dt;
        if (rec.isMoving && rec.combine.wheels) {
          for (const wh of rec.combine.wheels) wh.rotation.x += 4.2 * dt;
        }
      } else {
        let swingProgress = 0;
        if (rec.isSwinging) {
          rec.swingTime += dt;
          swingProgress = Math.min(1, rec.swingTime / rec.swingDuration);
          if (swingProgress >= 1) {
            rec.isSwinging = false;
            swingProgress = 0;
          }
        }
        if (typeof rec.fishSeatIndex === 'number' && rec.fishSeatIndex >= 0) {
          // Уютная сидячая поза на стуле рыбака у озера
          updateRiggedFarmerAnimation(rec.farmer, dt, {
            isMoving: false,
            isSwinging: false,
            swingProgress: 0,
            carriedBales: 0,
            toolId: rec.toolId
          });
          rec.farmer.group.position.y = -0.34;
          if (rec.farmer.legL) rec.farmer.legL.rotation.x = -Math.PI * 0.44;
          if (rec.farmer.legR) rec.farmer.legR.rotation.x = -Math.PI * 0.44;
          if (rec.farmer.armR) rec.farmer.armR.rotation.x = -0.58;
          if (rec.farmer.armL) rec.farmer.armL.rotation.x = -0.45;
        } else {
          rec.farmer.group.position.y = 0;
          if (rec.farmer.legL && Math.abs(rec.farmer.legL.rotation.x) > 0.9) rec.farmer.legL.rotation.x = 0;
          if (rec.farmer.legR && Math.abs(rec.farmer.legR.rotation.x) > 0.9) rec.farmer.legR.rotation.x = 0;
          updateRiggedFarmerAnimation(rec.farmer, dt, {
            isMoving: rec.isMoving,
            isSwinging: rec.isSwinging,
            swingProgress,
            carriedBales: rec.carriedBales,
            toolId: rec.toolId
          });
        }
        for (let i = 0; i < rec.farmer.baleMeshes.length; i++) {
          rec.farmer.baleMeshes[i].visible = i < rec.carriedBales;
        }
      }
    }
  }

  getOccupiedFishingSeats() {
    const seats = {};
    for (const rec of this.avatars.values()) {
      if (typeof rec.fishSeatIndex === 'number' && rec.fishSeatIndex >= 0) {
        seats[rec.fishSeatIndex] = rec.fishingRodState || 'held';
      }
    }
    return seats;
  }
}

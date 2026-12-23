// Система мультяшной чёрной обводки (Inverted-Hull Ink Outline) v1.3.0:
// - TSL-экструзия вдоль нормалей с плавным затуханием толщины по дистанции (24..72м)
// - Чтобы дальние объекты не сливались в тёмный шум, а вблизи контур оставался чётким комиксным!

import * as THREE from 'three';

export class OutlineManager {
  constructor(rendererCtx, { enabled = true, thickness = 1.0 } = {}) {
    this.rendererCtx = rendererCtx;
    this.enabled = enabled;
    this.thickness = thickness;
    this.outlineMeshes = [];
    this.materialCache = new Map();
    this.uniformsList = [];
  }

  _quantizeThickness(t) {
    if (t <= 0.009) return 0.008;
    if (t <= 0.013) return 0.011;
    if (t <= 0.021) return 0.018;
    if (t <= 0.030) return 0.026;
    if (t <= 0.050) return 0.036;
    return 0.16;
  }

  _getOutlineMaterial(baseThickness = 0.032, inkColor = 0x1a120b) {
    baseThickness = this._quantizeThickness(baseThickness);
    const key = `${baseThickness.toFixed(4)}_${inkColor}`;
    if (this.materialCache.has(key)) return this.materialCache.get(key);

    let mat = null;
    if (this.rendererCtx?.isNodeRenderer && this.rendererCtx.webgpuMod?.MeshBasicNodeMaterial && this.rendererCtx.tslMod) {
      try {
        const { MeshBasicNodeMaterial } = this.rendererCtx.webgpuMod;
        const {
          uniform, positionLocal, positionWorld, normalLocal, cameraPosition,
          color, length, smoothstep, float, mix
        } = this.rendererCtx.tslMod;

        const uThick = uniform(baseThickness * this.thickness);

        // Дистанционное масштабирование толщины: вблизи 100%, вдали плавно уменьшается до 25%
        const camDist = length(cameraPosition.sub(positionWorld));
        const distFade = mix(float(1.0), float(0.22), smoothstep(24.0, 78.0, camDist));

        mat = new MeshBasicNodeMaterial({
          side: THREE.BackSide,
          depthWrite: true
        });
        mat.colorNode = color(inkColor);
        mat.positionNode = positionLocal.add(normalLocal.mul(uThick.mul(distFade)));
        this.uniformsList.push({ uThick, baseThickness, isTSL: true });
      } catch (err) {
        console.warn('[OutlineManager] TSL outline fallback:', err);
      }
    }

    if (!mat) {
      const uThick = { value: baseThickness * this.thickness };
      mat = new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: true,
        uniforms: {
          uThick,
          uColor: { value: new THREE.Color(inkColor) }
        },
        vertexShader: `
          uniform float uThick;
          void main() {
            vec4 wp = modelMatrix * vec4(position, 1.0);
            float dist = length(cameraPosition - wp.xyz);
            float distFade = mix(1.0, 0.22, smoothstep(24.0, 78.0, dist));
            vec3 pos = position + normal * (uThick * distFade);
            gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
          }
        `,
        fragmentShader: `
          uniform vec3 uColor;
          void main() {
            gl_FragColor = vec4(uColor, 1.0);
          }
        `
      });
      this.uniformsList.push({ uThick, baseThickness, isTSL: false });
    }

    this.materialCache.set(key, mat);
    return mat;
  }

  addOutline(mesh, baseThickness = 0.035, inkColor = 0x1a120b) {
    if (!mesh || !mesh.geometry) return null;
    const mat = this._getOutlineMaterial(baseThickness, inkColor);
    const outline = new THREE.Mesh(mesh.geometry, mat);
    outline.name = `${mesh.name || 'mesh'}_outline`;
    outline.castShadow = false;
    outline.receiveShadow = false;
    outline.visible = this.enabled;
    outline.renderOrder = -1;
    mesh.add(outline);
    this.outlineMeshes.push(outline);
    return outline;
  }

  addOutlineToGroup(group, baseThickness = 0.035, inkColor = 0x1a120b) {
    const mergedGeoOwners = [];
    const meshes = [];
    group.traverse((child) => {
      if (child._mergedOutlineGeo && !child._mergedOutlineAttached) {
        mergedGeoOwners.push(child);
      }
      if (child.isMesh && !child.name.endsWith('_outline') && !child.userData?.noOutline) {
        meshes.push(child);
      }
    });
    for (const owner of mergedGeoOwners) {
      const oThick = (typeof owner.userData?.outlineThickness === 'number') ? owner.userData.outlineThickness : baseThickness;
      const mat = this._getOutlineMaterial(oThick, inkColor);
      const outline = new THREE.Mesh(owner._mergedOutlineGeo, mat);
      outline.name = `${owner.name || 'batched'}_outline`;
      outline.castShadow = false;
      outline.receiveShadow = false;
      outline.visible = this.enabled;
      outline.renderOrder = -1;
      owner.add(outline);
      owner._mergedOutlineAttached = true;
      this.outlineMeshes.push(outline);
    }
    for (const m of meshes) {
      const thick = (typeof m.userData?.outlineThickness === 'number') ? m.userData.outlineThickness : baseThickness;
      this.addOutline(m, thick, inkColor);
    }
  }

  removeOutlinesInGroup(group) {
    if (!group || this.outlineMeshes.length === 0) return;
    const toRemove = new Set();
    group.traverse((child) => {
      if (child && child.name && child.name.endsWith('_outline')) {
        toRemove.add(child);
      }
    });
    if (toRemove.size === 0) return;
    this.outlineMeshes = this.outlineMeshes.filter((m) => !toRemove.has(m));
  }

  setConfig({ enabled, thickness }) {
    if (typeof enabled === 'boolean') {
      this.enabled = enabled;
      for (const om of this.outlineMeshes) {
        if (om) om.visible = enabled;
      }
    }
    if (typeof thickness === 'number' && Number.isFinite(thickness)) {
      this.thickness = thickness;
      for (const entry of this.uniformsList) {
        entry.uThick.value = entry.baseThickness * thickness;
      }
    }
  }

  dispose() {
    for (const mat of this.materialCache.values()) {
      mat?.dispose?.();
    }
    this.materialCache.clear();
    this.outlineMeshes.length = 0;
    this.uniformsList.length = 0;
  }
}

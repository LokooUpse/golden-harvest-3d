// Интерактивный 3D-просмотрщик коллекционных артефактов (v3.8.1)
// Позволяет вращать найденные статуэтки в 360°, рассматривать детали и читать описание.

import * as THREE from 'three';
import { createTextures300 } from '../render/CartoonTextures300.js';
import { buildArtifact300 } from '../world/Artifacts300.js';

export class ArtifactViewer3D {
  constructor() {
    this._overlay = null;
    this._canvasHost = null;
    this._titleEl = null;
    this._bonusEl = null;
    this._descEl = null;

    this._renderer = null;
    this._scene = null;
    this._camera = null;
    this._tex300 = null;
    this._pivot = null;
    this._outlineMat = null;
    this._modelCache = new Map();

    this._isOpen = false;
    this._rafId = 0;
    this._lastTime = 0;

    // Интерактивное вращение мышью / пальцем + зум
    this._yaw = 0.35;
    this._pitch = 0.18;
    this._velYaw = 0;
    this._velPitch = 0;
    this._zoom = 1.0;
    this._baseCamDist = 2.15;
    this._dragging = false;
    this._lastPtrX = 0;
    this._lastPtrY = 0;
    this._idleTimer = 0;
    this._activePointers = new Map();
    this._pinchStartDist = 0;
    this._pinchStartZoom = 1.0;
  }

  isOpen() {
    return this._isOpen;
  }

  _ensureDom() {
    if (typeof document === 'undefined' || this._overlay) return;
    if (!document.getElementById('v381-artifact-viewer-style')) {
      const st = document.createElement('style');
      st.id = 'v381-artifact-viewer-style';
      st.textContent = `
        .art-viewer-overlay {
          position: fixed; inset: 0; z-index: 120;
          display: none; flex-direction: column; align-items: center; justify-content: center;
          background: radial-gradient(circle at 50% 44%, rgba(62, 46, 30, 0.90) 0%, rgba(12, 9, 7, 0.92) 72%);
          backdrop-filter: blur(4px); -webkit-backdrop-filter: blur(4px);
          font-family: var(--font-ui, sans-serif); user-select: none; -webkit-user-select: none;
          padding: 16px;
        }
        .art-viewer-overlay.open { display: flex; }
        .art-viewer-close {
          position: fixed; top: 14px; right: 16px; z-index: 125;
          width: 44px; height: 44px; border-radius: 50%;
          background: #fcf6e4; color: #2b1d12;
          border: 3px solid #1b120b; box-shadow: 0 4px 0 #1b120b;
          font-size: 24px; font-weight: 900; line-height: 1;
          display: flex; align-items: center; justify-content: center;
          cursor: pointer; transition: transform 0.1s;
        }
        .art-viewer-close:active { transform: translateY(2px); box-shadow: 0 2px 0 #1b120b; }
        .art-viewer-stage {
          position: relative; width: min(560px, 92vw); height: min(440px, 58vh);
          cursor: grab; touch-action: none;
          display: flex; align-items: center; justify-content: center;
        }
        .art-viewer-stage.dragging { cursor: grabbing; }
        .art-viewer-stage canvas {
          width: 100% !important; height: 100% !important; display: block;
        }
        .art-viewer-hint {
          position: absolute; bottom: 6px; left: 50%; transform: translateX(-50%);
          font-size: 11px; font-weight: 700; color: rgba(255, 244, 214, 0.72);
          background: rgba(20, 14, 10, 0.55); border-radius: 999px; padding: 3px 10px;
          pointer-events: none; white-space: nowrap;
        }
        .art-viewer-info {
          margin-top: 8px; max-width: min(540px, 92vw); width: 100%;
          background: rgba(252, 246, 228, 0.97); color: #2b1d12;
          border: 3px solid #1b120b; border-radius: 16px;
          padding: 12px 18px; box-shadow: 0 5px 0 #1b120b;
          text-align: center;
        }
        .art-viewer-head {
          display: flex; align-items: center; justify-content: center; gap: 10px; flex-wrap: wrap;
        }
        .art-viewer-title {
          font-family: var(--font-display, var(--font-ui, sans-serif));
          font-size: 20px; font-weight: 900; color: #2b1d12;
        }
        .art-viewer-bonus {
          font-size: 12px; font-weight: 800; color: #14532d;
          background: #bbf7d0; border: 2px solid #1b120b; border-radius: 999px;
          padding: 2px 10px;
        }
        .art-viewer-desc {
          margin-top: 6px; font-size: 13.5px; line-height: 1.38; color: #4a3525; font-weight: 600;
        }
        @media (max-height: 520px) {
          .art-viewer-overlay { flex-direction: row; gap: 14px; padding: 10px 56px 10px 16px; }
          .art-viewer-stage { width: 52vw; height: 86vh; }
          .art-viewer-info { margin-top: 0; width: 40vw; max-width: 340px; padding: 10px 14px; text-align: left; }
          .art-viewer-head { justify-content: flex-start; gap: 6px; }
          .art-viewer-title { font-size: 16px; }
          .art-viewer-bonus { font-size: 11px; padding: 2px 8px; }
          .art-viewer-desc { font-size: 12px; margin-top: 5px; }
          .art-viewer-close { top: 10px; right: 12px; width: 38px; height: 38px; font-size: 20px; }
        }
      `;
      document.head.appendChild(st);
    }

    const ov = document.createElement('div');
    ov.id = 'artifact-3d-viewer';
    ov.className = 'art-viewer-overlay';
    ov.setAttribute('role', 'dialog');
    ov.setAttribute('aria-modal', 'true');
    ov.innerHTML = `
      <button type="button" class="art-viewer-close" data-av-close aria-label="Закрыть">&times;</button>
      <div class="art-viewer-stage" data-av-stage>
        <div class="art-viewer-hint">Потяни, чтобы вращать 3D-модель</div>
      </div>
      <div class="art-viewer-info">
        <div class="art-viewer-head">
          <div class="art-viewer-title" data-av-title>Артефакт</div>
          <div class="art-viewer-bonus" data-av-bonus></div>
        </div>
        <div class="art-viewer-desc" data-av-desc></div>
      </div>
    `;
    document.body.appendChild(ov);

    this._overlay = ov;
    this._canvasHost = ov.querySelector('[data-av-stage]');
    this._titleEl = ov.querySelector('[data-av-title]');
    this._bonusEl = ov.querySelector('[data-av-bonus]');
    this._descEl = ov.querySelector('[data-av-desc]');

    ov.querySelector('[data-av-close]').addEventListener('click', () => this.close());
    ov.addEventListener('click', (e) => {
      if (e.target === ov) this.close();
    });

    this._bindStageControls(this._canvasHost);
  }

  _bindStageControls(stage) {
    stage.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      stage.setPointerCapture?.(e.pointerId);
      this._activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (this._activePointers.size === 1) {
        this._dragging = true;
        stage.classList.add('dragging');
        this._lastPtrX = e.clientX;
        this._lastPtrY = e.clientY;
        this._velYaw = 0;
        this._velPitch = 0;
        this._idleTimer = 0;
      } else if (this._activePointers.size === 2) {
        this._dragging = false;
        const pts = Array.from(this._activePointers.values());
        this._pinchStartDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y) || 1;
        this._pinchStartZoom = this._zoom;
      }
    });

    stage.addEventListener('pointermove', (e) => {
      if (!this._activePointers.has(e.pointerId)) return;
      this._activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (this._activePointers.size === 2) {
        const pts = Array.from(this._activePointers.values());
        const d = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        if (this._pinchStartDist > 5 && d > 5) {
          this._zoom = Math.max(0.65, Math.min(1.65, this._pinchStartZoom * (this._pinchStartDist / d)));
        }
        return;
      }
      if (!this._dragging) return;
      const dx = e.clientX - this._lastPtrX;
      const dy = e.clientY - this._lastPtrY;
      this._lastPtrX = e.clientX;
      this._lastPtrY = e.clientY;

      const dYaw = dx * 0.011;
      const dPitch = dy * 0.0085;
      this._yaw += dYaw;
      this._pitch = Math.max(-0.55, Math.min(0.75, this._pitch + dPitch));
      this._velYaw = dYaw * 16;
      this._velPitch = dPitch * 12;
      this._idleTimer = 0;
    });

    const endPtr = (e) => {
      this._activePointers.delete(e.pointerId);
      if (this._activePointers.size === 0) {
        this._dragging = false;
        stage.classList.remove('dragging');
      }
    };
    stage.addEventListener('pointerup', endPtr);
    stage.addEventListener('pointercancel', endPtr);

    stage.addEventListener('wheel', (e) => {
      e.preventDefault();
      this._zoom = Math.max(0.65, Math.min(1.65, this._zoom + (e.deltaY > 0 ? 0.08 : -0.08)));
    }, { passive: false });
  }

  _ensureRenderer() {
    if (this._renderer || typeof document === 'undefined') return;
    const canvas = document.createElement('canvas');
    this._canvasHost.insertBefore(canvas, this._canvasHost.firstChild);

    this._renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
      powerPreference: 'default'
    });
    this._renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    this._renderer.outputColorSpace = THREE.SRGBColorSpace;
    this._renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this._renderer.toneMappingExposure = 1.08;

    this._scene = new THREE.Scene();
    this._camera = new THREE.PerspectiveCamera(34, 1, 0.1, 30);

    // Тёплое музейное освещение для идеальной читаемости деталей
    const hemi = new THREE.HemisphereLight(0xfff5e4, 0x6b5340, 1.15);
    const key = new THREE.DirectionalLight(0xfff6e0, 1.85);
    key.position.set(2.4, 3.6, 3.2);
    const rim = new THREE.DirectionalLight(0xbbe0ff, 0.75);
    rim.position.set(-2.8, 2.2, -2.5);
    this._scene.add(hemi, key, rim);

    this._pivot = new THREE.Group();
    this._scene.add(this._pivot);

    this._tex300 = createTextures300(2);
    this._outlineMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: true,
      uniforms: {
        uThick: { value: 0.011 },
        uColor: { value: new THREE.Color(0x1a120b) }
      },
      vertexShader: `
        uniform float uThick;
        void main() {
          vec3 pos = position + normal * uThick;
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
  }

  _makeMat(opts = {}) {
    const params = {
      color: opts.color ?? 0xffffff,
      roughness: opts.roughness ?? 0.55,
      metalness: opts.metalness ?? 0.08,
      transparent: Boolean(opts.transparent),
      opacity: opts.opacity ?? 1.0,
      side: opts.side ?? THREE.FrontSide
    };
    if (opts.map) params.map = opts.map;
    if (opts.emissive !== undefined) {
      params.emissive = new THREE.Color(opts.emissive);
      params.emissiveIntensity = opts.emissiveIntensity ?? 0.6;
    }
    const m = new THREE.MeshStandardMaterial(params);
    if (opts.isTranslucent300) m.userData.isTranslucent300 = true;
    return m;
  }

  _getOrBuildArtifactModel(artId) {
    if (this._modelCache.has(artId)) return this._modelCache.get(artId);
    const model = buildArtifact300(artId, (opts) => this._makeMat(opts), this._tex300);
    // Нормализуем центр и масштаб модели, чтобы любая статуэтка идеально помещалась в кадр
    model.scale.setScalar(1.0);
    model.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(model);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);
    const maxDim = Math.max(size.x, size.y, size.z, 0.2);
    const normScale = 1.05 / maxDim;

    const holder = new THREE.Group();
    model.scale.setScalar(normScale);
    model.position.set(-center.x * normScale, -center.y * normScale, -center.z * normScale);
    holder.add(model);

    // Добавляем аккуратную мультяшную обводку ко всем непрозрачным деталям
    const meshes = [];
    model.traverse((ch) => {
      if (ch.isMesh && !ch.userData?.noOutline && !ch.material?.transparent) {
        meshes.push(ch);
      }
    });
    for (const m of meshes) {
      const out = new THREE.Mesh(m.geometry, this._outlineMat);
      out.name = `${m.name || 'art'}_outline`;
      out.renderOrder = -1;
      m.add(out);
    }

    this._modelCache.set(artId, holder);
    return holder;
  }

  _resize() {
    if (!this._renderer || !this._canvasHost) return;
    const w = Math.max(180, this._canvasHost.clientWidth || 320);
    const h = Math.max(180, this._canvasHost.clientHeight || 320);
    this._renderer.setSize(w, h, false);
    this._camera.aspect = w / h;
    this._camera.updateProjectionMatrix();
  }

  open(artifact) {
    if (!artifact || !artifact.id) return;
    this._ensureDom();
    if (!this._overlay) return;

    this._titleEl.textContent = artifact.name || 'Артефакт';
    this._bonusEl.textContent = artifact.bonusText || '';
    this._descEl.textContent = artifact.description || 'Редкая коллекционная находка с золотых полей фермы.';

    this._overlay.classList.add('open');
    this._isOpen = true;

    try {
      this._ensureRenderer();
      this._pivot.clear();
      const holder = this._getOrBuildArtifactModel(artifact.id);
      this._pivot.add(holder);

      this._yaw = 0.35;
      this._pitch = 0.16;
      this._velYaw = 0;
      this._velPitch = 0;
      this._zoom = 1.0;
      this._idleTimer = 0;

      this._resize();
      this._lastTime = performance.now();
      this._startLoop();
    } catch (err) {
      console.warn('[ArtifactViewer3D] WebGL preview init fallback:', err);
    }
  }

  close() {
    if (!this._isOpen) return;
    this._isOpen = false;
    if (this._overlay) this._overlay.classList.remove('open');
    if (this._rafId) {
      cancelAnimationFrame(this._rafId);
      this._rafId = 0;
    }
    this._activePointers.clear();
    this._dragging = false;
  }

  _startLoop() {
    if (this._rafId) cancelAnimationFrame(this._rafId);
    const tick = (now) => {
      if (!this._isOpen) return;
      this._rafId = requestAnimationFrame(tick);
      const dt = Math.min(0.05, Math.max(0.001, (now - this._lastTime) * 0.001));
      this._lastTime = now;

      if (!this._dragging) {
        this._yaw += this._velYaw * dt;
        this._pitch = Math.max(-0.55, Math.min(0.75, this._pitch + this._velPitch * dt));
        const damp = Math.exp(-5.5 * dt);
        this._velYaw *= damp;
        this._velPitch *= damp;
        this._idleTimer += dt;
        if (this._idleTimer > 1.8) {
          this._yaw += 0.38 * dt;
        }
      }

      if (this._pivot) {
        this._pivot.rotation.y = this._yaw;
        this._pivot.rotation.x = this._pitch;
      }
      if (this._camera && this._renderer) {
        const w = this._canvasHost.clientWidth || 320;
        const h = this._canvasHost.clientHeight || 320;
        if (Math.abs(this._camera.aspect - w / h) > 0.02) this._resize();
        this._camera.position.set(0, 0.12, this._baseCamDist * this._zoom);
        this._camera.lookAt(0, 0, 0);
        this._renderer.render(this._scene, this._camera);
      }
    };
    this._rafId = requestAnimationFrame(tick);
  }
}

// Фабрика рендерера с 3-уровневой цепочкой fallback:
// auto -> WebGPURenderer (WebGPU) -> WebGPURenderer (forceWebGL / WebGL2 Node) -> Legacy WebGLRenderer

import * as THREE from 'three';

export const VALID_RENDERER_MODES = ['auto', 'webgpu', 'webgl2', 'legacy'];

export function parseRendererMode(searchStr = (typeof window !== 'undefined' ? window.location.search : '')) {
  try {
    const params = new URLSearchParams(searchStr || '');
    const raw = (params.get('renderer') || '').trim().toLowerCase();
    if (VALID_RENDERER_MODES.includes(raw)) return raw;
    return null;
  } catch (_) {
    return null;
  }
}

export function isPerfOverlayEnabled(searchStr = (typeof window !== 'undefined' ? window.location.search : '')) {
  try {
    const params = new URLSearchParams(searchStr || '');
    return params.get('perf') === '1' || params.get('perf') === 'true';
  } catch (_) {
    return false;
  }
}

function createLegacyWebGLRenderer(wantAntialias = true) {
  // v3.9.3: Пользователь сам управляет сглаживанием (MSAA) в Настройках графики.
  const attempts = wantAntialias
    ? [
        { antialias: true, powerPreference: 'high-performance' },
        { antialias: true, powerPreference: 'default', failIfMajorPerformanceCaveat: false },
        { antialias: false, powerPreference: 'default', failIfMajorPerformanceCaveat: false },
        { antialias: false }
      ]
    : [
        { antialias: false, powerPreference: 'high-performance' },
        { antialias: false, powerPreference: 'default', failIfMajorPerformanceCaveat: false },
        { antialias: false }
      ];
  let lastErr = null;
  for (const opts of attempts) {
    try {
      const r = new THREE.WebGLRenderer(opts);
      if (r && r.getContext()) return r;
    } catch (e) {
      lastErr = e;
    }
  }
  throw lastErr || new Error('WebGL не поддерживается текущим браузером.');
}

async function detectGpuName(renderer, isWebGPU) {
  try {
    if (isWebGPU) {
      const adapter = renderer?.backend?.adapter || (await navigator.gpu?.requestAdapter?.());
      const info = adapter?.info || (adapter?.requestAdapterInfo ? await adapter.requestAdapterInfo() : null);
      if (info) {
        const parts = [info.description, info.device, info.architecture, info.vendor].filter(Boolean);
        if (parts.length > 0) return parts[0];
      }
      return 'WebGPU Adapter';
    }
    const gl = renderer?.getContext?.() || renderer?.backend?.gl;
    if (gl) {
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      if (ext) {
        const name = gl.getParameter(ext.UNMASKED_RENDERER_WEBGL);
        if (name) return String(name);
      }
      const fallback = gl.getParameter(gl.RENDERER);
      if (fallback) return String(fallback);
    }
  } catch (_) {}
  return 'GPU';
}

function getCapabilitiesInfo(renderer, isNodeRenderer) {
  let maxAnisotropy = 4;
  let maxTextureSize = 2048;
  try {
    if (isNodeRenderer) {
      maxAnisotropy = renderer?.backend?.getMaxAnisotropy?.() || 8;
      const limits = renderer?.backend?.device?.limits;
      if (limits?.maxTextureDimension2D) {
        maxTextureSize = Math.min(4096, limits.maxTextureDimension2D);
      } else {
        const gl = renderer?.backend?.gl;
        if (gl) maxTextureSize = Math.min(4096, gl.getParameter(gl.MAX_TEXTURE_SIZE) || 2048);
      }
    } else {
      maxAnisotropy = renderer?.capabilities?.getMaxAnisotropy?.() || 4;
      maxTextureSize = renderer?.capabilities?.maxTextureSize || 2048;
    }
  } catch (_) {}
  return { maxAnisotropy, maxTextureSize };
}

async function tryInitWebGPURenderer(forceWebGL, antialias = true) {
  const webgpuMod = await import('three/webgpu');
  const WebGPURendererCtor = webgpuMod.WebGPURenderer;
  if (!WebGPURendererCtor) throw new Error('WebGPURenderer не найден в three/webgpu');

  if (!forceWebGL) {
    if (typeof navigator === 'undefined' || !navigator.gpu) {
      throw new Error('navigator.gpu недоступен');
    }
    const adapter = await navigator.gpu.requestAdapter();
    if (!adapter) throw new Error('WebGPU GPUAdapter не получен');
  }

  const renderer = new WebGPURendererCtor({
    antialias: Boolean(antialias),
    powerPreference: 'high-performance',
    forceWebGL: !!forceWebGL
  });
  await renderer.init();

  const actuallyWebGPU = !forceWebGL && !!renderer.backend?.isWebGPUBackend;
  return { renderer, webgpuMod, actuallyWebGPU };
}

export async function createRendererContext({
  mode = 'auto',
  container = null,
  shadowsEnabled = true,
  antialias = true,
  onDeviceLost = null,
  onDeviceRestored = null
} = {}) {
  const urlOverride = parseRendererMode();
  const requestedMode = VALID_RENDERER_MODES.includes(urlOverride || mode) ? (urlOverride || mode) : 'auto';
  const attempts = [];
  const errors = [];

  const ua = typeof navigator !== 'undefined' ? (navigator.userAgent || '') : '';
  const isMobile = /Android|iPhone|iPad|iPod|Mobile/i.test(ua);
  const isFirefoxMobile = /Firefox/i.test(ua) && /Android|Mobile/i.test(ua);
  const isAndroidWebView = /Android/i.test(ua) && /; wv\)/i.test(ua);

  if (requestedMode === 'legacy') {
    attempts.push('legacy');
  } else if (requestedMode === 'webgl2') {
    attempts.push('webgl2', 'legacy');
  } else if (isFirefoxMobile || isAndroidWebView) {
    // На Firefox Android / WebView без нативного WebGPU режим WebGPURenderer(forceWebGL)
    // может давать пустой прозрачный canvas — сразу используем нативный WebGLRenderer
    attempts.push('webgpu', 'legacy');
  } else {
    attempts.push('webgpu', 'webgl2', 'legacy');
  }

  let renderer = null;
  let webgpuMod = null;
  let tslMod = null;
  let backendId = 'legacy';

  for (const step of attempts) {
    try {
      if (step === 'webgpu') {
        const res = await tryInitWebGPURenderer(false, antialias);
        renderer = res.renderer;
        webgpuMod = res.webgpuMod;
        backendId = res.actuallyWebGPU ? 'webgpu' : 'webgl2';
        break;
      } else if (step === 'webgl2') {
        const res = await tryInitWebGPURenderer(true, antialias);
        renderer = res.renderer;
        webgpuMod = res.webgpuMod;
        backendId = 'webgl2';
        break;
      } else {
        renderer = createLegacyWebGLRenderer(Boolean(antialias));
        backendId = 'legacy';
        break;
      }
    } catch (err) {
      errors.push({ step, message: err?.message || String(err) });
      console.warn(`[RendererFactory] Путь "${step}" не удался:`, err?.message || err);
    }
  }

  if (!renderer) {
    const details = errors.map((e) => `${e.step}: ${e.message}`).join('; ');
    throw new Error(`Не удалось инициализировать 3D-рендерер (${details})`);
  }

  const isNodeRenderer = backendId === 'webgpu' || backendId === 'webgl2';
  const isWebGPU = backendId === 'webgpu';

  if (isNodeRenderer) {
    try {
      tslMod = await import('three/tsl');
    } catch (err) {
      console.warn('[RendererFactory] Ошибка загрузки three/tsl:', err);
    }
  }

  renderer.setSize(Math.max(1, window.innerWidth || 1), Math.max(1, window.innerHeight || 1));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;
  renderer.shadowMap.enabled = !!shadowsEnabled;
  renderer.shadowMap.type = (isNodeRenderer || isMobile) ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;

  if (container && renderer.domElement) {
    container.innerHTML = '';
    container.appendChild(renderer.domElement);
  }

  const gpuName = await detectGpuName(renderer, isWebGPU);
  const caps = getCapabilitiesInfo(renderer, isNodeRenderer);

  const backendLabels = {
    webgpu: 'WebGPU (TSL)',
    webgl2: 'WebGL2 (Node/TSL)',
    legacy: 'Legacy WebGL'
  };

  const canvas = renderer.domElement;
  if (canvas) {
    canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      onDeviceLost?.({ reason: 'webglcontextlost', message: 'Потерян контекст WebGL' });
    });
    canvas.addEventListener('webglcontextrestored', () => {
      onDeviceRestored?.({ reason: 'webglcontextrestored' });
    });
  }
  if (isWebGPU && renderer?.backend?.device?.lost) {
    renderer.backend.device.lost.then((info) => {
      if (info?.reason === 'destroyed') return;
      onDeviceLost?.({
        reason: info?.reason || 'device-lost',
        message: info?.message || 'GPU-устройство WebGPU сброшено'
      });
    }).catch(() => {});
  }

  return {
    renderer,
    webgpuMod,
    tslMod,
    requestedMode,
    backendId,
    backendLabel: backendLabels[backendId] || backendId,
    gpuName,
    isNodeRenderer,
    isWebGPU,
    maxAnisotropy: caps.maxAnisotropy,
    maxTextureSize: caps.maxTextureSize,
    fallbackErrors: errors,

    getRenderInfo() {
      const info = this.renderer?.info || {};
      const render = info.render || {};
      return {
        calls: render.calls ?? render.drawCalls ?? 0,
        triangles: render.triangles ?? 0,
        backendLabel: this.backendLabel,
        gpuName: this.gpuName
      };
    },

    setAnimationLoop(fn) {
      if (typeof this.renderer.setAnimationLoop === 'function') {
        this.renderer.setAnimationLoop(fn);
      } else {
        const tick = (now) => {
          this._rafId = requestAnimationFrame(tick);
          fn(now);
        };
        this._rafId = requestAnimationFrame(tick);
      }
    },

    stopAnimationLoop() {
      if (typeof this.renderer.setAnimationLoop === 'function') {
        this.renderer.setAnimationLoop(null);
      } else if (this._rafId) {
        cancelAnimationFrame(this._rafId);
        this._rafId = null;
      }
    },

    async dispose() {
      this.stopAnimationLoop();
      try {
        await this.renderer?.dispose?.();
      } catch (_) {}
    }
  };
}

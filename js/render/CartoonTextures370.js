import * as THREE from 'three';

/**
 * Загрузчик предвыпеченных 512×512 мультяшных текстур v3.7.0 (assets/textures/v370/*.webp).
 * Полностью совместим с WebGPU/TSL, WebGL2, Legacy WebGL и headless Node-тестами.
 */
export function createTextures370(versionTag = '3.7.0') {
  const isBrowser = typeof document !== 'undefined' && typeof Image !== 'undefined';
  const loader = isBrowser ? new THREE.TextureLoader() : null;
  const baseCache = new Map();
  const repCache = new Map();

  function get(prefix, texId, rep = null) {
    if (!texId || texId <= 0) return null;
    const baseKey = `${prefix}_t${texId}`;
    let base = baseCache.get(baseKey);
    if (!base) {
      if (loader) {
        const url = `./assets/textures/v370/${baseKey}.webp?v=${versionTag}`;
        base = loader.load(url);
        base.colorSpace = THREE.SRGBColorSpace;
        base.wrapS = THREE.RepeatWrapping;
        base.wrapT = THREE.RepeatWrapping;
        base.flipY = true;
      } else {
        base = new THREE.DataTexture(new Uint8Array([225, 200, 155, 255]), 1, 1);
        base.needsUpdate = true;
      }
      baseCache.set(baseKey, base);
    }

    const rx = rep?.[0] ?? 1;
    const ry = rep?.[1] ?? 1;
    if (rx === 1 && ry === 1) return base;

    const rKey = `${baseKey}_${rx}_${ry}`;
    if (repCache.has(rKey)) return repCache.get(rKey);
    const cloned = base.clone();
    cloned.wrapS = THREE.RepeatWrapping;
    cloned.wrapT = THREE.RepeatWrapping;
    cloned.repeat.set(rx, ry);
    cloned.needsUpdate = true;
    repCache.set(rKey, cloned);
    return cloned;
  }

  const matCache = new Map();

  function createMatFactory(makeMat, prefix) {
    return function mat370(colorHex, texId = 0, opts = {}) {
      const rx = opts.rep?.[0] ?? 1;
      const ry = opts.rep?.[1] ?? 1;
      const side = opts.doubleSide ? THREE.DoubleSide : THREE.FrontSide;
      const op = opts.opacity !== undefined ? opts.opacity : 1.0;
      const em = opts.emissive !== undefined ? opts.emissive : -1;
      const emI = opts.emissiveIntensity ?? 0.65;
      const fl = opts.flags ?? 0;
      const key = `${texId > 0 ? prefix : 'solid'}|${colorHex}|${texId}|${rx}x${ry}|${side}|${op}|${em}|${emI}|${fl}`;
      if (matCache.has(key)) return matCache.get(key);

      const map = texId > 0 ? get(prefix, texId, opts.rep) : null;
      let created;
      if (fl === 1 || fl === 3) {
        // Светящееся стекло/огонёк (unlit BasicMaterial, безопасно и для WebGPU, и для Legacy WebGL)
        created = new THREE.MeshBasicMaterial({
          color: colorHex,
          map: map || null,
          side,
          transparent: op < 0.999,
          opacity: op,
        });
      } else if (op < 0.999) {
        created = new THREE.MeshLambertMaterial({
          color: colorHex,
          map: map || null,
          transparent: true,
          opacity: op,
          side,
          depthWrite: false,
        });
        created.userData.isTranslucent370 = true;
      } else {
        const matOpts = {
          color: colorHex,
          map: map || null,
          side,
          usePbr: false,
        };
        if (opts.emissive !== undefined) {
          matOpts.emissive = opts.emissive;
          matOpts.emissiveIntensity = emI;
        }
        created = makeMat(matOpts);
      }
      matCache.set(key, created);
      return created;
    };
  }

  return {
    get,
    createMatFactory,
    dispose() {
      for (const t of repCache.values()) t?.dispose?.();
      for (const t of baseCache.values()) t?.dispose?.();
      repCache.clear();
      baseCache.clear();
      matCache.clear();
    },
  };
}

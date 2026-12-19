// Мощные TSL-шейдеры мультяшной графики v1.4.0 (WebGPU + WebGL2 Node) + GLSL-фоллбэки:
// 1. Мультяшный небесный купол со стилизованными лучами солнца и тёплой дымкой у горизонта
// 2. Почва с анти-тайлингом, грунтовыми колеями от хаба и плывущими тенями облаков
// 3. Пшеница (обычная и золотая) + полевые цветы: Z-up нормали + ветер + раздвигание + волна среза + обводка
// 4. Универсальный Toon + Rim + Emissive материал
// 5. Мягкие частицы, 3D-росчерк косы и наземная дуга предпросмотра среза

import * as THREE from 'three';

const _pbrMaterialRegistry = [];

export function setGlobalParallaxPbr(enabled) {
  const scale = enabled ? 1.0 : 0.0;
  for (let i = 0; i < _pbrMaterialRegistry.length; i++) {
    const entry = _pbrMaterialRegistry[i];
    if (entry.mat?.normalScale) {
      entry.mat.normalScale.set(entry.baseScale * scale, entry.baseScale * scale);
    }
  }
}

export function createCartoonSkyMaterial(rendererCtx) {
  const zenithCol = new THREE.Color('#1d86ec');
  const midSkyCol = new THREE.Color('#63c5ff');
  const horizonCol = new THREE.Color('#fff2c9');
  const sunDirVec = new THREE.Vector3(0.48, 0.72, 0.50).normalize();
  const sunColorCol = new THREE.Color('#fff9d6');

  if (rendererCtx?.isNodeRenderer && rendererCtx.webgpuMod?.MeshBasicNodeMaterial && rendererCtx.tslMod) {
    try {
      const { MeshBasicNodeMaterial } = rendererCtx.webgpuMod;
      const {
        uniform, positionLocal, normalize, clamp, mix, smoothstep,
        dot, max, pow, floor, sin, cos, length, float, vec3
      } = rendererCtx.tslMod;

      const uZenith = uniform(zenithCol);
      const uMidSky = uniform(midSkyCol);
      const uHorizon = uniform(horizonCol);
      const uSunDir = uniform(sunDirVec);
      const uSunColor = uniform(sunColorCol);
      const uTime = uniform(0.0);

      const dir = normalize(positionLocal);
      const h = clamp(dir.y, 0.0, 1.0);
      const hSoft = mix(h, floor(h.mul(10.0)).div(10.0), 0.14);
      const lowGrad = mix(uHorizon, uMidSky, smoothstep(0.0, 0.24, hSoft));
      let skyBase = mix(lowGrad, uZenith, smoothstep(0.20, 0.78, hSoft));

      const sunN = normalize(uSunDir);
      // Строго > 0.0001, чтобы pow(cosT, ...) никогда не давал NaN/чёрное небо на мобильном WebGL2
      const cosT = max(dot(dir, sunN), 0.0001);

      // Ночью солнце уходит под горизонт — тёплая дымка, лучи и диск солнца плавно исчезают
      const sunUp = smoothstep(-0.08, 0.18, sunN.y);

      // Мягкая тёплая дымка строго у самого горизонта (корректный порядок edge0 < edge1!)
      const horizonBand = float(1.0).sub(smoothstep(0.0, 0.20, h));
      const sunHazeBias = float(0.32).add(cosT.mul(cosT).mul(0.68));
      const warmHazeCol = mix(uHorizon, vec3(1.0, 0.90, 0.66), 0.48);
      skyBase = mix(skyBase, warmHazeCol, horizonBand.mul(sunHazeBias).mul(0.30).mul(sunUp));

      // Стилизованные лучи солнца без atan2 (безопасная радиальная проекция вокруг солнца)
      const delta = dir.sub(sunN.mul(cosT));
      const dLen = max(length(delta), 0.001);
      const dN = delta.div(dLen);
      const raysA = sin(dN.x.mul(7.0).add(dN.y.mul(5.0)).add(uTime.mul(0.16))).mul(0.5).add(0.5);
      const raysB = cos(dN.y.mul(8.5).sub(dN.z.mul(6.0)).sub(uTime.mul(0.11))).mul(0.5).add(0.5);
      const rayPattern = smoothstep(0.45, 0.88, raysA.mul(0.6).add(raysB.mul(0.4)));
      const rayCone = smoothstep(0.68, 0.96, cosT).mul(float(1.0).sub(smoothstep(0.986, 0.996, cosT)));
      const rayHeightMask = smoothstep(-0.02, 0.14, dir.y);
      const sunBeams = rayPattern.mul(rayCone).mul(rayHeightMask).mul(0.22);

      const sunHalo = smoothstep(0.90, 0.992, cosT).mul(0.26).add(pow(cosT, 10.0).mul(0.20));
      const sunDisc = smoothstep(0.9962, 0.9978, cosT).mul(1.3);

      const material = new MeshBasicNodeMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        fog: false
      });
      material.colorNode = skyBase.add(uSunColor.mul(sunHalo.add(sunDisc).add(sunBeams)).mul(sunUp));
      return { material, isTSL: true, uniforms: { uZenith, uMidSky, uHorizon, uSunDir, uSunColor, uTime } };
    } catch (err) {
      console.warn('[TSLShaders] Sky fallback:', err);
    }
  }

  const uniforms = {
    uZenith: { value: zenithCol },
    uMidSky: { value: midSkyCol },
    uHorizon: { value: horizonCol },
    uSunDir: { value: sunDirVec },
    uSunColor: { value: sunColorCol },
    uTime: { value: 0.0 }
  };

  const material = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms,
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uZenith;
      uniform vec3 uMidSky;
      uniform vec3 uHorizon;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform float uTime;
      varying vec3 vDir;
      void main() {
        vec3 d = normalize(vDir);
        float h = clamp(d.y, 0.0, 1.0);
        vec3 col = mix(uHorizon, uMidSky, smoothstep(0.0, 0.24, h));
        col = mix(col, uZenith, smoothstep(0.20, 0.78, h));
        vec3 sDir = normalize(uSunDir);
        float cosT = max(dot(d, sDir), 0.0001);

        float sunUp = smoothstep(-0.08, 0.18, sDir.y);

        float horizonBand = 1.0 - smoothstep(0.0, 0.20, h);
        float sunHazeBias = 0.32 + cosT * cosT * 0.68;
        vec3 warmHaze = mix(uHorizon, vec3(1.0, 0.90, 0.66), 0.48);
        col = mix(col, warmHaze, horizonBand * sunHazeBias * 0.30 * sunUp);

        vec3 delta = d - sDir * cosT;
        vec3 dN = delta / max(length(delta), 0.001);
        float rA = sin(dN.x * 7.0 + dN.y * 5.0 + uTime * 0.16) * 0.5 + 0.5;
        float rB = cos(dN.y * 8.5 - dN.z * 6.0 - uTime * 0.11) * 0.5 + 0.5;
        float rayPat = smoothstep(0.45, 0.88, rA * 0.6 + rB * 0.4);
        float rayCone = smoothstep(0.68, 0.96, cosT) * (1.0 - smoothstep(0.986, 0.996, cosT));
        float beams = rayPat * rayCone * smoothstep(-0.02, 0.14, d.y) * 0.22;

        float halo = smoothstep(0.90, 0.992, cosT) * 0.26 + pow(cosT, 10.0) * 0.20;
        float disc = smoothstep(0.9962, 0.9978, cosT) * 1.3;
        col += uSunColor * (halo + disc + beams) * sunUp;
        gl_FragColor = vec4(col, 1.0);
      }
    `
  });
  return { material, isTSL: false, uniforms };
}

export function createCartoonTerrainMaterial(rendererCtx, textures) {
  if (rendererCtx?.isNodeRenderer && rendererCtx.webgpuMod?.MeshLambertNodeMaterial && rendererCtx.tslMod) {
    try {
      const { MeshLambertNodeMaterial } = rendererCtx.webgpuMod;
      const {
        Fn, uniform, texture, positionWorld, cameraPosition, vec2, vec3, float,
        sin, dot, floor, fract, mix, smoothstep, length, abs, min, max, clamp, pow, normalize
      } = rendererCtx.tslMod;

      const uTime = uniform(0.0);
      const uCloudShadowStrength = uniform(1.0);
      const uParallaxStrength = uniform(1.0);

      const hash2 = Fn(([p]) => fract(sin(dot(p, vec2(127.1, 311.7))).mul(43758.5453123)));
      const vnoise = Fn(([p]) => {
        const i = floor(p);
        const f = fract(p);
        const u = f.mul(f).mul(vec2(3.0, 3.0).sub(f.mul(2.0)));
        return mix(
          mix(hash2(i), hash2(i.add(vec2(1.0, 0.0))), u.x),
          mix(hash2(i.add(vec2(0.0, 1.0))), hash2(i.add(vec2(1.0, 1.0))), u.x),
          u.y
        );
      });

      const wp = positionWorld;
      const distCenter = length(wp.xz);
      const n1 = vnoise(wp.xz.mul(0.045));
      const n2 = vnoise(wp.xz.mul(0.11).add(vec2(13.7, 9.2)));
      const macro = n1.mul(0.65).add(n2.mul(0.35));
      const macroToon = mix(macro, floor(macro.mul(4.0)).div(4.0), 0.42);

      // Маски зон вычисляются до POM, чтобы параллакс плавно затухал на границе брусчатки и пашни
      const hubMask = float(1.0).sub(smoothstep(13.2, 15.6, distCenter.add(n2.sub(0.5).mul(1.6))));
      const outerGrassMask = smoothstep(88.0, 97.0, distCenter.add(n1.sub(0.5).mul(4.0)));

      // Offset-Limited POM (LearnOpenGL + SIGGRAPH Practical POM):
      // дистанционное и угловое затухание полностью убирают «ступеньки», двоение и муар под острым углом
      const viewVec = cameraPosition.sub(wp);
      const camDist = length(viewVec);
      const viewDir = viewVec.div(max(camDist, 0.001));
      const distFade = float(1.0).sub(smoothstep(6.0, 16.5, camDist));
      const angleFade = smoothstep(0.18, 0.54, viewDir.y);
      const hubPomFade = smoothstep(0.08, 0.68, hubMask);
      const viewSlope = viewDir.xz.div(max(viewDir.y, 0.62));

      const baseSoilUv = wp.xz.mul(0.15);
      const baseCobbleUv = wp.xz.mul(0.24);

      let soilUv = baseSoilUv;
      let cobbleUv = baseCobbleUv;

      // Быстрый 1-шаговый Offset-Limited параллакс для борозд пашни
      if (textures.soil?.userData?.pbr?.heightMap) {
        const soilPom = distFade.mul(angleFade).mul(float(1.0).sub(hubMask)).mul(uParallaxStrength);
        const hS = texture(textures.soil.userData.pbr.heightMap, baseSoilUv).r;
        soilUv = baseSoilUv.sub(viewSlope.mul(float(1.0).sub(hS)).mul(0.013).mul(soilPom));
      }

      // 3-шаговый интерполированный Offset-Limited POM для объёмной брусчатки хаба
      if (textures.cobble?.userData?.pbr?.heightMap) {
        const cobblePom = distFade.mul(angleFade).mul(hubPomFade).mul(uParallaxStrength);
        const maxOffset = viewSlope.mul(0.022).mul(cobblePom);
        const cHeightTex = textures.cobble.userData.pbr.heightMap;
        const depth0 = float(1.0).sub(texture(cHeightTex, baseCobbleUv).r);
        const depth1 = float(1.0).sub(texture(cHeightTex, baseCobbleUv.sub(maxOffset.mul(0.5))).r);
        const depth2 = float(1.0).sub(texture(cHeightTex, baseCobbleUv.sub(maxOffset)).r);

        const diff1 = float(0.5).sub(depth1);
        const diff2 = float(1.0).sub(depth2);
        const tHitA = clamp(depth0.div(max(depth0.add(diff1), 0.001)), 0.0, 1.0).mul(0.5);
        const negDiff1 = diff1.negate();
        const tHitB = float(0.5).add(clamp(negDiff1.div(max(negDiff1.add(diff2), 0.001)), 0.0, 1.0).mul(0.5));
        const hitFirstHalf = smoothstep(-0.02, 0.02, diff1);
        const tHit = mix(tHitB, tHitA, hitFirstHalf);
        cobbleUv = baseCobbleUv.sub(maxOffset.mul(tHit));
      }

      const soilSample = texture(textures.soil, soilUv).rgb;
      const cobbleSample = texture(textures.cobble, cobbleUv).rgb;

      // Мягкий мультяшный рельеф по сглаженным картам нормалей (без белесого GGX-блика на почве)
      let soilRelief = float(1.0);
      let cobbleRelief = float(1.0);
      let cobbleSheen = vec3(0.0, 0.0, 0.0);
      const sunL = normalize(vec3(0.48, 0.72, 0.50));

      if (textures.soil?.userData?.pbr?.normalMap) {
        const sn = texture(textures.soil.userData.pbr.normalMap, soilUv).rgb.mul(2.0).sub(1.0);
        const sWorldN = normalize(vec3(sn.x, max(sn.z, 0.35), sn.y));
        const sDot = clamp(dot(sWorldN, sunL), 0.0, 1.0);
        soilRelief = mix(float(1.0), mix(float(0.86), float(1.12), sDot), uParallaxStrength.mul(0.75));
      }

      if (textures.cobble?.userData?.pbr?.normalMap) {
        const cn = texture(textures.cobble.userData.pbr.normalMap, cobbleUv).rgb.mul(2.0).sub(1.0);
        const cWorldN = normalize(vec3(cn.x, max(cn.z, 0.35), cn.y));
        const cDot = clamp(dot(cWorldN, sunL), 0.0, 1.0);
        cobbleRelief = mix(float(1.0), mix(float(0.80), float(1.14), cDot), uParallaxStrength.mul(0.85));
        const halfVec = normalize(sunL.add(viewDir));
        const specAmt = pow(max(dot(cWorldN, halfVec), 0.0001), 16.0).mul(0.08).mul(uParallaxStrength).mul(distFade);
        cobbleSheen = vec3(1.0, 0.96, 0.86).mul(specAmt);
      }

      const trackNS = float(1.0).sub(smoothstep(1.3, 2.9, abs(wp.x.add(sin(wp.z.mul(0.08)).mul(2.2)))));
      const trackEW = float(1.0).sub(smoothstep(1.3, 2.9, abs(wp.z.add(sin(wp.x.mul(0.08)).mul(2.2)))));
      const trackMask = min(float(1.0), trackNS.add(trackEW)).mul(smoothstep(13.5, 18.0, distCenter)).mul(float(1.0).sub(smoothstep(84.0, 92.0, distCenter)));

      const soilTinted = soilSample.mul(mix(vec3(0.90, 0.88, 0.82), vec3(1.10, 1.06, 0.98), macroToon)).mul(soilRelief);
      const dirtTrackCol = vec3(0.76, 0.61, 0.41).mul(mix(0.92, 1.08, n2));
      const grassColor = mix(vec3(0.38, 0.70, 0.25), vec3(0.51, 0.80, 0.31), macroToon);
      const cobbleLit = cobbleSample.mul(cobbleRelief).add(cobbleSheen);

      let groundCol = mix(soilTinted, dirtTrackCol, trackMask.mul(0.62));
      groundCol = mix(groundCol, grassColor, outerGrassMask);
      groundCol = mix(groundCol, cobbleLit, hubMask);

      const cloudUv = wp.xz.mul(0.017).add(vec2(uTime.mul(-0.022), uTime.mul(0.008)));
      const cloudN = vnoise(cloudUv).mul(0.65).add(vnoise(cloudUv.mul(2.1).add(vec2(4.2, 7.1))).mul(0.35));
      const cloudShadow = smoothstep(0.52, 0.72, cloudN).mul(0.22).mul(uCloudShadowStrength);
      groundCol = groundCol.mul(float(1.0).sub(cloudShadow));

      const mat = new MeshLambertNodeMaterial();
      mat.colorNode = groundCol;
      return { material: mat, isTSL: true, uniforms: { uTime, uCloudShadowStrength, uParallaxStrength } };
    } catch (err) {
      console.warn('[TSLShaders] Terrain TSL fallback:', err);
    }
  }

  const fallback = new THREE.MeshLambertMaterial({
    map: textures.soil
  });
  textures.soil.repeat.set(32, 32);
  return {
    material: fallback,
    isTSL: false,
    uniforms: { uTime: { value: 0 }, uCloudShadowStrength: { value: 1 }, uParallaxStrength: { value: 1 } }
  };
}

/**
 * TSL-шейдер пшеницы v1.4.0:
 * - Обычная и золотая пшеница с отдельной текстурой и сиянием
 * - Плавное пригибание от игрока + радиальная «волна среза» (uCutWavePos / uCutWaveTime)
 */
export function createWheatFieldMaterial(rendererCtx, textures, { isGolden = false } = {}) {
  const initPlayerPos = new THREE.Vector3(0, 0, 0);
  const initCutWavePos = new THREE.Vector3(0, 0, 0);
  const initSunDir = new THREE.Vector3(0.48, 0.72, 0.50).normalize();
  const wheatTex = isGolden && textures.goldenWheat ? textures.goldenWheat : textures.wheat;

  if (rendererCtx?.isNodeRenderer && rendererCtx.webgpuMod?.MeshToonNodeMaterial && rendererCtx.tslMod) {
    try {
      const { MeshToonNodeMaterial } = rendererCtx.webgpuMod;
      const {
        uniform, texture, uv, positionLocal, positionWorld, normalWorld, cameraPosition,
        vec3, float, sin, cos, mix, clamp, smoothstep,
        dot, pow, length, normalize, abs
      } = rendererCtx.tslMod;

      const uTime = uniform(0.0);
      const uWindStrength = uniform(1.0);
      const uOutlineStrength = uniform(1.0);
      const uCloudShadowStrength = uniform(1.0);
      const uPlayerPos = uniform(initPlayerPos);
      const uPushRadius = uniform(1.85);
      const uSunDir = uniform(initSunDir);
      const uSunsetWarmth = uniform(0.0);
      const uCutWavePos = uniform(initCutWavePos);
      const uCutWaveTime = uniform(-10.0);
      const uCutWaveStrength = uniform(1.0);

      const hFactor = clamp(positionLocal.y.div(1.55), 0.0, 1.0);
      const bendWeight = pow(hFactor, 1.42);

      const wp = positionWorld;
      const wavePhase1 = wp.x.mul(0.22).add(wp.z.mul(0.17)).add(uTime.mul(2.35));
      const wavePhase2 = wp.x.mul(0.52).sub(wp.z.mul(0.38)).add(uTime.mul(3.5));
      const gust = sin(wp.x.mul(0.075).add(wp.z.mul(0.06)).sub(uTime.mul(1.15))).mul(0.5).add(0.5);

      const windX = sin(wavePhase1).mul(0.18).add(cos(wavePhase2).mul(0.055)).mul(float(0.75).add(gust.mul(0.65))).mul(uWindStrength);
      const windZ = cos(wavePhase1.mul(0.85)).mul(0.14).add(sin(wavePhase2).mul(0.045)).mul(uWindStrength);

      // Плавное раздвигание вокруг игрока
      const toStalk = wp.xz.sub(uPlayerPos.xz);
      const distPlayer = length(toStalk).add(0.001);
      const pushMask = float(1.0).sub(smoothstep(0.28, uPushRadius.mul(1.18), distPlayer));
      const pushDir = toStalk.div(distPlayer);
      const pushX = pushDir.x.mul(pushMask).mul(0.88);
      const pushZ = pushDir.y.mul(pushMask).mul(0.88);

      // Радиальная «волна среза» от удара косы/техники
      const waveAge = uTime.sub(uCutWaveTime);
      const waveActive = smoothstep(0.0, 0.05, waveAge).mul(float(1.0).sub(smoothstep(0.15, 0.85, waveAge)));
      const toWave = wp.xz.sub(uCutWavePos.xz);
      const distWave = length(toWave).add(0.001);
      const waveRadius = waveAge.mul(8.5).add(0.9);
      const waveRing = float(1.0).sub(smoothstep(0.0, 2.35, abs(distWave.sub(waveRadius))));
      const waveAmp = waveRing.mul(waveActive).mul(uCutWaveStrength).mul(0.74);
      const waveDir = toWave.div(distWave);
      const waveX = waveDir.x.mul(waveAmp);
      const waveZ = waveDir.y.mul(waveAmp);

      const totalPushY = pushMask.mul(0.34).add(waveAmp.mul(0.26));

      const displacedPos = vec3(
        positionLocal.x.add(windX.add(pushX).add(waveX).mul(bendWeight)),
        positionLocal.y.sub(totalPushY.mul(bendWeight)),
        positionLocal.z.add(windZ.add(pushZ).add(waveZ).mul(bendWeight))
      );

      const rawN = normalize(normalWorld);
      const windTiltedUp = normalize(vec3(windX.mul(1.65), float(1.0), windZ.mul(1.65)));
      const stylizedN = normalize(mix(rawN, windTiltedUp, 0.72));

      const texCol = texture(wheatTex, uv()).rgb;
      const sunN = normalize(uSunDir);
      const windSunCatch = clamp(dot(stylizedN, sunN), 0.15, 1.0);
      const waveBright = mix(0.86, 1.18, windSunCatch.mul(0.65).add(gust.mul(hFactor).mul(0.35)));
      const baseAO = mix(0.76, 1.06, smoothstep(0.0, 0.38, hFactor));

      const cX = wp.x.mul(0.048).sub(uTime.mul(0.062));
      const cZ = wp.z.mul(0.042).add(uTime.mul(0.024));
      const cloudWave = sin(cX).mul(cos(cZ)).mul(0.5).add(0.5);
      const cloudShade = smoothstep(0.58, 0.84, cloudWave).mul(isGolden ? 0.10 : 0.22).mul(uCloudShadowStrength);

      const camVec = cameraPosition.sub(wp);
      const camDist = length(camVec);
      const nearOutlineFade = float(1.0).sub(smoothstep(16.0, 44.0, camDist));
      const V = normalize(camVec);
      const edgeDot = abs(dot(rawN, V));
      const rimOutline = smoothstep(0.45, 0.19, edgeDot).mul(nearOutlineFade).mul(uOutlineStrength).mul(0.76);

      const sunRim = smoothstep(0.30, 0.90, windSunCatch).mul(hFactor).mul(mix(0.16, 0.30, uSunsetWarmth));
      const rimTint = isGolden
        ? vec3(1.0, 0.92, 0.38)
        : mix(vec3(1.0, 0.94, 0.56), vec3(1.0, 0.72, 0.32), uSunsetWarmth);

      let litWheat = texCol.mul(waveBright).mul(baseAO).mul(float(1.0).sub(cloudShade)).add(rimTint.mul(sunRim));
      const inkColor = isGolden ? vec3(0.24, 0.12, 0.02) : vec3(0.12, 0.08, 0.04);

      if (isGolden) {
        const shimmer = sin(uTime.mul(3.4).add(wp.x.mul(0.7)).add(wp.z.mul(0.7))).mul(0.5).add(0.5);
        litWheat = litWheat.mul(float(1.08).add(shimmer.mul(0.16)));
      }

      const finalRgb = mix(litWheat, inkColor, clamp(rimOutline, 0.0, 0.84));

      const material = new MeshToonNodeMaterial({
        gradientMap: textures.gradientMap,
        side: THREE.DoubleSide
      });
      material.positionNode = displacedPos;
      material.colorNode = finalRgb;

      if (isGolden) {
        const shimmerEm = sin(uTime.mul(3.4).add(wp.x.mul(0.7)).add(wp.z.mul(0.7))).mul(0.5).add(0.5);
        material.emissiveNode = vec3(1.0, 0.80, 0.18).mul(float(0.24).add(hFactor.mul(0.38)).add(shimmerEm.mul(0.18)));
      } else {
        material.emissiveNode = rimTint.mul(sunRim.mul(0.52));
      }

      return {
        material,
        isTSL: true,
        uniforms: {
          uTime, uWindStrength, uOutlineStrength, uCloudShadowStrength,
          uPlayerPos, uPushRadius, uSunDir, uSunsetWarmth,
          uCutWavePos, uCutWaveTime, uCutWaveStrength
        }
      };
    } catch (err) {
      console.warn('[TSLShaders] Wheat TSL fallback:', err);
    }
  }

  const fallback = new THREE.MeshToonMaterial({
    map: wheatTex,
    gradientMap: textures.gradientMap,
    emissive: isGolden ? new THREE.Color(0xffb703) : new THREE.Color(0x000000),
    emissiveIntensity: isGolden ? 0.42 : 0,
    side: THREE.DoubleSide
  });
  return {
    material: fallback,
    isTSL: false,
    uniforms: {
      uTime: { value: 0 },
      uWindStrength: { value: 1 },
      uOutlineStrength: { value: 1 },
      uCloudShadowStrength: { value: 1 },
      uPlayerPos: { value: initPlayerPos },
      uPushRadius: { value: 1.85 },
      uSunDir: { value: initSunDir },
      uSunsetWarmth: { value: 0 },
      uCutWavePos: { value: initCutWavePos },
      uCutWaveTime: { value: -10.0 },
      uCutWaveStrength: { value: 1.0 }
    }
  };
}

/**
 * TSL-шейдер полевых цветов (красные маки и синие васильки среди пшеницы) с синхронным ветром и волной среза.
 */
export function createWildflowerMaterial(rendererCtx, textures) {
  const initPlayerPos = new THREE.Vector3(0, 0, 0);
  const initCutWavePos = new THREE.Vector3(0, 0, 0);

  if (rendererCtx?.isNodeRenderer && rendererCtx.webgpuMod?.MeshToonNodeMaterial && rendererCtx.tslMod) {
    try {
      const { MeshToonNodeMaterial } = rendererCtx.webgpuMod;
      const {
        uniform, positionLocal, positionWorld, vec3, float,
        sin, cos, clamp, smoothstep, pow, length, abs
      } = rendererCtx.tslMod;

      const uTime = uniform(0.0);
      const uWindStrength = uniform(1.0);
      const uPlayerPos = uniform(initPlayerPos);
      const uPushRadius = uniform(1.85);
      const uCutWavePos = uniform(initCutWavePos);
      const uCutWaveTime = uniform(-10.0);
      const uCutWaveStrength = uniform(1.0);

      const hFactor = clamp(positionLocal.y.div(1.05), 0.0, 1.0);
      const bend = pow(hFactor, 1.4);
      const wp = positionWorld;
      const phase = wp.x.mul(0.24).add(wp.z.mul(0.19)).add(uTime.mul(2.45));
      const windX = sin(phase).mul(0.16).mul(uWindStrength);
      const windZ = cos(phase.mul(0.88)).mul(0.12).mul(uWindStrength);

      const toStalk = wp.xz.sub(uPlayerPos.xz);
      const distPlayer = length(toStalk).add(0.001);
      const pushMask = float(1.0).sub(smoothstep(0.25, uPushRadius.mul(1.15), distPlayer));
      const pushDir = toStalk.div(distPlayer);

      const waveAge = uTime.sub(uCutWaveTime);
      const waveActive = smoothstep(0.0, 0.05, waveAge).mul(float(1.0).sub(smoothstep(0.15, 0.85, waveAge)));
      const toWave = wp.xz.sub(uCutWavePos.xz);
      const distWave = length(toWave).add(0.001);
      const waveRing = float(1.0).sub(smoothstep(0.0, 2.35, abs(distWave.sub(waveAge.mul(8.5).add(0.9)))));
      const waveAmp = waveRing.mul(waveActive).mul(uCutWaveStrength).mul(0.65);
      const waveDir = toWave.div(distWave);

      const mat = new MeshToonNodeMaterial({
        gradientMap: textures.gradientMap,
        vertexColors: true,
        side: THREE.DoubleSide
      });
      mat.positionNode = vec3(
        positionLocal.x.add(windX.add(pushDir.x.mul(pushMask).mul(0.8)).add(waveDir.x.mul(waveAmp)).mul(bend)),
        positionLocal.y.sub(pushMask.mul(0.28).add(waveAmp.mul(0.22)).mul(bend)),
        positionLocal.z.add(windZ.add(pushDir.y.mul(pushMask).mul(0.8)).add(waveDir.y.mul(waveAmp)).mul(bend))
      );

      return {
        material: mat,
        isTSL: true,
        uniforms: { uTime, uWindStrength, uPlayerPos, uPushRadius, uCutWavePos, uCutWaveTime, uCutWaveStrength }
      };
    } catch (err) {
      console.warn('[TSLShaders] Wildflower TSL fallback:', err);
    }
  }

  const fallback = new THREE.MeshToonMaterial({
    gradientMap: textures.gradientMap,
    vertexColors: true,
    side: THREE.DoubleSide
  });
  return {
    material: fallback,
    isTSL: false,
    uniforms: {
      uTime: { value: 0 },
      uWindStrength: { value: 1 },
      uPlayerPos: { value: initPlayerPos },
      uPushRadius: { value: 1.85 },
      uCutWavePos: { value: initCutWavePos },
      uCutWaveTime: { value: -10.0 },
      uCutWaveStrength: { value: 1.0 }
    }
  };
}

export function createCartoonMaterial(rendererCtx, textures, {
  color = 0xffffff,
  map = null,
  emissive = 0x000000,
  emissiveIntensity = 0,
  rimColor = 0xfff2cc,
  rimStrength = 0.22,
  normalStrength = 1.1,
  usePbr = true,
  side = THREE.FrontSide
} = {}) {
  const pbr = usePbr !== false ? (map?.userData?.pbr || null) : null;
  const effNormalScale = normalStrength * 0.52;

  if (rendererCtx?.isNodeRenderer && rendererCtx.tslMod && rendererCtx.webgpuMod?.MeshToonNodeMaterial) {
    try {
      const { MeshToonNodeMaterial } = rendererCtx.webgpuMod;
      const {
        positionWorld, normalWorld, cameraPosition,
        normalize, dot, clamp, float, pow, smoothstep, color: tslColor
      } = rendererCtx.tslMod;

      const matOpts = {
        color,
        map: map || null,
        gradientMap: textures.gradientMap,
        side
      };
      if (pbr?.normalMap?.isTexture) {
        matOpts.normalMap = pbr.normalMap;
        matOpts.normalScale = new THREE.Vector2(effNormalScale, effNormalScale);
      }

      const mat = new MeshToonNodeMaterial(matOpts);
      if (pbr?.normalMap?.isTexture) {
        _pbrMaterialRegistry.push({ mat, baseScale: effNormalScale });
      }

      if (rimStrength > 0 || emissiveIntensity > 0) {
        const V = normalize(cameraPosition.sub(positionWorld));
        const N = normalize(normalWorld);
        const fresnel = pow(float(1.0).sub(clamp(dot(N, V), 0.001, 1.0)), 3.2);
        const rimStep = smoothstep(0.45, 0.72, fresnel).mul(rimStrength);
        const baseEm = tslColor(emissive).mul(emissiveIntensity);
        mat.emissiveNode = baseEm.add(tslColor(rimColor).mul(rimStep));
      }
      return mat;
    } catch (err) {
      console.warn('[TSLShaders] CartoonMaterial fallback:', err);
    }
  }

  const toonOpts = {
    color,
    map: map || null,
    emissive,
    emissiveIntensity,
    gradientMap: textures.gradientMap,
    side
  };
  if (pbr?.normalMap?.isTexture) {
    toonOpts.normalMap = pbr.normalMap;
    toonOpts.normalScale = new THREE.Vector2(effNormalScale, effNormalScale);
  }
  const toonMat = new THREE.MeshToonMaterial(toonOpts);
  if (pbr?.normalMap?.isTexture) {
    _pbrMaterialRegistry.push({ mat: toonMat, baseScale: effNormalScale });
  }
  return toonMat;
}

let _softCircleTex = null;

export function createSoftParticleMaterial(rendererCtx, tintHex = 0xfff8e6, opacity = 0.85) {
  if (rendererCtx?.isNodeRenderer && rendererCtx.webgpuMod?.MeshBasicNodeMaterial && rendererCtx.tslMod) {
    try {
      const { MeshBasicNodeMaterial } = rendererCtx.webgpuMod;
      const { uv, length, smoothstep, positionWorld, cameraPosition, color, float } = rendererCtx.tslMod;

      const distUv = length(uv().sub(0.5));
      const circleMask = float(1.0).sub(smoothstep(0.14, 0.5, distUv));
      const camDist = length(cameraPosition.sub(positionWorld));
      const nearFade = smoothstep(0.8, 2.5, camDist);

      const mat = new MeshBasicNodeMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide
      });
      mat.colorNode = color(tintHex);
      mat.opacityNode = circleMask.mul(nearFade).mul(float(opacity));
      return mat;
    } catch (err) {
      console.warn('[TSLShaders] Particle TSL fallback:', err);
    }
  }

  if (!_softCircleTex && typeof document !== 'undefined') {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(32, 32, 4, 32, 32, 30);
    g.addColorStop(0.0, 'rgba(255,255,255,1.0)');
    g.addColorStop(0.45, 'rgba(255,255,255,0.85)');
    g.addColorStop(0.82, 'rgba(255,255,255,0.22)');
    g.addColorStop(1.0, 'rgba(255,255,255,0.0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    _softCircleTex = new THREE.CanvasTexture(c);
    _softCircleTex.colorSpace = THREE.SRGBColorSpace;
  }

  return new THREE.MeshBasicMaterial({
    color: tintHex,
    map: _softCircleTex || null,
    transparent: true,
    opacity,
    alphaTest: 0.02,
    depthWrite: false,
    side: THREE.DoubleSide
  });
}

export function createSlashArcMaterial(rendererCtx) {
  const initColor = new THREE.Color('#fff4b8');
  if (rendererCtx?.isNodeRenderer && rendererCtx.webgpuMod?.MeshBasicNodeMaterial && rendererCtx.tslMod) {
    try {
      const { MeshBasicNodeMaterial } = rendererCtx.webgpuMod;
      const { uniform, uv, smoothstep, mix, vec3, float, abs } = rendererCtx.tslMod;

      const uProgress = uniform(0.0);
      const uColor = uniform(initColor);
      const uOpacity = uniform(0.0);

      const u = uv().x;
      const v = uv().y;

      const head = smoothstep(uProgress.sub(0.55), uProgress, u);
      const tail = float(1.0).sub(smoothstep(uProgress, uProgress.add(0.14), u));
      const radialEdge = float(1.0).sub(smoothstep(0.32, 0.50, abs(v.sub(0.5))));
      const inkRim = smoothstep(0.30, 0.44, abs(v.sub(0.5)));

      const col = mix(uColor, vec3(0.14, 0.09, 0.05), inkRim.mul(0.8));
      const alpha = head.mul(tail).mul(radialEdge).mul(uOpacity);

      const mat = new MeshBasicNodeMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide
      });
      mat.colorNode = col;
      mat.opacityNode = alpha;
      mat.emissiveNode = uColor.mul(alpha.mul(0.9));
      return { material: mat, uniforms: { uProgress, uColor, uOpacity } };
    } catch (err) {
      console.warn('[TSLShaders] SlashArc TSL fallback:', err);
    }
  }

  const uOpacity = { value: 0 };
  const uProgress = { value: 0 };
  const uColor = { value: initColor };
  const mat = new THREE.MeshBasicMaterial({
    color: initColor,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    side: THREE.DoubleSide
  });
  return { material: mat, uniforms: { uProgress, uColor, uOpacity }, isLegacy: true };
}

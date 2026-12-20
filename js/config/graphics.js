// Конфигурация графики v1.5.0: чанковый LOD, PBR/Parallax рельеф, селективный Bloom (MRT), тени облаков, время суток.

export const GRAPHICS_PRESETS = {
  low: {
    id: 'low',
    label: 'Низкие',
    renderScale: 0.75,
    maxDpr: 1.0,
    shadows: false,
    shadowMapSize: 1024,
    outlines: true,
    outlineThickness: 0.9,
    wheatDensity: 'low',
    wheatCountTarget: 6500,
    windQuality: 'simple',
    particles: 'low',
    clouds: true,
    cloudShadows: false,
    bloom: false,
    parallaxPbr: false,
    viewDistance: 140
  },
  medium: {
    id: 'medium',
    label: 'Средние',
    renderScale: 1.0,
    maxDpr: 1.5,
    antialias: true,
    shadows: true,
    shadowMapSize: 1024,
    outlines: true,
    outlineThickness: 1.0,
    wheatDensity: 'medium',
    wheatCountTarget: 11000,
    windQuality: 'full',
    particles: 'medium',
    clouds: true,
    cloudShadows: true,
    bloom: false,
    parallaxPbr: false,
    viewDistance: 175
  },
  high: {
    id: 'high',
    label: 'Высокие',
    renderScale: 1.0,
    maxDpr: 1.5,
    shadows: true,
    shadowMapSize: 2048,
    outlines: true,
    outlineThickness: 1.0,
    wheatDensity: 'high',
    wheatCountTarget: 16500,
    windQuality: 'full',
    particles: 'high',
    clouds: true,
    cloudShadows: true,
    bloom: true,
    parallaxPbr: true,
    viewDistance: 210
  },
  ultra: {
    id: 'ultra',
    label: 'Ультра',
    renderScale: 1.0,
    maxDpr: 1.65,
    shadows: true,
    shadowMapSize: 2048,
    outlines: true,
    outlineThickness: 1.05,
    wheatDensity: 'ultra',
    wheatCountTarget: 23000,
    windQuality: 'full',
    particles: 'high',
    clouds: true,
    cloudShadows: true,
    bloom: true,
    parallaxPbr: true,
    viewDistance: 250
  }
};

export const WHEAT_DENSITY_COUNTS = {
  low: 6500,
  medium: 11000,
  high: 16500,
  ultra: 23000
};

export function detectIsTouchDevice() {
  if (typeof window === 'undefined') return false;
  return (
    'ontouchstart' in window ||
    (typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0) ||
    window.matchMedia?.('(pointer: coarse)')?.matches === true
  );
}

export function createDefaultSettings(isTouch = detectIsTouchDevice()) {
  const presetKey = isTouch ? 'medium' : 'high';
  const preset = GRAPHICS_PRESETS[presetKey];
  return {
    preset: presetKey,
    rendererMode: 'auto',
    renderScale: preset.renderScale,
    maxDpr: preset.maxDpr,
    antialias: preset.antialias,
    adaptiveDpr: false,
    shadows: preset.shadows,
    shadowMapSize: preset.shadowMapSize,
    outlines: preset.outlines,
    outlineThickness: preset.outlineThickness,
    wheatDensity: preset.wheatDensity,
    windQuality: preset.windQuality,
    particles: preset.particles,
    clouds: preset.clouds,
    cloudShadows: preset.cloudShadows,
    bloom: preset.bloom,
    parallaxPbr: preset.parallaxPbr,
    timeOfDay: 'auto',
    weatherMode: 'auto',
    fov: isTouch ? 72 : 68,
    sensitivity: isTouch ? 1.15 : 1.0,
    showFps: false,
    mobileControlsMode: 'auto',
    joystickSize: 1.0,
    joystickOpacity: 0.85,
    swapMobileHands: false,
    uiScale: 1.0,
    cameraShake: true,
    haptics: true,
    sfxVolume: 0.85,
    musicVolume: 0.45,
    audioMuted: false
  };
}

export function sanitizeSettings(raw, isTouch = detectIsTouchDevice()) {
  const def = createDefaultSettings(isTouch);
  if (!raw || typeof raw !== 'object') return def;
  const validPresets = Object.keys(GRAPHICS_PRESETS);
  const validModes = ['auto', 'webgpu', 'webgl2', 'legacy'];
  const validDensities = Object.keys(WHEAT_DENSITY_COUNTS);

  return {
    preset: validPresets.includes(raw.preset) ? raw.preset : def.preset,
    rendererMode: validModes.includes(raw.rendererMode) ? raw.rendererMode : def.rendererMode,
    renderScale: clampNum(raw.renderScale, 0.5, 1.5, def.renderScale),
    maxDpr: clampNum(raw.maxDpr, 0.75, 2.5, def.maxDpr),
    antialias: typeof raw.antialias === 'boolean' ? raw.antialias : def.antialias,
    adaptiveDpr: typeof raw.adaptiveDpr === 'boolean' ? raw.adaptiveDpr : def.adaptiveDpr,
    shadows: typeof raw.shadows === 'boolean' ? raw.shadows : def.shadows,
    shadowMapSize: [512, 1024, 1536, 2048].includes(Number(raw.shadowMapSize)) ? Number(raw.shadowMapSize) : def.shadowMapSize,
    outlines: typeof raw.outlines === 'boolean' ? raw.outlines : def.outlines,
    outlineThickness: clampNum(raw.outlineThickness, 0.5, 1.8, def.outlineThickness),
    wheatDensity: validDensities.includes(raw.wheatDensity) ? raw.wheatDensity : def.wheatDensity,
    windQuality: ['off', 'simple', 'full'].includes(raw.windQuality) ? raw.windQuality : def.windQuality,
    particles: ['off', 'low', 'medium', 'high'].includes(raw.particles) ? raw.particles : def.particles,
    clouds: typeof raw.clouds === 'boolean' ? raw.clouds : def.clouds,
    cloudShadows: typeof raw.cloudShadows === 'boolean' ? raw.cloudShadows : def.cloudShadows,
    bloom: typeof raw.bloom === 'boolean' ? raw.bloom : def.bloom,
    parallaxPbr: typeof raw.parallaxPbr === 'boolean' ? raw.parallaxPbr : def.parallaxPbr,
    timeOfDay: ['auto', 'day', 'sunset', 'evening'].includes(raw.timeOfDay) ? raw.timeOfDay : def.timeOfDay,
    fov: clampNum(raw.fov, 55, 95, def.fov),
    sensitivity: clampNum(raw.sensitivity, 0.3, 2.5, def.sensitivity),
    showFps: typeof raw.showFps === 'boolean' ? raw.showFps : def.showFps,
    joystickSize: clampNum(raw.joystickSize, 0.75, 1.35, def.joystickSize),
    joystickOpacity: clampNum(raw.joystickOpacity, 0.35, 1.0, def.joystickOpacity),
    swapMobileHands: typeof raw.swapMobileHands === 'boolean' ? raw.swapMobileHands : def.swapMobileHands,
    mobileControlsMode: ['auto', 'always', 'off'].includes(raw.mobileControlsMode) ? raw.mobileControlsMode : def.mobileControlsMode,
    uiScale: clampNum(raw.uiScale, 0.85, 1.15, def.uiScale),
    cameraShake: typeof raw.cameraShake === 'boolean' ? raw.cameraShake : def.cameraShake,
    haptics: typeof raw.haptics === 'boolean' ? raw.haptics : def.haptics,
    sfxVolume: clampNum(raw.sfxVolume, 0, 1, def.sfxVolume),
    musicVolume: clampNum(raw.musicVolume, 0, 1, def.musicVolume),
    audioMuted: typeof raw.audioMuted === 'boolean' ? raw.audioMuted : def.audioMuted
  };
}

export function applyPresetToSettings(currentSettings, presetId) {
  const p = GRAPHICS_PRESETS[presetId];
  if (!p) return currentSettings;
  return {
    ...currentSettings,
    preset: p.id,
    renderScale: p.renderScale,
    maxDpr: p.maxDpr,
    antialias: p.antialias,
    shadows: p.shadows,
    shadowMapSize: p.shadowMapSize,
    outlines: p.outlines,
    outlineThickness: p.outlineThickness,
    wheatDensity: p.wheatDensity,
    windQuality: p.windQuality,
    particles: p.particles,
    clouds: p.clouds,
    cloudShadows: p.cloudShadows,
    bloom: p.bloom,
    parallaxPbr: p.parallaxPbr
  };
}

function clampNum(v, min, max, fallback) {
  const n = Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

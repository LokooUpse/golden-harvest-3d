/**
 * SoundManager.js
 * Менеджер живого звука для «Золотая Жатва 3D» (Web Audio API).
 * Только настоящие записанные фоли, UI-сэмплы и шаги — без синтезатора.
 */

const AUDIO_BASE = './assets/audio/';

export const AMP_BUILTIN_TRACKS = [
  {
    id: 'your_success',
    name: 'Your Success',
    subtitle: 'Drumless Playback',
    url: './assets/audio/amp/your_success.mp3'
  },
  {
    id: 'summer_funk_128',
    name: 'Summer Funk',
    subtitle: 'No Drums · 128 BPM',
    url: './assets/audio/amp/summer_funk_128.mp3'
  },
  {
    id: 'groovy_day_115',
    name: 'Groovy Day',
    subtitle: 'No Drums · 115 BPM',
    url: './assets/audio/amp/groovy_day_115.mp3'
  }
];

export const SOUND_MANIFEST = {
  // Поле и жатва (One Shelf Studio)
  harvest_snip: { file: 'harvest_snip.mp3', vol: 0.72, jitter: 0.09, cooldown: 65 },
  harvest_pop: { file: 'harvest_pop.mp3', vol: 0.68, jitter: 0.1, cooldown: 70 },
  harvest_soft: { file: 'harvest_soft.mp3', vol: 0.78, jitter: 0.06, cooldown: 90 },
  harvest_pluck: { file: 'harvest_pluck.mp3', vol: 0.76, jitter: 0.07, cooldown: 90 },
  bale_pack: { file: 'bale_pack.mp3', vol: 0.8, jitter: 0.06, cooldown: 100 },
  mow_swing: { file: 'mow_swing.mp3', vol: 0.48, jitter: 0.08, cooldown: 120 },
  tool_chop: { file: 'tool_chop.mp3', vol: 0.72, jitter: 0.07, cooldown: 120 },
  craft_tap: { file: 'craft_tap.mp3', vol: 0.78, jitter: 0.05, cooldown: 90 },
  coin_pouch: { file: 'coin_pouch.mp3', vol: 0.78, jitter: 0.05, cooldown: 90 },
  journal_open: { file: 'journal_open.mp3', vol: 0.75, jitter: 0.03, cooldown: 140 },
  shop_open: { file: 'shop_open.mp3', vol: 0.65, jitter: 0.03, cooldown: 180 },
  bag_zip: { file: 'bag_zip.mp3', vol: 0.72, jitter: 0.04, cooldown: 120 },
  slot_tick: { file: 'slot_tick.mp3', vol: 0.58, jitter: 0.05, cooldown: 60 },
  ui_wood_click: { file: 'ui_wood_click.mp3', vol: 0.62, jitter: 0.04, cooldown: 55 },

  // Джинглы и события фермы (One Shelf Studio)
  oven_ready: { file: 'oven_ready.mp3', vol: 0.62, jitter: 0.02, cooldown: 220 },
  order_complete: { file: 'order_complete.mp3', vol: 0.72, jitter: 0.0, cooldown: 400 },
  recipe_unlock: { file: 'recipe_unlock.mp3', vol: 0.7, jitter: 0.0, cooldown: 400 },
  artifact_found: { file: 'artifact_found.mp3', vol: 0.78, jitter: 0.0, cooldown: 500 },
  level_up: { file: 'level_up.mp3', vol: 0.74, jitter: 0.0, cooldown: 500 },
  sunrise_stinger: { file: 'sunrise_stinger.mp3', vol: 0.42, jitter: 0.0, cooldown: 5000 },

  // Мультяшный уютный интерфейс (Case Portman Audio)
  ui_btn: { file: 'ui_btn.mp3', vol: 0.56, jitter: 0.04, cooldown: 55, ui: true },
  ui_confirm: { file: 'ui_confirm.mp3', vol: 0.62, jitter: 0.02, cooldown: 80, ui: true },
  ui_cancel: { file: 'ui_cancel.mp3', vol: 0.56, jitter: 0.02, cooldown: 80, ui: true },
  ui_menu_open: { file: 'ui_menu_open.mp3', vol: 0.58, jitter: 0.02, cooldown: 120, ui: true },
  ui_menu_close: { file: 'ui_menu_close.mp3', vol: 0.54, jitter: 0.02, cooldown: 120, ui: true },
  ui_purchase: { file: 'ui_purchase.mp3', vol: 0.72, jitter: 0.02, cooldown: 140, ui: true },
  ui_sell: { file: 'ui_sell.mp3', vol: 0.72, jitter: 0.03, cooldown: 120, ui: true },
  ui_currency: { file: 'ui_currency.mp3', vol: 0.64, jitter: 0.05, cooldown: 90, ui: true },
  ui_success: { file: 'ui_success.mp3', vol: 0.68, jitter: 0.0, cooldown: 160, ui: true },
  ui_failure: { file: 'ui_failure.mp3', vol: 0.64, jitter: 0.02, cooldown: 180, ui: true },
  ui_warning: { file: 'ui_warning.mp3', vol: 0.62, jitter: 0.0, cooldown: 240, ui: true },
  ui_unlock: { file: 'ui_unlock.mp3', vol: 0.72, jitter: 0.0, cooldown: 200, ui: true },
  ui_pause: { file: 'ui_pause.mp3', vol: 0.55, jitter: 0.0, cooldown: 140, ui: true },
  ui_unpause: { file: 'ui_unpause.mp3', vol: 0.55, jitter: 0.0, cooldown: 140, ui: true },

  // Живые шаги и прыжки (nebula audio)
  step_grass_1: { file: 'step_grass_1.mp3', vol: 0.34, jitter: 0.06, cooldown: 140 },
  step_grass_2: { file: 'step_grass_2.mp3', vol: 0.34, jitter: 0.06, cooldown: 140 },
  step_grass_3: { file: 'step_grass_3.mp3', vol: 0.34, jitter: 0.06, cooldown: 140 },
  step_grass_4: { file: 'step_grass_4.mp3', vol: 0.34, jitter: 0.06, cooldown: 140 },
  step_grass_5: { file: 'step_grass_5.mp3', vol: 0.34, jitter: 0.06, cooldown: 140 },
  step_dirt_1: { file: 'step_dirt_1.mp3', vol: 0.36, jitter: 0.06, cooldown: 140 },
  step_dirt_2: { file: 'step_dirt_2.mp3', vol: 0.36, jitter: 0.06, cooldown: 140 },
  step_dirt_3: { file: 'step_dirt_3.mp3', vol: 0.36, jitter: 0.06, cooldown: 140 },
  step_dirt_4: { file: 'step_dirt_4.mp3', vol: 0.36, jitter: 0.06, cooldown: 140 },
  step_dirt_5: { file: 'step_dirt_5.mp3', vol: 0.36, jitter: 0.06, cooldown: 140 },
  jump_grass: { file: 'jump_grass.mp3', vol: 0.44, jitter: 0.05, cooldown: 160 },
  jump_dirt: { file: 'jump_dirt.mp3', vol: 0.46, jitter: 0.05, cooldown: 160 },

  // Живые акустические сэмплы винтажной ударной установки 70-х (CC0, Gogodze Seventies)
  drum_kick: { file: 'drum_kick.mp3', vol: 0.94, jitter: 0.02, cooldown: 28 },
  drum_snare: { file: 'drum_snare.mp3', vol: 0.90, jitter: 0.03, cooldown: 28 },
  drum_hat_closed: { file: 'drum_hat_closed.mp3', vol: 0.72, jitter: 0.03, cooldown: 25 },
  drum_crash: { file: 'drum_crash.mp3', vol: 0.80, jitter: 0.02, cooldown: 40 },
  drum_ride: { file: 'drum_ride.mp3', vol: 0.74, jitter: 0.02, cooldown: 32 },
  drum_tom_high: { file: 'drum_tom_high.mp3', vol: 0.86, jitter: 0.025, cooldown: 28 },
  drum_tom_mid: { file: 'drum_tom_mid.mp3', vol: 0.86, jitter: 0.025, cooldown: 28 },
  drum_tom_low: { file: 'drum_tom_low.mp3', vol: 0.90, jitter: 0.025, cooldown: 28 }
};

const CORE_PRELOAD = [
  'ui_btn', 'ui_confirm', 'ui_cancel', 'ui_menu_open', 'ui_menu_close',
  'harvest_snip', 'harvest_pop', 'harvest_soft', 'mow_swing', 'bale_pack',
  'coin_pouch', 'ui_purchase', 'ui_sell', 'ui_failure',
  'step_grass_1', 'step_grass_2', 'step_grass_3',
  'step_dirt_1', 'step_dirt_2', 'step_dirt_3'
];

export class SoundManager {
  constructor(initialSettings = {}) {
    this.ctx = null;
    this.masterGain = null;
    this.sfxGain = null;
    this.musicGain = null;

    this.buffers = new Map();
    this.loading = new Map();
    this.lastPlayedAt = new Map();

    this.sfxVolume = clamp01(initialSettings.sfxVolume ?? 0.85);
    this.musicVolume = clamp01(initialSettings.musicVolume ?? 0.45);
    this.muted = Boolean(initialSettings.audioMuted);

    this._unlocked = false;
    this._preloadedAll = false;
    this._lastGrassStep = -1;
    this._lastDirtStep = -1;

    // Готовность под фоновую акустическую музыку
    this._musicTracks = [];
    this._musicIndex = 0;
    this._radioEnabled = true;
    this._radioTrackNames = [
      'Золотая нива · 91.4 FM',
      'Полевой драйв · 98.6 FM',
      'Вечерний закат · 104.2 FM'
    ];
    this._musicEl = null;
    this._musicSource = null;
    this._musicStarted = false;

    // Плеер минусовок усилителя HARVEST 100 (строгое взаимоисключение с радио)
    this.ampGain = null;
    this.ampAnalyser = null;
    this._ampFreqData = null;
    this._ampTracks = AMP_BUILTIN_TRACKS.map((t) => ({ ...t }));
    this._ampIndex = 0;
    this._ampPlaying = false;
    this._ampLoop = true;
    this._ampVolume = 0.78;
    this._ampEl = null;
    this._ampSource = null;
    this._ampPulseSmoothed = 0;
    this._onRadioStoppedByAmp = null;
    this._onAmpStateChange = null;

    if (typeof window !== 'undefined') {
      this._bindUnlockListeners();
      document.addEventListener?.('visibilitychange', () => {
        if (this._musicEl) {
          if (document.hidden) {
            this._musicEl.pause();
          } else if (this._musicStarted && this._radioEnabled && !this.muted && this.musicVolume > 0.005) {
            this._musicEl.play().catch(() => {});
          }
        }
        if (this._ampEl) {
          if (document.hidden) {
            this._ampEl.pause();
          } else if (this._ampPlaying && !this.muted && this._ampVolume > 0.005) {
            this._ampEl.play().catch(() => {});
          }
        }
      });
    }
  }

  _bindUnlockListeners() {
    const unlock = () => {
      this.unlock();
    };
    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('keydown', unlock, { passive: true });
    window.addEventListener('touchstart', unlock, { passive: true });
  }

  _ensureContext() {
    if (typeof window === 'undefined') return null;
    if (this.ctx) return this.ctx;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;

    try {
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();
      this.ampGain = this.ctx.createGain();
      if (typeof this.ctx.createAnalyser === 'function') {
        this.ampAnalyser = this.ctx.createAnalyser();
        this.ampAnalyser.fftSize = 256;
        this.ampAnalyser.smoothingTimeConstant = 0.76;
        this._ampFreqData = new Uint8Array(this.ampAnalyser.frequencyBinCount);
      }

      this.sfxGain.connect(this.masterGain);
      this.musicGain.connect(this.masterGain);
      if (this.ampAnalyser) {
        this.ampGain.connect(this.ampAnalyser);
        this.ampAnalyser.connect(this.masterGain);
      } else {
        this.ampGain.connect(this.masterGain);
      }
      this.masterGain.connect(this.ctx.destination);
      this._applyGains();
      return this.ctx;
    } catch {
      return null;
    }
  }

  unlock() {
    const ctx = this._ensureContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    if (!this._unlocked) {
      this._unlocked = true;
      this.preloadCore();
    }
    if (this._musicTracks.length > 0 && this._radioEnabled && (!this._musicStarted || this._musicEl?.paused) && !this.muted && this.musicVolume > 0.005) {
      this._startMusicPlayback();
    }
  }

  applySettings(settings = {}) {
    if (typeof settings.sfxVolume === 'number') this.sfxVolume = clamp01(settings.sfxVolume);
    if (typeof settings.musicVolume === 'number') this.musicVolume = clamp01(settings.musicVolume);
    if (typeof settings.audioMuted === 'boolean') this.muted = settings.audioMuted;
    this._applyGains();

    if (!this._musicEl && this._unlocked && this._radioEnabled && this._musicTracks.length > 0 && !this.muted && this.musicVolume > 0.005) {
      this._startMusicPlayback();
    } else if (this._musicEl) {
      if (!this._musicSource) {
        this._musicEl.volume = this.muted ? 0 : this.musicVolume;
      }
      if (this.muted || !this._radioEnabled || this.musicVolume <= 0.005) {
        this._musicEl.pause();
      } else if (!document.hidden && (this._musicStarted || this._unlocked)) {
        this._musicEl.play().then(() => { this._musicStarted = true; }).catch(() => {});
      }
    }

    if (this._ampEl) {
      if (!this._ampSource) {
        this._ampEl.volume = this.muted ? 0 : this._ampVolume;
      }
      if (this.muted || !this._ampPlaying || this._ampVolume <= 0.005) {
        this._ampEl.pause();
      } else if (!document.hidden) {
        this._ampEl.play().catch(() => {});
      }
    }
  }

  setMenuDucking(amount) {
    const next = Math.max(0, Math.min(1, Number(amount) || 0));
    if (Math.abs(next - (this._menuDuck || 0)) < 0.004) return;
    this._menuDuck = next;
    this._applyGains();
  }

  _applyGains() {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const worldScale = 1 - (this._menuDuck || 0) * 0.58;
    this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 1, now, 0.02);
    this.sfxGain.gain.setTargetAtTime(this.sfxVolume, now, 0.02);
    this.musicGain.gain.setTargetAtTime(this.musicVolume * worldScale, now, 0.08);
    if (this.ampGain) {
      this.ampGain.gain.setTargetAtTime(this._ampVolume * worldScale, now, 0.08);
    }
    if (this._ampEl && !this._ampSource) {
      this._ampEl.volume = this.muted ? 0 : Math.max(0, Math.min(1, this._ampVolume * worldScale));
    }
  }


  preloadDrumKit() {
    const keys = [
      'drum_kick', 'drum_snare', 'drum_hat_closed', 'drum_crash',
      'drum_ride', 'drum_tom_high', 'drum_tom_mid', 'drum_tom_low'
    ];
    for (const k of keys) this._loadBuffer(k);
  }

  _getDrumConfig(piece) {
    const map = {
      kick:     { key: 'drum_kick',       pan:  0.00, vol: 1.0 },
      snare:    { key: 'drum_snare',      pan: -0.16, vol: 1.0 },
      hat:      { key: 'drum_hat_closed', pan: -0.36, vol: 0.95 },
      crash:    { key: 'drum_crash',      pan: -0.30, vol: 0.96 },
      tom_high: { key: 'drum_tom_high',   pan: -0.14, vol: 0.98 },
      tom_mid:  { key: 'drum_tom_mid',    pan:  0.14, vol: 0.98 },
      tom_low:  { key: 'drum_tom_low',    pan:  0.30, vol: 1.0 },
      ride:     { key: 'drum_ride',       pan:  0.36, vol: 0.94 }
    };
    return map[piece] || null;
  }

  playDrum(piece) {
    const cfg = this._getDrumConfig(piece);
    if (!cfg) return;
    this.play(cfg.key, { volume: cfg.vol, pan: cfg.pan });
  }

  playDrumAt(piece, wx, wz, lx, lz, listenerYaw = 0) {
    const cfg = this._getDrumConfig(piece);
    if (!cfg) return;
    this.playAt(cfg.key, wx, wz, lx, lz, {
      volume: cfg.vol * 0.92,
      maxDist: 42,
      listenerYaw
    });
  }

  preloadCore() {
    for (const key of CORE_PRELOAD) {
      this._loadBuffer(key);
    }
    if (!this._preloadedAll && typeof window !== 'undefined') {
      this._preloadedAll = true;
      const idle = window.requestIdleCallback || ((fn) => setTimeout(fn, 600));
      idle(() => {
        for (const key of Object.keys(SOUND_MANIFEST)) {
          if (!this.buffers.has(key)) this._loadBuffer(key);
        }
      });
    }
  }

  async _loadBuffer(key) {
    if (this.buffers.has(key)) return this.buffers.get(key);
    if (this.loading.has(key)) return this.loading.get(key);
    const meta = SOUND_MANIFEST[key];
    const ctx = this._ensureContext();
    if (!meta || !ctx) return null;

    const promise = fetch(`${AUDIO_BASE}${meta.file}`)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.arrayBuffer();
      })
      .then((arr) => ctx.decodeAudioData(arr))
      .then((buf) => {
        this.buffers.set(key, buf);
        this.loading.delete(key);
        return buf;
      })
      .catch(() => {
        this.loading.delete(key);
        return null;
      });

    this.loading.set(key, promise);
    return promise;
  }

  /**
   * Проигрывает звук по ключу из SOUND_MANIFEST.
   * @param {string} key
   * @param {{ volume?: number, pitch?: number, pan?: number, bypassCooldown?: boolean }} [opts]
   */
  play(key, opts = {}) {
    if (this.muted || this.sfxVolume <= 0.005) return;
    const meta = SOUND_MANIFEST[key];
    if (!meta) return;

    const nowMs = performance.now();
    const cooldown = opts.bypassCooldown ? 0 : (meta.cooldown || 0);
    const prev = this.lastPlayedAt.get(key) || 0;
    if (cooldown > 0 && nowMs - prev < cooldown) return;
    this.lastPlayedAt.set(key, nowMs);

    const ctx = this._ensureContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    const cached = this.buffers.get(key);
    if (cached) {
      this._playBuffer(cached, meta, opts);
    } else {
      this._loadBuffer(key).then((buf) => {
        if (buf && !this.muted && this.sfxVolume > 0.005) {
          this._playBuffer(buf, meta, opts);
        }
      });
    }
  }

  _playBuffer(buffer, meta, opts) {
    if (!this.ctx || !this.sfxGain) return;
    try {
      const src = this.ctx.createBufferSource();
      src.buffer = buffer;

      const basePitch = opts.pitch ?? 1.0;
      const jitter = meta.jitter || 0;
      const rate = jitter > 0
        ? basePitch * (1 + (Math.random() * 2 - 1) * jitter)
        : basePitch;
      src.playbackRate.value = Math.max(0.55, Math.min(1.65, rate));

      const gainNode = this.ctx.createGain();
      const vol = (meta.vol ?? 0.7) * (opts.volume ?? 1.0);
      gainNode.gain.value = Math.max(0, Math.min(1.4, vol));

      if (typeof opts.pan === 'number' && Math.abs(opts.pan) > 0.02 && typeof this.ctx.createStereoPanner === 'function') {
        const panner = this.ctx.createStereoPanner();
        panner.pan.value = Math.max(-0.85, Math.min(0.85, opts.pan));
        src.connect(gainNode);
        gainNode.connect(panner);
        panner.connect(this.sfxGain);
      } else {
        src.connect(gainNode);
        gainNode.connect(this.sfxGain);
      }

      src.start(0);
    } catch {
      // Игнорируем разовые ошибки воспроизведения на мобильных браузерах
    }
  }

  /**
   * Проигрывает звук с учётом дистанции до слушателя (удобно для коопа).
   */
  playAt(key, wx, wz, lx, lz, opts = {}) {
    const dx = wx - lx;
    const dz = wz - lz;
    const dist = Math.hypot(dx, dz);
    const maxDist = opts.maxDist ?? 26;
    if (dist > maxDist) return;
    const atten = Math.max(0.08, 1 - dist / maxDist);
    const vol = (opts.volume ?? 1.0) * atten * atten;
    const yaw = opts.listenerYaw ?? 0;
    const rightDot = dx * Math.cos(yaw) - dz * Math.sin(yaw);
    const pan = Math.max(-0.75, Math.min(0.75, rightDot / 12));
    this.play(key, { ...opts, volume: vol, pan });
  }

  /**
   * Живой шаг по траве/полю или грунту без повторения одного и того же сэмпла подряд.
   * @param {'grass'|'dirt'} surface
   * @param {boolean} [running]
   */
  playFootstep(surface = 'grass', running = false) {
    const isDirt = surface === 'dirt';
    const last = isDirt ? this._lastDirtStep : this._lastGrassStep;
    let idx = Math.floor(Math.random() * 5);
    if (idx === last) idx = (idx + 1 + Math.floor(Math.random() * 4)) % 5;
    if (isDirt) this._lastDirtStep = idx;
    else this._lastGrassStep = idx;

    const key = `${isDirt ? 'step_dirt_' : 'step_grass_'}${idx + 1}`;
    this.play(key, {
      volume: running ? 1.15 : 0.85,
      pitch: running ? 1.08 : 0.98
    });
  }

  playLand(surface = 'grass') {
    this.play(surface === 'dirt' ? 'jump_dirt' : 'jump_grass', { volume: 0.95 });
  }

  /**
   * Озвучка кошения в зависимости от инструмента и наличия золотых колосьев.
   */
  playMowHit({ toolId = 'rusty_scythe', cutCount = 0, goldenCount = 0 } = {}) {
    if (cutCount <= 0) return;
    const isMachine = toolId === 'mini_tractor' || toolId === 'combine_harvester';
    const isHeavy = toolId === 'brushcutter' || toolId === 'golden_scythe';

    this.play('harvest_snip', {
      volume: isMachine ? 0.85 : 1.0,
      pitch: isMachine ? 0.92 : isHeavy ? 1.04 : 1.0
    });

    if (cutCount >= 3 || isMachine) {
      this.play('harvest_pop', {
        volume: Math.min(1.0, 0.55 + cutCount * 0.04),
        pitch: isMachine ? 0.96 : 1.02
      });
    }

    if (goldenCount > 0) {
      this.play('ui_currency', { volume: 0.72, pitch: 1.08 });
    }
  }

  playMowSwing(toolId = 'rusty_scythe') {
    if (toolId === 'mini_tractor' || toolId === 'combine_harvester') return;
    const pitch = toolId === 'brushcutter' ? 1.15 : toolId === 'golden_scythe' ? 1.08 : 0.96;
    this.play('mow_swing', { pitch, volume: 0.85 });
  }

  /**
   * Подключает плейлист акустических треков (если добавлены в assets/audio/music/).
   * @param {string[]} trackUrls
   */
  getRadioTracks() {
    const count = Math.max(this._musicTracks.length, this._radioTrackNames.length);
    const out = [];
    for (let i = 0; i < count; i++) {
      out.push({
        index: i,
        name: this._radioTrackNames[i] || `Волна #${i + 1}`,
        url: this._musicTracks[i] || null
      });
    }
    return out;
  }

  getRadioState() {
    return {
      isOn: Boolean(this._radioEnabled && !this.muted),
      trackIndex: this._musicIndex || 0,
      trackCount: Math.max(1, this._musicTracks.length || this._radioTrackNames.length),
      volume: this.musicVolume
    };
  }

  setRadioPower(isOn) {
    this._radioEnabled = Boolean(isOn);
    if (!this._radioEnabled) {
      if (this._musicEl) this._musicEl.pause();
    } else {
      if (this._ampPlaying) this.stopAmp();
      if (this._musicTracks.length > 0 && !this.muted && this.musicVolume > 0.005) {
        this._startMusicPlayback();
      }
    }
    return this.getRadioState();
  }

  setRadioTrack(index, autoPlay = true) {
    const total = Math.max(1, this._musicTracks.length || this._radioTrackNames.length);
    const nextIdx = ((Math.floor(Number(index) || 0) % total) + total) % total;
    this._musicIndex = nextIdx;
    if (autoPlay) {
      this._radioEnabled = true;
      if (this._ampPlaying) this.stopAmp();
    }
    if (this._musicEl && this._musicTracks[nextIdx]) {
      this._musicEl.src = this._musicTracks[nextIdx];
      this._musicEl.currentTime = 0;
      if (this._radioEnabled && !this.muted && this.musicVolume > 0.005 && (typeof document === 'undefined' || !document.hidden)) {
        this._musicEl.play().then(() => { this._musicStarted = true; }).catch(() => {});
      }
    } else if (this._radioEnabled && this._musicTracks.length > 0 && !this.muted && this.musicVolume > 0.005) {
      this._startMusicPlayback();
    }
    return this.getRadioState();
  }

  setRadioVolume(vol) {
    const v = clamp01(vol);
    this.applySettings({ musicVolume: v });
    return this.getRadioState();
  }

  setMusicTracks(trackUrls = []) {
    this._musicTracks = Array.isArray(trackUrls) ? trackUrls.filter(Boolean) : [];
    this._musicIndex = 0;
    if (this._musicTracks.length > 0 && this._unlocked && !this.muted && this.musicVolume > 0.005) {
      this._startMusicPlayback();
    }
  }

  _startMusicPlayback() {
    if (typeof window === 'undefined' || this._musicTracks.length === 0) return;
    const ctx = this._ensureContext();
    if (!ctx) return;

    if (!this._musicEl) {
      this._musicEl = new Audio();
      this._musicEl.crossOrigin = 'anonymous';
      this._musicEl.preload = 'auto';
      this._musicEl.addEventListener('ended', () => {
        this._musicIndex = (this._musicIndex + 1) % this._musicTracks.length;
        this._musicEl.src = this._musicTracks[this._musicIndex];
        if (!this.muted && this.musicVolume > 0.005 && !document.hidden) {
          this._musicEl.play().catch(() => {});
        }
      });
      try {
        this._musicSource = ctx.createMediaElementSource(this._musicEl);
        this._musicSource.connect(this.musicGain);
      } catch {
        // Fallback: прямое управление громкостью элемента
        this._musicEl.volume = this.musicVolume;
      }
    }

    if (!this._musicEl.src) {
      this._musicEl.src = this._musicTracks[this._musicIndex];
    }
    if (!document.hidden) {
      this._musicEl.play().then(() => {
        this._musicStarted = true;
      }).catch(() => {
        this._musicStarted = false;
      });
    }
  }

  // ===== Плеер минусовок усилителя HARVEST 100 =====
  setAmpCallbacks({ onRadioStoppedByAmp = null, onAmpStateChange = null } = {}) {
    this._onRadioStoppedByAmp = onRadioStoppedByAmp;
    this._onAmpStateChange = onAmpStateChange;
  }

  _stopRadioForAmp() {
    const wasOn = Boolean(this._radioEnabled);
    this._radioEnabled = false;
    this._musicStarted = false;
    if (this._musicEl) {
      try {
        this._musicEl.pause();
        this._musicEl.currentTime = 0;
      } catch {
        // ignore
      }
    }
    if (wasOn && typeof this._onRadioStoppedByAmp === 'function') {
      this._onRadioStoppedByAmp(this.getRadioState());
    }
  }

  _ensureAmpElement() {
    if (typeof window === 'undefined') return null;
    if (this._ampEl) return this._ampEl;
    const el = new Audio();
    el.crossOrigin = 'anonymous';
    el.preload = 'metadata';
    el.loop = this._ampLoop;
    el.addEventListener('ended', () => {
      if (this._ampLoop) {
        el.currentTime = 0;
        if (this._ampPlaying && !this.muted && !document.hidden) {
          el.play().catch(() => {});
        }
      } else {
        this._ampPlaying = false;
        this._onAmpStateChange?.(this.getAmpState());
      }
    });
    this._ampEl = el;
    const ctx = this._ensureContext();
    if (ctx && this.ampGain) {
      try {
        this._ampSource = ctx.createMediaElementSource(el);
        this._ampSource.connect(this.ampGain);
      } catch {
        this._ampSource = null;
        el.volume = this.muted ? 0 : this._ampVolume;
      }
    } else {
      el.volume = this.muted ? 0 : this._ampVolume;
    }
    return el;
  }

  getAmpTracks() {
    return this._ampTracks.map((t, index) => ({
      index,
      id: t.id,
      name: t.name,
      subtitle: t.subtitle || '',
      url: t.url,
      isCustom: Boolean(t.isCustom)
    }));
  }

  getAmpState() {
    const track = this._ampTracks[this._ampIndex] || null;
    return {
      isPlaying: Boolean(this._ampPlaying),
      trackIndex: this._ampIndex,
      trackCount: this._ampTracks.length,
      trackName: track?.name || 'Нет трека',
      trackSubtitle: track?.subtitle || '',
      loop: Boolean(this._ampLoop),
      volume: this._ampVolume
    };
  }

  playAmp() {
    if (this._ampTracks.length === 0) return this.getAmpState();
    this._stopRadioForAmp();
    this.unlock();
    this._ampPlaying = true;
    const el = this._ensureAmpElement();
    const tr = this._ampTracks[this._ampIndex];
    if (el && tr) {
      el.loop = this._ampLoop;
      if (el.dataset?.trackId !== tr.id) {
        el.src = tr.url;
        el.dataset.trackId = tr.id;
        el.currentTime = 0;
      }
      if (!this._ampSource) el.volume = this.muted ? 0 : this._ampVolume;
      if (typeof document === 'undefined' || !document.hidden) {
        el.play().catch(() => {});
      }
    }
    const st = this.getAmpState();
    this._onAmpStateChange?.(st);
    return st;
  }

  pauseAmp() {
    this._ampPlaying = false;
    if (this._ampEl) {
      try { this._ampEl.pause(); } catch {}
    }
    const st = this.getAmpState();
    this._onAmpStateChange?.(st);
    return st;
  }

  stopAmp() {
    this._ampPlaying = false;
    if (this._ampEl) {
      try {
        this._ampEl.pause();
        this._ampEl.currentTime = 0;
      } catch {}
    }
    const st = this.getAmpState();
    this._onAmpStateChange?.(st);
    return st;
  }

  toggleAmpPlay() {
    return this._ampPlaying ? this.pauseAmp() : this.playAmp();
  }

  selectAmpTrack(index, autoPlay = true) {
    const total = this._ampTracks.length;
    if (total === 0) return this.getAmpState();
    const nextIdx = ((Math.floor(Number(index) || 0) % total) + total) % total;
    const changed = nextIdx !== this._ampIndex;
    this._ampIndex = nextIdx;
    const tr = this._ampTracks[nextIdx];
    const el = this._ensureAmpElement();
    if (el && tr && (changed || el.dataset?.trackId !== tr.id)) {
      el.src = tr.url;
      el.dataset.trackId = tr.id;
      el.currentTime = 0;
    }
    if (autoPlay) {
      return this.playAmp();
    }
    const st = this.getAmpState();
    this._onAmpStateChange?.(st);
    return st;
  }

  setAmpLoop(loop) {
    this._ampLoop = Boolean(loop);
    if (this._ampEl) this._ampEl.loop = this._ampLoop;
    const st = this.getAmpState();
    this._onAmpStateChange?.(st);
    return st;
  }

  setAmpVolume(vol) {
    this._ampVolume = clamp01(vol);
    this._applyGains();
    if (this._ampEl && !this._ampSource) {
      this._ampEl.volume = this.muted ? 0 : this._ampVolume;
    }
    const st = this.getAmpState();
    this._onAmpStateChange?.(st);
    return st;
  }

  addCustomAmpTrack(file) {
    if (!file || typeof URL === 'undefined' || typeof URL.createObjectURL !== 'function') {
      return null;
    }
    const url = URL.createObjectURL(file);
    const cleanName = String(file.name || 'Свой трек').replace(/\.[^.]+$/, '').slice(0, 34);
    const entry = {
      id: `custom_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      name: cleanName || 'Свой трек',
      subtitle: 'Свой файл',
      url,
      isCustom: true
    };
    this._ampTracks.push(entry);
    const idx = this._ampTracks.length - 1;
    this.selectAmpTrack(idx, true);
    return { index: idx, track: entry, state: this.getAmpState() };
  }

  getAmpVisualState(dt = 0.016) {
    const active = Boolean(this._ampPlaying && !this.muted && this._ampVolume > 0.005);
    let targetPulse = 0;
    if (active) {
      let measured = 0;
      if (this.ampAnalyser && this._ampFreqData && this._ampEl && !this._ampEl.paused) {
        this.ampAnalyser.getByteFrequencyData(this._ampFreqData);
        // Низкочастотный диапазон (бас + бочка) для живой пульсации кабинета 4×12
        let sum = 0;
        const bins = Math.min(10, this._ampFreqData.length - 1);
        for (let i = 1; i <= bins; i++) sum += this._ampFreqData[i];
        measured = sum / (bins * 255);
      }
      if (measured > 0.02) {
        targetPulse = Math.min(1, Math.pow(measured * 1.45, 1.15));
      } else {
        // Плавный fallback-пульс, если браузер/headless не отдаёт FFT
        const t = (this._ampEl?.currentTime || (performance.now() * 0.001));
        targetPulse = 0.25 + 0.45 * Math.pow(0.5 + 0.5 * Math.sin(t * Math.PI * 3.8), 2.2);
      }
    }
    const smooth = active ? Math.min(1, dt * 16) : Math.min(1, dt * 8);
    this._ampPulseSmoothed += (targetPulse - this._ampPulseSmoothed) * smooth;
    if (!active && this._ampPulseSmoothed < 0.005) this._ampPulseSmoothed = 0;
    return {
      playing: active,
      beatPulse: this._ampPulseSmoothed
    };
  }
}

function clamp01(v) {
  const n = Number(v);
  if (!Number.isFinite(n)) return 0.75;
  return Math.max(0, Math.min(1, n));
}

/**
 * SoundManager.js
 * Менеджер живого звука для «Золотая Жатва 3D» (Web Audio API).
 * Только настоящие записанные фоли, UI-сэмплы и шаги — без синтезатора.
 */

const AUDIO_BASE = './assets/audio/';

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
  jump_dirt: { file: 'jump_dirt.mp3', vol: 0.46, jitter: 0.05, cooldown: 160 }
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

    if (typeof window !== 'undefined') {
      this._bindUnlockListeners();
      document.addEventListener?.('visibilitychange', () => {
        if (!this._musicEl) return;
        if (document.hidden) {
          this._musicEl.pause();
        } else if (this._musicStarted && this._radioEnabled && !this.muted && this.musicVolume > 0.005) {
          this._musicEl.play().catch(() => {});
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

      this.sfxGain.connect(this.masterGain);
      this.musicGain.connect(this.masterGain);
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
  }

  _applyGains() {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 1, now, 0.02);
    this.sfxGain.gain.setTargetAtTime(this.sfxVolume, now, 0.02);
    this.musicGain.gain.setTargetAtTime(this.musicVolume, now, 0.04);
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
    } else if (this._musicTracks.length > 0 && !this.muted && this.musicVolume > 0.005) {
      this._startMusicPlayback();
    }
    return this.getRadioState();
  }

  setRadioTrack(index, autoPlay = true) {
    const total = Math.max(1, this._musicTracks.length || this._radioTrackNames.length);
    const nextIdx = ((Math.floor(Number(index) || 0) % total) + total) % total;
    this._musicIndex = nextIdx;
    if (autoPlay) this._radioEnabled = true;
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
}

function clamp01(v) {
  const n = Number(v);
  if (!Number.isFinite(n)) return 0.75;
  return Math.max(0, Math.min(1, n));
}

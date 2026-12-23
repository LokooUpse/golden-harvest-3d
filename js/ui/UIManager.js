// UIManager v1.4.0:
// - Динамическая цена хлеба (рыночный спрос) на HUD и в Пекарне
// - Индикатор переносимых тюков комбайна (до 3 шт.)
// - Модальное окно «Доска достижений» с 8 наградами
// - Контекстные подсказки для сундуков в пшенице, тюков, Доски достижений, Пекарни и Магазина

import {
  TOOLS,
  UPGRADES,
  ACHIEVEMENTS,
  BAKERY_RECIPES,
  ARTIFACTS,
  VEHICLE_PAINTS,
  FENCE_STYLES,
  FARMER_OUTFITS,
  HUB_DECOR_ITEMS,
  GOLDEN_WHEAT_MULTIPLIER,
  WHEAT_PER_LOAF,
  WHEAT_PER_BALE,
  SEASON_CLEAR_THRESHOLD,
  getUpgradeCost,
  getBackpackCapacity,
  getBackpackTrailerBonus,
  getMaxCarriedBales,
  getTrailerBaleCapacity,
  getSeasonRewardCoins,
  getBreadSellPrice,
  getBreadTierInfo,
  getBakeTimePerCycle,
  getOvenBatchLoaves,
  getToolById,
  getRecipeById,
  getRecipeSellPrice,
  getRecipeBakeTime,
  getArtifactBonus,
  isToolUnlockedToBuy,
  TRACTOR_ATTACHMENTS,
  BARN_STAGES,
  BARN_MODULES,
  SHOOTING_GALLERY_CONFIG,
  getShootingGalleryRifleSpec,
  getSeasonUnlockSummary,
  FISH_SPECIES,
  FISHING_ROD_PRICE,
  FISHING_TACKLE_UPGRADES,
  getFishingTackleCost,
  getFishSpeciesById,
  WINDMILL_STAGES,
  getWindmillStageDef,
  isRecipeUnlockedByWindmill,
  APIARY_CONFIG,
  getApiaryHivePrice,
  getRecipeDemandMultiplier
} from '../config/balance.js';
import { applyPresetToSettings } from '../config/graphics.js';
import { iconHtml } from './CartoonIcons.js';

function iconSlot(name, size = 'sm') {
  return `<span class="ico-slot ${size}">${iconHtml(name)}</span>`;
}

export class UIManager {
  constructor(callbacks) {
    this.cb = callbacks;
    this.shopTab = 'tools';
    this.journalTab = 'summary';
    this._displayCoins = null;
    this._lastJournalCtx = null;
    this._cache = {};
    this._apiaryMg = {
      active: false,
      hiveIdx: -1,
      phase: 'smoke',
      smoke: 0,
      smoking: false,
      needle: 10,
      dir: 1,
      onResult: null
    };
    this._bindApiaryMinigameDOM();
    this._resetArmedUntil = 0;
    this._rotateDismissed = false;
    this.isTouchUI = false;

    this.el = {
      hud: document.getElementById('hud'),
      speedlines: document.getElementById('speedlines-overlay'),
      coins: document.getElementById('hud-coins'),
      wheat: document.getElementById('hud-wheat'),
      wheatFill: document.getElementById('hud-wheat-fill'),
      backpackPill: document.getElementById('hud-backpack-pill'),
      balesPill: document.getElementById('hud-bales-pill'),
      balesText: document.getElementById('hud-bales'),
      cleared: document.getElementById('hud-cleared'),
      btnReplant: document.getElementById('btn-replant'),
      goalPill: document.getElementById('goal-pill'),
      orderPill: document.getElementById('order-pill'),
      urgentOrderPill: document.getElementById('urgent-order-pill'),
      badgeBakery: document.getElementById('badge-bakery'),
      badgeShop: document.getElementById('badge-shop'),
      marketPill: document.getElementById('hud-market-pill'),
      marketText: document.getElementById('hud-market-text'),
      bakeryStatus: document.getElementById('hud-bakery-status'),
      bakeryText: document.getElementById('hud-bakery-text'),
      comboPill: document.getElementById('combo-pill'),
      sectorPill: document.getElementById('sector-pill'),
      perf: document.getElementById('hud-perf'),
      interactPrompt: document.getElementById('interact-prompt'),
      popupsLayer: document.getElementById('popups-layer'),
      toastContainer: document.getElementById('toast-container'),
      mobileControls: document.getElementById('mobile-controls'),
      mobileLookZone: document.getElementById('mobile-look-zone'),
      mobileInteractBtn: document.getElementById('mobile-interact-btn'),
      mobileExitBtn: document.getElementById('mobile-exit-btn'),
      mobileCruiseBtn: document.getElementById('mobile-cruise-btn'),
      resumeOverlay: document.getElementById('resume-overlay'),
      coinPill: document.querySelector('.coin-pill'),
      mainMenu: document.getElementById('main-menu'),
      menuBadge: document.getElementById('menu-backend-badge'),
      btnPlay: document.getElementById('btn-play'),
      btnNewGame: document.getElementById('btn-new-game'),
      pauseMenu: document.getElementById('pause-menu'),
      shopModal: document.getElementById('shop-modal'),
      shopCoins: document.getElementById('shop-coins'),
      shopContent: document.getElementById('shop-content'),
      barnModal: document.getElementById('barn-modal'),
      finaleModal: document.getElementById('finale-modal'),
      finaleTitle: document.getElementById('finale-title'),
      finaleStatsGrid: document.getElementById('finale-stats-grid'),
      finaleNextBtn: document.getElementById('btn-finale-next-season'),
      barnStageBadge: document.getElementById('barn-stage-badge'),
      barnMaterialsBar: document.getElementById('barn-materials-bar'),
      barnContent: document.getElementById('barn-content'),
      achievementsModal: document.getElementById('achievements-modal'),
      achCounter: document.getElementById('ach-counter'),
      achContent: document.getElementById('ach-content'),
      settingsModal: document.getElementById('settings-modal'),
      coopModal: document.getElementById('coop-modal'),
      coopHudPill: document.getElementById('hud-coop-pill'),
      coopStatusText: document.getElementById('coop-status-text'),
      coopPlayerName: document.getElementById('coop-player-name'),
      coopSbUrl: document.getElementById('coop-sb-url'),
      coopSbKey: document.getElementById('coop-sb-key'),
      coopSbDetails: document.getElementById('coop-sb-details'),
      coopLobbyControls: document.getElementById('coop-lobby-controls'),
      coopActiveBox: document.getElementById('coop-active-box'),
      coopRoomInput: document.getElementById('coop-room-input'),
      coopRoomDisplay: document.getElementById('coop-room-display'),
      coopPeersList: document.getElementById('coop-peers-list'),
      btnApplyReload: document.getElementById('btn-apply-reload'),
      rotateHint: document.getElementById('rotate-hint')
    };

    this._activeToasts = new Map();
    this._hydrateStaticIcons();
    this._bindEvents();
  }

  _hydrateStaticIcons() {
    this._initFullscreenButton();
    document.querySelectorAll('.ico-slot[data-icon]').forEach((slot) => {
      slot.innerHTML = iconHtml(slot.dataset.icon);
    });
  }

  _bindEvents() {
    this.el.btnPlay?.addEventListener('click', () => this.cb.onStartGame?.());
    document.getElementById('btn-open-settings')?.addEventListener('click', () => this.cb.onOpenSettings?.('main'));
    document.getElementById('btn-open-coop')?.addEventListener('click', () => this.cb.onOpenCoop?.('main'));
    document.getElementById('btn-pause-coop')?.addEventListener('click', () => this.cb.onOpenCoop?.('pause'));
    document.getElementById('btn-close-coop')?.addEventListener('click', () => this.cb.onCloseCoop?.());
    document.getElementById('btn-coop-host')?.addEventListener('click', () => {
      this.cb.onCoopHost?.({
        playerName: this.el.coopPlayerName?.value || '',
        url: this.el.coopSbUrl?.value || '',
        anonKey: this.el.coopSbKey?.value || ''
      });
    });
    document.getElementById('btn-coop-join')?.addEventListener('click', () => {
      this.cb.onCoopJoin?.({
        playerName: this.el.coopPlayerName?.value || '',
        url: this.el.coopSbUrl?.value || '',
        anonKey: this.el.coopSbKey?.value || '',
        roomCode: this.el.coopRoomInput?.value || ''
      });
    });
    document.getElementById('btn-coop-leave')?.addEventListener('click', () => this.cb.onCoopLeave?.());
    document.getElementById('btn-coop-play')?.addEventListener('click', () => this.cb.onStartGame?.());
    document.getElementById('btn-coop-copy')?.addEventListener('click', () => {
      const code = this.el.coopRoomDisplay?.textContent || '';
      if (code && navigator.clipboard) {
        navigator.clipboard.writeText(code).catch(() => {});
        this.showToast(`Код комнаты ${code} скопирован`, 'gold');
      }
    });
    this.el.btnNewGame?.addEventListener('click', () => this._handleResetClick());

    document.getElementById('btn-resume')?.addEventListener('click', () => this.cb.onResumeGame?.());
    document.getElementById('btn-pause-shop')?.addEventListener('click', () => this.cb.onOpenShop?.());
    document.getElementById('btn-pause-achievements')?.addEventListener('click', () => this.cb.onOpenAchievements?.());
    document.getElementById('btn-photo-mode')?.addEventListener('click', () => this.cb.onTogglePhotoMode?.(true));
    document.getElementById('btn-exit-photo-mode')?.addEventListener('click', () => this.cb.onTogglePhotoMode?.(false));
    document.getElementById('btn-pause-settings')?.addEventListener('click', () => this.cb.onOpenSettings?.('pause'));
    document.getElementById('btn-pause-replant')?.addEventListener('click', () => this.cb.onManualReplantField?.());
    document.getElementById('btn-to-main-menu')?.addEventListener('click', () => this.cb.onReturnMainMenu?.());

    document.getElementById('btn-hud-journal')?.addEventListener('click', () => this.cb.onOpenAchievements?.('summary'));
    document.getElementById('btn-hud-shop')?.addEventListener('click', () => this.cb.onOpenShop?.());
    document.getElementById('btn-hud-pause')?.addEventListener('click', () => this.cb.onOpenPause?.());
    this.el.btnReplant?.addEventListener('click', () => this.cb.onReplantField?.());

    document.getElementById('btn-close-shop')?.addEventListener('click', () => this.cb.onCloseModals?.());
    document.getElementById('btn-close-achievements')?.addEventListener('click', () => this.cb.onCloseModals?.());
    document.getElementById('btn-close-barn')?.addEventListener('click', () => this.cb.onCloseModals?.());
    document.getElementById('btn-close-settings')?.addEventListener('click', () => this.cb.onCloseSettings?.());

    this.el.mobileInteractBtn?.addEventListener('click', () => this.cb.onInteract?.());
    this.el.mobileExitBtn?.addEventListener('click', () => this.cb.onExitVehicle?.());
    this.el.mobileCruiseBtn?.addEventListener('click', () => this.cb.onToggleCruise?.());
    this._initV290UI();

    this.el.resumeOverlay?.addEventListener('click', (e) => {
      if (e.target.closest('#btn-pause-from-overlay')) return;
      this.cb.onResumeFromOverlay?.();
    });
    document.getElementById('btn-resume-from-overlay')?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.cb.onResumeFromOverlay?.();
    });
    document.getElementById('btn-pause-from-overlay')?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.cb.onOpenPause?.();
    });

    document.querySelectorAll('.jtab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.cb.onPlaySound?.('slot_tick');
        this.setJournalTab(btn.dataset.jtab || 'summary');
        if (this._lastJournalCtx) this.renderAchievements(this._lastJournalCtx.state, this._lastJournalCtx.meta);
      });
    });

    document.querySelectorAll('.tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.cb.onPlaySound?.('slot_tick');
        this.shopTab = btn.dataset.tab;
        document.querySelectorAll('.tab-btn').forEach((b) => b.classList.toggle('active', b === btn));
        this.cb.onRefreshShop?.();
      });
    });

    document.querySelectorAll('.preset-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.cb.onPlaySound?.('ui_btn');
        const presetId = btn.dataset.preset;
        const next = applyPresetToSettings(this.cb.getSettings(), presetId);
        this.syncSettingsControls(next);
        this.cb.onSettingsChanged?.(next, { presetChanged: true });
      });
    });

    const bindSetting = (id, key, parseFn, requiresReload = false) => {
      const el = document.getElementById(id);
      if (!el) return;
      const evt = el.type === 'range' ? 'input' : 'change';
      el.addEventListener(evt, () => {
        const cur = { ...this.cb.getSettings() };
        cur[key] = parseFn(el);
        this._updateSettingValueLabels(cur);
        if (requiresReload) this.el.btnApplyReload?.classList.remove('hidden');
        this.cb.onSettingsChanged?.(cur, { key, requiresReload });
      });
    };

    bindSetting('set-timeOfDay', 'timeOfDay', (e) => e.value);
    bindSetting('set-weatherMode', 'weatherMode', (e) => e.value);
    bindSetting('set-renderer', 'rendererMode', (e) => e.value, true);
    bindSetting('set-maxDpr', 'maxDpr', (e) => parseFloat(e.value));
    bindSetting('set-renderScale', 'renderScale', (e) => parseFloat(e.value));
    bindSetting('set-antialias', 'antialias', (e) => e.checked, true);
    bindSetting('set-adaptiveDpr', 'adaptiveDpr', (e) => e.checked);
    bindSetting('set-wheatDensity', 'wheatDensity', (e) => e.value);
    bindSetting('set-windQuality', 'windQuality', (e) => e.value);
    bindSetting('set-particles', 'particles', (e) => e.value);
    bindSetting('set-outlines', 'outlines', (e) => e.checked);
    bindSetting('set-outlineThickness', 'outlineThickness', (e) => parseFloat(e.value));
    bindSetting('set-parallaxPbr', 'parallaxPbr', (e) => e.checked);
    bindSetting('set-bloom', 'bloom', (e) => e.checked);
    bindSetting('set-cloudShadows', 'cloudShadows', (e) => e.checked);
    bindSetting('set-shadows', 'shadows', (e) => e.checked, true);
    bindSetting('set-clouds', 'clouds', (e) => e.checked);
    bindSetting('set-fov', 'fov', (e) => parseInt(e.value, 10));
    bindSetting('set-sensitivity', 'sensitivity', (e) => parseFloat(e.value));
    bindSetting('set-mobileControls', 'mobileControlsMode', (e) => e.value);
    bindSetting('set-joystickSize', 'joystickSize', (e) => parseFloat(e.value));
    bindSetting('set-joystickOpacity', 'joystickOpacity', (e) => parseFloat(e.value));
    bindSetting('set-swapMobileHands', 'swapMobileHands', (e) => e.checked);
    bindSetting('set-uiScale', 'uiScale', (e) => parseFloat(e.value));
    bindSetting('set-cameraShake', 'cameraShake', (e) => e.checked);
    bindSetting('set-sfxVolume', 'sfxVolume', (e) => parseFloat(e.value));
    bindSetting('set-musicVolume', 'musicVolume', (e) => parseFloat(e.value));
    bindSetting('set-audioMuted', 'audioMuted', (e) => e.checked);
    bindSetting('set-haptics', 'haptics', (e) => e.checked);
    bindSetting('set-showFps', 'showFps', (e) => e.checked);

    this.el.btnApplyReload?.addEventListener('click', () => window.location.reload());

    document.getElementById('btn-export-save')?.addEventListener('click', () => this.cb.onExportSave?.());
    document.getElementById('btn-copy-save-code')?.addEventListener('click', () => this.cb.onCopySaveCode?.());
    document.getElementById('btn-load-save-code')?.addEventListener('click', () => {
      const inp = document.getElementById('save-code-input');
      const raw = String(inp?.value || '').trim();
      if (!raw) {
        this.showToast('Сначала вставь код сохранения в поле', 'warn');
        return;
      }
      if (typeof window !== 'undefined' && typeof window.confirm === 'function') {
        if (!window.confirm('Загрузить сохранение по коду? Текущий прогресс будет заменён.')) return;
      }
      this.cb.onImportSaveCode?.(raw);
    });
    const fileInput = document.getElementById('import-save-file');
    document.getElementById('btn-import-save')?.addEventListener('click', () => {
      if (typeof window !== 'undefined' && typeof window.confirm === 'function') {
        if (!window.confirm('Загрузить сохранение из файла? Текущий прогресс будет заменён.')) return;
      }
      fileInput?.click();
    });
    fileInput?.addEventListener('change', (e) => {
      const f = e.target.files?.[0];
      if (!f) return;
      const reader = new FileReader();
      reader.onload = () => this.cb.onImportSave?.(String(reader.result || ''));
      reader.readAsText(f);
      fileInput.value = '';
    });

    document.getElementById('btn-dismiss-rotate')?.addEventListener('click', () => {
      this._rotateDismissed = true;
      this.el.rotateHint?.classList.add('hidden');
    });

    window.addEventListener('resize', () => this.updateOrientationHint());
  }

  setPhotoMode(active) {
    const on = Boolean(active);
    if (typeof document !== 'undefined') {
      document.body?.classList.toggle('photo-mode', on);
      document.getElementById('btn-exit-photo-mode')?.classList.toggle('hidden', !on);
    }
  }

  _handleResetClick() {
    const now = Date.now();
    if (now < this._resetArmedUntil) {
      this._resetArmedUntil = 0;
      this.el.btnNewGame.textContent = 'Начать заново';
      this.cb.onResetSave?.();
      return;
    }
    this._resetArmedUntil = now + 3500;
    this.el.btnNewGame.textContent = 'Точно удалить? Нажми ещё раз';
    setTimeout(() => {
      if (Date.now() >= this._resetArmedUntil && this.el.btnNewGame) {
        this.el.btnNewGame.textContent = 'Начать заново';
      }
    }, 3600);
  }

  setReady({ backendLabel, hasSave }) {
    if (this.el.menuBadge) this.el.menuBadge.textContent = `Рендерер: ${backendLabel}`;
    if (this.el.btnPlay) {
      this.el.btnPlay.disabled = false;
      this.el.btnPlay.textContent = hasSave ? 'Продолжить игру' : 'Играть';
    }
    if (this.el.btnNewGame) {
      this.el.btnNewGame.classList.toggle('hidden', !hasSave);
    }
  }

  setScreen(screen) {
    if (screen !== 'playing') this.setPhotoMode(false);
    if (this._menuExitTimer) {
      clearTimeout(this._menuExitTimer);
      this._menuExitTimer = null;
    }
    if (screen === 'menu') {
      this.el.mainMenu?.classList.remove('menu-exiting');
      this.el.mainMenu?.classList.remove('hidden');
    } else if (screen !== 'menu_transition') {
      this.el.mainMenu?.classList.remove('menu-exiting', 'menu-entering');
      this.el.mainMenu?.classList.add('hidden');
    }
    this.el.pauseMenu?.classList.toggle('hidden', screen !== 'pause');
    this.el.shopModal?.classList.toggle('hidden', screen !== 'shop');
    this.el.barnModal?.classList.toggle('hidden', screen !== 'barn');
    this.el.finaleModal?.classList.toggle('hidden', screen !== 'finale');
    this.el.achievementsModal?.classList.toggle('hidden', screen !== 'achievements');
    this.el.settingsModal?.classList.toggle('hidden', screen !== 'settings');
    this.el.coopModal?.classList.toggle('hidden', screen !== 'coop');
    this.el.radioModal?.classList.toggle('hidden', screen !== 'radio');
    this.el.ampModal?.classList.toggle('hidden', screen !== 'amp');
    this.el.mailboxModal?.classList.toggle('hidden', screen !== 'mailbox');
    this.el.galleryModal?.classList.toggle('hidden', screen !== 'shooting_gallery');
    document.getElementById('observatory-overlay')?.classList.toggle('hidden', screen !== 'observatory');
    this.el.hud?.classList.toggle('hidden', screen === 'menu' || screen === 'menu_transition' || screen === 'coop' || screen === 'observatory');
    if (screen !== 'playing') this.el.speedlines?.classList.add('hidden');
    this.updateMobileVisibility(screen === 'playing');
  }

  startMenuExitTransition() {
    this.setScreen('menu_transition');
    const mm = this.el.mainMenu;
    if (mm) {
      mm.classList.remove('hidden', 'menu-entering');
      void mm.offsetWidth;
      mm.classList.add('menu-exiting');
      this._menuExitTimer = setTimeout(() => {
        this._menuExitTimer = null;
        mm.classList.add('hidden');
        mm.classList.remove('menu-exiting');
      }, 480);
    }
  }

  startMenuEnterTransition() {
    if (this._menuExitTimer) {
      clearTimeout(this._menuExitTimer);
      this._menuExitTimer = null;
    }
    const mm = this.el.mainMenu;
    if (mm) {
      mm.classList.remove('hidden', 'menu-exiting', 'menu-entering');
      void mm.offsetWidth;
      mm.classList.add('menu-entering');
    }
  }

  revealHudSmooth() {
    const hud = this.el.hud;
    if (hud) {
      hud.classList.remove('hidden', 'hud-fade-in');
      void hud.offsetWidth;
      hud.classList.add('hud-fade-in');
    }
    this.updateMobileVisibility(true);
  }

  setMobileMode(enabled) {
    this.isTouchUI = !!enabled;
    this.updateMobileVisibility(!this.el.hud?.classList.contains('hidden'));
    this.updateOrientationHint();
  }

  syncCoopConfig(cfg) {
    if (!cfg) return;
    if (this.el.coopPlayerName) this.el.coopPlayerName.value = cfg.playerName || '';
    if (this.el.coopSbUrl) this.el.coopSbUrl.value = cfg.url || '';
    if (this.el.coopSbKey) this.el.coopSbKey.value = cfg.anonKey || '';
    if (this.el.coopSbDetails && cfg.url && cfg.anonKey) {
      this.el.coopSbDetails.open = false;
    }
  }

  updateCoopUI({ connected = false, isHost = false, roomCode = '', statusText = '', peers = [] } = {}) {
    if (this.el.coopStatusText && statusText) {
      this.el.coopStatusText.textContent = statusText;
    }
    this.el.coopLobbyControls?.classList.toggle('hidden', connected);
    this.el.coopActiveBox?.classList.toggle('hidden', !connected);
    if (this.el.coopRoomDisplay) this.el.coopRoomDisplay.textContent = roomCode || '----';
    if (this.el.coopPeersList) {
      if (peers.length === 0) {
        this.el.coopPeersList.textContent = isHost
          ? 'Ты Хост · Отправь код другу для подключения'
          : 'Подключено к Хосту · Синхронизация мира...';
      } else {
        const names = peers.map((p) => p.name || 'Друг').join(', ');
        this.el.coopPeersList.textContent = `${isHost ? 'Хост' : 'Гость'} · Друзья рядом: ${names}`;
      }
    }
    if (this.el.coopHudPill) {
      this.el.coopHudPill.classList.toggle('hidden', !connected);
      if (connected) {
        this.el.coopHudPill.textContent = `Кооп ${roomCode} · ${1 + peers.length} игр.`;
      }
    }
  }

  setJournalTab(tab = 'summary') {
    this.journalTab = tab;
    document.querySelectorAll('.jtab-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.jtab === tab);
    });
  }

  applyUiScale(scale = 1.0) {
    if (!this.el.hud) return;
    this.el.hud.style.setProperty('--ui-scale', String(scale || 1.0));
  }

  setResumeOverlayVisible(visible) {
    this.el.resumeOverlay?.classList.toggle('hidden', !visible);
  }

  _pulseEl(el) {
    if (!el) return;
    el.classList.remove('hud-pop');
    void el.offsetWidth;
    el.classList.add('hud-pop');
  }

  applyMobileControlTuning(settings) {
    if (!this.el.mobileControls || !settings) return;
    this.el.mobileControls.style.setProperty('--joy-scale', String(settings.joystickSize || 1.0));
    this.el.mobileControls.style.setProperty('--joy-opacity', String(settings.joystickOpacity ?? 0.85));
    this.el.mobileControls.classList.toggle('swap-hands', Boolean(settings.swapMobileHands));
    if (this.el.mobileThrowBtn) {
      if (settings.swapMobileHands) {
        this.el.mobileThrowBtn.style.right = 'auto';
        this.el.mobileThrowBtn.style.left = '18px';
      } else {
        this.el.mobileThrowBtn.style.left = 'auto';
        this.el.mobileThrowBtn.style.right = '18px';
      }
    }
  }

  updateMobileVisibility(isPlaying) {
    const show = this.isTouchUI && isPlaying;
    this.el.mobileControls?.classList.toggle('hidden', !show);
    this.el.mobileLookZone?.classList.toggle('hidden', !show);
  }

  updateOrientationHint() {
    if (!this.el.rotateHint) return;
    const isNarrowPortrait = this.isTouchUI && window.innerHeight > window.innerWidth && window.innerWidth < 600;
    this.el.rotateHint.classList.toggle('hidden', !isNarrowPortrait || this._rotateDismissed);
  }

  syncSettingsControls(settings) {
    const setVal = (id, v) => {
      const el = document.getElementById(id);
      if (!el) return;
      if (el.type === 'checkbox') el.checked = Boolean(v);
      else el.value = String(v);
    };
    setVal('set-timeOfDay', settings.timeOfDay);
    setVal('set-weatherMode', settings.weatherMode || 'auto');
    setVal('set-renderer', settings.rendererMode);
    setVal('set-maxDpr', settings.maxDpr ?? 1.5);
    setVal('set-renderScale', settings.renderScale);
    setVal('set-antialias', settings.antialias !== false);
    setVal('set-adaptiveDpr', Boolean(settings.adaptiveDpr));
    setVal('set-wheatDensity', settings.wheatDensity);
    setVal('set-windQuality', settings.windQuality);
    setVal('set-particles', settings.particles);
    setVal('set-outlines', settings.outlines);
    setVal('set-outlineThickness', settings.outlineThickness);
    setVal('set-parallaxPbr', settings.parallaxPbr);
    setVal('set-bloom', settings.bloom);
    setVal('set-cloudShadows', settings.cloudShadows);
    setVal('set-shadows', settings.shadows);
    setVal('set-clouds', settings.clouds);
    setVal('set-fov', settings.fov);
    setVal('set-sensitivity', settings.sensitivity);
    setVal('set-mobileControls', settings.mobileControlsMode);
    setVal('set-joystickSize', settings.joystickSize ?? 1.0);
    setVal('set-joystickOpacity', settings.joystickOpacity ?? 0.85);
    setVal('set-swapMobileHands', settings.swapMobileHands ?? false);
    setVal('set-uiScale', settings.uiScale ?? 1.0);
    setVal('set-cameraShake', settings.cameraShake !== false);
    setVal('set-sfxVolume', settings.sfxVolume ?? 0.85);
    setVal('set-musicVolume', settings.musicVolume ?? 0.45);
    setVal('set-audioMuted', Boolean(settings.audioMuted));
    setVal('set-haptics', settings.haptics !== false);
    setVal('set-showFps', settings.showFps);

    document.querySelectorAll('.preset-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.preset === settings.preset);
    });
    this._updateSettingValueLabels(settings);
  }

  _updateSettingValueLabels(settings) {
    const setText = (id, txt) => {
      const el = document.getElementById(id);
      if (el) el.textContent = txt;
    };
    setText('val-maxDpr', `${Number(settings.maxDpr ?? 1.5).toFixed(2)}x`);
    setText('val-renderScale', `${Math.round(settings.renderScale * 100)}%`);
    setText('val-outlineThickness', `${settings.outlineThickness.toFixed(1)}x`);
    setText('val-fov', `${settings.fov}°`);
    setText('val-sensitivity', `${settings.sensitivity.toFixed(2)}`);
    setText('val-joystickSize', `${Math.round((settings.joystickSize || 1.0) * 100)}%`);
    setText('val-joystickOpacity', `${Math.round((settings.joystickOpacity ?? 0.85) * 100)}%`);
    setText('val-uiScale', `${Math.round((settings.uiScale ?? 1.0) * 100)}%`);
    setText('val-sfxVolume', `${Math.round((settings.sfxVolume ?? 0.85) * 100)}%`);
    setText('val-musicVolume', `${Math.round((settings.musicVolume ?? 0.45) * 100)}%`);
  }

  updateHUD({
    state,
    market,
    clearedPercent,
    bakeryDist,
    shopDist,
    nearStation,
    nearTreasure = null,
    nearTrailer = null,
    holdingBale = false,
    throwTargetHint = '',
    isDrivingVehicle = false,
    isDrivingCombine = false,
    cruiseActive = false,
    fieldBalesCount = 0,
    nearestBaleDist = null,
    comboCount = 0,
    feverActive = false,
    goldenSector = null,
    fps,
    backendLabel,
    showFps,
    mailboxUnreadCount = 0
  }) {
    const cap = getBackpackCapacity(state.upgrades, state.equippedToolId);
    const wheatFloor = Math.floor(state.wheatInBackpack);
    const full = wheatFloor >= cap;
    const bales = state.carriedBales || 0;
    const maxBales = getMaxCarriedBales(state.upgrades, state.barn);
    const carriedBaleWheat = Array.isArray(state.carriedBaleValues) && state.carriedBaleValues.length > 0
      ? state.carriedBaleValues.reduce((acc, v) => acc + v, 0)
      : bales * WHEAT_PER_BALE;

    if (this._displayCoins === null) this._displayCoins = state.coins;
    if (this._cache.coins !== state.coins) {
      if (this._cache.coins !== undefined && state.coins !== this._cache.coins) {
        this._pulseEl(this.el.coinPill);
      }
      this._cache.coins = state.coins;
    }
    if (Math.abs(this._displayCoins - state.coins) > 0.4) {
      this._displayCoins += (state.coins - this._displayCoins) * 0.24;
      if (Math.abs(this._displayCoins - state.coins) < 0.8) this._displayCoins = state.coins;
    } else {
      this._displayCoins = state.coins;
    }
    const shownCoins = Math.round(this._displayCoins);
    if (this._cache.shownCoins !== shownCoins) {
      this._cache.shownCoins = shownCoins;
      this.el.coins.textContent = shownCoins.toLocaleString('ru-RU');
    }

    const wheatTxt = full ? `${wheatFloor}/${cap} ПОЛОН` : `${wheatFloor} / ${cap}`;
    if (this._cache.wheatTxt !== wheatTxt) {
      if (this._cache.wheatFloor !== undefined && wheatFloor > this._cache.wheatFloor) {
        this._pulseEl(this.el.backpackPill);
      }
      this._cache.wheatFloor = wheatFloor;
      this._cache.wheatTxt = wheatTxt;
      this.el.wheat.textContent = wheatTxt;
      this.el.wheatFill.style.width = `${Math.min(100, (wheatFloor / Math.max(1, cap)) * 100)}%`;
      this.el.backpackPill.classList.toggle('full', full);
    }

    const compactHud = this.isTouchUI || window.innerWidth <= 860 || window.innerHeight <= 460;
    const activeRecipe = getRecipeById(state.activeRecipeId || 'country_loaf');
    const recipeWheatCost = activeRecipe.wheatCost || WHEAT_PER_LOAF;

    const showBales = bales > 0 || fieldBalesCount > 0 || isDrivingVehicle;
    const distTag = nearestBaleDist != null ? ` (${Math.round(nearestBaleDist)}м)` : '';
    const balesStr = compactHud
      ? (fieldBalesCount > 0 ? `${bales}/${maxBales} · П:${fieldBalesCount}` : `${bales}/${maxBales}`)
      : (fieldBalesCount > 0 ? `Тюки: ${bales}/${maxBales} · Поле: ${fieldBalesCount}${distTag}` : `Тюки: ${bales}/${maxBales}`);
    if (this._cache.balesStr !== balesStr || this._cache.hasBales !== showBales) {
      this._cache.balesStr = balesStr;
      this._cache.hasBales = showBales;
      if (this.el.balesPill) this.el.balesPill.classList.toggle('hidden', !showBales);
      if (this.el.balesText) this.el.balesText.textContent = balesStr;
    }

    const seasonNum = Math.max(1, state.season || 1);
    const clearedTxt = seasonNum > 1
      ? `${clearedPercent.toFixed(1)}% · С${seasonNum}`
      : `${clearedPercent.toFixed(1)}%`;
    const seasonReady = clearedPercent >= SEASON_CLEAR_THRESHOLD;
    const clearedKey = `${clearedTxt}|${seasonReady}`;
    if (this._cache.clearedKey !== clearedKey) {
      this._cache.clearedKey = clearedKey;
      this.el.cleared.textContent = clearedTxt;
      if (this.el.btnReplant) {
        this.el.btnReplant.classList.toggle('hidden', !seasonReady);
        if (seasonReady) {
          this.el.btnReplant.textContent = compactHud ? `Сезон +${getSeasonRewardCoins(seasonNum)}` : `Новый сезон (+${getSeasonRewardCoins(seasonNum)})`;
        }
      }
    }

    const bTxt = compactHud ? `${Math.round(bakeryDist)}м` : `Пекарня ${Math.round(bakeryDist)}м`;
    if (this._cache.bTxt !== bTxt) {
      this._cache.bTxt = bTxt;
      this.el.badgeBakery.textContent = bTxt;
    }

    const sTxt = compactHud ? `${Math.round(shopDist)}м` : `Магазин ${Math.round(shopDist)}м`;
    if (this._cache.sTxt !== sTxt) {
      this._cache.sTxt = sTxt;
      this.el.badgeShop.textContent = sTxt;
    }

    // Динамическая цена текущей выпечки с учётом бонуса артефактов
    const curPrice = getRecipeSellPrice(state.upgrades, activeRecipe.id, market?.multiplier || 1, state.foundArtifacts);
    const pct = Math.round(((market?.multiplier || 1) - 1) * 100);
    const pctSuffix = pct > 0 ? ` +${pct}%` : pct < 0 ? ` ${pct}%` : '';
    const marketStr = compactHud
      ? `${activeRecipe.shortName}: ${curPrice}${pctSuffix}`
      : `${activeRecipe.shortName}: ${curPrice}/шт · ${market?.label || 'Спрос'}${pctSuffix}`;
    if (this._cache.marketStr !== marketStr) {
      this._cache.marketStr = marketStr;
      if (this.el.marketText) this.el.marketText.textContent = marketStr;
      if (this.el.marketPill) {
        this.el.marketPill.classList.toggle('up', pct > 0);
        this.el.marketPill.classList.toggle('down', pct < 0);
      }
    }

    // Статус пекарни показывается на плавающей 3D-табличке над пекарней — не дублируем в HUD
    if (this._cache.bakeryStatusStr !== '') {
      this._cache.bakeryStatusStr = '';
      this.el.bakeryStatus?.classList.add('hidden');
    }

    let goalTxt = '';
    if (!state.onboarding.harvestedFirstWheat) goalTxt = 'Цель: Выйди в поле и скоси пшеницу';
    else if (!state.onboarding.deliveredToBakery) goalTxt = 'Цель: Отнеси пшеницу в Пекарню';
    else if (!state.onboarding.soldFirstBread) goalTxt = 'Цель: Продай свежий хлеб в Пекарне';
    else if (!state.onboarding.boughtFirstUpgrade) goalTxt = 'Цель: Купи улучшение в Магазине';

    if (this._cache.goalTxt !== goalTxt) {
      this._cache.goalTxt = goalTxt;
      this.el.goalPill.textContent = goalTxt;
      this.el.goalPill.classList.toggle('hidden', !goalTxt);
    }

    const order = state.activeOrder;
    let orderTxt = '';
    if (!goalTxt && order) {
      const compactTitle = String(order.title || '')
        .replace(/^(Собери|Скоси|Продай|Испеки|Поймай|Сдай|Доставь)\s+\d+\s+/i, '')
        .trim();
      orderTxt = `Заказ ${Math.floor(order.progress)}/${order.target} · ${compactTitle || order.title} · +${order.reward}`;
    }
    if (this._cache.orderTxt !== orderTxt) {
      this._cache.orderTxt = orderTxt;
      this.el.orderPill.textContent = orderTxt;
      this.el.orderPill.classList.toggle('hidden', !orderTxt);
    }

    const urg = state.urgentOrder;
    let urgentTxt = '';
    if (!goalTxt && urg) {
      const tSec = Math.max(0, Math.ceil(urg.timeLeft || 0));
      const mm = Math.floor(tSec / 60);
      const ss = String(tSec % 60).padStart(2, '0');
      const streakPart = (state.orderStreak || 0) > 0 ? ` · ×${state.orderStreak}` : '';
      const shortLabels = {
        sell_bread: 'выпечки',
        harvest_wheat: 'пшеницы',
        gallery_prize: 'приз в тире',
        honey_harvest: 'мёда'
      };
      const shortLbl = shortLabels[urg.type] || String(urg.title || '').replace(/^Срочно:\s*/i, '').replace(/^(Продай|Скоси|Собери)\s+\d+\s+/i, '');
      urgentTxt = `Срочно ${mm}:${ss} · ${Math.floor(urg.progress)}/${urg.target} ${shortLbl} · +${urg.reward}${streakPart}`;
    }
    if (this._cache.urgentTxt !== urgentTxt) {
      this._cache.urgentTxt = urgentTxt;
      if (this.el.urgentOrderPill) {
        this.el.urgentOrderPill.textContent = urgentTxt;
        this.el.urgentOrderPill.classList.toggle('hidden', !urgentTxt);
      }
    }

    const comboKey = `${comboCount >= 3 ? comboCount : 0}|${feverActive}`;
    if (this._cache.comboKey !== comboKey) {
      this._cache.comboKey = comboKey;
      const showCombo = comboCount >= 3;
      this.el.comboPill?.classList.toggle('hidden', !showCombo);
      this.el.comboPill?.classList.toggle('fever', feverActive);
      if (showCombo && this.el.comboPill) {
        this.el.comboPill.textContent = feverActive
          ? `ВИХРЬ ×${comboCount}`
          : `Серия ×${comboCount}`;
      }
      this.el.speedlines?.classList.toggle('hidden', !feverActive);
    }

    const sectorStr = goldenSector?.active
      ? `Золотой ×${GOLDEN_WHEAT_MULTIPLIER} · ${Math.ceil(goldenSector.timeLeft)}с`
      : '';
    if (this._cache.sectorStr !== sectorStr) {
      this._cache.sectorStr = sectorStr;
      this.el.sectorPill?.classList.toggle('hidden', !sectorStr);
      if (sectorStr && this.el.sectorPill) this.el.sectorPill.textContent = sectorStr;
    }

    // Контекстное действие
    let desktopPrompt = '';
    let mobileBtnHtml = '';
    if (nearStation === 'bakery') {
      const payout = state.bakeryReadyLoaves * curPrice;
      const activeTrailerArr = isDrivingVehicle ? (state.trailerBales?.[state.equippedToolId] || []) : [];
      const trailerWheat = activeTrailerArr.reduce((a, v) => a + v, 0);
      const totalDeposit = wheatFloor + carriedBaleWheat + trailerWheat;
      if (totalDeposit > 0 && state.bakeryReadyLoaves > 0) {
        desktopPrompt = `[E] Сдать ${totalDeposit} и продать ${state.bakeryReadyLoaves} (+${payout})`;
        mobileBtnHtml = `${iconSlot('bread')}<span>Сдать и +${payout}</span>`;
      } else if (totalDeposit > 0) {
        const totalBalesCount = bales + activeTrailerArr.length;
        const balePart = totalBalesCount > 0 ? ` (${totalBalesCount} тюк.)` : '';
        desktopPrompt = `[E] Засыпать ${totalDeposit}${balePart} в печь`;
        mobileBtnHtml = `${iconSlot('wheat')}<span>Засыпать ${totalDeposit}</span>`;
      } else if (state.bakeryReadyLoaves > 0) {
        desktopPrompt = `[E] Продать ${state.bakeryReadyLoaves} (${activeRecipe.shortName}, +${payout} по ${curPrice}/шт)`;
        mobileBtnHtml = `${iconSlot('coin')}<span>Продать +${payout}</span>`;
      } else if (activeRecipe.fishCost && (state.fishInventory || 0) < activeRecipe.fishCost) {
        desktopPrompt = `Печь ждёт рыбу для «${activeRecipe.shortName}» (поймай на озере или смени рецепт в Магазине)`;
      } else if (state.bakeryHopperWheat >= recipeWheatCost) {
        desktopPrompt = `${activeRecipe.name} печётся в печи...`;
      } else {
        desktopPrompt = `Принеси пшеницу или тюки (от ${recipeWheatCost} ед. на «${activeRecipe.shortName}»)`;
      }
    } else if (nearStation === 'shop') {
      desktopPrompt = '[E] Открыть магазин фермера';
      mobileBtnHtml = `${iconSlot('shop')}<span>Магазин</span>`;
    } else if (nearStation === 'achievements') {
      desktopPrompt = '[E] Открыть Доску достижений и коллекцию';
      mobileBtnHtml = `${iconSlot('check')}<span>Достижения</span>`;
    } else if (nearStation === 'artifacts') {
      const foundCnt = (state.foundArtifacts || []).length;
      desktopPrompt = `[E] Витрина коллекционера (${foundCnt}/${ARTIFACTS.length} артефактов)`;
      mobileBtnHtml = `${iconSlot('check')}<span>Коллекция</span>`;
    } else if (nearStation === 'barn') {
      const stg = state.barn?.stage || 0;
      desktopPrompt = stg === 0
        ? '[E] Стройплощадка Амбара и контракты'
        : `[E] Амбар фермера (Этап ${stg}/4) и стройконтракты`;
      mobileBtnHtml = `${iconSlot('crown')}<span>Амбар</span>`;
    } else if (nearStation === 'barn_workbench') {
      desktopPrompt = '[E] Верстак механика — сменить навесное трактора';
      mobileBtnHtml = `${iconSlot('mini_tractor')}<span>Верстак</span>`;
    } else if (nearStation === 'barn_drum_kit') {
      desktopPrompt = '[E] Сесть за винтажную ударную установку';
      mobileBtnHtml = `${iconSlot('radio')}<span>Барабаны</span>`;
    } else if (nearStation === 'barn_amp') {
      desktopPrompt = '[E] Усилитель HARVEST 100 — плеер минусовок';
      mobileBtnHtml = `${iconSlot('radio')}<span>Усилитель</span>`;
    } else if (nearStation === 'shooting_gallery') {
      desktopPrompt = '[E] Ярмарочный тир «Меткий колос» — призы и рекорды';
      mobileBtnHtml = `${iconSlot('crown')}<span>Тир</span>`;
    } else if (nearStation === 'fishing_chair_1' || nearStation === 'fishing_chair_2') {
      if (state.fishing?.rodOwned) {
        desktopPrompt = '[E] Сесть на стул рыбака и закинуть удочку';
        mobileBtnHtml = `${iconSlot('rod')}<span>Рыбачить</span>`;
      } else {
        desktopPrompt = `Нужна «Удочка рыбака» (купи в Магазине → Рыбалка за ${FISHING_ROD_PRICE.toLocaleString('ru-RU')} монет)`;
        mobileBtnHtml = `${iconSlot('shop')}<span>Купить удочку</span>`;
      }
    } else if (nearStation === 'radio') {
      desktopPrompt = '[E] Радио «Колос-FM» — волны, громкость, вкл/выкл';
      mobileBtnHtml = `${iconSlot('radio')}<span>Радио FM</span>`;
    } else if (nearStation === 'hub_clock') {
      desktopPrompt = '[E] Будильник «Колос» — сменить цвет корпуса';
      mobileBtnHtml = `${iconSlot('clock')}<span>Цвет часов</span>`;
    } else if (nearStation === 'mailbox') {
      const unreadCnt = Number(mailboxUnreadCount || 0);
      desktopPrompt = unreadCnt > 0
        ? `[E] Почтовый ящик — новые письма (${unreadCnt})`
        : '[E] Почтовый ящик — прочитать письма';
      mobileBtnHtml = unreadCnt > 0
        ? `${iconSlot('mail')}<span>Почта (${unreadCnt})</span>`
        : `${iconSlot('mail')}<span>Почта</span>`;
    } else if (nearStation === 'observatory') {
      desktopPrompt = '[E] Обсерватория «Звёздный Колос» — заглянуть в телескоп';
      mobileBtnHtml = `${iconSlot('telescope')}<span>Телескоп</span>`;
    } else if (nearStation === 'parked_tractor') {
      desktopPrompt = '[E] Сесть в Мини-трактор';
      mobileBtnHtml = `${iconSlot('mini_tractor')}<span>Сесть в трактор</span>`;
    } else if (nearStation === 'parked_combine') {
      desktopPrompt = '[E] Сесть в Комбайн';
      mobileBtnHtml = `${iconSlot('combine_harvester')}<span>Сесть в комбайн</span>`;
    } else if (nearStation === 'vehicle_trailer' && nearTrailer) {
      const trCap = getTrailerBaleCapacity(state.upgrades);
      const trCount = (state.trailerBales?.[nearTrailer.vehicleId] || []).length;
      if (bales > 0 && trCount < trCap) {
        desktopPrompt = `[E] Погрузить тюки в прицеп (${trCount}/${trCap})`;
        mobileBtnHtml = `${iconSlot('wheat')}<span>В прицеп (${trCount}/${trCap})</span>`;
      } else if (trCount >= trCap) {
        desktopPrompt = `Прицеп полон (${trCount}/${trCap} тюк.) — садись в технику и вези в Пекарню`;
      } else {
        desktopPrompt = `Прицеп (${trCount}/${trCap} тюк.) — принеси тюки с поля`;
      }
    } else if (nearStation === 'field_treasure' && nearTreasure) {
      desktopPrompt = '[E] Открыть редкий сундук в пшенице';
      mobileBtnHtml = `${iconSlot('coin')}<span>Сундук</span>`;
    } else if (nearStation === 'sandcastle_intact') {
      desktopPrompt = '[E] Сломать песочный замок (или пробеги сквозь него)';
      mobileBtnHtml = `${iconSlot('crown')}<span>Сломать</span>`;
    } else if (nearStation === 'sandcastle_ruined') {
      desktopPrompt = '[E] Восстановить песочный замок';
      mobileBtnHtml = `${iconSlot('crown')}<span>Построить</span>`;
    } else if (nearStation === 'apiary') {
      const ap = state.apiary || { hiveCount: 0, hives: [] };
      const readyCnt = (ap.hives || []).filter((h) => h && h.ready).length;
      if ((ap.hiveCount || 0) <= 0) {
        desktopPrompt = '[E] Пасека на опушке — открыть в Магазине (900 монет)';
        mobileBtnHtml = `${iconSlot('beehive')}<span>Открыть пасеку</span>`;
      } else if (readyCnt > 0) {
        desktopPrompt = `[E] Собрать мёд с улья (готово: ${readyCnt}/${ap.hiveCount})`;
        mobileBtnHtml = `${iconSlot('honey')}<span>Собрать мёд</span>`;
      } else {
        desktopPrompt = `[E] Пасека (${ap.hiveCount}/${APIARY_CONFIG.MAX_HIVES}) — ульи наполняются...`;
        mobileBtnHtml = `${iconSlot('beehive')}<span>Проверить ульи</span>`;
      }
    } else if (holdingBale) {
      if (throwTargetHint === 'peer') {
        desktopPrompt = 'ПАС НАПАРНИКУ! Держи [ЛКМ / F] для броска · [E] положить в мешок';
      } else if (throwTargetHint === 'bakery') {
        desktopPrompt = 'В ПЕКАРНЮ! Держи [ЛКМ / F] для броска · [E] сдать сразу';
      } else {
        desktopPrompt = 'Тюк в руках · Держи [ЛКМ / F] — сила броска · [E] в мешок';
      }
      mobileBtnHtml = `${iconSlot('wheat')}<span>В мешок</span>`;
    } else if (nearStation === 'field_bale') {
      if (isDrivingVehicle) {
        desktopPrompt = '[F] Выйди из техники, чтобы подобрать тюк';
      } else if (bales < maxBales) {
        desktopPrompt = `[E] В мешок (${bales}/${maxBales}) · [F / ПКМ] Взять в руки и кинуть`;
        mobileBtnHtml = `${iconSlot('wheat')}<span>В мешок</span>`;
      } else {
        desktopPrompt = `[F / ПКМ] Взять тюк и кинуть · Мешок полон (${maxBales}/${maxBales})`;
      }
    } else if (isDrivingVehicle) {
      desktopPrompt = isDrivingCombine
        ? (cruiseActive ? '[C] Выключить круиз-контроль · [F] Выйти из комбайна' : '[C] Круиз-контроль · [F] Выйти из комбайна')
        : '[F] Выйти из техники (останется на этом месте)';
    }

    const promptKey = `${this.isTouchUI}|${isDrivingVehicle}|${isDrivingCombine}|${cruiseActive}|${holdingBale}|${nearStation}|${desktopPrompt}|${mobileBtnHtml}`;
    if (this._cache.promptKey !== promptKey) {
      this._cache.promptKey = promptKey;
      const showDesktop = !this.isTouchUI && Boolean(desktopPrompt);
      this.el.interactPrompt.textContent = desktopPrompt;
      this.el.interactPrompt.classList.toggle('hidden', !showDesktop);

      if (this.el.mobileInteractBtn) {
        const showMob = this.isTouchUI && Boolean(mobileBtnHtml);
        this.el.mobileInteractBtn.classList.toggle('hidden', !showMob);
        if (showMob) this.el.mobileInteractBtn.innerHTML = mobileBtnHtml;
      }
      if (this.el.mobileExitBtn) {
        this.el.mobileExitBtn.classList.toggle('hidden', !(this.isTouchUI && isDrivingVehicle));
      }
      if (this.el.mobileCruiseBtn) {
        this.el.mobileCruiseBtn.classList.toggle('hidden', !(this.isTouchUI && isDrivingCombine));
        this.el.mobileCruiseBtn.classList.toggle('active', Boolean(cruiseActive));
        this.el.mobileCruiseBtn.textContent = cruiseActive ? 'Круиз ВКЛ' : 'Круиз';
      }
      if (this.el.mobileThrowBtn) {
        const canCarryMob = !isDrivingVehicle && (holdingBale || nearStation === 'field_bale');
        this.el.mobileThrowBtn.classList.toggle('hidden', !(this.isTouchUI && canCarryMob));
        this.el.mobileThrowBtn.classList.toggle('is-holding', Boolean(holdingBale));
        this.el.mobileThrowBtn.textContent = holdingBale ? 'Бросить' : 'В руки';
      }
    }

    if (showFps) {
      this.el.perf.classList.remove('hidden');
      const perfTxt = compactHud ? `${Math.round(fps)} FPS` : `${Math.round(fps)} FPS · ${backendLabel}`;
      if (this._cache.perfTxt !== perfTxt) {
        this._cache.perfTxt = perfTxt;
        this.el.perf.textContent = perfTxt;
      }
    } else {
      this.el.perf.classList.add('hidden');
    }
  }

  _getAchievementProgress(achId, state, clearedPercent = 0) {
    const s = state.stats || {};
    switch (achId) {
      case 'first_harvest': return { cur: Math.floor(s.totalWheatHarvested || 0), max: 40 };
      case 'golden_eye': return { cur: Math.floor(s.totalGoldenHarvested || 0), max: 20 };
      case 'master_baker': return { cur: Math.floor(s.totalLoavesBaked || 0), max: 60 };
      case 'bale_hauler': return { cur: Math.floor(s.balesDelivered || 0), max: 15 };
      case 'combo_master': return { cur: Math.floor(s.maxCombo || 0), max: 20 };
      case 'treasure_hunter': return { cur: Math.floor(s.treasuresFound || 0), max: 3 };
      case 'field_ten': return { cur: Number(clearedPercent.toFixed(1)), max: 10 };
      case 'combine_king': return { cur: state.ownedTools.includes('combine_harvester') ? 1 : 0, max: 1 };
      case 'barn_builder': return { cur: Math.min(2, state.barn?.stage || 0), max: 2 };
      case 'barn_master': return { cur: Array.isArray(state.barn?.modules) ? state.barn.modules.length : 0, max: 3 };
      case 'first_catch': return { cur: Math.min(1, state.fishing?.totalCaught || 0), max: 1 };
      case 'angler_15': return { cur: Math.floor(state.fishing?.totalCaught || 0), max: 15 };
      case 'lake_expert': {
        const caughtMap = state.fishing?.caughtBySpecies || {};
        const count = FISH_SPECIES.filter((sp) => (caughtMap[sp.id] || 0) > 0).length;
        return { cur: count, max: FISH_SPECIES.length };
      }
      case 'golden_carp_trophy': return { cur: Math.min(1, state.fishing?.caughtBySpecies?.golden_carp || 0), max: 1 };
      case 'fish_pie_chef': return { cur: Math.floor(s.fishPiesBaked || 0), max: 10 };
      default: return { cur: 0, max: 1 };
    }
  }

  renderAchievements(state, meta = {}) {
    if (!this.el.achContent) return;
    this._lastJournalCtx = { state, meta };
    const unlockedSet = new Set(state.unlockedAchievements || []);
    const foundSet = new Set(state.foundArtifacts || []);
    if (this.el.achCounter) {
      const fishCaughtMap = state.fishing?.caughtBySpecies || {};
      const fishDiscovered = FISH_SPECIES.filter((sp) => (fishCaughtMap[sp.id] || 0) > 0).length;
      this.el.achCounter.textContent = `Достиж. ${unlockedSet.size}/${ACHIEVEMENTS.length} · Улов ${fishDiscovered}/${FISH_SPECIES.length} · Артеф. ${foundSet.size}/${ARTIFACTS.length}`;
    }
    this.el.achContent.innerHTML = '';

    const yPct = Math.round(getArtifactBonus(state.foundArtifacts, 'yield') * 100);
    const sPct = Math.round(getArtifactBonus(state.foundArtifacts, 'speed') * 100);
    const bPct = Math.round(getArtifactBonus(state.foundArtifacts, 'breadValue') * 100);
    const kPct = Math.round(getArtifactBonus(state.foundArtifacts, 'bakeSpeed') * 100);

    if (this.journalTab === 'summary') {
      const st = state.stats || {};
      const activeTool = getToolById(state.equippedToolId);
      const activeRec = getRecipeById(state.activeRecipeId || 'country_loaf');
      const clearedPct = Number(meta.clearedPercent || 0);
      const clockText = meta.clockText || '12:00';

      const grid = document.createElement('div');
      grid.className = 'journal-summary-grid';
      const tiles = [
        { lbl: 'Всего скошено пшеницы', val: `${Math.floor(st.totalWheatHarvested || 0).toLocaleString('ru-RU')} ед.`, sub: `Золотых колосьев: ${st.totalGoldenHarvested || 0}`, hi: true },
        { lbl: 'Продано выпечки', val: `${Math.floor(st.totalLoavesSold || 0).toLocaleString('ru-RU')} шт.`, sub: `Сейчас в печи: ${activeRec.name}` },
        { lbl: 'Всего заработано', val: `${Math.floor(st.totalCoinsEarned || 0).toLocaleString('ru-RU')}`, sub: `Сейчас в кошельке: ${state.coins.toLocaleString('ru-RU')}`, hi: true },
        { lbl: 'Выполнено заказов', val: `${st.ordersCompleted || 0}`, sub: `Лучшая серия срочных: ×${st.bestOrderStreak || 0}` },
        { lbl: 'Сезон и поле', val: `Сезон ${Math.max(1, state.season || 1)}`, sub: `Скошено поля: ${clearedPct.toFixed(1)}%` },
        { lbl: 'Время на ферме', val: clockText, sub: `Найдено сундуков: ${st.treasuresFound || 0}` },
        { lbl: 'Инструмент в руках', val: activeTool.name, sub: activeTool.perkName ? `${activeTool.perkName}: ${activeTool.perkDesc}` : '' },
        { lbl: 'Бонусы витрины', val: `${foundSet.size} / ${ARTIFACTS.length} артеф.`, sub: `+${yPct}% урожай · +${sPct}% бег · +${bPct}% цена · +${kPct}% печь` }
      ];
      tiles.forEach((t, idx) => {
        const div = document.createElement('div');
        div.className = `stat-tile${t.hi ? ' highlight' : ''}`;
        div.style.animationDelay = `${idx * 35}ms`;
        div.innerHTML = `
          <div class="stat-lbl">${t.lbl}</div>
          <div class="stat-val">${t.val}</div>
          <div class="stat-sub">${t.sub}</div>
        `;
        grid.appendChild(div);
      });
      this.el.achContent.appendChild(grid);
      return;
    }

    if (this.journalTab === 'artifacts') {
      const artHead = document.createElement('div');
      artHead.className = 'artifact-section-head';
      artHead.innerHTML = `
        <span>Витрина коллекционера: ${foundSet.size} / ${ARTIFACTS.length} редких находок с поля</span>
        <span>Бонусы: +${yPct}% урожай · +${sPct}% бег · +${bPct}% выпечка · +${kPct}% печь</span>
      `;
      this.el.achContent.appendChild(artHead);

      ARTIFACTS.forEach((art, idx) => {
        const found = foundSet.has(art.id);
        const card = document.createElement('div');
        card.className = `artifact-card${found ? ' found clickable' : ''}`;
        card.style.animationDelay = `${idx * 30}ms`;
        if (found) {
          card.style.cursor = 'pointer';
          card.setAttribute('role', 'button');
          card.setAttribute('tabindex', '0');
        }
        card.innerHTML = `
          <div>
            <div class="ach-head">
              <span class="ach-title">${found ? art.name : 'Неизвестная находка'}</span>
              <span class="ach-badge">${found ? `${iconSlot('check')}3D осмотр` : 'В пшенице'}</span>
            </div>
            <div class="ach-desc">${found ? (art.description || 'Выставлено на почётной витрине в хабе фермы.') : 'Редко попадается при кошении спелых колосьев.'}</div>
          </div>
          <div class="artifact-bonus">${found ? `${art.bonusText} · Нажми, чтобы рассмотреть в 3D` : 'Пассивный бонус откроется после находки'}</div>
        `;
        if (found) {
          const openInspect = () => this.cb.onInspectArtifact?.(art);
          card.addEventListener('click', openInspect);
          card.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openInspect(); }
          });
        }
        this.el.achContent.appendChild(card);
      });
      return;
    }

    if (this.journalTab === 'fishing') {
      const f = state.fishing || {};
      const caughtMap = f.caughtBySpecies || {};
      const bestMap = f.bestWeightBySpecies || {};
      const discovered = FISH_SPECIES.filter((sp) => (caughtMap[sp.id] || 0) > 0).length;
      const bestSp = f.bestSpeciesId ? getFishSpeciesById(f.bestSpeciesId) : null;

      const fHead = document.createElement('div');
      fHead.className = 'artifact-section-head';
      fHead.innerHTML = `
        <span>Журнал рыбака: открыто ${discovered} / ${FISH_SPECIES.length} видов · Всего поймано: ${f.totalCaught || 0}</span>
        <span>${bestSp && f.bestWeightKg > 0 ? `Рекорд: ${bestSp.name} (${Number(f.bestWeightKg).toFixed(2)} кг)` : 'Удочка и снасти продаются в Магазине → Рыбалка'}</span>
      `;
      this.el.achContent.appendChild(fHead);

      FISH_SPECIES.forEach((sp, idx) => {
        const cnt = caughtMap[sp.id] || 0;
        const known = cnt > 0;
        const bestW = bestMap[sp.id] || 0;
        const card = document.createElement('div');
        card.className = `artifact-card fish-bestiary-card${known ? ' found' : ''}`;
        card.style.animationDelay = `${idx * 30}ms`;
        card.innerHTML = `
          <div>
            <div class="fish-bestiary-head">
              <div class="fish-icon-badge${known ? '' : ' silhouette'}" style="background:${sp.color}">
                ${iconSlot('fish', 'md')}
              </div>
              <div style="flex:1;min-width:0;">
                <div class="ach-head">
                  <span class="ach-title">${known ? sp.name : '???'}</span>
                  <span class="fish-rarity-pill ${sp.rarity}">${sp.rarityLabel}</span>
                </div>
                <div class="ach-desc">${known
                  ? `Поймано: ${cnt} шт.${bestW > 0 ? ` · Рекорд: ${Number(bestW).toFixed(2)} кг` : ''}`
                  : 'Неизвестная рыба. Обитает в озере у причала.'}</div>
              </div>
            </div>
          </div>
          <div class="artifact-bonus">${known
            ? `Даёт +${sp.fishValue} порц. свежей рыбы (для Рыбного пирога и заказов)`
            : `Диапазон веса: ${sp.weightRange[0]}–${sp.weightRange[1]} кг`}</div>
        `;
        this.el.achContent.appendChild(card);
      });
      return;
    }

    const clearedPct = Number(meta.clearedPercent || 0);
    ACHIEVEMENTS.forEach((ach, idx) => {
      const done = unlockedSet.has(ach.id);
      const prog = this._getAchievementProgress(ach.id, state, clearedPct);
      const ratio = done ? 1 : Math.max(0, Math.min(1, prog.cur / Math.max(1, prog.max)));
      const card = document.createElement('div');
      card.className = `ach-card${done ? ' unlocked' : ''}`;
      card.style.animationDelay = `${idx * 30}ms`;
      card.innerHTML = `
        <div>
          <div class="ach-head">
            <span class="ach-title">${ach.title}</span>
            <span class="ach-badge">${done ? `${iconSlot('check')}Выполнено` : 'В процессе'}</span>
          </div>
          <div class="ach-desc">${ach.description}</div>
          <div class="ach-prog-wrap">
            <div class="ach-prog-track"><div class="ach-prog-fill" style="width:${Math.round(ratio * 100)}%"></div></div>
            <span class="ach-prog-txt">${done ? '100%' : `${prog.cur}/${prog.max}`}</span>
          </div>
        </div>
        <div class="ach-reward">
          ${iconSlot('coin')}
          <span>Награда: +${ach.reward} монет</span>
        </div>
      `;
      this.el.achContent.appendChild(card);
    });
  }

  setShopTab(tabId) {
    this.shopTab = tabId || 'tools';
    document.querySelectorAll('#shop-modal .tab-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.tab === this.shopTab);
    });
  }

  updateFishOrderTimerText(cooldownSec) {
    if (!this.el.shopContent) return;
    const el = this.el.shopContent.querySelector('[data-fish-order-timer]');
    if (!el) return;
    const cd = Math.max(0, Math.ceil(cooldownSec || 0));
    const mm = String(Math.floor(cd / 60)).padStart(2, '0');
    const ss = String(cd % 60).padStart(2, '0');
    const txt = `${mm}:${ss}`;
    if (el.textContent !== txt) el.textContent = txt;
  }

  renderFinale(state) {
    const season = Math.max(1, state?.season || 1);
    const nextSeason = season + 1;
    const reward = getSeasonRewardCoins(season);
    const stats = state?.stats || {};
    const achCount = Array.isArray(state?.unlockedAchievements) ? state.unlockedAchievements.length : 0;
    const fishCaught = Math.floor(state?.fishing?.totalCaught || 0);
    const fishSpeciesCount = Object.keys(state?.fishing?.caughtBySpecies || {}).length;
    const loavesBaked = Math.floor(stats.totalLoavesBaked || 0);

    if (this.el.finaleTitle) {
      this.el.finaleTitle.textContent = `Золотой триумф — Сезон ${season}!`;
    }
    if (this.el.finaleNextBtn) {
      this.el.finaleNextBtn.textContent = `Перейти в Сезон ${nextSeason} (+${reward.toLocaleString('ru-RU')} монет)`;
    }
    if (this.el.finaleStatsGrid) {
      const items = [
        ['Собрано пшеницы', `${Math.floor(stats.totalWheatHarvested || 0).toLocaleString('ru-RU')}`],
        ['Заработано монет', `${Math.floor(stats.totalCoinsEarned || 0).toLocaleString('ru-RU')}`],
        ['Выпечено хлеба', `${loavesBaked.toLocaleString('ru-RU')}`],
        ['Поймано рыбы', `${fishCaught.toLocaleString('ru-RU')} (${fishSpeciesCount} вид.)`],
        ['Открыто достижений', `${achCount}`],
        ['Награда за финал', `+${reward.toLocaleString('ru-RU')} монет`]
      ];
      this.el.finaleStatsGrid.innerHTML = items.map(([label, val]) =>
        `<div style="background:rgba(255,248,225,0.09); border:1px solid rgba(240,184,40,0.35); border-radius:10px; padding:8px 10px;">` +
        `<div style="font-size:11.5px; opacity:0.78;">${label}</div>` +
        `<div style="font-size:15.5px; font-weight:700; color:#ffd858; margin-top:2px;">${val}</div>` +
        `</div>`
      ).join('');
    }
  }

  renderBarn(state) {
    if (!this.el.barnContent) return;
    const barn = state.barn || { stage: 0, modules: [] };
    const mats = state.materials || { timber: 0, bricks: 0, blueprints: 0 };
    const season = state.season || 1;
    if (this.el.barnStageBadge) this.el.barnStageBadge.textContent = `Этап ${barn.stage} / 4`;
    if (this.el.barnMaterialsBar) {
      this.el.barnMaterialsBar.textContent =
        `Стройматериалы: Брёвна ${mats.timber} · Кирпичи ${mats.bricks} · Чертежи ${mats.blueprints} · Монеты ${state.coins.toLocaleString('ru-RU')}`;
    }
    this.el.barnContent.innerHTML = '';

    // 1. Активный стройконтракт
    const cc = state.constructionContract;
    if (cc) {
      const pct = Math.min(100, Math.round(((cc.progress || 0) / Math.max(1, cc.target)) * 100));
      const rm = cc.rewardMaterials || {};
      const ccCard = document.createElement('div');
      ccCard.className = 'shop-item equipped';
      ccCard.innerHTML = `
        <div>
          <div class="shop-item-head">
            <div class="shop-item-title">${iconSlot('field', '')}<span>${cc.title}</span></div>
            <span class="shop-item-lvl">${Math.floor(cc.progress || 0)} / ${cc.target} (${pct}%)</span>
          </div>
          <div class="shop-item-desc">Награда: Брёвна +${rm.timber || 0}, Кирпичи +${rm.bricks || 0}, Чертежи +${rm.blueprints || 0}.</div>
          <div class="shop-item-meta">${getSeasonUnlockSummary(season)}</div>
        </div>
      `;
      this.el.barnContent.appendChild(ccCard);
    }

    // 2. Следующий этап строительства амбара
    const nextStageDef = BARN_STAGES.find((s) => s.stage === (barn.stage || 0) + 1);
    if (nextStageDef) {
      const req = nextStageDef.costMaterials || {};
      const seasonLocked = season < (nextStageDef.minSeason || 1);
      const hasMats = mats.timber >= (req.timber || 0) && mats.bricks >= (req.bricks || 0) && mats.blueprints >= (req.blueprints || 0);
      const canAfford = state.coins >= nextStageDef.costCoins && hasMats && !seasonLocked;
      const stCard = document.createElement('div');
      stCard.className = 'shop-item';
      stCard.innerHTML = `
        <div>
          <div class="shop-item-head">
            <div class="shop-item-title">${iconSlot('crown', '')}<span>${nextStageDef.name}</span></div>
            <span class="shop-item-lvl">${seasonLocked ? `Нужен Сезон ${nextStageDef.minSeason}` : 'Стройка'}</span>
          </div>
          <div class="shop-item-desc">${nextStageDef.description}</div>
          <div class="shop-item-meta">Нужно: Брёвна ${req.timber || 0}, Кирпичи ${req.bricks || 0}, Чертежи ${req.blueprints || 0} и ${nextStageDef.costCoins.toLocaleString('ru-RU')} монет</div>
        </div>
      `;
      const btn = document.createElement('button');
      btn.className = 'cartoon-btn small-btn primary-btn';
      btn.disabled = !canAfford;
      btn.innerHTML = seasonLocked
        ? `${iconSlot('lock')}<span>Откроется в Сезоне ${nextStageDef.minSeason}</span>`
        : `<span>Построить ·</span>${iconSlot('coin')}<span>${nextStageDef.costCoins.toLocaleString('ru-RU')}</span>`;
      btn.addEventListener('click', () => this.cb.onBuildBarnStage?.());
      stCard.appendChild(btn);
      this.el.barnContent.appendChild(stCard);
    } else {
      const doneCard = document.createElement('div');
      doneCard.className = 'shop-item equipped';
      doneCard.innerHTML = `
        <div>
          <div class="shop-item-head">
            <div class="shop-item-title">${iconSlot('check', '')}<span>Амбар полностью построен!</span></div>
            <span class="shop-item-lvl">4 / 4</span>
          </div>
          <div class="shop-item-desc">Поднимись по дубовой лестнице на 2-й этаж — сеновал и балкон сохраняются во всех будущих сезонах!</div>
        </div>
      `;
      this.el.barnContent.appendChild(doneCard);
    }

    // 3. Обустройство 1-го этажа амбара (Верстак, Стеллаж, Уютный уголок)
    for (const mod of BARN_MODULES) {
      const built = Array.isArray(barn.modules) && barn.modules.includes(mod.id);
      const minStage = typeof mod.minBarnStage === 'number' ? mod.minBarnStage : 3;
      const locked = (barn.stage || 0) < minStage;
      const req = mod.costMaterials || {};
      const needMats = (req.timber || 0) + (req.bricks || 0) + (req.blueprints || 0) > 0;
      const hasMats = mats.timber >= (req.timber || 0) && mats.bricks >= (req.bricks || 0) && mats.blueprints >= (req.blueprints || 0);
      const canAfford = !built && !locked && state.coins >= mod.costCoins && hasMats;
      const stageBadge = built ? 'Установлено' : (minStage <= 0 ? 'Без амбара' : `Этап ${minStage}+`);
      const costLine = needMats
        ? `Нужно: Брёвна ${req.timber || 0}, Кирпичи ${req.bricks || 0}, Чертежи ${req.blueprints || 0} и ${mod.costCoins.toLocaleString('ru-RU')} монет`
        : `Цена: ${mod.costCoins.toLocaleString('ru-RU')} монет (стройматериалы не нужны)`;
      const mCard = document.createElement('div');
      mCard.className = `shop-item${built ? ' equipped' : ''}`;
      mCard.innerHTML = `
        <div>
          <div class="shop-item-head">
            <div class="shop-item-title">${iconSlot(mod.shopMusic ? 'radio' : 'gear', '')}<span>${mod.name}</span></div>
            <span class="shop-item-lvl">${stageBadge}</span>
          </div>
          <div class="shop-item-desc">${mod.description}</div>
          <div class="shop-item-meta">${costLine}</div>
        </div>
      `;
      const btn = document.createElement('button');
      if (built) {
        btn.className = 'cartoon-btn small-btn';
        btn.disabled = true;
        btn.innerHTML = `${iconSlot('check')}<span>Установлено в амбаре</span>`;
      } else if (locked) {
        btn.className = 'cartoon-btn small-btn';
        btn.disabled = true;
        btn.innerHTML = `${iconSlot('lock')}<span>Нужен Этап ${mod.minBarnStage}</span>`;
      } else {
        btn.className = 'cartoon-btn small-btn primary-btn';
        btn.disabled = !canAfford;
        btn.innerHTML = `<span>Поставить ·</span>${iconSlot('coin')}<span>${mod.costCoins.toLocaleString('ru-RU')}</span>`;
      }
      btn.addEventListener('click', () => this.cb.onBuildBarnModule?.(mod.id));
      mCard.appendChild(btn);
      this.el.barnContent.appendChild(mCard);
    }
  }

  renderShop(state) {
    if (this.el.shopCoins) this.el.shopCoins.textContent = state.coins.toLocaleString('ru-RU');
    if (!this.el.shopContent) return;
    this.el.shopContent.innerHTML = '';

    if (this.shopTab === 'tools') {
      for (const tool of TOOLS) {
        const owned = state.ownedTools.includes(tool.id);
        const equipped = state.equippedToolId === tool.id;
        const unlocked = isToolUnlockedToBuy(tool.id, state.ownedTools);
        const canAfford = state.coins >= tool.price;

        const card = document.createElement('div');
        card.className = `shop-item${equipped ? ' equipped' : ''}`;

        const statsLine = tool.isVehicle
          ? `Жатка ${tool.arcWidth.toFixed(1)}м · Тюки по ${tool.baleSize} ед. · Скорость ${Math.round(tool.speedMult * 100)}%`
          : `Ширина ${tool.arcWidth.toFixed(1)}м · Урожай ×${tool.yieldBonus}${tool.capacityBonus > 0 ? ` · +${tool.capacityBonus} вмест.` : ''}`;
        let btnHtml = `<span>Купить ·</span>${iconSlot('coin')}<span>${tool.price.toLocaleString('ru-RU')}</span>`;
        let btnDisabled = !unlocked || !canAfford;
        let btnClass = 'cartoon-btn small-btn primary-btn';

        if (equipped) {
          btnHtml = `${iconSlot('check')}<span>Выбрано</span>`;
          btnDisabled = true;
          btnClass = 'cartoon-btn small-btn';
        } else if (owned) {
          btnHtml = '<span>Взять в руки</span>';
          btnDisabled = false;
          btnClass = 'cartoon-btn small-btn secondary-btn';
        } else if (!unlocked) {
          btnHtml = `${iconSlot('lock')}<span>Нужен прошлый</span>`;
          btnDisabled = true;
        }

        card.innerHTML = `
          <div>
            <div class="shop-item-head">
              <div class="shop-item-title">${iconSlot(tool.id, '')}<span>${tool.name}</span></div>
              <span class="shop-item-lvl">Тир ${tool.tier + 1}</span>
            </div>
            <div class="shop-item-desc">${tool.description}</div>
            <div class="shop-item-meta">${statsLine}</div>
            ${tool.perkName ? `<div class="tool-perk-badge"><b>Особенность — ${tool.perkName}:</b> ${tool.perkDesc}</div>` : ''}
          </div>
        `;

        const btn = document.createElement('button');
        btn.className = btnClass;
        btn.disabled = btnDisabled;
        btn.innerHTML = btnHtml;
        btn.addEventListener('click', () => this.cb.onBuyOrEquipTool?.(tool.id));
        card.appendChild(btn);
        this.el.shopContent.appendChild(card);
      }
      return;
    }

    if (this.shopTab === 'recipes') {
      const wmStage = Math.max(0, Math.floor(Number(state.windmillStage) || 0));
      const nextWm = getWindmillStageDef(wmStage + 1);
      const mats = state.materials || { timber: 0, bricks: 0, blueprints: 0 };

      if (nextWm) {
        const req = nextWm.costMaterials || {};
        const hasMats = (mats.timber || 0) >= (req.timber || 0) &&
          (mats.bricks || 0) >= (req.bricks || 0) &&
          (mats.blueprints || 0) >= (req.blueprints || 0);
        const canBuild = state.coins >= nextWm.costCoins && hasMats;
        const wmCard = document.createElement('div');
        wmCard.className = 'shop-item';
        wmCard.innerHTML = `
          <div>
            <div class="shop-item-head">
              <div class="shop-item-title">${iconSlot('windmill', '')}<span>Ветряная мельница · ${nextWm.name}</span></div>
              <span class="shop-item-lvl">Этап ${wmStage}/2</span>
            </div>
            <div class="shop-item-desc">${nextWm.description}</div>
            <div class="shop-item-meta">Нужно: Брёвна ${req.timber || 0} (есть ${mats.timber || 0}), Кирпичи ${req.bricks || 0} (есть ${mats.bricks || 0})${req.blueprints ? `, Чертежи ${req.blueprints} (есть ${mats.blueprints || 0})` : ''} · ${nextWm.costCoins.toLocaleString('ru-RU')} монет</div>
          </div>
        `;
        const wBtn = document.createElement('button');
        wBtn.className = 'cartoon-btn small-btn primary-btn';
        wBtn.disabled = !canBuild;
        wBtn.innerHTML = `<span>Построить ·</span>${iconSlot('coin')}<span>${nextWm.costCoins.toLocaleString('ru-RU')}</span>`;
        wBtn.addEventListener('click', () => this.cb.onUpgradeWindmill?.());
        wmCard.appendChild(wBtn);
        this.el.shopContent.appendChild(wmCard);
      }

      const apiary = state.apiary || { hiveCount: 0, hives: [] };
      const hiveCount = apiary.hiveCount || 0;
      const nextHivePrice = getApiaryHivePrice(hiveCount);
      const readyCount = (apiary.hives || []).filter((h) => h && h.ready).length;
      const apCard = document.createElement('div');
      apCard.className = 'shop-item';
      apCard.innerHTML = `
        <div>
          <div class="shop-item-head">
            <div class="shop-item-title">${iconSlot('beehive', '')}<span>Пасека на опушке</span></div>
            <span class="shop-item-lvl">Ульи: ${hiveCount}/${APIARY_CONFIG.MAX_HIVES}</span>
          </div>
          <div class="shop-item-desc">Находится на северо-западном краю карты (напротив пляжа). Даёт мёд для Медового пирога (цикл 90 сек, сбор с дымарем).</div>
          <div class="shop-item-meta">${iconSlot('honey', '')} Мёд в запасе: ${state.honeyInventory || 0} банок${hiveCount > 0 ? ` · Готово к сбору: ${readyCount} из ${hiveCount}` : ''}</div>
        </div>
      `;
      const apBtn = document.createElement('button');
      if (nextHivePrice === null) {
        apBtn.className = 'cartoon-btn small-btn';
        apBtn.disabled = true;
        apBtn.innerHTML = `${iconSlot('check')}<span>Все 4 улья стоят</span>`;
      } else {
        apBtn.className = 'cartoon-btn small-btn primary-btn';
        apBtn.disabled = state.coins < nextHivePrice;
        const lbl = hiveCount === 0 ? 'Открыть пасеку ·' : `Улей №${hiveCount + 1} ·`;
        apBtn.innerHTML = `<span>${lbl}</span>${iconSlot('coin')}<span>${nextHivePrice.toLocaleString('ru-RU')}</span>`;
        apBtn.addEventListener('click', () => this.cb.onBuyApiaryHive?.());
      }
      apCard.appendChild(apBtn);
      this.el.shopContent.appendChild(apCard);

      const unlocked = new Set(state.unlockedRecipes || ['country_loaf']);
      const activeId = state.activeRecipeId || 'country_loaf';
      for (const rec of BAKERY_RECIPES) {
        const wmUnlocked = isRecipeUnlockedByWindmill(rec.id, wmStage);
        const isOwned = unlocked.has(rec.id);
        const isActive = activeId === rec.id;
        const canAfford = state.coins >= rec.unlockCost;
        const dMult = getRecipeDemandMultiplier(state.recipeDemand, rec.id);
        const dPct = Math.round((dMult - 1) * 100);
        const dCls = dPct >= 5 ? 'up' : (dPct <= -5 ? 'down' : 'flat');
        const dTxt = dPct > 0 ? `Спрос +${dPct}%` : (dPct < 0 ? `Спрос ${dPct}%` : 'Спрос норм.');
        const priceNow = getRecipeSellPrice(state.upgrades, rec.id, dMult, state.foundArtifacts);
        const bakeSec = getRecipeBakeTime(state.upgrades, rec.id, state.foundArtifacts);

        const ingBits = [`${rec.wheatCost} пшен.`];
        if (rec.fishCost) ingBits.push(`${rec.fishCost} рыб.`);
        if (rec.honeyCost) ingBits.push(`${rec.honeyCost} мёд`);

        const stockInfo = rec.fishCost
          ? ` · Улов: ${state.fishInventory || 0} шт.`
          : (rec.honeyCost ? ` · Мёд: ${state.honeyInventory || 0} б.` : '');

        const card = document.createElement('div');
        card.className = `shop-item${isActive ? ' equipped' : ''}`;
        card.innerHTML = `
          <div>
            <div class="shop-item-head">
              <div class="shop-item-title">${iconSlot(rec.honeyCost ? 'honey' : 'bread', '')}<span>${rec.name}</span><span class="demand-pill ${dCls}">${dTxt}</span></div>
              <span class="shop-item-lvl">${ingBits.join(' + ')}</span>
            </div>
            <div class="shop-item-desc">${rec.description}</div>
            <div class="shop-item-meta">Цена сейчас: ~${priceNow} мон./шт · Выпечка: ${bakeSec.toFixed(1)}с${stockInfo}</div>
          </div>
        `;
        const btn = document.createElement('button');
        if (!wmUnlocked) {
          btn.className = 'cartoon-btn small-btn';
          btn.disabled = true;
          btn.innerHTML = `${iconSlot('lock')}<span>Нужна Ветряная мельница</span>`;
        } else if (isActive) {
          btn.className = 'cartoon-btn small-btn';
          btn.disabled = true;
          btn.innerHTML = `${iconSlot('check')}<span>Печётся сейчас</span>`;
        } else if (isOwned) {
          btn.className = 'cartoon-btn small-btn secondary-btn';
          btn.innerHTML = '<span>Выбрать рецепт</span>';
        } else {
          btn.className = 'cartoon-btn small-btn primary-btn';
          btn.disabled = !canAfford;
          btn.innerHTML = `<span>Открыть ·</span>${iconSlot('coin')}<span>${rec.unlockCost.toLocaleString('ru-RU')}</span>`;
        }
        btn.addEventListener('click', () => this.cb.onBuyOrSelectRecipe?.(rec.id));
        card.appendChild(btn);
        this.el.shopContent.appendChild(card);
      }
      return;
    }

    if (this.shopTab === 'fishing') {
      const f = state.fishing || {};
      const rodOwned = Boolean(f.rodOwned);
      const tackle = f.tackle || { bobber: 0, bait: 0, reel: 0 };
      const fishInv = state.fishInventory || 0;

      const addSection = (title) => {
        const h = document.createElement('div');
        h.className = 'shop-section-title';
        h.textContent = title;
        this.el.shopContent.appendChild(h);
      };

      // 1. Удочка рыбака
      addSection('Снаряжение для рыбалки на озере');
      const rodCard = document.createElement('div');
      rodCard.className = `shop-item${rodOwned ? ' equipped' : ''}`;
      rodCard.innerHTML = `
        <div>
          <div class="shop-item-head">
            <div class="shop-item-title">${iconSlot('rod', '')}<span>Удочка рыбака</span></div>
            <span class="shop-item-lvl">${rodOwned ? 'Куплена' : 'Допуск к озеру'}</span>
          </div>
          <div class="shop-item-desc">Открывает рыбалку на стульчиках у озера, снасти и заказы на свежую рыбу (раз в 15 минут).</div>
          <div class="shop-item-meta">Свежей рыбы в запасе: ${fishInv} шт. · Поймано всего: ${f.totalCaught || 0}</div>
        </div>
      `;
      const rodBtn = document.createElement('button');
      if (rodOwned) {
        rodBtn.className = 'cartoon-btn small-btn';
        rodBtn.disabled = true;
        rodBtn.innerHTML = `${iconSlot('check')}<span>Удочка готова</span>`;
      } else {
        rodBtn.className = 'cartoon-btn small-btn primary-btn';
        rodBtn.disabled = state.coins < FISHING_ROD_PRICE;
        rodBtn.innerHTML = `<span>Купить ·</span>${iconSlot('coin')}<span>${FISHING_ROD_PRICE.toLocaleString('ru-RU')}</span>`;
        rodBtn.addEventListener('click', () => this.cb.onBuyFishingRod?.());
      }
      rodCard.appendChild(rodBtn);
      this.el.shopContent.appendChild(rodCard);

      // 2. Лимитированный заказ на свежую рыбу (раз в 15 минут)
      addSection('Заказ на свежую рыбу (раз в 15 минут)');
      const ordCard = document.createElement('div');
      ordCard.className = 'shop-item fish-order-card';
      if (!rodOwned) {
        ordCard.innerHTML = `
          <div>
            <div class="shop-item-head">
              <div class="shop-item-title">${iconSlot('fish', '')}<span>Ограниченные заказы на улов</span></div>
              <span class="shop-item-lvl">Закрыто</span>
            </div>
            <div class="shop-item-desc">Купи «Удочку рыбака», чтобы принимать выгодные заказы на 3–8 свежей рыбы раз в 15 минут.</div>
          </div>
        `;
      } else if (f.fishOrder) {
        const ord = f.fishOrder;
        const canTurnIn = fishInv >= ord.fishRequired;
        ordCard.innerHTML = `
          <div>
            <div class="shop-item-head">
              <div class="shop-item-title">${iconSlot('fish', '')}<span>${ord.title}</span></div>
              <span class="shop-item-lvl">${Math.min(fishInv, ord.fishRequired)} / ${ord.fishRequired} рыб.</span>
            </div>
            <div class="shop-item-desc">Сдай свежий улов по заказу и получи щедрую оплату. После сдачи следующий заказ придёт через 15 минут.</div>
            <div class="shop-item-meta">Награда: +${ord.reward.toLocaleString('ru-RU')} монет · В запасе: ${fishInv} рыб.</div>
          </div>
        `;
        const ordBtn = document.createElement('button');
        ordBtn.className = 'cartoon-btn small-btn primary-btn';
        ordBtn.disabled = !canTurnIn;
        ordBtn.innerHTML = canTurnIn
          ? `<span>Сдать улов · +</span>${iconSlot('coin')}<span>${ord.reward.toLocaleString('ru-RU')}</span>`
          : `<span>Нужно ${ord.fishRequired} свежей рыбы</span>`;
        ordBtn.addEventListener('click', () => this.cb.onFulfillFishOrder?.());
        ordCard.appendChild(ordBtn);
      } else {
        const cd = Math.max(0, Math.ceil(f.fishOrderCooldown || 0));
        const mm = String(Math.floor(cd / 60)).padStart(2, '0');
        const ss = String(cd % 60).padStart(2, '0');
        ordCard.innerHTML = `
          <div>
            <div class="shop-item-head">
              <div class="shop-item-title">${iconSlot('fish', '')}<span>Рынок ждёт свежую партию</span></div>
              <span class="shop-item-lvl fish-order-timer" data-fish-order-timer>${mm}:${ss}</span>
            </div>
            <div class="shop-item-desc">Лимит продажи свежей рыбы исчерпан. Новый заказ на 3–8 рыб появится по таймеру — пока можно печь «Рыбный пирог»!</div>
            <div class="shop-item-meta">Свежей рыбы в запасе: ${fishInv} шт.</div>
          </div>
        `;
      }
      this.el.shopContent.appendChild(ordCard);

      // 3. Снасти и апгрейды рыбалки
      addSection('Снасти и апгрейды удочки');
      for (const def of Object.values(FISHING_TACKLE_UPGRADES)) {
        const lvl = tackle[def.id] || 0;
        const isMax = lvl >= def.maxLevel;
        const cost = getFishingTackleCost(def.id, lvl);
        const canAfford = rodOwned && !isMax && cost !== null && state.coins >= cost;
        let meta = '';
        if (def.id === 'bobber') meta = `Бонус ширины шкалы: +${(lvl * 4.5).toFixed(1)}%`;
        else if (def.id === 'bait') meta = `Ожидание −${lvl * 16}% · Шанс редких +${lvl * 25}%`;
        else if (def.id === 'reel') meta = `Срыв −${lvl * 18}% · Скорость поимки +${lvl * 10}%`;

        const card = document.createElement('div');
        card.className = `shop-item${isMax ? ' equipped' : ''}`;
        card.innerHTML = `
          <div>
            <div class="shop-item-head">
              <div class="shop-item-title">${iconSlot('rod', '')}<span>${def.name}</span></div>
              <span class="shop-item-lvl">Ур. ${lvl}/${def.maxLevel}</span>
            </div>
            <div class="shop-item-desc">${def.description}</div>
            <div class="shop-item-meta">${meta}</div>
          </div>
        `;
        const btn = document.createElement('button');
        if (!rodOwned) {
          btn.className = 'cartoon-btn small-btn';
          btn.disabled = true;
          btn.innerHTML = `${iconSlot('lock')}<span>Нужна удочка</span>`;
        } else if (isMax) {
          btn.className = 'cartoon-btn small-btn';
          btn.disabled = true;
          btn.innerHTML = `${iconSlot('check')}<span>МАКС</span>`;
        } else {
          btn.className = 'cartoon-btn small-btn primary-btn';
          btn.disabled = !canAfford;
          btn.innerHTML = `<span>Улучшить ·</span>${iconSlot('coin')}<span>${cost.toLocaleString('ru-RU')}</span>`;
          btn.addEventListener('click', () => this.cb.onBuyFishingTackle?.(def.id));
        }
        card.appendChild(btn);
        this.el.shopContent.appendChild(card);
      }
      return;
    }

    if (this.shopTab === 'attachments') {
      const ownsTractor = Array.isArray(state.ownedTools) && state.ownedTools.includes('mini_tractor');
      const ownedAtts = Array.isArray(state.ownedAttachments) ? state.ownedAttachments : ['none'];
      const activeId = state.activeAttachmentId || 'none';
      for (const att of TRACTOR_ATTACHMENTS) {
        const owned = ownedAtts.includes(att.id);
        const equipped = activeId === att.id;
        const locked = att.id !== 'none' && !ownsTractor;
        const canAfford = state.coins >= att.price;

        const card = document.createElement('div');
        card.className = `shop-item${equipped ? ' equipped' : ''}`;
        card.innerHTML = `
          <div>
            <div class="shop-item-head">
              <div class="shop-item-title">${iconSlot('mini_tractor', '')}<span>${att.name}</span></div>
              <span class="shop-item-lvl">${att.id === 'none' ? 'База' : 'Навесное'}</span>
            </div>
            <div class="shop-item-desc">${att.description}</div>
          </div>
        `;
        const btn = document.createElement('button');
        if (equipped) {
          btn.className = 'cartoon-btn small-btn';
          btn.disabled = true;
          btn.innerHTML = `${iconSlot('check')}<span>Установлено</span>`;
        } else if (owned) {
          btn.className = 'cartoon-btn small-btn secondary-btn';
          btn.innerHTML = '<span>Установить</span>';
        } else if (locked) {
          btn.className = 'cartoon-btn small-btn';
          btn.disabled = true;
          btn.innerHTML = `${iconSlot('lock')}<span>Нужен трактор</span>`;
        } else {
          btn.className = 'cartoon-btn small-btn primary-btn';
          btn.disabled = !canAfford;
          btn.innerHTML = `<span>Купить ·</span>${iconSlot('coin')}<span>${att.price.toLocaleString('ru-RU')}</span>`;
        }
        btn.addEventListener('click', () => this.cb.onBuyOrEquipAttachment?.(att.id));
        card.appendChild(btn);
        this.el.shopContent.appendChild(card);
      }
      return;
    }

    if (this.shopTab === 'style') {
      const cos = state.cosmetics || {};
      const ownedPaints = new Set(cos.ownedPaints || ['classic_red']);
      const ownedOutfits = new Set(cos.ownedOutfits || ['classic']);
      const ownedDecor = new Set(cos.ownedDecor || []);
      const hexStr = (num) => `#${Number(num).toString(16).padStart(6, '0')}`;

      const addSection = (title) => {
        const h = document.createElement('div');
        h.className = 'shop-section-title';
        h.textContent = title;
        this.el.shopContent.appendChild(h);
      };

      addSection('Забор усадьбы (3 стиля на выбор)');
      const activeFence = cos.fenceStyle || 'classic_ranch';
      for (const fence of FENCE_STYLES) {
        const isEq = activeFence === fence.id;
        const card = document.createElement('div');
        card.className = `shop-item${isEq ? ' equipped' : ''}`;
        card.innerHTML = `
          <div>
            <div class="shop-item-head">
              <div class="shop-item-title">
                <span>${fence.name}</span>
                <span class="swatch-preview">
                  <span class="swatch-dot" style="background:${fence.swatchA}"></span>
                  <span class="swatch-dot" style="background:${fence.swatchB}"></span>
                </span>
              </div>
            </div>
            <div class="shop-item-desc">${fence.desc}</div>
          </div>
        `;
        const btn = document.createElement('button');
        if (isEq) {
          btn.className = 'cartoon-btn small-btn';
          btn.disabled = true;
          btn.innerHTML = `${iconSlot('check')}<span>Установлен</span>`;
        } else {
          btn.className = 'cartoon-btn small-btn secondary-btn';
          btn.innerHTML = '<span>Выбрать</span>';
        }
        btn.addEventListener('click', () => this.cb.onSelectFenceStyle?.(fence.id));
        card.appendChild(btn);
        this.el.shopContent.appendChild(card);
      }

      addSection('Покраска техники (трактор и комбайн)');
      for (const paint of VEHICLE_PAINTS) {
        const isOwned = ownedPaints.has(paint.id);
        const isEq = (cos.vehiclePaint || 'classic_red') === paint.id;
        const canAfford = state.coins >= paint.price;
        const card = document.createElement('div');
        card.className = `shop-item${isEq ? ' equipped' : ''}`;
        card.innerHTML = `
          <div>
            <div class="shop-item-head">
              <div class="shop-item-title">
                <span>${paint.name}</span>
                <span class="swatch-preview">
                  <span class="swatch-dot" style="background:${hexStr(paint.tractorHex)}"></span>
                  <span class="swatch-dot" style="background:${hexStr(paint.combineHex)}"></span>
                  <span class="swatch-dot" style="background:${hexStr(paint.accentHex)}"></span>
                </span>
              </div>
            </div>
            <div class="shop-item-desc">Фирменная расцветка трактора и комбайна.</div>
          </div>
        `;
        const btn = document.createElement('button');
        if (isEq) {
          btn.className = 'cartoon-btn small-btn';
          btn.disabled = true;
          btn.innerHTML = `${iconSlot('check')}<span>Выбрано</span>`;
        } else if (isOwned) {
          btn.className = 'cartoon-btn small-btn secondary-btn';
          btn.innerHTML = '<span>Покрасить</span>';
        } else {
          btn.className = 'cartoon-btn small-btn primary-btn';
          btn.disabled = !canAfford;
          btn.innerHTML = `<span>Купить ·</span>${iconSlot('coin')}<span>${paint.price.toLocaleString('ru-RU')}</span>`;
        }
        btn.addEventListener('click', () => this.cb.onBuyOrEquipPaint?.(paint.id));
        card.appendChild(btn);
        this.el.shopContent.appendChild(card);
      }

      addSection('Образ фермера (рукава в 1-м лице и аватар в коопе)');
      for (const outfit of FARMER_OUTFITS) {
        const isOwned = ownedOutfits.has(outfit.id);
        const isEq = (cos.farmerOutfit || 'classic') === outfit.id;
        const canAfford = state.coins >= outfit.price;
        const card = document.createElement('div');
        card.className = `shop-item${isEq ? ' equipped' : ''}`;
        card.innerHTML = `
          <div>
            <div class="shop-item-head">
              <div class="shop-item-title">
                <span>${outfit.name}</span>
                <span class="swatch-preview">
                  <span class="swatch-dot" style="background:${hexStr(outfit.shirtHex)}"></span>
                  <span class="swatch-dot" style="background:${hexStr(outfit.overallHex)}"></span>
                  <span class="swatch-dot" style="background:${hexStr(outfit.hatHex)}"></span>
                </span>
              </div>
            </div>
            <div class="shop-item-desc">Цвет рубашки, комбинезона и шляпы фермера.</div>
          </div>
        `;
        const btn = document.createElement('button');
        if (isEq) {
          btn.className = 'cartoon-btn small-btn';
          btn.disabled = true;
          btn.innerHTML = `${iconSlot('check')}<span>Надето</span>`;
        } else if (isOwned) {
          btn.className = 'cartoon-btn small-btn secondary-btn';
          btn.innerHTML = '<span>Надеть</span>';
        } else {
          btn.className = 'cartoon-btn small-btn primary-btn';
          btn.disabled = !canAfford;
          btn.innerHTML = `<span>Купить ·</span>${iconSlot('coin')}<span>${outfit.price.toLocaleString('ru-RU')}</span>`;
        }
        btn.addEventListener('click', () => this.cb.onBuyOrEquipOutfit?.(outfit.id));
        card.appendChild(btn);
        this.el.shopContent.appendChild(card);
      }

      addSection('Украшение хаба фермы (3D-декор)');
      for (const decor of HUB_DECOR_ITEMS) {
        const isOwned = ownedDecor.has(decor.id);
        const canAfford = state.coins >= decor.price;
        const card = document.createElement('div');
        card.className = `shop-item${isOwned ? ' equipped' : ''}`;
        card.innerHTML = `
          <div>
            <div class="shop-item-head">
              <div class="shop-item-title">${decor.name}</div>
            </div>
            <div class="shop-item-desc">${decor.description}</div>
          </div>
        `;
        const btn = document.createElement('button');
        if (isOwned) {
          btn.className = 'cartoon-btn small-btn';
          btn.disabled = true;
          btn.innerHTML = `${iconSlot('check')}<span>Установлено</span>`;
        } else {
          btn.className = 'cartoon-btn small-btn primary-btn';
          btn.disabled = !canAfford;
          btn.innerHTML = `<span>Купить ·</span>${iconSlot('coin')}<span>${decor.price.toLocaleString('ru-RU')}</span>`;
        }
        btn.addEventListener('click', () => this.cb.onBuyHubDecor?.(decor.id));
        card.appendChild(btn);
        this.el.shopContent.appendChild(card);
      }
      return;
    }

    if (this.shopTab === 'music') {
      const ownedMods = new Set(state.barn?.modules || []);
      const musicItems = BARN_MODULES.filter((m) => m.shopMusic);
      const note = document.createElement('div');
      note.className = 'shop-section-title';
      note.textContent = 'Музыкальный уголок — доступно сразу без постройки амбара';
      this.el.shopContent.appendChild(note);

      for (const mod of musicItems) {
        const owned = ownedMods.has(mod.id);
        const canAfford = !owned && state.coins >= mod.costCoins;
        const card = document.createElement('div');
        card.className = `shop-item${owned ? ' equipped' : ''}`;
        const badgeText = owned ? 'Установлено' : 'Без амбара';
        const metaText = mod.id === 'guitar_amp_set'
          ? 'В комплекте: ламповый стек HARVEST 100-G MK II (плеер 3 минусовок + свой MP3) и Telecaster на стойке.'
          : '8 живых акустических сэмплов 70-х · Клавиатура или тач-пэды на телефоне.';
        card.innerHTML = `
          <div>
            <div class="shop-item-head">
              <div class="shop-item-title">${iconSlot('radio', '')}<span>${mod.name}</span></div>
              <span class="shop-item-lvl">${badgeText}</span>
            </div>
            <div class="shop-item-desc">${mod.description}</div>
            <div class="shop-item-meta">${metaText}</div>
          </div>
        `;
        const btn = document.createElement('button');
        if (owned) {
          btn.className = 'cartoon-btn small-btn';
          btn.disabled = true;
          btn.innerHTML = `${iconSlot('check')}<span>Установлено у амбара</span>`;
        } else {
          btn.className = 'cartoon-btn small-btn primary-btn';
          btn.disabled = !canAfford;
          btn.innerHTML = `<span>Купить ·</span>${iconSlot('coin')}<span>${mod.costCoins.toLocaleString('ru-RU')}</span>`;
        }
        btn.addEventListener('click', () => this.cb.onBuildBarnModule?.(mod.id));
        card.appendChild(btn);
        this.el.shopContent.appendChild(card);
      }
      return;
    }

    const category = this.shopTab === 'player' ? 'player' : 'bakery';
    for (const def of Object.values(UPGRADES)) {
      if (def.category !== category) continue;
      const lvl = state.upgrades[def.id] || 0;
      const isMax = lvl >= def.maxLevel;
      const cost = getUpgradeCost(def.id, lvl);
      const canAfford = !isMax && state.coins >= cost;

      let meta = '';
      if (def.id === 'backpack') {
        const trBonus = getBackpackTrailerBonus(state.upgrades);
        meta = `Вместимость: ${getBackpackCapacity(state.upgrades, state.equippedToolId)} ед. · Прицеп: +${trBonus} слот.`;
      } else if (def.id === 'baleCarry') meta = `Макс. тюков в руках: ${getMaxCarriedBales(state.upgrades, state.barn)} шт.`;
      else if (def.id === 'baleTrailer') {
        const trBonus = getBackpackTrailerBonus(state.upgrades);
        meta = lvl > 0
          ? `Вместимость прицепа: ${getTrailerBaleCapacity(state.upgrades)} тюк.${trBonus > 0 ? ` (вкл. +${trBonus} от Рюкзака)` : ''}`
          : 'Не куплен (база 8 / 12 тюков + бонус Рюкзака)';
      }
      else if (def.id === 'speed') meta = `Бонус скорости: +${(lvl * 7.5).toFixed(1)}%`;
      else if (def.id === 'yield') meta = `Бонус урожая: +${lvl * 20}%`;
      else if (def.id === 'magnet') meta = `Доп. радиус: +${(lvl * 0.32).toFixed(2)}м`;
      else if (def.id === 'bakeSpeed') meta = `Цикл выпечки: ${getBakeTimePerCycle(state.upgrades).toFixed(2)} сек`;
      else if (def.id === 'breadValue') {
        const tier = getBreadTierInfo(state.upgrades);
        meta = `${tier.name}: база ${getBreadSellPrice(state.upgrades)} монет/шт`;
      } else if (def.id === 'ovenBatch') meta = `За цикл: ${getOvenBatchLoaves(state.upgrades)} шт.`;

      const card = document.createElement('div');
      card.className = 'shop-item';
      card.innerHTML = `
        <div>
          <div class="shop-item-head">
            <div class="shop-item-title">${def.name}</div>
            <span class="shop-item-lvl">Ур. ${lvl}/${def.maxLevel}</span>
          </div>
          <div class="shop-item-desc">${def.description}</div>
          <div class="shop-item-meta">${meta}</div>
        </div>
      `;

      const btn = document.createElement('button');
      btn.className = 'cartoon-btn small-btn primary-btn';
      btn.disabled = isMax || !canAfford;
      btn.innerHTML = isMax
        ? '<span>МАКС. УРОВЕНЬ</span>'
        : `<span>Улучшить ·</span>${iconSlot('coin')}<span>${cost.toLocaleString('ru-RU')}</span>`;
      btn.addEventListener('click', () => this.cb.onBuyUpgrade?.(def.id));
      card.appendChild(btn);
      this.el.shopContent.appendChild(card);
    }
  }

  spawnFloatingNumber(text, isCoin = false) {
    if (!this.el.popupsLayer) return;
    const el = document.createElement('div');
    el.className = `harvest-popup${isCoin ? ' coin-pop' : ''}`;
    el.textContent = text;
    const jitter = Math.round((Math.random() - 0.5) * 70);
    el.style.setProperty('--px', `${jitter}px`);
    this.el.popupsLayer.appendChild(el);
    setTimeout(() => el.remove(), 880);
  }

  showToast(text, style = '', key = '') {
    if (!this.el.toastContainer) return;
    const toastKey = key || `${style}|${text}`;
    const existing = this._activeToasts.get(toastKey);
    if (existing && existing.el.isConnected) {
      existing.count += 1;
      existing.el.className = `toast ${style}`;
      existing.el.textContent = existing.count > 1 ? `${text} (×${existing.count})` : text;
      clearTimeout(existing.timer);
      existing.timer = setTimeout(() => {
        existing.el.remove();
        this._activeToasts.delete(toastKey);
      }, 2200);
      return;
    }

    // Не более 2 одновременных тостов, чтобы не засорять экран
    while (this.el.toastContainer.children.length >= 2) {
      const oldest = this.el.toastContainer.firstElementChild;
      if (!oldest) break;
      const oldKey = oldest.dataset.toastKey;
      if (oldKey && this._activeToasts.has(oldKey)) {
        clearTimeout(this._activeToasts.get(oldKey).timer);
        this._activeToasts.delete(oldKey);
      }
      oldest.remove();
    }

    const div = document.createElement('div');
    div.className = `toast ${style}`;
    div.dataset.toastKey = toastKey;
    div.textContent = text;
    this.el.toastContainer.appendChild(div);
    const rec = {
      el: div,
      count: 1,
      timer: setTimeout(() => {
        div.remove();
        this._activeToasts.delete(toastKey);
      }, 2200)
    };
    this._activeToasts.set(toastKey, rec);
  }

  _initV290UI() {
    if (typeof document === 'undefined') return;
    if (!document.getElementById('v290-style')) {
      const style = document.createElement('style');
      style.id = 'v290-style';
      style.textContent = `
        #bale-throw-hud {
          position: fixed;
          left: 50%;
          bottom: 118px;
          transform: translateX(-50%);
          width: 240px;
          padding: 8px 12px;
          border-radius: 14px;
          background: rgba(48, 30, 16, 0.90);
          border: 3px solid #2b1a0e;
          box-shadow: 0 6px 18px rgba(0,0,0,0.35);
          z-index: 25;
          pointer-events: none;
          text-align: center;
          font-family: var(--font-ui, sans-serif);
        }
        #bale-throw-hud .throw-label {
          font-size: 12px;
          font-weight: 800;
          letter-spacing: 0.05em;
          color: #fff3cf;
          margin-bottom: 5px;
        }
        #bale-throw-hud .throw-track {
          width: 100%;
          height: 12px;
          border-radius: 8px;
          background: rgba(20, 12, 6, 0.72);
          border: 2px solid #2b1a0e;
          overflow: hidden;
        }
        #bale-throw-hud .throw-fill {
          height: 100%;
          width: 0%;
          border-radius: 6px;
          background: linear-gradient(90deg, #ffd166, #ff9f1c);
          transition: background 0.12s ease;
        }
        #bale-throw-hud.target-peer .throw-fill {
          background: linear-gradient(90deg, #5ce882, #22c55e);
        }
        #bale-throw-hud.target-bakery .throw-fill {
          background: linear-gradient(90deg, #ffbe0b, #fb5607);
        }
        #mobile-throw-btn {
          position: fixed;
          right: 18px;
          bottom: 168px;
          min-width: 96px;
          height: 48px;
          padding: 0 14px;
          border-radius: 16px;
          border: 3px solid #2b1a0e;
          background: linear-gradient(180deg, #ffcf5c, #e69820);
          color: #2b1a0e;
          font-weight: 900;
          font-size: 14px;
          z-index: 30;
          box-shadow: 0 4px 0 #2b1a0e;
          touch-action: none;
          user-select: none;
        }
        #mobile-throw-btn.is-holding {
          background: linear-gradient(180deg, #74e888, #2fb852);
          color: #132818;
        }
        .radio-panel-card {
          max-width: 440px;
          width: 92vw;
        }
        .radio-dial-box {
          position: relative;
          background: linear-gradient(180deg, #fff6dc, #ecd194);
          border: 3px solid #3a2414;
          border-radius: 12px;
          padding: 14px 16px 18px;
          margin: 10px 0 14px;
          color: #3a2414;
        }
        .radio-dial-box.is-off {
          background: linear-gradient(180deg, #989386, #7a766c);
          color: #2e2d29;
        }
        .radio-dial-head {
          display: flex;
          justify-content: space-between;
          font-weight: 900;
          font-size: 13px;
          margin-bottom: 10px;
        }
        .radio-dial-scale {
          position: relative;
          height: 22px;
          border-bottom: 3px solid currentColor;
          display: flex;
          justify-content: space-between;
          align-items: flex-end;
          font-size: 11px;
          font-weight: 800;
          padding-bottom: 3px;
        }
        .radio-dial-needle {
          position: absolute;
          top: 2px;
          bottom: -4px;
          width: 4px;
          background: #d62828;
          border-radius: 2px;
          box-shadow: 0 0 6px rgba(214,40,40,0.65);
          transition: left 0.25s cubic-bezier(.22,1,.36,1);
        }
        .radio-stations {
          display: grid;
          gap: 8px;
          margin-bottom: 14px;
        }
        .radio-station-btn {
          display: flex;
          justify-content: space-between;
          align-items: center;
          width: 100%;
          padding: 10px 14px;
          border-radius: 12px;
          border: 3px solid #3a2414;
          background: #f8eed4;
          color: #3a2414;
          font-weight: 800;
          font-size: 14px;
          cursor: pointer;
        }
        .radio-station-btn.active {
          background: linear-gradient(180deg, #ffe07d, #f4b63c);
          box-shadow: inset 0 0 0 2px #fff6dc;
        }
        .radio-vol-row {
          display: flex;
          align-items: center;
          gap: 12px;
          background: rgba(58, 36, 20, 0.08);
          padding: 10px 12px;
          border-radius: 12px;
          margin-bottom: 12px;
        }
        .radio-vol-row input[type=range] {
          flex: 1;
          accent-color: #d97706;
        }
      `;
      document.head.appendChild(style);
    }

    // Throw charge HUD
    if (!document.getElementById('bale-throw-hud')) {
      const hud = document.createElement('div');
      hud.id = 'bale-throw-hud';
      hud.className = 'hidden';
      hud.innerHTML = `<div class="throw-label">СИЛА БРОСКА</div><div class="throw-track"><div class="throw-fill"></div></div>`;
      document.body.appendChild(hud);
      this.el.baleThrowHud = hud;
      this.el.baleThrowLabel = hud.querySelector('.throw-label');
      this.el.baleThrowFill = hud.querySelector('.throw-fill');
    }

    // Mobile hold / throw bale button
    if (!document.getElementById('mobile-throw-btn')) {
      const mBtn = document.createElement('button');
      mBtn.id = 'mobile-throw-btn';
      mBtn.className = 'hidden';
      mBtn.type = 'button';
      mBtn.textContent = 'В руки';
      mBtn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        e.stopPropagation();
        this.cb.onMobileBalePressStart?.();
      });
      const endPress = (e) => {
        e.preventDefault();
        e.stopPropagation();
        this.cb.onMobileBalePressEnd?.();
      };
      mBtn.addEventListener('pointerup', endPress);
      mBtn.addEventListener('pointercancel', endPress);
      (this.el.mobileControls || document.body).appendChild(mBtn);
      this.el.mobileThrowBtn = mBtn;
    }

    // Radio «Колос-FM» modal
    if (!document.getElementById('radio-modal')) {
      const modal = document.createElement('div');
      modal.id = 'radio-modal';
      modal.className = 'modal-backdrop hidden';
      modal.innerHTML = `
        <div class="cartoon-card radio-panel-card">
          <div class="modal-header">
            <h2 style="display:flex;align-items:center;gap:8px;">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="8" width="18" height="12" rx="3"/><path d="M7 8l9-5"/><circle cx="8.5" cy="14" r="2.5"/><path d="M14 12h4M14 16h4"/></svg>
              <span>Радио «Колос-FM»</span>
            </h2>
            <button id="btn-close-radio" class="icon-btn close-btn" type="button" aria-label="Закрыть">✕</button>
          </div>
          <div class="modal-body">
            <div id="radio-dial-box" class="radio-dial-box">
              <div class="radio-dial-head">
                <span>КОЛОС-FM · STEREO</span>
                <span id="radio-status-badge">ВКЛ</span>
              </div>
              <div class="radio-dial-scale">
                <span>88</span><span>94</span><span>100</span><span>104</span><span>108</span>
                <div id="radio-dial-needle" class="radio-dial-needle" style="left:16%"></div>
              </div>
            </div>
            <div id="radio-stations-list" class="radio-stations"></div>
            <div class="radio-vol-row">
              <strong>Громкость</strong>
              <input id="radio-vol-slider" type="range" min="0" max="100" step="1" value="45" />
              <span id="radio-vol-val" style="min-width:38px;text-align:right;font-weight:800;">45%</span>
            </div>
            <div style="display:flex;gap:10px;justify-content:space-between;">
              <button id="btn-radio-power" class="cartoon-btn primary-btn" type="button" style="flex:1;">Выключить радио</button>
            </div>
          </div>
        </div>
      `;
      document.body.appendChild(modal);
      this.el.radioModal = modal;
      modal.addEventListener('click', (e) => {
        if (e.target === modal) this.cb.onCloseModals?.();
      });
      modal.querySelector('#btn-close-radio')?.addEventListener('click', () => this.cb.onCloseModals?.());
      modal.querySelector('#btn-radio-power')?.addEventListener('click', () => this.cb.onRadioTogglePower?.());
      modal.querySelector('#radio-vol-slider')?.addEventListener('input', (e) => {
        const val = Math.max(0, Math.min(100, Number(e.target.value) || 0));
        const lbl = modal.querySelector('#radio-vol-val');
        if (lbl) lbl.textContent = `${val}%`;
        this.cb.onRadioVolumeChange?.(val / 100);
      });
    }

    // Почтовый ящик v4.7.0 (2 колонки: список слева + пергамент справа, без иконки и номера)
    if (!document.getElementById('mailbox-modal')) {
      const mb = document.createElement('div');
      mb.id = 'mailbox-modal';
      mb.className = 'modal-backdrop hidden';
      mb.innerHTML = `
        <div class="mailbox-card" role="dialog" aria-label="Почта">
          <div class="mailbox-header">
            <h2>Почта</h2>
            <div class="mailbox-head-right">
              <span id="mailbox-unread-pill" class="mailbox-unread-pill">Новых: 0</span>
              <button id="btn-close-mailbox" class="icon-btn close-btn" type="button" aria-label="Закрыть">✕</button>
            </div>
          </div>
          <div class="mailbox-body">
            <aside class="mailbox-list-col">
              <div id="mailbox-list" class="mailbox-list"></div>
            </aside>
            <section class="mailbox-reader-col">
              <div class="mailbox-parchment">
                <div class="mailbox-airmail"></div>
                <div id="mailbox-reader" class="mailbox-letter-scroll"></div>
                <div class="mailbox-airmail bottom"></div>
              </div>
            </section>
          </div>
        </div>
      `;
      document.body.appendChild(mb);
      this.el.mailboxModal = mb;
      this._mailboxSelectedId = null;
      mb.addEventListener('click', (e) => {
        if (e.target === mb) this.cb.onCloseModals?.();
      });
      mb.querySelector('#btn-close-mailbox')?.addEventListener('click', () => this.cb.onCloseModals?.());
    }

    // Amp HARVEST 100-G MK II Backing-Track Player Modal (v4.4.0)
    if (!document.getElementById('v440-amp-style')) {
      const st = document.createElement('style');
      st.id = 'v440-amp-style';
      st.textContent = `
        .amp-panel-card { max-width: 470px; width: min(94vw, 470px); }
        .amp-head-strip {
          display: flex; align-items: center; justify-content: space-between; gap: 10px;
          background: linear-gradient(180deg, #2b231b 0%, #1c1611 100%);
          color: #f6d57a; border: 2.5px solid #1b120b; border-radius: 12px;
          padding: 10px 14px; margin-bottom: 12px; box-shadow: inset 0 2px 0 rgba(255,220,130,0.16);
        }
        .amp-head-left { display: flex; align-items: center; gap: 10px; min-width: 0; }
        .amp-power-led {
          width: 13px; height: 13px; border-radius: 50%; flex-shrink: 0;
          background: #4a1818; border: 2px solid #140d0a;
          transition: background 0.18s, box-shadow 0.18s;
        }
        .amp-power-led.on {
          background: #ff2e2e;
          box-shadow: 0 0 10px #ff3333, 0 0 18px rgba(255, 50, 30, 0.75);
        }
        .amp-now-title { font-weight: 800; font-size: 15px; color: #fff4d2; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .amp-now-sub { font-size: 11px; color: #d8b56c; font-weight: 700; letter-spacing: 0.3px; }
        .amp-status-pill {
          font-size: 11px; font-weight: 900; padding: 3px 9px; border-radius: 999px;
          background: #3a2d22; color: #cbb38a; border: 2px solid #140d0a; flex-shrink: 0;
        }
        .amp-status-pill.playing { background: #dc2626; color: #fff; }
        .amp-tracks-list { display: flex; flex-direction: column; gap: 7px; margin-bottom: 12px; max-height: 210px; overflow-y: auto; }
        .amp-track-btn {
          display: flex; align-items: center; justify-content: space-between; gap: 10px;
          width: 100%; text-align: left; padding: 9px 12px; border-radius: 11px;
          background: #f8eed6; color: #2b1d12; border: 2.5px solid #221810;
          box-shadow: 0 2px 0 #221810; cursor: pointer; font-family: inherit;
          transition: transform 0.08s, background 0.12s;
        }
        .amp-track-btn:active { transform: translateY(1px); }
        .amp-track-btn.active { background: #fde68a; border-color: #1b120b; }
        .amp-track-name { font-weight: 800; font-size: 14px; display: block; }
        .amp-track-sub { font-size: 11px; color: #6e5237; font-weight: 700; }
        .amp-track-tag { font-size: 11px; font-weight: 900; padding: 2px 8px; border-radius: 8px; background: #e8d5ae; color: #3d2817; flex-shrink: 0; }
        .amp-track-btn.active .amp-track-tag { background: #d97706; color: #fff; }
        .amp-controls-row { display: flex; gap: 8px; margin-bottom: 12px; }
        .amp-controls-row .cartoon-btn { display: inline-flex; align-items: center; justify-content: center; gap: 7px; }
        .amp-loop-btn.active { background: #22c55e; color: #fff; }
        .amp-upload-row { display: flex; justify-content: flex-end; margin-top: 8px; }
      `;
      document.head.appendChild(st);
    }

    if (!document.getElementById('amp-modal')) {
      const modal = document.createElement('div');
      modal.id = 'amp-modal';
      modal.className = 'modal-backdrop hidden';
      modal.innerHTML = `
        <div class="cartoon-card amp-panel-card">
          <div class="modal-header">
            <h2 style="display:flex;align-items:center;gap:8px;">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="6" rx="2"/><rect x="3" y="12" width="18" height="9" rx="2"/><circle cx="7" cy="7" r="1"/><circle cx="11" cy="7" r="1"/><circle cx="17" cy="7" r="1"/><circle cx="9" cy="16.5" r="2.2"/><circle cx="15" cy="16.5" r="2.2"/></svg>
              <span>Усилитель HARVEST 100</span>
            </h2>
            <button id="btn-close-amp" class="icon-btn close-btn" type="button" aria-label="Закрыть">✕</button>
          </div>
          <div class="modal-body">
            <div class="amp-head-strip">
              <div class="amp-head-left">
                <span id="amp-power-led" class="amp-power-led"></span>
                <div style="min-width:0;">
                  <div id="amp-now-title" class="amp-now-title">Your Success</div>
                  <div id="amp-now-sub" class="amp-now-sub">Drumless Playback</div>
                </div>
              </div>
              <span id="amp-status-pill" class="amp-status-pill">ПАУЗА</span>
            </div>
            <div id="amp-tracks-list" class="amp-tracks-list"></div>
            <div class="amp-controls-row">
              <button id="btn-amp-play" class="cartoon-btn primary-btn" type="button" style="flex:1.4;">Играть</button>
              <button id="btn-amp-loop" class="cartoon-btn secondary-btn amp-loop-btn active" type="button" style="flex:1;">Повтор: ВКЛ</button>
            </div>
            <div class="radio-vol-row">
              <strong>Громкость</strong>
              <input id="amp-vol-slider" type="range" min="0" max="100" step="1" value="78" />
              <span id="amp-vol-val" style="min-width:38px;text-align:right;font-weight:800;">78%</span>
            </div>
            <div class="amp-upload-row">
              <input id="amp-file-input" type="file" accept="audio/*" style="display:none;" />
              <button id="btn-amp-upload" class="cartoon-btn secondary-btn small-btn" type="button">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
                <span>Загрузить свой MP3/WAV</span>
              </button>
            </div>
          </div>
        </div>
      `;
      document.body.appendChild(modal);
      this.el.ampModal = modal;
      modal.addEventListener('click', (e) => {
        if (e.target === modal) this.cb.onCloseModals?.();
      });
      modal.querySelector('#btn-close-amp')?.addEventListener('click', () => this.cb.onCloseModals?.());
      modal.querySelector('#btn-amp-play')?.addEventListener('click', () => this.cb.onAmpTogglePlay?.());
      modal.querySelector('#btn-amp-loop')?.addEventListener('click', () => this.cb.onAmpToggleLoop?.());
      modal.querySelector('#amp-vol-slider')?.addEventListener('input', (e) => {
        const val = Math.max(0, Math.min(100, Number(e.target.value) || 0));
        const lbl = modal.querySelector('#amp-vol-val');
        if (lbl) lbl.textContent = `${val}%`;
        this.cb.onAmpVolumeChange?.(val / 100);
      });
      const fileInput = modal.querySelector('#amp-file-input');
      modal.querySelector('#btn-amp-upload')?.addEventListener('click', () => fileInput?.click());
      fileInput?.addEventListener('change', (e) => {
        const f = e.target?.files?.[0];
        if (f) this.cb.onAmpUploadFile?.(f);
        if (e.target) e.target.value = '';
      });
    }

    // Ярмарочный тир «Меткий колос» — модалка и боевой HUD (v4.5.0)
    if (!document.getElementById('v450-gallery-style')) {
      const st = document.createElement('style');
      st.id = 'v450-gallery-style';
      st.textContent = `
        body.gallery-active #mobile-controls,
        body.gallery-active #interact-prompt,
        body.gallery-active #crosshair,
        body.gallery-active .hud-top-bar { display: none !important; }
        .gallery-card { max-width: 480px; width: min(94vw, 480px); }
        .gallery-stats-bar {
          display: flex; align-items: center; justify-content: space-between; gap: 10px;
          background: #381e12; color: #fde68a; border: 2.5px solid #1b120b; border-radius: 12px;
          padding: 9px 14px; margin-bottom: 10px; font-weight: 800; font-size: 13px;
        }
        .gallery-prizes { display: flex; flex-direction: column; gap: 6px; margin-bottom: 12px; }
        .gallery-prize-row {
          display: flex; align-items: center; justify-content: space-between; gap: 8px;
          padding: 7px 11px; border-radius: 10px; background: #f8eed6; border: 2px solid #2b1d12;
          font-size: 13px; font-weight: 700; color: #2b1d12;
        }
        .gallery-prize-row.gold { background: #fef08a; }
        .gallery-result-box {
          background: linear-gradient(180deg, #fff6d6 0%, #fde49b 100%);
          border: 2.5px solid #1b120b; border-radius: 12px; padding: 10px 14px; margin-bottom: 12px;
          text-align: center; color: #2b1d12;
        }
        .gallery-coop-board {
          background: #fff8e6;
          border: 2px solid #2b1d12;
          border-radius: 12px;
          padding: 8px 11px;
          margin-bottom: 10px;
        }
        .gallery-coop-board.hidden { display: none !important; }
        .gallery-coop-title {
          font-size: 12px;
          font-weight: 900;
          color: #5c422c;
          text-transform: uppercase;
          letter-spacing: 0.4px;
          margin-bottom: 6px;
        }
        .gallery-coop-list {
          display: flex;
          flex-direction: column;
          gap: 4px;
        }
        .gallery-coop-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
          padding: 4px 8px;
          border-radius: 8px;
          background: #f5e9cd;
          font-size: 12.5px;
          font-weight: 700;
          color: #2b1d12;
        }
        .gallery-coop-row.is-self {
          background: #fde68a;
          border: 1.5px solid #b45309;
        }
        .gallery-coop-rank { font-weight: 900; color: #7c4a1d; min-width: 22px; }
        .gallery-coop-name { flex: 1; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .gallery-coop-score { font-weight: 900; color: #2b1d12; }
        .gallery-coop-medal {
          width: 10px; height: 10px; border-radius: 50%; border: 1.5px solid #2b1d12; flex-shrink: 0;
        }
        .gallery-coop-medal.gold { background: #facc15; }
        .gallery-coop-medal.silver { background: #cbd5e1; }
        .gallery-coop-medal.bronze { background: #d97706; }
        .gallery-upgrade-box {
          display: flex; align-items: center; justify-content: space-between; gap: 10px;
          background: #efe2c4; border: 2px solid #2b1d12; border-radius: 11px;
          padding: 8px 11px; margin-bottom: 10px; color: #2b1d12;
        }
        .gallery-upgrade-info { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
        .gallery-upgrade-name { font-size: 12.5px; font-weight: 900; color: #2b1d12; }
        .gallery-upgrade-desc { font-size: 11px; font-weight: 700; color: #5c422c; }
        .gallery-result-title { font-weight: 900; font-size: 17px; margin-bottom: 4px; }
        .gallery-result-sub { font-size: 13px; font-weight: 700; color: #5c3b1e; }
        #gallery-hud {
          position: fixed; inset: 0; z-index: 44; display: none; user-select: none; touch-action: none;
          font-family: var(--font-ui, sans-serif);
        }
        #gallery-hud.open { display: block; }
        #gallery-shoot-layer { position: absolute; inset: 0; cursor: none; }
        .gallery-hud-bar {
          position: absolute; top: max(10px, env(safe-area-inset-top)); left: 50%; transform: translateX(-50%);
          display: flex; align-items: center; gap: 10px; padding: 7px 14px; border-radius: 14px;
          background: rgba(42, 23, 14, 0.92); color: #fff6dc; border: 2.5px solid #160c07;
          box-shadow: 0 4px 0 #160c07; pointer-events: auto; z-index: 46;
        }
        .gallery-hud-stat { display: flex; flex-direction: column; align-items: center; min-width: 56px; }
        .gallery-hud-lbl { font-size: 10px; font-weight: 800; color: #d6b889; text-transform: uppercase; letter-spacing: 0.4px; }
        .gallery-hud-val { font-size: 18px; font-weight: 900; line-height: 1.1; color: #fde68a; }
        .gallery-hud-val.urgent { color: #f87171; }
        .gallery-hud-combo {
          padding: 3px 9px; border-radius: 999px; font-weight: 900; font-size: 13px;
          background: #d97706; color: #fff; border: 2px solid #160c07;
        }
        #gallery-reticle {
          position: absolute; left: 50%; top: 50%; width: 46px; height: 46px;
          transform: translate(-50%, -50%); pointer-events: none; z-index: 45;
          transition: transform 0.06s ease-out;
        }
        #gallery-reticle.hit { transform: translate(-50%, -50%) scale(1.28); }
        .gallery-pop {
          position: absolute; pointer-events: none; z-index: 47; font-weight: 900; font-size: 20px;
          color: #fde047; text-shadow: 0 2px 0 #1b120b, -1px -1px 0 #1b120b, 1px -1px 0 #1b120b;
          transform: translate(-50%, -50%); animation: galleryPopUp 0.72s ease-out forwards;
        }
        .gallery-pop.penalty { color: #f87171; }
        .gallery-pop.gold { color: #fff7b2; font-size: 24px; text-shadow: 0 3px 0 #1b120b, 0 0 12px rgba(250,204,21,0.85); }
        .gallery-pop.miss { color: #cbd5e1; font-size: 13px; opacity: 0.85; }
        .gallery-hud-wrap {
          position: absolute; top: max(10px, env(safe-area-inset-top)); left: 50%; transform: translateX(-50%);
          display: flex; flex-direction: column; align-items: center; gap: 6px; z-index: 46; pointer-events: none;
        }
        .gallery-hud-bar { position: static; transform: none; }
        .gallery-tier-bar {
          width: min(320px, 84vw); background: rgba(34, 18, 10, 0.88); border: 2px solid #160c07;
          border-radius: 999px; padding: 3px 8px; display: flex; align-items: center; gap: 8px;
          box-shadow: 0 3px 0 rgba(22,12,7,0.75);
        }
        .gallery-tier-track {
          position: relative; flex: 1; height: 8px; background: #1e110a; border-radius: 999px; overflow: hidden;
        }
        .gallery-tier-fill {
          height: 100%; width: 0%; border-radius: 999px;
          background: linear-gradient(90deg, #cd7f32 0%, #e2e8f0 55%, #facc15 100%);
          transition: width 0.18s cubic-bezier(0.22, 1, 0.36, 1);
        }
        .gallery-tier-lbl { font-size: 10px; font-weight: 800; color: #fde68a; white-space: nowrap; }
        .gallery-rush-banner {
          padding: 4px 14px; border-radius: 999px; font-weight: 900; font-size: 12px; letter-spacing: 0.6px;
          background: linear-gradient(90deg, #dc2626 0%, #f59e0b 50%, #dc2626 100%);
          color: #fffbeb; border: 2px solid #160c07; box-shadow: 0 3px 0 #160c07;
          display: none; animation: galleryRushPulse 0.65s ease-in-out infinite alternate;
        }
        .gallery-rush-banner.show { display: inline-flex; align-items: center; gap: 6px; }
        .gallery-hud-combo.hot { background: linear-gradient(135deg, #f59e0b 0%, #dc2626 100%); box-shadow: 0 0 12px rgba(245,158,11,0.7); }
        .gallery-hud-combo.pop { animation: galleryComboPop 0.24s cubic-bezier(0.22, 1, 0.36, 1); }
        #gallery-reticle .ret-hit { opacity: 0; transition: opacity 0.08s ease-out; }
        #gallery-reticle.hit .ret-hit { opacity: 1; }
        #gallery-reticle.penalty-hit { transform: translate(-50%, -50%) scale(1.32) rotate(12deg); }
        #gallery-penalty-vignette {
          position: absolute; inset: 0; pointer-events: none; z-index: 44; opacity: 0;
          box-shadow: inset 0 0 90px 26px rgba(220, 38, 38, 0.72); transition: opacity 0.16s ease-out;
        }
        #gallery-penalty-vignette.flash { opacity: 1; }
        .gallery-result-box.stamp { animation: galleryStampIn 0.32s cubic-bezier(0.22, 1, 0.36, 1); }
        .gallery-prize-row.achieved { border-color: #b45309; box-shadow: 0 0 0 2px #facc15 inset; }
        @keyframes galleryPopUp {
          0% { opacity: 1; transform: translate(-50%, -40%) scale(0.85); }
          25% { opacity: 1; transform: translate(-50%, -85%) scale(1.12); }
          100% { opacity: 0; transform: translate(-50%, -155%) scale(0.95); }
        }
        @keyframes galleryComboPop {
          0% { transform: scale(1); }
          45% { transform: scale(1.32); }
          100% { transform: scale(1); }
        }
        @keyframes galleryRushPulse {
          0% { transform: scale(0.98); }
          100% { transform: scale(1.05); }
        }
        @keyframes galleryStampIn {
          0% { opacity: 0; transform: scale(0.88); }
          100% { opacity: 1; transform: scale(1); }
        }
        /* Компактный ландшафтный HUD тира для телефонов (20:9): разносим по углам, центр и мишени 100% свободны */
        @media (max-height: 480px), (max-width: 860px) {
          .gallery-hud-wrap {
            top: max(5px, env(safe-area-inset-top));
            left: max(8px, env(safe-area-inset-left));
            right: auto;
            transform: none;
            align-items: flex-start;
            gap: 3px;
          }
          .gallery-hud-bar {
            padding: 3px 8px;
            gap: 7px;
            border-radius: 10px;
            border-width: 2px;
            box-shadow: 0 2px 0 #160c07;
          }
          .gallery-hud-stat { min-width: 40px; }
          .gallery-hud-lbl { font-size: 8px; letter-spacing: 0.2px; }
          .gallery-hud-val { font-size: 14px; }
          .gallery-hud-combo { padding: 1.5px 6px; font-size: 11px; border-width: 1.5px; }
          #btn-exit-gallery {
            position: fixed;
            top: max(5px, env(safe-area-inset-top));
            right: max(8px, env(safe-area-inset-right));
            padding: 4px 10px;
            height: 28px;
            font-size: 11px;
            z-index: 48;
            pointer-events: auto;
          }
          .gallery-tier-bar {
            width: 168px;
            padding: 2px 6px;
            gap: 5px;
            border-width: 1.5px;
            box-shadow: 0 2px 0 rgba(22,12,7,0.7);
          }
          .gallery-tier-track { height: 5px; }
          .gallery-tier-lbl { font-size: 8.5px; }
          .gallery-rush-banner {
            position: fixed;
            top: calc(max(5px, env(safe-area-inset-top)) + 32px);
            right: max(8px, env(safe-area-inset-right));
            padding: 2px 8px;
            font-size: 9.5px;
            letter-spacing: 0.3px;
            border-width: 1.5px;
            box-shadow: 0 2px 0 #160c07;
          }
          .gallery-rush-banner svg { width: 11px; height: 11px; }
          #gallery-reticle { width: 38px; height: 38px; }
          #gallery-reticle svg { width: 38px; height: 38px; }
          .gallery-card { max-height: 92dvh; overflow-y: auto; }
          .gallery-stats-bar { padding: 6px 10px; font-size: 11.5px; margin-bottom: 7px; }
          .gallery-prizes { gap: 4px; margin-bottom: 8px; }
          .gallery-prize-row { padding: 5px 9px; font-size: 11.5px; }
          .gallery-result-box { padding: 7px 10px; margin-bottom: 8px; }
          .gallery-result-title { font-size: 15px; }
          .gallery-result-sub { font-size: 11.5px; }
        }
      `;
      document.head.appendChild(st);
    }

    if (!document.getElementById('gallery-modal')) {
      const modal = document.createElement('div');
      modal.id = 'gallery-modal';
      modal.className = 'modal-backdrop hidden';
      modal.innerHTML = `
        <div class="cartoon-card gallery-card">
          <div class="modal-header">
            <h2 style="display:flex;align-items:center;gap:8px;">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/><line x1="12" y1="2" x2="12" y2="6"/><line x1="12" y1="18" x2="12" y2="22"/><line x1="2" y1="12" x2="6" y2="12"/><line x1="18" y1="12" x2="22" y2="12"/></svg>
              <span>Тир «Меткий колос»</span>
            </h2>
            <button id="btn-close-gallery" class="icon-btn close-btn" type="button" aria-label="Закрыть">✕</button>
          </div>
          <div class="modal-body">
            <div id="gallery-result-box" class="gallery-result-box hidden">
              <div id="gallery-result-title" class="gallery-result-title"></div>
              <div id="gallery-result-sub" class="gallery-result-sub"></div>
            </div>
            <div class="gallery-stats-bar">
              <span>Рекорд: <b id="gallery-best-score">0</b></span>
              <span>Точность: <b id="gallery-best-acc">0%</b></span>
              <span>Серия: <b id="gallery-best-streak">0</b></span>
              <span>Раундов: <b id="gallery-rounds-cnt">0</b></span>
            </div>
            <div class="gallery-prizes">
              <div class="gallery-prize-row gold" data-tier="gold"><span>Золото (500+ очков)</span><b>+600 монет + стройматериал</b></div>
              <div class="gallery-prize-row" data-tier="silver"><span>Серебро (320+ очков)</span><b>+280 монет</b></div>
              <div class="gallery-prize-row" data-tier="bronze"><span>Бронза (180+ очков)</span><b>+120 монет</b></div>
            </div>
            <p style="font-size:12px;color:#5c422c;margin:0 0 12px;line-height:1.35;">
              Сбивай уточек (+30), золотого петушка (+75), крота (+50), ворон (+20) и тыквы (+15) за 35 сек.
              Попадания подряд дают комбо до ×4! Не стреляй по табличке с котиком (-25).
            </p>
            <div id="gallery-upgrade-box" class="gallery-upgrade-box">
              <div class="gallery-upgrade-info">
                <span id="gallery-rifle-name" class="gallery-upgrade-name">Ружьё: Ур. 0</span>
                <span id="gallery-rifle-desc" class="gallery-upgrade-desc"></span>
              </div>
              <button id="btn-upgrade-rifle" class="cartoon-btn small-btn" type="button" style="white-space:nowrap;">Улучшить</button>
            </div>
            <div id="gallery-coop-board" class="gallery-coop-board hidden">
              <div class="gallery-coop-title">Рекорды комнаты (Кооп)</div>
              <div id="gallery-coop-list" class="gallery-coop-list"></div>
            </div>
            <button id="btn-start-gallery" class="cartoon-btn primary-btn" type="button" style="width:100%;">Начать раунд · 40 монет</button>
          </div>
        </div>
      `;
      document.body.appendChild(modal);
      this.el.galleryModal = modal;
      modal.addEventListener('click', (e) => {
        if (e.target === modal) this.cb.onCloseModals?.();
      });
      modal.querySelector('#btn-close-gallery')?.addEventListener('click', () => this.cb.onCloseModals?.());
      modal.querySelector('#btn-start-gallery')?.addEventListener('click', () => this.cb.onStartShootingGallery?.());
      modal.querySelector('#btn-upgrade-rifle')?.addEventListener('click', () => this.cb.onUpgradeGalleryRifle?.());
    }

    if (!document.getElementById('gallery-hud')) {
      const hud = document.createElement('div');
      hud.id = 'gallery-hud';
      hud.innerHTML = `
        <div id="gallery-shoot-layer"></div>
        <div id="gallery-penalty-vignette"></div>
        <div class="gallery-hud-wrap">
          <div class="gallery-hud-bar">
            <div class="gallery-hud-stat">
              <span class="gallery-hud-lbl">Время</span>
              <span id="gallery-hud-time" class="gallery-hud-val">35.0</span>
            </div>
            <div class="gallery-hud-stat">
              <span class="gallery-hud-lbl">Очки</span>
              <span id="gallery-hud-score" class="gallery-hud-val">0</span>
            </div>
            <span id="gallery-hud-combo" class="gallery-hud-combo">×1</span>
            <button id="btn-exit-gallery" class="cartoon-btn danger-btn small-btn" type="button">Выйти</button>
          </div>
          <div class="gallery-tier-bar">
            <div class="gallery-tier-track"><div id="gallery-tier-fill" class="gallery-tier-fill"></div></div>
            <span id="gallery-tier-lbl" class="gallery-tier-lbl">До Бронзы: 180</span>
          </div>
          <div id="gallery-rush-banner" class="gallery-rush-banner">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>
            <span>ФИНАЛЬНЫЙ РЫВОК · ОЧКИ ×1.25</span>
          </div>
        </div>
        <div id="gallery-reticle">
          <svg width="46" height="46" viewBox="0 0 46 46" fill="none">
            <circle cx="23" cy="23" r="16" stroke="#1b120b" stroke-width="5"/>
            <circle cx="23" cy="23" r="16" stroke="#fde047" stroke-width="2.5"/>
            <line x1="23" y1="2" x2="23" y2="12" stroke="#1b120b" stroke-width="4" stroke-linecap="round"/>
            <line x1="23" y1="2" x2="23" y2="12" stroke="#fde047" stroke-width="2" stroke-linecap="round"/>
            <line x1="23" y1="34" x2="23" y2="44" stroke="#1b120b" stroke-width="4" stroke-linecap="round"/>
            <line x1="23" y1="34" x2="23" y2="44" stroke="#fde047" stroke-width="2" stroke-linecap="round"/>
            <line x1="2" y1="23" x2="12" y2="23" stroke="#1b120b" stroke-width="4" stroke-linecap="round"/>
            <line x1="2" y1="23" x2="12" y2="23" stroke="#fde047" stroke-width="2" stroke-linecap="round"/>
            <line x1="34" y1="23" x2="44" y2="23" stroke="#1b120b" stroke-width="4" stroke-linecap="round"/>
            <line x1="34" y1="23" x2="44" y2="23" stroke="#fde047" stroke-width="2" stroke-linecap="round"/>
            <g class="ret-hit">
              <line x1="12" y1="12" x2="18" y2="18" stroke="#ffffff" stroke-width="3" stroke-linecap="round"/>
              <line x1="34" y1="12" x2="28" y2="18" stroke="#ffffff" stroke-width="3" stroke-linecap="round"/>
              <line x1="12" y1="34" x2="18" y2="28" stroke="#ffffff" stroke-width="3" stroke-linecap="round"/>
              <line x1="34" y1="34" x2="28" y2="28" stroke="#ffffff" stroke-width="3" stroke-linecap="round"/>
            </g>
            <circle cx="23" cy="23" r="3" fill="#ef4444" stroke="#1b120b" stroke-width="1.5"/>
          </svg>
        </div>
      `;
      document.body.appendChild(hud);
      this.el.galleryHud = hud;
      const shootLayer = hud.querySelector('#gallery-shoot-layer');
      shootLayer?.addEventListener('pointermove', (e) => {
        this.cb.onGalleryAim?.(e.clientX, e.clientY);
      });
      shootLayer?.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        this.cb.onGalleryShoot?.(e.clientX, e.clientY);
      });
      hud.querySelector('#btn-exit-gallery')?.addEventListener('click', (e) => {
        e.stopPropagation();
        this.cb.onExitShootingGallery?.();
      });
    }
  }

  renderMailboxModal(letters = [], readIds = [], onReadLetter = null) {
    const modal = this.el.mailboxModal;
    if (!modal) return;
    const listEl = modal.querySelector('#mailbox-list');
    const readerEl = modal.querySelector('#mailbox-reader');
    const pillEl = modal.querySelector('#mailbox-unread-pill');
    if (!listEl || !readerEl) return;

    const readSet = new Set(Array.isArray(readIds) ? readIds : []);
    if (!this._mailboxSelectedId || !letters.some((l) => l.id === this._mailboxSelectedId)) {
      const firstUnread = letters.find((l) => !readSet.has(l.id));
      this._mailboxSelectedId = (firstUnread || letters[0])?.id || null;
    }

    const activeLetter = letters.find((l) => l.id === this._mailboxSelectedId) || letters[0] || null;
    if (activeLetter && !readSet.has(activeLetter.id)) {
      readSet.add(activeLetter.id);
      if (typeof onReadLetter === 'function') onReadLetter(activeLetter.id);
    }

    const unreadCount = letters.filter((l) => !readSet.has(l.id)).length;
    if (pillEl) {
      pillEl.textContent = unreadCount > 0 ? `Новых: ${unreadCount}` : 'Всё прочитано';
      pillEl.classList.toggle('zero', unreadCount === 0);
    }

    listEl.innerHTML = '';
    for (const l of letters) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `mailbox-item${l.id === this._mailboxSelectedId ? ' active' : ''}`;

      const top = document.createElement('div');
      top.className = 'mailbox-item-top';
      const tag = document.createElement('span');
      tag.className = `mailbox-item-tag${l.category === 'story' ? ' story' : ''}`;
      tag.textContent = l.tag || 'Письмо';
      top.appendChild(tag);
      if (!readSet.has(l.id)) {
        const dot = document.createElement('span');
        dot.className = 'mailbox-unread-dot';
        top.appendChild(dot);
      }

      const subj = document.createElement('div');
      subj.className = 'mailbox-item-subject';
      subj.textContent = l.subject || '';

      const snd = document.createElement('div');
      snd.className = 'mailbox-item-sender';
      snd.textContent = l.role ? `${l.sender} · ${l.role}` : (l.sender || '');

      btn.appendChild(top);
      btn.appendChild(subj);
      btn.appendChild(snd);

      btn.addEventListener('click', () => {
        if (this._mailboxSelectedId === l.id) return;
        this._mailboxSelectedId = l.id;
        const nextRead = new Set(readSet);
        if (!nextRead.has(l.id)) {
          nextRead.add(l.id);
          if (typeof onReadLetter === 'function') onReadLetter(l.id);
        }
        this.renderMailboxModal(letters, Array.from(nextRead), onReadLetter);
      });
      listEl.appendChild(btn);
    }

    readerEl.innerHTML = '';
    readerEl.scrollTop = 0;
    if (!activeLetter) {
      const empty = document.createElement('p');
      empty.textContent = 'Пока писем нет — загляни попозже!';
      readerEl.appendChild(empty);
      return;
    }

    const head = document.createElement('div');
    head.className = 'mailbox-letter-head';
    const meta = document.createElement('div');
    const h3 = document.createElement('h3');
    h3.className = 'mailbox-letter-subject';
    h3.textContent = activeLetter.subject || '';
    const from = document.createElement('div');
    from.className = 'mailbox-letter-from';
    from.textContent = activeLetter.role
      ? `От кого: ${activeLetter.sender} · ${activeLetter.role}`
      : `От кого: ${activeLetter.sender || ''}`;
    meta.appendChild(h3);
    meta.appendChild(from);
    head.appendChild(meta);

    const stamp = document.createElement('div');
    stamp.className = 'mailbox-stamp';
    stamp.innerHTML = `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="#d99a1e" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21V7"/><path d="M12 11c-2.5 0-4.5-1.8-4.5-4.2C9.8 6.8 12 8.5 12 11z" fill="#f6c744"/><path d="M12 14c2.5 0 4.5-1.8 4.5-4.2-2.3 0-4.5 1.7-4.5 4.2z" fill="#f6c744"/></svg>`;
    const price = document.createElement('span');
    price.className = 'mailbox-stamp-price';
    price.textContent = activeLetter.stamp || '10 к.';
    stamp.appendChild(price);
    head.appendChild(stamp);
    readerEl.appendChild(head);

    const bodyWrap = document.createElement('div');
    bodyWrap.className = 'mailbox-letter-text';
    for (const para of (activeLetter.body || [])) {
      const p = document.createElement('p');
      p.textContent = para;
      bodyWrap.appendChild(p);
    }
    readerEl.appendChild(bodyWrap);

    if (activeLetter.tip) {
      const tip = document.createElement('div');
      tip.className = 'mailbox-letter-tip';
      tip.textContent = activeLetter.tip;
      readerEl.appendChild(tip);
    }

    const foot = document.createElement('div');
    foot.className = 'mailbox-letter-foot';
    const sig = document.createElement('span');
    sig.className = 'mailbox-letter-sign';
    sig.textContent = `— ${activeLetter.sender || ''}`;
    const seal = document.createElement('div');
    seal.className = 'mailbox-wax-seal';
    seal.innerHTML = `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="#ffd973" stroke-width="2.2" stroke-linecap="round"><path d="M12 4v16M8 8l4-3 4 3M8 14l4-3 4 3"/></svg>`;
    foot.appendChild(sig);
    foot.appendChild(seal);
    readerEl.appendChild(foot);
  }

  renderRadioModal(radioState, tracks = []) {
    const modal = this.el.radioModal;
    if (!modal || !radioState) return;
    const isOn = Boolean(radioState.isOn);
    const idx = radioState.trackIndex || 0;
    const total = Math.max(1, tracks.length || radioState.trackCount || 3);
    const pct = total > 1 ? 14 + (idx / (total - 1)) * 72 : 50;

    const dialBox = modal.querySelector('#radio-dial-box');
    const badge = modal.querySelector('#radio-status-badge');
    const needle = modal.querySelector('#radio-dial-needle');
    const pwrBtn = modal.querySelector('#btn-radio-power');
    const slider = modal.querySelector('#radio-vol-slider');
    const volLbl = modal.querySelector('#radio-vol-val');
    const list = modal.querySelector('#radio-stations-list');

    if (dialBox) dialBox.classList.toggle('is-off', !isOn);
    if (badge) badge.textContent = isOn ? 'В ЭФИРЕ' : 'ВЫКЛ';
    if (needle) needle.style.left = `${pct.toFixed(1)}%`;
    if (pwrBtn) pwrBtn.textContent = isOn ? 'Выключить радио' : 'Включить радио';

    const volPct = Math.round((radioState.volume ?? 0.45) * 100);
    if (slider && document.activeElement !== slider) slider.value = String(volPct);
    if (volLbl) volLbl.textContent = `${volPct}%`;

    if (list) {
      list.innerHTML = '';
      for (const tr of tracks) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `radio-station-btn${isOn && tr.index === idx ? ' active' : ''}`;
        const spName = document.createElement('span');
        spName.textContent = String(tr.name || '');
        const spTag = document.createElement('span');
        spTag.textContent = isOn && tr.index === idx ? 'ИГРАЕТ' : 'Выбрать';
        btn.append(spName, spTag);
        btn.addEventListener('click', () => this.cb.onRadioSelectTrack?.(tr.index));
        list.appendChild(btn);
      }
    }
  }

  renderAmpModal(ampState, tracks = []) {
    const modal = this.el.ampModal;
    if (!modal || !ampState) return;
    const isPlaying = Boolean(ampState.isPlaying);
    const idx = ampState.trackIndex || 0;
    const loopOn = Boolean(ampState.loop);

    const led = modal.querySelector('#amp-power-led');
    const titleEl = modal.querySelector('#amp-now-title');
    const subEl = modal.querySelector('#amp-now-sub');
    const pill = modal.querySelector('#amp-status-pill');
    const playBtn = modal.querySelector('#btn-amp-play');
    const loopBtn = modal.querySelector('#btn-amp-loop');
    const slider = modal.querySelector('#amp-vol-slider');
    const volLbl = modal.querySelector('#amp-vol-val');
    const list = modal.querySelector('#amp-tracks-list');

    if (led) led.classList.toggle('on', isPlaying);
    if (titleEl) titleEl.textContent = ampState.trackName || 'Трек не выбран';
    if (subEl) subEl.textContent = ampState.trackSubtitle || 'Минусовка без барабанов';
    if (pill) {
      pill.textContent = isPlaying ? 'ИГРАЕТ' : 'ПАУЗА';
      pill.classList.toggle('playing', isPlaying);
    }
    if (playBtn) {
      const icoPlay = '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><polygon points="6 4 20 12 6 20 6 4"/></svg>';
      const icoPause = '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/></svg>';
      playBtn.innerHTML = isPlaying ? `${icoPause}<span>Пауза</span>` : `${icoPlay}<span>Играть</span>`;
    }
    if (loopBtn) {
      const icoLoop = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="17 1 21 5 17 9"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><polyline points="7 23 3 19 7 15"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/></svg>';
      loopBtn.classList.toggle('active', loopOn);
      loopBtn.innerHTML = `${icoLoop}<span>${loopOn ? 'Повтор: ВКЛ' : 'Повтор: ВЫКЛ'}</span>`;
    }

    const volPct = Math.round((ampState.volume ?? 0.78) * 100);
    if (slider && document.activeElement !== slider) slider.value = String(volPct);
    if (volLbl) volLbl.textContent = `${volPct}%`;

    if (list) {
      list.innerHTML = '';
      for (const tr of tracks) {
        const isCur = tr.index === idx;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `amp-track-btn${isCur ? ' active' : ''}`;
        const tag = isCur ? (isPlaying ? 'ИГРАЕТ' : 'ВЫБРАН') : 'Выбрать';
        const infoWrap = document.createElement('div');
        infoWrap.style.minWidth = '0';
        const nameSpan = document.createElement('span');
        nameSpan.className = 'amp-track-name';
        nameSpan.textContent = String(tr.name || '');
        infoWrap.appendChild(nameSpan);
        if (tr.subtitle) {
          const subSpan = document.createElement('span');
          subSpan.className = 'amp-track-sub';
          subSpan.textContent = String(tr.subtitle);
          infoWrap.appendChild(subSpan);
        }
        const tagSpan = document.createElement('span');
        tagSpan.className = 'amp-track-tag';
        tagSpan.textContent = tag;
        btn.append(infoWrap, tagSpan);
        btn.addEventListener('click', () => this.cb.onAmpSelectTrack?.(tr.index));
        list.appendChild(btn);
      }
    }
  }

  renderGalleryModal(state, lastResult = null, coopBoard = null) {
    const modal = this.el.galleryModal;
    if (!modal || !state) return;
    const sg = state.shootingGallery || { bestScore: 0, roundsPlayed: 0, bestAccuracy: 0, bestStreak: 0 };
    const bestEl = modal.querySelector('#gallery-best-score');
    const accEl = modal.querySelector('#gallery-best-acc');
    const strEl = modal.querySelector('#gallery-best-streak');
    const rndEl = modal.querySelector('#gallery-rounds-cnt');
    const startBtn = modal.querySelector('#btn-start-gallery');
    const resBox = modal.querySelector('#gallery-result-box');
    const resTitle = modal.querySelector('#gallery-result-title');
    const resSub = modal.querySelector('#gallery-result-sub');

    if (bestEl) bestEl.textContent = (sg.bestScore || 0).toLocaleString('ru-RU');
    if (accEl) accEl.textContent = `${sg.bestAccuracy || 0}%`;
    if (strEl) strEl.textContent = String(sg.bestStreak || 0);
    if (rndEl) rndEl.textContent = String(sg.roundsPlayed || 0);

    const cost = SHOOTING_GALLERY_CONFIG.entryCostCoins;
    const isFree = (state.coins || 0) < cost;
    if (startBtn) {
      startBtn.textContent = isFree
        ? 'Начать бесплатную тренировку (приз 50%)'
        : `${lastResult ? 'Сыграть ещё' : 'Начать раунд'} · ${cost} монет`;
    }

    modal.querySelectorAll('.gallery-prize-row').forEach((row) => {
      row.classList.toggle('achieved', Boolean(lastResult?.tier && row.dataset.tier === lastResult.tier.id));
    });

    const rifleLvl = Math.max(0, Math.floor(Number(sg.rifleLevel) || 0));
    const maxLvl = SHOOTING_GALLERY_CONFIG.rifleUpgrades.length - 1;
    const curSpec = getShootingGalleryRifleSpec(rifleLvl);
    const rifleNameEl = modal.querySelector('#gallery-rifle-name');
    const rifleDescEl = modal.querySelector('#gallery-rifle-desc');
    const upgBtn = modal.querySelector('#btn-upgrade-rifle');
    if (rifleNameEl) rifleNameEl.textContent = `Ружьё Ур. ${rifleLvl}/${maxLvl}: ${curSpec.name}`;
    if (rifleDescEl) rifleDescEl.textContent = curSpec.desc;
    if (upgBtn) {
      if (rifleLvl >= maxLvl) {
        upgBtn.textContent = 'МАКС';
        upgBtn.disabled = true;
      } else {
        const nextSpec = getShootingGalleryRifleSpec(rifleLvl + 1);
        upgBtn.textContent = `Улучшить · ${nextSpec.cost}`;
        upgBtn.disabled = (state.coins || 0) < nextSpec.cost;
      }
    }

    if (resBox && resTitle && resSub) {
      if (lastResult) {
        resBox.classList.remove('hidden', 'stamp');
        void resBox.offsetWidth;
        resBox.classList.add('stamp');
        const matNames = { timber: 'Бревно', bricks: 'Кирпич', blueprints: 'Чертёж' };
        const tierTxt = lastResult.tier ? lastResult.tier.name : 'Раунд завершён';
        resTitle.textContent = `${tierTxt}: ${lastResult.score} очков${lastResult.isNewRecord ? ' (Новый рекорд!)' : ''}`;
        const bonusTxt = lastResult.bonusMatKey ? ` + 1 ${matNames[lastResult.bonusMatKey] || 'материал'}` : '';
        const statTxt = `Попаданий: ${lastResult.hits} · Точность: ${lastResult.accuracy ?? 0}% · Серия: ${lastResult.maxStreak ?? 0}`;
        resSub.textContent = lastResult.rewardCoins > 0
          ? `${statTxt} · Награда: +${lastResult.rewardCoins} монет${bonusTxt}`
          : `${statTxt} · Набери 180+ очков для приза!`;
      } else {
        resBox.classList.add('hidden');
      }
    }

    const coopBox = modal.querySelector('#gallery-coop-board');
    const coopList = modal.querySelector('#gallery-coop-list');
    if (coopBox && coopList) {
      if (Array.isArray(coopBoard) && coopBoard.length > 0) {
        coopBox.classList.remove('hidden');
        coopList.innerHTML = '';
        coopBoard.slice(0, 6).forEach((entry, idx) => {
          const row = document.createElement('div');
          row.className = `gallery-coop-row${entry.isSelf ? ' is-self' : ''}`;
          const rankSpan = document.createElement('span');
          rankSpan.className = 'gallery-coop-rank';
          rankSpan.textContent = `#${idx + 1}`;
          const nameSpan = document.createElement('span');
          nameSpan.className = 'gallery-coop-name';
          nameSpan.textContent = `${entry.name || 'Фермер'}${entry.isSelf ? ' (Вы)' : ''}`;
          const scoreSpan = document.createElement('span');
          scoreSpan.className = 'gallery-coop-score';
          scoreSpan.textContent = `${(entry.bestScore || 0).toLocaleString('ru-RU')} очк.`;
          row.append(rankSpan, nameSpan);
          if (entry.tierId === 'gold' || entry.tierId === 'silver' || entry.tierId === 'bronze') {
            const medal = document.createElement('span');
            medal.className = `gallery-coop-medal ${entry.tierId}`;
            row.appendChild(medal);
          }
          row.appendChild(scoreSpan);
          coopList.appendChild(row);
        });
      } else {
        coopBox.classList.add('hidden');
      }
    }
  }

  updateGalleryHud(active, { timeLeft = 35, score = 0, comboMult = 1, rushMode = false, aimX = null, aimY = null } = {}) {
    const hud = this.el.galleryHud;
    if (!hud) return;
    hud.classList.toggle('open', Boolean(active));
    document.body.classList.toggle('gallery-active', Boolean(active));
    if (!active) {
      hud.querySelector('#gallery-rush-banner')?.classList.remove('show');
      hud.querySelector('#gallery-penalty-vignette')?.classList.remove('flash');
      return;
    }

    const tEl = hud.querySelector('#gallery-hud-time');
    const sEl = hud.querySelector('#gallery-hud-score');
    const cEl = hud.querySelector('#gallery-hud-combo');
    const fillEl = hud.querySelector('#gallery-tier-fill');
    const lblEl = hud.querySelector('#gallery-tier-lbl');
    const rushEl = hud.querySelector('#gallery-rush-banner');
    const ret = hud.querySelector('#gallery-reticle');

    if (tEl) {
      tEl.textContent = `${Math.max(0, timeLeft).toFixed(1)}с`;
      tEl.classList.toggle('urgent', timeLeft <= 10);
    }
    const cleanScore = Math.max(0, Math.floor(score));
    if (sEl) sEl.textContent = String(cleanScore);
    if (cEl) {
      const nextTxt = `×${comboMult}`;
      if (cEl.textContent !== nextTxt) {
        cEl.textContent = nextTxt;
        cEl.classList.remove('pop');
        void cEl.offsetWidth;
        cEl.classList.add('pop');
      }
      cEl.classList.toggle('hot', comboMult >= 3);
    }
    if (fillEl && lblEl) {
      const pct = Math.min(100, (cleanScore / 500) * 100);
      fillEl.style.width = `${pct.toFixed(1)}%`;
      if (cleanScore < 180) lblEl.textContent = `До Бронзы: ${180 - cleanScore}`;
      else if (cleanScore < 320) lblEl.textContent = `Бронза! До Серебра: ${320 - cleanScore}`;
      else if (cleanScore < 500) lblEl.textContent = `Серебро! До Золота: ${500 - cleanScore}`;
      else lblEl.textContent = 'ЗОЛОТОЙ ПРИЗ!';
    }
    if (rushEl) rushEl.classList.toggle('show', Boolean(rushMode));
    if (ret && typeof aimX === 'number' && typeof aimY === 'number') {
      ret.style.left = `${aimX}px`;
      ret.style.top = `${aimY}px`;
    }
  }

  flashGalleryHit(x, y, text, isPenalty = false, isGold = false, isMiss = false) {
    const hud = this.el.galleryHud;
    if (!hud) return;
    const ret = hud.querySelector('#gallery-reticle');
    if (ret && !isMiss) {
      const cls = isPenalty ? 'penalty-hit' : 'hit';
      ret.classList.add(cls);
      setTimeout(() => ret.classList.remove(cls), 130);
    }
    if (isPenalty) {
      const vig = hud.querySelector('#gallery-penalty-vignette');
      if (vig) {
        vig.classList.add('flash');
        setTimeout(() => vig.classList.remove('flash'), 260);
      }
    }
    const pop = document.createElement('div');
    pop.className = `gallery-pop${isPenalty ? ' penalty' : (isGold ? ' gold' : (isMiss ? ' miss' : ''))}`;
    pop.textContent = text;
    pop.style.left = `${x}px`;
    pop.style.top = `${y}px`;
    hud.appendChild(pop);
    setTimeout(() => pop.remove(), isMiss ? 460 : 760);
  }

  updateThrowHud({ visible = false, chargeNorm = 0, targetHint = '' } = {}) {
    if (!this.el.baleThrowHud) return;
    this.el.baleThrowHud.classList.toggle('hidden', !visible);
    if (!visible) return;
    this.el.baleThrowHud.classList.toggle('target-peer', targetHint === 'peer');
    this.el.baleThrowHud.classList.toggle('target-bakery', targetHint === 'bakery' || targetHint === 'hoop');
    const pct = Math.round(Math.max(0, Math.min(1, chargeNorm)) * 100);
    if (this.el.baleThrowFill) this.el.baleThrowFill.style.width = `${pct}%`;
    if (this.el.baleThrowLabel) {
      if (targetHint === 'peer') this.el.baleThrowLabel.textContent = `ПАС НАПАРНИКУ · ${pct}%`;
      else if (targetHint === 'hoop') this.el.baleThrowLabel.textContent = `В КОЛЬЦО! · ${pct}%`;
      else if (targetHint === 'bakery') this.el.baleThrowLabel.textContent = `В ПЕКАРНЮ · ${pct}%`;
      else this.el.baleThrowLabel.textContent = `СИЛА БРОСКА · ${pct}%`;
    }
  }


  ensureFishingHud() {
    if (typeof document === 'undefined' || this._fishingEl) return this._fishingEl;
    if (!document.getElementById('v310-fishing-style')) {
      const st = document.createElement('style');
      st.id = 'v310-fishing-style';
      st.textContent = `
        body.fishing-active #mobile-controls,
        body.fishing-active #interact-prompt { display: none !important; }
        .fishing-hud { position: fixed; inset: 0; pointer-events: none; z-index: 42; display: none; font-family: var(--font-ui, sans-serif); }
        .fishing-hud.open { display: block; }
        .fishing-banner {
          position: absolute; top: 54px; left: 50%; transform: translateX(-50%);
          background: rgba(252, 246, 228, 0.94); color: #2b1d12;
          border: 2.5px solid #1b120b; border-radius: 12px; padding: 6px 14px;
          box-shadow: 0 3px 0 #1b120b; text-align: center; max-width: min(420px, 56vw);
        }
        .fishing-banner-title { font-weight: 800; font-size: 14px; line-height: 1.15; letter-spacing: 0.2px; }
        .fishing-banner-sub { font-size: 11px; line-height: 1.2; color: #5c422c; margin-top: 2px; font-weight: 600; }
        .fishing-stardew-wrap {
          position: absolute; right: max(14px, 3vw); top: 55%; transform: translateY(-50%);
          display: none; align-items: stretch; gap: 8px;
          background: #7c4a24; border: 2.5px solid #1b120b; border-radius: 12px;
          padding: 8px; box-shadow: 0 4px 0 #1b120b;
        }
        .fishing-stardew-wrap.active { display: flex; }
        .fishing-track {
          position: relative; width: 38px; height: clamp(140px, 52vh, 236px);
          background: linear-gradient(180deg, #56ccf2 0%, #2d9cdb 55%, #165e8a 100%);
          border: 2.5px solid #1b120b; border-radius: 8px; overflow: hidden;
        }
        .fishing-green-bar {
          position: absolute; left: 2px; right: 2px; border-radius: 6px;
          background: linear-gradient(180deg, #86efac 0%, #22c55e 100%);
          border: 2px solid #14532d; box-shadow: inset 0 2px 0 rgba(255,255,255,0.45);
          transition: background 0.08s;
        }
        .fishing-green-bar.dim { opacity: 0.72; background: linear-gradient(180deg, #fde047 0%, #eab308 100%); border-color: #713f12; }
        .fishing-fish-icon {
          position: absolute; left: 50%; width: 28px; height: 20px;
          transform: translate(-50%, 50%); pointer-events: none; filter: drop-shadow(0 2px 0 #1b120b);
        }
        .fishing-prog-track {
          position: relative; width: 14px; height: clamp(140px, 52vh, 236px);
          background: #2b1d12; border: 2.5px solid #1b120b; border-radius: 7px; overflow: hidden;
        }
        .fishing-prog-fill {
          position: absolute; left: 0; right: 0; bottom: 0; height: 28%;
          background: linear-gradient(180deg, #fde047 0%, #f59e0b 55%, #22c55e 100%);
          border-radius: 4px;
        }
        .fishing-controls {
          position: absolute; bottom: max(12px, 2.5vh); left: 50%; transform: translateX(-50%);
          display: flex; gap: 10px; align-items: center; pointer-events: auto;
        }
        .fishing-action-btn {
          min-width: 148px; padding: 9px 18px; font-size: 14px; font-weight: 800;
          border: 2.5px solid #1b120b; border-radius: 12px; box-shadow: 0 3px 0 #1b120b;
          background: linear-gradient(180deg, #4ade80 0%, #16a34a 100%); color: #fff;
          cursor: pointer; user-select: none; -webkit-user-select: none; touch-action: none;
        }
        .fishing-action-btn.bite { background: linear-gradient(180deg, #fb923c 0%, #dc2626 100%); animation: fPulse 0.45s infinite alternate; }
        .fishing-action-btn:active { transform: translateY(2px); box-shadow: 0 1px 0 #1b120b; }
        .fishing-exit-btn {
          padding: 9px 14px; font-size: 13px; font-weight: 800;
          border: 2.5px solid #1b120b; border-radius: 12px; box-shadow: 0 3px 0 #1b120b;
          background: #f5ebd4; color: #2b1d12; cursor: pointer;
        }
        @media (max-height: 520px), (max-width: 920px) {
          .fishing-banner { top: 44px; padding: 4px 12px; border-width: 2px; border-radius: 10px; max-width: 50vw; }
          .fishing-banner-title { font-size: 12px; }
          .fishing-banner-sub { font-size: 10px; margin-top: 1px; }
          .fishing-stardew-wrap { right: 12px; top: 58%; padding: 6px; gap: 6px; border-width: 2px; border-radius: 10px; }
          .fishing-track { width: 32px; height: clamp(118px, 46vh, 185px); border-width: 2px; }
          .fishing-prog-track { width: 12px; height: clamp(118px, 46vh, 185px); border-width: 2px; }
          .fishing-fish-icon { width: 24px; height: 17px; }
          .fishing-controls { bottom: 10px; gap: 8px; }
          .fishing-action-btn { min-width: 118px; padding: 7px 14px; font-size: 13px; border-width: 2px; border-radius: 10px; }
          .fishing-exit-btn { padding: 7px 12px; font-size: 12px; border-width: 2px; border-radius: 10px; }
        }
        @keyframes fPulse { from { transform: scale(1); } to { transform: scale(1.05); } }
      `;
      document.head.appendChild(st);
    }

    const wrap = document.createElement('div');
    wrap.className = 'fishing-hud';
    wrap.innerHTML = `
      <div class="fishing-banner">
        <div class="fishing-banner-title" data-f-title>Рыбалка на озере</div>
        <div class="fishing-banner-sub" data-f-sub>Рыбы в запасе: 0</div>
      </div>
      <div class="fishing-stardew-wrap" data-f-meter>
        <div class="fishing-track">
          <div class="fishing-green-bar" data-f-bar></div>
          <div class="fishing-fish-icon" data-f-fish>
            <svg viewBox="0 0 40 26" width="100%" height="100%" fill="none">
              <path d="M37 13L29 6V10C23 4 12 4 4 13C12 22 23 22 29 16V20L37 13Z" fill="#f59e0b" stroke="#1b120b" stroke-width="2.5" stroke-linejoin="round"/>
              <circle cx="11" cy="11.5" r="2.2" fill="#1b120b"/>
              <path d="M18 7.5C16.5 11 16.5 15 18 18.5" stroke="#b45309" stroke-width="2" stroke-linecap="round"/>
            </svg>
          </div>
        </div>
        <div class="fishing-prog-track"><div class="fishing-prog-fill" data-f-prog></div></div>
      </div>
      <div class="fishing-controls">
        <button type="button" class="fishing-action-btn" data-f-action>Забросить</button>
        <button type="button" class="fishing-exit-btn" data-f-exit>Встать</button>
      </div>
    `;
    document.body.appendChild(wrap);

    const actionBtn = wrap.querySelector('[data-f-action]');
    const exitBtn = wrap.querySelector('[data-f-exit]');
    const startHold = (e) => {
      if (e.target && e.target.closest && e.target.closest('[data-f-exit]')) return;
      e.preventDefault();
      this.cb.onFishingPointerDown?.();
    };
    const rel = (e) => {
      e.preventDefault();
      this.cb.onFishingPointerUp?.();
    };
    wrap.addEventListener('pointerdown', startHold);
    window.addEventListener('pointerup', rel);
    window.addEventListener('pointercancel', rel);
    exitBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.cb.onFishingExit?.();
    });

    this._fishingEl = {
      wrap,
      title: wrap.querySelector('[data-f-title]'),
      sub: wrap.querySelector('[data-f-sub]'),
      meter: wrap.querySelector('[data-f-meter]'),
      bar: wrap.querySelector('[data-f-bar]'),
      fish: wrap.querySelector('[data-f-fish]'),
      prog: wrap.querySelector('[data-f-prog]'),
      actionBtn,
      exitBtn
    };
    return this._fishingEl;
  }

  updateFishingHud(snap, fishCount = 0) {
    const el = this.ensureFishingHud();
    if (!el) return;
    const isActive = Boolean(snap && snap.phase !== 'idle');
    if (typeof document !== 'undefined' && document.body?.classList) {
      document.body.classList.toggle('fishing-active', isActive);
    }
    if (!isActive) {
      el.wrap.classList.remove('open');
      return;
    }
    el.wrap.classList.add('open');
    el.meter.classList.toggle('active', snap.phase === 'reeling');
    el.actionBtn.classList.toggle('bite', snap.phase === 'bite');

    const isTouch = typeof window !== 'undefined' && (
      window.matchMedia?.('(pointer: coarse)')?.matches || window.innerWidth <= 920
    );
    const spHint = isTouch ? '' : ' [Пробел]';
    if (el.exitBtn) el.exitBtn.textContent = isTouch ? 'Встать' : 'Встать [Esc]';

    if (snap.phase === 'seated') {
      el.title.textContent = 'Рыбалка на озере';
      el.sub.textContent = `Рыбы: ${fishCount} шт. · Улов для «Рыбного пирога»`;
      el.actionBtn.textContent = `Забросить${spHint}`;
    } else if (snap.phase === 'waiting') {
      el.title.textContent = 'Поплавок на воде...';
      el.sub.textContent = 'Жди поклёвки';
      el.actionBtn.textContent = 'Смотать';
    } else if (snap.phase === 'bite') {
      el.title.textContent = 'КЛЮЁТ! ПОДСЕКАЙ!';
      el.sub.textContent = isTouch ? 'Жми кнопку!' : 'Жми Пробел или кнопку!';
      el.actionBtn.textContent = 'ПОДСЕЧЬ!';
    } else if (snap.phase === 'reeling') {
      const spName = snap.species?.name || 'Рыба';
      el.title.textContent = `На крючке: ${spName}!`;
      el.sub.textContent = 'Держи рыбу в зелёной зоне';
      el.actionBtn.textContent = `Удерживать${spHint}`;
      el.bar.style.bottom = `${(snap.barPos * 100).toFixed(1)}%`;
      el.bar.style.height = `${(snap.barHeight * 100).toFixed(1)}%`;
      el.bar.classList.toggle('dim', !snap.isCatching);
      el.fish.style.bottom = `${(snap.fishPos * 100).toFixed(1)}%`;
      el.prog.style.height = `${(snap.progress * 100).toFixed(1)}%`;
    } else if (snap.phase === 'result') {
      if (snap.lastResult?.caught) {
        const r = snap.lastResult;
        el.title.textContent = `Улов: ${r.species.name} (${r.weightKg} кг)!`;
        el.sub.textContent = `+${r.fishValue} рыбы (всего: ${fishCount} шт.)`;
      } else {
        el.title.textContent = snap.lastResult?.reason === 'missed_bite' ? 'Упустил поклёвку!' : 'Рыба сорвалась!';
        el.sub.textContent = 'Попробуй ещё раз';
      }
      el.actionBtn.textContent = 'Забросить снова';
    }
  }

  _initFullscreenButton() {
    const btn = document.getElementById('btn-hud-fullscreen');
    if (!btn || typeof document === 'undefined') return;
    const docEl = document.documentElement;
    const canFs = Boolean(
      document.fullscreenEnabled ||
      document.webkitFullscreenEnabled ||
      docEl?.requestFullscreen ||
      docEl?.webkitRequestFullscreen
    );
    if (!canFs) return;
    btn.classList.remove('hidden');

    const expandSvg = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#2b1b12" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9V4h5"/><path d="M20 9V4h-5"/><path d="M4 15v5h5"/><path d="M20 15v5h-5"/></svg>';
    const collapseSvg = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#2b1b12" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 4v5H4"/><path d="M15 4v5h5"/><path d="M9 20v-5H4"/><path d="M15 20v-5h5"/></svg>';

    const syncIcon = () => {
      const isFs = Boolean(document.fullscreenElement || document.webkitFullscreenElement);
      btn.innerHTML = isFs ? collapseSvg : expandSvg;
      btn.title = isFs ? 'Выйти из полноэкранного режима' : 'На весь экран';
      btn.setAttribute('aria-label', btn.title);
      btn.classList.toggle('is-fullscreen', isFs);
    };
    syncIcon();

    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const isFs = Boolean(document.fullscreenElement || document.webkitFullscreenElement);
      try {
        if (isFs) {
          const p = document.exitFullscreen?.() || document.webkitExitFullscreen?.();
          if (p && typeof p.catch === 'function') p.catch(() => {});
        } else {
          const p = docEl.requestFullscreen?.({ navigationUI: 'hide' }) || docEl.webkitRequestFullscreen?.();
          if (p && typeof p.catch === 'function') p.catch(() => {});
        }
      } catch {}
    });
    document.addEventListener('fullscreenchange', syncIcon);
    document.addEventListener('webkitfullscreenchange', syncIcon);
  }

  ensureDrumKitHud() {
    if (this._drumHud) return this._drumHud;
    if (typeof document === 'undefined') return null;

    if (!document.getElementById('drumkit-hud-style')) {
      const style = document.createElement('style');
      style.id = 'drumkit-hud-style';
      style.textContent = `
        body.drumkit-active #mobile-controls,
        body.drumkit-active #interact-prompt,
        body.drumkit-active #crosshair,
        body.drumkit-active #hud-bottom-right { display: none !important; }

        .drumkit-hud {
          position: fixed;
          inset: 0;
          z-index: 48;
          display: none;
          flex-direction: column;
          justify-content: space-between;
          pointer-events: none;
          padding: max(12px, env(safe-area-inset-top)) max(14px, env(safe-area-inset-right)) max(10px, env(safe-area-inset-bottom)) max(14px, env(safe-area-inset-left));
          box-sizing: border-box;
        }
        .drumkit-hud.open { display: flex; }

        .drumkit-top-bar {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          pointer-events: none;
        }
        .drumkit-title-pill {
          pointer-events: auto;
          background: rgba(34, 24, 18, 0.88);
          border: 2.5px solid #e2a43c;
          border-radius: 14px;
          padding: 7px 14px;
          color: #fff3d2;
          font-family: 'GoldenHarvestDisplay', 'GoldenHarvestUI', sans-serif;
          font-size: 16px;
          letter-spacing: 0.3px;
          box-shadow: 0 4px 0 rgba(18, 12, 8, 0.72);
          display: flex;
          align-items: center;
          gap: 8px;
        }
        .drumkit-exit-btn {
          pointer-events: auto;
          background: linear-gradient(180deg, #e0523c 0%, #b83422 100%);
          border: 2.5px solid #22140e;
          border-radius: 13px;
          padding: 8px 16px;
          color: #fff8ea;
          font-family: 'GoldenHarvestUI', sans-serif;
          font-weight: 800;
          font-size: 14px;
          cursor: pointer;
          box-shadow: 0 4px 0 #22140e;
          touch-action: manipulation;
        }
        .drumkit-exit-btn:active {
          transform: translateY(2px);
          box-shadow: 0 2px 0 #22140e;
        }

        .drumkit-dock {
          pointer-events: auto;
          align-self: center;
          width: min(680px, 100%);
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 8px;
          background: rgba(28, 20, 16, 0.78);
          border: 2.5px solid rgba(226, 164, 60, 0.85);
          border-radius: 18px;
          padding: 9px;
          box-shadow: 0 6px 0 rgba(16, 10, 8, 0.75);
          backdrop-filter: blur(4px);
          touch-action: none;
          user-select: none;
          -webkit-user-select: none;
        }
        .drum-pad {
          position: relative;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 2px;
          min-height: 54px;
          padding: 6px 4px;
          border-radius: 12px;
          border: 2.5px solid #1e140e;
          background: linear-gradient(180deg, #523b2c 0%, #38261c 100%);
          color: #fff4da;
          font-family: 'GoldenHarvestUI', sans-serif;
          font-weight: 800;
          font-size: 13px;
          line-height: 1.1;
          cursor: pointer;
          box-shadow: 0 4px 0 #1e140e, inset 0 2px 0 rgba(255, 232, 184, 0.16);
          transition: transform 0.06s ease, background 0.08s ease, box-shadow 0.06s ease;
          touch-action: none;
          user-select: none;
          -webkit-user-select: none;
          -webkit-tap-highlight-color: transparent;
        }
        .drum-pad.pad-cymbal {
          background: linear-gradient(180deg, #7a5c22 0%, #523c14 100%);
          border-color: #24180a;
        }
        .drum-pad.pad-snare {
          background: linear-gradient(180deg, #8e6c38 0%, #644922 100%);
        }
        .drum-pad.pad-kick {
          background: linear-gradient(180deg, #9c3422 0%, #6b1f14 100%);
        }
        .drum-pad .drum-pad-key {
          font-size: 10px;
          font-weight: 700;
          color: #f4cc76;
          background: rgba(20, 14, 10, 0.55);
          padding: 1px 6px;
          border-radius: 6px;
          margin-top: 2px;
        }
        .drum-pad.is-hit {
          transform: translateY(3px) scale(0.96);
          background: linear-gradient(180deg, #f8c84c 0%, #df9220 100%) !important;
          color: #24140a !important;
          box-shadow: 0 1px 0 #1e140e, 0 0 14px rgba(248, 200, 76, 0.72);
        }
        .drum-pad.is-hit .drum-pad-key {
          background: rgba(36, 20, 10, 0.25);
          color: #24140a;
        }

        @media (pointer: coarse), (max-width: 920px) {
          .drum-pad .drum-pad-key { display: none; }
          .drumkit-dock {
            width: min(560px, 96%);
            gap: 5px;
            padding: 6px;
            background: rgba(28, 20, 16, 0.66);
          }
          .drum-pad {
            min-height: 40px;
            font-size: 12px;
            padding: 5px 3px;
          }
          .drumkit-title-pill {
            font-size: 13px;
            padding: 5px 10px;
          }
          .drumkit-exit-btn {
            font-size: 13px;
            padding: 6px 12px;
          }
        }
        .drumkit-amp-mini {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          background: linear-gradient(180deg, #2b1d14 0%, #1c120b 100%);
          color: #fff3d6;
          border: 2.5px solid #22140c;
          border-radius: 999px;
          padding: 4px 8px 4px 10px;
          box-shadow: 0 3px 0 #22140c;
          pointer-events: auto;
          max-width: min(44vw, 290px);
        }
        .drumkit-amp-mini.hidden { display: none !important; }
        .drumkit-amp-led {
          width: 8px;
          height: 8px;
          border-radius: 50%;
          background: #5a4332;
          border: 1.5px solid #0f0906;
          flex-shrink: 0;
        }
        .drumkit-amp-led.on {
          background: #ef4444;
          box-shadow: 0 0 8px #ff5a36;
        }
        .drumkit-amp-track {
          font-size: 12px;
          font-weight: 800;
          color: #ffe8b0;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
          max-width: 145px;
        }
        .drumkit-amp-btn {
          width: 28px;
          height: 28px;
          border-radius: 50%;
          border: 2px solid #22140c;
          background: #f5b942;
          color: #22140c;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          padding: 0;
          flex-shrink: 0;
          box-shadow: 0 2px 0 #22140c;
          touch-action: manipulation;
        }
        .drumkit-amp-btn:active { transform: translateY(1px); box-shadow: 0 1px 0 #22140c; }
        .drumkit-amp-btn.is-playing { background: #4ade80; }
        @media (max-height: 460px) and (orientation: landscape) {
          .drumkit-amp-track { max-width: 105px; font-size: 11px; }
          .drumkit-amp-btn { width: 24px; height: 24px; }
        }
        @media (max-height: 460px) and (orientation: landscape) {
          .drumkit-dock {
            width: min(560px, 92%);
            padding: 6px;
            gap: 5px;
          }
          .drum-pad {
            min-height: 38px;
            font-size: 11px;
          }
        }
      `;
      document.head.appendChild(style);
    }

    const wrap = document.createElement('div');
    wrap.id = 'drumkit-hud';
    wrap.className = 'drumkit-hud';

    const padsDef = [
      { id: 'crash',    label: 'Крэш',    key: 'R',      cls: 'pad-cymbal' },
      { id: 'tom_high', label: 'Альт 1',  key: 'G',      cls: 'pad-tom' },
      { id: 'tom_mid',  label: 'Альт 2',  key: 'H',      cls: 'pad-tom' },
      { id: 'ride',     label: 'Райд',    key: 'U',      cls: 'pad-cymbal' },
      { id: 'hat',      label: 'Хай-хэт', key: 'D',      cls: 'pad-cymbal' },
      { id: 'snare',    label: 'Снейр',   key: 'F',      cls: 'pad-snare' },
      { id: 'kick',     label: 'Кик',     key: 'Пробел', cls: 'pad-kick' },
      { id: 'tom_low',  label: 'Нап. том',key: 'J',      cls: 'pad-tom' }
    ];

    const iconSvg = (cls) => {
      if (cls === 'pad-cymbal') {
        return '<svg width="18" height="12" viewBox="0 0 24 14" fill="none" aria-hidden="true"><ellipse cx="12" cy="8" rx="10.5" ry="4" fill="#f0c24b" stroke="#22140c" stroke-width="2"/><ellipse cx="12" cy="6.2" rx="3.2" ry="1.8" fill="#ffe488" stroke="#22140c" stroke-width="1.6"/></svg>';
      }
      if (cls === 'pad-kick') {
        return '<svg width="16" height="16" viewBox="0 0 20 20" fill="none" aria-hidden="true"><circle cx="10" cy="10" r="8" fill="#f4e2bc" stroke="#22140c" stroke-width="2.2"/><circle cx="10" cy="10" r="3" fill="#b84220"/></svg>';
      }
      return '<svg width="18" height="14" viewBox="0 0 22 16" fill="none" aria-hidden="true"><rect x="3" y="4" width="16" height="9" rx="2" fill="#c85c26" stroke="#22140c" stroke-width="2"/><ellipse cx="11" cy="4.5" rx="8" ry="2.6" fill="#f3e6c8" stroke="#22140c" stroke-width="1.8"/></svg>';
    };

    wrap.innerHTML = `
      <div class="drumkit-top-bar">
        <div class="drumkit-title-pill">
          ${iconSvg('pad-kick')}
          <span>Винтажная ударная установка</span>
        </div>
        <div class="drumkit-amp-mini hidden" id="drumkit-amp-mini" title="Усилитель HARVEST 100">
          <span class="drumkit-amp-led" id="drumkit-amp-led"></span>
          <span class="drumkit-amp-track" id="drumkit-amp-track">HARVEST 100</span>
          <button type="button" class="drumkit-amp-btn" id="btn-drumkit-amp-play" aria-label="Старт/Пауза минусовки"></button>
          <button type="button" class="drumkit-amp-btn" id="btn-drumkit-amp-next" aria-label="Следующий трек">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="#22140c" aria-hidden="true"><path d="M5 4l10 8-10 8V4zm12 0h2.5v16H17V4z"/></svg>
          </button>
        </div>
        <button type="button" class="drumkit-exit-btn" id="btn-drumkit-exit">Встать [Esc]</button>
      </div>
      <div class="drumkit-dock" id="drumkit-pad-dock">
        ${padsDef.map((p) => `
          <button type="button" class="drum-pad ${p.cls}" data-drum-piece="${p.id}">
            ${iconSvg(p.cls)}
            <span>${p.label}</span>
            <span class="drum-pad-key">${p.key}</span>
          </button>
        `).join('')}
      </div>
    `;
    document.body.appendChild(wrap);

    const exitBtn = wrap.querySelector('#btn-drumkit-exit');
    const padEls = new Map();
    const hitTimers = new Map();

    wrap.querySelectorAll('.drum-pad').forEach((btn) => {
      const piece = btn.getAttribute('data-drum-piece');
      padEls.set(piece, btn);
      btn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        e.stopPropagation();
        this._drumHudHandlers?.onHit?.(piece);
      });
    });

    exitBtn?.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      this._drumHudHandlers?.onExit?.();
    });

    const ampMini = wrap.querySelector('#drumkit-amp-mini');
    const ampLed = wrap.querySelector('#drumkit-amp-led');
    const ampTrack = wrap.querySelector('#drumkit-amp-track');
    const ampPlayBtn = wrap.querySelector('#btn-drumkit-amp-play');
    const ampNextBtn = wrap.querySelector('#btn-drumkit-amp-next');

    ampPlayBtn?.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      this._drumHudHandlers?.onAmpToggle?.();
    });
    ampNextBtn?.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      this._drumHudHandlers?.onAmpNext?.();
    });

    this._drumHud = { wrap, exitBtn, padEls, hitTimers, ampMini, ampLed, ampTrack, ampPlayBtn, ampNextBtn };
    return this._drumHud;
  }

  syncDrumKitAmpState(hasAmp, ampState = null, ampTracks = []) {
    const el = this._drumHud;
    if (!el || !el.ampMini) return;
    el.ampMini.classList.toggle('hidden', !hasAmp);
    if (!hasAmp) return;
    const isPlaying = Boolean(ampState?.isPlaying);
    const idx = Math.max(0, Number(ampState?.trackIndex) || 0);
    const track = Array.isArray(ampTracks) && ampTracks[idx] ? ampTracks[idx] : null;
    if (el.ampLed) el.ampLed.classList.toggle('on', isPlaying);
    if (el.ampTrack) el.ampTrack.textContent = track?.name || 'HARVEST 100';
    if (el.ampPlayBtn) {
      el.ampPlayBtn.classList.toggle('is-playing', isPlaying);
      el.ampPlayBtn.innerHTML = isPlaying
        ? '<svg width="12" height="12" viewBox="0 0 24 24" fill="#22140c" aria-hidden="true"><rect x="5" y="4" width="5" height="16" rx="1"/><rect x="14" y="4" width="5" height="16" rx="1"/></svg>'
        : '<svg width="13" height="13" viewBox="0 0 24 24" fill="#22140c" aria-hidden="true"><path d="M6 4l14 8-14 8V4z"/></svg>';
    }
  }

  updateDrumKitHud(active, handlers = null) {
    const el = this.ensureDrumKitHud();
    if (!el) return;
    if (handlers) this._drumHudHandlers = handlers;
    const on = Boolean(active);
    if (typeof document !== 'undefined' && document.body?.classList) {
      document.body.classList.toggle('drumkit-active', on);
    }
    el.wrap.classList.toggle('open', on);
    if (on && el.exitBtn) {
      const isTouch = typeof window !== 'undefined' && (
        window.matchMedia?.('(pointer: coarse)')?.matches || window.innerWidth <= 920
      );
      el.exitBtn.textContent = isTouch ? 'Встать' : 'Встать [Esc]';
    }
  }

  flashDrumPad(piece) {
    const el = this._drumHud;
    if (!el) return;
    const btn = el.padEls.get(piece);
    if (!btn) return;
    btn.classList.remove('is-hit');
    // eslint-disable-next-line no-unused-expressions
    btn.offsetWidth;
    btn.classList.add('is-hit');
    const prev = el.hitTimers.get(piece);
    if (prev) clearTimeout(prev);
    el.hitTimers.set(piece, setTimeout(() => {
      btn.classList.remove('is-hit');
    }, 115));
  }

  _bindApiaryMinigameDOM() {
    this._apiaryEl = {
      overlay: document.getElementById('apiary-minigame-overlay'),
      title: document.getElementById('apiary-mg-title'),
      step: document.getElementById('apiary-mg-step'),
      smokeTrack: document.getElementById('apiary-smoke-track'),
      smokeFill: document.getElementById('apiary-smoke-fill'),
      frameTrack: document.getElementById('apiary-frame-track'),
      greenZone: document.getElementById('apiary-green-zone'),
      needle: document.getElementById('apiary-needle'),
      hint: document.getElementById('apiary-mg-hint'),
      actionBtn: document.getElementById('btn-apiary-action'),
      closeBtn: document.getElementById('btn-close-apiary-mg')
    };
    const ae = this._apiaryEl;
    if (!ae.overlay || !ae.actionBtn) return;

    ae.closeBtn?.addEventListener('click', () => this.closeApiaryMinigame());
    const startHold = (e) => {
      e.preventDefault();
      if (!this._apiaryMg.active) return;
      if (this._apiaryMg.phase === 'smoke') {
        this._apiaryMg.smoking = true;
      } else if (this._apiaryMg.phase === 'frame') {
        this._finishApiaryFrameAttempt();
      }
    };
    const endHold = () => {
      this._apiaryMg.smoking = false;
    };
    ae.actionBtn.addEventListener('pointerdown', startHold);
    window.addEventListener('pointerup', endHold);
    window.addEventListener('pointercancel', endHold);
    window.addEventListener('blur', endHold);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') endHold();
    });
  }

  isApiaryMinigameActive() {
    return Boolean(this._apiaryMg?.active);
  }

  openApiaryMinigame(hiveIdx, onResult, onCancel = null) {
    const ae = this._apiaryEl;
    if (!ae?.overlay) return;
    this._apiaryMg = {
      active: true,
      hiveIdx,
      phase: 'smoke',
      smokeLevel: 18,
      smokeVel: 0,
      calmProgress: 0,
      smokeZoneMin: 42,
      smokeZoneMax: 74,
      smoking: false,
      frameStage: 1,
      frameZoneMin: 38,
      frameZoneMax: 54,
      needle: 8,
      dir: 1,
      speed: 148,
      elapsed: 0,
      onResult,
      onCancel
    };
    ae.title.textContent = `Улей №${hiveIdx + 1} — Сбор мёда`;
    ae.step.textContent = 'Шаг 1/3: Удержи дым в зелёной зоне (0%)';
    ae.hint.textContent = 'Нажимай и отпускай кнопку (или Пробел), чтобы удерживать дым в зелёной зоне, пока пчёлы не успокоятся.';
    ae.actionBtn.textContent = 'Пустить дым (удерж.)';
    ae.smokeTrack.classList.remove('hidden');
    ae.frameTrack.classList.remove('hidden');
    ae.smokeFill.style.width = '0%';
    if (ae.greenZone) {
      ae.greenZone.style.left = '42%';
      ae.greenZone.style.width = '32%';
    }
    ae.needle.style.left = '18%';
    ae.overlay.classList.remove('hidden');
  }

  closeApiaryMinigame(completed = false) {
    const wasActive = Boolean(this._apiaryMg?.active);
    const onCancel = this._apiaryMg?.onCancel;
    if (this._apiaryMg) {
      this._apiaryMg.active = false;
      this._apiaryMg.smoking = false;
      this._apiaryMg.onCancel = null;
    }
    this._apiaryEl?.overlay?.classList.add('hidden');
    if (wasActive && !completed && typeof onCancel === 'function') {
      onCancel();
    }
  }

  _setupApiaryFrameStage(stageNum) {
    const mg = this._apiaryMg;
    const ae = this._apiaryEl;
    if (!mg || !ae) return;
    mg.phase = 'frame';
    mg.smoking = false;
    mg.frameStage = stageNum;
    const width = stageNum === 1 ? 16 : 12;
    const minPos = Math.round(18 + Math.random() * (64 - width));
    mg.frameZoneMin = minPos;
    mg.frameZoneMax = minPos + width;
    mg.needle = stageNum === 1 ? 8 : 92;
    mg.dir = stageNum === 1 ? 1 : -1;
    mg.speed = stageNum === 1 ? 148 : 184;
    ae.step.textContent = stageNum === 1
      ? 'Шаг 2/3: Вынь медовую рамку №1!'
      : 'Шаг 3/3: Вынь медовую рамку №2 (быстрее)!';
    ae.hint.textContent = 'Поймай бегунок в зелёной зоне. Промах разбудит пчёл и закроет улей на 90 сек!';
    ae.actionBtn.textContent = stageNum === 1 ? 'Вынуть рамку №1!' : 'Вынуть рамку №2!';
    ae.smokeTrack.classList.add('hidden');
    ae.frameTrack.classList.remove('hidden');
    if (ae.greenZone) {
      ae.greenZone.style.left = `${mg.frameZoneMin}%`;
      ae.greenZone.style.width = `${width}%`;
    }
    ae.needle.style.left = `${mg.needle}%`;
  }

  handleApiaryKeyDown(isDown) {
    if (!this._apiaryMg?.active) return false;
    if (this._apiaryMg.phase === 'smoke') {
      this._apiaryMg.smoking = isDown;
      return true;
    }
    if (this._apiaryMg.phase === 'frame' && isDown) {
      this._finishApiaryFrameAttempt();
      return true;
    }
    return false;
  }

  _finishApiaryFrameAttempt() {
    if (!this._apiaryMg?.active || this._apiaryMg.phase !== 'frame') return;
    const mg = this._apiaryMg;
    const pos = mg.needle;
    const hit = pos >= mg.frameZoneMin && pos <= mg.frameZoneMax;
    if (hit && mg.frameStage === 1) {
      this._setupApiaryFrameStage(2);
      return;
    }
    const hiveIdx = mg.hiveIdx;
    const cb = mg.onResult;
    this.closeApiaryMinigame(true);
    if (typeof cb === 'function') cb(hiveIdx, hit);
  }

  updateApiaryMinigame(dt) {
    const mg = this._apiaryMg;
    const ae = this._apiaryEl;
    if (!mg?.active || !ae?.overlay) return;
    mg.elapsed += dt;
    if (mg.phase === 'smoke') {
      // Физика дымаря с инерцией + плавно дрейфующая зелёная зона
      const accel = mg.smoking ? 210 : -185;
      mg.smokeVel = Math.max(-85, Math.min(90, mg.smokeVel + accel * dt));
      mg.smokeLevel += mg.smokeVel * dt;
      if (mg.smokeLevel <= 2) { mg.smokeLevel = 2; mg.smokeVel = Math.max(0, mg.smokeVel * -0.2); }
      if (mg.smokeLevel >= 98) { mg.smokeLevel = 98; mg.smokeVel = Math.min(0, mg.smokeVel * -0.2); }

      const drift = Math.sin(mg.elapsed * 1.45) * 14;
      const zMin = 42 + drift;
      const zMax = zMin + 28;
      mg.smokeZoneMin = zMin;
      mg.smokeZoneMax = zMax;
      if (ae.greenZone) {
        ae.greenZone.style.left = `${zMin.toFixed(1)}%`;
        ae.greenZone.style.width = '28%';
      }
      ae.needle.style.left = `${mg.smokeLevel.toFixed(1)}%`;

      const inZone = mg.smokeLevel >= zMin && mg.smokeLevel <= zMax;
      if (inZone) {
        mg.calmProgress = Math.min(100, mg.calmProgress + dt * 44);
      } else {
        mg.calmProgress = Math.max(0, mg.calmProgress - dt * 24);
      }
      ae.smokeFill.style.width = `${mg.calmProgress.toFixed(1)}%`;
      ae.step.textContent = `Шаг 1/3: Удержи дым в зелёной зоне (${Math.round(mg.calmProgress)}%)`;
      if (mg.calmProgress >= 100) {
        this._setupApiaryFrameStage(1);
      }
    } else if (mg.phase === 'frame') {
      const pulse = mg.frameStage === 2 ? (1 + 0.18 * Math.sin(mg.elapsed * 5.2)) : 1.0;
      mg.needle += mg.dir * dt * mg.speed * pulse;
      if (mg.needle >= 96) {
        mg.needle = 96;
        mg.dir = -1;
      } else if (mg.needle <= 4) {
        mg.needle = 4;
        mg.dir = 1;
      }
      ae.needle.style.left = `${mg.needle.toFixed(1)}%`;
    }
  }

}

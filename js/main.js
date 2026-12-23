// Точка входа «Золотая Жатва 3D» v1.4.0:
// - Редкие полевые находки (сундуки с монетами в пшенице)
// - Динамическая цена на хлеб (рыночный спрос)
// - Настоящие 3D-тюки на поле при работе Комбайна (ручной подбор до 3 шт. и ручная сдача в Пекарню)
// - Доска достижений в хабе + 8 наград
// - Следы-колеи на земле от техники, волна среза колосьев, наполнение кузова, птицы, пух, цветы, лес по периметру

import * as THREE from 'three';
import {
  GAME_VERSION,
  ACHIEVEMENTS,
  SHOOTING_GALLERY_CONFIG,
  getShootingGalleryRifleSpec,
  GOLDEN_WHEAT_MULTIPLIER,
  getToolById,
  UPGRADES,
  getUpgradeCost,
  getRecipeById,
  getRecipeSellPrice,
  getRecipeBakeTime,
  getArtifactBonus,
  getMoveSpeed,
  getHarvestYieldMultiplier,
  getHarvestReachBonus,
  getBakeryVisualTier,
  getShopVisualTier,
  WHEAT_PER_LOAF,
  WHEAT_PER_BALE,
  WHEAT_PER_TRACTOR_BALE,
  WHEAT_PER_COMBINE_BALE,
  SEASON_CLEAR_THRESHOLD,
  getSeasonYieldMultiplier,
  getSeasonUnlockSummary,
  getMaxCarriedBales
} from './config/balance.js';
import {
  WHEAT_DENSITY_COUNTS,
  detectIsTouchDevice,
  sanitizeSettings
} from './config/graphics.js';
import { GameStateStore, SETTINGS_STORAGE_KEY } from './state/GameState.js';
import { createRendererContext, isPerfOverlayEnabled } from './render/RendererFactory.js';
import { createCartoonTextureSet } from './render/CartoonTextures.js';
import { OutlineManager } from './render/OutlineHelper.js';
import { SelectiveBloomPipeline } from './render/PostFX.js';
import { FarmWorld, HUB_STATIONS, HUB_CLEAR_RADIUS, LAKE_ZONE, APIARY_ZONE } from './world/FarmWorld.js';
import { getHubClockColorById } from './world/HubClock452.js';
import { FishingSystem } from './systems/FishingSystem.js';
import { ObservatorySystem } from './systems/ObservatorySystem.js';
import { CONSTELLATIONS } from './config/observatoryConfig.js';
import { RainSystem } from './systems/RainSystem.js';
import { FireworksSystem } from './systems/FireworksSystem.js';
import { WheatField } from './world/WheatField.js';
import { ParticleSystem } from './world/ParticleSystem.js';
import { FirstPersonRig } from './systems/FirstPersonRig.js';
import { buildCorkRifle450, applyCorkRifleAnim450 } from './render/CorkRifleModels450.js';
import { mergeStaticGroupByMaterial } from './render/StaticBatcher.js';
import { PlayerController } from './systems/PlayerController.js';
import { SoundManager } from './systems/SoundManager.js';
import { BALE_PHYSICS, computeBaleLaunch } from './systems/BalePhysics.js';
import { UIManager } from './ui/UIManager.js';
import { ArtifactViewer3D } from './ui/ArtifactViewer3D.js';
import { RemotePlayerManager } from './world/RemotePlayerManager.js';
import {
  SupabaseRealtimeTransport,
  CoopSession,
  loadSavedCoopConfig,
  saveCoopConfig,
  generateRoomCode
} from './net/SupabaseCoopClient.js';

const _fwd = new THREE.Vector3();
const _chimneyPos = new THREE.Vector3();
  const _loafSteamPos = new THREE.Vector3();
const _hopperPos = new THREE.Vector3();
const _counterPos = new THREE.Vector3();
const _playerHandPos = new THREE.Vector3();
const _sunDir = new THREE.Vector3(0.48, 0.72, 0.50).normalize();

function loadStoredSettings() {
  try {
    const raw = window.localStorage?.getItem(SETTINGS_STORAGE_KEY);
    if (raw) return sanitizeSettings(JSON.parse(raw));
  } catch (_) {}
  return sanitizeSettings(null);
}

function saveStoredSettings(settings) {
  try {
    window.localStorage?.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch (_) {}
}

if ('serviceWorker' in navigator) {
  const isLocal = location.hostname === 'localhost' || location.hostname === '127.0.0.1';
  if (isLocal) {
    navigator.serviceWorker.getRegistrations().then((regs) => regs.forEach((r) => r.unregister())).catch(() => {});
  } else {
    navigator.serviceWorker.register('./sw.js?v=4.6.4').catch(() => {});
  }
}

async function boot() {
  const settings = loadStoredSettings();
  if (isPerfOverlayEnabled()) settings.showFps = true;
  const sound = new SoundManager(settings);
  sound.setMusicTracks([
    './assets/audio/music/bgm_1.mp3',
    './assets/audio/music/bgm_2.mp3',
    './assets/audio/music/bgm_3.mp3'
  ]);
  sound.setAmpCallbacks({
    onRadioStoppedByAmp: (radioSt) => {
      if (screenState === 'radio') {
        ui.renderRadioModal(radioSt, sound.getRadioTracks());
      }
      if (coopSession?.connected) {
        coopSession.sendRadioState({ isOn: false, trackIndex: radioSt.trackIndex });
      }
    },
    onAmpStateChange: (ampSt) => {
      if (screenState === 'amp') {
        ui.renderAmpModal(ampSt, sound.getAmpTracks());
      }
    }
  });
  const isTouchDevice = detectIsTouchDevice();

  const store = new GameStateStore();
  const loadRes = await store.loadFromBrowser();
  const hasExistingSave = loadRes.loaded && (
    store.state.stats.totalWheatHarvested > 0 || store.state.coins > 0 || store.state.ownedTools.length > 1
  );

  let screenState = 'menu';
  let settingsReturnTarget = 'menu';
  let coopReturnTarget = 'menu';
  let coopConfig = loadSavedCoopConfig();
  let coopTransport = null;
  let coopSession = null;
  const remoteMailboxOpenPeers = new Set();
  let mailboxArrivalAccum = 0;
  function syncMailboxDoorState(instant = false) {
    const open = (screenState === 'mailbox') || remoteMailboxOpenPeers.size > 0;
    farmWorld?.setMailboxOpen(open, instant);
  }
  function closeMailboxIfOpen() {
    if (screenState === 'mailbox') {
      screenState = 'playing';
      syncMailboxDoorState();
      coopSession?.sendMailboxState(false);
    }
  }
  function checkMailboxArrivals() {
    const newLetters = store.syncMailboxArrivals();
    if (newLetters.length > 0) {
      farmWorld?.setMailboxHasUnread(true);
      ui.showToast(`Новое письмо в почтовом ящике: «${newLetters[0].subject}»`, 'gold', 'mail');
    }
  }

  // Бесшовный кинематографический перелёт камеры v4.8.1:
  // адаптивная дуга над постройками/внутрь амбара, лёгкий крен в вираже, живой фокус меню,
  // плавное приглушение/нарастание звука мира, мягкая «посадка» в тело и ускорение 3x по вводу
  const _menuLookVec = new THREE.Vector3();
  const _menuTmpPos = new THREE.Vector3();
  const _menuTmpMat = new THREE.Matrix4();
  const _menuTmpUp = new THREE.Vector3(0, 1, 0);
  const _menuTmpEuler = new THREE.Euler(0, 0, 0, 'YXZ');
  const _menuBankQuat = new THREE.Quaternion();
  const _menuZAxis = new THREE.Vector3(0, 0, 1);
  const _menuStartFwd = new THREE.Vector3();
  const _menuFlightDir = new THREE.Vector3();
  let landingBounceTime = 0;
  const LANDING_BOUNCE_DUR = 0.34;

  const menuTransition = {
    active: false,
    dir: 'in', // 'in' = меню -> игра, 'out' = игра -> меню
    elapsed: 0,
    duration: 1.15,
    speedMult: 1.0,
    bankAngle: 0,
    startPos: new THREE.Vector3(),
    midPos: new THREE.Vector3(),
    endPos: new THREE.Vector3(),
    startQuat: new THREE.Quaternion(),
    endQuat: new THREE.Quaternion(),
    hudRevealed: false,
    menuShown: false
  };

  function computeMenuCameraPose(tSec, outPos, outLook) {
    const sway = Math.sin(tSec * 0.16) * 0.28;
    const hasUnreadMail = store.getUnreadMailboxCount() > 0;
    const hasHeavyMachinery = Boolean(
      store.state.ownedTools?.includes?.('combine_harvester') ||
      store.state.ownedTools?.includes?.('mini_tractor')
    );
    const hasObservatory = (store.state.observatory?.discoveredConstellations?.length || 0) > 0;

    if (hasUnreadMail) {
      // Акцент на синем почтовом ящике с поднятым флажком на фоне пекарни и площади
      outPos.set(
        -7.2 + Math.sin(sway) * 4.4,
        5.5 + Math.sin(tSec * 0.34) * 0.42,
        14.8 + Math.cos(sway) * 2.1
      );
      outLook.set(-3.3, 1.85, 0.9);
    } else if (hasHeavyMachinery) {
      // Панорама площади с техникой, пекарней и мельницей
      outPos.set(
        -9.4 + Math.sin(sway) * 6.0,
        7.3 + Math.sin(tSec * 0.32) * 0.55,
        18.6 + Math.cos(sway) * 2.6
      );
      outLook.set(-2.6, 2.3, -1.8);
    } else if (hasObservatory) {
      // Чуть выше ракурс — видно мельницу, хутор и купол обсерватории на холме
      outPos.set(
        -8.8 + Math.sin(sway) * 5.8,
        7.8 + Math.sin(tSec * 0.30) * 0.55,
        18.2 + Math.cos(sway) * 2.5
      );
      outLook.set(-3.8, 2.9, -4.2);
    } else {
      outPos.set(
        -8.5 + Math.sin(sway) * 5.6,
        6.9 + Math.sin(tSec * 0.34) * 0.55,
        17.4 + Math.cos(sway) * 2.5
      );
      outLook.set(-3.4, 2.35, -3.2);
    }
  }

  function computeAdaptiveArcMid(startPos, endPos, outMid) {
    const distXZ = Math.hypot(endPos.x - startPos.x, endPos.z - startPos.z);
    // Если игрок сохранился внутри амбара (z < -18, |x| < 9.5) — проводим камеру через ворота, а не сквозь крышу
    const insideBarn = (endPos.z < -18.0 && Math.abs(endPos.x) < 9.5) || (startPos.z < -18.0 && Math.abs(startPos.x) < 9.5);
    if (insideBarn) {
      outMid.set(0.0, 3.15, -14.2);
      return distXZ;
    }
    outMid.lerpVectors(startPos, endPos, 0.48);
    const adaptiveLift = Math.min(11.5, 1.85 + distXZ * 0.16);
    outMid.y = Math.max(outMid.y + adaptiveLift, Math.max(startPos.y, endPos.y) * 0.80);
    return distXZ;
  }

  function computeBankAngle(startQuat, startPos, endPos) {
    _menuStartFwd.set(0, 0, -1).applyQuaternion(startQuat);
    _menuFlightDir.subVectors(endPos, startPos);
    _menuFlightDir.y = 0;
    if (_menuFlightDir.lengthSq() < 0.01) return 0;
    _menuFlightDir.normalize();
    // Поперечная составляющая задаёт мягкий кинематографический крен ~2.5° в сторону поворота
    const crossY = _menuStartFwd.x * _menuFlightDir.z - _menuStartFwd.z * _menuFlightDir.x;
    return Math.max(-0.048, Math.min(0.048, crossY * 0.052));
  }

  function accelerateMenuTransitionIfActive() {
    if (menuTransition.active && menuTransition.dir === 'in' && menuTransition.elapsed > 0.16) {
      menuTransition.speedMult = 3.2;
    }
  }

  function cancelMenuTransition() {
    menuTransition.active = false;
    menuTransition.elapsed = 0;
    menuTransition.speedMult = 1.0;
    menuTransition.bankAngle = 0;
    menuTransition.hudRevealed = false;
    menuTransition.menuShown = false;
  }

  function startMenuToGameTransition() {
    if (menuTransition.active && menuTransition.dir === 'in') return;
    if (!playerCtrl || !camera || !fpRig || !farmWorld) {
      screenState = 'playing';
      ui.setScreen('playing');
      sound.setMenuDucking?.(0);
      playerCtrl?.setEnabled(true);
      if (!isTouchDevice) playerCtrl?.requestPointerLock();
      return;
    }

    // Запрашиваем Pointer Lock сразу внутри клика пользователя (требование браузеров),
    // а управление включим ровно в момент приземления камеры в глаза игрока
    if (!isTouchDevice) playerCtrl.requestPointerLock();

    const tool = getToolById(store.state.equippedToolId);
    const curFloorY = Math.max(0, playerCtrl.position.y - fpRig.getEyeHeight());
    const floorY = farmWorld.getFloorHeightAt(playerCtrl.position.x, playerCtrl.position.z, tool.isVehicle, curFloorY);
    const targetY = fpRig.getEyeHeight() + floorY;
    playerCtrl.position.y = targetY;
    if (typeof playerCtrl._smoothYaw === 'number') playerCtrl._smoothYaw = playerCtrl.yaw;

    menuTransition.active = true;
    menuTransition.dir = 'in';
    menuTransition.elapsed = 0;
    menuTransition.speedMult = 1.0;
    menuTransition.hudRevealed = false;
    menuTransition.menuShown = false;

    menuTransition.startPos.copy(camera.position);
    menuTransition.startQuat.copy(camera.quaternion);
    menuTransition.endPos.set(playerCtrl.position.x, targetY, playerCtrl.position.z);
    _menuTmpEuler.set(playerCtrl.pitch, playerCtrl.yaw, 0, 'YXZ');
    menuTransition.endQuat.setFromEuler(_menuTmpEuler);

    const distXZ = computeAdaptiveArcMid(menuTransition.startPos, menuTransition.endPos, menuTransition.midPos);
    menuTransition.duration = Math.max(1.08, Math.min(1.55, 1.02 + distXZ * 0.012));
    menuTransition.bankAngle = computeBankAngle(menuTransition.startQuat, menuTransition.startPos, menuTransition.endPos);

    screenState = 'menu_transition';
    playerCtrl.setEnabled(false);
    if (fpRig.root) {
      fpRig.root.visible = false;
      fpRig.root.position.set(0, -0.45, 0);
    }
    ui.startMenuExitTransition();
  }

  function startGameToMenuTransition() {
    if (!camera || !playerCtrl) {
      screenState = 'menu';
      sound.setMenuDucking?.(1);
      ui.setReady({ backendLabel: rendererCtx?.backendLabel || '3D', hasSave: true });
      ui.setScreen('menu');
      return;
    }

    menuTransition.active = true;
    menuTransition.dir = 'out';
    menuTransition.elapsed = 0;
    menuTransition.speedMult = 1.0;
    menuTransition.hudRevealed = false;
    menuTransition.menuShown = false;

    menuTransition.startPos.copy(camera.position);
    menuTransition.startQuat.copy(camera.quaternion);
    computeMenuCameraPose(elapsed + 0.85, menuTransition.endPos, _menuLookVec);
    const distXZ = computeAdaptiveArcMid(menuTransition.startPos, menuTransition.endPos, menuTransition.midPos);
    menuTransition.duration = Math.max(0.80, Math.min(1.15, 0.78 + distXZ * 0.008));
    // Пересчитываем точную точку и ориентацию панорамы на финальный момент прилёта (0 рывка)
    computeMenuCameraPose(elapsed + menuTransition.duration, menuTransition.endPos, _menuLookVec);
    computeAdaptiveArcMid(menuTransition.startPos, menuTransition.endPos, menuTransition.midPos);
    _menuTmpMat.lookAt(menuTransition.endPos, _menuLookVec, _menuTmpUp);
    menuTransition.endQuat.setFromRotationMatrix(_menuTmpMat);
    menuTransition.bankAngle = computeBankAngle(menuTransition.startQuat, menuTransition.startPos, menuTransition.endPos);

    screenState = 'menu_transition';
    playerCtrl.setEnabled(false);
    ui.setReady({ backendLabel: rendererCtx?.backendLabel || '3D', hasSave: true });
    ui.setScreen('menu_transition');
  }
  const coopGalleryScores = new Map();
  function getCoopGalleryLeaderboard() {
    if (!coopSession?.connected) return null;
    const sg = store.state.shootingGallery || {};
    const myPid = coopSession.playerId || 'self';
    const myName = coopSession.playerName || settings.coopName || 'Вы';
    const rows = [
      { pid: myPid, name: myName, bestScore: sg.bestScore || 0, tierId: sg.bestTier || '', isSelf: true }
    ];
    for (const [pid, entry] of coopGalleryScores.entries()) {
      if (pid === myPid) continue;
      rows.push({ ...entry, isSelf: false });
    }
    rows.sort((a, b) => (b.bestScore || 0) - (a.bestScore || 0));
    return rows;
  }
  let coopStatusText = 'Не подключено';
  let remotePlayers = null;
  let soloFarmBackup = null;
  let pendingHostFieldCount = 0;
  let pendingHostFieldTargetCount = 0;
  let rendererCtx = null;
  let postFx = null;
  let scene = null;
  let camera = null;
  let hemiLight = null;
  let sunLight = null;
  let textures = null;
  let outlineMgr = null;
  let farmWorld = null;
  let wheatField = null;
  let particles = null;
  let fpRig = null;
  let playerCtrl = null;
  let nearStation = null;
  let nearTreasure = null;
  let nearBale = null;
  let heldBale = null;          // { baleId, wheatValue, isHeavy }
  let isChargingThrow = false;
  let throwChargeTime = 0;
  let throwSeqCounter = 0;
  let throwTargetHint = '';
  const _throwAimDir = new THREE.Vector3();
  const _throwOrigin = new THREE.Vector3();
  let _prevPlayerX = 0, _prevPlayerY = 0, _prevPlayerZ = 0;
  const _playerVel = { x: 0, y: 0, z: 0 };
  let nearTrailer = null;
  let lastPitchKick = 0;
  let loafSteamTimer = 0;

  let swingCooldownTimer = 0;
  let pendingSwingCut = null;
  let hitStopTimer = 0;
  let steamTimer = 0;
  let goldenSparkleTimer = 0;
  let dustTimer = 0;
  let trackTimer = 0;
  let exhaustTimer = 0;
  let autoSaveTimer = 0;
  let achCheckTimer = 0;
  const vehicleBaleAccum = { mini_tractor: 0, combine_harvester: 0 };
  let elapsed = 0;
  let lastFrameMs = performance.now();
  let fpsSmooth = 60;
  let lowFpsAccum = 0;
  let lastAppliedFov = settings.fov;
  let lastRollKick = 0;

  let comboCount = 0;
  let comboTimer = 0;

  const goldenSector = {
    active: false,
    x: 0,
    z: 0,
    radius: 14,
    timeLeft: 0,
    cooldown: 22
  };

  // v2.3.0: инпут-буфер, счётчики перков инструментов, цикл дня и ночи (1 мин = 1 ч) и плавный возврат ПК
  let mowBufferTimer = 0;
  let footstepTimer = 0;
  let prevGameHour = 10.5;
  let steelSwingCount = 0;
  let tractorBaleCount = 0;
  let cultivatorTickTimer = 0;
  let lastMoveMoving = false;
  let gameHour = 9.5; // 09:30 ясное утро
  let rainSystem = null;
  let fireworksSystem = null;
  const finaleCin = { active: false, timer: 0, duration: 8.5 };
  const weatherState = {
    rainActive: false,
    rainIntensity: 0,
    timer: 165, // ~2.75 мин до первого дождика
    lightTick: 0,
    lastAppliedIntensity: -1
  };
  let dayCycleTick = 0;
  let resumeOverlayActive = false;

  function triggerFinaleCelebration() {
    if (finaleCin.active) return;
    cancelBaleCharge();
    store.markFinaleCelebrated();
    persistFullSave();
    finaleCin.active = true;
    finaleCin.timer = 0;
    resumeOverlayActive = false;
    ui.setResumeOverlayVisible(false);
    ui.setScreen('finale_cinematic');
    farmWorld.setFinaleState(true, store.state.season || 1, true);
    fireworksSystem?.startCelebration({ x: 0, y: 0, z: -22 }, 11.5);
    playerCtrl?.setEnabled(false);
    if (document.pointerLockElement) { try { document.exitPointerLock?.(); } catch (_) {} }
    sound.play('level_up');
    ui.showToast('Золотой триумф! Кубок установлен во дворе', 'gold');
  }

  function formatGameClock(h) {
    const norm = ((h % 24) + 24) % 24;
    const hh = Math.floor(norm);
    const mm = Math.floor((norm - hh) * 60);
    return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
  }

  function triggerHaptic(pattern = 14) {
    if (!settings.haptics || !isTouchDevice) return;
    try { navigator.vibrate?.(pattern); } catch (_) {}
  }

  function setCruiseState(flag, notify = true) {
    const next = Boolean(flag) && store.state.equippedToolId === 'combine_harvester';
    if (playerCtrl) playerCtrl.cruiseControl = next;
    if (notify) {
      sound.play(next ? 'ui_success' : 'ui_cancel');
      ui.showToast(next ? 'Круиз-контроль комбайна ВКЛ' : 'Круиз-контроль комбайна ВЫКЛ', next ? 'gold' : '', 'cruise');
    }
  }

  function syncWorldProgressionVisuals() {
    if (!farmWorld) return;
    const paintId = store.state.cosmetics?.vehiclePaint || 'classic_red';
    const outfitId = store.state.cosmetics?.farmerOutfit || 'classic';
    farmWorld.setBuildingTiers(
      getBakeryVisualTier(store.state.upgrades),
      getShopVisualTier(store.state.ownedTools, store.state.upgrades)
    );
    farmWorld.setActiveRecipe(store.state.activeRecipeId || 'country_loaf');
    farmWorld.setVehiclePaint(paintId);
    farmWorld.setFenceStyle(store.state.cosmetics?.fenceStyle || 'classic_ranch');
    farmWorld.setFoundArtifacts(store.state.foundArtifacts || []);
    farmWorld.setHubDecor(store.state.cosmetics?.ownedDecor || []);
    farmWorld.setHubClockColor(store.state.cosmetics?.hubClockColor || 'red');
    farmWorld.setMailboxHasUnread(store.getUnreadMailboxCount() > 0);
    farmWorld.setObservatoryTier(store.getObservatoryTier().tier);
    farmWorld.setBarnState(store.state.barn?.stage || 0, store.state.barn?.modules || []);
  farmWorld.syncShootingGalleryTrophy(store.state.shootingGallery?.bestTier);
    farmWorld.setWindmillStage(store.state.windmillStage ?? 0);
    farmWorld.syncApiaryState(store.state.apiary, performance.now() * 0.001);
    const finaleUnlocked = (store.state.finaleCelebratedSeason || 0) >= 1 || store.isFinaleReady();
    farmWorld.setFinaleState(finaleUnlocked, store.state.season || 1, finaleCin.active);
    farmWorld.setTractorAttachment(store.state.activeAttachmentId || 'none');
    fpRig?.setVehiclePaint(paintId);
    fpRig?.setFarmerOutfit(outfitId);
    remotePlayers?.setVehiclePaint(paintId);
    farmWorld.setParkedVehiclePose('mini_tractor', store.getParkedVehicleTransform('mini_tractor'));
    farmWorld.setParkedVehiclePose('combine_harvester', store.getParkedVehicleTransform('combine_harvester'));
    farmWorld.setParkedVehicles({
      ownsTractor: store.state.ownedTools.includes('mini_tractor'),
      ownsCombine: store.state.ownedTools.includes('combine_harvester'),
      equippedToolId: store.state.equippedToolId,
      vehicleLocks: coopSession?.connected ? coopSession.vehicleLocks : null
    });
  }

  function exitVehicle(force = false) {
    if ((!force && screenState !== 'playing') || !playerCtrl) return;
    const curTool = getToolById(store.state.equippedToolId);
    if (!curTool.isVehicle) return;

    const px = playerCtrl.position.x;
    const pz = playerCtrl.position.z;
    const pyaw = playerCtrl.yaw;

    store.setParkedVehicleTransform(curTool.id, { x: px, z: pz, yaw: pyaw });
    const handToolId = store.getBestHandToolId();
    if (playerCtrl) playerCtrl.cruiseControl = false;
    store.state.equippedToolId = handToolId;
    fpRig?.equip(handToolId);
    syncWorldProgressionVisuals();

    // Высаживаем игрока сбоку от припаркованной техники
    const stepAside = curTool.id === 'combine_harvester' ? 3.4 : 2.6;
    const rightX = Math.cos(pyaw);
    const rightZ = -Math.sin(pyaw);
    playerCtrl.position.x = px + rightX * stepAside;
    playerCtrl.position.z = pz + rightZ * stepAside;
    playerCtrl.velX = 0;
    playerCtrl.velZ = 0;
    farmWorld?.resolvePlayerCollision(playerCtrl.position, 0.72);

    if (coopSession?.connected) {
      coopSession.requestVehicleLock(curTool.id, false, { x: px, z: pz, yaw: pyaw });
    }
    persistFullSave();
    sound.play('ui_wood_click');
    ui.showToast('Вы вышли из техники — она осталась на этом месте', 'gold', 'veh_exit');
  }

  function refreshCoopBanner() {
    const peersArr = coopSession ? Array.from(coopSession.peers.values()) : [];
    ui.updateCoopUI({
      connected: Boolean(coopSession?.connected),
      isHost: Boolean(coopSession?.isHost),
      roomCode: coopSession?.roomCode || '',
      statusText: coopStatusText,
      peers: peersArr
    });
  }

  function buildSharedWorldSnapshot(includeFieldBitmask = false) {
    const sharedVehicles = store.state.ownedTools.filter((t) => t === 'mini_tractor' || t === 'combine_harvester');
    const activeBales = [];
    if (farmWorld?.combineBales) {
      for (const b of farmWorld.combineBales) {
        if (!b.active) continue;
        activeBales.push({
          bid: b.baleId,
          x: Number(b.x.toFixed(2)),
          z: Number(b.z.toFixed(2)),
          val: b.wheatValue || WHEAT_PER_TRACTOR_BALE,
          h: b.isHeavy ? 1 : 0
        });
      }
    }
    const snap = {
      season: store.state.season,
      radio: { on: sound.getRadioState().isOn ? 1 : 0, idx: sound.getRadioState().trackIndex },
      barn: store.state.barn || { stage: 0, modules: [] },
      windmillStage: typeof store.state.windmillStage === 'number' ? store.state.windmillStage : 0,
      apiary: store.state.apiary
        ? {
            hiveCount: store.state.apiary.hiveCount || 0,
            hives: (store.state.apiary.hives || []).map((h) => ({
              progress: Number((Number(h?.progress) || 0).toFixed(1)),
              ready: Boolean(h?.ready)
            }))
          }
        : { hiveCount: 0, hives: [] },
      honeyInventory: store.state.honeyInventory || 0,
      recipeDemand: store.state.recipeDemand || { country_loaf: 1, sweet_karavay: 1, honey_pie: 1, fish_pie: 1 },
      ownedAttachments: store.state.ownedAttachments || ['none'],
      activeAttachmentId: store.state.activeAttachmentId || 'none',
      sandcastleIntact: farmWorld?.sandcastle ? Boolean(farmWorld.sandcastle.intact) : true,
      sharedVehicles,
      parkedVehicles: store.state.parkedVehicles,
      vehicleLocks: coopSession ? { ...coopSession.vehicleLocks } : { mini_tractor: null, combine_harvester: null },
      baleTrailerLvl: store.state.upgrades.baleTrailer || 0,
      trailerBales: store.state.trailerBales,
      bakeryUpgrades: {
        bakeSpeed: store.state.upgrades.bakeSpeed || 0,
        breadValue: store.state.upgrades.breadValue || 0,
        ovenBatch: store.state.upgrades.ovenBatch || 0
      },
      bakeryHopperWheat: Math.round(store.state.bakeryHopperWheat),
      bakeryBakeProgress: Number(store.state.bakeryBakeProgress.toFixed(2)),
      bakeryReadyLoaves: store.state.bakeryReadyLoaves,
      bakeryReadyByRecipe: store.state.bakeryReadyByRecipe || { country_loaf: store.state.bakeryReadyLoaves || 0, sweet_karavay: 0, honey_pie: 0, fish_pie: 0 },
      fishInventory: store.state.fishInventory || 0,
      foundArtifacts: store.state.foundArtifacts || [],
      activeRecipeId: store.state.activeRecipeId || 'country_loaf',
      unlockedRecipes: store.state.unlockedRecipes || ['country_loaf', 'fish_pie'],
      vehiclePaint: store.state.cosmetics?.vehiclePaint || 'classic_red',
      ownedDecor: store.state.cosmetics?.ownedDecor || [],
      fenceStyle: store.state.cosmetics?.fenceStyle || 'classic_ranch',
      fieldTargetCount: wheatField ? wheatField.targetCount : 0,
      market: {
        label: store.market.label,
        multiplier: store.market.multiplier,
        timeLeft: Math.round(store.market.timeLeft)
      },
      goldenSector: {
        active: goldenSector.active,
        x: Math.round(goldenSector.x),
        z: Math.round(goldenSector.z),
        radius: goldenSector.radius,
        timeLeft: Math.round(goldenSector.timeLeft)
      },
      timeOfDay: settings.timeOfDay,
      gameHour: Number(gameHour.toFixed(3)),
      rainActive: Boolean(weatherState.rainActive)
    };
    if (includeFieldBitmask) {
      snap.activeBales = activeBales;
      snap.collectedTreasures = farmWorld?.getCollectedTreasureIndices?.() || [];
      if (wheatField) {
        const bm = wheatField.exportBitmask();
        snap.bitmask = bm.bitmask;
        snap.fieldCount = bm.count;
        snap.fieldTargetCount = bm.targetCount || wheatField.targetCount;
      }
    }
    return snap;
  }

  function applySharedWorldDelta(d, isFullSnap = false) {
    if (!d) return;
    if (typeof d.season === 'number') store.state.season = d.season;
    if (d.radio && typeof d.radio.idx === 'number') {
      const curR = sound.getRadioState();
      const wantOn = Boolean(d.radio.on);
      if (curR.trackIndex !== d.radio.idx || curR.isOn !== wantOn) {
        sound.setRadioTrack(d.radio.idx, wantOn);
        sound.setRadioPower(wantOn);
      }
    }
    if (d.barn && typeof d.barn === 'object') {
      store.state.barn = {
        stage: Math.max(0, Math.min(4, Math.floor(Number(d.barn.stage) || 0))),
        modules: Array.isArray(d.barn.modules) ? [...d.barn.modules] : []
      };
    }
    if (typeof d.windmillStage === 'number') {
      store.state.windmillStage = Math.max(0, Math.min(2, Math.floor(d.windmillStage)));
    }
    if (d.apiary && typeof d.apiary === 'object') {
      store.state.apiary = {
        ...(store.state.apiary || { totalHarvested: 0, totalFailed: 0 }),
        hiveCount: Math.max(0, Math.min(4, Math.floor(Number(d.apiary.hiveCount) || 0))),
        hives: Array.isArray(d.apiary.hives)
          ? d.apiary.hives.map((h) => ({ progress: Number(h?.progress) || 0, ready: Boolean(h?.ready) }))
          : []
      };
    }
    if (typeof d.honeyInventory === 'number') {
      store.state.honeyInventory = Math.max(0, Math.floor(d.honeyInventory));
    }
    if (d.recipeDemand && typeof d.recipeDemand === 'object') {
      store.state.recipeDemand = { ...(store.state.recipeDemand || {}), ...d.recipeDemand };
    }
    if (Array.isArray(d.ownedAttachments)) {
      store.state.ownedAttachments = Array.from(new Set(['none', ...d.ownedAttachments]));
    }
    if (typeof d.activeAttachmentId === 'string') {
      store.state.activeAttachmentId = d.activeAttachmentId;
    }
    if (typeof d.sandcastleIntact === 'boolean' && farmWorld?.sandcastle) {
      if (d.sandcastleIntact && !farmWorld.sandcastle.intact) farmWorld.rebuildSandcastle(null);
      else if (!d.sandcastleIntact && farmWorld.sandcastle.intact) farmWorld.smashSandcastle(null);
    }

    if (Array.isArray(d.sharedVehicles)) {
      for (const vid of d.sharedVehicles) {
        if (!store.state.ownedTools.includes(vid)) store.state.ownedTools.push(vid);
      }
    }
    if (d.parkedVehicles) {
      for (const vid of ['mini_tractor', 'combine_harvester']) {
        if (d.parkedVehicles[vid]) store.setParkedVehicleTransform(vid, d.parkedVehicles[vid]);
      }
    }
    if (typeof d.baleTrailerLvl === 'number') {
      store.state.upgrades.baleTrailer = Math.max(store.state.upgrades.baleTrailer || 0, d.baleTrailerLvl);
    }
    if (d.trailerBales) {
      store.state.trailerBales = {
        mini_tractor: Array.isArray(d.trailerBales.mini_tractor) ? [...d.trailerBales.mini_tractor] : [],
        combine_harvester: Array.isArray(d.trailerBales.combine_harvester) ? [...d.trailerBales.combine_harvester] : []
      };
    }
    if (d.bakeryUpgrades) {
      for (const k of ['bakeSpeed', 'breadValue', 'ovenBatch']) {
        if (typeof d.bakeryUpgrades[k] === 'number') {
          store.state.upgrades[k] = Math.max(store.state.upgrades[k] || 0, d.bakeryUpgrades[k]);
        }
      }
    }
    if (typeof d.activeRecipeId === 'string') store.state.activeRecipeId = d.activeRecipeId;
    if (Array.isArray(d.unlockedRecipes)) {
      store.state.unlockedRecipes = Array.from(new Set(['country_loaf', ...d.unlockedRecipes]));
    }
    if (typeof d.vehiclePaint === 'string' && store.state.cosmetics) {
      store.state.cosmetics.vehiclePaint = d.vehiclePaint;
      if (!store.state.cosmetics.ownedPaints.includes(d.vehiclePaint)) {
        store.state.cosmetics.ownedPaints.push(d.vehiclePaint);
      }
    }
    if (Array.isArray(d.ownedDecor) && store.state.cosmetics) {
      store.state.cosmetics.ownedDecor = Array.from(new Set([...store.state.cosmetics.ownedDecor, ...d.ownedDecor]));
    }
    if (typeof d.fenceStyle === 'string' && store.state.cosmetics) {
      store.state.cosmetics.fenceStyle = d.fenceStyle;
      if (Array.isArray(store.state.cosmetics.ownedFences) && !store.state.cosmetics.ownedFences.includes(d.fenceStyle)) {
        store.state.cosmetics.ownedFences.push(d.fenceStyle);
      }
      farmWorld?.setFenceStyle?.(d.fenceStyle);
    }
    if (typeof d.bakeryHopperWheat === 'number') store.state.bakeryHopperWheat = d.bakeryHopperWheat;
    if (typeof d.bakeryBakeProgress === 'number') store.state.bakeryBakeProgress = d.bakeryBakeProgress;
    if (typeof d.fishInventory === 'number') {
      store.state.fishInventory = Math.max(0, Math.floor(d.fishInventory));
    }
    if (Array.isArray(d.foundArtifacts)) {
      store.state.foundArtifacts = Array.from(new Set([...(store.state.foundArtifacts || []), ...d.foundArtifacts]));
    }
    if (d.bakeryReadyByRecipe && typeof d.bakeryReadyByRecipe === 'object') {
      store.state.bakeryReadyByRecipe = { ...d.bakeryReadyByRecipe };
    }
    if (typeof d.bakeryReadyLoaves === 'number') {
      const prevLoaves = store.state.bakeryReadyLoaves;
      store.state.bakeryReadyLoaves = d.bakeryReadyLoaves;
      if (!isFullSnap && d.bakeryReadyLoaves > prevLoaves) {
        farmWorld?.triggerBakedLoafFlights(d.bakeryReadyLoaves - prevLoaves, d.bakeryReadyLoaves, particles);
      }
    }
    if (d.market) {
      store.market.label = d.market.label || store.market.label;
      store.market.multiplier = typeof d.market.multiplier === 'number' ? d.market.multiplier : store.market.multiplier;
      store.market.timeLeft = typeof d.market.timeLeft === 'number' ? d.market.timeLeft : store.market.timeLeft;
    }
    if (d.goldenSector) {
      goldenSector.active = Boolean(d.goldenSector.active);
      goldenSector.x = d.goldenSector.x || 0;
      goldenSector.z = d.goldenSector.z || 0;
      goldenSector.radius = d.goldenSector.radius || 14;
      goldenSector.timeLeft = d.goldenSector.timeLeft || 0;
    }
    if (typeof d.gameHour === 'number' && Number.isFinite(d.gameHour)) {
      gameHour = ((d.gameHour % 24) + 24) % 24;
    }
    if (typeof d.rainActive === 'boolean' && settings.weatherMode === 'auto') {
      weatherState.rainActive = d.rainActive;
    }
    if (d.timeOfDay && d.timeOfDay !== settings.timeOfDay) {
      settings.timeOfDay = d.timeOfDay;
      applyLiveGraphicsSettings(settings, false);
    }
    if (isFullSnap) {
      // Перезаписываем общий список техники и апгрейдов пекарни строго по хосту (для гостя)
      const personalTools = store.state.ownedTools.filter((id) => id !== 'mini_tractor' && id !== 'combine_harvester');
      const hostVehicles = Array.isArray(d.sharedVehicles) ? d.sharedVehicles : [];
      store.state.ownedTools = Array.from(new Set([...personalTools, ...hostVehicles]));
      if (typeof d.baleTrailerLvl === 'number') store.state.upgrades.baleTrailer = d.baleTrailerLvl;
      if (d.bakeryUpgrades) {
        for (const k of ['bakeSpeed', 'breadValue', 'ovenBatch']) {
          if (typeof d.bakeryUpgrades[k] === 'number') store.state.upgrades[k] = d.bakeryUpgrades[k];
        }
      }
      const curTool = getToolById(store.state.equippedToolId);
      if (curTool.isVehicle && (!store.state.ownedTools.includes(curTool.id) || coopSession?.isVehicleLockedByOther(curTool.id))) {
        const handId = store.getBestHandToolId();
        store.state.equippedToolId = handId;
        fpRig?.equip(handId);
      }
      if (farmWorld) {
        if (Array.isArray(d.collectedTreasures)) {
          farmWorld.applyCollectedTreasureIndices?.(d.collectedTreasures);
        }
        farmWorld.clearAllFieldBales();
        if (Array.isArray(d.activeBales)) {
          for (const b of d.activeBales) {
            farmWorld.spawnFieldBale(b.x, b.z, 0, 0, {
              baleId: b.bid,
              wheatValue: b.val,
              isHeavy: Boolean(b.h)
            });
          }
        }
      }
    }
    syncWorldProgressionVisuals();
  }

  function disconnectCoop(silent = false) {
    coopGalleryScores.clear();
    if (fishing.isActive()) exitFishing();
    if (drumKitActive) exitDrumKit();
    if (galleryActive) exitShootingGallery(false);
    if (drumKitActive) exitDrumKit();
    if (coopSession?.connected) {
      coopSession.sendBye();
    }
    if (coopTransport) {
      coopTransport.disconnect();
      coopTransport = null;
    }
    const wasGuest = Boolean(coopSession && !coopSession.isHost);
    coopSession = null;
    remoteMailboxOpenPeers.clear();
    syncMailboxDoorState();
    pendingHostFieldCount = 0;
    pendingHostFieldTargetCount = 0;
    remotePlayers?.clearAll();
    if (wasGuest && soloFarmBackup) {
      const backup = soloFarmBackup;
      soloFarmBackup = null;
      store.restoreSoloFarmBackup(backup);
      farmWorld?.clearAllFieldBales();
      const desiredCount = WHEAT_DENSITY_COUNTS[settings.wheatDensity] || 11000;
      if (wheatField && wheatField.targetCount !== desiredCount) {
        wheatField.rebuild(desiredCount);
      }
      if (wheatField) {
        if (backup.fieldBitmask && backup.fieldCount === wheatField.count) {
          wheatField.applyBitmask(backup.fieldBitmask, backup.fieldCount);
        } else {
          wheatField.replantAll();
        }
      }
      fpRig?.equip(store.state.equippedToolId);
      store.saveToBrowser();
    }
    coopStatusText = 'Не подключено';
    syncWorldProgressionVisuals();
    refreshCoopBanner();
    if (!silent) ui.showToast('Вы отключились от совместной игры');
  }

  function startCoopConnection({ isHost, url, anonKey, playerName, roomCode }) {
    const cleanUrl = String(url || '').trim();
    const cleanKey = String(anonKey || '').trim();
    const cleanName = String(playerName || '').trim() || coopConfig.playerName || 'Фермер';
    const cleanCode = String(roomCode || (isHost ? generateRoomCode(4) : '')).toUpperCase().replace(/[^A-Z0-9]/g, '');

    if (!cleanUrl || !cleanKey) {
      coopStatusText = 'Укажи Supabase URL и Anon Key';
      refreshCoopBanner();
      ui.showToast('Укажи Supabase Project URL и Anon Key', 'warn');
      return;
    }
    if (!cleanCode) {
      coopStatusText = 'Введи код комнаты друга';
      refreshCoopBanner();
      ui.showToast('Введи 4-значный код комнаты', 'warn');
      return;
    }

    coopConfig = { url: cleanUrl, anonKey: cleanKey, playerName: cleanName };
    saveCoopConfig(coopConfig);
    disconnectCoop(true);

    const session = new CoopSession({
      playerName: cleanName,
      isHost,
      roomCode: cleanCode,
      handlers: {
        onPeerJoined: (peer) => {
          remotePlayers?.upsertPeer(peer);
          refreshCoopBanner();
          ui.showToast(`${peer.name} присоединился к ферме!`, 'gold');
          const sg = store.state.shootingGallery;
          if (sg && (sg.bestScore || 0) > 0) {
            session.sendGalleryScore({
              score: 0,
              bestScore: sg.bestScore,
              tierId: sg.bestTier || '',
              name: cleanName
            });
          }
          if (screenState === 'mailbox') {
            session.sendMailboxState(true);
          }
          if (isHost) {
            const ampSt = sound.getAmpState();
            const ampTracks = sound.getAmpTracks();
            const curTr = ampTracks[ampSt.trackIndex];
            if (ampSt.isPlaying && curTr && !curTr.isCustom) {
              session.sendAmpState({ isPlaying: true, trackIndex: ampSt.trackIndex });
            }
          }
        },
        onPeerPose: (peer) => {
          remotePlayers?.upsertPeer(peer);
        },
        onPeerSwing: (pid, _toolId, dur) => {
          remotePlayers?.triggerSwing(pid, dur);
        },
        onPeerLeft: (pid, name) => {
          remotePlayers?.removePeer(pid);
          if (remoteMailboxOpenPeers.delete(pid)) syncMailboxDoorState();
          syncWorldProgressionVisuals();
          refreshCoopBanner();
          ui.showToast(`${name} покинул ферму`);
        },
        onBuildFullSnapshot: () => buildSharedWorldSnapshot(true),
        onApplyFullSnapshot: (data, fieldCount, fieldTargetCount) => {
          if (!soloFarmBackup) {
            if (wheatField) {
              const bm = wheatField.exportBitmask();
              store.setFieldSnapshot(bm.bitmask, bm.count);
            }
            soloFarmBackup = store.captureSoloFarmBackup();
          }
          pendingHostFieldCount = fieldCount || 0;
          const resolvedTarget = Number(fieldTargetCount) || Number(data?.fieldTargetCount) || 0;
          pendingHostFieldTargetCount = resolvedTarget;
          if (wheatField && resolvedTarget > 0 && wheatField.targetCount !== resolvedTarget) {
            wheatField.rebuild(resolvedTarget);
          } else if (wheatField && !resolvedTarget && fieldCount > 0 && wheatField.count !== fieldCount) {
            wheatField.rebuild(fieldCount);
          }
          applySharedWorldDelta(data, true);
          ui.showToast('Ферма хоста синхронизирована (твоё одиночное сохранение защищено)', 'gold');
        },
        onApplyFieldBitmask: (bitmask) => {
          if (wheatField && bitmask) {
            if (pendingHostFieldTargetCount > 0 && wheatField.targetCount !== pendingHostFieldTargetCount) {
              wheatField.rebuild(pendingHostFieldTargetCount);
            }
            const expectedCount = pendingHostFieldCount || wheatField.count;
            wheatField.applyBitmask(bitmask, expectedCount);
          }
        },
        onApplyWorldDelta: (d) => applySharedWorldDelta(d, false),
        onRemoteFieldCut: (indices, _fromPid, meta) => {
          if (!wheatField) return [];
          const res = wheatField.applyRemoteCutIndices(indices, meta);
          if (res.applied.length > 0) {
            wheatField.triggerCutWave(res.sampleX, res.sampleZ, 0.95);
            particles?.spawnWheatBurst(res.sampleX, res.sampleZ, Math.min(18, 4 + res.applied.length * 2));
            if (playerCtrl) sound.playAt('harvest_snip', res.sampleX, res.sampleZ, playerCtrl.position.x, playerCtrl.position.z, { volume: 0.7, listenerYaw: playerCtrl.yaw });
          }
          return res.applied;
        },
        onVehicleLock: ({ vid, ownerId, pose }) => {
          if (pose) store.setParkedVehicleTransform(vid, pose);
          if (ownerId && ownerId !== session.playerId && store.state.equippedToolId === vid) {
            const handId = store.getBestHandToolId();
            store.state.equippedToolId = handId;
            fpRig?.equip(handId);
            ui.showToast('Друг уже занял эту технику', 'warn');
          }
          syncWorldProgressionVisuals();
        },
        onRemoteBaleSpawn: (msg) => {
          farmWorld?.spawnFieldBale(msg.x, msg.z, msg.bx || 0, msg.bz || 0, {
            baleId: msg.bid,
            wheatValue: msg.val || WHEAT_PER_TRACTOR_BALE,
            isHeavy: Boolean(msg.h)
          });
          if (playerCtrl) sound.playAt('bale_pack', msg.x, msg.z, playerCtrl.position.x, playerCtrl.position.z, { volume: 0.75, listenerYaw: playerCtrl.yaw });
        },
        onRemoteBalePick: (baleId, byPid) => {
          if (byPid !== session.playerId) {
            const pos = farmWorld?.pickupBaleById(baleId);
            if (pos) particles?.spawnStarBurst(pos.x, pos.y + 0.3, pos.z, 8);
          }
        },
        onRemoteBaleHold: (msg) => {
          if (!msg || msg.by === session.playerId) return;
          if (msg.hold) {
            farmWorld?.hideBaleById(msg.bid);
            remotePlayers?.setHeldBale(msg.by, { visible: true, isHeavy: Boolean(msg.h) });
          } else {
            remotePlayers?.setHeldBale(msg.by, { visible: false });
          }
        },
        onRemoteBaleThrow: (msg) => {
          if (!msg || msg.from === session.playerId) return;
          remotePlayers?.setHeldBale(msg.from, { visible: false });
          farmWorld?.launchThrownBale({
            baleId: msg.bid,
            x: msg.x,
            y: msg.y,
            z: msg.z,
            vx: msg.vx,
            vy: msg.vy,
            vz: msg.vz,
            wx: msg.wx || 0,
            wy: msg.wy || 0,
            wz: msg.wz || 0,
            wheatValue: msg.val || WHEAT_PER_TRACTOR_BALE,
            isHeavy: Boolean(msg.h),
            throwerId: msg.from,
            seq: msg.seq || 1
          });
          if (playerCtrl) {
            sound.playAt('mow_swing', msg.x, msg.z, playerCtrl.position.x, playerCtrl.position.z, { volume: 0.72, pitch: 0.85, listenerYaw: playerCtrl.yaw });
          }
        },
        onRemoteBaleCatch: (msg) => {
          if (!msg || msg.by === session.playerId) return;
          farmWorld?.hideBaleById(msg.bid);
          remotePlayers?.setHeldBale(msg.by, { visible: true, isHeavy: Boolean(msg.h) });
          const peer = remotePlayers?.getPeerTargets?.().find((pt) => pt.pid === msg.by);
          if (peer) {
            particles?.spawnStarBurst(peer.x, (peer.y || 0) + 1.2, peer.z, 10);
            if (playerCtrl) {
              sound.playAt('bale_pack', peer.x, peer.z, playerCtrl.position.x, playerCtrl.position.z, { volume: 0.78, pitch: 1.12, listenerYaw: playerCtrl.yaw });
            }
          }
        },
        onRemoteRadioState: ({ isOn, trackIndex }) => {
          sound.setRadioTrack(trackIndex, isOn);
          sound.setRadioPower(isOn);
          if (screenState === 'radio') {
            ui.renderRadioModal(sound.getRadioState(), sound.getRadioTracks());
          }
        },
        onRemoteMailboxState: ({ isOpen, from }) => {
          if (!from) return;
          if (isOpen) remoteMailboxOpenPeers.add(from);
          else remoteMailboxOpenPeers.delete(from);
          syncMailboxDoorState();
        },
        onRemoteAmpState: ({ isPlaying, trackIndex }) => {
          const tracks = sound.getAmpTracks();
          const builtinCount = tracks.filter((t) => !t.isCustom).length;
          if (builtinCount > 0) {
            const safeIdx = Math.max(0, Math.min(builtinCount - 1, Math.floor(Number(trackIndex) || 0)));
            if (isPlaying) {
              sound.selectAmpTrack(safeIdx, true);
            } else {
              sound.selectAmpTrack(safeIdx, false);
              sound.pauseAmp();
            }
            if (screenState === 'amp') {
              ui.renderAmpModal(sound.getAmpState(), sound.getAmpTracks());
            }
            if (drumKitActive) {
              const hasAmp = Boolean(store.state.barn?.modules?.includes('guitar_amp_set'));
              ui.syncDrumKitAmpState(hasAmp, sound.getAmpState(), sound.getAmpTracks());
            }
          }
        },
        onRemoteDrumHit: ({ piece }) => {
          if (!piece) return;
          farmWorld?.triggerDrumHit(piece);
          sound.preloadDrumKit();
          if (playerCtrl) {
            const dkPos = HUB_STATIONS.barnDrumKit.pos;
            sound.playDrumAt(piece, dkPos.x, dkPos.z, playerCtrl.position.x, playerCtrl.position.z, playerCtrl.yaw);
          }
        },
        onRemoteGalleryScore: ({ score = 0, bestScore = 0, tierId = '', name = 'Фермер', from = '' }) => {
          if (!from) return;
          const prev = coopGalleryScores.get(from);
          const mergedBest = Math.max(prev?.bestScore || 0, bestScore, score);
          const tierRank = { '': 0, bronze: 1, silver: 2, gold: 3 };
          const bestTier = (tierRank[tierId] || 0) >= (tierRank[prev?.tierId] || 0) ? tierId : (prev?.tierId || '');
          coopGalleryScores.set(from, { pid: from, name: name || prev?.name || 'Фермер', bestScore: mergedBest, tierId: bestTier });
          if (score > 0) {
            ui.showToast(`${name} набрал ${score} очков в тире!`, 'gold');
          }
          if (screenState === 'shooting_gallery') {
            ui.renderGalleryModal(store.state, null, getCoopGalleryLeaderboard());
          }
        },
        onRemoteTrailerAdd: (vid, vals) => {
          if (!Array.isArray(vals)) return;
          const cap = store.getTrailerCapacity();
          if (cap <= 0) return;
          const arr = store.getTrailerBales(vid);
          for (const v of vals) {
            if (arr.length < cap) arr.push(v);
          }
        },
        onRemoteBakeryDeposit: (wheatAmt, _balesCount, unloadVid) => {
          if (unloadVid) {
            store.unloadTrailerToBakery(unloadVid);
          } else if (wheatAmt > 0) {
            store.state.bakeryHopperWheat += wheatAmt;
          }
          farmWorld?.getBakeryHopperWorldPosition(_hopperPos);
          particles?.spawnStarBurst(_hopperPos.x, _hopperPos.y + 0.3, _hopperPos.z, 8);
        },
        onRemoteBakerySellRequest: () => store.sellReadyBread({ creditCoins: false }),
        onSellGrant: (msg) => {
          if (msg.coins > 0) {
            store.state.bakeryReadyLoaves = 0;
            store.state.bakeryReadyByRecipe = { country_loaf: 0, sweet_karavay: 0, honey_pie: 0, fish_pie: 0 };
            store.state.coins += msg.coins;
            store.state.stats.totalCoinsEarned += msg.coins;
            store.state.stats.totalLoavesSold += msg.loaves || 0;
            farmWorld?.getBakeryCounterWorldPosition(_counterPos);
            _playerHandPos.set(playerCtrl.position.x, playerCtrl.position.y - 0.35, playerCtrl.position.z);
            particles?.spawnArcTransfer('coin', _counterPos, _playerHandPos, Math.min(12, Math.max(4, (msg.loaves || 1) * 2)));
            sound.play('ui_sell');
            sound.play('coin_pouch', { volume: 0.8 });
            ui.spawnFloatingNumber(`+${msg.coins}`, true);
            handleOrderCompletion(store.recordOrderProgress('sell_bread', msg.loaves || 0));
            ui.showToast(`Продано ${msg.loaves} хлеба (+${msg.coins} монет)`, 'gold');
            persistFullSave();
          }
        },
        onSharedUnlock: (kind, id, lvl) => {
          if (kind === 'vehicle' && !store.state.ownedTools.includes(id)) {
            store.state.ownedTools.push(id);
            syncWorldProgressionVisuals();
            ui.showToast(`Друг купил общую технику: ${getToolById(id).name}`, 'gold');
          } else if (kind === 'trailer') {
            store.state.upgrades.baleTrailer = Math.max(store.state.upgrades.baleTrailer || 0, lvl || 1);
            syncWorldProgressionVisuals();
            ui.showToast('Друг улучшил общий прицеп для тюков!', 'gold');
          } else if (kind === 'bakery_upg' && ['bakeSpeed', 'breadValue', 'ovenBatch'].includes(id)) {
            store.state.upgrades[id] = Math.max(store.state.upgrades[id] || 0, lvl || 1);
            syncWorldProgressionVisuals();
            ui.showToast('Друг улучшил общую Пекарню!', 'gold');
          } else if (kind === 'windmill') {
            store.state.windmillStage = Math.max(store.state.windmillStage || 0, lvl || 1);
            syncWorldProgressionVisuals();
            ui.showToast(`Друг продвинул стройку Ветряной мельницы (Этап ${store.state.windmillStage}/2)!`, 'gold');
          } else if (kind === 'apiary_hive') {
            if (!store.state.apiary) store.state.apiary = { hiveCount: 0, hives: [], totalHarvested: 0, totalFailed: 0 };
            while (store.state.apiary.hiveCount < (lvl || 1)) {
              store.state.apiary.hiveCount += 1;
              store.state.apiary.hives.push({ progress: 0, ready: false });
            }
            syncWorldProgressionVisuals();
            ui.showToast(`Друг поставил новый улей на Пасеке (${store.state.apiary.hiveCount}/4)!`, 'gold');
          } else if (kind === 'recipe' && id) {
            if (!store.state.unlockedRecipes.includes(id)) store.state.unlockedRecipes.push(id);
            store.state.activeRecipeId = id;
            syncWorldProgressionVisuals();
            ui.showToast(`Друг переключил печь: ${getRecipeById(id).name}`, 'gold');
          } else if (kind === 'fence' && id && store.state.cosmetics) {
            store.state.cosmetics.fenceStyle = id;
            farmWorld?.setFenceStyle?.(id);
            syncWorldProgressionVisuals();
            ui.showToast('Друг сменил стиль забора хаба!', 'gold');
          } else if (kind === 'artifact' && id) {
            if (!store.state.foundArtifacts.includes(id)) {
              store.state.foundArtifacts.push(id);
              syncWorldProgressionVisuals();
              ui.showToast('Друг нашёл артефакт для витрины!', 'gold');
            }
          } else if (kind === 'paint' && id && store.state.cosmetics) {
            if (!store.state.cosmetics.ownedPaints.includes(id)) store.state.cosmetics.ownedPaints.push(id);
            store.state.cosmetics.vehiclePaint = id;
            syncWorldProgressionVisuals();
            ui.showToast('Друг перекрасил общую технику!', 'gold');
          } else if (kind === 'decor' && id && store.state.cosmetics) {
            if (!store.state.cosmetics.ownedDecor.includes(id)) store.state.cosmetics.ownedDecor.push(id);
            syncWorldProgressionVisuals();
            ui.showToast('Друг украсил хаб фермы!', 'gold');
          } else if (kind === 'barn_stage') {
            if (!store.state.barn) store.state.barn = { stage: 0, modules: [] };
            store.state.barn.stage = Math.max(store.state.barn.stage || 0, Math.min(4, Math.floor(Number(lvl) || 1)));
            syncWorldProgressionVisuals();
            if (screenState === 'barn') ui.renderBarn(store.state);
            ui.showToast(`Друг построил этап Амбара (${store.state.barn.stage}/4)!`, 'gold');
          } else if (kind === 'barn_module' && id) {
            if (!store.state.barn) store.state.barn = { stage: 0, modules: [] };
            if (!Array.isArray(store.state.barn.modules)) store.state.barn.modules = [];
            if (!store.state.barn.modules.includes(id)) store.state.barn.modules.push(id);
            syncWorldProgressionVisuals();
            if (screenState === 'barn') ui.renderBarn(store.state);
            ui.showToast('Друг установил модуль в общем Амбаре!', 'gold');
          } else if (kind === 'attachment' && id) {
            if (!Array.isArray(store.state.ownedAttachments)) store.state.ownedAttachments = ['none'];
            if (!store.state.ownedAttachments.includes(id)) store.state.ownedAttachments.push(id);
            store.state.activeAttachmentId = id;
            syncWorldProgressionVisuals();
            ui.showToast('Друг установил навесной модуль на трактор!', 'gold');
          } else if (kind === 'fish_catch' && id) {
            const qty = Math.max(1, Math.floor(Number(lvl) || 1));
            store.addCaughtFish(id, 1.0, qty);
            ui.showToast(`Друг поймал рыбу (+${qty} в общий запас)!`, 'gold');
          }
        },
        onRemoteTreasureRequest: (idx) => {
          const reward = farmWorld?.collectTreasureByIndex(idx);
          return reward ? { ok: true, coins: reward.coins } : { ok: false };
        },
        onRemoteTreasurePick: (idx, byPid, coins) => {
          const reward = farmWorld?.collectTreasureByIndex(idx);
          if (byPid === session.playerId && coins > 0) {
            store.collectFieldTreasure(coins);
            if (reward) particles?.spawnStarBurst(reward.x, 0.9, reward.z, 18);
            ui.spawnFloatingNumber(`+${coins}`, true);
            ui.showToast(`Найден сундук в пшенице! +${coins} монет`, 'gold');
            persistFullSave();
          }
        },
        onRemoteSeasonResetRequest: () => {
          const pct = wheatField ? wheatField.getClearedPercent() : 0;
          const res = store.completeSeason(pct);
          if (res.ok) {
            wheatField?.replantAll();
            persistFullSave();
            ui.showToast(`Сезон ${res.newSeason}! Поле засеяно заново`, 'gold');
          }
          return res;
        },
        onRemoteSeasonReset: (newSeason) => {
          store.state.season = newSeason;
          wheatField?.replantAll();
          if (screenState === 'barn') ui.renderBarn(store.state);
          persistFullSave();
          ui.showToast(`Начался общий Сезон ${newSeason}!`, 'gold');
        },
        onNoHostFound: () => {
          ui.showToast('Хост комнаты не отвечает — проверь код или переподключись', 'warn');
          disconnectCoop(true);
        },
        onRemoteApiaryHarvestRequest: (hiveIdx, success) => {
          const res = store.resolveHiveHarvest(hiveIdx, success);
          syncWorldProgressionVisuals();
          persistFullSave();
          if (res.ok && res.harvested) {
            ui.showToast(`Друг собрал 1 банку мёда на пасеке (в запасе: ${res.totalHoney})`, 'gold');
            if (res.orderRes?.urgentCompleted) {
              sound.play('order_complete');
              ui.showToast(`Срочный заказ на мёд выполнен! +${res.orderRes.urgentReward} монет`, 'gold');
            }
          }
          return res;
        },
        onApiaryHarvestResult: (res) => {
          if (res.ok && res.harvested) {
            store.state.honeyInventory = res.totalHoney;
            sound.play('ui_success');
            triggerHaptic([16, 26, 20]);
            ui.spawnFloatingNumber('+1 мёд!', true);
            ui.showToast(`Собрана 1 банка мёда! (В запасе: ${res.totalHoney})`, 'gold');
          } else {
            sound.play('ui_failure');
            triggerHaptic([32, 24, 32]);
            ui.showToast('Пчёлы разволновались или улей уже собран! Ждём 90 сек.', 'warn');
          }
          syncWorldProgressionVisuals();
          persistFullSave();
        },
        onRemoteFishOrderConsume: (fishCount) => {
          store.state.fishInventory = Math.max(0, (store.state.fishInventory || 0) - fishCount);
          persistFullSave();
        },
        onRemoteFieldRegrow: (indices) => {
          wheatField?.applyRemoteRegrowIndices?.(indices);
        },
        onRemoteSandcastleState: (intact) => {
          if (!farmWorld?.sandcastle) return;
          if (intact) {
            if (farmWorld.rebuildSandcastle(particles)) sound.playLand('grass');
          } else {
            if (farmWorld.smashSandcastle(particles)) sound.playLand('dirt');
          }
        }
      }
    });

    const transport = new SupabaseRealtimeTransport({
      url: cleanUrl,
      anonKey: cleanKey,
      roomCode: cleanCode,
      playerId: session.playerId,
      onMessage: (msg) => session.handleMessage(msg),
      onStatus: (status, text) => {
        coopStatusText = text;
        if (status === 'connected') {
          session.markConnected();
          ui.showToast(isHost ? `Комната ${cleanCode} открыта!` : `Подключено к комнате ${cleanCode}`, 'gold');
        } else if (status === 'disconnected' || status === 'reconnecting') {
          session.markDisconnected();
        } else if (status === 'failed') {
          session.markDisconnected();
          ui.showToast('Связь с сервером потеряна — возврат в одиночный режим', 'warn');
          disconnectCoop(true);
          return;
        } else if (status === 'error') {
          session.markDisconnected();
          ui.showToast(text, 'warn');
        }
        refreshCoopBanner();
      }
    });

    session.setTransport((payload) => transport.send(payload));
    coopSession = session;
    coopTransport = transport;
    transport.connect();
    refreshCoopBanner();
  }

  function persistFullSave() {
    if (coopSession && !coopSession.isHost && soloFarmBackup) {
      store.saveToBrowser(store.buildIsolatedSoloSave(soloFarmBackup));
      return;
    }
    if (wheatField) {
      const snap = wheatField.exportBitmask();
      store.setFieldSnapshot(snap.bitmask, snap.count);
    }
    store.saveToBrowser();
  }

  function handleOrderCompletion(orderRes) {
    if (!orderRes) return;
    if (orderRes.completed && (orderRes.reward || 0) > 0) {
      sound.play('order_complete');
      ui.spawnFloatingNumber(`+${orderRes.reward}`, true);
      triggerHaptic([18, 28, 22]);
      ui.showToast(`Заказ выполнен! Награда +${orderRes.reward} монет`, 'gold');
      particles?.spawnStarBurst(playerCtrl.position.x, playerCtrl.position.y + 0.3, playerCtrl.position.z - 1.2, 18);
    }
    if (orderRes.urgentCompleted) {
      sound.play('order_complete');
      sound.play('coin_pouch', { volume: 0.85 });
      ui.spawnFloatingNumber(`+${orderRes.urgentReward}`, true);
      const streakTxt = orderRes.streak > 1 ? ` (серия ×${orderRes.streak})` : '';
      triggerHaptic([22, 32, 28]);
      ui.showToast(`Срочный заказ выполнен${streakTxt}! +${orderRes.urgentReward} монет`, 'gold');
      particles?.spawnStarBurst(playerCtrl.position.x, playerCtrl.position.y + 0.5, playerCtrl.position.z - 1.2, 24);
    }
    if (orderRes.contractCompleted && orderRes.contractMaterials) {
      const m = orderRes.contractMaterials;
      sound.play('order_complete');
      triggerHaptic([16, 24, 20]);
      ui.showToast(`Стройконтракт выполнен! +${m.timber || 0} брёвен, +${m.bricks || 0} кирп., +${m.blueprints || 0} черт.`, 'gold');
      particles?.spawnStarBurst(playerCtrl.position.x, playerCtrl.position.y + 0.4, playerCtrl.position.z - 1.2, 20);
      if (screenState === 'barn') ui.renderBarn(store.state);
    }
  }

  function runAchievementCheck() {
    if (!wheatField) return;
    const unlocked = store.checkAchievements(wheatField.getClearedPercent(), comboCount);
    if (unlocked.length > 0) {
      sound.play('level_up');
      for (const ach of unlocked) {
        ui.showToast(`Достижение: ${ach.title} (+${ach.reward} монет)`, 'gold');
        ui.spawnFloatingNumber(`+${ach.reward}`, true);
      }
      particles?.spawnStarBurst(playerCtrl.position.x, playerCtrl.position.y + 0.3, playerCtrl.position.z - 1.2, 16);
      persistFullSave();
    }
    checkMailboxArrivals();
  }

  const artifactViewer = new ArtifactViewer3D();
  const ui = new UIManager({
    getSettings: () => settings,
    onPlaySound: (key, opts) => sound.play(key, opts),
    onStartGame: () => {
      sound.unlock();
      sound.play('ui_confirm');
      startMenuToGameTransition();
    },
    onFinaleNextSeason: () => {
      if (coopSession?.connected && !coopSession.isHost) {
        ui.showToast('В кооперативе перейти в новый сезон может хост', 'gold');
      } else {
        const res = store.enterNextSeasonFromFinale();
        if (res?.ok) {
          wheatField?.replantAll();
          if (coopSession?.connected && coopSession.isHost) {
            coopSession.sendSeasonReset(res.newSeason);
          }
          syncWorldProgressionVisuals();
          persistFullSave();
          sound.play('ui_confirm');
          ui.showToast(`Сезон ${res.newSeason}! +${res.reward.toLocaleString('ru-RU')} монет`, 'gold');
        }
      }
      screenState = 'playing';
      resumeOverlayActive = false;
      ui.setResumeOverlayVisible(false);
      ui.setScreen('playing');
      playerCtrl?.setEnabled(true);
      if (!isTouchDevice) playerCtrl?.requestPointerLock();
    },
    onResumeGame: () => {
      closeMailboxIfOpen();
      sound.setMenuDucking?.(0);
      if (fpRig?.root && !drumKitActive && !fishing.isActive() && !galleryActive) {
        fpRig.root.visible = !heldBale;
      }
      sound.play('ui_unpause');
      screenState = 'playing';
      resumeOverlayActive = false;
      ui.setResumeOverlayVisible(false);
      ui.setScreen('playing');
      playerCtrl?.setEnabled(true);
      if (!isTouchDevice) playerCtrl?.requestPointerLock();
    },
    onTogglePhotoMode: (forceState) => {
      if (finaleCin.active || screenState === 'finale') return;
      const next = typeof forceState === 'boolean' ? forceState : !photoModeActive;
      if (next && screenState === 'pause') {
        screenState = 'playing';
        resumeOverlayActive = false;
        ui.setResumeOverlayVisible(false);
        ui.setScreen('playing');
        playerCtrl?.setEnabled(true);
        if (!isTouchDevice) playerCtrl?.requestPointerLock();
      }
      setPhotoMode(next);
      sound.play('ui_wood_click', { volume: 0.65 });
    },
    onOpenPause: () => {
      if (finaleCin.active || screenState === 'finale') return;
      if (photoModeActive) setPhotoMode(false);
      if (screenState === 'playing') {
        cancelBaleCharge();
        sound.play('ui_pause');
        screenState = 'pause';
        playerCtrl?.setEnabled(false);
        ui.setScreen('pause');
      }
    },
    onReturnMainMenu: () => {
      closeMailboxIfOpen();
      if (photoModeActive) setPhotoMode(false);
      clearHeldBale({ dropToGround: false });
      sound.play('ui_cancel');
      persistFullSave();
      startGameToMenuTransition();
    },
    onOpenShop: () => {
      if (finaleCin.active || screenState === 'finale') return;
      closeMailboxIfOpen();
      if (photoModeActive) setPhotoMode(false);
      if (screenState === 'shop') {
        sound.play('ui_menu_close');
        screenState = 'playing';
        resumeOverlayActive = false;
        ui.setResumeOverlayVisible(false);
        ui.setScreen('playing');
        playerCtrl?.setEnabled(true);
        if (!isTouchDevice) playerCtrl?.requestPointerLock();
        return;
      }
      sound.play('shop_open');
      screenState = 'shop';
      playerCtrl?.setEnabled(false);
      ui.renderShop(store.state);
      ui.setScreen('shop');
    },
    onInspectArtifact: (art) => {
      sound.play('ui_wood_click');
      artifactViewer.open(art);
    },
    onOpenAchievements: (tab = 'summary') => {
      if (finaleCin.active || screenState === 'finale') return;
      closeMailboxIfOpen();
      if (photoModeActive) setPhotoMode(false);
      sound.play('journal_open');
      screenState = 'achievements';
      resumeOverlayActive = false;
      ui.setResumeOverlayVisible(false);
      playerCtrl?.setEnabled(false);
      if (tab) ui.setJournalTab(tab);
      ui.renderAchievements(store.state, {
        clearedPercent: wheatField ? wheatField.getClearedPercent() : 0,
        clockText: formatGameClock(gameHour)
      });
      ui.setScreen('achievements');
    },
    onResumeFromOverlay: () => {
      resumeOverlayActive = false;
      ui.setResumeOverlayVisible(false);
      if (screenState === 'playing' && !finaleCin.active) {
        playerCtrl?.setEnabled(true);
        if (!isTouchDevice) playerCtrl?.requestPointerLock();
      }
    },
    onToggleCruise: () => {
      if (screenState !== 'playing') return;
      if (store.state.equippedToolId === 'combine_harvester') {
        setCruiseState(!playerCtrl?.cruiseControl, true);
      }
    },
    onRefreshShop: () => ui.renderShop(store.state),
    onCloseModals: () => {
      closeMailboxIfOpen();
      sound.play('ui_menu_close');
      screenState = 'playing';
      resumeOverlayActive = false;
      ui.setResumeOverlayVisible(false);
      ui.setScreen('playing');
      playerCtrl?.setEnabled(true);
      if (!isTouchDevice) playerCtrl?.requestPointerLock();
    },
    onOpenSettings: (from) => {
      sound.play('ui_menu_open');
      settingsReturnTarget = from === 'main' ? 'menu' : 'pause';
      screenState = 'settings';
      playerCtrl?.setEnabled(false);
      ui.syncSettingsControls(settings);
      ui.setScreen('settings');
    },
    onCloseSettings: () => {
      sound.play('ui_menu_close');
      screenState = settingsReturnTarget;
      ui.setScreen(settingsReturnTarget);
    },
    onOpenCoop: (from) => {
      sound.play('ui_menu_open');
      coopReturnTarget = from === 'main' ? 'menu' : 'pause';
      screenState = 'coop';
      playerCtrl?.setEnabled(false);
      ui.syncCoopConfig(coopConfig);
      refreshCoopBanner();
      ui.setScreen('coop');
    },
    onCloseCoop: () => {
      sound.play('ui_menu_close');
      screenState = coopReturnTarget;
      ui.setScreen(coopReturnTarget);
    },
    onCoopHost: (opts) => startCoopConnection({ ...opts, isHost: true }),
    onCoopJoin: (opts) => startCoopConnection({ ...opts, isHost: false }),
    onCoopLeave: () => disconnectCoop(false),
    onSettingsChanged: (nextSettings, meta = {}) => {
      const prevDensity = settings.wheatDensity;
      Object.assign(settings, sanitizeSettings(nextSettings, isTouchDevice));
      saveStoredSettings(settings);
      sound.applySettings(settings);
      if (meta.key === 'sfxVolume') sound.play('ui_wood_click');
      applyLiveGraphicsSettings(settings, prevDensity !== settings.wheatDensity);
      if (meta.presetChanged) ui.syncSettingsControls(settings);
    },
    onBuyOrEquipTool: (toolId) => {
      const targetTool = getToolById(toolId);
      if (targetTool.isVehicle && coopSession?.connected && coopSession.isVehicleLockedByOther(toolId)) {
        ui.showToast('Этой техникой сейчас управляет друг', 'warn');
        return;
      }
      if (targetTool.isVehicle && heldBale) {
        clearHeldBale({ dropToGround: true });
      }
      const prevTool = getToolById(store.state.equippedToolId);
      const res = store.buyOrEquipTool(toolId);
      if (res.ok) {
        if (coopSession?.connected) {
          if (res.action === 'bought' && targetTool.isVehicle) {
            coopSession.sendSharedUnlock('vehicle', toolId, 1);
          }
          if (prevTool.isVehicle && prevTool.id !== toolId) {
            coopSession.requestVehicleLock(prevTool.id, false, store.getParkedVehicleTransform(prevTool.id));
          }
          if (targetTool.isVehicle) {
            coopSession.requestVehicleLock(toolId, true, {
              x: playerCtrl.position.x,
              z: playerCtrl.position.z,
              yaw: playerCtrl.yaw
            });
          }
        }
        fpRig?.equip(store.state.equippedToolId);
        syncWorldProgressionVisuals();
        persistFullSave();
        ui.renderShop(store.state);
        sound.play(res.action === 'bought' ? (targetTool.isVehicle ? 'level_up' : 'ui_purchase') : 'bag_zip');
        ui.showToast(
          res.action === 'bought' ? `Куплено: ${res.tool.name}` : `Выбрано: ${res.tool.name}`,
          res.action === 'bought' ? 'gold' : ''
        );
      } else {
        sound.play('ui_failure');
      }
    },
    onBuyUpgrade: (upgradeId) => {
      const res = store.buyUpgrade(upgradeId);
      if (res.ok) {
        if (coopSession?.connected) {
          if (upgradeId === 'baleTrailer') {
            coopSession.sendSharedUnlock('trailer', upgradeId, res.newLevel);
          } else if (['bakeSpeed', 'breadValue', 'ovenBatch'].includes(upgradeId)) {
            coopSession.sendSharedUnlock('bakery_upg', upgradeId, res.newLevel);
          }
        }
        syncWorldProgressionVisuals();
        persistFullSave();
        ui.renderShop(store.state);
        sound.play('ui_purchase');
        ui.showToast(`Улучшено до уровня ${res.newLevel}`, 'gold');
      } else {
        sound.play('ui_failure');
      }
    },
    onFishingPointerDown: () => {
      if (!fishing.isActive()) return;
      fishingHoldActive = true;
      if (fishing.phase !== 'reeling') {
        const act = fishing.triggerAction();
        if (act === 'cast') sound.play('slot_tick');
        else if (act === 'hooked') sound.play('harvest_pluck');
        else if (act === 'early_pull') sound.play('slot_tick');
      }
    },
    onFishingPointerUp: () => {
      fishingHoldActive = false;
    },
    onFishingExit: () => {
      exitFishing();
    },
    onRadioTogglePower: () => {
      const cur = sound.getRadioState();
      const next = sound.setRadioPower(!cur.isOn);
      sound.play('ui_wood_click');
      ui.renderRadioModal(next, sound.getRadioTracks());
      if (coopSession?.connected) {
        coopSession.sendRadioState({ isOn: next.isOn, trackIndex: next.trackIndex });
      }
    },
    onRadioSelectTrack: (idx) => {
      const next = sound.setRadioTrack(idx, true);
      sound.play('slot_tick');
      ui.renderRadioModal(next, sound.getRadioTracks());
      if (coopSession?.connected) {
        coopSession.sendRadioState({ isOn: next.isOn, trackIndex: next.trackIndex });
      }
    },
    onRadioVolumeChange: (vol) => {
      const next = sound.setRadioVolume(vol);
      settings.musicVolume = next.volume;
      saveStoredSettings(settings);
      ui.syncSettingsControls(settings);
    },
    onAmpTogglePlay: () => {
      const next = sound.toggleAmpPlay();
      sound.play('ui_wood_click');
      if (next?.isPlaying) {
        store.recordAmpPlay();
        runAchievementCheck();
      }
      broadcastAmpStateIfBuiltin(next);
      ui.renderAmpModal(next, sound.getAmpTracks());
    },
    onAmpSelectTrack: (idx) => {
      const next = sound.selectAmpTrack(idx, true);
      sound.play('slot_tick');
      store.recordAmpPlay();
      runAchievementCheck();
      broadcastAmpStateIfBuiltin(next);
      ui.renderAmpModal(next, sound.getAmpTracks());
    },
    onAmpToggleLoop: () => {
      const cur = sound.getAmpState();
      const next = sound.setAmpLoop(!cur.loop);
      sound.play('ui_wood_click');
      ui.renderAmpModal(next, sound.getAmpTracks());
    },
    onAmpVolumeChange: (vol) => {
      sound.setAmpVolume(vol);
    },
    onAmpUploadFile: (file) => {
      const added = sound.addCustomAmpTrack(file);
      if (added) {
        sound.play('ui_success');
        ui.renderAmpModal(added.state, sound.getAmpTracks());
        ui.showToast(`Трек загружен: ${added.track.name}`, 'gold');
      } else {
        sound.play('ui_failure');
      }
    },
    onStartShootingGallery: () => {
      startShootingGalleryRound();
    },
    onUpgradeGalleryRifle: () => {
      const res = store.upgradeGalleryRifle();
      if (res.ok) {
        sound.play('level_up');
        ui.showToast(`Ружьё улучшено: ${res.spec.name}!`, 'gold');
        ui.renderGalleryModal(store.state, null, getCoopGalleryLeaderboard());
        persistFullSave();
      } else {
        sound.play('ui_failure');
      }
    },
    onExitShootingGallery: () => {
      exitShootingGallery(false);
    },
    onGalleryAim: (clientX, clientY) => {
      updateGalleryAim(clientX, clientY);
    },
    onGalleryShoot: (clientX, clientY) => {
      fireGalleryShot(clientX, clientY);
    },
    onMobileBalePressStart: () => {
      if (screenState !== 'playing') return;
      if (heldBale) {
        startBaleThrowCharge();
      } else {
        tryPickupBaleToHands();
      }
    },
    onMobileBalePressEnd: () => {
      if (isChargingThrow && heldBale) {
        releaseBaleThrow();
      }
    },
    onBuyOrSelectRecipe: (recipeId) => {
      const res = store.buyOrSelectRecipe(recipeId);
      if (res.ok) {
        if (coopSession?.connected) coopSession.sendSharedUnlock('recipe', recipeId, 1);
        syncWorldProgressionVisuals();
        persistFullSave();
        ui.renderShop(store.state);
        sound.play(res.action === 'bought' ? 'recipe_unlock' : 'slot_tick');
        ui.showToast(
          res.action === 'bought' ? `Открыт рецепт: ${res.recipe.name}!` : `Печь переключена: ${res.recipe.name}`,
          'gold'
        );
      } else {
        sound.play('ui_failure');
        if (res.reason === 'need_windmill') {
          ui.showToast('Сначала дострой Ветряную мельницу (Этап 2/2)!', 'warn');
        }
      }
    },
    onUpgradeWindmill: () => {
      const res = store.upgradeWindmill();
      if (res.ok) {
        if (coopSession?.connected) coopSession.sendSharedUnlock('windmill', 'hub_windmill', res.stage);
        syncWorldProgressionVisuals();
        persistFullSave();
        ui.renderShop(store.state);
        sound.play('recipe_unlock');
        ui.showToast(
          res.stage >= 2
            ? 'Ветряная мельница запущена! Открыты все рецепты пекарни!'
            : 'Стройка Ветряной мельницы начата (Этап 1/2)!',
          'gold'
        );
      } else {
        sound.play('ui_failure');
        if (res.reason === 'insufficient_materials') {
          ui.showToast('Не хватает стройматериалов (выполняй стройконтракты в Амбаре)!', 'warn');
        } else if (res.reason === 'insufficient_coins') {
          ui.showToast(`Нужно ${res.cost} монет для постройки мельницы`, 'warn');
        }
      }
    },
    onBuyApiaryHive: () => {
      const res = store.buyApiaryHive();
      if (res.ok) {
        if (coopSession?.connected) coopSession.sendSharedUnlock('apiary_hive', 'hive', res.hiveCount);
        syncWorldProgressionVisuals();
        persistFullSave();
        ui.renderShop(store.state);
        sound.play('recipe_unlock');
        ui.showToast(
          res.hiveCount === 1
            ? 'Пасека открыта на северо-западе карты (напротив пляжа)!'
            : `Улей №${res.hiveCount} установлен на пасеке!`,
          'gold'
        );
      } else {
        sound.play('ui_failure');
      }
    },
    onBuyFishingRod: () => {
      const res = store.buyFishingRod();
      if (res.ok) {
        persistFullSave();
        ui.renderShop(store.state);
        sound.play('ui_unlock');
        ui.showToast('Куплена «Удочка рыбака»! Можно ловить рыбу на озере и сдавать заказы.', 'gold');
      } else {
        sound.play('ui_failure');
      }
    },
    onBuyFishingTackle: (tackleId) => {
      const res = store.buyFishingTackle(tackleId);
      if (res.ok) {
        fishing.setTackle(store.state.fishing?.tackle);
        persistFullSave();
        ui.renderShop(store.state);
        sound.play('ui_unlock');
        ui.showToast(`Снасть улучшена: ${res.def.name} (ур. ${res.newLevel})!`, 'gold');
      } else {
        sound.play('ui_failure');
      }
    },
    onFulfillFishOrder: () => {
      const res = store.fulfillFishOrder();
      if (res.ok) {
        if (coopSession?.connected && !coopSession.isHost && res.order?.fishRequired) {
          coopSession.sendFishOrderConsume(res.order.fishRequired);
        }
        persistFullSave();
        ui.renderShop(store.state);
        sound.play('order_complete');
        ui.showToast(`Заказ выполнен: +${res.order.reward.toLocaleString('ru-RU')} монет! Следующий заказ через 15 мин.`, 'gold');
        ui.spawnFloatingNumber(`+${res.order.reward}`, true);
      } else {
        sound.play('ui_failure');
        ui.showToast('Недостаточно свежей рыбы для заказа — порыбачь на озере!', 'warn');
      }
    },
    onSelectFenceStyle: (styleId) => {
      const res = store.setFenceStyle(styleId);
      if (res.ok) {
        if (coopSession?.connected) coopSession.sendSharedUnlock('fence', styleId, 1);
        syncWorldProgressionVisuals();
        persistFullSave();
        ui.renderShop(store.state);
        sound.play('slot_tick');
        ui.showToast(`Забор усадьбы: ${res.style.name}`, 'gold');
      }
    },
    onBuyOrEquipPaint: (paintId) => {
      const res = store.buyOrEquipVehiclePaint(paintId);
      if (res.ok) {
        if (coopSession?.connected) coopSession.sendSharedUnlock('paint', paintId, 1);
        syncWorldProgressionVisuals();
        persistFullSave();
        ui.renderShop(store.state);
        sound.play(res.action === 'bought' ? 'ui_unlock' : 'slot_tick');
        ui.showToast(`Покраска техники: ${res.paint.name}`, 'gold');
      } else {
        sound.play('ui_failure');
      }
    },
    onBuyOrEquipOutfit: (outfitId) => {
      const res = store.buyOrEquipFarmerOutfit(outfitId);
      if (res.ok) {
        syncWorldProgressionVisuals();
        persistFullSave();
        ui.renderShop(store.state);
        sound.play(res.action === 'bought' ? 'ui_unlock' : 'slot_tick');
        ui.showToast(`Образ фермера: ${res.outfit.name}`, 'gold');
      } else {
        sound.play('ui_failure');
      }
    },
    onBuyHubDecor: (decorId) => {
      const res = store.buyHubDecor(decorId);
      if (res.ok) {
        if (coopSession?.connected) coopSession.sendSharedUnlock('decor', decorId, 1);
        syncWorldProgressionVisuals();
        persistFullSave();
        ui.renderShop(store.state);
        sound.play('ui_unlock');
        ui.showToast(`Установлен декор: ${res.item.name}!`, 'gold');
      } else {
        sound.play('ui_failure');
      }
    },
    onBuyOrEquipAttachment: (attachmentId) => {
      const res = store.buyOrEquipAttachment(attachmentId);
      if (res.ok) {
        if (coopSession?.connected) coopSession.sendSharedUnlock('attachment', attachmentId, 1);
        syncWorldProgressionVisuals();
        persistFullSave();
        ui.renderShop(store.state);
        sound.play(res.action === 'bought' ? 'ui_purchase' : 'ui_wood_click');
        ui.showToast(
          res.action === 'bought'
            ? `Куплен модуль: ${res.attachment.name}!`
            : `Установлен модуль: ${res.attachment.name}`,
          'gold'
        );
      } else {
        sound.play('ui_failure');
      }
    },
    onBuildBarnStage: () => {
      const res = store.buildNextBarnStage();
      if (res.ok) {
        if (coopSession?.connected) coopSession.sendSharedUnlock('barn_stage', 'barn', res.stage || store.state.barn?.stage || 1);
        syncWorldProgressionVisuals();
        runAchievementCheck();
        persistFullSave();
        ui.renderBarn(store.state);
        sound.play('level_up');
        triggerHaptic([24, 34, 26]);
        ui.showToast(`Амбар: ${res.def.name} готов!`, 'gold');
        particles?.spawnStarBurst(HUB_STATIONS.barn.pos.x, 3.5, HUB_STATIONS.barn.pos.z + 4.5, 32);
      } else {
        sound.play('ui_failure');
        if (res.reason === 'requires_season') {
          ui.showToast(`Откроется в Сезоне ${res.minSeason} («Новый сезон»)!`, 'warn');
        } else {
          ui.showToast('Не хватает стройматериалов или монет', 'warn');
        }
      }
    },
    onBuildBarnModule: (moduleId) => {
      const res = store.buildBarnModule(moduleId);
      if (res.ok) {
        if (coopSession?.connected) coopSession.sendSharedUnlock('barn_module', moduleId, 1);
        syncWorldProgressionVisuals();
        runAchievementCheck();
        persistFullSave();
        ui.renderBarn(store.state);
        ui.renderShop(store.state);
        sound.play('ui_unlock');
        triggerHaptic([18, 28, 22]);
        if (res.def.shopMusic) {
          ui.showToast(`Куплено: ${res.def.name}! Ищи в музыкальном уголке у амбара.`, 'gold');
        } else {
          ui.showToast(`В амбаре установлен: ${res.def.name}!`, 'gold');
        }
      } else {
        sound.play('ui_failure');
      }
    },
    onSelectToolId: (toolId) => {
      if (!store.state.ownedTools.includes(toolId)) return;
      const targetTool = getToolById(toolId);
      if (targetTool.isVehicle && coopSession?.connected && coopSession.isVehicleLockedByOther(toolId)) {
        ui.showToast('Этой техникой сейчас управляет друг', 'warn');
        return;
      }
      const prevTool = getToolById(store.state.equippedToolId);
      if (coopSession?.connected) {
        if (prevTool.isVehicle && prevTool.id !== toolId) {
          store.setParkedVehicleTransform(prevTool.id, {
            x: playerCtrl.position.x,
            z: playerCtrl.position.z,
            yaw: playerCtrl.yaw
          });
          coopSession.requestVehicleLock(prevTool.id, false, store.getParkedVehicleTransform(prevTool.id));
        }
        if (targetTool.isVehicle && prevTool.id !== toolId) {
          coopSession.requestVehicleLock(toolId, true, {
            x: playerCtrl.position.x,
            z: playerCtrl.position.z,
            yaw: playerCtrl.yaw
          });
        }
      }
      if (toolId !== 'combine_harvester') {
        setCruiseState(false, false);
      }
      if (targetTool.isVehicle && heldBale) {
        cancelBaleCharge();
        farmWorld.spawnFieldBale(playerCtrl.position.x, playerCtrl.position.z, 0, 0, {
          baleId: heldBale.baleId,
          wheatValue: heldBale.wheatValue,
          isHeavy: heldBale.isHeavy
        });
        heldBale = null;
        fpRig?.setHeldBale({ visible: false });
      }
      sound.play('bag_zip');
      store.state.equippedToolId = toolId;
      fpRig?.equip(toolId);
      syncWorldProgressionVisuals();
      persistFullSave();
    },
    onInteract: () => handleInteract(),
    onExitVehicle: () => {
      const curTool = getToolById(store.state.equippedToolId);
      if (curTool.isVehicle) {
        exitVehicle();
      } else if (heldBale) {
        if (!isChargingThrow) startBaleThrowCharge();
      } else {
        tryPickupBaleToHands();
      }
    },
    onReplantField: () => {
      const pct = wheatField ? wheatField.getClearedPercent() : 0;
      if (coopSession?.connected && !coopSession.isHost) {
        if (pct < SEASON_CLEAR_THRESHOLD) {
          ui.showToast(`Для Нового сезона нужно выкосить ${SEASON_CLEAR_THRESHOLD}% поля`, 'warn');
          return;
        }
        coopSession.sendSeasonReset(store.state.season + 1);
        ui.showToast('Запрос на Новый сезон отправлен хосту...', 'gold');
        return;
      }
      const res = store.completeSeason(pct);
      if (!res.ok) {
        ui.showToast(`Для Нового сезона нужно выкосить ${SEASON_CLEAR_THRESHOLD}% поля`, 'warn');
        return;
      }
      clearHeldBale({ dropToGround: false });
      sound.play('level_up');
      wheatField?.replantAll();
      if (coopSession?.connected && coopSession.isHost) {
        coopSession.sendSeasonReset(res.newSeason);
      }
      persistFullSave();
      particles?.spawnStarBurst(playerCtrl.position.x, playerCtrl.position.y + 0.5, playerCtrl.position.z - 1.5, 22);
      ui.spawnFloatingNumber(`+${res.reward}`, true);
      const seasonBonusPct = Math.round((getSeasonYieldMultiplier(res.newSeason) - 1) * 100);
      ui.showToast(`Сезон ${res.newSeason}! +${res.reward} монет (урожай +${seasonBonusPct}%) — ${getSeasonUnlockSummary(res.newSeason)}`, 'gold');
    },
    onManualReplantField: () => {
      if (coopSession?.connected && !coopSession.isHost) {
        ui.showToast('В кооперативе засеять поле заново может только хост', 'warn');
        return;
      }
      wheatField?.replantAll();
      if (coopSession?.connected && coopSession.isHost) {
        coopSession.sendSeasonReset(store.state.season);
      }
      persistFullSave();
      sound.play('ui_confirm');
      screenState = 'playing';
      resumeOverlayActive = false;
      ui.setResumeOverlayVisible(false);
      ui.setScreen('playing');
      playerCtrl?.setEnabled(true);
      if (!isTouchDevice) playerCtrl?.requestPointerLock();
      ui.showToast('Поле засеяно заново (без бонуса Нового сезона)');
    },
    onResetSave: () => {
      if (artifactViewer?.isOpen()) artifactViewer.close();
      if (typeof observatory !== 'undefined' && observatory?.isActive()) closeObservatory();
      if (ui.isApiaryMinigameActive()) ui.closeApiaryMinigame(true);
      if (fishing.isActive()) exitFishing();
      if (drumKitActive) exitDrumKit();
      if (galleryActive) exitShootingGallery(false);
      finaleCin.active = false;
      finaleCin.timer = 0;
      fireworksSystem?.setQuality('off');
      fireworksSystem?.setQuality(settings.particles);
      if (coopSession) disconnectCoop(true);
      soloFarmBackup = null;
      cancelMenuTransition();
      remoteMailboxOpenPeers.clear();
      if (ui) ui._mailboxSelectedId = null;
      farmWorld?.setMailboxOpen(false, true);
      store.reset();
      hoopStreak = 0;
      farmWorld?.tvScoreboard?.setStreak?.(0);
      vehicleBaleAccum.mini_tractor = 0;
      vehicleBaleAccum.combine_harvester = 0;
      pendingSwingCut = null;
      heldBale = null;
      cancelBaleCharge();
      fpRig?.setHeldBale({ visible: false });
      setCruiseState(false, false);
      farmWorld?.clearAllFieldBales();
      wheatField?.replantAll();
      fpRig?.equip(store.state.equippedToolId);
      fpRig?.setCarriedBales(0);
      syncWorldProgressionVisuals();
      persistFullSave();
      playerCtrl?.position.set(0, 1.72, 7.2);
      if (playerCtrl) {
        playerCtrl.yaw = 0;
        if (typeof playerCtrl._smoothYaw === 'number') playerCtrl._smoothYaw = 0;
        playerCtrl.pitch = -0.06;
      }
      ui.setReady({ backendLabel: rendererCtx?.backendLabel || '3D', hasSave: false });
      ui.showToast('Прогресс сброшен');
    },
    onExportSave: () => {
      persistFullSave();
      const blob = new Blob([store.exportJSON()], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `golden-harvest-save-v${GAME_VERSION}.json`;
      a.click();
      URL.revokeObjectURL(url);
      ui.showToast('Сохранение экспортировано');
    },
    onImportSave: (jsonStr) => {
      if (artifactViewer?.isOpen()) artifactViewer.close();
      if (typeof observatory !== 'undefined' && observatory?.isActive()) closeObservatory();
      if (ui.isApiaryMinigameActive()) ui.closeApiaryMinigame(true);
      if (fishing.isActive()) exitFishing();
      if (drumKitActive) exitDrumKit();
      if (galleryActive) exitShootingGallery(false);
      if (coopSession) disconnectCoop(true);
      soloFarmBackup = null;
      cancelMenuTransition();
      remoteMailboxOpenPeers.clear();
      if (ui) ui._mailboxSelectedId = null;
      farmWorld?.setMailboxOpen(false, true);
      const res = store.importJSON(jsonStr);
      if (res.ok) {
        hoopStreak = 0;
        farmWorld?.tvScoreboard?.setStreak?.(0);
        vehicleBaleAccum.mini_tractor = 0;
        vehicleBaleAccum.combine_harvester = 0;
        pendingSwingCut = null;
        heldBale = null;
        cancelBaleCharge();
        fpRig?.setHeldBale({ visible: false });
        farmWorld?.clearAllFieldBales();
        setCruiseState(false, false);
        fpRig?.equip(store.state.equippedToolId);
        fpRig?.setCarriedBales(store.state.carriedBales || 0);
        if (store.state.fieldBitmask) {
          wheatField?.applyBitmask(store.state.fieldBitmask, store.state.fieldCount);
        } else {
          wheatField?.replantAll();
        }
        syncWorldProgressionVisuals();
        store.saveToBrowser();
        ui.showToast('Сохранение загружено', 'gold');
      } else {
        ui.showToast('Ошибка чтения файла сохранения', 'warn');
      }
    },
    onCopySaveCode: () => {
      persistFullSave();
      const code = store.exportSaveCode();
      const inp = document.getElementById('save-code-input');
      if (inp) {
        inp.value = code;
        inp.focus();
        inp.select();
      }
      if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(code).then(() => {
          ui.showToast('Код сохранения скопирован в буфер!', 'gold');
        }).catch(() => {
          try { document.execCommand?.('copy'); } catch (_) {}
          ui.showToast('Код сформирован — скопируй его из поля', 'gold');
        });
      } else {
        try { document.execCommand?.('copy'); } catch (_) {}
        ui.showToast('Код сформирован — скопируй его из поля', 'gold');
      }
    },
    onImportSaveCode: (rawCode) => {
      if (artifactViewer?.isOpen()) artifactViewer.close();
      if (typeof observatory !== 'undefined' && observatory?.isActive()) closeObservatory();
      if (ui.isApiaryMinigameActive()) ui.closeApiaryMinigame(true);
      if (fishing.isActive()) exitFishing();
      if (drumKitActive) exitDrumKit();
      if (galleryActive) exitShootingGallery(false);
      if (coopSession) disconnectCoop(true);
      soloFarmBackup = null;
      cancelMenuTransition();
      remoteMailboxOpenPeers.clear();
      if (ui) ui._mailboxSelectedId = null;
      farmWorld?.setMailboxOpen(false, true);
      const res = store.importSaveCode(rawCode);
      if (res.ok) {
        hoopStreak = 0;
        farmWorld?.tvScoreboard?.setStreak?.(0);
        vehicleBaleAccum.mini_tractor = 0;
        vehicleBaleAccum.combine_harvester = 0;
        pendingSwingCut = null;
        heldBale = null;
        cancelBaleCharge();
        fpRig?.setHeldBale({ visible: false });
        farmWorld?.clearAllFieldBales();
        setCruiseState(false, false);
        fpRig?.equip(store.state.equippedToolId);
        fpRig?.setCarriedBales(store.state.carriedBales || 0);
        if (store.state.fieldBitmask) {
          wheatField?.applyBitmask(store.state.fieldBitmask, store.state.fieldCount);
        } else {
          wheatField?.replantAll();
        }
        syncWorldProgressionVisuals();
        store.saveToBrowser();
        const inp = document.getElementById('save-code-input');
        if (inp) inp.value = '';
        ui.showToast('Сохранение по коду загружено!', 'gold');
      } else {
        ui.showToast('Не удалось прочитать код сохранения', 'warn');
      }
    }
  });

  const container = document.getElementById('game-container');
  rendererCtx = await createRendererContext({
    mode: settings.rendererMode,
    container,
    shadowsEnabled: settings.shadows,
    antialias: settings.antialias !== false,
    onDeviceLost: () => {
      persistFullSave();
      ui.showToast('Перезагрузка GPU — прогресс сохранён', 'warn');
    }
  });

  scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0xfff0c8, 0.0052);

  camera = new THREE.PerspectiveCamera(settings.fov, window.innerWidth / window.innerHeight, 0.12, 420);
  scene.add(camera);

  hemiLight = new THREE.HemisphereLight(0xbbe6ff, 0x8f693c, 0.85);
  scene.add(hemiLight);

  sunLight = new THREE.DirectionalLight(0xfff5d6, 1.85);
  sunLight.position.set(46, 72, 48);
  sunLight.castShadow = settings.shadows;
  const _gpuStrInit = String(rendererCtx?.gpuName || '');
  const isBudgetMobileGpu = isTouchDevice && (
    /Mali-G5[0-9]|Mali-G3[0-9]|Mali-T|Adreno\s*\(TM\)\s*(5|60|61)|PowerVR|IMG/i.test(_gpuStrInit) ||
    !rendererCtx?.isNodeRenderer
  );
  const minPresetShadow = settings.preset === 'low' ? 1024 : settings.preset === 'medium' ? 1024 : 2048;
  const rawShadowSize = Math.max(settings.shadowMapSize || minPresetShadow, minPresetShadow);
  const mobileShadowCap = (isBudgetMobileGpu && settings.preset !== 'high' && settings.preset !== 'ultra') ? 1024 : 2048;
  const effShadowSize = Math.min(rendererCtx.maxTextureSize || 2048, mobileShadowCap, rawShadowSize);
  sunLight.shadow.mapSize.set(effShadowSize, effShadowSize);
  sunLight.shadow.camera.near = 10;
  sunLight.shadow.camera.far = 190;
  const SHADOW_FRUSTUM_HALF = 28;
  // Безопасный ~24 Hz троттлинг shadowMap ТОЛЬКО на WebGL/Legacy (WebGPURenderer всегда autoUpdate = true!)
  const useThrottledLegacyShadows = !rendererCtx.isNodeRenderer && Boolean(rendererCtx.renderer?.shadowMap);
  if (useThrottledLegacyShadows) {
    rendererCtx.renderer.shadowMap.autoUpdate = false;
    rendererCtx.renderer.shadowMap.needsUpdate = true;
  }
  let _shadowUpdateAccum = 0;
  let _lastShadowX = 0;
  let _lastShadowZ = 0;
  sunLight.shadow.camera.left = -SHADOW_FRUSTUM_HALF;
  sunLight.shadow.camera.right = SHADOW_FRUSTUM_HALF;
  sunLight.shadow.camera.top = SHADOW_FRUSTUM_HALF;
  sunLight.shadow.camera.bottom = -SHADOW_FRUSTUM_HALF;
  sunLight.shadow.bias = -0.00035;
  sunLight.shadow.normalBias = 0.028;
  sunLight.shadow.radius = 2.5;
  scene.add(sunLight);
  scene.add(sunLight.target);

  postFx = new SelectiveBloomPipeline(rendererCtx, scene, camera);

  if (document.fonts?.load) {
    await Promise.race([
      Promise.all([
        document.fonts.load('900 48px "GoldenHarvestDisplay"'),
        document.fonts.load('700 20px "GoldenHarvestUI"')
      ]).catch(() => {}),
      new Promise((r) => setTimeout(r, 600))
    ]);
  }
  textures = createCartoonTextureSet(rendererCtx.maxAnisotropy);
  outlineMgr = new OutlineManager(rendererCtx, {
    enabled: settings.outlines,
    thickness: settings.outlineThickness
  });

  farmWorld = new FarmWorld(scene, rendererCtx, textures, outlineMgr, { isMobile: isTouchDevice });
  farmWorld.onBaleBounce = (bale, impactSpeed) => {
    if (!playerCtrl) return;
    const vol = Math.min(0.85, 0.25 + impactSpeed * 0.06);
    sound.playAt('bale_pack', bale.x, bale.z, playerCtrl.position.x, playerCtrl.position.z, {
      volume: vol,
      pitch: 0.82 + Math.min(0.24, impactSpeed * 0.02),
      listenerYaw: playerCtrl.yaw
    });
    particles?.spawnSteamPuff?.(bale.x, 0.12, bale.z);
  };
  farmWorld.onBaleBakeryDunk = (bale) => {
    if (!bale || !bale.active) return;
    const val = bale.wheatValue || WHEAT_PER_TRACTOR_BALE;
    const localId = coopSession?.connected ? coopSession.playerId : 'local';
    const isMine = bale.thrownBy === localId || bale.thrownBy === 'local';
    farmWorld.hideBaleById(bale.baleId);
    particles?.spawnStarBurst(HUB_STATIONS.bakery.interactPos.x, 1.15, HUB_STATIONS.bakery.interactPos.z, 16);
    sound.play('ui_success', { volume: 0.78 });
    sound.play('bale_pack', { volume: 0.72, pitch: 1.1 });
    if (isMine) {
      store.state.bakeryHopperWheat += val;
      if (coopSession?.connected) {
        coopSession.sendBakeryDeposit(val, 1, null);
      }
      ui.spawnFloatingNumber(`+${val} в пекарню!`);
      ui.showToast(`Тюк заброшен в пекарню! +${val} зёрен`, 'gold', 'bale_dunk');
      runAchievementCheck();
      persistFullSave();
    }
  };
  let hoopStreak = 0;
  let photoModeActive = false;
  let obsLoreTimer = null;

  const obsCanvas = document.getElementById('observatory-canvas');
  const obsCoordsEl = document.getElementById('observatory-coords');
  const obsProgressEl = document.getElementById('observatory-progress-pill');
  const obsZoomEl = document.getElementById('observatory-zoom-label');
  const obsAtlasPanel = document.getElementById('observatory-atlas-panel');
  const obsAtlasList = document.getElementById('observatory-atlas-list');
  const obsLoreCard = document.getElementById('observatory-lore-card');
  const obsLoreTitle = document.getElementById('observatory-lore-title');
  const obsLoreLatin = document.getElementById('observatory-lore-latin');
  const obsLoreText = document.getElementById('observatory-lore-text');

  function resizeObservatoryCanvas() {
    if (!obsCanvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    obsCanvas.width = Math.max(320, Math.floor(window.innerWidth * dpr));
    obsCanvas.height = Math.max(240, Math.floor(window.innerHeight * dpr));
  }

  function renderObservatoryAtlas() {
    const discovered = store.state.observatory?.discoveredConstellations || [];
    if (obsProgressEl) obsProgressEl.textContent = `Атлас: ${discovered.length} / ${CONSTELLATIONS.length}`;
    if (!obsAtlasList) return;
    obsAtlasList.innerHTML = CONSTELLATIONS.map((c) => {
      const has = discovered.includes(c.id);
      if (has) {
        return `<div class="atlas-item discovered"><div class="atlas-item-name">${c.name} (${c.latin})</div><div class="atlas-item-sub">${c.lore}</div></div>`;
      }
      return `<div class="atlas-item"><div class="atlas-item-name">Неизвестное созвездие</div><div class="atlas-item-sub">Ориентир: азимут ~${c.azimuthDeg}° · высота ~${c.elevationDeg}°</div></div>`;
    }).join('');
  }

  function showObservatoryLore(c) {
    if (!obsLoreCard || !c) return;
    if (obsLoreTitle) obsLoreTitle.textContent = `Открыто созвездие: ${c.name}`;
    if (obsLoreLatin) obsLoreLatin.textContent = c.latin;
    if (obsLoreText) obsLoreText.textContent = c.lore;
    obsLoreCard.classList.remove('hidden');
    if (obsLoreTimer) clearTimeout(obsLoreTimer);
    obsLoreTimer = setTimeout(() => obsLoreCard.classList.add('hidden'), 5200);
  }

  const observatory = new ObservatorySystem({
    onDiscover: (c) => {
      const res = store.recordConstellationDiscovery(c.id);
      if (res.ok && res.isNew) {
        farmWorld?.setObservatoryTier(res.tierSpec.tier);
        sound.play(res.tierUp ? 'level_up' : 'artifact_found', { volume: 0.85 });
        triggerHaptic([18, 28, 22]);
        showObservatoryLore(c);
        renderObservatoryAtlas();
        if (res.tierUp) {
          ui.showToast(`Обсерватория улучшена: ${res.tierSpec.title}!`, 'gold', 'obs_tier');
        }
        runAchievementCheck();
        persistFullSave();
      }
    },
    onShootingStar: () => {
      const count = store.recordShootingStarSpotted();
      sound.play('oven_ready', { volume: 0.8, pitch: 1.32 });
      triggerHaptic([14, 22]);
      ui.showToast(`Поймана падающая звезда! (${count})`, 'gold', 'obs_meteor');
      runAchievementCheck();
      persistFullSave();
    },
    onTick: (p) => {
      sound.play('slot_tick', { volume: 0.44, pitch: 0.92 + p * 0.48 });
    },
    onAimChange: (az, el) => {
      farmWorld?.setObservatoryAim(az, el);
      if (obsCoordsEl) {
        obsCoordsEl.textContent = `Азимут ${String(Math.round(az)).padStart(3, '0')}° · Высота ${Math.round(el)}°`;
      }
    }
  });
  observatory.attachCanvas(obsCanvas);

  let obsActivePointerId = null;
  function openObservatory() {
    if (screenState !== 'playing' || finaleCin.active || fishing.isActive() || drumKitActive || galleryActive || ui.isApiaryMinigameActive()) return;
    if (photoModeActive) setPhotoMode(false);
    setCruiseState(false, false);
    cancelBaleCharge();
    obsActivePointerId = null;
    screenState = 'observatory';
    playerCtrl?.setEnabled(false);
    if (document.pointerLockElement && document.exitPointerLock) {
      try { document.exitPointerLock(); } catch (_) {}
    }
    store.recordObservatorySession();
    resizeObservatoryCanvas();
    observatory.open(store.state.observatory?.discoveredConstellations || []);
    if (obsZoomEl) obsZoomEl.textContent = `${observatory.zoom.toFixed(1)}×`;
    obsAtlasPanel?.classList.add('hidden');
    obsLoreCard?.classList.add('hidden');
    renderObservatoryAtlas();
    ui.setScreen('observatory');
    sound.play('ui_menu_open', { volume: 0.72 });
  }

  function closeObservatory() {
    if (!observatory.isActive()) return;
    obsActivePointerId = null;
    if (obsLoreTimer) { clearTimeout(obsLoreTimer); obsLoreTimer = null; }
    observatory.close();
    farmWorld?.clearObservatoryAim();
    obsAtlasPanel?.classList.add('hidden');
    obsLoreCard?.classList.add('hidden');
    screenState = 'playing';
    resumeOverlayActive = false;
    ui.setResumeOverlayVisible(false);
    ui.setScreen('playing');
    playerCtrl?.setEnabled(true);
    if (!isTouchDevice) playerCtrl?.requestPointerLock();
    sound.play('ui_menu_close', { volume: 0.68 });
  }

  document.getElementById('btn-close-observatory')?.addEventListener('click', () => closeObservatory());
  document.getElementById('btn-observatory-atlas')?.addEventListener('click', () => {
    sound.play('ui_wood_click', { volume: 0.6 });
    renderObservatoryAtlas();
    obsAtlasPanel?.classList.toggle('hidden');
  });
  document.getElementById('btn-close-atlas')?.addEventListener('click', () => {
    sound.play('ui_wood_click', { volume: 0.6 });
    obsAtlasPanel?.classList.add('hidden');
  });
  document.getElementById('btn-obs-zoom-in')?.addEventListener('click', () => {
    const z = observatory.adjustZoom(0.25);
    if (obsZoomEl) obsZoomEl.textContent = `${z.toFixed(1)}×`;
    sound.play('slot_tick', { volume: 0.5, pitch: 1.1 });
  });
  document.getElementById('btn-obs-zoom-out')?.addEventListener('click', () => {
    const z = observatory.adjustZoom(-0.25);
    if (obsZoomEl) obsZoomEl.textContent = `${z.toFixed(1)}×`;
    sound.play('slot_tick', { volume: 0.5, pitch: 0.92 });
  });

  obsCanvas?.addEventListener('pointerdown', (e) => {
    if (!observatory.isActive() || obsActivePointerId !== null) return;
    obsActivePointerId = e.pointerId;
    obsCanvas.setPointerCapture?.(e.pointerId);
    observatory.handlePointerDown(e.clientX, e.clientY);
  });
  obsCanvas?.addEventListener('pointermove', (e) => {
    if (!observatory.isActive() || e.pointerId !== obsActivePointerId) return;
    observatory.handlePointerMove(e.clientX, e.clientY);
  });
  obsCanvas?.addEventListener('pointerup', (e) => {
    if (!observatory.isActive() || e.pointerId !== obsActivePointerId) return;
    obsActivePointerId = null;
    observatory.handlePointerUp();
  });
  obsCanvas?.addEventListener('pointercancel', (e) => {
    if (e.pointerId === obsActivePointerId) obsActivePointerId = null;
    if (!observatory.isActive()) return;
    observatory.cancelInputs();
  });
  obsCanvas?.addEventListener('lostpointercapture', (e) => {
    if (e.pointerId === obsActivePointerId) obsActivePointerId = null;
    if (!observatory.isActive()) return;
    observatory.cancelInputs();
  });
  obsCanvas?.addEventListener('wheel', (e) => {
    if (!observatory.isActive()) return;
    e.preventDefault();
    const z = observatory.adjustZoom(e.deltaY < 0 ? 0.15 : -0.15);
    if (obsZoomEl) obsZoomEl.textContent = `${z.toFixed(1)}×`;
  }, { passive: false });

  window.addEventListener('blur', () => {
    obsActivePointerId = null;
    if (observatory.isActive()) observatory.cancelInputs();
    fishingHoldActive = false;
    cancelBaleCharge();
  });
  window.addEventListener('resize', () => {
    if (observatory.isActive()) resizeObservatoryCanvas();
  });
  window.addEventListener('pointerdown', () => {
    if (screenState === 'menu_transition') accelerateMenuTransitionIfActive();
  }, { passive: true });
  window.addEventListener('keydown', (e) => {
    if (screenState === 'menu_transition') {
      if (e.code === 'Space' || e.code === 'Enter' || e.code === 'Escape' || e.code === 'KeyW' || e.code === 'KeyA' || e.code === 'KeyS' || e.code === 'KeyD') {
        accelerateMenuTransitionIfActive();
      }
      return;
    }
    if (!observatory.isActive()) return;
    if (e.code === 'Escape') {
      e.preventDefault();
      e.stopImmediatePropagation();
      if (obsAtlasPanel && !obsAtlasPanel.classList.contains('hidden')) {
        obsAtlasPanel.classList.add('hidden');
        sound.play('ui_wood_click', { volume: 0.6 });
      } else {
        closeObservatory();
      }
      return;
    }
    if (e.code === 'Space') {
      if (e.repeat) return;
      e.preventDefault();
      observatory.trySpotMeteor();
      return;
    }
    if (e.code === 'KeyE') {
      if (e.repeat) return;
      e.preventDefault();
      closeObservatory();
      return;
    }
    observatory.setKey(e.code, true);
  });
  window.addEventListener('keyup', (e) => {
    if (!observatory.isActive()) return;
    observatory.setKey(e.code, false);
  });

  function setPhotoMode(active) {
    photoModeActive = Boolean(active);
    ui.setPhotoMode(photoModeActive);
  }

  window.addEventListener('keydown', (e) => {
    if (e.code !== 'KeyH' || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    const tag = (e.target && e.target.tagName) ? e.target.tagName.toUpperCase() : '';
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (screenState !== 'playing' || finaleCin.active || drumKitActive || galleryActive || fishing.isActive()) return;
    e.preventDefault();
    setPhotoMode(!photoModeActive);
    sound.play('ui_wood_click', { volume: 0.6 });
  });

  function broadcastAmpStateIfBuiltin(ampState) {
    if (!coopSession?.connected || !ampState) return;
    const tracks = sound.getAmpTracks();
    const curTr = tracks[ampState.trackIndex];
    if (curTr && curTr.isCustom) return;
    coopSession.sendAmpState({
      isPlaying: Boolean(ampState.isPlaying),
      trackIndex: Math.max(0, Math.floor(Number(ampState.trackIndex) || 0))
    });
  }

  farmWorld.onBaleBasketballScore = (bale, score, rimPos) => {
    const rx = rimPos ? rimPos.x : 1.6;
    const ry = rimPos ? rimPos.y : 2.95;
    const rz = rimPos ? rimPos.z : 15.6;
    const throwDist = (Number.isFinite(bale?.throwOriginX) && Number.isFinite(bale?.throwOriginZ))
      ? Math.hypot(rx - bale.throwOriginX, rz - bale.throwOriginZ)
      : 0;
    const isLongShot = throwDist >= 8.0;
    const localId = coopSession?.connected ? coopSession.playerId : 'local';
    const isMine = !bale?.thrownBy || bale.thrownBy === localId || bale.thrownBy === 'local';

    particles?.spawnStarBurst?.(rx, ry, rz, isLongShot ? 36 : 26);
    particles?.spawnSteamPuff?.(rx, ry - 0.15, rz);
    sound.play('harvest_pop', { volume: 0.78, pitch: isLongShot ? 1.16 : 1.08 });
    sound.play('order_complete', { volume: 0.72, pitch: isLongShot ? 1.12 : 1.04 });

    const scoreStr = String(score % 100).padStart(2, '0');
    if (isMine) {
      hoopStreak += 1;
      farmWorld.tvScoreboard?.setStreak?.(hoopStreak);
      store.recordHoopScore({ isLongShot, streak: hoopStreak });
      triggerHaptic(isLongShot ? [20, 26, 28] : [16, 22]);
      if (isLongShot) {
        ui.spawnFloatingNumber('3-ОЧКОВЫЙ!', true);
      } else if (hoopStreak >= 2) {
        ui.spawnFloatingNumber(`СЕРИЯ ×${hoopStreak}!`, true);
      }
      const streakPart = hoopStreak >= 2 ? ` · Серия ×${hoopStreak}` : '';
      const msg = isLongShot
        ? `Трёхочковый с ${throwDist.toFixed(1)} м!${streakPart} (ТВ: ${scoreStr})`
        : (score === 0
          ? `Счётчик «Колос-310» обнулился: 00!${streakPart}`
          : `Точно в кольцо!${streakPart} (ТВ: ${scoreStr})`);
      ui.showToast(msg, 'gold', 'basketball_hoop');
      runAchievementCheck();
      persistFullSave();
    } else {
      const msg = score === 0
        ? 'Счётчик «Колос-310» обнулился: 00!'
        : `Друг забросил в кольцо! На телике «Колос-310»: ${scoreStr}`;
      ui.showToast(msg, 'gold', 'basketball_hoop');
    }
  };

  farmWorld.onBaleBasketballMiss = (bale) => {
    const localId = coopSession?.connected ? coopSession.playerId : 'local';
    const isMine = !bale?.thrownBy || bale.thrownBy === localId || bale.thrownBy === 'local';
    if (isMine && hoopStreak > 0) {
      hoopStreak = 0;
      farmWorld.tvScoreboard?.setStreak?.(0);
    }
  };
  wheatField = new WheatField(
    scene,
    rendererCtx,
    textures,
    WHEAT_DENSITY_COUNTS[settings.wheatDensity] || 11000,
    isTouchDevice
  );
  if (store.state.fieldBitmask && store.state.fieldCount === wheatField.count) {
    wheatField.applyBitmask(store.state.fieldBitmask, store.state.fieldCount);
  }

  particles = new ParticleSystem(scene, rendererCtx, textures);
  rainSystem = new RainSystem(scene, settings.particles);
  fireworksSystem = new FireworksSystem(scene, settings.particles);
  remotePlayers = new RemotePlayerManager(scene, rendererCtx, textures, outlineMgr);
  fpRig = new FirstPersonRig(camera, scene, rendererCtx, textures, outlineMgr, farmWorld.textures370);
  fpRig.equip(store.state.equippedToolId);
  syncWorldProgressionVisuals();

  playerCtrl = new PlayerController({
    camera,
    domElement: rendererCtx.renderer.domElement,
    onActionTrigger: () => { if (!heldBale) tryMowNow(true); },
    onInteract: () => handleInteract(),
    onExitVehicle: () => {
      const curTool = getToolById(store.state.equippedToolId);
      if (curTool.isVehicle) {
        exitVehicle();
      } else if (heldBale) {
        if (!isChargingThrow) startBaleThrowCharge();
      } else {
        tryPickupBaleToHands();
      }
    },
    onToggleShop: () => {
      if (screenState === 'playing') ui.cb.onOpenShop();
      else if (screenState === 'shop') ui.cb.onResumeGame();
    },
    onToggleJournal: () => {
      if (screenState === 'playing') ui.cb.onOpenAchievements('summary');
      else if (screenState === 'achievements') ui.cb.onResumeGame();
    },
    onToggleCruise: () => {
      if (screenState === 'playing' && store.state.equippedToolId === 'combine_harvester') {
        setCruiseState(!playerCtrl?.cruiseControl, true);
      }
    },
    onToggleMute: () => {
      settings.audioMuted = !settings.audioMuted;
      saveStoredSettings(settings);
      sound.applySettings(settings);
      ui.syncSettingsControls(settings);
      if (!settings.audioMuted) sound.play('ui_wood_click');
      ui.showToast(settings.audioMuted ? 'Звук выключен [M]' : 'Звук включён [M]');
    },
    onPointerLockLost: () => {
      cancelBaleCharge();
      if (screenState === 'playing' && !finaleCin.active && !isTouchDevice) {
        resumeOverlayActive = true;
        ui.setResumeOverlayVisible(true);
      }
    },
    onSelectToolIndex: (idx) => {
      const id = store.state.ownedTools[idx];
      if (id) ui.cb.onSelectToolId(id);
    },
    onTogglePause: () => {
      if (finaleCin.active || screenState === 'finale') return;
      if (artifactViewer?.isOpen()) { artifactViewer.close(); return; }
      if (fishing.isActive()) { exitFishing(); return; }
      if (drumKitActive) { exitDrumKit(); return; }
      if (galleryActive) { exitShootingGallery(false); return; }
      if (observatory?.isActive()) { closeObservatory(); return; }
      if (ui.isApiaryMinigameActive()) { ui.closeApiaryMinigame(); return; }
      if (photoModeActive && screenState === 'playing') { setPhotoMode(false); sound.play('ui_wood_click', { volume: 0.6 }); return; }
      if (screenState === 'playing') ui.cb.onOpenPause();
      else if (screenState === 'pause' || screenState === 'shop' || screenState === 'achievements' || screenState === 'barn' || screenState === 'radio' || screenState === 'amp' || screenState === 'mailbox' || screenState === 'shooting_gallery') ui.cb.onResumeGame();
      else if (screenState === 'settings') ui.cb.onCloseSettings();
      else if (screenState === 'coop') ui.cb.onCloseCoop();
    }
  });

  const _shadowSunDir = new THREE.Vector3(0.48, 0.72, 0.50).normalize();
  const _shadowRight = new THREE.Vector3();
  const _shadowUp = new THREE.Vector3();
  const _shadowWorldUp = new THREE.Vector3(0, 1, 0);
  const _shadowTarget = new THREE.Vector3();

  function updateSunShadowTransform(forceSunDir = false) {
    if (!sunLight || !playerCtrl) return;
    if (forceSunDir || (1 - _shadowSunDir.dot(_sunDir)) > 0.0006) {
      _shadowSunDir.copy(_sunDir).normalize();
    }
    if (!sunLight.castShadow) {
      sunLight.target.position.set(0, 0, 0);
      sunLight.position.copy(_shadowSunDir).multiplyScalar(95);
      return;
    }
    // Ортонормированный базис световой камеры для точного texel-snapping (убирает дрожание теней)
    _shadowRight.crossVectors(_shadowWorldUp, _shadowSunDir);
    if (_shadowRight.lengthSq() < 1e-5) _shadowRight.set(1, 0, 0);
    else _shadowRight.normalize();
    _shadowUp.crossVectors(_shadowSunDir, _shadowRight).normalize();

    const mapSize = Math.max(256, sunLight.shadow.mapSize.x || settings.shadowMapSize || 1024);
    const texelSize = (SHADOW_FRUSTUM_HALF * 2) / mapSize;
    const px = playerCtrl.position.x;
    const pz = playerCtrl.position.z;

    const u = Math.round((px * _shadowRight.x + pz * _shadowRight.z) / texelSize) * texelSize;
    const v = Math.round((px * _shadowUp.x + pz * _shadowUp.z) / texelSize) * texelSize;
    const d = px * _shadowSunDir.x + pz * _shadowSunDir.z;

    _shadowTarget.set(
      _shadowRight.x * u + _shadowUp.x * v + _shadowSunDir.x * d,
      _shadowRight.y * u + _shadowUp.y * v + _shadowSunDir.y * d,
      _shadowRight.z * u + _shadowUp.z * v + _shadowSunDir.z * d
    );
    sunLight.target.position.copy(_shadowTarget);
    sunLight.target.updateMatrixWorld();
    sunLight.position.set(
      _shadowTarget.x + _shadowSunDir.x * 95,
      _shadowTarget.y + _shadowSunDir.y * 95,
      _shadowTarget.z + _shadowSunDir.z * 95
    );
  }

  let adaptiveDprMult = 1.0;
  let adaptiveLowFpsAccum = 0;
  let adaptiveHighFpsAccum = 0;
  function getViewportSize() {
    const vv = window.visualViewport;
    const cw = container?.clientWidth || 0;
    const ch = container?.clientHeight || 0;
    const w = Math.max(1, Math.floor(cw || vv?.width || window.innerWidth || 1));
    const h = Math.max(1, Math.floor(ch || vv?.height || window.innerHeight || 1));
    return { w, h };
  }

  let lastViewportW = 0;
  let lastViewportH = 0;
  function applyEffectivePixelRatio(cfg = settings) {
    const { w, h } = getViewportSize();
    lastViewportW = w;
    lastViewportH = h;
    // v3.9.5: Честно применяем выбранную игроком «Чёткость картинки (DPR)» без скрытого урезания
    const userMaxDpr = Math.max(0.75, Math.min(2.5, Number(cfg.maxDpr) || 1.5));
    const effAdaptiveMult = cfg.adaptiveDpr ? adaptiveDprMult : 1.0;
    const dpr = Math.min(window.devicePixelRatio || 1, userMaxDpr) * (cfg.renderScale || 1.0) * effAdaptiveMult;
    rendererCtx.renderer.setPixelRatio(Math.max(0.5, dpr));
    rendererCtx.renderer.setSize(w, h, false);
  }

  function applyLiveGraphicsSettings(cfg, rebuildWheat = false) {
    adaptiveDprMult = 1.0;
    adaptiveLowFpsAccum = 0;
    adaptiveHighFpsAccum = 0;
    applyEffectivePixelRatio(cfg);
    if (useThrottledLegacyShadows && rendererCtx.renderer?.shadowMap) {
      rendererCtx.renderer.shadowMap.needsUpdate = true;
    }

    camera.fov = cfg.fov;
    lastAppliedFov = cfg.fov;
    camera.updateProjectionMatrix();

    outlineMgr.setConfig({ enabled: cfg.outlines, thickness: cfg.outlineThickness });
    wheatField.setOutlineEnabled(cfg.outlines, cfg.outlineThickness);
    wheatField.setWindQuality(cfg.windQuality);
    wheatField.setCloudShadowsEnabled(cfg.cloudShadows);
    farmWorld.setCloudShadowsEnabled(cfg.cloudShadows);
    const effParallaxPbr = (isBudgetMobileGpu && cfg.preset !== 'high' && cfg.preset !== 'ultra') ? false : Boolean(cfg.parallaxPbr);
    farmWorld.setParallaxPbrEnabled(effParallaxPbr);
    particles.setQuality(cfg.particles);
    rainSystem?.setQuality(cfg.particles);
    fireworksSystem?.setQuality(cfg.particles);
    if (cfg.weatherMode === 'rain') {
      weatherState.rainActive = true;
      weatherState.rainIntensity = Math.max(weatherState.rainIntensity, 0.85);
    } else if (cfg.weatherMode === 'clear') {
      weatherState.rainActive = false;
      weatherState.rainIntensity = 0;
    }
    farmWorld.setWeather(weatherState.rainIntensity);
    fishing?.setWeatherRain(weatherState.rainIntensity > 0.35);
    farmWorld.setCloudsVisible(cfg.clouds);
    postFx?.setEnabled(cfg.bloom);
    playerCtrl.sensitivity = cfg.sensitivity;

    const theme = cfg.timeOfDay === 'auto'
      ? farmWorld.applyDayCycleHour(gameHour, sunLight, hemiLight, scene.fog)
      : farmWorld.applyTimeOfDay(cfg.timeOfDay, sunLight, hemiLight, scene.fog);
    _sunDir.copy(theme.sunDir).normalize();
    updateSunShadowTransform(true);
    wheatField.setLightingTheme(_sunDir, theme.sunsetWarmth);
    fpRig?.setHeadlightsLevel(theme.eveningLevel || 0);
    remotePlayers?.setNightFactor(theme.eveningLevel || 0);

    playerCtrl.joystickScale = cfg.joystickSize || 1.0;
    playerCtrl.cameraShakeEnabled = cfg.cameraShake !== false;
    ui.applyUiScale(cfg.uiScale ?? 1.0);
    const enableMobile = cfg.mobileControlsMode === 'always' || (cfg.mobileControlsMode === 'auto' && isTouchDevice);
    ui.setMobileMode(enableMobile);
    ui.applyMobileControlTuning(cfg);

    if (rebuildWheat) {
      const keepHostGrid = coopSession?.connected && !coopSession.isHost && pendingHostFieldTargetCount > 0;
      if (!keepHostGrid) {
        wheatField.rebuild(WHEAT_DENSITY_COUNTS[cfg.wheatDensity] || 11000);
      }
    }
  }

  function updateGoldenSectorEvent(dt) {
    if (screenState !== 'playing') return;
    if (coopSession?.connected && !coopSession.isHost) return;
    if (goldenSector.active) {
      goldenSector.timeLeft -= dt;
      if (goldenSector.timeLeft <= 0) {
        goldenSector.active = false;
        goldenSector.cooldown = 52;
        ui.showToast('Золотой сектор угас');
      }
    } else {
      goldenSector.cooldown -= dt;
      if (goldenSector.cooldown <= 0) {
        const angle = Math.random() * Math.PI * 2;
        const dist = 28 + Math.random() * 44;
        goldenSector.x = Math.cos(angle) * dist;
        goldenSector.z = Math.sin(angle) * dist;
        goldenSector.active = true;
        goldenSector.timeLeft = 38;
        sound.play('ui_unlock');
        ui.showToast(`В поле появился Золотой сектор (×${GOLDEN_WHEAT_MULTIPLIER})! Ищи золотые частички!`, 'gold');
      }
    }
  }

  function tryMowNow(fromManualTap = false) {
    if (screenState !== 'playing') return;
    if (swingCooldownTimer > 0) {
      if (fromManualTap && swingCooldownTimer <= 0.17) mowBufferTimer = 0.17;
      return;
    }
    mowBufferTimer = 0;
    const tool = getToolById(store.state.equippedToolId);

    // Пешком проверяем заполнение рюкзака; техника косит напрямую в физические тюки!
    if (!tool.isVehicle && store.isBackpackFull()) {
      if (tool.mode === 'swing') {
        fpRig.triggerSwing(tool.swingCooldown);
        swingCooldownTimer = tool.swingCooldown;
      } else {
        swingCooldownTimer = 0.6;
      }
      sound.play('ui_failure');
      ui.showToast('Рюкзак полон — отнеси пшеницу в Пекарню', 'warn', 'bag_full');
      return;
    }

    const feverActive = comboCount >= 12;
    const feverCdMult = feverActive ? 0.80 : 1.0;
    const goldenRhythmMult = (tool.id === 'golden_scythe' && comboCount >= 6) ? 0.90 : 1.0;
    swingCooldownTimer = tool.swingCooldown * feverCdMult * goldenRhythmMult;
    if (tool.mode === 'swing') {
      const swingDur = swingCooldownTimer * 0.92;
      fpRig.triggerSwing(swingDur);
      sound.playMowSwing(tool.id);
      if (coopSession?.connected) coopSession.sendSwing(tool.id, swingDur);
      pendingSwingCut = { toolId: tool.id, feverActive };
      return;
    }

    executeMowCut(tool, feverActive);
  }

  function executeMowCut(tool, feverActive = false) {
    if (screenState !== 'playing') return;
    if (!tool.isVehicle && store.isBackpackFull()) {
      ui.showToast('Рюкзак полон — отнеси пшеницу в Пекарню', 'warn', 'bag_full');
      return;
    }

    playerCtrl.getForwardXZ(_fwd);
    const reachBonus = tool.isVehicle ? 0 : getHarvestReachBonus(store.state.upgrades);
    let reach = tool.reach + reachBonus;
    let halfW = tool.arcWidth * 0.5 + reachBonus * 0.5;

    if (tool.id === 'steel_scythe') {
      steelSwingCount = (steelSwingCount + 1) % 5;
      if (steelSwingCount === 0) halfW *= 1.15;
    } else {
      steelSwingCount = 0;
    }
    if (tool.id === 'brushcutter' && lastMoveMoving) {
      reach += 0.25;
      halfW += 0.18;
    }
    const artYieldMult = 1 + getArtifactBonus(store.state.foundArtifacts, 'yield');
    const yieldMult = getHarvestYieldMultiplier(store.state.upgrades, tool.id, store.state.season) * artYieldMult * (feverActive ? 1.2 : 1.0);

    let maxTufts = 999;
    if (!tool.isVehicle) {
      const remainingSpace = store.getCapacity() - store.state.wheatInBackpack;
      maxTufts = Math.max(1, Math.ceil(remainingSpace / Math.max(0.5, yieldMult)));
    }

    const res = wheatField.mowArea(
      playerCtrl.position.x,
      playerCtrl.position.z,
      _fwd.x,
      _fwd.z,
      reach,
      halfW,
      maxTufts,
      goldenSector
    );

    if (res.cutTufts > 0) {
      sound.playMowHit({ toolId: tool.id, cutCount: res.cutTufts, goldenCount: res.goldenTufts });
      comboCount = Math.min(99, comboCount + 1);
      comboTimer = 3.2;

      wheatField.triggerCutWave(res.sampleX, res.sampleZ, tool.isVehicle ? 1.25 : 1.0);

      if (!tool.isVehicle && (res.cutTufts >= 4 || res.goldenTufts > 0)) {
        hitStopTimer = 0.028;
      }
      if (coopSession?.connected && res.cutIndices?.length > 0) {
        coopSession.sendFieldCut(res.cutIndices, {
          x: res.sampleX,
          z: res.sampleZ,
          r: Math.max(tool.reach || 2.2, (tool.width || 1.6) * 0.65),
          fc: wheatField.count
        });
      }
      if (tool.isVehicle || tool.id === 'brushcutter') {
        fpRig.triggerMowVibration();
      } else {
        fpRig.triggerCutImpact(Math.min(1.8, res.cutTufts * 0.28));
      }

      const extraStalk = (tool.id === 'brushcutter' && lastMoveMoving && Math.random() < 0.08) ? 1 : 0;
      const rawGain = ((res.cutTufts - res.goldenTufts + extraStalk) + res.goldenTufts * GOLDEN_WHEAT_MULTIPLIER) * yieldMult;
      particles.spawnWheatBurst(res.sampleX, res.sampleZ, Math.min(28, 7 + res.cutTufts * 2));

      if (tool.isVehicle) {
        // Вся пшеница с трактора и комбайна идёт строго в физические тюки (не в рюкзак)
        store.recordVehicleWheatHarvested(rawGain);
        handleOrderCompletion(store.recordOrderProgress('harvest_wheat', rawGain));

        const baleSize = tool.baleSize || (tool.id === 'combine_harvester' ? WHEAT_PER_COMBINE_BALE : WHEAT_PER_TRACTOR_BALE);
        vehicleBaleAccum[tool.id] = (vehicleBaleAccum[tool.id] || 0) + rawGain;
        while (vehicleBaleAccum[tool.id] >= baleSize) {
          vehicleBaleAccum[tool.id] -= baleSize;
          const isHeavy = tool.id === 'combine_harvester';
          let actualBaleVal = baleSize;
          let denseTag = false;
          const hasBaler = tool.id === 'mini_tractor' && store.state.activeAttachmentId === 'baler';
          if (tool.id === 'mini_tractor') {
            tractorBaleCount = (tractorBaleCount + 1) % 4;
            if (tractorBaleCount === 0) {
              actualBaleVal = Math.round(baleSize * 1.15);
              denseTag = true;
            }
            if (hasBaler) {
              actualBaleVal = Math.round(actualBaleVal * 1.20);
              denseTag = true;
            }
          }
          const autoLoadedToTrailer = hasBaler && store.getTrailerCapacity() > store.getTrailerBales('mini_tractor').length;
          if (autoLoadedToTrailer) {
            store.getTrailerBales('mini_tractor').push(actualBaleVal);
            if (coopSession?.connected) {
              coopSession.sendTrailerLoad('mini_tractor', [actualBaleVal]);
            }
            sound.play('bale_pack', { volume: 0.82 });
            triggerHaptic(16);
            ui.showToast(`Пресс-подборщик: плотный тюк (+${actualBaleVal}) в прицеп!`, 'gold');
            continue;
          }
          const baleId = coopSession?.connected ? coopSession.nextBaleId() : null;
          farmWorld.spawnFieldBale(playerCtrl.position.x, playerCtrl.position.z, -_fwd.x, -_fwd.z, {
            baleId,
            wheatValue: actualBaleVal,
            isHeavy
          });
          if (coopSession?.connected) {
            coopSession.sendBaleSpawn({
              baleId,
              x: playerCtrl.position.x,
              z: playerCtrl.position.z,
              backX: -_fwd.x,
              backZ: -_fwd.z,
              wheatValue: actualBaleVal,
              isHeavy
            });
          }
          sound.play('tool_chop', { volume: 0.78 });
          triggerHaptic(16);
          ui.showToast(
            isHeavy
              ? `Комбайн сбросил тяжёлый тюк (${actualBaleVal} ед.)`
              : denseTag
                ? `Плотное прессование! Тюк на ${actualBaleVal} ед.`
                : `Трактор спрессовал тюк (${actualBaleVal} ед.)`,
            'gold',
            'bale_drop'
          );
        }
      } else {
        const added = store.addWheat(rawGain);
        if (added >= 1) {
          ui.spawnFloatingNumber(`+${Math.round(added)}`, false);
          handleOrderCompletion(store.recordOrderProgress('harvest_wheat', added));
        }
        if (store.isBackpackFull()) {
          ui.showToast('Рюкзак полон — отнеси пшеницу в Пекарню', 'warn', 'bag_full');
        }
      }

      if (res.goldenTufts > 0) {
        store.recordGoldenHarvest(res.goldenTufts);
        particles.spawnStarBurst(res.sampleX, 1.1, res.sampleZ, 12);
        triggerHaptic(14);
        ui.showToast(`Золотой колос ×${GOLDEN_WHEAT_MULTIPLIER} (+${Math.round(rawGain)})`, 'gold', 'gold_stalk');
        handleOrderCompletion(store.recordOrderProgress('golden_wheat', res.goldenTufts));
      }

      // Редкая находка артефакта в пшенице (до 8 уникальных предметов на витрине в хабе)
      if ((store.state.foundArtifacts?.length || 0) < 8) {
        const artChance = Math.min(0.055, res.cutTufts * 0.0042 + res.goldenTufts * 0.015);
        if (Math.random() < artChance) {
          const artRes = store.unlockRandomArtifact();
          if (artRes?.unlocked && artRes.artifact) {
            const foundArt = artRes.artifact;
            particles.spawnStarBurst(res.sampleX, 1.25, res.sampleZ, 22);
            farmWorld.setFoundArtifacts(store.state.foundArtifacts);
            sound.play('artifact_found');
            triggerHaptic([24, 32, 30]);
            ui.showToast(`Редкая находка: ${foundArt.name} (${foundArt.bonusText})!`, 'gold');
            persistFullSave();
          }
        }
      }
    }
  }

  function computeCurrentThrowLaunch(chargeNorm) {
    if (!playerCtrl || !heldBale) return null;
    camera.getWorldDirection(_throwAimDir);
    _throwOrigin.set(
      playerCtrl.position.x + _throwAimDir.x * 0.85,
      playerCtrl.position.y + 1.24 + _throwAimDir.y * 0.16,
      playerCtrl.position.z + _throwAimDir.z * 0.85
    );
    // Ищем ближайшего напарника в конусе броска для мягкого паса
    let bestPeer = null;
    if (coopSession?.connected && remotePlayers) {
      const peers = remotePlayers.getPeerTargets();
      let bestDist = Infinity;
      for (const peer of peers) {
        if (peer.inVehicle || peer.holdingBale) continue;
        const d = Math.hypot(peer.x - _throwOrigin.x, peer.z - _throwOrigin.z);
        if (d >= 2.8 && d <= 24.0 && d < bestDist) {
          bestDist = d;
          bestPeer = peer;
        }
      }
    }
    const res = computeBaleLaunch({
      origin: _throwOrigin,
      aimDir: _throwAimDir,
      playerVel: _playerVel,
      chargeNorm,
      isHeavy: heldBale.isHeavy,
      peerTarget: bestPeer
    });
    return {
      x: _throwOrigin.x,
      y: _throwOrigin.y,
      z: _throwOrigin.z,
      ...res,
      radius: heldBale.isHeavy ? 0.58 : 0.48
    };
  }

  function tryPickupBaleToHands() {
    if (screenState !== 'playing' || heldBale || !farmWorld || !playerCtrl) return false;
    const curTool = getToolById(store.state.equippedToolId);
    if (curTool.isVehicle) return false;
    const targetBale = nearBale || farmWorld.findNearestBale(playerCtrl.position, 3.8);
    if (!targetBale || !targetBale.active) return false;

    const info = farmWorld.hideBaleById(targetBale.baleId);
    if (!info) return false;
    heldBale = info;
    isChargingThrow = false;
    throwChargeTime = 0;
    fpRig?.setHeldBale({ visible: true, isHeavy: heldBale.isHeavy });
    sound.play('bale_pack', { volume: 0.85, pitch: 1.05 });
    ui.showToast('Тюк в руках! Держи [ЛКМ / F], чтобы бросить', '', 'bale_hold');
    if (coopSession?.connected) {
      coopSession.sendBaleHold({
        baleId: heldBale.baleId,
        wheatValue: heldBale.wheatValue,
        isHeavy: heldBale.isHeavy,
        holding: true
      });
    }
    return true;
  }

  function cancelBaleCharge() {
    if (!isChargingThrow) return;
    isChargingThrow = false;
    throwChargeTime = 0;
    throwTargetHint = '';
    fpRig?.setThrowCharge(0);
    farmWorld?.clearThrowArcPreview();
    ui.updateThrowHud({ visible: false });
  }

  function clearHeldBale({ dropToGround = false } = {}) {
    if (!heldBale) {
      cancelBaleCharge();
      return;
    }
    const prev = heldBale;
    heldBale = null;
    isChargingThrow = false;
    throwChargeTime = 0;
    throwTargetHint = '';
    fpRig?.setHeldBale({ visible: false });
    fpRig?.setThrowCharge(0);
    farmWorld?.clearThrowArcPreview();
    ui.updateThrowHud({ visible: false });
    if (coopSession?.connected) {
      coopSession.sendBaleHold({ baleId: prev.baleId, holding: false });
    }
    if (dropToGround && farmWorld && playerCtrl) {
      const fx = -Math.sin(playerCtrl.yaw);
      const fz = -Math.cos(playerCtrl.yaw);
      const dx = playerCtrl.position.x + fx * 1.4;
      const dz = playerCtrl.position.z + fz * 1.4;
      farmWorld.spawnFieldBale(dx, dz, fx, fz, {
        baleId: prev.baleId,
        wheatValue: prev.wheatValue,
        isHeavy: prev.isHeavy
      });
      if (coopSession?.connected) {
        coopSession.sendBaleSpawn({
          baleId: prev.baleId,
          x: dx,
          z: dz,
          backX: fx,
          backZ: fz,
          wheatValue: prev.wheatValue,
          isHeavy: prev.isHeavy
        });
      }
    }
  }

  function startBaleThrowCharge() {
    if (!heldBale || screenState !== 'playing' || isChargingThrow) return;
    isChargingThrow = true;
    throwChargeTime = 0;
  }

  function releaseBaleThrow() {
    if (!heldBale || !isChargingThrow) return;
    const chargeNorm = Math.min(1, throwChargeTime / BALE_PHYSICS.CHARGE_TIME);
    const launch = computeCurrentThrowLaunch(chargeNorm);
    const throwing = heldBale;
    heldBale = null;
    isChargingThrow = false;
    throwChargeTime = 0;
    throwTargetHint = '';
    fpRig?.setHeldBale({ visible: false });
    farmWorld?.clearThrowArcPreview();
    ui.updateThrowHud({ visible: false });
    if (!launch) return;

    throwSeqCounter += 1;
    const throwerId = coopSession?.connected ? coopSession.playerId : 'local';
    farmWorld.launchThrownBale({
      baleId: throwing.baleId,
      x: launch.x,
      y: launch.y,
      z: launch.z,
      vx: launch.vx,
      vy: launch.vy,
      vz: launch.vz,
      wx: launch.wx,
      wy: launch.wy,
      wz: launch.wz,
      wheatValue: throwing.wheatValue,
      isHeavy: throwing.isHeavy,
      throwerId,
      seq: throwSeqCounter
    });
    sound.play('mow_swing', { volume: 0.88, pitch: 0.78 + chargeNorm * 0.25 });
    if (coopSession?.connected) {
      coopSession.sendBaleThrow({
        baleId: throwing.baleId,
        x: launch.x,
        y: launch.y,
        z: launch.z,
        vx: launch.vx,
        vy: launch.vy,
        vz: launch.vz,
        wx: launch.wx,
        wy: launch.wy,
        wz: launch.wz,
        wheatValue: throwing.wheatValue,
        isHeavy: throwing.isHeavy,
        seq: throwSeqCounter
      });
    }
  }

  // Десктопное управление броском тюка (ЛКМ зажать/отпустить, ПКМ взять в руки, F отпустить)
  if (typeof window !== 'undefined') {
    window.addEventListener('mousedown', (e) => {
      if (screenState !== 'playing' || isTouchDevice || fishing.isActive() || drumKitActive || galleryActive) return;
      if (e.button === 0 && heldBale) {
        startBaleThrowCharge();
      } else if (e.button === 2 && !heldBale) {
        tryPickupBaleToHands();
      }
    });
    window.addEventListener('mouseup', (e) => {
      if (fishing.isActive() || drumKitActive || galleryActive) return;
      if (e.button === 0 && isChargingThrow && heldBale) {
        releaseBaleThrow();
      }
    });
    window.addEventListener('keyup', (e) => {
      if (e.code === 'KeyF' && isChargingThrow && heldBale) {
        releaseBaleThrow();
      }
    });
    window.addEventListener('contextmenu', (e) => {
      if (screenState === 'playing') e.preventDefault();
    });
  }

  const fishing = new FishingSystem();
  let fishingHoldActive = false;

  function enterFishing(seatIndex = 0) {
    if (fishing.isActive() || drumKitActive || galleryActive || observatory.isActive() || ui.isApiaryMinigameActive()) return;
    if (!store.state.fishing?.rodOwned) {
      ui.showToast('Сначала купи «Удочку рыбака» в Магазине (вкладка «Рыбалка»)!', 'warn');
      sound.play('ui_failure');
      return;
    }
    const occupiedSeats = remotePlayers?.getOccupiedFishingSeats?.() || {};
    if (occupiedSeats[seatIndex]) {
      ui.showToast('Этот стульчик занят напарником — садись на второй!', 'warn');
      sound.play('ui_failure');
      return;
    }
    const curTool = getToolById(store.state.equippedToolId);
    if (curTool.isVehicle) {
      exitVehicle();
    }
    setCruiseState(false, false);
    if (heldBale) {
      cancelBaleCharge();
      farmWorld.spawnFieldBale(playerCtrl.position.x, playerCtrl.position.z, 0, 0, {
        baleId: heldBale.baleId,
        wheatValue: heldBale.wheatValue,
        isHeavy: heldBale.isHeavy
      });
      heldBale = null;
      fpRig?.setHeldBale({ visible: false });
    }
    const seat = farmWorld.getFishingSeatTransform(seatIndex);
    fishing.sitDown(seatIndex, store.state.fishing?.tackle);
    fishingHoldActive = false;
    playerCtrl?.setEnabled(false);
    playerCtrl.position.set(seat.x, seat.y + 1.05, seat.z);
    if (fpRig?.root) fpRig.root.visible = false;
    farmWorld.setFishingSeatState(seatIndex, fishing.getRodState());
    ui.updateFishingHud(fishing.getHudSnapshot(), store.state.fishInventory || 0);
    sound.play('slot_tick');
    ui.showToast('Ты сел на стул рыбака! Нажми Пробел или ЛКМ, чтобы забросить удочку.', 'info');
  }

  function exitFishing() {
    if (!fishing.isActive()) return;
    const seatIndex = fishing.seatIndex;
    const seat = farmWorld.getFishingSeatTransform(seatIndex);
    farmWorld.setFishingSeatState(seatIndex, null);
    fishing.standUp();
    fishingHoldActive = false;
    const exitFloor = farmWorld.getFloorHeightAt(seat.exitX, seat.exitZ, false, 0.28);
    playerCtrl.position.set(seat.exitX, fpRig.getEyeHeight() + exitFloor, seat.exitZ);
    playerCtrl.yaw = seat.yaw + Math.PI;
    playerCtrl.pitch = -0.04;
    if (fpRig?.root) fpRig.root.visible = !heldBale;
    ui.updateFishingHud(null, store.state.fishInventory || 0);
    if (screenState === 'playing') {
      playerCtrl?.setEnabled(true);
      if (!isTouchDevice) playerCtrl?.requestPointerLock?.();
    }
    sound.play('slot_tick');
  }

  let drumKitActive = false;
  let drumKickPunch = 0;

  function hitDrum(piece) {
    if (!drumKitActive) return;
    sound.unlock();
    farmWorld.triggerDrumHit(piece);
    const hitsNow = store.recordDrumHit();
    if (hitsNow === 8 || hitsNow % 25 === 0) runAchievementCheck();
    sound.playDrum(piece);
    triggerHaptic(piece === 'kick' ? 22 : (piece === 'hat' || piece === 'ride' ? 8 : 14));
    if (coopSession?.connected) {
      coopSession.sendDrumHit(piece);
    }
    ui.flashDrumPad(piece);
    if (piece === 'kick') {
      drumKickPunch = 1.0;
    }
  }

  function enterDrumKit() {
    if (drumKitActive || galleryActive || fishing.isActive()) return;
    const mods = store.state.barn?.modules || [];
    if (!mods.includes('drum_kit')) {
      ui.showToast('Сначала купи «Винтажную ударную установку» в Магазине (вкладка «Музыка»)!', 'warn');
      sound.play('ui_failure');
      return;
    }
    const curTool = getToolById(store.state.equippedToolId);
    if (curTool.isVehicle) {
      exitVehicle();
    }
    setCruiseState(false, false);
    if (heldBale) {
      cancelBaleCharge();
      farmWorld.spawnFieldBale(playerCtrl.position.x, playerCtrl.position.z, 0, 0, {
        baleId: heldBale.baleId,
        wheatValue: heldBale.wheatValue,
        isHeavy: heldBale.isHeavy
      });
      heldBale = null;
      fpRig?.setHeldBale({ visible: false });
    }
    drumKitActive = true;
    drumKickPunch = 0;
    playerCtrl?.setEnabled(false);
    if (typeof document !== 'undefined' && document.pointerLockElement) {
      try { document.exitPointerLock?.(); } catch {}
    }
    const seat = farmWorld.getDrumKitSeatTransform();
    playerCtrl.position.set(seat.x, seat.y, seat.z);
    if (fpRig?.root) fpRig.root.visible = false;
    farmWorld.setDrumKitSeated(true);
    sound.unlock();
    sound.preloadDrumKit();
    const syncDrumAmp = () => {
      const hasAmp = Boolean(store.state.barn?.modules?.includes('guitar_amp_set'));
      ui.syncDrumKitAmpState(hasAmp, sound.getAmpState(), sound.getAmpTracks());
    };
    ui.updateDrumKitHud(true, {
      onHit: (piece) => hitDrum(piece),
      onExit: () => exitDrumKit(),
      onAmpToggle: () => {
        const next = sound.toggleAmpPlay();
        sound.play('ui_wood_click');
        if (next?.isPlaying) {
          store.recordAmpPlay();
          runAchievementCheck();
        }
        broadcastAmpStateIfBuiltin(next);
        syncDrumAmp();
      },
      onAmpNext: () => {
        const tracks = sound.getAmpTracks();
        if (!tracks.length) return;
        const cur = sound.getAmpState();
        const nextIdx = ((Number(cur?.trackIndex) || 0) + 1) % tracks.length;
        const next = sound.selectAmpTrack(nextIdx, true);
        sound.play('slot_tick');
        store.recordAmpPlay();
        runAchievementCheck();
        broadcastAmpStateIfBuiltin(next);
        syncDrumAmp();
      }
    });
    syncDrumAmp();
    sound.play('slot_tick');
    ui.showToast(
      isTouchDevice
        ? 'Ты за ударной установкой! Бей по пэдам внизу экрана.'
        : 'Ты за ударной установкой! Клавиши: Пробел, D, F, R, G, H, J, U (Esc — встать).',
      'info'
    );
  }

  function exitDrumKit() {
    if (!drumKitActive) return;
    drumKitActive = false;
    drumKickPunch = 0;
    farmWorld.setDrumKitSeated(false);
    const seat = farmWorld.getDrumKitSeatTransform();
    const exitFloor = farmWorld.getFloorHeightAt(seat.exitX, seat.exitZ, false, farmWorld.barnStage >= 1 ? 0.42 : 0);
    playerCtrl.position.set(seat.exitX, fpRig.getEyeHeight() + exitFloor, seat.exitZ);
    playerCtrl.yaw = seat.exitYaw;
    playerCtrl.pitch = -0.04;
    if (fpRig?.root) fpRig.root.visible = !heldBale;
    ui.updateDrumKitHud(false);
    if (screenState === 'playing') {
      playerCtrl?.setEnabled(true);
      if (!isTouchDevice) playerCtrl?.requestPointerLock?.();
    }
    sound.play('slot_tick');
  }

  const DRUM_KEY_MAP = {
    Space: 'kick',
    KeyD: 'hat',
    KeyF: 'snare',
    KeyR: 'crash',
    KeyG: 'tom_high',
    KeyH: 'tom_mid',
    KeyJ: 'tom_low',
    KeyU: 'ride'
  };

  window.addEventListener('keydown', (e) => {
    if (!drumKitActive || screenState !== 'playing') return;
    if (e.code === 'Escape' || e.code === 'KeyQ') {
      e.preventDefault();
      exitDrumKit();
      return;
    }
    const piece = DRUM_KEY_MAP[e.code];
    if (piece) {
      e.preventDefault();
      if (!e.repeat) hitDrum(piece);
    }
  });

  // ===== Ярмарочный тир «Меткий колос» + 3D-пробочное ружьё «ЯРМАРКА-72» (v4.5.0) =====
  let galleryActive = false;
  let galleryTimeLeft = SHOOTING_GALLERY_CONFIG.roundDurationSec;
  let galleryScore = 0;
  let galleryHits = 0;
  let galleryShots = 0;
  let galleryStreak = 0;
  let galleryMaxStreak = 0;
  let galleryFreePractice = false;
  let galleryShotCooldown = 0;
  let galleryRecoilT = 0;
  let galleryCameraKick = 0;
  let galleryShakeT = 0;
  let galleryRushAnnounced = false;
  let galleryAimX = typeof window !== 'undefined' ? window.innerWidth * 0.5 : 640;
  let galleryAimY = typeof window !== 'undefined' ? window.innerHeight * 0.48 : 340;
  let galleryAimNdcX = 0;
  let galleryAimNdcY = 0;
  const galleryRaycaster = new THREE.Raycaster();

  const corkRifle = buildCorkRifle450((opts) => new THREE.MeshStandardMaterial(opts));
  const rifleParts = corkRifle.userData?.rifleParts;
  if (rifleParts?.bodyGroup) {
    const bg = rifleParts.bodyGroup;
    const rDyn = [rifleParts.pumpGroup, rifleParts.corkGroup, rifleParts.stringMesh].filter((o) => o && o.parent === bg);
    for (const d of rDyn) bg.remove(d);
    mergeStaticGroupByMaterial(bg, { castShadowMinSize: 999, buildOutlineGeo: false, receiveShadow: false });
    for (const d of rDyn) {
      if (d !== rifleParts.stringMesh) {
        mergeStaticGroupByMaterial(d, { castShadowMinSize: 999, buildOutlineGeo: false, receiveShadow: false });
      }
      bg.add(d);
    }
  }
  corkRifle.traverse((o) => { if (o.isMesh) o.frustumCulled = false; });
  corkRifle.position.set(0.24, -0.22, -0.44);
  corkRifle.visible = false;
  camera.add(corkRifle);

  function getGalleryComboMult() {
    return Math.min(4, 1 + Math.floor(galleryStreak / 2));
  }

  function updateGalleryAim(clientX, clientY) {
    if (!galleryActive || typeof window === 'undefined') return;
    const rect = rendererCtx?.renderer?.domElement?.getBoundingClientRect?.();
    const left = rect ? rect.left : 0;
    const top = rect ? rect.top : 0;
    const vw = Math.max(1, rect ? rect.width : window.innerWidth);
    const vh = Math.max(1, rect ? rect.height : window.innerHeight);
    galleryAimX = Math.max(left + 16, Math.min(left + vw - 16, clientX));
    galleryAimY = Math.max(top + 16, Math.min(top + vh - 16, clientY));
    galleryAimNdcX = ((galleryAimX - left) / vw) * 2 - 1;
    galleryAimNdcY = -((galleryAimY - top) / vh) * 2 + 1;
    ui.updateGalleryHud(true, {
      timeLeft: galleryTimeLeft,
      score: galleryScore,
      comboMult: getGalleryComboMult(),
      aimX: galleryAimX,
      aimY: galleryAimY
    });
  }

  function startShootingGalleryRound() {
    if (galleryActive || drumKitActive || fishing.isActive() || observatory.isActive() || ui.isApiaryMinigameActive()) return;
    const curTool = getToolById(store.state.equippedToolId);
    if (curTool.isVehicle) exitVehicle(true);
    setCruiseState(false, false);
    if (heldBale) {
      cancelBaleCharge();
      farmWorld.spawnFieldBale(playerCtrl.position.x, playerCtrl.position.z, 0, 0, {
        baleId: heldBale.baleId,
        wheatValue: heldBale.wheatValue,
        isHeavy: heldBale.isHeavy
      });
      heldBale = null;
      fpRig?.setHeldBale({ visible: false });
    }
    const startRes = store.startShootingGalleryRound();
    galleryFreePractice = Boolean(startRes.isFreePractice);
    galleryActive = true;
    galleryTimeLeft = SHOOTING_GALLERY_CONFIG.roundDurationSec;
    galleryScore = 0;
    galleryHits = 0;
    galleryShots = 0;
    galleryStreak = 0;
    galleryMaxStreak = 0;
    galleryShotCooldown = 0;
    galleryRecoilT = 0;
    galleryCameraKick = 0;
    galleryShakeT = 0;
    galleryRushAnnounced = false;
    galleryAimX = window.innerWidth * 0.5;
    galleryAimY = window.innerHeight * 0.48;
    galleryAimNdcX = 0;
    galleryAimNdcY = 0;

    screenState = 'playing';
    ui.setScreen('playing');
    playerCtrl?.setEnabled(false);
    if (typeof document !== 'undefined' && document.pointerLockElement) {
      try { document.exitPointerLock?.(); } catch {}
    }
    const camTf = farmWorld.getShootingGalleryCameraTransform();
    playerCtrl.position.set(camTf.x, camTf.y, camTf.z);
    if (fpRig?.root) fpRig.root.visible = false;
    corkRifle.visible = true;
    applyCorkRifleAnim450(corkRifle, 0);
    farmWorld.resetShootingGallery();
    farmWorld.setShootingGalleryActive(true, 1.0, false);
    farmWorld.ringShootingGalleryBell();

    ui.updateGalleryHud(true, {
      timeLeft: galleryTimeLeft,
      score: 0,
      comboMult: 1,
      aimX: galleryAimX,
      aimY: galleryAimY
    });
    sound.unlock();
    sound.play('slot_tick');
    persistFullSave();
  }

  function fireGalleryShot(clientX, clientY) {
    if (!galleryActive || galleryShotCooldown > 0) return;
    updateGalleryAim(clientX, clientY);
    galleryShots += 1;
    const rifleSpec = getShootingGalleryRifleSpec(store.state.shootingGallery?.rifleLevel || 0);
    galleryShotCooldown = rifleSpec.cooldownSec;
    galleryRecoilT = 0.001;
    galleryCameraKick = rifleSpec.recoilMult;
    sound.unlock();
    sound.play('harvest_pluck', { volume: 0.82, pitch: 1.05 + Math.random() * 0.1 });

    camera.updateMatrixWorld(true);
    galleryRaycaster.setFromCamera(new THREE.Vector2(galleryAimNdcX, galleryAimNdcY), camera);
    const res = farmWorld.hitTestShootingGalleryRay(galleryRaycaster);
    const isRush = galleryTimeLeft <= 10;
    if (res.hit && res.target) {
      const t = res.target;
      if (t.penalty) {
        galleryScore = Math.max(0, galleryScore + t.points);
        galleryStreak = 0;
        galleryShakeT = 0.32;
        sound.play('ui_failure', { volume: 0.88 });
        ui.flashGalleryHit(galleryAimX, galleryAimY, `${t.points} ${t.label}`, true);
      } else {
        galleryStreak += 1;
        if (galleryStreak > galleryMaxStreak) galleryMaxStreak = galleryStreak;
        galleryHits += 1;
        const mult = getGalleryComboMult();
        const rushBoost = isRush ? 1.25 : 1.0;
        let gained = Math.round(t.points * mult * rushBoost * rifleSpec.scoreMult);
        const streakBonus = (galleryStreak > 0 && galleryStreak % 5 === 0) ? 40 : 0;
        gained += streakBonus;
        galleryScore += gained;
        if (t.kind === 'rooster' || t.kind === 'mole' || streakBonus > 0) {
          sound.play('coin_pouch', { volume: 0.92, pitch: 1.15 });
        } else if (t.kind === 'duck') {
          sound.play('ui_currency', { volume: 0.85, pitch: 1.08 + Math.min(0.24, galleryStreak * 0.03) });
        } else {
          sound.play('ui_wood_click', { volume: 0.9, pitch: 1.04 + Math.min(0.20, galleryStreak * 0.025) });
        }
        if (res.point) {
          particles?.spawnStarBurst(res.point.x, res.point.y, res.point.z, t.kind === 'rooster' || streakBonus > 0 ? 16 : 8);
        }
        const tag = streakBonus > 0 ? `СЕРИЯ ${galleryStreak}! +${gained}` : `+${gained}${mult > 1 ? ` ×${mult}` : ''}`;
        ui.flashGalleryHit(galleryAimX, galleryAimY, tag, false, t.kind === 'rooster' || streakBonus > 0);
      }
      triggerHaptic(t.penalty ? [28, 22] : 12);
    } else {
      galleryStreak = 0;
      ui.flashGalleryHit(galleryAimX, galleryAimY, 'МИМО', false, false, true);
    }

    ui.updateGalleryHud(true, {
      timeLeft: galleryTimeLeft,
      score: galleryScore,
      comboMult: getGalleryComboMult(),
      streak: galleryStreak,
      rushMode: isRush,
      aimX: galleryAimX,
      aimY: galleryAimY
    });
  }

  window.addEventListener('keydown', (e) => {
    if (!galleryActive) return;
    if (e.code === 'Space' && !e.repeat) {
      e.preventDefault();
      fireGalleryShot(galleryAimX, galleryAimY);
    }
  });

  function exitShootingGallery(completed = false) {
    if (!galleryActive) return;
    galleryActive = false;
    galleryRushAnnounced = false;
    galleryCameraKick = 0;
    galleryShakeT = 0;
    corkRifle.visible = false;
    farmWorld.setShootingGalleryActive(false, 1.0, false);
    ui.updateGalleryHud(false);

    const camTf = farmWorld.getShootingGalleryCameraTransform();
    playerCtrl.position.set(camTf.exitX, fpRig.getEyeHeight(), camTf.exitZ);
    playerCtrl.yaw = camTf.exitYaw;
    playerCtrl.pitch = -0.04;
    if (fpRig?.root) fpRig.root.visible = !heldBale;

    if (completed) {
      farmWorld.ringShootingGalleryBell();
      const result = store.finishShootingGalleryRound({
        score: galleryScore,
        hits: galleryHits,
        shots: galleryShots,
        maxStreak: galleryMaxStreak,
        isFreePractice: galleryFreePractice
      });
      farmWorld.syncShootingGalleryTrophy(store.state.shootingGallery?.bestTier);
      if (result.orderRes?.urgentCompleted) {
        sound.play('order_complete');
        ui.showToast(`Срочный заказ выполнен! +${result.orderRes.urgentReward} монет`, 'gold');
      }
      if (coopSession?.connected) {
        coopSession.sendGalleryScore({
          score: result.score,
          bestScore: store.state.shootingGallery?.bestScore || result.score,
          tierId: store.state.shootingGallery?.bestTier || result.tier?.id || '',
          name: coopSession.playerName || settings.coopName || 'Фермер'
        });
      }
      runAchievementCheck();
      persistFullSave();
      sound.play(result.tier ? (result.tier.id === 'gold' ? 'level_up' : 'order_complete') : 'ui_menu_open');
      screenState = 'shooting_gallery';
      playerCtrl?.setEnabled(false);
      ui.setScreen('shooting_gallery');
      ui.renderGalleryModal(store.state, result, getCoopGalleryLeaderboard());
    } else {
      if (screenState === 'playing') {
        playerCtrl?.setEnabled(true);
        if (!isTouchDevice) playerCtrl?.requestPointerLock?.();
      }
      sound.play('ui_cancel');
    }
  }

  window.addEventListener('keydown', (e) => {
    if (!fishing.isActive() || screenState !== 'playing') return;
    if (e.code === 'KeyQ') {
      e.preventDefault();
      exitFishing();
      return;
    }
    if (e.code === 'Space' || e.code === 'KeyE') {
      e.preventDefault();
      if (!e.repeat && fishing.phase !== 'reeling') {
        const act = fishing.triggerAction();
        if (act === 'cast') sound.play('slot_tick');
        else if (act === 'hooked') sound.play('harvest_pluck');
        else if (act === 'early_pull') sound.play('slot_tick');
      }
      fishingHoldActive = true;
    }
  });
  window.addEventListener('keydown', (e) => {
    if (ui.isApiaryMinigameActive() && e.code === 'Space') {
      e.preventDefault();
      if (!e.repeat) ui.handleApiaryKeyDown(true);
    }
  });
  window.addEventListener('keyup', (e) => {
    if (e.code === 'Space' || e.code === 'KeyE') {
      fishingHoldActive = false;
      if (ui.isApiaryMinigameActive() && e.code === 'Space') {
        ui.handleApiaryKeyDown(false);
      }
    }
  });
  window.addEventListener('mousedown', (e) => {
    if (!fishing.isActive() || screenState !== 'playing' || e.button !== 0) return;
    if (e.target && e.target.closest && e.target.closest('button')) return;
    fishingHoldActive = true;
    if (fishing.phase !== 'reeling') {
      const act = fishing.triggerAction();
      if (act === 'cast') sound.play('slot_tick');
      else if (act === 'hooked') sound.play('harvest_pluck');
    }
  });
  window.addEventListener('mouseup', () => {
    fishingHoldActive = false;
  });

  function handleInteract() {
    if (screenState !== 'playing' || finaleCin.active) return;

    if (nearStation === 'barn') {
      screenState = 'barn';
      playerCtrl?.setEnabled(false);
      ui.setScreen('barn');
      ui.renderBarn(store.state);
      sound.play('ui_menu_open');
      return;
    }
    if (nearStation === 'fishing_chair_1' || nearStation === 'fishing_chair_2') {
      enterFishing(nearStation === 'fishing_chair_2' ? 1 : 0);
      return;
    }
    if (nearStation === 'apiary') {
      const ap = store.state.apiary || { hiveCount: 0, hives: [] };
      if ((ap.hiveCount || 0) <= 0) {
        screenState = 'shop';
        playerCtrl?.setEnabled(false);
        ui.shopTab = 'recipes';
        ui.setScreen('shop');
        ui.renderShop(store.state);
        sound.play('ui_menu_open');
        return;
      }
      const readyIdx = (ap.hives || []).findIndex((h) => h && h.ready);
      if (readyIdx >= 0) {
        setCruiseState(false, false);
        playerCtrl?.setEnabled(false);
        ui.openApiaryMinigame(readyIdx, (hIdx, success) => {
          playerCtrl?.setEnabled(screenState === 'playing');
          if (!isTouchDevice && screenState === 'playing') playerCtrl?.requestPointerLock();
          if (coopSession && !coopSession.isHost) {
            if (!coopSession.connected) {
              ui.showToast('Переподключение к комнате... попробуй ещё раз через секунду', 'warn');
              return;
            }
            coopSession.requestApiaryHarvest(hIdx, success);
            return;
          }
          const res = store.resolveHiveHarvest(hIdx, success);
          syncWorldProgressionVisuals();
          persistFullSave();
          if (res.ok && res.harvested) {
            sound.play('ui_success');
            triggerHaptic([16, 26, 20]);
            ui.spawnFloatingNumber('+1 мёд!', true);
            ui.showToast(`Собрана 1 банка мёда! (В запасе: ${res.totalHoney})`, 'gold');
            if (res.orderRes?.urgentCompleted) {
              sound.play('order_complete');
              triggerHaptic([22, 32, 28]);
              ui.showToast(`Срочный заказ на мёд выполнен! +${res.orderRes.urgentReward} монет`, 'gold');
            }
          } else {
            sound.play('ui_failure');
            triggerHaptic([32, 24, 32]);
            ui.showToast('Пчёлы разволновались! Улей закрылся на 90 сек.', 'warn');
          }
        }, () => {
          playerCtrl?.setEnabled(screenState === 'playing');
          if (!isTouchDevice && screenState === 'playing') playerCtrl?.requestPointerLock();
        });
      } else {
        let minLeft = 90;
        for (const h of ap.hives || []) {
          minLeft = Math.min(minLeft, Math.max(1, Math.ceil(90 - (Number(h?.progress) || 0))));
        }
        sound.play('slot_tick');
        ui.showToast(`Ульи ещё наполняются — ближайший будет готов через ~${minLeft} сек.`, 'info');
      }
      return;
    }
    if (nearStation === 'radio') {
      screenState = 'radio';
      playerCtrl?.setEnabled(false);
      ui.setScreen('radio');
      ui.renderRadioModal(sound.getRadioState(), sound.getRadioTracks());
      sound.play('ui_menu_open');
      return;
    }
    if (nearStation === 'observatory') {
      openObservatory();
      return;
    }
    if (nearStation === 'mailbox' && !drumKitActive && !fishing.isActive() && !galleryActive) {
      cancelBaleCharge();
      store.syncMailboxArrivals();
      screenState = 'mailbox';
      playerCtrl?.setEnabled(false);
      syncMailboxDoorState();
      coopSession?.sendMailboxState(true);
      ui.setScreen('mailbox');
      const letters = store.getUnlockedMailboxLetters();
      const readIds = store.state.mailbox?.readIds || [];
      ui.renderMailboxModal(letters, readIds, (letterId) => {
        store.markMailboxLetterRead(letterId);
        farmWorld?.setMailboxHasUnread(store.getUnreadMailboxCount() > 0);
      });
      farmWorld?.setMailboxHasUnread(store.getUnreadMailboxCount() > 0);
      sound.play('ui_menu_open');
      return;
    }
    if (nearStation === 'hub_clock') {
      const nextColorId = store.cycleHubClockColor();
      farmWorld?.setHubClockColor(nextColorId);
      farmWorld?.triggerHubClockRing(1.1);
      const colorMeta = getHubClockColorById(nextColorId);
      const timeStr = formatGameClock(gameHour);
      sound.play('slot_tick', { volume: 0.72, pitch: 1.05 });
      sound.play('oven_ready', { volume: 0.42, pitch: 1.28 });
      triggerHaptic([12, 18]);
      ui.showToast(`Будильник «Колос» (${timeStr}) — цвет: ${colorMeta.name}`, 'gold', 'hub_clock');
      persistFullSave();
      return;
    }
    if (heldBale) {
      // Если игрок держит тюк и нажал [E] у Пекарни — сдаём прямо в пекарню, иначе в мешок!
      if (nearStation === 'bakery') {
        const val = heldBale.wheatValue || WHEAT_PER_TRACTOR_BALE;
        const bid = heldBale.baleId;
        heldBale = null;
        isChargingThrow = false;
        fpRig?.setHeldBale({ visible: false });
        farmWorld?.clearThrowArcPreview();
        ui.updateThrowHud({ visible: false });
        store.state.bakeryHopperWheat += val;
        if (coopSession?.connected) {
          coopSession.sendBaleHold({ baleId: bid, holding: false });
          coopSession.sendBakeryDeposit(val, 1, null);
        }
        sound.play('ui_success', { volume: 0.75 });
        ui.spawnFloatingNumber(`+${val} в пекарню!`);
        ui.showToast(`Тюк сдан в пекарню! +${val} зёрен`, 'gold');
        runAchievementCheck();
        persistFullSave();
        return;
      }
      const res = store.pickupBale(heldBale.wheatValue || WHEAT_PER_TRACTOR_BALE);
      if (res.ok) {
        const bid = heldBale.baleId;
        heldBale = null;
        isChargingThrow = false;
        fpRig?.setHeldBale({ visible: false });
        farmWorld?.clearThrowArcPreview();
        ui.updateThrowHud({ visible: false });
        if (coopSession?.connected) {
          coopSession.sendBaleHold({ baleId: bid, holding: false });
        }
        sound.play('bag_zip', { volume: 0.8 });
        ui.showToast(`Тюк убран в мешок (+${res.addedWheat} зёрен)`);
        persistFullSave();
      } else {
        ui.showToast('Мешок полон — брось тюк в Пекарню или другу!', 'warn');
      }
      return;
    }
    if (nearStation === 'barn_drum_kit') {
      store.markMailboxMusicPlayed();
      enterDrumKit();
      return;
    }
    if (nearStation === 'barn_amp') {
      store.markMailboxMusicPlayed();
      screenState = 'amp';
      playerCtrl?.setEnabled(false);
      ui.setScreen('amp');
      ui.renderAmpModal(sound.getAmpState(), sound.getAmpTracks());
      sound.play('ui_menu_open');
      return;
    }
    if (nearStation === 'shooting_gallery') {
      screenState = 'shooting_gallery';
      playerCtrl?.setEnabled(false);
      ui.setScreen('shooting_gallery');
      ui.renderGalleryModal(store.state, null, getCoopGalleryLeaderboard());
      sound.play('ui_menu_open');
      return;
    }
    if (nearStation === 'barn_workbench') {
      screenState = 'shop';
      playerCtrl?.setEnabled(false);
      ui.setShopTab('attachments');
      ui.setScreen('shop');
      ui.renderShop(store.state);
      sound.play('shop_open');
      return;
    }
    if (nearStation === 'achievements' || nearStation === 'artifacts') {
      ui.cb.onOpenAchievements(nearStation === 'artifacts' ? 'artifacts' : 'summary');
      return;
    }

    if (nearStation === 'sandcastle_intact' && farmWorld?.sandcastle) {
      if (farmWorld.smashSandcastle(particles)) {
        sound.playLand('dirt');
        ui.showToast('Бах! Песочный замок разлетелся в песок!', 'gold');
      }
      return;
    }
    if (nearStation === 'sandcastle_ruined' && farmWorld?.sandcastle) {
      if (farmWorld.rebuildSandcastle(particles)) {
        if (coopSession?.connected) coopSession.sendSandcastleState(true);
        sound.playLand('grass');
        ui.showToast('Песочный замок снова построен!', 'info');
      }
      return;
    }

    if (nearStation === 'field_treasure' && nearTreasure) {
      if (coopSession && !coopSession.isHost && !coopSession.connected) {
        ui.showToast('Переподключение к комнате... подожди секунду', 'warn');
        return;
      }
      if (coopSession?.connected && !coopSession.isHost) {
        coopSession.requestTreasurePickup(nearTreasure.idx, nearTreasure.coins);
        return;
      }
      const reward = farmWorld.collectTreasure(nearTreasure);
      if (reward) {
        if (coopSession?.connected && coopSession.isHost) {
          coopSession.requestTreasurePickup(nearTreasure.idx, reward.coins);
        }
        store.collectFieldTreasure(reward.coins);
        sound.play('coin_pouch');
        sound.play('ui_success', { volume: 0.7 });
        particles.spawnStarBurst(reward.x, 0.9, reward.z, 18);
        ui.spawnFloatingNumber(`+${reward.coins}`, true);
        ui.showToast(`Найден сундук в пшенице! +${reward.coins} монет`, 'gold');
        runAchievementCheck();
        persistFullSave();
      }
      return;
    }

    if (nearStation === 'field_bale' && nearBale) {
      const curTool = getToolById(store.state.equippedToolId);
      if (curTool.isVehicle) {
        ui.showToast('Сначала выйди из техники [F], чтобы поднять тюк', 'warn', 'exit_for_bale');
        return;
      }
      const baleVal = nearBale.wheatValue || WHEAT_PER_TRACTOR_BALE;
      const res = store.pickupBale(baleVal);
      const maxBales = store.getMaxBales();
      if (res.ok) {
        const pickedId = nearBale.baleId;
        const pos = farmWorld.pickupBale(nearBale);
        if (coopSession?.connected && pickedId) {
          coopSession.requestBalePickup(pickedId, baleVal);
        }
        if (pos) particles.spawnStarBurst(pos.x, pos.y + 0.3, pos.z, 10);
        sound.play('harvest_soft');
        fpRig?.setCarriedBales(store.state.carriedBales);
        ui.showToast(`Поднят тюк на ${baleVal} ед. (${res.carriedBales}/${maxBales})`, 'gold');
        persistFullSave();
      } else {
        sound.play('ui_failure');
        ui.showToast(`Можно нести не больше ${maxBales} тюков за раз!`, 'warn');
      }
      return;
    }

    if (nearStation === 'vehicle_trailer' && nearTrailer) {
      const beforeLen = store.getTrailerBales(nearTrailer.vehicleId).length;
      const res = store.loadCarriedBalesToTrailer(nearTrailer.vehicleId);
      if (res.ok) {
        if (coopSession?.connected) {
          const addedVals = store.getTrailerBales(nearTrailer.vehicleId).slice(beforeLen);
          coopSession.sendTrailerLoad(nearTrailer.vehicleId, addedVals);
        }
        sound.play('bale_pack');
        fpRig?.setCarriedBales(store.state.carriedBales);
        particles.spawnStarBurst(nearTrailer.x, 1.35, nearTrailer.z, 12);
        ui.showToast(`Погружено ${res.moved} тюк. в прицеп (${res.trailerCount}/${res.trailerCap})`, 'gold');
        persistFullSave();
      } else if (res.reason === 'trailer_full') {
        ui.showToast(`Прицеп полон (${res.trailerCount}/${res.trailerCap} тюк.) — вези в Пекарню!`, 'warn');
      } else {
        ui.showToast('Сначала подбери тюки с поля, чтобы погрузить в прицеп', 'warn');
      }
      return;
    }

    if (nearStation === 'parked_tractor' || nearStation === 'parked_combine') {
      const targetToolId = nearStation === 'parked_tractor' ? 'mini_tractor' : 'combine_harvester';
      if (coopSession?.connected && coopSession.isVehicleLockedByOther(targetToolId)) {
        ui.showToast('Этой техникой сейчас управляет друг', 'warn');
        return;
      }
      if (store.state.ownedTools.includes(targetToolId)) {
        const curTool = getToolById(store.state.equippedToolId);
        if (coopSession?.connected && curTool.isVehicle && curTool.id !== targetToolId) {
          coopSession.requestVehicleLock(curTool.id, false, {
            x: playerCtrl.position.x,
            z: playerCtrl.position.z,
            yaw: playerCtrl.yaw
          });
        }
        if (curTool.isVehicle && curTool.id !== targetToolId) {
          store.setParkedVehicleTransform(curTool.id, {
            x: playerCtrl.position.x,
            z: playerCtrl.position.z,
            yaw: playerCtrl.yaw
          });
        }
        const vPos = farmWorld.getParkedVehicleWorldPos(targetToolId);
        if (vPos) {
          playerCtrl.position.x = vPos.x;
          playerCtrl.position.z = vPos.z;
          playerCtrl.yaw = vPos.yaw;
          playerCtrl.velX = 0;
          playerCtrl.velZ = 0;
        }
        store.state.equippedToolId = targetToolId;
        if (coopSession?.connected) {
          coopSession.requestVehicleLock(targetToolId, true, {
            x: playerCtrl.position.x,
            z: playerCtrl.position.z,
            yaw: playerCtrl.yaw
          });
        }
        sound.play('bag_zip');
        fpRig?.equip(targetToolId);
        syncWorldProgressionVisuals();
        persistFullSave();
        ui.showToast(`Вы сели за руль: ${getToolById(targetToolId).name}`, 'gold');
      }
      return;
    }

    if (nearStation === 'bakery') {
      if (coopSession && !coopSession.isHost && !coopSession.connected) {
        ui.showToast('Переподключение к комнате... подожди секунду', 'warn');
        return;
      }
      const isCoopGuest = Boolean(coopSession?.connected && !coopSession.isHost);
      const depositedWheat = store.depositWheatToBakery();
      const depositedBales = store.depositBalesToBakery();
      const curToolForBakery = getToolById(store.state.equippedToolId);
      const unloadedTrailer = curToolForBakery.isVehicle
        ? store.unloadTrailerToBakery(curToolForBakery.id)
        : { bales: 0, wheatAdded: 0 };
      const totalDeposited = depositedWheat + depositedBales.wheatAdded + unloadedTrailer.wheatAdded;

      if (isCoopGuest) {
        if (depositedWheat + depositedBales.wheatAdded > 0) {
          coopSession.sendBakeryDeposit(depositedWheat + depositedBales.wheatAdded, depositedBales.bales, null);
        }
        if (unloadedTrailer.bales > 0) {
          coopSession.sendBakeryDeposit(unloadedTrailer.wheatAdded, unloadedTrailer.bales, curToolForBakery.id);
        }
      }

      const guestRequestedSell = Boolean(isCoopGuest && store.state.bakeryReadyLoaves > 0);
      const sold = isCoopGuest ? { loaves: 0, coins: 0, priceEach: 0 } : store.sellReadyBread();
      if (guestRequestedSell) {
        coopSession.requestBakerySell();
      }

      _playerHandPos.set(playerCtrl.position.x, playerCtrl.position.y - 0.35, playerCtrl.position.z);

      if (totalDeposited > 0) {
        sound.play('craft_tap');
        farmWorld.getBakeryHopperWorldPosition(_hopperPos);
        particles.spawnArcTransfer('wheat', _playerHandPos, _hopperPos, Math.min(12, Math.max(4, Math.ceil(totalDeposited / 6))));
      }

      if (sold.coins > 0) {
        sound.play('ui_sell');
        sound.play('coin_pouch', { volume: 0.8 });
        farmWorld.getBakeryCounterWorldPosition(_counterPos);
        particles.spawnArcTransfer('coin', _counterPos, _playerHandPos, Math.min(12, Math.max(4, sold.loaves * 2)));
        particles.spawnStarBurst(_counterPos.x, _counterPos.y, _counterPos.z, 16);
        ui.spawnFloatingNumber(`+${sold.coins}`, true);
        handleOrderCompletion(store.recordOrderProgress('sell_bread', sold.loaves));
      }

      if (totalDeposited > 0 && sold.coins > 0) {
        ui.showToast(`Засыпано ${totalDeposited} · Продано ${sold.loaves} (+${sold.coins} монет)`, 'gold');
      } else if (totalDeposited > 0) {
        const allBalesDep = depositedBales.bales + unloadedTrailer.bales;
        const bTxt = allBalesDep > 0 ? ` (${allBalesDep} тюк.)` : '';
        ui.showToast(`Засыпано ${totalDeposited}${bTxt} в печь`, 'gold');
      } else if (sold.coins > 0) {
        ui.showToast(`Продано ${sold.loaves} хлеба по ${sold.priceEach}/шт (+${sold.coins} монет)`, 'gold');
      } else if (!guestRequestedSell) {
        sound.play('ui_failure');
        ui.showToast(`Принеси пшеницу или тюки с поля (от ${WHEAT_PER_LOAF} ед.)`, 'warn');
      }
      runAchievementCheck();
      persistFullSave();
    } else if (nearStation === 'shop') {
      ui.cb.onOpenShop();
    }
  }

  applyLiveGraphicsSettings(settings, false);
  ui.syncSettingsControls(settings);
  ui.setReady({ backendLabel: rendererCtx.backendLabel, hasSave: hasExistingSave });
  ui.setScreen('menu');

  const handleViewportResize = () => {
    if (window.scrollX !== 0 || window.scrollY !== 0) {
      window.scrollTo(0, 0);
    }
    const { w, h } = getViewportSize();
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    applyEffectivePixelRatio(settings);
  };
  window.addEventListener('resize', handleViewportResize);
  document.addEventListener('fullscreenchange', () => {
    handleViewportResize();
    setTimeout(handleViewportResize, 140);
  });
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', handleViewportResize);
    window.visualViewport.addEventListener('scroll', () => {
      if (window.scrollX !== 0 || window.scrollY !== 0) window.scrollTo(0, 0);
    });
  }
  if (typeof ResizeObserver !== 'undefined' && container) {
    new ResizeObserver(handleViewportResize).observe(container);
  }
  window.addEventListener('orientationchange', () => {
    setTimeout(handleViewportResize, 120);
    setTimeout(handleViewportResize, 360);
  });
  // Блокируем случайный браузерный pinch-zoom двумя пальцами во время игры на Firefox Android
  document.addEventListener('touchmove', (e) => {
    if (e.touches && e.touches.length > 1 && screenState === 'playing') {
      e.preventDefault();
    }
  }, { passive: false });

  const handleAppExit = () => {
    if (coopSession?.connected) coopSession.sendBye();
    persistFullSave();
  };
  window.addEventListener('beforeunload', handleAppExit);
  window.addEventListener('pagehide', handleAppExit);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      obsActivePointerId = null;
      if (observatory.isActive()) observatory.cancelInputs();
      fishingHoldActive = false;
      cancelBaleCharge();
      persistFullSave();
    }
  });

  rendererCtx.setAnimationLoop((nowMs) => {
    const vpNow = getViewportSize();
    if (vpNow.w !== lastViewportW || vpNow.h !== lastViewportH) {
      handleViewportResize();
    }
    const rawDt = Math.min(0.05, Math.max(0.001, (nowMs - lastFrameMs) / 1000));
    lastFrameMs = nowMs;

    const instFps = 1 / rawDt;
    fpsSmooth = fpsSmooth * 0.92 + instFps * 0.08;
    // Мягкий адаптивный DPR: сбавляет только при просадке < 44 FPS на 2+ сек и возвращает при > 56 FPS
    if (screenState === 'playing') {
      const lowFpsThresh = isTouchDevice ? 22 : 44;
      const dprFloor = isTouchDevice ? 0.90 : 0.76;
      const lowFpsWait = isTouchDevice ? 3.0 : 2.0;
      if (fpsSmooth < lowFpsThresh) {
        adaptiveLowFpsAccum += rawDt;
        adaptiveHighFpsAccum = 0;
        if (adaptiveLowFpsAccum >= lowFpsWait && adaptiveDprMult > dprFloor) {
          adaptiveDprMult = Math.max(dprFloor, +(adaptiveDprMult - 0.10).toFixed(2));
          adaptiveLowFpsAccum = 0;
          applyEffectivePixelRatio(settings);
        }
      } else if (fpsSmooth > 52 && adaptiveDprMult < 1.0) {
        adaptiveHighFpsAccum += rawDt;
        adaptiveLowFpsAccum = 0;
        if (adaptiveHighFpsAccum >= 3.0) {
          adaptiveDprMult = Math.min(1.0, +(adaptiveDprMult + 0.06).toFixed(2));
          adaptiveHighFpsAccum = 0;
          applyEffectivePixelRatio(settings);
        }
      } else {
        adaptiveLowFpsAccum = Math.max(0, adaptiveLowFpsAccum - rawDt * 0.5);
        adaptiveHighFpsAccum = Math.max(0, adaptiveHighFpsAccum - rawDt * 0.5);
      }
    }

    let dt = rawDt;
    if (hitStopTimer > 0) {
      hitStopTimer = Math.max(0, hitStopTimer - rawDt);
      dt = rawDt * 0.18;
    }

    elapsed += dt;

    // Хост (или одиночная игра) тикает общую пекарню и рынок; гость получает их в world_delta
    if (!coopSession?.connected || coopSession.isHost) {
      const marketStep = store.stepMarket(rawDt);
      if (marketStep.changed && screenState === 'playing') {
        const pct = Math.round((marketStep.market.multiplier - 1) * 100);
        const sign = pct > 0 ? `+${pct}%` : pct < 0 ? `${pct}%` : 'обычная';
        const mLbl = marketStep.market.label || ''; ui.showToast((/^рынок\b/i.test(mLbl) ? `${mLbl} (${sign})` : `Рынок: ${mLbl} (${sign})`), pct > 0 ? 'gold' : '');
      }

      const hasFlowerBeds = Array.isArray(store.state.cosmetics?.ownedDecor) && store.state.cosmetics.ownedDecor.includes('flower_beds');
      const clearedPctNow = wheatField ? wheatField.getClearedPercent() : 0;
      const isNightOrRain = Boolean((farmWorld?._eveningLevel || 0) > 0.55 || (weatherState.rainIntensity > 0.35));
      store.tickApiary(rawDt, { hasFlowerBeds, clearedPercent: clearedPctNow, isNightOrRain });

      const bakeRes = store.stepBakery(rawDt);
      if (bakeRes.loavesBaked > 0) {
        if (store.state.activeRecipeId === 'fish_pie' && fishing?.isSeated?.()) {
          ui.showToast(`Пекарня испекла «Рыбный пирог» (×${bakeRes.loavesBaked}) из улова!`, 'gold', 'bread');
        }
        farmWorld.triggerBakedLoafFlights(bakeRes.loavesBaked, store.state.bakeryReadyLoaves, particles);
        runAchievementCheck();
        if (screenState === 'playing' && playerCtrl) {
          farmWorld.getBakeryCounterWorldPosition(_counterPos);
          sound.playAt('oven_ready', _counterPos.x, _counterPos.z, playerCtrl.position.x, playerCtrl.position.z, { volume: 0.72, maxDist: 38, listenerYaw: playerCtrl.yaw });
        }
      }
    }
    farmWorld?.syncApiaryState?.(store.state.apiary, elapsed);
    if (ui.isApiaryMinigameActive()) ui.updateApiaryMinigame(rawDt);

    if (screenState === 'playing' || screenState === 'shop') {
      const fishOrdRes = store.stepFishOrder(rawDt);
      if (fishOrdRes.spawned && fishOrdRes.order) {
        sound.play('ui_warning');
        ui.showToast(`Новый заказ на свежую рыбу (${fishOrdRes.order.fishRequired} шт., +${fishOrdRes.order.reward} монет) в Магазине!`, 'gold');
        if (screenState === 'shop' && ui.shopTab === 'fishing') ui.renderShop(store.state);
      } else if (screenState === 'shop' && ui.shopTab === 'fishing' && !store.state.fishing?.fishOrder && store.state.fishing?.rodOwned) {
        ui.updateFishOrderTimerText(store.state.fishing.fishOrderCooldown);
      }
    }

    if (screenState === 'playing') {
      const urgRes = store.stepUrgentOrder(rawDt);
      if (urgRes.spawned && urgRes.order) {
        sound.play('ui_warning');
        ui.showToast(`Срочный заказ ярмарки: ${urgRes.order.title} (+${urgRes.order.reward})`, 'gold');
      } else if (urgRes.expired) {
        sound.play('ui_failure');
        ui.showToast('Срочный заказ истёк — серия сброшена', 'warn');
      }
    }

    const activeRecObj = getRecipeById(store.state.activeRecipeId || 'country_loaf');
    const activeRecCost = activeRecObj.wheatCost || WHEAT_PER_LOAF;
    const activeFishCost = activeRecObj.fishCost || 0;
    const isBaking = store.state.bakeryHopperWheat >= activeRecCost && (activeFishCost === 0 || (store.state.fishInventory || 0) >= activeFishCost);
    if (isBaking) {
      steamTimer += rawDt;
      if (steamTimer > 0.22) {
        steamTimer = 0;
        farmWorld.getChimneyWorldPosition(_chimneyPos);
        particles.spawnSteamPuff(_chimneyPos.x, _chimneyPos.y, _chimneyPos.z);
      }
    }
    if (store.state.bakeryReadyLoaves > 0) {
      loafSteamTimer += rawDt;
      if (loafSteamTimer > 0.65) {
        loafSteamTimer = 0;
        farmWorld.getBakeryLoafSteamPosition(_loafSteamPos);
        particles.spawnSteamPuff(_loafSteamPos.x, _loafSteamPos.y, _loafSteamPos.z);
      }
    }

    // Золотые частички вокруг золотой пшеницы, Золотого сектора и редких сундуков
    goldenSparkleTimer += rawDt;
    if (goldenSparkleTimer >= 0.11) {
      goldenSparkleTimer = 0;
      const nearbyGold = wheatField.sampleNearbyGoldenPositions(playerCtrl.position, 32, 2);
      for (let i = 0; i < nearbyGold.length; i++) {
        particles.spawnAmbientGoldenSparkle(nearbyGold[i].x, nearbyGold[i].z, 0.7, 1.0);
      }
      if (goldenSector.active) {
        for (let k = 0; k < 2; k++) {
          const ang = Math.random() * Math.PI * 2;
          const rad = Math.sqrt(Math.random()) * goldenSector.radius;
          particles.spawnAmbientGoldenSparkle(
            goldenSector.x + Math.cos(ang) * rad,
            goldenSector.z + Math.sin(ang) * rad,
            1.2,
            1.25
          );
        }
      }
      const activeChests = farmWorld.getActiveTreasurePositions();
      for (let i = 0; i < activeChests.length; i++) {
        const ch = activeChests[i];
        const dx = ch.x - playerCtrl.position.x;
        const dz = ch.z - playerCtrl.position.z;
        if (dx * dx + dz * dz < 26 * 26 && Math.random() < 0.35) {
          particles.spawnAmbientGoldenSparkle(ch.x, ch.z, 0.45, 0.9);
        }
      }
    }

    if (comboTimer > 0) {
      comboTimer -= rawDt;
      if (comboTimer <= 0) comboCount = 0;
    }
    const feverActive = comboCount >= 12;

    updateGoldenSectorEvent(rawDt);

    if (screenState === 'menu_transition' && menuTransition.active) {
      menuTransition.elapsed += rawDt * (menuTransition.speedMult || 1.0);
      const t = Math.min(1, menuTransition.elapsed / Math.max(0.05, menuTransition.duration));
      // Плавный квинтический ease-in-out (smootherstep)
      const ease = t * t * t * (t * (t * 6 - 15) + 10);
      const inv = 1 - ease;

      // Квадратичная кривая Безье для плавной воздушной дуги
      camera.position.set(
        inv * inv * menuTransition.startPos.x + 2 * inv * ease * menuTransition.midPos.x + ease * ease * menuTransition.endPos.x,
        inv * inv * menuTransition.startPos.y + 2 * inv * ease * menuTransition.midPos.y + ease * ease * menuTransition.endPos.y,
        inv * inv * menuTransition.startPos.z + 2 * inv * ease * menuTransition.midPos.z + ease * ease * menuTransition.endPos.z
      );
      camera.quaternion.copy(menuTransition.startQuat).slerp(menuTransition.endQuat, ease);

      // Лёгкий кинематографический крен в сторону виража (строго 0° на старте и финише)
      if (settings.cameraShake !== false && Math.abs(menuTransition.bankAngle) > 0.0005) {
        const roll = Math.sin(t * Math.PI) * menuTransition.bankAngle;
        _menuBankQuat.setFromAxisAngle(_menuZAxis, roll);
        camera.quaternion.multiply(_menuBankQuat);
      }

      // Плавное «ныряние» в звук мира (42% в меню -> 100% в игре и обратно)
      sound.setMenuDucking?.(menuTransition.dir === 'in' ? (1 - ease) : ease);

      // Лёгкое кинематографическое «дыхание» FOV на пике пролёта
      const breathFov = settings.fov + Math.sin(t * Math.PI) * (menuTransition.dir === 'in' ? 4.5 : 3.0);
      if (Math.abs(breathFov - lastAppliedFov) > 0.05) {
        camera.fov = breathFov;
        lastAppliedFov = breathFov;
        camera.updateProjectionMatrix();
      }

      if (menuTransition.dir === 'in') {
        // Плавный подъём инструмента в руки на последней трети подлёта
        if (fpRig?.root) {
          if (t >= 0.65 && !heldBale) {
            const rt = Math.min(1, (t - 0.65) / 0.35);
            const rEase = 1 - Math.pow(1 - rt, 3);
            fpRig.root.visible = true;
            fpRig.root.position.set(0, -0.45 * (1 - rEase), 0);
          } else {
            fpRig.root.visible = false;
          }
        }
        if (!menuTransition.hudRevealed && t >= 0.72) {
          menuTransition.hudRevealed = true;
          ui.revealHudSmooth();
        }
      } else {
        // При возврате в меню инструмент мягко опускается вниз, а меню плавно выезжает
        if (fpRig?.root) {
          if (t < 0.28 && !heldBale) {
            const dtOut = Math.min(1, t / 0.28);
            fpRig.root.visible = true;
            fpRig.root.position.set(0, -0.45 * dtOut * dtOut, 0);
          } else {
            fpRig.root.visible = false;
          }
        }
        if (!menuTransition.menuShown && t >= 0.50) {
          menuTransition.menuShown = true;
          ui.startMenuEnterTransition();
        }
      }

      updateSunShadowTransform(false);
      fpRig.updateCutArcIndicator(false);

      if (t >= 1) {
        const finishedDir = menuTransition.dir;
        cancelMenuTransition();
        if (Math.abs(settings.fov - lastAppliedFov) > 0.05) {
          camera.fov = settings.fov;
          lastAppliedFov = settings.fov;
          camera.updateProjectionMatrix();
        }
        if (finishedDir === 'in') {
          camera.position.copy(playerCtrl.position);
          camera.rotation.order = 'YXZ';
          camera.rotation.set(playerCtrl.pitch, playerCtrl.yaw, 0, 'YXZ');
          if (fpRig?.root) {
            fpRig.root.position.set(0, 0, 0);
            fpRig.root.visible = !heldBale;
          }
          sound.setMenuDucking?.(0);
          // Мягкий эффект «посадки в тело»: лёгкий упругий кивок + тихий шаг на землю
          landingBounceTime = LANDING_BOUNCE_DUR;
          const distHub = Math.hypot(playerCtrl.position.x, playerCtrl.position.z);
          sound.play(distHub > HUB_CLEAR_RADIUS + 1.2 ? 'step_grass_1' : 'step_dirt_1', { volume: 0.26 });
          screenState = 'playing';
          resumeOverlayActive = false;
          ui.setResumeOverlayVisible(false);
          ui.setScreen('playing');
          playerCtrl?.setEnabled(true);
        } else {
          sound.setMenuDucking?.(1);
          screenState = 'menu';
          if (fpRig?.root) fpRig.root.visible = false;
          ui.setScreen('menu');
        }
      }
    } else if (
      screenState === 'menu' ||
      (screenState === 'coop' && coopReturnTarget === 'menu') ||
      (screenState === 'settings' && settingsReturnTarget === 'menu')
    ) {
      sound.setMenuDucking?.(1);
      computeMenuCameraPose(elapsed, _menuTmpPos, _menuLookVec);
      camera.position.copy(_menuTmpPos);
      camera.lookAt(_menuLookVec);
      if (fpRig?.root) fpRig.root.visible = false;
      fpRig.updateCutArcIndicator(false);
    } else if (finaleCin.active) {
      finaleCin.timer += rawDt;
      const t = Math.min(1, finaleCin.timer / finaleCin.duration);
      const angle = -0.85 + t * 1.75;
      const radius = 17.5 - Math.sin(t * Math.PI) * 2.5;
      camera.position.set(
        Math.sin(angle) * radius,
        7.2 + Math.sin(t * Math.PI) * 3.8,
        -19.0 + Math.cos(angle) * radius
      );
      camera.lookAt(-1.2, 4.4, -21.5);
      fpRig.updateCutArcIndicator(false);
      if (finaleCin.timer >= finaleCin.duration) {
        finaleCin.active = false;
        farmWorld.setFinaleState(true, store.state.season || 1, false);
        screenState = 'finale';
        ui.renderFinale(store.state);
        ui.setScreen('finale');
        playerCtrl?.setEnabled(false);
      }
    } else if (galleryActive) {
      const camTf = farmWorld.getShootingGalleryCameraTransform();
      galleryShotCooldown = Math.max(0, galleryShotCooldown - dt);
      galleryCameraKick = Math.max(0, galleryCameraKick - dt * 6.5);
      galleryShakeT = Math.max(0, galleryShakeT - dt);
      if (galleryRecoilT > 0) {
        galleryRecoilT += dt * 4.2;
        if (galleryRecoilT >= 1) galleryRecoilT = 0;
      }
      applyCorkRifleAnim450(corkRifle, galleryRecoilT);
      // Плавное наведение 3D-ружья вслед за прицелом + лёгкое дыхание
      const sway = Math.sin(performance.now() * 0.0028) * 0.006;
      corkRifle.rotation.y = -galleryAimNdcX * 0.24 + sway;
      corkRifle.rotation.x = galleryAimNdcY * 0.16 + Math.abs(sway) * 0.5;

      const shakeX = galleryShakeT > 0 ? (Math.sin(performance.now() * 0.065) * 0.018 * (galleryShakeT / 0.32)) : 0;
      const kickPitch = Math.sin(galleryCameraKick * Math.PI) * 0.016;
      camera.position.set(camTf.x + shakeX, camTf.y, camTf.z);
      camera.rotation.order = 'YXZ';
      camera.rotation.y = camTf.yaw - galleryAimNdcX * 0.045;
      camera.rotation.x = camTf.pitch + galleryAimNdcY * 0.035 + kickPitch;
      camera.rotation.z = shakeX * 1.1;
      fpRig.updateCutArcIndicator(false);

      galleryTimeLeft -= dt;
      const isRush = galleryTimeLeft <= 10;
      if (isRush && !galleryRushAnnounced) {
        galleryRushAnnounced = true;
        farmWorld.ringShootingGalleryBell();
        sound.play('slot_tick', { volume: 0.9, pitch: 1.25 });
      }
      const rushSpeed = isRush ? 1.38 : 1.05;
      farmWorld.setShootingGalleryActive(true, rushSpeed, isRush);
      ui.updateGalleryHud(true, {
        timeLeft: galleryTimeLeft,
        score: galleryScore,
        comboMult: getGalleryComboMult(),
        streak: galleryStreak,
        rushMode: isRush
      });
      if (galleryTimeLeft <= 0) {
        exitShootingGallery(true);
      }
    } else if (drumKitActive) {
      const seat = farmWorld.getDrumKitSeatTransform();
      drumKickPunch = Math.max(0, drumKickPunch - dt * 7.5);
      const breath = Math.sin(performance.now() * 0.0022) * 0.008;
      const punchY = -Math.sin(drumKickPunch * Math.PI) * 0.018;
      camera.position.set(seat.x, seat.y + breath + punchY, seat.z);
      camera.rotation.order = 'YXZ';
      camera.rotation.y = seat.yaw;
      camera.rotation.x = seat.pitch + punchY * 0.6;
      camera.rotation.z = 0;
      fpRig.updateCutArcIndicator(false);
    } else if (fishing.isActive()) {
      const seat = farmWorld.getFishingSeatTransform(fishing.seatIndex);
      const ev = fishing.update(dt, fishingHoldActive);
      const rodState = fishing.getRodState();
      farmWorld.setFishingSeatState(fishing.seatIndex, rodState);

      // Живой уютный ракурс камеры сидящего на стуле рыбака с видом на озеро и удочку
      const wobble = fishing.phase === 'reeling' ? Math.sin(performance.now() * 0.022) * 0.035 : Math.sin(performance.now() * 0.002) * 0.015;
      camera.position.set(
        seat.x - Math.sin(seat.yaw) * 0.15,
        seat.y + 1.18 + wobble,
        seat.z - Math.cos(seat.yaw) * 0.15
      );
      camera.lookAt(LAKE_ZONE.x - 1.5, 0.55 + wobble * 1.5, LAKE_ZONE.z - 1.5);
      fpRig.updateCutArcIndicator(false);

      if (ev) {
        if (ev.type === 'bite') {
          sound.play('oven_ready');
        } else if (ev.type === 'caught') {
          store.addCaughtFish(ev.species.id, ev.weightKg, ev.fishValue);
          if (coopSession?.connected) {
            coopSession.sendSharedUnlock('fish_catch', ev.species.id, ev.fishValue);
          }
          runAchievementCheck();
          persistFullSave();
          sound.play('order_complete');
          ui.showToast(`Улов: ${ev.species.name} (${ev.weightKg} кг)! +${ev.fishValue} свежей рыбы`, 'gold');
        } else if (ev.type === 'escaped') {
          sound.play('ui_failure');
        }
      }
      ui.updateFishingHud(fishing.getHudSnapshot(), store.state.fishInventory || 0);
    } else {
      if (screenState === 'playing') sound.setMenuDucking?.(0);
      const tool = getToolById(store.state.equippedToolId);
      const artSpeedMult = 1 + getArtifactBonus(store.state.foundArtifacts, 'speed');
      const lightStepMult = (tool.id === 'rusty_scythe' && swingCooldownTimer > 0) ? 1.06 : 1.0;
      const speed = getMoveSpeed(store.state.upgrades, tool.id) * artSpeedMult * lightStepMult * (feverActive ? 1.25 : 1.0);
      const curFloorY = Math.max(0, playerCtrl.position.y - fpRig.getEyeHeight());
      const floorY = farmWorld.getFloorHeightAt(playerCtrl.position.x, playerCtrl.position.z, tool.isVehicle, curFloorY);
      let bounceY = 0;
      let bouncePitch = 0;
      if (landingBounceTime > 0) {
        landingBounceTime = Math.max(0, landingBounceTime - rawDt);
        const p = 1 - (landingBounceTime / LANDING_BOUNCE_DUR);
        const env = Math.sin(p * Math.PI) * (1 - p * 0.45);
        bounceY = -0.048 * env;
        bouncePitch = -0.019 * env;
      }
      const moveState = playerCtrl.update(
        dt,
        speed,
        fpRig.getEyeHeight() + floorY + bounceY,
        (pos) => farmWorld.resolvePlayerCollision(pos, tool.isVehicle ? 1.35 : 0.72),
        { isVehicle: tool.isVehicle, extraRoll: lastRollKick, extraPitch: lastPitchKick + bouncePitch }
      );

      // Культиватор-борона (v2.7.0): рыхлит скошенную почву за трактором для быстрого золотого отрастания
      if (screenState === 'playing' && tool.id === 'mini_tractor' && store.state.activeAttachmentId === 'cultivator' && moveState.isMoving) {
        cultivatorTickTimer = (cultivatorTickTimer || 0) + dt;
        if (cultivatorTickTimer >= 0.24) {
          cultivatorTickTimer = 0;
          playerCtrl.getForwardXZ(_fwd);
          const rearX = playerCtrl.position.x - _fwd.x * 2.6;
          const rearZ = playerCtrl.position.z - _fwd.z * 2.6;
          const cres = wheatField.cultivateArea(rearX, rearZ, 3.1);
          if (cres.cultivatedCount > 0) {
            store.state.stats.cultivatedPlots = (store.state.stats.cultivatedPlots || 0) + cres.cultivatedCount;
            particles?.spawnDustPuff?.(rearX, rearZ);
          }
        }
      }

      updateSunShadowTransform(false);

      lastMoveMoving = moveState.isMoving;
      if (swingCooldownTimer > 0) swingCooldownTimer = Math.max(0, swingCooldownTimer - rawDt);
      if (mowBufferTimer > 0) mowBufferTimer = Math.max(0, mowBufferTimer - rawDt);

      if (screenState === 'playing') {
        if (tool.mode === 'vehicle' && (moveState.isMoving || playerCtrl.isActionHeld)) {
          tryMowNow();
        } else if ((playerCtrl.isActionHeld || mowBufferTimer > 0) && swingCooldownTimer <= 0) {
          tryMowNow(false);
        }
      }

      const distFromHub = Math.hypot(playerCtrl.position.x, playerCtrl.position.z);

      if (!tool.isVehicle && screenState === 'playing' && moveState.isMoving) {
        const strideInterval = Math.max(0.28, 0.50 - moveState.speedRatio * 0.14);
        footstepTimer += rawDt;
        if (footstepTimer >= strideInterval) {
          footstepTimer = 0;
          const surface = distFromHub > HUB_CLEAR_RADIUS + 1.2 ? 'grass' : 'dirt';
          sound.playFootstep(surface, moveState.speedRatio > 0.85 || feverActive);
        }
      } else {
        footstepTimer = Math.min(footstepTimer, 0.18);
      }

      if (tool.isVehicle && screenState === 'playing') {
        playerCtrl.getForwardXZ(_fwd);
        if (moveState.isMoving) {
          dustTimer += rawDt;
          if (dustTimer > 0.085) {
            dustTimer = 0;
            const sideX = Math.cos(playerCtrl.yaw) * 0.75;
            const sideZ = -Math.sin(playerCtrl.yaw) * 0.75;
            particles.spawnDustPuff(playerCtrl.position.x - _fwd.x * 1.4 + sideX, playerCtrl.position.z - _fwd.z * 1.4 + sideZ);
            particles.spawnDustPuff(playerCtrl.position.x - _fwd.x * 1.4 - sideX, playerCtrl.position.z - _fwd.z * 1.4 - sideZ);
          }
          // Следы-колеи на грунте поля
          if (distFromHub > HUB_CLEAR_RADIUS - 1.2) {
            trackTimer += rawDt;
            if (trackTimer > 0.14) {
              trackTimer = 0;
              const isComb = tool.id === 'combine_harvester';
              particles.spawnTireTrack(
                playerCtrl.position.x - _fwd.x * 0.9,
                playerCtrl.position.z - _fwd.z * 0.9,
                playerCtrl.yaw,
                isComb ? 1.25 : 0.78,
                isComb ? 1.35 : 0.95
              );
            }
          }
        }
        exhaustTimer += rawDt;
        if (exhaustTimer > (moveState.isMoving ? 0.16 : 0.42)) {
          exhaustTimer = 0;
          particles.spawnExhaustPuff(
            playerCtrl.position.x + _fwd.x * 0.8 + 0.35,
            playerCtrl.position.y + 0.3,
            playerCtrl.position.z + _fwd.z * 0.8
          );
        }
      }

      // Обновляем 3D-наполнение бункера пресса в кабине и 3D-стопку тюков в руках
      if (tool.isVehicle) {
        const bSize = tool.baleSize || WHEAT_PER_TRACTOR_BALE;
        fpRig.setFillRatio((vehicleBaleAccum[tool.id] || 0) / Math.max(1, bSize));
      } else {
        fpRig.setFillRatio(store.state.wheatInBackpack / Math.max(1, store.getCapacity()));
      }
      fpRig.setCarriedBales(store.state.carriedBales || 0);

      const rigRes = fpRig.update(dt, {
        isMoving: moveState.isMoving,
        speedRatio: moveState.speedRatio,
        isActionHeld: playerCtrl.isActionHeld,
        steerInput: moveState.steerInput
      });
      lastRollKick = rigRes.rollKick || 0;
      lastPitchKick = rigRes.pitchKick || 0;

      if (screenState !== 'playing') {
        pendingSwingCut = null;
      } else if (rigRes.swingHitFrame && pendingSwingCut) {
        const pending = pendingSwingCut;
        pendingSwingCut = null;
        if (store.state.equippedToolId === pending.toolId) {
          executeMowCut(getToolById(pending.toolId), pending.feverActive);
        }
      }

      const reachBonus = tool.isVehicle ? 0 : getHarvestReachBonus(store.state.upgrades);
      fpRig.updateCutArcIndicator(
        screenState === 'playing' && distFromHub > HUB_CLEAR_RADIUS - 2.0,
        playerCtrl.position,
        playerCtrl.yaw,
        tool.reach + reachBonus,
        tool.arcWidth * 0.5 + reachBonus * 0.5,
        feverActive
      );

      const fovKick = settings.cameraShake !== false ? ((rigRes.fovKick || 0) + (feverActive ? 3.5 : 0)) : 0;
      const targetFov = settings.fov + fovKick;
      if (Math.abs(targetFov - lastAppliedFov) > 0.05) {
        camera.fov = targetFov;
        lastAppliedFov = targetFov;
        camera.updateProjectionMatrix();
      }

      const bPos = HUB_STATIONS.bakery.interactPos;
      const sPos = HUB_STATIONS.shop.interactPos;
      const aPos = HUB_STATIONS.achievements.interactPos;
      const artPos = HUB_STATIONS.artifacts.interactPos;
      const bakeryDist = Math.hypot(playerCtrl.position.x - bPos.x, playerCtrl.position.z - bPos.z);
      const shopDist = Math.hypot(playerCtrl.position.x - sPos.x, playerCtrl.position.z - sPos.z);
      const achDist = Math.hypot(playerCtrl.position.x - aPos.x, playerCtrl.position.z - aPos.z);
      const artDist = Math.hypot(playerCtrl.position.x - artPos.x, playerCtrl.position.z - artPos.z);

      let remoteDrivers = null;
      if (coopSession?.connected && remotePlayers) {
        for (const vid of ['mini_tractor', 'combine_harvester']) {
          const ow = coopSession.getVehicleOwner(vid);
          if (ow && ow !== coopSession.playerId) {
            const av = remotePlayers.avatars.get(ow);
            if (av) {
              if (!remoteDrivers) remoteDrivers = {};
              remoteDrivers[vid] = {
                x: av.root.position.x,
                z: av.root.position.z,
                yaw: av.curYaw - Math.PI
              };
            }
          }
        }
      }
      farmWorld.updateBaleTrailers(dt, {
        hasTrailer: store.getTrailerCapacity() > 0,
        ownedTools: store.state.ownedTools,
        equippedToolId: store.state.equippedToolId,
        playerPos: playerCtrl.position,
        playerYaw: playerCtrl.yaw,
        remoteDrivers,
        trailerBales: store.state.trailerBales
      });
      farmWorld.checkDandelionTriggers(dt, playerCtrl.position, particles);

      nearStation = null;
      nearTreasure = null;
      nearBale = null;
      nearTrailer = null;

      if (bakeryDist <= HUB_STATIONS.bakery.interactRadius) {
        nearStation = 'bakery';
      } else if (shopDist <= HUB_STATIONS.shop.interactRadius) {
        nearStation = 'shop';
      } else if (achDist <= HUB_STATIONS.achievements.interactRadius) {
        nearStation = 'achievements';
      } else if (artDist <= HUB_STATIONS.artifacts.interactRadius) {
        nearStation = 'artifacts';
      }
      if (!nearStation) {
        const barnMods = Array.isArray(store.state.barn?.modules) ? store.state.barn.modules : [];
        if (!tool.isVehicle && !drumKitActive) {
          let bestMusicId = null;
          let bestMusicDist = Infinity;
          if (barnMods.includes('drum_kit')) {
            const dkPos = HUB_STATIONS.barnDrumKit.interactPos;
            const dkDist = Math.hypot(playerCtrl.position.x - dkPos.x, playerCtrl.position.z - dkPos.z);
            if (dkDist <= HUB_STATIONS.barnDrumKit.interactRadius && dkDist < bestMusicDist) {
              bestMusicDist = dkDist;
              bestMusicId = 'barn_drum_kit';
            }
          }
          if (barnMods.includes('guitar_amp_set')) {
            const ampPos = HUB_STATIONS.barnAmp.interactPos;
            const ampDist = Math.hypot(playerCtrl.position.x - ampPos.x, playerCtrl.position.z - ampPos.z);
            if (ampDist <= HUB_STATIONS.barnAmp.interactRadius && ampDist < bestMusicDist) {
              bestMusicDist = ampDist;
              bestMusicId = 'barn_amp';
            }
          }
          if (bestMusicId) nearStation = bestMusicId;
        }
        if (!nearStation) {
          const barnPos = HUB_STATIONS.barn.interactPos;
          const barnDist = Math.hypot(playerCtrl.position.x - barnPos.x, playerCtrl.position.z - barnPos.z);
          if (barnDist <= HUB_STATIONS.barn.interactRadius) {
            nearStation = 'barn';
          } else if ((store.state.barn?.stage || 0) >= 3 && barnMods.includes('workbench')) {
            const wbPos = HUB_STATIONS.barnWorkbench.interactPos;
            const wbDist = Math.hypot(playerCtrl.position.x - wbPos.x, playerCtrl.position.z - wbPos.z);
            if (wbDist <= HUB_STATIONS.barnWorkbench.interactRadius) {
              nearStation = 'barn_workbench';
            }
          }
        }
      }
      if (!nearStation) {
        const trPos = farmWorld.getParkedVehicleWorldPos('mini_tractor');
        if (trPos) {
          const td = Math.hypot(playerCtrl.position.x - trPos.x, playerCtrl.position.z - trPos.z);
          if (td <= HUB_STATIONS.parkedTractor.interactRadius) nearStation = 'parked_tractor';
        }
      }
      if (!nearStation && !tool.isVehicle) {
        const rd = Math.hypot(playerCtrl.position.x - HUB_STATIONS.radio.interactPos.x, playerCtrl.position.z - HUB_STATIONS.radio.interactPos.z);
        if (rd <= HUB_STATIONS.radio.interactRadius) nearStation = 'radio';
      }
      if (!nearStation && !tool.isVehicle) {
        const mbPos = HUB_STATIONS.mailbox.interactPos;
        const mbd = Math.hypot(playerCtrl.position.x - mbPos.x, playerCtrl.position.z - mbPos.z);
        if (mbd <= HUB_STATIONS.mailbox.interactRadius) nearStation = 'mailbox';
      }
      if (!nearStation && !tool.isVehicle) {
        const hcd = Math.hypot(playerCtrl.position.x - HUB_STATIONS.hubClock.interactPos.x, playerCtrl.position.z - HUB_STATIONS.hubClock.interactPos.z);
        if (hcd <= HUB_STATIONS.hubClock.interactRadius) nearStation = 'hub_clock';
      }
      if (!nearStation && !tool.isVehicle) {
        const obPos = HUB_STATIONS.observatory.interactPos;
        const obd = Math.hypot(playerCtrl.position.x - obPos.x, playerCtrl.position.z - obPos.z);
        if (obd <= HUB_STATIONS.observatory.interactRadius) nearStation = 'observatory';
      }
      if (!nearStation && !tool.isVehicle && !galleryActive) {
        const sgPos = HUB_STATIONS.shootingGallery.interactPos;
        const sgd = Math.hypot(playerCtrl.position.x - sgPos.x, playerCtrl.position.z - sgPos.z);
        if (sgd <= HUB_STATIONS.shootingGallery.interactRadius) nearStation = 'shooting_gallery';
      }
      if (!nearStation && !tool.isVehicle && !fishing.isActive()) {
        for (const ch of [HUB_STATIONS.fishingChair1, HUB_STATIONS.fishingChair2]) {
          const fd = Math.hypot(playerCtrl.position.x - ch.interactPos.x, playerCtrl.position.z - ch.interactPos.z);
          if (fd <= ch.interactRadius) {
            nearStation = ch.id;
            break;
          }
        }
      }
      if (!nearStation) {
        const cbPos = farmWorld.getParkedVehicleWorldPos('combine_harvester');
        if (cbPos) {
          const cd = Math.hypot(playerCtrl.position.x - cbPos.x, playerCtrl.position.z - cbPos.z);
          if (cd <= HUB_STATIONS.parkedCombine.interactRadius) nearStation = 'parked_combine';
        }
      }
      if (!nearStation && !tool.isVehicle && store.getTrailerCapacity() > 0) {
        nearTrailer = farmWorld.findNearestParkedTrailer(playerCtrl.position, 4.8);
        if (nearTrailer) nearStation = 'vehicle_trailer';
      }
      // Всегда проверяем ближайший тюк на земле, чтобы брошенный в зону станции (Магазин, Пекарня и т.д.)
      // тюк можно было без проблем подобрать обратно
      const candBale = !tool.isVehicle ? farmWorld.findNearestBale(playerCtrl.position, 3.6) : null;
      if (!nearStation) {
        nearTreasure = farmWorld.findNearestTreasure(playerCtrl.position, 3.2);
        if (nearTreasure) {
          nearStation = 'field_treasure';
        } else if (candBale) {
          nearBale = candBale;
          nearStation = 'field_bale';
        }
      } else if (candBale && (store.state.carriedBales || 0) < store.getMaxBales()) {
        const bdx = candBale.x - playerCtrl.position.x;
        const bdz = candBale.z - playerCtrl.position.z;
        const bDist = Math.hypot(bdx, bdz);
        const fx = -Math.sin(playerCtrl.yaw);
        const fz = -Math.cos(playerCtrl.yaw);
        const lookDot = bDist > 0.05 ? ((bdx * fx + bdz * fz) / bDist) : 1.0;
        const isDepositStation = nearStation === 'bakery' || nearStation === 'vehicle_trailer';
        const shouldPickBale = isDepositStation
          ? (bDist <= 2.1 || (bDist <= 3.3 && lookDot > 0.78))
          : (bDist <= 2.6 || lookDot > 0.65);
        if (shouldPickBale) {
          nearBale = candBale;
          nearStation = 'field_bale';
        }
      }
      if (farmWorld.sandcastle) {
        const sc = farmWorld.sandcastle;
        const scDist = Math.hypot(playerCtrl.position.x - sc.x, playerCtrl.position.z - sc.z);
        if (sc.intact && scDist < 1.15) {
          if (farmWorld.smashSandcastle(particles)) {
            if (coopSession?.connected) coopSession.sendSandcastleState(false);
            sound.playLand('dirt');
            ui.showToast('Бах! Песочный замок разлетелся в песок!', 'gold');
          }
        } else if (!nearStation && scDist < 2.65) {
          nearStation = sc.intact ? 'sandcastle_intact' : 'sandcastle_ruined';
        }
      }
      if (!nearStation) {
        const apDist = Math.hypot(playerCtrl.position.x - APIARY_ZONE.x, playerCtrl.position.z - APIARY_ZONE.z);
        if (apDist < APIARY_ZONE.interactRadius) {
          nearStation = 'apiary';
        }
      }

      let fieldBalesCount = 0;
      let nearestBaleDist = null;
      for (let i = 0; i < farmWorld.combineBales.length; i++) {
        const b = farmWorld.combineBales[i];
        if (!b.active) continue;
        fieldBalesCount++;
        const d = Math.hypot(b.x - playerCtrl.position.x, b.z - playerCtrl.position.z);
        if (nearestBaleDist === null || d < nearestBaleDist) nearestBaleDist = d;
      }

      ui.updateHUD({
        state: store.state,
        market: store.market,
        clearedPercent: wheatField.getClearedPercent(),
        bakeryDist,
        shopDist,
        nearStation,
        nearTreasure,
        nearTrailer,
        holdingBale: Boolean(heldBale),
        throwTargetHint,
        isDrivingVehicle: Boolean(tool.isVehicle),
        isDrivingCombine: tool.id === 'combine_harvester',
        cruiseActive: Boolean(playerCtrl.cruiseControl && tool.id === 'combine_harvester'),
        fieldBalesCount,
        nearestBaleDist,
        comboCount,
        feverActive,
        goldenSector,
        fps: fpsSmooth,
        backendLabel: rendererCtx.backendLabel,
        showFps: settings.showFps,
        mailboxUnreadCount: store.getUnreadMailboxCount()
      });

      achCheckTimer += rawDt;
      if (achCheckTimer >= 2.0) {
        achCheckTimer = 0;
        runAchievementCheck();
        if (screenState === 'playing' && !finaleCin.active && !fishing.isActive() && !drumKitActive && store.isFinaleReady()) {
          triggerFinaleCelebration();
        }
      }
    }

    const activeTool = getToolById(store.state.equippedToolId);
    const pushR = activeTool.id === 'combine_harvester' ? 4.4 : activeTool.id === 'mini_tractor' ? 2.9 : 1.75;

    // Динамическая погода и 3-слойный дождик (v3.3.0)
    const wMode = settings.weatherMode || 'auto';
    if (wMode === 'rain') {
      weatherState.rainActive = true;
    } else if (wMode === 'clear') {
      weatherState.rainActive = false;
    } else if (screenState === 'playing' && (!coopSession?.connected || coopSession.isHost)) {
      weatherState.timer -= rawDt;
      if (weatherState.timer <= 0) {
        weatherState.rainActive = !weatherState.rainActive;
        if (weatherState.rainActive) {
          weatherState.timer = 75 + Math.random() * 40; // 1.25–1.9 мин дождика
          ui.showToast('Начинается дождик — пшеница растёт быстрее, а редкая рыба клюёт чаще!', 'good');
        } else {
          weatherState.timer = 155 + Math.random() * 85; // 2.6–4.0 мин ясной погоды
          ui.showToast('Дождик закончился, снова выглянуло солнце');
        }
      }
    }
    const targetRain = weatherState.rainActive ? 1.0 : 0.0;
    if (weatherState.rainIntensity < targetRain) {
      weatherState.rainIntensity = Math.min(targetRain, weatherState.rainIntensity + rawDt * 0.18);
    } else if (weatherState.rainIntensity > targetRain) {
      weatherState.rainIntensity = Math.max(targetRain, weatherState.rainIntensity - rawDt * 0.18);
    }
    const isRainingNow = weatherState.rainIntensity > 0.35;
    farmWorld.setWeather(weatherState.rainIntensity);
    fishing.setWeatherRain(isRainingNow);
    rainSystem?.update(rawDt, playerCtrl.position, weatherState.rainIntensity, settings.particles);
    fireworksSystem?.update(rawDt, settings.particles);

    if (settings.timeOfDay !== 'auto' && Math.abs(weatherState.rainIntensity - weatherState.lastAppliedIntensity) > 0.015) {
      weatherState.lightTick += rawDt;
      if (weatherState.lightTick >= 0.08 || weatherState.rainIntensity === 0 || weatherState.rainIntensity === 1) {
        weatherState.lightTick = 0;
        weatherState.lastAppliedIntensity = weatherState.rainIntensity;
        const theme = farmWorld.applyTimeOfDay(settings.timeOfDay, sunLight, hemiLight, scene.fog);
        _sunDir.copy(theme.sunDir).normalize();
        wheatField.setLightingTheme(_sunDir, theme.sunsetWarmth);
      }
    }

    const isGuestCoop = Boolean(coopSession?.connected && !coopSession.isHost);
    const rainRegrowthMult = isGuestCoop ? 0 : (isRainingNow ? 1.6 : 1.0);
    const regrownIndices = wheatField.update(dt, playerCtrl.position, pushR, rainRegrowthMult);
    if (coopSession?.connected && coopSession.isHost && regrownIndices?.length > 0) {
      coopSession.sendFieldRegrow(regrownIndices);
    }
    if (settings.timeOfDay === 'auto') {
      if (!coopSession?.connected || coopSession.isHost) {
        prevGameHour = gameHour;
        gameHour = (gameHour + rawDt / 60) % 24;
        if (screenState === 'playing' && prevGameHour < 6.0 && gameHour >= 6.0) {
          sound.play('sunrise_stinger');
        }
      }
      dayCycleTick += rawDt;
      if (dayCycleTick >= 0.08) {
        dayCycleTick = 0;
        const theme = farmWorld.applyDayCycleHour(gameHour, sunLight, hemiLight, scene.fog);
        _sunDir.copy(theme.sunDir).normalize();
        wheatField.setLightingTheme(_sunDir, theme.sunsetWarmth);
        fpRig?.setHeadlightsLevel(theme.eveningLevel || 0);
        remotePlayers?.setNightFactor(theme.eveningLevel || 0);
      }
    }

    if (screenState === 'playing') {
      const rec = getRecipeById(store.state.activeRecipeId || 'country_loaf');
      const bakeSec = getRecipeBakeTime(store.state.upgrades, rec.id, store.state.foundArtifacts);
      const bPrice = getRecipeSellPrice(store.state.upgrades, rec.id, store.market?.multiplier || 1, store.state.foundArtifacts);
      const mPct = Math.round(((store.market?.multiplier || 1) - 1) * 100);
      const canBuySomething = Object.values(UPGRADES).some((u) => {
        const l = store.state.upgrades[u.id] || 0;
        return l < u.maxLevel && store.state.coins >= getUpgradeCost(u.id, l);
      });
      const yB = Math.round(getArtifactBonus(store.state.foundArtifacts, 'yield') * 100);
      const bB = Math.round(getArtifactBonus(store.state.foundArtifacts, 'breadValue') * 100);
      farmWorld.updateDiegeticSigns(rawDt, playerCtrl.position, camera, {
        recipeShort: rec.shortName,
        breadPrice: bPrice,
        marketPct: mPct,
        readyLoaves: store.state.bakeryReadyLoaves,
        hopperWheat: Math.floor(store.state.bakeryHopperWheat),
        isBaking,
        bakeProgress: Math.min(1, store.state.bakeryBakeProgress / Math.max(0.2, bakeSec)),
        coins: store.state.coins,
        canBuySomething,
        artifactsCount: (store.state.foundArtifacts || []).length,
        artifactsBonusText: `+${yB}% урожай · +${bB}% выпечка`,
        achCount: (store.state.unlockedAchievements || []).length,
        achTotal: ACHIEVEMENTS.length,
        clockText: formatGameClock(gameHour)
      });
    }

    // v2.9.0: Скорость игрока (для инерции броска тюка), дуга прицеливания, ловля на лету и анимация радио
    if (playerCtrl && dt > 0.001) {
      const invDt = 1 / dt;
      _playerVel.x = _playerVel.x * 0.55 + ((playerCtrl.position.x - _prevPlayerX) * invDt) * 0.45;
      _playerVel.y = _playerVel.y * 0.55 + ((playerCtrl.position.y - _prevPlayerY) * invDt) * 0.45;
      _playerVel.z = _playerVel.z * 0.55 + ((playerCtrl.position.z - _prevPlayerZ) * invDt) * 0.45;
      _prevPlayerX = playerCtrl.position.x;
      _prevPlayerY = playerCtrl.position.y;
      _prevPlayerZ = playerCtrl.position.z;
    }

    farmWorld.updateRadio(dt, sound.getRadioState());
    farmWorld.updateHubClock(dt, gameHour);
    farmWorld.updateMailbox(dt);
    if (screenState === 'playing') {
      mailboxArrivalAccum += dt;
      if (mailboxArrivalAccum >= 2.5) {
        mailboxArrivalAccum = 0;
        checkMailboxArrivals();
      }
    }
    farmWorld.updateObservatory(dt, gameHour);
    if (observatory.isActive()) observatory.update(dt, gameHour);
    farmWorld.updateAmpVisuals(dt, sound.getAmpVisualState(dt));

    if (screenState === 'playing' && heldBale && playerCtrl) {
      if (isChargingThrow) {
        throwChargeTime = Math.min(BALE_PHYSICS.CHARGE_TIME, throwChargeTime + dt);
        const chNorm = throwChargeTime / BALE_PHYSICS.CHARGE_TIME;
        fpRig?.setThrowCharge(chNorm);
        const previewLaunch = computeCurrentThrowLaunch(chNorm);
        if (previewLaunch) {
          const peerLocked = Boolean(previewLaunch.assistTargetId);
          const landing = farmWorld.updateThrowArcPreview(previewLaunch, { peerLocked, bakeryLocked: false });
          const hoopLocked = Boolean(!peerLocked && landing && landing.hoopHit);
          let bakeryLocked = false;
          if (!peerLocked && !hoopLocked && landing) {
            const bdx = landing.x - HUB_STATIONS.bakery.interactPos.x;
            const bdz = landing.z - HUB_STATIONS.bakery.interactPos.z;
            if (bdx * bdx + bdz * bdz <= BALE_PHYSICS.BAKERY_DUNK_RADIUS * BALE_PHYSICS.BAKERY_DUNK_RADIUS) {
              bakeryLocked = true;
              farmWorld.updateThrowArcPreview(previewLaunch, { peerLocked: false, bakeryLocked: true });
            }
          }
          throwTargetHint = peerLocked ? 'peer' : hoopLocked ? 'hoop' : bakeryLocked ? 'bakery' : '';
        }
        ui.updateThrowHud({ visible: true, chargeNorm: chNorm, targetHint: throwTargetHint });
      } else {
        fpRig?.setThrowCharge(0);
        throwTargetHint = '';
        farmWorld.clearThrowArcPreview();
        ui.updateThrowHud({ visible: false });
      }
    } else {
      throwTargetHint = '';
      farmWorld.clearThrowArcPreview();
      ui.updateThrowHud({ visible: false });
    }

    // Автоматическая ловля летящего тюка в руки (от напарника сразу, своего — после 0.55с подброса)
    if (screenState === 'playing' && !heldBale && playerCtrl) {
      const curTool = getToolById(store.state.equippedToolId);
      if (!curTool.isVehicle) {
        const localId = coopSession?.connected ? coopSession.playerId : 'local';
        const flying = farmWorld.getActiveThrownBales();
        for (let i = 0; i < flying.length; i++) {
          const fb = flying[i];
          const isOwn = fb.thrownBy === localId || fb.thrownBy === 'local';
          if (isOwn && (fb.flightTime || 0) < 0.55) continue;
          if (!isOwn && (fb.flightTime || 0) < 0.08) continue;
          const dx = fb.x - playerCtrl.position.x;
          const dy = fb.y - (playerCtrl.position.y + 1.05);
          const dz = fb.z - playerCtrl.position.z;
          if (dx * dx + dy * dy + dz * dz <= BALE_PHYSICS.CATCH_RADIUS * BALE_PHYSICS.CATCH_RADIUS) {
            const caught = farmWorld.hideBaleById(fb.baleId);
            if (caught) {
              heldBale = caught;
              isChargingThrow = false;
              throwChargeTime = 0;
              fpRig?.setHeldBale({ visible: true, isHeavy: caught.isHeavy });
              sound.play('bale_pack', { volume: 0.92, pitch: 1.16 });
              sound.play('ui_success', { volume: 0.55 });
              particles?.spawnStarBurst(playerCtrl.position.x, playerCtrl.position.y + 1.2, playerCtrl.position.z, 12);
              ui.showToast(isOwn ? 'Поймал свой тюк!' : 'Поймал пас от напарника!', 'gold', 'bale_catch');
              if (coopSession?.connected) {
                coopSession.sendBaleCatch({
                  baleId: caught.baleId,
                  wheatValue: caught.wheatValue,
                  isHeavy: caught.isHeavy
                });
              }
              break;
            }
          }
        }
      }
    }

    farmWorld.update(dt, elapsed, {
      playerPos: playerCtrl.position,
      isBaking,
      hopperFillRatio: Math.min(1, store.state.bakeryHopperWheat / 60),
      readyLoaves: store.state.bakeryReadyLoaves
    });
    particles.update(dt, camera, elapsed, playerCtrl.position);
    remotePlayers?.update(rawDt);
    if (coopSession?.connected && remotePlayers) {
      const remSeats = remotePlayers.getOccupiedFishingSeats();
      for (const sIdx of [0, 1]) {
        if (!fishing.isActive() || fishing.seatIndex !== sIdx) {
          farmWorld.setFishingSeatState(sIdx, remSeats[sIdx] || null);
        }
      }
    }
    if (coopSession?.connected) {
      const localPose = (screenState !== 'menu' && playerCtrl) ? {
        x: playerCtrl.position.x,
        y: Math.max(0, playerCtrl.position.y - fpRig.getEyeHeight()),
        z: playerCtrl.position.z,
        yaw: playerCtrl.yaw,
        toolId: store.state.equippedToolId,
        carriedBales: store.state.carriedBales || 0,
        outfitId: store.state.cosmetics?.farmerOutfit || 'classic',
        holdingBale: Boolean(heldBale),
        fishSeatIndex: fishing.isActive() ? fishing.seatIndex : -1,
        fishingRodState: fishing.isActive() ? fishing.getRodState() : null,
        isMoving: !fishing.isActive() && !drumKitActive && screenState === 'playing' && Math.hypot(playerCtrl.velX || 0, playerCtrl.velZ || 0) > 0.25
      } : null;
      coopSession.step(
        rawDt,
        localPose,
        coopSession.isHost ? () => buildSharedWorldSnapshot(false) : null
      );
    }

    autoSaveTimer += rawDt;
    if (autoSaveTimer >= 15) {
      autoSaveTimer = 0;
      persistFullSave();
    }

    if (useThrottledLegacyShadows && sunLight?.castShadow && rendererCtx.renderer?.shadowMap) {
      _shadowUpdateAccum += rawDt;
      const px = playerCtrl?.position?.x || 0;
      const pz = playerCtrl?.position?.z || 0;
      const movedSq = (px - _lastShadowX) ** 2 + (pz - _lastShadowZ) ** 2;
      const shInterval = isTouchDevice ? 0.16 : 0.042;
      const shMoveSq = isTouchDevice ? 1.44 : 0.14;
      if (_shadowUpdateAccum >= shInterval || movedSq > shMoveSq) {
        _shadowUpdateAccum = 0;
        _lastShadowX = px;
        _lastShadowZ = pz;
        rendererCtx.renderer.shadowMap.needsUpdate = true;
      }
    }

    postFx.render(() => { ui.showToast('Сбой рендера — переключите рендерер на Legacy WebGL в Настройках', 'warn'); });
  });
}

boot().catch((err) => {
  console.error('[GoldenHarvest3D] Fatal boot error:', err);
  const badge = document.getElementById('menu-backend-badge');
  if (badge) badge.textContent = `Ошибка запуска 3D: ${err.message}`;
});

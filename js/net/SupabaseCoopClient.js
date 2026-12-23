// Полноценный кооперативный неткод v2.0.0 на базе Supabase Realtime (Broadcast по WebSocket):
// - Работает без бэкенда прямо со статического хостинга (Netlify / GitHub Pages / локально)
// - Хост-авторитетная схема Intent/Commit:
//   * Личное у каждого: монеты, ручные косы/триммер, рюкзак, тюки в руках, навыки игрока
//   * Общее на ферму: поле (срез + битмаск + сезон), техника и прицеп (владение + парковка + тюки),
//     пекарня (бункер + выпечка + хлеб + апгрейды пекарни + рынок), сундуки, Золотой сектор и время суток.

export const COOP_CONFIG_STORAGE_KEY = 'golden_harvest_3d_coop_cfg_v1';

// При желании можно вписать свои ключи Supabase прямо сюда, чтобы игрокам не вводить их вручную:
export const DEFAULT_SUPABASE_URL = 'https://gqemvnnnmeursuuzlcac.supabase.co';
export const DEFAULT_SUPABASE_ANON_KEY = 'sb_publishable_ewekLpUguBNw4Yw3oSF5eg_3H9L4ZWK';

export function loadSavedCoopConfig() {
  try {
    const raw = localStorage.getItem(COOP_CONFIG_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return {
      url: String(parsed.url || DEFAULT_SUPABASE_URL || '').trim(),
      anonKey: String(parsed.anonKey || DEFAULT_SUPABASE_ANON_KEY || '').trim(),
      playerName: String(parsed.playerName || '').trim() || `Фермер-${Math.floor(100 + Math.random() * 899)}`
    };
  } catch (_) {
    return {
      url: DEFAULT_SUPABASE_URL,
      anonKey: DEFAULT_SUPABASE_ANON_KEY,
      playerName: `Фермер-${Math.floor(100 + Math.random() * 899)}`
    };
  }
}

export function saveCoopConfig({ url, anonKey, playerName }) {
  try {
    localStorage.setItem(COOP_CONFIG_STORAGE_KEY, JSON.stringify({
      url: String(url || '').trim(),
      anonKey: String(anonKey || '').trim(),
      playerName: String(playerName || '').trim()
    }));
  } catch (_) {}
}

export function generateRoomCode(len = 4) {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < len; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

export function buildSupabaseRealtimeWsUrl(projectUrl, anonKey) {
  const cleanUrl = String(projectUrl || '').trim().replace(/\/+$/, '');
  const cleanKey = String(anonKey || '').trim();
  if (!cleanUrl || !cleanKey) return null;
  let host = cleanUrl.replace(/^https?:\/\//i, '').replace(/^wss?:\/\//i, '');
  host = host.split('/')[0];
  if (!host) return null;
  return `wss://${host}/realtime/v1/websocket?apikey=${encodeURIComponent(cleanKey)}&vsn=1.0.0`;
}

/**
 * Низкоуровневый транспорт Supabase Realtime Broadcast (Phoenix Channel over WebSocket).
 * Zero-dependency: использует нативный браузерный WebSocket.
 */
export class SupabaseRealtimeTransport {
  constructor({ url, anonKey, roomCode, playerId, onMessage, onStatus }) {
    this.url = url;
    this.anonKey = anonKey;
    this.roomCode = String(roomCode || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    this.playerId = playerId;
    this.onMessage = onMessage || (() => {});
    this.onStatus = onStatus || (() => {});

    this.topic = `realtime:gh3d-room-${this.roomCode}`;
    this.ws = null;
    this.refCounter = 1;
    this.joinRef = null;
    this.heartbeatTimer = null;
    this.reconnectTimer = null;
    this.reconnectAttempt = 0;
    this.maxReconnectAttempts = 8;
    this.lastActivityAt = Date.now();
    this.connected = false;
    this._closedByUser = false;

    this._onVisibility = () => {
      if (this._closedByUser || typeof document === 'undefined') return;
      if (!document.hidden && (!this.ws || (this.ws.readyState !== WebSocket.OPEN && this.ws.readyState !== WebSocket.CONNECTING))) {
        this.reconnectAttempt = 0;
        this._scheduleReconnect(350);
      }
    };
    this._onOnline = () => {
      if (this._closedByUser) return;
      if (!this.ws || (this.ws.readyState !== WebSocket.OPEN && this.ws.readyState !== WebSocket.CONNECTING)) {
        this.reconnectAttempt = 0;
        this._scheduleReconnect(400);
      }
    };
  }

  _bindBrowserListeners() {
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', this._onVisibility);
      document.addEventListener('visibilitychange', this._onVisibility);
    }
    if (typeof window !== 'undefined') {
      window.removeEventListener('online', this._onOnline);
      window.addEventListener('online', this._onOnline);
    }
  }

  _unbindBrowserListeners() {
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', this._onVisibility);
    }
    if (typeof window !== 'undefined') {
      window.removeEventListener('online', this._onOnline);
    }
  }

  _clearTimers() {
    if (this.heartbeatTimer) {
      clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
  }

  _scheduleReconnect(delayMs = null) {
    if (this._closedByUser) return;
    if (this.reconnectTimer) return;
    if (this.reconnectAttempt >= this.maxReconnectAttempts) {
      this.onStatus('failed', 'Связь с Supabase потеряна (превышено число попыток)');
      return;
    }
    const backoff = delayMs !== null ? delayMs : Math.min(8000, Math.round(1200 * Math.pow(1.65, this.reconnectAttempt)));
    this.reconnectAttempt += 1;
    this.onStatus('reconnecting', `Переподключение (${this.reconnectAttempt}/${this.maxReconnectAttempts})...`);
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      if (!this._closedByUser) this._openSocket(true);
    }, backoff);
  }

  connect() {
    const wsUrl = buildSupabaseRealtimeWsUrl(this.url, this.anonKey);
    if (!wsUrl || !this.roomCode) {
      this.onStatus('error', 'Укажи Supabase URL, Anon Key и код комнаты');
      return false;
    }
    this._closedByUser = false;
    this.reconnectAttempt = 0;
    this._bindBrowserListeners();
    return this._openSocket(false);
  }

  _openSocket(isReconnect = false) {
    const wsUrl = buildSupabaseRealtimeWsUrl(this.url, this.anonKey);
    if (!wsUrl || !this.roomCode) return false;
    this._clearTimers();
    if (this.ws) {
      try { this.ws.onopen = this.ws.onmessage = this.ws.onerror = this.ws.onclose = null; this.ws.close(); } catch (_) {}
      this.ws = null;
    }
    if (!isReconnect) {
      this.onStatus('connecting', `Подключение к комнате ${this.roomCode}...`);
    }

    let ws;
    try {
      ws = new WebSocket(wsUrl);
      this.ws = ws;
    } catch (err) {
      this.onStatus('error', `Ошибка WebSocket: ${err?.message || err}`);
      return false;
    }

    ws.addEventListener('open', () => {
      if (this.ws !== ws) return;
      this.lastActivityAt = Date.now();
      this.joinRef = String(this.refCounter++);
      this._sendFrame({
        topic: this.topic,
        event: 'phx_join',
        payload: {
          config: {
            broadcast: { self: false }
          }
        },
        ref: this.joinRef
      });

      // 15 сек heartbeat (на Android Firefox 25с часто пробивает 30с таймаут Phoenix) + watchdog 38с
      this.heartbeatTimer = setInterval(() => {
        if (this.ws !== ws) return;
        if (Date.now() - this.lastActivityAt > 38000) {
          try { ws.close(); } catch (_) {}
          return;
        }
        if (ws.readyState === WebSocket.OPEN) {
          this._sendFrame({
            topic: 'phoenix',
            event: 'heartbeat',
            payload: {},
            ref: String(this.refCounter++)
          });
        }
      }, 15000);
    });

    ws.addEventListener('message', (ev) => {
      if (this.ws !== ws) return;
      this.lastActivityAt = Date.now();
      let frame;
      try {
        frame = JSON.parse(String(ev.data || '{}'));
      } catch (_) {
        return;
      }

      if (frame.event === 'phx_reply' && frame.ref === this.joinRef) {
        if (frame.payload?.status === 'ok') {
          const wasReconnect = this.reconnectAttempt > 0;
          this.reconnectAttempt = 0;
          this.connected = true;
          this.onStatus('connected', wasReconnect ? `Связь восстановлена · ${this.roomCode}` : `Комната ${this.roomCode}`);
        } else {
          this.connected = false;
          this.onStatus('error', 'Supabase отклонил вход в канал Realtime');
        }
        return;
      }

      if (frame.event === 'phx_error' || frame.event === 'phx_close') {
        this.connected = false;
        if (!this._closedByUser) {
          this.onStatus('disconnected', 'Канал Supabase закрыт — переподключаемся...');
          this._scheduleReconnect();
        }
        return;
      }

      if (frame.event === 'broadcast' && frame.payload?.event === 'gh' && frame.payload?.payload) {
        this.onMessage(frame.payload.payload);
      }
    });

    ws.addEventListener('error', () => {
      if (this.ws !== ws || this._closedByUser) return;
      if (this.reconnectAttempt === 0 && !this.connected) {
        this.onStatus('error', 'Не удалось подключиться к Supabase Realtime (проверь URL и Anon Key)');
      }
    });

    ws.addEventListener('close', () => {
      if (this.ws !== ws) return;
      const wasConnected = this.connected;
      this.connected = false;
      if (this.heartbeatTimer) {
        clearInterval(this.heartbeatTimer);
        this.heartbeatTimer = null;
      }
      if (!this._closedByUser) {
        this.onStatus('disconnected', wasConnected ? 'Связь прервалась — переподключаемся...' : 'Соединение закрыто');
        this._scheduleReconnect();
      }
    });

    return true;
  }

  _sendFrame(frame) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      try {
        this.ws.send(JSON.stringify(frame));
      } catch (_) {}
    }
  }

  send(payload) {
    if (!this.connected || !this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    this._sendFrame({
      topic: this.topic,
      event: 'broadcast',
      payload: {
        type: 'broadcast',
        event: 'gh',
        payload
      },
      ref: String(this.refCounter++)
    });
  }

  disconnect() {
    this._closedByUser = true;
    this.connected = false;
    this._clearTimers();
    this._unbindBrowserListeners();
    if (this.ws) {
      try { this.ws.close(); } catch (_) {}
      this.ws = null;
    }
    this.onStatus('disconnected', 'Отключено');
  }
}

/**
 * Хост-авторитетная сессия совместной игры «Золотая Жатва 3D».
 * Не зависит от Three.js — полностью покрывается юнит-тестами в Node.
 */
export class CoopSession {
  constructor({ playerId, playerName, isHost = false, roomCode = '', sendFn = null, handlers = {} } = {}) {
    this.playerId = playerId || `p_${Math.random().toString(36).slice(2, 9)}`;
    this.playerName = playerName || 'Фермер';
    this.isHost = Boolean(isHost);
    this.roomCode = String(roomCode || '').toUpperCase();
    this._sendRaw = sendFn || (() => {});
    this.handlers = handlers;

    this.connected = false;
    this.hostId = this.isHost ? this.playerId : null;
    this.peers = new Map(); // pid -> { pid, name, x, y, z, yaw, toolId, carriedBales, isMoving, lastSeen }
    this.vehicleLocks = { mini_tractor: null, combine_harvester: null };

    this._baleSeq = 1;
    this._posAccum = 0;
    this._deltaAccum = 0;
    this._lastSharedSig = '';
    this._claimedBaleIds = new Set();
    this._claimedTreasures = new Set();
    this._pendingSnapChunks = new Map();
    this._hasFullSnap = this.isHost;
    this._joinRetryAccum = 0;
    this._joinRetryCount = 0;
    this._forceDeltaAccum = 0;
    this._chunkTimers = [];
  }

  setTransport(sendFn) {
    this._sendRaw = sendFn || (() => {});
  }

  markConnected() {
    this.connected = true;
    this._joinRetryAccum = 0;
    this._joinRetryCount = 0;
    if (this.isHost) {
      this.hostId = this.playerId;
      this._lastSharedSig = '';
      this.publish({ k: 'host_hello', name: this.playerName });
    } else {
      this._hasFullSnap = false;
      this.publish({ k: 'join_req', name: this.playerName });
    }
  }

  markDisconnected() {
    this.connected = false;
    for (const t of this._chunkTimers) clearTimeout(t);
    this._chunkTimers.length = 0;
  }

  publish(msg) {
    if (!this.connected) return;
    this._sendRaw({ ...msg, pid: this.playerId, ts: Date.now() });
  }

  nextBaleId() {
    return `${this.playerId}_b${this._baleSeq++}`;
  }

  getPlayerCount() {
    return 1 + this.peers.size;
  }

  getVehicleOwner(vehicleId) {
    return this.vehicleLocks[vehicleId] || null;
  }

  isVehicleLockedByOther(vehicleId) {
    const ow = this.vehicleLocks[vehicleId];
    return Boolean(ow && ow !== this.playerId);
  }

  // --- Отправка событий от локального игрока ---

  sendPlayerPose({ x, y, z, yaw, toolId, carriedBales, isMoving, outfitId = 'classic', holdingBale = false, fishSeatIndex = -1, fishingRodState = null }) {
    this.publish({
      k: 'pos',
      name: this.playerName,
      x: Number(x.toFixed(2)),
      y: Number(y.toFixed(2)),
      z: Number(z.toFixed(2)),
      yaw: Number(yaw.toFixed(3)),
      t: toolId,
      b: carriedBales | 0,
      mv: isMoving ? 1 : 0,
      sk: outfitId || 'classic',
      hb: holdingBale ? 1 : 0,
      fi: typeof fishSeatIndex === 'number' ? fishSeatIndex : -1,
      fr: fishingRodState || null
    });
  }

  sendSwing(toolId, duration = 0.44) {
    this.publish({ k: 'swing', t: toolId, dur: Number((duration || 0.44).toFixed(2)) });
  }

  sendFieldCut(indices, meta = null) {
    if ((!Array.isArray(indices) || indices.length === 0) && !meta) return;
    const payload = {
      k: this.isHost ? 'field_cut' : 'intent_field_cut',
      idx: Array.isArray(indices) ? indices : []
    };
    if (meta && Number.isFinite(Number(meta.x)) && Number.isFinite(Number(meta.z))) {
      payload.x = Number(Number(meta.x).toFixed(2));
      payload.z = Number(Number(meta.z).toFixed(2));
      if (Number.isFinite(Number(meta.r))) payload.r = Number(Number(meta.r).toFixed(2));
    }
    if (meta && Number(meta.fc) > 0) payload.fc = Number(meta.fc) | 0;
    this.publish(payload);
  }

  requestVehicleLock(vehicleId, lock, pose = null) {
    if (!['mini_tractor', 'combine_harvester'].includes(vehicleId)) return;
    if (this.isHost) {
      if (lock && this.vehicleLocks[vehicleId] && this.vehicleLocks[vehicleId] !== this.playerId) return;
      this.vehicleLocks[vehicleId] = lock ? this.playerId : null;
      this.publish({ k: 'veh_lock', vid: vehicleId, ow: this.vehicleLocks[vehicleId], pose });
    } else {
      this.publish({ k: 'intent_veh_lock', vid: vehicleId, lock: Boolean(lock), pose });
    }
  }

  sendBaleSpawn({ baleId, x, z, backX, backZ, wheatValue, isHeavy }) {
    this.publish({
      k: this.isHost ? 'bale_spawn' : 'intent_bale_spawn',
      bid: baleId,
      x: Number(x.toFixed(2)),
      z: Number(z.toFixed(2)),
      bx: Number(backX.toFixed(3)),
      bz: Number(backZ.toFixed(3)),
      val: Math.round(wheatValue),
      h: isHeavy ? 1 : 0
    });
  }

  requestBalePickup(baleId, wheatValue) {
    if (this.isHost) {
      if (this._claimedBaleIds.has(baleId)) return false;
      this._claimedBaleIds.add(baleId);
      this.publish({ k: 'bale_pick', bid: baleId, by: this.playerId, val: wheatValue });
      return true;
    }
    this.publish({ k: 'intent_bale_pick', bid: baleId, val: wheatValue });
    return true;
  }


  sendBaleHold({ baleId, wheatValue = 45, isHeavy = false, holding = true }) {
    this.publish({
      k: this.isHost ? 'bale_hold' : 'intent_bale_hold',
      bid: baleId,
      val: Math.round(wheatValue),
      h: isHeavy ? 1 : 0,
      hold: holding ? 1 : 0,
      by: this.playerId
    });
  }

  sendBaleThrow({ baleId, x, y, z, vx, vy, vz, wx = 0, wy = 0, wz = 0, wheatValue = 45, isHeavy = false, seq = 1 }) {
    this.publish({
      k: this.isHost ? 'bale_throw' : 'intent_bale_throw',
      bid: baleId,
      x: Number(x.toFixed(3)),
      y: Number(y.toFixed(3)),
      z: Number(z.toFixed(3)),
      vx: Number(vx.toFixed(3)),
      vy: Number(vy.toFixed(3)),
      vz: Number(vz.toFixed(3)),
      wx: Number(wx.toFixed(3)),
      wy: Number(wy.toFixed(3)),
      wz: Number(wz.toFixed(3)),
      val: Math.round(wheatValue),
      h: isHeavy ? 1 : 0,
      seq: seq | 0,
      from: this.playerId
    });
  }

  sendBaleCatch({ baleId, wheatValue = 45, isHeavy = false }) {
    this.publish({
      k: this.isHost ? 'bale_catch' : 'intent_bale_catch',
      bid: baleId,
      val: Math.round(wheatValue),
      h: isHeavy ? 1 : 0,
      by: this.playerId
    });
  }

  sendRadioState({ isOn, trackIndex }) {
    this.publish({
      k: this.isHost ? 'radio_state' : 'intent_radio_state',
      on: isOn ? 1 : 0,
      idx: Math.max(0, Math.floor(Number(trackIndex) || 0)),
      from: this.playerId
    });
  }

  sendAmpState({ isPlaying, trackIndex }) {
    this.publish({
      k: this.isHost ? 'amp_state' : 'intent_amp_state',
      on: isPlaying ? 1 : 0,
      idx: Math.max(0, Math.floor(Number(trackIndex) || 0)),
      from: this.playerId
    });
  }

  sendMailboxState(isOpen) {
    this.publish({
      k: this.isHost ? 'mailbox_state' : 'intent_mailbox_state',
      open: isOpen ? 1 : 0,
      from: this.playerId
    });
  }

  sendDrumHit(piece) {
    if (!piece) return;
    this.publish({
      k: this.isHost ? 'drum_hit' : 'intent_drum_hit',
      pc: String(piece).slice(0, 16),
      from: this.playerId
    });
  }

  sendGalleryScore({ score = 0, bestScore = 0, tierId = '', name = '' } = {}) {
    const cleanScore = Math.max(0, Math.floor(Number(score) || 0));
    const cleanBest = Math.max(cleanScore, Math.floor(Number(bestScore) || 0));
    this.publish({
      k: this.isHost ? 'gallery_score' : 'intent_gallery_score',
      sc: cleanScore,
      best: cleanBest,
      tier: String(tierId || ''),
      name: String(name || this.playerName || 'Фермер').slice(0, 24),
      from: this.playerId
    });
  }

  sendTrailerLoad(vehicleId, baleValues) {
    if (!Array.isArray(baleValues) || baleValues.length === 0) return;
    this.publish({
      k: this.isHost ? 'trailer_add' : 'intent_trailer_add',
      vid: vehicleId,
      vals: baleValues
    });
  }

  sendBakeryDeposit(wheatAmount, balesCount, unloadVehicleId = null) {
    this.publish({
      k: this.isHost ? 'bakery_dep' : 'intent_bakery_dep',
      w: Math.round(wheatAmount),
      b: balesCount | 0,
      vid: unloadVehicleId || null
    });
  }

  requestBakerySell() {
    if (this.isHost) return;
    this.publish({ k: 'intent_bakery_sell' });
  }

  sendSharedUnlock(kind, id, level = 1) {
    // kind: 'vehicle' (mini_tractor / combine_harvester) | 'trailer' (baleTrailer) | 'bakery_upg' (bakeSpeed/breadValue/ovenBatch)
    this.publish({
      k: this.isHost ? 'shared_unlock' : 'intent_shared_unlock',
      kind,
      id,
      lvl: level
    });
  }

  requestTreasurePickup(treasureIdx, coins) {
    if (this.isHost) {
      this.publish({ k: 'treasure_pick', idx: treasureIdx, by: this.playerId, coins });
      return;
    }
    this.publish({ k: 'intent_treasure_pick', idx: treasureIdx, coins });
  }

  sendSeasonReset(newSeason) {
    if (!this.isHost) {
      this.publish({ k: 'intent_season_reset' });
      return;
    }
    this._claimedBaleIds.clear();
    this.publish({ k: 'season_reset', season: newSeason });
  }

  requestApiaryHarvest(hiveIdx, success) {
    if (this.isHost) return;
    this.publish({ k: 'intent_apiary_harvest', idx: hiveIdx | 0, ok: success ? 1 : 0 });
  }

  sendFishOrderConsume(fishCount) {
    const cnt = Math.max(1, Math.floor(Number(fishCount) || 0));
    if (this.isHost) return;
    this.publish({ k: 'intent_fish_order_consume', n: cnt });
  }

  sendFieldRegrow(indices) {
    if (!this.isHost || !Array.isArray(indices) || indices.length === 0) return;
    this.publish({ k: 'field_regrow', idx: indices });
  }

  sendSandcastleState(intact) {
    this.publish({ k: this.isHost ? 'sandcastle_state' : 'intent_sandcastle_state', intact: intact ? 1 : 0 });
  }

  sendBye() {
    this.publish({ k: 'bye' });
  }

  // --- Тикеры хоста (2.5 Гц дельта общего состояния + таймаут пиров) ---

  step(dt, localPose, getSharedWorldStateFn = null) {
    if (!this.connected) return;

    if (!this.isHost && !this._hasFullSnap) {
      this._joinRetryAccum += dt;
      if (this._joinRetryAccum >= 2.0) {
        this._joinRetryAccum = 0;
        if (this._joinRetryCount < 6) {
          this._joinRetryCount++;
          this.publish({ k: 'join_req', name: this.playerName });
        } else if (this._joinRetryCount === 6) {
          this._joinRetryCount++;
          this.handlers.onNoHostFound?.();
        }
      }
    }

    if (localPose) {
      this._posAccum += dt;
      const posInterval = localPose.isMoving ? 0.12 : 0.65;
      if (this._posAccum >= posInterval) {
        this._posAccum = 0;
        this.sendPlayerPose(localPose);
      }
    }

    // Проверка таймаута отключившихся друзей (12 сек без пакетов)
    const now = Date.now();
    for (const [pid, peer] of this.peers.entries()) {
      if (now - peer.lastSeen > 12000) {
        this._handlePeerLeave(pid, peer);
      }
    }

    if (this.isHost && getSharedWorldStateFn) {
      this._deltaAccum += dt;
      this._forceDeltaAccum += dt;
      if (this._deltaAccum >= 0.65) {
        this._deltaAccum = 0;
        const snap = getSharedWorldStateFn();
        // Исключаем плавно тикающие таймеры из сигнатуры, чтобы не спамить Supabase Broadcast каждую секунду
        const sigObj = {
          ...snap,
          gameHour: Math.round((snap.gameHour || 0) * 10),
          market: snap.market ? { label: snap.market.label, multiplier: snap.market.multiplier } : null,
          goldenSector: snap.goldenSector ? { active: snap.goldenSector.active, x: snap.goldenSector.x, z: snap.goldenSector.z } : null,
          apiary: snap.apiary ? {
            hiveCount: snap.apiary.hiveCount,
            readyMask: (snap.apiary.hives || []).map((h) => (h?.ready ? 1 : Math.floor((h?.progress || 0) / 10)))
          } : null
        };
        const sig = JSON.stringify(sigObj);
        if (sig !== this._lastSharedSig || this._forceDeltaAccum >= 5.0) {
          this._lastSharedSig = sig;
          this._forceDeltaAccum = 0;
          this.publish({ k: 'world_delta', d: snap });
        }
      }
    }
  }

  _handlePeerLeave(pid, peer) {
    this.peers.delete(pid);
    for (const vid of ['mini_tractor', 'combine_harvester']) {
      if (this.vehicleLocks[vid] === pid) {
        this.vehicleLocks[vid] = null;
        const parkPose = peer ? { x: peer.x, z: peer.z, yaw: peer.yaw } : null;
        if (this.isHost) {
          this.publish({ k: 'veh_lock', vid, ow: null, pose: parkPose });
        }
        this.handlers.onVehicleLock?.({ vid, ownerId: null, pose: parkPose });
      }
    }
    this.handlers.onPeerLeft?.(pid, peer?.name || 'Друг');
  }

  sendFullSnapshotToGuest(targetPid, fullSnap) {
    if (!this.isHost) return;
    // Отправляем общий стейт + чанкованный битмаск поля
    const { bitmask, fieldCount, fieldTargetCount, ...rest } = fullSnap;
    this.publish({
      k: 'full_snap',
      to: targetPid,
      hostName: this.playerName,
      data: rest,
      fieldCount: fieldCount || 0,
      fieldTargetCount: fieldTargetCount || 0
    });

    if (typeof bitmask === 'string' && bitmask.length > 0) {
      const chunkSize = 2400;
      const total = Math.ceil(bitmask.length / chunkSize);
      for (let i = 0; i < total; i++) {
        const slice = bitmask.slice(i * chunkSize, (i + 1) * chunkSize);
        if (i === 0 || typeof setTimeout !== 'function') {
          this.publish({ k: 'field_chunk', to: targetPid, i, n: total, c: slice });
        } else {
          const tId = setTimeout(() => {
            if (!this.connected) return;
            this.publish({ k: 'field_chunk', to: targetPid, i, n: total, c: slice });
          }, i * 35);
          this._chunkTimers.push(tId);
        }
      }
    }
  }

  // --- Входящие сообщения ---

  handleMessage(msg) {
    if (!msg || !msg.k || msg.pid === this.playerId) return;

    const pid = msg.pid;
    const _seenPeer = this.peers.get(pid);
    if (_seenPeer) _seenPeer.lastSeen = Date.now();

    if (msg.k === 'bye') {
      const peer = this.peers.get(pid);
      if (peer) this._handlePeerLeave(pid, peer);
      return;
    }

    if (msg.k === 'pos') {
      const isNew = !this.peers.has(pid);
      const prev = this.peers.get(pid) || {};
      const peer = {
        pid,
        name: msg.name || prev.name || 'Друг',
        x: Number(msg.x) || 0,
        y: Number.isFinite(Number(msg.y)) ? Math.max(0, Number(msg.y)) : 0,
        z: Number(msg.z) || 0,
        yaw: Number(msg.yaw) || 0,
        toolId: msg.t || 'rusty_scythe',
        carriedBales: Number(msg.b) || 0,
        isMoving: Boolean(msg.mv),
        holdingBale: Boolean(msg.hb),
      fishSeatIndex: typeof msg.fi === 'number' ? msg.fi : -1,
      fishingRodState: typeof msg.fr === 'string' ? msg.fr : null,
        outfitId: msg.sk || prev.outfitId || 'classic',
        lastSeen: Date.now()
      };
      this.peers.set(pid, peer);
      if (isNew) this.handlers.onPeerJoined?.(peer);
      this.handlers.onPeerPose?.(peer);
      return;
    }

    if (msg.k === 'swing') {
      const peer = this.peers.get(pid);
      if (peer) peer.lastSeen = Date.now();
      this.handlers.onPeerSwing?.(pid, msg.t, msg.dur);
      return;
    }

    // --- Хост обрабатывает запросы (intents) гостей ---
    if (this.isHost) {
      if (msg.k === 'join_req') {
        const peer = {
          pid,
          name: msg.name || 'Друг',
          x: 0, y: 0, z: 7.2, yaw: 0,
          toolId: 'rusty_scythe', carriedBales: 0, isMoving: false,
          lastSeen: Date.now()
        };
        this.peers.set(pid, peer);
        this.handlers.onPeerJoined?.(peer);
        const snap = this.handlers.onBuildFullSnapshot?.();
        if (snap) this.sendFullSnapshotToGuest(pid, snap);
        this._posAccum = 99;
        return;
      }

      if (msg.k === 'intent_field_cut' && (Array.isArray(msg.idx) || Number.isFinite(Number(msg.x)))) {
        const meta = { x: msg.x, z: msg.z, r: msg.r, fc: msg.fc };
        const applied = this.handlers.onRemoteFieldCut?.(msg.idx || [], pid, meta);
        if (applied && applied.length > 0) {
          const out = { k: 'field_cut', idx: applied, from: pid };
          if (Number.isFinite(Number(msg.x)) && Number.isFinite(Number(msg.z))) {
            out.x = msg.x;
            out.z = msg.z;
            if (Number.isFinite(Number(msg.r))) out.r = msg.r;
          }
          if (Number(msg.fc) > 0) out.fc = msg.fc;
          this.publish(out);
        }
        return;
      }

      if (msg.k === 'intent_veh_lock' && ['mini_tractor', 'combine_harvester'].includes(msg.vid)) {
        const curOwner = this.vehicleLocks[msg.vid];
        if (msg.lock) {
          if (!curOwner || curOwner === pid) {
            this.vehicleLocks[msg.vid] = pid;
            this.publish({ k: 'veh_lock', vid: msg.vid, ow: pid, pose: msg.pose || null });
            this.handlers.onVehicleLock?.({ vid: msg.vid, ownerId: pid, pose: msg.pose || null });
          } else {
            // Отказ — техника уже занята
            this.publish({ k: 'veh_lock', vid: msg.vid, ow: curOwner, pose: null });
          }
        } else if (curOwner === pid) {
          this.vehicleLocks[msg.vid] = null;
          this.publish({ k: 'veh_lock', vid: msg.vid, ow: null, pose: msg.pose || null });
          this.handlers.onVehicleLock?.({ vid: msg.vid, ownerId: null, pose: msg.pose || null });
        }
        return;
      }

      if (msg.k === 'intent_bale_spawn') {
        this.handlers.onRemoteBaleSpawn?.(msg);
        this.publish({ ...msg, k: 'bale_spawn', from: pid });
        return;
      }

      if (msg.k === 'intent_bale_pick' && msg.bid) {
        if (!this._claimedBaleIds.has(msg.bid)) {
          this._claimedBaleIds.add(msg.bid);
          this.handlers.onRemoteBalePick?.(msg.bid, pid);
          this.publish({ k: 'bale_pick', bid: msg.bid, by: pid, val: msg.val || 45 });
        }
        return;
      }


      if (msg.k === 'intent_bale_hold' && msg.bid) {
        this.handlers.onRemoteBaleHold?.({ ...msg, by: pid });
        this.publish({ ...msg, k: 'bale_hold', by: pid });
        return;
      }

      if (msg.k === 'intent_bale_throw' && msg.bid) {
        this._claimedBaleIds.delete(msg.bid);
        this.handlers.onRemoteBaleThrow?.({ ...msg, from: pid });
        this.publish({ ...msg, k: 'bale_throw', from: pid });
        return;
      }

      if (msg.k === 'intent_bale_catch' && msg.bid) {
        this.handlers.onRemoteBaleCatch?.({ ...msg, by: pid });
        this.publish({ ...msg, k: 'bale_catch', by: pid });
        return;
      }

      if (msg.k === 'intent_radio_state') {
        this.handlers.onRemoteRadioState?.({ isOn: Boolean(msg.on), trackIndex: msg.idx || 0, from: pid });
        this.publish({ k: 'radio_state', on: msg.on ? 1 : 0, idx: msg.idx || 0, from: pid });
        return;
      }

      if (msg.k === 'intent_amp_state') {
        const idx = Math.max(0, Math.floor(Number(msg.idx) || 0));
        this.handlers.onRemoteAmpState?.({ isPlaying: Boolean(msg.on), trackIndex: idx, from: pid });
        this.publish({ k: 'amp_state', on: msg.on ? 1 : 0, idx, from: pid });
        return;
      }

      if (msg.k === 'intent_mailbox_state') {
        const open = Boolean(msg.open);
        this.handlers.onRemoteMailboxState?.({ isOpen: open, from: pid });
        this.publish({ k: 'mailbox_state', open: open ? 1 : 0, from: pid });
        return;
      }

      if (msg.k === 'intent_drum_hit' && msg.pc) {
        const piece = String(msg.pc).slice(0, 16);
        this.handlers.onRemoteDrumHit?.({ piece, from: pid });
        this.publish({ k: 'drum_hit', pc: piece, from: pid });
        return;
      }

      if (msg.k === 'intent_gallery_score') {
        const payload = {
          score: Math.max(0, Math.floor(Number(msg.sc) || 0)),
          bestScore: Math.max(0, Math.floor(Number(msg.best) || 0)),
          tierId: String(msg.tier || ''),
          name: String(msg.name || 'Фермер').slice(0, 24),
          from: pid
        };
        this.handlers.onRemoteGalleryScore?.(payload);
        this.publish({ k: 'gallery_score', sc: payload.score, best: payload.bestScore, tier: payload.tierId, name: payload.name, from: pid });
        return;
      }

      if (msg.k === 'intent_trailer_add' && Array.isArray(msg.vals)) {
        this.handlers.onRemoteTrailerAdd?.(msg.vid, msg.vals, pid);
        this.publish({ k: 'trailer_add', vid: msg.vid, vals: msg.vals, from: pid });
        return;
      }

      if (msg.k === 'intent_bakery_dep') {
        this.handlers.onRemoteBakeryDeposit?.(msg.w || 0, msg.b || 0, msg.vid || null, pid);
        return;
      }

      if (msg.k === 'intent_bakery_sell') {
        const res = this.handlers.onRemoteBakerySellRequest?.(pid);
        if (res && res.coins > 0) {
          this.publish({
            k: 'sell_grant',
            to: pid,
            loaves: res.loaves,
            coins: res.coins,
            priceEach: res.priceEach
          });
        }
        return;
      }

      if (msg.k === 'intent_shared_unlock') {
        this.handlers.onSharedUnlock?.(msg.kind, msg.id, msg.lvl || 1, pid);
        this.publish({ k: 'shared_unlock', kind: msg.kind, id: msg.id, lvl: msg.lvl || 1, from: pid });
        return;
      }

      if (msg.k === 'intent_treasure_pick') {
        const res = this.handlers.onRemoteTreasureRequest?.(msg.idx, pid);
        if (res && res.ok) {
          this.publish({ k: 'treasure_pick', idx: msg.idx, by: pid, coins: res.coins });
        }
        return;
      }

      if (msg.k === 'intent_apiary_harvest') {
        const res = this.handlers.onRemoteApiaryHarvestRequest?.(msg.idx | 0, Boolean(msg.ok), pid);
        if (res) {
          this.publish({
            k: 'apiary_harvest',
            to: pid,
            idx: msg.idx | 0,
            ok: res.ok ? 1 : 0,
            harvested: res.harvested ? 1 : 0,
            totalHoney: res.totalHoney || 0
          });
        }
        return;
      }

      if (msg.k === 'intent_fish_order_consume') {
        this.handlers.onRemoteFishOrderConsume?.(Math.max(1, Math.floor(Number(msg.n) || 1)), pid);
        return;
      }

      if (msg.k === 'intent_sandcastle_state') {
        const intact = Boolean(msg.intact);
        this.handlers.onRemoteSandcastleState?.(intact, pid);
        this.publish({ k: 'sandcastle_state', intact: intact ? 1 : 0, from: pid });
        return;
      }

      if (msg.k === 'intent_season_reset') {
        const res = this.handlers.onRemoteSeasonResetRequest?.(pid);
        if (res && res.ok) {
          this._claimedBaleIds.clear();
          this.publish({ k: 'season_reset', season: res.newSeason });
        }
        return;
      }
      return;
    }

    // --- Гость принимает авторитетные коммиты от Хоста ---
    if (!this.hostId && ['host_hello', 'full_snap', 'world_delta', 'field_cut', 'veh_lock', 'bale_spawn', 'bale_hold', 'bale_throw', 'bale_catch', 'radio_state', 'amp_state', 'mailbox_state', 'drum_hit', 'season_reset'].includes(msg.k)) {
      this.hostId = pid;
    }
    if (msg.k === 'host_hello') {
      const hostChanged = Boolean(this.hostId && this.hostId !== pid);
      this.hostId = pid;
      if (!this._hasFullSnap || hostChanged) {
        this._hasFullSnap = false;
        this._joinRetryCount = 0;
        this.publish({ k: 'join_req', name: this.playerName });
      }
      return;
    }
    if (msg.k === 'full_snap' && (!msg.to || msg.to === this.playerId)) {
      this.hostId = pid;
    }
    if (this.hostId && pid !== this.hostId) return;

    if (msg.k === 'full_snap' && (!msg.to || msg.to === this.playerId)) {
      this._hasFullSnap = true;
      if (!this.peers.has(pid)) {
        const hostPeer = {
          pid,
          name: msg.hostName || 'Хост',
          x: 0, y: 0, z: 7.2, yaw: 0,
          toolId: 'rusty_scythe', carriedBales: 0, isMoving: false, holdingBale: false,
          lastSeen: Date.now()
        };
        this.peers.set(pid, hostPeer);
        this.handlers.onPeerJoined?.(hostPeer);
      }
      if (msg.data?.vehicleLocks) {
        this.vehicleLocks = { ...this.vehicleLocks, ...msg.data.vehicleLocks };
      }
      this.handlers.onApplyFullSnapshot?.(msg.data, msg.fieldCount || 0, msg.fieldTargetCount || 0);
      return;
    }

    if (msg.k === 'field_chunk' && (!msg.to || msg.to === this.playerId)) {
      this._pendingSnapChunks.set(msg.i, msg.c);
      if (this._pendingSnapChunks.size >= msg.n) {
        let joined = '';
        for (let i = 0; i < msg.n; i++) joined += this._pendingSnapChunks.get(i) || '';
        this._pendingSnapChunks.clear();
        this.handlers.onApplyFieldBitmask?.(joined);
      }
      return;
    }

    if (msg.k === 'world_delta' && msg.d) {
      if (msg.d.vehicleLocks) {
        this.vehicleLocks = { ...this.vehicleLocks, ...msg.d.vehicleLocks };
      }
      this.handlers.onApplyWorldDelta?.(msg.d);
      return;
    }

    if (msg.k === 'field_cut' && msg.from !== this.playerId && (Array.isArray(msg.idx) || Number.isFinite(Number(msg.x)))) {
      const meta = { x: msg.x, z: msg.z, r: msg.r, fc: msg.fc };
      this.handlers.onRemoteFieldCut?.(msg.idx || [], msg.from || pid, meta);
      return;
    }

    if (msg.k === 'veh_lock') {
      this.vehicleLocks[msg.vid] = msg.ow || null;
      this.handlers.onVehicleLock?.({ vid: msg.vid, ownerId: msg.ow || null, pose: msg.pose || null });
      return;
    }

    if (msg.k === 'bale_spawn' && msg.from !== this.playerId) {
      this.handlers.onRemoteBaleSpawn?.(msg);
      return;
    }

    if (msg.k === 'bale_pick') {
      this.handlers.onRemoteBalePick?.(msg.bid, msg.by, msg.val || 45);
      return;
    }


    if (msg.k === 'bale_hold' && msg.by !== this.playerId) {
      this.handlers.onRemoteBaleHold?.(msg);
      return;
    }

    if (msg.k === 'bale_throw' && msg.from !== this.playerId) {
      this.handlers.onRemoteBaleThrow?.(msg);
      return;
    }

    if (msg.k === 'bale_catch' && msg.by !== this.playerId) {
      this.handlers.onRemoteBaleCatch?.(msg);
      return;
    }

    if (msg.k === 'radio_state' && msg.from !== this.playerId) {
      this.handlers.onRemoteRadioState?.({ isOn: Boolean(msg.on), trackIndex: msg.idx || 0, from: msg.from || pid });
      return;
    }

    if (msg.k === 'amp_state' && msg.from !== this.playerId) {
      this.handlers.onRemoteAmpState?.({ isPlaying: Boolean(msg.on), trackIndex: Math.max(0, Math.floor(Number(msg.idx) || 0)), from: msg.from || pid });
      return;
    }

    if (msg.k === 'mailbox_state' && msg.from !== this.playerId) {
      this.handlers.onRemoteMailboxState?.({ isOpen: Boolean(msg.open), from: msg.from || pid });
      return;
    }

    if (msg.k === 'drum_hit' && msg.from !== this.playerId && msg.pc) {
      this.handlers.onRemoteDrumHit?.({ piece: String(msg.pc).slice(0, 16), from: msg.from || pid });
      return;
    }

    if (msg.k === 'gallery_score' && msg.from !== this.playerId) {
      this.handlers.onRemoteGalleryScore?.({
        score: Math.max(0, Math.floor(Number(msg.sc) || 0)),
        bestScore: Math.max(0, Math.floor(Number(msg.best) || 0)),
        tierId: String(msg.tier || ''),
        name: String(msg.name || 'Фермер').slice(0, 24),
        from: msg.from || pid
      });
      return;
    }

    if (msg.k === 'trailer_add' && msg.from !== this.playerId) {
      this.handlers.onRemoteTrailerAdd?.(msg.vid, msg.vals || [], msg.from || pid);
      return;
    }

    if (msg.k === 'sell_grant' && msg.to === this.playerId) {
      this.handlers.onSellGrant?.(msg);
      return;
    }

    if (msg.k === 'shared_unlock' && msg.from !== this.playerId) {
      this.handlers.onSharedUnlock?.(msg.kind, msg.id, msg.lvl || 1, msg.from || pid);
      return;
    }

    if (msg.k === 'treasure_pick') {
      this.handlers.onRemoteTreasurePick?.(msg.idx, msg.by, msg.coins || 0);
      return;
    }

    if (msg.k === 'apiary_harvest' && msg.to === this.playerId) {
      this.handlers.onApiaryHarvestResult?.({
        hiveIdx: msg.idx | 0,
        ok: Boolean(msg.ok),
        harvested: Boolean(msg.harvested),
        totalHoney: msg.totalHoney || 0
      });
      return;
    }

    if (msg.k === 'field_regrow' && Array.isArray(msg.idx)) {
      this.handlers.onRemoteFieldRegrow?.(msg.idx);
      return;
    }

    if (msg.k === 'sandcastle_state' && msg.from !== this.playerId) {
      this.handlers.onRemoteSandcastleState?.(Boolean(msg.intact), msg.from || pid);
      return;
    }

    if (msg.k === 'season_reset') {
      this.handlers.onRemoteSeasonReset?.(msg.season);
    }
  }
}

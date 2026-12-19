// Мини-игра рыбалки в стиле Stardew Valley (v3.1.0) — чистая логика без Three.js.
// Состояния: 'idle' -> 'seated' -> 'waiting' -> 'bite' -> 'reeling' -> 'result' -> 'seated'

import { FISH_SPECIES, FISHING_TACKLE_UPGRADES, rollFishSpecies } from '../config/balance.js';

export class FishingSystem {
  constructor() {
    this.phase = 'idle';
    this.seatIndex = null; // 0 или 1 (для 2 стульчиков в коопе)
    this.phaseTimer = 0;
    this.biteDelay = 2.6;
    this.biteWindow = 1.75;
    this.tackle = { bobber: 0, bait: 0, reel: 0 };
    this.isRaining = false;

    // Параметры текущей поклёвки (Stardew Valley)
    this.species = null;
    this.fishPos = 0.5;        // [0..1] позиция рыбки по вертикали
    this.fishTarget = 0.5;
    this.fishMoveTimer = 0;
    this.barPos = 0.25;        // [0..1 - barHeight] нижний край зелёного ползунка
    this.barVel = 0;
    this.barHeight = 0.26;
    this.progress = 0.28;      // [0..1] шкала вываживания
    this.isCatching = false;
    this.lastResult = null;    // { caught: boolean, species, weightKg, fishValue }
  }

  isActive() {
    return this.phase !== 'idle';
  }

  getRodState() {
    if (this.phase === 'idle') return null;
    if (this.phase === 'seated') return 'held';
    if (this.phase === 'waiting' || this.phase === 'bite') return 'cast';
    if (this.phase === 'reeling') return 'hooked';
    if (this.phase === 'result') return this.lastResult?.caught ? 'hooked' : 'held';
    return 'held';
  }

  setTackle(tackle = null) {
    this.tackle = {
      bobber: Math.max(0, Math.min(3, Math.floor(Number(tackle?.bobber) || 0))),
      bait: Math.max(0, Math.min(3, Math.floor(Number(tackle?.bait) || 0))),
      reel: Math.max(0, Math.min(3, Math.floor(Number(tackle?.reel) || 0)))
    };
  }

  setWeatherRain(isRaining) {
    this.isRaining = Boolean(isRaining);
  }

  sitDown(seatIndex = 0, tackle = null) {
    if (tackle) this.setTackle(tackle);
    this.seatIndex = seatIndex;
    this.phase = 'seated';
    this.phaseTimer = 0;
    this.species = null;
    this.lastResult = null;
  }

  standUp() {
    this.phase = 'idle';
    this.seatIndex = null;
    this.species = null;
    this.lastResult = null;
  }

  /**
   * Вызывается при нажатии «Забросить / Подсечь» (Space / клик / тап).
   * Возвращает событие для звуков и всплесков: 'cast' | 'hooked' | 'early_pull' | null
   */
  triggerAction(rng = Math.random) {
    if (this.phase === 'seated' || this.phase === 'result') {
      this.phase = 'waiting';
      this.phaseTimer = 0;
      const baitLvl = this.tackle?.bait || 0;
      const waitMult = Math.max(0.45, 1 - baitLvl * (FISHING_TACKLE_UPGRADES.bait.biteSpeedBonusPerLevel || 0.16));
      this.biteDelay = (1.7 + rng() * 2.5) * waitMult;
      this.species = null;
      this.lastResult = null;
      return 'cast';
    }
    if (this.phase === 'waiting') {
      // Рано выдернул до поклёвки — просто сматываем обратно в руки
      this.phase = 'seated';
      this.phaseTimer = 0;
      return 'early_pull';
    }
    if (this.phase === 'bite') {
      // Подсечка! Стартуем мини-игру в стиле Stardew Valley!
      const sp = rollFishSpecies(rng, this.tackle?.bait || 0, this.isRaining ? 0.20 : 0);
      this.species = sp;
      const diff = sp.difficulty ?? 0.35;
      const bobberBonus = (this.tackle?.bobber || 0) * (FISHING_TACKLE_UPGRADES.bobber.barWidthBonusPerLevel || 0.045);
      this.barHeight = Math.min(0.46, Math.max(0.18, 0.29 - diff * 0.09 + bobberBonus));
      this.barPos = 0.20;
      this.barVel = 0.25;
      this.fishPos = 0.35 + rng() * 0.30;
      this.fishTarget = 0.25 + rng() * 0.55;
      this.fishMoveTimer = 0.35;
      this.progress = 0.28;
      this.isCatching = false;
      this.phase = 'reeling';
      this.phaseTimer = 0;
      return 'hooked';
    }
    return null;
  }

  /**
   * Обновление мини-игры каждый кадр.
   * @param {number} dt
   * @param {boolean} isHolding - удерживает ли игрок кнопку подъёма ползунка
   * @param {Function} rng
   * @returns {object|null} событие: { type: 'bite' | 'caught' | 'escaped', ... }
   */
  update(dt, isHolding = false, rng = Math.random) {
    const safeDt = Math.min(0.05, Math.max(0, dt));
    if (this.phase === 'idle' || this.phase === 'seated') return null;

    this.phaseTimer += safeDt;

    if (this.phase === 'waiting') {
      if (this.phaseTimer >= this.biteDelay) {
        this.phase = 'bite';
        this.phaseTimer = 0;
        return { type: 'bite' };
      }
      return null;
    }

    if (this.phase === 'bite') {
      if (this.phaseTimer >= this.biteWindow) {
        this.phase = 'result';
        this.phaseTimer = 0;
        this.lastResult = { caught: false, reason: 'missed_bite', species: null, weightKg: 0, fishValue: 0 };
        return { type: 'escaped', reason: 'missed_bite' };
      }
      return null;
    }

    if (this.phase === 'reeling') {
      const sp = this.species || FISH_SPECIES[0];
      const diff = sp.difficulty ?? 0.35;

      // 1. Физика зелёного ползунка (как в Stardew Valley: тяга вверх + гравитация + мягкий отскок от дна)
      const accel = isHolding ? 2.55 : -2.20;
      this.barVel += accel * safeDt;
      this.barVel = Math.max(-1.65, Math.min(1.65, this.barVel));
      this.barPos += this.barVel * safeDt;

      const maxBarPos = 1.0 - this.barHeight;
      if (this.barPos < 0) {
        this.barPos = 0;
        this.barVel = Math.abs(this.barVel) > 0.25 ? -this.barVel * 0.32 : 0;
      } else if (this.barPos > maxBarPos) {
        this.barPos = maxBarPos;
        this.barVel = 0;
      }

      // 2. Поведение рыбы (чем выше difficulty, тем резче и чаще меняет высоту)
      this.fishMoveTimer -= safeDt;
      if (this.fishMoveTimer <= 0) {
        const jumpSpan = 0.28 + diff * 0.56;
        const rawTarget = this.fishPos + (rng() * 2 - 1) * jumpSpan;
        this.fishTarget = Math.max(0.06, Math.min(0.94, rawTarget));
        this.fishMoveTimer = Math.max(0.32, (1.15 - diff * 0.65) * (0.65 + rng() * 0.7));
      }
      const fishSpeed = 0.45 + diff * 0.92;
      const delta = this.fishTarget - this.fishPos;
      const step = Math.sign(delta) * Math.min(Math.abs(delta), fishSpeed * safeDt);
      this.fishPos = Math.max(0.04, Math.min(0.96, this.fishPos + step));

      // 3. Проверка перекрытия и прогресс поимки
      const inZone = this.fishPos >= this.barPos - 0.025 && this.fishPos <= this.barPos + this.barHeight + 0.025;
      this.isCatching = inZone;
      const reelLvl = this.tackle?.reel || 0;
      if (inZone) {
        const catchSpeed = 0.26 * (1 + reelLvl * (FISHING_TACKLE_UPGRADES.reel.catchSpeedBonusPerLevel || 0.10));
        this.progress = Math.min(1.0, this.progress + catchSpeed * safeDt);
      } else {
        const drainMult = Math.max(0.42, 1 - reelLvl * (FISHING_TACKLE_UPGRADES.reel.drainReductionPerLevel || 0.18));
        const drain = (0.13 + diff * 0.06) * drainMult;
        this.progress = Math.max(0.0, this.progress - drain * safeDt);
      }

      if (this.progress >= 1.0) {
        const [minW, maxW] = sp.weightRange || [0.5, 1.5];
        const weightKg = Number((minW + rng() * (maxW - minW)).toFixed(2));
        this.lastResult = {
          caught: true,
          species: sp,
          weightKg,
          fishValue: sp.fishValue || 1
        };
        this.phase = 'result';
        this.phaseTimer = 0;
        return { type: 'caught', ...this.lastResult };
      }

      if (this.progress <= 0.0) {
        this.lastResult = { caught: false, reason: 'lost_fish', species: sp, weightKg: 0, fishValue: 0 };
        this.phase = 'result';
        this.phaseTimer = 0;
        return { type: 'escaped', reason: 'lost_fish', species: sp };
      }

      return null;
    }

    if (this.phase === 'result') {
      if (this.phaseTimer >= 2.1) {
        this.phase = 'seated';
        this.phaseTimer = 0;
      }
      return null;
    }

    return null;
  }

  getHudSnapshot() {
    return {
      phase: this.phase,
      seatIndex: this.seatIndex,
      rodState: this.getRodState(),
      species: this.species,
      fishPos: this.fishPos,
      barPos: this.barPos,
      barHeight: this.barHeight,
      progress: this.progress,
      isCatching: this.isCatching,
      lastResult: this.lastResult
    };
  }
}

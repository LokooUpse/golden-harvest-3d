// Состояние игры v1.4.0: безопасные сохранения (localStorage + IndexedDB),
// динамическая цена хлеба (рыночный спрос), тюки от комбайна, находки и доска достижений.

import { CONSTELLATIONS, getObservatoryTierForCount } from '../config/observatoryConfig.js';
import { MAILBOX_LETTERS, getUnlockedMailboxLetters, getUnreadMailboxCount } from '../config/mailboxLetters.js';
import {
  CURRENT_SCHEMA_VERSION,
  TOOLS,
  UPGRADES,
  WHEAT_PER_LOAF,
  MAX_CARRIED_BALES,
  WHEAT_PER_BALE,
  WHEAT_PER_TRACTOR_BALE,
  SEASON_CLEAR_THRESHOLD,
  MARKET_STATES,
  ACHIEVEMENTS,
  getToolById,
  getUpgradeCost,
  getBackpackCapacity,
  getMaxCarriedBales,
  getTrailerBaleCapacity,
  getSeasonRewardCoins,
  getDynamicBreadSellPrice,
  getBakeTimePerCycle,
  getOvenBatchLoaves,
  BAKERY_RECIPES,
  ARTIFACTS,
  VEHICLE_PAINTS,
  FARMER_OUTFITS,
  HUB_DECOR_ITEMS,
  getRecipeById,
  getRecipeSellPrice,
  getRecipeBakeTime,
  FENCE_STYLES,
  getFenceStyleById,
  getVehiclePaintById,
  getFarmerOutfitById,
  isToolUnlockedToBuy,
  generateBakeryOrder,
  generateUrgentOrder,
  TRACTOR_ATTACHMENTS,
  BARN_STAGES,
  BARN_MODULES,
  getTractorAttachmentById,
  getBarnStageDef,
  getBarnModuleDef,
  SHOOTING_GALLERY_CONFIG,
  getShootingGalleryTier,
  getShootingGalleryRifleSpec,
  getMarketStatesForSeason,
  generateConstructionContract,
  FISHING_ROD_PRICE,
  FISHING_TACKLE_UPGRADES,
  FISH_ORDER_COOLDOWN_SEC,
  getFishingTackleCost,
  generateFishOrder,
  WINDMILL_STAGES,
  getWindmillStageDef,
  isRecipeUnlockedByWindmill,
  APIARY_CONFIG,
  getApiaryHivePrice,
  getApiaryFillRateMultiplier,
  RECIPE_DEMAND_MIN,
  RECIPE_DEMAND_MAX,
  RECIPE_DEMAND_SELL_STEP,
  RECIPE_DEMAND_RECOVER_STEP,
  getRecipeDemandMultiplier
} from '../config/balance.js';

export const SAVE_STORAGE_KEY = 'golden_harvest_3d_save_v1';
export const SETTINGS_STORAGE_KEY = 'golden_harvest_3d_settings_v1';
const IDB_NAME = 'golden_harvest_3d_db';
const IDB_STORE = 'saves';

export function createInitialGameState() {
  const upgrades = {
    backpack: 0,
    baleCarry: 0,
    baleTrailer: 0,
    speed: 0,
    yield: 0,
    magnet: 0,
    bakeSpeed: 0,
    breadValue: 0,
    ovenBatch: 0
  };
  return {
    version: CURRENT_SCHEMA_VERSION,
    coins: 0,
    season: 1,
    finaleCelebratedSeason: 0,
    wheatInBackpack: 0,
    carriedBales: 0,
    carriedBaleValues: [],
    parkedVehicles: {
      mini_tractor: null,
      combine_harvester: null
    },
    trailerBales: {
      mini_tractor: [],
      combine_harvester: []
    },
    bakeryHopperWheat: 0,
    bakeryBakeProgress: 0,
    bakeryReadyLoaves: 0,
    bakeryReadyByRecipe: { country_loaf: 0, sweet_karavay: 0, honey_pie: 0, fish_pie: 0 },
    windmillStage: 0,
    activeRecipeId: 'country_loaf',
    unlockedRecipes: ['country_loaf', 'fish_pie'],
    recipeDemand: { country_loaf: 1.0, sweet_karavay: 1.0, honey_pie: 1.0, fish_pie: 1.0 },
    fishInventory: 0,
    honeyInventory: 0,
    apiary: {
      hiveCount: 0,
      hives: [],
      totalHarvested: 0,
      totalFailed: 0
    },
    fishing: {
      rodOwned: false,
      tackle: { bobber: 0, bait: 0, reel: 0 },
      totalCaught: 0,
      bestWeightKg: 0,
      bestSpeciesId: null,
      caughtBySpecies: {},
      bestWeightBySpecies: {},
      fishOrder: null,
      fishOrderCooldown: 0
    },
    ownedTools: ['rusty_scythe'],
    equippedToolId: 'rusty_scythe',
    upgrades,
    unlockedAchievements: [],
    foundArtifacts: [],
    cosmetics: {
      vehiclePaint: 'classic_red',
      fenceStyle: 'classic_ranch',
      farmerOutfit: 'classic',
      hubClockColor: 'red',
      ownedPaints: ['classic_red'],
      ownedOutfits: ['classic'],
      ownedDecor: []
    },
    urgentOrder: null,
    urgentOrderCooldown: 120,
    orderStreak: 0,
    stats: {
      totalWheatHarvested: 0,
      totalGoldenHarvested: 0,
      totalLoavesBaked: 0,
      totalLoavesSold: 0,
      totalCoinsEarned: 0,
      fieldsCleared: 0,
      ordersCompleted: 0,
      bestOrderStreak: 0,
      treasuresFound: 0,
      balesDelivered: 0,
      maxCombo: 0,
      maxClearedPercent: 0,
      constructionContractsCompleted: 0,
      cultivatedPlots: 0,
      totalHoneyCollected: 0,
      fishPiesBaked: 0,
      drumHits: 0,
      ampTracksPlayed: 0,
      hoopShotsTotal: 0,
      bestHoopStreak: 0,
      hoopLongShots: 0
    },
    onboarding: {
      harvestedFirstWheat: false,
      deliveredToBakery: false,
      soldFirstBread: false,
      boughtFirstUpgrade: false
    },
    activeOrder: generateBakeryOrder(0, upgrades, 'rusty_scythe'),
    barn: {
      stage: 0,
      modules: []
    },
    shootingGallery: {
      bestScore: 0,
      bestTier: 'none',
      roundsPlayed: 0,
      totalHits: 0,
      bestStreak: 0,
      bestAccuracy: 0,
      rifleLevel: 0
    },
    observatory: {
      discoveredConstellations: [],
      shootingStarsSpotted: 0,
      sessionsCount: 0
    },
    mailbox: {
      readIds: [],
      noticedIds: ['tut_welcome'],
      visitedObservatory: false,
      playedMusic: false
    },
    materials: {
      timber: 0,
      bricks: 0,
      blueprints: 0
    },
    ownedAttachments: ['none'],
    activeAttachmentId: 'none',
    constructionContract: generateConstructionContract(0, 1, ['rusty_scythe']),
    fieldBitmask: null,
    fieldCount: 0,
    savedAt: Date.now()
  };
}

export function migrateSaveData(raw) {
  if (!raw || typeof raw !== 'object') {
    return { ok: false, reason: 'invalid', state: createInitialGameState() };
  }
  const v = Number(raw.version || 0);
  if (v > CURRENT_SCHEMA_VERSION) {
    return {
      ok: false,
      reason: 'newer_schema',
      state: createInitialGameState(),
      foundVersion: v
    };
  }

  const base = createInitialGameState();
  const validToolIds = new Set(TOOLS.map((t) => t.id));
  const ownedTools = Array.isArray(raw.ownedTools)
    ? Array.from(new Set(['rusty_scythe', ...raw.ownedTools.filter((id) => validToolIds.has(id))]))
    : ['rusty_scythe'];
  const equippedToolId = ownedTools.includes(raw.equippedToolId) ? raw.equippedToolId : ownedTools[0];

  const upgrades = { ...base.upgrades };
  if (raw.upgrades && typeof raw.upgrades === 'object') {
    for (const key of Object.keys(UPGRADES)) {
      const val = Math.floor(Number(raw.upgrades[key]) || 0);
      upgrades[key] = Math.max(0, Math.min(UPGRADES[key].maxLevel, val));
    }
  }

  const validAchIds = new Set(ACHIEVEMENTS.map((a) => a.id));
  const unlockedAchievements = Array.isArray(raw.unlockedAchievements)
    ? Array.from(new Set(raw.unlockedAchievements.filter((id) => validAchIds.has(id))))
    : [];

  const ordersCompleted = Math.max(0, Math.floor(Number(raw.stats?.ordersCompleted) || 0));
  let activeOrder = null;
  if (raw.activeOrder && typeof raw.activeOrder === 'object' && raw.activeOrder.target > 0) {
    activeOrder = {
      id: String(raw.activeOrder.id || `order_${ordersCompleted}`),
      type: ['sell_bread', 'harvest_wheat', 'golden_wheat'].includes(raw.activeOrder.type)
        ? raw.activeOrder.type
        : 'harvest_wheat',
      title: String(raw.activeOrder.title || 'Заказ пекаря'),
      target: Math.max(1, Math.floor(Number(raw.activeOrder.target) || 10)),
      progress: Math.max(0, Number(raw.activeOrder.progress) || 0),
      reward: Math.max(10, Math.floor(Number(raw.activeOrder.reward) || 30))
    };
  } else {
    activeOrder = generateBakeryOrder(ordersCompleted, upgrades, equippedToolId);
  }

  const maxCap = getBackpackCapacity(upgrades, equippedToolId);
  const state = {
    version: CURRENT_SCHEMA_VERSION,
    coins: Math.max(0, Math.floor(Number(raw.coins) || 0)),
    season: Math.max(1, Math.floor(Number(raw.season) || 1)),
    finaleCelebratedSeason: Math.max(0, Math.floor(Number(raw.finaleCelebratedSeason) || 0)),
    wheatInBackpack: Math.max(0, Math.min(maxCap, Number(raw.wheatInBackpack) || 0)),
    carriedBaleValues: Array.isArray(raw.carriedBaleValues)
      ? raw.carriedBaleValues.slice(0, MAX_CARRIED_BALES).map((v) => Math.max(10, Math.round(Number(v) || WHEAT_PER_BALE)))
      : Array.from({ length: Math.max(0, Math.min(MAX_CARRIED_BALES, Math.floor(Number(raw.carriedBales) || 0))) }, () => WHEAT_PER_BALE),
    carriedBales: Array.isArray(raw.carriedBaleValues)
      ? Math.min(MAX_CARRIED_BALES, raw.carriedBaleValues.length)
      : Math.max(0, Math.min(MAX_CARRIED_BALES, Math.floor(Number(raw.carriedBales) || 0))),
    parkedVehicles: {
      mini_tractor: raw.parkedVehicles?.mini_tractor && Number.isFinite(raw.parkedVehicles.mini_tractor.x)
        ? { x: Number(raw.parkedVehicles.mini_tractor.x), z: Number(raw.parkedVehicles.mini_tractor.z), yaw: Number(raw.parkedVehicles.mini_tractor.yaw) || 0 }
        : null,
      combine_harvester: raw.parkedVehicles?.combine_harvester && Number.isFinite(raw.parkedVehicles.combine_harvester.x)
        ? { x: Number(raw.parkedVehicles.combine_harvester.x), z: Number(raw.parkedVehicles.combine_harvester.z), yaw: Number(raw.parkedVehicles.combine_harvester.yaw) || 0 }
        : null
    },
    trailerBales: {
      mini_tractor: Array.isArray(raw.trailerBales?.mini_tractor)
        ? raw.trailerBales.mini_tractor.slice(0, 16).map((v) => Math.max(10, Math.round(Number(v) || WHEAT_PER_BALE)))
        : [],
      combine_harvester: Array.isArray(raw.trailerBales?.combine_harvester)
        ? raw.trailerBales.combine_harvester.slice(0, 16).map((v) => Math.max(10, Math.round(Number(v) || WHEAT_PER_BALE)))
        : []
    },
    bakeryHopperWheat: Math.max(0, Number(raw.bakeryHopperWheat) || 0),
    bakeryBakeProgress: Math.max(0, Number(raw.bakeryBakeProgress) || 0),
    bakeryReadyLoaves: Math.max(0, Math.floor(Number(raw.bakeryReadyLoaves) || 0)),
    ownedTools,
    equippedToolId,
    upgrades,
    unlockedAchievements,
    stats: {
      totalWheatHarvested: Math.max(0, Math.floor(Number(raw.stats?.totalWheatHarvested) || 0)),
      totalGoldenHarvested: Math.max(0, Math.floor(Number(raw.stats?.totalGoldenHarvested) || 0)),
      totalLoavesBaked: Math.max(0, Math.floor(Number(raw.stats?.totalLoavesBaked) || 0)),
      totalLoavesSold: Math.max(0, Math.floor(Number(raw.stats?.totalLoavesSold ?? raw.stats?.totalLoavesBaked) || 0)),
      totalCoinsEarned: Math.max(0, Math.floor(Number(raw.stats?.totalCoinsEarned) || 0)),
      fieldsCleared: Math.max(0, Math.floor(Number(raw.stats?.fieldsCleared) || 0)),
      ordersCompleted,
      bestOrderStreak: Math.max(0, Math.floor(Number(raw.stats?.bestOrderStreak) || 0)),
      treasuresFound: Math.max(0, Math.floor(Number(raw.stats?.treasuresFound) || 0)),
      balesDelivered: Math.max(0, Math.floor(Number(raw.stats?.balesDelivered) || 0)),
      maxCombo: Math.max(0, Math.floor(Number(raw.stats?.maxCombo) || 0)),
      maxClearedPercent: Math.max(0, Number(raw.stats?.maxClearedPercent) || 0),
      constructionContractsCompleted: Math.max(0, Math.floor(Number(raw.stats?.constructionContractsCompleted) || 0)),
      cultivatedPlots: Math.max(0, Math.floor(Number(raw.stats?.cultivatedPlots) || 0)),
      totalHoneyCollected: Math.max(0, Math.floor(Number(raw.stats?.totalHoneyCollected) || 0)),
      fishPiesBaked: Math.max(0, Math.floor(Number(raw.stats?.fishPiesBaked) || 0)),
      drumHits: Math.max(0, Math.floor(Number(raw.stats?.drumHits) || 0)),
      ampTracksPlayed: Math.max(0, Math.floor(Number(raw.stats?.ampTracksPlayed) || 0)),
      hoopShotsTotal: Math.max(0, Math.floor(Number(raw.stats?.hoopShotsTotal) || 0)),
      bestHoopStreak: Math.max(0, Math.floor(Number(raw.stats?.bestHoopStreak) || 0)),
      hoopLongShots: Math.max(0, Math.floor(Number(raw.stats?.hoopLongShots) || 0))
    },
    onboarding: {
      harvestedFirstWheat: Boolean(raw.onboarding?.harvestedFirstWheat),
      deliveredToBakery: Boolean(raw.onboarding?.deliveredToBakery),
      soldFirstBread: Boolean(raw.onboarding?.soldFirstBread),
      boughtFirstUpgrade: Boolean(raw.onboarding?.boughtFirstUpgrade)
    },
    windmillStage: (() => {
      if (raw.windmillStage !== undefined && Number.isFinite(Number(raw.windmillStage))) {
        return Math.max(0, Math.min(2, Math.floor(Number(raw.windmillStage))));
      }
      const hadAdvRec = Array.isArray(raw.unlockedRecipes) && raw.unlockedRecipes.some((id) => id === 'sweet_karavay' || id === 'honey_pie');
      if ((Number(raw.season) || 1) > 1 || hadAdvRec || (Number(raw.stats?.totalLoavesBaked) || 0) >= 30) {
        return 2;
      }
      return 0;
    })(),
    activeRecipeId: BAKERY_RECIPES.some((r) => r.id === raw.activeRecipeId) ? raw.activeRecipeId : 'country_loaf',
    unlockedRecipes: Array.isArray(raw.unlockedRecipes)
      ? Array.from(new Set(['country_loaf', 'fish_pie', ...raw.unlockedRecipes.filter((id) => BAKERY_RECIPES.some((r) => r.id === id))]))
      : ['country_loaf', 'fish_pie'],
    recipeDemand: (() => {
      const out = { country_loaf: 1.0, sweet_karavay: 1.0, honey_pie: 1.0, fish_pie: 1.0 };
      if (raw.recipeDemand && typeof raw.recipeDemand === 'object') {
        for (const k of Object.keys(out)) {
          const v = Number(raw.recipeDemand[k]);
          if (Number.isFinite(v)) out[k] = Math.max(RECIPE_DEMAND_MIN, Math.min(RECIPE_DEMAND_MAX, v));
        }
      }
      return out;
    })(),
    honeyInventory: Math.max(0, Math.floor(Number(raw.honeyInventory) || 0)),
    apiary: (() => {
      const a = raw.apiary && typeof raw.apiary === 'object' ? raw.apiary : {};
      const hiveCount = Math.max(0, Math.min(APIARY_CONFIG.MAX_HIVES, Math.floor(Number(a.hiveCount) || 0)));
      const hives = [];
      for (let i = 0; i < hiveCount; i++) {
        const src = Array.isArray(a.hives) && a.hives[i] ? a.hives[i] : {};
        const progress = Math.max(0, Math.min(APIARY_CONFIG.BASE_FILL_SEC, Number(src.progress) || 0));
        const ready = Boolean(src.ready) || progress >= APIARY_CONFIG.BASE_FILL_SEC;
        hives.push({ progress: ready ? APIARY_CONFIG.BASE_FILL_SEC : progress, ready });
      }
      return {
        hiveCount,
        hives,
        totalHarvested: Math.max(0, Math.floor(Number(a.totalHarvested) || 0)),
        totalFailed: Math.max(0, Math.floor(Number(a.totalFailed) || 0))
      };
    })(),
    fishInventory: Math.max(0, Math.floor(Number(raw.fishInventory) || 0)),
    bakeryReadyByRecipe: (() => {
      const out = { country_loaf: 0, sweet_karavay: 0, honey_pie: 0, fish_pie: 0 };
      const readyTotal = Math.max(0, Math.floor(Number(raw.bakeryReadyLoaves) || 0));
      if (raw.bakeryReadyByRecipe && typeof raw.bakeryReadyByRecipe === 'object') {
        let sum = 0;
        for (const k of Object.keys(out)) {
          const v = Math.max(0, Math.floor(Number(raw.bakeryReadyByRecipe[k]) || 0));
          out[k] = v;
          sum += v;
        }
        if (sum > 0) return out;
      }
      if (readyTotal > 0) out.country_loaf = readyTotal;
      return out;
    })(),
    fishing: (() => {
      const totalCaught = Math.max(0, Math.floor(Number(raw.fishing?.totalCaught) || 0));
      const fishInv = Math.max(0, Math.floor(Number(raw.fishInventory) || 0));
      const rodOwned = raw.fishing?.rodOwned !== undefined
        ? Boolean(raw.fishing.rodOwned)
        : (totalCaught > 0 || fishInv > 0);
      const tackle = {
        bobber: Math.max(0, Math.min(FISHING_TACKLE_UPGRADES.bobber.maxLevel, Math.floor(Number(raw.fishing?.tackle?.bobber) || 0))),
        bait: Math.max(0, Math.min(FISHING_TACKLE_UPGRADES.bait.maxLevel, Math.floor(Number(raw.fishing?.tackle?.bait) || 0))),
        reel: Math.max(0, Math.min(FISHING_TACKLE_UPGRADES.reel.maxLevel, Math.floor(Number(raw.fishing?.tackle?.reel) || 0)))
      };
      const caughtBySpecies = {};
      if (raw.fishing?.caughtBySpecies && typeof raw.fishing.caughtBySpecies === 'object') {
        for (const [k, v] of Object.entries(raw.fishing.caughtBySpecies)) {
          const n = Math.max(0, Math.floor(Number(v) || 0));
          if (n > 0) caughtBySpecies[String(k)] = n;
        }
      }
      const bestWeightKg = Math.max(0, Number(raw.fishing?.bestWeightKg) || 0);
      const bestSpeciesId = typeof raw.fishing?.bestSpeciesId === 'string' ? raw.fishing.bestSpeciesId : null;
      const bestWeightBySpecies = {};
      if (raw.fishing?.bestWeightBySpecies && typeof raw.fishing.bestWeightBySpecies === 'object') {
        for (const [k, v] of Object.entries(raw.fishing.bestWeightBySpecies)) {
          const w = Math.max(0, Number(v) || 0);
          if (w > 0) bestWeightBySpecies[String(k)] = w;
        }
      }
      if (bestSpeciesId && bestWeightKg > 0 && !bestWeightBySpecies[bestSpeciesId]) {
        bestWeightBySpecies[bestSpeciesId] = bestWeightKg;
      }
      const rawFo = raw.fishing?.fishOrder;
      let fishOrder = (rawFo && typeof rawFo === 'object' && Number(rawFo.fishRequired) > 0 && Number(rawFo.reward) > 0)
        ? {
            id: String(rawFo.id || 'fish_ord_saved'),
            title: String(rawFo.title || 'Заказ на свежую рыбу'),
            fishRequired: Math.max(1, Math.floor(Number(rawFo.fishRequired))),
            reward: Math.max(10, Math.floor(Number(rawFo.reward)))
          }
        : null;
      const fishOrderCooldown = Math.max(0, Math.min(FISH_ORDER_COOLDOWN_SEC, Number(raw.fishing?.fishOrderCooldown) || 0));
      if (rodOwned && !fishOrder && fishOrderCooldown <= 0) {
        fishOrder = generateFishOrder(Math.max(1, Math.floor(Number(raw.season) || 1)), upgrades);
      }
      return {
        rodOwned,
        tackle,
        totalCaught,
        bestWeightKg,
        bestSpeciesId,
        caughtBySpecies,
        bestWeightBySpecies,
        fishOrder,
        fishOrderCooldown
      };
    })(),
    foundArtifacts: Array.isArray(raw.foundArtifacts)
      ? Array.from(new Set(raw.foundArtifacts.filter((id) => ARTIFACTS.some((a) => a.id === id))))
      : [],
    cosmetics: {
      vehiclePaint: VEHICLE_PAINTS.some((p) => p.id === raw.cosmetics?.vehiclePaint) ? raw.cosmetics.vehiclePaint : 'classic_red',
      fenceStyle: FENCE_STYLES.some((f) => f.id === raw.cosmetics?.fenceStyle) ? raw.cosmetics.fenceStyle : 'classic_ranch',
      farmerOutfit: FARMER_OUTFITS.some((o) => o.id === raw.cosmetics?.farmerOutfit) ? raw.cosmetics.farmerOutfit : 'classic',
      hubClockColor: ['red', 'mint', 'ochre', 'blue'].includes(raw.cosmetics?.hubClockColor) ? raw.cosmetics.hubClockColor : 'red',
      ownedPaints: Array.isArray(raw.cosmetics?.ownedPaints)
        ? Array.from(new Set(['classic_red', ...raw.cosmetics.ownedPaints.filter((id) => VEHICLE_PAINTS.some((p) => p.id === id))]))
        : ['classic_red'],
      ownedOutfits: Array.isArray(raw.cosmetics?.ownedOutfits)
        ? Array.from(new Set(['classic', ...raw.cosmetics.ownedOutfits.filter((id) => FARMER_OUTFITS.some((o) => o.id === id))]))
        : ['classic'],
      ownedDecor: Array.isArray(raw.cosmetics?.ownedDecor)
        ? Array.from(new Set(raw.cosmetics.ownedDecor.filter((id) => HUB_DECOR_ITEMS.some((d) => d.id === id))))
        : []
    },
    urgentOrder: raw.urgentOrder && typeof raw.urgentOrder === 'object' && raw.urgentOrder.timeLeft > 0 && raw.urgentOrder.type !== 'hoop_shots' ? raw.urgentOrder : null,
    urgentOrderCooldown: raw.urgentOrderCooldown !== undefined && Number.isFinite(Number(raw.urgentOrderCooldown)) ? Math.max(0, Number(raw.urgentOrderCooldown)) : 120,
    orderStreak: Math.max(0, Math.floor(Number(raw.orderStreak) || 0)),
    activeOrder,
    barn: {
      stage: Math.max(0, Math.min(4, Math.floor(Number(raw.barn?.stage) || 0))),
      modules: Array.isArray(raw.barn?.modules)
        ? Array.from(new Set(raw.barn.modules.filter((id) => BARN_MODULES.some((m) => m.id === id))))
        : []
    },
    shootingGallery: {
      bestScore: Math.max(0, Math.floor(Number(raw.shootingGallery?.bestScore) || 0)),
      bestTier: ['gold', 'silver', 'bronze'].includes(raw.shootingGallery?.bestTier) ? raw.shootingGallery.bestTier : 'none',
      roundsPlayed: Math.max(0, Math.floor(Number(raw.shootingGallery?.roundsPlayed) || 0)),
      totalHits: Math.max(0, Math.floor(Number(raw.shootingGallery?.totalHits) || 0)),
      bestStreak: Math.max(0, Math.floor(Number(raw.shootingGallery?.bestStreak) || 0)),
      bestAccuracy: Math.max(0, Math.min(100, Math.floor(Number(raw.shootingGallery?.bestAccuracy) || 0))),
      rifleLevel: Math.max(0, Math.min(3, Math.floor(Number(raw.shootingGallery?.rifleLevel) || 0)))
    },
    observatory: {
      discoveredConstellations: Array.isArray(raw.observatory?.discoveredConstellations)
        ? Array.from(new Set(raw.observatory.discoveredConstellations.filter((id) => CONSTELLATIONS.some((c) => c.id === id))))
        : [],
      shootingStarsSpotted: Math.max(0, Math.floor(Number(raw.observatory?.shootingStarsSpotted) || 0)),
      sessionsCount: Math.max(0, Math.floor(Number(raw.observatory?.sessionsCount) || 0))
    },
    mailbox: {
      readIds: Array.isArray(raw.mailbox?.readIds)
        ? Array.from(new Set(raw.mailbox.readIds.filter((id) => MAILBOX_LETTERS.some((l) => l.id === id))))
        : [],
      noticedIds: Array.isArray(raw.mailbox?.noticedIds)
        ? Array.from(new Set(raw.mailbox.noticedIds.filter((id) => MAILBOX_LETTERS.some((l) => l.id === id))))
        : ['tut_welcome'],
      visitedObservatory: Boolean(raw.mailbox?.visitedObservatory || (raw.observatory?.sessionsCount || 0) > 0),
      playedMusic: Boolean(raw.mailbox?.playedMusic)
    },
    materials: {
      timber: Math.max(0, Math.floor(Number(raw.materials?.timber) || 0)),
      bricks: Math.max(0, Math.floor(Number(raw.materials?.bricks) || 0)),
      blueprints: Math.max(0, Math.floor(Number(raw.materials?.blueprints) || 0))
    },
    ownedAttachments: Array.isArray(raw.ownedAttachments)
      ? Array.from(new Set(['none', ...raw.ownedAttachments.filter((id) => TRACTOR_ATTACHMENTS.some((a) => a.id === id))]))
      : ['none'],
    activeAttachmentId: (Array.isArray(raw.ownedAttachments) && raw.ownedAttachments.includes(raw.activeAttachmentId))
      ? raw.activeAttachmentId
      : 'none',
    constructionContract: raw.constructionContract && typeof raw.constructionContract === 'object' && raw.constructionContract.target > 0
      ? {
          id: String(raw.constructionContract.id || 'cc_0'),
          type: ['harvest_wheat', 'sell_bread', 'deliver_bales', 'golden_wheat'].includes(raw.constructionContract.type)
            ? raw.constructionContract.type
            : 'harvest_wheat',
          title: String(raw.constructionContract.title || 'Стройконтракт'),
          target: Math.max(1, Math.floor(Number(raw.constructionContract.target) || 100)),
          progress: Math.max(0, Number(raw.constructionContract.progress) || 0),
          rewardMaterials: {
            timber: Number.isFinite(Number(raw.constructionContract.rewardMaterials?.timber))
              ? Math.max(0, Math.floor(Number(raw.constructionContract.rewardMaterials.timber)))
              : 2,
            bricks: Number.isFinite(Number(raw.constructionContract.rewardMaterials?.bricks))
              ? Math.max(0, Math.floor(Number(raw.constructionContract.rewardMaterials.bricks)))
              : 1,
            blueprints: Number.isFinite(Number(raw.constructionContract.rewardMaterials?.blueprints))
              ? Math.max(0, Math.floor(Number(raw.constructionContract.rewardMaterials.blueprints)))
              : 1
          }
        }
      : generateConstructionContract(
          Math.max(0, Math.floor(Number(raw.stats?.constructionContractsCompleted) || 0)),
          Math.max(1, Math.floor(Number(raw.season) || 1)),
          ownedTools
        ),
    fieldBitmask: typeof raw.fieldBitmask === 'string' && raw.fieldBitmask.length > 0 ? raw.fieldBitmask : null,
    fieldCount: Math.max(0, Math.floor(Number(raw.fieldCount) || 0)),
    savedAt: Number(raw.savedAt) || Date.now()
  };

  return { ok: true, state };
}

export class GameStateStore {
  constructor(initialState = createInitialGameState()) {
    this.state = initialState;
    this._blockedOverwrite = false;

    // Динамический рыночный спрос на хлеб
    const normalState = MARKET_STATES.find((m) => m.id === 'normal') || MARKET_STATES[2];
    this.market = {
      ...normalState,
      timeLeft: 45,
      recentLoavesSold: 0
    };
  }

  getCapacity() {
    return getBackpackCapacity(this.state.upgrades, this.state.equippedToolId);
  }

  isBackpackFull() {
    return this.state.wheatInBackpack >= this.getCapacity();
  }

  getCurrentBreadPrice() {
    const recId = this.state.activeRecipeId || 'country_loaf';
    const demandMult = getRecipeDemandMultiplier(this.state.recipeDemand, recId);
    return getRecipeSellPrice(
      this.state.upgrades,
      recId,
      this.market.multiplier * demandMult,
      this.state.foundArtifacts
    );
  }

  /**
   * Плавно обновляет динамическую цену хлеба (смена рыночного спроса каждые ~45-55 сек).
   */
  stepMarket(dt) {
    this.market.timeLeft -= dt;
    if (this.market.timeLeft > 0) return { changed: false, market: this.market };

    const states = getMarketStatesForSeason(this.state.season || 1);
    let pool = states.filter((m) => m.id !== this.market.id);
    if (this.market.recentLoavesSold >= 16) {
      pool = states.filter((m) => m.id === 'surplus' || m.id === 'normal');
    } else if (this.market.id === 'surplus') {
      pool = states.filter((m) => m.id === 'normal' || m.id === 'fair' || m.id === 'shortage');
    }

    const next = pool[Math.floor(Math.random() * pool.length)] || states[2];
    this.market.id = next.id;
    this.market.label = next.label;
    this.market.multiplier = next.multiplier;
    this.market.trend = next.trend;
    this.market.timeLeft = 45 + Math.random() * 15;
    this.market.recentLoavesSold = Math.floor(this.market.recentLoavesSold * 0.35);
    return { changed: true, market: this.market };
  }

  addWheat(amount) {
    if (amount <= 0) return 0;
    const cap = this.getCapacity();
    const space = Math.max(0, cap - this.state.wheatInBackpack);
    const added = Math.min(space, amount);
    if (added > 0) {
      this.state.wheatInBackpack += added;
      this.state.stats.totalWheatHarvested += added;
      this.state.onboarding.harvestedFirstWheat = true;
    }
    return added;
  }

  recordGoldenHarvest(count) {
    if (count > 0) {
      this.state.stats.totalGoldenHarvested = (this.state.stats.totalGoldenHarvested || 0) + count;
    }
  }

  getMaxBales() {
    return getMaxCarriedBales(this.state.upgrades, this.state.barn);
  }

  getBestHandToolId() {
    const owned = this.state.ownedTools || ['rusty_scythe'];
    const handTools = TOOLS.filter((t) => !t.isVehicle && owned.includes(t.id));
    if (handTools.length === 0) return 'rusty_scythe';
    handTools.sort((a, b) => b.tier - a.tier);
    return handTools[0].id;
  }

  setParkedVehicleTransform(toolId, posObj) {
    if (!this.state.parkedVehicles) {
      this.state.parkedVehicles = { mini_tractor: null, combine_harvester: null };
    }
    if (toolId === 'mini_tractor' || toolId === 'combine_harvester') {
      this.state.parkedVehicles[toolId] = posObj
        ? { x: Number(posObj.x), z: Number(posObj.z), yaw: Number(posObj.yaw) || 0 }
        : null;
    }
  }

  getParkedVehicleTransform(toolId) {
    return this.state.parkedVehicles?.[toolId] || null;
  }

  recordVehicleWheatHarvested(amount) {
    if (amount <= 0) return 0;
    this.state.stats.totalWheatHarvested += amount;
    this.state.onboarding.harvestedFirstWheat = true;
    return amount;
  }

  pickupBale(wheatValue = WHEAT_PER_TRACTOR_BALE) {
    if (!Array.isArray(this.state.carriedBaleValues)) {
      this.state.carriedBaleValues = Array.from({ length: this.state.carriedBales || 0 }, () => WHEAT_PER_BALE);
    }
    const maxBales = this.getMaxBales();
    if (this.state.carriedBaleValues.length >= maxBales) {
      return { ok: false, reason: 'bales_full', maxBales };
    }
    const val = Math.max(10, Math.round(Number(wheatValue) || WHEAT_PER_TRACTOR_BALE));
    this.state.carriedBaleValues.push(val);
    this.state.carriedBales = this.state.carriedBaleValues.length;
    return { ok: true, carriedBales: this.state.carriedBales, maxBales, wheatValue: val };
  }

  depositBalesToBakery() {
    const vals = Array.isArray(this.state.carriedBaleValues) && this.state.carriedBaleValues.length > 0
      ? this.state.carriedBaleValues
      : Array.from({ length: this.state.carriedBales || 0 }, () => WHEAT_PER_BALE);
    const count = vals.length;
    if (count <= 0) return { bales: 0, wheatAdded: 0 };
    const wheatAdded = vals.reduce((acc, v) => acc + v, 0);
    this.state.carriedBaleValues = [];
    this.state.carriedBales = 0;
    this.state.bakeryHopperWheat += wheatAdded;
    this.state.stats.balesDelivered = (this.state.stats.balesDelivered || 0) + count;
    this.state.onboarding.deliveredToBakery = true;
    return { bales: count, wheatAdded };
  }

  getTrailerCapacity() {
    return getTrailerBaleCapacity(this.state.upgrades);
  }

  getTrailerBales(vehicleId) {
    if (!this.state.trailerBales) {
      this.state.trailerBales = { mini_tractor: [], combine_harvester: [] };
    }
    if (!Array.isArray(this.state.trailerBales[vehicleId])) {
      this.state.trailerBales[vehicleId] = [];
    }
    return this.state.trailerBales[vehicleId];
  }

  loadCarriedBalesToTrailer(vehicleId) {
    const cap = this.getTrailerCapacity();
    if (cap <= 0 || !['mini_tractor', 'combine_harvester'].includes(vehicleId)) {
      return { ok: false, reason: 'no_trailer', moved: 0, wheatMoved: 0, trailerCount: 0, trailerCap: cap };
    }
    const trailer = this.getTrailerBales(vehicleId);
    const space = Math.max(0, cap - trailer.length);
    const carried = Array.isArray(this.state.carriedBaleValues) ? this.state.carriedBaleValues : [];
    if (carried.length <= 0) {
      return { ok: false, reason: 'no_carried_bales', moved: 0, wheatMoved: 0, trailerCount: trailer.length, trailerCap: cap };
    }
    if (space <= 0) {
      return { ok: false, reason: 'trailer_full', moved: 0, wheatMoved: 0, trailerCount: trailer.length, trailerCap: cap };
    }
    const toMove = carried.splice(0, space);
    let wheatMoved = 0;
    for (const v of toMove) {
      trailer.push(v);
      wheatMoved += v;
    }
    this.state.carriedBales = carried.length;
    return { ok: true, moved: toMove.length, wheatMoved, trailerCount: trailer.length, trailerCap: cap };
  }

  unloadTrailerToBakery(vehicleId) {
    if (!['mini_tractor', 'combine_harvester'].includes(vehicleId)) return { bales: 0, wheatAdded: 0 };
    const trailer = this.getTrailerBales(vehicleId);
    const count = trailer.length;
    if (count <= 0) return { bales: 0, wheatAdded: 0 };
    const wheatAdded = trailer.reduce((acc, v) => acc + v, 0);
    this.state.trailerBales[vehicleId] = [];
    this.state.bakeryHopperWheat += wheatAdded;
    this.state.stats.balesDelivered = (this.state.stats.balesDelivered || 0) + count;
    this.state.onboarding.deliveredToBakery = true;
    return { bales: count, wheatAdded };
  }

  completeSeason(clearedPercent) {
    if (clearedPercent < SEASON_CLEAR_THRESHOLD) {
      return { ok: false, reason: 'not_cleared_enough' };
    }
    const curSeason = Math.max(1, this.state.season || 1);
    const reward = getSeasonRewardCoins(curSeason);
    this.state.coins += reward;
    this.state.stats.totalCoinsEarned += reward;
    this.state.stats.fieldsCleared = (this.state.stats.fieldsCleared || 0) + 1;
    this.state.season = curSeason + 1;
    this.state.fieldBitmask = null;
    this.state.fieldCount = 0;
    return { ok: true, reward, newSeason: this.state.season };
  }

  isFinaleReady() {
    const s = this.state;
    const curSeason = Math.max(1, s.season || 1);
    if ((s.finaleCelebratedSeason || 0) > 0) return false;
    const barnStage = s.barn?.stage || 0;
    const mods = Array.isArray(s.barn?.modules) ? s.barn.modules : [];
    const allMods = BARN_MODULES.filter((m) => !m.optional).every((m) => mods.includes(m.id));
    const hasCombine = Array.isArray(s.ownedTools) && s.ownedTools.includes('combine_harvester');
    return barnStage >= 4 && allMods && hasCombine;
  }

  markFinaleCelebrated() {
    const curSeason = Math.max(1, this.state.season || 1);
    this.state.finaleCelebratedSeason = Math.max(this.state.finaleCelebratedSeason || 0, curSeason);
    return this.state.finaleCelebratedSeason;
  }

  enterNextSeasonFromFinale() {
    const curSeason = Math.max(1, this.state.season || 1);
    this.state.finaleCelebratedSeason = Math.max(this.state.finaleCelebratedSeason || 0, curSeason);
    const reward = getSeasonRewardCoins(curSeason);
    this.state.coins += reward;
    this.state.stats.totalCoinsEarned += reward;
    this.state.stats.fieldsCleared = (this.state.stats.fieldsCleared || 0) + 1;
    this.state.season = curSeason + 1;
    this.state.fieldBitmask = null;
    this.state.fieldCount = 0;
    return { ok: true, reward, newSeason: this.state.season };
  }

  collectFieldTreasure(coins) {
    const gain = Math.max(1, Math.floor(coins));
    this.state.coins += gain;
    this.state.stats.totalCoinsEarned += gain;
    this.state.stats.treasuresFound = (this.state.stats.treasuresFound || 0) + 1;
    return gain;
  }

  /**
   * Проверяет и разблокирует новые достижения на доске в хабе.
   */
  checkAchievements(clearedPercent = 0, comboCount = 0) {
    if (clearedPercent > (this.state.stats.maxClearedPercent || 0)) {
      this.state.stats.maxClearedPercent = clearedPercent;
    }
    if (comboCount > (this.state.stats.maxCombo || 0)) {
      this.state.stats.maxCombo = comboCount;
    }

    const newlyUnlocked = [];
    for (const ach of ACHIEVEMENTS) {
      if (this.state.unlockedAchievements.includes(ach.id)) continue;
      if (ach.check(this.state)) {
        this.state.unlockedAchievements.push(ach.id);
        this.state.coins += ach.reward;
        this.state.stats.totalCoinsEarned += ach.reward;
        newlyUnlocked.push(ach);
      }
    }
    return newlyUnlocked;
  }

  stepUrgentOrder(dt) {
    const s = this.state;
    if (s.urgentOrder) {
      s.urgentOrder.timeLeft -= dt;
      if (s.urgentOrder.timeLeft <= 0) {
        const expiredTitle = s.urgentOrder.title;
        s.urgentOrder = null;
        s.orderStreak = 0;
        s.urgentOrderCooldown = 180;
        return { expired: true, expiredTitle };
      }
      return { active: true };
    }
    s.urgentOrderCooldown = Math.max(0, (s.urgentOrderCooldown || 0) - dt);
    if (s.urgentOrderCooldown <= 0 && (s.stats?.totalWheatHarvested || 0) >= 80) {
      s.urgentOrder = generateUrgentOrder(s.orderStreak || 0, s.upgrades, s.equippedToolId, {
        hasApiary: (s.apiary?.hiveCount || 0) > 0,
        hiveCount: s.apiary?.hiveCount || 0
      });
      return { spawned: true, urgentOrder: s.urgentOrder };
    }
    return { active: false };
  }

  recordOrderProgress(type, amount) {
    if (amount <= 0) return { completed: false };
    let completed = false;
    let totalReward = 0;
    let completedTitle = '';
    let urgentCompleted = false;
    let urgentReward = 0;

    const order = this.state.activeOrder;
    if (order && order.type === type) {
      order.progress = Math.min(order.target, order.progress + amount);
      if (order.progress >= order.target) {
        totalReward += order.reward;
        this.state.coins += order.reward;
        this.state.stats.totalCoinsEarned += order.reward;
        this.state.stats.ordersCompleted += 1;
        completedTitle = order.title;
        this.state.activeOrder = generateBakeryOrder(
          this.state.stats.ordersCompleted,
          this.state.upgrades,
          this.state.equippedToolId
        );
        completed = true;
      }
    }

    const uo = this.state.urgentOrder;
    if (uo && uo.type === type) {
      uo.progress = Math.min(uo.target, uo.progress + amount);
      if (uo.progress >= uo.target) {
        totalReward += uo.reward;
        urgentReward = uo.reward;
        this.state.coins += uo.reward;
        this.state.stats.totalCoinsEarned += uo.reward;
        this.state.orderStreak = (this.state.orderStreak || 0) + 1;
        this.state.stats.bestOrderStreak = Math.max(this.state.stats.bestOrderStreak || 0, this.state.orderStreak);
        completedTitle = completedTitle || uo.title;
        this.state.urgentOrder = null;
        this.state.urgentOrderCooldown = 160;
        completed = true;
        urgentCompleted = true;
      }
    }

    let contractCompleted = false;
    let contractTitle = '';
    let contractMaterials = null;
    const cc = this.state.constructionContract;
    if (cc && cc.type === type) {
      cc.progress = Math.min(cc.target, (cc.progress || 0) + amount);
      if (cc.progress >= cc.target) {
        const rm = cc.rewardMaterials || { timber: 2, bricks: 1, blueprints: 1 };
        this.state.materials = this.state.materials || { timber: 0, bricks: 0, blueprints: 0 };
        this.state.materials.timber += rm.timber || 0;
        this.state.materials.bricks += rm.bricks || 0;
        this.state.materials.blueprints += rm.blueprints || 0;
        this.state.stats.constructionContractsCompleted = (this.state.stats.constructionContractsCompleted || 0) + 1;
        contractTitle = cc.title;
        contractMaterials = { ...rm };
        contractCompleted = true;
        this.state.constructionContract = generateConstructionContract(
          this.state.stats.constructionContractsCompleted,
          this.state.season || 1,
          this.state.ownedTools
        );
      }
    }

    return (completed || contractCompleted)
      ? {
          completed: true,
          reward: totalReward,
          urgentReward,
          completedTitle,
          urgentCompleted,
          streak: this.state.orderStreak || 0,
          contractCompleted,
          contractTitle,
          contractMaterials
        }
      : { completed: false };
  }

  unlockRandomArtifact() {
    const unowned = ARTIFACTS.filter((a) => !(this.state.foundArtifacts || []).includes(a.id));
    if (unowned.length === 0) return { unlocked: false };
    const chosen = unowned[Math.floor(Math.random() * unowned.length)];
    this.state.foundArtifacts.push(chosen.id);
    return { unlocked: true, artifact: chosen, count: this.state.foundArtifacts.length, total: ARTIFACTS.length };
  }

  buyOrSelectRecipe(recipeId) {
    const recipe = getRecipeById(recipeId);
    if (!recipe || recipe.id !== recipeId) return { ok: false, reason: 'unknown_recipe' };
    if (!isRecipeUnlockedByWindmill(recipeId, this.state.windmillStage)) {
      return { ok: false, reason: 'need_windmill', recipe };
    }
    if (this.state.unlockedRecipes.includes(recipeId)) {
      this.state.activeRecipeId = recipeId;
      return { ok: true, action: 'selected', recipe };
    }
    if (this.state.coins < recipe.unlockCost) return { ok: false, reason: 'insufficient_coins', cost: recipe.unlockCost };
    this.state.coins -= recipe.unlockCost;
    this.state.unlockedRecipes.push(recipeId);
    this.state.activeRecipeId = recipeId;
    return { ok: true, action: 'bought', recipe, cost: recipe.unlockCost };
  }

  getNextWindmillStage() {
    const cur = Math.max(0, Math.floor(Number(this.state.windmillStage) || 0));
    return getWindmillStageDef(cur + 1);
  }

  upgradeWindmill() {
    const s = this.state;
    const next = this.getNextWindmillStage();
    if (!next) return { ok: false, reason: 'max_stage' };
    const mats = s.materials || { timber: 0, bricks: 0, blueprints: 0 };
    if (s.coins < next.costCoins) {
      return { ok: false, reason: 'insufficient_coins', cost: next.costCoins };
    }
    for (const [mk, need] of Object.entries(next.costMaterials || {})) {
      if ((mats[mk] || 0) < need) {
        return { ok: false, reason: 'insufficient_materials', missing: mk, need, have: mats[mk] || 0 };
      }
    }
    s.coins -= next.costCoins;
    if (!s.materials) s.materials = { timber: 0, bricks: 0, blueprints: 0 };
    for (const [mk, need] of Object.entries(next.costMaterials || {})) {
      s.materials[mk] = Math.max(0, (s.materials[mk] || 0) - need);
    }
    s.windmillStage = next.stage;
    return { ok: true, stage: next.stage, def: next };
  }

  buyApiaryHive() {
    const s = this.state;
    if (!s.apiary) s.apiary = { hiveCount: 0, hives: [], totalHarvested: 0, totalFailed: 0 };
    const price = getApiaryHivePrice(s.apiary.hiveCount);
    if (price === null) return { ok: false, reason: 'max_hives' };
    if (s.coins < price) return { ok: false, reason: 'insufficient_coins', cost: price };
    s.coins -= price;
    s.apiary.hiveCount += 1;
    s.apiary.hives.push({ progress: 0, ready: false });
    return { ok: true, hiveCount: s.apiary.hiveCount, cost: price };
  }

  tickApiary(dt, env = {}) {
    const s = this.state;
    if (!s.apiary || !Array.isArray(s.apiary.hives) || s.apiary.hives.length === 0) return { newlyReady: 0 };
    const rate = getApiaryFillRateMultiplier(env);
    const step = Math.max(0, dt) * rate;
    let newlyReady = 0;
    for (let i = 0; i < s.apiary.hives.length; i++) {
      const h = s.apiary.hives[i];
      if (!h || h.ready) continue;
      h.progress = Math.min(APIARY_CONFIG.BASE_FILL_SEC, (Number(h.progress) || 0) + step);
      if (h.progress >= APIARY_CONFIG.BASE_FILL_SEC) {
        h.ready = true;
        newlyReady += 1;
      }
    }
    return { newlyReady };
  }

  resolveHiveHarvest(hiveIdx, success) {
    const s = this.state;
    if (!s.apiary || !Array.isArray(s.apiary.hives)) return { ok: false, reason: 'no_apiary' };
    const h = s.apiary.hives[hiveIdx];
    if (!h) return { ok: false, reason: 'invalid_hive' };
    if (!h.ready) return { ok: false, reason: 'not_ready' };

    h.progress = 0;
    h.ready = false;

    if (success) {
      s.honeyInventory = Math.max(0, Math.floor(Number(s.honeyInventory) || 0)) + 1;
      s.apiary.totalHarvested = (s.apiary.totalHarvested || 0) + 1;
      s.stats.totalHoneyCollected = (s.stats.totalHoneyCollected || 0) + 1;
      const orderRes = this.recordOrderProgress('honey_harvest', 1);
      return { ok: true, harvested: true, honeyAdded: 1, totalHoney: s.honeyInventory, orderRes };
    }
    s.apiary.totalFailed = (s.apiary.totalFailed || 0) + 1;
    return { ok: true, harvested: false, honeyAdded: 0, totalHoney: s.honeyInventory || 0 };
  }

  setFenceStyle(styleId) {
    const style = getFenceStyleById(styleId);
    if (!style || style.id !== styleId) return { ok: false };
    this.state.cosmetics.fenceStyle = style.id;
    return { ok: true, style };
  }

  buyOrEquipVehiclePaint(paintId) {
    const paint = getVehiclePaintById(paintId);
    if (!paint || paint.id !== paintId) return { ok: false };
    const c = this.state.cosmetics;
    if (c.ownedPaints.includes(paintId)) {
      c.vehiclePaint = paintId;
      return { ok: true, action: 'equipped', paint };
    }
    if (this.state.coins < paint.price) return { ok: false, reason: 'insufficient_coins' };
    this.state.coins -= paint.price;
    c.ownedPaints.push(paintId);
    c.vehiclePaint = paintId;
    return { ok: true, action: 'bought', paint };
  }

  buyOrEquipFarmerOutfit(outfitId) {
    const outfit = getFarmerOutfitById(outfitId);
    if (!outfit || outfit.id !== outfitId) return { ok: false };
    const c = this.state.cosmetics;
    if (c.ownedOutfits.includes(outfitId)) {
      c.farmerOutfit = outfitId;
      return { ok: true, action: 'equipped', outfit };
    }
    if (this.state.coins < outfit.price) return { ok: false, reason: 'insufficient_coins' };
    this.state.coins -= outfit.price;
    c.ownedOutfits.push(outfitId);
    c.farmerOutfit = outfitId;
    return { ok: true, action: 'bought', outfit };
  }

  buyHubDecor(decorId) {
    const item = HUB_DECOR_ITEMS.find((d) => d.id === decorId);
    if (!item) return { ok: false };
    const c = this.state.cosmetics;
    if (c.ownedDecor.includes(decorId)) return { ok: false, reason: 'already_owned' };
    if (this.state.coins < item.price) return { ok: false, reason: 'insufficient_coins' };
    this.state.coins -= item.price;
    c.ownedDecor.push(decorId);
    return { ok: true, item };
  }

  buyOrEquipAttachment(attachmentId) {
    const att = getTractorAttachmentById(attachmentId);
    if (!att || att.id !== attachmentId) return { ok: false, reason: 'unknown_attachment' };
    if (att.id !== 'none' && !this.state.ownedTools.includes(att.requiresTool)) {
      return { ok: false, reason: 'requires_tractor' };
    }
    this.state.ownedAttachments = Array.isArray(this.state.ownedAttachments) ? this.state.ownedAttachments : ['none'];
    if (this.state.ownedAttachments.includes(attachmentId)) {
      this.state.activeAttachmentId = attachmentId;
      return { ok: true, action: 'equipped', attachment: att };
    }
    if (this.state.coins < att.price) {
      return { ok: false, reason: 'insufficient_coins', cost: att.price };
    }
    this.state.coins -= att.price;
    this.state.ownedAttachments.push(attachmentId);
    this.state.activeAttachmentId = attachmentId;
    return { ok: true, action: 'bought', attachment: att, cost: att.price };
  }

  hasMaterials(req) {
    const m = this.state.materials || { timber: 0, bricks: 0, blueprints: 0 };
    return (
      (m.timber || 0) >= (req?.timber || 0) &&
      (m.bricks || 0) >= (req?.bricks || 0) &&
      (m.blueprints || 0) >= (req?.blueprints || 0)
    );
  }

  spendMaterials(req) {
    this.state.materials = this.state.materials || { timber: 0, bricks: 0, blueprints: 0 };
    this.state.materials.timber = Math.max(0, (this.state.materials.timber || 0) - (req?.timber || 0));
    this.state.materials.bricks = Math.max(0, (this.state.materials.bricks || 0) - (req?.bricks || 0));
    this.state.materials.blueprints = Math.max(0, (this.state.materials.blueprints || 0) - (req?.blueprints || 0));
  }

  buildNextBarnStage() {
    this.state.barn = this.state.barn || { stage: 0, modules: [] };
    const nextStageNum = (this.state.barn.stage || 0) + 1;
    const def = getBarnStageDef(nextStageNum);
    if (!def) return { ok: false, reason: 'max_stage' };
    if ((this.state.season || 1) < (def.minSeason || 1)) {
      return { ok: false, reason: 'requires_season', minSeason: def.minSeason };
    }
    if (this.state.coins < def.costCoins) {
      return { ok: false, reason: 'insufficient_coins', costCoins: def.costCoins };
    }
    if (!this.hasMaterials(def.costMaterials)) {
      return { ok: false, reason: 'insufficient_materials', costMaterials: def.costMaterials };
    }
    this.state.coins -= def.costCoins;
    this.spendMaterials(def.costMaterials);
    this.state.barn.stage = nextStageNum;
    return { ok: true, stage: nextStageNum, def };
  }

  buildBarnModule(moduleId) {
    const def = getBarnModuleDef(moduleId);
    if (!def) return { ok: false, reason: 'unknown_module' };
    this.state.barn = this.state.barn || { stage: 0, modules: [] };
    const minStage = typeof def.minBarnStage === 'number' ? def.minBarnStage : 3;
    if ((this.state.barn.stage || 0) < minStage) {
      return { ok: false, reason: 'requires_barn_stage', minBarnStage: minStage };
    }
    if (this.state.barn.modules.includes(moduleId)) {
      return { ok: false, reason: 'already_built' };
    }
    if (this.state.coins < def.costCoins) {
      return { ok: false, reason: 'insufficient_coins', costCoins: def.costCoins };
    }
    if (!this.hasMaterials(def.costMaterials)) {
      return { ok: false, reason: 'insufficient_materials', costMaterials: def.costMaterials };
    }
    this.state.coins -= def.costCoins;
    this.spendMaterials(def.costMaterials);
    this.state.barn.modules.push(moduleId);
    return { ok: true, moduleId, def };
  }

  startShootingGalleryRound() {
    const cost = SHOOTING_GALLERY_CONFIG.entryCostCoins;
    const isFreePractice = this.state.coins < cost;
    if (!isFreePractice) {
      this.state.coins -= cost;
    }
    return { ok: true, paid: isFreePractice ? 0 : cost, isFreePractice };
  }

  finishShootingGalleryRound({ score = 0, hits = 0, shots = 0, maxStreak = 0, isFreePractice = false } = {}) {
    const cleanScore = Math.max(0, Math.floor(Number(score) || 0));
    const cleanHits = Math.max(0, Math.floor(Number(hits) || 0));
    const cleanShots = Math.max(cleanHits, Math.floor(Number(shots) || 0));
    const cleanStreak = Math.max(0, Math.floor(Number(maxStreak) || 0));
    const accuracy = cleanShots > 0 ? Math.min(100, Math.round((cleanHits / cleanShots) * 100)) : 0;
    if (!this.state.shootingGallery) {
      this.state.shootingGallery = { bestScore: 0, bestTier: 'none', roundsPlayed: 0, totalHits: 0, bestStreak: 0, bestAccuracy: 0 };
    }
    const sg = this.state.shootingGallery;
    const isNewRecord = cleanScore > (sg.bestScore || 0);
    if (isNewRecord) sg.bestScore = cleanScore;
    if (cleanStreak > (sg.bestStreak || 0)) sg.bestStreak = cleanStreak;
    if (accuracy > (sg.bestAccuracy || 0)) sg.bestAccuracy = accuracy;
    sg.roundsPlayed = (sg.roundsPlayed || 0) + 1;
    sg.totalHits = (sg.totalHits || 0) + cleanHits;

    const tier = getShootingGalleryTier(cleanScore);
    const tierRank = { none: 0, bronze: 1, silver: 2, gold: 3 };
    if (tier && (tierRank[tier.id] || 0) > (tierRank[sg.bestTier] || 0)) {
      sg.bestTier = tier.id;
    }

    let rewardCoins = 0;
    let bonusMatKey = null;
    if (tier) {
      rewardCoins = isFreePractice ? Math.round(tier.rewardCoins * 0.5) : tier.rewardCoins;
      this.state.coins += rewardCoins;
      this.state.stats.totalCoinsEarned = (this.state.stats.totalCoinsEarned || 0) + rewardCoins;
      if (tier.bonusMaterial && !isFreePractice) {
        const matKeys = ['timber', 'bricks', 'blueprints'];
        bonusMatKey = matKeys[sg.roundsPlayed % matKeys.length];
        this.state.materials = this.state.materials || { timber: 0, bricks: 0, blueprints: 0 };
        this.state.materials[bonusMatKey] = (this.state.materials[bonusMatKey] || 0) + 1;
      }
    }
    const orderRes = tier ? this.recordOrderProgress('gallery_prize', 1) : { completed: false };
    return {
      score: cleanScore,
      hits: cleanHits,
      shots: cleanShots,
      accuracy,
      maxStreak: cleanStreak,
      tier,
      isNewRecord,
      bestScore: sg.bestScore,
      rewardCoins,
      bonusMatKey,
      isFreePractice,
      orderRes
    };
  }

  upgradeGalleryRifle() {
    if (!this.state.shootingGallery) {
      this.state.shootingGallery = { bestScore: 0, bestTier: 'none', roundsPlayed: 0, totalHits: 0, bestStreak: 0, bestAccuracy: 0, rifleLevel: 0 };
    }
    const curLvl = Math.max(0, Math.floor(Number(this.state.shootingGallery.rifleLevel) || 0));
    const maxLvl = SHOOTING_GALLERY_CONFIG.rifleUpgrades.length - 1;
    if (curLvl >= maxLvl) return { ok: false, reason: 'max_level' };
    const nextSpec = getShootingGalleryRifleSpec(curLvl + 1);
    if ((this.state.coins || 0) < nextSpec.cost) return { ok: false, reason: 'no_coins', cost: nextSpec.cost };
    this.state.coins -= nextSpec.cost;
    this.state.shootingGallery.rifleLevel = curLvl + 1;
    return { ok: true, level: curLvl + 1, spec: nextSpec };
  }

  recordDrumHit() {
    if (!this.state.stats) this.state.stats = {};
    this.state.stats.drumHits = (this.state.stats.drumHits || 0) + 1;
    return this.state.stats.drumHits;
  }

  recordAmpPlay() {
    if (!this.state.stats) this.state.stats = {};
    this.state.stats.ampTracksPlayed = (this.state.stats.ampTracksPlayed || 0) + 1;
    return this.state.stats.ampTracksPlayed;
  }

  recordHoopScore({ isLongShot = false, streak = 1 } = {}) {
    if (!this.state.stats) this.state.stats = {};
    const cleanStreak = Math.max(1, Math.floor(Number(streak) || 1));
    this.state.stats.hoopShotsTotal = (this.state.stats.hoopShotsTotal || 0) + 1;
    this.state.stats.bestHoopStreak = Math.max(this.state.stats.bestHoopStreak || 0, cleanStreak);
    if (isLongShot) {
      this.state.stats.hoopLongShots = (this.state.stats.hoopLongShots || 0) + 1;
    }
    return { coinsEarned: 0, streak: cleanStreak, isLongShot: Boolean(isLongShot), orderRes: { completed: false } };
  }

  setHubClockColor(colorId) {
    const valid = ['red', 'mint', 'ochre', 'blue'];
    const clean = valid.includes(colorId) ? colorId : 'red';
    if (!this.state.cosmetics) this.state.cosmetics = {};
    this.state.cosmetics.hubClockColor = clean;
    return clean;
  }

  cycleHubClockColor() {
    const valid = ['red', 'mint', 'ochre', 'blue'];
    const cur = this.state.cosmetics?.hubClockColor || 'red';
    const idx = valid.indexOf(cur);
    const next = valid[(idx + 1) % valid.length];
    return this.setHubClockColor(next);
  }

  _ensureObservatoryState() {
    if (!this.state.observatory || typeof this.state.observatory !== 'object') {
      this.state.observatory = { discoveredConstellations: [], shootingStarsSpotted: 0, sessionsCount: 0 };
    }
    if (!Array.isArray(this.state.observatory.discoveredConstellations)) {
      this.state.observatory.discoveredConstellations = [];
    }
    return this.state.observatory;
  }

  recordObservatorySession() {
    const obs = this._ensureObservatoryState();
    obs.sessionsCount = (obs.sessionsCount || 0) + 1;
    const mb = this._ensureMailboxState();
    mb.visitedObservatory = true;
    return obs.sessionsCount;
  }

  _ensureMailboxState() {
    if (!this.state.mailbox || typeof this.state.mailbox !== 'object') {
      this.state.mailbox = { readIds: [], noticedIds: ['tut_welcome'], visitedObservatory: false, playedMusic: false };
    }
    if (!Array.isArray(this.state.mailbox.readIds)) this.state.mailbox.readIds = [];
    if (!Array.isArray(this.state.mailbox.noticedIds)) this.state.mailbox.noticedIds = ['tut_welcome'];
    return this.state.mailbox;
  }

  getUnlockedMailboxLetters() {
    this._ensureMailboxState();
    return getUnlockedMailboxLetters(this.state);
  }

  getUnreadMailboxCount() {
    this._ensureMailboxState();
    return getUnreadMailboxCount(this.state);
  }

  markMailboxLetterRead(letterId) {
    const mb = this._ensureMailboxState();
    if (!MAILBOX_LETTERS.some((l) => l.id === letterId)) return false;
    let changed = false;
    if (!mb.readIds.includes(letterId)) {
      mb.readIds.push(letterId);
      changed = true;
    }
    if (!mb.noticedIds.includes(letterId)) {
      mb.noticedIds.push(letterId);
    }
    if (changed) this.save();
    return changed;
  }

  markMailboxMusicPlayed() {
    const mb = this._ensureMailboxState();
    if (!mb.playedMusic) {
      mb.playedMusic = true;
      this.save();
      return true;
    }
    return false;
  }

  syncMailboxArrivals() {
    const mb = this._ensureMailboxState();
    const unlocked = getUnlockedMailboxLetters(this.state);
    const newlyArrived = [];
    for (const letter of unlocked) {
      if (!mb.noticedIds.includes(letter.id)) {
        mb.noticedIds.push(letter.id);
        newlyArrived.push(letter);
      }
    }
    if (newlyArrived.length > 0) this.save();
    return newlyArrived;
  }

  recordConstellationDiscovery(constellationId) {
    const valid = CONSTELLATIONS.find((c) => c.id === constellationId);
    if (!valid) return { ok: false, isNew: false };
    const obs = this._ensureObservatoryState();
    const prevTier = getObservatoryTierForCount(obs.discoveredConstellations.length).tier;
    const isNew = !obs.discoveredConstellations.includes(constellationId);
    if (isNew) {
      obs.discoveredConstellations.push(constellationId);
    }
    const newTierSpec = getObservatoryTierForCount(obs.discoveredConstellations.length);
    return {
      ok: true,
      isNew,
      constellation: valid,
      totalDiscovered: obs.discoveredConstellations.length,
      totalAvailable: CONSTELLATIONS.length,
      tierUp: newTierSpec.tier > prevTier,
      tierSpec: newTierSpec
    };
  }

  recordShootingStarSpotted() {
    const obs = this._ensureObservatoryState();
    obs.shootingStarsSpotted = (obs.shootingStarsSpotted || 0) + 1;
    return obs.shootingStarsSpotted;
  }

  getObservatoryTier() {
    const obs = this._ensureObservatoryState();
    return getObservatoryTierForCount(obs.discoveredConstellations.length);
  }

  setFieldSnapshot(bitmask, count) {
    this.state.fieldBitmask = bitmask || null;
    this.state.fieldCount = count || 0;
  }

  depositWheatToBakery() {
    const amount = Math.floor(this.state.wheatInBackpack);
    if (amount <= 0) return 0;
    this.state.wheatInBackpack = Math.max(0, this.state.wheatInBackpack - amount);
    this.state.bakeryHopperWheat += amount;
    this.state.onboarding.deliveredToBakery = true;
    return amount;
  }

  _ensureFishingState() {
    if (!this.state.fishing || typeof this.state.fishing !== 'object') {
      this.state.fishing = {
        rodOwned: false,
        tackle: { bobber: 0, bait: 0, reel: 0 },
        totalCaught: 0,
        bestWeightKg: 0,
        bestSpeciesId: null,
        caughtBySpecies: {},
        bestWeightBySpecies: {},
        fishOrder: null,
        fishOrderCooldown: 0
      };
    }
    if (!this.state.fishing.tackle) this.state.fishing.tackle = { bobber: 0, bait: 0, reel: 0 };
    if (!this.state.fishing.caughtBySpecies) this.state.fishing.caughtBySpecies = {};
    if (!this.state.fishing.bestWeightBySpecies) this.state.fishing.bestWeightBySpecies = {};
    return this.state.fishing;
  }

  buyFishingRod() {
    const f = this._ensureFishingState();
    if (f.rodOwned) return { ok: false, reason: 'already_owned' };
    if (this.state.coins < FISHING_ROD_PRICE) {
      return { ok: false, reason: 'insufficient_coins', cost: FISHING_ROD_PRICE };
    }
    this.state.coins -= FISHING_ROD_PRICE;
    f.rodOwned = true;
    if (!f.fishOrder && (f.fishOrderCooldown || 0) <= 0) {
      f.fishOrder = generateFishOrder(this.state.season || 1, this.state.upgrades);
    }
    return { ok: true, cost: FISHING_ROD_PRICE, fishOrder: f.fishOrder };
  }

  buyFishingTackle(tackleId) {
    const f = this._ensureFishingState();
    if (!f.rodOwned) return { ok: false, reason: 'requires_rod' };
    const def = FISHING_TACKLE_UPGRADES[tackleId];
    if (!def) return { ok: false, reason: 'unknown_tackle' };
    const curLvl = f.tackle[tackleId] || 0;
    if (curLvl >= def.maxLevel) return { ok: false, reason: 'max_level' };
    const cost = getFishingTackleCost(tackleId, curLvl);
    if (cost === null || this.state.coins < cost) {
      return { ok: false, reason: 'insufficient_coins', cost };
    }
    this.state.coins -= cost;
    f.tackle[tackleId] = curLvl + 1;
    return { ok: true, tackleId, newLevel: curLvl + 1, cost, def };
  }

  stepFishOrder(dt, rng = Math.random) {
    const f = this._ensureFishingState();
    if (!f.rodOwned) return { active: false };
    if (f.fishOrder) return { active: true, order: f.fishOrder };
    f.fishOrderCooldown = Math.max(0, (f.fishOrderCooldown || 0) - Math.max(0, dt));
    if (f.fishOrderCooldown <= 0) {
      f.fishOrder = generateFishOrder(this.state.season || 1, this.state.upgrades, rng);
      return { spawned: true, order: f.fishOrder };
    }
    return { active: false, cooldown: f.fishOrderCooldown };
  }

  fulfillFishOrder() {
    const f = this._ensureFishingState();
    if (!f.rodOwned) return { ok: false, reason: 'requires_rod' };
    const ord = f.fishOrder;
    if (!ord) return { ok: false, reason: 'no_order', cooldown: f.fishOrderCooldown || 0 };
    const avail = this.state.fishInventory || 0;
    if (avail < ord.fishRequired) {
      return { ok: false, reason: 'insufficient_fish', required: ord.fishRequired, available: avail };
    }
    this.state.fishInventory = Math.max(0, avail - ord.fishRequired);
    this.state.coins += ord.reward;
    this.state.stats.totalCoinsEarned = (this.state.stats.totalCoinsEarned || 0) + ord.reward;
    f.fishOrder = null;
    f.fishOrderCooldown = FISH_ORDER_COOLDOWN_SEC;
    return { ok: true, order: ord, remainingFish: this.state.fishInventory, cooldown: FISH_ORDER_COOLDOWN_SEC };
  }

  addCaughtFish(speciesId, weightKg = 1.0, fishValue = 1) {
    const s = this.state;
    const val = Math.max(1, Math.floor(fishValue || 1));
    s.fishInventory = (s.fishInventory || 0) + val;
    if (!Array.isArray(s.unlockedRecipes)) s.unlockedRecipes = ['country_loaf', 'fish_pie'];
    if (!s.unlockedRecipes.includes('fish_pie')) s.unlockedRecipes.push('fish_pie');
    const f = this._ensureFishingState();
    f.rodOwned = true;
    if (!f.fishOrder && (f.fishOrderCooldown || 0) <= 0) {
      f.fishOrder = generateFishOrder(s.season || 1, s.upgrades);
    }
    f.totalCaught = (f.totalCaught || 0) + 1;
    const w = Math.max(0, Number(weightKg) || 0);
    if (w > (f.bestWeightKg || 0)) {
      f.bestWeightKg = w;
      f.bestSpeciesId = speciesId;
    }
    f.caughtBySpecies[speciesId] = (f.caughtBySpecies[speciesId] || 0) + 1;
    if (w > (f.bestWeightBySpecies[speciesId] || 0)) {
      f.bestWeightBySpecies[speciesId] = w;
    }
    return { totalFish: s.fishInventory, added: val };
  }

  stepBakery(dt) {
    const s = this.state;
    const result = { loavesBaked: 0, coinsAutoSold: 0 };
    const recipe = getRecipeById(s.activeRecipeId || 'country_loaf');
    if (!isRecipeUnlockedByWindmill(recipe.id, s.windmillStage)) {
      s.bakeryBakeProgress = 0;
      return result;
    }
    const wheatCost = recipe.wheatCost || WHEAT_PER_LOAF;
    const fishCost = recipe.fishCost || 0;
    const honeyCost = recipe.honeyCost || 0;
    if (
      s.bakeryHopperWheat < wheatCost ||
      (fishCost > 0 && (s.fishInventory || 0) < fishCost) ||
      (honeyCost > 0 && (s.honeyInventory || 0) < honeyCost)
    ) {
      s.bakeryBakeProgress = 0;
      return result;
    }

    const cozyMult = Array.isArray(s.barn?.modules) && s.barn.modules.includes('cozy_corner') ? 1.08 : 1.0;
    const cycleTime = Math.max(0.28, getRecipeBakeTime(s.upgrades, recipe.id, s.foundArtifacts) / cozyMult);
    const maxBatch = getOvenBatchLoaves(s.upgrades);
    s.bakeryBakeProgress += dt;

    while (
      s.bakeryBakeProgress >= cycleTime &&
      s.bakeryHopperWheat >= wheatCost &&
      (fishCost === 0 || (s.fishInventory || 0) >= fishCost) &&
      (honeyCost === 0 || (s.honeyInventory || 0) >= honeyCost)
    ) {
      s.bakeryBakeProgress -= cycleTime;
      let possibleLoaves = Math.floor(s.bakeryHopperWheat / wheatCost);
      if (fishCost > 0) {
        possibleLoaves = Math.min(possibleLoaves, Math.floor((s.fishInventory || 0) / fishCost));
      }
      if (honeyCost > 0) {
        possibleLoaves = Math.min(possibleLoaves, Math.floor((s.honeyInventory || 0) / honeyCost));
      }
      const baked = Math.min(maxBatch, possibleLoaves);
      if (baked <= 0) break;

      s.bakeryHopperWheat -= baked * wheatCost;
      if (fishCost > 0) {
        s.fishInventory = Math.max(0, (s.fishInventory || 0) - baked * fishCost);
      }
      if (honeyCost > 0) {
        s.honeyInventory = Math.max(0, (s.honeyInventory || 0) - baked * honeyCost);
      }
      s.bakeryReadyLoaves += baked;
      if (!s.bakeryReadyByRecipe || typeof s.bakeryReadyByRecipe !== 'object') {
        s.bakeryReadyByRecipe = { country_loaf: 0, sweet_karavay: 0, honey_pie: 0, fish_pie: 0 };
      }
      s.bakeryReadyByRecipe[recipe.id] = (s.bakeryReadyByRecipe[recipe.id] || 0) + baked;
      s.stats.totalLoavesBaked += baked;
      if (recipe.id === 'fish_pie') {
        s.stats.fishPiesBaked = (s.stats.fishPiesBaked || 0) + baked;
      }
      result.loavesBaked += baked;
    }

    return result;
  }

  getReadyBreadPayout() {
    const s = this.state;
    const loaves = s.bakeryReadyLoaves || 0;
    if (loaves <= 0) return { loaves: 0, coins: 0, priceEach: this.getCurrentBreadPrice() };
    const byRec = s.bakeryReadyByRecipe;
    let tracked = 0;
    let earned = 0;
    if (byRec && typeof byRec === 'object') {
      for (const rec of BAKERY_RECIPES) {
        const cnt = Math.max(0, Math.floor(Number(byRec[rec.id]) || 0));
        if (cnt > 0) {
          tracked += cnt;
          const dMult = getRecipeDemandMultiplier(s.recipeDemand, rec.id);
          earned += cnt * getRecipeSellPrice(s.upgrades, rec.id, this.market.multiplier * dMult, s.foundArtifacts);
        }
      }
    }
    if (tracked < loaves) {
      const fallbackRec = tracked === 0 ? (s.activeRecipeId || 'country_loaf') : 'country_loaf';
      const dMult = getRecipeDemandMultiplier(s.recipeDemand, fallbackRec);
      earned += (loaves - tracked) * getRecipeSellPrice(s.upgrades, fallbackRec, this.market.multiplier * dMult, s.foundArtifacts);
    }
    const priceEach = Math.max(1, Math.round(earned / loaves));
    return { loaves, coins: earned, priceEach };
  }

  sellReadyBread({ creditCoins = true } = {}) {
    const s = this.state;
    const soldCounts = { ...(s.bakeryReadyByRecipe || {}) };
    const { loaves, coins: earned, priceEach } = this.getReadyBreadPayout();
    if (loaves <= 0) return { loaves: 0, coins: 0, priceEach };
    s.bakeryReadyLoaves = 0;
    s.bakeryReadyByRecipe = { country_loaf: 0, sweet_karavay: 0, honey_pie: 0, fish_pie: 0 };
    if (creditCoins) {
      s.coins += earned;
      s.stats.totalCoinsEarned += earned;
      s.onboarding.soldFirstBread = true;
      s.stats.totalLoavesSold = (s.stats.totalLoavesSold || 0) + loaves;
    }
    this.market.recentLoavesSold += loaves;

    if (!s.recipeDemand || typeof s.recipeDemand !== 'object') {
      s.recipeDemand = { country_loaf: 1.0, sweet_karavay: 1.0, honey_pie: 1.0, fish_pie: 1.0 };
    }
    const activeFallback = s.activeRecipeId || 'country_loaf';
    const anyTracked = BAKERY_RECIPES.some((r) => (soldCounts[r.id] || 0) > 0);
    if (!anyTracked) soldCounts[activeFallback] = loaves;
    for (const rec of BAKERY_RECIPES) {
      const cnt = Math.max(0, Math.floor(Number(soldCounts[rec.id]) || 0));
      const cur = getRecipeDemandMultiplier(s.recipeDemand, rec.id);
      if (cnt > 0) {
        const drop = Math.min(0.14, cnt * RECIPE_DEMAND_SELL_STEP);
        s.recipeDemand[rec.id] = Math.max(RECIPE_DEMAND_MIN, +(cur - drop).toFixed(3));
      } else {
        const boost = Math.min(0.08, RECIPE_DEMAND_RECOVER_STEP * Math.max(1, Math.ceil(loaves / 3)));
        s.recipeDemand[rec.id] = Math.min(RECIPE_DEMAND_MAX, +(cur + boost).toFixed(3));
      }
    }
    return { loaves, coins: earned, priceEach };
  }

  buyUpgrade(upgradeId) {
    const def = UPGRADES[upgradeId];
    if (!def) return { ok: false, reason: 'unknown_upgrade' };
    const currentLvl = this.state.upgrades[upgradeId] || 0;
    if (currentLvl >= def.maxLevel) return { ok: false, reason: 'max_level' };
    const cost = getUpgradeCost(upgradeId, currentLvl);
    if (this.state.coins < cost) return { ok: false, reason: 'insufficient_coins', cost };

    this.state.coins -= cost;
    this.state.upgrades[upgradeId] = currentLvl + 1;
    this.state.onboarding.boughtFirstUpgrade = true;
    return { ok: true, newLevel: currentLvl + 1, cost };
  }

  buyOrEquipTool(toolId) {
    const tool = getToolById(toolId);
    if (!tool || tool.id !== toolId) return { ok: false, reason: 'unknown_tool' };

    if (this.state.ownedTools.includes(toolId)) {
      this.state.equippedToolId = toolId;
      return { ok: true, action: 'equipped', tool };
    }

    if (!isToolUnlockedToBuy(toolId, this.state.ownedTools)) {
      return { ok: false, reason: 'locked_previous_tier' };
    }

    if (this.state.coins < tool.price) {
      return { ok: false, reason: 'insufficient_coins', cost: tool.price };
    }

    this.state.coins -= tool.price;
    this.state.ownedTools.push(toolId);
    this.state.equippedToolId = toolId;
    this.state.onboarding.boughtFirstUpgrade = true;
    return { ok: true, action: 'bought', tool, cost: tool.price };
  }

  reset() {
    this.state = createInitialGameState();
    this._blockedOverwrite = false;
  }

  exportJSON() {
    this.state.savedAt = Date.now();
    return JSON.stringify(this.state, null, 2);
  }

  importJSON(jsonStr) {
    try {
      const parsed = JSON.parse(jsonStr);
      const res = migrateSaveData(parsed);
      if (!res.ok) return res;
      this.state = res.state;
      this._blockedOverwrite = false;
      return { ok: true, state: this.state };
    } catch (e) {
      return { ok: false, reason: 'parse_error', error: e.message };
    }
  }

  exportSaveCode() {
    this.state.savedAt = Date.now();
    const compact = JSON.stringify(this.state);
    let b64 = '';
    if (typeof TextEncoder !== 'undefined' && typeof btoa === 'function') {
      const bytes = new TextEncoder().encode(compact);
      let bin = '';
      for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
      b64 = btoa(bin);
    } else if (typeof Buffer !== 'undefined') {
      b64 = Buffer.from(compact, 'utf8').toString('base64');
    } else {
      b64 = btoa(unescape(encodeURIComponent(compact)));
    }
    return `GH3D:${b64}`;
  }

  importSaveCode(rawCode) {
    const trimmed = String(rawCode || '').trim();
    if (!trimmed) return { ok: false, reason: 'empty_code' };
    if (trimmed.startsWith('{')) {
      return this.importJSON(trimmed);
    }
    const cleanB64 = trimmed.replace(/^GH3D:/i, '').replace(/\s+/g, '');
    if (!cleanB64) return { ok: false, reason: 'empty_code' };
    try {
      let jsonStr = '';
      if (typeof TextDecoder !== 'undefined' && typeof atob === 'function') {
        const bin = atob(cleanB64);
        const bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        jsonStr = new TextDecoder().decode(bytes);
      } else if (typeof Buffer !== 'undefined') {
        jsonStr = Buffer.from(cleanB64, 'base64').toString('utf8');
      } else {
        jsonStr = decodeURIComponent(escape(atob(cleanB64)));
      }
      return this.importJSON(jsonStr);
    } catch (e) {
      return { ok: false, reason: 'decode_error', error: e.message };
    }
  }

  captureSoloFarmBackup() {
    const s = this.state;
    return {
      sharedVehicles: s.ownedTools.filter((id) => id === 'mini_tractor' || id === 'combine_harvester'),
      parkedVehicles: JSON.parse(JSON.stringify(s.parkedVehicles || { mini_tractor: null, combine_harvester: null })),
      baleTrailerLvl: s.upgrades.baleTrailer || 0,
      trailerBales: JSON.parse(JSON.stringify(s.trailerBales || { mini_tractor: [], combine_harvester: [] })),
      bakeryUpgrades: {
        bakeSpeed: s.upgrades.bakeSpeed || 0,
        breadValue: s.upgrades.breadValue || 0,
        ovenBatch: s.upgrades.ovenBatch || 0
      },
      bakeryHopperWheat: s.bakeryHopperWheat || 0,
      bakeryBakeProgress: s.bakeryBakeProgress || 0,
      bakeryReadyLoaves: s.bakeryReadyLoaves || 0,
      bakeryReadyByRecipe: JSON.parse(JSON.stringify(s.bakeryReadyByRecipe || { country_loaf: 0, sweet_karavay: 0, honey_pie: 0, fish_pie: 0 })),
      activeRecipeId: s.activeRecipeId || 'country_loaf',
      fishInventory: s.fishInventory || 0,
      honeyInventory: s.honeyInventory || 0,
      windmillStage: typeof s.windmillStage === 'number' ? s.windmillStage : 0,
      apiary: JSON.parse(JSON.stringify(s.apiary || { hiveCount: 0, hives: [], totalHarvested: 0, totalFailed: 0 })),
      recipeDemand: JSON.parse(JSON.stringify(s.recipeDemand || { country_loaf: 1, sweet_karavay: 1, honey_pie: 1, fish_pie: 1 })),
      unlockedRecipes: [...(s.unlockedRecipes || ['country_loaf'])],
      vehiclePaint: s.cosmetics?.vehiclePaint || 'classic_red',
      fenceStyle: s.cosmetics?.fenceStyle || 'classic_ranch',
      ownedPaints: [...(s.cosmetics?.ownedPaints || ['classic_red'])],
      ownedDecor: [...(s.cosmetics?.ownedDecor || [])],
      season: s.season || 1,
      finaleCelebratedSeason: s.finaleCelebratedSeason || 0,
      barn: JSON.parse(JSON.stringify(s.barn || { stage: 0, modules: [] })),
      ownedAttachments: [...(s.ownedAttachments || ['none'])],
      activeAttachmentId: s.activeAttachmentId || 'none',
      fieldBitmask: s.fieldBitmask || null,
      fieldCount: s.fieldCount || 0
    };
  }

  buildIsolatedSoloSave(soloBackup) {
    const clone = JSON.parse(JSON.stringify(this.state));
    if (!soloBackup) return clone;
    const personalTools = clone.ownedTools.filter((id) => id !== 'mini_tractor' && id !== 'combine_harvester');
    clone.ownedTools = Array.from(new Set([...personalTools, ...(soloBackup.sharedVehicles || [])]));
    if (!clone.ownedTools.includes(clone.equippedToolId)) {
      const handIds = ['golden_scythe', 'steel_scythe', 'rusty_scythe', 'sickle', 'hands'];
      clone.equippedToolId = handIds.find((id) => clone.ownedTools.includes(id)) || 'hands';
    }
    clone.parkedVehicles = JSON.parse(JSON.stringify(soloBackup.parkedVehicles || { mini_tractor: null, combine_harvester: null }));
    clone.upgrades.baleTrailer = soloBackup.baleTrailerLvl || 0;
    clone.trailerBales = JSON.parse(JSON.stringify(soloBackup.trailerBales || { mini_tractor: [], combine_harvester: [] }));
    if (soloBackup.bakeryUpgrades) {
      clone.upgrades.bakeSpeed = soloBackup.bakeryUpgrades.bakeSpeed || 0;
      clone.upgrades.breadValue = soloBackup.bakeryUpgrades.breadValue || 0;
      clone.upgrades.ovenBatch = soloBackup.bakeryUpgrades.ovenBatch || 0;
    }
    clone.bakeryHopperWheat = soloBackup.bakeryHopperWheat || 0;
    clone.bakeryBakeProgress = soloBackup.bakeryBakeProgress || 0;
    clone.bakeryReadyLoaves = soloBackup.bakeryReadyLoaves || 0;
    clone.bakeryReadyByRecipe = JSON.parse(JSON.stringify(soloBackup.bakeryReadyByRecipe || { country_loaf: clone.bakeryReadyLoaves, sweet_karavay: 0, honey_pie: 0, fish_pie: 0 }));
    clone.activeRecipeId = soloBackup.activeRecipeId || 'country_loaf';
    clone.fishInventory = soloBackup.fishInventory || 0;
    clone.honeyInventory = soloBackup.honeyInventory || 0;
    if (typeof soloBackup.windmillStage === 'number') clone.windmillStage = soloBackup.windmillStage;
    if (soloBackup.apiary) clone.apiary = JSON.parse(JSON.stringify(soloBackup.apiary));
    if (soloBackup.recipeDemand) clone.recipeDemand = JSON.parse(JSON.stringify(soloBackup.recipeDemand));
    clone.unlockedRecipes = Array.from(new Set(['country_loaf', ...(soloBackup.unlockedRecipes || [])]));
    if (clone.cosmetics) {
      clone.cosmetics.vehiclePaint = soloBackup.vehiclePaint || 'classic_red';
      clone.cosmetics.fenceStyle = soloBackup.fenceStyle || 'classic_ranch';
      clone.cosmetics.ownedPaints = [...(soloBackup.ownedPaints || ['classic_red'])];
      clone.cosmetics.ownedDecor = [...(soloBackup.ownedDecor || [])];
    }
    clone.season = soloBackup.season || 1;
    clone.finaleCelebratedSeason = soloBackup.finaleCelebratedSeason || 0;
    if (soloBackup.barn) clone.barn = JSON.parse(JSON.stringify(soloBackup.barn));
    if (soloBackup.ownedAttachments) clone.ownedAttachments = [...soloBackup.ownedAttachments];
    if (soloBackup.activeAttachmentId) clone.activeAttachmentId = soloBackup.activeAttachmentId;
    clone.fieldBitmask = soloBackup.fieldBitmask || null;
    clone.fieldCount = soloBackup.fieldCount || 0;
    return clone;
  }

  restoreSoloFarmBackup(soloBackup) {
    if (!soloBackup) return;
    this.state = this.buildIsolatedSoloSave(soloBackup);
  }

  saveToBrowser(overrideState = null) {
    if (this._blockedOverwrite || typeof window === 'undefined') return false;
    const target = overrideState || this.state;
    target.savedAt = Date.now();
    const payload = JSON.stringify(target);
    try {
      window.localStorage?.setItem(SAVE_STORAGE_KEY, payload);
    } catch (err) {
      console.warn('[GameState] localStorage недоступен или переполнен, используем IndexedDB:', err);
    }
    mirrorToIndexedDB(SAVE_STORAGE_KEY, payload).catch(() => {});
    return true;
  }

  async loadFromBrowser() {
    if (typeof window === 'undefined') return { loaded: false };
    let rawStr = null;
    try {
      rawStr = window.localStorage?.getItem(SAVE_STORAGE_KEY) || null;
    } catch (_) {}

    if (!rawStr) {
      try {
        rawStr = await readFromIndexedDB(SAVE_STORAGE_KEY);
      } catch (_) {}
    }

    if (!rawStr) return { loaded: false };
    try {
      const parsed = JSON.parse(rawStr);
      const res = migrateSaveData(parsed);
      if (res.reason === 'newer_schema') {
        this._blockedOverwrite = true;
        return { loaded: false, reason: 'newer_schema', foundVersion: res.foundVersion };
      }
      if (res.ok) {
        this.state = res.state;
        return { loaded: true, state: this.state };
      }
    } catch (err) {
      console.warn('[GameState] Повреждённое сохранение:', err);
    }
    return { loaded: false };
  }
}

function openIDB() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') return reject(new Error('No IndexedDB'));
    const req = indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function mirrorToIndexedDB(key, val) {
  const db = await openIDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(IDB_STORE, 'readwrite');
    tx.objectStore(IDB_STORE).put(val, key);
    tx.oncomplete = () => resolve(true);
    tx.onerror = () => reject(tx.error);
  });
}

async function readFromIndexedDB(key) {
  const db = await openIDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(IDB_STORE, 'readonly');
    const req = tx.objectStore(IDB_STORE).get(key);
    req.onsuccess = () => resolve(req.result || null);
    req.onerror = () => reject(req.error);
  });
}

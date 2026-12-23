// Единый источник правды для баланса v1.5.1:
// - Жёсткий ребаланс экономики и тиров
// - Медленная тяжёлая техника с бонусом прессования в физические тюки
// - Апгрейд переноски тюков (2 -> 6 шт.) и престиж «Новый сезон» (+15% урожая за 100% зачистку)
// Не зависит от Three.js — используется и в игре, и в автотестах Node.

export const GAME_VERSION = '4.8.4';
export const CURRENT_SCHEMA_VERSION = 3;

export const WHEAT_PER_LOAF = 5;
export const GOLDEN_WHEAT_MULTIPLIER = 2;
export const GOLDEN_WHEAT_SPAWN_CHANCE = 0.013;
export const BASE_MAX_CARRIED_BALES = 2;
export const MAX_CARRIED_BALES = 6; // Абсолютный максимум после прокачки «Силач / Тачка»
export const WHEAT_PER_TRACTOR_BALE = 45;
export const WHEAT_PER_COMBINE_BALE = 85;
export const WHEAT_PER_BALE = WHEAT_PER_TRACTOR_BALE;
export const SEASON_CLEAR_THRESHOLD = 98.0;

export const MARKET_STATES = [
  { id: 'shortage', label: 'Дефицит в городе', multiplier: 1.32, trend: 'up' },
  { id: 'fair', label: 'Ярмарочный день', multiplier: 1.16, trend: 'up' },
  { id: 'normal', label: 'Обычный спрос', multiplier: 1.0, trend: 'flat' },
  { id: 'surplus', label: 'Рынок переполнен', multiplier: 0.85, trend: 'down' }
];

export const ACHIEVEMENTS = [
  {
    id: 'first_harvest',
    title: 'Первая жатва',
    description: 'Скосить 40 ед. пшеницы на поле.',
    reward: 35,
    check: (s) => (s.stats?.totalWheatHarvested || 0) >= 40
  },
  {
    id: 'golden_eye',
    title: 'Золотой глаз',
    description: 'Срезать 20 золотых колосьев.',
    reward: 90,
    check: (s) => (s.stats?.totalGoldenHarvested || 0) >= 20
  },
  {
    id: 'master_baker',
    title: 'Мастер-пекарь',
    description: 'Испечь 60 свежих караваев в пекарне.',
    reward: 140,
    check: (s) => (s.stats?.totalLoavesBaked || 0) >= 60
  },
  {
    id: 'treasure_hunter',
    title: 'Кладоискатель',
    description: 'Найти и открыть 3 сундука в пшенице.',
    reward: 110,
    check: (s) => (s.stats?.treasuresFound || 0) >= 3
  },
  {
    id: 'combo_master',
    title: 'Вихрь полей',
    description: 'Достичь серии покоса ×20.',
    reward: 160,
    check: (s) => (s.stats?.maxCombo || 0) >= 20
  },
  {
    id: 'field_ten',
    title: 'Большая просека',
    description: 'Выкосить 10% гигантского поля.',
    reward: 240,
    check: (s) => (s.stats?.maxClearedPercent || 0) >= 10
  },
  {
    id: 'bale_hauler',
    title: 'Тюковоз',
    description: 'Принести в пекарню 8 тюков от техники.',
    reward: 350,
    check: (s) => (s.stats?.balesDelivered || 0) >= 8
  },
  {
    id: 'combine_king',
    title: 'Король жатвы',
    description: 'Купить могучий комбайн «Колос-3000».',
    reward: 1500,
    check: (s) => Array.isArray(s.ownedTools) && s.ownedTools.includes('combine_harvester')
  },
  {
    id: 'barn_builder',
    title: 'Строитель амбара',
    description: 'Возвести стены и крышу собственного амбара (Этап 2).',
    reward: 450,
    check: (s) => (s.barn?.stage || 0) >= 2
  },
  {
    id: 'barn_master',
    title: 'Хозяин усадьбы',
    description: 'Полностью обустроить 1-й этаж амбара (Верстак, Склад и Уголок).',
    reward: 800,
    check: (s) => Array.isArray(s.barn?.modules) && s.barn.modules.length >= 3
  },
  {
    id: 'first_catch',
    title: 'Первый улов',
    description: 'Поймать первую рыбу на озере у причала.',
    reward: 120,
    check: (s) => (s.fishing?.totalCaught || 0) >= 1
  },
  {
    id: 'angler_15',
    title: 'Бывалый рыбак',
    description: 'Вытащить 15 рыб из озера.',
    reward: 350,
    check: (s) => (s.fishing?.totalCaught || 0) >= 15
  },
  {
    id: 'lake_expert',
    title: 'Знаток озера',
    description: 'Поймать все 6 видов рыбы в журнале улова.',
    reward: 650,
    check: (s) => FISH_SPECIES.every((sp) => (s.fishing?.caughtBySpecies?.[sp.id] || 0) > 0)
  },
  {
    id: 'golden_carp_trophy',
    title: 'Золотой трофей',
    description: 'Поймать легендарного Золотого карпа.',
    reward: 900,
    check: (s) => (s.fishing?.caughtBySpecies?.golden_carp || 0) >= 1
  },
  {
    id: 'fish_pie_chef',
    title: 'Рыбный гурман',
    description: 'Испечь 10 Рыбных пирогов в пекарне.',
    reward: 480,
    check: (s) => (s.stats?.fishPiesBaked || 0) >= 10
  },
  {
    id: 'gallery_first_prize',
    title: 'Ярмарочный стрелок',
    description: 'Заработать любой приз в тире «Меткий колос» (180+ очков).',
    reward: 150,
    check: (s) => ['bronze', 'silver', 'gold'].includes(s.shootingGallery?.bestTier)
  },
  {
    id: 'gallery_sharpshooter',
    title: 'Снайпер урожая',
    description: 'Выбить серию из 8 попаданий подряд в тире.',
    reward: 320,
    check: (s) => (s.shootingGallery?.bestStreak || 0) >= 8
  },
  {
    id: 'gallery_gold_champ',
    title: 'Золотой стрелок',
    description: 'Взять «Золотой приз» (500+ очков) в тире «Меткий колос».',
    reward: 650,
    check: (s) => s.shootingGallery?.bestTier === 'gold'
  },
  {
    id: 'barn_rocker',
    title: 'Рок-фермер',
    description: 'Собрать музыкальный уголок в амбаре и сыграть на барабанах или запустить трек.',
    reward: 400,
    check: (s) => {
      const mods = Array.isArray(s.barn?.modules) ? s.barn.modules : [];
      const hasMusic = mods.includes('drum_kit') && mods.includes('guitar_amp_set');
      return hasMusic && ((s.stats?.drumHits || 0) >= 8 || (s.stats?.ampTracksPlayed || 0) >= 1);
    }
  },
  {
    id: 'hoop_streak_3',
    title: 'Снайпер кольца',
    description: 'Забросить 3 тюка подряд в баскетбольное кольцо без промахов.',
    reward: 260,
    check: (s) => (s.stats?.bestHoopStreak || 0) >= 3
  },
  {
    id: 'hoop_long_shot',
    title: 'Трёхочковый бросок',
    description: 'Забросить тюк в кольцо с дальней дистанции (8+ м).',
    reward: 380,
    check: (s) => (s.stats?.hoopLongShots || 0) >= 1
  },
  {
    id: 'first_constellation',
    title: 'Первый звездочёт',
    description: 'Открыть первое созвездие в старой обсерватории «Звёздный Колос».',
    reward: 240,
    check: (s) => (s.observatory?.discoveredConstellations?.length || 0) >= 1
  },
  {
    id: 'star_atlas_master',
    title: 'Хранитель Звёздного атласа',
    description: 'Нанести на карту неба все 8 созвездий долины в обсерватории.',
    reward: 850,
    check: (s) => (s.observatory?.discoveredConstellations?.length || 0) >= 8
  },
  {
    id: 'wish_upon_star',
    title: 'Загадай желание',
    description: 'Поймать в телескоп 3 падающие звезды над долиной.',
    reward: 360,
    check: (s) => (s.observatory?.shootingStarsSpotted || 0) >= 3
  }
];

export const TOOLS = [
  {
    id: 'rusty_scythe',
    perkId: 'light_step',
    perkName: 'Лёгкий шаг',
    perkDesc: '+6% к скорости ходьбы во время взмаха косой.',
    tier: 0,
    name: 'Старая коса',
    shortName: 'Коса',
    description: 'Ржавая, но верная. Медленный узкий взмах, идеальна для начала.',
    price: 0,
    mode: 'swing',
    isVehicle: false,
    swingCooldown: 0.74,
    reach: 2.8,
    arcWidth: 1.5,
    yieldBonus: 1.0,
    speedMult: 1.0,
    capacityBonus: 0,
    baleSize: 0,
    color: '#9b7b56'
  },
  {
    id: 'steel_scythe',
    perkId: 'clean_arc',
    perkName: 'Чистый срез',
    perkDesc: 'Каждый 5-й взмах подряд захватывает на 15% шире.',
    tier: 1,
    name: 'Стальная коса',
    shortName: 'Сталь',
    description: 'Острая закалённая сталь. Бьёт шире, быстрее и срезает больше снопов.',
    price: 180,
    mode: 'swing',
    isVehicle: false,
    swingCooldown: 0.50,
    reach: 3.3,
    arcWidth: 2.3,
    yieldBonus: 1.35,
    speedMult: 1.02,
    capacityBonus: 10,
    baleSize: 0,
    color: '#c8d6e5'
  },
  {
    id: 'golden_scythe',
    perkId: 'golden_rhythm',
    perkName: 'Золотой ритм',
    perkDesc: 'При серии от 6 срезов взмахи на 10% быстрее.',
    tier: 2,
    name: 'Двойная золотая коса',
    shortName: 'Золотая',
    description: 'Два сияющих лезвия! Широкий сектор захвата и щедрый урожай.',
    price: 750,
    mode: 'swing',
    isVehicle: false,
    swingCooldown: 0.36,
    reach: 3.9,
    arcWidth: 3.3,
    yieldBonus: 1.85,
    speedMult: 1.05,
    capacityBonus: 25,
    baleSize: 0,
    color: '#ffca3a'
  },
  {
    id: 'brushcutter',
    perkId: 'steady_trim',
    perkName: 'Ровный ход',
    perkDesc: 'На ходу +0.25м к захвату и +8% шанс выбить доп. колос.',
    tier: 3,
    name: 'Электротриммер',
    shortName: 'Триммер',
    description: 'Непрерывный покос при удержании кнопки — быстро и без устали.',
    price: 2400,
    mode: 'continuous',
    isVehicle: false,
    swingCooldown: 0.16,
    reach: 4.1,
    arcWidth: 3.8,
    yieldBonus: 2.35,
    speedMult: 1.08,
    capacityBonus: 55,
    baleSize: 0,
    color: '#e64833'
  },
  {
    id: 'mini_tractor',
    perkId: 'dense_bale',
    perkName: 'Плотное прессование',
    perkDesc: 'Каждый 4-й тюк трактора плотнее и даёт +15% пшеницы.',
    tier: 4,
    name: 'Мини-трактор «Фермер»',
    shortName: 'Трактор',
    description: 'Медленный, но прорубает широкую просеку и прессует урожай сразу в тюки (+35% к выходу).',
    price: 6500,
    mode: 'vehicle',
    isVehicle: true,
    swingCooldown: 0.12,
    reach: 4.9,
    arcWidth: 4.8,
    yieldBonus: 3.2,
    speedMult: 0.62,
    capacityBonus: 0,
    baleSize: WHEAT_PER_TRACTOR_BALE,
    color: '#d93829'
  },
  {
    id: 'combine_harvester',
    perkId: 'cruise_control',
    perkName: 'Круиз-контроль [C]',
    perkDesc: 'Автоход вперёд по прямой для удобной жатвы длинных рядов.',
    tier: 5,
    name: 'Комбайн «Колос-3000»',
    shortName: 'Комбайн',
    description: 'Тяжёлый исполин с огромной жаткой. Делает плотные тюки по 85 ед. (+60% к выходу).',
    price: 18000,
    mode: 'vehicle',
    isVehicle: true,
    swingCooldown: 0.09,
    reach: 6.2,
    arcWidth: 8.8,
    yieldBonus: 5.2,
    speedMult: 0.48,
    capacityBonus: 0,
    baleSize: WHEAT_PER_COMBINE_BALE,
    color: '#f0a818'
  }
];

export const UPGRADES = {
  backpack: {
    id: 'backpack',
    category: 'player',
    name: 'Рюкзак',
    description: 'Сильно увеличивает запас пшеницы в руках за заход и даёт +1 слот в прицепе техники за каждые 3 уровня.',
    baseCost: 35,
    costScale: 1.82,
    maxLevel: 12
  },
  baleCarry: {
    id: 'baleCarry',
    category: 'player',
    name: 'Силач / Тачка',
    description: 'Позволяет носить больше тяжёлых тюков от техники за один раз (до 6 шт.).',
    baseCost: 140,
    costScale: 2.15,
    maxLevel: 4
  },
  baleTrailer: {
    id: 'baleTrailer',
    category: 'player',
    name: 'Прицеп-телега',
    description: 'Цепляется к трактору и комбайну: вмещает 8–12 тюков (+до 4 доп. слотов от прокачки «Рюкзака»).',
    baseCost: 1400,
    costScale: 2.35,
    maxLevel: 2
  },
  speed: {
    id: 'speed',
    category: 'player',
    name: 'Сапоги-скороходы',
    description: 'Ускоряет бег пешком и слегка повышает тягу техники.',
    baseCost: 55,
    costScale: 1.88,
    maxLevel: 10
  },
  yield: {
    id: 'yield',
    category: 'player',
    name: 'Мастер жатвы',
    description: 'Даёт дополнительную пшеницу с каждого срезанного колоска.',
    baseCost: 75,
    costScale: 1.95,
    maxLevel: 10
  },
  magnet: {
    id: 'magnet',
    category: 'player',
    name: 'Широкий захват',
    description: 'Расширяет радиус косьбы косами и триммером.',
    baseCost: 95,
    costScale: 1.95,
    maxLevel: 8
  },
  bakeSpeed: {
    id: 'bakeSpeed',
    category: 'bakery',
    name: 'Жаркая печь',
    description: 'Ускоряет переработку пшеницы и тюков в свежий хлеб.',
    baseCost: 65,
    costScale: 1.85,
    maxLevel: 10
  },
  breadValue: {
    id: 'breadValue',
    category: 'bakery',
    name: 'Рецепт пекаря',
    description: 'Повышает базовую цену продажи каждого каравая (Хлеб → Багет → Золотой каравай).',
    baseCost: 90,
    costScale: 1.92,
    maxLevel: 10
  },
  ovenBatch: {
    id: 'ovenBatch',
    category: 'bakery',
    name: 'Большая пекарня',
    description: 'Позволяет печь сразу несколько караваев за один цикл.',
    baseCost: 120,
    costScale: 2.02,
    maxLevel: 8
  }
};


export const BAKERY_RECIPES = [
  {
    id: 'country_loaf',
    name: 'Хрустящий батон',
    shortName: 'Батон',
    description: 'Классическая золотистая буханка. Быстрая выпечка из 5 ед. пшеницы.',
    wheatCost: 5,
    priceMult: 1.0,
    bakeTimeMult: 1.0,
    unlockCost: 0
  },
  {
    id: 'sweet_karavay',
    name: 'Сдобный каравай',
    shortName: 'Каравай',
    description: 'Пышный плетёный каравай с кунжутом (14 пшеницы). Дольше печётся, но +13% к выгоде за зерно.',
    wheatCost: 14,
    priceMult: 3.16,
    bakeTimeMult: 1.55,
    unlockCost: 340
  },
  {
    id: 'honey_pie',
    name: 'Медовый пирог',
    shortName: 'Пирог',
    description: 'Решётчатый пирог с янтарным мёдом (30 пшеницы + 1 банка мёда с пасеки). Без мёда не испечь.',
    wheatCost: 30,
    honeyCost: 1,
    priceMult: 7.32,
    bakeTimeMult: 2.35,
    unlockCost: 1550
  },
  {
    id: 'fish_pie',
    name: 'Рыбный пирог',
    shortName: 'Рыб. пирог',
    description: 'Румяный пирог в керамической форме с речной рыбой, лимоном и укропом (18 пшеницы + 1 рыба). +89% к выгоде за зерно!',
    wheatCost: 18,
    fishCost: 1,
    priceMult: 6.80,
    bakeTimeMult: 1.75,
    unlockCost: 0
  }
];

export const FISH_SPECIES = [
  { id: 'crucian', name: 'Карась', rarity: 'common', rarityLabel: 'Обычная', weight: 34, difficulty: 0.24, weightRange: [0.35, 1.15], fishValue: 1, color: '#d8b44c' },
  { id: 'perch', name: 'Речной окунь', rarity: 'common', rarityLabel: 'Обычная', weight: 30, difficulty: 0.35, weightRange: [0.45, 1.85], fishValue: 1, color: '#5c9e46' },
  { id: 'bream', name: 'Лещ', rarity: 'uncommon', rarityLabel: 'Необычная', weight: 18, difficulty: 0.48, weightRange: [0.95, 2.85], fishValue: 2, color: '#6b94b8' },
  { id: 'pike', name: 'Щука', rarity: 'rare', rarityLabel: 'Редкая', weight: 10, difficulty: 0.66, weightRange: [1.80, 5.40], fishValue: 3, color: '#3b8c5a' },
  { id: 'catfish', name: 'Речной сом', rarity: 'epic', rarityLabel: 'Эпическая', weight: 5, difficulty: 0.78, weightRange: [3.20, 9.60], fishValue: 4, color: '#586882' },
  { id: 'golden_carp', name: 'Золотой карп', rarity: 'legendary', rarityLabel: 'Легендарная', weight: 3, difficulty: 0.88, weightRange: [2.40, 6.80], fishValue: 6, color: '#f5b822' }
];

export function getFishSpeciesById(id) {
  return FISH_SPECIES.find((f) => f.id === id) || FISH_SPECIES[0];
}

export const FISHING_ROD_PRICE = 1100;
export const FISH_ORDER_COOLDOWN_SEC = 900; // 15 минут между заказами на свежую рыбу

export const FISHING_TACKLE_UPGRADES = {
  bobber: {
    id: 'bobber',
    name: 'Поплавок и леска',
    description: 'Расширяет зелёный ползунок вываживания (+4.5% шкалы за ур.).',
    maxLevel: 3,
    prices: [450, 950, 1900],
    barWidthBonusPerLevel: 0.045
  },
  bait: {
    id: 'bait',
    name: 'Ароматная прикормка',
    description: 'Ускоряет поклёвку (−16% ожидания за ур.) и повышает шанс редкой рыбы (+25% за ур.).',
    maxLevel: 3,
    prices: [380, 820, 1650],
    biteSpeedBonusPerLevel: 0.16,
    rareWeightBonusPerLevel: 0.25
  },
  reel: {
    id: 'reel',
    name: 'Крепкая катушка',
    description: 'Медленнее теряется прогресс при срыве (−18% за ур.) и +10% к скорости вываживания.',
    maxLevel: 3,
    prices: [520, 1100, 2200],
    drainReductionPerLevel: 0.18,
    catchSpeedBonusPerLevel: 0.10
  }
};

export function getFishingTackleCost(tackleId, currentLevel = 0) {
  const def = FISHING_TACKLE_UPGRADES[tackleId];
  if (!def) return null;
  const lvl = Math.max(0, Math.floor(Number(currentLevel) || 0));
  if (lvl >= def.maxLevel) return null;
  return def.prices[lvl] ?? null;
}

const FISH_ORDER_TITLES = [
  'Заказ трактирщика на свежую рыбу',
  'Ярмарочный заказ на уху',
  'Заказ коптильни у реки',
  'Праздничный стол старосты'
];

export function generateFishOrder(season = 1, upgrades = {}, rng = Math.random) {
  const fishRequired = 3 + Math.floor(rng() * 6); // 3..8 свежей рыбы
  const baseBread = getBreadSellPrice(upgrades);
  const seasonMult = 1 + (Math.max(1, Number(season) || 1) - 1) * 0.15;
  const coinPerFish = Math.max(45, Math.round(baseBread * 1.95 * seasonMult));
  const reward = Math.round(fishRequired * coinPerFish / 5) * 5;
  const title = FISH_ORDER_TITLES[Math.floor(rng() * FISH_ORDER_TITLES.length)] || FISH_ORDER_TITLES[0];
  return {
    id: `fish_ord_${Date.now()}_${Math.floor(rng() * 10000)}`,
    title,
    fishRequired,
    reward
  };
}

export function rollFishSpecies(rng = Math.random, baitLevel = 0, rainBonus = 0) {
  const bLvl = Math.max(0, Math.floor(Number(baitLevel) || 0));
  const rBonus = Math.max(0, Number(rainBonus) || 0);
  const rareMult = (1 + bLvl * (FISHING_TACKLE_UPGRADES.bait.rareWeightBonusPerLevel || 0.25)) * (1 + rBonus);
  const weights = FISH_SPECIES.map((f) => {
    const isRarePlus = f.rarity === 'rare' || f.rarity === 'epic' || f.rarity === 'legendary';
    return isRarePlus ? f.weight * rareMult : f.weight;
  });
  const total = weights.reduce((acc, w) => acc + w, 0);
  let r = rng() * total;
  for (let i = 0; i < FISH_SPECIES.length; i++) {
    r -= weights[i];
    if (r <= 0) return FISH_SPECIES[i];
  }
  return FISH_SPECIES[0];
}

export const ARTIFACTS = [
  {
    id: 'golden_horseshoe', name: 'Золотая подкова',
    bonusText: '+2% к цене выпечки', bonusType: 'breadValue', bonusVal: 0.02,
    description: 'Кованая подкова с гравировкой «УДАЧА» и алым бантом на ореховом постаменте. Говорят, приносит небывалую выручку в пекарне.'
  },
  {
    id: 'brass_bell', name: 'Медный колокольчик',
    bonusText: '+2% к скорости бега', bonusType: 'speed', bonusVal: 0.02,
    description: 'Звонкий ярмарочный колокольчик старого мастера с резной рукояткой. Его чистый звон подгоняет шаг на утреннем поле.'
  },
  {
    id: 'amber_ear', name: 'Янтарный колос',
    bonusText: '+3% к урожаю пшеницы', bonusType: 'yield', bonusVal: 0.03,
    description: 'Редкий спелый колос, навеки застывший в тёплом солнечном янтаре. Главный талисман самого щедрого урожая.'
  },
  {
    id: 'mini_mill', name: 'Шкатулка-мельница',
    bonusText: '+3% к скорости печи', bonusType: 'bakeSpeed', bonusVal: 0.03,
    description: 'Изящная миниатюра старинной ветряной мельницы с резными лопастями. Вдохновляет пекаря работать ещё быстрее.'
  },
  {
    id: 'porcelain_rooster', name: 'Золотой петушок',
    bonusText: '+2% к цене выпечки', bonusType: 'breadValue', bonusVal: 0.02,
    description: 'Расписная фарфоровая статуэтка петушка с позолоченным гребнем — хранитель утренней зари над золотой нивой.'
  },
  {
    id: 'grandpa_lantern', name: 'Дедушкин фонарь',
    bonusText: '+2% к скорости бега', bonusType: 'speed', bonusVal: 0.02,
    description: 'Старинный латунный путевой фонарь со стеклянным колпаком. Освещал тропинки фермы ещё во времена деда.'
  },
  {
    id: 'toy_tractor', name: 'Моделька трактора',
    bonusText: '+3% к урожаю пшеницы', bonusType: 'yield', bonusVal: 0.03,
    description: 'Коллекционная металлическая моделька первого красного трактора деревни с проработанным мотором и рельефными колёсами.'
  },
  {
    id: 'harvest_crown', name: 'Корона Жатвы',
    bonusText: '+4% к цене выпечки', bonusType: 'breadValue', bonusVal: 0.04,
    description: 'Парадный золотой венец из плетёных колосьев и самоцветов — высшая награда легендарного мастера Золотой Жатвы.'
  }
];

export const VEHICLE_PAINTS = [
  { id: 'classic_red', name: 'Классика', tractorHex: 0xd93829, combineHex: 0xf0a818, accentHex: 0xffd23f, price: 0, swatch: '#d93829' },
  { id: 'emerald_farm', name: 'Изумрудный', tractorHex: 0x2a9d5c, combineHex: 0x1f8a52, accentHex: 0xf6d55c, price: 650, swatch: '#2a9d5c' },
  { id: 'sky_blue', name: 'Небесный', tractorHex: 0x2b7de9, combineHex: 0x1e60b8, accentHex: 0xffe066, price: 950, swatch: '#2b7de9' },
  { id: 'prestige_gold', name: 'Золотой Престиж', tractorHex: 0xe6a817, combineHex: 0xffc82c, accentHex: 0xfff3b0, price: 3200, swatch: '#f2b824' }
];

export const FARMER_OUTFITS = [
  { id: 'classic', name: 'Классика', shirtHex: 0xe64833, overallHex: 0x3b72b8, hatHex: 0xf4c430, price: 0, swatch: '#e64833' },
  { id: 'denim_blue', name: 'Синий деним', shirtHex: 0x2d7dd2, overallHex: 0x244673, hatHex: 0xf6d55c, price: 320, swatch: '#2d7dd2' },
  { id: 'forest_ranger', name: 'Лесной стиль', shirtHex: 0x2f9e5b, overallHex: 0x4b3b2b, hatHex: 0xd8a848, price: 480, swatch: '#2f9e5b' },
  { id: 'sun_master', name: 'Солнечный мастер', shirtHex: 0xffb703, overallHex: 0x7c3aed, hatHex: 0xfff3b0, price: 950, swatch: '#ffb703' }
];

export const HUB_DECOR_ITEMS = [
  { id: 'fair_flags', name: 'Ярмарочные флажки', description: 'Разноцветные гирлянды флажков на столбах над площадью хаба.', price: 450 },
  { id: 'flower_beds', name: 'Цветущие клумбы', description: 'Деревянные кадки и клумбы с подсолнухами у колодца и пекарни.', price: 720 },
  { id: 'evening_garlands', name: 'Вечерние гирлянды', description: 'Тёплые светящиеся лампочки над хабом, зажигающиеся к вечеру.', price: 1150 }
];

export function getRecipeById(recipeId) {
  return BAKERY_RECIPES.find((r) => r.id === recipeId) || BAKERY_RECIPES[0];
}

export const FENCE_STYLES = [
  { id: 'classic_ranch', name: 'Фермерский', desc: 'Тёсаный брус на каменных тумбах с коваными скобами.', swatchA: '#a86f3e', swatchB: '#989184' },
  { id: 'picket_white', name: 'Штакетник', desc: 'Уютный белый штакетник с кустиками и цветами.', swatchA: '#f6efe0', swatchB: '#4ca64c' },
  { id: 'wattle_log', name: 'Плетень и брёвна', desc: 'Деревенский плетёный забор на брёвнах с верёвкой.', swatchA: '#8b5e32', swatchB: '#c49654' }
];

export function getFenceStyleById(styleId) {
  return FENCE_STYLES.find((f) => f.id === styleId) || FENCE_STYLES[0];
}

export function getVehiclePaintById(paintId) {
  return VEHICLE_PAINTS.find((p) => p.id === paintId) || VEHICLE_PAINTS[0];
}

export function getFarmerOutfitById(outfitId) {
  return FARMER_OUTFITS.find((o) => o.id === outfitId) || FARMER_OUTFITS[0];
}

export function getArtifactBonus(foundArtifacts, bonusType) {
  if (!Array.isArray(foundArtifacts) || foundArtifacts.length === 0) return 0;
  let sum = 0;
  for (const id of foundArtifacts) {
    const def = ARTIFACTS.find((a) => a.id === id);
    if (def && def.bonusType === bonusType) sum += def.bonusVal;
  }
  return sum;
}

export function getRecipeSellPrice(upgrades, recipeId = 'country_loaf', marketMultiplier = 1.0, foundArtifacts = []) {
  const recipe = getRecipeById(recipeId);
  const baseLoaf = getBreadSellPrice(upgrades);
  const artBonus = 1 + getArtifactBonus(foundArtifacts, 'breadValue');
  return Math.max(1, Math.round(baseLoaf * recipe.priceMult * marketMultiplier * artBonus));
}

export function getRecipeBakeTime(upgrades, recipeId = 'country_loaf', foundArtifacts = []) {
  const recipe = getRecipeById(recipeId);
  const artSpeed = 1 + getArtifactBonus(foundArtifacts, 'bakeSpeed');
  return Math.max(0.32, (getBakeTimePerCycle(upgrades) * recipe.bakeTimeMult) / artSpeed);
}

export const BREAD_TIERS = [
  { minLevel: 0, name: 'Деревенский хлеб', icon: 'bread' },
  { minLevel: 2, name: 'Хрустящий багет', icon: 'bread' },
  { minLevel: 5, name: 'Сдобный калач', icon: 'bread' },
  { minLevel: 8, name: 'Золотой каравай', icon: 'crown' }
];

export function getToolById(toolId) {
  return TOOLS.find((t) => t.id === toolId) || TOOLS[0];
}

export function getUpgradeCost(upgradeId, currentLevel) {
  const def = UPGRADES[upgradeId];
  if (!def) return Infinity;
  if (currentLevel >= def.maxLevel) return Infinity;
  return Math.round(def.baseCost * Math.pow(def.costScale, currentLevel));
}

export function getMaxCarriedBales(upgrades, barn = null) {
  const lvl = upgrades?.baleCarry || 0;
  const rackBonus = Array.isArray(barn?.modules) && barn.modules.includes('storage_rack') ? 1 : 0;
  return Math.min(MAX_CARRIED_BALES, BASE_MAX_CARRIED_BALES + lvl) + rackBonus;
}

export function getBackpackTrailerBonus(upgrades) {
  const bpLvl = Math.max(0, Math.floor(upgrades?.backpack || 0));
  return Math.floor(bpLvl / 3);
}

export function getTrailerBaleCapacity(upgrades) {
  const lvl = Math.max(0, Math.floor(upgrades?.baleTrailer || 0));
  if (lvl <= 0) return 0;
  const base = lvl === 1 ? 8 : 12;
  return base + getBackpackTrailerBonus(upgrades);
}

export function getSeasonYieldMultiplier(season = 1) {
  // Мягкий неинфляционный бонус престижа: +5% за сезон, максимум +20% (главная награда — новый контент)
  return 1 + Math.min(0.20, Math.max(0, Math.floor(season) - 1) * 0.05);
}

export function getSeasonUnlockSummary(season = 1) {
  const s = Math.max(1, Math.floor(season));
  if (s === 1) return 'Базовый сезон: стройка и обустройство 1-го этажа амбара.';
  if (s === 2) return 'Открыт 2-й этаж амбара (сеновал и балкон) + волатильный рынок.';
  return `Сезон ${s}: мастерские стройконтракты (+1 чертёж) и почётная табличка на амбаре.`;
}

export function getMarketStatesForSeason(season = 1) {
  if (season >= 2) {
    return [
      { id: 'shortage', label: 'Острый дефицит', multiplier: 1.42, trend: 'up' },
      { id: 'fair', label: 'Ярмарочный день', multiplier: 1.18, trend: 'up' },
      { id: 'normal', label: 'Обычный спрос', multiplier: 1.0, trend: 'flat' },
      { id: 'surplus', label: 'Переизбыток зерна', multiplier: 0.78, trend: 'down' }
    ];
  }
  return MARKET_STATES;
}

export function getSeasonRewardCoins(season = 1) {
  return Math.round(1200 * Math.pow(1.45, Math.max(0, Math.floor(season) - 1)));
}

export function getBackpackCapacity(upgrades, toolId) {
  const lvl = Math.max(0, Math.floor(upgrades?.backpack || 0));
  const tool = getToolById(toolId);
  const base = Math.floor(25 + lvl * 38 + lvl * lvl * 7.5);
  return base + (tool.capacityBonus || 0);
}

export function getMoveSpeed(upgrades, toolId) {
  const lvl = upgrades?.speed || 0;
  const tool = getToolById(toolId);
  const footSpeed = 7.4 * (1 + lvl * 0.075);
  if (tool.isVehicle) {
    // Техника остаётся ощутимо медленнее пешего бега даже с прокачанными сапогами
    return 7.4 * (1 + lvl * 0.03) * (tool.speedMult || 0.55);
  }
  return footSpeed * (tool.speedMult || 1.0);
}

export function getHarvestYieldMultiplier(upgrades, toolId, season = 1) {
  const lvl = upgrades?.yield || 0;
  const tool = getToolById(toolId);
  return (1 + lvl * 0.20) * (tool.yieldBonus || 1.0) * getSeasonYieldMultiplier(season);
}

export function getHarvestReachBonus(upgrades) {
  const lvl = upgrades?.magnet || 0;
  return lvl * 0.32;
}

export function getBakeTimePerCycle(upgrades) {
  const lvl = upgrades?.bakeSpeed || 0;
  return Math.max(0.62, 1.95 / (1 + lvl * 0.22));
}

export function getOvenBatchLoaves(upgrades) {
  const lvl = upgrades?.ovenBatch || 0;
  return 1 + Math.floor((lvl + 1) / 2);
}

export function getBreadSellPrice(upgrades) {
  const lvl = upgrades?.breadValue || 0;
  return Math.round(5 * (1 + lvl * 0.16) + lvl * 0.55);
}

export function getDynamicBreadSellPrice(upgrades, marketMultiplier = 1.0) {
  return Math.max(1, Math.round(getBreadSellPrice(upgrades) * marketMultiplier));
}

export function getBreadTierInfo(upgrades) {
  const lvl = upgrades?.breadValue || 0;
  let chosen = BREAD_TIERS[0];
  for (const tier of BREAD_TIERS) {
    if (lvl >= tier.minLevel) chosen = tier;
  }
  return chosen;
}

export function isToolUnlockedToBuy(toolId, ownedTools) {
  const tool = getToolById(toolId);
  if (!tool) return false;
  if (ownedTools.includes(tool.id)) return true;
  if (tool.tier === 0) return true;
  const prevTool = TOOLS.find((t) => t.tier === tool.tier - 1);
  return prevTool ? ownedTools.includes(prevTool.id) : true;
}

export function getBakeryVisualTier(upgrades) {
  const sum = (upgrades?.bakeSpeed || 0) + (upgrades?.breadValue || 0) + (upgrades?.ovenBatch || 0);
  if (sum >= 10) return 3;
  if (sum >= 5) return 2;
  if (sum >= 2) return 1;
  return 0;
}

export function getShopVisualTier(ownedTools, upgrades) {
  const toolCount = Array.isArray(ownedTools) ? ownedTools.length : 1;
  const upSum = Object.values(upgrades || {}).reduce((acc, v) => acc + (Number(v) || 0), 0);
  if (toolCount >= 4 || upSum >= 12) return 2;
  if (toolCount >= 2 || upSum >= 4) return 1;
  return 0;
}

export function generateBakeryOrder(orderIndex = 0, upgrades = {}, equippedToolId = 'rusty_scythe') {
  const tool = getToolById(equippedToolId);
  const breadPrice = getBreadSellPrice(upgrades);
  // Крупные заказы от 5+ минут работы: масштабируются от тира инструмента и номера заказа
  const scale = 1 + orderIndex * 0.32 + tool.tier * 0.85;
  const kindIdx = orderIndex % 3;

  if (kindIdx === 0) {
    const target = Math.max(45, Math.round(48 * scale));
    const reward = Math.round(target * breadPrice * 0.28 + 80);
    const breadName = getBreadTierInfo(upgrades).name.toLowerCase();
    return {
      id: `order_${orderIndex}`,
      type: 'sell_bread',
      title: `Продай ${target} шт. (${breadName})`,
      target,
      progress: 0,
      reward
    };
  }
  if (kindIdx === 1) {
    const target = Math.max(260, Math.round(280 * scale));
    const reward = Math.round((target / WHEAT_PER_LOAF) * breadPrice * 0.25 + 75);
    return {
      id: `order_${orderIndex}`,
      type: 'harvest_wheat',
      title: `Собери ${target} ед. пшеницы`,
      target,
      progress: 0,
      reward
    };
  }
  const target = Math.max(14, Math.round(14 * (1 + orderIndex * 0.22 + tool.tier * 0.45)));
  const reward = Math.round(target * breadPrice * 1.45 + 95);
  return {
    id: `order_${orderIndex}`,
    type: 'golden_wheat',
    title: `Собери ${target} золотых колосьев`,
    target,
    progress: 0,
    reward
  };
}

export function generateUrgentOrder(streak = 0, upgrades = {}, equippedToolId = 'rusty_scythe', opts = {}) {
  const tool = getToolById(equippedToolId);
  const breadPrice = getBreadSellPrice(upgrades);
  const scale = 1 + tool.tier * 0.9 + Math.min(2.5, streak * 0.28);
  const streakMult = 1 + Math.min(0.4, streak * 0.1);

  const pool = ['sell_bread', 'harvest_wheat', 'gallery_prize'];
  if (opts?.hasApiary) pool.push('honey_harvest');
  const chosen = opts?.forceType && pool.includes(opts.forceType)
    ? opts.forceType
    : pool[Math.floor(Math.random() * pool.length)];

  if (chosen === 'gallery_prize') {
    const durationSec = 240; // 4 минуты
    const reward = Math.round((240 + tool.tier * 95) * streakMult);
    return {
      id: `urgent_${Date.now()}`,
      type: 'gallery_prize',
      title: 'Срочно: выиграй приз в Ярмарочном тире',
      target: 1,
      progress: 0,
      reward,
      timeLeft: durationSec,
      durationSec
    };
  }

  if (chosen === 'honey_harvest') {
    const hiveCount = Math.max(1, Math.floor(Number(opts?.hiveCount) || 1));
    const target = Math.min(2, hiveCount);
    const durationSec = 360; // 6 минут
    const reward = Math.round((target * 220 + tool.tier * 75) * streakMult);
    return {
      id: `urgent_${Date.now()}`,
      type: 'honey_harvest',
      title: target === 1 ? 'Срочно: собери 1 банку мёда на пасеке' : `Срочно: собери ${target} банки мёда на пасеке`,
      target,
      progress: 0,
      reward,
      timeLeft: durationSec,
      durationSec
    };
  }

  if (chosen === 'sell_bread') {
    const target = Math.max(55, Math.round(60 * scale));
    const durationSec = Math.min(540, 390 + tool.tier * 25); // 6.5–9 минут
    const reward = Math.round((target * breadPrice * 0.34 + 120) * streakMult);
    return {
      id: `urgent_${Date.now()}`,
      type: 'sell_bread',
      title: `Срочно: продай ${target} выпечки`,
      target,
      progress: 0,
      reward,
      timeLeft: durationSec,
      durationSec
    };
  }
  const target = Math.max(360, Math.round(380 * scale));
  const durationSec = Math.min(540, 360 + tool.tier * 25); // 6–9 минут
  const reward = Math.round(((target / WHEAT_PER_LOAF) * breadPrice * 0.32 + 115) * streakMult);
  return {
    id: `urgent_${Date.now()}`,
    type: 'harvest_wheat',
    title: `Срочно: скоси ${target} пшеницы`,
    target,
    progress: 0,
    reward,
    timeLeft: durationSec,
    durationSec
  };
}


// === v2.7.8: Горизонтальный мидгейм (навесное оборудование + стройконтракты) и эндгейм (Амбар) ===

export const TRACTOR_ATTACHMENTS = [
  {
    id: 'none',
    name: 'Без навески (стандарт)',
    shortName: 'Стандарт',
    description: 'Классическая жатка трактора без заднего модуля.',
    price: 0,
    requiresTool: 'mini_tractor'
  },
  {
    id: 'cultivator',
    name: 'Культиватор-борона',
    shortName: 'Культиватор',
    description: 'Рыхлит скошенную почву за трактором: пшеница быстрее отрастает, а шанс золотых колосьев ×2.5!',
    price: 2200,
    requiresTool: 'mini_tractor',
    goldenBoostMult: 2.5
  },
  {
    id: 'baler',
    name: 'Пресс-подборщик',
    shortName: 'Пресс',
    description: 'Прессует плотные тюки (+20% зерна в тюке) и автоматически укладывает их в прицеп (если он куплен).',
    price: 3400,
    requiresTool: 'mini_tractor',
    baleDensityMult: 1.2
  }
];

export const BARN_STAGES = [
  {
    stage: 1,
    name: 'Этап 1: Цоколь и каркас',
    description: 'Каменный фундамент, ломаные дубовые стропила и строительные леса на севере двора.',
    costCoins: 1500,
    costMaterials: { timber: 3, bricks: 2, blueprints: 1 },
    minSeason: 1
  },
  {
    stage: 2,
    name: 'Этап 2: Стены, крыша и ворота',
    description: 'Красный дощатый амбар, черепичная крыша, вывеска «АМБАР», куполок с петушком и кованые фонари.',
    costCoins: 3500,
    costMaterials: { timber: 5, bricks: 4, blueprints: 2 },
    minSeason: 1
  },
  {
    stage: 3,
    name: 'Этап 3: Интерьер 1-го этажа',
    description: 'Открывает внутренние зоны амбара: гараж для техники, место под верстак, склад и уютный уголок.',
    costCoins: 5500,
    costMaterials: { timber: 6, bricks: 4, blueprints: 3 },
    minSeason: 1
  },
  {
    stage: 4,
    name: 'Этап 4: Сеновал и балкон (Сезон 2+)',
    description: 'Дубовая лестница на 2-й этаж, сеновал с бочками и смотровой балкон с навесом над всей фермой.',
    costCoins: 7500,
    costMaterials: { timber: 8, bricks: 5, blueprints: 4 },
    minSeason: 2
  }
];

export const BARN_MODULES = [
  {
    id: 'workbench',
    name: 'Верстак механика',
    description: 'Позволяет переключать навесные модули трактора и покраску прямо внутри амбара.',
    costCoins: 1800,
    costMaterials: { timber: 3, bricks: 1, blueprints: 1 },
    minBarnStage: 3
  },
  {
    id: 'storage_rack',
    name: 'Стеллаж склада',
    description: 'Бочки, мешки и банки мёда. Даёт +1 к максимальной переноске тюков в руках.',
    costCoins: 2200,
    costMaterials: { timber: 4, bricks: 2, blueprints: 1 },
    minBarnStage: 3
  },
  {
    id: 'cozy_corner',
    name: 'Уютный уголок фермера',
    description: 'Узорный ковёр, тёплая буржуйка с медным чайником и карта фермы. Ускоряет печь на +8%.',
    costCoins: 2600,
    costMaterials: { timber: 3, bricks: 3, blueprints: 2 },
    minBarnStage: 3
  },
  {
    id: 'drum_kit',
    name: 'Винтажная ударная установка',
    description: 'Акустическая ударная установка 70-х! Можно купить сразу в Магазине без постройки амбара, сесть за стул и играть вживую с клавиатуры или тач-пэдов.',
    costCoins: 1200,
    costMaterials: {},
    minBarnStage: 0,
    shopMusic: true,
    optional: true
  },
  {
    id: 'guitar_amp_set',
    name: 'Усилитель HARVEST 100 + Telecaster',
    description: 'Ламповый полустек HARVEST 100-G MK II с живым плеером минусовок без барабанов и коллекционный Telecaster на стойке. Покупается комплектом без амбара!',
    costCoins: 1600,
    costMaterials: {},
    minBarnStage: 0,
    shopMusic: true,
    optional: true
  }
];

export function getTractorAttachmentById(id) {
  return TRACTOR_ATTACHMENTS.find((a) => a.id === id) || TRACTOR_ATTACHMENTS[0];
}

export function getBarnStageDef(stage) {
  return BARN_STAGES.find((s) => s.stage === stage) || null;
}

export function getBarnModuleDef(moduleId) {
  return BARN_MODULES.find((m) => m.id === moduleId) || null;
}

/**
 * Генерирует строительный контракт, который выдаёт СТРОЙМАТЕРИАЛЫ (брёвна, кирпичи, чертежи),
 * а не раздувает инфляцию монет.
 */
export function generateConstructionContract(completedCount = 0, season = 1, ownedTools = ['rusty_scythe']) {
  const hasTractor = Array.isArray(ownedTools) && ownedTools.includes('mini_tractor');
  const tierScale = 1 + Math.min(1.6, completedCount * 0.16) + (hasTractor ? 0.55 : 0);
  const kind = completedCount % 3;
  const extraBlueprint = season >= 3 ? 1 : 0;

  if (kind === 0) {
    const target = Math.max(180, Math.round(220 * tierScale));
    return {
      id: `cc_${completedCount}`,
      type: 'harvest_wheat',
      title: `Стройконтракт: скоси ${target} пшеницы`,
      target,
      progress: 0,
      rewardMaterials: { timber: 3, bricks: 1, blueprints: 1 + extraBlueprint }
    };
  }
  if (kind === 1) {
    const target = Math.max(24, Math.round(28 * tierScale));
    return {
      id: `cc_${completedCount}`,
      type: 'sell_bread',
      title: `Стройконтракт: продай ${target} выпечки`,
      target,
      progress: 0,
      rewardMaterials: { timber: 2, bricks: 3, blueprints: 1 + extraBlueprint }
    };
  }
  const target = hasTractor ? Math.max(3, Math.round(3 + completedCount * 0.6)) : Math.max(10, Math.round(12 * tierScale));
  return hasTractor
    ? {
        id: `cc_${completedCount}`,
        type: 'deliver_bales',
        title: `Стройконтракт: доставь ${target} тюков в пекарню`,
        target,
        progress: 0,
        rewardMaterials: { timber: 2, bricks: 2, blueprints: 2 + extraBlueprint }
      }
    : {
        id: `cc_${completedCount}`,
        type: 'golden_wheat',
        title: `Стройконтракт: собери ${target} золотых колосьев`,
        target,
        progress: 0,
        rewardMaterials: { timber: 2, bricks: 2, blueprints: 2 + extraBlueprint }
      };
}


// =========================================================================
// v4.0.0: СТАРТОВАЯ ВЕТРЯНАЯ МЕЛЬНИЦА, ПАСЕКА НА ОПУШКЕ И ЖИВОЙ РЫНОК
// =========================================================================
export const WINDMILL_STAGES = [
  {
    stage: 1,
    name: 'Этап 1: Башня и строительные леса',
    description: 'Возводим каменную башню мельницы, стропила крыши и леса с подъёмным краном.',
    costCoins: 550,
    costMaterials: { timber: 2, bricks: 1, blueprints: 0 }
  },
  {
    stage: 2,
    name: 'Этап 2: Крыша и паруса мельницы',
    description: 'Запускаем Ветряную мельницу! Открывает все рецепты пекарни: Каравай, Рыбный и Медовый пироги.',
    costCoins: 1400,
    costMaterials: { timber: 3, bricks: 2, blueprints: 1 }
  }
];

export function getWindmillStageDef(stage) {
  return WINDMILL_STAGES.find((st) => st.stage === stage) || null;
}

export function isRecipeUnlockedByWindmill(recipeId, windmillStage = 0) {
  if (recipeId === 'country_loaf') return true;
  return (Number(windmillStage) || 0) >= 2;
}

export const APIARY_CONFIG = {
  BASE_FILL_SEC: 90,
  MAX_HIVES: 4,
  HIVE_PRICES: [900, 1800, 3200, 5200],
  FLOWER_BEDS_BONUS: 0.20,
  CLEARED_FIELD_MAX_BONUS: 0.20,
  NIGHT_RAIN_SPEED_MULT: 0.30
};

export function getApiaryHivePrice(currentHiveCount = 0) {
  const idx = Math.max(0, Math.floor(Number(currentHiveCount) || 0));
  if (idx >= APIARY_CONFIG.MAX_HIVES) return null;
  return APIARY_CONFIG.HIVE_PRICES[idx] ?? null;
}

export function getApiaryFillRateMultiplier({ hasFlowerBeds = false, clearedPercent = 0, isNightOrRain = false } = {}) {
  const flowerBonus = hasFlowerBeds ? APIARY_CONFIG.FLOWER_BEDS_BONUS : 0;
  const clearedRatio = Math.max(0, Math.min(1, (Number(clearedPercent) || 0) / 100));
  const fieldBonus = clearedRatio * APIARY_CONFIG.CLEARED_FIELD_MAX_BONUS;
  const envMult = isNightOrRain ? APIARY_CONFIG.NIGHT_RAIN_SPEED_MULT : 1.0;
  return (1 + flowerBonus + fieldBonus) * envMult;
}

// Живой рынок по рецептам: спам одним хлебом снижает спрос до 0.75 (-25%),
// а переключение на другие рецепты поднимает их спрос до 1.25 (+25%).
export const RECIPE_DEMAND_MIN = 0.75;
export const RECIPE_DEMAND_MAX = 1.25;
export const RECIPE_DEMAND_SELL_STEP = 0.035;
export const RECIPE_DEMAND_RECOVER_STEP = 0.025;

export function getRecipeDemandMultiplier(recipeDemand, recipeId = 'country_loaf') {
  const raw = recipeDemand && typeof recipeDemand[recipeId] === 'number' ? recipeDemand[recipeId] : 1.0;
  return Math.max(RECIPE_DEMAND_MIN, Math.min(RECIPE_DEMAND_MAX, raw));
}


export const SHOOTING_GALLERY_CONFIG = {
  roundDurationSec: 35,
  entryCostCoins: 40,
  shotCooldownSec: 0.24,
  tiers: [
    { id: 'gold', name: 'Золотой приз', minScore: 500, rewardCoins: 600, bonusMaterial: true },
    { id: 'silver', name: 'Серебряный приз', minScore: 320, rewardCoins: 280, bonusMaterial: false },
    { id: 'bronze', name: 'Бронзовый приз', minScore: 180, rewardCoins: 120, bonusMaterial: false }
  ],
  rifleUpgrades: [
    { level: 0, name: 'Стандартная пружина', cost: 0, cooldownSec: 0.24, scoreMult: 1.00, recoilMult: 1.00, desc: 'Базовое пробочное ружьё «ЯРМАРКА-72»' },
    { level: 1, name: 'Смазанный затвор', cost: 350, cooldownSec: 0.17, scoreMult: 1.06, recoilMult: 0.90, desc: 'Перезарядка 0.17с · +6% к очкам' },
    { level: 2, name: 'Латунный ствол', cost: 900, cooldownSec: 0.12, scoreMult: 1.14, recoilMult: 0.80, desc: 'Перезарядка 0.12с · +14% к очкам' },
    { level: 3, name: 'Золотая пружина PRO', cost: 1800, cooldownSec: 0.08, scoreMult: 1.22, recoilMult: 0.68, desc: 'Перезарядка 0.08с · +22% к очкам' }
  ]
};

export function getShootingGalleryRifleSpec(level = 0) {
  const arr = SHOOTING_GALLERY_CONFIG.rifleUpgrades;
  const idx = Math.max(0, Math.min(arr.length - 1, Math.floor(Number(level) || 0)));
  return arr[idx];
}

export function getShootingGalleryTier(score) {
  const s = Math.max(0, Math.floor(Number(score) || 0));
  for (const t of SHOOTING_GALLERY_CONFIG.tiers) {
    if (s >= t.minScore) return t;
  }
  return null;
}

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

function toDataUrl(relPath, transform = null) {
  let code = fs.readFileSync(path.join(rootDir, relPath), 'utf8');
  if (transform) code = transform(code);
  return 'data:text/javascript;base64,' + Buffer.from(code).toString('base64');
}

const balanceDataUrl = toDataUrl('js/config/balance.js');
const balance = await import(balanceDataUrl);
const graphics = await import(toDataUrl('js/config/graphics.js'));
const gameStateMod = await import(
  toDataUrl('js/state/GameState.js', (src) => src.replace('../config/balance.js', balanceDataUrl))
);

console.log('Running Golden Harvest 3D v4.0.0 unit tests...');

// 1. Линейка инструментов, жёсткий ребаланс экономики и медленная техника
assert.equal(balance.GAME_VERSION, '4.1.1');
assert.equal(balance.TOOLS.length, 6);
assert.equal(balance.TOOLS[0].id, 'rusty_scythe');
assert.equal(balance.TOOLS[3].id, 'brushcutter');
assert.equal(balance.TOOLS[4].id, 'mini_tractor');
assert.equal(balance.TOOLS[5].id, 'combine_harvester');
assert.equal(balance.TOOLS[1].price, 180);
assert.equal(balance.TOOLS[4].price, 6500);
assert.equal(balance.TOOLS[5].price, 18000);
assert.equal(balance.TOOLS[4].isVehicle, true);
assert.equal(balance.TOOLS[5].isVehicle, true);
assert.ok(balance.TOOLS[4].speedMult < 0.7, 'Трактор должен быть медленнее бега');
assert.ok(balance.TOOLS[5].speedMult < balance.TOOLS[4].speedMult, 'Комбайн должен быть тяжелее и медленнее трактора');
assert.equal(balance.getBreadSellPrice({ breadValue: 0 }), 5, 'Базовая цена хлеба в v1.6.0 = 5 монет');

// 2. Рюкзак, пекарня и динамическая продажа хлеба
const store = new gameStateMod.GameStateStore();
assert.equal(store.getCapacity(), 25);

const added = store.addWheat(100);
assert.equal(added, 25, 'Рюкзак должен ограничивать сбор своей вместимостью');
assert.equal(store.isBackpackFull(), true);

const deposited = store.depositWheatToBakery();
assert.equal(deposited, 25);
assert.equal(store.state.wheatInBackpack, 0);
assert.equal(store.state.bakeryHopperWheat, 25);

const tick1 = store.stepBakery(2.0);
assert.equal(tick1.loavesBaked, 1);
assert.equal(store.state.bakeryReadyLoaves, 1);
assert.equal(store.state.bakeryHopperWheat, 20);

store.stepBakery(12.0);
assert.equal(store.state.bakeryReadyLoaves, 5);
assert.equal(store.state.bakeryHopperWheat, 0);

const unitPriceNow = store.getCurrentBreadPrice();
const sold1 = store.sellReadyBread();
assert.equal(sold1.loaves, 5);
assert.equal(sold1.coins, 5 * unitPriceNow);
const sold2 = store.sellReadyBread();
assert.equal(sold2.coins, 0, 'Повторная продажа без хлеба не должна давать монеты');

// 3. Динамический рынок хлеба
assert.ok(balance.MARKET_STATES.length >= 4);
const mChange = store.stepMarket(120);
assert.equal(mChange.changed, true, 'Рыночная цена должна обновляться по таймеру');
assert.ok(store.getCurrentBreadPrice() >= 1);

// 4. Физические тюки трактора (45) и комбайна (85) + апгрейд «Силач / Тачка» (2 -> 6 шт.)
assert.equal(balance.BASE_MAX_CARRIED_BALES, 2);
assert.equal(balance.MAX_CARRIED_BALES, 6);
assert.equal(store.getMaxBales(), 2);

assert.equal(store.pickupBale(balance.WHEAT_PER_TRACTOR_BALE).ok, true);
assert.equal(store.pickupBale(balance.WHEAT_PER_COMBINE_BALE).ok, true);
const overLimit = store.pickupBale(45);
assert.equal(overLimit.ok, false, 'Без прокачки нельзя нести больше 2 тюков');
assert.equal(store.state.carriedBales, 2);

const hopperBeforeBales = store.state.bakeryHopperWheat;
const baleDep = store.depositBalesToBakery();
assert.equal(baleDep.bales, 2);
assert.equal(baleDep.wheatAdded, 45 + 85, 'Сдача тюков должна учитывать разный вес тюков трактора и комбайна');
assert.equal(store.state.carriedBales, 0);
assert.equal(store.state.bakeryHopperWheat, hopperBeforeBales + 130);
assert.equal(store.state.stats.balesDelivered, 2);

// Прокачка переноски тюков до максимума (6 шт.)
store.state.coins = 50000;
for (let i = 0; i < 4; i++) {
  assert.equal(store.buyUpgrade('baleCarry').ok, true);
}
assert.equal(store.getMaxBales(), 6);
for (let i = 0; i < 6; i++) {
  assert.equal(store.pickupBale(45).ok, true);
}
assert.equal(store.pickupBale(45).ok, false);
store.depositBalesToBakery();

// 5. Парковка техники в любом месте поля + лучший ручной инструмент при выходе
store.setParkedVehicleTransform('mini_tractor', { x: 24.5, z: -31.2, yaw: 1.4 });
assert.deepEqual(store.getParkedVehicleTransform('mini_tractor'), { x: 24.5, z: -31.2, yaw: 1.4 });

// 6. Редкие сундуки и Доска достижений
const coinsBeforeTreasure = store.state.coins;
const trCoins = store.collectFieldTreasure(24);
assert.equal(trCoins, 24);
assert.equal(store.state.coins, coinsBeforeTreasure + 24);
store.collectFieldTreasure(18);
store.collectFieldTreasure(22);
const unlockedAchs = store.checkAchievements(10, 20);
assert.ok(unlockedAchs.length >= 3);
assert.ok(store.state.unlockedAchievements.includes('treasure_hunter'));
assert.ok(store.state.unlockedAchievements.includes('combo_master'));
assert.ok(store.state.unlockedAchievements.includes('field_ten'));

// 7. Престиж «Новый сезон» (>= 98% зачистки -> награда и +15% к урожаю)
const earlySeason = store.completeSeason(75.0);
assert.equal(earlySeason.ok, false, 'Нельзя завершить сезон раньше 98% поля');
const ySeason1 = balance.getHarvestYieldMultiplier(store.state.upgrades, 'rusty_scythe', store.state.season);
const seasonDone = store.completeSeason(98.5);
assert.equal(seasonDone.ok, true);
assert.equal(seasonDone.newSeason, 2);
assert.equal(seasonDone.reward, 1200);
const ySeason2 = balance.getHarvestYieldMultiplier(store.state.upgrades, 'rusty_scythe', store.state.season);
assert.ok(ySeason2 > ySeason1 * 1.04, 'Новый сезон должен давать мягкий неинфляционный бонус +5% к урожаю');

// 8. Последовательная покупка всех тиров и проверка getBestHandToolId
store.state.coins = 50000;
const lockedRes = store.buyOrEquipTool('combine_harvester');
assert.equal(lockedRes.ok, false);
assert.equal(lockedRes.reason, 'locked_previous_tier');

for (const t of balance.TOOLS.slice(1)) {
  const buyRes = store.buyOrEquipTool(t.id);
  assert.equal(buyRes.ok, true, `Должен покупаться ${t.id}`);
  assert.equal(store.state.equippedToolId, t.id);
}
assert.equal(store.getBestHandToolId(), 'brushcutter', 'При выходе из техники должен выбираться лучший ручной инструмент');

// 9. Сохранение и миграция v1.6.0 (сезон, припаркованная техника, веса тюков)
store.setFieldSnapshot('AQIDBA==', 11000);
const exported = store.exportJSON();
const store2 = new gameStateMod.GameStateStore();
const impRes = store2.importJSON(exported);
assert.equal(impRes.ok, true);
assert.equal(store2.state.season, 2);
assert.deepEqual(store2.getParkedVehicleTransform('mini_tractor'), { x: 24.5, z: -31.2, yaw: 1.4 });
assert.equal(store2.state.fieldBitmask, 'AQIDBA==');

const futureSave = gameStateMod.migrateSaveData({ version: 999, coins: 500 });
assert.equal(futureSave.ok, false);
assert.equal(futureSave.reason, 'newer_schema');

// 10. Конфигурация графики v1.6.0 (parallaxPbr + отсутствие мини-карты)
const mobileDef = graphics.createDefaultSettings(true);
assert.equal(mobileDef.preset, 'medium');
assert.equal(mobileDef.parallaxPbr, false);
assert.equal('showMinimap' in mobileDef, false, 'Мини-карта должна быть удалена');

const lowApplied = graphics.applyPresetToSettings(mobileDef, 'low');
assert.equal(lowApplied.parallaxPbr, false);

const ultraApplied = graphics.applyPresetToSettings(mobileDef, 'ultra');
assert.equal(ultraApplied.parallaxPbr, true);
assert.equal(ultraApplied.bloom, true);


// 11. Прицеп-телега для тюков и тонкие настройки мобильного управления v1.6.0
assert.equal(balance.getTrailerBaleCapacity({ baleTrailer: 0 }), 0);
assert.equal(balance.getTrailerBaleCapacity({ baleTrailer: 1 }), 8);
assert.equal(balance.getTrailerBaleCapacity({ baleTrailer: 2 }), 12);

const trailerStore = new gameStateMod.GameStateStore(gameStateMod.createInitialGameState());
trailerStore.state.upgrades.baleTrailer = 1;
trailerStore.state.upgrades.baleCarry = 2; // до 4 тюков в руках
trailerStore.pickupBale(45);
trailerStore.pickupBale(85);
const loadRes = trailerStore.loadCarriedBalesToTrailer('mini_tractor');
assert.equal(loadRes.ok, true, 'Тюки должны грузиться в прицеп');
assert.equal(loadRes.moved, 2);
assert.equal(trailerStore.state.carriedBales, 0);
assert.equal(trailerStore.getTrailerBales('mini_tractor').length, 2);
const unloadRes = trailerStore.unloadTrailerToBakery('mini_tractor');
assert.equal(unloadRes.bales, 2);
assert.equal(unloadRes.wheatAdded, 130);
assert.equal(trailerStore.state.bakeryHopperWheat, 130);

const mobCfg = graphics.sanitizeSettings({
  timeOfDay: 'evening',
  joystickSize: 1.25,
  joystickOpacity: 0.6,
  swapMobileHands: true
});
assert.equal(mobCfg.timeOfDay, 'evening');
assert.equal(mobCfg.joystickSize, 1.25);
assert.equal(mobCfg.joystickOpacity, 0.6);
assert.equal(mobCfg.swapMobileHands, true);

// 12. Кооператив v2.3.0 на Supabase Realtime (хост-авторитетная схема)
const coopMod = await import(toDataUrl('js/net/SupabaseCoopClient.js'));

const wsUrl = coopMod.buildSupabaseRealtimeWsUrl('https://demo123.supabase.co/', 'anon_key_test');
assert.equal(wsUrl, 'wss://demo123.supabase.co/realtime/v1/websocket?apikey=anon_key_test&vsn=1.0.0');
assert.equal(coopMod.buildSupabaseRealtimeWsUrl('', 'key'), null);

// Симулируем двух игроков (Хост и Гость) поверх in-memory шины
const hostCutLog = [];
const guestCutLog = [];
let hostBakeryLoaves = 4;
let guestCoinsGranted = 0;

const hostBus = [];
const guestBus = [];

const hostSession = new coopMod.CoopSession({
  playerId: 'host_1',
  playerName: 'Хост',
  isHost: true,
  roomCode: 'FARM',
  sendFn: (msg) => guestBus.push(msg),
  handlers: {
    onRemoteFieldCut: (indices) => {
      hostCutLog.push(...indices);
      return indices;
    },
    onRemoteBakerySellRequest: () => {
      const loaves = hostBakeryLoaves;
      hostBakeryLoaves = 0;
      return { loaves, coins: loaves * 5, priceEach: 5 };
    }
  }
});

const guestSession = new coopMod.CoopSession({
  playerId: 'guest_2',
  playerName: 'Друг',
  isHost: false,
  roomCode: 'FARM',
  sendFn: (msg) => hostBus.push(msg),
  handlers: {
    onRemoteFieldCut: (indices) => guestCutLog.push(...indices),
    onSellGrant: (msg) => { guestCoinsGranted += msg.coins; }
  }
});

const pumpBus = () => {
  while (hostBus.length || guestBus.length) {
    while (hostBus.length) hostSession.handleMessage(hostBus.shift());
    while (guestBus.length) guestSession.handleMessage(guestBus.shift());
  }
};

hostSession.markConnected();
guestSession.markConnected();
pumpBus();

// Гость косит пшеницу -> хост подтверждает срез
guestSession.sendFieldCut([10, 11, 12]);
pumpBus();
assert.deepEqual(hostCutLog, [10, 11, 12], 'Хост должен принять срез гостя');

// Хост косит -> гость получает field_cut
hostSession.sendFieldCut([20, 21]);
pumpBus();
assert.deepEqual(guestCutLog, [20, 21], 'Гость должен получить срез хоста');

// Блокировка техники и авто-освобождение при выходе (bye)
guestSession.requestVehicleLock('mini_tractor', true, { x: 5, z: 6, yaw: 1 });
pumpBus();
assert.equal(hostSession.getVehicleOwner('mini_tractor'), 'guest_2');
assert.equal(guestSession.getVehicleOwner('mini_tractor'), 'guest_2');
assert.equal(hostSession.isVehicleLockedByOther('mini_tractor'), true);

// Продажа общего хлеба гостем -> личные монеты гостю через sell_grant
guestSession.requestBakerySell();
pumpBus();
assert.equal(hostBakeryLoaves, 0, 'Хлеб в общей пекарне должен продаться');
assert.equal(guestCoinsGranted, 20, 'Монеты за продажу должны прийти лично гостю');

// Выход гостя освобождает технику
guestSession.sendBye();
pumpBus();
assert.equal(hostSession.getVehicleOwner('mini_tractor'), null, 'При bye техника должна освобождаться');

// 13. Изоляция сохранения гостя в кооперативе v2.3.0
const guestSoloStore = new gameStateMod.GameStateStore(gameStateMod.createInitialGameState());
guestSoloStore.state.coins = 100;
guestSoloStore.state.upgrades.backpack = 1;
const backup = guestSoloStore.captureSoloFarmBackup();

// Симулируем вход к прокачанному хосту (у хоста есть трактор, прицеп и пекарня 3 ур.)
guestSoloStore.state.ownedTools.push('mini_tractor');
guestSoloStore.state.equippedToolId = 'mini_tractor';
guestSoloStore.state.upgrades.baleTrailer = 2;
guestSoloStore.state.upgrades.bakeSpeed = 3;
guestSoloStore.state.bakeryHopperWheat = 250;
// Гость заработал 400 личных монет и купил себе стальную косу
guestSoloStore.state.coins += 400;
guestSoloStore.state.ownedTools.push('steel_scythe');

const isolated = guestSoloStore.buildIsolatedSoloSave(backup);
assert.equal(isolated.coins, 500, 'Личные монеты гостя должны сохраниться');
assert.equal(isolated.ownedTools.includes('steel_scythe'), true, 'Личная коса гостя должна сохраниться');
assert.equal(isolated.ownedTools.includes('mini_tractor'), false, 'Трактор хоста не должен утечь в одиночку гостя');
assert.equal(isolated.upgrades.baleTrailer, 0, 'Прицеп хоста не должен утечь в одиночку гостя');
assert.equal(isolated.upgrades.bakeSpeed, 0, 'Апгрейд пекарни хоста не должен утечь в одиночку гостя');
assert.equal(isolated.bakeryHopperWheat, 0, 'Бункер пекарни хоста не должен утечь в одиночку гостя');
assert.equal(isolated.equippedToolId, 'steel_scythe', 'При выходе из чужой техники гость переключается на лучшую личную косу');

// 14. Тесты v2.3.0: баланс золотой пшеницы ×2, 3 рецепта выпечки, 8 артефактов, кастомизация и крупные заказы
assert.equal(balance.GOLDEN_WHEAT_MULTIPLIER, 2, 'Золотой колос должен давать ×2, а не ×3');
assert.equal(balance.BAKERY_RECIPES.length, 4, 'В пекарне должно быть 4 сорта выпечки (включая Рыбный пирог)');
assert.equal(balance.ARTIFACTS.length, 8, 'В коллекции должно быть 8 редких артефактов');

const v22Store = new gameStateMod.GameStateStore(gameStateMod.createInitialGameState());
v22Store.state.coins = 50000;

// Проверка умеренной цены новых сортов выпечки (не миллионерство)
const loafPrice = balance.getRecipeSellPrice(v22Store.state.upgrades, 'country_loaf', 1.0, []);
const karavayPrice = balance.getRecipeSellPrice(v22Store.state.upgrades, 'sweet_karavay', 1.0, []);
const piePrice = balance.getRecipeSellPrice(v22Store.state.upgrades, 'honey_pie', 1.0, []);
assert.ok(karavayPrice > loafPrice && karavayPrice / 14 < (loafPrice / 5) * 1.45, 'Каравай должен быть выгоднее хлеба, но сбалансирован по цене за единицу пшеницы');
assert.ok(piePrice > karavayPrice && piePrice / 30 < (loafPrice / 5) * 1.55, 'Медовый пирог должен быть сбалансирован без слома экономики');

// Покупка и выпечка каравая
v22Store.state.windmillStage = 2;
const recBuy = v22Store.buyOrSelectRecipe('sweet_karavay');
assert.equal(recBuy.ok, true);
assert.equal(v22Store.state.activeRecipeId, 'sweet_karavay');
v22Store.state.bakeryHopperWheat = 28;
const bakedKaravay = v22Store.stepBakery(12);
assert.ok(bakedKaravay.loavesBaked >= 1, 'Пекарня должна выпекать активный сорт выпечки');

// Артефакты и пассивные бонусы
const a1 = v22Store.unlockRandomArtifact();
assert.ok(a1 && v22Store.state.foundArtifacts.length === 1);
for (let i = 0; i < 10; i++) v22Store.unlockRandomArtifact();
assert.equal(v22Store.state.foundArtifacts.length, 8, 'Нельзя собрать больше 8 уникальных артефактов');
assert.ok(balance.getArtifactBonus(v22Store.state.foundArtifacts, 'yield') > 0);
assert.ok(balance.getArtifactBonus(v22Store.state.foundArtifacts, 'speed') > 0);
assert.ok(balance.getArtifactBonus(v22Store.state.foundArtifacts, 'breadValue') > 0);

// Кастомизация техники, образа и декора хаба
assert.equal(v22Store.buyOrEquipVehiclePaint('emerald_farm').ok, true);
assert.equal(v22Store.state.cosmetics.vehiclePaint, 'emerald_farm');
assert.equal(v22Store.buyOrEquipFarmerOutfit('forest_ranger').ok, true);
assert.equal(v22Store.state.cosmetics.farmerOutfit, 'forest_ranger');
assert.equal(v22Store.buyHubDecor('fair_flags').ok, true);
assert.ok(v22Store.state.cosmetics.ownedDecor.includes('fair_flags'));

// Крупные обычные заказы и срочные заказы ярмарки
const bigOrder = balance.generateBakeryOrder(0, 1);
assert.ok(bigOrder.target >= 40, `Обычный заказ должен быть крупным (получено ${bigOrder.target})`);
const urgOrder = balance.generateUrgentOrder(0, 1);
assert.ok(urgOrder.durationSec >= 360, 'Срочный заказ должен быть рассчитан минимум на 6 минут');
v22Store.state.urgentOrder = { ...urgOrder, progress: urgOrder.target - 1 };
const urgComplete = v22Store.recordOrderProgress(urgOrder.type, 2);
assert.equal(urgComplete.urgentCompleted, true, 'Срочный заказ должен завершаться при достижении цели');
assert.equal(v22Store.state.orderStreak, 1, 'Серия срочных заказов должна расти');

// 15. Тесты v2.3.0: уникальные перки всех 6 инструментов, настройки комфорта и авто-цикл дня/ночи
assert.equal(balance.TOOLS.every((t) => Boolean(t.perkId && t.perkName && t.perkDesc)), true, 'У каждого из 6 инструментов должна быть уникальная особенность');
const defGfx = graphics.createDefaultSettings(false);
assert.equal(defGfx.timeOfDay, 'auto', 'По умолчанию включён динамический цикл дня и ночи');
assert.equal(defGfx.uiScale, 1.0);
assert.equal(defGfx.cameraShake, true);
assert.equal(defGfx.haptics, true);
const sanGfx = graphics.sanitizeSettings({ timeOfDay: 'auto', uiScale: 2.5, cameraShake: false, haptics: false }, false);
assert.equal(sanGfx.uiScale, 1.15, 'uiScale должен ограничиваться диапазоном 0.85..1.15');
assert.equal(sanGfx.cameraShake, false);
assert.equal(sanGfx.haptics, false);
assert.equal(v22Store.state.stats.bestOrderStreak, 1, 'Лучшая серия срочных заказов должна сохраняться в дневнике');

// 16. Тесты v2.4.0: SoundManager, манифест 46 живых звуков и настройки аудио
const { SoundManager, SOUND_MANIFEST } = await import(toDataUrl('js/systems/SoundManager.js'));

const audioKeys = Object.keys(SOUND_MANIFEST);
assert.equal(audioKeys.length, 46, 'В манифесте должно быть ровно 46 живых звуковых эффектов');
for (const key of audioKeys) {
  const filePath = new URL(`../assets/audio/${SOUND_MANIFEST[key].file}`, import.meta.url);
  assert.ok(fs.existsSync(filePath), `Отсутствует аудиофайл: ${SOUND_MANIFEST[key].file}`);
  assert.ok(fs.statSync(filePath).size > 1000, `Повреждённый/пустой аудиофайл: ${SOUND_MANIFEST[key].file}`);
}

const sm = new SoundManager({ sfxVolume: 0.7, musicVolume: 0.3, audioMuted: false });
assert.equal(sm.sfxVolume, 0.7);
assert.equal(sm.musicVolume, 0.3);
assert.equal(sm.muted, false);
sm.applySettings({ sfxVolume: 0.4, musicVolume: 0.2, audioMuted: true });
assert.equal(sm.muted, true);
assert.equal(sm.sfxVolume, 0.4);
sm.play('harvest_snip');
sm.playFootstep('grass', false);
sm.playFootstep('dirt', true);
sm.playMowHit({ toolId: 'rusty_scythe', cutCount: 4, goldenCount: 1 });

const sanAudio = graphics.sanitizeSettings({ sfxVolume: 3.5, musicVolume: -1, audioMuted: true }, false);
assert.equal(sanAudio.sfxVolume, 1, 'sfxVolume должен ограничиваться 0..1');
assert.equal(sanAudio.musicVolume, 0, 'musicVolume должен ограничиваться 0..1');
assert.equal(sanAudio.audioMuted, true);

// 17. Тесты v2.6.2: 3 фоновых трека и 3 островка-ориентира в поле
for (const bgm of ['bgm_1.mp3', 'bgm_2.mp3', 'bgm_3.mp3']) {
  const bgmPath = new URL(`../assets/audio/music/${bgm}`, import.meta.url);
  assert.ok(fs.existsSync(bgmPath), `Отсутствует фоновый трек: ${bgm}`);
  assert.ok(fs.statSync(bgmPath).size > 500000, `Слишком маленький фоновый трек: ${bgm}`);
}
sm.setMusicTracks(['./assets/audio/music/bgm_1.mp3', './assets/audio/music/bgm_2.mp3', './assets/audio/music/bgm_3.mp3']);
assert.equal(sm._musicTracks.length, 3, 'Плейлист должен содержать 3 трека');

const fwSrc = fs.readFileSync(path.join(rootDir, 'js/world/FarmWorld.js'), 'utf8');
assert.ok(fwSrc.includes('export const FIELD_ISLANDS'), 'FIELD_ISLANDS должны экспортироваться из FarmWorld.js');
assert.ok(fwSrc.includes('_buildNightSky()') && fwSrc.includes('_buildFieldIslands()'), 'Ночное небо и островки поля должны строиться в FarmWorld');
assert.ok(!fwSrc.includes('hotAirBalloon') && !fwSrc.includes('airBalloon'), 'Воздушных шаров быть не должно');


// 18. Тесты v2.7.0: Горизонтальный мидгейм (навесное + стройконтракты), проходимый Амбар (4 этапа + 3 модуля),
// неинфляционный престиж и изоляция амбара в кооперативе
assert.equal(balance.CURRENT_SCHEMA_VERSION, 3, 'Версия схемы сохранения должна быть 3');
assert.equal(balance.getSeasonYieldMultiplier(1), 1.0);
assert.equal(balance.getSeasonYieldMultiplier(2), 1.05);
assert.equal(balance.getSeasonYieldMultiplier(10), 1.20, 'Престиж не должен уходить в инфляцию (потолок +20%)');

// Миграция старого сохранения v2 -> v3 без потерь
const migRes = gameStateMod.migrateSaveData({
  version: 2,
  coins: 5000,
  season: 1,
  ownedTools: ['rusty_scythe', 'steel_scythe', 'golden_scythe', 'brushcutter', 'mini_tractor'],
  equippedToolId: 'mini_tractor'
});
assert.equal(migRes.ok, true, 'Миграция v2 -> v3 должна проходить успешно');
assert.equal(migRes.state.version, 3);
assert.equal(migRes.state.barn.stage, 0);
assert.deepEqual(migRes.state.barn.modules, []);
assert.equal(migRes.state.activeAttachmentId, 'none');
assert.ok(migRes.state.constructionContract && migRes.state.constructionContract.target > 0);

const s27 = new gameStateMod.GameStateStore(migRes.state);

// Навесное оборудование на трактор
const cultBuy = s27.buyOrEquipAttachment('cultivator');
assert.equal(cultBuy.ok, true, 'Покупка культиватора при наличии трактора должна работать');
assert.equal(s27.state.activeAttachmentId, 'cultivator');
assert.equal(s27.state.coins, 5000 - 2200);

// Стройконтракт выдаёт материалы, а не раздувает монеты
const coinsBeforeCC = s27.state.coins;
const ccTarget = s27.state.constructionContract.target;
const ccType = s27.state.constructionContract.type;
const ccRes = s27.recordOrderProgress(ccType, ccTarget);
assert.equal(ccRes.contractCompleted, true, 'Стройконтракт должен завершаться и выдавать материалы');
assert.ok(s27.state.materials.timber > 0 && s27.state.materials.blueprints > 0);
assert.equal(s27.state.coins >= coinsBeforeCC, true);

// Строительство Амбара: Этапы 1..3 в Сезоне 1, Этап 4 заблокирован до Сезона 2
s27.state.coins = 50000;
s27.state.materials = { timber: 50, bricks: 50, blueprints: 50 };
assert.equal(s27.buildNextBarnStage().stage, 1);
assert.equal(s27.buildNextBarnStage().stage, 2);
assert.equal(s27.buildNextBarnStage().stage, 3);
const s4Blocked = s27.buildNextBarnStage();
assert.equal(s4Blocked.ok, false, 'Этап 4 должен требовать Сезон 2');
assert.equal(s4Blocked.reason, 'requires_season');

// Модули 1-го этажа Амбара
const maxBalesBefore = s27.getMaxBales();
assert.equal(s27.buildBarnModule('workbench').ok, true);
assert.equal(s27.buildBarnModule('storage_rack').ok, true);
assert.equal(s27.buildBarnModule('cozy_corner').ok, true);
assert.equal(s27.getMaxBales(), maxBalesBefore + 1, 'Стеллаж склада должен давать +1 к переноске тюков');
assert.equal(s27.buildBarnModule('workbench').ok, false, 'Повторная покупка модуля должна отклоняться');

// Переход в Сезон 2 («Новый сезон»): Амбар и мебель сохраняются навсегда, открывается Этап 4!
const prest = s27.completeSeason(99.5);
assert.equal(prest.ok, true);
assert.equal(s27.state.season, 2);
assert.equal(s27.state.barn.stage, 3, 'Амбар должен сохраняться после Нового сезона');
assert.equal(s27.state.barn.modules.length, 3, 'Мебель амбара должна сохраняться после Нового сезона');
const s4Ok = s27.buildNextBarnStage();
assert.equal(s4Ok.ok, true, 'Этап 4 (2-й этаж и балкон) должен открыться в Сезоне 2');
assert.equal(s4Ok.stage, 4);

// Изоляция соло-амбара при визите в кооператив
const soloBak = s27.captureSoloFarmBackup();
s27.state.barn = { stage: 1, modules: [] };
s27.restoreSoloFarmBackup(soloBak);
assert.equal(s27.state.barn.stage, 4, 'Соло-амбар должен полностью восстанавливаться после выхода из коопа');
assert.equal(s27.state.barn.modules.length, 3);

// Проверка наличия новых моделей и текстур в исходниках
assert.ok(fs.existsSync(path.join(rootDir, 'js/world/NewModels270.js')), 'NewModels270.js должен существовать');
assert.ok(fwSrc.includes('buildBarn') && fwSrc.includes('getFloorHeightAt'), 'FarmWorld должен интегрировать проходимый Амбар и 2-й этаж');


// 19. Runtime smoke-test v2.7.8: реальное выполнение всех 3D-генераторов NewModels270.js + аудит вызовов в main.js
const mainSrc = fs.readFileSync(path.join(rootDir, 'js/main.js'), 'utf8');
assert.ok(!mainSrc.includes('getForwardVector('), 'В main.js не должно быть несуществующего getForwardVector');
assert.ok(!mainSrc.includes('res.decor.name'), 'В main.js buyHubDecor возвращает res.item, а не res.decor');
assert.ok(!mainSrc.includes('spawnDustBurst'), 'В main.js должен вызываться spawnDustPuff, а не spawnDustBurst');
assert.ok(mainSrc.includes("screenState === 'barn'"), 'Escape должен закрывать окно Амбара');

// Безусловный реальный 3D-запуск всех подсистем движка на локальном Three.js (никогда не пропускается!)
{
  const makeMockCtx = () => {
    const grad = { addColorStop() {} };
    const noop = () => {};
    return new Proxy({
      canvas: { width: 256, height: 256 },
      fillStyle: '#000', strokeStyle: '#000', lineWidth: 1, lineCap: 'butt', lineJoin: 'miter',
      globalAlpha: 1, globalCompositeOperation: 'source-over', font: '16px sans-serif',
      textAlign: 'left', textBaseline: 'alphabetic', shadowColor: 'transparent', shadowBlur: 0,
      createLinearGradient: () => grad,
      createRadialGradient: () => grad,
      createPattern: () => ({}),
      measureText: (txt) => ({ width: String(txt || '').length * 10 }),
      getImageData: (x, y, w, h) => ({ data: new Uint8ClampedArray(Math.max(1, w * h * 4)), width: w, height: h }),
      putImageData: noop,
      createImageData: (w, h) => ({ data: new Uint8ClampedArray(Math.max(1, w * h * 4)), width: w, height: h })
    }, { get(target, prop) { return prop in target ? target[prop] : noop; } });
  };
  const makeMockCanvas = (w = 256, h = 256) => ({
    width: w, height: h, style: {},
    getContext: () => makeMockCtx(),
    addEventListener() {}, removeEventListener() {},
    getBoundingClientRect: () => ({ left: 0, top: 0, width: w, height: h })
  });
  globalThis.document = {
    createElement(tag) {
      return tag === 'canvas' ? makeMockCanvas() : { style: {}, classList: { add() {}, remove() {}, toggle() {} }, addEventListener() {}, appendChild() {}, querySelector: () => null, querySelectorAll: () => [] };
    },
    getElementById: () => null, querySelector: () => null, querySelectorAll: () => [],
    body: { appendChild() {}, classList: { add() {}, remove() {}, toggle() {} } }, documentElement: { style: {} }
  };
  globalThis.window = {
    innerWidth: 1280, innerHeight: 720, devicePixelRatio: 1,
    addEventListener() {}, removeEventListener() {},
    matchMedia: () => ({ matches: false, addEventListener() {} })
  };

  const tmpRoot = '/tmp/gh3d_real3d_boot';

  fs.rmSync(tmpRoot, { recursive: true, force: true });
  fs.mkdirSync(tmpRoot, { recursive: true });
  fs.copyFileSync(path.join(rootDir, 'vendor/three/three.core.js'), path.join(tmpRoot, 'three.core.mjs'));
  fs.writeFileSync(
    path.join(tmpRoot, 'three.module.mjs'),
    fs.readFileSync(path.join(rootDir, 'vendor/three/three.module.js'), 'utf8').replaceAll('./three.core.js', './three.core.mjs')
  );
  const copyJsAsMjs = (srcDir, dstDir) => {
    fs.mkdirSync(dstDir, { recursive: true });
    for (const ent of fs.readdirSync(srcDir, { withFileTypes: true })) {
      const sp = path.join(srcDir, ent.name);
      if (ent.isDirectory()) {
        copyJsAsMjs(sp, path.join(dstDir, ent.name));
      } else if (ent.name.endsWith('.js')) {
        const dp = path.join(dstDir, ent.name.replace(/\.js$/, '.mjs'));
        let code = fs.readFileSync(sp, 'utf8');
        code = code.replace(/(from\s+)(['"])three\2/g, `$1'file://${tmpRoot}/three.module.mjs'`);
        code = code.replace(/(from\s+)(['"])(\.\.?\/[^'"]+)\.js\2/g, `$1$2$3.mjs$2`);
        fs.writeFileSync(dp, code);
      }
    }
  };
  copyJsAsMjs(path.join(rootDir, 'js'), path.join(tmpRoot, 'js'));

  const THREE = await import(`file://${tmpRoot}/three.module.mjs`);
  const { createCartoonTextureSet } = await import(`file://${tmpRoot}/js/render/CartoonTextures.mjs`);
  const { OutlineManager } = await import(`file://${tmpRoot}/js/render/OutlineHelper.mjs`);
  const { FarmWorld } = await import(`file://${tmpRoot}/js/world/FarmWorld.mjs`);
  const { WheatField } = await import(`file://${tmpRoot}/js/world/WheatField.mjs`);
  const { FirstPersonRig } = await import(`file://${tmpRoot}/js/systems/FirstPersonRig.mjs`);
  const { RemotePlayerManager } = await import(`file://${tmpRoot}/js/world/RemotePlayerManager.mjs`);
  const { ParticleSystem } = await import(`file://${tmpRoot}/js/world/ParticleSystem.mjs`);
  const modelsMod = await import(`file://${tmpRoot}/js/world/NewModels270.mjs`);

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x88c9f2, 0.004);
  const sunLight = new THREE.DirectionalLight(0xffffff, 2.0);
  const hemiLight = new THREE.HemisphereLight(0x9bd6ff, 0x6b8e4e, 0.9);
  scene.add(sunLight, hemiLight);
  const rendererCtx = { isNodeBackend: false, backendName: 'WebGL2 Legacy', maxAnisotropy: 4 };
  const textures = createCartoonTextureSet(4);
  const outlineMgr = new OutlineManager(rendererCtx, { enabled: true, thickness: 1.04 });

  const farmWorld = new FarmWorld(scene, rendererCtx, textures, outlineMgr);
  for (let stg = 0; stg <= 4; stg++) {
    farmWorld.setBarnState(stg, stg >= 2 ? ['workbench', 'storage_rack', 'cozy_corner'] : []);
  }
  for (const att of ['none', 'baler', 'cultivator']) farmWorld.setTractorAttachment(att);
  farmWorld.setVehiclePaint('gold');
  farmWorld.applyDayCycleHour(12.5, sunLight, hemiLight, scene.fog);
  farmWorld.applyTimeOfDay('evening', sunLight, hemiLight, scene.fog);
  farmWorld.update(0.016, 1.0, { x: 0, z: 0 }, 0.3);
  farmWorld.getFloorHeightAt(-16, -24, 3.2);
  farmWorld.resolvePlayerCollision(0, 0, 0.5, 0);
  // v3.3.0: 3D-грозовые тучи + 3-слойный RainSystem
  assert.equal(farmWorld.stormClouds.length, 14, 'В FarmWorld должно быть 14 3D-грозовых туч');
  farmWorld.setWeather(0.0);
  assert.equal(farmWorld.stormCloudsGroup.visible, false, 'При ясной погоде грозовые тучи скрыты');
  farmWorld.setWeather(0.85);
  assert.equal(farmWorld.stormCloudsGroup.visible, true, 'При дожде грозовые тучи видны');
  farmWorld.applyTimeOfDay('day', sunLight, hemiLight, scene.fog);
  farmWorld.applyDayCycleHour(13.0, sunLight, hemiLight, scene.fog);
  farmWorld.update(0.016, 1.0, { x: 0, z: 0 }, 0.2);
  // v3.4.0: 3D-финал (Кубок Золотой Жатвы, гирлянды, золотой флюгер-колос)
  assert.ok(farmWorld.finaleGroup, 'FarmWorld должен содержать группу финального декора finaleGroup');
  assert.ok(farmWorld._beachLake350 && typeof farmWorld._beachLake350.update === 'function', 'FarmWorld должен содержать живой пляж и озеро v3.6.0');
  farmWorld._beachLake350.update(0.05, 1.25, 0.3);
  // v3.6.0: Баскетбольное кольцо и пасхалка со счётом (00–99 -> 00) на телике «Колос-310»
  assert.ok(farmWorld.basketballHoop && typeof farmWorld.basketballHoop.update === 'function', 'FarmWorld должен содержать баскетбольное кольцо v3.6.0');

  // v3.7.0: Открывающиеся полевые сундуки с крышкой на шарнире
  assert.equal(farmWorld.fieldTreasures.length, 5, 'Должно быть 5 полевых сундуков');
  const firstChest = farmWorld.fieldTreasures[0];
  assert.ok(firstChest.lidPivot, 'У полевого сундука должен быть lidPivot для анимации открытия');
  const reward = farmWorld.collectTreasure(firstChest);
  assert.ok(reward && reward.coins > 0, 'collectTreasure должен выдавать монеты');
  assert.equal(firstChest.openState, 'opening', 'Сундук должен переходить в состояние opening');
  farmWorld.update(0.25, 1.0, { playerPos: new THREE.Vector3(0, 0, 0) });
  assert.ok(firstChest.lidPivot.rotation.x < -0.5, 'Крышка сундука должна физически открываться');

  // v3.7.0: Разрушаемый песочный замок на пляже
  assert.ok(farmWorld.sandcastle && farmWorld.sandcastle.intact === true, 'Песочный замок должен стартовать целым');
  let sandBurstCalled = false;
  const mockParticles = {
    spawnSandBurst: () => { sandBurstCalled = true; },
    spawnSandRebuildPuff: () => {},
  };
  assert.equal(farmWorld.smashSandcastle(mockParticles), true, 'smashSandcastle должен разрушать целый замок');
  assert.equal(farmWorld.sandcastle.intact, false, 'После удара замок должен стать разрушенным');
  assert.equal(farmWorld.sandcastle.intactGroup.visible, false);
  assert.equal(farmWorld.sandcastle.ruinedGroup.visible, true);
  assert.equal(sandBurstCalled, true, 'При разрушении замка должен вызываться spawnSandBurst');
  assert.equal(farmWorld.rebuildSandcastle(mockParticles), true, 'rebuildSandcastle должен восстанавливать замок');
  assert.equal(farmWorld.sandcastle.intact, true);
  assert.equal(farmWorld.sandcastle.intactGroup.visible, true);
  assert.equal(farmWorld.sandcastle.ruinedGroup.visible, false);

  // v3.7.0: Живая фауна (10 ворон и 14 бабочек)
  assert.equal(farmWorld.fieldCrows.length, 10, 'Должно быть 10 полевых ворон');
  assert.equal(farmWorld.butterflies.length, 14, 'Должно быть 14 бабочек');
  const c0 = farmWorld.fieldCrows[0];
  assert.equal(c0.state, 'perched', 'Ворона изначально сидит на земле');
  farmWorld.update(0.05, 1.5, { playerPos: new THREE.Vector3(c0.x + 1.0, 0, c0.z) });
  assert.equal(c0.state, 'flying', 'Ворона должна взлетать при приближении игрока');
  assert.equal(c0.flyingWings.visible, true, 'У взлетевшей вороны должны раскрыться крылья');
  assert.ok(farmWorld.tvScoreboard && typeof farmWorld.tvScoreboard.incrementScore === 'function', 'FarmWorld должен содержать пасхальный счётчик телика «Колос-310»');
  assert.equal(farmWorld.tvScoreboard.isActive(), false, 'Телик «Колос-310» должен быть выключен до первого попадания');
  assert.equal(farmWorld.tvScoreboard.mesh.visible, false, 'Экран счётчика телика должен быть скрыт до первого попадания');
  assert.equal(farmWorld.tvScoreboard.incrementScore(), 1, 'Первое попадание должно выставлять счёт 1');
  assert.equal(farmWorld.tvScoreboard.isActive(), true, 'После первого попадания телик должен загореться');
  assert.equal(farmWorld.tvScoreboard.mesh.visible, true, 'Экран счётчика должен стать видимым');
  farmWorld.tvScoreboard.setScore(99, false);
  assert.equal(farmWorld.tvScoreboard.getScore(), 99, 'Счёт 99 должен корректно устанавливаться');
  assert.equal(farmWorld.tvScoreboard.incrementScore(), 0, 'После 99 счётчик должен сбрасываться до 0');
  assert.equal(farmWorld.tvScoreboard.getScore(), 0, 'Текущий счёт после сброса должен быть 0');
  farmWorld.basketballHoop.triggerSwish();
  farmWorld.basketballHoop.update(0.05);
  farmWorld.tvScoreboard.update(0.05);
  assert.equal(farmWorld.finaleGroup.visible, false, 'До финала декор скрыт');
  farmWorld.setBarnState(4, ['hayloft', 'workshop', 'silo']);
  farmWorld.setFinaleState(true, 2, true);
  assert.equal(farmWorld.finaleGroup.visible, true, 'После активации финала декор видим');
  farmWorld.update(0.05, 10.5);
  farmWorld.setFinaleState(false, 1, false);

  const { RainSystem } = await import(`file://${tmpRoot}/js/systems/RainSystem.mjs`);
  const rain = new RainSystem(scene, 'high');
  assert.equal(rain.root.visible, false, 'При интенсивности 0 дождь скрыт');
  for (let f = 0; f < 30; f++) {
    rain.update(0.033, { x: f * 0.5, z: -f * 0.3 }, 1.0, 'high');
  }
  assert.equal(rain.root.visible, true, 'При дожде RainSystem видим');
  assert.equal(rain.dropMesh.count, 520, 'На high должно быть 520 капель');
  rain.update(0.033, { x: 0, z: 0 }, 1.0, 'low');
  assert.equal(rain.dropMesh.count, 160, 'На low должно быть 160 капель');
  const { FireworksSystem } = await import(`file://${tmpRoot}/js/systems/FireworksSystem.mjs`);
  const fireworks = new FireworksSystem(scene, 'high');
  fireworks.startCelebration({ x: 0, y: 0, z: -22 }, 5.0);
  assert.equal(fireworks.isActive(), true, 'Фейерверки активны после старта');
  for (let i = 0; i < 40; i++) fireworks.update(0.05, 'high');
  fireworks.setQuality('off');
  assert.equal(fireworks.root.visible, false, 'При quality=off фейерверки скрыты');
  rain.update(0.033, { x: 0, z: 0 }, 0.0, 'high');
  assert.equal(rain.root.visible, false, 'При нулевой интенсивности RainSystem скрывается');
  farmWorld.setWeather(0.0);

  const wheatField = new WheatField(scene, rendererCtx, textures, 1200, true);
  assert.equal(wheatField.stubbleCount, 0, 'Сначала 3D-стерня пуста');
  assert.equal(wheatField.stubbleMesh.visible, false, 'Стерня скрыта до первого покоса');
  assert.equal(wheatField.lodGeometry.index.count / 3, 18, 'Скульптурный LOD пшеницы должен быть 18 треуг.');
  assert.equal(wheatField.stubbleGeometry.index.count / 3, 21, '3D-стерня должна быть 21 треуг.');
  wheatField.update(0.016, new THREE.Vector3(0, 0, 0));
  const hubDetailChunks = wheatField.chunks.filter((c) => !c.isFar).length;
  assert.ok(hubDetailChunks >= 4 && hubDetailChunks <= 8, `Ожидалось 4..8 ближних чанков в хабе, получено ${hubDetailChunks}`);
  const mRes = wheatField.mowArea(20, 20, 1, 0, 4.0, 2.5, 50, { forceGolden: false });
  assert.ok(mRes && typeof mRes.cutTufts === 'number' && mRes.cutTufts > 0);
  assert.equal(wheatField.stubbleCount, wheatField.cutCount, 'stubbleCount должен совпадать с cutCount после покоса');
  assert.equal(wheatField.stubbleMesh.visible, true, 'stubbleMesh должен стать видимым после покоса');
  const cRes = wheatField.cultivateArea(20, 20, 4.0);
  assert.ok(cRes && typeof cRes.cultivatedCount === 'number', 'cultivateArea должен работать без ReferenceError');
  for (let step = 0; step < 25; step++) wheatField.update(1.0, new THREE.Vector3(20, 0, 20));
  assert.equal(wheatField.stubbleCount, wheatField.cutCount, 'swap-remove стерни при отрастании должен держать счётчики синхронными');
  wheatField.replantAll();
  assert.equal(wheatField.stubbleCount, 0, 'replantAll должен очищать 3D-стерню');
  assert.equal(wheatField.stubbleMesh.visible, false, 'replantAll должен скрывать stubbleMesh');

  // v2.8.3 Кооп-синхронизация поля пшеницы при разных пресетах плотности (Хост 6000 vs Гость 3800)
  const hostField = new WheatField(scene, rendererCtx, textures, 6000);
  const guestField = new WheatField(scene, rendererCtx, textures, 3800);
  assert.notEqual(hostField.count, guestField.count, 'Исходные поля на разных пресетах имеют разное число колосьев');
  const hostPreCut = hostField.mowArea(22, 18, 1, 0, 3.2, 2.2, 20, { active: false });
  assert.ok(hostPreCut.cutTufts > 0, 'Хост должен скосить пшеницу перед подключением гостя');
  const hostBm = hostField.exportBitmask();
  assert.equal(hostBm.targetCount, 6000, 'exportBitmask должен возвращать targetCount для точного rebuild у гостя');

  let guestAppliedBm = false;
  const hostBus = [];
  const guestBus = [];
  const { CoopSession } = await import(`file://${tmpRoot}/js/net/SupabaseCoopClient.mjs`);
  const hostSess = new CoopSession({
    playerId: 'host_w', playerName: 'Хост', isHost: true, roomCode: 'SYNC',
    sendFn: (m) => guestBus.push(m),
    handlers: {
      onBuildFullSnapshot: () => ({
        season: 1,
        fieldCount: hostBm.count,
        fieldTargetCount: hostBm.targetCount,
        bitmask: hostBm.bitmask
      }),
      onRemoteFieldCut: (idx, _pid, meta) => hostField.applyRemoteCutIndices(idx, meta).applied
    }
  });
  const guestSess = new CoopSession({
    playerId: 'guest_w', playerName: 'Гость', isHost: false, roomCode: 'SYNC',
    sendFn: (m) => hostBus.push(m),
    handlers: {
      onApplyFullSnapshot: (_data, fieldCount, fieldTargetCount) => {
        if (fieldTargetCount > 0 && guestField.targetCount !== fieldTargetCount) {
          guestField.rebuild(fieldTargetCount);
        }
        assert.equal(guestField.count, fieldCount, 'После rebuild по fieldTargetCount число колосьев у гостя 1-в-1 как у хоста');
      },
      onApplyFieldBitmask: (bm) => {
        guestAppliedBm = guestField.applyBitmask(bm, hostBm.count);
      },
      onRemoteFieldCut: (idx, _pid, meta) => guestField.applyRemoteCutIndices(idx, meta).applied
    }
  });
  const flushCoop = () => {
    for (let guard = 0; guard < 12 && (hostBus.length || guestBus.length); guard++) {
      while (hostBus.length) hostSess.handleMessage(hostBus.shift());
      while (guestBus.length) guestSess.handleMessage(guestBus.shift());
    }
  };
  hostSess.markConnected();
  guestSess.markConnected();
  flushCoop();
  assert.equal(guestAppliedBm, true, 'Битмаск поля хоста должен успешно примениться на госте');
  assert.equal(guestField.cutCount, hostField.cutCount, 'Число скошенных колосьев после full_snap совпадает');

  // Гость косит новый участок -> у хоста те же самые колосья мгновенно исчезают!
  const guestCut = guestField.mowArea(-24, 20, 0, 1, 3.0, 2.0, 15, { active: false });
  assert.ok(guestCut.cutTufts > 0);
  guestSess.sendFieldCut(guestCut.cutIndices, { x: guestCut.sampleX, z: guestCut.sampleZ, r: 3.0, fc: guestField.count });
  flushCoop();
  for (const idx of guestCut.cutIndices) {
    assert.equal(hostField.state[idx], 0, `Колос #${idx}, скошенный гостем, должен исчезнуть у хоста`);
  }

  // Фоллбэк по мировым координатам, даже если fc временно не совпал
  const fallbackField = new WheatField(scene, rendererCtx, textures, 3800);
  const beforeFb = fallbackField.cutCount;
  const fbRes = fallbackField.applyRemoteCutIndices([999999], { x: 24, z: -22, r: 3.2, fc: 99999 });
  assert.ok(fbRes.applied.length > 0 && fallbackField.cutCount > beforeFb, 'Фоллбэк по мировым координатам должен косить пшеницу даже при расхождении счётчика');

  const particles = new ParticleSystem(scene, rendererCtx, textures);
  particles.spawnWheatBurst(10, 10, 10);
  particles.spawnStarBurst(10, 1.2, 10, 8);
  particles.update(0.016, 1.0);

  const camera = new THREE.PerspectiveCamera(70, 16 / 9, 0.1, 300);
  const remotePlayers = new RemotePlayerManager(scene, rendererCtx, textures, outlineMgr);
  remotePlayers.upsertPeer({ id: 'p1', name: 'Тест', x: 10, y: 0, z: 10, yaw: 0.4, toolId: 'mini_tractor', moving: true, swinging: true, bales: 2, vehiclePaint: 'gold' });
  remotePlayers.setNightFactor(0.7);
  remotePlayers.update(0.016);
  remotePlayers.clearAll();

  const fpRig = new FirstPersonRig(camera, scene, rendererCtx, textures, outlineMgr);
  for (const tid of ['sickle', 'scythe', 'trimmer', 'mini_tractor', 'combine_harvester']) {
    fpRig.equip(tid);
    fpRig.triggerSwing(0.3);
    fpRig.update(0.016, 1.0, 5.0, true, 0.5);
  }

  for (const stg of [1, 2, 3, 4]) {
    const b = modelsMod.buildBarn(stg, { modules: ['workbench', 'storage_rack', 'cozy_corner'] });
    assert.ok(b && b.children.length > 0, `buildBarn(${stg}) должен собирать непустую 3D-группу без ошибок`);
  }
  assert.ok(modelsMod.buildWorkbench().children.length > 0);
  assert.ok(modelsMod.buildStorageRack().children.length > 0);
  assert.ok(modelsMod.buildCozyCorner().children.length > 0);
  assert.ok(modelsMod.buildCultivatorAttachment().children.length > 0);
  assert.ok(modelsMod.buildBalerAttachment().children.length > 0);
  assert.ok(modelsMod.buildConstructionMaterials().children.length > 0);
  // v3.3.0 TESTS: BalePhysics, Models290, Radio SoundManager, Co-op Bale Throw/Catch/Radio
  {
    const { BALE_PHYSICS, evalChargeCurve, computeBaleLaunch, stepBalePhysics, predictBaleTrajectory } = await import(`file://${tmpRoot}/js/systems/BalePhysics.mjs`);
    const { createTextures290 } = await import(`file://${tmpRoot}/js/render/CartoonTextures290.mjs`);
    const { buildSignpost290, buildChairWithRadio290, buildRetroTv290, buildRemodeledCartWithTv290 } = await import(`file://${tmpRoot}/js/world/Models290.mjs`);
    const { SoundManager } = await import(`file://${tmpRoot}/js/systems/SoundManager.mjs`);
    const { CoopSession } = await import(`file://${tmpRoot}/js/net/SupabaseCoopClient.mjs`);

    assert.ok(evalChargeCurve(0) >= BALE_PHYSICS.MIN_CHARGE - 1e-6);
    assert.ok(evalChargeCurve(1) <= 1.0 + 1e-6);
    assert.ok(evalChargeCurve(0.8) > evalChargeCurve(0.2));

    const standLaunch = computeBaleLaunch({
      origin: { x: 0, y: 1.4, z: 0 },
      aimDir: { x: 0, y: 0.1, z: -1 },
      playerVel: { x: 0, y: 0, z: 0 },
      chargeNorm: 0.8,
      isHeavy: false
    });
    const runLaunch = computeBaleLaunch({
      origin: { x: 0, y: 1.4, z: 0 },
      aimDir: { x: 0, y: 0.1, z: -1 },
      playerVel: { x: 0, y: 0, z: -7.5 },
      chargeNorm: 0.8,
      isHeavy: false
    });
    assert.ok(Math.abs(runLaunch.vz) > Math.abs(standLaunch.vz) + 3.0, 'Running inertia must boost throw speed');

    const heavyLaunch = computeBaleLaunch({
      origin: { x: 0, y: 1.4, z: 0 },
      aimDir: { x: 0, y: 0.1, z: -1 },
      chargeNorm: 0.8,
      isHeavy: true
    });
    assert.ok(heavyLaunch.mass > standLaunch.mass);
    assert.ok(Math.abs(heavyLaunch.vz) < Math.abs(standLaunch.vz));

    const pred = predictBaleTrajectory({ x: 0, y: 1.4, z: 0, ...standLaunch, radius: 0.48 });
    assert.ok(pred.points.length >= 4);
    const realSim = { x: 0, y: 1.4, z: 0, ...standLaunch, radius: 0.48, landed: false, bounces: 0 };
    let firstBouncePos = null;
    for (let i = 0; i < 400 && !realSim.landed; i++) {
      const o = stepBalePhysics(realSim, BALE_PHYSICS.FIXED_DT);
      if (o.bounced && !firstBouncePos) firstBouncePos = { x: realSim.x, z: realSim.z };
    }
    assert.ok(firstBouncePos, 'Bale must bounce on landing');
    assert.ok(realSim.landed, 'Bale must settle to landed=true');
    assert.ok(Math.hypot(firstBouncePos.x - pred.landing.x, firstBouncePos.z - pred.landing.z) < 0.05, 'Aim arc landing must match real bounce');

    const passLaunch = computeBaleLaunch({
      origin: { x: 0, y: 1.4, z: 0 },
      aimDir: { x: 0.05, y: 0.1, z: -1 },
      chargeNorm: 0.7,
      peerTarget: { pid: 'peer_2', x: 0.8, y: 0, z: -11.0, vx: 1.2, vy: 0, vz: 0 }
    });
    assert.equal(passLaunch.assistTargetId, 'peer_2');

    const tex290 = createTextures290();
    const mk = (opts) => new THREE.MeshStandardMaterial(opts);
    const sign = buildSignpost290(mk, tex290);
    const chairRadio = buildChairWithRadio290(mk, tex290);
    const tv = buildRetroTv290(mk, tex290);
    const cart = buildRemodeledCartWithTv290(mk, tex290, mk({ color: 0xe6b84c }), mk({ color: 0x8c5a2b }));
    assert.ok(sign.group.children.length >= 6);
    assert.ok(chairRadio.group.children.length >= 2);
    assert.ok(tv.children.length >= 10);
    assert.ok(cart.group.children.length >= 4);

    const needleBefore = chairRadio.dialNeedle.position.x;
    const volBefore = chairRadio.knobVol.rotation.z;
    for (let i = 0; i < 20; i++) chairRadio.updateRadioVisuals(0.05, { isOn: true, trackIndex: 2, trackCount: 3, volume: 0.9 });
    assert.ok(chairRadio.dialNeedle.position.x > needleBefore + 0.05, 'FM needle must slide');
    assert.notEqual(chairRadio.knobVol.rotation.z, volBefore, 'Volume knob must rotate');

    const sm = new SoundManager({ musicVolume: 0.45 });
    assert.equal(sm.getRadioTracks().length, 3);
    sm.setRadioTrack(2, true);
    assert.equal(sm.getRadioState().trackIndex, 2);
    sm.setRadioPower(false);
    assert.equal(sm.getRadioState().isOn, false);
    sm.setRadioVolume(0.75);
    assert.ok(Math.abs(sm.getRadioState().volume - 0.75) < 0.01);

    const relayed = [];
    const receivedGuest = { hold: 0, thr: 0, cat: 0, radio: 0 };
    const host = new CoopSession({ handlers: {
      onRemoteBaleHold: () => {},
      onRemoteBaleThrow: () => {},
      onRemoteBaleCatch: () => {},
      onRemoteRadioState: () => {}
    } });
    host.isHost = true;
    host.connected = true;
    host.playerId = 'host_1';
    host.publish = (msg) => relayed.push(msg);

    const guest = new CoopSession({ handlers: {
      onRemoteBaleHold: () => { receivedGuest.hold++; },
      onRemoteBaleThrow: () => { receivedGuest.thr++; },
      onRemoteBaleCatch: () => { receivedGuest.cat++; },
      onRemoteRadioState: () => { receivedGuest.radio++; }
    } });
    guest.isHost = false;
    guest.connected = true;
    guest.playerId = 'guest_2';
    guest.hostId = 'host_1';

    host.handleMessage({ k: 'intent_bale_hold', bid: 'b99', h: 0, val: 45, hold: 1, pid: 'guest_3' });
    host.handleMessage({ k: 'intent_bale_throw', bid: 'b99', x: 1, y: 1.5, z: 2, vx: 3, vy: 5, vz: -8, val: 45, h: 0, seq: 1, pid: 'guest_3' });
    host.handleMessage({ k: 'intent_bale_catch', bid: 'b99', val: 45, h: 0, pid: 'guest_3' });
    host.handleMessage({ k: 'intent_radio_state', on: 1, idx: 2, pid: 'guest_3' });

    for (const m of relayed) {
      guest.handleMessage({ ...m, pid: 'host_1' });
    }
    assert.equal(receivedGuest.hold, 1);
    assert.equal(receivedGuest.thr, 1);
    assert.equal(receivedGuest.cat, 1);
    assert.equal(receivedGuest.radio, 1);
  }

  fs.rmSync(tmpRoot, { recursive: true, force: true });
}

// 20. Статический аудит v2.7.8: защита от регрессий (unlockPointer, SVG-иконки, свет амбара, защита кооп-гостя)
assert.ok(!mainSrc.includes('unlockPointer('), 'В main.js не должно быть несуществующего playerCtrl.unlockPointer()');
assert.ok(!fwSrc.includes('nightLanternLights'), 'В FarmWorld.js свет амбара должен пушиться в this.lanternLights');
assert.ok(mainSrc.includes("sendSharedUnlock('barn_stage'"), 'Постройка Амбара должна синхронизироваться между игроками в коопе');

const iconsSrc = fs.readFileSync(path.join(rootDir, 'js/ui/CartoonIcons.js'), 'utf8');
const validIcons = new Set([...iconsSrc.matchAll(/^\s*([a-z0-9_]+):\s*`/gm)].map((m) => m[1]));
const uiSrc = fs.readFileSync(path.join(rootDir, 'js/ui/UIManager.js'), 'utf8');
for (const m of uiSrc.matchAll(/iconSlot\(['"]([a-z0-9_]+)['"]/g)) {
  assert.ok(validIcons.has(m[1]), `Неизвестная SVG-иконка в UIManager.js: iconSlot('${m[1]}')`);
}

// 21. Регрессионные проверки v2.7.8: скины техники, джойстик, текст Нового сезона
const fprSrc = fs.readFileSync(path.join(rootDir, 'js/systems/FirstPersonRig.js'), 'utf8');
const pcSrc = fs.readFileSync(path.join(rootDir, 'js/systems/PlayerController.js'), 'utf8');
assert.ok(fprSrc.includes('this._tractorBodyMat =') && fprSrc.includes('this._combineBodyMat ='), 'FirstPersonRig должен привязывать материалы покраски техники');
assert.ok(fwSrc.includes('this._parkedCombinePaintMat ='), 'FarmWorld должен привязывать материал покраски припаркованного комбайна');
assert.ok(pcSrc.includes('this._joyKnob ='), 'PlayerController должен сохранять this._joyKnob для сброса при паузе');
assert.ok(!mainSrc.includes('+15% к урожаю навсегда'), 'В main.js не должно быть устаревшего тоста про +15% за сезон');

// 22. Регрессионные проверки v2.7.8: кооп-пресс-подборщик, сброс культивации, защита модулей, нули в стройконтракте
const wfSrc = fs.readFileSync(path.join(rootDir, 'js/world/WheatField.js'), 'utf8');
assert.ok(wfSrc.includes('this.cultivated?.fill(0)') && wfSrc.includes('this.regrowAt?.fill(0)'), 'replantAll должен сбрасывать культивацию и таймеры отрастания');
assert.ok(mainSrc.includes("coopSession.sendTrailerLoad('mini_tractor', [actualBaleVal])"), 'Пресс-подборщик должен синхронизировать автопогруженный тюк в коопе');
assert.ok(mainSrc.includes("sendSharedUnlock('attachment'"), 'Навесные модули трактора должны синхронизироваться в коопе');
const migratedZero = gameStateMod.migrateSaveData({
  version: '2.7.8',
  constructionContract: { id: 'cc_z', type: 'harvest_wheat', title: 'Тест', target: 100, progress: 0, rewardMaterials: { timber: 3, bricks: 0, blueprints: 0 } }
});
assert.equal(migratedZero.state.constructionContract.rewardMaterials.bricks, 0, 'Нулевая награда кирпичей не должна заменяться на 1 при загрузке сейва');
assert.equal(migratedZero.state.constructionContract.rewardMaterials.blueprints, 0, 'Нулевая награда чертежей не должна заменяться на 1 при загрузке сейва');

// 23. Регрессионные проверки v2.7.8: ночные фары друзей в коопе и сохранение bestOrderStreak
assert.ok(mainSrc.includes('remotePlayers?.setNightFactor('), 'main.js должен передавать уровень ночи в remotePlayers.setNightFactor');
const migratedStreak = gameStateMod.migrateSaveData({ version: '2.7.8', stats: { bestOrderStreak: 7 } });
assert.equal(migratedStreak.state.stats.bestOrderStreak, 7, 'bestOrderStreak должен сохраняться при перезагрузке сейва');

// 24. Регрессионная проверка v2.7.8: бонус +1 тюка от Стеллажа в амбаре работает и при подборе, и в HUD/магазине
assert.equal(balance.getMaxCarriedBales({ baleCarry: 0 }, { stage: 2, modules: ['storage_rack'] }), 3, 'storage_rack должен давать +1 к лимиту тюков в balance.js');
assert.ok(mainSrc.includes('store.getMaxBales()'), 'main.js должен проверять лимит тюков через store.getMaxBales()');
assert.ok(uiSrc.includes('getMaxCarriedBales(state.upgrades, state.barn)'), 'UIManager должен учитывать бонус амбара в лимите тюков');

// 25. Регрессионные проверки v2.8.0: кастомизация забора (3 стиля) и 15-суставной скелет фермера
assert.equal(balance.FENCE_STYLES.length, 3);
const fenceStore = new gameStateMod.GameStateStore();
assert.equal(fenceStore.state.cosmetics.fenceStyle, 'classic_ranch');
const fRes = fenceStore.setFenceStyle('picket_white');
assert.equal(fRes.ok, true);
assert.equal(fenceStore.state.cosmetics.fenceStyle, 'picket_white');
const fRes2 = fenceStore.setFenceStyle('wattle_log');
assert.equal(fRes2.ok, true);
assert.equal(fenceStore.state.cosmetics.fenceStyle, 'wattle_log');



// === v3.3.0: Проверка новых одобренных 3D-моделей (NRG-500, Магазин, Колодец, 8 статуэток) ===
{
  const rooster = balance.ARTIFACTS.find((a) => a.id === 'porcelain_rooster');
  assert.ok(rooster, 'Артефакт porcelain_rooster должен сохранять id для совместимости сейвов');
  assert.equal(rooster.name, 'Золотой петушок');

  const manifestPath = path.join(rootDir, 'assets/textures/v300/manifest.json');
  assert.ok(fs.existsSync(manifestPath), 'Должен существовать manifest.json текстур v3.3.0');
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  for (const key of ['nrg500', 'shop', 'well', 'art01', 'art02', 'art03', 'art04', 'art05', 'art06', 'art07', 'art08']) {
    assert.ok(manifest[key] && Object.keys(manifest[key]).length > 0, `Текстуры ${key} должны быть в manifest`);
    for (const fname of Object.values(manifest[key])) {
      assert.ok(fs.existsSync(path.join(rootDir, 'assets/textures/v300', fname)), `Отсутствует файл текстуры ${fname}`);
    }
  }

  const fwSrc = fs.readFileSync(path.join(rootDir, 'js/world/FarmWorld.js'), 'utf8');
  assert.ok(fwSrc.includes('buildShop300('), 'FarmWorld должен использовать buildShop300');
  assert.ok(fwSrc.includes('buildWell300('), 'FarmWorld должен использовать buildWell300');
  assert.ok(fwSrc.includes('buildNrg500_300('), 'FarmWorld должен использовать buildNrg500_300');
  assert.ok(fwSrc.includes('buildArtifact300('), 'FarmWorld должен использовать buildArtifact300');
  assert.ok(!fwSrc.includes('fisherman_chair') && !fwSrc.includes('beer_cooler') && !fwSrc.includes('fishing_rod'),
    'Рыбацкие предметы не должны быть добавлены в v3.3.0 до отдельной команды');

  const swSrc = fs.readFileSync(path.join(rootDir, 'sw.js'), 'utf8');
  assert.ok(swSrc.includes('golden-harvest-v3.9.5'), 'sw.js должен иметь CACHE_VERSION v3.9.5');
  assert.ok(swSrc.includes('/assets/textures/'), 'sw.js должен кэшировать /assets/textures/');
}


// === v3.3.0: Тесты рыбалки Stardew Valley, 2 стульев, озера и «Рыбного пирога» ===
{
  const fishingMod = await import(
    toDataUrl('js/systems/FishingSystem.js', (src) => src.replace('../config/balance.js', balanceDataUrl))
  );
  const { FishingSystem } = fishingMod;

  const fishPie = balance.getRecipeById('fish_pie');
  assert.equal(fishPie.name, 'Рыбный пирог');
  assert.equal(fishPie.wheatCost, 18);
  assert.equal(fishPie.fishCost, 1);
  assert.ok(balance.FISH_SPECIES.length >= 6);

  // Полный цикл мини-игры Stardew Valley (посадка -> заброс -> поклёвка -> подсечка -> вываживание -> улов)
  const fsSys = new FishingSystem();
  assert.equal(fsSys.getRodState(), null);
  fsSys.sitDown(1);
  assert.equal(fsSys.seatIndex, 1);
  assert.equal(fsSys.getRodState(), 'held');

  const act1 = fsSys.triggerAction(() => 0.1);
  assert.equal(act1, 'cast');
  assert.equal(fsSys.getRodState(), 'cast');

  let biteEv = null;
  for (let i = 0; i < 120 && !biteEv; i++) {
    biteEv = fsSys.update(0.05, false, () => 0.2);
  }
  assert.equal(biteEv?.type, 'bite', 'Поклёвка должна срабатывать после ожидания');

  const act2 = fsSys.triggerAction(() => 0.05);
  assert.equal(act2, 'hooked');
  assert.equal(fsSys.getRodState(), 'hooked');

  // Игрок удерживает зелёную зону на рыбе до поимки
  let catchEv = null;
  for (let i = 0; i < 300 && !catchEv; i++) {
    const wantUp = fsSys.fishPos > (fsSys.barPos + fsSys.barHeight * 0.45);
    catchEv = fsSys.update(0.04, wantUp, () => 0.5);
  }
  assert.equal(catchEv?.type, 'caught', 'При удержании ползунка на рыбе должен быть улов');
  assert.ok(catchEv.weightKg > 0 && catchEv.fishValue >= 1);

  // Пекарня: «Рыбный пирог» требует и пшеницу (18), и рыбу (1)!
  const pieStore = new gameStateMod.GameStateStore();
  pieStore.state.windmillStage = 2;
  assert.equal(pieStore.buyOrSelectRecipe('fish_pie').ok, true);
  pieStore.state.bakeryHopperWheat = 36;
  pieStore.state.fishInventory = 0;
  const noFishBake = pieStore.stepBakery(20);
  assert.equal(noFishBake.loavesBaked, 0, 'Без рыбы Рыбный пирог не должен печься');

  pieStore.addCaughtFish(catchEv.species.id, catchEv.weightKg, 2);
  assert.equal(pieStore.state.fishInventory, 2);
  const bakedRes = pieStore.stepBakery(20);
  assert.ok(bakedRes.loavesBaked >= 1, 'С пшеницей и рыбой должен испечься Рыбный пирог');
  assert.equal(pieStore.state.fishInventory, 2 - bakedRes.loavesBaked);

  // Проверка наличия новых WebP-текстур v3.3.0 в manifest.json
  const manifest = JSON.parse(fs.readFileSync(path.join(rootDir, 'assets/textures/v300/manifest.json'), 'utf8'));
  for (const key of ['chair', 'cooler', 'rod', 'fishpie']) {
    assert.ok(manifest[key] && Object.keys(manifest[key]).length > 0, `Отсутствуют текстуры ${key}`);
  }
}

// === v3.3.0: Категория Б — Удочка, Снасти, 15-мин заказы на рыбу, Бафф Рыбного пирога, Журнал улова и 15 достижений ===
{
  const fishingMod = await import(
    toDataUrl('js/systems/FishingSystem.js', (src) => src.replace('../config/balance.js', balanceDataUrl))
  );
  const { FishingSystem } = fishingMod;

  // 1. Бафф Рыбного пирога (priceMult 6.80 > honey_pie по выгоде за зерно и монет/сек)
  const fishPie = balance.getRecipeById('fish_pie');
  const honeyPie = balance.getRecipeById('honey_pie');
  assert.equal(fishPie.priceMult, 6.80);
  const fishPiePerWheat = fishPie.priceMult / fishPie.wheatCost;
  const honeyPiePerWheat = honeyPie.priceMult / honeyPie.wheatCost;
  assert.ok(fishPiePerWheat > honeyPiePerWheat * 1.4, 'Рыбный пирог должен заметно обгонять Медовый по выгоде за зерно');

  // 2. Покупка удочки и гейтинг снастей/заказов
  const st = new gameStateMod.GameStateStore();
  assert.equal(st.state.fishing.rodOwned, false, 'На новом сохранении удочка не куплена');
  assert.equal(st.buyFishingRod().reason, 'insufficient_coins');
  assert.equal(st.buyFishingTackle('bobber').reason, 'requires_rod');
  assert.equal(st.fulfillFishOrder().reason, 'requires_rod');

  st.state.coins = 20000;
  const rodRes = st.buyFishingRod();
  assert.equal(rodRes.ok, true);
  assert.equal(st.state.fishing.rodOwned, true);
  assert.equal(st.state.coins, 20000 - balance.FISHING_ROD_PRICE);
  assert.ok(st.state.fishing.fishOrder, 'Первый заказ на рыбу должен появиться сразу после покупки удочки');
  assert.ok(st.state.fishing.fishOrder.fishRequired >= 3 && st.state.fishing.fishOrder.fishRequired <= 8);

  // 3. Миграция старого сохранения: игроки с уловом автоматически получают удочку
  const migratedAngler = gameStateMod.migrateSaveData({
    version: balance.CURRENT_SCHEMA_VERSION,
    fishing: { totalCaught: 4, bestWeightKg: 2.5, bestSpeciesId: 'pike', caughtBySpecies: { pike: 4 } }
  });
  assert.equal(migratedAngler.ok, true);
  assert.equal(migratedAngler.state.fishing.rodOwned, true, 'Старый игрок с уловом должен получить удочку при миграции');
  assert.equal(migratedAngler.state.fishing.bestWeightBySpecies.pike, 2.5);
  assert.ok(migratedAngler.state.fishing.fishOrder, 'У мигрированного рыбака сразу появляется заказ на рыбу');

  const migratedFresh = gameStateMod.migrateSaveData({ version: balance.CURRENT_SCHEMA_VERSION });
  assert.equal(migratedFresh.state.fishing.rodOwned, false);

  // 4. Покупка снастей (bobber, bait, reel до 3 ур.) и проверка эффекта в FishingSystem
  for (const tid of ['bobber', 'bait', 'reel']) {
    for (let lv = 1; lv <= 3; lv++) {
      const r = st.buyFishingTackle(tid);
      assert.equal(r.ok, true, `Покупка ${tid} ур.${lv} должна пройти`);
      assert.equal(r.newLevel, lv);
    }
    assert.equal(st.buyFishingTackle(tid).reason, 'max_level');
  }

  const baseFs = new FishingSystem();
  baseFs.sitDown(0, { bobber: 0, bait: 0, reel: 0 });
  baseFs.triggerAction(() => 0.5);
  const baseWait = baseFs.biteDelay;
  baseFs.phase = 'bite';
  baseFs.triggerAction(() => 0.1);
  const baseBar = baseFs.barHeight;

  const upgFs = new FishingSystem();
  upgFs.sitDown(0, { bobber: 3, bait: 3, reel: 3 });
  upgFs.triggerAction(() => 0.5);
  const upgWait = upgFs.biteDelay;
  upgFs.phase = 'bite';
  upgFs.triggerAction(() => 0.1);
  const upgBar = upgFs.barHeight;

  assert.ok(upgWait < baseWait * 0.65, 'Прикормка ур.3 должна существенно ускорять ожидание поклёвки');
  assert.ok(upgBar > baseBar + 0.10, 'Поплавок ур.3 должен существенно расширять зелёный ползунок');

  // 5. Выполнение 15-минутного лимитированного заказа на рыбу + строгий кулдаун 900с
  const reqFish = st.state.fishing.fishOrder.fishRequired;
  assert.equal(st.fulfillFishOrder().reason, 'insufficient_fish');
  st.addCaughtFish('crucian', 0.9, reqFish + 2);
  const coinsBefore = st.state.coins;
  const ordReward = st.state.fishing.fishOrder.reward;
  const fulRes = st.fulfillFishOrder();
  assert.equal(fulRes.ok, true);
  assert.equal(st.state.coins, coinsBefore + ordReward);
  assert.equal(st.state.fishInventory, 2);
  assert.equal(st.state.fishing.fishOrder, null);
  assert.equal(st.state.fishing.fishOrderCooldown, 900);
  assert.equal(st.fulfillFishOrder().reason, 'no_order', 'Во время 15-мин кулдауна сдавать рыбу нельзя');

  // Проматываем 899с — заказа ещё нет, на 901с — появляется новый
  const midTick = st.stepFishOrder(899);
  assert.equal(Boolean(midTick.spawned), false);
  const spawnTick = st.stepFishOrder(2);
  assert.equal(spawnTick.spawned, true);
  assert.ok(st.state.fishing.fishOrder);

  // 6. Все 15 достижений (включая 5 новых рыбацких) и Бестиарий
  assert.equal(balance.ACHIEVEMENTS.length, 15, 'Должно быть ровно 15 достижений');
  for (const sp of balance.FISH_SPECIES) {
    st.addCaughtFish(sp.id, sp.weightRange[1], sp.fishValue);
  }
  for (let i = 0; i < 10; i++) st.addCaughtFish('perch', 1.2, 1);
  st.state.stats.fishPiesBaked = 10;
  const newly = st.checkAchievements(0, 0);
  const ids = new Set(st.state.unlockedAchievements);
  for (const achId of ['first_catch', 'angler_15', 'lake_expert', 'golden_carp_trophy', 'fish_pie_chef']) {
    assert.ok(ids.has(achId), `Достижение ${achId} должно разблокироваться`);
  }
  assert.ok(newly.length >= 5);
  assert.equal(st.state.fishing.bestWeightBySpecies.golden_carp, 6.8);
}

// === v3.3.0: Категория В — Увеличенный Рюкзак и +1 слот прицепа за каждые 3 уровня Рюкзака ===
{
  // Проверяем точную кривую вместимости рюкзака (25 + 38*L + 7.5*L^2)
  const expectedCaps = [
    [0, 25], [1, 70], [2, 131], [3, 206], [4, 297], [5, 402], [6, 523], [9, 974], [12, 1561]
  ];
  for (const [lvl, exp] of expectedCaps) {
    assert.equal(balance.getBackpackCapacity({ backpack: lvl }, 'rusty_scythe'), exp, `Backpack lv${lvl} should be ${exp}`);
  }

  // Синергия с прицепом: +1 слот каждые 3 уровня рюкзака (макс +4 на lv12 -> до 16 тюков)
  assert.equal(balance.getBackpackTrailerBonus({ backpack: 0 }), 0);
  assert.equal(balance.getBackpackTrailerBonus({ backpack: 2 }), 0);
  assert.equal(balance.getBackpackTrailerBonus({ backpack: 3 }), 1);
  assert.equal(balance.getBackpackTrailerBonus({ backpack: 6 }), 2);
  assert.equal(balance.getBackpackTrailerBonus({ backpack: 9 }), 3);
  assert.equal(balance.getBackpackTrailerBonus({ backpack: 12 }), 4);

  assert.equal(balance.getTrailerBaleCapacity({ baleTrailer: 0, backpack: 12 }), 0, 'Без прицепа бонус не даёт слоты');
  assert.equal(balance.getTrailerBaleCapacity({ baleTrailer: 1, backpack: 3 }), 9);
  assert.equal(balance.getTrailerBaleCapacity({ baleTrailer: 2, backpack: 12 }), 16);

  // Миграция сохранения с 16 тюками в прицепе не должна обрезать их до 12
  const mig16 = gameStateMod.migrateSaveData({
    version: balance.CURRENT_SCHEMA_VERSION,
    upgrades: { baleTrailer: 2, backpack: 12 },
    trailerBales: { mini_tractor: Array(16).fill(45), combine_harvester: Array(16).fill(85) }
  });
  assert.equal(mig16.ok, true);
  assert.equal(mig16.state.trailerBales.mini_tractor.length, 16);
  assert.equal(mig16.state.trailerBales.combine_harvester.length, 16);
}

// === v3.3.0: Категория Г — Динамическая погода, настройки и бонус редкой рыбы в дождь ===
{
  assert.equal(balance.GAME_VERSION, '4.1.1', 'Версия должна быть 4.0.0');
  const defCfg = graphics.createDefaultSettings();
  assert.equal(defCfg.weatherMode, 'auto', 'По умолчанию погода в режиме auto');

  // Проверяем бонус дождя (+20% к редкой/эпической/легендарной рыбе)
  const rngSamples = 2000;
  let rareClear = 0;
  let rareRain = 0;
  for (let i = 0; i < rngSamples; i++) {
    const r = (i + 0.5) / rngSamples;
    const spClear = balance.rollFishSpecies(() => r, 0, 0);
    const spRain = balance.rollFishSpecies(() => r, 0, 0.20);
    if (spClear.rarity !== 'common') rareClear++;
    if (spRain.rarity !== 'common') rareRain++;
  }
  assert.ok(rareRain > rareClear, `В дождь редкая рыба должна выпадать чаще (${rareRain} > ${rareClear})`);

  const { FishingSystem: RainFS } = await import(toDataUrl('js/systems/FishingSystem.js', (src) => src.replace('../config/balance.js', balanceDataUrl)));
  const fsRain = new RainFS();
  fsRain.setWeatherRain(true);
  assert.equal(fsRain.isRaining, true);
  fsRain.setWeatherRain(false);
  assert.equal(fsRain.isRaining, false);
}

// === v3.4.0: Категория А — Финал «Золотой триумф», Кубок, гирлянды, флюгер и 3D-фейерверки ===
{
  const stFinale = new gameStateMod.GameStateStore();
  assert.equal(stFinale.isFinaleReady(), false, 'В начале игры финал не готов');

  stFinale.state.barn.stage = 4;
  stFinale.state.barn.modules = balance.BARN_MODULES.map((m) => m.id);
  stFinale.state.ownedTools.push('combine_harvester');
  assert.equal(stFinale.isFinaleReady(), true, 'С амбаром 4, всеми модулями и комбайном финал готов');

  stFinale.markFinaleCelebrated();
  assert.equal(stFinale.isFinaleReady(), false, 'Повторно в том же сезоне финал не запускается');

  const prevCoins = stFinale.state.coins;
  const resFin = stFinale.enterNextSeasonFromFinale();
  assert.equal(resFin.ok, true);
  assert.equal(resFin.newSeason, 2, 'Переход из финала открывает Сезон 2');
  assert.ok(stFinale.state.coins > prevCoins, 'За финал выдаётся сезонная награда');
  assert.equal(stFinale.isFinaleReady(), false, 'После празднования финала в новом сезоне не должно быть бесконечного повторного запуска');
  // Изоляция соло-сохранения при выходе из коопа: finaleCelebratedSeason не должен протекать от хоста
  const soloGuest = new gameStateMod.GameStateStore();
  soloGuest.state.finaleCelebratedSeason = 0;
  const soloBackupFin = soloGuest.captureSoloFarmBackup();
  soloGuest.state.finaleCelebratedSeason = 3;
  soloGuest.restoreSoloFarmBackup(soloBackupFin);
  assert.equal(soloGuest.state.finaleCelebratedSeason, 0, 'restoreSoloFarmBackup должен восстанавливать finaleCelebratedSeason соло-фермы');


}


// --- v3.6.0: Детализированный солнечный пляж, живая вода, аксессуары и фикс стогов сена ---
{
  const beachSrc = fs.readFileSync(new URL('../js/world/BeachLake350.js', import.meta.url), 'utf8');
  assert.ok(beachSrc.includes('export function buildBeachAndLake350('), 'BeachLake350.js должен экспортировать buildBeachAndLake350');
  assert.ok(beachSrc.includes('export function evalLivingWaterY('), 'BeachLake350.js должен экспортировать evalLivingWaterY');
  assert.ok(beachSrc.includes('buildDetailedBeachPillow350'), 'BeachLake350.js должен содержать новую прямоугольную подушку');
  assert.ok(beachSrc.includes('buildDetailedSunglasses350'), 'BeachLake350.js должен содержать новые очки Wayfarer');
  assert.ok(beachSrc.includes('buildDetailedTropicalDrink350'), 'BeachLake350.js должен содержать новый коктейль-лимонад');
  assert.ok(beachSrc.includes('buildDetailedSandcastle350'), 'BeachLake350.js должен содержать детализированный песочный замок');
  assert.ok(beachSrc.includes('buildPierLanternPost350'), 'BeachLake350.js должен содержать детализированный фонарный столб');

  // Проверяем, что ни один стог сена не попадает в LAKE_ZONE
  const fwSrc = fs.readFileSync(new URL('../js/world/FarmWorld.js', import.meta.url), 'utf8');
  assert.ok(fwSrc.includes('buildBeachAndLake350'), 'FarmWorld должен использовать BeachLake350');
  assert.ok(!fwSrc.includes('[50, 48]'), 'Старый стог сена [50, 48] в озере должен быть убран');
  assert.ok(fwSrc.includes('lakeClearR'), 'Должна быть защита от спавна стогов сена в LAKE_ZONE');

  // Проверяем наличие WebP-текстур v3.6.0 на диске
  const texDir = new URL('../assets/textures/v300/', import.meta.url);
  for (const fn of [
    'reeds350_t1.webp', 'lantern350_t1.webp', 'sand350_t1.webp',
    'bprops350_t1.webp', 'towel350_t1.webp', 'towel350_t7.webp', 'towel350_t8.webp',
    'water350_t1.webp', 'water350_t7.webp'
  ]) {
    assert.ok(fs.existsSync(new URL(fn, texDir)), `Текстура ${fn} должна существовать`);
  }
}

// --- v3.6.0: Статические проверки баскетбольного кольца и пасхалки телика «Колос-310» ---
{
  // Проверяем наличие WebP-текстур баскетбольного кольца v3.6.0 на диске
  const texDir = new URL('../assets/textures/v300/', import.meta.url);
  for (let i = 1; i <= 6; i++) {
    const fn = `hoop360_t${i}.webp`;
    assert.ok(fs.existsSync(new URL(fn, texDir)), `Текстура ${fn} должна существовать`);
  }

  // Проверяем, что в main.js подключён onBaleBasketballScore без выдачи монет
  const mainSrc = fs.readFileSync(new URL('../js/main.js', import.meta.url), 'utf8');
  assert.ok(mainSrc.includes('farmWorld.onBaleBasketballScore'), 'main.js должен обрабатывать onBaleBasketballScore');
}

// --- v3.7.0: Статические проверки всех 38 WebP-текстур и интеграции новых моделей ---
{
  const texDir370 = new URL('../assets/textures/v370/', import.meta.url);
  const expectedCounts = [
    ['booth370', 8],
    ['chest370', 4],
    ['mill370', 8],
    ['lantern370', 5],
    ['bale370', 5],
    ['castle370', 4],
    ['fauna370', 4],
  ];
  for (const [prefix, count] of expectedCounts) {
    for (let i = 1; i <= count; i++) {
      const fn = `${prefix}_t${i}.webp`;
      assert.ok(fs.existsSync(new URL(fn, texDir370)), `Текстура v3.7.0 ${fn} должна существовать`);
    }
  }
  const psSrc = fs.readFileSync(new URL('../js/world/ParticleSystem.js', import.meta.url), 'utf8');
  assert.ok(psSrc.includes('spawnSandBurst('), 'ParticleSystem должен содержать spawnSandBurst');
}


// --- v3.7.1: Регрессионные проверки 3 исправленных багов ---
{
  const outlineSrc = fs.readFileSync(new URL('../js/render/OutlineHelper.js', import.meta.url), 'utf8');
  assert.ok(outlineSrc.includes('outlineThickness'), 'OutlineHelper должен поддерживать индивидуальную толщину обводки (outlineThickness)');

  const hub370Src = fs.readFileSync(new URL('../js/world/HubModels370.js', import.meta.url), 'utf8');
  assert.ok(hub370Src.includes('const cogThin = 0.010;'), 'Шестерёнки мельницы должны иметь тонкую обводку 0.010');
  assert.ok(hub370Src.includes('ironBand.userData.noOutline = true;'), 'Мелкие элементы шестерёнок не должны заливаться чёрной обводкой');

  const mainSrc = fs.readFileSync(new URL('../js/main.js', import.meta.url), 'utf8');
  assert.ok(mainSrc.includes('const candBale = !tool.isVehicle ? farmWorld.findNearestBale'), 'Ближайший тюк должен проверяться даже внутри зон станций');
  assert.ok(mainSrc.includes('shouldPickBale'), 'Приоритет подбора тюка внутри зоны станции должен быть активен');

  const uiSrc = fs.readFileSync(new URL('../js/ui/UIManager.js', import.meta.url), 'utf8');
  assert.ok(uiSrc.includes('body.fishing-active #mobile-controls'), 'Мобильные контролы должны скрываться во время рыбалки');
  assert.ok(uiSrc.includes('clamp(118px, 46vh, 185px)'), 'Шкала рыбалки должна быть адаптивной под компактный мобильный ландшафт');
}


// --- v3.8.0: Проверка оптимизации (батчинг статики, квантизация обводок, сохранение vertexColors) ---
{
  const batchSrc = fs.readFileSync(new URL('../js/render/StaticBatcher.js', import.meta.url), 'utf8');
  assert.ok(batchSrc.includes("geo.attributes.color"), 'StaticBatcher должен сохранять vertexColors при склейке');

  const outSrc = fs.readFileSync(new URL('../js/render/OutlineHelper.js', import.meta.url), 'utf8');
  assert.ok(outSrc.includes('_quantizeThickness('), 'OutlineHelper должен квантизовать толщины обводки для уменьшения числа шейдеров');

  const fwSrc = fs.readFileSync(new URL('../js/world/FarmWorld.js', import.meta.url), 'utf8');
  assert.ok(fwSrc.includes('mergeStaticGroupByMaterial(boothGroup,'), 'Стенд трофеев должен быть сбатчен');
  assert.ok(fwSrc.includes('mergeStaticGroupByMaterial(millBuilt.group,'), 'Статика мельницы должна быть сбатчена');
  assert.ok(fwSrc.includes('mergeStaticGroupByMaterial(built.intactGroup,'), 'Песочный замок должен быть сбатчен');
}


// --- v3.9.5: Проверка 3D-просмотрщика артефактов и описаний ---
{
  for (const art of balance.ARTIFACTS) {
    assert.ok(typeof art.description === 'string' && art.description.length >= 30, `У артефакта ${art.id} должно быть описание`);
  }
  const avSrc = fs.readFileSync(new URL('../js/ui/ArtifactViewer3D.js', import.meta.url), 'utf8');
  assert.ok(avSrc.includes('export class ArtifactViewer3D'), 'ArtifactViewer3D должен экспортироваться');
  assert.ok(avSrc.includes('buildArtifact300'), 'ArtifactViewer3D должен строить 3D-модель через buildArtifact300');
  assert.ok(avSrc.includes('art-viewer-close'), 'ArtifactViewer3D должен иметь кнопку закрытия справа сверху');

  const uiSrc = fs.readFileSync(new URL('../js/ui/UIManager.js', import.meta.url), 'utf8');
  assert.ok(uiSrc.includes('onInspectArtifact'), 'UIManager должен вызывать onInspectArtifact при клике на найденный артефакт');
}


// --- v3.9.5: Этап 2 (детализированный тюк в руках, прицел только при зажатии, точная дуга, попадание в кольцо) ---
{
  const fpSrc = fs.readFileSync(new URL('../js/systems/FirstPersonRig.js', import.meta.url), 'utf8');
  assert.ok(fpSrc.includes('textures370 = null'), 'FirstPersonRig должен принимать textures370 для детализированного тюка');
  assert.ok(fpSrc.includes("createMatFactory((opts) => this._mat(opts), 'bale370')"), 'Тюк в руках должен использовать текстуры bale370');
  assert.ok(fpSrc.includes('new THREE.LatheGeometry(profile, 22)'), 'Тюк в руках должен строиться скульптурной LatheGeometry');

  const mainSrc = fs.readFileSync(new URL('../js/main.js', import.meta.url), 'utf8');
  assert.ok(mainSrc.includes('if (isChargingThrow) {') && mainSrc.includes('farmWorld.clearThrowArcPreview();'), 'Прицел броска должен рисоваться только при удержании кнопки броска');
  assert.ok(mainSrc.includes('farmWorld.textures370'), 'main.js должен передавать farmWorld.textures370 в FirstPersonRig');

  const fwSrc = fs.readFileSync(new URL('../js/world/FarmWorld.js', import.meta.url), 'utf8');
  assert.ok(fwSrc.includes("isl.id === 'basketball_hoop'"), 'FIELD_ISLANDS не должен блокировать летящий тюк вокруг баскетбольного кольца');
  assert.ok(fwSrc.includes('baleR: 0.18'), 'Препятствие столба кольца должно иметь уменьшенный радиус baleR для тюков');
  assert.ok(fwSrc.includes('slot._hoopScored = false;'), 'launchThrownBale должен сбрасывать флаг _hoopScored');
}


// --- v3.9.5: Этап 3 (коллизии 5 фонарных столбов, компактный OBB магазина и стенда трофеев, аудит рыбалки) ---
{
  const fwSrc = fs.readFileSync(new URL('../js/world/FarmWorld.js', import.meta.url), 'utf8');
  assert.ok(fwSrc.includes("kind: 'lantern'"), 'Фонарные столбы должны иметь физическую коллизию');
  assert.ok(fwSrc.includes("kind: 'shop'") && fwSrc.includes('hx: 2.05'), 'Магазин должен иметь компактную OBB-коллизию');
  assert.ok(fwSrc.includes("kind: 'artifacts'") && fwSrc.includes('hz: 0.72'), 'Лавка со статуэтками должна иметь компактную OBB-коллизию');
  assert.ok(fwSrc.includes('pushOutObb'), 'resolvePlayerCollision должен поддерживать OBB-коллизии');

  const mainSrc = fs.readFileSync(new URL('../js/main.js', import.meta.url), 'utf8');
  assert.ok(mainSrc.includes("kind === 'fish_catch'"), 'Кооператив должен синхронизировать выловленную рыбу');
}


// --- v3.9.5: Этап 4 (GPU-оптимизация под Mali-G57 / Infinix Hot 50 без потери качества) ---
{
  const rfSrc = fs.readFileSync(new URL('../js/render/RendererFactory.js', import.meta.url), 'utf8');
  assert.ok(rfSrc.includes('createLegacyWebGLRenderer(Boolean(antialias))'), 'RendererFactory должен передавать настройку antialias пользователя');
  assert.ok(rfSrc.includes('(isNodeRenderer || isMobile) ? THREE.PCFShadowMap'), 'Мобильный Legacy WebGL должен использовать быстрый PCFShadowMap');

  const mainSrc = fs.readFileSync(new URL('../js/main.js', import.meta.url), 'utf8');
  assert.ok(mainSrc.includes('isBudgetMobileGpu'), 'main.js должен учитывать Mali-G57/мобильные GPU в расчёте DPR');
  assert.ok(mainSrc.includes('const shInterval = isTouchDevice ? 0.16 : 0.042;'), 'Троттлинг shadowMap должен быть оптимизирован для мобильных');
  assert.ok(mainSrc.includes('const userMaxDpr = Math.max(0.75, Math.min(2.5, Number(cfg.maxDpr) || 1.5));'), 'main.js должен честно применять пользовательский ползунок чёткости (DPR)');
  assert.ok(mainSrc.includes('settings.adaptiveDpr'), 'Адаптивное снижение чёткости должно быть опциональным');
  assert.ok(mainSrc.includes('mobileShadowCap'), 'Мобильные GPU должны ограничивать shadowMapSize до 1024');
  assert.ok(mainSrc.includes('effParallaxPbr'), 'Бюджетные мобильные GPU должны отключать тяжёлый parallaxPbr');
  const fwSrcOpt = fs.readFileSync(new URL('../js/world/FarmWorld.js', import.meta.url), 'utf8');
  assert.ok(fwSrcOpt.includes('this.isMobile = Boolean(opts?.isMobile);'), 'FarmWorld должен сохранять флаг isMobile для мобильного отсечения');
  assert.ok(fwSrcOpt.includes('mergeStaticGroupByMaterial(model, { castShadowMinSize: 0.42, buildOutlineGeo: true });'), 'Амбар должен батчиться с объединённым контуром');

  const blSrc = fs.readFileSync(new URL('../js/world/BeachLake350.js', import.meta.url), 'utf8');
  assert.ok(blSrc.includes('if (!root.visible) return;'), 'BeachLake350.update должен пропускать пересчёт волн, когда озеро скрыто по дистанции');

  const wfSrc = fs.readFileSync(new URL('../js/world/WheatField.js', import.meta.url), 'utf8');
  assert.ok(wfSrc.includes('LOD_EDGE_FAR_MOBILE = 27') && wfSrc.includes('edgeDistSq > thresholdSq'), 'WheatField должен использовать краевую дистанцию LOD с гистерезисом');
  assert.ok(wfSrc.includes('createStubbleGeometry') && wfSrc.includes('this._addStubble(i)'), 'WheatField должен рендерить 3D-стерню вместо сплющенных колосьев');
  assert.ok(wfSrc.includes('addSimpleEar') && wfSrc.includes('geo.computeVertexNormals()'), 'WheatField LOD должен использовать скульптурные колосья с вычисленными нормалями');

  // v3.9.5: Детализированный декор хаба + исправление визуальных и HUD-багов
  const hdSrc = fs.readFileSync(new URL('../js/render/HubDecorModels395.js', import.meta.url), 'utf8');
  assert.ok(hdSrc.includes('buildFlowerBedPlanter395') && hdSrc.includes('buildFairFlagsGroup395') && hdSrc.includes('buildEveningGarlandsGroup395'), 'HubDecorModels395 должен экспортировать все 3 модели декора');
  assert.ok(hdSrc.includes('createHubDecorTextures395'), 'HubDecorModels395 должен создавать детализированные текстуры');
  assert.ok(fwSrcOpt.includes('this._hubFestivalPolesGrp') && fwSrcOpt.includes('millPlasterMat'), 'FarmWorld должен использовать общие столбы и приземлённые дальние мельницы');
  assert.ok(!fwSrcOpt.includes('addRing(-12.2, 2.2, 1.38, 6, false)'), 'У колодца не должно быть травы сквозь брусчатку');
  const uiSrc = fs.readFileSync(new URL('../js/ui/UIManager.js', import.meta.url), 'utf8');
  assert.ok(uiSrc.includes("replace(/^Срочно:\\s*/i, '')"), 'UIManager не должен дублировать слово Срочно в бейдже');
  assert.ok(mainSrc.includes('/^рынок\\b/i.test(mLbl)'), 'main.js не должен дублировать слово Рынок в тосте');
}

console.log('✅ All v3.9.5 unit + 3D smoke + static audit tests passed!');


// =========================================================================
// v4.0.0: СТАРТОВАЯ ВЕТРЯНАЯ МЕЛЬНИЦА, ПАСЕКА, МЁД И ЖИВОЙ РЫНОК
// =========================================================================
{
  const s4 = new gameStateMod.GameStateStore();
  assert.equal(s4.state.windmillStage, 0, 'Новая игра стартует с windmillStage = 0');
  assert.equal(s4.state.honeyInventory, 0, 'Стартовый запас мёда = 0');
  assert.equal(s4.state.apiary.hiveCount, 0, 'Стартовая пасека не куплена');

  // 1. Рецепты кроме Батона закрыты до 2-го этапа мельницы
  s4.state.coins = 50000;
  assert.equal(s4.buyOrSelectRecipe('sweet_karavay').reason, 'need_windmill');
  assert.equal(s4.buyOrSelectRecipe('honey_pie').reason, 'need_windmill');
  assert.equal(s4.buyOrSelectRecipe('fish_pie').reason, 'need_windmill');
  assert.equal(s4.buyOrSelectRecipe('country_loaf').ok, true);

  // 2. Поэтапная постройка мельницы: Stage 0 -> 1 -> 2
  assert.equal(s4.upgradeWindmill().reason, 'insufficient_materials');
  s4.state.materials = { timber: 5, bricks: 3, blueprints: 1 };
  const st1 = s4.upgradeWindmill();
  assert.equal(st1.ok, true);
  assert.equal(st1.stage, 1);
  assert.equal(s4.buyOrSelectRecipe('sweet_karavay').reason, 'need_windmill', 'На Этапе 1 рецепты ещё закрыты');
  const st2 = s4.upgradeWindmill();
  assert.equal(st2.ok, true);
  assert.equal(st2.stage, 2);
  assert.equal(s4.buyOrSelectRecipe('sweet_karavay').ok, true, 'После Этапа 2 Каравай открыт');
  assert.equal(s4.buyOrSelectRecipe('honey_pie').ok, true, 'После Этапа 2 Медовый пирог открыт');

  // 3. Медовый пирог НЕ печётся без мёда и его priceMult НЕ вырос (7.32)
  const hp = balance.getRecipeById('honey_pie');
  assert.equal(hp.priceMult, 7.32, 'Цена Медового пирога не должна расти');
  assert.equal(hp.honeyCost, 1, 'Медовый пирог требует 1 банку мёда');
  s4.state.bakeryHopperWheat = 300;
  const noHoneyBake = s4.stepBakery(20);
  assert.equal(noHoneyBake.loavesBaked, 0, 'Без мёда Медовый пирог не печётся');

  // 4. Пасека: покупка ульев, наполнение без AFK-накопления, сбор (прошёл=1, промазал=0 и сброс 90с)
  const h1 = s4.buyApiaryHive();
  assert.equal(h1.ok, true);
  assert.equal(h1.hiveCount, 1);
  s4.tickApiary(50, { hasFlowerBeds: false, clearedPercent: 0, isNightOrRain: false });
  assert.equal(s4.state.apiary.hives[0].ready, false);
  s4.tickApiary(500, { hasFlowerBeds: true, clearedPercent: 50, isNightOrRain: false });
  assert.equal(s4.state.apiary.hives[0].ready, true);
  assert.equal(s4.state.apiary.hives[0].progress, 90, 'В AFK прогресс не копится выше 90с');

  // Промах в мини-игре -> 0 банок и полный сброс на 0/90с
  const failRes = s4.resolveHiveHarvest(0, false);
  assert.equal(failRes.ok, true);
  assert.equal(failRes.harvested, false);
  assert.equal(failRes.honeyAdded, 0);
  assert.equal(s4.state.honeyInventory, 0);
  assert.equal(s4.state.apiary.hives[0].ready, false);
  assert.equal(s4.state.apiary.hives[0].progress, 0);

  // Повторное созревание и успешный сбор -> строго +1 банка мёда
  s4.tickApiary(95, {});
  assert.equal(s4.state.apiary.hives[0].ready, true);
  const okRes = s4.resolveHiveHarvest(0, true);
  assert.equal(okRes.ok, true);
  assert.equal(okRes.harvested, true);
  assert.equal(okRes.honeyAdded, 1);
  assert.equal(s4.state.honeyInventory, 1);

  // Теперь Медовый пирог печётся ровно 1 шт. и тратит 1 мёд
  const withHoneyBake = s4.stepBakery(20);
  assert.equal(withHoneyBake.loavesBaked, 1, 'С 1 банкой мёда испечётся ровно 1 Медовый пирог');
  assert.equal(s4.state.honeyInventory, 0, 'Мёд потрачен на выпечку');

  // 5. Живой рынок по рецептам: продажа снижает спрос на проданный рецепт и поднимает на остальные
  const beforeDemand = s4.state.recipeDemand.honey_pie;
  const beforeLoafDemand = s4.state.recipeDemand.country_loaf;
  const sold = s4.sellReadyBread();
  assert.ok(sold.coins > 0);
  assert.ok(s4.state.recipeDemand.honey_pie < beforeDemand, 'Спрос на проданный рецепт снизился');
  assert.ok(s4.state.recipeDemand.country_loaf > beforeLoafDemand, 'Спрос на остальные рецепты вырос');

  // 6. Ребаланс экономики: потолок пекарни на Lv10 заметно приглушён (нет x820 инфляции)
  const maxBread = balance.getBreadSellPrice({ breadValue: 10 });
  const maxBatch = balance.getOvenBatchLoaves({ ovenBatch: 8 });
  assert.ok(maxBread <= 20, `Базовая цена хлеба на Lv10 должна быть умеренной (got ${maxBread})`);
  assert.equal(maxBatch, 5, 'Макс партия печи на Lv8 = 5 шт.');

  // 7. v4.0.1 регресс-проверка: никаких необъявленных weatherSystem в main.js и ctx.roundRect в ApiaryModels400
  const mainJsSrc = fs.readFileSync(path.join(rootDir, 'js/main.js'), 'utf8');
  assert.ok(!/\bweatherSystem\b/.test(mainJsSrc), 'js/main.js не должен ссылаться на необъявленный weatherSystem');
  assert.ok(/weatherState\.rainIntensity/.test(mainJsSrc), 'js/main.js должен использовать weatherState.rainIntensity');
  const apiaryModelSrc = fs.readFileSync(path.join(rootDir, 'js/render/ApiaryModels400.js'), 'utf8');
  assert.ok(!/ctx\.roundRect\s*\(/.test(apiaryModelSrc), 'ApiaryModels400.js не должен полагаться на ctx.roundRect');

  // 8. v4.1.0 Мультиплеер: проверка отсутствия дюпа монет, сохранности личной удочки/снастей, реконнекта и синхронизации
  const hostStore = new gameStateMod.GameStateStore();
  hostStore.state.coins = 500;
  hostStore.state.bakeryReadyLoaves = 5;
  hostStore.state.bakeryReadyByRecipe = { country_loaf: 5, sweet_karavay: 0, honey_pie: 0, fish_pie: 0 };
  const hostCoinsBefore = hostStore.state.coins;
  const guestSellRes = hostStore.sellReadyBread({ creditCoins: false });
  assert.ok(guestSellRes.coins > 0, 'Продажа гостя должна вернуть монеты для sell_grant');
  assert.equal(hostStore.state.coins, hostCoinsBefore, 'При продаже гостя монеты НЕ должны начисляться хосту');
  assert.equal(hostStore.state.bakeryReadyLoaves, 0, 'Хлеб с прилавка хоста списан');

  // Личная удочка и снасти гостя НЕ теряются при изоляции/восстановлении soloFarmBackup
  const guestStore = new gameStateMod.GameStateStore();
  guestStore.state.coins = 5000;
  const soloBackup = guestStore.captureSoloFarmBackup();
  assert.equal(guestStore.state.fishing.rodOwned, false);
  const rodRes = guestStore.buyFishingRod();
  assert.equal(rodRes.ok, true);
  const tackRes = guestStore.buyFishingTackle('reel');
  assert.equal(tackRes.ok, true);
  const isolated = guestStore.buildIsolatedSoloSave(soloBackup);
  assert.equal(isolated.fishing.rodOwned, true, 'Купленная в коопе удочка должна сохраняться в личном сейве гостя');
  assert.equal(isolated.fishing.tackle.reel, 1, 'Купленные в коопе снасти должны сохраняться в личном сейве гостя');
  guestStore.restoreSoloFarmBackup(soloBackup);
  assert.equal(guestStore.state.fishing.rodOwned, true, 'После выхода из коопа удочка гостя остаётся при нём');

  // CoopSession: реконнект хоста с новым playerId, markDisconnected и синхронизация пасеки/замка/регенерации
  const hostOut = [];
  const guestOut = [];
  let apiaryResult = null;
  let regrowGot = null;
  let sandcastleGot = null;
  const hSess = new coopMod.CoopSession({
    playerId: 'host_1',
    playerName: 'Host',
    isHost: true,
    roomCode: 'TEST',
    sendFn: (m) => hostOut.push(m),
    handlers: {
      onBuildFullSnapshot: () => ({ windmillStage: 2, season: 1 }),
      onRemoteApiaryHarvestRequest: (idx, ok) => ({ ok: true, harvested: ok, totalHoney: ok ? 1 : 0 }),
      onRemoteSandcastleState: (intact) => { sandcastleGot = intact; }
    }
  });
  const gSess = new coopMod.CoopSession({
    playerId: 'guest_1',
    playerName: 'Guest',
    isHost: false,
    roomCode: 'TEST',
    sendFn: (m) => guestOut.push(m),
    handlers: {
      onApiaryHarvestResult: (r) => { apiaryResult = r; },
      onRemoteFieldRegrow: (idxs) => { regrowGot = idxs; }
    }
  });
  hSess.markConnected();
  gSess.markConnected();
  // Доставляем host_hello и join_req
  for (const m of hostOut.splice(0)) gSess.handleMessage(m);
  for (const m of guestOut.splice(0)) hSess.handleMessage(m);
  for (const m of hostOut.splice(0)) gSess.handleMessage(m);
  assert.equal(gSess.hostId, 'host_1');

  // Хост перезашёл с новым playerId = 'host_2' -> гость обязан переключиться на 'host_2'
  gSess.handleMessage({ k: 'host_hello', pid: 'host_2', name: 'Host' });
  assert.equal(gSess.hostId, 'host_2', 'Гость должен принимать нового хоста после перезахода хоста');

  // Проверка harvest пасеки, регенерации и песочного замка
  gSess.hostId = 'host_1';
  gSess.requestApiaryHarvest(0, true);
  for (const m of guestOut.splice(0)) hSess.handleMessage(m);
  for (const m of hostOut.splice(0)) gSess.handleMessage(m);
  assert.ok(apiaryResult && apiaryResult.harvested && apiaryResult.totalHoney === 1, 'Сбор мёда гостем синхронизируется через хоста');

  hSess.sendFieldRegrow([10, 20, 30]);
  for (const m of hostOut.splice(0)) gSess.handleMessage(m);
  assert.deepEqual(regrowGot, [10, 20, 30], 'Отросшая пшеница синхронизируется к гостю');

  gSess.sendSandcastleState(false);
  for (const m of guestOut.splice(0)) hSess.handleMessage(m);
  assert.equal(sandcastleGot, false, 'Слом песочного замка доходит до хоста');

  gSess.markDisconnected();
  assert.equal(gSess.connected, false, 'markDisconnected обязан сбрасывать connected=false');

  console.log('PASS: v4.1.0 Multiplayer Overhaul + Windmill + Apiary + Live Market + Economy Rebalance!');
}

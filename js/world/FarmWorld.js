// 3D-мир «Золотая Жатва» v1.4.0:
// - Пекарня с живой анимацией бункера, мельницы, 2 зацепляющихся шестерёнок и жёлоба зерна
// - Доска достижений в хабе (3D-стенд на севере двора, взаимодействие по [E] / кнопке)
// - Детализация хаба: указатель, деревянный колодец с ведром, телега с сеном
// - Объёмная крона деревьев, кустов и подсолнухов по периметру поля (инстансинг для высокого FPS)
// - Редкие полевые находки (сундуки с монетами в пшенице)
// - Настоящие 3D-тюки сена, вылетающие сзади комбайна на поле для ручного подбора

import { createTextures280 } from '../render/CartoonTextures280.js';
import { createTextures290 } from '../render/CartoonTextures290.js';
import { createTextures300 } from '../render/CartoonTextures300.js';
import { createTextures370 } from '../render/CartoonTextures370.js';
import { buildTrophyBooth370, buildRemasteredWindmill370, buildHubLantern370 } from './HubModels370.js';
import { buildFieldChest370, buildFieldHayBale370, buildDestructibleSandcastle370, buildFieldCrow370, buildButterfly370 } from './FieldModels370.js';
import { buildBeachAndLake350 } from './BeachLake350.js';
import { buildBasketballHoop360, createTvScoreboard360 } from './BasketballHoop360.js';
import { buildHubClock452 } from './HubClock452.js';
import { buildMailbox470 } from './Mailbox470.js';
import { buildObservatory460 } from './Observatory460.js';
import { OBSERVATORY_ZONE } from '../config/observatoryConfig.js';
import { mergeStaticGroupByMaterial, freezeStaticMatrices } from '../render/StaticBatcher.js';
import {
  createHubDecorTextures395,
  buildFlowerBedPlanter395,
  buildFestivalPole395,
  buildFairFlagsGroup395,
  buildEveningGarlandsGroup395
} from '../render/HubDecorModels395.js';
import { buildNrg500_300, buildShop300, buildWell300 } from './Models300.js';
import { createDrumKitTextures420, buildVintageDrumKit420, applyDrumKitAnimPose, setDrumKitActiveSticks } from '../render/DrumKitModels420.js';
import { createAmpTextures440, buildVintageAmpStack440, applyAmpAnimPose } from '../render/AmpModels440.js';
import { createGuitarTextures440, buildTelecasterOnStand440 } from '../render/GuitarModels440.js';
import {
  createShootingGalleryTextures450,
  buildShootingGallery450,
  updateShootingGallery450,
  resetShootingGalleryTargets450,
  ringGalleryBell450
} from '../render/ShootingGalleryModels450.js';
import { createApiaryTextures400, buildBeehivePavilion400 } from '../render/ApiaryModels400.js';
import { buildWindmillStage0_400, buildWindmillStage1_400 } from '../render/WindmillStages400.js';
import { buildArtifact300 } from './Artifacts300.js';
import { buildFishermanChair310, buildBeerCooler310, buildFishingRod3States310, buildFishPie310 } from './Models310.js';
import { buildGoldenTrophyModel, buildFestiveGarlandsModel, buildGoldenWeathervaneModel } from './FinaleModels340.js';
import {
  buildSignpost290,
  buildChairWithRadio290,
  buildRemodeledCartWithTv290
} from './Models290.js';
import { BALE_PHYSICS, stepBalePhysics, stepBaleHoopInteraction, predictBaleTrajectory } from '../systems/BalePhysics.js';
import {
  buildScarecrow280,
  buildHubFenceRing280,
  buildAchievementsBoard280,
  buildTractor280,
  applyTractorPaint280,
  buildCombine280,
  applyCombinePaint280,
  buildTrailer280
} from './Models280.js';
import * as THREE from 'three';
import { getVehiclePaintById } from '../config/balance.js';
import { createCartoonSkyMaterial, createCartoonTerrainMaterial, createCartoonMaterial, setGlobalParallaxPbr } from '../render/TSLShaders.js';
import { createSignTexture } from '../render/CartoonTextures.js';
import {
  buildBarn,
  buildConstructionMaterials,
  buildCultivatorAttachment,
  buildBalerAttachment
} from './NewModels270.js';

export const WORLD_RADIUS = 86;
export const HUB_CLEAR_RADIUS = 14.8;

export const FIELD_ISLANDS = [
  { id: 'old_oak', x: -42, z: -34, clearRadius: 6.2, collisionRadius: 3.1 },
  { id: 'stone_boundary', x: 44, z: -28, clearRadius: 5.6, collisionRadius: 2.7 },
  { id: 'field_pump', x: -8, z: 48, clearRadius: 5.4, collisionRadius: 2.6 },
  { id: 'fishing_lake', x: 56, z: 48, clearRadius: 15.8, collisionRadius: 0 },
  { id: 'basketball_hoop', x: 1.6, z: 15.6, clearRadius: 2.8, collisionRadius: 0.72 },
  { id: 'apiary_meadow', x: -60, z: -50, clearRadius: 8.2, collisionRadius: 0 },
  { id: 'shooting_gallery', x: -15.4, z: 13.8, clearRadius: 6.6, collisionRadius: 0 },
  { id: 'observatory_hill', x: OBSERVATORY_ZONE.x, z: OBSERVATORY_ZONE.z, clearRadius: OBSERVATORY_ZONE.clearRadius, collisionRadius: 0 }
];
export { OBSERVATORY_ZONE };

export const APIARY_ZONE = {
  x: -60,
  z: -50,
  clearRadius: 8.2,
  interactRadius: 5.2
};

export const LAKE_ZONE = {
  x: 56,
  z: 48,
  waterRadius: 9.8,
  shoreRadius: 14.6,
  pierOriginX: 48.2,
  pierOriginZ: 40.4
};

export const HUB_STATIONS = {
  bakery: {
    id: 'bakery',
    name: 'Пекарня-мельница',
    pos: new THREE.Vector3(-6.8, 0, -5.8),
    interactPos: new THREE.Vector3(-4.4, 0, -2.0),
    interactRadius: 5.0
  },
  shop: {
    id: 'shop',
    name: 'Магазин фермера',
    pos: new THREE.Vector3(6.8, 0, -5.8),
    interactPos: new THREE.Vector3(4.9, 0, -2.2),
    interactRadius: 4.8
  },
  achievements: {
    id: 'achievements',
    name: 'Доска достижений',
    pos: new THREE.Vector3(0, 0, -9.6),
    interactPos: new THREE.Vector3(0, 0, -7.2),
    interactRadius: 3.6
  },
  artifacts: {
    id: 'artifacts',
    name: 'Витрина коллекционера',
    pos: new THREE.Vector3(10.8, 0, -1.2),
    interactPos: new THREE.Vector3(7.5, 0, -0.6),
    interactRadius: 3.8
  },
  parkedTractor: {
    id: 'parked_tractor',
    toolId: 'mini_tractor',
    name: 'Мини-трактор «Пахарь»',
    pos: new THREE.Vector3(-10.2, 0, 5.4),
    interactRadius: 3.6
  },
  parkedCombine: {
    id: 'parked_combine',
    toolId: 'combine_harvester',
    name: 'Комбайн «Колос-3000»',
    pos: new THREE.Vector3(10.2, 0, 5.4),
    interactRadius: 4.4
  },
  barn: {
    id: 'barn',
    name: 'Амбар фермера',
    pos: new THREE.Vector3(0, 0, -24.5),
    interactPos: new THREE.Vector3(0, 0, -16.6),
    interactRadius: 4.0
  },
  barnWorkbench: {
    id: 'barn_workbench',
    name: 'Верстак в амбаре',
    pos: new THREE.Vector3(-4.5, 0.42, -23.5),
    interactPos: new THREE.Vector3(-3.0, 0.42, -23.5),
    interactRadius: 2.5
  },
  barnDrumKit: {
    id: 'barn_drum_kit',
    name: 'Винтажная ударная установка',
    pos: new THREE.Vector3(3.85, 0.42, -22.25),
    interactPos: new THREE.Vector3(2.55, 0.42, -22.15),
    interactRadius: 2.3
  },
  barnAmp: {
    id: 'barn_amp',
    name: 'Усилитель HARVEST 100',
    pos: new THREE.Vector3(4.55, 0.42, -24.85),
    interactPos: new THREE.Vector3(4.05, 0.42, -24.15),
    interactRadius: 2.1
  },
  radio: {
    id: 'radio',
    name: 'Радио «Колос-FM»',
    pos: new THREE.Vector3(-11.7, 0, -3.7),
    interactPos: new THREE.Vector3(-10.8, 0, -2.1),
    interactRadius: 3.1
  },
  hubClock: {
    id: 'hub_clock',
    name: 'Уличный будильник «Колос»',
    pos: new THREE.Vector3(3.1, 0, -8.3),
    interactPos: new THREE.Vector3(2.5, 0, -6.9),
    interactRadius: 2.9,
    rotY: -0.35
  },
  mailbox: {
    id: 'mailbox',
    name: 'Почтовый ящик',
    pos: new THREE.Vector3(-3.2, 0, 4.4),
    interactPos: new THREE.Vector3(-2.55, 0, 5.35),
    interactRadius: 2.9,
    rotY: 0.56
  },
  observatory: {
    id: 'observatory',
    name: 'Обсерватория «Звёздный Колос»',
    pos: new THREE.Vector3(OBSERVATORY_ZONE.x, 0, OBSERVATORY_ZONE.z),
    interactPos: new THREE.Vector3(OBSERVATORY_ZONE.interactPos.x, 0, OBSERVATORY_ZONE.interactPos.z),
    interactRadius: OBSERVATORY_ZONE.interactRadius,
    rotY: OBSERVATORY_ZONE.rotY
  },
  shootingGallery: {
    id: 'shooting_gallery',
    name: 'Ярмарочный тир «Меткий колос»',
    pos: new THREE.Vector3(-15.4, 0, 13.8),
    rotY: Math.PI * 0.72,
    interactPos: new THREE.Vector3(-12.9, 0, 11.3),
    interactRadius: 3.9
  },
  fishingChair1: {
    id: 'fishing_chair_1',
    seatIndex: 0,
    name: 'Стул рыбака №1',
    pos: new THREE.Vector3(49.1, 0.28, 43.0),
    interactPos: new THREE.Vector3(48.3, 0.28, 42.1),
    interactRadius: 2.9,
    yaw: Math.atan2(56 - 49.1, 48 - 43.0)
  },
  fishingChair2: {
    id: 'fishing_chair_2',
    seatIndex: 1,
    name: 'Стул рыбака №2 (кооп)',
    pos: new THREE.Vector3(51.1, 0.28, 41.1),
    interactPos: new THREE.Vector3(50.2, 0.28, 40.2),
    interactRadius: 2.9,
    yaw: Math.atan2(56 - 51.1, 48 - 41.1)
  }
};

const _tmpStart = new THREE.Vector3();
const _tmpEnd = new THREE.Vector3();
const _dummy = new THREE.Object3D();

const _shBox = new THREE.Box3();
const _shSz = new THREE.Vector3();
function enableShadowsRecursive(group, cast = true, receive = true, minCastSize = 0.24) {
  group.updateMatrixWorld(true);
  group.traverse((obj) => {
    if (obj.isMesh && !obj.userData.isOutline && !obj.userData.noShadow) {
      let allowCast = cast;
      if (allowCast && minCastSize > 0 && obj.geometry) {
        if (!obj.geometry.boundingBox) obj.geometry.computeBoundingBox();
        if (obj.geometry.boundingBox) {
          _shBox.copy(obj.geometry.boundingBox).applyMatrix4(obj.matrixWorld);
          _shBox.getSize(_shSz);
          if (Math.max(_shSz.x, _shSz.y, _shSz.z) < minCastSize) allowCast = false;
        }
      }
      obj.castShadow = allowCast;
      obj.receiveShadow = receive;
    }
  });
}

function buildCogwheel(radius, thickness, teeth, mat, darkMat) {
  const g = new THREE.Group();
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, thickness, 12), mat);
  disc.rotation.z = Math.PI / 2;
  g.add(disc);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.32, radius * 0.32, thickness * 1.35, 8), darkMat);
  hub.rotation.z = Math.PI / 2;
  g.add(hub);
  const toothGeo = new THREE.BoxGeometry(thickness * 0.92, radius * 0.34, radius * 0.24);
  for (let i = 0; i < teeth; i++) {
    const a = (i / teeth) * Math.PI * 2;
    const t = new THREE.Mesh(toothGeo, mat);
    t.position.set(0, Math.cos(a) * (radius + radius * 0.12), Math.sin(a) * (radius + radius * 0.12));
    t.rotation.x = a;
    g.add(t);
  }
  return g;
}

export class FarmWorld {
  constructor(scene, rendererCtx, textures, outlineMgr, opts = {}) {
    this.isMobile = Boolean(opts?.isMobile);
    this.scene = scene;
    this.rendererCtx = rendererCtx;
    this.textures = textures;
    this.outlineMgr = outlineMgr;

    this.root = new THREE.Group();
    this.scene.add(this.root);

    this.obstacles = [];
    this.clouds = [];
    this.stormClouds = [];
    this.stormCloudsGroup = new THREE.Group();
    this._rainIntensity = 0;
    this._cloudsUserVisible = true;
    this.bakeryGroup = null;
    this.ovenMouthMarker = null;
    this.windmillBlades = null;
    this.bakeryCog1 = null;
    this.bakeryCog2 = null;
    this.chuteGrainMesh = null;
    this.distantMillBlades = null;
    this.ovenGlowMesh = null;
    this.ovenLight = null;
    this.shopLight = null;
    this.hopperWheatMesh = null;
    this.breadLoafMeshes = [];
    this.breadLoafBounce = new Array(120).fill(0);
    this._activeRecipeId = 'country_loaf';
    this._pastryVariants = [];
    this.artifactShowcaseMeshes = {};
    this.hubDecorGroups = {};
    this.garlandBulbs = [];
    this.flyingLoaves = [];
    this.bakeryRing = null;
    this.shopRing = null;
    this.achievementsRing = null;
    this.skyBundle = null;
    this.terrainBundle = null;
    this.cloudsGroup = new THREE.Group();
    this._isSunset = false;
    this._eveningLevel = 0;

    this.bakeryTierGroups = { 1: null, 2: null, 3: null };
    this.shopTierGroups = { 1: null, 2: null };

    this.textures280 = createTextures280(4);
    this.textures290 = createTextures290();
    this.textures300 = createTextures300('3.7.0');
    this.textures370 = createTextures370('3.7.0');
    this.sandcastle = null;
    this.fieldCrows = [];
    this.butterflies = [];
    this._matCache = new Map();
    this._distanceCulledGroups = [];
    this._managedPointLights = [];
    this._cullAccum = 0;
    this._balePhysAccum = 0;
    this._radioObj = null;
    this._throwArcGroup = null;
    this._throwArcDots = [];
    this._throwLandingRing = null;
    this.hubFenceStyleGroups = {};
    this._parkedTractorObj = null;
    this._parkedCombineObj = null;
    this.parkedTractorGroup = null;
    this.parkedCombineGroup = null;
    this.trailers = { mini_tractor: null, combine_harvester: null };
    this.lanternLights = [];
    this.lanternGlowMeshes = [];
    this.parkedHeadlights = [];
    this.extraDistantBlades = [];
    this.dandelionClusters = [];

    this._contactShadowGeo = new THREE.PlaneGeometry(2, 2);
    this._contactShadowGeo.rotateX(-Math.PI / 2);
    this._contactShadowMat = new THREE.MeshBasicMaterial({
      map: this.textures.contactShadow || null,
      color: 0x1c1208,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1
    });

    // Редкие сундуки в пшенице и физические тюки от комбайна
    this.fieldTreasures = [];
    this.combineBales = [];

    this._buildSky();
    this._buildNightSky();
    this._buildTerrain();
    this._buildBakery();
    this._buildFlyingLoafPool();
    this._buildShop();
    this._buildAchievementsBoard();
    this._buildArtifactShowcase();
    this._buildHubDecor();
    this._buildHubDetails();
    this._buildParkedVehicles();
    this._buildBaleTrailers();
    this._buildHubFences();
    this._buildHubLanterns();
    this._buildHubProps();
    this._buildJunctionDetails();
    this._buildHubContactShadows();
    this.barnStage = -1;
    this.barnModulesKey = '';
    this.barnRoot = new THREE.Group();
    this.barnRoot.position.copy(HUB_STATIONS.barn.pos);
    this.root.add(this.barnRoot);
    this.barnRing = null;
    this.barnLanternLight = null;
    this.barnDrumKit = null;
    this._drumKitTextures = null;
    this._drumKitSeated = false;
    this._drumAnimTimers = {
      kick: 0, snare: 0, hat: 0, crash: 0,
      tom_high: 0, tom_mid: 0, tom_low: 0, ride: 0
    };
    this._parkedTractorAttachGroup = null;
    this._activeAttachmentId = 'none';
    this._buildBarnYard();
    this._buildShootingGallery();
    this.setBarnState(0, []);
    this._buildPerimeterLandmarks();
    this._buildPerimeterFoliage();
    this._buildFieldIslands();
    this._buildFishingLake();
    this._buildApiaryMeadow();
    this._buildScarecrows();
    this._buildDiegeticSigns();
    this._buildHayBales();
    this._buildFieldTreasures();
    this._buildDestructibleSandcastle();
    this._buildFauna();
    this._buildCombineBalePool();
    this._buildClouds();
    this._buildFinaleDecor();
    this.root.updateMatrixWorld(true);
    const _lp = new THREE.Vector3();
    this.root.traverse((obj) => {
      if (obj.isPointLight) {
        obj.getWorldPosition(_lp);
        this._managedPointLights.push({
          light: obj,
          x: _lp.x,
          z: _lp.z,
          maxDistSq: 36 * 36
        });
      }
    });
  }

  _mat(opts = {}) {
    const mapId = opts.map?.uuid || '';
    const key = `${opts.color ?? 0xffffff}|${mapId}|${opts.emissive ?? 0}|${opts.emissiveIntensity ?? 0}|${opts.rimColor ?? 0xfff2cc}|${opts.rimStrength ?? 0.22}|${opts.usePbr !== false ? 1 : 0}|${opts.side ?? THREE.FrontSide}`;
    if (this._matCache && this._matCache.has(key)) return this._matCache.get(key);
    const m = createCartoonMaterial(this.rendererCtx, this.textures, opts);
    if (this._matCache) this._matCache.set(key, m);
    return m;
  }

  _addContactShadow(parent, rx, rz, y = 0.035, x = 0, z = 0) {
    if (!this.textures.contactShadow) return null;
    const m = new THREE.Mesh(this._contactShadowGeo, this._contactShadowMat);
    m.scale.set(rx, 1, rz);
    m.position.set(x, y, z);
    m.userData.noOutline = true;
    m.userData.noShadow = true;
    parent.add(m);
    return m;
  }

  _buildHubContactShadows() {
    this._addContactShadow(this.root, 4.4, 4.2, 0.035, HUB_STATIONS.bakery.pos.x, HUB_STATIONS.bakery.pos.z);
    this._addContactShadow(this.root, 3.6, 2.7, 0.035, HUB_STATIONS.shop.pos.x, HUB_STATIONS.shop.pos.z);
    this._addContactShadow(this.root, 1.85, 1.85, 0.035, -12.2, 2.2);
    this._addContactShadow(this.root, 2.5, 1.4, 0.035, HUB_STATIONS.artifacts.pos.x, HUB_STATIONS.artifacts.pos.z);
    this._addContactShadow(this.root, 1.85, 2.25, 0.035, 4.6, 10.2);
    this._addContactShadow(this.root, 2.1, 1.2, 0.035, HUB_STATIONS.achievements.pos.x, HUB_STATIONS.achievements.pos.z);
    this._addContactShadow(this.root, 11.5, 8.5, 0.035, 0, -96);

    if (this.parkedTractorGroup) {
      this._addContactShadow(this.parkedTractorGroup, 2.0, 2.5, 0.035, 0, 0);
      this._attachParkedHeadlights(this.parkedTractorGroup, 0.55, 0.92, 1.65);
    }
    if (this.parkedCombineGroup) {
      this._addContactShadow(this.parkedCombineGroup, 2.8, 3.4, 0.035, 0, 0);
      this._attachParkedHeadlights(this.parkedCombineGroup, 0.92, 1.48, 2.35);
    }
  }

  _attachParkedHeadlights(parent, halfX, y, zFront) {
    const beamGeo = new THREE.ConeGeometry(1.15, 6.2, 10, 1, true);
    beamGeo.rotateX(-Math.PI * 0.5);
    const beamMat = new THREE.MeshBasicMaterial({
      color: 0xffe599,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide
    });
    const lensMat = new THREE.MeshBasicMaterial({ color: 0xfff3c4 });
    const lensGeo = new THREE.SphereGeometry(0.14, 8, 6);
    const grp = new THREE.Group();
    grp.visible = false;
    for (const sx of [-halfX, halfX]) {
      const lens = new THREE.Mesh(lensGeo, lensMat);
      lens.position.set(sx, y, zFront);
      lens.userData.noOutline = true;
      grp.add(lens);

      const cone = new THREE.Mesh(beamGeo, beamMat);
      cone.position.set(sx, y - 0.25, zFront + 3.1);
      cone.rotation.x = 0.08;
      cone.userData.noOutline = true;
      grp.add(cone);
    }
    parent.add(grp);
    this.parkedHeadlights.push({ group: grp, beamMat });
  }

  _buildHubLanterns() {
    const haloGeo = new THREE.SphereGeometry(0.55, 10, 8);

    const posts = [
      { x: HUB_STATIONS.bakery.pos.x + 2.8, z: HUB_STATIONS.bakery.pos.z + 3.1, rot: 0.4 },
      { x: HUB_STATIONS.shop.pos.x - 2.9, z: HUB_STATIONS.shop.pos.z + 2.6, rot: -0.4 },
      { x: -10.5, z: 3.4, rot: 0.7 },
      { x: HUB_STATIONS.achievements.pos.x - 2.0, z: HUB_STATIONS.achievements.pos.z + 1.2, rot: -0.2 },
      { x: 0.0, z: 12.2, rot: 0.0 }
    ];

    const allLanternBodies = new THREE.Group();
    const sharedHaloMat = new THREE.MeshBasicMaterial({
      color: 0xffc857,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    for (let i = 0; i < posts.length; i++) {
      const p = posts[i];
      const built = buildHubLantern370((opts) => this._mat(opts), this.textures370);
      const g = built.group;
      g.position.set(p.x, 0, p.z);
      g.rotation.y = p.rot;
      if (built.glassMat) built.glassMat.userData.noColorBatch = true;
      allLanternBodies.add(g);

      const cosR = Math.cos(p.rot), sinR = Math.sin(p.rot);
      const hx = p.x + 0.54 * cosR;
      const hz = p.z - 0.54 * sinR;

      const halo = new THREE.Mesh(haloGeo, sharedHaloMat);
      halo.position.set(hx, 2.34, hz);
      halo.userData.noOutline = true;
      halo.userData.noShadow = true;
      halo.matrixAutoUpdate = false;
      halo.updateMatrix();
      this.root.add(halo);

      const lampLight = new THREE.PointLight(0xffb347, 0, 14.5, 1.55);
      lampLight.position.set(hx, 2.15, hz);
      this.root.add(lampLight);
      this.lanternLights.push(lampLight);

      this._addContactShadow(this.root, 0.52, 0.52, 0.035, p.x, p.z);
      // v3.8.3: Физическая коллизия каждого фонарного столба в хабе
      this.obstacles.push({ x: p.x, z: p.z, r: 0.34, baleR: 0.22, kind: 'lantern' });

      this.lanternGlowMeshes.push({ glassMat: built.glassMat, haloMat: sharedHaloMat, halo, phase: i * 1.3 });
    }
    // v3.9.3: Объединяем все 5 фонарей хаба в 1 статический батч + 1 общую обводку (60 мешей -> ~8!)
    mergeStaticGroupByMaterial(allLanternBodies, { castShadowMinSize: 0.40, buildOutlineGeo: true });
    this.outlineMgr.addOutlineToGroup(allLanternBodies, 0.022);
    freezeStaticMatrices(allLanternBodies);
    this.root.add(allLanternBodies);
  }

  _buildHubProps() {
    const sackMat = this._mat({ color: 0xf4ead2 });
    const twineMat = this._mat({ color: 0x8f5b28 });
    const logMat = this._mat({ map: this.textures.wood, color: 0x8c562c });
    const logCutMat = this._mat({ color: 0xe6c896 });
    const crateMat = this._mat({ map: this.textures.wood, color: 0xc28647 });
    const appleMat = this._mat({ color: 0xe63946 });

    const bakeryProps = new THREE.Group();
    bakeryProps.position.set(HUB_STATIONS.bakery.pos.x, 0, HUB_STATIONS.bakery.pos.z);

    for (const [sx, sz, rot, sc] of [[2.85, 1.45, 0.25, 1.0], [3.42, 1.85, -0.35, 0.88], [3.05, 2.22, 0.12, 0.82]]) {
      const sack = new THREE.Group();
      sack.position.set(sx, 0, sz);
      sack.rotation.y = rot;
      sack.scale.setScalar(sc);
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.42, 9, 7), sackMat);
      body.scale.set(0.95, 1.18, 0.85);
      body.position.y = 0.42;
      sack.add(body);
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.11, 0.16, 7), sackMat);
      neck.position.y = 0.88;
      sack.add(neck);
      const tie = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.025, 5, 10), twineMat);
      tie.rotation.x = Math.PI / 2;
      tie.position.y = 0.82;
      sack.add(tie);
      bakeryProps.add(sack);
    }

    const logGeo = new THREE.CylinderGeometry(0.12, 0.13, 0.95, 7);
    logGeo.rotateZ(Math.PI / 2);
    for (let row = 0; row < 3; row++) {
      const count = 4 - row;
      for (let col = 0; col < count; col++) {
        const log = new THREE.Mesh(logGeo, logMat);
        log.position.set(3.65, 0.13 + row * 0.21, -0.85 + (col - (count - 1) * 0.5) * 0.25);
        bakeryProps.add(log);
      }
    }
    this._addContactShadow(bakeryProps, 1.1, 0.9, 0.035, 3.1, 1.8);
    this._addContactShadow(bakeryProps, 0.8, 0.9, 0.035, 3.65, -0.85);
    mergeStaticGroupByMaterial(bakeryProps, { castShadowMinSize: 0.30 , buildOutlineGeo: true });
    this.outlineMgr.addOutlineToGroup(bakeryProps, 0.028);
    freezeStaticMatrices(bakeryProps);
    this.root.add(bakeryProps);

    const shopProps = new THREE.Group();
    shopProps.position.set(HUB_STATIONS.shop.pos.x, 0, HUB_STATIONS.shop.pos.z);

    const crate1 = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.68, 0.86), crateMat);
    crate1.position.set(-2.95, 0.34, 0.85);
    crate1.rotation.y = 0.18;
    shopProps.add(crate1);

    const crate2 = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.56, 0.72), crateMat);
    crate2.position.set(-2.78, 0.28, 1.72);
    crate2.rotation.y = -0.24;
    shopProps.add(crate2);

    const appleGeo = new THREE.SphereGeometry(0.11, 7, 5);
    for (const [ax, az] of [[-3.1, 0.7], [-2.85, 0.78], [-2.95, 1.0], [-2.72, 0.92]]) {
      const ap = new THREE.Mesh(appleGeo, appleMat);
      ap.position.set(ax, 0.74, az);
      shopProps.add(ap);
    }

    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.34, 0.92, 10), logMat);
    barrel.position.set(2.95, 0.46, 0.95);
    shopProps.add(barrel);
    const barrelTop = new THREE.Mesh(new THREE.CircleGeometry(0.35, 10), logCutMat);
    barrelTop.rotation.x = -Math.PI / 2;
    barrelTop.position.set(2.95, 0.93, 0.95);
    barrelTop.userData.noOutline = true;
    shopProps.add(barrelTop);

    this._addContactShadow(shopProps, 0.95, 1.15, 0.035, -2.88, 1.25);
    this._addContactShadow(shopProps, 0.65, 0.65, 0.035, 2.95, 0.95);
    mergeStaticGroupByMaterial(shopProps, { castShadowMinSize: 0.30 , buildOutlineGeo: true });
    this.outlineMgr.addOutlineToGroup(shopProps, 0.028);
    freezeStaticMatrices(shopProps);
    this.root.add(shopProps);

    // Одуванчики по краю брусчатки (разлетаются пухом при проходе рядом)
    const stemMat = this._mat({ color: 0x5ca438 });
    const headMat = new THREE.MeshBasicMaterial({ color: 0xfffdf2 });
    const stemGeo = new THREE.CylinderGeometry(0.022, 0.028, 0.42, 5);
    const headGeo = new THREE.SphereGeometry(0.11, 7, 5);

    const spots = [
      [13.4, 6.2], [11.8, -8.8], [-10.5, 10.6], [-14.2, -2.4], [4.8, 14.0], [-5.2, -13.8]
    ];
    for (let i = 0; i < spots.length; i++) {
      const [dx, dz] = spots[i];
      const dg = new THREE.Group();
      dg.position.set(dx, 0, dz);
      const heads = [];
      for (let k = 0; k < 3; k++) {
        const ang = k * 2.1 + i;
        const r = 0.14 + (k % 2) * 0.10;
        const st = new THREE.Mesh(stemGeo, stemMat);
        st.position.set(Math.cos(ang) * r, 0.21, Math.sin(ang) * r);
        st.rotation.z = (k - 1) * 0.14;
        dg.add(st);

        const hd = new THREE.Mesh(headGeo, headMat);
        hd.position.set(Math.cos(ang) * r, 0.44, Math.sin(ang) * r);
        hd.userData.noOutline = true;
        dg.add(hd);
        heads.push(hd);
      }
      this.root.add(dg);
      this.dandelionClusters.push({ x: dx, z: dz, heads, cooldown: 0 });
    }
  }

  _buildJunctionDetails() {
    // 3 скрещённые изогнутые травинки вместо резких зелёных конусов
    const pos = [];
    const nrm = [];
    const idx = [];
    let vo = 0;
    for (let b = 0; b < 3; b++) {
      const ang = (b / 3) * Math.PI * 2 + 0.25;
      const dx = Math.cos(ang);
      const dz = Math.sin(ang);
      const sx = -dz;
      const sz = dx;
      const w = 0.055;
      const h = 0.28 + (b % 2) * 0.06;
      const lean = 0.12;
      pos.push(
        -sx * w, 0, -sz * w,
         sx * w, 0,  sz * w,
        dx * lean - sx * (w * 0.45), h * 0.58, dz * lean - sz * (w * 0.45),
        dx * lean + sx * (w * 0.45), h * 0.58, dz * lean + sz * (w * 0.45),
        dx * (lean * 1.9), h, dz * (lean * 1.9)
      );
      for (let k = 0; k < 5; k++) nrm.push(0, 1, 0);
      idx.push(vo, vo + 1, vo + 2, vo + 1, vo + 3, vo + 2, vo + 2, vo + 3, vo + 4);
      vo += 5;
    }
    const tuftGeo = new THREE.BufferGeometry();
    tuftGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    tuftGeo.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
    tuftGeo.setIndex(idx);
    tuftGeo.computeVertexNormals();
    const tuftMat = this._mat({ color: 0x4f9932, rimStrength: 0.12, side: THREE.DoubleSide });

    const pebbleGeo = new THREE.DodecahedronGeometry(0.14, 1);
    const pebbleMat = this._mat({ color: 0xb9aea0, rimStrength: 0.12 });

    const tuftCoords = [];
    const pebbleCoords = [];
    const addRing = (cx, cz, r, count, isStone) => {
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2 + (cx * 0.37 + cz * 0.19);
        const rr = r + ((i * 19) % 7 - 3) * 0.08;
        const item = {
          x: cx + Math.cos(a) * rr,
          z: cz + Math.sin(a) * rr,
          s: 0.72 + ((i * 29) % 10) * 0.06,
          ry: a
        };
        if (isStone) pebbleCoords.push(item);
        else tuftCoords.push(item);
      }
    };

    // Только аккуратные камушки у основания зданий и травинки у колодца — не торчат из брусчатки!
    addRing(HUB_STATIONS.bakery.pos.x, HUB_STATIONS.bakery.pos.z, 3.85, 8, true);
    addRing(HUB_STATIONS.shop.pos.x, HUB_STATIONS.shop.pos.z, 3.15, 6, true);
    // v3.9.5: убраны пучки травы сквозь брусчатку у колодца — оставляем только аккуратные камушки
    addRing(-12.2, 2.2, 1.44, 7, true);

    for (let i = 0; i < 44; i++) {
      const a = (i / 44) * Math.PI * 2;
      if (Math.abs(Math.sin(a)) < 0.18 || Math.abs(Math.cos(a)) < 0.18) continue;
      const r = 13.8 + (i % 3) * 0.42;
      tuftCoords.push({ x: Math.cos(a) * r, z: Math.sin(a) * r, s: 0.85 + (i % 4) * 0.14, ry: a });
      if (i % 2 === 0) {
        pebbleCoords.push({ x: Math.cos(a + 0.04) * (r - 0.35), z: Math.sin(a + 0.04) * (r - 0.35), s: 0.75 + (i % 3) * 0.18, ry: a * 2 });
      }
    }

    const dummy = new THREE.Object3D();
    const col = new THREE.Color();

    const tuftMesh = new THREE.InstancedMesh(tuftGeo, tuftMat, tuftCoords.length);
    for (let i = 0; i < tuftCoords.length; i++) {
      const t = tuftCoords[i];
      dummy.position.set(t.x, 0.0, t.z);
      dummy.rotation.set(((i % 3) - 1) * 0.12, t.ry, ((i % 5) - 2) * 0.08);
      dummy.scale.set(t.s, t.s * (0.85 + (i % 3) * 0.2), t.s);
      dummy.updateMatrix();
      tuftMesh.setMatrixAt(i, dummy.matrix);
      col.setHex(i % 3 === 0 ? 0x6abf3b : i % 3 === 1 ? 0x4f9d2f : 0x7acc45);
      tuftMesh.setColorAt(i, col);
    }
    tuftMesh.instanceMatrix.needsUpdate = true;
    if (tuftMesh.instanceColor) tuftMesh.instanceColor.needsUpdate = true;
    this.root.add(tuftMesh);

    const pebbleMesh = new THREE.InstancedMesh(pebbleGeo, pebbleMat, pebbleCoords.length);
    for (let i = 0; i < pebbleCoords.length; i++) {
      const p = pebbleCoords[i];
      dummy.position.set(p.x, 0.05 * p.s, p.z);
      dummy.rotation.set(0.2 * i, p.ry, 0.15 * i);
      dummy.scale.set(p.s * 1.25, p.s * 0.55, p.s);
      dummy.updateMatrix();
      pebbleMesh.setMatrixAt(i, dummy.matrix);
      col.setHex(i % 2 === 0 ? 0xc2b6a6 : 0x9e9283);
      pebbleMesh.setColorAt(i, col);
    }
    pebbleMesh.instanceMatrix.needsUpdate = true;
    if (pebbleMesh.instanceColor) pebbleMesh.instanceColor.needsUpdate = true;
    this.root.add(pebbleMesh);
  }

  _buildBaleTrailers() {
    const woodMat = this._mat({ map: this.textures.wood, color: 0xb97b3f });
    const darkWoodMat = this._mat({ color: 0x764a28 });
    const metalMat = this._mat({ color: 0x5d6770 });
    const tireMat = this._mat({ color: 0x26262a });
    const rimMat = this._mat({ color: 0xf4c430 });
    const hayMat = this._mat({ map: this.textures.hayBale || this.textures.wheat, color: 0xf7c948 });
    const twineMat = this._mat({ color: 0x8f5522 });

    const createTrailer = (vehicleId) => {
      const built = buildTrailer280((opts) => this._mat(opts), this.textures280);
      const g = built.group;
      g.visible = false;
      this._addContactShadow(g, 1.85, 2.35, 0.035, 0, -0.05);
      enableShadowsRecursive(g, true, true);
      this.outlineMgr.addOutlineToGroup(g, 0.034);
      this.root.add(g);

      return {
        vehicleId,
        group: g,
        wheels: built.wheels,
        baleMeshes: built.baleMeshes,
        x: 0,
        z: 0,
        yaw: 0,
        initialized: false
      };
    };

    this.trailers.mini_tractor = createTrailer('mini_tractor');
    this.trailers.combine_harvester = createTrailer('combine_harvester');
  }

  updateBaleTrailers(dt, {
    hasTrailer = false,
    ownedTools = [],
    equippedToolId = '',
    playerPos = null,
    playerYaw = 0,
    remoteDrivers = null,
    trailerBales = { mini_tractor: [], combine_harvester: [] }
  } = {}) {
    for (const vid of ['mini_tractor', 'combine_harvester']) {
      const tr = this.trailers[vid];
      if (!tr) continue;
      const owned = ownedTools.includes(vid);
      if (!hasTrailer || !owned) {
        tr.group.visible = false;
        tr.initialized = false;
        continue;
      }

      const balesArr = Array.isArray(trailerBales?.[vid]) ? trailerBales[vid] : [];
      const count = balesArr.length;
      for (let i = 0; i < tr.baleMeshes.length; i++) {
        tr.baleMeshes[i].visible = i < count;
      }

      const followDist = vid === 'combine_harvester' ? 5.15 : 4.15;
      const isDrivingLocal = equippedToolId === vid && Boolean(playerPos);
      const remoteDrv = !isDrivingLocal && remoteDrivers?.[vid] ? remoteDrivers[vid] : null;
      const drvPos = isDrivingLocal ? playerPos : remoteDrv;
      const drvYaw = isDrivingLocal ? playerYaw : (remoteDrv ? remoteDrv.yaw : 0);

      if (drvPos) {
        tr.group.visible = true;
        const backX = Math.sin(drvYaw);
        const backZ = Math.cos(drvYaw);
        const hitchX = drvPos.x + backX * (followDist - 1.45);
        const hitchZ = drvPos.z + backZ * (followDist - 1.45);

        if (!tr.initialized) {
          tr.x = drvPos.x + backX * followDist;
          tr.z = drvPos.z + backZ * followDist;
          tr.yaw = drvYaw + Math.PI;
          tr.initialized = true;
        } else {
          const dx = hitchX - tr.x;
          const dz = hitchZ - tr.z;
          const dist = Math.hypot(dx, dz);
          if (dist > 0.05) {
            const targetYaw = Math.atan2(dx, dz);
            const desiredX = hitchX - (dx / dist) * 1.85;
            const desiredZ = hitchZ - (dz / dist) * 1.85;
            const moveDist = Math.hypot(desiredX - tr.x, desiredZ - tr.z);
            tr.x += (desiredX - tr.x) * Math.min(1, dt * 11);
            tr.z += (desiredZ - tr.z) * Math.min(1, dt * 11);
            tr.yaw = targetYaw;
            for (const w of tr.wheels) w.rotation.x += moveDist * 2.2;
          }
        }
        tr.group.position.set(tr.x, 0, tr.z);
        tr.group.rotation.y = tr.yaw;
      } else {
        const parked = this.getParkedVehicleWorldPos(vid);
        if (parked) {
          tr.group.visible = true;
          const backX = Math.sin(parked.yaw);
          const backZ = Math.cos(parked.yaw);
          tr.x = parked.x + backX * followDist;
          tr.z = parked.z + backZ * followDist;
          tr.yaw = parked.yaw + Math.PI;
          tr.initialized = true;
          tr.group.position.set(tr.x, 0, tr.z);
          tr.group.rotation.y = tr.yaw;
        } else {
          tr.group.visible = false;
        }
      }
    }
  }

  findNearestParkedTrailer(playerPos, maxDist = 4.2) {
    let best = null;
    let bestSq = maxDist * maxDist;
    for (const vid of ['mini_tractor', 'combine_harvester']) {
      const tr = this.trailers[vid];
      if (!tr || !tr.group.visible) continue;
      const dx = tr.x - playerPos.x;
      const dz = tr.z - playerPos.z;
      const dSq = dx * dx + dz * dz;
      if (dSq < bestSq) {
        bestSq = dSq;
        best = { vehicleId: vid, x: tr.x, z: tr.z };
      }
    }
    return best;
  }

  checkDandelionTriggers(dt, playerPos, particles) {
    for (let i = 0; i < this.dandelionClusters.length; i++) {
      const d = this.dandelionClusters[i];
      if (d.cooldown > 0) {
        d.cooldown = Math.max(0, d.cooldown - dt);
        const grow = 1 - d.cooldown / 9.0;
        const sc = Math.max(0.05, Math.min(1, grow * 1.4));
        for (const h of d.heads) h.scale.setScalar(sc);
        continue;
      }
      if (!playerPos) continue;
      const dx = playerPos.x - d.x;
      const dz = playerPos.z - d.z;
      if (dx * dx + dz * dz < 2.2 * 2.2) {
        d.cooldown = 9.0;
        for (const h of d.heads) h.scale.setScalar(0.05);
        if (particles) {
          for (let k = 0; k < 4; k++) {
            particles.spawnSteamPuff(
              d.x + (Math.random() - 0.5) * 0.5,
              0.48 + Math.random() * 0.25,
              d.z + (Math.random() - 0.5) * 0.5
            );
          }
        }
      }
    }
  }

  getBakeryLoafSteamPosition(outVec) {
    return outVec.set(
      HUB_STATIONS.bakery.interactPos.x + 0.55 + (Math.random() - 0.5) * 0.65,
      1.68,
      HUB_STATIONS.bakery.interactPos.z + (Math.random() - 0.5) * 0.45
    );
  }

  _buildSky() {
    this.skyBundle = createCartoonSkyMaterial(this.rendererCtx);
    const skyGeo = new THREE.SphereGeometry(320, 28, 18);
    const skyMesh = new THREE.Mesh(skyGeo, this.skyBundle.material);
    skyMesh.userData.noOutline = true;
    skyMesh.userData.noShadow = true;
    this.root.add(skyMesh);
  }

  _buildNightSky() {
    // Мультяшная луна с мягким свечением и кратерами
    this.moonGroup = new THREE.Group();
    this.moonGroup.position.set(-140, 125, -180);

    this.moonMat = new THREE.MeshBasicMaterial({
      color: 0xfff4cc,
      transparent: true,
      opacity: 0,
      fog: false
    });
    const moonDisc = new THREE.Mesh(new THREE.SphereGeometry(13.5, 18, 14), this.moonMat);
    moonDisc.userData.noOutline = true;
    moonDisc.userData.noShadow = true;
    this.moonGroup.add(moonDisc);

    this.moonHaloMat = new THREE.MeshBasicMaterial({
      color: 0xdce7ff,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      fog: false
    });
    const moonHalo = new THREE.Mesh(new THREE.SphereGeometry(22.5, 16, 12), this.moonHaloMat);
    moonHalo.userData.noOutline = true;
    moonHalo.userData.noShadow = true;
    this.moonGroup.add(moonHalo);

    // Несколько мультяшных кратеров на обращённой к ферме стороне луны
    this.moonCraterMat = new THREE.MeshBasicMaterial({
      color: 0xe3d6a8,
      transparent: true,
      opacity: 0,
      fog: false
    });
    const craters = [
      [3.6, 3.2, 12.6, 2.8],
      [-4.2, -1.8, 12.6, 2.2],
      [1.2, -4.6, 12.7, 1.7]
    ];
    for (const [cx, cy, cz, cr] of craters) {
      const c = new THREE.Mesh(new THREE.SphereGeometry(cr, 10, 8), this.moonCraterMat);
      c.position.set(cx, cy, cz);
      c.scale.set(1, 1, 0.35);
      c.userData.noOutline = true;
      c.userData.noShadow = true;
      this.moonGroup.add(c);
    }
    this.moonGroup.lookAt(0, 12, 0);
    this.moonGroup.visible = false;
    this.root.add(this.moonGroup);

    // Россыпь звёзд на ночном куполе неба
    const starCount = 320;
    const positions = new Float32Array(starCount * 3);
    const colors = new Float32Array(starCount * 3);
    const palette = [
      new THREE.Color(0xfffdf2),
      new THREE.Color(0xdbe8ff),
      new THREE.Color(0xffe9b5)
    ];
    let seed = 42197;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    for (let i = 0; i < starCount; i++) {
      const theta = rand() * Math.PI * 2;
      const phi = 0.14 + rand() * (Math.PI * 0.39);
      const R = 278;
      positions[i * 3] = Math.cos(theta) * Math.cos(phi) * R;
      positions[i * 3 + 1] = Math.sin(phi) * R;
      positions[i * 3 + 2] = Math.sin(theta) * Math.cos(phi) * R;
      const col = palette[i % palette.length];
      colors[i * 3] = col.r;
      colors[i * 3 + 1] = col.g;
      colors[i * 3 + 2] = col.b;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    starGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    this.starMat = new THREE.PointsMaterial({
      size: 2.7,
      sizeAttenuation: true,
      vertexColors: true,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      fog: false
    });
    this.starField = new THREE.Points(starGeo, this.starMat);
    this.starField.userData.noOutline = true;
    this.starField.userData.noShadow = true;
    this.starField.visible = false;
    this.root.add(this.starField);
  }

  _updateNightSky(eveningLevel, sunsetWarmth, hour = null) {
    const nightAlpha = Math.max(0, Math.min(1, (eveningLevel - 0.2) / 0.72));
    if (this.starField && this.starMat) {
      this.starField.visible = nightAlpha > 0.01;
      this.starMat.opacity = nightAlpha * 0.92;
    }
    if (this.moonGroup && this.moonMat) {
      this.moonGroup.visible = nightAlpha > 0.01;
      this.moonMat.opacity = nightAlpha * 0.98;
      this.moonHaloMat.opacity = nightAlpha * 0.24;
      this.moonCraterMat.opacity = nightAlpha * 0.65;
      if (typeof hour === 'number') {
        // Луна плавно плывёт по ночной дуге
        const nightPhase = (((hour + 6) % 24) / 24) * Math.PI * 2;
        const mx = Math.cos(nightPhase) * 195;
        const mz = Math.sin(nightPhase) * 195;
        const my = 86 + Math.sin(nightAlpha * Math.PI * 0.5) * 62;
        this.moonGroup.position.set(mx, my, mz);
        this.moonGroup.lookAt(0, 12, 0);
      }
    }
    if (this.distantHillMat) {
      // Воздушная перспектива дальнего слоя холмов: днём голубовато-зелёные, на закате розовато-сиреневые, ночью индиго
      const dayCol = this._tmpHillDay || (this._tmpHillDay = new THREE.Color(0x5c969b));
      const sunsetCol = this._tmpHillSun || (this._tmpHillSun = new THREE.Color(0x7c6887));
      const nightCol = this._tmpHillNight || (this._tmpHillNight = new THREE.Color(0x283359));
      this.distantHillMat.color.copy(dayCol)
        .lerp(sunsetCol, Math.max(0, Math.min(1, sunsetWarmth * 0.85)))
        .lerp(nightCol, nightAlpha * 0.88);
    }
    if (this.cloudMat) {
      const cDay = this._tmpCloudDay || (this._tmpCloudDay = new THREE.Color(0xffffff));
      const cSun = this._tmpCloudSun || (this._tmpCloudSun = new THREE.Color(0xffd6b0));
      const cNight = this._tmpCloudNight || (this._tmpCloudNight = new THREE.Color(0x4a5e8c));
      this.cloudMat.color.copy(cDay)
        .lerp(cSun, Math.max(0, Math.min(1, sunsetWarmth * 0.8)))
        .lerp(cNight, nightAlpha * 0.92);
    }
    if (this.diegeticSigns?.length) {
      const sDay = this._tmpSignDay || (this._tmpSignDay = new THREE.Color(0xffffff));
      const sNight = this._tmpSignNight || (this._tmpSignNight = new THREE.Color(0xb8c6de));
      for (let i = 0; i < this.diegeticSigns.length; i++) {
        this.diegeticSigns[i].mat.color.copy(sDay).lerp(sNight, nightAlpha * 0.85);
      }
    }
  }

  _buildTerrain() {
    this.terrainBundle = createCartoonTerrainMaterial(this.rendererCtx, this.textures);
    const geo = new THREE.PlaneGeometry(280, 280, 1, 1);
    geo.rotateX(-Math.PI / 2);
    const ground = new THREE.Mesh(geo, this.terrainBundle.material);
    ground.receiveShadow = true;
    ground.userData.noOutline = true;
    this.root.add(ground);

    if (!this.terrainBundle.isTSL) {
      // Для Legacy WebGLRenderer добавляем каменную брусчатку хаба и внешнее кольцо зелёной травы
      const cobbleTex = this.textures?.cobble ? this.textures.cobble.clone() : null;
      if (cobbleTex) {
        cobbleTex.wrapS = THREE.RepeatWrapping;
        cobbleTex.wrapT = THREE.RepeatWrapping;
        cobbleTex.repeat.set(9, 9);
        cobbleTex.needsUpdate = true;
      }
      const hubGeo = new THREE.CircleGeometry(15.2, 48);
      hubGeo.rotateX(-Math.PI / 2);
      const hubMat = new THREE.MeshLambertMaterial({
        map: cobbleTex,
        color: cobbleTex ? 0xffffff : 0xcbc2b2,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1
      });
      const hubFloor = new THREE.Mesh(hubGeo, hubMat);
      hubFloor.position.y = 0.018;
      hubFloor.receiveShadow = true;
      hubFloor.userData.noOutline = true;
      this.root.add(hubFloor);

      // Мягкая каменная окантовка двора хаба
      const rimGeo = new THREE.RingGeometry(14.8, 15.8, 48);
      rimGeo.rotateX(-Math.PI / 2);
      const rimMat = new THREE.MeshLambertMaterial({
        color: 0xa69b86,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2
      });
      const hubRim = new THREE.Mesh(rimGeo, rimMat);
      hubRim.position.y = 0.022;
      hubRim.receiveShadow = true;
      hubRim.userData.noOutline = true;
      this.root.add(hubRim);

      // Внешний зелёный луг за пределами пшеничного поля
      const grassRingGeo = new THREE.RingGeometry(88, 175, 48);
      grassRingGeo.rotateX(-Math.PI / 2);
      const grassRingMat = new THREE.MeshLambertMaterial({
        color: 0x6ab344,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1
      });
      const grassRing = new THREE.Mesh(grassRingGeo, grassRingMat);
      grassRing.position.y = 0.015;
      grassRing.receiveShadow = true;
      grassRing.userData.noOutline = true;
      this.root.add(grassRing);
    }

    const hillMat = this._mat({ color: 0x62b042, rimColor: 0xd9ff99, rimStrength: 0.18 });
    const nearHillsGroup = new THREE.Group();
    const hillCount = 18;
    for (let i = 0; i < hillCount; i++) {
      const a = (i / hillCount) * Math.PI * 2;
      const dist = 112 + (i % 3) * 14;
      const r = 22 + (i % 4) * 7;
      const h = 11 + (i % 3) * 5;
      const hillGeo = new THREE.SphereGeometry(r, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55);
      let hx = Math.cos(a) * dist;
      let hz = Math.sin(a) * dist;
      const hillMinLakeDist = r * 1.28 + LAKE_ZONE.shoreRadius + 14.0;
      const distToLake = Math.hypot(hx - LAKE_ZONE.x, hz - LAKE_ZONE.z);
      if (distToLake < hillMinLakeDist) {
        const pushDist = dist + (hillMinLakeDist - distToLake) + 4.0;
        hx = Math.cos(a) * pushDist;
        hz = Math.sin(a) * pushDist;
      }
      const hill = new THREE.Mesh(hillGeo, hillMat);
      hill.position.set(hx, -2, hz);
      hill.scale.set(1.25, h / r, 1.0);
      hill.rotation.y = a;
      hill.receiveShadow = false;
      hill.userData.noShadow = true;
      nearHillsGroup.add(hill);
    }
    mergeStaticGroupByMaterial(nearHillsGroup, { castShadowMinSize: 999, buildOutlineGeo: true, receiveShadow: false });
    this.outlineMgr.addOutlineToGroup(nearHillsGroup, 0.35);
    freezeStaticMatrices(nearHillsGroup);
    this.root.add(nearHillsGroup);

    // Второй слой дальних синеватых холмов для воздушной перспективы и глубины горизонта
    this.distantHillMat = new THREE.MeshBasicMaterial({
      color: 0x5c969b,
      fog: true
    });
    this.distantHillMat.userData.noColorBatch = true;
    const farHillsGroup = new THREE.Group();
    const farCount = 14;
    for (let i = 0; i < farCount; i++) {
      const a = (i / farCount) * Math.PI * 2 + 0.22;
      const dist = 178 + (i % 3) * 18;
      const r = 38 + (i % 4) * 9;
      const h = 23 + (i % 3) * 8;
      const farGeo = new THREE.SphereGeometry(r, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.56);
      const farHill = new THREE.Mesh(farGeo, this.distantHillMat);
      farHill.position.set(Math.cos(a) * dist, -4, Math.sin(a) * dist);
      farHill.scale.set(1.45, h / r, 1.0);
      farHill.rotation.y = a;
      farHill.userData.noOutline = true;
      farHill.userData.noShadow = true;
      farHillsGroup.add(farHill);
    }
    mergeStaticGroupByMaterial(farHillsGroup, { castShadowMinSize: 999, buildOutlineGeo: false, receiveShadow: false });
    freezeStaticMatrices(farHillsGroup);
    this.root.add(farHillsGroup);
  }

  _buildBakery() {
    const g = new THREE.Group();
    g.position.copy(HUB_STATIONS.bakery.pos);
    g.rotation.y = Math.PI * 0.16;
    this.bakeryGroup = g;

    const stoneMat = this._mat({ map: this.textures.stoneWall, color: 0xfff8eb });
    const woodMat = this._mat({ map: this.textures.wood, color: 0xd49456 });
    const roofMat = this._mat({ map: this.textures.roof, color: 0xe66f42 });
    const darkWoodMat = this._mat({ color: 0x764a28 });
    const breadMat = this._mat({ map: this.textures.bread, color: 0xffd27a });
    const goldMat = this._mat({ color: 0xffca3a, emissive: 0xffb703, emissiveIntensity: 0.35 });
    const lanternMat = this._mat({ color: 0xfff0a6, emissive: 0xffae2b, emissiveIntensity: 1.15 });

    // Детализированная оригинальная Пекарня-мельница v3.7.0 с батчингом статики (685 -> ~35 draw calls!)
    const millBuilt = buildRemasteredWindmill370((opts) => this._mat(opts), this.textures370);
    millBuilt.group.updateMatrixWorld(true);
    if (millBuilt.chuteGrainMesh && millBuilt.chuteGrainMesh.parent !== millBuilt.group) {
      millBuilt.group.attach(millBuilt.chuteGrainMesh);
    }
    const dynMillParts = [
      millBuilt.windmillBlades,
      millBuilt.bakeryCog1,
      millBuilt.bakeryCog2,
      millBuilt.ovenGlowMesh,
      millBuilt.ovenMouthMarker,
      millBuilt.hopperWheatMesh,
      millBuilt.chuteGrainMesh
    ].filter(Boolean);
    for (const dp of dynMillParts) millBuilt.group.remove(dp);
    mergeStaticGroupByMaterial(millBuilt.group, { castShadowMinSize: 0.38, buildOutlineGeo: true });
    if (millBuilt.windmillBlades) {
      mergeStaticGroupByMaterial(millBuilt.windmillBlades, { castShadowMinSize: 0.45, buildOutlineGeo: true });
    }
    for (const cog of [millBuilt.bakeryCog1, millBuilt.bakeryCog2]) {
      if (!cog) continue;
      mergeStaticGroupByMaterial(cog, { castShadowMinSize: 0.99, buildOutlineGeo: true });
      cog.userData.outlineThickness = 0.010;
    }
    for (const dp of dynMillParts) millBuilt.group.add(dp);
    g.add(millBuilt.group);

    this.ovenGlowMesh = millBuilt.ovenGlowMesh;
    this.ovenMouthMarker = millBuilt.ovenMouthMarker;
    this.hopperWheatMesh = millBuilt.hopperWheatMesh;
    this.chuteGrainMesh = millBuilt.chuteGrainMesh;
    this.bakeryCog1 = millBuilt.bakeryCog1;
    this.bakeryCog2 = millBuilt.bakeryCog2;
    this.windmillBlades = millBuilt.windmillBlades;
    this._windmillStage2Group = millBuilt.group;

    // v4.0.0: Поэтапная стартовая постройка мельницы (Этап 0: печь + остов; Этап 1: стройка с лесами)
    const stage0 = buildWindmillStage0_400((opts) => this._mat(opts), this.textures370);
    stage0.updateMatrixWorld(true);
    mergeStaticGroupByMaterial(stage0, { castShadowMinSize: 0.38, buildOutlineGeo: true });
    stage0.visible = false;
    g.add(stage0);
    this._windmillStage0Group = stage0;

    const stage1 = buildWindmillStage1_400((opts) => this._mat(opts), this.textures370);
    stage1.updateMatrixWorld(true);
    mergeStaticGroupByMaterial(stage1, { castShadowMinSize: 0.38, buildOutlineGeo: true });
    stage1.visible = false;
    g.add(stage1);
    this._windmillStage1Group = stage1;
    this._windmillStage = 2;

    this.ovenLight = new THREE.PointLight(0xff8c2b, 0.85, 11, 1.5);
    this.ovenLight.position.set(0, 1.15, 3.85);
    g.add(this.ovenLight);

    // Растущая вверх 3D-башня выпечки на прилавке (до 120 видимых буханок / караваев / пирогов!)
    const loafGeo = new THREE.CapsuleGeometry(0.19, 0.30, 4, 8);
    loafGeo.rotateZ(Math.PI / 2);

    const karavayMat = this._mat({ map: this.textures.karavayCrust || this.textures.bread, color: 0xffd57a, rimColor: 0xfff2b2, rimStrength: 0.25 });
    const karavayDomeGeo = new THREE.SphereGeometry(0.24, 10, 7, 0, Math.PI * 2, 0, Math.PI * 0.58);
    const karavayBraidGeo = new THREE.TorusGeometry(0.21, 0.055, 6, 12);
    karavayBraidGeo.rotateX(Math.PI / 2);
    const saltCupMat = this._mat({ color: 0xfff8e7 });
    const saltCupGeo = new THREE.CylinderGeometry(0.055, 0.045, 0.06, 7);

    const pieTinMat = this._mat({ color: 0xb8522a });
    const pieTopMat = this._mat({ map: this.textures.honeyPieTop || this.textures.bread, color: 0xffd056, emissive: 0xff9800, emissiveIntensity: 0.14 });
    const pieRimMat = this._mat({ color: 0xf4b958 });
    const pieTinGeo = new THREE.CylinderGeometry(0.25, 0.20, 0.12, 12);
    const pieTopGeo = new THREE.CylinderGeometry(0.23, 0.23, 0.04, 12);
    const pieRimGeo = new THREE.TorusGeometry(0.235, 0.036, 6, 12);
    pieRimGeo.rotateX(Math.PI / 2);

    this._pastryShared = { breadMat, karavayMat, pieTinMat, pieTopMat, pieRimMat, saltCupMat, loafGeo, karavayDomeGeo, karavayBraidGeo, saltCupGeo, pieTinGeo, pieTopGeo, pieRimGeo };

    const makePastrySlot = () => {
      const slot = new THREE.Group();
      const loafMesh = new THREE.Mesh(loafGeo, breadMat);
      loafMesh.position.y = 0.02;
      slot.add(loafMesh);

      if (!this._karProto) {
        const kp = new THREE.Group();
        const kDome = new THREE.Mesh(karavayDomeGeo, karavayMat);
        kDome.position.y = -0.05;
        kp.add(kDome);
        const kBraid = new THREE.Mesh(karavayBraidGeo, karavayMat);
        kBraid.position.y = -0.02;
        kp.add(kBraid);
        const kSalt = new THREE.Mesh(saltCupGeo, saltCupMat);
        kSalt.position.y = 0.19;
        kp.add(kSalt);
        mergeStaticGroupByMaterial(kp, { castShadowMinSize: 999, buildOutlineGeo: true, receiveShadow: false });
        this._karProto = kp;
      }
      const karGrp = this._karProto.clone(true);
      karGrp._mergedOutlineGeo = this._karProto._mergedOutlineGeo;
      karGrp.visible = false;
      slot.add(karGrp);

      if (!this._pieProto) {
        const pp = new THREE.Group();
        const pTin = new THREE.Mesh(pieTinGeo, pieTinMat);
        pTin.position.y = -0.03;
        pp.add(pTin);
        const pTop = new THREE.Mesh(pieTopGeo, pieTopMat);
        pTop.position.y = 0.04;
        pp.add(pTop);
        const pRim = new THREE.Mesh(pieRimGeo, pieRimMat);
        pRim.position.y = 0.05;
        pp.add(pRim);
        mergeStaticGroupByMaterial(pp, { castShadowMinSize: 999, buildOutlineGeo: true, receiveShadow: false });
        this._pieProto = pp;
      }
      const pieGrp = this._pieProto.clone(true);
      pieGrp._mergedOutlineGeo = this._pieProto._mergedOutlineGeo;
      pieGrp.visible = false;
      slot.add(pieGrp);

      if (!this._fishPieProto) {
        const fp = buildFishPie310((opts) => this._mat(opts), this.textures300).group;
        fp.scale.setScalar(0.54);
        mergeStaticGroupByMaterial(fp, { castShadowMinSize: 999, buildOutlineGeo: true, receiveShadow: false });
        this._fishPieProto = fp;
      }
      const fishPieGrp = this._fishPieProto.clone(true);
      fishPieGrp._mergedOutlineGeo = this._fishPieProto._mergedOutlineGeo;
      fishPieGrp.position.y = -0.05;
      fishPieGrp.visible = false;
      slot.add(fishPieGrp);

      this._pastryVariants.push({ loafMesh, karGrp, pieGrp, fishPieGrp });
      return slot;
    };

    const TOTAL_TOWER_SLOTS = 24;
    for (let i = 0; i < TOTAL_TOWER_SLOTS; i++) {
      const layer = Math.floor(i / 6);
      const inLayer = i % 6;
      const col = inLayer % 3;
      const row = Math.floor(inLayer / 3);
      const twist = (layer % 2) * 0.07;
      const slot = makePastrySlot();
      slot.position.set(
        1.94 + col * 0.61 + (layer % 2 === 0 ? 0 : 0.04),
        1.14 + layer * 0.21,
        2.45 + (row === 0 ? 0.26 : -0.26)
      );
      slot.rotation.y = twist + ((i * 19) % 7 - 3) * 0.05;
      slot.visible = false;
      g.add(slot);
      this.breadLoafMeshes.push(slot);
    }

    // --- ВИЗУАЛЬНАЯ ЭВОЛЮЦИЯ ПЕКАРНИ ---
    const t1 = new THREE.Group();
    const porchAwning = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.18, 1.7), roofMat);
    porchAwning.position.set(2.55, 2.25, 2.45);
    porchAwning.rotation.x = 0.16;
    t1.add(porchAwning);
    const post1 = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.2, 0.16), darkWoodMat);
    post1.position.set(3.6, 1.1, 3.05);
    t1.add(post1);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.46, 0.9, 10), woodMat);
    barrel.position.set(-3.8, 0.45, 2.35);
    t1.add(barrel);
    t1.visible = false;
    g.add(t1);
    this.bakeryTierGroups[1] = t1;

    const t2 = new THREE.Group();
    const chimney2 = new THREE.Mesh(new THREE.BoxGeometry(0.85, 2.1, 0.85), stoneMat);
    chimney2.position.set(-1.55, 7.6, -0.6);
    t2.add(chimney2);
    const cap2 = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.2, 1.05), darkWoodMat);
    cap2.position.set(-1.55, 8.7, -0.6);
    t2.add(cap2);
    for (const lx of [-1.42, 1.42]) {
      const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), lanternMat);
      lantern.position.set(lx, 2.65, 3.12);
      lantern.userData.noOutline = true;
      lantern.userData.noShadow = true;
      t2.add(lantern);
    }
    t2.visible = false;
    g.add(t2);
    this.bakeryTierGroups[2] = t2;

    const t3 = new THREE.Group();
    const spireCrown = new THREE.Mesh(new THREE.OctahedronGeometry(0.52, 0), goldMat);
    spireCrown.position.set(0, 10.15, 0);
    t3.add(spireCrown);
    const goldRim = new THREE.Mesh(new THREE.TorusGeometry(3.2, 0.14, 6, 8), goldMat);
    goldRim.rotation.x = Math.PI / 2;
    goldRim.position.y = 6.65;
    t3.add(goldRim);
    t3.visible = false;
    g.add(t3);
    this.bakeryTierGroups[3] = t3;

    mergeStaticGroupByMaterial(t1, { castShadowMinSize: 0.35, buildOutlineGeo: true });
    mergeStaticGroupByMaterial(t2, { castShadowMinSize: 0.35, buildOutlineGeo: true });
    mergeStaticGroupByMaterial(t3, { castShadowMinSize: 0.35, buildOutlineGeo: true });
    this.outlineMgr.addOutlineToGroup(g, 0.026);
    this.root.add(g);

    this.bakeryRing = this._createZoneRing(0xffb703, 2.3);
    this.bakeryRing.position.set(HUB_STATIONS.bakery.interactPos.x, 0.04, HUB_STATIONS.bakery.interactPos.z);
    this.root.add(this.bakeryRing);

    this.obstacles.push({ x: HUB_STATIONS.bakery.pos.x, z: HUB_STATIONS.bakery.pos.z, r: 3.4 });
  }

  _buildFlyingLoafPool() {
    const breadMat = this._mat({ map: this.textures.bread, color: 0xffd27a, emissive: 0xff9e2c, emissiveIntensity: 0.2 });
    const loafGeo = new THREE.CapsuleGeometry(0.21, 0.32, 4, 8);
    loafGeo.rotateZ(Math.PI / 2);

    for (let i = 0; i < 6; i++) {
      const mesh = new THREE.Mesh(loafGeo, breadMat);
      mesh.castShadow = true;
      mesh.visible = false;
      this.outlineMgr.addOutline(mesh, 0.036);
      this.root.add(mesh);
      this.flyingLoaves.push({
        mesh,
        active: false,
        delay: 0,
        life: 0,
        duration: 0.62,
        arcH: 1.55,
        slotIdx: -1,
        start: new THREE.Vector3(),
        end: new THREE.Vector3(),
        particlesRef: null,
        launched: false
      });
    }
  }

  triggerBakedLoafFlights(newlyBakedCount, totalReadyLoaves, particles = null) {
    if (newlyBakedCount <= 0 || !this.bakeryGroup) return;
    this.bakeryGroup.updateMatrixWorld(true);
    this.ovenMouthMarker.getWorldPosition(_tmpStart);

    const maxVis = this.breadLoafMeshes.length;
    const prevVisible = Math.min(maxVis, Math.max(0, totalReadyLoaves - newlyBakedCount));
    const countToLaunch = Math.min(4, newlyBakedCount);

    for (let k = 0; k < countToLaunch; k++) {
      const fl = this.flyingLoaves.find((f) => !f.active) || this.flyingLoaves[k % this.flyingLoaves.length];
      const targetSlot = Math.min(maxVis - 1, prevVisible + k);
      this.breadLoafMeshes[targetSlot].getWorldPosition(_tmpEnd);

      fl.active = true;
      fl.launched = false;
      fl.delay = k * 0.13;
      fl.life = 0;
      fl.duration = 0.58 + k * 0.05;
      fl.arcH = 1.45 + (k % 2) * 0.35;
      fl.slotIdx = targetSlot;
      fl.start.copy(_tmpStart);
      fl.end.copy(_tmpEnd);
      fl.particlesRef = particles;
      fl.mesh.visible = false;
    }
  }

  _buildShop() {
    const g = new THREE.Group();
    g.position.copy(HUB_STATIONS.shop.pos);
    g.rotation.y = -Math.PI * 0.18;

    const goldMat = this._mat({ color: 0xffca3a, emissive: 0xffb703, emissiveIntensity: 0.35 });
    const lanternMat = this._mat({ color: 0xfff0a6, emissive: 0xffae2b, emissiveIntensity: 1.1 });

    // Обновлённый открытый павильон Магазина v3.0.0 с 3D-эмблемой мешка монет
    const shopBuilt = buildShop300((opts) => this._mat(opts), this.textures300);
    shopBuilt.group.scale.setScalar(0.88);
    mergeStaticGroupByMaterial(shopBuilt.group, { castShadowMinSize: 0.35 , buildOutlineGeo: true });
    g.add(shopBuilt.group);

    this.shopLight = new THREE.PointLight(0xffd27a, 1.6, 13, 1.5);
    this.shopLight.position.set(0, 2.75, 1.45);
    g.add(this.shopLight);

    const st1 = new THREE.Group();
    const sackMat = this._mat({ color: 0xe6cfa3 });
    const sackPositions = [[-3.38, 0.44, 0.18], [-3.22, 0.44, 0.96]];
    for (const [sx, sy, sz] of sackPositions) {
      const sack = new THREE.Mesh(new THREE.SphereGeometry(0.36, 8, 7), sackMat);
      sack.scale.set(1, 1.22, 0.9);
      sack.position.set(sx, sy, sz);
      st1.add(sack);
    }
    st1.visible = false;
    g.add(st1);
    this.shopTierGroups[1] = st1;

    const st2 = new THREE.Group();
    for (const lx of [-1.95, 1.95]) {
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.20, 8, 8), lanternMat);
      lamp.position.set(lx, 2.65, 1.32);
      lamp.userData.noOutline = true;
      lamp.userData.noShadow = true;
      st2.add(lamp);
    }
    const crownStar = new THREE.Mesh(new THREE.OctahedronGeometry(0.34, 0), goldMat);
    crownStar.position.set(-1.75, 4.05, 0.52);
    st2.add(crownStar);
    st2.visible = false;
    g.add(st2);
    this.shopTierGroups[2] = st2;

    enableShadowsRecursive(g, true, true);
    this.outlineMgr.addOutlineToGroup(g, 0.030);
    this.root.add(g);

    this.shopRing = this._createZoneRing(0x4cc9f0, 2.1);
    this.shopRing.position.set(HUB_STATIONS.shop.interactPos.x, 0.04, HUB_STATIONS.shop.interactPos.z);
    this.root.add(this.shopRing);

    // v3.8.3: Компактная OBB-коллизия по реальному контуру магазина (можно подойти вплотную к прилавку)
    this.obstacles.push({ x: HUB_STATIONS.shop.pos.x, z: HUB_STATIONS.shop.pos.z, hx: 2.05, hz: 1.05, rotY: -Math.PI * 0.18, r: 1.65, kind: 'shop' });
  }

  /**
   * 3D-доска достижений в северной части двора хаба (между Пекарней и Магазином).
   */
  setActiveRecipe(recipeId = 'country_loaf') {
    if (this._activeRecipeId === recipeId) return;
    this._activeRecipeId = recipeId;
    for (let i = 0; i < this._pastryVariants.length; i++) {
      const v = this._pastryVariants[i];
      v.loafMesh.visible = recipeId === 'country_loaf';
      v.karGrp.visible = recipeId === 'sweet_karavay';
      v.pieGrp.visible = recipeId === 'honey_pie';
      if (v.fishPieGrp) v.fishPieGrp.visible = recipeId === 'fish_pie';
    }
    if (this._pastryShared && this.flyingLoaves) {
      const mat = (recipeId === 'honey_pie' || recipeId === 'fish_pie')
        ? this._pastryShared.pieTopMat
        : recipeId === 'sweet_karavay'
          ? this._pastryShared.karavayMat
          : this._pastryShared.breadMat;
      for (const fl of this.flyingLoaves) {
        fl.mesh.material = mat;
      }
    }
  }

  setVehiclePaint(paintId = 'classic_red') {
    const paint = getVehiclePaintById(paintId);
    if (this._parkedTractorObj) {
      applyTractorPaint280(this._parkedTractorObj, paint.id, this.textures280);
    } else if (this._parkedTractorPaintMat?.color) {
      this._parkedTractorPaintMat.color.setHex(paint.tractorHex);
    }
    if (this._parkedCombineObj) {
      applyCombinePaint280(this._parkedCombineObj, paint.id, this.textures280);
    } else if (this._parkedCombinePaintMat?.color) {
      this._parkedCombinePaintMat.color.setHex(paint.combineHex);
    }
  }

  setFenceStyle(styleId = 'classic_ranch') {
    const active = this.hubFenceStyleGroups[styleId] ? styleId : 'classic_ranch';
    for (const [id, grp] of Object.entries(this.hubFenceStyleGroups)) {
      grp.visible = id === active;
    }
  }

  setFoundArtifacts(foundIds = []) {
    const set = new Set(Array.isArray(foundIds) ? foundIds : []);
    for (const [id, mesh] of Object.entries(this.artifactShowcaseMeshes)) {
      mesh.visible = set.has(id);
    }
  }

  setHubDecor(ownedDecor = []) {
    const set = new Set(Array.isArray(ownedDecor) ? ownedDecor : []);
    for (const [id, grp] of Object.entries(this.hubDecorGroups)) {
      grp.visible = set.has(id);
    }
    if (this._hubFestivalPolesGrp) {
      this._hubFestivalPolesGrp.visible = set.has('fair_flags') || set.has('evening_garlands');
    }
  }

  _buildArtifactShowcase() {
    // Обновлённая 3D-палатка трофеев коллекционера v3.7.0 с 3D-кубком и 2-уровневой витриной
    const g = new THREE.Group();
    g.position.copy(HUB_STATIONS.artifacts.pos);
    g.rotation.y = -Math.PI * 0.44;

    const boothGroup = buildTrophyBooth370((opts) => this._mat(opts), this.textures370);
    mergeStaticGroupByMaterial(boothGroup, { castShadowMinSize: 0.35, buildOutlineGeo: true });
    this.outlineMgr.addOutlineToGroup(boothGroup, 0.026);
    freezeStaticMatrices(boothGroup);
    g.add(boothGroup);

    const artIds = [
      'golden_horseshoe', 'brass_bell', 'amber_ear', 'mini_mill',
      'porcelain_rooster', 'grandpa_lantern', 'toy_tractor', 'harvest_crown'
    ];
    for (let i = 0; i < artIds.length; i++) {
      const col = i % 4;
      const row = Math.floor(i / 4);
      const px = -1.42 + col * 0.95;
      const pz = row === 0 ? 0.28 : -0.28;
      // Передний ряд на y = 1.15, задний ряд на приподнятом подиуме y = 1.38 (все 8 артефактов хорошо видны!)
      const py = row === 0 ? 1.15 : 1.38;

      const artMesh = buildArtifact300(artIds[i], (opts) => this._mat(opts), this.textures300);
      mergeStaticGroupByMaterial(artMesh, { castShadowMinSize: 999, buildOutlineGeo: true, receiveShadow: false });
      artMesh.position.set(px, py, pz);
      this.outlineMgr.addOutlineToGroup(artMesh, 0.011);
      freezeStaticMatrices(artMesh);
      artMesh.visible = false;
      g.add(artMesh);
      this.artifactShowcaseMeshes[artIds[i]] = artMesh;
    }

    this.root.add(g);
    this._distanceCulledGroups.push({
      tag: 'artifactShowcase',
      group: g,
      x: HUB_STATIONS.artifacts.pos.x,
      z: HUB_STATIONS.artifacts.pos.z,
      maxDist: this.isMobile ? 46 : 70
    });
    // v3.8.3: Компактная OBB-коллизия по реальному контуру лавки трофеев (статуэтки видно в упор)
    this.obstacles.push({ x: HUB_STATIONS.artifacts.pos.x, z: HUB_STATIONS.artifacts.pos.z, hx: 2.25, hz: 0.72, rotY: -Math.PI * 0.44, r: 1.35, kind: 'artifacts' });
  }

  _buildHubDecor() {
    // v3.9.5: Детализированные 3D-модели и текстуры декора хаба (общие столбы + флажки с канатом + дубовые клумбы + ретро-гирлянды)
    if (!this.textures.hubDecor395) {
      this.textures.hubDecor395 = createHubDecorTextures395();
    }
    const dTex = this.textures.hubDecor395;
    const makeMat = (opts) => this._mat(opts);

    const poles = [
      [-9.5, -2.5], [9.5, -2.5], [-9.5, 9.2], [9.5, 9.2]
    ];
    const spans = [[poles[0], poles[1]], [poles[2], poles[3]], [poles[0], poles[2]], [poles[1], poles[3]]];

    // Общие 4 резных столба (появляются при покупке флажков ИЛИ гирлянд, без дублирования)
    const polesGrp = new THREE.Group();
    const poleMats = {
      poleWood: makeMat({ map: dTex.poleWood || this.textures.wood || null, color: 0xffffff }),
      stone: makeMat({ color: 0x8c877c }),
      iron: makeMat({ map: dTex.iron || null, color: dTex.iron ? 0xffffff : 0x333942 }),
      brass: makeMat({ color: 0xebb938 })
    };
    for (const [px, pz] of poles) {
      const pole = buildFestivalPole395(poleMats, 5.2);
      pole.position.set(px, 0, pz);
      polesGrp.add(pole);
    }
    mergeStaticGroupByMaterial(polesGrp, { castShadowMinSize: 999, buildOutlineGeo: true, receiveShadow: false });
    this.outlineMgr.addOutlineToGroup(polesGrp, 0.026);
    freezeStaticMatrices(polesGrp);
    polesGrp.visible = false;
    this.root.add(polesGrp);
    this._hubFestivalPolesGrp = polesGrp;

    // 1. Ярмарочные флажки на плетёном провисшем канате
    const flagsGrp = buildFairFlagsGroup395(makeMat, this.textures, [], spans);
    mergeStaticGroupByMaterial(flagsGrp, { castShadowMinSize: 999, buildOutlineGeo: true, receiveShadow: false });
    this.outlineMgr.addOutlineToGroup(flagsGrp, 0.022);
    freezeStaticMatrices(flagsGrp);
    flagsGrp.visible = false;
    this.root.add(flagsGrp);
    this.hubDecorGroups.fair_flags = flagsGrp;

    // 2. Цветущие дубовые клумбы с подсолнухами, тюльпанами и ромашками (сдвинуты с прохода к пекарне)
    const bedsGrp = new THREE.Group();
    const bedCoords = [[-6.0, 2.0], [5.8, 2.2], [-8.2, -1.6], [7.8, 5.8]];
    bedCoords.forEach(([bx, bz], idx) => {
      const planter = buildFlowerBedPlanter395(makeMat, this.textures, idx);
      planter.position.set(bx, 0, bz);
      bedsGrp.add(planter);
    });
    mergeStaticGroupByMaterial(bedsGrp, { castShadowMinSize: 0.45, buildOutlineGeo: true });
    this.outlineMgr.addOutlineToGroup(bedsGrp, 0.020);
    freezeStaticMatrices(bedsGrp);
    bedsGrp.visible = false;
    this.root.add(bedsGrp);
    this.hubDecorGroups.flower_beds = bedsGrp;

    // 3. Вечерние ретро-гирлянды на тёмном кабеле с лампами Эдисона
    const garBuilt = buildEveningGarlandsGroup395(makeMat, this.textures, spans, { includePoles: false });
    const garGrp = garBuilt.group;
    this.garlandBulbs.push(...garBuilt.bulbMeshes);
    this._garlandBulbMat = garBuilt.bulbMat;
    mergeStaticGroupByMaterial(garGrp, { castShadowMinSize: 999, buildOutlineGeo: true, receiveShadow: false });
    this.outlineMgr.addOutlineToGroup(garGrp, 0.018);
    freezeStaticMatrices(garGrp);
    garGrp.visible = false;
    this.root.add(garGrp);
    this.hubDecorGroups.evening_garlands = garGrp;
  }

  _buildAchievementsBoard() {
    const g = buildAchievementsBoard280((opts) => this._mat(opts), this.textures280);
    g.position.copy(HUB_STATIONS.achievements.pos);

    mergeStaticGroupByMaterial(g, { castShadowMinSize: 0.35, buildOutlineGeo: true });
    this.outlineMgr.addOutlineToGroup(g, 0.036);
    freezeStaticMatrices(g);
    this.root.add(g);

    this.achievementsRing = this._createZoneRing(0xffe066, 1.65);
    this.achievementsRing.position.set(HUB_STATIONS.achievements.interactPos.x, 0.04, HUB_STATIONS.achievements.interactPos.z);
    this.root.add(this.achievementsRing);

    this.obstacles.push({ x: HUB_STATIONS.achievements.pos.x, z: HUB_STATIONS.achievements.pos.z, r: 1.35 });
  }

  /**
   * Детализация хаба: указатель, деревянный колодец с ведром и телега с сеном.
   */
  _buildHubDetails() {
    const woodMat = this._mat({ map: this.textures.wood, color: 0xc98a4b });
    const darkWoodMat = this._mat({ color: 0x764a28 });
    const stoneMat = this._mat({ map: this.textures.stoneWall, color: 0xf4eee0 });
    const roofMat = this._mat({ map: this.textures.roof, color: 0xd95d39 });
    const strawMat = this._mat({ map: this.textures.wheat, color: 0xf4c44e });
    const waterMat = this._mat({ color: 0x3fa7f5, rimColor: 0xccf0ff, rimStrength: 0.35 });

    // 1. Переработанный указатель хаба v2.9.0 (каменный цоколь, натуральный дуб, кованый фонарь)
    const signBuilt = buildSignpost290((opts) => this._mat(opts), this.textures290);
    const signGroup = signBuilt.group;
    mergeStaticGroupByMaterial(signGroup, { castShadowMinSize: 0.30 , buildOutlineGeo: true });
    signGroup.position.set(-2.9, 0, 10.6);
    this.outlineMgr.addOutlineToGroup(signGroup, 0.026);
    freezeStaticMatrices(signGroup);
    this.root.add(signGroup);
    this.obstacles.push({ x: -2.9, z: 10.6, r: 0.62 });

    // 2. Обновлённый деревенский колодец v3.0.0 (замшелый булыжник, полые вёдра с водой, ворот, флюгер)
    const ropeMat = this._mat({ color: 0xc29b61 });
    const wellBuilt = buildWell300((opts) => this._mat(opts), this.textures300);
    const well = wellBuilt.group;
    well.scale.setScalar(0.88);
    mergeStaticGroupByMaterial(well, { castShadowMinSize: 0.32 , buildOutlineGeo: true });
    well.position.set(-12.2, 0, 2.2);
    well.rotation.y = 0.55;
    this.outlineMgr.addOutlineToGroup(well, 0.024);
    freezeStaticMatrices(well);
    this.root.add(well);
    this.obstacles.push({ x: -12.2, z: 2.2, r: 1.38 });

    // 3. Переработанная деревянная телега v2.9.0 с круглыми тюками, наклоном вверх и ЭЛТ-теликом «Колос-310»
    const cartBuilt = buildRemodeledCartWithTv290((opts) => this._mat(opts), this.textures290, strawMat, ropeMat);
    const cart = cartBuilt.group;
    cart.position.set(4.6, 0, 10.2);
    cart.rotation.y = -2.45;
    cart.updateMatrixWorld(true);
    // Пасхалка v3.6.0: ЭЛТ-экран счётчика попаданий (00–99) поверх телика «Колос-310» (изначально выключен)
    this.tvScoreboard = createTvScoreboard360(cartBuilt.tv.matrixWorld);
    this.root.add(this.tvScoreboard.mesh);
    mergeStaticGroupByMaterial(cart, { castShadowMinSize: 0.30 , buildOutlineGeo: true });
    this.outlineMgr.addOutlineToGroup(cart, 0.026);
    freezeStaticMatrices(cart);
    this.root.add(cart);
    this.obstacles.push({ x: 4.6, z: 10.2, r: 1.72 });

    // 3B. Фермерское баскетбольное кольцо v3.6.0 чуть за южным краем хаба (рядом с телегой и теликом!)
    this.basketballHoop = buildBasketballHoop360(
      (opts) => this._mat(opts),
      this.textures300,
      this.outlineMgr,
      { x: 1.6, z: 15.6 },
      Math.PI - 0.12
    );
    this.root.add(this.basketballHoop.group);
    this.obstacles.push({ x: 1.6, z: 15.6, r: 0.68, baleR: 0.18 });

    // Небольшая каменная «штрафная» площадка под баскетбольным кольцом (соединяется с двором хаба)
    const hoopPadGeo = new THREE.CircleGeometry(2.55, 20);
    hoopPadGeo.rotateX(-Math.PI / 2);
    const hoopPadMat = new THREE.MeshLambertMaterial({
      map: this.textures?.cobblestone || null,
      color: this.textures?.cobblestone ? 0xf2eadc : 0xcbc2b2,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1
    });
    const hoopPad = new THREE.Mesh(hoopPadGeo, hoopPadMat);
    hoopPad.position.set(1.6, 0.016, 15.3);
    hoopPad.receiveShadow = true;
    hoopPad.userData.noOutline = true;
    hoopPad.userData.noShadow = true;
    this.root.add(hoopPad);

    // 4. Сельский дубовый стул со спинкой + интерактивное радио «Колос-FM» слева от Пекарни-мельницы
    const radioBuilt = buildChairWithRadio290((opts) => this._mat(opts), this.textures290);
    if (radioBuilt.radioPivot) {
      radioBuilt.group.remove(radioBuilt.radioPivot);
      mergeStaticGroupByMaterial(radioBuilt.group, { castShadowMinSize: 0.35, buildOutlineGeo: true });
      const rDyn = [radioBuilt.dialNeedle, radioBuilt.knobTune, radioBuilt.knobVol].filter(Boolean);
      for (const rd of rDyn) radioBuilt.radioPivot.remove(rd);
      mergeStaticGroupByMaterial(radioBuilt.radioPivot, { castShadowMinSize: 0.35, buildOutlineGeo: true });
      for (const rd of rDyn) radioBuilt.radioPivot.add(rd);
      radioBuilt.group.add(radioBuilt.radioPivot);
    }
    radioBuilt.group.position.copy(HUB_STATIONS.radio.pos);
    radioBuilt.group.rotation.y = 0.62;
    this.outlineMgr.addOutlineToGroup(radioBuilt.group, 0.020);
    this.root.add(radioBuilt.group);
    this._radioObj = radioBuilt;
    this.obstacles.push({ x: HUB_STATIONS.radio.pos.x, z: HUB_STATIONS.radio.pos.z, r: 0.68 });

    // Мягкое золотистое кольцо взаимодействия возле радио
    const rRingGeo = new THREE.RingGeometry(0.68, 0.88, 24);
    const rRingMat = new THREE.MeshBasicMaterial({
      color: 0xffd166,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.65,
      depthWrite: false
    });
    this.radioRing = new THREE.Mesh(rRingGeo, rRingMat);
    this.radioRing.rotation.x = -Math.PI / 2;
    this.radioRing.position.set(HUB_STATIONS.radio.interactPos.x, 0.045, HUB_STATIONS.radio.interactPos.z);
    this.radioRing.userData.noOutline = true;
    this.radioRing.userData.noShadow = true;
    this.root.add(this.radioRing);

    // 5. Уличный будильник «Колос» на дубовой бочке в хабе (показывает игровое время и меняет цвет корпуса)
    const clockBuilt = buildHubClock452(
      (opts) => this._mat(opts),
      this.outlineMgr,
      HUB_STATIONS.hubClock.pos,
      HUB_STATIONS.hubClock.rotY,
      'red'
    );
    this.root.add(clockBuilt.group);
    this._hubClockObj = clockBuilt;
    this.obstacles.push({ x: HUB_STATIONS.hubClock.pos.x, z: HUB_STATIONS.hubClock.pos.z, r: 0.62 });

    const cRingGeo = new THREE.RingGeometry(0.62, 0.80, 24);
    const cRingMat = new THREE.MeshBasicMaterial({
      color: 0xffd166,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.58,
      depthWrite: false
    });
    this.hubClockRing = new THREE.Mesh(cRingGeo, cRingMat);
    this.hubClockRing.rotation.x = -Math.PI / 2;
    this.hubClockRing.position.set(HUB_STATIONS.hubClock.interactPos.x, 0.045, HUB_STATIONS.hubClock.interactPos.z);
    this.hubClockRing.userData.noOutline = true;
    this.hubClockRing.userData.noShadow = true;
    this.root.add(this.hubClockRing);

    // 5b. Синий почтовый ящик v4.7.0 с анимацией дверцы и флажка (прямо у тропы спавна)
    const mailboxBuilt = buildMailbox470((opts) => this._mat(opts), this.outlineMgr, {
      initialOpen: false,
      initialHasUnread: true,
      batchStatic: true
    });
    mailboxBuilt.group.position.copy(HUB_STATIONS.mailbox.pos);
    mailboxBuilt.group.rotation.y = HUB_STATIONS.mailbox.rotY;
    this.root.add(mailboxBuilt.group);
    this._mailboxObj = mailboxBuilt;
    this.obstacles.push({
      x: HUB_STATIONS.mailbox.pos.x,
      z: HUB_STATIONS.mailbox.pos.z,
      r: mailboxBuilt.collisionRadius || 0.52
    });

    const mRingGeo = new THREE.RingGeometry(0.58, 0.76, 24);
    const mRingMat = new THREE.MeshBasicMaterial({
      color: 0x4da3ff,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.62,
      depthWrite: false
    });
    this.mailboxRing = new THREE.Mesh(mRingGeo, mRingMat);
    this.mailboxRing.rotation.x = -Math.PI / 2;
    this.mailboxRing.position.set(HUB_STATIONS.mailbox.interactPos.x, 0.045, HUB_STATIONS.mailbox.interactPos.z);
    this.mailboxRing.userData.noOutline = true;
    this.mailboxRing.userData.noShadow = true;
    this.root.add(this.mailboxRing);

    // 6. Новая 3D-локация v4.6.0 (Итерация 2.1 блокаут)
    const obsBuilt = buildObservatory460(
      (opts) => this._mat(opts),
      this.outlineMgr,
      HUB_STATIONS.observatory.pos,
      HUB_STATIONS.observatory.rotY,
      0
    );
    this.root.add(obsBuilt.group);
    this._observatoryObj = obsBuilt;
    for (const ob of obsBuilt.obstacles) {
      this.obstacles.push(ob);
    }

    // 3D-дуга прицеливания броска тюка (скрыта, пока игрок не целится тюком)
    this._initThrowArcPreview();
  }

  _buildParkedVehicles() {
    // v2.8.0 + v3.9.3: Мини-трактор «Колосок» (полный статический батчинг с сохранением paintMat для скинов)
    const trBuilt = buildTractor280((opts) => this._mat(opts), this.textures280, 'classic_red');
    const tr = trBuilt.group;
    if (trBuilt.paintMat) trBuilt.paintMat.userData.noColorBatch = true;
    mergeStaticGroupByMaterial(tr, { castShadowMinSize: 0.45, buildOutlineGeo: true });
    tr.position.copy(HUB_STATIONS.parkedTractor.pos);
    tr.rotation.y = Math.PI * 0.35;
    this.outlineMgr.addOutlineToGroup(tr, 0.036);
    tr.visible = false;
    this.root.add(tr);
    this._parkedTractorObj = trBuilt;
    this._parkedTractorPaintMat = trBuilt.paintMat;
    this.parkedTractorGroup = tr;

    // v2.8.0 + v3.9.3: Комбайн «Колос-3000» (полный статический батчинг с сохранением paintMat для скинов)
    const cbBuilt = buildCombine280((opts) => this._mat(opts), this.textures280, 'classic_red');
    const cb = cbBuilt.group;
    if (cbBuilt.paintMat) cbBuilt.paintMat.userData.noColorBatch = true;
    mergeStaticGroupByMaterial(cb, { castShadowMinSize: 0.45, buildOutlineGeo: true });
    cb.position.copy(HUB_STATIONS.parkedCombine.pos);
    cb.rotation.y = -Math.PI * 0.35;
    this.outlineMgr.addOutlineToGroup(cb, 0.042);
    cb.visible = false;
    this.root.add(cb);
    this._parkedCombineObj = cbBuilt;
    this._parkedCombinePaintMat = cbBuilt.paintMat;
    this.parkedCombineGroup = cb;
  }

  setBuildingTiers(bakeryTier = 0, shopTier = 0) {
    for (const t of [1, 2, 3]) {
      if (this.bakeryTierGroups[t]) this.bakeryTierGroups[t].visible = bakeryTier >= t;
    }
    for (const t of [1, 2]) {
      if (this.shopTierGroups[t]) this.shopTierGroups[t].visible = shopTier >= t;
    }
  }

  setParkedVehicles({ ownsTractor = false, ownsCombine = false, equippedToolId = '', vehicleLocks = null } = {}) {
    const trLocked = Boolean(vehicleLocks?.mini_tractor);
    const cbLocked = Boolean(vehicleLocks?.combine_harvester);
    if (this.parkedTractorGroup) {
      this.parkedTractorGroup.visible = ownsTractor && equippedToolId !== 'mini_tractor' && !trLocked;
    }
    if (this.parkedCombineGroup) {
      this.parkedCombineGroup.visible = ownsCombine && equippedToolId !== 'combine_harvester' && !cbLocked;
    }
  }

  setParkedVehiclePose(toolId, posObj) {
    if (toolId === 'mini_tractor' && this.parkedTractorGroup) {
      if (posObj && Number.isFinite(posObj.x) && Number.isFinite(posObj.z)) {
        this.parkedTractorGroup.position.set(posObj.x, 0, posObj.z);
        this.parkedTractorGroup.rotation.y = (Number(posObj.yaw) || 0) + Math.PI;
      } else {
        this.parkedTractorGroup.position.copy(HUB_STATIONS.parkedTractor.pos);
        this.parkedTractorGroup.rotation.y = Math.PI * 0.35;
      }
    } else if (toolId === 'combine_harvester' && this.parkedCombineGroup) {
      if (posObj && Number.isFinite(posObj.x) && Number.isFinite(posObj.z)) {
        this.parkedCombineGroup.position.set(posObj.x, 0, posObj.z);
        this.parkedCombineGroup.rotation.y = (Number(posObj.yaw) || 0) + Math.PI;
      } else {
        this.parkedCombineGroup.position.copy(HUB_STATIONS.parkedCombine.pos);
        this.parkedCombineGroup.rotation.y = -Math.PI * 0.35;
      }
    }
  }

  getParkedVehicleWorldPos(toolId) {
    const grp = toolId === 'mini_tractor'
      ? this.parkedTractorGroup
      : toolId === 'combine_harvester'
        ? this.parkedCombineGroup
        : null;
    if (!grp || !grp.visible) return null;
    return {
      x: grp.position.x,
      z: grp.position.z,
      yaw: grp.rotation.y - Math.PI
    };
  }

  _createZoneRing(hexColor, radius) {
    const geo = new THREE.RingGeometry(radius - 0.16, radius, 28);
    geo.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({
      color: hexColor,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2
    });
    const ring = new THREE.Mesh(geo, mat);
    ring.userData.noOutline = true;
    ring.userData.noShadow = true;
    return ring;
  }

  _buildHubFences() {
    const styleIds = ['classic_ranch', 'picket_white', 'wattle_log'];
    this.hubFenceStyleGroups = {};
    for (const sid of styleIds) {
      const grp = buildHubFenceRing280(sid, (opts) => this._mat(opts), this.textures280);
      mergeStaticGroupByMaterial(grp, { castShadowMinSize: 0.35 , buildOutlineGeo: true });
      this.outlineMgr.addOutlineToGroup(grp, 0.030);
      freezeStaticMatrices(grp);
      grp.visible = sid === 'classic_ranch';
      this.root.add(grp);
      this.hubFenceStyleGroups[sid] = grp;
    }
  }

  _buildPerimeterLandmarks() {
    const barn = new THREE.Group();
    barn.position.set(0, 0, -96);

    const redMat = this._mat({ map: this.textures.barnWood, color: 0xe64838 });
    const roofMat = this._mat({ map: this.textures.roof, color: 0x7a3420 });
    const metalMat = this._mat({ color: 0xdbe2ea });
    const whiteMat = this._mat({ color: 0xfaf3e3 });
    const woodMat = this._mat({ map: this.textures.wood, color: 0xb67b44 });

    const silo = new THREE.Mesh(new THREE.CylinderGeometry(3.1, 3.1, 14, 12), metalMat);
    silo.position.set(10.2, 7, -1);
    barn.add(silo);

    for (const ry of [3.5, 7.2, 10.9]) {
      const band = new THREE.Mesh(new THREE.TorusGeometry(3.16, 0.14, 6, 14), roofMat);
      band.rotation.x = Math.PI / 2;
      band.position.set(10.2, ry, -1);
      barn.add(band);
    }

    const siloDome = new THREE.Mesh(new THREE.SphereGeometry(3.15, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), redMat);
    siloDome.position.set(10.2, 14, -1);
    barn.add(siloDome);

    mergeStaticGroupByMaterial(barn, { castShadowMinSize: 999 , buildOutlineGeo: true });
    this.outlineMgr.addOutlineToGroup(barn, 0.12);
    freezeStaticMatrices(barn);
    this.root.add(barn);

    const wt = new THREE.Group();
    wt.position.set(98, 0, 18);
    const legGeo = new THREE.CylinderGeometry(0.32, 0.42, 11, 6);
    for (const [lx, lz] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) {
      const leg = new THREE.Mesh(legGeo, woodMat);
      leg.position.set(lx, 5.5, lz);
      wt.add(leg);
    }
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.4, 5.2, 10), woodMat);
    tank.position.y = 13.2;
    wt.add(tank);
    const wtRoof = new THREE.Mesh(new THREE.ConeGeometry(3.9, 2.8, 10), roofMat);
    wtRoof.position.y = 17.2;
    wt.add(wtRoof);
    mergeStaticGroupByMaterial(wt, { castShadowMinSize: 999 , buildOutlineGeo: true });
    this.outlineMgr.addOutlineToGroup(wt, 0.14);
    freezeStaticMatrices(wt);
    this.root.add(wt);

    const millPlasterMat = this._mat({ color: 0xd9c5a3 });
    const dm = new THREE.Group();
    dm.position.set(-100, -0.5, -24);
    dm.rotation.y = Math.PI * 0.42;
    const dmTower = new THREE.Mesh(new THREE.CylinderGeometry(2.8, 4.4, 14, 8), millPlasterMat);
    dmTower.position.y = 6.5;
    dm.add(dmTower);
    const dmBand = new THREE.Mesh(new THREE.CylinderGeometry(3.5, 3.8, 1.1, 8), woodMat);
    dmBand.position.y = 4.2;
    dm.add(dmBand);
    const dmRoof = new THREE.Mesh(new THREE.ConeGeometry(3.8, 4.2, 8), roofMat);
    dmRoof.position.y = 15.0;
    dm.add(dmRoof);
    const dmHub = new THREE.Group();
    dmHub.position.set(0, 11.2, 3.1);
    for (let i = 0; i < 4; i++) {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(1.1, 7.2, 0.16), woodMat);
      arm.rotation.z = (i * Math.PI) / 2;
      arm.position.set(Math.sin((i * Math.PI) / 2) * 3.6, Math.cos((i * Math.PI) / 2) * 3.6, 0);
      dmHub.add(arm);
    }
    mergeStaticGroupByMaterial(dm, { castShadowMinSize: 999, buildOutlineGeo: true, receiveShadow: false });
    mergeStaticGroupByMaterial(dmHub, { castShadowMinSize: 999, buildOutlineGeo: true, receiveShadow: false });
    dm.add(dmHub);
    this.distantMillBlades = dmHub;
    this.outlineMgr.addOutlineToGroup(dm, 0.16);
    this.root.add(dm);

    const hillMillSpots = [
      { x: 118, z: -88, rot: -0.6, sc: 0.85 },
      { x: -94, z: 108, rot: 2.3, sc: 0.78 }
    ];
    for (const ms of hillMillSpots) {
      const hm = new THREE.Group();
      // v3.9.5: приземляем дальние мельницы на склон (было y=2.2 в воздухе!) и красим башню в тёплую штукатурку
      hm.position.set(ms.x, -0.6, ms.z);
      hm.rotation.y = ms.rot;
      hm.scale.setScalar(ms.sc);
      const tw = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 3.7, 13.5, 7), millPlasterMat);
      tw.position.y = 5.8;
      hm.add(tw);
      const hBand = new THREE.Mesh(new THREE.CylinderGeometry(2.9, 3.1, 0.9, 7), woodMat);
      hBand.position.y = 4.0;
      hm.add(hBand);
      const rf = new THREE.Mesh(new THREE.ConeGeometry(3.1, 3.5, 7), roofMat);
      rf.position.y = 12.6;
      hm.add(rf);
      const hb = new THREE.Group();
      hb.position.set(0, 9.6, 2.5);
      for (let i = 0; i < 4; i++) {
        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.95, 6.0, 0.14), woodMat);
        arm.rotation.z = (i * Math.PI) / 2;
        arm.position.set(Math.sin((i * Math.PI) / 2) * 3.0, Math.cos((i * Math.PI) / 2) * 3.0, 0);
        hb.add(arm);
      }
      mergeStaticGroupByMaterial(hm, { castShadowMinSize: 999, buildOutlineGeo: true, receiveShadow: false });
      mergeStaticGroupByMaterial(hb, { castShadowMinSize: 999, buildOutlineGeo: true, receiveShadow: false });
      hm.add(hb);
      this.extraDistantBlades.push(hb);
      this.outlineMgr.addOutlineToGroup(hm, 0.18);
      this.root.add(hm);
    }

    const haystackMat = this._mat({ color: 0xe6b83d, rimStrength: 0.15 });
    const stackGeo = new THREE.SphereGeometry(3.2, 9, 7, 0, Math.PI * 2, 0, Math.PI * 0.55);
    const hillStacks = [
      [-65, -112], [-56, -116], [76, -108], [116, -24], [88, 96], [-48, 114], [-112, 46]
    ];
    for (let i = 0; i < hillStacks.length; i++) {
      const [hx, hz] = hillStacks[i];
      const st = new THREE.Mesh(stackGeo, haystackMat);
      const sc = 0.85 + (i % 3) * 0.25;
      st.scale.set(sc, sc * 0.88, sc);
      st.position.set(hx, 1.2, hz);
      this.root.add(st);
    }
  }

  /**
   * Объёмная крона деревьев, кустов и подсолнухов по периметру поля (инстансинг с мультяшной обводкой).
   */
  _buildPerimeterFoliage() {
    const landmarks = [
      { x: 0, z: -96, r: 22 },
      { x: 98, z: 18, r: 14 },
      { x: -100, z: -24, r: 16 }
    ];
    const nearLandmark = (x, z) => landmarks.some((l) => (x - l.x) ** 2 + (z - l.z) ** 2 < l.r * l.r);

    const trunkMat = this._mat({ color: 0x7a4b2a });
    const leafMat = this._mat({ color: 0x4ca63c, rimColor: 0xc9ff8a, rimStrength: 0.22 });
    const bushMat = this._mat({ color: 0x3b8e30, rimColor: 0xb8f57c, rimStrength: 0.18 });
    const inkMat = new THREE.MeshBasicMaterial({ color: 0x1e140c, side: THREE.BackSide });

    const treePositions = [];
    for (let i = 0; i < 42; i++) {
      const a = (i / 42) * Math.PI * 2 + (i % 2) * 0.04;
      const dist = 91.2 + (i % 3) * 2.4;
      const x = Math.cos(a) * dist;
      const z = Math.sin(a) * dist;
      if (nearLandmark(x, z)) continue;
      treePositions.push({ x, z, s: 0.9 + (i % 4) * 0.22, rot: i * 1.3 });
    }

    // Стволы деревьев
    const trunkGeo = new THREE.CylinderGeometry(0.42, 0.68, 4.2, 7);
    const trunkInst = new THREE.InstancedMesh(trunkGeo, trunkMat, treePositions.length);
    const trunkOut = new THREE.InstancedMesh(trunkGeo, inkMat, treePositions.length);

    // Пышные многосферные кроны (3 сферы на дерево)
    const puffGeo = new THREE.DodecahedronGeometry(2.35, 1);
    const leafInst = new THREE.InstancedMesh(puffGeo, leafMat, treePositions.length * 3);
    const leafOut = new THREE.InstancedMesh(puffGeo, inkMat, treePositions.length * 3);

    let leafIdx = 0;
    const _c = new THREE.Color();
    const leafPalette = [0x4ca63c, 0x5ab844, 0x3e9436, 0x6ec248];

    for (let i = 0; i < treePositions.length; i++) {
      const t = treePositions[i];
      _dummy.position.set(t.x, 1.45 * t.s, t.z);
      _dummy.rotation.set(0, t.rot, 0);
      _dummy.scale.set(t.s, t.s, t.s);
      _dummy.updateMatrix();
      trunkInst.setMatrixAt(i, _dummy.matrix);
      _dummy.scale.set(t.s * 1.12, t.s * 1.03, t.s * 1.12);
      _dummy.updateMatrix();
      trunkOut.setMatrixAt(i, _dummy.matrix);

      const offsets = [
        [0, 5.2, 0, 1.05],
        [-1.35, 4.3, 0.75, 0.80],
        [1.25, 4.4, -0.7, 0.84]
      ];
      _c.setHex(leafPalette[i % leafPalette.length]);
      for (const [ox, oy, oz, os] of offsets) {
        const cosR = Math.cos(t.rot);
        const sinR = Math.sin(t.rot);
        const wx = t.x + (ox * cosR - oz * sinR) * t.s;
        const wz = t.z + (ox * sinR + oz * cosR) * t.s;
        _dummy.position.set(wx, oy * t.s, wz);
        _dummy.rotation.set(0, t.rot + leafIdx * 0.7, 0);
        _dummy.scale.set(os * t.s, os * t.s * 0.88, os * t.s);
        _dummy.updateMatrix();
        leafInst.setMatrixAt(leafIdx, _dummy.matrix);
        leafInst.setColorAt(leafIdx, _c);
        _dummy.scale.set(os * t.s * 1.07, os * t.s * 0.94, os * t.s * 1.07);
        _dummy.updateMatrix();
        leafOut.setMatrixAt(leafIdx, _dummy.matrix);
        leafIdx++;
      }
    }
    trunkInst.instanceMatrix.needsUpdate = true;
    trunkOut.instanceMatrix.needsUpdate = true;
    leafInst.instanceMatrix.needsUpdate = true;
    if (leafInst.instanceColor) leafInst.instanceColor.needsUpdate = true;
    leafOut.instanceMatrix.needsUpdate = true;

    this.root.add(trunkInst, trunkOut, leafInst, leafOut);

    // Объёмные кусты вдоль кромки поля
    const bushSpots = [];
    for (let i = 0; i < 48; i++) {
      const a = (i / 48) * Math.PI * 2 + 0.03;
      const dist = 89.5 + (i % 3) * 2.8;
      const x = Math.cos(a) * dist;
      const z = Math.sin(a) * dist;
      if (nearLandmark(x, z)) continue;
      bushSpots.push({ x, z, s: 0.75 + (i % 3) * 0.25 });
    }
    const bushGeo = new THREE.DodecahedronGeometry(1.35, 1);
    const bushInst = new THREE.InstancedMesh(bushGeo, bushMat, bushSpots.length);
    const bushOut = new THREE.InstancedMesh(bushGeo, inkMat, bushSpots.length);
    for (let i = 0; i < bushSpots.length; i++) {
      const b = bushSpots[i];
      _dummy.position.set(b.x, 0.75 * b.s, b.z);
      _dummy.rotation.set(0, i * 1.1, 0);
      _dummy.scale.set(b.s * 1.25, b.s * 0.82, b.s);
      _dummy.updateMatrix();
      bushInst.setMatrixAt(i, _dummy.matrix);
      _dummy.scale.set(b.s * 1.33, b.s * 0.89, b.s * 1.08);
      _dummy.updateMatrix();
      bushOut.setMatrixAt(i, _dummy.matrix);
    }
    bushInst.instanceMatrix.needsUpdate = true;
    bushOut.instanceMatrix.needsUpdate = true;
    this.root.add(bushInst, bushOut);

    // Высокие мультяшные подсолнухи по границе поля
    const sfSpots = [];
    for (let i = 0; i < 56; i++) {
      const a = (i / 56) * Math.PI * 2 + 0.015;
      const dist = 87.6 + (i % 2) * 1.8;
      const x = Math.cos(a) * dist;
      const z = Math.sin(a) * dist;
      if (nearLandmark(x, z)) continue;
      sfSpots.push({ x, z, h: 2.1 + (i % 3) * 0.35, a });
    }
    const sfStemGeo = new THREE.CylinderGeometry(0.07, 0.11, 2.2, 8);
    const sfPetalGeo = new THREE.CylinderGeometry(0.64, 0.54, 0.14, 16);
    sfPetalGeo.rotateX(Math.PI / 2);
    const sfCenterGeo = new THREE.SphereGeometry(0.34, 12, 8);
    sfCenterGeo.scale(1, 1, 0.42);

    const sfStemMat = this._mat({ color: 0x3b8e30 });
    const sfPetalMat = this._mat({ color: 0xffd12a, rimColor: 0xfff6a6, rimStrength: 0.3 });
    const sfCenterMat = this._mat({ color: 0x4a2912 });

    const sfStems = new THREE.InstancedMesh(sfStemGeo, sfStemMat, sfSpots.length);
    const sfPetals = new THREE.InstancedMesh(sfPetalGeo, sfPetalMat, sfSpots.length);
    const sfCenters = new THREE.InstancedMesh(sfCenterGeo, sfCenterMat, sfSpots.length);

    for (let i = 0; i < sfSpots.length; i++) {
      const s = sfSpots[i];
      _dummy.position.set(s.x, s.h * 0.5, s.z);
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.set(1, s.h / 2.2, 1);
      _dummy.updateMatrix();
      sfStems.setMatrixAt(i, _dummy.matrix);

      // Повернуты лицом к центру поля / солнцу
      const faceYaw = Math.atan2(-s.x, -s.z);
      _dummy.position.set(s.x, s.h, s.z);
      _dummy.rotation.set(-0.22, faceYaw, 0);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      sfPetals.setMatrixAt(i, _dummy.matrix);
      sfCenters.setMatrixAt(i, _dummy.matrix);
    }
    sfStems.instanceMatrix.needsUpdate = true;
    sfPetals.instanceMatrix.needsUpdate = true;
    sfCenters.instanceMatrix.needsUpdate = true;
    this.root.add(sfStems, sfPetals, sfCenters);
  }

  _buildFieldIslands() {
    const grassPatchMat = this._mat({
      map: this.textures.meadowGrass,
      color: 0xdcf7c8,
      rimColor: 0xd9ff99,
      rimStrength: 0.14
    });
    const barkMat = this._mat({ map: this.textures.wood, color: 0x875630 });
    const darkWoodMat = this._mat({ map: this.textures.wood, color: 0x623d20 });
    const stoneMat = this._mat({ map: this.textures.stoneWall, color: 0xc2cbd0 });
    const mossStoneMat = this._mat({ map: this.textures.stoneWall, color: 0x95ad8e });
    const leafDark = this._mat({ color: 0x3b8c36, rimColor: 0x9ef07a, rimStrength: 0.22 });
    const leafLight = this._mat({ color: 0x58b044, rimColor: 0xc5ff9c, rimStrength: 0.26 });
    const pumpRedMat = this._mat({ color: 0xd64035, rimColor: 0xffb1a6, rimStrength: 0.25 });
    const metalMat = this._mat({ color: 0x454e59 });
    const waterMat = this._mat({ color: 0x49b7f5, rimColor: 0xd6f4ff, rimStrength: 0.35 });
    const flowerMats = [
      this._mat({ color: 0xe84a43 }), // мак
      this._mat({ color: 0x4b89f2 }), // василёк
      this._mat({ color: 0xfff4d4 }), // ромашка
      this._mat({ color: 0xffcc33 })  // лютик
    ];
    const flowerCenterMat = this._mat({ color: 0xffe04a });
    const stemMat = this._mat({ color: 0x3f8f34 });

    const addWildflowers = (group, radius, count, seedStart) => {
      let s = seedStart;
      const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
      const stemGeo = new THREE.CylinderGeometry(0.024, 0.032, 0.38, 6);
      const headGeo = new THREE.SphereGeometry(0.13, 10, 8);
      const centerGeo = new THREE.SphereGeometry(0.055, 8, 6);
      for (let i = 0; i < count; i++) {
        const ang = (i / count) * Math.PI * 2 + rnd() * 0.5;
        const dist = radius * (0.54 + rnd() * 0.38);
        const fx = Math.cos(ang) * dist;
        const fz = Math.sin(ang) * dist;
        const stem = new THREE.Mesh(stemGeo, stemMat);
        stem.position.set(fx, 0.22, fz);
        stem.userData.noOutline = true;
        group.add(stem);
        const head = new THREE.Mesh(headGeo, flowerMats[i % flowerMats.length]);
        head.position.set(fx, 0.42, fz);
        head.scale.set(1.15, 0.55, 1.15);
        this.outlineMgr.addOutline(head, 0.015);
        group.add(head);
        const center = new THREE.Mesh(centerGeo, flowerCenterMat);
        center.position.set(fx, 0.46, fz);
        center.userData.noOutline = true;
        group.add(center);
      }
    };

    // 1. Старый раскидистый дуб на пригорке с валунами, скамейкой и цветами
    const oakInfo = FIELD_ISLANDS[0];
    const oakGroup = new THREE.Group();
    oakGroup.position.set(oakInfo.x, 0, oakInfo.z);
    const knoll = new THREE.Mesh(new THREE.SphereGeometry(5.2, 28, 14, 0, Math.PI * 2, 0, Math.PI * 0.48), grassPatchMat);
    knoll.scale.set(1, 0.14, 1);
    knoll.position.y = -0.04;
    knoll.receiveShadow = true;
    knoll.userData.noOutline = true;
    oakGroup.add(knoll);
    this._addContactShadow(oakGroup, 3.8, 3.8, 0.08, 0, 0);

    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 1.04, 4.4, 14), barkMat);
    trunk.position.y = 2.2;
    trunk.castShadow = true;
    trunk.receiveShadow = true;
    this.outlineMgr.addOutline(trunk, 0.042);
    oakGroup.add(trunk);

    for (const [bx, by, bz, rz] of [[-1.1, 3.6, 0.2, 0.62], [1.05, 3.4, -0.3, -0.55]]) {
      const br = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.42, 2.2, 10), barkMat);
      br.position.set(bx, by, bz);
      br.rotation.z = rz;
      br.castShadow = true;
      this.outlineMgr.addOutline(br, 0.032);
      oakGroup.add(br);
    }

    const crownSpecs = [
      [0, 5.6, 0, 2.75, leafDark],
      [-2.1, 4.9, 0.7, 2.05, leafLight],
      [2.15, 4.8, -0.6, 2.1, leafDark],
      [0.4, 5.1, 2.0, 1.85, leafLight],
      [-0.5, 5.0, -1.9, 1.9, leafLight]
    ];
    for (const [cx, cy, cz, cr, mat] of crownSpecs) {
      const blob = new THREE.Mesh(new THREE.IcosahedronGeometry(cr, 2), mat);
      blob.position.set(cx, cy, cz);
      blob.scale.set(1.08, 0.82, 1.05);
      blob.castShadow = true;
      blob.receiveShadow = true;
      oakGroup.add(blob);
    }

    // Валуны и деревянная скамейка под дубом
    for (const [rx, rz, rs, mat] of [[-2.0, 1.5, 0.95, stoneMat], [-1.2, 2.2, 0.62, mossStoneMat], [1.9, -1.5, 0.85, stoneMat]]) {
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(rs, 1), mat);
      rock.position.set(rx, rs * 0.48, rz);
      rock.scale.set(1.2, 0.75, 1.0);
      rock.rotation.y = rx;
      rock.castShadow = true;
      rock.receiveShadow = true;
      oakGroup.add(rock);
    }
    const benchSeat = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.16, 0.55), barkMat);
    benchSeat.position.set(1.75, 0.62, 1.55);
    benchSeat.rotation.y = -0.65;
    benchSeat.castShadow = true;
    oakGroup.add(benchSeat);
    for (const lx of [-0.65, 0.65]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.58, 0.48), darkWoodMat);
      leg.position.set(1.75 + Math.cos(-0.65) * lx, 0.3, 1.55 - Math.sin(-0.65) * lx);
      leg.rotation.y = -0.65;
      leg.castShadow = true;
      oakGroup.add(leg);
    }
    addWildflowers(oakGroup, 4.6, 12, 1001);
    mergeStaticGroupByMaterial(oakGroup, { castShadowMinSize: 0.38 , buildOutlineGeo: true });
    this.outlineMgr.addOutlineToGroup(oakGroup, 0.036);
    freezeStaticMatrices(oakGroup);
    this.root.add(oakGroup);
    this.obstacles.push({ x: oakInfo.x, z: oakInfo.z, r: oakInfo.collisionRadius });

    // 2. Старая каменная межа и покосившийся указатель
    const wallInfo = FIELD_ISLANDS[1];
    const wallGroup = new THREE.Group();
    wallGroup.position.set(wallInfo.x, 0, wallInfo.z);
    wallGroup.rotation.y = 0.42;
    const wallPad = new THREE.Mesh(new THREE.SphereGeometry(4.6, 28, 12, 0, Math.PI * 2, 0, Math.PI * 0.48), grassPatchMat);
    wallPad.scale.set(1, 0.08, 1);
    wallPad.position.y = -0.02;
    wallPad.receiveShadow = true;
    wallPad.userData.noOutline = true;
    wallGroup.add(wallPad);
    this._addContactShadow(wallGroup, 3.2, 1.6, 0.05, 0, 0);

    const stones = [
      [-1.85, 0.46, 0, 1.15, 0.9, 0.85, stoneMat],
      [-0.7, 0.55, 0.06, 1.25, 1.05, 0.92, mossStoneMat],
      [0.55, 0.48, -0.05, 1.2, 0.95, 0.88, stoneMat],
      [1.7, 0.38, 0.04, 1.0, 0.72, 0.82, mossStoneMat],
      [-1.15, 1.16, 0.02, 0.95, 0.62, 0.72, stoneMat],
      [0.1, 1.12, -0.04, 0.88, 0.58, 0.7, stoneMat]
    ];
    for (const [sx, sy, sz, sw, sh, sd, mat] of stones) {
      const blk = new THREE.Mesh(new THREE.BoxGeometry(sw, sh, sd), mat);
      blk.position.set(sx, sy, sz);
      blk.rotation.z = (sx * 0.04);
      blk.castShadow = true;
      blk.receiveShadow = true;
      this.outlineMgr.addOutline(blk, 0.032);
      wallGroup.add(blk);
    }

    // Деревянный указатель рядом с межой
    const signPost = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 2.5, 10), darkWoodMat);
    signPost.position.set(2.3, 1.22, -0.55);
    signPost.rotation.z = -0.08;
    signPost.castShadow = true;
    this.outlineMgr.addOutline(signPost, 0.024);
    wallGroup.add(signPost);
    const arrowBoard = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.38, 0.12), barkMat);
    arrowBoard.position.set(1.85, 2.15, -0.55);
    arrowBoard.rotation.y = 0.25;
    arrowBoard.rotation.z = 0.06;
    arrowBoard.castShadow = true;
    this.outlineMgr.addOutline(arrowBoard, 0.024);
    wallGroup.add(arrowBoard);
    // Пасхалка v3.0.0: припаркованный спортбайк NRG-500 (GTA: San Andreas) у каменной межи!
    const nrgBuilt = buildNrg500_300((opts) => this._mat(opts), this.textures300);
    const nrg = nrgBuilt.group;
    nrg.scale.setScalar(1.06);
    mergeStaticGroupByMaterial(nrg, { castShadowMinSize: 0.35 , buildOutlineGeo: true });
    nrg.position.set(-0.25, 0.04, 1.95);
    nrg.rotation.y = 0.42;
    this.outlineMgr.addOutlineToGroup(nrg, 0.015);
    freezeStaticMatrices(nrg);
    this._distanceCulledGroups.push({ group: nrg, x: wallInfo.x, z: wallInfo.z, maxDist: 66 });
    this._addContactShadow(wallGroup, 1.45, 0.72, 0.05, -0.25, 1.95);
    wallGroup.add(nrg);
    this._parkedNrg500 = nrg;

    addWildflowers(wallGroup, 4.0, 10, 2002);
    // v3.9.0: Батчинг статики каменной межи + дистанционный куллинг
    wallGroup.remove(nrg);
    mergeStaticGroupByMaterial(wallGroup, { castShadowMinSize: 0.35 , buildOutlineGeo: true });
    wallGroup.add(nrg);
    this._distanceCulledGroups.push({ group: wallGroup, x: wallInfo.x, z: wallInfo.z, maxDist: this.isMobile ? 46 : 82 });
    this.root.add(wallGroup);
    this.obstacles.push({ x: wallInfo.x, z: wallInfo.z, r: wallInfo.collisionRadius });

    // 3. Полевая колонка-насос, деревянное корыто, поленница и старое колесо телеги
    const pumpInfo = FIELD_ISLANDS[2];
    const pumpGroup = new THREE.Group();
    pumpGroup.position.set(pumpInfo.x, 0, pumpInfo.z);
    const pumpPad = new THREE.Mesh(new THREE.SphereGeometry(4.4, 28, 12, 0, Math.PI * 2, 0, Math.PI * 0.48), grassPatchMat);
    pumpPad.scale.set(1, 0.08, 1);
    pumpPad.position.y = -0.02;
    pumpPad.receiveShadow = true;
    pumpPad.userData.noOutline = true;
    pumpGroup.add(pumpPad);
    this._addContactShadow(pumpGroup, 2.9, 2.4, 0.05, 0, 0);

    // Каменная плита и красная ручная колонка
    const slab = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.2, 1.3), stoneMat);
    slab.position.set(-0.9, 0.1, -0.3);
    slab.receiveShadow = true;
    pumpGroup.add(slab);
    const pumpBody = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 1.35, 14), pumpRedMat);
    pumpBody.position.set(-0.9, 0.85, -0.3);
    pumpBody.castShadow = true;
    pumpGroup.add(pumpBody);
    const pumpCap = new THREE.Mesh(new THREE.SphereGeometry(0.26, 14, 10), metalMat);
    pumpCap.position.set(-0.9, 1.56, -0.3);
    pumpGroup.add(pumpCap);
    const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.55, 10), metalMat);
    spout.position.set(-0.55, 1.16, -0.3);
    spout.rotation.z = -1.2;
    pumpGroup.add(spout);
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.1, 0.1), metalMat);
    handle.position.set(-1.35, 1.32, -0.3);
    handle.rotation.z = 0.35;
    pumpGroup.add(handle);

    // Деревянное корыто с водой
    const trough = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.55, 0.85), barkMat);
    trough.position.set(0.35, 0.28, -0.3);
    trough.castShadow = true;
    trough.receiveShadow = true;
    pumpGroup.add(trough);
    const waterTop = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.08, 0.68), waterMat);
    waterTop.position.set(0.35, 0.54, -0.3);
    waterTop.userData.noOutline = true;
    pumpGroup.add(waterTop);

    // Поленница дров
    const logGeo = new THREE.CylinderGeometry(0.18, 0.19, 1.35, 10);
    logGeo.rotateX(Math.PI / 2);
    const logPos = [
      [1.45, 0.19, 0.85], [1.85, 0.19, 0.85], [2.25, 0.19, 0.85],
      [1.65, 0.51, 0.85], [2.05, 0.51, 0.85],
      [1.85, 0.83, 0.85]
    ];
    for (const [lx, ly, lz] of logPos) {
      const log = new THREE.Mesh(logGeo, barkMat);
      log.position.set(lx, ly, lz);
      log.castShadow = true;
      pumpGroup.add(log);
    }

    // Старое деревянное колесо телеги, прислонённое к поленнице
    const wheelRim = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.09, 10, 20), darkWoodMat);
    wheelRim.position.set(0.95, 0.68, 1.25);
    wheelRim.rotation.y = 0.55;
    wheelRim.rotation.x = -0.22;
    wheelRim.castShadow = true;
    pumpGroup.add(wheelRim);
    for (let k = 0; k < 4; k++) {
      const spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.32, 8), barkMat);
      spoke.rotation.z = (k * Math.PI) / 4;
      wheelRim.add(spoke);
    }

    addWildflowers(pumpGroup, 3.8, 10, 3003);
    mergeStaticGroupByMaterial(pumpGroup, { castShadowMinSize: 0.35 , buildOutlineGeo: true });
    this.outlineMgr.addOutlineToGroup(pumpGroup, 0.026);
    freezeStaticMatrices(pumpGroup);
    this.root.add(pumpGroup);
    this.obstacles.push({ x: pumpInfo.x, z: pumpInfo.z, r: pumpInfo.collisionRadius });
  }

  _buildFishingLake() {
    const lx = LAKE_ZONE.x;
    const lz = LAKE_ZONE.z;
    const g = new THREE.Group();

    // v3.5.0: Одобренный 3-зонный солнечный пляж, живая 5-слойная анимированная вода,
    // 4 варианта камышей, фонарный столб на пирсе, полая лодка, зонт с шезлонгом,
    // полотенце с аксессуарами, ведёрко с песочным замком и пышная прибрежная флора!
    const beachBuilt = buildBeachAndLake350(
      (opts) => this._mat(opts),
      this.textures300,
      this.outlineMgr,
      LAKE_ZONE,
      this._distanceCulledGroups
    );
    g.add(beachBuilt.group);
    this._fishingLakeWater = beachBuilt.waterMesh;
    this._beachLake350 = beachBuilt;
    // v3.9.0: Дистанционный куллинг пляжа/озера (в хабе экономит ~388 draw calls и ~232k треугольников)
    this._distanceCulledGroups.push({ group: beachBuilt.group, x: LAKE_ZONE.x, z: LAKE_ZONE.z, maxDist: this.isMobile ? 54 : 74 });
    const pierYaw = beachBuilt.pierYaw;

    // 2 одобренных стульчика рыбака (соло + кооп!) + полуоткрытый ящик с банками «КОЛОС»
    this.fishingRods = [];
    this.fishingRings = [];
    const seatStations = [HUB_STATIONS.fishingChair1, HUB_STATIONS.fishingChair2];

    for (let i = 0; i < seatStations.length; i++) {
      const st = seatStations[i];
      const chairBuilt = buildFishermanChair310((opts) => this._mat(opts), this.textures300);
      const chair = chairBuilt.group;
      chair.scale.setScalar(0.95);
      mergeStaticGroupByMaterial(chair, { castShadowMinSize: 0.35 , buildOutlineGeo: true });
      chair.position.copy(st.pos);
      chair.rotation.y = st.yaw;
      this.outlineMgr.addOutlineToGroup(chair, 0.015);
      freezeStaticMatrices(chair);
      this._distanceCulledGroups.push({ group: chair, x: st.pos.x, z: st.pos.z, maxDist: this.isMobile ? 52 : 64 });
      g.add(chair);

      const rodBuilt = buildFishingRod3States310((opts) => this._mat(opts), this.textures300);
      mergeStaticGroupByMaterial(rodBuilt.held, { castShadowMinSize: 0.99 , buildOutlineGeo: true });
      mergeStaticGroupByMaterial(rodBuilt.cast, { castShadowMinSize: 0.99 , buildOutlineGeo: true });
      mergeStaticGroupByMaterial(rodBuilt.hooked, { castShadowMinSize: 0.99 , buildOutlineGeo: true });
      rodBuilt.group.scale.setScalar(1.05);
      rodBuilt.group.position.set(
        st.pos.x + Math.sin(st.yaw) * 0.65,
        st.pos.y + 0.55,
        st.pos.z + Math.cos(st.yaw) * 0.65
      );
      rodBuilt.group.rotation.y = st.yaw - Math.PI / 2;
      rodBuilt.group.visible = false;
      this.outlineMgr.addOutlineToGroup(rodBuilt.held, 0.012);
      this.outlineMgr.addOutlineToGroup(rodBuilt.cast, 0.012);
      this.outlineMgr.addOutlineToGroup(rodBuilt.hooked, 0.012);
      g.add(rodBuilt.group);
      this.fishingRods.push(rodBuilt);

      const ring = this._createZoneRing(0x4cc9f0, 1.05);
      ring.position.set(st.interactPos.x, 0.30, st.interactPos.z);
      g.add(ring);
      this.fishingRings.push(ring);
    }

    // Полуоткрытый ящик-холодильник с банками «КОЛОС» прямо между стульчиками на мостке!
    const coolerBuilt = buildBeerCooler310((opts) => this._mat(opts), this.textures300);
    const cooler = coolerBuilt.group;
    cooler.scale.setScalar(0.92);
    mergeStaticGroupByMaterial(cooler, { castShadowMinSize: 0.35 , buildOutlineGeo: true });
    cooler.position.set(50.15, 0.28, 42.05);
    cooler.rotation.y = pierYaw + 0.25;
    this.outlineMgr.addOutlineToGroup(cooler, 0.014);
    freezeStaticMatrices(cooler);
    this._distanceCulledGroups.push({ group: cooler, x: 50.15, z: 42.05, maxDist: this.isMobile ? 48 : 58 });
    g.add(cooler);

    this.root.add(g);
    for (const ob of beachBuilt.obstacles) {
      this.obstacles.push(ob);
    }
  }

  setFishingSeatState(seatIndex, rodState) {
    if (!this.fishingRods || seatIndex == null || !this.fishingRods[seatIndex]) return;
    const rod = this.fishingRods[seatIndex];
    if (!rodState) {
      rod.group.visible = false;
      return;
    }
    rod.group.visible = true;
    rod.setState(rodState);
  }

  getFishingSeatTransform(seatIndex = 0) {
    const st = seatIndex === 1 ? HUB_STATIONS.fishingChair2 : HUB_STATIONS.fishingChair1;
    return {
      x: st.pos.x,
      y: st.pos.y + 0.34,
      z: st.pos.z,
      yaw: st.yaw,
      exitX: st.interactPos.x - Math.sin(st.yaw) * 0.9,
      exitZ: st.interactPos.z - Math.cos(st.yaw) * 0.9
    };
  }

  _buildScarecrows() {
    const positions = [
      [-32, -28], [34, -30], [-45, 22], [44, 26],
      [0, -56], [0, 56], [-62, -6], [62, 6]
    ];
    for (let i = 0; i < positions.length; i++) {
      const [x, z] = positions[i];
      const sc = buildScarecrow280(i % 3, (opts) => this._mat(opts), this.textures280);
      sc.position.set(x, 0, z);
      sc.rotation.y = i * 1.1;
      mergeStaticGroupByMaterial(sc, { castShadowMinSize: 0.35 , buildOutlineGeo: true });
      this.outlineMgr.addOutlineToGroup(sc, 0.036);
      freezeStaticMatrices(sc);
      this.root.add(sc);
      this.obstacles.push({ x, z, r: 0.75 });
    }
  }

  _buildHayBales() {
    const spots = [
      [-24, 18], [26, 20], [-28, -48], [30, -52],
      [-55, -34], [56, -32], [-52, 46], [32, 54]
    ];
    const lakeClearR = LAKE_ZONE.shoreRadius + 3.0;
    for (let i = 0; i < spots.length; i++) {
      const [x, z] = spots[i];
      if (Math.hypot(x - LAKE_ZONE.x, z - LAKE_ZONE.z) < lakeClearR) continue;
      const variantIdx = i % 4;
      const g = buildFieldHayBale370(variantIdx, (opts) => this._mat(opts), this.textures370);
      g.position.set(x, 0, z);
      g.rotation.y = i * 0.92;

      enableShadowsRecursive(g, true, true);
      mergeStaticGroupByMaterial(g, { castShadowMinSize: 0.35, buildOutlineGeo: true });
      this.outlineMgr.addOutlineToGroup(g, 0.036);
      freezeStaticMatrices(g);
      this.root.add(g);
      this._distanceCulledGroups.push({ group: g, x, z, maxDist: this.isMobile ? 58 : 92 });
      this.obstacles.push({ x, z, r: variantIdx === 3 ? 1.72 : 1.45 });
    }
  }

  _buildFieldTreasures() {
    for (let i = 0; i < 5; i++) {
      const built = buildFieldChest370((opts) => this._mat(opts), this.textures370, 0);
      const g = built.group;
      if (built.lidPivot) g.remove(built.lidPivot);
      mergeStaticGroupByMaterial(g, { castShadowMinSize: 0.35, buildOutlineGeo: true });
      if (built.lidPivot) {
        mergeStaticGroupByMaterial(built.lidPivot, { castShadowMinSize: 0.35, buildOutlineGeo: true });
        g.add(built.lidPivot);
      }
      g.scale.setScalar(1.06);
      this.outlineMgr.addOutlineToGroup(g, 0.024);
      this.root.add(g);

      const rec = {
        id: i,
        group: g,
        lidPivot: built.lidPivot,
        active: true,
        openState: 'closed', // 'closed' | 'opening' | 'open_hold' | 'closing_out' | 'hidden'
        openTimer: 0,
        respawnTimer: 0,
        coins: 15 + i * 4,
        x: 0,
        z: 0,
        baseRotY: i * 1.2
      };
      this._placeTreasureRandomly(rec, i);
      rec.idx = i;
      this.fieldTreasures.push(rec);
    }
  }

  _placeTreasureRandomly(rec, sectorHint = 0) {
    let tx = 0;
    let tz = 0;
    for (let attempt = 0; attempt < 24; attempt++) {
      const baseAngle = (sectorHint / 5) * Math.PI * 2 + Math.random() * 1.1 + attempt * 0.25;
      const dist = 26 + Math.random() * 48;
      tx = Math.cos(baseAngle) * dist;
      tz = Math.sin(baseAngle) * dist;
      const blocked = FIELD_ISLANDS.some((isl) => {
        const dx = tx - isl.x;
        const dz = tz - isl.z;
        const pad = isl.clearRadius + 1.4;
        return dx * dx + dz * dz < pad * pad;
      });
      if (!blocked) break;
    }
    rec.x = tx;
    rec.z = tz;
    rec.coins = 14 + Math.floor(Math.random() * 19);
    rec.active = true;
    rec.openState = 'closed';
    rec.openTimer = 0;
    rec.respawnTimer = 0;
    if (rec.lidPivot) rec.lidPivot.rotation.x = 0;
    rec.group.scale.setScalar(1.06);
    rec.group.position.set(rec.x, 0, rec.z);
    rec.group.rotation.y = Math.random() * Math.PI * 2;
    rec.group.visible = true;
  }

  findNearestTreasure(playerPos, maxDist = 3.2) {
    let best = null;
    let bestDistSq = maxDist * maxDist;
    for (let i = 0; i < this.fieldTreasures.length; i++) {
      const tr = this.fieldTreasures[i];
      if (!tr.active) continue;
      const dx = tr.x - playerPos.x;
      const dz = tr.z - playerPos.z;
      const dSq = dx * dx + dz * dz;
      if (dSq < bestDistSq) {
        bestDistSq = dSq;
        best = tr;
      }
    }
    return best;
  }

  collectTreasure(treasure) {
    if (!treasure || !treasure.active) return null;
    const reward = { coins: treasure.coins, x: treasure.x, z: treasure.z };
    treasure.active = false;
    // Плавная анимация открытия крышки с демонстрацией золота внутри перед исчезновением!
    treasure.openState = 'opening';
    treasure.openTimer = 0;
    treasure.respawnTimer = 75 + Math.random() * 40;
    return reward;
  }

  getActiveTreasurePositions() {
    const out = [];
    for (let i = 0; i < this.fieldTreasures.length; i++) {
      if (this.fieldTreasures[i].active) out.push(this.fieldTreasures[i]);
    }
    return out;
  }

  /**
   * Интерактивный разрушаемый песочный замок на пляже v3.7.0 (рядом с ведёрком и лопаткой).
   */
  _buildDestructibleSandcastle() {
    const built = buildDestructibleSandcastle370((opts) => this._mat(opts), this.textures370);
    const sx = LAKE_ZONE.x + 9.2;
    const sy = 0.16;
    const sz = LAKE_ZONE.z + 6.7;
    built.group.position.set(sx, sy, sz);
    built.group.rotation.y = -2.25;
    built.group.scale.setScalar(0.95);

    mergeStaticGroupByMaterial(built.intactGroup, { castShadowMinSize: 0.35, buildOutlineGeo: true });
    mergeStaticGroupByMaterial(built.ruinedGroup, { castShadowMinSize: 0.35, buildOutlineGeo: true });
    this.outlineMgr.addOutlineToGroup(built.group, 0.020);
    this.root.add(built.group);
    this._distanceCulledGroups.push({ group: built.group, x: sx, z: sz, maxDist: this.isMobile ? 62 : 95 });

    this.sandcastle = {
      group: built.group,
      intactGroup: built.intactGroup,
      ruinedGroup: built.ruinedGroup,
      x: sx,
      y: sy,
      z: sz,
      intact: true,
      popTimer: 0,
      autoRebuildTimer: 0,
      smashCount: 0,
    };
  }

  smashSandcastle(particles = null) {
    const sc = this.sandcastle;
    if (!sc || !sc.intact) return false;
    sc.intact = false;
    sc.intactGroup.visible = false;
    sc.ruinedGroup.visible = true;
    sc.popTimer = 0.35;
    sc.autoRebuildTimer = 90.0;
    sc.smashCount += 1;
    if (particles && typeof particles.spawnSandBurst === 'function') {
      particles.spawnSandBurst(sc.x, sc.y + 0.35, sc.z, 32);
    }
    return true;
  }

  rebuildSandcastle(particles = null) {
    const sc = this.sandcastle;
    if (!sc || sc.intact) return false;
    sc.intact = true;
    sc.intactGroup.visible = true;
    sc.ruinedGroup.visible = false;
    sc.popTimer = 0.42;
    sc.autoRebuildTimer = 0;
    if (particles && typeof particles.spawnSandRebuildPuff === 'function') {
      particles.spawnSandRebuildPuff(sc.x, sc.y + 0.15, sc.z);
    }
    return true;
  }

  /**
   * Живая фауна v3.7.0: 10 полевых ворон (взлетают при приближении) + 14 порхающих бабочек (3 вида).
   */
  _buildFauna() {
    const crowSpots = [
      [-18, 22], [22, 16], [-32, -16], [28, -24], [-14, -38],
      [38, 34], [-42, 28], [16, 42], [-26, 48], [44, -8],
    ];
    for (let i = 0; i < crowSpots.length; i++) {
      const [cx, cz] = crowSpots[i];
      const built = buildFieldCrow370((opts) => this._mat(opts), this.textures370);
      const crowDyn = [built.head, built.foldedWings, built.flyingWings, built.legsGroup].filter(Boolean);
      for (const cd of crowDyn) built.bodyRoot.remove(cd);
      mergeStaticGroupByMaterial(built.bodyRoot, { castShadowMinSize: 999, buildOutlineGeo: true, receiveShadow: false });
      for (const part of [built.head, built.foldedWings, built.leftWing, built.rightWing, built.legsGroup]) {
        if (part) mergeStaticGroupByMaterial(part, { castShadowMinSize: 999, buildOutlineGeo: true, receiveShadow: false });
      }
      for (const cd of crowDyn) built.bodyRoot.add(cd);
      built.group.position.set(cx, 0, cz);
      built.group.rotation.y = (i * 1.37) % (Math.PI * 2);
      built.group.scale.setScalar(1.08);
      this.outlineMgr.addOutlineToGroup(built.group, 0.015);
      this.root.add(built.group);

      this.fieldCrows.push({
        ...built,
        homeX: cx,
        homeZ: cz,
        x: cx,
        y: 0,
        z: cz,
        vx: 0,
        vy: 0,
        vz: 0,
        yaw: built.group.rotation.y,
        state: 'perched',
        timer: 0,
        phase: i * 1.13,
        peckTimer: 1.5 + (i % 4) * 0.9,
      });
    }

    const bfAnchors = [
      { x: -3.5, z: 3.0, r: 2.8, y: 1.35 },
      { x: 4.2, z: 2.5, r: 2.6, y: 1.45 },
      { x: 0.5, z: -2.0, r: 3.2, y: 1.55 },
      { x: 9.2, z: -0.5, r: 2.4, y: 1.65 },
      { x: -7.5, z: -3.5, r: 2.6, y: 1.50 },
      { x: 2.0, z: 9.5, r: 3.0, y: 1.35 },
      { x: -4.8, z: 8.2, r: 2.5, y: 1.40 },
      { x: 6.5, z: 6.8, r: 2.8, y: 1.45 },
      { x: FIELD_ISLANDS[0].x, z: FIELD_ISLANDS[0].z, r: 4.5, y: 1.75 },
      { x: FIELD_ISLANDS[0].x + 1.5, z: FIELD_ISLANDS[0].z - 1.2, r: 3.8, y: 1.95 },
      { x: FIELD_ISLANDS[1].x, z: FIELD_ISLANDS[1].z, r: 3.8, y: 1.55 },
      { x: FIELD_ISLANDS[2].x, z: FIELD_ISLANDS[2].z, r: 3.8, y: 1.60 },
      { x: LAKE_ZONE.x + 7.5, z: LAKE_ZONE.z + 9.0, r: 3.4, y: 1.45 },
      { x: LAKE_ZONE.x - 6.0, z: LAKE_ZONE.z + 8.5, r: 3.6, y: 1.50 },
    ];
    // InstancedMesh-батчинг всех 14 бабочек (84 -> 7 draw calls при 100% сохранении 3 видов, обводок и взмахов крыльев!)
    const bfCount = bfAnchors.length;
    const speciesWingMats = [null, null, null];
    let bodyGeo = null;
    let bodyMat = null;
    let rightWingGeo = null;

    for (let sp = 0; sp < 3; sp++) {
      const tmpl = buildButterfly370(sp, (opts) => this._mat(opts), this.textures370);
      if (tmpl.leftWing) tmpl.group.remove(tmpl.leftWing);
      if (tmpl.rightWing) tmpl.group.remove(tmpl.rightWing);
      if (sp === 0) {
        mergeStaticGroupByMaterial(tmpl.group, { castShadowMinSize: 999, buildOutlineGeo: false, receiveShadow: false });
        tmpl.group.traverse((o) => {
          if (o.isMesh && !bodyGeo) {
            bodyGeo = o.geometry;
            bodyMat = o.material;
          }
        });
      }
      if (tmpl.rightWing) {
        tmpl.rightWing.position.set(0, 0, 0);
        tmpl.rightWing.scale.set(1, 1, 1);
        mergeStaticGroupByMaterial(tmpl.rightWing, { castShadowMinSize: 999, buildOutlineGeo: false, receiveShadow: false });
        tmpl.rightWing.traverse((o) => {
          if (o.isMesh) {
            if (!rightWingGeo) rightWingGeo = o.geometry;
            if (!speciesWingMats[sp]) speciesWingMats[sp] = o.material;
          }
        });
      }
    }

    const bfInkMat = new THREE.MeshBasicMaterial({ color: 0x1a120b, side: THREE.BackSide });
    const bfBodyInst = new THREE.InstancedMesh(bodyGeo, bodyMat, bfCount);
    const bfBodyOutInst = new THREE.InstancedMesh(this._makeExtrudedOutlineGeo(bodyGeo, 0.0065, false), bfInkMat, bfCount);
    const bfRightWingOutInst = new THREE.InstancedMesh(this._makeExtrudedOutlineGeo(rightWingGeo, 0.0055, false), bfInkMat, bfCount);
    const bfLeftWingOutInst = new THREE.InstancedMesh(this._makeExtrudedOutlineGeo(rightWingGeo, 0.0055, true), bfInkMat, bfCount);

    for (const im of [bfBodyInst, bfBodyOutInst, bfRightWingOutInst, bfLeftWingOutInst]) {
      im.frustumCulled = false;
      im.castShadow = false;
      im.receiveShadow = false;
    }
    for (const om of [bfBodyOutInst, bfRightWingOutInst, bfLeftWingOutInst]) {
      om.visible = this.outlineMgr.enabled;
      om.renderOrder = -1;
      this.outlineMgr.outlineMeshes.push(om);
    }

    const speciesCounts = [0, 0, 0];
    for (let i = 0; i < bfCount; i++) speciesCounts[i % 3]++;
    const bfWingInsts = [0, 1, 2].map((sp) => {
      const im = new THREE.InstancedMesh(rightWingGeo, speciesWingMats[sp], Math.max(1, speciesCounts[sp] * 2));
      im.frustumCulled = false;
      im.castShadow = false;
      im.receiveShadow = false;
      return im;
    });

    const bfGroup = new THREE.Group();
    bfGroup.name = 'butterflies_instanced';
    bfGroup.add(bfBodyInst, bfBodyOutInst, bfRightWingOutInst, bfLeftWingOutInst, ...bfWingInsts);
    this.root.add(bfGroup);

    this._bfInstanced = {
      group: bfGroup,
      bodyInst: bfBodyInst,
      bodyOutInst: bfBodyOutInst,
      leftWingOutInst: bfLeftWingOutInst,
      rightWingOutInst: bfRightWingOutInst,
      wingInsts: bfWingInsts,
      matBody: new THREE.Matrix4(),
      matWingLocal: new THREE.Matrix4(),
      matWingWorld: new THREE.Matrix4(),
      zeroMat: new THREE.Matrix4().makeScale(0, 0, 0),
      tmpPos: new THREE.Vector3(),
      tmpQuat: new THREE.Quaternion(),
      tmpScale: new THREE.Vector3(),
      tmpEuler: new THREE.Euler(0, 0, 0, 'YXZ'),
    };

    const speciesCursor = [0, 0, 0];
    for (let i = 0; i < bfCount; i++) {
      const a = bfAnchors[i];
      const sp = i % 3;
      const slot = speciesCursor[sp]++;
      this.butterflies.push({
        index: i,
        species: sp,
        wingSlotL: slot * 2,
        wingSlotR: slot * 2 + 1,
        ax: a.x,
        ay: a.y,
        az: a.z,
        x: a.x,
        y: a.y,
        z: a.z,
        yaw: 0,
        scale: 1.05 + (i % 3) * 0.10,
        visible: true,
        radius: a.r,
        speed: 0.48 + (i % 5) * 0.11,
        phase: i * 1.47,
        flapSpeed: 13.5 + (i % 4) * 2.1,
      });
    }
    // Инициализируем матрицы на t = 0
    this._updateFauna(0, 0, null);
  }

  _makeExtrudedOutlineGeo(srcGeo, thickness = 0.01, mirrorX = false) {
    const g = srcGeo.clone();
    if (!g.attributes.normal) g.computeVertexNormals();
    const pos = g.attributes.position;
    const norm = g.attributes.normal;
    for (let i = 0; i < pos.count; i++) {
      let px = pos.getX(i) + norm.getX(i) * thickness;
      let py = pos.getY(i) + norm.getY(i) * thickness;
      let pz = pos.getZ(i) + norm.getZ(i) * thickness;
      if (mirrorX) px = -px;
      pos.setXYZ(i, px, py, pz);
    }
    pos.needsUpdate = true;
    if (mirrorX) {
      if (g.index) {
        const idx = g.index.array;
        for (let i = 0; i < idx.length; i += 3) {
          const tmp = idx[i + 1];
          idx[i + 1] = idx[i + 2];
          idx[i + 2] = tmp;
        }
        g.index.needsUpdate = true;
      } else {
        for (let i = 0; i < pos.count; i += 3) {
          const x1 = pos.getX(i + 1), y1 = pos.getY(i + 1), z1 = pos.getZ(i + 1);
          pos.setXYZ(i + 1, pos.getX(i + 2), pos.getY(i + 2), pos.getZ(i + 2));
          pos.setXYZ(i + 2, x1, y1, z1);
        }
        pos.needsUpdate = true;
      }
      g.computeVertexNormals();
    }
    if (g.attributes.uv) g.deleteAttribute('uv');
    if (g.attributes.color) g.deleteAttribute('color');
    return g;
  }

  _updateFauna(dt, elapsed, playerPos) {
    const px = playerPos ? playerPos.x : 0;
    const pz = playerPos ? playerPos.z : 0;
    const bfi = this._bfInstanced;
    if (bfi) {
      const bfMaxD = this.isMobile ? 28 : 48;
      const bfMaxDSq = bfMaxD * bfMaxD;
      const {
        bodyInst, bodyOutInst, leftWingOutInst, rightWingOutInst, wingInsts,
        matBody, matWingLocal, matWingWorld, zeroMat, tmpPos, tmpQuat, tmpScale, tmpEuler
      } = bfi;
      let anyVisible = false;
      let dirty = false;
      const speciesDirty = [false, false, false];

      for (let i = 0; i < this.butterflies.length; i++) {
        const b = this.butterflies[i];
        const bdSq = (b.ax - px) * (b.ax - px) + (b.az - pz) * (b.az - pz);
        if (playerPos && bdSq > bfMaxDSq) {
          if (b.visible) {
            b.visible = false;
            bodyInst.setMatrixAt(b.index, zeroMat);
            bodyOutInst.setMatrixAt(b.index, zeroMat);
            leftWingOutInst.setMatrixAt(b.index, zeroMat);
            rightWingOutInst.setMatrixAt(b.index, zeroMat);
            wingInsts[b.species].setMatrixAt(b.wingSlotL, zeroMat);
            wingInsts[b.species].setMatrixAt(b.wingSlotR, zeroMat);
            dirty = true;
            speciesDirty[b.species] = true;
          }
          continue;
        }
        b.visible = true;
        anyVisible = true;
        dirty = true;
        speciesDirty[b.species] = true;

        const t = elapsed * b.speed + b.phase;
        const nx = b.ax + Math.cos(t) * b.radius;
        const nz = b.az + Math.sin(t * 2.0) * b.radius * 0.55;
        const ny = b.ay + Math.sin(t * 2.7 + b.phase) * 0.36;
        const dx = nx - b.x;
        const dz = nz - b.z;
        b.x = nx;
        b.y = ny;
        b.z = nz;
        if (dx * dx + dz * dz > 1e-7) {
          b.yaw = Math.atan2(dx, dz);
        }

        tmpPos.set(nx, ny, nz);
        tmpEuler.set(0, b.yaw, 0);
        tmpQuat.setFromEuler(tmpEuler);
        tmpScale.setScalar(b.scale);
        matBody.compose(tmpPos, tmpQuat, tmpScale);
        bodyInst.setMatrixAt(b.index, matBody);
        bodyOutInst.setMatrixAt(b.index, matBody);

        const flap = 0.25 + Math.sin(elapsed * b.flapSpeed + b.phase) * 0.62;

        // Правое крыло
        tmpPos.set(0.012, 0.005, 0.012);
        tmpEuler.set(0, 0, flap);
        tmpQuat.setFromEuler(tmpEuler);
        tmpScale.set(1, 1, 1);
        matWingLocal.compose(tmpPos, tmpQuat, tmpScale);
        matWingWorld.multiplyMatrices(matBody, matWingLocal);
        wingInsts[b.species].setMatrixAt(b.wingSlotR, matWingWorld);
        rightWingOutInst.setMatrixAt(b.index, matWingWorld);

        // Левое крыло (симметричный взмах вверх/вниз)
        tmpPos.set(-0.012, 0.005, 0.012);
        tmpEuler.set(0, 0, -flap);
        tmpQuat.setFromEuler(tmpEuler);
        tmpScale.set(-1, 1, 1);
        matWingLocal.compose(tmpPos, tmpQuat, tmpScale);
        matWingWorld.multiplyMatrices(matBody, matWingLocal);
        wingInsts[b.species].setMatrixAt(b.wingSlotL, matWingWorld);

        // Для контура левого крыла X уже отражён в геометрии с правильным winding (+det)
        tmpScale.set(1, 1, 1);
        matWingLocal.compose(tmpPos, tmpQuat, tmpScale);
        matWingWorld.multiplyMatrices(matBody, matWingLocal);
        leftWingOutInst.setMatrixAt(b.index, matWingWorld);
      }

      bfi.group.visible = anyVisible;
      if (dirty) {
        bodyInst.instanceMatrix.needsUpdate = true;
        bodyOutInst.instanceMatrix.needsUpdate = true;
        leftWingOutInst.instanceMatrix.needsUpdate = true;
        rightWingOutInst.instanceMatrix.needsUpdate = true;
        for (let sp = 0; sp < 3; sp++) {
          if (speciesDirty[sp]) wingInsts[sp].instanceMatrix.needsUpdate = true;
        }
      }
    }

    const spookDistSq = 7.8 * 7.8;
    for (let i = 0; i < this.fieldCrows.length; i++) {
      const c = this.fieldCrows[i];
      if (c.state === 'perched') {
        const cdSq = (c.x - px) * (c.x - px) + (c.z - pz) * (c.z - pz);
        const crowMaxD = this.isMobile ? 34 : 58;
        if (cdSq > crowMaxD * crowMaxD) {
          if (c.group.visible) c.group.visible = false;
          continue;
        }
        if (!c.group.visible) c.group.visible = true;
        c.peckTimer -= dt;
        if (c.peckTimer < 0.45 && c.peckTimer > 0) {
          const p = Math.sin((c.peckTimer / 0.45) * Math.PI);
          c.head.rotation.x = 0.22 + p * 0.68;
          c.bodyRoot.rotation.x = -0.22 + p * 0.32;
        } else {
          c.head.rotation.x = 0.22 + Math.sin(elapsed * 2.1 + c.phase) * 0.08;
          c.bodyRoot.rotation.x = -0.22;
          if (c.peckTimer <= 0) {
            c.peckTimer = 2.0 + ((i * 7 + Math.floor(elapsed)) % 5) * 0.7;
          }
        }
        const hopPhase = (elapsed * 0.9 + c.phase) % 4.5;
        c.group.position.y = hopPhase < 0.28 ? Math.sin((hopPhase / 0.28) * Math.PI) * 0.16 : 0;

        if (playerPos) {
          const dx = c.x - playerPos.x;
          const dz = c.z - playerPos.z;
          if (dx * dx + dz * dz < spookDistSq) {
            c.state = 'flying';
            c.timer = 0;
            const awayAng = Math.atan2(dx, dz) + (Math.random() - 0.5) * 0.7;
            const spd = 7.8 + Math.random() * 2.4;
            c.vx = Math.sin(awayAng) * spd;
            c.vz = Math.cos(awayAng) * spd;
            c.vy = 4.6 + Math.random() * 1.8;
            c.yaw = awayAng;
            c.foldedWings.visible = false;
            c.flyingWings.visible = true;
            c.legsGroup.rotation.x = 1.15;
            c.bodyRoot.rotation.x = 0.14;
            c.head.rotation.x = -0.08;
          }
        }
      } else if (c.state === 'flying') {
        c.timer += dt;
        const turnRate = (i % 2 === 0 ? 0.42 : -0.42) * dt;
        const cosT = Math.cos(turnRate), sinT = Math.sin(turnRate);
        const nvx = c.vx * cosT - c.vz * sinT;
        const nvz = c.vx * sinT + c.vz * cosT;
        c.vx = nvx;
        c.vz = nvz;
        const targetY = 11.5 + (i % 3) * 1.4;
        c.vy += (targetY - c.y) * 0.45 * dt;
        c.vy *= Math.max(0, 1 - dt * 1.2);
        c.x += c.vx * dt;
        c.y = Math.max(0.4, c.y + c.vy * dt);
        c.z += c.vz * dt;
        c.yaw = Math.atan2(c.vx, c.vz);
        c.group.position.set(c.x, c.y, c.z);
        c.group.rotation.y = c.yaw;

        const flap = Math.sin(elapsed * 15.0 + c.phase) * 0.65;
        if (c.leftWing) c.leftWing.rotation.z = -flap;
        if (c.rightWing) c.rightWing.rotation.z = flap;

        if (c.timer > 8.5 + (i % 4) * 1.6) {
          c.state = 'returning';
          c.timer = 0;
        }
      } else if (c.state === 'returning') {
        const dx = c.homeX - c.x;
        const dz = c.homeZ - c.z;
        const dist = Math.hypot(dx, dz);
        const spd = Math.min(8.0, Math.max(2.6, dist * 0.85));
        if (dist > 0.35) {
          c.x += (dx / dist) * spd * dt;
          c.z += (dz / dist) * spd * dt;
          c.yaw = Math.atan2(dx, dz);
        }
        const desiredY = Math.min(11.0, dist * 0.42);
        c.y += (desiredY - c.y) * Math.min(1, dt * 2.4);
        c.group.position.set(c.x, Math.max(0, c.y), c.z);
        c.group.rotation.y = c.yaw;

        const flap = Math.sin(elapsed * 11.5 + c.phase) * 0.48;
        if (c.leftWing) c.leftWing.rotation.z = -flap;
        if (c.rightWing) c.rightWing.rotation.z = flap;

        if (dist < 0.7 && c.y < 0.25) {
          c.state = 'perched';
          c.x = c.homeX;
          c.z = c.homeZ;
          c.y = 0;
          c.group.position.set(c.x, 0, c.z);
          c.foldedWings.visible = true;
          c.flyingWings.visible = false;
          c.legsGroup.rotation.x = 0;
          c.bodyRoot.rotation.x = -0.22;
          c.head.rotation.x = 0.22;
        }
      }
    }
  }

  /**
   * Пул физических 3D-тюков сена, вылетающих сзади комбайна на поле для ручного подбора.
   */
  _buildCombineBalePool() {
    const strawMat = this._mat({ map: this.textures.hayBale || this.textures.wheat, color: 0xffd24a, rimColor: 0xfff5b8, rimStrength: 0.25 });
    this._baleTwineMat = this._mat({ color: 0x6b3e1e });
    this._baleHeavyBandMat = this._mat({ color: 0xd93829, rimColor: 0xffb703, rimStrength: 0.3 });
    const baleGeo = new THREE.CylinderGeometry(0.54, 0.54, 0.92, 10);
    baleGeo.rotateZ(Math.PI / 2);
    const bandGeo = new THREE.TorusGeometry(0.55, 0.036, 6, 12);
    bandGeo.rotateY(Math.PI / 2);

    for (let i = 0; i < 28; i++) {
      const g = new THREE.Group();
      const body = new THREE.Mesh(baleGeo, strawMat);
      g.add(body);
      const b1 = new THREE.Mesh(bandGeo, this._baleTwineMat);
      b1.position.x = -0.22;
      g.add(b1);
      const b2 = new THREE.Mesh(bandGeo, this._baleTwineMat);
      b2.position.x = 0.22;
      g.add(b2);

      enableShadowsRecursive(g, true, true);
      this.outlineMgr.addOutlineToGroup(g, 0.035);
      g.visible = false;
      this.root.add(g);

      const shadowMesh = this._addContactShadow(this.root, 0.72, 0.62, 0.035, 0, 0);
      if (shadowMesh) shadowMesh.visible = false;

      this.combineBales.push({
        group: g,
        shadowMesh,
        bands: [b1, b2],
        active: false,
        wheatValue: 45,
        isHeavy: false,
        x: 0,
        y: 0.54,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        landed: false,
        age: 0
      });
    }
  }

  spawnFieldBale(originX, originZ, backX, backZ, { wheatValue = 45, isHeavy = false, baleId = null } = {}) {
    let slot = this.combineBales.find((b) => !b.active);
    if (!slot) {
      slot = this.combineBales.reduce((oldest, cur) => (cur.age > oldest.age ? cur : oldest), this.combineBales[0]);
    }
    slot.active = true;
    slot.baleId = baleId || `local_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    slot.landed = false;
    slot.age = 0;
    slot.wheatValue = Math.max(10, Math.round(wheatValue));
    slot.isHeavy = Boolean(isHeavy);

    const sc = isHeavy ? 1.12 : 0.88;
    slot.group.scale.setScalar(sc);
    const bandMat = isHeavy ? this._baleHeavyBandMat : this._baleTwineMat;
    if (slot.bands) {
      for (const band of slot.bands) band.material = bandMat;
    }

    const offsetDist = isHeavy ? 2.5 : 1.9;
    slot.x = originX + backX * offsetDist;
    slot.y = isHeavy ? 1.55 : 1.25;
    slot.z = originZ + backZ * offsetDist;
    const spread = (Math.random() - 0.5) * 1.4;
    slot.vx = backX * (3.1 + Math.random() * 1.1) - backZ * spread;
    slot.vy = 2.8 + Math.random() * 0.8;
    slot.vz = backZ * (3.1 + Math.random() * 1.1) + backX * spread;
    slot.group.position.set(slot.x, slot.y, slot.z);
    slot.group.rotation.set(0, Math.atan2(backX, backZ) + Math.PI * 0.5, 0);
    slot.group.visible = true;
    if (slot.shadowMesh) {
      slot.shadowMesh.visible = true;
      slot.shadowMesh.position.set(slot.x, 0.035, slot.z);
      slot.shadowMesh.scale.set(0.75 * sc, 1, 0.64 * sc);
    }
    return slot;
  }

  _initThrowArcPreview() {
    if (this._throwArcGroup) return;
    const g = new THREE.Group();
    g.visible = false;
    const dotGeo = new THREE.SphereGeometry(0.078, 8, 8);
    const dotMat = new THREE.MeshBasicMaterial({ color: 0xffe066, transparent: true, opacity: 0.9 });
    this._throwArcDots = [];
    for (let i = 0; i < 24; i++) {
      const m = new THREE.Mesh(dotGeo, dotMat);
      m.visible = false;
      m.userData.noOutline = true;
      m.userData.noShadow = true;
      g.add(m);
      this._throwArcDots.push(m);
    }
    const ringGeo = new THREE.RingGeometry(0.55, 0.78, 24);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xffe066,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.82,
      depthWrite: false
    });
    this._throwLandingRing = new THREE.Mesh(ringGeo, ringMat);
    this._throwLandingRing.rotation.x = -Math.PI / 2;
    this._throwLandingRing.userData.noOutline = true;
    this._throwLandingRing.userData.noShadow = true;
    g.add(this._throwLandingRing);
    this._throwArcGroup = g;
    this._throwArcDotMat = dotMat;
    this._throwLandingRingMat = ringMat;
    this.root.add(g);
  }

  updateThrowArcPreview(launch, { peerLocked = false, bakeryLocked = false, hoopLocked = false } = {}) {
    if (!this._throwArcGroup) this._initThrowArcPreview();
    if (!launch) {
      this._throwArcGroup.visible = false;
      return null;
    }
    const { points, landing, hoopHit } = predictBaleTrajectory(launch, {
      maxSteps: 160,
      sampleEvery: 5,
      obstacles: this.obstacles,
      hoop: this.basketballHoop
    });
    const isHoop = Boolean(hoopLocked || hoopHit);
    const colHex = peerLocked ? 0x5ce882 : isHoop ? 0xff6b2b : bakeryLocked ? 0xff9f1c : 0xffe066;
    this._throwArcDotMat.color.setHex(colHex);
    this._throwLandingRingMat.color.setHex(colHex);
    this._throwArcGroup.visible = true;
    // Пропускаем самую первую точку (points[0]) прямо перед камерой, чтобы дуга начиналась от тюка и не перекрывала прицел
    const startIdx = points.length > 2 ? 1 : 0;
    const visCount = Math.max(0, points.length - startIdx);
    for (let i = 0; i < this._throwArcDots.length; i++) {
      const dot = this._throwArcDots[i];
      if (i < visCount) {
        const pt = points[startIdx + i];
        dot.position.set(pt.x, pt.y, pt.z);
        const sc = Math.max(0.52, 1.02 - (i / Math.max(1, visCount)) * 0.45);
        dot.scale.setScalar(sc);
        dot.visible = true;
      } else {
        dot.visible = false;
      }
    }
    if (this._throwLandingRing && landing) {
      this._throwLandingRing.position.set(landing.x, 0.055, landing.z);
      this._throwLandingRing.visible = true;
    }
    if (landing) landing.hoopHit = isHoop;
    return landing;
  }

  clearThrowArcPreview() {
    if (this._throwArcGroup) this._throwArcGroup.visible = false;
  }

  hideBaleById(baleId) {
    if (!baleId) return null;
    const b = this.combineBales.find((x) => x.active && x.baleId === baleId);
    if (!b) return null;
    b.active = false;
    b.group.visible = false;
    if (b.shadowMesh) b.shadowMesh.visible = false;
    return { baleId: b.baleId, wheatValue: b.wheatValue, isHeavy: b.isHeavy };
  }

  launchThrownBale({ baleId, x, y, z, vx, vy, vz, wx = 0, wy = 0, wz = 0, wheatValue = 45, isHeavy = false, throwerId = 'local', seq = 1 }) {
    let slot = baleId ? this.combineBales.find((b) => b.baleId === baleId) : null;
    if (!slot) slot = this.combineBales.find((b) => !b.active);
    if (!slot) {
      slot = this.combineBales.reduce((oldest, cur) => (cur.age > oldest.age ? cur : oldest), this.combineBales[0]);
    }
    slot.active = true;
    slot.baleId = baleId || `throw_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    slot.landed = false;
    slot.age = 0;
    slot.bounces = 0;
    slot.wheatValue = Math.max(10, Math.round(wheatValue));
    slot.isHeavy = Boolean(isHeavy);
    slot.mass = isHeavy ? BALE_PHYSICS.HEAVY_MASS : BALE_PHYSICS.STD_MASS;
    slot.radius = isHeavy ? 0.58 : 0.48;
    slot.thrownBy = throwerId || 'local';
    slot.throwSeq = seq | 0;
    slot.flightTime = 0;
    slot._hoopScored = false;
    slot._bakeryDunked = false;
    slot.throwOriginX = x;
    slot.throwOriginZ = z;
    slot._prevHoopX = x;
    slot._prevHoopY = Math.max(slot.radius, y);
    slot._prevHoopZ = z;

    const sc = isHeavy ? 1.12 : 0.88;
    slot.group.scale.setScalar(sc);
    const bandMat = isHeavy ? this._baleHeavyBandMat : this._baleTwineMat;
    if (slot.bands) {
      for (const band of slot.bands) band.material = bandMat;
    }

    slot.x = x;
    slot.y = Math.max(slot.radius, y);
    slot.z = z;
    slot.vx = vx;
    slot.vy = vy;
    slot.vz = vz;
    slot.wx = wx;
    slot.wy = wy;
    slot.wz = wz;
    slot.group.position.set(slot.x, slot.y, slot.z);
    slot.group.rotation.set(0, Math.atan2(vx, vz) + Math.PI * 0.5, 0);
    slot.group.visible = true;
    if (slot.shadowMesh) {
      slot.shadowMesh.visible = true;
      slot.shadowMesh.position.set(slot.x, 0.035, slot.z);
      slot.shadowMesh.scale.set(0.75 * sc, 1, 0.64 * sc);
    }
    return slot;
  }

  getActiveThrownBales() {
    return this.combineBales.filter((b) => b.active && !b.landed && b.thrownBy);
  }

  updateRadio(dt, radioState) {
    if (this._radioObj) {
      this._radioObj.updateRadioVisuals(dt, radioState);
    }
  }

  updateHubClock(dt, gameHour) {
    if (this._hubClockObj) {
      this._hubClockObj.update(dt, gameHour, this._eveningLevel || 0);
    }
  }

  setHubClockColor(colorId) {
    if (this._hubClockObj) {
      return this._hubClockObj.setColor(colorId);
    }
    return null;
  }

  triggerHubClockRing(duration = 1.2) {
    if (this._hubClockObj) {
      this._hubClockObj.triggerRing(duration);
    }
  }

  updateMailbox(dt) {
    if (this._mailboxObj) {
      this._mailboxObj.update(dt);
    }
  }

  setMailboxOpen(open, instant = false) {
    if (this._mailboxObj) {
      this._mailboxObj.setOpen(open, instant);
    }
  }

  setMailboxHasUnread(hasUnread, instant = false) {
    if (this._mailboxObj) {
      this._mailboxObj.setHasUnread(hasUnread, instant);
    }
  }

  updateObservatory(dt, gameHour) {
    if (this._observatoryObj) {
      this._observatoryObj.update(dt, gameHour, this._eveningLevel || 0);
    }
  }

  setObservatoryTier(tier) {
    if (this._observatoryObj) {
      this._observatoryObj.setTier(tier);
    }
  }

  setObservatoryAim(azDeg, elDeg) {
    if (this._observatoryObj) {
      this._observatoryObj.setManualAim(azDeg, elDeg);
    }
  }

  clearObservatoryAim() {
    if (this._observatoryObj) {
      this._observatoryObj.clearManualAim();
    }
  }

  spawnCombineBale(originX, originZ, backX, backZ) {
    return this.spawnFieldBale(originX, originZ, backX, backZ, { wheatValue: 85, isHeavy: true });
  }

  findNearestBale(playerPos, maxDist = 3.6) {
    let best = null;
    let bestDistSq = maxDist * maxDist;
    for (let i = 0; i < this.combineBales.length; i++) {
      const b = this.combineBales[i];
      if (!b.active) continue;
      const dx = b.x - playerPos.x;
      const dz = b.z - playerPos.z;
      const dSq = dx * dx + dz * dz;
      if (dSq < bestDistSq) {
        bestDistSq = dSq;
        best = b;
      }
    }
    return best;
  }

  pickupBale(bale) {
    if (!bale || !bale.active) return null;
    const pos = { x: bale.x, y: bale.y, z: bale.z, wheatValue: bale.wheatValue || 45, baleId: bale.baleId };
    bale.active = false;
    bale.group.visible = false;
    if (bale.shadowMesh) bale.shadowMesh.visible = false;
    return pos;
  }

  pickupBaleById(baleId) {
    if (!baleId) return null;
    const b = this.combineBales.find((x) => x.active && x.baleId === baleId);
    return b ? this.pickupBale(b) : null;
  }

  clearAllFieldBales() {
    for (let i = 0; i < this.combineBales.length; i++) {
      const b = this.combineBales[i];
      b.active = false;
      b.baleId = null;
      b.group.visible = false;
      if (b.shadowMesh) b.shadowMesh.visible = false;
    }
  }

  collectTreasureByIndex(idx) {
    const tr = this.fieldTreasures[idx];
    if (!tr || !tr.active) return null;
    return this.collectTreasure(tr);
  }

  getCollectedTreasureIndices() {
    const out = [];
    if (!Array.isArray(this.fieldTreasures)) return out;
    for (let i = 0; i < this.fieldTreasures.length; i++) {
      if (this.fieldTreasures[i] && !this.fieldTreasures[i].active) out.push(i);
    }
    return out;
  }

  applyCollectedTreasureIndices(indices) {
    if (!Array.isArray(this.fieldTreasures) || !Array.isArray(indices)) return;
    const set = new Set(indices);
    for (let i = 0; i < this.fieldTreasures.length; i++) {
      const tr = this.fieldTreasures[i];
      if (!tr) continue;
      if (set.has(i) && tr.active) {
        tr.active = false;
        if (tr.group) tr.group.visible = false;
      }
    }
  }

  _buildClouds() {
    const puffGeo = new THREE.SphereGeometry(1, 9, 7);
    const posAttr = puffGeo.attributes.position;
    const cols = new Float32Array(posAttr.count * 3);
    for (let i = 0; i < posAttr.count; i++) {
      const y = posAttr.getY(i);
      const t = Math.max(0, Math.min(1, (y + 0.85) / 1.5));
      cols[i * 3] = 0.78 + 0.22 * t;
      cols[i * 3 + 1] = 0.86 + 0.14 * t;
      cols[i * 3 + 2] = 0.96 + 0.04 * t;
    }
    puffGeo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    const cloudMat = new THREE.MeshBasicMaterial({ vertexColors: true });
    this.cloudMat = cloudMat;

    // 16 облаков сводятся к 3 формам-шаблонам -> 6 InstancedMesh (32 -> 6 draw calls, -81%!)
    const cloudInkMat = new THREE.MeshBasicMaterial({ color: 0x2f3b4a, side: THREE.BackSide });
    const varGeos = [];
    const varOutGeos = [];
    for (let v = 0; v < 3; v++) {
      const tmpl = new THREE.Group();
      const puffs = 3 + v;
      for (let p = 0; p < puffs; p++) {
        const m = new THREE.Mesh(puffGeo, cloudMat);
        const s = 3.2 + ((v + p) % 3) * 1.4;
        m.scale.set(s * 1.3, s * 0.75, s);
        m.position.set((p - (puffs - 1) * 0.5) * 3.8, (p % 2) * 0.9, ((p * 17) % 3 - 1) * 1.2);
        tmpl.add(m);
      }
      mergeStaticGroupByMaterial(tmpl, { castShadowMinSize: 999, buildOutlineGeo: false, receiveShadow: false });
      let mergedGeo = null;
      tmpl.traverse((o) => { if (o.isMesh && !mergedGeo) mergedGeo = o.geometry; });
      varGeos.push(mergedGeo);
      varOutGeos.push(this._makeExtrudedOutlineGeo(mergedGeo, 0.11, false));
    }

    const varCounts = [0, 0, 0];
    for (let i = 0; i < 16; i++) varCounts[i % 3]++;
    this._cloudInstSets = [0, 1, 2].map((v) => {
      const fill = new THREE.InstancedMesh(varGeos[v], cloudMat, varCounts[v]);
      const out = new THREE.InstancedMesh(varOutGeos[v], cloudInkMat, varCounts[v]);
      fill.frustumCulled = false;
      out.frustumCulled = false;
      out.visible = this.outlineMgr.enabled;
      out.renderOrder = -1;
      this.outlineMgr.outlineMeshes.push(out);
      this.cloudsGroup.add(fill, out);
      return { fill, out };
    });
    this._cloudTmpMat = new THREE.Matrix4();

    const varCursor = [0, 0, 0];
    for (let i = 0; i < 16; i++) {
      const v = i % 3;
      const slot = varCursor[v]++;
      const angle = (i / 16) * Math.PI * 2;
      const dist = 35 + (i % 4) * 28;
      const x = Math.cos(angle) * dist;
      const y = 38 + (i % 3) * 8;
      const z = Math.sin(angle) * dist;
      this._cloudTmpMat.makeTranslation(x, y, z);
      this._cloudInstSets[v].fill.setMatrixAt(slot, this._cloudTmpMat);
      this._cloudInstSets[v].out.setMatrixAt(slot, this._cloudTmpMat);
      this.clouds.push({ variant: v, slot, x, y, z, speed: 0.7 + (i % 4) * 0.35 });
    }
    for (const set of this._cloudInstSets) {
      set.fill.instanceMatrix.needsUpdate = true;
      set.out.instanceMatrix.needsUpdate = true;
    }
    this.root.add(this.cloudsGroup);
    this._buildStormClouds();
  }

  _buildStormClouds() {
    // 3D кучево-дождевые тучи (v3.3.0): плоское тёмное брюхо + объёмные купола-башни + штрихи дождя
    const baseGeo = new THREE.SphereGeometry(1, 10, 8);
    const bPos = baseGeo.attributes.position;
    const bCols = new Float32Array(bPos.count * 3);
    for (let i = 0; i < bPos.count; i++) {
      let y = bPos.getY(i);
      if (y < -0.15) {
        y = -0.15 + (y + 0.15) * 0.30;
        bPos.setY(i, y);
      }
      const t = Math.max(0, Math.min(1, (y + 0.75) / 1.75));
      bCols[i * 3] = 0.22 + 0.28 * t;
      bCols[i * 3 + 1] = 0.27 + 0.31 * t;
      bCols[i * 3 + 2] = 0.36 + 0.34 * t;
    }
    baseGeo.computeVertexNormals();
    baseGeo.setAttribute('color', new THREE.BufferAttribute(bCols, 3));

    const topGeo = new THREE.SphereGeometry(1, 10, 8);
    const tPos = topGeo.attributes.position;
    const tCols = new Float32Array(tPos.count * 3);
    for (let i = 0; i < tPos.count; i++) {
      const y = tPos.getY(i);
      const t = Math.max(0, Math.min(1, (y + 0.65) / 1.65));
      tCols[i * 3] = 0.34 + 0.26 * t;
      tCols[i * 3 + 1] = 0.40 + 0.28 * t;
      tCols[i * 3 + 2] = 0.49 + 0.29 * t;
    }
    topGeo.setAttribute('color', new THREE.BufferAttribute(tCols, 3));

    const stormMat = new THREE.MeshBasicMaterial({ vertexColors: true });
    this.stormCloudMat = stormMat;

    const streakGeo = new THREE.CylinderGeometry(0.06, 0.16, 3.2, 5, 1, true);
    const streakMat = new THREE.MeshBasicMaterial({
      color: 0xaad8f5,
      transparent: true,
      opacity: 0.42,
      depthWrite: false
    });

    const baseOffsets = [
      [-5.6, -0.8,  0.2, 3.8, 1.9, 3.4],
      [-2.5, -1.0,  1.1, 4.1, 2.1, 3.6],
      [ 0.4, -1.1, -0.4, 4.6, 2.2, 3.9],
      [ 3.5, -0.9,  0.9, 4.0, 2.0, 3.5],
      [ 6.0, -0.8, -0.3, 3.5, 1.8, 3.2]
    ];
    const topOffsets = [
      [-3.1, 1.1, -0.1, 3.4, 2.8, 3.1],
      [ 0.0, 2.1,  0.3, 4.1, 3.4, 3.5],
      [ 3.1, 1.3, -0.3, 3.3, 2.7, 3.0]
    ];

    // Все 14 грозовых туч используют единый шаблон -> 3 InstancedMesh (84 -> 3 draw calls, -96.4%!)
    const stormTmpl = new THREE.Group();
    for (const [ox, oy, oz, sx, sy, sz] of baseOffsets) {
      const m = new THREE.Mesh(baseGeo, stormMat);
      m.position.set(ox, oy, oz);
      m.scale.set(sx, sy, sz);
      stormTmpl.add(m);
    }
    for (const [ox, oy, oz, sx, sy, sz] of topOffsets) {
      const m = new THREE.Mesh(topGeo, stormMat);
      m.position.set(ox, oy, oz);
      m.scale.set(sx, sy, sz);
      stormTmpl.add(m);
    }
    mergeStaticGroupByMaterial(stormTmpl, { castShadowMinSize: 999, buildOutlineGeo: false, receiveShadow: false });
    let stormMergedGeo = null;
    stormTmpl.traverse((o) => { if (o.isMesh && !stormMergedGeo) stormMergedGeo = o.geometry; });

    const streakTmpl = new THREE.Group();
    for (let s = 0; s < 4; s++) {
      const st = new THREE.Mesh(streakGeo, streakMat);
      st.position.set((s - 1.5) * 2.8, -4.1 - (s % 2) * 0.9, ((s * 7) % 3 - 1) * 0.9);
      st.rotation.z = -0.18;
      streakTmpl.add(st);
    }
    mergeStaticGroupByMaterial(streakTmpl, { castShadowMinSize: 999, buildOutlineGeo: false, receiveShadow: false });
    let streakMergedGeo = null;
    streakTmpl.traverse((o) => { if (o.isMesh && !streakMergedGeo) streakMergedGeo = o.geometry; });

    const stormInkMat = new THREE.MeshBasicMaterial({ color: 0x181e28, side: THREE.BackSide });
    const stormFillInst = new THREE.InstancedMesh(stormMergedGeo, stormMat, 14);
    const stormOutInst = new THREE.InstancedMesh(this._makeExtrudedOutlineGeo(stormMergedGeo, 0.125, false), stormInkMat, 14);
    const stormStreakInst = new THREE.InstancedMesh(streakMergedGeo, streakMat, 14);
    stormFillInst.frustumCulled = false;
    stormOutInst.frustumCulled = false;
    stormStreakInst.frustumCulled = false;
    stormOutInst.visible = this.outlineMgr.enabled;
    stormOutInst.renderOrder = -1;
    this.outlineMgr.outlineMeshes.push(stormOutInst);

    this._stormInst = {
      fill: stormFillInst,
      out: stormOutInst,
      streaks: stormStreakInst,
      tmpMat: new THREE.Matrix4(),
      tmpPos: new THREE.Vector3(),
      tmpQuat: new THREE.Quaternion(),
      tmpScale: new THREE.Vector3(),
      scFactor: 1.0,
    };
    this.stormCloudsGroup.add(stormFillInst, stormOutInst, stormStreakInst);

    for (let i = 0; i < 14; i++) {
      const angle = (i / 14) * Math.PI * 2 + 0.22;
      const dist = 32 + (i % 4) * 26;
      const scaleVar = 0.85 + (i % 3) * 0.16;
      const x = Math.cos(angle) * dist;
      const y = 35 + (i % 3) * 6;
      const z = Math.sin(angle) * dist;
      this.stormClouds.push({ index: i, x, y, z, speed: 1.25 + (i % 4) * 0.45, baseScale: scaleVar });
    }
    this._updateStormCloudMatrices(1.0);
    this.stormCloudsGroup.visible = false;
    this.root.add(this.stormCloudsGroup);
  }

  _updateStormCloudMatrices(scFactor = 1.0) {
    const si = this._stormInst;
    if (!si) return;
    si.scFactor = scFactor;
    for (let i = 0; i < this.stormClouds.length; i++) {
      const c = this.stormClouds[i];
      si.tmpPos.set(c.x, c.y, c.z);
      si.tmpScale.setScalar(c.baseScale * scFactor);
      si.tmpMat.compose(si.tmpPos, si.tmpQuat, si.tmpScale);
      si.fill.setMatrixAt(c.index, si.tmpMat);
      si.out.setMatrixAt(c.index, si.tmpMat);
      si.streaks.setMatrixAt(c.index, si.tmpMat);
    }
    si.fill.instanceMatrix.needsUpdate = true;
    si.out.instanceMatrix.needsUpdate = true;
    si.streaks.instanceMatrix.needsUpdate = true;
  }

  setCloudsVisible(visible) {
    this._cloudsUserVisible = !!visible;
    this._syncCloudGroupsVisibility();
  }

  _syncCloudGroupsVisibility() {
    const r = this._rainIntensity || 0;
    const allow = this._cloudsUserVisible;
    this.cloudsGroup.visible = allow && r < 0.72;
    this.stormCloudsGroup.visible = allow && r > 0.08;
    if (this.stormCloudsGroup.visible) {
      const scFactor = Math.min(1, 0.25 + r * 0.75);
      this._updateStormCloudMatrices(scFactor);
    }
  }

  _applyWeatherSkyTint(sunLight, hemiLight, sceneFog) {
    const r = this._rainIntensity || 0;
    if (r <= 0.005) return;
    const night = this._eveningLevel || 0;
    const u = this.skyBundle?.uniforms;
    const stormZen = new THREE.Color(night > 0.5 ? '#0d1526' : '#2f4156');
    const stormMid = new THREE.Color(night > 0.5 ? '#162238' : '#4d647c');
    const stormHor = new THREE.Color(night > 0.5 ? '#21314b' : '#70879e');
    const stormFog = new THREE.Color(night > 0.5 ? '#1a273d' : '#5e7388');
    const stormSun = new THREE.Color('#b4cce0');

    if (u) {
      u.uZenith.value.lerp(stormZen, r * 0.78);
      u.uMidSky.value.lerp(stormMid, r * 0.78);
      u.uHorizon.value.lerp(stormHor, r * 0.75);
      u.uSunColor.value.lerp(stormSun, r * 0.65);
    }
    if (sunLight) {
      sunLight.color.lerp(stormSun, r * 0.55);
      sunLight.intensity *= (1 - r * 0.36);
    }
    if (hemiLight) {
      hemiLight.color.lerp(new THREE.Color('#8ba8c4'), r * 0.55);
      hemiLight.intensity *= (1 - r * 0.14);
    }
    if (sceneFog) {
      sceneFog.color.lerp(stormFog, r * 0.80);
    }
  }

  setWeather(rainIntensity = 0) {
    this._rainIntensity = Math.max(0, Math.min(1, Number(rainIntensity) || 0));
    this._syncCloudGroupsVisibility();
  }

  setCloudShadowsEnabled(enabled) {
    if (this.terrainBundle?.uniforms?.uCloudShadowStrength) {
      this.terrainBundle.uniforms.uCloudShadowStrength.value = enabled ? 1.0 : 0.0;
    }
  }

  setParallaxPbrEnabled(enabled) {
    if (this.terrainBundle?.uniforms?.uParallaxStrength) {
      this.terrainBundle.uniforms.uParallaxStrength.value = enabled ? 1.0 : 0.0;
    }
    setGlobalParallaxPbr(enabled);
  }

  _buildDiegeticSigns() {
    this.diegeticSigns = [];
    const specs = [
      { id: 'bakery', x: HUB_STATIONS.bakery.interactPos.x + 2.85, y: 3.05, z: HUB_STATIONS.bakery.interactPos.z + 1.45, w: 3.0, h: 1.2 },
      { id: 'shop', x: HUB_STATIONS.shop.interactPos.x - 0.1, y: 4.35, z: HUB_STATIONS.shop.interactPos.z - 0.2, w: 2.85, h: 1.1 },
      { id: 'artifacts', x: HUB_STATIONS.artifacts.pos.x, y: 3.95, z: HUB_STATIONS.artifacts.pos.z, w: 2.75, h: 1.05 },
      { id: 'achievements', x: HUB_STATIONS.achievements.pos.x, y: 3.95, z: HUB_STATIONS.achievements.pos.z, w: 2.85, h: 1.05 }
    ];
    for (const s of specs) {
      const canvas = document.createElement('canvas');
      canvas.width = 768;
      canvas.height = 300;
      const ctx = canvas.getContext('2d');
      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.minFilter = THREE.LinearMipmapLinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.anisotropy = Math.min(8, this.rendererCtx?.maxAnisotropy || 4);
      const mat = new THREE.MeshBasicMaterial({
        map: tex,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        side: THREE.DoubleSide
      });
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(s.w, s.h), mat);
      mesh.position.set(s.x, s.y, s.z);
      mesh.scale.setScalar(0.001);
      mesh.visible = false;
      this.root.add(mesh);
      this.diegeticSigns.push({
        id: s.id,
        mesh,
        mat,
        canvas,
        ctx,
        tex,
        baseX: s.x,
        baseY: s.y,
        baseZ: s.z,
        alpha: 0,
        lastKey: ''
      });
    }
  }

  _redrawDiegeticSign(sign, { title, line1, line2 = '', accent = '#f6b728', progress = null }) {
    const { ctx, canvas, tex } = sign;
    const scaleX = canvas.width / 512;
    const scaleY = canvas.height / 200;
    const W = 512;
    const H = 200;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.scale(scaleX, scaleY);

    // Мультяшная табличка с тёмной обводкой и тёплым фоном
    const r = 24;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(14 + r, 10);
    ctx.lineTo(W - 14 - r, 10);
    ctx.quadraticCurveTo(W - 14, 10, W - 14, 10 + r);
    ctx.lineTo(W - 14, H - 18 - r);
    ctx.quadraticCurveTo(W - 14, H - 18, W - 14 - r, H - 18);
    ctx.lineTo(14 + r, H - 18);
    ctx.quadraticCurveTo(14, H - 18, 14, H - 18 - r);
    ctx.lineTo(14, 10 + r);
    ctx.quadraticCurveTo(14, 10, 14 + r, 10);
    ctx.closePath();

    ctx.fillStyle = '#1c120b';
    ctx.save();
    ctx.translate(0, 7);
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = 'rgba(255, 246, 223, 0.96)';
    ctx.fill();
    ctx.lineWidth = 8;
    ctx.strokeStyle = '#1c120b';
    ctx.stroke();

    // Цветная верхняя полоска заголовка
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(22, 18, W - 44, 54, 14) : ctx.rect(22, 18, W - 44, 54);
    ctx.fillStyle = accent;
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#1c120b';
    ctx.stroke();

    ctx.fillStyle = '#1c120b';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '900 30px GoldenHarvestDisplay, Trebuchet MS, sans-serif';
    ctx.fillText(title, W * 0.5, 46, W - 64);

    ctx.font = '800 28px GoldenHarvestUI, Trebuchet MS, sans-serif';
    ctx.fillStyle = '#2d1c0e';
    ctx.fillText(line1, W * 0.5, progress !== null ? 104 : 112, W - 56);

    if (line2) {
      ctx.font = '800 23px GoldenHarvestUI, Trebuchet MS, sans-serif';
      ctx.fillStyle = '#6b3b09';
      ctx.fillText(line2, W * 0.5, progress !== null ? 137 : 150, W - 56);
    }

    if (progress !== null) {
      const bx = 48;
      const by = 156;
      const bw = W - 96;
      const bh = 16;
      ctx.fillStyle = '#e5cfa3';
      ctx.fillRect(bx, by, bw, bh);
      ctx.fillStyle = '#f09d1f';
      ctx.fillRect(bx, by, Math.max(0, Math.min(1, progress)) * bw, bh);
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#1c120b';
      ctx.strokeRect(bx, by, bw, bh);
    }
    ctx.restore();
    ctx.restore();
    tex.needsUpdate = true;
  }

  updateDiegeticSigns(dt, playerPos, camera, info = {}) {
    if (!this.diegeticSigns || !playerPos || !camera) return;
    const now = performance.now() * 0.0022;
    for (const sign of this.diegeticSigns) {
      const dist = Math.hypot(playerPos.x - sign.baseX, playerPos.z - sign.baseZ);
      const targetAlpha = dist < 8.5 ? 1.0 : dist < 15.0 ? Math.max(0, 1 - (dist - 8.5) / 6.5) : 0;
      sign.alpha += (targetAlpha - sign.alpha) * Math.min(1, dt * 7.5);

      if (sign.alpha < 0.02) {
        sign.mesh.visible = false;
        continue;
      }
      sign.mesh.visible = true;
      sign.mat.opacity = sign.alpha;
      const s = 0.72 + sign.alpha * 0.28;
      sign.mesh.scale.set(s, s, 1);
      sign.mesh.position.y = sign.baseY + Math.sin(now + sign.baseX) * 0.08 + (1 - sign.alpha) * -0.22;
      sign.mesh.lookAt(camera.position.x, sign.mesh.position.y, camera.position.z);

      let payload = null;
      if (sign.id === 'bakery') {
        const trend = info.marketPct > 0 ? `▲ +${info.marketPct}%` : info.marketPct < 0 ? `▼ ${info.marketPct}%` : '• норма';
        const line1 = `${info.recipeShort || 'Батон'}: ${info.breadPrice || 5} мон. (${trend})`;
        const line2 = `Готово: ${info.readyLoaves || 0} · В печи: ${info.hopperWheat || 0}`;
        const key = `${line1}|${line2}|${Math.round((info.bakeProgress || 0) * 10)}`;
        if (key !== sign.lastKey) {
          sign.lastKey = key;
          payload = {
            title: 'ПЕКАРНЯ',
            line1,
            line2,
            accent: info.marketPct > 0 ? '#a8f08a' : info.marketPct < 0 ? '#ffb5a7' : '#ffd954',
            progress: info.isBaking ? (info.bakeProgress || 0) : null
          };
        }
      } else if (sign.id === 'shop') {
        const line1 = `Монеты: ${(info.coins || 0).toLocaleString('ru-RU')}`;
        const line2 = info.canBuySomething ? 'Доступна новая покупка!' : 'Инструменты · Выпечка · Стиль';
        const key = `${line1}|${line2}`;
        if (key !== sign.lastKey) {
          sign.lastKey = key;
          payload = { title: 'МАГАЗИН ФЕРМЕРА', line1, line2, accent: info.canBuySomething ? '#a8f08a' : '#ffd954' };
        }
      } else if (sign.id === 'artifacts') {
        const line1 = `Найдено: ${info.artifactsCount || 0} / 8`;
        const line2 = info.artifactsBonusText || 'Ищи редкие предметы в пшенице';
        const key = `${line1}|${line2}`;
        if (key !== sign.lastKey) {
          sign.lastKey = key;
          payload = { title: 'ВИТРИНА КОЛЛЕКЦИОНЕРА', line1, line2, accent: '#ffe178' };
        }
      } else if (sign.id === 'achievements') {
        const line1 = `Достижения: ${info.achCount || 0} / ${info.achTotal || 21}`;
        const line2 = `Время на ферме: ${info.clockText || '12:00'} · [J] Дневник`;
        const key = `${line1}|${line2}`;
        if (key !== sign.lastKey) {
          sign.lastKey = key;
          payload = { title: 'ДНЕВНИК ФЕРМЕРА', line1, line2, accent: '#9bd8ff' };
        }
      }
      if (payload) this._redrawDiegeticSign(sign, payload);
    }
  }

  applyDayCycleHour(hour, sunLight, hemiLight, sceneFog) {
    // Плавный 24-часовой цикл (1 реальная минута = 1 игровой час)
    const h = ((hour % 24) + 24) % 24;
    const keyframes = [
      { h: 0.0, zenith: '#0a112b', mid: '#182552', horizon: '#283a68', sunCol: '#9ab8ff', sunInt: 0.62, hemiSky: '#4e68ad', hemiGnd: '#1e1d30', hemiInt: 0.40, fog: '#1f2b4d', warm: 0.0, eve: 1.0 },
      { h: 5.5, zenith: '#2f4587', mid: '#c9786b', horizon: '#ffcf96', sunCol: '#ffc987', sunInt: 1.45, hemiSky: '#ffd9b0', hemiGnd: '#5e432e', hemiInt: 0.74, fog: '#f5c299', warm: 0.75, eve: 0.45 },
      { h: 9.0, zenith: '#1d86ec', mid: '#63c5ff', horizon: '#fff1c4', sunCol: '#fff5d6', sunInt: 1.85, hemiSky: '#bbe6ff', hemiGnd: '#8f693c', hemiInt: 0.85, fog: '#fff0c8', warm: 0.05, eve: 0.0 },
      { h: 15.5, zenith: '#1d86ec', mid: '#63c5ff', horizon: '#fff1c4', sunCol: '#fff5d6', sunInt: 1.88, hemiSky: '#bbe6ff', hemiGnd: '#8f693c', hemiInt: 0.85, fog: '#fff0c8', warm: 0.08, eve: 0.0 },
      { h: 19.0, zenith: '#3d3278', mid: '#e8784f', horizon: '#ffd275', sunCol: '#ffb35c', sunInt: 2.0, hemiSky: '#ffd194', hemiGnd: '#633f25', hemiInt: 0.78, fog: '#ffc982', warm: 0.95, eve: 0.58 },
      { h: 21.5, zenith: '#0d1535', mid: '#1d2b5c', horizon: '#324472', sunCol: '#a2beff', sunInt: 0.66, hemiSky: '#536cb0', hemiGnd: '#201f33', hemiInt: 0.42, fog: '#243154', warm: 0.12, eve: 0.96 },
      { h: 24.0, zenith: '#0a112b', mid: '#182552', horizon: '#283a68', sunCol: '#9ab8ff', sunInt: 0.62, hemiSky: '#4e68ad', hemiGnd: '#1e1d30', hemiInt: 0.40, fog: '#1f2b4d', warm: 0.0, eve: 1.0 }
    ];
    let k0 = keyframes[0];
    let k1 = keyframes[1];
    for (let i = 0; i < keyframes.length - 1; i++) {
      if (h >= keyframes[i].h && h <= keyframes[i + 1].h) {
        k0 = keyframes[i];
        k1 = keyframes[i + 1];
        break;
      }
    }
    const span = Math.max(0.001, k1.h - k0.h);
    const t = Math.max(0, Math.min(1, (h - k0.h) / span));
    const lerpCol = (cA, cB, out) => out.set(cA).lerp(this._tmpColB.set(cB), t);
    if (!this._tmpColA) this._tmpColA = new THREE.Color();
    if (!this._tmpColB) this._tmpColB = new THREE.Color();

    const eveningLevel = k0.eve + (k1.eve - k0.eve) * t;
    const sunsetWarmth = k0.warm + (k1.warm - k0.warm) * t;
    this._isSunset = sunsetWarmth > 0.35;
    this._eveningLevel = eveningLevel;

    for (const l of this.lanternLights) l.intensity = eveningLevel * 6.8;
    for (const lg of this.lanternGlowMeshes) {
      lg.haloMat.opacity = eveningLevel * 0.52;
      lg.glassMat.color.setHex(eveningLevel > 0.12 ? 0xffe494 : 0xd8d0be);
    }
    for (const ph of this.parkedHeadlights) {
      ph.group.visible = eveningLevel > 0.12;
      ph.beamMat.opacity = eveningLevel * 0.20;
    }

    // Солнечная дуга по небу: для шейдера неба солнце реально уходит под горизонт, для теней угол остаётся стабильным
    const sunAngle = ((h - 6.0) / 12.0) * Math.PI;
    const rawElev = Math.sin(sunAngle) * 0.76;
    const skySunDir = new THREE.Vector3(Math.cos(sunAngle) * 0.78, rawElev, 0.42 - Math.sin(sunAngle) * 0.25).normalize();
    const shadowElev = Math.max(0.22, rawElev);
    const sunDir = new THREE.Vector3(Math.cos(sunAngle) * 0.78, shadowElev, 0.42 - Math.sin(sunAngle) * 0.25).normalize();

    const u = this.skyBundle?.uniforms;
    if (u) {
      lerpCol(k0.zenith, k1.zenith, u.uZenith.value);
      lerpCol(k0.mid, k1.mid, u.uMidSky.value);
      lerpCol(k0.horizon, k1.horizon, u.uHorizon.value);
      lerpCol(k0.sunCol, k1.sunCol, u.uSunColor.value);
      u.uSunDir.value.copy(skySunDir);
    }
    // Позицию sunLight обновляет texel-snapped updateSunShadowTransform() в main.js
    lerpCol(k0.sunCol, k1.sunCol, sunLight.color);
    sunLight.intensity = k0.sunInt + (k1.sunInt - k0.sunInt) * t;
    lerpCol(k0.hemiSky, k1.hemiSky, hemiLight.color);
    lerpCol(k0.hemiGnd, k1.hemiGnd, hemiLight.groundColor);
    hemiLight.intensity = k0.hemiInt + (k1.hemiInt - k0.hemiInt) * t;
    if (this.shopLight) this.shopLight.intensity = 1.8 + eveningLevel * 3.8;
    if (sceneFog) lerpCol(k0.fog, k1.fog, sceneFog.color);
    this._applyWeatherSkyTint(sunLight, hemiLight, sceneFog);
    this._updateNightSky(eveningLevel, sunsetWarmth, h);
    this._syncDuskGlow(eveningLevel);
    return { sunDir, sunsetWarmth, eveningLevel };
  }

  _syncDuskGlow(eveningLevel = 0) {
    const e = Math.max(0, Math.min(1, Number(eveningLevel) || 0));
    if (this._galleryLight) {
      this._galleryLight.intensity = e * 4.8 + (this._galleryActive ? 1.2 : 0);
    }
    if (this._barnWarmLight) {
      this._barnWarmLight.intensity = e * 5.4;
    }
    if (Array.isArray(this._barnWindowMats)) {
      for (const m of this._barnWindowMats) {
        if (m?.emissive) m.emissive.setHex(0xffa838);
        if (typeof m?.emissiveIntensity === 'number') m.emissiveIntensity = e * 1.15;
      }
    }
    if (Array.isArray(this._barnLampMats)) {
      for (const m of this._barnLampMats) {
        if (typeof m?.emissiveIntensity === 'number') m.emissiveIntensity = 0.38 + e * 1.45;
      }
    }
  }

  applyTimeOfDay(mode, sunLight, hemiLight, sceneFog) {
    const u = this.skyBundle?.uniforms;
    this._isSunset = mode === 'sunset' || mode === 'evening';
    this._eveningLevel = mode === 'evening' ? 1.0 : mode === 'sunset' ? 0.55 : 0.0;

    for (const l of this.lanternLights) {
      l.intensity = this._eveningLevel * 6.8;
    }
    for (const lg of this.lanternGlowMeshes) {
      lg.haloMat.opacity = this._eveningLevel * 0.52;
      lg.glassMat.color.setHex(this._eveningLevel > 0.1 ? 0xffe494 : 0xd8d0be);
    }
    for (const ph of this.parkedHeadlights) {
      ph.group.visible = this._eveningLevel > 0.1;
      ph.beamMat.opacity = this._eveningLevel * 0.20;
    }
    this._updateNightSky(this._eveningLevel, mode === 'sunset' ? 0.85 : 0.0, mode === 'evening' ? 22.5 : mode === 'sunset' ? 19.2 : 12.0);
    this._syncDuskGlow(this._eveningLevel);

    if (mode === 'evening') {
      const sunDir = new THREE.Vector3(-0.62, 0.24, -0.76).normalize();
      const skySunDir = new THREE.Vector3(-0.62, -0.25, -0.76).normalize();
      if (u) {
        u.uZenith.value.set('#0a112b');
        u.uMidSky.value.set('#182552');
        u.uHorizon.value.set('#283a68');
        u.uSunColor.value.set('#9ab8ff');
        u.uSunDir.value.copy(skySunDir);
      }
      sunLight.position.copy(sunDir).multiplyScalar(95);
      sunLight.color.set('#9ab8ff');
      sunLight.intensity = 0.62;
      hemiLight.color.set('#4e68ad');
      hemiLight.groundColor.set('#1e1d30');
      hemiLight.intensity = 0.40;
      if (this.shopLight) this.shopLight.intensity = 5.6;
      if (sceneFog) sceneFog.color.set('#1f2b4d');
      this._applyWeatherSkyTint(sunLight, hemiLight, sceneFog);
      return { sunDir, sunsetWarmth: 0.0, eveningLevel: 1.0 };
    }

    if (mode === 'sunset') {
      const sunDir = new THREE.Vector3(-0.72, 0.28, -0.62).normalize();
      if (u) {
        u.uZenith.value.set('#3d3278');
        u.uMidSky.value.set('#e8784f');
        u.uHorizon.value.set('#ffd275');
        u.uSunColor.value.set('#ffcf70');
        u.uSunDir.value.copy(sunDir);
      }
      sunLight.position.copy(sunDir).multiplyScalar(95);
      sunLight.color.set('#ffb35c');
      sunLight.intensity = 2.05;
      hemiLight.color.set('#ffd194');
      hemiLight.groundColor.set('#633f25');
      hemiLight.intensity = 0.78;
      if (this.shopLight) this.shopLight.intensity = 3.6;
      if (sceneFog) sceneFog.color.set('#ffc982');
      this._applyWeatherSkyTint(sunLight, hemiLight, sceneFog);
      return { sunDir, sunsetWarmth: 1.0, eveningLevel: 0.55 };
    }

    const sunDir = new THREE.Vector3(0.48, 0.72, 0.50).normalize();
    if (u) {
      u.uZenith.value.set('#1d86ec');
      u.uMidSky.value.set('#63c5ff');
      u.uHorizon.value.set('#fff1c4');
      u.uSunColor.value.set('#fff9d6');
      u.uSunDir.value.copy(sunDir);
    }
    sunLight.position.set(46, 72, 48);
    sunLight.color.set('#fff5d6');
    sunLight.intensity = 1.85;
    hemiLight.color.set('#bbe6ff');
    hemiLight.groundColor.set('#8f693c');
    hemiLight.intensity = 0.85;
    if (this.shopLight) this.shopLight.intensity = 1.8;
    if (sceneFog) sceneFog.color.set('#fff0c8');
    this._applyWeatherSkyTint(sunLight, hemiLight, sceneFog);
    return { sunDir, sunsetWarmth: 0.0, eveningLevel: 0.0 };
  }

  getChimneyWorldPosition(outVec) {
    return outVec.set(HUB_STATIONS.bakery.pos.x + 1.1, 9.1, HUB_STATIONS.bakery.pos.z - 1.1);
  }

  getBakeryHopperWorldPosition(outVec) {
    return outVec.set(HUB_STATIONS.bakery.pos.x - 1.8, 1.35, HUB_STATIONS.bakery.pos.z + 2.5);
  }

  getBakeryCounterWorldPosition(outVec) {
    return outVec.set(HUB_STATIONS.bakery.interactPos.x + 0.65, 1.5, HUB_STATIONS.bakery.interactPos.z);
  }


  setWindmillStage(stage = 2) {
    const st = Math.max(0, Math.min(2, Math.floor(Number(stage) || 0)));
    this._windmillStage = st;
    if (this._windmillStage0Group) this._windmillStage0Group.visible = (st === 0);
    if (this._windmillStage1Group) this._windmillStage1Group.visible = (st === 1);
    if (this._windmillStage2Group) this._windmillStage2Group.visible = (st >= 2);
  }

  _buildApiaryMeadow() {
    const ax = APIARY_ZONE.x;
    const az = APIARY_ZONE.z;
    const g = new THREE.Group();
    g.position.set(ax, 0, az);

    if (!this.textures.apiary400) {
      this.textures.apiary400 = createApiaryTextures400();
    }

    const meadowMat = this._mat({ color: 0x7ab456 });
    const meadow = new THREE.Mesh(new THREE.CircleGeometry(7.6, 24), meadowMat);
    meadow.rotation.x = -Math.PI / 2;
    meadow.position.y = 0.025;
    meadow.receiveShadow = true;
    g.add(meadow);

    const fenceWoodMat = this._mat({ color: 0x8d5b32 });
    const staticProps = new THREE.Group();
    for (let i = 0; i < 9; i++) {
      const ang = -Math.PI * 0.85 + (i / 8) * Math.PI * 0.70;
      const r = 6.2;
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.05, 0.16), fenceWoodMat);
      post.position.set(Math.sin(ang) * r, 0.52, Math.cos(ang) * r);
      post.rotation.y = ang;
      staticProps.add(post);
      if (i < 8) {
        const ang2 = -Math.PI * 0.85 + ((i + 1) / 8) * Math.PI * 0.70;
        const am = (ang + ang2) * 0.5;
        const span = 2 * r * Math.sin((ang2 - ang) * 0.5);
        for (const ry of [0.35, 0.75]) {
          const rail = new THREE.Mesh(new THREE.BoxGeometry(span + 0.08, 0.10, 0.08), fenceWoodMat);
          rail.position.set(Math.sin(am) * r, ry, Math.cos(am) * r);
          rail.rotation.y = am;
          staticProps.add(rail);
        }
      }
    }
    staticProps.updateMatrixWorld(true);
    mergeStaticGroupByMaterial(staticProps, { castShadowMinSize: 0.45, buildOutlineGeo: true });
    g.add(staticProps);

    const hiveSlots = [
      { x: -3.1, z: -1.5, ry: 0.38 },
      { x: -0.2, z: -2.4, ry: 0.10 },
      { x: 2.6, z: -1.5, ry: -0.26 },
      { x: 3.5, z: 1.2, ry: -0.72 }
    ];
    this._apiaryHives = [];
    for (let i = 0; i < hiveSlots.length; i++) {
      const slot = hiveSlots[i];
      const hive = buildBeehivePavilion400((opts) => this._mat(opts), this.textures, {
        fillRatio: 1.0,
        includeBees: true
      });
      hive.updateMatrixWorld(true);
      const { honeyFillMesh, jarGlass, honeyDropsGroup, beesGroup } = hive.userData;
      if (honeyFillMesh && honeyFillMesh.parent) hive.attach(honeyFillMesh);
      if (jarGlass && jarGlass.parent) hive.attach(jarGlass);
      const dyn = [honeyFillMesh, jarGlass, honeyDropsGroup, beesGroup].filter(Boolean);
      for (const d of dyn) hive.remove(d);
      mergeStaticGroupByMaterial(hive, { castShadowMinSize: 0.35, buildOutlineGeo: true });
      for (const d of dyn) hive.add(d);
      if (honeyFillMesh) {
        honeyFillMesh.scale.y = 0.02;
        honeyFillMesh.visible = false;
      }

      hive.scale.setScalar(1.52);
      hive.position.set(slot.x, 0, slot.z);
      hive.rotation.y = slot.ry;
      hive.visible = false;
      g.add(hive);

      this._apiaryHives.push({
        group: hive,
        honeyFillMesh,
        honeyDropsGroup,
        beesGroup,
        worldX: ax + slot.x,
        worldZ: az + slot.z
      });
    }

    this.obstacles.push({ x: ax, z: az - 2.2, r: 1.1 });

    this.scene.add(g);
    this._apiaryGroup = g;
    this._distanceCulledGroups.push({ group: g, x: ax, z: az, maxDist: this.isMobile ? 52 : 72 });
  }

  syncApiaryState(apiaryState, elapsed = 0) {
    if (!Array.isArray(this._apiaryHives)) return;
    const count = Math.max(0, Math.min(this._apiaryHives.length, apiaryState?.hiveCount || 0));
    const hivesData = Array.isArray(apiaryState?.hives) ? apiaryState.hives : [];
    for (let i = 0; i < this._apiaryHives.length; i++) {
      const hObj = this._apiaryHives[i];
      const active = i < count;
      hObj.group.visible = active;
      if (!active) continue;
      const hd = hivesData[i] || { progress: 0, ready: false };
      const ratio = hd.ready ? 1.0 : Math.max(0.02, Math.min(1.0, (Number(hd.progress) || 0) / 90));
      if (hObj.honeyFillMesh) {
        hObj.honeyFillMesh.visible = ratio > 0.025;
        hObj.honeyFillMesh.scale.y = ratio;
      }
      if (hObj.honeyDropsGroup) {
        hObj.honeyDropsGroup.visible = ratio >= 0.75;
      }
      if (hObj.beesGroup && this._apiaryGroup?.visible) {
        const kids = hObj.beesGroup.children;
        for (let b = 0; b < kids.length; b++) {
          const bee = kids[b];
          const u = bee.userData;
          if (!u || typeof u.speed !== 'number') continue;
          const t = elapsed * u.speed + u.phase + i * 1.9;
          let x, y, z, vx, vy, vz;
          if (u.fig8) {
            x = u.cx + Math.sin(t) * u.rx;
            z = u.cz + Math.sin(t * 2) * 0.5 * u.rz;
            y = u.cy + Math.sin(t * 1.7 + 0.6) * u.ry;
            vx = Math.cos(t) * u.rx * u.speed;
            vz = Math.cos(t * 2) * u.rz * u.speed;
            vy = Math.cos(t * 1.7 + 0.6) * 1.7 * u.ry * u.speed;
          } else {
            x = u.cx + Math.cos(t) * u.rx;
            z = u.cz + Math.sin(t) * u.rz;
            y = u.cy + Math.sin(t * 2.1) * u.ry;
            vx = -Math.sin(t) * u.rx * u.speed;
            vz = Math.cos(t) * u.rz * u.speed;
            vy = Math.cos(t * 2.1) * 2.1 * u.ry * u.speed;
          }
          bee.position.set(x, y, z);
          bee.rotation.y = Math.atan2(vx, vz);
          bee.rotation.x = Math.max(-0.45, Math.min(0.45, -vy * 0.55));
          const flap = Math.sin(elapsed * 42 + b * 2.3) * 0.42;
          if (u.wL) u.wL.rotation.z = 0.45 + flap;
          if (u.wR) u.wR.rotation.z = -0.45 - flap;
        }
      }
    }
  }

  update(dt, elapsed, { isBaking = false, hopperFillRatio = 0, readyLoaves = 0, playerPos = null } = {}) {
    if (this._finaleActive && this.finaleGroup?.visible) {
      if (this._finaleWeathervane?.vanePivot) {
        this._finaleWeathervane.vanePivot.rotation.y = Math.sin(elapsed * 0.45) * 0.55 + Math.cos(elapsed * 0.19) * 0.35;
      }
      if (this._finaleGarlands) {
        this._finaleGarlands.update(elapsed, this._lastEveningLevel || 0, this._finaleCelebrating);
      }
      if (this._finaleTrophy?.trophyGroup) {
        if (this._finaleCelebrating) {
          this._finaleTrophy.trophyGroup.rotation.y = Math.sin(elapsed * 0.9) * 0.25;
        } else if (Math.abs(this._finaleTrophy.trophyGroup.rotation.y) > 0.001) {
          this._finaleTrophy.trophyGroup.rotation.y *= Math.max(0, 1 - dt * 5.0);
        }
      }
    }
    if (playerPos) {
      this._cullAccum += dt;
      if (this._cullAccum >= 0.16) {
        this._cullAccum = 0;
        const px = playerPos.x;
        const pz = playerPos.z;
        for (let i = 0; i < this._distanceCulledGroups.length; i++) {
          const e = this._distanceCulledGroups[i];
          const dx = px - e.x;
          const dz = pz - e.z;
          e.group.visible = (dx * dx + dz * dz) <= e.maxDist * e.maxDist;
        }
        for (let i = 0; i < this._managedPointLights.length; i++) {
          const pl = this._managedPointLights[i];
          const dx = px - pl.x;
          const dz = pz - pl.z;
          pl.light.visible = (dx * dx + dz * dz) <= pl.maxDistSq;
        }
      }
    }
    if (this.terrainBundle?.uniforms?.uTime) {
      this.terrainBundle.uniforms.uTime.value = elapsed;
    }
    if (this.skyBundle?.uniforms?.uTime) {
      this.skyBundle.uniforms.uTime.value = elapsed;
    }
    if (this._beachLake350) {
      this._beachLake350.update(dt, elapsed, this._eveningLevel || 0);
    }
    if (this.basketballHoop) this.basketballHoop.update(dt);
    if (this.shootingGallery) {
      if (this._galleryActive && !this.shootingGallery.visible) {
        this.shootingGallery.visible = true;
      }
      if (this.shootingGallery.visible) {
        if (this.galleryRing) this.galleryRing.material.opacity = 0.56 + Math.sin(elapsed * 2.6 + 1.1) * 0.16;
        if (this.galleryTrophy?.group?.visible && this.galleryTrophy.halo?.visible) {
          this.galleryTrophy.halo.rotation.y = elapsed * 2.2;
          this.galleryTrophy.halo.position.y = 0.57 + Math.sin(elapsed * 3.0) * 0.025;
        }
        updateShootingGallery450(this.shootingGallery, dt, {
          activeGame: Boolean(this._galleryActive),
          speedMult: this._gallerySpeedMult || 1.0,
          rushMode: Boolean(this._galleryRushMode),
          eveningLevel: this._eveningLevel || 0
        });
      }
    }
    if (this.barnDrumKit && (!this.barnMusicGroup || this.barnMusicGroup.visible)) {
      let anyDrumAnim = false;
      const t = this._drumAnimTimers;
      for (const key of Object.keys(t)) {
        if (t[key] > 0) {
          const speed = (key === 'crash' || key === 'ride') ? 1.45 : 2.75;
          t[key] += dt * speed;
          if (t[key] >= 1) t[key] = 0;
          anyDrumAnim = true;
        }
      }
      if (anyDrumAnim) {
        applyDrumKitAnimPose(this.barnDrumKit, {
          kickT: t.kick,
          snareT: t.snare,
          hatT: t.hat,
          crashT: t.crash,
          tomHighT: t.tom_high,
          tomMidT: t.tom_mid,
          tomLowT: t.tom_low,
          rideT: t.ride
        });
      }
    }
    if (this.tvScoreboard) this.tvScoreboard.update(dt);

    if (this.windmillBlades) {
      const spinSpeed = isBaking ? 1.85 : 0.45;
      this.windmillBlades.rotation.z -= spinSpeed * dt;
    }
    if (this.bakeryCog1 && this.bakeryCog2) {
      const cogSpeed = isBaking ? 2.6 : 0.35;
      this.bakeryCog1.rotation.x += cogSpeed * dt;
      this.bakeryCog2.rotation.x -= cogSpeed * 1.48 * dt;
    }
    if (this.chuteGrainMesh) {
      this.chuteGrainMesh.visible = isBaking || hopperFillRatio > 0.02;
      if (this.chuteGrainMesh.visible) {
        const pulse = isBaking ? (0.85 + Math.sin(elapsed * 14) * 0.15) : 0.65;
        this.chuteGrainMesh.scale.y = pulse;
      }
    }
    if (this.distantMillBlades) {
      this.distantMillBlades.rotation.z -= 0.35 * dt;
    }
    for (let i = 0; i < this.extraDistantBlades.length; i++) {
      this.extraDistantBlades[i].rotation.z -= (0.28 + i * 0.07) * dt;
    }
    if (this._eveningLevel > 0.05) {
      for (let i = 0; i < this.lanternGlowMeshes.length; i++) {
        const lg = this.lanternGlowMeshes[i];
        const pulse = 0.92 + Math.sin(elapsed * 4.2 + lg.phase) * 0.08;
        lg.halo.scale.setScalar(pulse);
      }
    }

    const fireFlicker = 0.88 + Math.sin(elapsed * 13.5) * 0.08 + Math.sin(elapsed * 23.1) * 0.04;
    if (this.ovenGlowMesh) {
      const pulse = isBaking ? fireFlicker : 0.48;
      if (this.ovenGlowMesh.material?.color) {
        this.ovenGlowMesh.material.color.setRGB(1.0 * pulse, 0.58 * pulse, 0.18 * pulse);
      }
    }
    if (this.ovenLight) {
      const sunsetBoost = this._isSunset ? 1.45 : 1.0;
      const baseInt = isBaking ? 4.2 : 1.3;
      this.ovenLight.intensity = baseInt * fireFlicker * sunsetBoost;
    }

    if (this.hopperWheatMesh) {
      const targetScale = Math.max(0.05, Math.min(1.0, hopperFillRatio));
      this.hopperWheatMesh.scale.y += (targetScale - this.hopperWheatMesh.scale.y) * Math.min(1, dt * 8);
      this.hopperWheatMesh.position.y = 0.25 + this.hopperWheatMesh.scale.y * 0.55;
      this.hopperWheatMesh.visible = hopperFillRatio > 0.005;
    }

    const pendingSlots = new Set();
    for (let i = 0; i < this.flyingLoaves.length; i++) {
      const fl = this.flyingLoaves[i];
      if (!fl.active) continue;
      if (fl.slotIdx >= 0) pendingSlots.add(fl.slotIdx);

      if (fl.delay > 0) {
        fl.delay -= dt;
        continue;
      }
      if (!fl.launched) {
        fl.launched = true;
        fl.mesh.visible = true;
        fl.mesh.position.copy(fl.start);
        if (fl.particlesRef) {
          fl.particlesRef.spawnSteamPuff(fl.start.x, fl.start.y + 0.15, fl.start.z);
          fl.particlesRef.spawnStarBurst(fl.start.x, fl.start.y + 0.1, fl.start.z, 5);
        }
      }

      fl.life += dt;
      const t = Math.min(1, fl.life / fl.duration);
      const x = fl.start.x + (fl.end.x - fl.start.x) * t;
      const z = fl.start.z + (fl.end.z - fl.start.z) * t;
      const y = fl.start.y + (fl.end.y - fl.start.y) * t + Math.sin(t * Math.PI) * fl.arcH;

      fl.mesh.position.set(x, y, z);
      fl.mesh.rotation.set(t * Math.PI * 2.2, t * 4.5, Math.sin(t * Math.PI) * 0.35);
      const popS = 0.65 + Math.sin(Math.min(1, t * 2.5) * Math.PI * 0.5) * 0.38;
      fl.mesh.scale.setScalar(popS);

      if (t >= 1) {
        fl.active = false;
        fl.mesh.visible = false;
        if (fl.slotIdx >= 0 && fl.slotIdx < this.breadLoafBounce.length) {
          this.breadLoafBounce[fl.slotIdx] = 1.0;
        }
        if (fl.particlesRef) {
          fl.particlesRef.spawnStarBurst(fl.end.x, fl.end.y + 0.25, fl.end.z, 6);
        }
      }
    }

    const visibleLoaves = Math.min(this.breadLoafMeshes.length, Math.max(0, readyLoaves));
    for (let i = 0; i < this.breadLoafMeshes.length; i++) {
      const loaf = this.breadLoafMeshes[i];
      loaf.visible = i < visibleLoaves && !pendingSlots.has(i);
      if (this.breadLoafBounce[i] > 0) {
        this.breadLoafBounce[i] = Math.max(0, this.breadLoafBounce[i] - dt * 4.2);
        const b = Math.sin(this.breadLoafBounce[i] * Math.PI * 2) * this.breadLoafBounce[i] * 0.28;
        loaf.scale.set(1 + b, 1 - b * 0.8, 1 + b);
      } else {
        loaf.scale.set(1, 1, 1);
      }
    }

    // Мягкое вращение выставленных 3D-артефактов на витрине в хабе
    for (const artMesh of Object.values(this.artifactShowcaseMeshes)) {
      if (artMesh.visible) {
        artMesh.rotation.y += dt * 1.1;
      }
    }

    // Обновление анимации открытия и респавна полевых сундуков v3.7.0
    for (let i = 0; i < this.fieldTreasures.length; i++) {
      const tr = this.fieldTreasures[i];
      if (tr.openState === 'opening') {
        tr.openTimer += dt;
        const t = Math.min(1, tr.openTimer / 0.36);
        const ease = 1 - Math.pow(1 - t, 3);
        if (tr.lidPivot) tr.lidPivot.rotation.x = -1.85 * ease;
        tr.group.position.y = Math.sin(t * Math.PI) * 0.16;
        if (t >= 1) {
          tr.openState = 'open_hold';
          tr.openTimer = 0;
        }
      } else if (tr.openState === 'open_hold') {
        tr.openTimer += dt;
        tr.group.position.y = Math.sin(elapsed * 5.0 + i) * 0.025;
        if (tr.openTimer >= 1.55) {
          tr.openState = 'closing_out';
          tr.openTimer = 0;
        }
      } else if (tr.openState === 'closing_out') {
        tr.openTimer += dt;
        const t = Math.min(1, tr.openTimer / 0.28);
        const s = Math.max(0.01, (1 - t) * 1.06);
        tr.group.scale.setScalar(s);
        if (t >= 1) {
          tr.openState = 'hidden';
          tr.group.visible = false;
          tr.group.scale.setScalar(1.06);
          if (tr.lidPivot) tr.lidPivot.rotation.x = 0;
        }
      } else if (!tr.active) {
        tr.respawnTimer -= dt;
        if (tr.respawnTimer <= 0) {
          this._placeTreasureRandomly(tr, i);
        }
      } else {
        if (playerPos) {
          const tdx = tr.x - playerPos.x;
          const tdz = tr.z - playerPos.z;
          const nearEnough = (tdx * tdx + tdz * tdz) <= (this.isMobile ? 36 * 36 : 56 * 56);
          if (tr.group.visible !== nearEnough) tr.group.visible = nearEnough;
          if (!nearEnough) continue;
        }
        tr.group.position.y = Math.sin(elapsed * 2.4 + i) * 0.04;
      }
    }

    // Анимация разрушаемого песочного замка и мягкое авто-восстановление
    if (this.sandcastle) {
      const sc = this.sandcastle;
      if (sc.popTimer > 0) {
        sc.popTimer = Math.max(0, sc.popTimer - dt);
        const p = sc.popTimer / 0.38;
        const bounce = 1 + Math.sin(p * Math.PI) * 0.18;
        sc.group.scale.set(0.95 * bounce, 0.95 * (sc.intact ? (1 - p * 0.35 + Math.sin(p * Math.PI) * 0.16) : (1 - p * 0.25)), 0.95 * bounce);
        if (sc.popTimer === 0) sc.group.scale.setScalar(0.95);
      }
      if (!sc.intact && sc.autoRebuildTimer > 0) {
        sc.autoRebuildTimer -= dt;
        if (sc.autoRebuildTimer <= 0) {
          this.rebuildSandcastle(null);
        }
      }
    }

    // Живая фауна (вороны и бабочки)
    this._updateFauna(dt, elapsed, playerPos);

    // Физика вылетевших тюков комбайна
    for (let i = 0; i < this.combineBales.length; i++) {
      const b = this.combineBales[i];
      if (!b.active) continue;
      b.age += dt;
      if (!b.landed) {
        b.flightTime = (b.flightTime || 0) + dt;
        if (b.radius === undefined) b.radius = b.isHeavy ? 0.58 : 0.48;
        if (b.mass === undefined) b.mass = b.isHeavy ? BALE_PHYSICS.HEAVY_MASS : BALE_PHYSICS.STD_MASS;
        const subSteps = Math.max(1, Math.min(4, Math.ceil(dt / BALE_PHYSICS.FIXED_DT)));
        const subDt = dt / subSteps;
        let bouncedNow = false;
        let maxImpact = 0;
        let hoopScoredNow = false;
        for (let st = 0; st < subSteps && !b.landed; st++) {
          const stepOut = stepBalePhysics(b, subDt, this.obstacles, WORLD_RADIUS - 3.2);
          if (stepOut.bounced) {
            bouncedNow = true;
            if (stepOut.impactSpeed > maxImpact) maxImpact = stepOut.impactSpeed;
          }
          if (this.basketballHoop && b.thrownBy && b.flightTime > 0.06) {
            const hOut = stepBaleHoopInteraction(b, this.basketballHoop, subDt);
            if (hOut.scored) hoopScoredNow = true;
          }
        }
        for (let k = 0; k < FIELD_ISLANDS.length; k++) {
          const isl = FIELD_ISLANDS[k];
          if (!isl.collisionRadius || isl.id === 'basketball_hoop') continue;
          const dx = b.x - isl.x;
          const dz = b.z - isl.z;
          const minR = isl.collisionRadius + 1.1;
          const dSq = dx * dx + dz * dz;
          if (dSq < minR * minR && dSq > 0.0001) {
            const d = Math.sqrt(dSq);
            b.x = isl.x + (dx / d) * minR;
            b.z = isl.z + (dz / d) * minR;
            b.vx *= 0.25;
            b.vz *= 0.25;
          }
        }
        b.group.rotation.x += (b.wx || 3.5) * dt;
        b.group.rotation.y += (b.wy || 0) * dt;
        b.group.rotation.z += (b.wz || 0) * dt;
        b.group.position.set(b.x, b.y, b.z);
        if (b.shadowMesh) {
          b.shadowMesh.position.set(b.x, 0.035, b.z);
          const hScale = Math.max(0.42, 1.0 - (b.y - b.radius) * 0.09);
          const baseSc = b.isHeavy ? 1.12 : 0.88;
          b.shadowMesh.scale.set(0.75 * baseSc * hScale, 1, 0.64 * baseSc * hScale);
        }
        if (bouncedNow && this.onBaleBounce) {
          this.onBaleBounce(b, maxImpact);
        }
        if (b.thrownBy && b.flightTime > 0.14 && this.onBaleBakeryDunk) {
          const bdx = b.x - HUB_STATIONS.bakery.interactPos.x;
          const bdz = b.z - HUB_STATIONS.bakery.interactPos.z;
          if (bdx * bdx + bdz * bdz <= BALE_PHYSICS.BAKERY_DUNK_RADIUS * BALE_PHYSICS.BAKERY_DUNK_RADIUS && b.y <= 3.2) {
            b._bakeryDunked = true;
            this.onBaleBakeryDunk(b);
          }
        }
        // v3.8.2: Эффект и счёт при попадании тюка в баскетбольное кольцо (проверено на каждом подшаге 60 Гц)
        if (hoopScoredNow && this.basketballHoop) {
          const hoop = this.basketballHoop;
          hoop.triggerSwish();
          const newScore = this.tvScoreboard ? this.tvScoreboard.incrementScore() : 1;
          if (this.onBaleBasketballScore) {
            this.onBaleBasketballScore(b, newScore, hoop.rimWorldPos);
          }
        }
        // Сброс серии попаданий в кольцо, если бросок в сторону кольца приземлился без гола
        if (b.landed && b.active && b.thrownBy && !b._hoopScored && !b._bakeryDunked && this.basketballHoop && this.onBaleBasketballMiss) {
          const rim = this.basketballHoop.rimWorldPos;
          const landDist = Math.hypot(b.x - rim.x, b.z - rim.z);
          const origDist = (Number.isFinite(b.throwOriginX) && Number.isFinite(b.throwOriginZ))
            ? Math.hypot(b.throwOriginX - rim.x, b.throwOriginZ - rim.z)
            : 99;
          if (landDist <= 11.0 && origDist <= 18.0) {
            this.onBaleBasketballMiss(b);
          }
        }
      }
    }

    const ringScale = 1 + Math.sin(elapsed * 3.2) * 0.045;
    if (this.bakeryRing) this.bakeryRing.scale.set(ringScale, ringScale, 1);
    if (this.shopRing) this.shopRing.scale.set(ringScale, ringScale, 1);
    if (this.achievementsRing) this.achievementsRing.scale.set(ringScale, ringScale, 1);
    if (this.barnRing) this.barnRing.scale.set(ringScale, ringScale, 1);
    if (this.radioRing) this.radioRing.scale.set(ringScale, ringScale, 1);
    if (this.mailboxRing) this.mailboxRing.scale.set(ringScale, ringScale, 1);

    if (this.cloudsGroup.visible && this._cloudInstSets) {
      const m = this._cloudTmpMat;
      for (let i = 0; i < this.clouds.length; i++) {
        const c = this.clouds[i];
        c.x += c.speed * dt;
        if (c.x > 140) c.x = -140;
        m.makeTranslation(c.x, c.y, c.z);
        const set = this._cloudInstSets[c.variant];
        set.fill.setMatrixAt(c.slot, m);
        set.out.setMatrixAt(c.slot, m);
      }
      for (let v = 0; v < this._cloudInstSets.length; v++) {
        this._cloudInstSets[v].fill.instanceMatrix.needsUpdate = true;
        this._cloudInstSets[v].out.instanceMatrix.needsUpdate = true;
      }
    }
    if (this.stormCloudsGroup.visible && this._stormInst) {
      for (let i = 0; i < this.stormClouds.length; i++) {
        const c = this.stormClouds[i];
        c.x += c.speed * dt;
        if (c.x > 140) c.x = -140;
      }
      this._updateStormCloudMatrices(this._stormInst.scFactor);
    }
  }

  _buildBarnYard() {
    // Брусчатая дорожка и площадка под амбар без перекрытия (стык на z = -18.2, верх на y = 0.06)
    // и с пропорциональным повторением текстуры брусчатки, как на площади хаба (0.24 тайла/метр).
    const makeCobbleMat = (w, d) => {
      const srcCobble = this.textures.cobble;
      let map = srcCobble;
      if (srcCobble && typeof srcCobble.clone === 'function') {
        const savedPbr = srcCobble.userData?.pbr;
        if (srcCobble.userData) delete srcCobble.userData.pbr;
        map = srcCobble.clone();
        if (savedPbr && srcCobble.userData) srcCobble.userData.pbr = savedPbr;
        map.wrapS = THREE.RepeatWrapping;
        map.wrapT = THREE.RepeatWrapping;
        map.repeat.set(w * 0.24, d * 0.24);
        map.needsUpdate = true;
        if (savedPbr?.normalMap?.isTexture && typeof savedPbr.normalMap.clone === 'function') {
          const nClone = savedPbr.normalMap.clone();
          nClone.wrapS = THREE.RepeatWrapping;
          nClone.wrapT = THREE.RepeatWrapping;
          nClone.repeat.set(w * 0.24, d * 0.24);
          nClone.needsUpdate = true;
          map.userData = { pbr: { normalMap: nClone } };
        }
      }
      const m = this._mat({ map, color: 0xe6d8be });
      m.polygonOffset = true;
      m.polygonOffsetFactor = -1;
      m.polygonOffsetUnits = -1;
      return m;
    };

    // Дорожка от края хаба (z = -13.6) ровно до переднего края площадки (z = -18.2), без нахлёста
    const pathW = 5.8;
    const pathD = 4.6;
    const path = new THREE.Mesh(new THREE.BoxGeometry(pathW, 0.10, pathD), makeCobbleMat(pathW, pathD));
    path.position.set(0, 0.01, -15.9);
    path.receiveShadow = true;
    path.userData.noOutline = true;
    this.root.add(path);

    // Площадка под амбар (z = -18.2 .. -30.8), вровень с дорожкой (верх на y = 0.06)
    const padW = 15.2;
    const padD = 12.6;
    const pad = new THREE.Mesh(new THREE.BoxGeometry(padW, 0.10, padD), makeCobbleMat(padW, padD));
    pad.position.set(0, 0.01, -24.5);
    pad.receiveShadow = true;
    pad.userData.noOutline = true;
    this.root.add(pad);

    // Кольцо взаимодействия перед входом в амбар (на дорожке, не врезается в пандус и не мерцает)
    const ringGeo = new THREE.RingGeometry(1.15, 1.48, 28);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xffd166,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2
    });
    this.barnRing = new THREE.Mesh(ringGeo, ringMat);
    this.barnRing.rotation.x = -Math.PI / 2;
    this.barnRing.position.set(HUB_STATIONS.barn.interactPos.x, 0.095, HUB_STATIONS.barn.interactPos.z);
    this.barnRing.userData.noOutline = true;
    this.barnRing.userData.noShadow = true;
    this.root.add(this.barnRing);

    // Тёплый внутренний свет амбара (загорается вечером и ночью)
    const barnLight = new THREE.PointLight(0xffb85c, 0.0, 22, 1.6);
    barnLight.position.set(0, 4.2, -23.5);
    this.root.add(barnLight);
    this.barnLanternLight = barnLight;
    if (Array.isArray(this.lanternLights)) {
      this.lanternLights.push(barnLight);
    }
  }

  _disposeDynamicGroup(grp) {
    if (!grp) return;
    const removedOutlines = new Set();
    const sharedTex = new Set([
      ...Object.values(this.textures || {}),
      ...Object.values(this._drumKitTextures || {}),
      ...Object.values(this._ampTextures || {}),
      ...Object.values(this._guitarTextures || {})
    ]);
    grp.traverse?.((o) => {
      if (!o.isMesh) return;
      if (o.name?.endsWith('_outline')) {
        removedOutlines.add(o);
        return;
      }
      o.geometry?.dispose?.();
      const disposeMat = (m) => {
        if (!m) return;
        if (m.map && !sharedTex.has(m.map)) m.map.dispose?.();
        m.dispose?.();
      };
      if (Array.isArray(o.material)) o.material.forEach(disposeMat);
      else disposeMat(o.material);
    });
    if (removedOutlines.size > 0 && Array.isArray(this.outlineMgr?.outlineMeshes)) {
      this.outlineMgr.outlineMeshes = this.outlineMgr.outlineMeshes.filter((om) => !removedOutlines.has(om));
    }
  }

  setBarnState(stage = 0, modules = []) {
    const cleanStage = Math.max(0, Math.min(4, Math.floor(Number(stage) || 0)));
    const cleanMods = Array.isArray(modules) ? [...modules].sort() : [];
    const modsKey = cleanMods.join(',');
    if (cleanStage === this.barnStage && modsKey === this.barnModulesKey) return;
    this.barnStage = cleanStage;
    this.barnModulesKey = modsKey;

    while (this.barnRoot.children.length > 0) {
      const ch = this.barnRoot.children[0];
      this.barnRoot.remove(ch);
      this._disposeDynamicGroup(ch);
    }

    let model;
    if (cleanStage <= 0) {
      // Этап 0: стройплощадка со стройматериалами и табличкой «СТРОЙКА АМБАРА»
      model = new THREE.Group();
      const mats = buildConstructionMaterials(this.textures);
      mats.position.set(0, 0.02, 0.6);
      mats.scale.setScalar(1.35);
      model.add(mats);
      const signTex = createSignTexture('СТРОЙКА АМБАРА', '#e07a24');
      const signBoard = new THREE.Mesh(
        new THREE.BoxGeometry(3.4, 1.05, 0.14),
        new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.7 })
      );
      signBoard.position.set(0, 1.9, 3.6);
      model.add(signBoard);
      const postMat = new THREE.MeshStandardMaterial({ color: 0x6b4226, roughness: 0.85 });
      for (const px of [-1.25, 1.25]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.2, 0.18), postMat);
        post.position.set(px, 1.1, 3.55);
        model.add(post);
      }
    } else {
      model = buildBarn(cleanStage, {
        cutaway: false,
        textures: this.textures,
        modules: cleanMods,
        hideDefaultVane: Boolean(this._finaleActive)
      });
    }

    mergeStaticGroupByMaterial(model, { castShadowMinSize: 0.42, buildOutlineGeo: true });
    this.outlineMgr.addOutlineToGroup(model, 0.022);
    this.barnRoot.add(model);

    // Собираем материалы окон и фонарей амбара для тёплой подсветки в сумерках/ночью
    this._barnWindowMats = [];
    this._barnLampMats = [];
    const seenBarnMats = new Set();
    model.traverse((o) => {
      if (!o.isMesh || !o.material) return;
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      for (const mat of mats) {
        if (!mat || seenBarnMats.has(mat)) continue;
        seenBarnMats.add(mat);
        if (mat.userData?.isBarnWindowGlass) this._barnWindowMats.push(mat);
        if (mat.userData?.isBarnLampGlow) this._barnLampMats.push(mat);
      }
    });
    this._managedPointLights = this._managedPointLights.filter((pl) => pl.tag !== 'barnWarmLight');
    this._barnWarmLight = null;
    if (cleanStage >= 1) {
      const bLight = new THREE.PointLight(0xffc96b, (this._eveningLevel || 0) * 5.4, 16, 1.7);
      bLight.position.set(0, 3.6, 5.2);
      this.barnRoot.add(bLight);
      this._barnWarmLight = bLight;
      const bp = HUB_STATIONS.barn.pos;
      const maxD = this.isMobile ? 36 : 54;
      this._managedPointLights.push({
        tag: 'barnWarmLight',
        light: bLight,
        x: bp.x,
        z: bp.z + 4.5,
        maxDistSq: maxD * maxD
      });
    }
    this._syncDuskGlow(this._eveningLevel || 0);

    const musicFloorY = cleanStage >= 1 ? 0.42 : 0.02;
    this._distanceCulledGroups = this._distanceCulledGroups.filter((e) => e.tag !== 'barnMusicCorner');
    this.barnMusicGroup = null;
    const hasMusicCorner = cleanMods.includes('drum_kit') || cleanMods.includes('guitar_amp_set');
    let musicGroup = null;
    if (hasMusicCorner) {
      musicGroup = new THREE.Group();
      musicGroup.name = 'barnMusicCorner';
      this.barnRoot.add(musicGroup);
      this.barnMusicGroup = musicGroup;
      const bp = HUB_STATIONS.barn.pos;
      this._distanceCulledGroups.push({
        tag: 'barnMusicCorner',
        group: musicGroup,
        x: bp.x + 3.9,
        z: bp.z + 1.0,
        maxDist: this.isMobile ? 46 : 68
      });
    }

    // Живая анимированная винтажная ударная установка (доступна без постройки амбара на этапе 0..4!)
    this.barnDrumKit = null;
    if (cleanMods.includes('drum_kit')) {
      if (!this._drumKitTextures) {
        this._drumKitTextures = createDrumKitTextures420();
      }
      const kit = buildVintageDrumKit420(
        (opts) => this._mat(opts),
        this._drumKitTextures,
        { activeSticks: this._drumKitSeated }
      );
      // Статический батчинг установки: сохраняем все анимированные барабаны/тарелки/палочки, склеиваем стойки и корпуса (~1043 -> ~35 draw calls + тени!)
      kit.updateMatrixWorld(true);
      const ap = kit.userData?.animParts || {};
      const nestedDyn = [ap.pedalBoardPivot, ap.beaterPivot, ap.restingSticks].filter((o) => o && o.isObject3D);
      const nestedMeta = [];
      for (const nd of nestedDyn) {
        if (nd.parent && nd.parent !== kit) {
          // Если родитель сам анимирован (например snare для restingSticks), временно отцепляем от него
          const parentIsAnim = [ap.kickGroup, ap.snare, ap.rackTom, ap.midTom, ap.floorTom, ap.crash, ap.ride, ap.hhTop].includes(nd.parent);
          if (parentIsAnim) {
            nestedMeta.push({ obj: nd, parent: nd.parent });
            nd.parent.remove(nd);
          } else {
            kit.attach(nd);
          }
        }
      }
      const topDynKeys = [
        'kickGroup', 'pedalBoardPivot', 'beaterPivot', 'snare', 'rackTom', 'midTom', 'floorTom',
        'crash', 'ride', 'hhTop', 'restingSticks', 'stickSnare', 'stickCymbal',
        'kickRing', 'snareRing', 'crashRing'
      ];
      const detachedKit = [];
      for (const dk of topDynKeys) {
        const obj = ap[dk];
        if (obj && obj.isObject3D && obj.parent === kit) {
          kit.remove(obj);
          detachedKit.push({ key: dk, obj });
        }
      }
      mergeStaticGroupByMaterial(kit, { castShadowMinSize: 0.28, buildOutlineGeo: true });
      const mergeableAnimKeys = new Set(['kickGroup', 'snare', 'rackTom', 'midTom', 'floorTom', 'crash', 'ride', 'hhTop', 'pedalBoardPivot', 'beaterPivot']);
      for (const { key, obj } of detachedKit) {
        if (mergeableAnimKeys.has(key)) {
          mergeStaticGroupByMaterial(obj, { castShadowMinSize: 0.28, buildOutlineGeo: true });
        }
        kit.add(obj);
      }
      for (const { obj, parent } of nestedMeta) {
        mergeStaticGroupByMaterial(obj, { castShadowMinSize: 0.99, buildOutlineGeo: true });
        parent.add(obj);
      }

      kit.position.set(3.85, musicFloorY, 2.25);
      kit.rotation.y = -Math.PI * 0.62;
      kit.scale.setScalar(1.28);
      this.outlineMgr.addOutlineToGroup(kit, 0.0085);
      (musicGroup || this.barnRoot).add(kit);
      this.barnDrumKit = kit;
    }

    // Комплект «Усилитель HARVEST 100-G MK II + Telecaster на стойке» рядом с барабанами (этап 0..4)
    this.barnAmpStack = null;
    this.barnTelecaster = null;
    this._ampBaseScale = 1.25;
    if (cleanMods.includes('guitar_amp_set')) {
      if (!this._ampTextures) {
        this._ampTextures = createAmpTextures440();
      }
      const amp = buildVintageAmpStack440((opts) => this._mat(opts), this._ampTextures);
      // Батчинг стека (~816 -> ~18 draw calls, убираем 400 лишних теней с мелких ручек, сохраняем свечение ламп и ход динамиков)
      const ampAnim = amp.userData?.animParts || {};
      if (ampAnim.jewelMat) ampAnim.jewelMat.userData = { ...(ampAnim.jewelMat.userData || {}), noColorBatch: true };
      if (ampAnim.tubeGlassMat) ampAnim.tubeGlassMat.userData = { ...(ampAnim.tubeGlassMat.userData || {}), noColorBatch: true };
      if (ampAnim.ventGlowMat) ampAnim.ventGlowMat.userData = { ...(ampAnim.ventGlowMat.userData || {}), noColorBatch: true };
      const detachedCones = [];
      for (const sc of (ampAnim.speakerCones || [])) {
        if (sc?.spk && sc.spk.parent === amp) {
          amp.remove(sc.spk);
          sc.spk.castShadow = false;
          sc.spk.receiveShadow = false;
          detachedCones.push(sc.spk);
        }
      }
      mergeStaticGroupByMaterial(amp, { castShadowMinSize: 0.28, buildOutlineGeo: true });
      for (const spk of detachedCones) amp.add(spk);

      amp.position.set(4.55, musicFloorY, -0.35);
      amp.rotation.y = -Math.PI * 0.22;
      amp.scale.setScalar(this._ampBaseScale);
      this.outlineMgr.addOutlineToGroup(amp, 0.009);
      (musicGroup || this.barnRoot).add(amp);
      this.barnAmpStack = amp;

      if (!this._guitarTextures) {
        this._guitarTextures = createGuitarTextures440();
      }
      const tele = buildTelecasterOnStand440((opts) => this._mat(opts), this._guitarTextures);
      // Телекастер полностью статичен (~284 -> ~10 draw calls + умные тени только с деки/грифа/стойки)
      mergeStaticGroupByMaterial(tele, { castShadowMinSize: 0.25, buildOutlineGeo: true });
      tele.position.set(3.35, musicFloorY, -0.45);
      tele.rotation.y = -Math.PI * 0.14;
      tele.scale.setScalar(1.48);
      this.outlineMgr.addOutlineToGroup(tele, 0.007);
      (musicGroup || this.barnRoot).add(tele);
      this.barnTelecaster = tele;
    }
  }

  updateAmpVisuals(dt, ampState = { playing: false, beatPulse: 0 }) {
    if (!this.barnAmpStack || (this.barnMusicGroup && !this.barnMusicGroup.visible)) return;
    const playing = Boolean(ampState?.playing);
    const pulse = playing ? Math.max(0, Math.min(1, Number(ampState?.beatPulse) || 0)) : 0;
    applyAmpAnimPose(this.barnAmpStack, { playing, beatPulse: pulse });
    const base = this._ampBaseScale || 1.25;
    const sx = base * (1 + pulse * 0.024);
    const sy = base * (1 + pulse * 0.016);
    const sz = base * (1 + pulse * 0.024);
    const k = Math.min(1, dt * 18);
    this.barnAmpStack.scale.x += (sx - this.barnAmpStack.scale.x) * k;
    this.barnAmpStack.scale.y += (sy - this.barnAmpStack.scale.y) * k;
    this.barnAmpStack.scale.z += (sz - this.barnAmpStack.scale.z) * k;
  }

  setDrumKitSeated(seated) {
    this._drumKitSeated = Boolean(seated);
    if (this.barnDrumKit) {
      setDrumKitActiveSticks(this.barnDrumKit, this._drumKitSeated);
    }
  }

  triggerDrumHit(piece) {
    if (!this.barnDrumKit || !Object.prototype.hasOwnProperty.call(this._drumAnimTimers, piece)) return;
    this._drumAnimTimers[piece] = 0.001;
    applyDrumKitAnimPose(this.barnDrumKit, {
      kickT: this._drumAnimTimers.kick,
      snareT: this._drumAnimTimers.snare,
      hatT: this._drumAnimTimers.hat,
      crashT: this._drumAnimTimers.crash,
      tomHighT: this._drumAnimTimers.tom_high,
      tomMidT: this._drumAnimTimers.tom_mid,
      tomLowT: this._drumAnimTimers.tom_low,
      rideT: this._drumAnimTimers.ride
    });
  }

  getDrumKitSeatTransform() {
    const bp = HUB_STATIONS.barn.pos;
    const lx = 3.85;
    const ly = this.barnStage >= 1 ? 0.42 : 0.02;
    const lz = 2.25;
    const sc = 1.28;
    const rotY = -Math.PI * 0.62;
    const c = Math.cos(rotY);
    const sn = Math.sin(rotY);
    const toWorld = (px, py, pz) => ({
      x: bp.x + lx + (px * sc) * c + (pz * sc) * sn,
      y: bp.y + ly + py * sc,
      z: bp.z + lz - (px * sc) * sn + (pz * sc) * c
    });
    // Позиция глаз сидящего барабанщика под масштаб 1.28 (вся установка + педаль + тарелки в кадре)
    const eye = toWorld(0.03, 1.60, -1.44);
    const target = toWorld(0.02, 0.56, 0.14);
    const exit = toWorld(0.0, 0.0, 1.65);
    const dx = target.x - eye.x;
    const dy = target.y - eye.y;
    const dz = target.z - eye.z;
    const yaw = Math.atan2(-dx, -dz);
    const pitch = Math.atan2(dy, Math.hypot(dx, dz));
    return {
      x: eye.x,
      y: eye.y,
      z: eye.z,
      yaw,
      pitch,
      exitX: exit.x,
      exitZ: exit.z,
      exitYaw: yaw + Math.PI
    };
  }

  _buildShootingGallery() {
    this._galleryActive = false;
    this._gallerySpeedMult = 1.0;
    this._galleryTextures = createShootingGalleryTextures450();
    const st = HUB_STATIONS.shootingGallery;
    const grp = buildShootingGallery450((opts) => this._mat(opts), { gallery450: this._galleryTextures });

    // Статический батчинг павильона тира (~1172 -> ~45 draw calls) + полноценные тени
    grp.updateMatrixWorld(true);
    const gd = grp.userData?.galleryData || {};
    const detachedGallery = [];
    for (const gObj of (gd.gears || [])) {
      if (gObj && gObj.isObject3D) {
        if (gObj.parent !== grp) grp.attach(gObj);
        grp.remove(gObj);
        detachedGallery.push({ kind: 'gear', obj: gObj });
      }
    }
    for (const b of (gd.bulbs || [])) {
      const bm = b?.mesh || b;
      if (bm && bm.isObject3D && bm.parent === grp) {
        grp.remove(bm);
        bm.castShadow = false;
        bm.receiveShadow = false;
        detachedGallery.push({ kind: 'bulb', obj: bm });
      }
    }
    for (const t of (gd.targets || [])) {
      if (t?.pivot && t.pivot.parent === grp) {
        grp.remove(t.pivot);
        detachedGallery.push({ kind: 'target', obj: t.pivot, target: t });
      }
    }
    if (gd.counterRifle && gd.counterRifle.parent === grp) {
      grp.remove(gd.counterRifle);
      detachedGallery.push({ kind: 'rifle', obj: gd.counterRifle });
    }
    if (gd.bellGroup && gd.bellGroup.parent === grp) {
      grp.remove(gd.bellGroup);
      detachedGallery.push({ kind: 'bell', obj: gd.bellGroup });
    }

    // Склеиваем весь статический корпус павильона и включаем тени на крупные элементы (>= 0.30 м)
    mergeStaticGroupByMaterial(grp, { castShadowMinSize: 0.30, buildOutlineGeo: true, receiveShadow: true });

    // Внутренний батчинг каждой мишени с сохранением galleryTargetIndex для точного raycast
    for (const item of detachedGallery) {
      if (item.kind === 'target') {
        const t = item.target;
        mergeStaticGroupByMaterial(t.meshGroup, { castShadowMinSize: 0.99, buildOutlineGeo: true, receiveShadow: true });
        t.meshGroup.traverse((o) => {
          if (o.isMesh && !o.userData?.isOutline) {
            o.userData.galleryTargetIndex = t.index;
          }
        });
      } else if (item.kind === 'rifle' || item.kind === 'bell') {
        mergeStaticGroupByMaterial(item.obj, { castShadowMinSize: 0.99, buildOutlineGeo: true, receiveShadow: true });
      }
      grp.add(item.obj);
    }

    grp.position.copy(st.pos);
    grp.rotation.y = st.rotY;
    this.outlineMgr.addOutlineToGroup(grp, 0.013);
    this.root.add(grp);
    this.shootingGallery = grp;
    this._buildShootingGalleryTrophy(grp);
    const gLight = new THREE.PointLight(0xffcf7a, (this._eveningLevel || 0) * 4.8, 14, 1.8);
    gLight.position.set(0, 2.75, 0.35);
    grp.add(gLight);
    this._galleryLight = gLight;
    const gMaxD = this.isMobile ? 34 : 52;
    this._managedPointLights.push({
      tag: 'galleryWarmLight',
      light: gLight,
      x: st.pos.x,
      z: st.pos.z,
      maxDistSq: gMaxD * gMaxD
    });
    this._distanceCulledGroups.push({
      tag: 'shootingGallery',
      group: grp,
      x: st.pos.x,
      z: st.pos.z,
      maxDist: this.isMobile ? 50 : 72
    });

    // Ярмарочная площадка из брусчатки под тиром + дорожка к каменному двору хаба (чтобы тир не стоял на пашне)
    const padMat = new THREE.MeshLambertMaterial({
      map: this.textures?.cobblestone || null,
      color: this.textures?.cobblestone ? 0xf4ecdd : 0xcbc2b2,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1
    });
    const padGeo = new THREE.CircleGeometry(5.1, 28);
    padGeo.rotateX(-Math.PI / 2);
    const galleryPad = new THREE.Mesh(padGeo, padMat);
    galleryPad.position.set(st.pos.x + 0.65, 0.017, st.pos.z - 0.65);
    galleryPad.receiveShadow = true;
    galleryPad.userData.noOutline = true;
    galleryPad.userData.noShadow = true;
    this.root.add(galleryPad);

    const pathGeo = new THREE.PlaneGeometry(3.4, 6.2);
    pathGeo.rotateX(-Math.PI / 2);
    const galleryPath = new THREE.Mesh(pathGeo, padMat);
    galleryPath.position.set(st.pos.x * 0.78, 0.016, st.pos.z * 0.78);
    galleryPath.rotation.y = Math.atan2(-st.pos.x, -st.pos.z);
    galleryPath.receiveShadow = true;
    galleryPath.userData.noOutline = true;
    galleryPath.userData.noShadow = true;
    this.root.add(galleryPath);

    // Золотистое кольцо взаимодействия перед прилавком тира
    const gRingGeo = new THREE.RingGeometry(0.95, 1.18, 28);
    const gRingMat = new THREE.MeshBasicMaterial({
      color: 0xffd166,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.72,
      depthWrite: false
    });
    this.galleryRing = new THREE.Mesh(gRingGeo, gRingMat);
    this.galleryRing.rotation.x = -Math.PI / 2;
    this.galleryRing.position.set(st.interactPos.x, 0.045, st.interactPos.z);
    this.galleryRing.userData.noOutline = true;
    this.galleryRing.userData.noShadow = true;
    this.root.add(this.galleryRing);
    this._addContactShadow(this.root, 3.2, 2.2, 0.032, st.pos.x, st.pos.z);

    // Уютная тёплая подсветка внутри павильона тира
    const lamp = new THREE.PointLight(0xffcc6e, 0.7, 14, 1.7);
    lamp.position.set(st.pos.x, 2.55, st.pos.z);
    this.root.add(lamp);
    this.galleryLight = lamp;
    if (Array.isArray(this.lanternLights)) {
      this.lanternLights.push(lamp);
    }

    // Точная OBB-коллизия павильона (чтобы нельзя было пройти сквозь прилавок и стены)
    this.obstacles.push({
      x: st.pos.x,
      z: st.pos.z,
      hx: 2.48,
      hz: 1.48,
      rotY: st.rotY
    });
  }

  _buildShootingGalleryTrophy(galleryRoot) {
    const tGrp = new THREE.Group();
    tGrp.name = 'gallery_champion_trophy';
    // Правый передний край прилавка тира (на виду у игрока!)
    tGrp.position.set(1.62, 1.07, 1.15);
    tGrp.visible = false;

    const pedMat = this._mat({ color: 0x3b1f14 });
    const velvetMat = this._mat({ color: 0x9b1c2c });
    const cupMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      roughness: 0.24,
      metalness: 0.82,
      emissive: 0x5c3a00,
      emissiveIntensity: 0.16
    });
    const haloMat = new THREE.MeshBasicMaterial({
      color: 0xfff3a1,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide
    });

    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.20, 0.12, 10), pedMat);
    ped.position.y = 0.06;
    const velvet = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.155, 0.025, 10), velvetMat);
    velvet.position.y = 0.13;
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.058, 0.14, 10), cupMat);
    stem.position.y = 0.21;
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.055, 0.19, 12), cupMat);
    bowl.position.y = 0.36;
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.014, 6, 14), cupMat);
    rim.rotation.x = Math.PI * 0.5;
    rim.position.y = 0.455;
    for (const sx of [-1, 1]) {
      const h = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.012, 6, 10, Math.PI), cupMat);
      h.position.set(sx * 0.125, 0.36, 0);
      h.rotation.z = sx > 0 ? -Math.PI * 0.5 : Math.PI * 0.5;
      tGrp.add(h);
    }
    const halo = new THREE.Mesh(new THREE.OctahedronGeometry(0.065, 0), haloMat);
    halo.position.y = 0.57;
    halo.userData.noOutline = true;
    halo.userData.noShadow = true;

    tGrp.add(ped, velvet, stem, bowl, rim, halo);
    this.outlineMgr.addOutlineToGroup(tGrp, 0.008);
    galleryRoot.add(tGrp);
    this.galleryTrophy = { group: tGrp, cupMat, halo, tier: 'none' };
  }

  syncShootingGalleryTrophy(bestTier = 'none') {
    const tr = this.galleryTrophy;
    if (!tr) return;
    tr.tier = bestTier || 'none';
    if (!['bronze', 'silver', 'gold'].includes(tr.tier)) {
      tr.group.visible = false;
      return;
    }
    tr.group.visible = true;
    if (tr.tier === 'gold') {
      tr.cupMat.color.setHex(0xffd23f);
      tr.cupMat.emissive.setHex(0x854d0e);
      tr.cupMat.emissiveIntensity = 0.32;
      tr.halo.visible = true;
    } else if (tr.tier === 'silver') {
      tr.cupMat.color.setHex(0xe2e8f0);
      tr.cupMat.emissive.setHex(0x334155);
      tr.cupMat.emissiveIntensity = 0.18;
      tr.halo.visible = false;
    } else {
      tr.cupMat.color.setHex(0xd97742);
      tr.cupMat.emissive.setHex(0x431407);
      tr.cupMat.emissiveIntensity = 0.14;
      tr.halo.visible = false;
    }
  }

  setShootingGalleryActive(active, speedMult = 1.0, rushMode = false) {
    this._galleryActive = Boolean(active);
    this._gallerySpeedMult = Number(speedMult) || 1.0;
    this._galleryRushMode = Boolean(rushMode);
  }

  ringShootingGalleryBell() {
    if (this.shootingGallery) ringGalleryBell450(this.shootingGallery);
  }

  resetShootingGallery() {
    if (this.shootingGallery) {
      resetShootingGalleryTargets450(this.shootingGallery);
    }
  }

  getShootingGalleryCameraTransform() {
    const st = HUB_STATIONS.shootingGallery;
    const c = Math.cos(st.rotY);
    const sn = Math.sin(st.rotY);
    const toWorld = (lx, ly, lz) => ({
      x: st.pos.x + lx * c + lz * sn,
      y: st.pos.y + ly,
      z: st.pos.z - lx * sn + lz * c
    });
    // Камера игрока за прилавком с идеальным обзором всех 3 ярусов и 12 мишеней
    const eye = toWorld(0.0, 1.82, 3.65);
    const target = toWorld(0.0, 1.66, -0.35);
    const exit = toWorld(0.0, 0.0, 4.10);
    const dx = target.x - eye.x;
    const dy = target.y - eye.y;
    const dz = target.z - eye.z;
    const yaw = Math.atan2(-dx, -dz);
    const pitch = Math.atan2(dy, Math.hypot(dx, dz));
    return {
      x: eye.x,
      y: eye.y,
      z: eye.z,
      yaw,
      pitch,
      exitX: exit.x,
      exitZ: exit.z,
      exitYaw: yaw
    };
  }

  hitTestShootingGalleryRay(raycaster) {
    const gd = this.shootingGallery?.userData?.galleryData;
    if (!gd || !raycaster) return { hit: false };
    this.shootingGallery.updateMatrixWorld(true);
    const hits = raycaster.intersectObjects(this.shootingGallery.children, true);
    for (let i = 0; i < hits.length; i++) {
      const idx = hits[i].object?.userData?.galleryTargetIndex;
      if (typeof idx === 'number' && gd.targets[idx]) {
        const target = gd.targets[idx];
        if (target.knocked) continue;
        target.knocked = true;
        target.knockTimer = 2.35;
        return {
          hit: true,
          target,
          point: hits[i].point
        };
      }
    }
    return { hit: false };
  }

  _buildFinaleDecor() {
    this._finaleActive = false;
    this._finaleCelebrating = false;
    this.finaleGroup = new THREE.Group();
    this.finaleGroup.visible = false;
    this.root.add(this.finaleGroup);

    // 1. Кубок Золотой Жатвы v2 на каменном постаменте перед амбаром (батчинг ~174 -> ~10 draw calls)
    this._finaleTrophy = buildGoldenTrophyModel(1);
    const ftRoot = this._finaleTrophy.group;
    const ftCup = this._finaleTrophy.trophyGroup;
    if (ftCup && ftCup.parent === ftRoot) ftRoot.remove(ftCup);
    mergeStaticGroupByMaterial(ftRoot, { castShadowMinSize: 0.35, buildOutlineGeo: true, receiveShadow: true });
    if (ftCup) {
      mergeStaticGroupByMaterial(ftCup, { castShadowMinSize: 0.28, buildOutlineGeo: true, receiveShadow: true });
      ftRoot.add(ftCup);
    }
    ftRoot.position.set(-4.6, 0, -15.6);
    ftRoot.rotation.y = 0.24;
    this.outlineMgr.addOutlineToGroup(ftRoot, 0.02);
    this.finaleGroup.add(ftRoot);

    // 2. Праздничные гирлянды с флажками и лампочками над двором (батчинг ~304 -> ~6 draw calls)
    const bp = HUB_STATIONS.barn.pos;
    const bk = HUB_STATIONS.bakery.pos;
    const sh = HUB_STATIONS.shop.pos;
    this._finaleGarlands = buildFestiveGarlandsModel([
      { start: new THREE.Vector3(bp.x - 4.4, 5.8, bp.z + 5.2), end: new THREE.Vector3(bk.x + 1.8, 5.4, bk.z - 2.6), sag: 1.15 },
      { start: new THREE.Vector3(bp.x + 4.4, 5.8, bp.z + 5.2), end: new THREE.Vector3(sh.x - 1.8, 5.4, sh.z - 2.6), sag: 1.15 },
      { start: new THREE.Vector3(bk.x + 3.2, 5.3, bk.z + 1.8), end: new THREE.Vector3(sh.x - 3.2, 5.3, sh.z + 1.8), sag: 1.05 },
      { start: new THREE.Vector3(bp.x - 5.0, 5.6, bp.z + 5.4), end: new THREE.Vector3(bp.x + 5.0, 5.6, bp.z + 5.4), sag: 0.72 }
    ]);
    const fgRoot = this._finaleGarlands.group;
    const fgFlags = this._finaleGarlands.flagsInst;
    if (fgFlags && fgFlags.parent === fgRoot) fgRoot.remove(fgFlags);
    mergeStaticGroupByMaterial(fgRoot, { castShadowMinSize: 999, buildOutlineGeo: true, receiveShadow: false });
    if (fgFlags) fgRoot.add(fgFlags);
    this.outlineMgr.addOutlineToGroup(fgRoot, 0.016);
    this.finaleGroup.add(fgRoot);

    // 3. Золотой флюгер-колос v3 на коньке купола амбара (батчинг ~136 -> ~8 draw calls)
    this._finaleWeathervane = buildGoldenWeathervaneModel();
    const fvRoot = this._finaleWeathervane.group;
    const fvPivot = this._finaleWeathervane.vanePivot;
    if (fvPivot && fvPivot.parent === fvRoot) fvRoot.remove(fvPivot);
    mergeStaticGroupByMaterial(fvRoot, { castShadowMinSize: 0.35, buildOutlineGeo: true, receiveShadow: false });
    if (fvPivot) {
      mergeStaticGroupByMaterial(fvPivot, { castShadowMinSize: 0.30, buildOutlineGeo: true, receiveShadow: false });
      fvRoot.add(fvPivot);
    }
    fvRoot.position.set(bp.x, 10.90, bp.z);
    fvRoot.scale.setScalar(0.95);
    this.outlineMgr.addOutlineToGroup(fvRoot, 0.02);
    this.finaleGroup.add(fvRoot);
  }

  setFinaleState(active = false, seasonNumber = 1, celebrating = false) {
    const want = Boolean(active);
    const changed = want !== this._finaleActive;
    this._finaleActive = want;
    this._finaleCelebrating = Boolean(celebrating);
    if (this.finaleGroup) {
      this.finaleGroup.visible = want;
    }
    this._finaleTrophy?.updateSeason(seasonNumber);
    if (changed && this.barnStage >= 4) {
      const prevStage = this.barnStage;
      const prevMods = this.barnModulesKey ? this.barnModulesKey.split(',').filter(Boolean) : [];
      this.barnStage = -1;
      this.setBarnState(prevStage, prevMods);
    }
  }

  setTractorAttachment(attachmentId = 'none') {
    const cleanId = attachmentId === 'cultivator' || attachmentId === 'baler' ? attachmentId : 'none';
    if (this._activeAttachmentId === cleanId && this._parkedTractorAttachGroup) return;
    this._activeAttachmentId = cleanId;
    if (!this.parkedTractorGroup) return;

    if (this._parkedTractorAttachGroup) {
      this.parkedTractorGroup.remove(this._parkedTractorAttachGroup);
      this._disposeDynamicGroup(this._parkedTractorAttachGroup);
      this._parkedTractorAttachGroup = null;
    }
    if (cleanId === 'none') return;

    const grp = cleanId === 'cultivator'
      ? buildCultivatorAttachment(this.textures)
      : buildBalerAttachment(this.textures);
    grp.position.set(0, 0, -2.35);
    grp.scale.setScalar(cleanId === 'cultivator' ? 0.78 : 0.74);
    enableShadowsRecursive(grp, true, true);
    this.outlineMgr.addOutlineToGroup(grp, 0.02);
    this.parkedTractorGroup.add(grp);
    this._parkedTractorAttachGroup = grp;
  }

  /**
   * Высота пола под игроком (для плавного захода внутрь амбара и подъёма по лестнице на 2-й этаж).
   */
  getFloorHeightAt(x, z, isVehicle = false, currentFloorY = 0) {
    if (this.barnStage < 1) return 0;
    const lx = x - HUB_STATIONS.barn.pos.x;
    const lz = z - HUB_STATIONS.barn.pos.z;

    // 2-й этаж (сеновал), лестница и балкон — только пешком на Этапе 4
    if (!isVehicle && this.barnStage >= 4) {
      // Лестница: lx in [-1.28, 0.12], lz from +0.85 (внизу, y=0.42) до -2.55 (вверху, y=3.80)
      if (lx >= -1.28 && lx <= 0.12 && lz <= 0.95 && lz >= -2.65) {
        const t = Math.max(0, Math.min(1, (0.75 - lz) / 3.2));
        return 0.42 + t * 3.38;
      }
      // Пол 2-го этажа (левая половина амбара)
      if (lx >= -5.85 && lx <= -1.15 && lz >= -4.75 && lz <= 4.65 && currentFloorY >= 2.1) {
        return 3.80;
      }
      // Передний смотровой балкон (доступен со 2-го этажа)
      if (lx >= -2.35 && lx <= 2.35 && lz > 4.65 && lz <= 6.55 && currentFloorY >= 2.1) {
        return 3.80;
      }
    }

    // Основной пол 1-го этажа амбара
    if (lx >= -6.1 && lx <= 6.1 && lz >= -5.1 && lz <= 5.1) {
      return 0.42;
    }
    // Каменный пандус у ворот (lz от 5.1 до 6.2)
    if (lx >= -2.6 && lx <= 2.6 && lz > 5.1 && lz <= 6.3) {
      const t = Math.max(0, Math.min(1, (6.3 - lz) / 1.2));
      return t * 0.42;
    }
    return 0;
  }

  resolvePlayerCollision(pos, playerRadius = 0.75) {
    if (!pos || typeof pos !== 'object') return;
    const maxR = WORLD_RADIUS - 2;
    const distSq = pos.x * pos.x + pos.z * pos.z;
    if (distSq > maxR * maxR) {
      const dist = Math.sqrt(distSq);
      pos.x = (pos.x / dist) * maxR;
      pos.z = (pos.z / dist) * maxR;
    }

    const pushOut = (ox, oz, orad) => {
      const dx = pos.x - ox;
      const dz = pos.z - oz;
      const minD = orad + playerRadius;
      const dSq = dx * dx + dz * dz;
      if (dSq < minD * minD && dSq > 0.00001) {
        const d = Math.sqrt(dSq);
        pos.x = ox + (dx / d) * minD;
        pos.z = oz + (dz / d) * minD;
      }
    };

    const pushOutObb = (ob) => {
      const cosR = Math.cos(ob.rotY || 0);
      const sinR = Math.sin(ob.rotY || 0);
      const dx = pos.x - ob.x;
      const dz = pos.z - ob.z;
      // Перевод в локальные координаты повёрнутого прямоугольника (Three.js rotation.y)
      const lx = dx * cosR - dz * sinR;
      const lz = dx * sinR + dz * cosR;
      const cx = Math.max(-ob.hx, Math.min(ob.hx, lx));
      const cz = Math.max(-ob.hz, Math.min(ob.hz, lz));
      const rx = lx - cx;
      const rz = lz - cz;
      const dSq = rx * rx + rz * rz;
      if (dSq >= playerRadius * playerRadius) return;
      let nlx = lx;
      let nlz = lz;
      if (dSq > 1e-6) {
        const d = Math.sqrt(dSq);
        nlx = cx + (rx / d) * playerRadius;
        nlz = cz + (rz / d) * playerRadius;
      } else {
        // Центр игрока внутри OBB — выталкиваем по ближайшей грани
        const penX = ob.hx - Math.abs(lx);
        const penZ = ob.hz - Math.abs(lz);
        if (penX < penZ) nlx = (lx >= 0 ? 1 : -1) * (ob.hx + playerRadius);
        else nlz = (lz >= 0 ? 1 : -1) * (ob.hz + playerRadius);
      }
      pos.x = ob.x + nlx * cosR + nlz * sinR;
      pos.z = ob.z - nlx * sinR + nlz * cosR;
    };

    for (let i = 0; i < this.obstacles.length; i++) {
      const ob = this.obstacles[i];
      if (ob.hx > 0 && ob.hz > 0) pushOutObb(ob);
      else pushOut(ob.x, ob.z, ob.r);
    }
    if (this.parkedTractorGroup?.visible) {
      pushOut(this.parkedTractorGroup.position.x, this.parkedTractorGroup.position.z, 1.55);
    }
    if (this.parkedCombineGroup?.visible) {
      pushOut(this.parkedCombineGroup.position.x, this.parkedCombineGroup.position.z, 2.35);
    }
    if (this._finaleActive && this.finaleGroup?.visible) {
      pushOut(-4.6, -15.6, 1.35);
    }

    // Коллизии стен амбара (ворота по центру шириной 4.5м полностью открыты для входа и заезда!)
    if (this.barnStage >= 2) {
      const bx = HUB_STATIONS.barn.pos.x;
      const bz = HUB_STATIONS.barn.pos.z;
      const pushBox = (cx, cz, hx, hz) => {
        const dx = pos.x - cx;
        const dz = pos.z - cz;
        const ox = (hx + playerRadius) - Math.abs(dx);
        const oz = (hz + playerRadius) - Math.abs(dz);
        if (ox > 0 && oz > 0) {
          if (ox < oz) pos.x += dx >= 0 ? ox : -ox;
          else pos.z += dz >= 0 ? oz : -oz;
        }
      };
      // Левая, правая и задняя стены
      pushBox(bx - 6.0, bz, 0.35, 5.15);
      pushBox(bx + 6.0, bz, 0.35, 5.15);
      pushBox(bx, bz - 5.0, 6.15, 0.35);
      // Передняя стена слева и справа от ворот (проём |lx| < 2.25 свободен)
      pushBox(bx - 4.15, bz + 5.0, 1.9, 0.35);
      pushBox(bx + 4.15, bz + 5.0, 1.9, 0.35);
    }

    // Мягкие внутренние коллайдеры мебели и музыкального уголка в амбаре
    const bxI = HUB_STATIONS.barn.pos.x;
    const bzI = HUB_STATIONS.barn.pos.z;
    if (this.barnStage >= 2) {
      pushOut(bxI - 4.5, bzI + 1.0, 0.90);
    }
    if (this.barnDrumKit && !this._drumKitSeated) {
      pushOut(bxI + 3.85, bzI + 2.25, 0.85);
    }
    if (this.barnAmpStack) {
      pushOut(bxI + 4.55, bzI - 0.35, 0.62);
    }
    if (this.barnTelecaster) {
      pushOut(bxI + 3.35, bzI - 0.45, 0.38);
    }
  }
}

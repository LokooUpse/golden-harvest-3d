// Вид от первого лица v1.4.0:
// - Скульптурные мультяшные косы + 3D TSL-росчерк + крен камеры при ударе
// - Наземная полупрозрачная дуга предпросмотра зоны среза (Cut Arc Preview)
// - Мотокоса, мини-трактор и комбайн с вибрацией жатки и 3D-индикатором наполнения кузова зерном

import * as THREE from 'three';
import { getVehiclePaintById, getFarmerOutfitById } from '../config/balance.js';
import { createCartoonMaterial, createSlashArcMaterial } from '../render/TSLShaders.js';
import {
  createToolTextures420,
  buildWoodenScythe420,
  buildSteelScythe420,
  buildGoldenScythe420,
  buildBrushcutter420
} from '../render/ToolModels420.js';

function createCrescentBladeGeometry(length = 0.88, width = 0.16) {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.bezierCurveTo(
    -length * 0.35, width * 0.45,
    -length * 0.78, width * 0.25,
    -length, -width * 0.85
  );
  shape.bezierCurveTo(
    -length * 0.70, -width * 0.18,
    -length * 0.34, -width * 0.14,
    0, -width * 0.52
  );
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.022,
    bevelEnabled: true,
    bevelThickness: 0.006,
    bevelSize: 0.006,
    bevelSegments: 2,
    curveSegments: 14
  });
  geo.rotateX(Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

function createSlashRibbonGeometry(radius = 1.15, width = 0.36, arcRad = Math.PI * 0.78) {
  const segs = 22;
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const a = -arcRad * 0.5 + t * arcRad;
    const cosA = Math.cos(a);
    const sinA = Math.sin(a);
    const w = width * Math.sin(t * Math.PI);
    const rIn = radius - w * 0.5;
    const rOut = radius + w * 0.5;

    positions.push(sinA * rIn, 0, -cosA * rIn);
    uvs.push(t, 0);

    positions.push(sinA * rOut, 0.04, -cosA * rOut);
    uvs.push(t, 1);
  }

  for (let i = 0; i < segs; i++) {
    const a = i * 2;
    indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  return geo;
}

export class FirstPersonRig {
  constructor(camera, scene, rendererCtx, textures, outlineMgr, textures370 = null) {
    this.camera = camera;
    this.scene = scene;
    this.rendererCtx = rendererCtx;
    this.textures = textures;
    this.outlineMgr = outlineMgr;
    this.textures370 = textures370;
    this.tools420 = createToolTextures420();

    this.root = new THREE.Group();
    this.camera.add(this.root);
    this._heldBaleVisible = false;
    this._throwCharge = 0;
    this._heldBaleGroup = this._createHeldBaleGroup();
    this.camera.add(this._heldBaleGroup);

    this.models = {};
    this.activeId = 'rusty_scythe';

    this.swingTime = 0;
    this.swingDuration = 0.44;
    this.isSwinging = false;
    this._swingHitFired = true;
    this.bobPhase = 0;
    this.steerSmoothed = 0;
    this.cameraPunch = 0;
    this.mowVibration = 0;
    this._pitchKick = 0;
    this._headlightLevel = 0;

    this._spinners = {};
    this._steeringWheels = {};
    this._grainFillMeshes = {};
    this._targetFillRatio = 0;
    this._displayFillRatio = 0;
    this._carriedBaleCount = 0;
    this.carriedBalesGroup = null;
    this._carriedBaleMeshes = [];

    this.slashBundle = createSlashArcMaterial(rendererCtx);
    this.slashMesh = new THREE.Mesh(createSlashRibbonGeometry(), this.slashBundle.material);
    this.slashMesh.position.set(0.05, -0.28, -0.45);
    this.slashMesh.rotation.set(0.14, 0, -0.18);
    this.slashMesh.visible = false;
    this.slashMesh.userData.noOutline = true;
    this.camera.add(this.slashMesh);

    const arcGeo = new THREE.RingGeometry(0.84, 1.0, 24, 1, Math.PI * 0.15, Math.PI * 0.70);
    arcGeo.rotateX(-Math.PI / 2);
    const arcMat = new THREE.MeshBasicMaterial({
      color: 0xffe46b,
      transparent: true,
      opacity: 0.38,
      depthWrite: false,
      side: THREE.DoubleSide
    });
    this.cutArcMesh = new THREE.Mesh(arcGeo, arcMat);
    this.cutArcMesh.position.y = 0.07;

    // Фары кабины техники (включаются автоматически на закате и вечером)
    this._headlightGroup = new THREE.Group();
    this._headlightGroup.visible = false;
    const beamGeo = new THREE.ConeGeometry(1.65, 9.5, 14, 1, true);
    beamGeo.rotateX(Math.PI * 0.5);
    this._headlightBeamMat = new THREE.MeshBasicMaterial({
      color: 0xffe4a0,
      transparent: true,
      opacity: 0.14,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide
    });
    for (const hx of [-0.62, 0.62]) {
      const cone = new THREE.Mesh(beamGeo, this._headlightBeamMat);
      cone.position.set(hx, -0.82, -5.85);
      cone.rotation.x = -0.10;
      cone.userData.noOutline = true;
      this._headlightGroup.add(cone);
    }
    this._headlightPoint = new THREE.PointLight(0xffdd94, 0, 16, 1.4);
    this._headlightPoint.position.set(0, -0.5, -4.4);
    this._headlightGroup.add(this._headlightPoint);
    this.camera.add(this._headlightGroup);
    this.cutArcMesh.visible = false;
    this.cutArcMesh.userData.noOutline = true;
    this.scene.add(this.cutArcMesh);

    this._buildAllTools();
    this._buildCarriedBalesGroup();
    this.equip('rusty_scythe');
  }

  _mat(opts) {
    return createCartoonMaterial(this.rendererCtx, this.textures, opts);
  }

  _wrapScythe420(modelGroup, { scale = 0.92, pos = [0.46, -0.50, -0.96], rot = [-0.56, 0.14, 0.16] } = {}) {
    const holder = new THREE.Group();
    holder.position.set(pos[0], pos[1], pos[2]);
    holder.rotation.set(rot[0], rot[1], rot[2]);
    modelGroup.scale.setScalar(scale);
    holder.add(modelGroup);
    return holder;
  }

  _buildAllTools() {
    const texPack = { tools420: this.tools420 };
    const matFn = (opts) => this._mat(opts);

    this.models.rusty_scythe = this._wrapScythe420(
      buildWoodenScythe420(matFn, texPack, { includeHand: false }),
      { scale: 0.88, pos: [0.76, -0.74, -0.96], rot: [-0.46, 0.44, 0.24] }
    );
    this.models.steel_scythe = this._wrapScythe420(
      buildSteelScythe420(matFn, texPack, { includeHand: false }),
      { scale: 0.90, pos: [0.78, -0.74, -0.98], rot: [-0.46, 0.44, 0.23] }
    );
    this.models.golden_scythe = this._wrapScythe420(
      buildGoldenScythe420(matFn, texPack, { includeHand: false }),
      { scale: 0.91, pos: [0.80, -0.75, -1.00], rot: [-0.45, 0.45, 0.23] }
    );

    const bcHolder = new THREE.Group();
    bcHolder.position.set(0.42, -0.32, -0.96);
    bcHolder.rotation.set(0.06, 0.28, -0.04);
    const bcModel = buildBrushcutter420(matFn, texPack, {});
    bcModel.scale.setScalar(0.88);
    bcHolder.add(bcModel);
    this.models.brushcutter = bcHolder;
    if (bcModel.userData?.spinner) {
      this._spinners.brushcutter = bcModel.userData.spinner;
    }

    this.models.mini_tractor = this._buildMiniTractor();
    this.models.combine_harvester = this._buildCombineHarvester();

    for (const [id, group] of Object.entries(this.models)) {
      group.visible = false;
      const isVehicle = id.includes('tractor') || id.includes('combine');
      const thick = isVehicle ? 0.020 : 0.0055;
      this.outlineMgr.addOutlineToGroup(group, thick);
      this.root.add(group);
    }
  }

  _buildScythe({ handleColor, bladeColor, edgeColor, accentColor, gloveColor, doubleBlade, bladeLen, scale }) {
    const g = new THREE.Group();
    g.position.set(0.56, -0.52, -0.78);
    g.rotation.set(0.18, -0.22, 0.24);

    const handleMat = this._mat({ map: this.textures.wood, color: handleColor });
    const bladeMat = this._mat({ color: bladeColor, rimColor: edgeColor, rimStrength: 0.42 });
    const accentMat = this._mat({ color: accentColor });
    const gloveMat = this._mat({ color: gloveColor });

    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.08, -0.45, 0.36),
      new THREE.Vector3(0.02, -0.08, 0.14),
      new THREE.Vector3(-0.04, 0.28, -0.14),
      new THREE.Vector3(-0.06, 0.56, -0.40)
    ]);
    const shaftGeo = new THREE.TubeGeometry(curve, 14, 0.029, 8, false);
    const shaft = new THREE.Mesh(shaftGeo, handleMat);
    g.add(shaft);

    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.022, 0.20, 8), accentMat);
    grip.rotation.z = Math.PI * 0.45;
    grip.position.set(-0.06, -0.05, 0.14);
    g.add(grip);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.062, 8, 7), gloveMat);
    hand.scale.set(1.15, 0.9, 1.0);
    hand.position.set(-0.10, -0.05, 0.15);
    g.add(hand);

    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.066, 0.14, 8), accentMat);
    cuff.rotation.x = Math.PI * 0.35;
    cuff.position.set(-0.06, -0.14, 0.26);
    g.add(cuff);

    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.052, 0.13, 8), accentMat);
    collar.position.set(-0.06, 0.55, -0.39);
    collar.rotation.x = -0.72;
    g.add(collar);

    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), accentMat);
    cap.position.set(-0.06, 0.59, -0.43);
    g.add(cap);

    const bladeGeo = createCrescentBladeGeometry(bladeLen, 0.16);
    const blade1 = new THREE.Mesh(bladeGeo, bladeMat);
    blade1.position.set(-0.05, 0.55, -0.40);
    blade1.rotation.set(0.28, 0.32, -0.12);
    g.add(blade1);

    if (doubleBlade) {
      const blade2 = new THREE.Mesh(bladeGeo, bladeMat);
      blade2.position.set(-0.05, 0.47, -0.33);
      blade2.rotation.set(0.32, 0.18, -0.18);
      blade2.scale.set(0.84, 1, 0.84);
      g.add(blade2);
    }

    g.scale.setScalar(scale);
    return g;
  }

  _buildBrushcutter() {
    const g = new THREE.Group();
    g.position.set(0.42, -0.38, -0.72);

    const bodyMat = this._mat({ color: 0xe64833, rimStrength: 0.28 });
    const accentMat = this._mat({ color: 0xffc837, rimStrength: 0.32 });
    const metalMat = this._mat({ color: 0xd0dce6, rimStrength: 0.32 });
    const darkMat = this._mat({ color: 0x2c3036 });
    const bladeMat = this._mat({ color: 0xffd23f, rimStrength: 0.42 });

    // Корпус электромотора + жёлтая полоса + рукоятка с курком
    const motor = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.20, 0.28), bodyMat);
    motor.position.set(0.06, -0.02, 0.26);
    g.add(motor);

    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.235, 0.05, 0.22), accentMat);
    stripe.position.set(0.06, 0.03, 0.26);
    g.add(stripe);

    const vent = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.24, 8), darkMat);
    vent.rotation.z = Math.PI / 2;
    vent.position.set(0.06, -0.02, 0.26);
    g.add(vent);

    const handleLoop = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.02, 7, 14), darkMat);
    handleLoop.position.set(-0.04, 0.04, -0.06);
    handleLoop.rotation.y = 0.25;
    g.add(handleLoop);

    // Цельная наклонная штанга от мотора к редуктору
    const shaftCurve = new THREE.LineCurve3(
      new THREE.Vector3(0.03, -0.02, 0.16),
      new THREE.Vector3(-0.24, -0.22, -0.76)
    );
    const tube = new THREE.Mesh(new THREE.TubeGeometry(shaftCurve, 6, 0.026, 8, false), metalMat);
    g.add(tube);

    // Редуктор на конце штанги
    const gearbox = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, 0.12, 8), darkMat);
    gearbox.position.set(-0.24, -0.22, -0.76);
    g.add(gearbox);

    // Объёмный защитный кожух полумесяцем с юбкой
    const guardTop = new THREE.Mesh(
      new THREE.CylinderGeometry(0.30, 0.34, 0.09, 14, 1, false, -Math.PI * 0.65, Math.PI * 1.15),
      bodyMat
    );
    guardTop.position.set(-0.24, -0.24, -0.76);
    guardTop.rotation.y = Math.PI * 0.12;
    g.add(guardTop);

    const guardRim = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.022, 6, 14, Math.PI * 1.15), darkMat);
    guardRim.rotation.x = Math.PI / 2;
    guardRim.rotation.z = -Math.PI * 0.65 + Math.PI * 0.12;
    guardRim.position.set(-0.24, -0.28, -0.76);
    g.add(guardRim);

    // Вращающийся диск-нож с 4 мультяшными зубьями
    const spinner = new THREE.Group();
    spinner.position.set(-0.24, -0.30, -0.76);
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.024, 14), darkMat);
    spinner.add(disc);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.05, 8), accentMat);
    spinner.add(hub);
    for (let i = 0; i < 4; i++) {
      const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.026, 0.058), bladeMat);
      tooth.rotation.y = (i * Math.PI) / 4;
      spinner.add(tooth);
    }
    g.add(spinner);
    this._spinners.brushcutter = spinner;
    return g;
  }

  _buildMiniTractor() {
    const g = new THREE.Group();
    g.position.set(0, -0.92, -1.15);

    const redMat = this._mat({ color: 0xd93829, rimStrength: 0.25 });
    this._tractorBodyMat = redMat;
    const darkMat = this._mat({ color: 0x2b2d34 });
    const yellowMat = this._mat({ color: 0xffc837, rimStrength: 0.3 });
    const metalMat = this._mat({ color: 0xb8c5d0 });
    const grainMat = this._mat({ map: this.textures.wheat, color: 0xf7cf47, rimColor: 0xfff6b3, rimStrength: 0.25 });

    const hood = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.56, 1.25), redMat);
    hood.position.set(0, -0.02, -0.42);
    g.add(hood);

    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.09, 1.27), yellowMat);
    stripe.position.set(0, 0.08, -0.42);
    g.add(stripe);

    const lampMat = new THREE.MeshBasicMaterial({ color: 0xfff5b8 });
    const lampL = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.06, 10), lampMat);
    lampL.rotation.x = Math.PI / 2;
    lampL.position.set(-0.34, 0.08, -1.06);
    g.add(lampL);
    const lampR = lampL.clone();
    lampR.position.x = 0.34;
    g.add(lampR);

    const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.68, 8), darkMat);
    exhaust.position.set(0.36, 0.52, -0.72);
    g.add(exhaust);

    // Боковой открытый мини-бункер слева от капота с поднимающимся 3D-зерном
    const binFrame = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.32, 0.62), darkMat);
    binFrame.position.set(-0.66, 0.04, -0.30);
    g.add(binFrame);

    const grainPile = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.34, 0.54), grainMat);
    grainPile.position.set(-0.66, 0.04, -0.30);
    grainPile.scale.y = 0.04;
    grainPile.visible = false;
    grainPile.userData.noOutline = true;
    g.add(grainPile);
    this._grainFillMeshes.mini_tractor = { mesh: grainPile, baseY: -0.08, maxRise: 0.28 };

    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.45, 8), darkMat);
    col.position.set(0, 0.14, 0.32);
    col.rotation.x = -0.45;
    g.add(col);

    const wheelGroup = new THREE.Group();
    wheelGroup.position.set(0, 0.34, 0.42);
    wheelGroup.rotation.x = -0.45;
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.032, 7, 16), darkMat);
    rim.rotation.x = Math.PI / 2;
    wheelGroup.add(rim);
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.028, 0.045), metalMat);
    wheelGroup.add(spoke);
    g.add(wheelGroup);
    this._steeringWheels.mini_tractor = wheelGroup;

    const cutter = new THREE.Group();
    cutter.position.set(0, -0.22, -1.32);
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 2.35, 10), yellowMat);
    bar.rotation.z = Math.PI / 2;
    cutter.add(bar);
    for (let i = 0; i < 4; i++) {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.34, 0.045), metalMat);
      fin.rotation.x = (i * Math.PI) / 4;
      cutter.add(fin);
    }
    g.add(cutter);
    this._spinners.mini_tractor = cutter;
    return g;
  }

  _buildCombineHarvester() {
    const g = new THREE.Group();
    g.position.set(0, -1.05, -1.15);

    const goldMat = this._mat({ color: 0xf4a81d, rimStrength: 0.25 });
    this._combineBodyMat = goldMat;
    const redMat = this._mat({ color: 0xd93829, rimStrength: 0.25 });
    const darkMat = this._mat({ color: 0x262930 });
    const glassFrameMat = this._mat({ color: 0x3b3f4a });
    const metalMat = this._mat({ color: 0xd9e3ec });
    const grainMat = this._mat({ map: this.textures.wheat, color: 0xffd23f, emissive: 0xffb703, emissiveIntensity: 0.22 });

    const dash = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.34, 0.54), darkMat);
    dash.position.set(0, -0.10, 0.16);
    g.add(dash);

    // Открытый 3D-индикатор наполнения бункера спереди справа на панели (хорошо виден из кабины!)
    const hopperBase = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, 0.32), darkMat);
    hopperBase.position.set(0.68, 0.10, -0.02);
    g.add(hopperBase);

    for (const [cx, cz] of [[-0.18, -0.13], [0.18, -0.13], [-0.18, 0.13], [0.18, 0.13]]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.36, 0.035), goldMat);
      post.position.set(0.68 + cx, 0.28, -0.02 + cz);
      g.add(post);
    }

    const hopperGrain = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.34, 0.24), grainMat);
    hopperGrain.position.set(0.68, 0.16, -0.02);
    hopperGrain.scale.y = 0.04;
    hopperGrain.visible = false;
    hopperGrain.userData.noOutline = true;
    g.add(hopperGrain);
    this._grainFillMeshes.combine_harvester = { mesh: hopperGrain, baseY: 0.14, maxRise: 0.32 };

    // Тонкие широко разнесённые стойки и приподнятая крыша для чистого панорамного обзора
    const pillarL = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.85, 0.05), glassFrameMat);
    pillarL.position.set(-1.18, 0.78, 0.06);
    pillarL.rotation.z = -0.05;
    g.add(pillarL);

    const pillarR = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.85, 0.05), glassFrameMat);
    pillarR.position.set(1.18, 0.78, 0.06);
    pillarR.rotation.z = 0.05;
    g.add(pillarR);

    const topBar = new THREE.Mesh(new THREE.BoxGeometry(2.48, 0.075, 0.12), goldMat);
    topBar.position.set(0, 1.66, 0.06);
    g.add(topBar);

    const wheelGroup = new THREE.Group();
    wheelGroup.position.set(0, 0.26, 0.34);
    wheelGroup.rotation.x = -0.35;
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.034, 7, 16), darkMat);
    rim.rotation.x = Math.PI / 2;
    wheelGroup.add(rim);
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.03, 0.05), goldMat);
    wheelGroup.add(spoke);
    g.add(wheelGroup);
    this._steeringWheels.combine_harvester = wheelGroup;

    const headerTray = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.36, 0.85), goldMat);
    headerTray.position.set(0, -0.45, -1.25);
    g.add(headerTray);

    const reel = new THREE.Group();
    reel.position.set(0, -0.15, -1.55);
    const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 3.75, 10), redMat);
    axle.rotation.z = Math.PI / 2;
    reel.add(axle);

    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const rake = new THREE.Mesh(new THREE.BoxGeometry(3.7, 0.06, 0.08), redMat);
      rake.position.set(0, Math.cos(a) * 0.38, Math.sin(a) * 0.38);
      reel.add(rake);

      const spokeBar = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.76, 0.06), metalMat);
      spokeBar.position.x = -1.45;
      spokeBar.rotation.x = a;
      reel.add(spokeBar);

      const spokeBar2 = spokeBar.clone();
      spokeBar2.position.x = 1.45;
      reel.add(spokeBar2);
    }
    g.add(reel);
    this._spinners.combine_harvester = reel;
    return g;
  }

  equip(toolId) {
    this.activeId = toolId;
    this.isSwinging = false;
    this._swingHitFired = true;
    if (this.slashMesh) this.slashMesh.visible = false;
    for (const [id, group] of Object.entries(this.models)) {
      group.visible = id === toolId;
    }
    this.swingTime = 0;

    const slashCol = toolId === 'golden_scythe' ? 0xffe066 : toolId === 'steel_scythe' ? 0xcceeff : 0xfff3d1;
    this.slashBundle.uniforms.uColor.value.setHex(slashCol);
    const slashScale = toolId === 'golden_scythe' ? 1.35 : toolId === 'steel_scythe' ? 1.15 : 0.95;
    this.slashMesh.scale.setScalar(slashScale);
  }

  _buildCarriedBalesGroup() {
    // Тяжёлые объёмные тюки золотой соломы, которые игрок РЕАЛЬНО держит двумя руками перед собой!
    const g = new THREE.Group();
    g.position.set(0.0, -0.37, -0.66);
    g.rotation.set(0.08, 0.0, 0.0);

    const strawMat = this._mat({
      map: this.textures.hayBale || this.textures.wheat,
      color: 0xffd24a,
      rimColor: 0xfff5b8,
      rimStrength: 0.28
    });
    const twineMat = this._mat({ color: 0x6b3818 });
    const sleeveMat = this._mat({ color: 0xe64833 });
    const gloveMat = this._mat({ color: 0x7c4a24 });
    const cuffMat = this._mat({ color: 0x3b72b8 });
    this._baleSleeveMat = sleeveMat;

    // Две мультяшные руки фермера, обхватывающие нижний тюк с боков и снизу
    const armGeo = new THREE.CylinderGeometry(0.062, 0.072, 0.44, 8);
    const cuffGeo = new THREE.CylinderGeometry(0.068, 0.068, 0.06, 8);
    const gloveGeo = new THREE.BoxGeometry(0.11, 0.09, 0.16);
    for (const side of [-1, 1]) {
      const armGrp = new THREE.Group();
      armGrp.position.set(side * 0.30, -0.14, 0.14);
      armGrp.rotation.set(1.18, side * -0.26, side * 0.22);
      const sleeve = new THREE.Mesh(armGeo, sleeveMat);
      armGrp.add(sleeve);
      const cuff = new THREE.Mesh(cuffGeo, cuffMat);
      cuff.position.y = -0.20;
      armGrp.add(cuff);
      const glove = new THREE.Mesh(gloveGeo, gloveMat);
      glove.position.set(side * -0.03, -0.27, 0.02);
      armGrp.add(glove);
      g.add(armGrp);
    }

    // Массивные тюки (широкие рулоны, растущие стопкой вверх перед грудью)
    const baleGeo = new THREE.CylinderGeometry(0.155, 0.155, 0.44, 11);
    baleGeo.rotateZ(Math.PI / 2);
    const bandGeo = new THREE.TorusGeometry(0.158, 0.012, 5, 12);
    bandGeo.rotateY(Math.PI / 2);

    const slots = [
      [0.0, 0.0, 0.0],
      [0.0, 0.22, -0.02],
      [-0.03, 0.44, -0.04],
      [0.03, 0.65, -0.06],
      [-0.02, 0.85, -0.08],
      [0.02, 1.05, -0.10]
    ];

    for (let i = 0; i < slots.length; i++) {
      const [x, y, z] = slots[i];
      const item = new THREE.Group();
      item.position.set(x, y, z);
      item.rotation.y = (i % 2 === 0 ? 0.07 : -0.08);
      item.rotation.z = (i % 2 === 0 ? -0.03 : 0.03);
      item.add(new THREE.Mesh(baleGeo, strawMat));
      for (const bx of [-0.11, 0.11]) {
        const b = new THREE.Mesh(bandGeo, twineMat);
        b.position.x = bx;
        item.add(b);
      }
      item.visible = false;
      g.add(item);
      this._carriedBaleMeshes.push(item);
    }

    this.outlineMgr.addOutlineToGroup(g, 0.015);
    g.visible = false;
    this.camera.add(g);
    this.carriedBalesGroup = g;
  }

  setVehiclePaint(paintId) {
    const paint = getVehiclePaintById(paintId);
    if (this._tractorBodyMat?.color) this._tractorBodyMat.color.setHex(paint.tractorHex);
    if (this._combineBodyMat?.color) this._combineBodyMat.color.setHex(paint.combineHex);
  }

  setFarmerOutfit(outfitId) {
    const outfit = getFarmerOutfitById(outfitId);
    if (this._baleSleeveMat?.color) this._baleSleeveMat.color.setHex(outfit.shirtHex);
  }

  setCarriedBales(count) {
    this._carriedBaleCount = Math.max(0, Math.min(this._carriedBaleMeshes.length, Math.floor(count || 0)));
    for (let i = 0; i < this._carriedBaleMeshes.length; i++) {
      this._carriedBaleMeshes[i].visible = i < this._carriedBaleCount;
    }
  }

  setFillRatio(ratio) {
    this._targetFillRatio = Math.max(0, Math.min(1, ratio || 0));
  }

  getEyeHeight() {
    if (this.activeId === 'combine_harvester') return 2.95;
    if (this.activeId === 'mini_tractor') return 2.25;
    return 1.72;
  }

  triggerSwing(duration = 0.44) {
    this.isSwinging = true;
    this.swingTime = 0;
    this.swingDuration = Math.max(0.22, duration);
    this._swingHitFired = false;
    this.cameraPunch = 1.0;
  }

  triggerMowVibration() {
    this.mowVibration = 1.0;
  }

  triggerCutImpact(strength = 1.0) {
    this._pitchKick = Math.min(0.038, this._pitchKick + 0.015 * Math.min(2.0, strength));
  }

  setHeadlightsLevel(level = 0) {
    this._headlightLevel = Math.max(0, Math.min(1, Number(level) || 0));
    if (this._headlightBeamMat) {
      this._headlightBeamMat.opacity = 0.14 * this._headlightLevel;
    }
    if (this._headlightPoint) {
      this._headlightPoint.intensity = 5.2 * this._headlightLevel;
    }
  }

  updateCutArcIndicator(visible, playerPos, yaw, reach, halfWidth, isFever = false) {
    this.cutArcMesh.visible = !!visible;
    if (!visible) return;
    this.cutArcMesh.position.set(playerPos.x, 0.07, playerPos.z);
    this.cutArcMesh.rotation.y = yaw;
    this.cutArcMesh.scale.set(halfWidth * 1.15, 1, reach * 0.95);
    this.cutArcMesh.material.color.setHex(isFever ? 0xffae2b : 0xffe46b);
    this.cutArcMesh.material.opacity = isFever ? 0.56 : 0.34;
  }


  _createHeldBaleGroup() {
    const g = new THREE.Group();
    const core = new THREE.Group();
    g.add(core);

    let strawWrapMat;
    let strawSpiralMat;
    let strawTuftMat;
    let twineMat;
    let twineKnotMat;
    if (this.textures370 && typeof this.textures370.createMatFactory === 'function') {
      const mat = this.textures370.createMatFactory((opts) => this._mat(opts), 'bale370');
      strawWrapMat = mat(0xffffff, 1, { rep: [2, 2] });
      strawSpiralMat = mat(0xffffff, 2);
      strawTuftMat = mat(0xfce6a4, 1, { rep: [1, 1] });
      twineMat = mat(0xffffff, 3, { rep: [5, 1] });
      twineKnotMat = mat(0xf0dfc2, 3, { rep: [2, 1] });
    } else {
      strawWrapMat = this._mat({ color: 0xe8bc52 });
      strawSpiralMat = this._mat({ color: 0xdfad44 });
      strawTuftMat = this._mat({ color: 0xf4cf6b });
      twineMat = this._mat({ color: 0x8b5a2b });
      twineKnotMat = this._mat({ color: 0xa26f3c });
    }

    const radius = 0.205;
    const halfLen = 0.22;
    const twineOffsets = [-0.125, 0.0, 0.125];

    // Скульптурный рулон сена с мягкой фаской и перетяжками от бечёвки (как в FieldModels370)
    const profile = [];
    const steps = 20;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const y = -halfLen + t * (2 * halfLen);
      const edgeDist = Math.min(t, 1 - t);
      let r = radius;
      if (edgeDist < 0.09) {
        const k = edgeDist / 0.09;
        r = radius * 0.87 + radius * 0.13 * Math.sin(k * Math.PI * 0.5);
      }
      for (const bx of twineOffsets) {
        const d = Math.abs(y - bx);
        if (d < 0.028) {
          r -= 0.0085 * Math.cos((d / 0.028) * Math.PI * 0.5);
        }
      }
      r += 0.003 * Math.cos(t * Math.PI * 4.0);
      profile.push(new THREE.Vector2(r, y));
    }
    const barrelGeo = new THREE.LatheGeometry(profile, 22);
    barrelGeo.rotateZ(Math.PI / 2);
    core.add(new THREE.Mesh(barrelGeo, strawWrapMat));

    // Спиральные торцы рулона
    const capGeo = new THREE.CircleGeometry(radius * 0.90, 22);
    const leftCap = new THREE.Mesh(capGeo, strawSpiralMat);
    leftCap.position.x = -halfLen + 0.002;
    leftCap.rotation.y = -Math.PI / 2;
    core.add(leftCap);

    const rightCap = new THREE.Mesh(capGeo, strawSpiralMat);
    rightCap.position.x = halfLen - 0.002;
    rightCap.rotation.y = Math.PI / 2;
    core.add(rightCap);

    // Пышные кромки по краям торцов
    const rimGeo = new THREE.TorusGeometry(radius * 0.885, 0.014, 7, 20);
    rimGeo.rotateY(Math.PI / 2);
    for (const sx of [-1, 1]) {
      const rim = new THREE.Mesh(rimGeo, strawWrapMat);
      rim.position.x = sx * (halfLen - 0.01);
      core.add(rim);
    }

    // 3 пеньковые бечёвки с центральным узлом и хвостиками (смотрят к игроку)
    const ropeGeo = new THREE.TorusGeometry(radius - 0.002, 0.0095, 7, 22);
    ropeGeo.rotateY(Math.PI / 2);
    for (const bx of twineOffsets) {
      const rope = new THREE.Mesh(ropeGeo, twineMat);
      rope.position.x = bx;
      core.add(rope);
    }

    const knotAngle = 0.72;
    const ky = Math.sin(knotAngle) * (radius + 0.005);
    const kz = Math.cos(knotAngle) * (radius + 0.005);
    const knot = new THREE.Mesh(new THREE.DodecahedronGeometry(0.016, 1), twineKnotMat);
    knot.scale.set(1.2, 0.9, 0.95);
    knot.position.set(0, ky, kz);
    core.add(knot);

    const tail1 = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.005, ky - 0.004, kz + 0.003),
      new THREE.Vector3(-0.022, ky - 0.028, kz + 0.018),
      new THREE.Vector3(-0.036, ky - 0.052, kz + 0.012),
    ]);
    const tail2 = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.005, ky - 0.004, kz + 0.003),
      new THREE.Vector3(0.024, ky - 0.024, kz + 0.020),
      new THREE.Vector3(0.038, ky - 0.048, kz + 0.014),
    ]);
    core.add(new THREE.Mesh(new THREE.TubeGeometry(tail1, 6, 0.0045, 5, false), twineKnotMat));
    core.add(new THREE.Mesh(new THREE.TubeGeometry(tail2, 6, 0.0042, 5, false), twineKnotMat));

    // Выбивающиеся золотистые пучки соломы для живого силуэта (без толстой обводки)
    const tuftSpecs = [
      [-0.17, 0.145, 0.095, -0.5, 0.7, 0.5],
      [0.16, 0.155, 0.085, 0.5, 0.75, 0.4],
      [-0.08, 0.185, -0.06, -0.2, 0.9, -0.35],
      [0.11, 0.18, -0.05, 0.25, 0.9, -0.3],
      [-0.215, 0.04, 0.08, -0.9, 0.3, 0.3],
      [0.215, 0.05, 0.06, 0.9, 0.35, 0.25],
    ];
    const bladeGeo = new THREE.ConeGeometry(0.0085, 0.068, 4);
    bladeGeo.translate(0, 0.034, 0);
    const upVec = new THREE.Vector3(0, 1, 0);
    for (const [px, py, pz, nx, ny, nz] of tuftSpecs) {
      const tuft = new THREE.Group();
      tuft.position.set(px, py, pz);
      tuft.quaternion.setFromUnitVectors(upVec, new THREE.Vector3(nx, ny, nz).normalize());
      for (let k = 0; k < 3; k++) {
        const ang = (k / 3) * Math.PI * 2 + 0.35;
        const blade = new THREE.Mesh(bladeGeo, strawTuftMat);
        blade.rotation.set(0.32, ang, 0.18);
        blade.scale.setScalar(0.85 + k * 0.12);
        blade.userData.noOutline = true;
        tuft.add(blade);
      }
      g.add(tuft);
    }

    if (this.outlineMgr) {
      this.outlineMgr.addOutlineToGroup(core, 0.009);
    }

    g.position.set(0, -0.35, -0.74);
    g.rotation.set(0.14, 0.08, 0);
    g.visible = false;
    return g;
  }

  setHeldBale({ visible = false, isHeavy = false } = {}) {
    this._heldBaleVisible = Boolean(visible);
    if (this._heldBaleGroup) {
      this._heldBaleGroup.visible = this._heldBaleVisible;
      this._heldBaleGroup.scale.setScalar(isHeavy ? 1.12 : 0.94);
    }
    if (this.root) {
      this.root.visible = !this._heldBaleVisible;
    }
    if (!this._heldBaleVisible) this._throwCharge = 0;
  }

  setThrowCharge(chargeNorm = 0) {
    this._throwCharge = Math.max(0, Math.min(1, Number(chargeNorm) || 0));
  }

  update(dt, { isMoving = false, speedRatio = 0, isActionHeld = false, steerInput = 0 } = {}) {
    const activeGroup = this.models[this.activeId];
    if (!activeGroup) return { fovKick: 0, rollKick: 0 };

    this.cameraPunch = Math.max(0, this.cameraPunch - dt * 6.5);
    this.mowVibration = Math.max(0, this.mowVibration - dt * 5.0);
    this._pitchKick += (0 - this._pitchKick) * Math.min(1, dt * 13.0);
    this._displayFillRatio += (this._targetFillRatio - this._displayFillRatio) * Math.min(1, dt * 8);

    const fillRec = this._grainFillMeshes[this.activeId];
    if (fillRec) {
      const f = this._displayFillRatio;
      fillRec.mesh.visible = f > 0.01;
      fillRec.mesh.scale.y = Math.max(0.05, f);
      fillRec.mesh.position.y = fillRec.baseY + f * fillRec.maxRise * 0.5;
    }

    const isVehicle = this.activeId === 'mini_tractor' || this.activeId === 'combine_harvester';
    const isBrush = this.activeId === 'brushcutter';

    if (this.carriedBalesGroup) {
      this.carriedBalesGroup.visible = !isVehicle && this._carriedBaleCount > 0;
    }
    if (this._headlightGroup) {
      this._headlightGroup.visible = isVehicle && this._headlightLevel > 0.05;
    }

    if (isVehicle) {
      this.slashMesh.visible = false;
      this.bobPhase += dt * (isMoving ? 15 : 6);
      const rumble = (isMoving ? 0.015 : 0.004) + this.mowVibration * 0.014;
      this.root.position.set(
        Math.sin(this.bobPhase * 0.7) * rumble * 0.6,
        Math.sin(this.bobPhase) * rumble,
        0
      );
      this.root.rotation.set(0, 0, 0);

      this.steerSmoothed += (steerInput - this.steerSmoothed) * Math.min(1, dt * 10);
      const wheel = this._steeringWheels[this.activeId];
      if (wheel) wheel.rotation.y = -this.steerSmoothed * 0.75;

      const spinner = this._spinners[this.activeId];
      if (spinner) {
        const spinRate = (isMoving || isActionHeld) ? 8.6 : 1.4;
        spinner.rotation.x -= spinRate * dt;
      }
      return { fovKick: speedRatio * 3.2, rollKick: 0, pitchKick: 0 };
    }

    this.bobPhase += dt * (isMoving ? (7.8 + speedRatio * 3.2) : 1.7);
    const bobAmp = isMoving ? 0.026 : 0.006;
    const bobX = Math.cos(this.bobPhase * 0.5) * bobAmp;
    const bobY = Math.abs(Math.sin(this.bobPhase * 0.5)) * bobAmp;

    if (this.carriedBalesGroup && this.carriedBalesGroup.visible) {
      const heaviness = 1 + Math.min(0.6, this._carriedBaleCount * 0.1);
      this.carriedBalesGroup.position.set(
        -bobX * 1.15 * heaviness,
        -0.37 - bobY * 1.25 * heaviness,
        -0.66
      );
      this.carriedBalesGroup.rotation.z = bobX * 0.9;
    }

    if (isBrush) {
      this.slashMesh.visible = false;
      const spinner = this._spinners.brushcutter;
      if (spinner) spinner.rotation.y += (isActionHeld ? 28.0 : 2.5) * dt;
      const vib = isActionHeld ? Math.sin(this.bobPhase * 14) * 0.014 : 0;
      const sweep = isActionHeld ? Math.sin(this.bobPhase * 2.6) * 0.22 : 0;
      this.root.position.set(bobX + vib, -bobY + vib * 0.5, isActionHeld ? -0.07 : 0);
      this.root.rotation.set(0, sweep, 0);
      return { fovKick: isActionHeld ? 1.2 : 0, rollKick: 0, pitchKick: -this._pitchKick * 0.45 };
    }

    let posX = 0;
    let posY = 0;
    let posZ = 0;
    let rotX = 0;
    let rotY = 0;
    let rotZ = 0;
    let rollKick = 0;

    let swingHitFrame = false;
    if (this.isSwinging) {
      this.swingTime += dt;
      const t = Math.min(1, this.swingTime / this.swingDuration);
      if (!this._swingHitFired && t >= 0.28) {
        this._swingHitFired = true;
        swingHitFrame = true;
      }
      if (t >= 1) {
        this.isSwinging = false;
        this.slashMesh.visible = false;
      } else if (t < 0.15) {
        const k = t / 0.15;
        const ease = k * k;
        posX = 0.14 * ease;
        posY = 0.06 * ease;
        posZ = 0.08 * ease;
        rotY = -0.35 * ease;
        rotZ = -0.22 * ease;
        rollKick = -0.018 * ease;
        this.slashMesh.visible = false;
      } else if (t < 0.54) {
        const k = (t - 0.15) / 0.39;
        const ease = 1 - Math.pow(1 - k, 3);
        posX = 0.14 - 0.88 * ease;
        posY = 0.06 - 0.14 * Math.sin(k * Math.PI);
        posZ = 0.08 - 0.30 * Math.sin(k * Math.PI);
        rotX = -0.22 * Math.sin(k * Math.PI);
        rotY = -0.35 + 1.85 * ease;
        rotZ = -0.22 + 0.62 * ease;
        rollKick = 0.032 * Math.sin(k * Math.PI);

        this.slashMesh.visible = true;
        this.slashBundle.uniforms.uProgress.value = 0.15 + k * 0.95;
        const op = Math.sin(k * Math.PI) * 0.92;
        this.slashBundle.uniforms.uOpacity.value = op;
        if (this.slashBundle.isLegacy) this.slashBundle.material.opacity = op;
      } else {
        const k = (t - 0.54) / 0.46;
        const ease = 1 - Math.pow(1 - k, 2);
        posX = -0.74 * (1 - ease);
        rotY = 1.50 * (1 - ease);
        rotZ = 0.40 * (1 - ease);
        this.slashMesh.visible = false;
      }
    } else {
      this.slashMesh.visible = false;
    }

    this.root.position.set(bobX + posX, -bobY + posY, posZ);
    this.root.rotation.set(rotX, rotY, rotZ);

    if (this._heldBaleVisible && this._heldBaleGroup) {
      const ch = this._throwCharge || 0;
      const shake = ch > 0.65 ? (Math.sin(performance.now() * 0.045) * 0.008 * (ch - 0.65)) : 0;
      this._heldBaleGroup.position.set(
        bobX * 0.6 + shake,
        -0.34 - bobY * 0.55 - ch * 0.06,
        -0.72 + ch * 0.16
      );
      this._heldBaleGroup.rotation.set(0.14 - ch * 0.32, 0.08 + shake * 2, 0);
    }
    return {
      fovKick: this.cameraPunch * 1.4,
      rollKick,
      pitchKick: -this._pitchKick,
      swingHitFrame
    };
  }
}

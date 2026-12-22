import * as THREE from 'three';
import { buildCorkRifle450 } from './CorkRifleModels450.js';

/**
 * Детализированная 3D-модель ярмарочного павильона-тира «МЕТКИЙ КОЛОС» (v4.5.0).
 * - Резной деревянный павильон с дощатыми стенами, подиумом, полосатой маркизой с фестонами,
 *   гирляндой из 13 переливающихся лампочек, вывеской «ТИР · МЕТКИЙ КОЛОС» и стойкой 3D-призов.
 * - Расписной театральный задник (закатное пшеничное поле и мельница), 3 яруса резных волн
 *   с вращающимися шестерёнками и 12 анимированных 3D-мишеней на шарнирах:
 *   уточки, золотой петушок, вороны, ярмарочные яблочки, тыквы, крот в каске и штрафной кот.
 */

function makeRng(seed = 45011) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function makeCanvasTex(width, height, drawFn, repeatX = 1, repeatY = 1) {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  drawFn(ctx, width, height);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

export function createShootingGalleryTextures450() {
  const rng = makeRng(45011);

  // 1. Тёплые ярмарочные доски (512x512)
  const woodPlanks = makeCanvasTex(512, 512, (ctx, W, H) => {
    ctx.fillStyle = '#8b562b';
    ctx.fillRect(0, 0, W, H);
    const plankH = 64;
    for (let row = 0; row < H / plankH; row++) {
      const y = row * plankH;
      const tone = (rng() - 0.5) * 18;
      ctx.fillStyle = `rgb(${Math.round(142 + tone)}, ${Math.round(88 + tone * 0.7)}, ${Math.round(44 + tone * 0.45)})`;
      ctx.fillRect(0, y + 2, W, plankH - 4);
      // Волокна
      for (let i = 0; i < 18; i++) {
        ctx.strokeStyle = rng() > 0.5 ? 'rgba(65,36,16,0.22)' : 'rgba(205,150,90,0.16)';
        ctx.lineWidth = 1 + rng() * 1.5;
        ctx.beginPath();
        const gy = y + 6 + rng() * (plankH - 12);
        ctx.moveTo(0, gy);
        ctx.bezierCurveTo(W * 0.33, gy + (rng() - 0.5) * 6, W * 0.66, gy + (rng() - 0.5) * 6, W, gy);
        ctx.stroke();
      }
      // Швы и гвозди
      ctx.fillStyle = '#3a200e';
      ctx.fillRect(0, y, W, 3);
      for (const nx of [28, W - 28]) {
        ctx.beginPath();
        ctx.arc(nx, y + plankH * 0.32, 3.2, 0, Math.PI * 2);
        ctx.arc(nx, y + plankH * 0.68, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }, 1, 1);

  // 2. Полосатая красно-кремовая ткань маркизы (512x512)
  const awningStripes = makeCanvasTex(512, 512, (ctx, W, H) => {
    const stripes = 8;
    const sw = W / stripes;
    for (let i = 0; i < stripes; i++) {
      const isRed = i % 2 === 0;
      const g = ctx.createLinearGradient(i * sw, 0, (i + 1) * sw, 0);
      if (isRed) {
        g.addColorStop(0, '#b52424');
        g.addColorStop(0.5, '#d9382e');
        g.addColorStop(1, '#a91e1e');
      } else {
        g.addColorStop(0, '#ead8b1');
        g.addColorStop(0.5, '#fbf1d6');
        g.addColorStop(1, '#e3cea0');
      }
      ctx.fillStyle = g;
      ctx.fillRect(i * sw, 0, sw, H);
    }
    // Лёгкая фактура брезента
    for (let y = 0; y < H; y += 6) {
      ctx.fillStyle = 'rgba(40,20,10,0.045)';
      ctx.fillRect(0, y, W, 2);
    }
    // Золотая кайма внизу
    ctx.fillStyle = '#e6b235';
    ctx.fillRect(0, H - 22, W, 14);
    ctx.fillStyle = '#4a2510';
    ctx.fillRect(0, H - 24, W, 3);
    ctx.fillRect(0, H - 8, W, 3);
  }, 2, 1);

  // 3. Вывеска «ТИР · МЕТКИЙ КОЛОС» (1024x256)
  const signTex = makeCanvasTex(1024, 256, (ctx, W, H) => {
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#6e1919');
    bg.addColorStop(0.5, '#8f221e');
    bg.addColorStop(1, '#581313');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Золотая двойная рамка
    ctx.strokeStyle = '#f6c844';
    ctx.lineWidth = 12;
    ctx.strokeRect(14, 14, W - 28, H - 28);
    ctx.strokeStyle = '#fde994';
    ctx.lineWidth = 3;
    ctx.strokeRect(28, 28, W - 56, H - 56);

    // Боковые звёзды
    const drawStar = (cx, cy, r) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.fillStyle = '#f8cb46';
      ctx.strokeStyle = '#2b160b';
      ctx.lineWidth = 4;
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const rad = i % 2 === 0 ? r : r * 0.45;
        const a = (i * Math.PI) / 5 - Math.PI / 2;
        if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
        else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    };
    drawStar(92, H * 0.5, 34);
    drawStar(W - 92, H * 0.5, 34);

    // Текст
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '900 76px Georgia, serif';
    ctx.lineWidth = 10;
    ctx.strokeStyle = '#241108';
    ctx.strokeText('МЕТКИЙ КОЛОС', W * 0.5, H * 0.43);
    const tg = ctx.createLinearGradient(0, H * 0.18, 0, H * 0.65);
    tg.addColorStop(0, '#fff4b8');
    tg.addColorStop(0.5, '#f6be34');
    tg.addColorStop(1, '#d48617');
    ctx.fillStyle = tg;
    ctx.fillText('МЕТКИЙ КОЛОС', W * 0.5, H * 0.43);

    ctx.font = '800 30px sans-serif';
    ctx.fillStyle = '#fce8b6';
    ctx.fillText('ЯРМАРОЧНЫЙ ТИР · ПРИЗЫ И РЕКОРДЫ', W * 0.5, H * 0.77);
  }, 1, 1);

  // 4. Расписной театральный задник сцены тира (1024x512)
  const backdropTex = makeCanvasTex(1024, 512, (ctx, W, H) => {
    const sky = ctx.createLinearGradient(0, 0, 0, H * 0.72);
    sky.addColorStop(0, '#2e4a78');
    sky.addColorStop(0.45, '#d97848');
    sky.addColorStop(0.85, '#f5ba5b');
    sky.addColorStop(1, '#fae08c');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);

    // Закатные пушистые облака
    const drawCloud = (cx, cy, s) => {
      ctx.fillStyle = 'rgba(255, 224, 172, 0.72)';
      for (const [ox, oy, r] of [[-38, 8, 24], [-14, -4, 30], [18, -2, 28], [42, 10, 20]]) {
        ctx.beginPath();
        ctx.arc(cx + ox * s, cy + oy * s, r * s, 0, Math.PI * 2);
        ctx.fill();
      }
    };
    drawCloud(W * 0.20, H * 0.22, 1.15);
    drawCloud(W * 0.76, H * 0.18, 0.95);
    drawCloud(W * 0.48, H * 0.14, 0.75);

    // Солнце с мягким ореолом
    const sun = ctx.createRadialGradient(W * 0.52, H * 0.48, 12, W * 0.52, H * 0.48, 145);
    sun.addColorStop(0, '#fffce0');
    sun.addColorStop(0.38, 'rgba(255,214,102,0.82)');
    sun.addColorStop(1, 'rgba(255,180,70,0)');
    ctx.fillStyle = sun;
    ctx.fillRect(0, 0, W, H);

    // Дальние золотистые холмы
    ctx.fillStyle = '#c4892e';
    ctx.beginPath();
    ctx.moveTo(0, H * 0.64);
    ctx.quadraticCurveTo(W * 0.25, H * 0.46, W * 0.55, H * 0.62);
    ctx.quadraticCurveTo(W * 0.82, H * 0.48, W, H * 0.66);
    ctx.lineTo(W, H);
    ctx.lineTo(0, H);
    ctx.closePath();
    ctx.fill();

    // Силуэт амбара слева на холме
    ctx.fillStyle = '#6c2c1d';
    ctx.beginPath();
    ctx.moveTo(W * 0.11, H * 0.60);
    ctx.lineTo(W * 0.11, H * 0.47);
    ctx.lineTo(W * 0.14, H * 0.41);
    ctx.lineTo(W * 0.19, H * 0.39);
    ctx.lineTo(W * 0.24, H * 0.41);
    ctx.lineTo(W * 0.27, H * 0.47);
    ctx.lineTo(W * 0.27, H * 0.60);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f8d878';
    ctx.fillRect(W * 0.175, H * 0.46, W * 0.03, H * 0.045);

    // Силуэт мельницы справа с решётчатыми лопастями
    ctx.fillStyle = '#532c19';
    ctx.beginPath();
    ctx.moveTo(W * 0.76, H * 0.66);
    ctx.lineTo(W * 0.795, H * 0.40);
    ctx.lineTo(W * 0.845, H * 0.40);
    ctx.lineTo(W * 0.88, H * 0.66);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.arc(W * 0.82, H * 0.40, W * 0.028, Math.PI, 0);
    ctx.fill();
    ctx.strokeStyle = '#3d1e0f';
    ctx.lineWidth = 7;
    const mx = W * 0.82, my = H * 0.43;
    for (let a = 0; a < 4; a++) {
      const ang = a * Math.PI * 0.5 + 0.42;
      ctx.beginPath();
      ctx.moveTo(mx, my);
      ctx.lineTo(mx + Math.cos(ang) * 86, my + Math.sin(ang) * 86);
      ctx.stroke();
      // Решётка лопасти
      ctx.lineWidth = 3;
      const px = -Math.sin(ang) * 14, py = Math.cos(ang) * 14;
      ctx.beginPath();
      ctx.moveTo(mx + Math.cos(ang) * 24 + px, my + Math.sin(ang) * 24 + py);
      ctx.lineTo(mx + Math.cos(ang) * 82 + px, my + Math.sin(ang) * 82 + py);
      ctx.stroke();
      ctx.lineWidth = 7;
    }

    // Ближний зелёно-золотой луг
    ctx.fillStyle = '#7e9938';
    ctx.beginPath();
    ctx.moveTo(0, H * 0.75);
    ctx.quadraticCurveTo(W * 0.35, H * 0.63, W * 0.7, H * 0.76);
    ctx.quadraticCurveTo(W * 0.88, H * 0.71, W, H * 0.78);
    ctx.lineTo(W, H);
    ctx.lineTo(0, H);
    ctx.closePath();
    ctx.fill();

    // Стога сена
    for (const [hx, hy, hr] of [[W * 0.34, H * 0.73, 28], [W * 0.64, H * 0.76, 24]]) {
      ctx.fillStyle = '#e5a93c';
      ctx.beginPath();
      ctx.arc(hx, hy, hr, Math.PI, 0);
      ctx.lineTo(hx + hr, hy + 14);
      ctx.lineTo(hx - hr, hy + 14);
      ctx.closePath();
      ctx.fill();
    }

    // Деревянный деревенский заборчик и бортик снизу
    ctx.fillStyle = '#5c3318';
    ctx.fillRect(0, H * 0.82, W, 6);
    ctx.fillRect(0, H * 0.85, W, 6);
    for (let x = 24; x < W; x += 64) {
      ctx.fillRect(x, H * 0.79, 10, H * 0.12);
    }
    ctx.fillStyle = '#4a2b16';
    ctx.fillRect(0, H * 0.88, W, H * 0.12);
  }, 1, 1);

  // 5. Яблочко-мишень (256x256)
  const bullseyeTex = makeCanvasTex(256, 256, (ctx, W, H) => {
    const cx = W * 0.5, cy = H * 0.5;
    const rings = [
      [122, '#241710'],
      [114, '#f8eed6'],
      [88, '#d93025'],
      [62, '#f8eed6'],
      [38, '#d93025'],
      [18, '#f6c22e']
    ];
    for (const [r, col] of rings) {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }, 1, 1);

  // 6. Штрафная табличка-нагрудник котика «СТОП!» (256x128)
  const catSignTex = makeCanvasTex(256, 128, (ctx, W, H) => {
    ctx.fillStyle = '#b91c1c';
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = '#fef3c7';
    ctx.lineWidth = 10;
    ctx.strokeRect(10, 10, W - 20, H - 20);
    ctx.fillStyle = '#fffbeb';
    ctx.font = '900 54px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('СТОП!', W * 0.5, H * 0.54);
  }, 1, 1);

  return {
    woodPlanks,
    awningStripes,
    signTex,
    backdropTex,
    bullseyeTex,
    catSignTex
  };
}

function addMesh(parent, geo, mat, pos = [0, 0, 0], rot = [0, 0, 0], scale = [1, 1, 1]) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(pos[0], pos[1], pos[2]);
  m.rotation.set(rot[0], rot[1], rot[2]);
  m.scale.set(scale[0], scale[1], scale[2]);
  parent.add(m);
  return m;
}

function addTargetHinge(g, matFn) {
  const hingeMat = matFn({ color: 0x3b4048, roughness: 0.45, metalness: 0.55 });
  const brassMat = matFn({ color: 0xd9a133, roughness: 0.35, metalness: 0.55 });
  addMesh(g, new THREE.CylinderGeometry(0.022, 0.026, 0.032, 10), hingeMat, [0, 0.016, 0]);
  addMesh(g, new THREE.CylinderGeometry(0.014, 0.014, 0.13, 8), hingeMat, [0, 0.075, 0]);
  addMesh(g, new THREE.TorusGeometry(0.018, 0.004, 6, 10), brassMat, [0, 0.04, 0], [Math.PI * 0.5, 0, 0]);
}

function buildDuckTarget(matFn) {
  const g = new THREE.Group();
  const goldMat = matFn({ color: 0xf9c72f, roughness: 0.32, metalness: 0.22 });
  const wingMat = matFn({ color: 0xdf9c16, roughness: 0.4 });
  const lightWing = matFn({ color: 0xffe066, roughness: 0.35 });
  const beakMat = matFn({ color: 0xe65c19, roughness: 0.38 });
  const eyeMat = matFn({ color: 0x161210, roughness: 0.22 });
  const whiteMat = matFn({ color: 0xffffff, roughness: 0.2 });
  const redMat = matFn({ color: 0xd92e24, roughness: 0.38 });
  const brassMat = matFn({ color: 0xd9a133, roughness: 0.3, metalness: 0.55 });

  addTargetHinge(g, matFn);
  // Тело уточки
  addMesh(g, new THREE.SphereGeometry(0.115, 14, 10), goldMat, [0, 0.185, 0], [0, 0, 0], [1.30, 0.86, 0.72]);
  // Мини-мишень на боку в латунном ободке
  addMesh(g, new THREE.TorusGeometry(0.054, 0.006, 6, 16), brassMat, [0.00, 0.185, 0.084]);
  addMesh(g, new THREE.CylinderGeometry(0.052, 0.052, 0.012, 14), whiteMat, [0.00, 0.185, 0.082], [Math.PI * 0.5, 0, 0]);
  addMesh(g, new THREE.CylinderGeometry(0.034, 0.034, 0.015, 14), redMat, [0.00, 0.185, 0.084], [Math.PI * 0.5, 0, 0]);
  addMesh(g, new THREE.CylinderGeometry(0.015, 0.015, 0.018, 12), goldMat, [0.00, 0.185, 0.086], [Math.PI * 0.5, 0, 0]);
  // Задорный хвостик из 3 перьев
  addMesh(g, new THREE.ConeGeometry(0.050, 0.12, 8), goldMat, [-0.145, 0.225, 0], [0, 0, 0.72]);
  addMesh(g, new THREE.ConeGeometry(0.036, 0.095, 8), wingMat, [-0.158, 0.258, 0], [0, 0, 0.98]);
  addMesh(g, new THREE.ConeGeometry(0.026, 0.075, 8), lightWing, [-0.142, 0.268, 0.018], [0, 0, 0.85]);
  // Двухслойное крылышко
  addMesh(g, new THREE.SphereGeometry(0.068, 10, 8), wingMat, [-0.035, 0.218, 0.062], [0, 0, -0.22], [1.28, 0.52, 0.28]);
  addMesh(g, new THREE.SphereGeometry(0.048, 8, 6), lightWing, [-0.025, 0.228, 0.074], [0, 0, -0.18], [1.15, 0.42, 0.22]);
  // Шея с красным ярмарочным бантиком
  addMesh(g, new THREE.CylinderGeometry(0.036, 0.046, 0.095, 10), goldMat, [0.098, 0.255, 0], [0, 0, -0.15]);
  addMesh(g, new THREE.TorusGeometry(0.042, 0.009, 6, 14), redMat, [0.098, 0.242, 0], [Math.PI * 0.5, 0.15, 0]);
  addMesh(g, new THREE.ConeGeometry(0.016, 0.032, 4), redMat, [0.132, 0.242, 0.018], [0, 0, -Math.PI * 0.5]);
  addMesh(g, new THREE.ConeGeometry(0.016, 0.032, 4), redMat, [0.132, 0.242, -0.018], [0, 0, -Math.PI * 0.5]);
  // Голова и хохолок
  addMesh(g, new THREE.SphereGeometry(0.074, 12, 10), goldMat, [0.118, 0.318, 0]);
  addMesh(g, new THREE.ConeGeometry(0.018, 0.048, 6), wingMat, [0.105, 0.394, 0], [0, 0, 0.35]);
  addMesh(g, new THREE.ConeGeometry(0.014, 0.038, 6), lightWing, [0.122, 0.392, 0], [0, 0, 0.12]);
  // Приоткрытый крякающий утиный клювик (верхняя и нижняя половинки)
  addMesh(g, new THREE.SphereGeometry(0.042, 10, 8), beakMat, [0.195, 0.314, 0], [0, 0, 0.08], [1.35, 0.42, 0.72]);
  addMesh(g, new THREE.SphereGeometry(0.034, 8, 6), beakMat, [0.188, 0.292, 0], [0, 0, -0.22], [1.18, 0.32, 0.62]);
  // Глазки с белыми бликами
  for (const sz of [-1, 1]) {
    addMesh(g, new THREE.SphereGeometry(0.018, 8, 6), whiteMat, [0.136, 0.335, sz * 0.056]);
    addMesh(g, new THREE.SphereGeometry(0.011, 8, 6), eyeMat, [0.143, 0.335, sz * 0.067]);
    addMesh(g, new THREE.SphereGeometry(0.005, 6, 6), whiteMat, [0.147, 0.340, sz * 0.072]);
  }
  return g;
}

function buildGoldenRoosterTarget(matFn) {
  const g = new THREE.Group();
  const goldMat = matFn({ color: 0xffd740, roughness: 0.22, metalness: 0.48, emissive: 0x553300, emissiveIntensity: 0.30 });
  const deepGold = matFn({ color: 0xe69f00, roughness: 0.28, metalness: 0.42 });
  const brightGold = matFn({ color: 0xfff08a, roughness: 0.2, metalness: 0.5 });
  const combMat = matFn({ color: 0xe52521, roughness: 0.35 });
  const beakMat = matFn({ color: 0xf59e0b, roughness: 0.38 });
  const eyeMat = matFn({ color: 0x161210, roughness: 0.2 });
  const whiteMat = matFn({ color: 0xffffff, roughness: 0.2 });

  addTargetHinge(g, matFn);
  addMesh(g, new THREE.SphereGeometry(0.118, 14, 10), goldMat, [0, 0.195, 0], [0, 0, 0], [1.24, 0.94, 0.68]);
  // Золотой воротничок-жабо и звёздочка на боку
  addMesh(g, new THREE.TorusGeometry(0.054, 0.016, 8, 14), brightGold, [0.088, 0.255, 0], [Math.PI * 0.5, 0.2, 0]);
  addMesh(g, new THREE.OctahedronGeometry(0.036, 0), brightGold, [0.02, 0.195, 0.082], [0, 0, Math.PI * 0.25], [1, 1, 0.35]);
  // Крылышко с двойным рельефом
  addMesh(g, new THREE.SphereGeometry(0.074, 10, 8), deepGold, [-0.018, 0.205, 0.066], [0, 0, -0.18], [1.28, 0.65, 0.30]);
  // Пышный королевский веерный хвост из 5 перьев
  for (let i = 0; i < 5; i++) {
    const fm = i % 2 === 0 ? goldMat : (i === 1 ? brightGold : deepGold);
    addMesh(g, new THREE.BoxGeometry(0.16, 0.034, 0.022), fm, [-0.145, 0.23 + i * 0.032, 0], [0, 0, 0.38 + i * 0.24]);
  }
  // Голова, пышный гребешок-корона и двойные красные серёжки
  addMesh(g, new THREE.CylinderGeometry(0.038, 0.052, 0.10, 10), goldMat, [0.095, 0.265, 0], [0, 0, -0.12]);
  addMesh(g, new THREE.SphereGeometry(0.074, 12, 10), goldMat, [0.115, 0.332, 0]);
  for (let i = 0; i < 4; i++) {
    addMesh(g, new THREE.SphereGeometry(0.025, 8, 8), combMat, [0.070 + i * 0.024, 0.405 + (i === 1 || i === 2 ? 0.020 : 0), 0]);
  }
  addMesh(g, new THREE.SphereGeometry(0.020, 8, 8), combMat, [0.155, 0.285, 0.020], [0, 0, 0], [0.8, 1.35, 0.8]);
  addMesh(g, new THREE.SphereGeometry(0.018, 8, 8), combMat, [0.145, 0.282, -0.020], [0, 0, 0], [0.8, 1.3, 0.8]);
  addMesh(g, new THREE.ConeGeometry(0.030, 0.092, 8), beakMat, [0.195, 0.326, 0], [0, 0, -Math.PI * 0.5]);
  for (const sz of [-1, 1]) {
    addMesh(g, new THREE.SphereGeometry(0.018, 8, 6), whiteMat, [0.132, 0.348, sz * 0.056]);
    addMesh(g, new THREE.SphereGeometry(0.011, 8, 6), eyeMat, [0.138, 0.348, sz * 0.067]);
  }
  return g;
}

function buildCrowTarget(matFn) {
  const g = new THREE.Group();
  const bodyMat = matFn({ color: 0x353e59, roughness: 0.50 });
  const chestMat = matFn({ color: 0x6b7899, roughness: 0.55 });
  const wingMat = matFn({ color: 0x4a557a, roughness: 0.46 });
  const beakMat = matFn({ color: 0xf59e0b, roughness: 0.35 });
  const strawMat = matFn({ color: 0xe6b84c, roughness: 0.72 });
  const bandMat = matFn({ color: 0xdc2626, roughness: 0.45 });
  const eyeWhite = matFn({ color: 0xffffff, roughness: 0.25 });
  const eyePupil = matFn({ color: 0x111111, roughness: 0.2 });

  addTargetHinge(g, matFn);
  addMesh(g, new THREE.SphereGeometry(0.11, 12, 10), bodyMat, [0, 0.205, 0], [0, 0, 0], [0.95, 1.15, 0.72]);
  addMesh(g, new THREE.SphereGeometry(0.078, 10, 8), chestMat, [0, 0.195, 0.048], [0, 0, 0], [0.85, 1.05, 0.45]);
  // Многослойные расправленные крылья с 3 перьями
  for (const sx of [-1, 1]) {
    addMesh(g, new THREE.BoxGeometry(0.145, 0.076, 0.026), wingMat, [sx * 0.135, 0.245, -0.005], [0, 0, -sx * 0.32]);
    for (let f = 0; f < 3; f++) {
      addMesh(g, new THREE.BoxGeometry(0.078, 0.024, 0.020), bodyMat, [sx * (0.20 + f * 0.012), 0.285 - f * 0.028, -0.005], [0, 0, -sx * (0.15 + f * 0.18)]);
    }
  }
  // Голова + деревенская соломенная шляпка набекрень с красной лентой!
  addMesh(g, new THREE.SphereGeometry(0.078, 12, 10), bodyMat, [0, 0.345, 0.01]);
  const hat = new THREE.Group();
  hat.position.set(0.012, 0.415, 0.01);
  hat.rotation.set(-0.08, 0, -0.18);
  addMesh(hat, new THREE.CylinderGeometry(0.108, 0.112, 0.014, 14), strawMat, [0, 0, 0]);
  addMesh(hat, new THREE.CylinderGeometry(0.056, 0.068, 0.062, 12), strawMat, [0, 0.036, 0]);
  addMesh(hat, new THREE.CylinderGeometry(0.067, 0.069, 0.018, 12), bandMat, [0, 0.018, 0]);
  g.add(hat);
  // Выразительный клюв из 2 половинок и большие озорные глаза
  addMesh(g, new THREE.ConeGeometry(0.034, 0.115, 8), beakMat, [0, 0.335, 0.105], [Math.PI * 0.50, 0, 0]);
  addMesh(g, new THREE.ConeGeometry(0.024, 0.078, 6), beakMat, [0, 0.312, 0.090], [Math.PI * 0.62, 0, 0]);
  for (const sx of [-1, 1]) {
    addMesh(g, new THREE.SphereGeometry(0.025, 8, 6), eyeWhite, [sx * 0.035, 0.365, 0.062]);
    addMesh(g, new THREE.SphereGeometry(0.012, 8, 6), eyePupil, [sx * 0.035, 0.365, 0.082]);
    addMesh(g, new THREE.BoxGeometry(0.040, 0.010, 0.012), bodyMat, [sx * 0.035, 0.392, 0.072], [0, 0, -sx * 0.25]);
  }
  return g;
}

function buildBullseyeTarget(matFn, bullseyeTex) {
  const g = new THREE.Group();
  addTargetHinge(g, matFn);
  const discMat = matFn({ map: bullseyeTex || null, color: 0xffffff, roughness: 0.45 });
  const rimMat = matFn({ color: 0x4b2c17, roughness: 0.72 });
  const brassMat = matFn({ color: 0xd9a133, roughness: 0.32, metalness: 0.55 });
  const goldMat = matFn({ color: 0xfacc15, roughness: 0.28, metalness: 0.45 });

  // Деревянный диск-яблочко с латунным ободком, 4 заклёпками и золотой звёздочкой наверху
  addMesh(g, new THREE.CylinderGeometry(0.178, 0.178, 0.038, 22), rimMat, [0, 0.27, 0], [Math.PI * 0.5, 0, 0]);
  addMesh(g, new THREE.TorusGeometry(0.176, 0.013, 8, 24), brassMat, [0, 0.27, 0.015]);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    addMesh(g, new THREE.SphereGeometry(0.014, 8, 6), goldMat, [Math.cos(a) * 0.176, 0.27 + Math.sin(a) * 0.176, 0.025]);
  }
  addMesh(g, new THREE.OctahedronGeometry(0.036, 0), goldMat, [0, 0.475, 0.01], [0, 0, Math.PI * 0.25], [1, 1, 0.35]);
  addMesh(g, new THREE.CircleGeometry(0.164, 22), discMat, [0, 0.27, 0.022]);
  addMesh(g, new THREE.CircleGeometry(0.164, 22), discMat, [0, 0.27, -0.022], [0, Math.PI, 0]);
  return g;
}

function buildPumpkinTarget(matFn) {
  const g = new THREE.Group();
  const pumpMat = matFn({ color: 0xf4781c, roughness: 0.48 });
  const pumpShade = matFn({ color: 0xd4550d, roughness: 0.55 });
  const stemMat = matFn({ color: 0x3b7a22, roughness: 0.62 });
  const leafMat = matFn({ color: 0x529e2c, roughness: 0.6 });
  const faceMat = matFn({ color: 0x241006, roughness: 0.75 });
  const glowMat = matFn({ color: 0xffe066, emissive: 0xd97706, emissiveIntensity: 0.55, roughness: 0.3 });

  addTargetHinge(g, matFn);
  // 6 выраженных ребристых долек тыквы
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    addMesh(g, new THREE.SphereGeometry(0.106, 10, 10), i % 2 === 0 ? pumpMat : pumpShade, [Math.cos(a) * 0.054, 0.22, Math.sin(a) * 0.044], [0, 0, 0], [0.86, 1.06, 0.84]);
  }
  // Изогнутый зелёный черенок + закрученный усик-лоза + два листика
  addMesh(g, new THREE.CylinderGeometry(0.016, 0.032, 0.078, 8), stemMat, [0.008, 0.338, 0], [0, 0, -0.22]);
  addMesh(g, new THREE.CylinderGeometry(0.010, 0.016, 0.048, 6), stemMat, [0.030, 0.378, 0], [0, 0, -0.68]);
  addMesh(g, new THREE.TorusGeometry(0.022, 0.006, 6, 12, Math.PI * 1.45), leafMat, [0.055, 0.345, 0.02], [0.2, 0.3, 0.4]);
  addMesh(g, new THREE.SphereGeometry(0.044, 8, 6), leafMat, [-0.052, 0.332, 0.028], [0.2, 0.3, 0.45], [1.45, 0.28, 0.85]);
  addMesh(g, new THREE.SphereGeometry(0.032, 8, 6), stemMat, [0.045, 0.325, -0.025], [-0.2, -0.3, -0.45], [1.3, 0.26, 0.8]);
  // Яркая мультяшная рожица (глазки + треугольный носик + зубастая улыбка)
  for (const sx of [-1, 1]) {
    addMesh(g, new THREE.ConeGeometry(0.028, 0.038, 3), faceMat, [sx * 0.054, 0.248, 0.126], [0, 0, 0]);
    addMesh(g, new THREE.SphereGeometry(0.012, 6, 6), glowMat, [sx * 0.054, 0.242, 0.138]);
  }
  addMesh(g, new THREE.ConeGeometry(0.016, 0.022, 3), faceMat, [0, 0.215, 0.134]);
  addMesh(g, new THREE.BoxGeometry(0.094, 0.024, 0.016), faceMat, [0, 0.180, 0.128]);
  addMesh(g, new THREE.BoxGeometry(0.016, 0.015, 0.018), glowMat, [-0.024, 0.181, 0.135]);
  addMesh(g, new THREE.BoxGeometry(0.016, 0.015, 0.018), glowMat, [0.024, 0.181, 0.135]);
  return g;
}

function buildMoleTarget(matFn) {
  const g = new THREE.Group();
  const furMat = matFn({ color: 0x6b503e, roughness: 0.78 });
  const bellyMat = matFn({ color: 0x9c7b62, roughness: 0.8 });
  const snoutMat = matFn({ color: 0xefb99c, roughness: 0.62 });
  const noseMat = matFn({ color: 0xe11d48, roughness: 0.32 });
  const helmetMat = matFn({ color: 0xfacc15, roughness: 0.28 });
  const bandanaMat = matFn({ color: 0xdc2626, roughness: 0.48 });
  const brassMat = matFn({ color: 0xd9a133, roughness: 0.3, metalness: 0.58 });
  const lampRim = matFn({ color: 0x3b4048, roughness: 0.4, metalness: 0.5 });
  const lampGlow = matFn({ color: 0xfff7b8, emissive: 0xffd24c, emissiveIntensity: 0.95, roughness: 0.2 });
  const whiteMat = matFn({ color: 0xffffff, roughness: 0.25 });
  const eyeMat = matFn({ color: 0x111111 });

  addTargetHinge(g, matFn);
  // Тело + светлый животик + красная бандана на шее
  addMesh(g, new THREE.CylinderGeometry(0.102, 0.118, 0.22, 12), furMat, [0, 0.20, 0]);
  addMesh(g, new THREE.SphereGeometry(0.075, 10, 8), bellyMat, [0, 0.18, 0.068], [0, 0, 0], [0.95, 1.15, 0.45]);
  addMesh(g, new THREE.TorusGeometry(0.096, 0.018, 8, 16), bandanaMat, [0, 0.232, 0.008], [Math.PI * 0.5, 0, 0]);
  addMesh(g, new THREE.ConeGeometry(0.048, 0.072, 4), bandanaMat, [0, 0.195, 0.098], [0, Math.PI * 0.25, Math.PI]);
  addMesh(g, new THREE.SphereGeometry(0.102, 12, 10), furMat, [0, 0.30, 0]);
  // Лапки с золотой монеткой в правой лапке!
  for (const sx of [-1, 1]) {
    addMesh(g, new THREE.SphereGeometry(0.036, 8, 6), snoutMat, [sx * 0.108, 0.175, 0.068], [0, 0, 0], [1.1, 0.75, 0.95]);
  }
  addMesh(g, new THREE.CylinderGeometry(0.032, 0.032, 0.012, 12), helmetMat, [0.125, 0.205, 0.088], [Math.PI * 0.5, 0.2, 0]);
  // Шахтёрская жёлтая каска с гребнем и светящимся фонариком
  addMesh(g, new THREE.SphereGeometry(0.116, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), helmetMat, [0, 0.315, 0]);
  addMesh(g, new THREE.CylinderGeometry(0.130, 0.130, 0.020, 16), helmetMat, [0, 0.32, 0.015]);
  addMesh(g, new THREE.BoxGeometry(0.028, 0.036, 0.18), helmetMat, [0, 0.415, 0]);
  addMesh(g, new THREE.CylinderGeometry(0.034, 0.034, 0.032, 12), lampRim, [0, 0.375, 0.108], [Math.PI * 0.5, 0, 0]);
  addMesh(g, new THREE.CircleGeometry(0.026, 12), lampGlow, [0, 0.375, 0.126]);
  // Мордочка, розовый носик, два зуба и круглые медные очки-консервы!
  addMesh(g, new THREE.SphereGeometry(0.054, 10, 8), snoutMat, [0, 0.26, 0.088], [0, 0, 0], [1.15, 0.82, 0.72]);
  addMesh(g, new THREE.SphereGeometry(0.023, 8, 6), noseMat, [0, 0.278, 0.124]);
  addMesh(g, new THREE.BoxGeometry(0.018, 0.022, 0.012), whiteMat, [-0.012, 0.232, 0.118]);
  addMesh(g, new THREE.BoxGeometry(0.018, 0.022, 0.012), whiteMat, [0.012, 0.232, 0.118]);
  for (const sx of [-1, 1]) {
    addMesh(g, new THREE.TorusGeometry(0.024, 0.0055, 8, 14), brassMat, [sx * 0.044, 0.295, 0.095]);
    addMesh(g, new THREE.SphereGeometry(0.018, 8, 6), whiteMat, [sx * 0.044, 0.295, 0.086]);
    addMesh(g, new THREE.SphereGeometry(0.011, 8, 6), eyeMat, [sx * 0.044, 0.295, 0.100]);
  }
  addMesh(g, new THREE.BoxGeometry(0.040, 0.006, 0.008), brassMat, [0, 0.296, 0.098]);
  return g;
}

function buildCatPenaltyTarget(matFn, catSignTex) {
  const g = new THREE.Group();
  const gingerMat = matFn({ color: 0xf59223, roughness: 0.60 });
  const stripeMat = matFn({ color: 0xc8610e, roughness: 0.62 });
  const creamMat = matFn({ color: 0xfef3d6, roughness: 0.65 });
  const pinkMat = matFn({ color: 0xf472b6, roughness: 0.42 });
  const redCollar = matFn({ color: 0xdc2626, roughness: 0.38 });
  const goldBell = matFn({ color: 0xfacc15, roughness: 0.26, metalness: 0.52 });
  const greenEye = matFn({ color: 0x22c55e, roughness: 0.22 });
  const darkMat = matFn({ color: 0x1a120d, roughness: 0.28 });
  const whiteMat = matFn({ color: 0xffffff, roughness: 0.2 });

  addTargetHinge(g, matFn);
  // Объёмный полосатый рыжий 3D-котик с красным ошейником и табличкой «СТОП!»
  addMesh(g, new THREE.SphereGeometry(0.105, 12, 10), gingerMat, [0, 0.185, 0], [0, 0, 0], [1.05, 1.12, 0.85]);
  addMesh(g, new THREE.SphereGeometry(0.074, 10, 8), creamMat, [0, 0.185, 0.062], [0, 0, 0], [0.95, 1.05, 0.48]);
  // Загнутый полосатый хвостик справа
  addMesh(g, new THREE.CylinderGeometry(0.018, 0.022, 0.14, 8), gingerMat, [0.115, 0.21, -0.02], [0, 0, -0.52]);
  addMesh(g, new THREE.TorusGeometry(0.020, 0.005, 6, 10), stripeMat, [0.122, 0.22, -0.02], [Math.PI * 0.5, 0.52, 0]);
  addMesh(g, new THREE.SphereGeometry(0.022, 8, 6), creamMat, [0.148, 0.27, -0.02]);
  // Красный ошейник и золотой бубенчик
  addMesh(g, new THREE.TorusGeometry(0.076, 0.016, 8, 16), redCollar, [0, 0.255, 0.005], [Math.PI * 0.5, 0, 0]);
  addMesh(g, new THREE.SphereGeometry(0.022, 10, 8), goldBell, [0, 0.242, 0.086]);
  // Милая круглая голова с 3 тигровыми полосками на лбу
  addMesh(g, new THREE.SphereGeometry(0.096, 14, 10), gingerMat, [0, 0.335, 0.005], [0, 0, 0], [1.08, 0.96, 0.94]);
  for (const dx of [-0.022, 0, 0.022]) {
    addMesh(g, new THREE.BoxGeometry(0.010, 0.036, 0.014), stripeMat, [dx, 0.395, 0.074], [-0.35, 0, dx * 2.5]);
  }
  for (const sx of [-1, 1]) {
    addMesh(g, new THREE.ConeGeometry(0.042, 0.090, 4), gingerMat, [sx * 0.068, 0.425, 0.005], [0, Math.PI * 0.25, -sx * 0.28]);
    addMesh(g, new THREE.ConeGeometry(0.024, 0.056, 4), pinkMat, [sx * 0.066, 0.422, 0.026], [0, Math.PI * 0.25, -sx * 0.28]);
    // Большие зелёные глаза с бликами
    addMesh(g, new THREE.SphereGeometry(0.025, 10, 8), greenEye, [sx * 0.042, 0.348, 0.078]);
    addMesh(g, new THREE.SphereGeometry(0.013, 8, 6), darkMat, [sx * 0.042, 0.348, 0.096]);
    addMesh(g, new THREE.SphereGeometry(0.006, 6, 6), whiteMat, [sx * 0.048, 0.356, 0.104]);
    // Щёчки и усики
    addMesh(g, new THREE.SphereGeometry(0.026, 8, 6), creamMat, [sx * 0.024, 0.312, 0.083]);
    addMesh(g, new THREE.BoxGeometry(0.056, 0.006, 0.006), darkMat, [sx * 0.086, 0.316, 0.078], [0, 0, sx * 0.12]);
    addMesh(g, new THREE.BoxGeometry(0.054, 0.006, 0.006), darkMat, [sx * 0.085, 0.302, 0.078], [0, 0, -sx * 0.12]);
    // Лапки, держащие табличку
    addMesh(g, new THREE.SphereGeometry(0.027, 8, 6), creamMat, [sx * 0.084, 0.165, 0.089]);
  }
  addMesh(g, new THREE.SphereGeometry(0.015, 8, 6), pinkMat, [0, 0.324, 0.099]);
  const badgeMat = matFn({ map: catSignTex || null, color: 0xffffff, roughness: 0.45 });
  addMesh(g, new THREE.BoxGeometry(0.168, 0.096, 0.020), redCollar, [0, 0.155, 0.092]);
  addMesh(g, new THREE.PlaneGeometry(0.152, 0.082), badgeMat, [0, 0.155, 0.104]);
  return g;
}

function buildPlushBearPrize(matFn) {
  const g = new THREE.Group();
  const fur = matFn({ color: 0xb0723c, roughness: 0.82 });
  const belly = matFn({ color: 0xefd0a6, roughness: 0.78 });
  const pink = matFn({ color: 0xf093a6, roughness: 0.65 });
  const bow = matFn({ color: 0xdc2626, roughness: 0.42 });
  const dark = matFn({ color: 0x1a120d, roughness: 0.25 });
  const white = matFn({ color: 0xffffff, roughness: 0.2 });

  addMesh(g, new THREE.SphereGeometry(0.115, 12, 10), fur, [0, 0.125, 0], [0, 0, 0], [1, 1.14, 0.92]);
  addMesh(g, new THREE.SphereGeometry(0.074, 10, 8), belly, [0, 0.125, 0.062], [0, 0, 0], [0.95, 1.05, 0.5]);
  addMesh(g, new THREE.SphereGeometry(0.086, 12, 10), fur, [0, 0.278, 0]);
  // Светлая мордочка и носик
  addMesh(g, new THREE.SphereGeometry(0.040, 10, 8), belly, [0, 0.260, 0.068], [0, 0, 0], [1.1, 0.85, 0.75]);
  addMesh(g, new THREE.SphereGeometry(0.017, 8, 6), dark, [0, 0.268, 0.096]);
  for (const sx of [-1, 1]) {
    addMesh(g, new THREE.SphereGeometry(0.034, 8, 8), fur, [sx * 0.065, 0.342, 0]);
    addMesh(g, new THREE.SphereGeometry(0.020, 8, 8), pink, [sx * 0.065, 0.342, 0.022]);
    addMesh(g, new THREE.SphereGeometry(0.044, 8, 8), fur, [sx * 0.108, 0.155, 0.032]);
    addMesh(g, new THREE.SphereGeometry(0.048, 8, 8), fur, [sx * 0.068, 0.048, 0.062]);
    addMesh(g, new THREE.SphereGeometry(0.028, 8, 6), belly, [sx * 0.068, 0.048, 0.098], [0, 0, 0], [1, 1, 0.4]);
    addMesh(g, new THREE.SphereGeometry(0.013, 8, 6), dark, [sx * 0.030, 0.292, 0.075]);
    addMesh(g, new THREE.SphereGeometry(0.005, 6, 6), white, [sx * 0.033, 0.296, 0.086]);
    // Крылышки красного бантика-бабочки
    addMesh(g, new THREE.ConeGeometry(0.026, 0.048, 4), bow, [sx * 0.032, 0.205, 0.078], [0, 0, sx * Math.PI * 0.5]);
  }
  addMesh(g, new THREE.SphereGeometry(0.016, 8, 6), bow, [0, 0.205, 0.082]);
  return g;
}

export function buildShootingGallery450(matFn, textures = {}) {
  const tex = textures.gallery450 || textures || {};
  const root = new THREE.Group();
  root.name = 'shooting_gallery_450';

  const W = 4.6;
  const D = 2.5;
  const H = 2.85;

  const woodMat = matFn({ map: tex.woodPlanks || null, color: 0xffffff, roughness: 0.78 });
  const darkWoodMat = matFn({ color: 0x4b2a14, roughness: 0.82 });
  const trimWoodMat = matFn({ color: 0x733f1d, roughness: 0.72 });
  const counterTopMat = matFn({ color: 0xb8763a, roughness: 0.55 });
  const redPaintMat = matFn({ color: 0xb82924, roughness: 0.55 });
  const creamMat = matFn({ color: 0xf7ecd0, roughness: 0.6 });
  const goldMat = matFn({ color: 0xeeb82f, roughness: 0.35, metalness: 0.35 });
  const brassMat = matFn({ color: 0xd9a133, roughness: 0.32, metalness: 0.55 });
  const metalMat = matFn({ color: 0x3b4048, roughness: 0.45, metalness: 0.45 });
  const waveMat = matFn({ color: 0x2b7cb3, roughness: 0.55 });
  const waveRimMat = matFn({ color: 0x8ad4f5, roughness: 0.45 });
  const awningMat = matFn({ map: tex.awningStripes || null, color: 0xffffff, roughness: 0.72 });

  // 1. Подиум и каменные опоры
  addMesh(root, new THREE.BoxGeometry(W + 0.36, 0.16, D + 0.44), darkWoodMat, [0, 0.08, 0.08]);
  addMesh(root, new THREE.BoxGeometry(W + 0.18, 0.06, D + 0.24), woodMat, [0, 0.19, 0.04]);

  // 2. Задняя и боковые стены (сегментированные для ровных досок без UV-перекоса) + фахверковая обвязка
  addMesh(root, new THREE.BoxGeometry(W, H, 0.14, 4, 4, 1), woodMat, [0, 0.20 + H * 0.5, -D * 0.5 + 0.07]);
  for (const sx of [-1, 1]) {
    const wx = sx * (W * 0.5 - 0.07);
    addMesh(root, new THREE.BoxGeometry(0.14, H, D, 1, 4, 4), woodMat, [wx, 0.20 + H * 0.5, 0]);
    // Задний угловой брус и горизонтальная обвязка боковых стен
    addMesh(root, new THREE.BoxGeometry(0.18, H + 0.08, 0.18), darkWoodMat, [sx * (W * 0.5 - 0.08), 0.20 + H * 0.5, -D * 0.5 + 0.09]);
    addMesh(root, new THREE.BoxGeometry(0.18, 0.12, D + 0.04), darkWoodMat, [wx, 0.26, 0]);
    addMesh(root, new THREE.BoxGeometry(0.18, 0.12, D + 0.04), darkWoodMat, [wx, 0.20 + H - 0.04, 0]);
    // Боковая декоративная филёнка в тон переднего фасада
    const panelX = sx * (W * 0.5 + 0.02);
    addMesh(root, new THREE.BoxGeometry(0.04, 1.38, 1.56), darkWoodMat, [panelX, 0.20 + H * 0.52, -0.05]);
    addMesh(root, new THREE.BoxGeometry(0.05, 1.24, 1.42), creamMat, [panelX + sx * 0.008, 0.20 + H * 0.52, -0.05]);
    addMesh(root, new THREE.BoxGeometry(0.05, 1.10, 1.28), redPaintMat, [panelX + sx * 0.016, 0.20 + H * 0.52, -0.05]);
    addMesh(root, new THREE.OctahedronGeometry(0.16, 0), goldMat, [panelX + sx * 0.045, 0.20 + H * 0.52, -0.05], [0, Math.PI * 0.5, Math.PI * 0.25], [1, 1, 0.35]);
    // 4 латунных заклёпки по углам боковой филёнки
    for (const dy of [-0.46, 0.46]) {
      for (const dz of [-0.54, 0.54]) {
        addMesh(root, new THREE.SphereGeometry(0.028, 8, 6), brassMat, [panelX + sx * 0.042, 0.20 + H * 0.52 + dy, -0.05 + dz]);
      }
    }
  }

  const backdropMat = matFn({ map: tex.backdropTex || null, color: 0xffffff, roughness: 0.8 });
  addMesh(root, new THREE.PlaneGeometry(W - 0.32, H - 0.42, 4, 2), backdropMat, [0, 0.20 + H * 0.52, -D * 0.5 + 0.16]);

  // 3. Передние резные столбы (4 шт) + верхние декоративные укосины-консоли
  const postXs = [-W * 0.5 + 0.14, -W * 0.5 + 0.92, W * 0.5 - 0.92, W * 0.5 - 0.14];
  for (const px of postXs) {
    addMesh(root, new THREE.BoxGeometry(0.16, H + 0.05, 0.16), darkWoodMat, [px, 0.20 + H * 0.5, D * 0.5 - 0.10]);
    addMesh(root, new THREE.BoxGeometry(0.22, 0.12, 0.22), goldMat, [px, 0.26, D * 0.5 - 0.10]);
    addMesh(root, new THREE.BoxGeometry(0.22, 0.12, 0.22), goldMat, [px, 0.20 + H - 0.04, D * 0.5 - 0.10]);
    // Декоративное кольцо посередине столба
    addMesh(root, new THREE.BoxGeometry(0.20, 0.07, 0.20), brassMat, [px, 0.20 + H * 0.62, D * 0.5 - 0.10]);
  }
  // Резные угловые консоли под карнизом сцены тира
  for (const sx of [-1, 1]) {
    const innerX = sx * (W * 0.5 - 0.92);
    addMesh(root, new THREE.BoxGeometry(0.32, 0.08, 0.10), darkWoodMat, [innerX - sx * 0.16, 0.20 + H - 0.22, D * 0.5 - 0.10], [0, 0, sx * 0.65]);
    addMesh(root, new THREE.BoxGeometry(0.09, 0.38, 0.10), darkWoodMat, [sx * (W * 0.5 - 0.14), 0.20 + H - 0.14, D * 0.5 + 0.18], [0.68, 0, 0]);
  }

  // 4. Прилавок (передняя стенка + филёнки с заклёпками + широкая столешница + подушка-упор для ружья)
  const counterH = 0.86;
  addMesh(root, new THREE.BoxGeometry(W - 0.12, counterH, 0.16), redPaintMat, [0, 0.20 + counterH * 0.5, D * 0.5 - 0.10]);
  for (const fx of [-1.45, 0, 1.45]) {
    addMesh(root, new THREE.BoxGeometry(1.16, 0.56, 0.05), creamMat, [fx, 0.20 + counterH * 0.5, D * 0.5 - 0.01]);
    addMesh(root, new THREE.BoxGeometry(1.04, 0.44, 0.05), redPaintMat, [fx, 0.20 + counterH * 0.5, D * 0.5 + 0.01]);
    addMesh(root, new THREE.OctahedronGeometry(0.095, 0), goldMat, [fx, 0.20 + counterH * 0.5, D * 0.5 + 0.05], [0, 0, Math.PI * 0.25], [1, 1, 0.35]);
    for (const dx of [-0.44, 0.44]) {
      for (const dy of [-0.15, 0.15]) {
        addMesh(root, new THREE.SphereGeometry(0.022, 8, 6), brassMat, [fx + dx, 0.20 + counterH * 0.5 + dy, D * 0.5 + 0.042]);
      }
    }
  }
  // Столешница прилавка
  const counterY = 0.20 + counterH;
  addMesh(root, new THREE.BoxGeometry(W + 0.16, 0.10, 0.62), counterTopMat, [0, counterY + 0.04, D * 0.5 + 0.02]);
  addMesh(root, new THREE.BoxGeometry(W + 0.20, 0.04, 0.66), darkWoodMat, [0, counterY - 0.01, D * 0.5 + 0.02]);
  // Мягкий красный валик-подставка для стрельбы по центру прилавка + лежащее на нём пробочное ружьё (скрывается в игре)
  addMesh(root, new THREE.CylinderGeometry(0.055, 0.055, 0.72, 12), redPaintMat, [0, counterY + 0.11, D * 0.5 + 0.14], [0, 0, Math.PI * 0.5]);
  for (const sx of [-0.36, 0.36]) {
    addMesh(root, new THREE.CylinderGeometry(0.062, 0.062, 0.035, 12), goldMat, [sx, counterY + 0.11, D * 0.5 + 0.14], [0, 0, Math.PI * 0.5]);
  }
  const counterRifle = buildCorkRifle450(matFn);
  counterRifle.position.set(0.05, counterY + 0.20, D * 0.5 + 0.10);
  counterRifle.rotation.set(0.06, -Math.PI * 0.44, 0.12);
  counterRifle.scale.setScalar(0.92);
  root.add(counterRifle);

  // Аксессуары на прилавке: интерактивный латунный колокольчик + ведёрко с пробками
  const bellGroup = new THREE.Group();
  bellGroup.position.set(1.58, counterY + 0.10, D * 0.5 + 0.10);
  addMesh(bellGroup, new THREE.CylinderGeometry(0.085, 0.095, 0.02, 14), darkWoodMat, [0, 0, 0]);
  addMesh(bellGroup, new THREE.SphereGeometry(0.075, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), brassMat, [0, 0.01, 0]);
  addMesh(bellGroup, new THREE.CylinderGeometry(0.016, 0.016, 0.03, 8), brassMat, [0, 0.095, 0]);
  root.add(bellGroup);

  // Ведёрко с пробками справа
  addMesh(root, new THREE.CylinderGeometry(0.11, 0.085, 0.18, 12), metalMat, [1.92, counterY + 0.18, D * 0.5 + 0.06]);
  const corkMat = matFn({ color: 0xc9965b, roughness: 0.85 });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    addMesh(root, new THREE.CylinderGeometry(0.024, 0.020, 0.055, 8), corkMat, [1.92 + Math.cos(a) * 0.042, counterY + 0.28, D * 0.5 + 0.06 + Math.sin(a) * 0.042], [0.25, a, 0.2]);
  }

  // 5. Стойка с 3D-призами слева внутри витрины
  const prizeShelfY = counterY + 0.10;
  addMesh(root, new THREE.BoxGeometry(0.72, 0.06, 0.58), trimWoodMat, [-W * 0.5 + 0.52, prizeShelfY + 0.58, 0.55]);
  const bear = buildPlushBearPrize(matFn);
  bear.position.set(-W * 0.5 + 0.52, prizeShelfY + 0.61, 0.55);
  bear.rotation.y = 0.28;
  root.add(bear);
  // Золотой кубок-приз с двумя изящными ручками на прилавке слева
  const cupX = -1.72, cupZ = D * 0.5 + 0.04;
  addMesh(root, new THREE.CylinderGeometry(0.075, 0.095, 0.055, 12), darkWoodMat, [cupX, counterY + 0.118, cupZ]);
  addMesh(root, new THREE.BoxGeometry(0.08, 0.028, 0.012), goldMat, [cupX, counterY + 0.118, cupZ + 0.082]);
  addMesh(root, new THREE.CylinderGeometry(0.024, 0.038, 0.10, 10), goldMat, [cupX, counterY + 0.185, cupZ]);
  addMesh(root, new THREE.CylinderGeometry(0.090, 0.046, 0.145, 14), goldMat, [cupX, counterY + 0.285, cupZ]);
  addMesh(root, new THREE.TorusGeometry(0.090, 0.012, 8, 16), brassMat, [cupX, counterY + 0.355, cupZ], [Math.PI * 0.5, 0, 0]);
  for (const sx of [-1, 1]) {
    addMesh(root, new THREE.TorusGeometry(0.048, 0.010, 8, 14, Math.PI), goldMat, [cupX + sx * 0.082, counterY + 0.29, cupZ], [0, 0, sx < 0 ? Math.PI * 0.5 : -Math.PI * 0.5]);
  }

  // 6. Полосатая крыша-маркиза с точным совпадением боковых лобовых досок и 12 плавными фестонами
  const roofBaseY = 0.20 + H;
  const roofTilt = 0.12;
  // Группа ската крыши — крыша и боковые подзоры наклонены строго синхронно
  const roofGroup = new THREE.Group();
  roofGroup.position.set(0, roofBaseY + 0.26, 0.16);
  roofGroup.rotation.x = roofTilt;
  addMesh(roofGroup, new THREE.BoxGeometry(W + 0.58, 0.14, D + 0.88, 8, 1, 4), awningMat, [0, 0, 0]);
  // Деревянные боковые лобовые доски + золотая окантовка, плотно закрывающие край маркизы
  for (const sx of [-1, 1]) {
    addMesh(roofGroup, new THREE.BoxGeometry(0.09, 0.24, D + 0.92), darkWoodMat, [sx * (W * 0.5 + 0.28), -0.04, 0]);
    addMesh(roofGroup, new THREE.BoxGeometry(0.11, 0.045, D + 0.94), goldMat, [sx * (W * 0.5 + 0.28), 0.075, 0]);
  }
  // Задняя карнизная доска
  addMesh(roofGroup, new THREE.BoxGeometry(W + 0.62, 0.22, 0.09), darkWoodMat, [0, -0.04, -(D + 0.88) * 0.5 + 0.02]);
  root.add(roofGroup);

  // Деревянный карнизный пояс под крышей (закрывает любые просветы между стенами и кровлей)
  addMesh(root, new THREE.BoxGeometry(W + 0.18, 0.34, D + 0.16), darkWoodMat, [0, roofBaseY + 0.10, 0.0]);

  // Передний карниз + 12 полукруглых фестонов, смотрящих строго ВНИЗ (-Y), + золотые угловые навершия
  const festoonCount = 12;
  const festoonW = (W + 0.50) / festoonCount;
  for (let i = 0; i < festoonCount; i++) {
    const fx = -(W + 0.50) * 0.5 + festoonW * (i + 0.5);
    const fMat = i % 2 === 0 ? redPaintMat : creamMat;
    addMesh(root, new THREE.BoxGeometry(festoonW * 1.0, 0.15, 0.07), fMat, [fx, roofBaseY + 0.04, D * 0.5 + 0.56]);
    addMesh(
      root,
      new THREE.CylinderGeometry(festoonW * 0.495, festoonW * 0.495, 0.07, 14, 1, false, -Math.PI * 0.5, Math.PI),
      fMat,
      [fx, roofBaseY - 0.03, D * 0.5 + 0.56],
      [Math.PI * 0.5, 0, Math.PI]
    );
  }
  addMesh(root, new THREE.BoxGeometry(W + 0.62, 0.055, 0.10), goldMat, [0, roofBaseY + 0.13, D * 0.5 + 0.57]);

  // 7. Фигурная ярмарочная вывеска «МЕТКИЙ КОЛОС» с короной, 3D-звездой и навершиями
  const signY = roofBaseY + 0.78;
  const signZ = D * 0.5 + 0.18;
  addMesh(root, new THREE.BoxGeometry(3.52, 0.90, 0.15), darkWoodMat, [0, signY, signZ]);
  // Полная золотая рама по периметру (верх, низ, левый и правый края)
  addMesh(root, new THREE.BoxGeometry(3.62, 0.09, 0.19), goldMat, [0, signY + 0.45, signZ]);
  addMesh(root, new THREE.BoxGeometry(3.62, 0.09, 0.19), goldMat, [0, signY - 0.45, signZ]);
  for (const sx of [-1, 1]) {
    addMesh(root, new THREE.BoxGeometry(0.09, 0.96, 0.19), goldMat, [sx * 1.78, signY, signZ]);
    // Золотые шары-навершия на углах вывески
    addMesh(root, new THREE.SphereGeometry(0.085, 12, 10), brassMat, [sx * 1.78, signY + 0.56, signZ]);
    addMesh(root, new THREE.CylinderGeometry(0.035, 0.05, 0.08, 8), darkWoodMat, [sx * 1.78, signY + 0.49, signZ]);
  }
  // Фигурная полукруглая корона по центру над вывеской + объёмная 3D-звезда
  addMesh(
    root,
    new THREE.CylinderGeometry(0.46, 0.46, 0.14, 16, 1, false, -Math.PI * 0.5, Math.PI),
    redPaintMat,
    [0, signY + 0.45, signZ],
    [Math.PI * 0.5, 0, 0]
  );
  addMesh(
    root,
    new THREE.TorusGeometry(0.46, 0.045, 8, 18, Math.PI),
    goldMat,
    [0, signY + 0.45, signZ + 0.02],
    [0, 0, 0]
  );
  // Объёмная звезда в центре короны (два пересечённых октаэдра)
  addMesh(root, new THREE.OctahedronGeometry(0.18, 0), goldMat, [0, signY + 0.66, signZ + 0.09], [0, 0, 0], [1, 1, 0.35]);
  addMesh(root, new THREE.OctahedronGeometry(0.15, 0), goldMat, [0, signY + 0.66, signZ + 0.09], [0, 0, Math.PI * 0.25], [1, 1, 0.35]);

  const signFaceMat = matFn({ map: tex.signTex || null, color: 0xffffff, roughness: 0.45 });
  addMesh(root, new THREE.PlaneGeometry(3.36, 0.78, 4, 1), signFaceMat, [0, signY, signZ + 0.085]);
  // Стойки вывески с диагональными подкосами
  for (const sx of [-1.35, 1.35]) {
    addMesh(root, new THREE.CylinderGeometry(0.045, 0.055, 0.52, 8), darkWoodMat, [sx, roofBaseY + 0.24, signZ]);
    addMesh(root, new THREE.CylinderGeometry(0.028, 0.028, 0.56, 8), darkWoodMat, [sx, roofBaseY + 0.44, signZ - 0.20], [0.55, 0, 0]);
  }

  // 8. Гирлянда из 13 тёплых ярмарочных лампочек вдоль переднего карниза
  const bulbs = [];
  const bulbCount = 13;
  const bulbWirePts = [];
  for (let i = 0; i < bulbCount; i++) {
    const t = i / (bulbCount - 1);
    const bx = -W * 0.48 + t * W * 0.96;
    const sag = Math.sin(t * Math.PI) * 0.10;
    const by = roofBaseY - 0.14 - sag;
    const bz = D * 0.5 + 0.42;
    bulbWirePts.push(new THREE.Vector3(bx, by + 0.04, bz));
    addMesh(root, new THREE.CylinderGeometry(0.018, 0.018, 0.036, 8), brassMat, [bx, by + 0.02, bz]);
    const bMat = matFn({
      color: i % 2 === 0 ? 0xffe484 : 0xffb366,
      emissive: i % 2 === 0 ? 0xffb82e : 0xff6b2b,
      emissiveIntensity: 0.95,
      roughness: 0.25
    });
    const bMesh = addMesh(root, new THREE.SphereGeometry(0.042, 10, 8), bMat, [bx, by - 0.025, bz]);
    bulbs.push({ mesh: bMesh, mat: bMat, phase: i * 0.55 });
  }
  const wireCurve = new THREE.CatmullRomCurve3(bulbWirePts);
  addMesh(root, new THREE.TubeGeometry(wireCurve, 24, 0.009, 6, false), metalMat);

  // 9. Три механических рельса с волнами и шестерёнками + 12 живых 3D-мишеней
  const trackMinX = -1.32;
  const trackMaxX = 1.32;
  const rowDefs = [
    { row: 0, y: 2.04, z: -0.78, dir: 1, speed: 0.95, waveColor: waveMat },
    { row: 1, y: 1.56, z: -0.34, dir: -1, speed: 0.72, waveColor: trimWoodMat },
    { row: 2, y: 1.08, z: 0.10, dir: 1, speed: 0.52, waveColor: darkWoodMat }
  ];

  const gears = [];
  for (const rd of rowDefs) {
    // Направляющая планка + волны
    addMesh(root, new THREE.BoxGeometry(3.15, 0.16, 0.08), rd.waveColor, [0, rd.y - 0.04, rd.z + 0.06]);
    if (rd.row === 0) {
      for (let w = 0; w < 11; w++) {
        const wx = -1.45 + w * 0.29;
        // Гребень волны в плоскости XY, дуга смотрит строго ВВЕРХ (+Y)
        addMesh(
          root,
          new THREE.CylinderGeometry(0.145, 0.145, 0.055, 12, 1, false, -Math.PI * 0.5, Math.PI),
          waveRimMat,
          [wx, rd.y - 0.02, rd.z + 0.085],
          [Math.PI * 0.5, 0, 0]
        );
      }
    }
    // Зубчатые шестерёнки на концах рельса
    for (const gx of [-1.52, 1.52]) {
      const gear = new THREE.Group();
      gear.position.set(gx, rd.y - 0.02, rd.z + 0.10);
      addMesh(gear, new THREE.CylinderGeometry(0.085, 0.085, 0.03, 12), brassMat, [0, 0, 0], [Math.PI * 0.5, 0, 0]);
      for (let t = 0; t < 6; t++) {
        const a = (t / 6) * Math.PI * 2;
        addMesh(gear, new THREE.BoxGeometry(0.032, 0.032, 0.032), brassMat, [Math.cos(a) * 0.095, Math.sin(a) * 0.095, 0], [0, 0, a]);
      }
      root.add(gear);
      gears.push({ gear, dir: rd.dir });
    }
  }

  // Создаём 12 мишеней (4 на каждый ярус)
  const targetConfigs = [
    // Верхний ярус (быстрые, 0..3)
    { row: 0, slot: 0, kind: 'duck', points: 30, label: 'Уточка', hitRadius: 0.24 },
    { row: 0, slot: 1, kind: 'duck', points: 30, label: 'Уточка', hitRadius: 0.24 },
    { row: 0, slot: 2, kind: 'rooster', points: 75, label: 'Золотой петушок!', hitRadius: 0.24 },
    { row: 0, slot: 3, kind: 'duck', points: 30, label: 'Уточка', hitRadius: 0.24 },
    // Средний ярус (средние, 4..7)
    { row: 1, slot: 0, kind: 'crow', points: 20, label: 'Ворона', hitRadius: 0.25 },
    { row: 1, slot: 1, kind: 'bullseye', points: 25, label: 'В яблочко!', hitRadius: 0.24 },
    { row: 1, slot: 2, kind: 'crow', points: 20, label: 'Ворона', hitRadius: 0.25 },
    { row: 1, slot: 3, kind: 'bullseye', points: 25, label: 'В яблочко!', hitRadius: 0.24 },
    // Нижний ярус (ближние, 8..11)
    { row: 2, slot: 0, kind: 'pumpkin', points: 15, label: 'Тыква', hitRadius: 0.23 },
    { row: 2, slot: 1, kind: 'mole', points: 50, label: 'Крот-воришка!', hitRadius: 0.24 },
    { row: 2, slot: 2, kind: 'pumpkin', points: 15, label: 'Тыква', hitRadius: 0.23 },
    { row: 2, slot: 3, kind: 'cat_penalty', points: -25, label: 'Ой, котик!', hitRadius: 0.24, penalty: true }
  ];

  const targets = [];
  const span = trackMaxX - trackMinX;
  for (let i = 0; i < targetConfigs.length; i++) {
    const cfg = targetConfigs[i];
    const rd = rowDefs[cfg.row];
    const pivot = new THREE.Group();
    const startX = trackMinX + (cfg.slot / 4) * span;
    pivot.position.set(startX, rd.y + 0.02, rd.z);

    let meshGroup;
    if (cfg.kind === 'duck') meshGroup = buildDuckTarget(matFn);
    else if (cfg.kind === 'rooster') meshGroup = buildGoldenRoosterTarget(matFn);
    else if (cfg.kind === 'crow') meshGroup = buildCrowTarget(matFn);
    else if (cfg.kind === 'bullseye') meshGroup = buildBullseyeTarget(matFn, tex.bullseyeTex);
    else if (cfg.kind === 'pumpkin') meshGroup = buildPumpkinTarget(matFn);
    else if (cfg.kind === 'mole') meshGroup = buildMoleTarget(matFn);
    else meshGroup = buildCatPenaltyTarget(matFn, tex.catSignTex);

    meshGroup.traverse((o) => {
      if (o.isMesh) {
        o.userData.galleryTargetIndex = i;
      }
    });
    pivot.add(meshGroup);
    root.add(pivot);

    targets.push({
      index: i,
      pivot,
      meshGroup,
      kind: cfg.kind,
      label: cfg.label,
      points: cfg.points,
      penalty: Boolean(cfg.penalty),
      hitRadius: cfg.hitRadius,
      row: cfg.row,
      baseY: rd.y + 0.02,
      z: rd.z,
      dir: rd.dir,
      speed: rd.speed,
      x: startX,
      knocked: false,
      knockTimer: 0,
      tiltAngle: 0,
      tiltVel: 0,
      animPhase: i * 1.17
    });
  }

  root.userData.galleryData = {
    targets,
    bulbs,
    gears,
    counterRifle,
    bellGroup,
    bellBaseY: counterY + 0.10,
    bellRingTimer: 0,
    trackMinX,
    trackMaxX,
    time: 0
  };

  return root;
}

export function ringGalleryBell450(gallery) {
  const gd = gallery?.userData?.galleryData;
  if (!gd) return;
  gd.bellRingTimer = 0.55;
}

export function updateShootingGallery450(gallery, dt = 0.016, { activeGame = false, speedMult = 1.0, rushMode = false, eveningLevel = 0 } = {}) {
  const gd = gallery?.userData?.galleryData;
  if (!gd) return;
  const step = Math.min(0.05, Math.max(0, dt));
  gd.time += step;

  const span = gd.trackMaxX - gd.trackMinX;
  if (gd.counterRifle) gd.counterRifle.visible = !activeGame;
  const moveScale = activeGame ? speedMult : 0.45;

  // Анимация звонка на прилавке при старте/финише/рывке
  if (gd.bellGroup) {
    if (gd.bellRingTimer > 0) {
      gd.bellRingTimer = Math.max(0, gd.bellRingTimer - step);
      const p = gd.bellRingTimer / 0.55;
      gd.bellGroup.position.y = gd.bellBaseY + Math.abs(Math.sin(p * Math.PI * 3)) * 0.045 * p;
      gd.bellGroup.rotation.z = Math.sin(p * Math.PI * 8) * 0.16 * p;
    } else {
      gd.bellGroup.position.y = gd.bellBaseY;
      gd.bellGroup.rotation.z = 0;
    }
  }

  for (let i = 0; i < gd.targets.length; i++) {
    const t = gd.targets[i];
    t.x += t.dir * t.speed * moveScale * step;
    if (t.x > gd.trackMaxX) t.x -= span;
    if (t.x < gd.trackMinX) t.x += span;
    t.pivot.position.x = t.x;

    // Живые характерные анимации игрушек на дорожках
    const ph = gd.time + (t.animPhase || 0);
    let dy = 0;
    let rz = 0;
    if (!t.knocked) {
      if (t.kind === 'duck' || t.kind === 'rooster') {
        dy = Math.sin(ph * 4.4) * 0.022;
        rz = Math.sin(ph * 4.4 + 0.6) * 0.075;
      } else if (t.kind === 'crow') {
        dy = Math.sin(ph * 6.2) * 0.018;
        rz = Math.sin(ph * 5.8) * 0.10;
      } else if (t.kind === 'mole') {
        // Крот-воришка периодически приседает и бодро выглядывает
        const peek = Math.max(0, Math.sin(ph * 2.1));
        dy = -0.055 + peek * 0.075;
      } else if (t.kind === 'cat_penalty') {
        rz = Math.sin(ph * 3.2) * 0.085;
      }
    }
    t.pivot.position.y = t.baseY + dy;
    t.meshGroup.rotation.z = rz;

    // Пружинная физика опрокидывания и бодрого подъёма с отскоком (overshoot)
    if (t.knocked) {
      t.knockTimer -= step;
      if (t.knockTimer <= 0) {
        t.knocked = false;
        t.knockTimer = 0;
      }
    }
    const targetTilt = t.knocked ? -Math.PI * 0.48 : 0;
    const stiffness = t.knocked ? 220 : 125;
    const damping = t.knocked ? 18 : 11;
    t.tiltVel = (t.tiltVel || 0) + ((targetTilt - t.tiltAngle) * stiffness - (t.tiltVel || 0) * damping) * step;
    t.tiltAngle += t.tiltVel * step;
    if (t.tiltAngle < -Math.PI * 0.56) { t.tiltAngle = -Math.PI * 0.56; t.tiltVel *= -0.25; }
    if (t.tiltAngle > 0.22) { t.tiltAngle = 0.22; t.tiltVel *= -0.25; }
    t.pivot.rotation.x = t.tiltAngle;
  }

  for (let i = 0; i < gd.gears.length; i++) {
    gd.gears[i].gear.rotation.z -= gd.gears[i].dir * step * (activeGame ? (rushMode ? 5.2 : 3.2) : 1.1);
  }

  const nightBoost = Math.max(0, Math.min(1, Number(eveningLevel) || 0));
  for (let i = 0; i < gd.bulbs.length; i++) {
    const b = gd.bulbs[i];
    const freq = activeGame ? (rushMode ? 12.5 : 6.5) : 2.8;
    const wave = 0.5 + 0.5 * Math.sin(gd.time * freq - b.phase);
    b.mat.emissiveIntensity = 0.45 + nightBoost * 1.15 + wave * (rushMode ? 1.25 : (activeGame ? 0.95 : 0.55 + nightBoost * 0.45));
  }
}

export function resetShootingGalleryTargets450(gallery) {
  const gd = gallery?.userData?.galleryData;
  if (!gd) return;
  for (const t of gd.targets) {
    t.knocked = false;
    t.knockTimer = 0;
    t.tiltAngle = 0;
    t.tiltVel = 0;
    t.pivot.rotation.x = 0;
    t.pivot.position.y = t.baseY;
    t.meshGroup.rotation.z = 0;
  }
}

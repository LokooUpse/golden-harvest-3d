import * as THREE from 'three';

/**
 * Финальная высокодетализированная 3D-модель винтажного рок-усилителя Half-Stack «HARVEST 100» (v4.4 rev.4).
 * - Ламповая голова HARVEST 100-G MK II: многослойная состаренная латунная панель 1024×256 с патиной,
 *   цифровыми шкалами 0..10, 6 рифлёными 3D-ручками с хромированными шайбами, тумблерами POWER/STANDBY
 *   в хромированных безелях, 2 мини-тумблерами BRIGHT/BOOST, гранёной рубиновой лампой, 4 входами Plexi,
 *   боковыми вентиляционными прорезями, верхней решёткой с тёплым просветом ламп, простроченной кожаной ручкой,
 *   и открытым задним отсеком (4× EL34, 3× 12AX7, 2 медных трансформатора, заводская табличка, спикерный кабель).
 * - Скошенный кабинет 4×12 (Angled 1960A): идеально круглые 4×12 динамики (1024×512, 2:1) за плетёным грилем
 *   Basketweave, утопленная рамка, двойной кант, текстурированная угловая табличка «4×12 · 100W», 3-гранные
 *   уголки с винтами, глубокие боковые ручки на 6 винтах, колёсики со стопорными тормозами, задняя стенка на 14 винтах.
 */

function makeRng(seed = 88444) {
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

export function createAmpTextures440() {
  const rng = makeRng(88444);

  // 1. Многослойный винтажный «Elephant-Grain Black Tolex» (512x512)
  const ampTolex = makeCanvasTex(512, 512, (ctx, W, H) => {
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0.0, '#18181b');
    bg.addColorStop(0.5, '#232227');
    bg.addColorStop(1.0, '#17171a');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    const cell = 10;
    for (let y = 0; y < H; y += cell) {
      for (let x = 0; x < W; x += cell) {
        const ox = x + (rng() - 0.5) * 4.5;
        const oy = y + (rng() - 0.5) * 4.5;
        const rx = 3.8 + rng() * 2.6;
        const ry = 2.8 + rng() * 2.1;
        const ang = (rng() - 0.5) * 1.4;
        ctx.fillStyle = 'rgba(6, 6, 8, 0.72)';
        ctx.beginPath();
        ctx.ellipse(ox + 1.2, oy + 1.6, rx * 1.05, ry * 1.05, ang, 0, Math.PI * 2);
        ctx.fill();
        const shade = 34 + Math.floor(rng() * 15);
        ctx.fillStyle = `rgb(${shade}, ${shade}, ${shade + 3})`;
        ctx.beginPath();
        ctx.ellipse(ox, oy, rx, ry, ang, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = `rgba(122, 120, 128, ${0.20 + rng() * 0.16})`;
        ctx.beginPath();
        ctx.ellipse(ox - 0.9, oy - 1.1, rx * 0.55, ry * 0.36, ang, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    for (let i = 0; i < 65; i++) {
      const x = rng() * W;
      const y = rng() * H;
      ctx.strokeStyle = rng() > 0.4 ? 'rgba(8, 8, 10, 0.45)' : 'rgba(96, 90, 86, 0.20)';
      ctx.lineWidth = 0.8 + rng() * 1.6;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + (rng() - 0.5) * 40, y + (rng() - 0.5) * 28, x + (rng() - 0.5) * 70, y + (rng() - 0.5) * 42);
      ctx.stroke();
    }
  }, 2, 2);

  // 2. Тканевый винтажный гриль головы (512x256)
  const ampGrille = makeCanvasTex(512, 256, (ctx, W, H) => {
    ctx.fillStyle = '#191511';
    ctx.fillRect(0, 0, W, H);
    const pitch = 6;
    for (let y = 0; y < H; y += pitch) {
      for (let x = 0; x < W; x += pitch) {
        const phase = ((x / pitch) + (y / pitch)) % 2;
        const j = Math.floor((rng() - 0.5) * 14);
        if (phase === 0) {
          ctx.fillStyle = `rgb(${86 + j}, ${72 + j}, ${54 + j})`;
          ctx.fillRect(x, y + 1, pitch - 1, pitch - 2);
          ctx.fillStyle = `rgb(${164 + j}, ${140 + j}, ${102 + j})`;
          ctx.fillRect(x + 1, y + 1, pitch - 3, 2);
        } else {
          ctx.fillStyle = `rgb(${44 + j}, ${37 + j}, ${30 + j})`;
          ctx.fillRect(x + 1, y, pitch - 2, pitch - 1);
          ctx.fillStyle = `rgb(${110 + j}, ${92 + j}, ${66 + j})`;
          ctx.fillRect(x + 1, y + 1, 2, pitch - 3);
        }
      }
    }
    ctx.strokeStyle = 'rgba(208, 178, 120, 0.14)';
    ctx.lineWidth = 1;
    for (let i = -H; i < W + H; i += 20) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + H, H);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(6, 4, 3, 0.68)';
    ctx.lineWidth = 18;
    ctx.strokeRect(0, 0, W, H);
  }, 1, 1);

  // 2b. Гриль половины кабинета 4×12 (1024×512 = ровно 2:1 -> 2 идеально круглых 12" динамика)
  const ampCabHalfGrille = makeCanvasTex(1024, 512, (ctx, W, H) => {
    ctx.fillStyle = '#181410';
    ctx.fillRect(0, 0, W, H);
    const spkCenters = [[W * 0.275, H * 0.50], [W * 0.725, H * 0.50]];
    const outerR = H * 0.42;

    for (const [cx, cy] of spkCenters) {
      const holeGrad = ctx.createRadialGradient(cx, cy, outerR * 0.82, cx, cy, outerR * 1.05);
      holeGrad.addColorStop(0.0, '#100e0d');
      holeGrad.addColorStop(0.85, '#090808');
      holeGrad.addColorStop(1.0, 'rgba(18, 14, 10, 0.0)');
      ctx.fillStyle = holeGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, outerR * 1.05, 0, Math.PI * 2);
      ctx.fill();

      const coneGrad = ctx.createRadialGradient(cx - outerR * 0.14, cy - outerR * 0.18, outerR * 0.08, cx, cy, outerR);
      coneGrad.addColorStop(0.0, '#2e2b29');
      coneGrad.addColorStop(0.45, '#1d1b1a');
      coneGrad.addColorStop(0.84, '#111010');
      coneGrad.addColorStop(1.0, '#0a0909');
      ctx.fillStyle = coneGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, outerR * 0.94, 0, Math.PI * 2);
      ctx.fill();

      for (const frac of [0.92, 0.87, 0.82, 0.66, 0.52]) {
        ctx.strokeStyle = frac > 0.8 ? 'rgba(68, 62, 56, 0.42)' : 'rgba(54, 48, 44, 0.28)';
        ctx.lineWidth = frac > 0.8 ? 4.5 : 2.5;
        ctx.beginPath();
        ctx.arc(cx, cy, outerR * frac, 0, Math.PI * 2);
        ctx.stroke();
      }

      const dustR = outerR * 0.30;
      const dustGrad = ctx.createRadialGradient(cx - dustR * 0.28, cy - dustR * 0.30, dustR * 0.1, cx, cy, dustR);
      dustGrad.addColorStop(0.0, '#443f3c');
      dustGrad.addColorStop(0.55, '#1c1a19');
      dustGrad.addColorStop(1.0, '#0b0a0a');
      ctx.fillStyle = dustGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, dustR, 0, Math.PI * 2);
      ctx.fill();
    }

    const pitch = 8;
    for (let y = 0; y < H; y += pitch) {
      for (let x = 0; x < W; x += pitch) {
        const phase = ((x / pitch) + (y / pitch)) % 2;
        const j = Math.floor((rng() - 0.5) * 16);
        if (phase === 0) {
          ctx.fillStyle = `rgba(${96 + j}, ${82 + j}, ${60 + j}, 0.68)`;
          ctx.fillRect(x, y + 1, pitch - 1, pitch - 3);
          ctx.fillStyle = `rgba(${176 + j}, ${152 + j}, ${112 + j}, 0.72)`;
          ctx.fillRect(x + 1, y + 2, pitch - 3, 2);
        } else {
          ctx.fillStyle = `rgba(${52 + j}, ${44 + j}, ${34 + j}, 0.66)`;
          ctx.fillRect(x + 1, y, pitch - 3, pitch - 1);
          ctx.fillStyle = `rgba(${124 + j}, ${104 + j}, ${74 + j}, 0.64)`;
          ctx.fillRect(x + 2, y + 1, 2, pitch - 3);
        }
      }
    }
    ctx.strokeStyle = 'rgba(206, 176, 118, 0.14)';
    ctx.lineWidth = 1.5;
    for (let i = -H; i < W + H; i += 24) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + H, H);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(6, 4, 3, 0.70)';
    ctx.lineWidth = 22;
    ctx.strokeRect(0, 0, W, H);
  }, 1, 1);

  // 3. Детализированная состаренная латунная панель управления (1024x256) с патиной, шкалами и маркировкой
  const ampBrassPanel = makeCanvasTex(1024, 256, (ctx, W, H) => {
    const g = ctx.createLinearGradient(0, 0, W, H * 0.5);
    g.addColorStop(0.0, '#b58a38');
    g.addColorStop(0.18, '#e8cb74');
    g.addColorStop(0.42, '#cca046');
    g.addColorStop(0.66, '#f4dc8a');
    g.addColorStop(0.86, '#cfa44c');
    g.addColorStop(1.0, '#aa8030');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    // Тонкая горизонтальная шлифовка + лёгкая винтажная патина по краям
    for (let y = 0; y < H; y += 2) {
      ctx.fillStyle = rng() > 0.5 ? 'rgba(255, 250, 220, 0.12)' : 'rgba(62, 42, 12, 0.09)';
      ctx.fillRect(0, y, W, 1);
    }
    const edgePatina = ctx.createRadialGradient(W * 0.5, H * 0.5, H * 0.6, W * 0.5, H * 0.5, W * 0.56);
    edgePatina.addColorStop(0, 'rgba(0,0,0,0)');
    edgePatina.addColorStop(1, 'rgba(66, 44, 14, 0.30)');
    ctx.fillStyle = edgePatina;
    ctx.fillRect(0, 0, W, H);

    for (let i = 0; i < 55; i++) {
      const x = rng() * W;
      const y = rng() * H;
      ctx.strokeStyle = 'rgba(84, 58, 18, 0.18)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + (rng() - 0.5) * 65, y + (rng() - 0.5) * 10);
      ctx.stroke();
    }

    // Двойная травленая чёрная рамка и разделители секций (POWER | EQ & DRIVE | INPUTS)
    ctx.strokeStyle = '#1b1206';
    ctx.lineWidth = 6;
    ctx.strokeRect(8, 8, W - 16, H - 16);
    ctx.lineWidth = 2;
    ctx.strokeRect(18, 18, W - 36, H - 36);
    // Вертикальные разделители секций
    ctx.beginPath();
    ctx.moveTo(252, 58); ctx.lineTo(252, 230);
    ctx.moveTo(816, 58); ctx.lineTo(816, 230);
    ctx.stroke();

    // Тёмные пятна лёгкого износа от пальцев вокруг 6 ручек + точные шкалы с цифрами 0 / 5 / 10
    const knobXs = [304, 392, 480, 568, 656, 744];
    const labels = ['PRESENCE', 'BASS', 'MIDDLE', 'TREBLE', 'MASTER', 'GAIN'];
    ctx.textAlign = 'center';
    knobXs.forEach((kx, idx) => {
      const ky = 132;
      const wear = ctx.createRadialGradient(kx, ky, 14, kx, ky, 46);
      wear.addColorStop(0, 'rgba(72, 48, 14, 0.22)');
      wear.addColorStop(1, 'rgba(72, 48, 14, 0.0)');
      ctx.fillStyle = wear;
      ctx.beginPath();
      ctx.arc(kx, ky, 46, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#181006';
      ctx.fillStyle = '#181006';
      for (let t = 0; t <= 10; t++) {
        const ang = (-140 + t * 28) * (Math.PI / 180) - Math.PI / 2;
        const r1 = 33;
        const r2 = t % 2 === 0 ? 45 : 39;
        ctx.lineWidth = t % 2 === 0 ? 3.0 : 1.8;
        ctx.beginPath();
        ctx.moveTo(kx + Math.cos(ang) * r1, ky + Math.sin(ang) * r1);
        ctx.lineTo(kx + Math.cos(ang) * r2, ky + Math.sin(ang) * r2);
        ctx.stroke();
      }
      ctx.font = 'bold 12px sans-serif';
      ctx.fillText('0', kx - 34, ky + 34);
      ctx.fillText('5', kx, ky - 50);
      ctx.fillText('10', kx + 34, ky + 34);
      ctx.font = 'bold 15px sans-serif';
      ctx.fillText(labels[idx], kx, 222);
    });

    ctx.fillStyle = '#181006';
    ctx.font = 'bold 15px sans-serif';
    ctx.fillText('POWER', 74, 222);
    ctx.fillText('STBY', 138, 222);
    ctx.fillText('PILOT', 206, 222);
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText('HIGH TREBLE', 874, 78);
    ctx.fillText('NORMAL', 954, 78);
    ctx.font = 'bold 15px sans-serif';
    ctx.fillText('IN I', 874, 222);
    ctx.fillText('IN II', 954, 222);

    // Фирменный заголовок модели
    ctx.font = 'italic bold 25px Georgia, serif';
    ctx.fillText('HARVEST   MODEL 100-G   SUPER LEAD   MK II', 520, 46);
  }, 1, 1);

  // 4. Фирменный рельефный шильдик «Harvest» с подписью CUSTOM 100W (512x128)
  const ampLogo = makeCanvasTex(512, 128, (ctx, W, H) => {
    ctx.fillStyle = '#141212';
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = '#e4c16a';
    ctx.lineWidth = 4;
    ctx.strokeRect(5, 5, W - 10, H - 10);
    ctx.strokeStyle = 'rgba(228, 193, 106, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(11, 11, W - 22, H - 22);

    ctx.save();
    ctx.translate(W * 0.49, H * 0.50);
    ctx.transform(1, 0, -0.16, 1, 0, 0);
    ctx.font = 'italic 900 76px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#4e3c1e';
    ctx.fillText('Harvest', 4, 4);
    const lg = ctx.createLinearGradient(0, -34, 0, 34);
    lg.addColorStop(0.0, '#fffdf4');
    lg.addColorStop(0.55, '#f6e8c8');
    lg.addColorStop(1.0, '#cfa95c');
    ctx.fillStyle = lg;
    ctx.fillText('Harvest', 0, 0);
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#1b140c';
    ctx.strokeText('Harvest', 0, 0);
    ctx.restore();

    ctx.fillStyle = '#e0be68';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('CUSTOM 100W · TUBE', W - 22, H - 14);
  }, 1, 1);

  // 5. Угловая металлическая табличка кабинета «4×12 · 100W» (256x128)
  const ampCabBadge = makeCanvasTex(256, 128, (ctx, W, H) => {
    ctx.fillStyle = '#161414';
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = '#e2be64';
    ctx.lineWidth = 6;
    ctx.strokeRect(6, 6, W - 12, H - 12);
    ctx.fillStyle = '#f2d98a';
    ctx.font = 'bold 42px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('1960A', W / 2, 62);
    ctx.fillStyle = '#e0c070';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText('4×12 · 100W', W / 2, 102);
  }, 1, 1);

  // 6. Задняя заводская табличка коммутации (512x256)
  const ampBackPlate = makeCanvasTex(512, 256, (ctx, W, H) => {
    ctx.fillStyle = '#1a191c';
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = '#d8b45e';
    ctx.lineWidth = 4;
    ctx.strokeRect(10, 10, W - 20, H - 20);
    ctx.fillStyle = '#ecd07c';
    ctx.font = 'bold 19px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('HARVEST AMPLIFICATION · HAND-WIRED 100W RMS', W / 2, 46);
    ctx.fillStyle = '#cfc7b8';
    ctx.font = 'bold 14px sans-serif';
    ctx.fillText('S/N 1974-0042  ·  IMPEDANCE 4Ω / 8Ω / 16Ω  ·  4× EL34', W / 2, 84);
    ctx.fillText('SPEAKER OUT A        SPEAKER OUT B        MAINS 230V', W / 2, 224);
  }, 1, 1);

  return { ampTolex, ampGrille, ampCabHalfGrille, ampBrassPanel, ampLogo, ampCabBadge, ampBackPlate };
}

/**
 * Собирает финальный высокодетализированный Half-Stack «HARVEST 100» (1× 4×12 Angled Cab + 100W Tube Head).
 */
export function buildVintageAmpStack440(makeMat, textures = {}, opts = {}) {
  const texSet = textures?.amp440 || textures || {};
  const g = new THREE.Group();
  g.name = 'vintage_amp_stack_harvest';

  const tolexMat = makeMat({ color: 0xffffff, map: texSet.ampTolex || null, roughness: 0.82 });
  if (!texSet.ampTolex) tolexMat.color.setHex(0x201f22);

  const cabGrilleMat = makeMat({ color: 0xffffff, map: texSet.ampCabHalfGrille || texSet.ampGrille || null, roughness: 0.90 });
  if (!texSet.ampCabHalfGrille && !texSet.ampGrille) cabGrilleMat.color.setHex(0x3a3228);

  const headGrilleMat = makeMat({ color: 0xffffff, map: texSet.ampGrille || null, roughness: 0.90 });
  if (!texSet.ampGrille) headGrilleMat.color.setHex(0x3a3228);

  const brassMat = makeMat({ color: 0xffffff, map: texSet.ampBrassPanel || null, roughness: 0.34 });
  if (!texSet.ampBrassPanel) brassMat.color.setHex(0xdcb858);

  const logoMat = makeMat({ color: 0xffffff, map: texSet.ampLogo || null, roughness: 0.35 });
  if (!texSet.ampLogo) logoMat.color.setHex(0xf2e3c2);

  const cabBadgeMat = makeMat({ color: 0xffffff, map: texSet.ampCabBadge || null, roughness: 0.38 });
  if (!texSet.ampCabBadge) cabBadgeMat.color.setHex(0x26221e);

  const backPlateMat = makeMat({ color: 0xffffff, map: texSet.ampBackPlate || null, roughness: 0.65 });
  if (!texSet.ampBackPlate) backPlateMat.color.setHex(0x262428);

  const goldTrimMat = makeMat({ color: 0xe6c262, roughness: 0.30 });
  const whitePipingMat = makeMat({ color: 0xeee5cf, roughness: 0.44 });
  const darkMetalMat = makeMat({ color: 0x262529, roughness: 0.46 });
  const steelMat = makeMat({ color: 0x5c6068, roughness: 0.36 });
  const chromeMat = makeMat({ color: 0xe0e4e9, roughness: 0.20 });
  const rubberMat = makeMat({ color: 0x161618, roughness: 0.92 });
  const leatherMat = makeMat({ color: 0x2c221b, roughness: 0.78 });
  const stitchMat = makeMat({ color: 0xc8a45c, roughness: 0.60 });
  const redSwitchMat = makeMat({ color: 0xd82e22, emissive: 0x86140a, emissiveIntensity: 0.42, roughness: 0.28 });
  const creamSwitchMat = makeMat({ color: 0xebe0c4, roughness: 0.42 });
  const jewelMat = makeMat({
    color: 0xff3c24,
    emissive: 0xff2a10,
    emissiveIntensity: opts.powered ? 0.98 : 0.28,
    roughness: 0.16
  });
  const tubeGlassMat = makeMat({
    color: 0xffe4b8,
    emissive: 0xff8224,
    emissiveIntensity: opts.powered ? 0.90 : 0.22,
    roughness: 0.20
  });
  const ventGlowMat = makeMat({
    color: 0x422410,
    emissive: 0xff781c,
    emissiveIntensity: opts.powered ? 0.48 : 0.06,
    roughness: 0.60
  });
  const copperMat = makeMat({ color: 0xbc6c36, roughness: 0.42 });
  const cableMat = makeMat({ color: 0x1a1a1c, roughness: 0.82 });

  const addMesh = (parent, geo, mat, pos = [0, 0, 0], rot = [0, 0, 0], scale = [1, 1, 1]) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(pos[0], pos[1], pos[2]);
    m.rotation.set(rot[0], rot[1], rot[2]);
    m.scale.set(scale[0], scale[1], scale[2]);
    m.castShadow = true;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  };

  // --- 3-гранный литой металлический уголок с хромированными винтами ---
  const addSculptedCorner = (parent, cx, cy, cz, sx, sy, sz) => {
    const cg = new THREE.Group();
    cg.position.set(cx, cy, cz);
    const arm = 0.058;
    const thick = 0.011;
    addMesh(cg, new THREE.BoxGeometry(arm, arm, thick), darkMetalMat, [-sx * arm * 0.38, -sy * arm * 0.38, sz * 0.006]);
    addMesh(cg, new THREE.BoxGeometry(thick, arm, arm), darkMetalMat, [sx * 0.006, -sy * arm * 0.38, -sz * arm * 0.38]);
    addMesh(cg, new THREE.BoxGeometry(arm, thick, arm), darkMetalMat, [-sx * arm * 0.38, sy * 0.006, -sz * arm * 0.38]);
    addMesh(cg, new THREE.SphereGeometry(0.016, 8, 6), darkMetalMat, [0, 0, 0]);
    const screwGeo = new THREE.CylinderGeometry(0.0048, 0.0048, 0.008, 6);
    addMesh(cg, screwGeo, chromeMat, [sx * 0.010, -sy * 0.028, -sz * 0.028], [0, 0, Math.PI / 2]);
    addMesh(cg, screwGeo, chromeMat, [-sx * 0.028, -sy * 0.028, sz * 0.010], [Math.PI / 2, 0, 0]);
    parent.add(cg);
  };

  // --- Глубокая утопленная боковая ручка кабинета ---
  const addRecessedSideHandle = (parent, w, yCenter) => {
    const flangeGeo = new THREE.BoxGeometry(0.012, 0.174, 0.174);
    const bowlGeo = new THREE.BoxGeometry(0.028, 0.126, 0.126);
    const gripGeo = new THREE.CylinderGeometry(0.0145, 0.0145, 0.130, 10);
    const gripRingGeo = new THREE.TorusGeometry(0.016, 0.0032, 6, 12);
    const screwGeo = new THREE.CylinderGeometry(0.0048, 0.0048, 0.009, 6);
    for (const sx of [-1, 1]) {
      const xBase = sx * (w * 0.5 + 0.002);
      addMesh(parent, flangeGeo, darkMetalMat, [xBase, yCenter, 0]);
      addMesh(parent, bowlGeo, rubberMat, [xBase - sx * 0.008, yCenter, 0]);
      addMesh(parent, gripGeo, steelMat, [xBase + sx * 0.009, yCenter, 0], [Math.PI / 2, 0, 0]);
      for (const dz of [-0.034, 0, 0.034]) {
        addMesh(parent, gripRingGeo, rubberMat, [xBase + sx * 0.009, yCenter, dz], [0, Math.PI / 2, 0]);
      }
      for (const dy of [-0.070, 0, 0.070]) {
        for (const dz of [-0.070, 0.070]) {
          addMesh(parent, screwGeo, chromeMat, [xBase + sx * 0.009, yCenter + dy, dz], [0, 0, Math.PI / 2]);
        }
      }
    }
  };

  // --- Аккуратный объёмный кант (piping) ---
  const addPipingFrame = (parent, w, h, zPos, yCenter, tiltX, mat, radius = 0.0055) => {
    const grp = new THREE.Group();
    grp.position.set(0, yCenter, zPos);
    grp.rotation.x = -tiltX;
    addMesh(grp, new THREE.CylinderGeometry(radius, radius, w, 8), mat, [0, h * 0.5, 0], [0, 0, Math.PI / 2]);
    addMesh(grp, new THREE.CylinderGeometry(radius, radius, w, 8), mat, [0, -h * 0.5, 0], [0, 0, Math.PI / 2]);
    addMesh(grp, new THREE.CylinderGeometry(radius, radius, h, 8), mat, [-w * 0.5, 0, 0]);
    addMesh(grp, new THREE.CylinderGeometry(radius, radius, h, 8), mat, [w * 0.5, 0, 0]);
    parent.add(grp);
  };

  // =========================================================================
  // 1. МАССИВНЫЙ СКОШЕННЫЙ КАБИНЕТ 4×12 (Angled 1960A-Style Heavy Cabinet)
  // =========================================================================
  const wheelH = 0.084;
  const cabW = 0.84;
  const cabH = 0.84;
  const cabD = 0.44;
  const cabTopD = 0.34;
  const cabY = wheelH + cabH * 0.5; // 0.504
  const hd = cabD * 0.5;
  const hh = cabH * 0.5;
  const frontSlopeZ = hd - (cabD - cabTopD);
  const breakY = -0.005;
  const bezelRecess = 0.036;

  // 4 поворотных колёсика со стопорными тормозами на передних
  const casterPlateGeo = new THREE.BoxGeometry(0.084, 0.010, 0.084);
  const casterSwivelGeo = new THREE.CylinderGeometry(0.023, 0.025, 0.014, 12);
  const forkSideGeo = new THREE.BoxGeometry(0.007, 0.046, 0.038);
  const wheelTireGeo = new THREE.CylinderGeometry(0.033, 0.033, 0.025, 16);
  const wheelHubGeo = new THREE.CylinderGeometry(0.017, 0.017, 0.029, 12);
  const axleGeo = new THREE.CylinderGeometry(0.0055, 0.0055, 0.046, 8);
  const boltGeo = new THREE.CylinderGeometry(0.0046, 0.0046, 0.008, 6);
  const brakeTabGeo = new THREE.BoxGeometry(0.026, 0.007, 0.024);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const cx = sx * (cabW * 0.5 - 0.095);
      const cz = sz * (cabD * 0.5 - 0.085);
      addMesh(g, casterPlateGeo, steelMat, [cx, wheelH - 0.005, cz]);
      for (const bx of [-0.028, 0.028]) {
        for (const bz of [-0.028, 0.028]) {
          addMesh(g, boltGeo, chromeMat, [cx + bx, wheelH - 0.011, cz + bz]);
        }
      }
      addMesh(g, casterSwivelGeo, chromeMat, [cx, wheelH - 0.016, cz]);
      addMesh(g, forkSideGeo, steelMat, [cx - 0.017, 0.047, cz - 0.008], [0.18, 0, 0]);
      addMesh(g, forkSideGeo, steelMat, [cx + 0.017, 0.047, cz - 0.008], [0.18, 0, 0]);
      addMesh(g, wheelTireGeo, rubberMat, [cx, 0.033, cz - 0.012], [0, 0, Math.PI / 2]);
      addMesh(g, wheelHubGeo, chromeMat, [cx, 0.033, cz - 0.012], [0, 0, Math.PI / 2]);
      addMesh(g, axleGeo, chromeMat, [cx, 0.033, cz - 0.012], [0, 0, Math.PI / 2]);
      if (sz > 0) {
        addMesh(g, brakeTabGeo, chromeMat, [cx, 0.048, cz + 0.022], [0.35, 0, 0]);
      }
    }
  }

  // Корпус кабинета с утопленной рамкой
  const wallT = 0.036;
  const coreShape = new THREE.Shape();
  coreShape.moveTo(-hd, -hh);
  coreShape.lineTo(hd - bezelRecess, -hh);
  coreShape.lineTo(hd - bezelRecess, breakY);
  coreShape.lineTo(frontSlopeZ - bezelRecess, hh);
  coreShape.lineTo(-hd, hh);
  coreShape.closePath();
  const coreGeo = new THREE.ExtrudeGeometry(coreShape, { depth: cabW, bevelEnabled: false });
  coreGeo.translate(0, 0, -cabW * 0.5);
  coreGeo.rotateY(-Math.PI / 2);
  coreGeo.computeVertexNormals();
  addMesh(g, coreGeo, tolexMat, [0, cabY, 0]);

  const cheekShape = new THREE.Shape();
  cheekShape.moveTo(hd - bezelRecess - 0.004, -hh);
  cheekShape.lineTo(hd, -hh);
  cheekShape.lineTo(hd, breakY);
  cheekShape.lineTo(frontSlopeZ, hh);
  cheekShape.lineTo(frontSlopeZ - bezelRecess - 0.004, hh);
  cheekShape.lineTo(hd - bezelRecess - 0.004, breakY);
  cheekShape.closePath();
  const cheekGeo = new THREE.ExtrudeGeometry(cheekShape, { depth: wallT, bevelEnabled: false });
  cheekGeo.translate(0, 0, -wallT * 0.5);
  cheekGeo.rotateY(-Math.PI / 2);
  cheekGeo.computeVertexNormals();
  addMesh(g, cheekGeo, tolexMat, [-cabW * 0.5 + wallT * 0.5, cabY, 0]);
  addMesh(g, cheekGeo, tolexMat, [cabW * 0.5 - wallT * 0.5, cabY, 0]);

  addMesh(g, new THREE.BoxGeometry(cabW, wallT, bezelRecess + 0.006), tolexMat, [0, cabY - hh + wallT * 0.5, hd - bezelRecess * 0.5]);
  addMesh(g, new THREE.BoxGeometry(cabW, wallT, bezelRecess + 0.006), tolexMat, [0, cabY + hh - wallT * 0.5, frontSlopeZ - bezelRecess * 0.5]);

  // Утопленный гриль 4×12 (идеально круглые 2 сверху + 2 снизу)
  const innerW = cabW - wallT * 2;
  const lowerH = (breakY - (-hh)) - wallT;
  const lowerCenterY = cabY - hh + wallT + lowerH * 0.5;
  const grilleZ = hd - bezelRecess + 0.006;

  const speakerCones = [];
  const lowerGrille = addMesh(g, new THREE.BoxGeometry(innerW, lowerH, 0.012), cabGrilleMat, [0, lowerCenterY, grilleZ]);
  speakerCones.push({ spk: lowerGrille, baseZ: grilleZ });

  const slopeDy = (hh - wallT) - breakY;
  const slopeDz = hd - frontSlopeZ;
  const slopeLen = Math.hypot(slopeDy, slopeDz);
  const slopeAngle = Math.atan2(slopeDz, slopeDy);
  const upperCenterY = cabY + breakY + slopeDy * 0.5;
  const upperCenterZ = ((hd + frontSlopeZ) * 0.5) - bezelRecess + 0.008;
  const upperGrille = addMesh(
    g,
    new THREE.BoxGeometry(innerW, slopeLen, 0.012),
    cabGrilleMat,
    [0, upperCenterY, upperCenterZ],
    [-slopeAngle, 0, 0]
  );
  speakerCones.push({ spk: upperGrille, baseZ: upperCenterZ });

  // Объёмный кант и золотая полоса излома
  addPipingFrame(g, innerW + 0.006, lowerH + 0.004, hd - 0.004, lowerCenterY, 0, whitePipingMat, 0.0052);
  addPipingFrame(g, innerW + 0.006, slopeLen + 0.004, ((hd + frontSlopeZ) * 0.5) - 0.004, upperCenterY, slopeAngle, whitePipingMat, 0.0052);
  addMesh(g, new THREE.CylinderGeometry(0.0052, 0.0052, innerW + 0.008, 8), goldTrimMat, [0, cabY + breakY, grilleZ + 0.012], [0, 0, Math.PI / 2]);

  // Рельефный шильдик «Harvest» на кабинете + декоративные золотые шпильки
  const cabLogoZ = upperCenterZ + 0.014;
  addMesh(g, new THREE.BoxGeometry(0.366, 0.090, 0.014), goldTrimMat, [0, upperCenterY + 0.015, cabLogoZ - 0.004], [-slopeAngle, 0, 0]);
  addMesh(g, new THREE.BoxGeometry(0.354, 0.080, 0.014), logoMat, [0, upperCenterY + 0.015, cabLogoZ + 0.002], [-slopeAngle, 0, 0]);

  // Текстурированная металлическая угловая табличка «1960A / 4×12 · 100W» с 2 хромированными заклёпками
  const badgeX = innerW * 0.5 - 0.072;
  const badgeY = cabY - hh + wallT + 0.044;
  addMesh(g, new THREE.BoxGeometry(0.104, 0.052, 0.010), goldTrimMat, [badgeX, badgeY, grilleZ + 0.009]);
  addMesh(g, new THREE.BoxGeometry(0.096, 0.046, 0.012), cabBadgeMat, [badgeX, badgeY, grilleZ + 0.011]);
  addMesh(g, new THREE.CylinderGeometry(0.0036, 0.0036, 0.014, 6), chromeMat, [badgeX - 0.042, badgeY, grilleZ + 0.013], [Math.PI / 2, 0, 0]);
  addMesh(g, new THREE.CylinderGeometry(0.0036, 0.0036, 0.014, 6), chromeMat, [badgeX + 0.042, badgeY, grilleZ + 0.013], [Math.PI / 2, 0, 0]);

  // 4 чаши сверху кабинета под ножки головы
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      addMesh(g, new THREE.CylinderGeometry(0.032, 0.034, 0.010, 14), darkMetalMat, [sx * 0.30, cabY + hh + 0.003, -0.05 + sz * 0.105]);
    }
  }

  addSculptedCorner(g, -cabW * 0.5, cabY - hh, hd, -1, -1, 1);
  addSculptedCorner(g, cabW * 0.5, cabY - hh, hd, 1, -1, 1);
  addSculptedCorner(g, -cabW * 0.5, cabY - hh, -hd, -1, -1, -1);
  addSculptedCorner(g, cabW * 0.5, cabY - hh, -hd, 1, -1, -1);
  addSculptedCorner(g, -cabW * 0.5, cabY + hh, frontSlopeZ, -1, 1, 1);
  addSculptedCorner(g, cabW * 0.5, cabY + hh, frontSlopeZ, 1, 1, 1);
  addSculptedCorner(g, -cabW * 0.5, cabY + hh, -hd, -1, 1, -1);
  addSculptedCorner(g, cabW * 0.5, cabY + hh, -hd, 1, 1, -1);
  addRecessedSideHandle(g, cabW, cabY - 0.02);

  // Задняя стенка кабинета на 14 винтах + jack-плата
  addMesh(g, new THREE.BoxGeometry(cabW - 0.07, cabH - 0.07, 0.010), darkMetalMat, [0, cabY, -hd - 0.002]);
  addMesh(g, new THREE.BoxGeometry(cabW - 0.085, cabH - 0.085, 0.012), tolexMat, [0, cabY, -hd - 0.003]);
  const backScrewGeo = new THREE.CylinderGeometry(0.0046, 0.0046, 0.008, 6);
  for (let i = -2; i <= 2; i++) {
    addMesh(g, backScrewGeo, chromeMat, [i * 0.16, cabY + hh - 0.056, -hd - 0.008], [Math.PI / 2, 0, 0]);
    addMesh(g, backScrewGeo, chromeMat, [i * 0.16, cabY - hh + 0.056, -hd - 0.008], [Math.PI / 2, 0, 0]);
  }
  for (const sy of [-0.14, 0.14]) {
    addMesh(g, backScrewGeo, chromeMat, [-cabW * 0.5 + 0.056, cabY + sy, -hd - 0.008], [Math.PI / 2, 0, 0]);
    addMesh(g, backScrewGeo, chromeMat, [cabW * 0.5 - 0.056, cabY + sy, -hd - 0.008], [Math.PI / 2, 0, 0]);
  }
  const jackPlateY = cabY + 0.02;
  addMesh(g, new THREE.BoxGeometry(0.18, 0.125, 0.014), darkMetalMat, [0, jackPlateY, -hd - 0.009]);
  addMesh(g, new THREE.BoxGeometry(0.165, 0.11, 0.015), backPlateMat, [0, jackPlateY, -hd - 0.010]);
  addMesh(g, new THREE.CylinderGeometry(0.012, 0.012, 0.016, 6), chromeMat, [-0.045, jackPlateY - 0.01, -hd - 0.018], [Math.PI / 2, 0, 0]);
  addMesh(g, new THREE.CylinderGeometry(0.012, 0.012, 0.016, 6), chromeMat, [0.045, jackPlateY - 0.01, -hd - 0.018], [Math.PI / 2, 0, 0]);
  addMesh(g, new THREE.BoxGeometry(0.024, 0.016, 0.014), steelMat, [0, jackPlateY + 0.02, -hd - 0.016]);

  // =========================================================================
  // 2. ВЫСОКОДЕТАЛИЗИРОВАННАЯ ЛАМПОВАЯ ГОЛОВА «HARVEST 100-G MK II»
  // =========================================================================
  const headBaseY = wheelH + cabH + 0.020; // 0.944
  const headW = 0.79;
  const headH = 0.34;
  const headD = 0.315;
  const headY = headBaseY + headH * 0.5; // 1.114
  const headZ = -0.050;

  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      addMesh(g, new THREE.CylinderGeometry(0.022, 0.025, 0.020, 12), rubberMat, [sx * 0.30, headBaseY - 0.010, headZ + sz * 0.105]);
    }
  }

  const hwT = 0.032;
  addMesh(g, new THREE.BoxGeometry(headW - hwT * 1.4, headH - hwT * 1.4, headD * 0.44), tolexMat, [0, headY, headZ + headD * 0.14]);
  addMesh(g, new THREE.BoxGeometry(headW, hwT, headD), tolexMat, [0, headY + headH * 0.5 - hwT * 0.5, headZ]);
  addMesh(g, new THREE.BoxGeometry(headW, hwT, headD), tolexMat, [0, headY - headH * 0.5 + hwT * 0.5, headZ]);
  addMesh(g, new THREE.BoxGeometry(hwT, headH, headD), tolexMat, [-headW * 0.5 + hwT * 0.5, headY, headZ]);
  addMesh(g, new THREE.BoxGeometry(hwT, headH, headD), tolexMat, [headW * 0.5 - hwT * 0.5, headY, headZ]);

  // Боковые вентиляционные решётки охлаждения головы (на левой и правой стенках!)
  for (const sx of [-1, 1]) {
    const vx = sx * (headW * 0.5 + 0.002);
    addMesh(g, new THREE.BoxGeometry(0.008, 0.095, 0.135), darkMetalMat, [vx, headY + 0.02, headZ - 0.01]);
    for (let s = -3; s <= 3; s++) {
      addMesh(g, new THREE.BoxGeometry(0.010, 0.006, 0.108), rubberMat, [vx + sx * 0.002, headY + 0.02 + s * 0.012, headZ - 0.01]);
    }
  }

  const headFrontZ = headZ + headD * 0.5;
  // Утопленная верхняя плетёная сетка головы
  addMesh(g, new THREE.BoxGeometry(headW - hwT * 2, headH * 0.50, 0.014), headGrilleMat, [0, headY + 0.058, headFrontZ - 0.022]);
  // Двойной золотой/кремовый кант фасада головы
  addPipingFrame(g, headW - hwT * 1.8, headH - hwT * 1.8, headFrontZ - 0.004, headY, 0, goldTrimMat, 0.0052);
  addMesh(g, new THREE.CylinderGeometry(0.0042, 0.0042, headW - hwT * 1.9, 8), goldTrimMat, [0, headY - 0.022, headFrontZ - 0.008], [0, 0, Math.PI / 2]);

  // Рельефный логотип «Harvest» на голове с золотой подложкой и 2 хромированными шпильками
  addMesh(g, new THREE.BoxGeometry(0.300, 0.076, 0.012), goldTrimMat, [0, headY + 0.058, headFrontZ - 0.012]);
  addMesh(g, new THREE.BoxGeometry(0.288, 0.068, 0.014), logoMat, [0, headY + 0.058, headFrontZ - 0.007]);

  // --- Золотая состаренная панель управления с 4 винтами по углам ---
  const panelY = headY - 0.078;
  const panelZ = headFrontZ - 0.014;
  const panelW = headW - hwT * 2;
  addMesh(g, new THREE.BoxGeometry(panelW, 0.108, 0.012), brassMat, [0, panelY, panelZ]);
  for (const sx of [-1, 1]) {
    for (const sy of [-1, 1]) {
      addMesh(g, new THREE.CylinderGeometry(0.0044, 0.0044, 0.008, 6), chromeMat, [sx * (panelW * 0.5 - 0.016), panelY + sy * 0.041, panelZ + 0.007], [Math.PI / 2, 0, 0]);
    }
  }

  // Тумблеры POWER / STANDBY с хромированными безелями + ступенчатая гранёная рубиновая пилот-лампа
  const swChromeBezelGeo = new THREE.BoxGeometry(0.030, 0.044, 0.008);
  const swBaseGeo = new THREE.BoxGeometry(0.024, 0.038, 0.012);
  addMesh(g, swChromeBezelGeo, chromeMat, [-0.306, panelY, panelZ + 0.007]);
  addMesh(g, swBaseGeo, darkMetalMat, [-0.306, panelY, panelZ + 0.010]);
  addMesh(g, new THREE.BoxGeometry(0.016, 0.028, 0.019), redSwitchMat, [-0.306, panelY + 0.002, panelZ + 0.017], [-0.22, 0, 0]);

  addMesh(g, swChromeBezelGeo, chromeMat, [-0.262, panelY, panelZ + 0.007]);
  addMesh(g, swBaseGeo, darkMetalMat, [-0.262, panelY, panelZ + 0.010]);
  addMesh(g, new THREE.BoxGeometry(0.016, 0.028, 0.019), creamSwitchMat, [-0.262, panelY + 0.002, panelZ + 0.017], [-0.18, 0, 0]);

  // Рубиновый индикатор в 2-ступенчатой хромированной оправе
  addMesh(g, new THREE.CylinderGeometry(0.0185, 0.020, 0.008, 12), chromeMat, [-0.214, panelY + 0.002, panelZ + 0.008], [Math.PI / 2, 0, 0]);
  addMesh(g, new THREE.CylinderGeometry(0.0145, 0.016, 0.012, 12), chromeMat, [-0.214, panelY + 0.002, panelZ + 0.013], [Math.PI / 2, 0, 0]);
  const jewelLamp = addMesh(g, new THREE.OctahedronGeometry(0.0125, 1), jewelMat, [-0.214, panelY + 0.002, panelZ + 0.021]);

  // 6 высокодетализированных рифлёных ручек с хромированной шайбой, юбкой, золотой крышкой и белой стрелкой!
  const knobWasherGeo = new THREE.CylinderGeometry(0.0195, 0.020, 0.003, 16);
  const knobBodyGeo = new THREE.CylinderGeometry(0.0142, 0.0178, 0.022, 16);
  const knobRibGeo = new THREE.BoxGeometry(0.0028, 0.020, 0.0035);
  const knobCapGeo = new THREE.CylinderGeometry(0.0126, 0.0134, 0.005, 16);
  const knobTickGeo = new THREE.BoxGeometry(0.0032, 0.005, 0.0115);
  const knobAngles = [-0.65, 0.32, -0.22, 0.72, 0.44, 0.92];
  for (let i = 0; i < 6; i++) {
    const kx = -0.146 + i * 0.0616;
    const knobGrp = new THREE.Group();
    knobGrp.position.set(kx, panelY + 0.002, panelZ + 0.016);
    knobGrp.rotation.z = knobAngles[i];
    addMesh(knobGrp, knobWasherGeo, chromeMat, [0, 0, -0.009], [Math.PI / 2, 0, 0]);
    addMesh(knobGrp, knobBodyGeo, rubberMat, [0, 0, 0], [Math.PI / 2, 0, 0]);
    // 6 объёмных рёбер рифления по окружности ручки
    for (let r = 0; r < 6; r++) {
      const a = (r / 6) * Math.PI * 2;
      addMesh(knobGrp, knobRibGeo, darkMetalMat, [Math.cos(a) * 0.0155, Math.sin(a) * 0.0155, 0], [Math.PI / 2, 0, a]);
    }
    addMesh(knobGrp, knobCapGeo, goldTrimMat, [0, 0, 0.0125], [Math.PI / 2, 0, 0]);
    addMesh(knobGrp, knobTickGeo, creamSwitchMat, [0, 0.007, 0.0135]);
    g.add(knobGrp);
  }

  // 2 хромированных мини-тумблера BRIGHT / BOOST между ручками и входами!
  const miniNutGeo = new THREE.CylinderGeometry(0.0075, 0.0075, 0.007, 6);
  const miniBatGeo = new THREE.CylinderGeometry(0.0022, 0.0036, 0.016, 8);
  for (const my of [-0.014, 0.016]) {
    addMesh(g, miniNutGeo, chromeMat, [0.214, panelY + my, panelZ + 0.009], [Math.PI / 2, 0, 0]);
    addMesh(g, miniBatGeo, chromeMat, [0.214, panelY + my + 0.003, panelZ + 0.018], [Math.PI / 2 - 0.32, 0, 0]);
  }

  // 4 классических 1/4" входа Plexi (2×2) с хромированными шайбами и шестигранными гайками
  const jackNutGeo = new THREE.CylinderGeometry(0.0115, 0.0115, 0.010, 6);
  const jackWasherGeo = new THREE.CylinderGeometry(0.0145, 0.0145, 0.004, 12);
  const jackHoleGeo = new THREE.CylinderGeometry(0.0055, 0.0055, 0.012, 10);
  for (const jx of [0.252, 0.304]) {
    for (const jy of [-0.014, 0.016]) {
      addMesh(g, jackWasherGeo, chromeMat, [jx, panelY + jy, panelZ + 0.008], [Math.PI / 2, 0, 0]);
      addMesh(g, jackNutGeo, chromeMat, [jx, panelY + jy, panelZ + 0.011], [Math.PI / 2, 0, 0]);
      addMesh(g, jackHoleGeo, rubberMat, [jx, panelY + jy, panelZ + 0.012], [Math.PI / 2, 0, 0]);
    }
  }

  // --- Верхняя вентиляционная решётка с тёплым просветом ламп + простроченная кожаная ручка с болтами ---
  const topY = headY + headH * 0.5;
  addMesh(g, new THREE.BoxGeometry(0.38, 0.010, 0.082), darkMetalMat, [0, topY + 0.004, headZ - 0.056]);
  // Тёплая янтарная подложка-просвет от ламп внутри решётки
  addMesh(g, new THREE.BoxGeometry(0.34, 0.008, 0.056), ventGlowMat, [0, topY + 0.006, headZ - 0.056]);
  for (let i = -7; i <= 7; i++) {
    addMesh(g, new THREE.BoxGeometry(0.012, 0.013, 0.062), darkMetalMat, [i * 0.023, topY + 0.007, headZ - 0.056]);
  }
  // 4 винта крепления верхней решётки
  for (const vx of [-0.175, 0.175]) {
    for (const vz of [-0.032, 0.032]) {
      addMesh(g, new THREE.CylinderGeometry(0.004, 0.004, 0.008, 6), chromeMat, [vx, topY + 0.009, headZ - 0.056 + vz]);
    }
  }

  // Кожаная ручка с массивными хромированными концевиками, латунной прострочкой и болтами
  for (const sx of [-1, 1]) {
    addMesh(g, new THREE.BoxGeometry(0.048, 0.024, 0.040), chromeMat, [sx * 0.128, topY + 0.011, headZ + 0.040]);
    addMesh(g, new THREE.BoxGeometry(0.054, 0.008, 0.046), darkMetalMat, [sx * 0.128, topY + 0.003, headZ + 0.040]);
    addMesh(g, new THREE.CylinderGeometry(0.006, 0.006, 0.010, 6), darkMetalMat, [sx * 0.128, topY + 0.024, headZ + 0.040]);
  }
  const handleCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.122, topY + 0.016, headZ + 0.040),
    new THREE.Vector3(-0.075, topY + 0.050, headZ + 0.040),
    new THREE.Vector3(0.075, topY + 0.050, headZ + 0.040),
    new THREE.Vector3(0.122, topY + 0.016, headZ + 0.040)
  ]);
  addMesh(g, new THREE.TubeGeometry(handleCurve, 20, 0.015, 10, false), leatherMat);
  // Золотые декоративные кольца-стяжки на ручке
  addMesh(g, new THREE.TorusGeometry(0.016, 0.0025, 6, 12), stitchMat, [-0.088, topY + 0.041, headZ + 0.040], [0, Math.PI / 2, 0.45]);
  addMesh(g, new THREE.TorusGeometry(0.016, 0.0025, 6, 12), stitchMat, [0.088, topY + 0.041, headZ + 0.040], [0, Math.PI / 2, -0.45]);

  // --- Задняя сторона головы: 4 лампы EL34 + 3 лампы 12AX7 + 2 трансформатора + короткий спикерный кабель ---
  const backZ = headZ - headD * 0.5;
  addMesh(g, new THREE.BoxGeometry(headW - 0.068, 0.098, 0.125), darkMetalMat, [0, headY - 0.088, backZ + 0.064]);
  addMesh(g, new THREE.BoxGeometry(headW - 0.084, 0.094, 0.010), backPlateMat, [0, headY - 0.088, backZ - 0.003]);

  addMesh(g, new THREE.BoxGeometry(0.118, 0.110, 0.088), darkMetalMat, [-0.24, headY + 0.022, backZ + 0.062]);
  addMesh(g, new THREE.BoxGeometry(0.124, 0.074, 0.058), copperMat, [-0.24, headY + 0.022, backZ + 0.062]);
  addMesh(g, new THREE.BoxGeometry(0.108, 0.100, 0.082), darkMetalMat, [0.24, headY + 0.018, backZ + 0.062]);
  addMesh(g, new THREE.BoxGeometry(0.114, 0.068, 0.054), copperMat, [0.24, headY + 0.018, backZ + 0.062]);

  const tubes = [];
  const tubeSocketGeo = new THREE.CylinderGeometry(0.019, 0.021, 0.024, 10);
  const tubeBodyGeo = new THREE.CylinderGeometry(0.017, 0.017, 0.090, 12);
  const tubeCapGeo = new THREE.SphereGeometry(0.017, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.5);
  for (let i = 0; i < 4; i++) {
    const tx = -0.105 + i * 0.070;
    addMesh(g, tubeSocketGeo, chromeMat, [tx, headY - 0.024, backZ + 0.054]);
    const tb = addMesh(g, tubeBodyGeo, tubeGlassMat, [tx, headY + 0.032, backZ + 0.054]);
    addMesh(g, tubeCapGeo, tubeGlassMat, [tx, headY + 0.077, backZ + 0.054]);
    tubes.push(tb);
  }
  const preTubeGeo = new THREE.CylinderGeometry(0.011, 0.011, 0.058, 10);
  for (let i = 0; i < 3; i++) {
    addMesh(g, preTubeGeo, chromeMat, [-0.070 + i * 0.070, headY + 0.004, backZ + 0.094]);
  }

  for (let i = -7; i <= 7; i++) {
    addMesh(g, new THREE.CylinderGeometry(0.0032, 0.0032, 0.152, 6), darkMetalMat, [i * 0.044, headY + 0.044, backZ - 0.002]);
  }
  for (const ry of [-0.048, 0.0, 0.048]) {
    addMesh(g, new THREE.BoxGeometry(headW - 0.08, 0.007, 0.007), darkMetalMat, [0, headY + 0.044 + ry, backZ - 0.002]);
  }

  const spkPlugGeo = new THREE.CylinderGeometry(0.0095, 0.0095, 0.038, 10);
  addMesh(g, spkPlugGeo, chromeMat, [-0.14, headY - 0.088, backZ - 0.022], [Math.PI / 2, 0, 0]);
  addMesh(g, spkPlugGeo, chromeMat, [-0.045, jackPlateY - 0.01, -hd - 0.028], [Math.PI / 2, 0, 0]);
  const spkCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.14, headY - 0.088, backZ - 0.040),
    new THREE.Vector3(-0.15, headY - 0.24, -hd - 0.070),
    new THREE.Vector3(-0.09, jackPlateY + 0.14, -hd - 0.078),
    new THREE.Vector3(-0.045, jackPlateY - 0.01, -hd - 0.044)
  ]);
  addMesh(g, new THREE.TubeGeometry(spkCurve, 20, 0.0082, 8, false), cableMat);

  for (const sx of [-1, 1]) {
    for (const sy of [-1, 1]) {
      for (const sz of [-1, 1]) {
        addSculptedCorner(g, sx * headW * 0.5, headY + sy * headH * 0.5, headZ + sz * headD * 0.5, sx, sy, sz);
      }
    }
  }

  g.userData.animParts = {
    speakerCones,
    jewelLamp,
    jewelMat,
    tubeGlassMat,
    ventGlowMat,
    tubes
  };

  return g;
}

export function applyAmpAnimPose(amp, { playing = false, beatPulse = 0 } = {}) {
  const p = amp?.userData?.animParts;
  if (!p) return;
  const pulse = playing ? Math.max(0, Math.min(1, beatPulse)) : 0;
  if (p.jewelMat) {
    p.jewelMat.emissiveIntensity = playing ? (0.88 + pulse * 0.55) : 0.24;
  }
  if (p.tubeGlassMat) {
    p.tubeGlassMat.emissiveIntensity = playing ? (0.76 + pulse * 0.38) : 0.20;
  }
  if (p.ventGlowMat) {
    p.ventGlowMat.emissiveIntensity = playing ? (0.45 + pulse * 0.30) : 0.06;
  }
  for (let i = 0; i < p.speakerCones.length; i++) {
    const sc = p.speakerCones[i];
    sc.spk.position.z = sc.baseZ + pulse * 0.004;
  }
}

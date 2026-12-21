import * as THREE from 'three';

/**
 * Детализированные 3D-модели и процедурные мультяшные текстуры инструментов v4.2.0.
 * Инструмент №1: «Деревянная коса» (ручная резная сборка из дуба, берёзы, пеньковой верёвки и кованого лезвия).
 */

function makeRng(seed = 4201) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function makeCanvasTex(size, drawFn, repeatX = 1, repeatY = 1) {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  drawFn(ctx, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

export function createToolTextures420() {
  const rng = makeRng(42077);

  // 1. Резной тёмный дуб / ясень для косовища (волокна, сучки, следы стругания)
  const carvedOakWood = makeCanvasTex(512, (ctx, S) => {
    const grad = ctx.createLinearGradient(0, 0, S, 0);
    grad.addColorStop(0, '#8d592c');
    grad.addColorStop(0.35, '#a86e39');
    grad.addColorStop(0.68, '#965f30');
    grad.addColorStop(1, '#845026');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, S, S);

    // Продольные живые волокна древесины
    for (let i = 0; i < 95; i++) {
      const xBase = rng() * S;
      const dark = rng() > 0.32;
      ctx.strokeStyle = dark
        ? `rgba(54, 28, 10, ${(0.18 + rng() * 0.28).toFixed(2)})`
        : `rgba(226, 178, 118, ${(0.12 + rng() * 0.16).toFixed(2)})`;
      ctx.lineWidth = 1.2 + rng() * 3.0;
      ctx.beginPath();
      const amp = 3 + rng() * 9;
      const freq = 0.012 + rng() * 0.02;
      const ph = rng() * Math.PI * 2;
      for (let y = 0; y <= S; y += 16) {
        const x = xBase + Math.sin(y * freq + ph) * amp;
        if (y === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }

    // Деревянные сучки с годовыми кольцами вокруг
    for (let k = 0; k < 5; k++) {
      const kx = 55 + rng() * (S - 110);
      const ky = 55 + rng() * (S - 110);
      const rx = 10 + rng() * 9;
      const ry = 20 + rng() * 16;
      for (let ring = 3; ring >= 1; ring--) {
        ctx.strokeStyle = ring === 1 ? 'rgba(42, 20, 8, 0.72)' : 'rgba(68, 36, 14, 0.42)';
        ctx.lineWidth = ring === 1 ? 2.6 : 1.8;
        ctx.beginPath();
        ctx.ellipse(kx, ky, rx * (0.55 + ring * 0.42), ry * (0.55 + ring * 0.42), (rng() - 0.5) * 0.25, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = '#3b1e0c';
      ctx.beginPath();
      ctx.ellipse(kx, ky, rx * 0.55, ry * 0.55, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Лёгкие поперечные зарубки/сколы от ручной обработки рубанком
    for (let c = 0; c < 18; c++) {
      const cx = rng() * S;
      const cy = rng() * S;
      const len = 10 + rng() * 24;
      ctx.strokeStyle = 'rgba(244, 206, 150, 0.16)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + len, cy + (rng() - 0.5) * 4);
      ctx.stroke();
    }
  }, 1, 2);

  // 2. Светлая берёза / ясень для клиньев, шкантов, токарной ручки и обушка
  const lightBirchWood = makeCanvasTex(512, (ctx, S) => {
    const grad = ctx.createLinearGradient(0, 0, S, 0);
    grad.addColorStop(0, '#cfa067');
    grad.addColorStop(0.5, '#e2ba82');
    grad.addColorStop(1, '#c7965c');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, S, S);

    for (let i = 0; i < 80; i++) {
      const x = rng() * S;
      ctx.strokeStyle = rng() > 0.35
        ? `rgba(116, 74, 34, ${(0.15 + rng() * 0.22).toFixed(2)})`
        : `rgba(255, 236, 200, ${(0.16 + rng() * 0.18).toFixed(2)})`;
      ctx.lineWidth = 1.0 + rng() * 2.4;
      ctx.beginPath();
      const ph = rng() * Math.PI * 2;
      for (let y = 0; y <= S; y += 16) {
        const px = x + Math.sin(y * 0.018 + ph) * 5;
        if (y === 0) ctx.moveTo(px, y);
        else ctx.lineTo(px, y);
      }
      ctx.stroke();
    }
    // Кольца торца / сучки
    for (let k = 0; k < 3; k++) {
      const kx = 80 + rng() * (S - 160);
      const ky = 80 + rng() * (S - 160);
      ctx.strokeStyle = 'rgba(105, 62, 24, 0.45)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(kx, ky, 12, 22, 0.12, 0, Math.PI * 2);
      ctx.stroke();
    }
  }, 1, 1);

  // 3. Плетёная пеньковая верёвка / бечёвка
  const hempRope = makeCanvasTex(256, (ctx, S) => {
    ctx.fillStyle = '#c29b62';
    ctx.fillRect(0, 0, S, S);
    const step = 22;
    for (let y = -S; y < S * 2; y += step) {
      ctx.strokeStyle = '#6f4e26';
      ctx.lineWidth = 6.5;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(S, y + S * 0.48);
      ctx.stroke();

      ctx.strokeStyle = '#e2c28b';
      ctx.lineWidth = 4.2;
      ctx.beginPath();
      ctx.moveTo(0, y + 6);
      ctx.lineTo(S, y + S * 0.48 + 6);
      ctx.stroke();
    }
    // Тонкие ворсинки джута
    for (let i = 0; i < 120; i++) {
      ctx.strokeStyle = rng() > 0.5 ? 'rgba(92, 62, 28, 0.35)' : 'rgba(246, 224, 178, 0.35)';
      ctx.lineWidth = 1.1;
      const x = rng() * S;
      const y = rng() * S;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + (rng() - 0.5) * 14, y + (rng() - 0.5) * 10);
      ctx.stroke();
    }
  }, 2, 2);

  // 4. Кованое состаренное железо (для хомута и лезвия с отточенной кромкой)
  const rusticIronBlade = makeCanvasTex(512, (ctx, S) => {
    const g = ctx.createLinearGradient(0, 0, 0, S);
    g.addColorStop(0.0, '#5a524c');
    g.addColorStop(0.36, '#7a7572');
    g.addColorStop(0.68, '#a4aab0');
    g.addColorStop(0.84, '#d0d8e0');
    g.addColorStop(1.0, '#eef4fa');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, S, S);

    // Тонкая продольная текстура проковки и шлифовки металла
    for (let i = 0; i < 110; i++) {
      const y = rng() * S * 0.80;
      const x = rng() * S;
      const len = 18 + rng() * 54;
      ctx.strokeStyle = rng() > 0.45
        ? `rgba(42, 38, 36, ${(0.08 + rng() * 0.12).toFixed(2)})`
        : `rgba(236, 242, 248, ${(0.08 + rng() * 0.12).toFixed(2)})`;
      ctx.lineWidth = 1.5 + rng() * 2.5;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + len, y + (rng() - 0.5) * 4);
      ctx.stroke();
    }
    // Деликатная тёплая патина у обуха (без резких пятен)
    for (let i = 0; i < 24; i++) {
      const x = rng() * S;
      const y = rng() * S * 0.36;
      const rx = 14 + rng() * 26;
      const ry = 6 + rng() * 12;
      ctx.fillStyle = `rgba(148, 84, 42, ${(0.08 + rng() * 0.12).toFixed(2)})`;
      ctx.beginPath();
      ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Чёткая светлая фаска заточки вдоль нижней режущей кромки
    ctx.fillStyle = 'rgba(242, 248, 255, 0.35)';
    ctx.fillRect(0, S * 0.80, S, S * 0.20);
    ctx.strokeStyle = 'rgba(84, 88, 94, 0.45)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, S * 0.80);
    ctx.lineTo(S, S * 0.80);
    ctx.stroke();
    for (let i = 0; i < 75; i++) {
      const x = rng() * S;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.26)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(x, S * 0.80);
      ctx.lineTo(x + 10, S);
      ctx.stroke();
    }
  }, 1, 1);

  // 5. Кованая тёмная воронёная сталь для косовища и хомутов (512x512)
  const forgedGunmetalSteel = makeCanvasTex(512, (ctx, S) => {
    const g = ctx.createLinearGradient(0, 0, S, 0);
    g.addColorStop(0.0, '#444e5a');
    g.addColorStop(0.32, '#5c6978');
    g.addColorStop(0.65, '#4c5764');
    g.addColorStop(1.0, '#3c4550');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, S, S);

    // Продольная шлифовка и следы ковки по металлу
    for (let i = 0; i < 120; i++) {
      const x = rng() * S;
      ctx.strokeStyle = rng() > 0.45
        ? `rgba(210, 226, 244, ${(0.08 + rng() * 0.14).toFixed(2)})`
        : `rgba(24, 30, 38, ${(0.12 + rng() * 0.16).toFixed(2)})`;
      ctx.lineWidth = 1.0 + rng() * 2.2;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + (rng() - 0.5) * 8, S);
      ctx.stroke();
    }
    // Лёгкие поперечные риски-кольца металлообработки
    for (let i = 0; i < 36; i++) {
      const y = rng() * S;
      ctx.strokeStyle = 'rgba(220, 234, 248, 0.08)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(S, y);
      ctx.stroke();
    }
  }, 1, 2);

  // 6. Закалённое сатинированное стальное лезвие с долом и бритвенной фаской (512x512)
  const polishedSteelBlade = makeCanvasTex(512, (ctx, S) => {
    const g = ctx.createLinearGradient(0, 0, 0, S);
    g.addColorStop(0.0, '#485464');
    g.addColorStop(0.24, '#667588');
    g.addColorStop(0.46, '#96a6b8');
    g.addColorStop(0.72, '#c8d4e0');
    g.addColorStop(0.82, '#e8f0f8');
    g.addColorStop(1.0, '#ffffff');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, S, S);

    // Углубление-дол (тёмная закалённая полоса с тонким светлым бликом по краю)
    ctx.fillStyle = 'rgba(42, 52, 66, 0.42)';
    ctx.fillRect(0, S * 0.24, S, S * 0.14);
    ctx.fillStyle = 'rgba(226, 238, 252, 0.35)';
    ctx.fillRect(0, S * 0.38, S, S * 0.03);

    // Сатиновые продольные штрихи полировки
    for (let i = 0; i < 110; i++) {
      const x = rng() * S;
      const y = rng() * S * 0.78;
      const len = 24 + rng() * 68;
      ctx.strokeStyle = rng() > 0.5 ? 'rgba(244, 250, 255, 0.14)' : 'rgba(48, 60, 74, 0.12)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + len, y + (rng() - 0.5) * 2);
      ctx.stroke();
    }

    // Бритвенная светлая кромка заточки с диагональными рисками оселка
    ctx.fillStyle = 'rgba(246, 251, 255, 0.48)';
    ctx.fillRect(0, S * 0.78, S, S * 0.22);
    ctx.strokeStyle = 'rgba(78, 92, 108, 0.55)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, S * 0.78);
    ctx.lineTo(S, S * 0.78);
    ctx.stroke();
    for (let i = 0; i < 85; i++) {
      const x = rng() * S;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.32)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(x, S * 0.78);
      ctx.lineTo(x + 12, S);
      ctx.stroke();
    }
  }, 1, 1);

  // 7. Прошитая кожаная обмотка хвата (256x256)
  const stitchedLeather = makeCanvasTex(256, (ctx, S) => {
    ctx.fillStyle = '#7c4424';
    ctx.fillRect(0, 0, S, S);
    const step = 42;
    for (let y = -S; y < S * 2; y += step) {
      // Тёмный край нахлёста кожаной ленты
      ctx.strokeStyle = '#3c1e0e';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(S, y + S * 0.35);
      ctx.stroke();
      // Светлый валик кожи
      ctx.strokeStyle = '#9e5c34';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(0, y + 10);
      ctx.lineTo(S, y + S * 0.35 + 10);
      ctx.stroke();
      // Шорная строчка нитью вдоль ленты
      ctx.strokeStyle = '#e6c58a';
      ctx.lineWidth = 2.4;
      ctx.setLineDash([7, 6]);
      ctx.beginPath();
      ctx.moveTo(0, y + 19);
      ctx.lineTo(S, y + S * 0.35 + 19);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }, 1, 2);

  // 8. Матовая латунь для болтов, заклёпок и колец (256x256)
  const brushedBrass = makeCanvasTex(256, (ctx, S) => {
    const g = ctx.createLinearGradient(0, 0, S, 0);
    g.addColorStop(0.0, '#b88934');
    g.addColorStop(0.45, '#e2ba5c');
    g.addColorStop(0.80, '#c6983c');
    g.addColorStop(1.0, '#a67928');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, S, S);
    for (let i = 0; i < 45; i++) {
      const y = rng() * S;
      ctx.strokeStyle = rng() > 0.5 ? 'rgba(255, 242, 196, 0.18)' : 'rgba(92, 62, 16, 0.16)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(S, y);
      ctx.stroke();
    }
  }, 1, 1);

  // 9. Промышленная красная эмаль сельхозтехники (лёгкие царапины до металла по краям)
  const farmRedEnamel = makeCanvasTex(256, (ctx, S) => {
    const g = ctx.createLinearGradient(0, 0, S, 0);
    g.addColorStop(0.0, '#9e2620');
    g.addColorStop(0.45, '#c8342b');
    g.addColorStop(0.85, '#b02c24');
    g.addColorStop(1.0, '#881f1a');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, S, S);
    for (let i = 0; i < 42; i++) {
      const x = rng() * S;
      const y = rng() * S;
      const len = 8 + rng() * 24;
      ctx.strokeStyle = rng() > 0.35 ? 'rgba(255, 180, 165, 0.16)' : 'rgba(210, 220, 232, 0.32)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + len, y + (rng() - 0.5) * 4);
      ctx.stroke();
    }
  }, 1, 1);

  // 10. Рифлёная прорезиненная рукоять инструмента (256x256)
  const ribbedGrip = makeCanvasTex(256, (ctx, S) => {
    ctx.fillStyle = '#2d3138';
    ctx.fillRect(0, 0, S, S);
    const step = 16;
    for (let y = 0; y < S; y += step) {
      ctx.fillStyle = '#1d2026';
      ctx.fillRect(0, y, S, 5);
      ctx.fillStyle = '#454c56';
      ctx.fillRect(0, y + 6, S, 4);
    }
    // Диагональная насечка-ромб
    ctx.strokeStyle = 'rgba(20, 22, 26, 0.45)';
    ctx.lineWidth = 2;
    for (let x = -S; x < S * 2; x += 24) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + S * 0.4, S);
      ctx.stroke();
    }
  }, 1, 2);

  // 11. Полированное царское золото с тонкой гравировкой (512x512)
  const royalGoldMetal = makeCanvasTex(512, (ctx, S) => {
    const g = ctx.createLinearGradient(0, 0, S, 0);
    g.addColorStop(0.0, '#b57b18');
    g.addColorStop(0.28, '#f0be3c');
    g.addColorStop(0.52, '#ffe580');
    g.addColorStop(0.76, '#df9e24');
    g.addColorStop(1.0, '#a66e14');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, S, S);
    for (let i = 0; i < 65; i++) {
      const y = rng() * S;
      ctx.strokeStyle = rng() > 0.5 ? 'rgba(255, 250, 215, 0.22)' : 'rgba(116, 66, 8, 0.16)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(S, y);
      ctx.stroke();
    }
    // Деликатный орнамент колосьев/ромбов по золоту
    ctx.strokeStyle = 'rgba(132, 74, 10, 0.24)';
    ctx.lineWidth = 2.2;
    for (let y = 32; y < S; y += 64) {
      for (let x = 32; x < S; x += 64) {
        ctx.beginPath();
        ctx.moveTo(x, y - 16);
        ctx.lineTo(x + 12, y);
        ctx.lineTo(x, y + 16);
        ctx.lineTo(x - 12, y);
        ctx.closePath();
        ctx.stroke();
      }
    }
  }, 1, 1);

  // 12. Золотое парадное лезвие с солнечным градиентом и гравировкой (512x512)
  const ornateGoldBlade = makeCanvasTex(512, (ctx, S) => {
    const g = ctx.createLinearGradient(0, 0, 0, S);
    g.addColorStop(0.0, '#965d10');
    g.addColorStop(0.28, '#d49622');
    g.addColorStop(0.56, '#f6c844');
    g.addColorStop(0.78, '#ffe98c');
    g.addColorStop(1.0, '#fffbe0');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, S, S);

    // Гравированная декоративная полоса с солнечным узором вдоль верхней трети
    ctx.fillStyle = 'rgba(120, 62, 8, 0.28)';
    ctx.fillRect(0, S * 0.22, S, S * 0.13);
    ctx.strokeStyle = 'rgba(255, 238, 160, 0.55)';
    ctx.lineWidth = 2.4;
    for (let x = 0; x < S; x += 36) {
      ctx.beginPath();
      ctx.moveTo(x, S * 0.285);
      ctx.lineTo(x + 18, S * 0.235);
      ctx.lineTo(x + 36, S * 0.285);
      ctx.lineTo(x + 18, S * 0.335);
      ctx.closePath();
      ctx.stroke();
    }
    // Сияющая бритвенная фаска заточки
    ctx.fillStyle = 'rgba(255, 252, 224, 0.52)';
    ctx.fillRect(0, S * 0.78, S, S * 0.22);
    ctx.strokeStyle = 'rgba(168, 108, 18, 0.55)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, S * 0.78);
    ctx.lineTo(S, S * 0.78);
    ctx.stroke();
  }, 1, 1);

  // 13. Царская бордово-рубиновая обмотка с золотым шнуром (256x256)
  const royalCrimsonGrip = makeCanvasTex(256, (ctx, S) => {
    ctx.fillStyle = '#6c1624';
    ctx.fillRect(0, 0, S, S);
    const step = 32;
    for (let i = -S; i < S * 2; i += step) {
      ctx.strokeStyle = '#400a14';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(S, i + S);
      ctx.stroke();

      ctx.strokeStyle = '#f2c144';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, i + 4);
      ctx.lineTo(S, i + S + 4);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(S, i + 4);
      ctx.lineTo(0, i + S + 4);
      ctx.stroke();
    }
  }, 1, 2);

  // 14. Полированное тёмное красное дерево с золотыми каннелюрами (256x256)
  const ebonyShaft = makeCanvasTex(256, (ctx, S) => {
    const g = ctx.createLinearGradient(0, 0, S, 0);
    g.addColorStop(0.0, '#2c1614');
    g.addColorStop(0.45, '#46221e');
    g.addColorStop(0.85, '#341916');
    g.addColorStop(1.0, '#241110');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, S, S);
    for (let x = 16; x < S; x += 32) {
      ctx.strokeStyle = 'rgba(232, 182, 68, 0.32)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, S);
      ctx.stroke();
    }
  }, 1, 2);

  // 15. Корпус электроинструмента (фирменный ярко-оранжево-красный пластик с литейными швами)
  const powerOrangeShell = makeCanvasTex(512, (ctx, S) => {
    const g = ctx.createLinearGradient(0, 0, 0, S);
    g.addColorStop(0.0, '#f26522');
    g.addColorStop(0.45, '#e64d19');
    g.addColorStop(0.85, '#cc3912');
    g.addColorStop(1.0, '#a82a0c');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, S, S);
    // Тонкие литейные стыки корпуса и лёгкий матовый глянец
    ctx.strokeStyle = 'rgba(72, 16, 4, 0.35)';
    ctx.lineWidth = 4;
    ctx.strokeRect(18, 18, S - 36, S - 36);
    ctx.fillStyle = 'rgba(255, 220, 175, 0.16)';
    ctx.fillRect(0, S * 0.12, S, S * 0.10);
    for (let i = 0; i < 45; i++) {
      const x = rng() * S;
      const y = rng() * S;
      ctx.strokeStyle = 'rgba(255, 224, 192, 0.14)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + 12 + rng() * 24, y + (rng() - 0.5) * 4);
      ctx.stroke();
    }
  }, 1, 1);

  // 16. Сатинированный шлифованный алюминий для штанги и редуктора (256x256)
  const brushedAluminum = makeCanvasTex(256, (ctx, S) => {
    const g = ctx.createLinearGradient(0, 0, S, 0);
    g.addColorStop(0.0, '#aeb9c4');
    g.addColorStop(0.35, '#dce5ee');
    g.addColorStop(0.65, '#c2ccd6');
    g.addColorStop(1.0, '#9ba6b2');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, S, S);
    for (let i = 0; i < 60; i++) {
      const x = rng() * S;
      ctx.strokeStyle = rng() > 0.5 ? 'rgba(255, 255, 255, 0.22)' : 'rgba(60, 72, 86, 0.14)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, S);
      ctx.stroke();
    }
  }, 1, 2);

  // 17. Жёлто-чёрная предупреждающая полоса безопасности (256x256)
  const hazardDecal = makeCanvasTex(256, (ctx, S) => {
    ctx.fillStyle = '#f8c828';
    ctx.fillRect(0, 0, S, S);
    ctx.fillStyle = '#202226';
    const step = 48;
    for (let x = -S; x < S * 2; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + 22, 0);
      ctx.lineTo(x + 22 + S * 0.55, S);
      ctx.lineTo(x + S * 0.55, S);
      ctx.closePath();
      ctx.fill();
    }
  }, 2, 1);

  // 18. Вентиляционная решётка охлаждения электромотора (256x256)
  const motorVentGrille = makeCanvasTex(256, (ctx, S) => {
    ctx.fillStyle = '#2c3038';
    ctx.fillRect(0, 0, S, S);
    for (let y = 18; y < S - 18; y += 26) {
      ctx.fillStyle = '#14161a';
      ctx.fillRect(20, y, S - 40, 14);
      ctx.fillStyle = '#4a505c';
      ctx.fillRect(20, y + 14, S - 40, 4);
    }
  }, 1, 1);

  // 19. Натуральная пробка для рукоятки удилища (256x256)
  const corkGrip = makeCanvasTex(256, (ctx, S) => {
    ctx.fillStyle = '#cfa062';
    ctx.fillRect(0, 0, S, S);
    for (let i = 0; i < 420; i++) {
      const x = rng() * S;
      const y = rng() * S;
      const w = 3 + rng() * 11;
      const h = 2 + rng() * 6;
      const r = rng();
      ctx.fillStyle = r > 0.62 ? 'rgba(116, 68, 28, 0.36)' : (r > 0.3 ? 'rgba(236, 198, 134, 0.34)' : 'rgba(158, 102, 46, 0.32)');
      ctx.fillRect(x, y, w, h);
    }
    // Кольца склейки пробковых дисков
    ctx.strokeStyle = 'rgba(92, 52, 20, 0.35)';
    ctx.lineWidth = 2;
    for (let y = 32; y < S; y += 32) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(S, y);
      ctx.stroke();
    }
  }, 1, 2);

  // 20. Комбинированный бланк удилища (лакированный карбон + тёплые золотистые кольца обмотки)
  const bambooCarbonBlank = makeCanvasTex(256, (ctx, S) => {
    const g = ctx.createLinearGradient(0, 0, S, 0);
    g.addColorStop(0.0, '#184e58');
    g.addColorStop(0.38, '#267684');
    g.addColorStop(0.72, '#1d5d68');
    g.addColorStop(1.0, '#133e46');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, S, S);
    // Диагональное переплетение карбонового волокна
    ctx.strokeStyle = 'rgba(154, 232, 244, 0.16)';
    ctx.lineWidth = 2;
    for (let y = -S; y < S * 2; y += 18) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(S, y + S * 0.45);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(10, 28, 34, 0.22)';
    for (let y = -S; y < S * 2; y += 18) {
      ctx.beginPath();
      ctx.moveTo(S, y);
      ctx.lineTo(0, y + S * 0.45);
      ctx.stroke();
    }
  }, 1, 4);

  // 21. Плетёная бирюзовая леска на шпуле катушки (128x128)
  const braidedLine = makeCanvasTex(128, (ctx, S) => {
    ctx.fillStyle = '#36c2d6';
    ctx.fillRect(0, 0, S, S);
    for (let y = 0; y < S; y += 4) {
      ctx.fillStyle = y % 8 === 0 ? '#1c8ea0' : '#7ae8f6';
      ctx.fillRect(0, y, S, 2);
    }
  }, 2, 3);

  return {
    carvedOakWood,
    lightBirchWood,
    hempRope,
    rusticIronBlade,
    forgedGunmetalSteel,
    polishedSteelBlade,
    stitchedLeather,
    brushedBrass,
    farmRedEnamel,
    ribbedGrip,
    royalGoldMetal,
    ornateGoldBlade,
    royalCrimsonGrip,
    ebonyShaft,
    powerOrangeShell,
    brushedAluminum,
    hazardDecal,
    motorVentGrille,
    corkGrip,
    bambooCarbonBlank,
    braidedLine
  };
}

/**
 * Создаёт изогнутый цилиндр с переменным радиусом вдоль кривой (для живого резного косовища).
 */
function buildTaperedCurveGeometry(curve, tubularSegs, radialSegs, radiusFn) {
  const frames = curve.computeFrenetFrames(tubularSegs, false);
  const positions = [];
  const normals = [];
  const uvs = [];
  const indices = [];
  const P = new THREE.Vector3();
  const N = new THREE.Vector3();
  const B = new THREE.Vector3();
  const v = new THREE.Vector3();

  for (let i = 0; i <= tubularSegs; i++) {
    const u = i / tubularSegs;
    curve.getPointAt(u, P);
    N.copy(frames.normals[i]);
    B.copy(frames.binormals[i]);
    const rBase = radiusFn(u);

    for (let j = 0; j <= radialSegs; j++) {
      const theta = (j / radialSegs) * Math.PI * 2;
      const sin = Math.sin(theta);
      const cos = -Math.cos(theta);
      // Лёгкая ручная огранка рубанком (живой силуэт без идеального пластика)
      const facet = 1.0 + 0.045 * Math.sin(theta * 5 + u * 8.0);
      const r = rBase * facet;

      v.x = cos * N.x + sin * B.x;
      v.y = cos * N.y + sin * B.y;
      v.z = cos * N.z + sin * B.z;
      v.normalize();

      positions.push(P.x + r * v.x, P.y + r * v.y, P.z + r * v.z);
      normals.push(v.x, v.y, v.z);
      uvs.push(j / radialSegs, u * 3.0);
    }
  }

  const stride = radialSegs + 1;
  for (let i = 0; i < tubularSegs; i++) {
    for (let j = 0; j < radialSegs; j++) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = (i + 1) * stride + (j + 1);
      const d = i * stride + (j + 1);
      indices.push(a, b, d, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  return geo;
}

/**
 * Детализированная модель «Деревянная коса» (Tier 0).
 * По умолчанию собрана в чистом локальном пространстве косы (рукоять вертикально-наклонно),
 * идеально подходит как для FirstPersonRig, так и для 3D-превью.
 */
function normalizeExtrudeUVs(geo, swapUV = false) {
  geo.computeBoundingBox();
  const bb = geo.boundingBox;
  const dx = Math.max(1e-5, bb.max.x - bb.min.x);
  const dy = Math.max(1e-5, bb.max.y - bb.min.y);
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  if (!pos || !uv) return geo;
  for (let i = 0; i < pos.count; i++) {
    const u = (pos.getX(i) - bb.min.x) / dx;
    const v = (pos.getY(i) - bb.min.y) / dy;
    if (swapUV) uv.setXY(i, v, u * 0.65);
    else uv.setXY(i, u, v);
  }
  uv.needsUpdate = true;
  return geo;
}

export function buildWoodenScythe420(makeMat, textures, options = {}) {
  const tex = textures?.tools420 || textures || {};
  const g = new THREE.Group();
  g.name = 'WoodenScythe420';

  const matOak = makeMat({ color: 0xffffff, map: tex.carvedOakWood || null });
  if (!tex.carvedOakWood) matOak.color.setHex(0x9a6232);

  const matDarkOak = makeMat({ color: 0xbf8c5e, map: tex.carvedOakWood || null });
  const matBirch = makeMat({ color: 0xffffff, map: tex.lightBirchWood || null });
  if (!tex.lightBirchWood) matBirch.color.setHex(0xdcb47a);

  const matRope = makeMat({ color: 0xffffff, map: tex.hempRope || null });
  if (!tex.hempRope) matRope.color.setHex(0xc8a368);

  const matIron = makeMat({ color: 0xffffff, map: tex.rusticIronBlade || null, rimColor: 0xe6d6c3, rimStrength: 0.35 });
  if (!tex.rusticIronBlade) matIron.color.setHex(0x8c847c);

  const matDarkIron = makeMat({ color: 0x3b3532 });

  // === 1. ИЗОГНУТОЕ РЕЗНОЕ ДЕРЕВЯННОЕ КОСОВИЩЕ (SNATH) ===
  const snathCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.06, -0.76, 0.04),  // пятка-навершие снизу
    new THREE.Vector3(0.02, -0.34, 0.01),  // нижний хват
    new THREE.Vector3(-0.04, 0.08, -0.02), // середина (узел боковой ручки)
    new THREE.Vector3(-0.02, 0.48, 0.01),  // верхний изгиб
    new THREE.Vector3(0.04, 0.80, 0.00)    // узел крепления лезвия
  ]);
  const snathGeo = buildTaperedCurveGeometry(snathCurve, 26, 12, (u) => {
    // Утолщение в узлах крепления и лёгкое сужение к середине
    const base = 0.030 + 0.005 * Math.sin(u * Math.PI);
    const topFlare = u > 0.85 ? (u - 0.85) * 0.055 : 0;
    const botFlare = u < 0.12 ? (0.12 - u) * 0.045 : 0;
    return base + topFlare + botFlare;
  });
  const snathMesh = new THREE.Mesh(snathGeo, matOak);
  g.add(snathMesh);

  // Торцевая резная заглушка снизу (светлый срез дерева + фаска)
  const botPt = snathCurve.getPointAt(0);
  const buttCap = new THREE.Mesh(new THREE.CylinderGeometry(0.037, 0.031, 0.045, 12), matDarkOak);
  buttCap.position.copy(botPt).add(new THREE.Vector3(0.004, -0.018, 0.002));
  buttCap.rotation.z = -0.10;
  g.add(buttCap);
  const buttEndGrain = new THREE.Mesh(new THREE.CylinderGeometry(0.029, 0.029, 0.008, 12), matBirch);
  buttEndGrain.position.copy(botPt).add(new THREE.Vector3(0.006, -0.042, 0.003));
  buttEndGrain.rotation.z = -0.10;
  g.add(buttEndGrain);

  // Резная верхушка косовища над узлом лезвия (выступающий деревянный шип)
  const topPt = snathCurve.getPointAt(1);
  const topTenon = new THREE.Mesh(new THREE.CylinderGeometry(0.030, 0.039, 0.065, 10), matOak);
  topTenon.position.copy(topPt).add(new THREE.Vector3(0.008, 0.028, 0));
  topTenon.rotation.z = -0.15;
  g.add(topTenon);
  const topCutFace = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.008, 10), matBirch);
  topCutFace.position.copy(topPt).add(new THREE.Vector3(0.013, 0.061, 0));
  topCutFace.rotation.z = -0.15;
  g.add(topCutFace);

  // Два живых деревянных сучка-наплыва на стволе косовища
  const knot1 = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.019, 0.026, 8), matDarkOak);
  knot1.position.set(-0.044, -0.16, 0.024);
  knot1.rotation.set(0.4, 0.2, 1.25);
  g.add(knot1);
  const knot1Cap = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.006, 8), matBirch);
  knot1Cap.position.set(-0.055, -0.155, 0.029);
  knot1Cap.rotation.copy(knot1.rotation);
  g.add(knot1Cap);

  const knot2 = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.017, 0.022, 8), matDarkOak);
  knot2.position.set(0.012, 0.34, -0.028);
  knot2.rotation.set(-1.15, 0.1, -0.3);
  g.add(knot2);

  // === 2. НИЖНЯЯ ОБМОТКА ПЕНЬКОВОЙ ВЕРЁВКОЙ (ХВАТ) ===
  for (let i = 0; i < 6; i++) {
    const u = 0.15 + i * 0.024;
    const p = snathCurve.getPointAt(u);
    const coil = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.0085, 8, 16), matRope);
    coil.position.copy(p);
    coil.rotation.x = Math.PI * 0.5 + (i % 2 === 0 ? 0.07 : -0.07);
    coil.rotation.y = 0.1;
    g.add(coil);
  }

  // === 3. БОКОВАЯ ТОКАРНАЯ ДЕРЕВЯННАЯ РУКОЯТКА («РУЧКА-КОСТЫЛЬ») С ШКАНТОМ И ОБМОТКОЙ ===
  const gripBase = snathCurve.getPointAt(0.51);
  const gripGroup = new THREE.Group();
  gripGroup.position.copy(gripBase);

  // Деревянный хомут-муфта на косовище (вырезан из светлой берёзы)
  const collarBlock = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.048, 0.095, 10), matDarkOak);
  collarBlock.rotation.z = 0.08;
  gripGroup.add(collarBlock);

  // Втулка-усиление для боковой рукоятки
  const socketBlock = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.068, 0.064), matOak);
  socketBlock.position.set(-0.038, 0.0, 0.015);
  gripGroup.add(socketBlock);

  // Токарная боковая ручка (LatheGeometry с эргономичным утолщением и шейкой)
  const handlePts = [
    new THREE.Vector2(0.002, 0.00),
    new THREE.Vector2(0.024, 0.00),
    new THREE.Vector2(0.022, 0.04),
    new THREE.Vector2(0.029, 0.10),
    new THREE.Vector2(0.031, 0.16),
    new THREE.Vector2(0.025, 0.21),
    new THREE.Vector2(0.032, 0.235),
    new THREE.Vector2(0.028, 0.255),
    new THREE.Vector2(0.002, 0.262)
  ];
  const sideHandle = new THREE.Mesh(new THREE.LatheGeometry(handlePts, 14), matBirch);
  sideHandle.rotation.z = Math.PI * 0.46;
  sideHandle.rotation.y = -0.22;
  sideHandle.position.set(-0.04, 0.0, 0.018);
  gripGroup.add(sideHandle);

  // Выступающий деревянный шкант (гвоздь-нагель), фиксирующий ручку в муфте
  const dowelPin = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.008, 0.092, 8), matBirch);
  dowelPin.rotation.x = Math.PI * 0.5;
  dowelPin.position.set(-0.052, 0.0, 0.015);
  gripGroup.add(dowelPin);

  // Обмотка пеньковой верёвкой сверху и снизу муфты
  for (const dy of [-0.052, 0.052]) {
    const rCoil = new THREE.Mesh(new THREE.TorusGeometry(0.040, 0.009, 8, 16), matRope);
    rCoil.position.set(0, dy, 0);
    rCoil.rotation.x = Math.PI * 0.5;
    gripGroup.add(rCoil);
  }
  g.add(gripGroup);

  // === 4. ДЕРЕВЯННЫЙ КЛИНОВОЙ УЗЕЛ КРЕПЛЕНИЯ ЛЕЗВИЯ (ПЯТКА КОСЫ) ===
  const headGroup = new THREE.Group();
  headGroup.position.copy(topPt).add(new THREE.Vector3(-0.006, -0.042, 0));

  // Массивный резной дубовый блок-колодка
  const headBlock = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.135, 0.092), matDarkOak);
  headBlock.position.set(-0.015, 0.0, 0);
  headBlock.rotation.z = -0.10;
  headGroup.add(headBlock);

  // Два вбитых деревянных клина из светлой берёзы (выступают из дубовой колодки — сразу видно клиновую сборку!)
  const wedge1 = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.024, 0.115, 4), matBirch);
  wedge1.scale.set(1.0, 1.0, 1.45);
  wedge1.position.set(0.046, 0.052, 0.016);
  wedge1.rotation.set(0.10, 0.25, -0.46);
  headGroup.add(wedge1);

  const wedge2 = new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.021, 0.098, 4), matBirch);
  wedge2.scale.set(1.0, 1.0, 1.35);
  wedge2.position.set(-0.068, -0.036, 0.012);
  wedge2.rotation.set(-0.12, 0.20, 0.56);
  headGroup.add(wedge2);

  // Кованый железный хомут-обруч вокруг колодки с заклёпками
  const ironBand = new THREE.Mesh(new THREE.BoxGeometry(0.126, 0.032, 0.102), matDarkIron);
  ironBand.position.set(-0.015, -0.022, 0);
  ironBand.rotation.z = -0.10;
  headGroup.add(ironBand);

  for (const rz of [-0.053, 0.053]) {
    for (const rx of [-0.045, 0.018]) {
      const rivet = new THREE.Mesh(new THREE.SphereGeometry(0.0085, 8, 6), matIron);
      rivet.position.set(rx, -0.022, rz);
      headGroup.add(rivet);
    }
  }

  // Крестообразная пеньковая перевязка узла (показывает ручную крестьянскую сборку)
  for (let k = 0; k < 3; k++) {
    const diag1 = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.0085, 8, 18), matRope);
    diag1.position.set(-0.012, 0.012 + (k - 1) * 0.012, 0);
    diag1.rotation.set(Math.PI * 0.42, 0.45, 0.48);
    headGroup.add(diag1);

    const diag2 = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.0085, 8, 18), matRope);
    diag2.position.set(-0.012, 0.012 + (k - 1) * 0.012, 0);
    diag2.rotation.set(Math.PI * 0.42, -0.45, -0.48);
    headGroup.add(diag2);
  }

  // === 5. ИЗОГНУТОЕ ЛЕЗВИЕ С ДЕРЕВЯННОЙ НАКЛАДКОЙ-ОБУШКОМ НА НАГЕЛЯХ ===
  const bladeGroup = new THREE.Group();
  bladeGroup.position.set(-0.045, 0.018, 0.0);
  bladeGroup.rotation.set(0.0, 0.06, 0.08);

  // Резная деревянная накладка-усилитель вдоль обушка лезвия (крепится 3 деревянными штифтами!)
  const spineShape = new THREE.Shape();
  spineShape.moveTo(0.02, 0.028);
  spineShape.quadraticCurveTo(-0.24, 0.072, -0.50, 0.010);
  spineShape.lineTo(-0.48, -0.012);
  spineShape.quadraticCurveTo(-0.23, 0.042, 0.02, 0.002);
  spineShape.closePath();
  const spineGeo = new THREE.ExtrudeGeometry(spineShape, {
    depth: 0.026,
    bevelEnabled: true,
    bevelThickness: 0.005,
    bevelSize: 0.004,
    bevelSegments: 2
  });
  spineGeo.translate(0, 0, -0.013);
  normalizeExtrudeUVs(spineGeo, true);
  const woodSpine = new THREE.Mesh(spineGeo, matOak);
  bladeGroup.add(woodSpine);

  // 3 светлых деревянных штифта вдоль деревянного обушка
  for (const [px, py] of [[-0.08, 0.032], [-0.22, 0.048], [-0.37, 0.032]]) {
    const peg = new THREE.Mesh(new THREE.CylinderGeometry(0.0075, 0.0075, 0.038, 8), matBirch);
    peg.rotation.x = Math.PI * 0.5;
    peg.position.set(px, py, 0);
    bladeGroup.add(peg);
  }

  // Само кованое изогнутое лезвие (с лёгкой щербинкой и острой дугой)
  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(0.02, 0.016);
  bladeShape.quadraticCurveTo(-0.30, 0.068, -0.66, -0.022);
  bladeShape.quadraticCurveTo(-0.80, -0.065, -0.88, -0.145);
  bladeShape.quadraticCurveTo(-0.74, -0.118, -0.58, -0.082);
  // Маленькая зазубринка на старом лезвии
  bladeShape.lineTo(-0.44, -0.058);
  bladeShape.lineTo(-0.425, -0.046);
  bladeShape.lineTo(-0.405, -0.054);
  bladeShape.quadraticCurveTo(-0.22, -0.030, -0.02, -0.068);
  bladeShape.closePath();

  const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, {
    depth: 0.011,
    bevelEnabled: true,
    bevelThickness: 0.003,
    bevelSize: 0.003,
    bevelSegments: 2
  });
  bladeGeo.translate(0, 0, -0.0055);
  normalizeExtrudeUVs(bladeGeo, false);
  const bladeMesh = new THREE.Mesh(bladeGeo, matIron);
  bladeGroup.add(bladeMesh);

  headGroup.add(bladeGroup);
  g.add(headGroup);

  if (options.includeHand) {
    const gloveMat = makeMat({ color: 0xc97b40 });
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.056, 10, 8), gloveMat);
    hand.scale.set(1.05, 0.88, 1.18);
    hand.position.copy(gripBase).add(new THREE.Vector3(-0.15, 0.01, 0.02));
    g.add(hand);
  }

  return g;
}


/**
 * Детализированная модель «Стальная коса» (Tier 1) — v2.
 * Совершенно другой силуэт и инженерия по сравнению с деревянной косой:
 * - Угловатая сварная трубчатая рама из воронёной стали с верхней ферменной балкой
 * - Регулировочная перфорированная рейка + эргономичная D-образная дуговая рукоять
 * - Красные эмалированные промышленные хомуты-зажимы и стальной талреп-натяжитель
 * - Агрессивное широкое лезвие с вентиляционными прорезями, гардой пятки и болтовым креплением
 */
export function buildSteelScythe420(makeMat, textures, options = {}) {
  const tex = textures?.tools420 || textures || {};
  const g = new THREE.Group();
  g.name = 'SteelScythe420';

  const matSteel = makeMat({ color: 0xffffff, map: tex.forgedGunmetalSteel || null, rimColor: 0xd4e6f8, rimStrength: 0.38 });
  if (!tex.forgedGunmetalSteel) matSteel.color.setHex(0x526070);

  const matBrightSteel = makeMat({ color: 0xe2ecf6, map: tex.forgedGunmetalSteel || null, rimColor: 0xffffff, rimStrength: 0.42 });
  const matDarkSteel = makeMat({ color: 0x627082, map: tex.forgedGunmetalSteel || null });

  const matBlade = makeMat({ color: 0xffffff, map: tex.polishedSteelBlade || null, rimColor: 0xf0f8ff, rimStrength: 0.48 });
  if (!tex.polishedSteelBlade) matBlade.color.setHex(0xd0dce8);

  const matRedClamp = makeMat({ color: 0xffffff, map: tex.farmRedEnamel || null, rimColor: 0xffb8a8, rimStrength: 0.25 });
  if (!tex.farmRedEnamel) matRedClamp.color.setHex(0xc43228);

  const matGrip = makeMat({ color: 0xffffff, map: tex.ribbedGrip || null });
  if (!tex.ribbedGrip) matGrip.color.setHex(0x2e3238);

  const matBrass = makeMat({ color: 0xffffff, map: tex.brushedBrass || null });
  if (!tex.brushedBrass) matBrass.color.setHex(0xd8aa4c);

  // Вспомогательная функция для прямых стальных труб между двумя точками
  const addTube = (p1, p2, r1, r2, mat, segs = 12, parent = g) => {
    const dir = new THREE.Vector3().subVectors(p2, p1);
    const len = dir.length();
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r2, r1, len, segs), mat);
    m.position.copy(p1).addScaledVector(dir, 0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
    parent.add(m);
    return m;
  };

  // === 1. УГЛОВАТАЯ ПРОМЫШЛЕННАЯ СТАЛЬНАЯ РАМА (3 СВАРНЫХ КОЛЕНА + УСИЛИТЕЛЬНАЯ ФЕРМА) ===
  const P0 = new THREE.Vector3(0.10, -0.78, 0.02);  // нижний упор-противовес
  const P1 = new THREE.Vector3(0.06, -0.26, 0.00);  // нижний гибочный узел
  const P2 = new THREE.Vector3(-0.04, 0.26, 0.00);  // средний узел (рейка D-ручки)
  const P3 = new THREE.Vector3(0.05, 0.78, 0.00);   // верхний узел крепления головы лезвия

  addTube(P0, P1, 0.025, 0.025, matSteel, 12);
  addTube(P1, P2, 0.026, 0.026, matSteel, 12);
  addTube(P2, P3, 0.027, 0.029, matSteel, 12);

  // Сварные коленчатые муфты в местах изгиба трубы (подчёркивают угловатую стальную конструкцию)
  for (const [pt, colMat] of [[P1, matRedClamp], [P2, matDarkSteel]]) {
    const joint = new THREE.Mesh(new THREE.SphereGeometry(0.032, 12, 10), colMat);
    joint.position.copy(pt);
    g.add(joint);
  }

  // Вторая параллельная труба-ферма вдоль верхней половины (двухтрубная силовая секция!)
  const T_bot = new THREE.Vector3(0.03, 0.24, 0.00);
  const T_top = new THREE.Vector3(0.115, 0.68, 0.00);
  addTube(T_bot, T_top, 0.014, 0.014, matBrightSteel, 10);
  addTube(P2, T_bot, 0.015, 0.015, matDarkSteel, 8);
  addTube(new THREE.Vector3(0.005, 0.52, 0), new THREE.Vector3(0.072, 0.46, 0), 0.012, 0.012, matDarkSteel, 8);
  addTube(P3, T_top, 0.016, 0.016, matRedClamp, 8);

  // Нижний рифлёный хват + массивный гранёный стальной противовес на пятке
  const gripBot = P0.clone().lerp(P1, 0.14);
  const gripTop = P0.clone().lerp(P1, 0.78);
  addTube(gripBot, gripTop, 0.034, 0.034, matGrip, 14);
  for (const gp of [gripBot, gripTop]) {
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.037, 0.037, 0.020, 12), matRedClamp);
    ring.position.copy(gp);
    ring.rotation.z = 0.08;
    g.add(ring);
  }
  const pommelHex = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.044, 0.075, 6), matDarkSteel);
  pommelHex.position.copy(P0).add(new THREE.Vector3(0.004, -0.025, 0));
  pommelHex.rotation.z = 0.08;
  g.add(pommelHex);
  const pommelTip = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.034, 0.026, 6), matBrightSteel);
  pommelTip.position.copy(P0).add(new THREE.Vector3(0.008, -0.074, 0));
  pommelTip.rotation.z = 0.08;
  g.add(pommelTip);

  // === 2. РЕГУЛИРОВОЧНАЯ РЕЙКА + ЭРГОНОМИЧНАЯ D-ОБРАЗНАЯ ДУГОВАЯ РУКОЯТЬ ===
  const railCenter = P1.clone().lerp(P2, 0.62);
  const railGroup = new THREE.Group();
  railGroup.position.copy(railCenter);
  railGroup.rotation.z = 0.18;

  // Красный скользящий хомут-каретка на основной трубе
  const carriage = new THREE.Mesh(new THREE.BoxGeometry(0.076, 0.155, 0.068), matRedClamp);
  carriage.position.set(-0.005, 0, 0);
  railGroup.add(carriage);

  // Два стальных стяжных болта с барашком-фиксатором
  for (const dy of [-0.045, 0.045]) {
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.010, 0.086, 6), matBrightSteel);
    b.rotation.x = Math.PI * 0.5;
    b.position.set(0.008, dy, 0);
    railGroup.add(b);
  }

  // Выступающая D-образная защитная дуга-рукоять (абсолютно уникальный силуэт!)
  const dTop0 = new THREE.Vector3(-0.035, 0.055, 0.00);
  const dTop1 = new THREE.Vector3(-0.225, 0.095, 0.02);
  const dBot0 = new THREE.Vector3(-0.035, -0.055, 0.00);
  const dBot1 = new THREE.Vector3(-0.210, -0.085, 0.02);

  addTube(dTop0, dTop1, 0.015, 0.014, matBrightSteel, 10, railGroup);
  addTube(dBot0, dBot1, 0.015, 0.014, matBrightSteel, 10, railGroup);
  // Внешняя вертикальная рукоятка D-дуги с толстой рифлёной накладкой
  addTube(dTop1, dBot1, 0.016, 0.016, matDarkSteel, 10, railGroup);
  const dGripA = dTop1.clone().lerp(dBot1, 0.14);
  const dGripB = dTop1.clone().lerp(dBot1, 0.86);
  addTube(dGripA, dGripB, 0.027, 0.027, matGrip, 12, railGroup);
  // Угловые косынки D-дуги
  for (const corner of [dTop1, dBot1]) {
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 8), matRedClamp);
    cap.position.copy(corner);
    railGroup.add(cap);
  }
  g.add(railGroup);

  // === 3. УСИЛЕННЫЙ СТАЛЬНОЙ УЗЕЛ ГОЛОВЫ + ТАЛРЕП-НАТЯЖИТЕЛЬ ===
  const headGroup = new THREE.Group();
  headGroup.position.copy(P3);

  // Массивный угловатый стальной корпус-кронштейн (срезанный многогранник)
  const headHousing = new THREE.Mesh(new THREE.BoxGeometry(0.165, 0.125, 0.072), matDarkSteel);
  headHousing.position.set(-0.032, -0.015, 0);
  headHousing.rotation.z = -0.10;
  headGroup.add(headHousing);

  // Красная накладная крышка редуктора/зажима пятки с 3 стальными болтами
  const redCapPlate = new THREE.Mesh(new THREE.BoxGeometry(0.142, 0.076, 0.084), matRedClamp);
  redCapPlate.position.set(-0.038, -0.008, 0);
  redCapPlate.rotation.z = -0.10;
  headGroup.add(redCapPlate);

  for (const [bx, by] of [[-0.088, 0.012], [-0.036, -0.022], [0.012, 0.010]]) {
    const hex = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.100, 6), matBrightSteel);
    hex.rotation.x = Math.PI * 0.5;
    hex.position.set(bx, by, 0);
    headGroup.add(hex);
  }

  // Верхний защитный шип-гарда на голове косы
  const crownFin = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.034, 0.068, 6), matBrightSteel);
  crownFin.position.set(0.012, 0.068, 0);
  crownFin.rotation.z = -0.16;
  headGroup.add(crownFin);

  // Инженерный талреп-натяжитель (резьбовая стяжка с центральной гайкой) от трубы к пятке лезвия
  const tbStart = P2.clone().lerp(P3, 0.56).sub(headGroup.position);
  const tbEnd = new THREE.Vector3(-0.34, -0.028, 0.0);
  addTube(tbStart, tbEnd, 0.010, 0.010, matBrightSteel, 8, headGroup);
  // Центральная шестигранная муфта талрепа (латунь)
  const tbMid = tbStart.clone().lerp(tbEnd, 0.5);
  const tbDir = new THREE.Vector3().subVectors(tbEnd, tbStart).normalize();
  const tbNut = new THREE.Mesh(new THREE.CylinderGeometry(0.020, 0.020, 0.072, 6), matBrass);
  tbNut.position.copy(tbMid);
  tbNut.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tbDir);
  headGroup.add(tbNut);
  // Хомут крепления талрепа на трубе косовища
  const pipeDir = new THREE.Vector3().subVectors(P3, P2).normalize();
  const tbClamp = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.044, 12), matRedClamp);
  tbClamp.position.copy(tbStart);
  tbClamp.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), pipeDir);
  headGroup.add(tbClamp);

  // === 4. АГРЕССИВНОЕ ПРОМЫШЛЕННОЕ СТАЛЬНОЕ ЛЕЗВИЕ С ПРОРЕЗЯМИ И УГЛОВАТОЙ ПЯТКОЙ ===
  const bladeGroup = new THREE.Group();
  bladeGroup.position.set(-0.065, 0.008, 0.0);
  bladeGroup.rotation.set(0.0, 0.04, 0.05);

  // Мощная ступенчатая стальная шина-обух с болтами
  const spineShape = new THREE.Shape();
  spineShape.moveTo(0.02, 0.036);
  spineShape.lineTo(-0.34, 0.095);
  spineShape.lineTo(-0.76, 0.012);
  spineShape.lineTo(-0.74, -0.010);
  spineShape.lineTo(-0.34, 0.062);
  spineShape.lineTo(0.02, 0.008);
  spineShape.closePath();
  const spineGeo = new THREE.ExtrudeGeometry(spineShape, {
    depth: 0.024,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.003,
    bevelSegments: 2
  });
  spineGeo.translate(0, 0, -0.012);
  normalizeExtrudeUVs(spineGeo, true);
  bladeGroup.add(new THREE.Mesh(spineGeo, matDarkSteel));

  // Болты крепления шины-обуха + красная маркерная полоса на обухе
  for (const [rx, ry] of [[-0.09, 0.038], [-0.26, 0.068], [-0.46, 0.058], [-0.64, 0.024]]) {
    const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.0085, 0.0085, 0.034, 6), matBrightSteel);
    bolt.rotation.x = Math.PI * 0.5;
    bolt.position.set(rx, ry, 0);
    bladeGroup.add(bolt);
  }

  // Широкое стремительное лезвие с агрессивным угловатым выступом у пятки и двумя сквозными отверстиями облегчения!
  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(0.02, 0.020);
  bladeShape.lineTo(-0.34, 0.078);
  bladeShape.quadraticCurveTo(-0.76, 0.015, -1.04, -0.175); // длинный хищный клюв-остриё
  bladeShape.quadraticCurveTo(-0.82, -0.130, -0.58, -0.075);
  bladeShape.lineTo(-0.24, -0.042);
  bladeShape.lineTo(-0.18, -0.088); // технологический уступ-гарда у пятки
  bladeShape.lineTo(-0.02, -0.088);
  bladeShape.closePath();

  // Два овальных отверстия-выреза облегчения в теле стального лезвия (сразу отличает его от кованого кустарного!)
  for (const [hx, hy, rx, ry] of [[-0.17, 0.002, 0.045, 0.016], [-0.34, 0.018, 0.055, 0.017]]) {
    const hole = new THREE.Path();
    hole.absellipse(hx, hy, rx, ry, 0, Math.PI * 2, true, 0.14);
    bladeShape.holes.push(hole);
  }

  const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, {
    depth: 0.011,
    bevelEnabled: true,
    bevelThickness: 0.003,
    bevelSize: 0.003,
    bevelSegments: 2
  });
  bladeGeo.translate(0, 0, -0.0055);
  normalizeExtrudeUVs(bladeGeo, false);
  bladeGroup.add(new THREE.Mesh(bladeGeo, matBlade));

  headGroup.add(bladeGroup);
  g.add(headGroup);

  if (options.includeHand) {
    const gloveMat = makeMat({ color: 0xc97b40 });
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.056, 10, 8), gloveMat);
    hand.scale.set(1.05, 0.88, 1.18);
    hand.position.copy(railCenter).add(new THREE.Vector3(-0.22, 0.0, 0.02));
    g.add(hand);
  }

  return g;
}


/**
 * Детализированная модель «Двойная золотая коса» (Tier 2).
 * Царская парадная сборка с уникальным двойным серповидным силуэтом:
 * - Полированное древко из тёмного красного дерева с золотыми кольцами и рубиновым хватом
 * - ДВА соосных разнесённых золотых лезвия-серпа (основное верхнее + нижнее парное),
 *   объединённых крылатым солнечным медальоном с сияющим янтарным самоцветом
 * - Заднее золотое перо-противовес (гребень колоса) и боковая рукоять с золотой гардой-лепестком
 */
export function buildGoldenScythe420(makeMat, textures, options = {}) {
  const tex = textures?.tools420 || textures || {};
  const g = new THREE.Group();
  g.name = 'GoldenScythe420';

  const matGold = makeMat({ color: 0xffffff, map: tex.royalGoldMetal || null, rimColor: 0xfff5c0, rimStrength: 0.45 });
  if (!tex.royalGoldMetal) matGold.color.setHex(0xf0bd38);

  const matDeepGold = makeMat({ color: 0xd49a28, map: tex.royalGoldMetal || null, rimColor: 0xffe48c, rimStrength: 0.35 });

  const matBlade = makeMat({ color: 0xffffff, map: tex.ornateGoldBlade || null, rimColor: 0xfffbe0, rimStrength: 0.55 });
  if (!tex.ornateGoldBlade) matBlade.color.setHex(0xf8cf50);

  const matEbony = makeMat({ color: 0xffffff, map: tex.ebonyShaft || null, rimColor: 0xc47b48, rimStrength: 0.25 });
  if (!tex.ebonyShaft) matEbony.color.setHex(0x3c1d1a);

  const matCrimson = makeMat({ color: 0xffffff, map: tex.royalCrimsonGrip || null });
  if (!tex.royalCrimsonGrip) matCrimson.color.setHex(0x781828);

  const matSunGem = makeMat({ color: 0xffae22, emissive: 0xff7700, emissiveIntensity: 0.45, rimColor: 0xfff6b8, rimStrength: 0.65 });

  // === 1. ИЗЯЩНОЕ ЦАРСКОЕ ДРЕВКО ИЗ ТЁМНОГО ДЕРЕВА С ЗОЛОТЫМИ КОЛЬЦАМИ ===
  const snathCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.04, -0.82, 0.02),
    new THREE.Vector3(0.01, -0.34, 0.005),
    new THREE.Vector3(-0.02, 0.14, -0.008),
    new THREE.Vector3(0.00, 0.52, 0.004),
    new THREE.Vector3(0.03, 0.82, 0.00)
  ]);

  const snathGeo = buildTaperedCurveGeometry(snathCurve, 28, 12, (u) => {
    const base = 0.025 + 0.004 * Math.sin(u * Math.PI);
    const flare = u > 0.82 ? (u - 0.82) * 0.055 : 0;
    return base + flare;
  });
  g.add(new THREE.Mesh(snathGeo, matEbony));

  // Золотые резные кольца-перехваты вдоль древка
  for (const uRing of [0.34, 0.65, 0.78]) {
    const p = snathCurve.getPointAt(uRing);
    const tan = snathCurve.getTangentAt(uRing).normalize();
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.034, 0.030, 12), matGold);
    ring.position.copy(p);
    ring.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tan);
    g.add(ring);
    const bead = new THREE.Mesh(new THREE.TorusGeometry(0.034, 0.005, 8, 16), matDeepGold);
    bead.position.copy(p);
    bead.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), tan);
    g.add(bead);
  }

  // Нижний рубиново-золотой хват + солнечное навершие-корона
  const lowerCurve = new THREE.CatmullRomCurve3([
    snathCurve.getPointAt(0.07),
    snathCurve.getPointAt(0.16),
    snathCurve.getPointAt(0.24),
    snathCurve.getPointAt(0.30)
  ]);
  g.add(new THREE.Mesh(buildTaperedCurveGeometry(lowerCurve, 14, 14, (u) => 0.033 + 0.003 * Math.sin(u * Math.PI)), matCrimson));

  for (const uEnd of [0.07, 0.30]) {
    const ep = snathCurve.getPointAt(uEnd);
    const tan = snathCurve.getTangentAt(uEnd).normalize();
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.037, 0.037, 0.026, 12), matGold);
    cuff.position.copy(ep);
    cuff.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tan);
    g.add(cuff);
  }

  // Нижнее золотое навершие-копьё с янтарным камнем
  const botPt = snathCurve.getPointAt(0);
  const pommelCone = new THREE.Mesh(new THREE.ConeGeometry(0.034, 0.095, 8), matGold);
  pommelCone.position.copy(botPt).add(new THREE.Vector3(0.004, -0.048, 0.002));
  pommelCone.rotation.z = Math.PI - 0.06;
  g.add(pommelCone);
  const pommelCollar = new THREE.Mesh(new THREE.TorusGeometry(0.033, 0.008, 8, 16), matDeepGold);
  pommelCollar.position.copy(botPt);
  pommelCollar.rotation.x = Math.PI * 0.5;
  g.add(pommelCollar);

  // === 2. БОКОВАЯ РУКОЯТКА С ЗОЛОТОЙ ГАРДОЙ-ЛЕПЕСТКОМ И РУБИНОВЫМ ХВАТОМ ===
  const gripBase = snathCurve.getPointAt(0.49);
  const gripGroup = new THREE.Group();
  gripGroup.position.copy(gripBase);

  const gripCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.040, 0.042, 0.098, 10), matGold);
  gripCollar.rotation.z = 0.04;
  gripGroup.add(gripCollar);

  // Небольшой янтарный камень на муфте боковой ручки
  const sideGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.015, 0), matSunGem);
  sideGem.position.set(0.0, 0.0, 0.042);
  gripGroup.add(sideGem);

  const sideHandleGroup = new THREE.Group();
  sideHandleGroup.position.set(-0.036, 0.0, 0.010);
  sideHandleGroup.rotation.set(0.0, -0.18, Math.PI * 0.45);

  // Золотая гарда-лепесток у основания боковой ручки
  const guardDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.034, 0.018, 8), matGold);
  guardDisc.position.set(0, 0.020, 0);
  sideHandleGroup.add(guardDisc);

  const hPts = [
    new THREE.Vector2(0.002, 0.02),
    new THREE.Vector2(0.024, 0.025),
    new THREE.Vector2(0.028, 0.10),
    new THREE.Vector2(0.030, 0.16),
    new THREE.Vector2(0.024, 0.215),
    new THREE.Vector2(0.002, 0.22)
  ];
  sideHandleGroup.add(new THREE.Mesh(new THREE.LatheGeometry(hPts, 14), matCrimson));

  // Золотое навершие боковой ручки
  const sideFinial = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.055, 8), matGold);
  sideFinial.position.set(0, 0.242, 0);
  sideHandleGroup.add(sideFinial);
  const sideRing = new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.006, 8, 14), matDeepGold);
  sideRing.position.set(0, 0.215, 0);
  sideRing.rotation.x = Math.PI * 0.5;
  sideHandleGroup.add(sideRing);

  gripGroup.add(sideHandleGroup);
  g.add(gripGroup);

  // === 3. СОЛНЕЧНЫЙ КРЫЛАТЫЙ УЗЕЛ ГОЛОВЫ С САМОЦВЕТОМ ===
  const topPt = snathCurve.getPointAt(1);
  const headGroup = new THREE.Group();
  headGroup.position.copy(topPt).add(new THREE.Vector3(0.0, -0.04, 0.0));

  // Центральная золотая корона-ступица
  const hubBody = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.056, 8), matGold);
  hubBody.rotation.x = Math.PI * 0.5;
  hubBody.position.set(-0.02, 0.01, 0);
  headGroup.add(hubBody);

  // Внешнее лучевое золотое кольцо вокруг медальона
  const sunRing = new THREE.Mesh(new THREE.TorusGeometry(0.074, 0.011, 8, 16), matDeepGold);
  sunRing.position.set(-0.02, 0.01, 0);
  headGroup.add(sunRing);

  // Сияющий янтарно-солнечный самоцвет с обеих сторон медальона
  for (const gz of [-0.032, 0.032]) {
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.034, 0), matSunGem);
    gem.scale.set(1.0, 1.0, 0.55);
    gem.position.set(-0.02, 0.01, gz);
    headGroup.add(gem);
  }

  // Верхний золотой венец-пика на макушке косы
  const crownSpike = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.115, 6), matGold);
  crownSpike.position.set(-0.002, 0.125, 0);
  crownSpike.rotation.z = -0.14;
  headGroup.add(crownSpike);

  // Короткое заднее декоративное золотое крыло-противовес (гребень) справа от ступицы
  const wingShape = new THREE.Shape();
  wingShape.moveTo(0.02, 0.045);
  wingShape.quadraticCurveTo(0.16, 0.095, 0.25, 0.035);
  wingShape.quadraticCurveTo(0.17, -0.015, 0.12, -0.038);
  wingShape.quadraticCurveTo(0.08, -0.008, 0.02, -0.025);
  wingShape.closePath();
  const wingGeo = new THREE.ExtrudeGeometry(wingShape, {
    depth: 0.014,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.003,
    bevelSegments: 2
  });
  wingGeo.translate(0, 0, -0.007);
  normalizeExtrudeUVs(wingGeo, false);
  headGroup.add(new THREE.Mesh(wingGeo, matGold));

  // === 4. ДВА СОГЛАСОВАННЫХ ЗОЛОТЫХ ЛЕЗВИЯ-СЕРПА (ВЕРХНЕЕ ОСНОВНОЕ + НИЖНЕЕ ПАРНОЕ) ===
  const bladesGroup = new THREE.Group();
  bladesGroup.position.set(-0.055, 0.02, 0.0);
  bladesGroup.rotation.set(0.0, 0.04, 0.06);

  // --- Лезвие №1: Большое верхнее золотое серповидное лезвие ---
  const mainSpineShape = new THREE.Shape();
  mainSpineShape.moveTo(0.02, 0.052);
  mainSpineShape.quadraticCurveTo(-0.38, 0.135, -0.84, 0.005);
  mainSpineShape.lineTo(-0.81, -0.018);
  mainSpineShape.quadraticCurveTo(-0.37, 0.102, 0.02, 0.025);
  mainSpineShape.closePath();
  const mainSpineGeo = new THREE.ExtrudeGeometry(mainSpineShape, {
    depth: 0.022,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.003,
    bevelSegments: 2
  });
  mainSpineGeo.translate(0, 0, -0.011);
  normalizeExtrudeUVs(mainSpineGeo, true);
  bladesGroup.add(new THREE.Mesh(mainSpineGeo, matDeepGold));

  const mainBladeShape = new THREE.Shape();
  mainBladeShape.moveTo(0.02, 0.036);
  mainBladeShape.quadraticCurveTo(-0.38, 0.118, -0.82, -0.012);
  mainBladeShape.quadraticCurveTo(-0.98, -0.070, -1.10, -0.185);
  mainBladeShape.quadraticCurveTo(-0.88, -0.132, -0.62, -0.065);
  mainBladeShape.quadraticCurveTo(-0.30, 0.008, -0.02, -0.036);
  mainBladeShape.closePath();
  const mainBladeGeo = new THREE.ExtrudeGeometry(mainBladeShape, {
    depth: 0.011,
    bevelEnabled: true,
    bevelThickness: 0.003,
    bevelSize: 0.003,
    bevelSegments: 2
  });
  mainBladeGeo.translate(0, 0, -0.0055);
  normalizeExtrudeUVs(mainBladeGeo, false);
  bladesGroup.add(new THREE.Mesh(mainBladeGeo, matBlade));

  // --- Лезвие №2: Второе парное нижнее золотое лезвие (визитная карточка «Двойной золотой косы»!) ---
  const subBladeShape = new THREE.Shape();
  subBladeShape.moveTo(0.03, -0.088);
  subBladeShape.quadraticCurveTo(-0.28, -0.048, -0.60, -0.135);
  subBladeShape.quadraticCurveTo(-0.74, -0.180, -0.84, -0.275);
  subBladeShape.quadraticCurveTo(-0.66, -0.228, -0.44, -0.178);
  subBladeShape.quadraticCurveTo(-0.20, -0.125, 0.01, -0.165);
  subBladeShape.closePath();
  const subBladeGeo = new THREE.ExtrudeGeometry(subBladeShape, {
    depth: 0.010,
    bevelEnabled: true,
    bevelThickness: 0.003,
    bevelSize: 0.003,
    bevelSegments: 2
  });
  subBladeGeo.translate(0, 0, -0.005);
  normalizeExtrudeUVs(subBladeGeo, false);
  bladesGroup.add(new THREE.Mesh(subBladeGeo, matBlade));

  // Золотой обушок нижнего парного лезвия
  const subSpineShape = new THREE.Shape();
  subSpineShape.moveTo(0.03, -0.075);
  subSpineShape.quadraticCurveTo(-0.28, -0.034, -0.60, -0.122);
  subSpineShape.lineTo(-0.58, -0.140);
  subSpineShape.quadraticCurveTo(-0.28, -0.056, 0.03, -0.095);
  subSpineShape.closePath();
  const subSpineGeo = new THREE.ExtrudeGeometry(subSpineShape, {
    depth: 0.018,
    bevelEnabled: true,
    bevelThickness: 0.003,
    bevelSize: 0.003,
    bevelSegments: 2
  });
  subSpineGeo.translate(0, 0, -0.009);
  normalizeExtrudeUVs(subSpineGeo, true);
  bladesGroup.add(new THREE.Mesh(subSpineGeo, matDeepGold));

  // Ажурная золотая перемычка-стойка с янтарным камнем, соединяющая оба лезвия в единую жёсткую конструкцию
  for (const [bx, yTop, yBot] of [[-0.08, -0.015, -0.095], [-0.30, -0.010, -0.082]]) {
    const h = Math.abs(yTop - yBot);
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, h, 8), matGold);
    bar.position.set(bx, (yTop + yBot) * 0.5, 0);
    bladesGroup.add(bar);
  }
  const bridgeGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.018, 0), matSunGem);
  bridgeGem.position.set(-0.30, -0.046, 0);
  bladesGroup.add(bridgeGem);

  // Нижний золотой хомут крепления второго лезвия к древку
  const lowerBladeCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.040, 0.068, 10), matGold);
  lowerBladeCollar.position.set(0.042, -0.125, 0);
  lowerBladeCollar.rotation.z = -0.10;
  bladesGroup.add(lowerBladeCollar);

  headGroup.add(bladesGroup);
  g.add(headGroup);

  if (options.includeHand) {
    const gloveMat = makeMat({ color: 0xc97b40 });
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.056, 10, 8), gloveMat);
    hand.scale.set(1.05, 0.88, 1.18);
    hand.position.copy(gripBase).add(new THREE.Vector3(-0.15, 0.01, 0.02));
    g.add(hand);
  }

  return g;
}


/**
 * Детализированная модель «Электротриммер / Мотокоса» (Tier 3).
 * Профессиональный аккумуляторный электротриммер в мультяшном стиле:
 * - Формованный оранжево-красный корпус мотора с вентиляционными решётками и съёмным Li-Ion блоком с 4 зелёными LED-индикаторами
 * - Задняя рукоять с курком газа, гибкий кабель и быстросъёмная алюминиевая штанга с полосой безопасности
 * - Эргономичная передняя D-рукоять с защитной скобой
 * - Литой угловой алюминиевый редуктор, объёмный защитный кожух с юбкой и вращающийся 3-лопастной стальной нож
 */
export function buildBrushcutter420(makeMat, textures, options = {}) {
  const tex = textures?.tools420 || textures || {};
  const g = new THREE.Group();
  g.name = 'Brushcutter420';

  const matShell = makeMat({ color: 0xffffff, map: tex.powerOrangeShell || null, rimColor: 0xffd0a8, rimStrength: 0.30 });
  if (!tex.powerOrangeShell) matShell.color.setHex(0xe8501c);

  const matAlum = makeMat({ color: 0xffffff, map: tex.brushedAluminum || null, rimColor: 0xf4faff, rimStrength: 0.38 });
  if (!tex.brushedAluminum) matAlum.color.setHex(0xc8d4e0);

  const matSteel = makeMat({ color: 0xffffff, map: tex.forgedGunmetalSteel || null });
  if (!tex.forgedGunmetalSteel) matSteel.color.setHex(0x4c5664);

  const matBlade = makeMat({ color: 0xffffff, map: tex.polishedSteelBlade || null, rimColor: 0xf4fbff, rimStrength: 0.45 });
  if (!tex.polishedSteelBlade) matBlade.color.setHex(0xd4e0ec);

  const matGrip = makeMat({ color: 0xffffff, map: tex.ribbedGrip || null });
  if (!tex.ribbedGrip) matGrip.color.setHex(0x282c32);

  const matVent = makeMat({ color: 0xffffff, map: tex.motorVentGrille || null });
  if (!tex.motorVentGrille) matVent.color.setHex(0x22262c);

  const matHazard = makeMat({ color: 0xffffff, map: tex.hazardDecal || null });
  if (!tex.hazardDecal) matHazard.color.setHex(0xf8c828);

  const matDarkPlastic = makeMat({ color: 0x262a30 });
  const matYellowAccent = makeMat({ color: 0xffc830, rimColor: 0xfff2b0, rimStrength: 0.30 });
  const matBrass = makeMat({ color: 0xffffff, map: tex.brushedBrass || null });
  const matLedGreen = makeMat({ color: 0x3ef068, emissive: 0x22d84e, emissiveIntensity: 0.65 });

  const addTube = (p1, p2, r1, r2, mat, segs = 12, parent = g) => {
    const dir = new THREE.Vector3().subVectors(p2, p1);
    const len = dir.length();
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r2, r1, len, segs), mat);
    m.position.copy(p1).addScaledVector(dir, 0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
    parent.add(m);
    return m;
  };

  // === 1. ГЛАВНАЯ ШТАНГА (ОТ ЗАДНЕГО МОТОРА К ПЕРЕДНЕМУ РЕДУКТОРУ) ===
  const P_motor = new THREE.Vector3(0.0, 0.14, 0.52);
  const P_mid = new THREE.Vector3(0.0, 0.01, -0.06);
  const P_gear = new THREE.Vector3(0.0, -0.14, -0.78);
  const boomDir = new THREE.Vector3().subVectors(P_gear, P_motor).normalize();

  addTube(P_motor, P_gear, 0.025, 0.024, matAlum, 14);

  // Быстросъёмная соединительная муфта посередине штанги + барашек фиксатора
  const coupler = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.11, 12), matDarkPlastic);
  coupler.position.copy(P_mid);
  coupler.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), boomDir);
  g.add(coupler);

  const lockKnob = new THREE.Mesh(new THREE.CylinderGeometry(0.020, 0.016, 0.042, 8), matShell);
  lockKnob.position.copy(P_mid).add(new THREE.Vector3(0.036, 0.022, 0.0));
  lockKnob.rotation.z = -1.05;
  g.add(lockKnob);

  // Предупреждающая жёлто-чёрная наклейка на передней части штанги
  const decalPos = P_mid.clone().lerp(P_gear, 0.45);
  const decalWrap = new THREE.Mesh(new THREE.CylinderGeometry(0.027, 0.027, 0.16, 14), matHazard);
  decalWrap.position.copy(decalPos);
  decalWrap.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), boomDir);
  g.add(decalWrap);

  // === 2. КОРПУС ЭЛЕКТРОМОТОРА + СЪЁМНЫЙ LI-ION АККУМУЛЯТОР С LED-ЗАРЯДОМ ===
  const motorGroup = new THREE.Group();
  motorGroup.position.copy(P_motor);
  motorGroup.rotation.x = -0.20;

  // Основной обтекаемый силовой кожух мотора
  const motorCore = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.17, 0.28), matShell);
  motorCore.position.set(0, 0.01, 0.10);
  motorGroup.add(motorCore);

  // Верхний округлый колпак-обтекатель мотора с жёлтым акцентом
  const motorHood = new THREE.Mesh(new THREE.CylinderGeometry(0.092, 0.096, 0.27, 12), matShell);
  motorHood.rotation.x = Math.PI * 0.5;
  motorHood.scale.set(1.02, 1.0, 0.65);
  motorHood.position.set(0, 0.088, 0.10);
  motorGroup.add(motorHood);

  const topStripe = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.026, 0.25), matYellowAccent);
  topStripe.position.set(0, 0.145, 0.10);
  motorGroup.add(topStripe);

  // Боковые вентиляционные решётки охлаждения
  for (const sx of [-0.098, 0.098]) {
    const vent = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.11, 0.16), matVent);
    vent.position.set(sx, 0.01, 0.11);
    motorGroup.add(vent);
  }

  // Задняя крышка вентилятора + передний конус-переходник на штангу
  const rearCap = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.082, 0.04, 12), matDarkPlastic);
  rearCap.rotation.x = Math.PI * 0.5;
  rearCap.position.set(0, 0.02, 0.25);
  motorGroup.add(rearCap);

  const frontNose = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.076, 0.11, 12), matDarkPlastic);
  frontNose.rotation.x = Math.PI * 0.5;
  frontNose.position.set(0, 0.0, -0.08);
  motorGroup.add(frontNose);

  // Съёмный 40V Li-Ion аккумуляторный блок снизу/сзади мотора
  const batteryBody = new THREE.Mesh(new THREE.BoxGeometry(0.155, 0.115, 0.195), matGrip);
  batteryBody.position.set(0, -0.105, 0.13);
  motorGroup.add(batteryBody);

  const batteryLatch = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.032, 0.035), matShell);
  batteryLatch.position.set(0, -0.078, 0.232);
  motorGroup.add(batteryLatch);

  // 4 светящихся зелёных LED-индикатора заряда батареи на верхней задней кромке (видно от 1-го лица!)
  for (let i = 0; i < 4; i++) {
    const led = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.012, 0.012), matLedGreen);
    led.position.set(-0.042 + i * 0.028, 0.115, 0.236);
    motorGroup.add(led);
  }

  // Задняя рукоять управления с курком газа перед мотором
  const rearGripBar = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.19, 12), matGrip);
  rearGripBar.rotation.x = Math.PI * 0.5;
  rearGripBar.position.set(0, 0.0, -0.22);
  motorGroup.add(rearGripBar);

  // Оранжевый курок газа снизу рукоятки + защитная скоба курка
  const trigger = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.042, 0.078), matShell);
  trigger.position.set(0, -0.042, -0.21);
  trigger.rotation.x = 0.22;
  motorGroup.add(trigger);

  const triggerGuard = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.014, 0.145), matDarkPlastic);
  triggerGuard.position.set(0, -0.078, -0.22);
  motorGroup.add(triggerGuard);
  const tgFront = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.064, 0.016), matDarkPlastic);
  tgFront.position.set(0, -0.048, -0.285);
  motorGroup.add(tgFront);

  // Кольцо для плечевого ремня на штанге перед рукояткой
  const harnessRing = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.0055, 8, 14), matAlum);
  harnessRing.position.set(0, 0.048, -0.34);
  harnessRing.rotation.y = Math.PI * 0.5;
  motorGroup.add(harnessRing);

  g.add(motorGroup);

  // === 3. ПЕРЕДНЯЯ ЭРГОНОМИЧНАЯ D-ОБРАЗНАЯ РУКОЯТЬ НА ШТАНГЕ ===
  const loopPos = P_motor.clone().lerp(P_gear, 0.36);
  const loopGroup = new THREE.Group();
  loopGroup.position.copy(loopPos);
  loopGroup.rotation.x = -0.18;

  const loopClamp = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.062, 0.088), matDarkPlastic);
  loopGroup.add(loopClamp);

  // Асимметричная труба-скоба D-ручки (удобно держать левой рукой!)
  const lA = new THREE.Vector3(-0.028, 0.015, 0.0);
  const lB = new THREE.Vector3(-0.145, 0.115, 0.01);
  const lC = new THREE.Vector3(-0.045, 0.210, 0.01);
  const lD = new THREE.Vector3(0.085, 0.185, 0.0);
  const lE = new THREE.Vector3(0.032, 0.015, 0.0);
  const loopCurve = new THREE.CatmullRomCurve3([lA, lB, lC, lD, lE]);
  const loopGeo = new THREE.TubeGeometry(loopCurve, 22, 0.019, 10, false);
  loopGroup.add(new THREE.Mesh(loopGeo, matGrip));

  // Оранжевая накладка-ограничитель на боковой стороне D-ручки
  const handGuard = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.115, 0.056), matShell);
  handGuard.position.set(-0.115, 0.095, 0.01);
  handGuard.rotation.z = -0.58;
  loopGroup.add(handGuard);

  g.add(loopGroup);

  // === 4. ЛИТОЙ УГЛОВОЙ РЕДУКТОР И ОБЪЁМНЫЙ ЗАЩИТНЫЙ КОЖУХ ===
  const headGroup = new THREE.Group();
  headGroup.position.copy(P_gear);

  // Литой алюминиевый корпус конического редуктора
  const gearBody = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.058, 0.115, 10), matAlum);
  gearBody.position.set(0, -0.025, 0);
  headGroup.add(gearBody);

  // Хвостовик-муфта редуктора, надетая на штангу
  const gearCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.042, 0.11, 10), matSteel);
  gearCollar.position.set(0, 0.018, 0.068);
  gearCollar.rotation.x = Math.PI * 0.5 - 0.21;
  headGroup.add(gearCollar);

  // Латунный болт-маслёнка сбоку редуктора
  const greaseBolt = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.032, 6), matBrass);
  greaseBolt.rotation.z = Math.PI * 0.5;
  greaseBolt.position.set(0.058, -0.015, 0.0);
  headGroup.add(greaseBolt);

  // Объёмный формованный защитный кожух-щиток (задняя полудуга 210°)
  const guardGroup = new THREE.Group();
  guardGroup.position.set(0, -0.062, 0.0);

  // Верхняя крышка щитка (полукруг)
  const shieldTop = new THREE.Mesh(
    new THREE.CylinderGeometry(0.255, 0.268, 0.026, 20, 1, false, -Math.PI * 0.58, Math.PI * 1.16),
    matShell
  );
  guardGroup.add(shieldTop);

  // Боковая юбка-отбойник щитка (оранжевая + чёрный резиновый фартук снизу)
  const shieldSkirt = new THREE.Mesh(
    new THREE.CylinderGeometry(0.266, 0.278, 0.068, 20, 1, true, -Math.PI * 0.58, Math.PI * 1.16),
    makeMat({ color: 0xffffff, map: tex.powerOrangeShell || null, side: THREE.DoubleSide })
  );
  shieldSkirt.position.y = -0.044;
  guardGroup.add(shieldSkirt);

  const rubberFlap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.276, 0.284, 0.028, 20, 1, true, -Math.PI * 0.56, Math.PI * 1.12),
    makeMat({ color: 0x22252a, side: THREE.DoubleSide })
  );
  rubberFlap.position.y = -0.090;
  guardGroup.add(rubberFlap);

  // Жёлтый рельефный буртик на верхней кромке кожуха
  const guardRim = new THREE.Mesh(
    new THREE.TorusGeometry(0.256, 0.012, 8, 20, Math.PI * 1.16),
    matYellowAccent
  );
  guardRim.rotation.x = Math.PI * 0.5;
  guardRim.rotation.z = Math.PI * 0.5 - Math.PI * 0.58;
  guardRim.position.y = 0.012;
  guardGroup.add(guardRim);

  headGroup.add(guardGroup);

  // === 5. ВРАЩАЮЩИЙСЯ 3-ЛОПАСТНОЙ СТАЛЬНОЙ ДИСК-НОЖ И КАТУШКА ===
  const spinner = new THREE.Group();
  spinner.name = 'BrushcutterSpinner';
  spinner.position.set(0, -0.112, 0);

  // Центральная стальная ступица + оранжевая кнопка автоподачи лески
  const spoolHub = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.056, 0.042, 12), matDarkPlastic);
  spinner.add(spoolHub);

  const bumpCap = new THREE.Mesh(new THREE.CylinderGeometry(0.040, 0.048, 0.026, 12), matShell);
  bumpCap.position.y = -0.028;
  spinner.add(bumpCap);

  const centerNut = new THREE.Mesh(new THREE.CylinderGeometry(0.020, 0.020, 0.032, 6), matAlum);
  centerNut.position.y = 0.012;
  spinner.add(centerNut);

  // 3 агрессивных изогнутых стальных ножа-лопасти (триблейд)
  const wingShape = new THREE.Shape();
  wingShape.moveTo(0.045, -0.028);
  wingShape.quadraticCurveTo(0.145, -0.046, 0.258, -0.010);
  wingShape.lineTo(0.242, 0.038);
  wingShape.quadraticCurveTo(0.140, 0.028, 0.045, 0.026);
  wingShape.closePath();

  const hole = new THREE.Path();
  hole.absellipse(0.145, -0.002, 0.028, 0.011, 0, Math.PI * 2, true, 0);
  wingShape.holes.push(hole);

  const wingGeo = new THREE.ExtrudeGeometry(wingShape, {
    depth: 0.009,
    bevelEnabled: true,
    bevelThickness: 0.0025,
    bevelSize: 0.0025,
    bevelSegments: 2
  });
  wingGeo.rotateX(Math.PI * 0.5);
  wingGeo.translate(0, 0.0045, 0);
  normalizeExtrudeUVs(wingGeo, false);

  for (let i = 0; i < 3; i++) {
    const blade = new THREE.Mesh(wingGeo, matBlade);
    blade.rotation.y = (i / 3) * Math.PI * 2;
    spinner.add(blade);
  }

  headGroup.add(spinner);
  g.add(headGroup);
  g.userData.spinner = spinner;

  return g;
}


/**
 * Детализированная модель «Спиннинговая удочка» (v4.2).
 * Пробковая эргономичная рукоять с латунными кольцами, детализированная безынерционная катушка
 * с точёной золотой шпулей, бирюзовой леской, дужкой и рукояткой-крутилкой,
 * карбоновый бирюзовый бланк с бандажами стыков, 5 пропускными кольцами на лапках и классическим поплавком.
 */
export function buildFishingRod420(makeMat, textures, options = {}) {
  const tex = textures?.tools420 || textures || {};
  const mode = options.mode || 'held'; // 'held' | 'cast' | 'hooked'
  const g = new THREE.Group();
  g.name = 'FishingRod420';

  const matCork = makeMat({ color: 0xffffff, map: tex.corkGrip || null });
  if (!tex.corkGrip) matCork.color.setHex(0xcfa062);

  const matBlank = makeMat({ color: 0xffffff, map: tex.bambooCarbonBlank || null, rimColor: 0xa4f0fa, rimStrength: 0.35 });
  if (!tex.bambooCarbonBlank) matBlank.color.setHex(0x226a76);

  const matSteel = makeMat({ color: 0xffffff, map: tex.forgedGunmetalSteel || null });
  if (!tex.forgedGunmetalSteel) matSteel.color.setHex(0x4a5664);

  const matAlum = makeMat({ color: 0xffffff, map: tex.brushedAluminum || null, rimColor: 0xf4faff, rimStrength: 0.40 });
  if (!tex.brushedAluminum) matAlum.color.setHex(0xd4dee8);

  const matBrass = makeMat({ color: 0xffffff, map: tex.brushedBrass || null, rimColor: 0xfff0b8, rimStrength: 0.38 });
  if (!tex.brushedBrass) matBrass.color.setHex(0xdca942);

  const matLineSpool = makeMat({ color: 0xffffff, map: tex.braidedLine || null });
  if (!tex.braidedLine) matLineSpool.color.setHex(0x36c2d6);

  const matWrapRed = makeMat({ color: 0xc82e24 });
  const matRubber = makeMat({ color: 0x242830 });
  const matTipOrange = makeMat({ color: 0xff5a1f, emissive: 0xff4200, emissiveIntensity: 0.25 });
  const matWhite = makeMat({ color: 0xfaf8f2 });
  const matLine = makeMat({ color: 0xdff6ff });

  // === 1. ПРОБКОВАЯ РУКОЯТКА И ВИНТОВОЙ КАТУШКОДЕРЖАТЕЛЬ ===
  // Торцевой резиновый буфер + латунное кольцо
  const buttCap = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.020, 0.042, 14), matRubber);
  buttCap.position.y = 0.021;
  g.add(buttCap);

  // Пробковая формованная рукоять (LatheGeometry с плавным утолщением под ладонь)
  const corkPts = [
    new THREE.Vector2(0.002, 0.04),
    new THREE.Vector2(0.025, 0.042),
    new THREE.Vector2(0.027, 0.12),
    new THREE.Vector2(0.023, 0.22),
    new THREE.Vector2(0.026, 0.34),
    new THREE.Vector2(0.025, 0.385),
    new THREE.Vector2(0.002, 0.39)
  ];
  g.add(new THREE.Mesh(new THREE.LatheGeometry(corkPts, 16), matCork));

  // Латунные декоративные кольца на рукоятке
  for (const ry of [0.044, 0.388, 0.505, 0.585]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.026, 0.0048, 8, 16), matBrass);
    ring.rotation.x = Math.PI * 0.5;
    ring.position.y = ry;
    g.add(ring);
  }

  // Катушкодержатель + передняя пробковая гайка (форгрип)
  const reelSeat = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.115, 14), matSteel);
  reelSeat.position.y = 0.446;
  g.add(reelSeat);

  const foreGrip = new THREE.Mesh(new THREE.CylinderGeometry(0.020, 0.025, 0.080, 14), matCork);
  foreGrip.position.y = 0.545;
  g.add(foreGrip);

  // === 2. ДЕТАЛИЗИРОВАННАЯ БЕЗЫНЕРЦИОННАЯ КАТУШКА ===
  const reelGroup = new THREE.Group();
  reelGroup.position.set(0.024, 0.446, 0.0);

  // Лапка крепления катушки к держателю
  const reelFoot = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.022, 0.020), matSteel);
  reelFoot.position.set(0.032, 0.0, 0.0);
  reelGroup.add(reelFoot);

  // Корпус катушки (воронёная сталь + бирюзовая накладка)
  const reelBody = new THREE.Mesh(new THREE.SphereGeometry(0.044, 14, 12), matSteel);
  reelBody.scale.set(1.08, 1.38, 0.84);
  reelBody.position.set(0.072, -0.012, 0.0);
  reelGroup.add(reelBody);

  const reelTrim = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.078, 12), matBlank);
  reelTrim.rotation.x = Math.PI * 0.5;
  reelTrim.position.set(0.072, -0.014, 0.0);
  reelGroup.add(reelTrim);

  // Задний регулятор фрикциона
  const rearDrag = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.019, 0.028, 10), matBrass);
  rearDrag.position.set(0.072, -0.078, 0.0);
  reelGroup.add(rearDrag);

  // Ротор катушки + точёная золотая шпуля с намотанной бирюзовой леской!
  const rotorCup = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.036, 0.036, 14), matRubber);
  rotorCup.position.set(0.074, 0.036, 0.0);
  reelGroup.add(rotorCup);

  const spoolCore = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.036, 0.056, 16), matLineSpool);
  spoolCore.position.set(0.074, 0.072, 0.0);
  reelGroup.add(spoolCore);

  // Верхний и нижний точёные золотые бортики шпули
  for (const sy of [0.046, 0.098]) {
    const lip = new THREE.Mesh(new THREE.CylinderGeometry(0.041, 0.041, 0.010, 16), matBrass);
    lip.position.set(0.074, sy, 0.0);
    reelGroup.add(lip);
  }
  const frontDragCap = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.024, 0.018, 10), matSteel);
  frontDragCap.position.set(0.074, 0.110, 0.0);
  reelGroup.add(frontDragCap);

  // Хромированная дужка лесоукладывателя + ролик
  const bailArc = new THREE.Mesh(new THREE.TorusGeometry(0.049, 0.0048, 8, 16, Math.PI * 1.08), matAlum);
  bailArc.position.set(0.074, 0.068, 0.0);
  bailArc.rotation.z = -0.25;
  reelGroup.add(bailArc);

  const lineRoller = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.016, 8), matBrass);
  lineRoller.position.set(0.118, 0.074, 0.0);
  reelGroup.add(lineRoller);

  // Складная металлическая ручка-крутилка сбоку (+Z) с пробковым кнобом
  const crankPivot = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.028, 10), matAlum);
  crankPivot.rotation.x = Math.PI * 0.5;
  crankPivot.position.set(0.072, -0.014, 0.044);
  reelGroup.add(crankPivot);

  const crankArm = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.076, 0.011), matAlum);
  crankArm.position.set(0.086, -0.046, 0.056);
  crankArm.rotation.z = 0.36;
  reelGroup.add(crankArm);

  const crankKnob = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.014, 0.036, 10), matCork);
  crankKnob.rotation.x = Math.PI * 0.5;
  crankKnob.position.set(0.100, -0.078, 0.074);
  reelGroup.add(crankKnob);

  g.add(reelGroup);

  // === 3. ГИБКИЙ КАРБОНОВЫЙ БЛАНК УДИЛИЩА С КОЛЕНАМИ И 5 ПРОПУСКНЫМИ КОЛЬЦАМИ ===
  let rodCurve;
  if (mode === 'cast') {
    rodCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.58, 0),
      new THREE.Vector3(0.02, 0.96, 0),
      new THREE.Vector3(0.11, 1.36, 0),
      new THREE.Vector3(0.26, 1.72, 0)
    ]);
  } else if (mode === 'hooked') {
    rodCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.58, 0),
      new THREE.Vector3(0.06, 0.98, 0),
      new THREE.Vector3(0.28, 1.34, 0),
      new THREE.Vector3(0.66, 1.50, 0),
      new THREE.Vector3(1.02, 1.34, 0)
    ]);
  } else {
    rodCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.58, 0),
      new THREE.Vector3(0.015, 0.98, 0),
      new THREE.Vector3(0.055, 1.40, 0),
      new THREE.Vector3(0.12, 1.78, 0)
    ]);
  }

  const blankGeo = buildTaperedCurveGeometry(rodCurve, 28, 12, (u) => 0.0175 * (1.0 - u * 0.62));
  g.add(new THREE.Mesh(blankGeo, matBlank));

  // Колена-стыки с красной шёлковой обмоткой и золотыми поясками + пропускные кольца на лапках
  const guideTs = [0.22, 0.44, 0.66, 0.84, 0.98];
  for (let i = 0; i < guideTs.length; i++) {
    const t = guideTs[i];
    const p = rodCurve.getPointAt(t);
    const tang = rodCurve.getTangentAt(t).normalize();
    const norm = new THREE.Vector3(tang.y, -tang.x, 0).normalize();
    const rBlank = 0.0175 * (1.0 - t * 0.62);

    // Красная обмотка крепления кольца (бандаж)
    const wrap = new THREE.Mesh(new THREE.CylinderGeometry(rBlank + 0.0032, rBlank + 0.0032, 0.036, 10), matWrapRed);
    wrap.position.copy(p);
    wrap.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tang);
    g.add(wrap);

    // Металлическая лапка-стойка кольца + само пропускное кольцо с керамической вставкой
    const gr = 0.022 * (1.0 - t * 0.48);
    const stemLen = gr + 0.012;
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.0028, 0.0038, stemLen, 6), matAlum);
    stem.position.copy(p).addScaledVector(norm, stemLen * 0.5);
    stem.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), norm);
    g.add(stem);

    const ringCenter = p.clone().addScaledVector(norm, stemLen + gr * 0.72);
    const guideRing = new THREE.Mesh(new THREE.TorusGeometry(gr, 0.0042, 8, 14), matAlum);
    guideRing.position.copy(ringCenter);
    guideRing.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), tang);
    g.add(guideRing);
  }

  // Ярко-оранжевая сигнальная вершинка удилища
  const tipPt = rodCurve.getPointAt(1.0);
  const tipTan = rodCurve.getTangentAt(1.0).normalize();
  const tipSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.0068, 0.0085, 0.11, 10), matTipOrange);
  tipSleeve.position.copy(tipPt).addScaledVector(tipTan, -0.05);
  tipSleeve.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tipTan);
  g.add(tipSleeve);

  const tipEye = new THREE.Mesh(new THREE.TorusGeometry(0.011, 0.0038, 8, 12), matBrass);
  tipEye.position.copy(tipPt).addScaledVector(tipTan, 0.008);
  g.add(tipEye);

  // === 4. ОПЦИОНАЛЬНЫЙ ПОПЛАВОК И ЛЕСКА ДЛЯ ВИТРИНЫ ===
  if (options.includeBobber !== false) {
    const bobPos = tipPt.clone().add(new THREE.Vector3(0.04, -0.42, 0.0));
    const lineDir = new THREE.Vector3().subVectors(bobPos, tipPt);
    const lineMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.0022, 0.0022, lineDir.length(), 6), matLine);
    lineMesh.position.copy(tipPt).addScaledVector(lineDir, 0.5);
    lineMesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), lineDir.clone().normalize());
    g.add(lineMesh);

    const bobber = new THREE.Group();
    bobber.position.copy(bobPos);
    const topHalf = new THREE.Mesh(new THREE.SphereGeometry(0.032, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), matWrapRed);
    topHalf.scale.set(0.84, 1.45, 0.84);
    bobber.add(topHalf);
    const botHalf = new THREE.Mesh(new THREE.SphereGeometry(0.032, 14, 10, 0, Math.PI * 2, Math.PI * 0.45, Math.PI * 0.55), matWhite);
    botHalf.scale.set(0.84, 1.45, 0.84);
    bobber.add(botHalf);
    const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.0055, 0.064, 8), matBrass);
    ant.position.y = 0.068;
    bobber.add(ant);
    const antTip = new THREE.Mesh(new THREE.SphereGeometry(0.0085, 8, 8), matTipOrange);
    antTip.position.y = 0.102;
    bobber.add(antTip);
    const keel = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.056, 8), matRubber);
    keel.position.y = -0.060;
    bobber.add(keel);
    g.add(bobber);
  }

  g.userData.tipPoint = tipPt;
  return g;
}

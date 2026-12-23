// Интерактивная система наблюдений v4.6.0 (Итерация 3.1)
// Управляет прицеливанием, поиском и фиксацией созвездий, падающими звёздами,
// плавным управлением с ПК (мышь/WASD/стрелки) и телефона (свайп/тап).

import { CONSTELLATIONS } from '../config/observatoryConfig.js';

function wrapDeg360(d) {
  return ((d % 360) + 360) % 360;
}

function shortestAngleDiffDeg(a, b) {
  let diff = ((a - b + 540) % 360) - 180;
  return diff;
}

export class ObservatorySystem {
  constructor({ onDiscover, onShootingStar, onTick, onAimChange } = {}) {
    this.onDiscover = onDiscover || null;
    this.onShootingStar = onShootingStar || null;
    this.onTick = onTick || null;
    this.onAimChange = onAimChange || null;

    this.active = false;
    this.azimuthDeg = 28;
    this.elevationDeg = 40;
    this.zoom = 1.0;

    this.discoveredIds = new Set();
    this.focusTargetId = null;
    this.focusProgress = 0; // 0..1
    this._lastTickStep = 0;

    // Фоновые звёзды (детерминированная генерация)
    this.bgStars = [];
    let seed = 918273;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    const starTints = ['#fff8e0', '#d8ecff', '#ffe2b8', '#ffffff', '#c8dcff'];
    for (let i = 0; i < 280; i++) {
      this.bgStars.push({
        az: rand() * 360,
        el: 8 + rand() * 76,
        r: 0.7 + rand() * 1.9,
        phase: rand() * Math.PI * 2,
        speed: 1.2 + rand() * 2.4,
        color: starTints[Math.floor(rand() * starTints.length)]
      });
    }

    // Падающие звёзды
    this.meteor = null;
    this.meteorCooldown = 5.5;
    this.discoverFlash = 0;
    this.lastDiscoveredInfo = null;
    this._time = 0;

    // Ввод
    this._keys = new Set();
    this._dragging = false;
    this._lastPtrX = 0;
    this._lastPtrY = 0;
    this._dragMoved = 0;
    this._canvas = null;
    this._ctx = null;
  }

  attachCanvas(canvas) {
    this._canvas = canvas || null;
    this._ctx = canvas ? canvas.getContext('2d') : null;
  }

  open(discoveredList = []) {
    this.active = true;
    this.discoveredIds = new Set(Array.isArray(discoveredList) ? discoveredList : []);
    this.focusTargetId = null;
    this.focusProgress = 0;
    this._lastTickStep = 0;
    this.meteor = null;
    this.meteorCooldown = 5.0;
    this.discoverFlash = 0;
    this.lastDiscoveredInfo = null;
    this._keys.clear();
    this._dragging = false;
    // Наводим телескоп неподалёку от первого неоткрытого созвездия (но не прямо на него, чтобы было интересно искать)
    const nextUndiscovered = CONSTELLATIONS.find((c) => !this.discoveredIds.has(c.id));
    if (nextUndiscovered) {
      this.azimuthDeg = wrapDeg360(nextUndiscovered.azimuthDeg - 16);
      this.elevationDeg = Math.max(16, Math.min(72, nextUndiscovered.elevationDeg - 6));
    }
    this.onAimChange?.(this.azimuthDeg, this.elevationDeg);
  }

  close() {
    this.active = false;
    this._keys.clear();
    this._dragging = false;
    this.focusTargetId = null;
    this.focusProgress = 0;
  }

  isActive() {
    return this.active;
  }

  setKey(code, down) {
    if (!this.active) return;
    if (down) this._keys.add(code);
    else this._keys.delete(code);
  }

  handlePointerDown(x, y) {
    if (!this.active) return;
    this._dragging = true;
    this._lastPtrX = x;
    this._lastPtrY = y;
    this._dragMoved = 0;
  }

  handlePointerMove(x, y) {
    if (!this.active || !this._dragging) return;
    const dx = x - this._lastPtrX;
    const dy = y - this._lastPtrY;
    this._lastPtrX = x;
    this._lastPtrY = y;
    this._dragMoved += Math.hypot(dx, dy);
    const sens = 0.14 / this.zoom;
    this.azimuthDeg = wrapDeg360(this.azimuthDeg - dx * sens);
    this.elevationDeg = Math.max(14, Math.min(76, this.elevationDeg + dy * sens));
    this.onAimChange?.(this.azimuthDeg, this.elevationDeg);
  }

  handlePointerUp() {
    if (!this.active) return false;
    const wasTap = this._dragging && this._dragMoved < 10;
    this._dragging = false;
    if (wasTap) {
      return this.trySpotMeteor();
    }
    return false;
  }

  cancelInputs() {
    this._dragging = false;
    this._keys.clear();
  }

  adjustZoom(delta) {
    if (!this.active) return this.zoom;
    this.zoom = Math.max(1.0, Math.min(1.85, this.zoom + delta));
    return this.zoom;
  }

  trySpotMeteor() {
    if (!this.active || !this.meteor || this.meteor.spotted) return false;
    // Проверяем, виден ли метеор в пределах поля зрения окуляра
    const fovHalf = 28 / this.zoom;
    const daz = Math.abs(shortestAngleDiffDeg(this.meteor.az, this.azimuthDeg));
    const del = Math.abs(this.meteor.el - this.elevationDeg);
    if (Math.hypot(daz, del) <= fovHalf) {
      this.meteor.spotted = true;
      this.discoverFlash = 0.85;
      this.onShootingStar?.();
      return true;
    }
    return false;
  }

  getNearestUndiscovered() {
    let best = null;
    let bestDist = Infinity;
    for (const c of CONSTELLATIONS) {
      if (this.discoveredIds.has(c.id)) continue;
      const daz = shortestAngleDiffDeg(c.azimuthDeg, this.azimuthDeg);
      const del = c.elevationDeg - this.elevationDeg;
      const d = Math.hypot(daz, del);
      if (d < bestDist) {
        bestDist = d;
        best = { constellation: c, daz, del, dist: d };
      }
    }
    return best;
  }

  update(dt, gameHour = 22.0) {
    if (!this.active) return;
    const clampedDt = Math.min(0.05, Math.max(0, dt));
    this._time += clampedDt;
    if (this.discoverFlash > 0) this.discoverFlash = Math.max(0, this.discoverFlash - clampedDt * 1.4);

    // Плавное наведение с клавиатуры (WASD / стрелки)
    const panSpeed = 36 / this.zoom;
    let moved = false;
    if (this._keys.has('KeyA') || this._keys.has('ArrowLeft')) {
      this.azimuthDeg = wrapDeg360(this.azimuthDeg - panSpeed * clampedDt);
      moved = true;
    }
    if (this._keys.has('KeyD') || this._keys.has('ArrowRight')) {
      this.azimuthDeg = wrapDeg360(this.azimuthDeg + panSpeed * clampedDt);
      moved = true;
    }
    if (this._keys.has('KeyW') || this._keys.has('ArrowUp')) {
      this.elevationDeg = Math.min(76, this.elevationDeg + panSpeed * 0.78 * clampedDt);
      moved = true;
    }
    if (this._keys.has('KeyS') || this._keys.has('ArrowDown')) {
      this.elevationDeg = Math.max(14, this.elevationDeg - panSpeed * 0.78 * clampedDt);
      moved = true;
    }
    if (moved) this.onAimChange?.(this.azimuthDeg, this.elevationDeg);

    // Поиск созвездия в перекрестии
    let locked = null;
    for (const c of CONSTELLATIONS) {
      const daz = shortestAngleDiffDeg(c.azimuthDeg, this.azimuthDeg);
      const del = c.elevationDeg - this.elevationDeg;
      if (Math.hypot(daz, del) <= c.angularRadiusDeg * 0.72) {
        locked = c;
        break;
      }
    }

    if (locked && !this.discoveredIds.has(locked.id)) {
      if (this.focusTargetId !== locked.id) {
        this.focusTargetId = locked.id;
        this.focusProgress = 0;
        this._lastTickStep = 0;
      }
      this.focusProgress = Math.min(1, this.focusProgress + clampedDt * 0.92);
      const tickStep = Math.floor(this.focusProgress * 5);
      if (tickStep > this._lastTickStep && tickStep < 5) {
        this._lastTickStep = tickStep;
        this.onTick?.(this.focusProgress);
      }
      if (this.focusProgress >= 1) {
        this.discoveredIds.add(locked.id);
        this.discoverFlash = 1.0;
        this.lastDiscoveredInfo = locked;
        this.focusTargetId = null;
        this.focusProgress = 0;
        this.onDiscover?.(locked);
      }
    } else {
      this.focusTargetId = locked ? locked.id : null;
      this.focusProgress = Math.max(0, this.focusProgress - clampedDt * 1.8);
      if (this.focusProgress === 0) this._lastTickStep = 0;
    }

    // Падающие звёзды (чаще ночью, но бывают и в звёздном фильтре днём)
    const isNight = gameHour >= 19.5 || gameHour <= 5.5;
    if (this.meteor) {
      this.meteor.age += clampedDt;
      this.meteor.az = wrapDeg360(this.meteor.az + this.meteor.vaz * clampedDt);
      this.meteor.el += this.meteor.vel * clampedDt;
      if (this.meteor.age >= this.meteor.life) {
        this.meteor = null;
        this.meteorCooldown = isNight ? (6.5 + Math.random() * 5.0) : (10.5 + Math.random() * 6.5);
      }
    } else {
      this.meteorCooldown -= clampedDt;
      if (this.meteorCooldown <= 0) {
        this.meteor = {
          az: wrapDeg360(this.azimuthDeg + (Math.random() - 0.5) * 26),
          el: Math.max(20, Math.min(72, this.elevationDeg + 8 + (Math.random() - 0.5) * 10)),
          vaz: (Math.random() < 0.5 ? -1 : 1) * (12 + Math.random() * 6),
          vel: -(9 + Math.random() * 5),
          age: 0,
          life: 2.8,
          spotted: false
        };
      }
    }

    if (this._ctx && this._canvas) {
      this.render(gameHour);
    }
  }

  render(gameHour = 22.0) {
    const ctx = this._ctx;
    const canvas = this._canvas;
    if (!ctx || !canvas) return;
    const w = canvas.width;
    const h = canvas.height;
    const cx = w * 0.5;
    const cy = h * 0.5;
    const radius = Math.min(w, h) * 0.44;
    const uiScale = Math.max(0.9, Math.min(2.2, Math.min(w, h) / 520));
    const pxPerDeg = (radius / 26) * this.zoom;

    ctx.clearRect(0, 0, w, h);

    // 1. Окуляр: клип по кругу
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.clip();

    // Глубокое звёздное небо (адаптация оттенка к времени суток)
    const isSunset = (gameHour >= 17.5 && gameHour <= 20.5) || (gameHour >= 5.0 && gameHour <= 7.0);
    const skyGrad = ctx.createRadialGradient(cx, cy - radius * 0.2, radius * 0.1, cx, cy, radius * 1.05);
    if (isSunset) {
      skyGrad.addColorStop(0, '#162044');
      skyGrad.addColorStop(0.65, '#1e2450');
      skyGrad.addColorStop(1, '#3b2548');
    } else {
      skyGrad.addColorStop(0, '#0a1430');
      skyGrad.addColorStop(0.65, '#0f1e42');
      skyGrad.addColorStop(1, '#162952');
    }
    ctx.fillStyle = skyGrad;
    ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);

    // Координатная проекция (az, el) -> (sx, sy)
    const proj = (az, el) => ({
      x: cx + shortestAngleDiffDeg(az, this.azimuthDeg) * pxPerDeg,
      y: cy - (el - this.elevationDeg) * pxPerDeg
    });

    // 2. Фоновые звёзды
    for (const st of this.bgStars) {
      const p = proj(st.az, st.el);
      if (Math.hypot(p.x - cx, p.y - cy) > radius + 6) continue;
      const tw = 0.55 + 0.45 * Math.sin(this._time * st.speed + st.phase);
      ctx.globalAlpha = tw * 0.85;
      ctx.fillStyle = st.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, st.r * (0.85 + 0.25 * this.zoom) * uiScale, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // 3. Созвездия
    for (const c of CONSTELLATIONS) {
      const center = proj(c.azimuthDeg, c.elevationDeg);
      const scalePx = c.angularRadiusDeg * pxPerDeg;
      if (Math.hypot(center.x - cx, center.y - cy) > radius + scalePx * 1.4) continue;

      const discovered = this.discoveredIds.has(c.id);
      const focusing = this.focusTargetId === c.id && !discovered;
      const lineAlpha = discovered ? 0.78 : (focusing ? 0.15 + this.focusProgress * 0.75 : 0.0);

      const starPts = c.stars.map(([nx, ny, mag]) => ({
        x: center.x + nx * scalePx,
        y: center.y - ny * scalePx,
        mag
      }));

      if (lineAlpha > 0.02) {
        ctx.save();
        ctx.strokeStyle = c.color;
        ctx.globalAlpha = lineAlpha;
        ctx.lineWidth = (discovered ? 2.4 : 2.0) * uiScale;
        ctx.shadowColor = c.color;
        ctx.shadowBlur = 8;
        ctx.beginPath();
        for (const [a, b] of c.edges) {
          ctx.moveTo(starPts[a].x, starPts[a].y);
          ctx.lineTo(starPts[b].x, starPts[b].y);
        }
        ctx.stroke();
        ctx.restore();
      }

      // Звёзды созвездия
      for (const sp of starPts) {
        const sr = (2.6 + sp.mag * 1.8) * (discovered ? 1.08 : 0.96) * uiScale;
        ctx.save();
        ctx.fillStyle = c.color;
        ctx.shadowColor = c.color;
        ctx.shadowBlur = discovered ? 12 : 7;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, sr, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, sr * 0.45, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      if (discovered) {
        ctx.save();
        ctx.font = `700 ${Math.round(14 * uiScale)}px "GoldenHarvestUI", system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillStyle = c.color;
        ctx.shadowColor = '#000000';
        ctx.shadowBlur = 6;
        ctx.fillText(c.name, center.x, center.y + scalePx + 18 * uiScale);
        ctx.restore();
      }
    }

    // 4. Падающая звезда (метеор)
    if (this.meteor && !this.meteor.spotted) {
      const mp = proj(this.meteor.az, this.meteor.el);
      const tail = proj(this.meteor.az - this.meteor.vaz * 0.24, this.meteor.el - this.meteor.vel * 0.24);
      const fade = Math.sin((this.meteor.age / this.meteor.life) * Math.PI);
      ctx.save();
      const grad = ctx.createLinearGradient(mp.x, mp.y, tail.x, tail.y);
      grad.addColorStop(0, `rgba(255, 248, 200, ${0.95 * fade})`);
      grad.addColorStop(1, 'rgba(130, 210, 255, 0)');
      ctx.strokeStyle = grad;
      ctx.lineWidth = 3.5 * uiScale;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(mp.x, mp.y);
      ctx.lineTo(tail.x, tail.y);
      ctx.stroke();

      ctx.fillStyle = `rgba(255, 255, 240, ${fade})`;
      ctx.beginPath();
      ctx.arc(mp.x, mp.y, 4.2 * uiScale, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 5. Вспышка при открытии
    if (this.discoverFlash > 0) {
      ctx.fillStyle = `rgba(255, 232, 145, ${this.discoverFlash * 0.28})`;
      ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
    }

    // 6. Центральное латунное перекрестие и кольцо фокусировки
    const chOut = 26 * uiScale;
    const chIn = 9 * uiScale;
    ctx.strokeStyle = 'rgba(242, 198, 92, 0.56)';
    ctx.lineWidth = 1.6 * uiScale;
    ctx.beginPath();
    ctx.moveTo(cx - chOut, cy); ctx.lineTo(cx - chIn, cy);
    ctx.moveTo(cx + chIn, cy); ctx.lineTo(cx + chOut, cy);
    ctx.moveTo(cx, cy - chOut); ctx.lineTo(cx, cy - chIn);
    ctx.moveTo(cx, cy + chIn); ctx.lineTo(cx, cy + chOut);
    ctx.stroke();

    if (this.focusProgress > 0.01) {
      ctx.strokeStyle = '#ffd966';
      ctx.lineWidth = 4 * uiScale;
      ctx.beginPath();
      ctx.arc(cx, cy, 34 * uiScale, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * this.focusProgress);
      ctx.stroke();
    }

    // 7. Подсказка-стрелка на ободе к ближайшему неоткрытому созвездию
    const nearest = this.getNearestUndiscovered();
    if (nearest && nearest.dist > 11) {
      const ang = Math.atan2(-nearest.del, nearest.daz);
      const ax = cx + Math.cos(ang) * (radius - 18 * uiScale);
      const ay = cy + Math.sin(ang) * (radius - 18 * uiScale);
      ctx.save();
      ctx.translate(ax, ay);
      ctx.rotate(ang);
      ctx.fillStyle = 'rgba(255, 217, 102, 0.86)';
      ctx.beginPath();
      ctx.moveTo(8.5 * uiScale, 0);
      ctx.lineTo(-6 * uiScale, -5.8 * uiScale);
      ctx.lineTo(-6 * uiScale, 5.8 * uiScale);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    ctx.restore();

    // 8. Внешний латунный обод окуляра с градусными делениями
    ctx.save();
    ctx.strokeStyle = '#d9a43d';
    ctx.lineWidth = 6 * uiScale;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#24180d';
    ctx.lineWidth = 2.5 * uiScale;
    ctx.beginPath();
    ctx.arc(cx, cy, radius + 3.5 * uiScale, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

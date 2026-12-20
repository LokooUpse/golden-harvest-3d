/**
 * BalePhysics.js — Физический движок перекидывания тюков (v2.9.0).
 *
 * Использует полунеявный метод Эйлера (Semi-Implicit Euler) с фиксированным шагом dt = 1/60:
 * - Квадратичное аэродинамическое сопротивление воздуха: a_drag = -(k_d / m) * |v| * v
 * - Наследование импульса (инерции) игрока при броске: v0 = v_player * k_inertia + v_throw
 * - Упругий отскок от земли с коэффициентом восстановления (e) и сухим трением Кулона (μ)
 * - Реалистичное вращение (угловая скорость ω) в полёте и при перекатывании по траве
 * - Мягкий предиктивный aim-assist для кооперативных пасов напарнику
 * - Единая функция шага для реального тюка и 3D-дуги прицеливания (100% совпадение точки падения)
 */

export const BALE_PHYSICS = {
  FIXED_DT: 1 / 60,
  GRAVITY: 14.8,             // м/с² — сочная, ощутимая дуга броска
  AIR_DRAG: 0.048,           // коэффициент квадратичного сопротивления воздуха
  RESTITUTION: 0.34,         // коэффициент упругости отскока от земли
  IMPACT_FRICTION: 0.58,     // кулоновское трение при ударе о землю
  ROLL_DRAG: 2.8,            // сопротивление качению по траве/брусчатке
  INERTIA_INHERIT: 0.62,     // доля скорости бегущего игрока, передаваемая тюку
  MIN_CHARGE: 0.25,          // минимальная сила при быстром тапе
  CHARGE_TIME: 0.85,         // секунд до 100% заряда броска
  MIN_SPEED: 6.8,            // м/с при минимальном заряде (стандартный тюк)
  MAX_SPEED: 16.4,           // м/с при полном заряде (стандартный тюк)
  HEAVY_MASS: 1.42,          // тяжёлый тюк комбайна массивнее и летит чуть ниже/тяжелее
  STD_MASS: 1.0,
  UP_PITCH_BIAS: 0.24,       // естественный угол возвышения броска вверх (v3.8.2: плавно снижается при взгляде вверх)
  CATCH_RADIUS: 1.85,        // радиус ловли летящего тюка напарником
  BAKERY_DUNK_RADIUS: 4.9,   // радиус автосдачи заброшенного тюка в пекарню
  STOP_SPEED_SQ: 0.032,      // порог полной остановки без микродрожания
};

/**
 * Плавная кривая заряда силы броска (ease-out quad) для приятного контроля.
 */
export function evalChargeCurve(chargeNorm) {
  const t = Math.max(0, Math.min(1, Number(chargeNorm) || 0));
  const eased = 1 - (1 - t) * (1 - t);
  return BALE_PHYSICS.MIN_CHARGE + (1 - BALE_PHYSICS.MIN_CHARGE) * eased;
}

/**
 * Вычисляет начальную скорость и угловую скорость брошенного тюка.
 * Поддерживает наследование скорости игрока (инерция) и мягкий предиктивный пас напарнику.
 */
export function computeBaleLaunch({
  origin,
  aimDir,
  playerVel = { x: 0, y: 0, z: 0 },
  chargeNorm = 0.6,
  isHeavy = false,
  peerTarget = null,
}) {
  const mass = isHeavy ? BALE_PHYSICS.HEAVY_MASS : BALE_PHYSICS.STD_MASS;
  const power = evalChargeCurve(chargeNorm);
  // Тяжёлый тюк при том же усилии получает импульс p/sqrt(m)
  const speed = (BALE_PHYSICS.MIN_SPEED + (BALE_PHYSICS.MAX_SPEED - BALE_PHYSICS.MIN_SPEED) * power) / Math.sqrt(mass);

  // Нормализуем направление взгляда и добавляем естественный угол возвышения вверх,
  // который мягко убывает, когда игрок уже целится вверх (например, в баскетбольное кольцо)
  let dx = aimDir.x || 0;
  const aimY = aimDir.y || 0;
  const pitchTaper = Math.max(0.18, 1.0 - Math.max(0, aimY) * 1.15);
  let dy = aimY + BALE_PHYSICS.UP_PITCH_BIAS * (0.72 + 0.28 * power) * pitchTaper;
  let dz = aimDir.z || -1;
  // Ограничиваем вертикальный угол, чтобы тюк не летел строго в пол или строго в зенит
  dy = Math.max(0.10, Math.min(0.86, dy));
  const len = Math.hypot(dx, dy, dz) || 1;
  dx /= len;
  dy /= len;
  dz /= len;

  let vx = dx * speed + (playerVel.x || 0) * BALE_PHYSICS.INERTIA_INHERIT;
  let vy = dy * speed + Math.max(0, (playerVel.y || 0) * 0.45);
  let vz = dz * speed + (playerVel.z || 0) * BALE_PHYSICS.INERTIA_INHERIT;

  let assistTargetId = null;

  // Мягкий предиктивный aim-assist для кооперативных пасов напарнику
  if (peerTarget && peerTarget.pid) {
    const toPeerX = peerTarget.x - origin.x;
    const toPeerZ = peerTarget.z - origin.z;
    const horizDist = Math.hypot(toPeerX, toPeerZ);
    if (horizDist >= 2.8 && horizDist <= 24.0) {
      const hAimLen = Math.hypot(dx, dz) || 1;
      const cosAngle = (toPeerX * (dx / hAimLen) + toPeerZ * (dz / hAimLen)) / horizDist;
      // Конус ±20° (cos(20°) ≈ 0.9397)
      if (cosAngle >= 0.935) {
        const horizSpeed = Math.max(4.0, Math.hypot(vx, vz));
        // 2 итерации предиктивного упреждения (Predictive Aim Mathematics)
        let tFlight = Math.min(2.1, horizDist / horizSpeed);
        let predX = peerTarget.x + (peerTarget.vx || 0) * tFlight * 0.55;
        let predZ = peerTarget.z + (peerTarget.vz || 0) * tFlight * 0.55;
        tFlight = Math.min(2.1, Math.hypot(predX - origin.x, predZ - origin.z) / horizSpeed);
        predX = peerTarget.x + (peerTarget.vx || 0) * tFlight * 0.55;
        predZ = peerTarget.z + (peerTarget.vz || 0) * tFlight * 0.55;
        const predY = (peerTarget.y || 0) + 1.15;

        // Баллистическое решение с поправкой на сопротивление воздуха (~1.06)
        const dragComp = 1 + BALE_PHYSICS.AIR_DRAG * tFlight * 1.15;
        const reqVx = ((predX - origin.x) / Math.max(0.22, tFlight)) * dragComp;
        const reqVz = ((predZ - origin.z) / Math.max(0.22, tFlight)) * dragComp;
        const reqVy = (predY - origin.y + 0.5 * BALE_PHYSICS.GRAVITY * tFlight * tFlight) / Math.max(0.22, tFlight);

        // Мягкое смешивание 38% (ощущается как «умный пас», не отбирая контроль у игрока)
        const blend = 0.38 * Math.min(1, (cosAngle - 0.935) / 0.055);
        vx = vx * (1 - blend) + reqVx * blend;
        vy = vy * (1 - blend) + Math.min(13.5, Math.max(3.2, reqVy)) * blend;
        vz = vz * (1 - blend) + reqVz * blend;
        assistTargetId = peerTarget.pid;
      }
    }
  }

  // Начальная угловая скорость вращения (кувырок вперёд по направлению броска)
  const hSpd = Math.hypot(vx, vz) || 1;
  const spinMag = (2.8 + power * 4.4) / Math.sqrt(mass);
  const wx = (vz / hSpd) * spinMag;
  const wy = (Math.random() - 0.5) * 1.4;
  const wz = -(vx / hSpd) * spinMag;

  return { vx, vy, vz, wx, wy, wz, mass, power, assistTargetId };
}

/**
 * Выполняет один шаг физики тюка (Semi-Implicit Euler).
 * Используется И для симуляции реального тюка, И для расчёта 3D-дуги прицеливания!
 *
 * @param {object} state - { x, y, z, vx, vy, vz, wx, wy, wz, radius, mass, landed, bounces }
 * @param {number} dt - фиксированный шаг времени (обычно 1/60)
 * @param {Array<{x:number, z:number, r:number}>} [obstacles] - круглые препятствия мира
 * @param {number} [worldBound=62] - граница игровой карты
 * @returns {{ bounced: boolean, impactSpeed: number, obstacleHit: boolean }}
 */
export function stepBalePhysics(state, dt = BALE_PHYSICS.FIXED_DT, obstacles = null, worldBound = 62) {
  const res = { bounced: false, impactSpeed: 0, obstacleHit: false };
  if (state.landed) return res;

  const mass = state.mass || BALE_PHYSICS.STD_MASS;
  const radius = state.radius || 0.48;

  // 1. Ускорения: гравитация + квадратичное сопротивление воздуха
  const speed = Math.hypot(state.vx, state.vy, state.vz);
  const dragFactor = (BALE_PHYSICS.AIR_DRAG * speed) / mass;

  const ax = -state.vx * dragFactor;
  const ay = -BALE_PHYSICS.GRAVITY - state.vy * dragFactor;
  const az = -state.vz * dragFactor;

  // 2. Полунеявный Эйлер: сначала скорость, затем позиция
  state.vx += ax * dt;
  state.vy += ay * dt;
  state.vz += az * dt;

  state.x += state.vx * dt;
  state.y += state.vy * dt;
  state.z += state.vz * dt;

  // 3. Столкновение с землёй (y = radius)
  if (state.y <= radius) {
    state.y = radius;
    const impact = -state.vy;
    if (impact > 1.35) {
      // Упругий отскок + кулоновское трение по касательной
      state.vy = impact * BALE_PHYSICS.RESTITUTION;
      const damp = Math.max(0.25, 1 - BALE_PHYSICS.IMPACT_FRICTION * Math.min(1, impact / 9.0));
      state.vx *= damp;
      state.vz *= damp;
      if (state.wx !== undefined) {
        // Связываем вращение с качением после удара
        state.wx = state.vz / Math.max(0.25, radius);
        state.wz = -state.vx / Math.max(0.25, radius);
        state.wy *= 0.45;
      }
      state.bounces = (state.bounces || 0) + 1;
      res.bounced = true;
      res.impactSpeed = impact;
    } else {
      // Плавное качение и затухание по траве без микродрожания
      state.vy = 0;
      const rollDecay = Math.exp(-BALE_PHYSICS.ROLL_DRAG * dt);
      state.vx *= rollDecay;
      state.vz *= rollDecay;
      if (state.wx !== undefined) {
        state.wx = state.vz / Math.max(0.25, radius);
        state.wz = -state.vx / Math.max(0.25, radius);
        state.wy *= rollDecay;
      }
      const hSq = state.vx * state.vx + state.vz * state.vz;
      if (hSq < BALE_PHYSICS.STOP_SPEED_SQ) {
        state.vx = 0;
        state.vy = 0;
        state.vz = 0;
        if (state.wx !== undefined) { state.wx = 0; state.wy = 0; state.wz = 0; }
        state.landed = true;
      }
    }
  }

  // 4. Мягкий отскок от препятствий (пекарня, магазин, колодец, амбар, деревья)
  if (obstacles && obstacles.length > 0 && state.y < 3.4) {
    for (let i = 0; i < obstacles.length; i++) {
      const ob = obstacles[i];
      if (ob.baleMaxY !== undefined && state.y > ob.baleMaxY) continue;
      if (ob.hx > 0 && ob.hz > 0) {
        const cosR = Math.cos(ob.rotY || 0);
        const sinR = Math.sin(ob.rotY || 0);
        const dx = state.x - ob.x;
        const dz = state.z - ob.z;
        const lx = dx * cosR - dz * sinR;
        const lz = dx * sinR + dz * cosR;
        const cx = Math.max(-ob.hx, Math.min(ob.hx, lx));
        const cz = Math.max(-ob.hz, Math.min(ob.hz, lz));
        const rx = lx - cx;
        const rz = lz - cz;
        const bRad = radius * 0.85;
        const dSq = rx * rx + rz * rz;
        if (dSq < bRad * bRad) {
          let lnx = 0;
          let lnz = 1;
          let nlx = lx;
          let nlz = lz;
          if (dSq > 1e-6) {
            const d = Math.sqrt(dSq);
            lnx = rx / d;
            lnz = rz / d;
            nlx = cx + lnx * bRad;
            nlz = cz + lnz * bRad;
          } else {
            const penX = ob.hx - Math.abs(lx);
            const penZ = ob.hz - Math.abs(lz);
            if (penX < penZ) { lnx = lx >= 0 ? 1 : -1; lnz = 0; nlx = lnx * (ob.hx + bRad); }
            else { lnx = 0; lnz = lz >= 0 ? 1 : -1; nlz = lnz * (ob.hz + bRad); }
          }
          state.x = ob.x + nlx * cosR + nlz * sinR;
          state.z = ob.z - nlx * sinR + nlz * cosR;
          const nx = lnx * cosR + lnz * sinR;
          const nz = -lnx * sinR + lnz * cosR;
          const vn = state.vx * nx + state.vz * nz;
          if (vn < 0) {
            state.vx -= (1 + BALE_PHYSICS.RESTITUTION) * vn * nx;
            state.vz -= (1 + BALE_PHYSICS.RESTITUTION) * vn * nz;
            state.vx *= 0.72;
            state.vz *= 0.72;
            res.obstacleHit = true;
          }
        }
        continue;
      }
      const obR = ob.baleR !== undefined ? ob.baleR : (ob.r || 1.0);
      if (obR <= 0) continue;
      const dx = state.x - ob.x;
      const dz = state.z - ob.z;
      const minD = obR + radius * 0.85;
      const dSq = dx * dx + dz * dz;
      if (dSq < minD * minD && dSq > 1e-6) {
        const d = Math.sqrt(dSq);
        const nx = dx / d;
        const nz = dz / d;
        state.x = ob.x + nx * minD;
        state.z = ob.z + nz * minD;
        const vn = state.vx * nx + state.vz * nz;
        if (vn < 0) {
          state.vx -= (1 + BALE_PHYSICS.RESTITUTION) * vn * nx;
          state.vz -= (1 + BALE_PHYSICS.RESTITUTION) * vn * nz;
          state.vx *= 0.72;
          state.vz *= 0.72;
          res.obstacleHit = true;
        }
      }
    }
  }

  // 5. Границы мира
  if (Math.abs(state.x) > worldBound) {
    state.x = Math.sign(state.x) * worldBound;
    state.vx = -state.vx * 0.4;
  }
  if (Math.abs(state.z) > worldBound) {
    state.z = Math.sign(state.z) * worldBound;
    state.vz = -state.vz * 0.4;
  }

  return res;
}

/**
 * Рассчитывает точки траектории полёта и точную точку первого приземления,
 * используя ТОТ ЖЕ stepBalePhysics и фиксированный шаг dt = 1/60.
 */
/**
 * Единый шаг взаимодействия летящего тюка с баскетбольным щитом и кольцом (v3.8.2).
 * Используется И в реальной физике (FarmWorld), И в предпросмотре дуги (predictBaleTrajectory),
 * чтобы броски от щита и попадания в кольцо совпадали 1-в-1.
 */
export function stepBaleHoopInteraction(state, hoop, dt = BALE_PHYSICS.FIXED_DT) {
  const out = { backboardHit: false, scored: false };
  if (!hoop || !hoop.rimWorldPos || !hoop.boardWorldPos) return out;

  const bp = hoop.boardWorldPos;
  const bn = hoop.boardNormal;
  const br = hoop.boardRight;
  const relX = state.x - bp.x;
  const relY = state.y - bp.y;
  const relZ = state.z - bp.z;
  const distN = relX * bn.x + relZ * bn.z;
  const distR = relX * br.x + relZ * br.z;
  const vDotN = state.vx * bn.x + state.vz * bn.z;

  // 1. Упругий отскок от лицевой стороны щита (удобные броски «от щита» прямо в кольцо)
  const hitThick = 0.44;
  if (distN > -0.14 && distN < hitThick && Math.abs(distR) < hoop.boardHalfW && Math.abs(relY) < hoop.boardHalfH && vDotN < -0.15) {
    state.vx -= 1.46 * vDotN * bn.x;
    state.vz -= 1.46 * vDotN * bn.z;
    // Лёгкое гашение горизонтальной скорости, чтобы мяч/тюк мягко падал в корзину
    state.vx *= 0.82;
    state.vz *= 0.82;
    state.vy *= 0.78;
    const push = hitThick - distN;
    state.x += bn.x * push;
    state.z += bn.z * push;
    out.backboardHit = true;
  }

  const prevX = state._prevHoopX !== undefined ? state._prevHoopX : state.x;
  const prevY = state._prevHoopY !== undefined ? state._prevHoopY : state.y;
  const prevZ = state._prevHoopZ !== undefined ? state._prevHoopZ : state.z;
  state._prevHoopX = state.x;
  state._prevHoopY = state.y;
  state._prevHoopZ = state.z;

  const rim = hoop.rimWorldPos;
  const scoreRadius = Math.max(0.76, (hoop.rimRadius || 0.42) + 0.36);

  // 2. Мягкая воронка кольца: когда падающий тюк проходит прямо над ободом, слегка центрируем его в сетку
  if (!state._hoopScored && state.vy < 1.0 && state.y >= rim.y - 0.12 && state.y <= rim.y + 0.78) {
    const fdx = rim.x - state.x;
    const fdz = rim.z - state.z;
    const fDist = Math.hypot(fdx, fdz);
    if (fDist > 0.02 && fDist <= scoreRadius + 0.18) {
      const pull = Math.min(1, dt * 6.5) * (1 - fDist / (scoreRadius + 0.25));
      state.vx += fdx * pull * 3.8;
      state.vz += fdz * pull * 3.8;
    }
  }

  // 3. Точная проверка пересечения плоскости кольца y = rim.y сверху вниз (не туннелирует даже при низком FPS)
  if (!state._hoopScored && state.vy < 0) {
    let hit = false;
    if (prevY >= rim.y - 0.08 && state.y <= rim.y + 0.18) {
      let cx = state.x;
      let cz = state.z;
      const dySeg = prevY - state.y;
      if (dySeg > 1e-4 && prevY >= rim.y && state.y <= rim.y) {
        const t = (prevY - rim.y) / dySeg;
        cx = prevX + (state.x - prevX) * t;
        cz = prevZ + (state.z - prevZ) * t;
      }
      const hdx = cx - rim.x;
      const hdz = cz - rim.z;
      if (hdx * hdx + hdz * hdz <= scoreRadius * scoreRadius) {
        hit = true;
      }
    }
    if (hit) {
      state._hoopScored = true;
      // Смягчаем горизонтальный импульс при проходе сквозь сетку — красивый «свиш» вниз!
      state.x = state.x * 0.65 + rim.x * 0.35;
      state.z = state.z * 0.65 + rim.z * 0.35;
      state.vx *= 0.22;
      state.vz *= 0.22;
      state.vy = Math.min(state.vy, -2.6);
      out.scored = true;
    }
  }

  return out;
}

export function predictBaleTrajectory(launch, { maxSteps = 160, sampleEvery = 4, obstacles = null, hoop = null } = {}) {
  const sim = {
    x: launch.x,
    y: launch.y,
    z: launch.z,
    vx: launch.vx,
    vy: launch.vy,
    vz: launch.vz,
    radius: launch.radius || 0.48,
    mass: launch.mass || BALE_PHYSICS.STD_MASS,
    landed: false,
    bounces: 0,
    _hoopScored: false,
    _prevHoopX: launch.x,
    _prevHoopY: launch.y,
    _prevHoopZ: launch.z,
  };

  const points = [{ x: sim.x, y: sim.y, z: sim.z }];
  let landing = { x: sim.x, y: sim.radius, z: sim.z };
  let hoopHit = false;

  for (let step = 1; step <= maxSteps; step++) {
    const out = stepBalePhysics(sim, BALE_PHYSICS.FIXED_DT, obstacles);
    if (hoop && step >= 4) {
      const hOut = stepBaleHoopInteraction(sim, hoop, BALE_PHYSICS.FIXED_DT);
      if (hOut.scored) hoopHit = true;
    }
    if (step % sampleEvery === 0) {
      points.push({ x: sim.x, y: sim.y, z: sim.z });
    }
    if (out.bounced || sim.landed) {
      landing = { x: sim.x, y: sim.radius, z: sim.z };
      points.push({ x: sim.x, y: sim.y, z: sim.z });
      break;
    }
  }

  return { points, landing, hoopHit };
}

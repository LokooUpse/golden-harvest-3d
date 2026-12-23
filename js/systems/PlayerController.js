// Единый контроллер управления от первого лица v1.3.0:
// - Пешком: отзывчивое движение WASD / джойстик
// - Техника (трактор/комбайн): плавная инерция разгона, выбег при торможении и лёгкий крен камеры в поворотах
// - Крен камеры (roll) при взмахах косы и поворотах

import * as THREE from 'three';

const _forward = new THREE.Vector3();
const _right = new THREE.Vector3();

export class PlayerController {
  constructor({
    camera,
    domElement,
    onActionTrigger,
    onInteract,
    onExitVehicle,
    onToggleShop,
    onToggleJournal,
    onToggleCruise,
    onToggleMute,
    onPointerLockLost,
    onSelectToolIndex,
    onTogglePause
  }) {
    this.camera = camera;
    this.domElement = domElement;
    this.onActionTrigger = onActionTrigger;
    this.onInteract = onInteract;
    this.onExitVehicle = onExitVehicle;
    this.onToggleShop = onToggleShop;
    this.onToggleJournal = onToggleJournal;
    this.onToggleCruise = onToggleCruise;
    this.onToggleMute = onToggleMute;
    this.onPointerLockLost = onPointerLockLost;
    this.onSelectToolIndex = onSelectToolIndex;
    this.onTogglePause = onTogglePause;
    this.cruiseControl = false;
    this.cameraShakeEnabled = true;

    this.position = new THREE.Vector3(0, 1.72, 7.2);
    this.yaw = 0;
    this.pitch = -0.06;
    this.sensitivity = 1.0;
    this.joystickScale = 1.0;

    // Вектор скорости для инерции техники и плавного крена камеры
    this.velX = 0;
    this.velZ = 0;
    this._currentRoll = 0;
    this._smoothYaw = 0;
    this._wasVehicle = false;

    this.enabled = false;
    this.keys = new Set();
    this.isActionHeld = false;
    this.isPointerLocked = false;

    this._dragLookActive = false;
    this._dragLastX = 0;
    this._dragLastY = 0;

    this.joyMoveX = 0;
    this.joyMoveY = 0;
    this._joyTouchId = null;
    this._joyOriginX = 0;
    this._joyOriginY = 0;
    this._lookTouchId = null;
    this._lookLastX = 0;
    this._lookLastY = 0;

    this._bindKeyboardAndMouse();
    this._bindTouchControls();
  }

  setEnabled(flag) {
    this.enabled = !!flag;
    if (!this.enabled) {
      this.keys.clear();
      this.isActionHeld = false;
      this.joyMoveX = 0;
      this.joyMoveY = 0;
      this._joyTouchId = null;
      this._lookTouchId = null;
      this._dragLookActive = false;
      if (this._joyKnob) this._joyKnob.style.transform = 'translate(0px, 0px)';
      if (document.pointerLockElement === this.domElement) {
        try { document.exitPointerLock?.(); } catch (_) {}
      }
    }
  }

  requestPointerLock() {
    if (!this.enabled) return;
    try {
      const res = this.domElement?.requestPointerLock?.();
      if (res && typeof res.catch === 'function') res.catch(() => {});
    } catch (_) {}
  }

  _bindKeyboardAndMouse() {
    window.addEventListener('keydown', (e) => {
      if (e.code === 'Escape') {
        if (e.repeat) return;
        this.onTogglePause?.();
        return;
      }
      if (e.code === 'KeyM') {
        if (e.repeat) return;
        const tag = document.activeElement?.tagName;
        if (tag !== 'INPUT' && tag !== 'TEXTAREA' && tag !== 'SELECT') {
          this.onToggleMute?.();
        }
        return;
      }
      if (!this.enabled) return;

      this.keys.add(e.code);

      if (e.code === 'Space') {
        e.preventDefault();
        this.isActionHeld = true;
        this.onActionTrigger?.();
      } else if (e.code === 'KeyE') {
        if (!e.repeat) this.onInteract?.();
      } else if (e.code === 'KeyF') {
        if (!e.repeat) this.onExitVehicle?.();
      } else if (e.code === 'KeyB' || e.code === 'Tab') {
        e.preventDefault();
        if (!e.repeat) this.onToggleShop?.();
      } else if (e.code === 'KeyJ') {
        if (!e.repeat) this.onToggleJournal?.();
      } else if (e.code === 'KeyC') {
        if (!e.repeat) this.onToggleCruise?.();
      } else if (e.code.startsWith('Digit')) {
        if (e.repeat) return;
        const idx = parseInt(e.code.slice(5), 10) - 1;
        if (idx >= 0 && idx <= 5) this.onSelectToolIndex?.(idx);
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
      if (e.code === 'Space') this.isActionHeld = false;
    });

    const resetInputs = () => {
      this.keys.clear();
      this.isActionHeld = false;
      this._dragLookActive = false;
      this.joyMoveX = 0;
      this.joyMoveY = 0;
      this._joyTouchId = null;
      this._lookTouchId = null;
      if (this._joyKnob) this._joyKnob.style.transform = 'translate(0px, 0px)';
    };
    window.addEventListener('blur', resetInputs);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') resetInputs();
    });

    document.addEventListener('pointerlockchange', () => {
      const wasLocked = this.isPointerLocked;
      this.isPointerLocked = document.pointerLockElement === this.domElement;
      if (wasLocked && !this.isPointerLocked && this.enabled) {
        this.onPointerLockLost?.();
      }
    });

    this.domElement.addEventListener('mousedown', (e) => {
      if (!this.enabled) return;
      if (e.button === 0) {
        if (!this.isPointerLocked && document.pointerLockElement !== this.domElement) {
          this.requestPointerLock();
        }
        this.isActionHeld = true;
        this.onActionTrigger?.();
        this._dragLookActive = true;
        this._dragLastX = e.clientX;
        this._dragLastY = e.clientY;
      } else if (e.button === 2) {
        this._dragLookActive = true;
        this._dragLastX = e.clientX;
        this._dragLastY = e.clientY;
      }
    });

    window.addEventListener('mouseup', () => {
      this.isActionHeld = false;
      this._dragLookActive = false;
    });

    window.addEventListener('mousemove', (e) => {
      if (!this.enabled) return;
      const sens = 0.0022 * this.sensitivity;
      if (this.isPointerLocked) {
        this.yaw -= e.movementX * sens;
        this.pitch = clampPitch(this.pitch - e.movementY * sens);
      } else if (this._dragLookActive) {
        const dx = e.clientX - this._dragLastX;
        const dy = e.clientY - this._dragLastY;
        this._dragLastX = e.clientX;
        this._dragLastY = e.clientY;
        this.yaw -= dx * sens * 1.45;
        this.pitch = clampPitch(this.pitch - dy * sens * 1.45);
      }
    });

    this.domElement.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  _bindTouchControls() {
    const joyBase = document.getElementById('mobile-joystick-base');
    const joyKnob = document.getElementById('mobile-joystick-knob');
    this._joyKnob = joyKnob;
    const lookZone = document.getElementById('mobile-look-zone');
    const mowBtn = document.getElementById('mobile-mow-btn');

    if (joyBase && joyKnob) {
      const deadzone = 0.12;

      const updateKnob = (clientX, clientY) => {
        const maxR = 44 * (this.joystickScale || 1.0);
        const dx = clientX - this._joyOriginX;
        const dy = clientY - this._joyOriginY;
        const dist = Math.hypot(dx, dy);
        const clamped = Math.min(dist, maxR);
        const nx = dist > 0.001 ? (dx / dist) * (clamped / maxR) : 0;
        const ny = dist > 0.001 ? (dy / dist) * (clamped / maxR) : 0;

        this.joyMoveX = Math.abs(nx) < deadzone ? 0 : nx;
        this.joyMoveY = Math.abs(ny) < deadzone ? 0 : ny;
        joyKnob.style.transform = `translate(${nx * maxR}px, ${ny * maxR}px)`;
      };

      joyBase.addEventListener('touchstart', (e) => {
        if (!this.enabled) return;
        e.preventDefault();
        if (this._joyTouchId !== null) return;
        const t = e.changedTouches[0];
        this._joyTouchId = t.identifier;
        const rect = joyBase.getBoundingClientRect();
        this._joyOriginX = rect.left + rect.width * 0.5;
        this._joyOriginY = rect.top + rect.height * 0.5;
        updateKnob(t.clientX, t.clientY);
      }, { passive: false });

      window.addEventListener('touchmove', (e) => {
        if (!this.enabled || this._joyTouchId === null) return;
        for (const t of e.changedTouches) {
          if (t.identifier === this._joyTouchId) {
            updateKnob(t.clientX, t.clientY);
            break;
          }
        }
      }, { passive: true });

      const endJoy = (e) => {
        if (this._joyTouchId === null) return;
        for (const t of e.changedTouches) {
          if (t.identifier === this._joyTouchId) {
            this._joyTouchId = null;
            this.joyMoveX = 0;
            this.joyMoveY = 0;
            joyKnob.style.transform = 'translate(0px, 0px)';
            break;
          }
        }
      };
      window.addEventListener('touchend', endJoy);
      window.addEventListener('touchcancel', endJoy);
    }

    if (lookZone) {
      lookZone.addEventListener('touchstart', (e) => {
        if (!this.enabled) return;
        if (this._lookTouchId !== null) return;
        const t = e.changedTouches[0];
        this._lookTouchId = t.identifier;
        this._lookLastX = t.clientX;
        this._lookLastY = t.clientY;
      }, { passive: true });

      lookZone.addEventListener('touchmove', (e) => {
        if (!this.enabled || this._lookTouchId === null) return;
        e.preventDefault();
        for (const t of e.changedTouches) {
          if (t.identifier === this._lookTouchId) {
            const dx = t.clientX - this._lookLastX;
            const dy = t.clientY - this._lookLastY;
            this._lookLastX = t.clientX;
            this._lookLastY = t.clientY;
            const sens = 0.0046 * this.sensitivity;
            this.yaw -= dx * sens;
            this.pitch = clampPitch(this.pitch - dy * sens);
            break;
          }
        }
      }, { passive: false });

      const endLook = (e) => {
        if (this._lookTouchId === null) return;
        for (const t of e.changedTouches) {
          if (t.identifier === this._lookTouchId) {
            this._lookTouchId = null;
            break;
          }
        }
      };
      lookZone.addEventListener('touchend', endLook);
      lookZone.addEventListener('touchcancel', endLook);
    }

    if (mowBtn) {
      mowBtn.addEventListener('touchstart', (e) => {
        if (!this.enabled) return;
        e.preventDefault();
        this.isActionHeld = true;
        this.onActionTrigger?.();
      }, { passive: false });

      const endMow = () => { this.isActionHeld = false; };
      mowBtn.addEventListener('touchend', endMow);
      mowBtn.addEventListener('touchcancel', endMow);
    }
  }

  getForwardXZ(outVec) {
    return outVec.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw)).normalize();
  }

  update(dt, moveSpeed, targetEyeHeight, resolveCollision, { isVehicle = false, extraRoll = 0, extraPitch = 0 } = {}) {
    let inputForward = 0;
    let inputRight = 0;

    if (this.enabled) {
      if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) inputForward += 1;
      if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) {
        inputForward -= 1;
        if (this.cruiseControl) this.cruiseControl = false;
      }
      if (isVehicle && this.cruiseControl && inputForward === 0 && Math.abs(this.joyMoveY) < 0.15) {
        inputForward = 1;
      }
      if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) inputRight += 1;
      if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) inputRight -= 1;

      if (Math.abs(this.joyMoveX) > 0 || Math.abs(this.joyMoveY) > 0) {
        inputRight += this.joyMoveX;
        inputForward -= this.joyMoveY;
      }
    }

    const len = Math.hypot(inputForward, inputRight);
    let targetVx = 0;
    let targetVz = 0;
    if (len > 0.01) {
      const scale = Math.min(1, len);
      const nf = (inputForward / len) * scale;
      const nr = (inputRight / len) * scale;

      _forward.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
      _right.set(Math.cos(this.yaw), 0, -Math.sin(this.yaw));

      targetVx = (_forward.x * nf + _right.x * nr) * moveSpeed;
      targetVz = (_forward.z * nf + _right.z * nr) * moveSpeed;
    }

    // Физика тяжёлой техники: ощутимый плавный разгон, выбег при торможении и инерция руля
    if (isVehicle && !this._wasVehicle) {
      this._smoothYaw = this.yaw;
    }
    this._wasVehicle = isVehicle;

    const accelRate = isVehicle ? (len > 0.01 ? 2.5 : 1.9) : 16.0;
    const blend = Math.min(1, dt * accelRate);
    this.velX += (targetVx - this.velX) * blend;
    this.velZ += (targetVz - this.velZ) * blend;

    const currentSpeed = Math.hypot(this.velX, this.velZ);
    const isMoving = currentSpeed > 0.35;
    if (currentSpeed > 0.02) {
      this.position.x += this.velX * dt;
      this.position.z += this.velZ * dt;
    }

    resolveCollision?.(this.position);

    this.position.y += (targetEyeHeight - this.position.y) * Math.min(1, dt * 8);

    // Плавная инерция руля/поворота на технике
    if (isVehicle) {
      this._smoothYaw += (this.yaw - this._smoothYaw) * Math.min(1, dt * 9.5);
    } else {
      this._smoothYaw = this.yaw;
    }

    // Мягкий крен камеры при поворотах техники / стрейфе + импульс от взмаха косы
    const steerClamped = Math.max(-1, Math.min(1, inputRight));
    const shakeOn = this.cameraShakeEnabled !== false;
    const targetRoll = shakeOn ? (-steerClamped * (isVehicle ? 0.044 : 0.016) + extraRoll) : 0;
    this._currentRoll += (targetRoll - this._currentRoll) * Math.min(1, dt * 8.5);

    this.camera.position.copy(this.position);
    this.camera.rotation.order = 'YXZ';
    this.camera.rotation.y = this._smoothYaw;
    this.camera.rotation.x = clampPitch(this.pitch + (shakeOn ? extraPitch : 0));
    this.camera.rotation.z = shakeOn ? this._currentRoll : 0;

    return {
      isMoving,
      speedRatio: Math.min(1, currentSpeed / Math.max(1, moveSpeed)),
      steerInput: steerClamped
    };
  }
}

function clampPitch(p) {
  return Math.max(-1.12, Math.min(1.05, p));
}

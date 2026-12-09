/**
 * Direct-screen mobile & touch UX controller:
 * - Zero blocking corner joystick: tap floor/roads to walk or hold-slide on screen to steer
 * - 1-finger swipe anywhere orbits camera 360° around the avatar; 2-finger pinch zooms
 * - Compact floating action bar for Jump, Drone climb/land, and Vehicle horn/exit (no redundant OPEN buttons)
 */
export class TouchControls {
  constructor(rootEl, { onJump, onInteract, onToggleDrone, onRecallDrone, onCallTaxi, onExitRide, onHorn }) {
    this.rootEl = rootEl;
    this.onJump = onJump;
    this.onInteract = onInteract;
    this.onToggleDrone = onToggleDrone;
    this.onRecallDrone = onRecallDrone;
    this.onCallTaxi = onCallTaxi;
    this.onExitRide = onExitRide;
    this.onHorn = onHorn;

    this.climbInput = 0;
    this.visible = false;
    this._cleanupViewport = null;

    this.render();
    this.autoDetect();
  }

  isTouchViewport() {
    if (typeof window === 'undefined') return false;
    const coarse = window.matchMedia?.('(pointer: coarse)')?.matches ?? false;
    return 'ontouchstart' in window || (navigator && navigator.maxTouchPoints > 0) || coarse || window.innerWidth <= 960;
  }

  autoDetect() {
    if (typeof window === 'undefined') return;
    this.setVisible(this.isTouchViewport());
  }

  setVisible(next) {
    this.visible = Boolean(next);
    if (this.rootEl) {
      this.rootEl.classList.toggle('hidden', !this.visible);
    }
  }

  toggle() {
    this.setVisible(!this.visible);
    return this.visible;
  }

  render() {
    if (!this.rootEl) return;
    this.rootEl.innerHTML = `
      <div class="touch-actions">
        <div class="touch-walk-group" id="touch-walk-group">
          <button type="button" class="pixel-btn touch-btn accent" id="touch-btn-jump">⬆ JUMP</button>
        </div>
        <div class="touch-drone-group hidden" id="touch-drone-group">
          <button type="button" class="pixel-btn touch-btn accent" id="touch-btn-up">▲ UP</button>
          <button type="button" class="pixel-btn touch-btn" id="touch-btn-down">▼ DOWN</button>
          <button type="button" class="pixel-btn touch-btn danger" id="touch-btn-exit-drone">LAND</button>
        </div>
        <div class="touch-ride-group hidden" id="touch-ride-group">
          <button type="button" class="pixel-btn touch-btn" id="touch-btn-horn">🔔 HORN</button>
          <button type="button" class="pixel-btn touch-btn accent" id="touch-btn-taxi-dest">🗺 DEST</button>
          <button type="button" class="pixel-btn touch-btn danger" id="touch-btn-exit-ride">EXIT</button>
        </div>
      </div>
    `;

    this.rootEl.querySelector('#touch-btn-jump')?.addEventListener('click', () => this.onJump?.());
    this.rootEl.querySelector('#touch-btn-exit-drone')?.addEventListener('click', () => this.onToggleDrone?.());
    this.rootEl.querySelector('#touch-btn-horn')?.addEventListener('click', () => this.onHorn?.());
    this.rootEl.querySelector('#touch-btn-taxi-dest')?.addEventListener('click', () => this.onCallTaxi?.());
    this.rootEl.querySelector('#touch-btn-exit-ride')?.addEventListener('click', () => this.onExitRide?.());

    const bindHold = (btnId, val) => {
      const btn = this.rootEl.querySelector(btnId);
      if (!btn) return;
      const start = (e) => {
        e.preventDefault();
        this.climbInput = val;
      };
      const stop = () => {
        if (this.climbInput === val) this.climbInput = 0;
      };
      btn.addEventListener('pointerdown', start);
      btn.addEventListener('pointerup', stop);
      btn.addEventListener('pointercancel', stop);
      btn.addEventListener('pointerleave', stop);
    };

    bindHold('#touch-btn-up', 1);
    bindHold('#touch-btn-down', -1);
  }

  /**
   * Attaches unified screen-native touch & mobile gestures onto the 3D WebGL canvas:
   * - Quick tap (< 9px, < 220ms): click 3D objects to open inside, or tap ground to walk there
   * - Tap & hold (>= 220ms): continuous follow-finger movement directly on screen
   * - Immediate 1-finger swipe (>= 9px): 360° camera orbit around the avatar
   * - 2-finger pinch: smooth zoom
   */
  bindViewport(
    canvas,
    {
      isUiBlocking,
      onTapScreen,
      onOrbitDelta,
      onPinchZoom,
      onHoldWalkStart,
      onHoldWalkMove,
      onHoldWalkEnd,
      onDesktopClick,
    } = {}
  ) {
    if (!canvas) return () => {};
    if (this._cleanupViewport) this._cleanupViewport();

    const activePointers = new Map();
    let mode = 'idle'; // 'idle' | 'pending' | 'orbit' | 'holdWalk' | 'pinch' | 'desktopPending'
    let holdTimer = null;
    let lastPinchDist = 0;

    const clearHoldTimer = () => {
      if (holdTimer !== null) {
        clearTimeout(holdTimer);
        holdTimer = null;
      }
    };

    const isScreenGesture = (e) =>
      e.pointerType === 'touch' || e.pointerType === 'pen' || this.isTouchViewport();

    const getPinchDist = () => {
      const pts = [...activePointers.values()];
      if (pts.length < 2) return 0;
      return Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
    };

    const onPointerDown = (e) => {
      if (e.target !== canvas) return;
      if (isUiBlocking?.()) return;

      if (!isScreenGesture(e)) {
        if (e.button === 0 && !e.shiftKey) {
          activePointers.set(e.pointerId, {
            x: e.clientX,
            y: e.clientY,
            startX: e.clientX,
            startY: e.clientY,
            screenTouch: false,
          });
          mode = 'desktopPending';
        }
        return;
      }

      if (e.pointerType === 'mouse' && e.button !== 0) return;

      activePointers.set(e.pointerId, {
        x: e.clientX,
        y: e.clientY,
        startX: e.clientX,
        startY: e.clientY,
        screenTouch: true,
      });

      if (activePointers.size >= 2) {
        clearHoldTimer();
        if (mode === 'holdWalk') onHoldWalkEnd?.();
        mode = 'pinch';
        lastPinchDist = getPinchDist();
        return;
      }

      mode = 'pending';
      clearHoldTimer();
      const pointerId = e.pointerId;
      holdTimer = setTimeout(() => {
        holdTimer = null;
        const p = activePointers.get(pointerId);
        if (mode === 'pending' && activePointers.size === 1 && p) {
          mode = 'holdWalk';
          onHoldWalkStart?.(p.x, p.y);
        }
      }, 220);
    };

    const onPointerMove = (e) => {
      const ptr = activePointers.get(e.pointerId);
      if (!ptr) return;

      const dx = e.clientX - ptr.x;
      const dy = e.clientY - ptr.y;
      ptr.x = e.clientX;
      ptr.y = e.clientY;

      if (!ptr.screenTouch) {
        if (mode === 'desktopPending' && Math.hypot(ptr.x - ptr.startX, ptr.y - ptr.startY) >= 6) {
          mode = 'idle';
        }
        return;
      }

      if (mode === 'pinch' && activePointers.size >= 2) {
        const curDist = getPinchDist();
        if (lastPinchDist > 4 && curDist > 4) {
          onPinchZoom?.(curDist / lastPinchDist);
        }
        lastPinchDist = curDist;
        return;
      }

      if (mode === 'pending') {
        const travel = Math.hypot(ptr.x - ptr.startX, ptr.y - ptr.startY);
        if (travel >= 9) {
          clearHoldTimer();
          mode = 'orbit';
          onOrbitDelta?.(ptr.x - ptr.startX, ptr.y - ptr.startY);
        }
        return;
      }

      if (mode === 'orbit') {
        onOrbitDelta?.(dx, dy);
      } else if (mode === 'holdWalk') {
        onHoldWalkMove?.(ptr.x, ptr.y);
      }
    };

    const finishPointer = (e, cancelled = false) => {
      const ptr = activePointers.get(e.pointerId);
      if (!ptr) return;
      activePointers.delete(e.pointerId);
      clearHoldTimer();

      if (!ptr.screenTouch) {
        if (!cancelled && mode === 'desktopPending' && activePointers.size === 0) {
          onDesktopClick?.(e);
        }
        if (activePointers.size === 0) mode = 'idle';
        return;
      }

      if (mode === 'holdWalk') {
        onHoldWalkEnd?.();
      } else if (!cancelled && mode === 'pending' && activePointers.size === 0) {
        onTapScreen?.(e.clientX, e.clientY);
      }

      if (activePointers.size === 1) {
        const [rem] = activePointers.values();
        rem.startX = rem.x;
        rem.startY = rem.y;
        mode = 'orbit';
      } else if (activePointers.size === 0) {
        mode = 'idle';
      }
    };

    const onPointerUp = (e) => finishPointer(e, false);
    const onPointerCancel = (e) => finishPointer(e, true);

    canvas.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerCancel);

    this._cleanupViewport = () => {
      clearHoldTimer();
      canvas.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerCancel);
    };
    return this._cleanupViewport;
  }

  setDroneMode(isDrone) {
    if (!this.rootEl) return;
    this.rootEl.querySelector('#touch-walk-group')?.classList.toggle('hidden', isDrone);
    this.rootEl.querySelector('#touch-drone-group')?.classList.toggle('hidden', !isDrone);
    if (isDrone) {
      this.rootEl.querySelector('#touch-ride-group')?.classList.add('hidden');
    }
    if (!isDrone) this.climbInput = 0;
  }

  setRideMode(isRiding) {
    if (!this.rootEl) return;
    this.rootEl.querySelector('#touch-walk-group')?.classList.toggle('hidden', isRiding);
    this.rootEl.querySelector('#touch-ride-group')?.classList.toggle('hidden', !isRiding);
    if (isRiding) {
      this.rootEl.querySelector('#touch-drone-group')?.classList.add('hidden');
      this.climbInput = 0;
    }
  }

  getInput() {
    return {
      x: 0,
      y: 0,
      climb: this.climbInput,
    };
  }
}

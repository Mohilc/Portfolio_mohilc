/**
 * Responsive touch controls for phones, tablets, and touchscreens:
 * - Virtual left-thumbstick for 360-degree walking, driving (cycle/bike/taxi/bus) & drone steering
 * - Direct canvas swipe for 360° camera orbit around the avatar + 2-finger pinch-to-zoom
 * - Direct tap on 3D buildings, stations, bus stops, and objects to open inside (no OPEN buttons on mobile)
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

    this.joy = { x: 0, y: 0 };
    this.climbInput = 0;
    this.visible = false;
    this.activePointerId = null;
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
      <div class="touch-stick-area" id="touch-stick-base" aria-label="Movement Thumbstick">
        <div class="touch-stick-knob" id="touch-stick-knob"></div>
      </div>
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

    const base = this.rootEl.querySelector('#touch-stick-base');
    const knob = this.rootEl.querySelector('#touch-stick-knob');
    const maxRadius = 36;

    const updateStick = (clientX, clientY) => {
      if (!base?.getBoundingClientRect) return;
      const rect = base.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      let dx = clientX - cx;
      let dy = clientY - cy;
      const dist = Math.hypot(dx, dy);
      if (dist > maxRadius) {
        dx = (dx / dist) * maxRadius;
        dy = (dy / dist) * maxRadius;
      }
      if (knob?.style) {
        knob.style.transform = `translate(${dx}px, ${dy}px)`;
      }
      this.joy.x = dx / maxRadius;
      this.joy.y = dy / maxRadius;
    };

    const resetStick = () => {
      this.activePointerId = null;
      this.joy.x = 0;
      this.joy.y = 0;
      if (knob?.style) {
        knob.style.transform = 'translate(0px, 0px)';
      }
    };

    base?.addEventListener?.('pointerdown', (e) => {
      e.preventDefault();
      this.activePointerId = e.pointerId;
      base.setPointerCapture?.(e.pointerId);
      updateStick(e.clientX, e.clientY);
    });
    base?.addEventListener?.('pointermove', (e) => {
      if (e.pointerId !== this.activePointerId) return;
      updateStick(e.clientX, e.clientY);
    });
    base?.addEventListener?.('pointerup', resetStick);
    base?.addEventListener?.('pointercancel', resetStick);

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
   * Attaches multi-touch viewport camera orbit, pinch zoom, and tap-to-open object picking:
   * - 1-finger swipe (>= 8px): 360° camera orbit around the human
   * - 2-finger pinch: smooth zoom
   * - Quick tap (< 8px): click any 3D object, building, or shelter to open inside
   */
  bindViewport(
    canvas,
    {
      isUiBlocking,
      onTapScreen,
      onOrbitDelta,
      onPinchZoom,
      onDesktopClick,
    } = {}
  ) {
    if (!canvas) return () => {};
    if (this._cleanupViewport) this._cleanupViewport();

    const activePointers = new Map();
    let mode = 'idle'; // 'idle' | 'pending' | 'orbit' | 'pinch' | 'desktopPending'
    let lastPinchDist = 0;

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
        mode = 'pinch';
        lastPinchDist = getPinchDist();
        return;
      }

      mode = 'pending';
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
        if (travel >= 8) {
          mode = 'orbit';
          onOrbitDelta?.(ptr.x - ptr.startX, ptr.y - ptr.startY);
        }
        return;
      }

      if (mode === 'orbit') {
        onOrbitDelta?.(dx, dy);
      }
    };

    const finishPointer = (e, cancelled = false) => {
      const ptr = activePointers.get(e.pointerId);
      if (!ptr) return;
      activePointers.delete(e.pointerId);

      if (!ptr.screenTouch) {
        if (!cancelled && mode === 'desktopPending' && activePointers.size === 0) {
          onDesktopClick?.(e);
        }
        if (activePointers.size === 0) mode = 'idle';
        return;
      }

      if (!cancelled && mode === 'pending' && activePointers.size === 0) {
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
      x: this.joy.x,
      y: this.joy.y,
      climb: this.climbInput,
    };
  }
}

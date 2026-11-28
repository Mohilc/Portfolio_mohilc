/**
 * Responsive virtual hand/touch controls for phones, tablets, and touchscreens.
 * Supports smooth 360-degree walking & Drone Flight thumbstick plus context actions.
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

    this.render();
    this.autoDetect();
  }

  autoDetect() {
    if (typeof window === 'undefined') return;
    const isTouch =
      'ontouchstart' in window ||
      (navigator && navigator.maxTouchPoints > 0) ||
      window.innerWidth <= 960;
    this.setVisible(isTouch);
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
          <button class="pixel-btn touch-btn accent" id="touch-btn-jump">JUMP</button>
          <button class="pixel-btn touch-btn" id="touch-btn-interact">OPEN (E)</button>
          <button class="pixel-btn touch-btn accent" id="touch-btn-taxi">🚖 TAXI</button>
          <button class="pixel-btn touch-btn" id="touch-btn-drone">🛸 DRONE</button>
        </div>
        <div class="touch-drone-group hidden" id="touch-drone-group">
          <button class="pixel-btn touch-btn accent" id="touch-btn-up">▲ UP</button>
          <button class="pixel-btn touch-btn" id="touch-btn-down">▼ DOWN</button>
          <button class="pixel-btn touch-btn" id="touch-btn-scan">SCAN (E)</button>
          <button class="pixel-btn touch-btn danger" id="touch-btn-exit-drone">LAND</button>
        </div>
        <div class="touch-ride-group hidden" id="touch-ride-group">
          <button class="pixel-btn touch-btn" id="touch-btn-horn">🔔 HORN</button>
          <button class="pixel-btn touch-btn accent" id="touch-btn-taxi-dest">🗺 DEST</button>
          <button class="pixel-btn touch-btn" id="touch-btn-ride-open">OPEN (E)</button>
          <button class="pixel-btn touch-btn danger" id="touch-btn-exit-ride">EXIT</button>
        </div>
      </div>
    `;

    const base = this.rootEl.querySelector('#touch-stick-base');
    const knob = this.rootEl.querySelector('#touch-stick-knob');
    const maxRadius = 38;

    const updateStick = (clientX, clientY) => {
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
      knob.style.transform = `translate(${dx}px, ${dy}px)`;
      this.joy.x = dx / maxRadius;
      this.joy.y = dy / maxRadius;
    };

    const resetStick = () => {
      this.activePointerId = null;
      this.joy.x = 0;
      this.joy.y = 0;
      knob.style.transform = 'translate(0px, 0px)';
    };

    base.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      this.activePointerId = e.pointerId;
      base.setPointerCapture(e.pointerId);
      updateStick(e.clientX, e.clientY);
    });
    base.addEventListener('pointermove', (e) => {
      if (e.pointerId !== this.activePointerId) return;
      updateStick(e.clientX, e.clientY);
    });
    base.addEventListener('pointerup', resetStick);
    base.addEventListener('pointercancel', resetStick);

    this.rootEl.querySelector('#touch-btn-jump').addEventListener('click', () => this.onJump?.());
    this.rootEl.querySelector('#touch-btn-interact').addEventListener('click', () => this.onInteract?.());
    this.rootEl.querySelector('#touch-btn-taxi').addEventListener('click', () => this.onCallTaxi?.());
    this.rootEl.querySelector('#touch-btn-drone').addEventListener('click', () => this.onToggleDrone?.());
    this.rootEl.querySelector('#touch-btn-scan').addEventListener('click', () => this.onInteract?.());
    this.rootEl.querySelector('#touch-btn-exit-drone').addEventListener('click', () => this.onToggleDrone?.());
    this.rootEl.querySelector('#touch-btn-horn').addEventListener('click', () => this.onHorn?.());
    this.rootEl.querySelector('#touch-btn-taxi-dest').addEventListener('click', () => this.onCallTaxi?.());
    this.rootEl.querySelector('#touch-btn-ride-open').addEventListener('click', () => this.onInteract?.());
    this.rootEl.querySelector('#touch-btn-exit-ride').addEventListener('click', () => this.onExitRide?.());

    const bindHold = (btnId, val) => {
      const btn = this.rootEl.querySelector(btnId);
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

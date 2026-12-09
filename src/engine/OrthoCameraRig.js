import * as THREE from 'three';
import { PointerLockControls } from 'three/examples/jsm/controls/PointerLockControls.js';

const _euler = new THREE.Euler(0, 0, 0, 'YXZ');
const _forward = new THREE.Vector3();
const _right = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);

/**
 * Orthographic Camera + Three.js PointerLockControls rig supporting:
 * 1. Isometric 3rd-person orbit (cursor-locked mouse look or drag-to-orbit)
 * 2. First-person orthographic walkthrough (true eye-level pointer lock)
 * 3. Scroll-wheel orthographic zoom + camera-relative XZ movement vectors
 */
export class OrthoCameraRig {
  constructor(domElement, aspect = 16 / 9) {
    this.domElement = domElement;
    this.aspect = aspect;
    this.mode = 'isometric'; // 'isometric' | 'firstPerson'
    this.frustumHeight = 14.5;
    this.orbitDistance = 64;
    this.zoom = typeof window !== 'undefined' && window.innerWidth <= 640 ? 0.96 : 1.15;
    this.target = new THREE.Vector3(0, 1.0, 14.5);

    const halfH = this.frustumHeight / 2;
    const halfW = halfH * this.aspect;

    // Negative near plane avoids slicing foreground roofs/ground on low isometric angles
    this.camera = new THREE.OrthographicCamera(-halfW, halfW, halfH, -halfH, -100, 320);
    this.camera.rotation.order = 'YXZ';

    // Default classic isometric angle (looking from South-East toward North-West)
    this.setAngles(Math.PI * 0.22, -0.58);

    this.controls = new PointerLockControls(this.camera, domElement);
    this.controls.pointerSpeed = 0.85;
    this.applyModeConstraints();

    // Non-locked drag fallback so desktop users can orbit with Right/Middle/Shift drag
    this.isDragging = false;
    this.targetYaw = null;
    this.lastMouse = { x: 0, y: 0 };

    this._onPointerDown = (e) => {
      if (this.controls.isLocked) return;
      if (e.pointerType === 'touch' || e.pointerType === 'pen') return;
      if (e.button === 2 || e.button === 1 || e.shiftKey) {
        this.isDragging = true;
        this.targetYaw = null;
        this.lastMouse.x = e.clientX;
        this.lastMouse.y = e.clientY;
      }
    };

    this._onPointerMove = (e) => {
      if (this.controls.isLocked || !this.isDragging) return;
      const dx = e.clientX - this.lastMouse.x;
      const dy = e.clientY - this.lastMouse.y;
      this.lastMouse.x = e.clientX;
      this.lastMouse.y = e.clientY;
      this.rotateByPixels(dx, dy, 0.005);
    };

    this._onPointerUp = () => {
      this.isDragging = false;
    };

    this._onWheel = (e) => {
      const delta = e.deltaY > 0 ? -0.1 : 0.1;
      this.setZoom(this.zoom + delta);
    };

    if (domElement) {
      domElement.addEventListener('pointerdown', this._onPointerDown);
      domElement.addEventListener('wheel', this._onWheel, { passive: true });
      domElement.addEventListener('contextmenu', (e) => e.preventDefault());
    }
    if (typeof window !== 'undefined') {
      window.addEventListener('pointermove', this._onPointerMove);
      window.addEventListener('pointerup', this._onPointerUp);
    }

    this.syncCameraTransform();
  }

  setAngles(yaw, pitch) {
    _euler.set(pitch, yaw, 0, 'YXZ');
    this.camera.quaternion.setFromEuler(_euler);
  }

  rotateByPixels(dx, dy, sensitivity = 0.0065) {
    this.targetYaw = null;
    _euler.setFromQuaternion(this.camera.quaternion, 'YXZ');
    _euler.y -= dx * sensitivity;
    _euler.x -= dy * sensitivity;
    const minPitch = Math.PI / 2 - this.controls.maxPolarAngle;
    const maxPitch = Math.PI / 2 - this.controls.minPolarAngle;
    _euler.x = Math.max(minPitch, Math.min(maxPitch, _euler.x));
    this.camera.quaternion.setFromEuler(_euler);
  }

  rotateYawBy(deltaRad) {
    const base = this.targetYaw !== null ? this.targetYaw : this.getYaw();
    this.targetYaw = base + deltaRad;
  }

  getYaw() {
    _euler.setFromQuaternion(this.camera.quaternion, 'YXZ');
    return _euler.y;
  }

  applyModeConstraints() {
    if (this.mode === 'isometric') {
      // Looking downward from 19.5deg to 68deg below horizon (all 360° sides without horizon slice)
      this.controls.minPolarAngle = Math.PI / 2 + 0.34;
      this.controls.maxPolarAngle = Math.PI / 2 + 1.18;
      this.frustumHeight = 14.5;
      this.zoom = Math.max(0.68, Math.min(2.4, this.zoom));
      _euler.setFromQuaternion(this.camera.quaternion, 'YXZ');
      if (_euler.x > -0.34) {
        _euler.x = -0.58;
        this.camera.quaternion.setFromEuler(_euler);
      }
    } else {
      // First-person orthographic eye look
      this.controls.minPolarAngle = Math.PI * 0.2;
      this.controls.maxPolarAngle = Math.PI * 0.8;
      this.frustumHeight = 6.4;
      this.zoom = 1.0;
      _euler.setFromQuaternion(this.camera.quaternion, 'YXZ');
      _euler.x = Math.max(-0.4, Math.min(0.35, _euler.x * 0.35));
      this.camera.quaternion.setFromEuler(_euler);
    }
    this.resize(this.aspect);
  }

  setMode(mode) {
    if (this.mode === mode) return;
    this.mode = mode;
    this.applyModeConstraints();
    this.syncCameraTransform();
  }

  setZoom(nextZoom) {
    const minZ = this.mode === 'isometric' ? 0.65 : 0.75;
    const maxZ = this.mode === 'isometric' ? 2.4 : 1.75;
    this.zoom = Math.max(minZ, Math.min(maxZ, nextZoom));
    this.camera.zoom = this.zoom;
    this.camera.updateProjectionMatrix();
  }

  resize(aspect) {
    this.aspect = aspect;
    // Widen effective isometric frustum on portrait phones/tablets so the scene never feels boxed in
    const baseHeight = this.frustumHeight;
    const effectiveHeight =
      this.mode === 'isometric' && aspect < 1.15
        ? baseHeight / Math.max(0.62, aspect / 1.15)
        : baseHeight;
    const halfH = effectiveHeight / 2;
    const halfW = halfH * aspect;
    this.camera.left = -halfW;
    this.camera.right = halfW;
    this.camera.top = halfH;
    this.camera.bottom = -halfH;
    this.camera.zoom = this.zoom;
    this.camera.updateProjectionMatrix();
  }

  lock() {
    this.controls.lock();
  }

  unlock() {
    if (this.controls.isLocked) {
      this.controls.unlock();
    }
  }

  onLockChange(onLock, onUnlock) {
    this.controls.addEventListener('lock', onLock);
    this.controls.addEventListener('unlock', onUnlock);
  }

  /**
   * Computes camera-relative XZ forward & right unit vectors for smooth WASD navigation.
   */
  getHorizontalBasis() {
    _forward.set(0, 0, -1).applyQuaternion(this.camera.quaternion);
    _forward.y = 0;
    if (_forward.lengthSq() < 1e-5) {
      _forward.set(0, 0, -1);
    } else {
      _forward.normalize();
    }
    _right.crossVectors(_forward, _up).normalize();
    return { forward: _forward, right: _right };
  }

  updateTarget(avatarPosition, dt) {
    if (this.targetYaw !== null) {
      _euler.setFromQuaternion(this.camera.quaternion, 'YXZ');
      let diff = this.targetYaw - _euler.y;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      if (Math.abs(diff) < 0.003) {
        this.setAngles(this.targetYaw, _euler.x);
        this.targetYaw = null;
      } else {
        this.setAngles(_euler.y + diff * Math.min(1, dt * 11), _euler.x);
      }
    }
    const desiredY = this.mode === 'isometric' ? avatarPosition.y + 1.05 : avatarPosition.y + 1.55;
    const lerpFactor = Math.min(1, dt * 14);
    this.target.x += (avatarPosition.x - this.target.x) * lerpFactor;
    this.target.y += (desiredY - this.target.y) * lerpFactor;
    this.target.z += (avatarPosition.z - this.target.z) * lerpFactor;
    this.syncCameraTransform();
  }

  syncCameraTransform() {
    if (this.mode === 'isometric') {
      const viewDir = new THREE.Vector3(0, 0, 1).applyQuaternion(this.camera.quaternion);
      this.camera.position.copy(this.target).addScaledVector(viewDir, this.orbitDistance);
    } else {
      this.camera.position.copy(this.target);
    }
  }

  dispose() {
    this.controls.dispose();
    if (this.domElement) {
      this.domElement.removeEventListener('pointerdown', this._onPointerDown);
      this.domElement.removeEventListener('wheel', this._onWheel);
    }
    if (typeof window !== 'undefined') {
      window.removeEventListener('pointermove', this._onPointerMove);
      window.removeEventListener('pointerup', this._onPointerUp);
    }
  }
}

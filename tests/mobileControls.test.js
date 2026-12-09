import { describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { OrthoCameraRig } from '../src/engine/OrthoCameraRig.js';
import { HouseBuilder } from '../src/world/HouseBuilder.js';
import { CityBuilder } from '../src/world/CityBuilder.js';
import { TouchControls } from '../src/ui/TouchControls.js';

function createMockEventTarget() {
  const listeners = new Map();
  const children = new Map();
  return {
    style: {},
    setPointerCapture() {},
    getBoundingClientRect() {
      return { left: 0, top: 0, width: 96, height: 96 };
    },
    addEventListener(type, fn) {
      if (!listeners.has(type)) listeners.set(type, new Set());
      listeners.get(type).add(fn);
    },
    removeEventListener(type, fn) {
      listeners.get(type)?.delete(fn);
    },
    dispatch(type, evt) {
      const safeEvt = { preventDefault() {}, ...evt };
      for (const fn of listeners.get(type) || []) {
        fn(safeEvt);
      }
    },
    querySelector(selector) {
      if (!children.has(selector)) {
        children.set(selector, createMockEventTarget());
      }
      return children.get(selector);
    },
    classList: {
      toggle() {},
      add() {},
      remove() {},
      contains() {
        return false;
      },
    },
    innerHTML: '',
  };
}

describe('Mobile 360-degree view orbit, horizon framing, and virtual joystick controls', () => {
  it('supports 360-degree camera orbit via rotateByPixels and smooth 90-degree rotation', () => {
    const mockCanvas = createMockEventTarget();
    mockCanvas.ownerDocument = createMockEventTarget();
    const prevWindow = globalThis.window;
    globalThis.window = createMockEventTarget();
    globalThis.window.innerWidth = 390;

    try {
      const rig = new OrthoCameraRig(mockCanvas, 390 / 844);
      const startYaw = rig.getYaw();

      // Rotate across all 4 cardinal directions
      rig.rotateByPixels(150, 0, 0.01);
      expect(rig.getYaw()).toBeCloseTo(startYaw - 1.5, 4);

      // Smooth 90-degree rotation preset
      const curYaw = rig.getYaw();
      rig.rotateYawBy(Math.PI / 2);
      for (let i = 0; i < 40; i += 1) {
        rig.updateTarget({ x: 0, y: 0, z: 0 }, 0.05);
      }
      let diff = rig.getYaw() - (curYaw + Math.PI / 2);
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      expect(Math.abs(diff)).toBeLessThan(0.02);

      // Negative ortho near plane & pulled-back orbit prevent foreground mesh clipping on mobile
      expect(rig.camera.near).toBeLessThan(0);
      expect(rig.orbitDistance).toBeGreaterThanOrEqual(50);

      // Pitch stays clamped safely between horizon-safe oblique angle and steep overview
      rig.rotateByPixels(0, -10000, 0.01);
      const eulerHigh = new THREE.Euler().setFromQuaternion(rig.camera.quaternion, 'YXZ');
      expect(eulerHigh.x).toBeLessThanOrEqual(-0.339);
    } finally {
      globalThis.window = prevWindow;
    }
  });

  it('builds broad horizon aprons in CityBuilder so low portrait mobile angles show continuous ground and sea', () => {
    const scene = new THREE.Scene();
    const mockAtlas = { sharedMaterial: new THREE.MeshStandardMaterial({ color: 0xffffff }) };
    new CityBuilder(scene, mockAtlas);

    const broadGroundMeshes = [];
    scene.traverse((obj) => {
      if (obj.userData?.isGround && (obj.geometry?.parameters?.width || 0) >= 500) {
        broadGroundMeshes.push(obj);
      }
    });
    expect(broadGroundMeshes.length).toBeGreaterThanOrEqual(2);
  });

  it('lowers exterior and blocking interior walls symmetrically from any viewing side', () => {
    const scene = new THREE.Scene();
    const mockAtlas = { sharedMaterial: new THREE.MeshStandardMaterial({ color: 0xffffff }) };
    const house = new HouseBuilder(scene, mockAtlas);
    const playerInStudy = { x: -6, y: 0.11, z: -5 };

    // View from North-West looking toward Study: North & West walls lower cleanly
    for (let i = 0; i < 20; i += 1) {
      house.updateCutaway('isometric', -Math.PI * 0.75, playerInStudy);
    }
    expect(house.wallMeshes.north[0].scale.y).toBeLessThan(0.25);
    expect(house.wallMeshes.west[0].scale.y).toBeLessThan(0.25);

    // Orbit to South-East looking toward Study: South, East & interior partitions lower so avatar stays visible
    for (let i = 0; i < 20; i += 1) {
      house.updateCutaway('isometric', Math.PI * 0.25, playerInStudy);
    }
    expect(house.wallMeshes.south[0].scale.y).toBeLessThan(0.25);
    expect(house.wallMeshes.interior.some((m) => m.scale.y < 0.35)).toBe(true);
  });

  it('provides bottom-left virtual joystick without OPEN buttons and separates tap, swipe orbit, and pinch zoom', () => {
    const prevWindow = globalThis.window;
    const winTarget = createMockEventTarget();
    winTarget.innerWidth = 390;
    winTarget.ontouchstart = () => {};
    winTarget.matchMedia = () => ({ matches: true });
    globalThis.window = winTarget;

    try {
      const rootEl = createMockEventTarget();
      const canvas = createMockEventTarget();
      const tc = new TouchControls(rootEl, {});

      expect(rootEl.innerHTML).toContain('touch-stick-area');
      expect(rootEl.innerHTML).toContain('touch-stick-knob');
      expect(rootEl.innerHTML).not.toContain('OPEN (E)');
      expect(rootEl.innerHTML).not.toContain('SCAN (E)');
      expect(tc.getInput()).toEqual({ x: 0, y: 0, climb: 0 });

      // Dragging the virtual thumbstick forward & right updates joy input, and releasing resets to zero
      const stickBase = rootEl.querySelector('#touch-stick-base');
      stickBase.dispatch('pointerdown', { pointerId: 10, clientX: 48, clientY: 48 });
      stickBase.dispatch('pointermove', { pointerId: 10, clientX: 66, clientY: 12 });
      const activeInput = tc.getInput();
      expect(activeInput.x).toBeGreaterThan(0.4);
      expect(activeInput.y).toBeLessThan(-0.7);
      stickBase.dispatch('pointerup', { pointerId: 10, clientX: 66, clientY: 12 });
      expect(tc.getInput()).toEqual({ x: 0, y: 0, climb: 0 });

      const onTapScreen = vi.fn();
      const onOrbitDelta = vi.fn();
      const onPinchZoom = vi.fn();

      const cleanup = tc.bindViewport(canvas, {
        isUiBlocking: () => false,
        onTapScreen,
        onOrbitDelta,
        onPinchZoom,
      });

      // 1. Clean quick tap opens objects / walks on ground without orbiting
      canvas.dispatch('pointerdown', { pointerId: 1, pointerType: 'touch', target: canvas, clientX: 180, clientY: 320 });
      winTarget.dispatch('pointerup', { pointerId: 1, pointerType: 'touch', clientX: 182, clientY: 321 });
      expect(onTapScreen).toHaveBeenCalledTimes(1);
      expect(onOrbitDelta).not.toHaveBeenCalled();

      // 2. Single-finger swipe orbits 360° around human without tapping ground
      canvas.dispatch('pointerdown', { pointerId: 2, pointerType: 'touch', target: canvas, clientX: 100, clientY: 300 });
      winTarget.dispatch('pointermove', { pointerId: 2, pointerType: 'touch', clientX: 150, clientY: 310 });
      winTarget.dispatch('pointerup', { pointerId: 2, pointerType: 'touch', clientX: 150, clientY: 310 });
      expect(onOrbitDelta).toHaveBeenCalledTimes(1);
      expect(onTapScreen).toHaveBeenCalledTimes(1);

      // 3. Two-finger pinch zooms cleanly
      canvas.dispatch('pointerdown', { pointerId: 3, pointerType: 'touch', target: canvas, clientX: 100, clientY: 200 });
      canvas.dispatch('pointerdown', { pointerId: 4, pointerType: 'touch', target: canvas, clientX: 200, clientY: 200 });
      winTarget.dispatch('pointermove', { pointerId: 4, pointerType: 'touch', clientX: 300, clientY: 200 });
      expect(onPinchZoom).toHaveBeenCalledWith(2);
      winTarget.dispatch('pointerup', { pointerId: 4, pointerType: 'touch', clientX: 300, clientY: 200 });
      winTarget.dispatch('pointerup', { pointerId: 3, pointerType: 'touch', clientX: 100, clientY: 200 });

      cleanup();
    } finally {
      globalThis.window = prevWindow;
    }
  });
});

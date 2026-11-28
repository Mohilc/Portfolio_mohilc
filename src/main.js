import * as THREE from 'three';
import './styles/main.css';

import { createPortfolioStore } from './state/store.js';
import { loadGithubPortfolio } from './services/githubService.js';
import { soundService } from './services/soundService.js';
import { PixelRenderer } from './engine/PixelRenderer.js';
import { OrthoCameraRig } from './engine/OrthoCameraRig.js';
import { createPixelTextureAtlas } from './engine/TextureAtlas.js';
import { ParticlePoolManager } from './engine/ObjectPool.js';
import { LightingSystem } from './engine/LightingSystem.js';
import { PhysicsSystem } from './engine/PhysicsSystem.js';
import { DroneController } from './engine/DroneController.js';
import { ROOMS } from './world/HouseData.js';
import { HouseBuilder } from './world/HouseBuilder.js';
import { CityBuilder } from './world/CityBuilder.js';
import { WorldEntities } from './world/WorldEntities.js';
import { AvatarBuilder } from './world/AvatarBuilder.js';
import { TriggerSystem } from './world/TriggerSystem.js';
import { WorldPopulator } from './world/WorldPopulator.js';
import { AvatarModal } from './ui/AvatarModal.js';
import { GithubModal } from './ui/GithubModal.js';
import { InteractiveDrawer } from './ui/InteractiveDrawer.js';
import { HudController } from './ui/HudController.js';
import { WorldMap } from './ui/WorldMap.js';
import { TourGuide } from './ui/TourGuide.js';
import { TouchControls } from './ui/TouchControls.js';

// Read optional URL overrides (?user=...&repo=...)
const params = new URLSearchParams(window.location.search);
const initialUser = params.get('user') || undefined;
const initialRepo = params.get('repo') || undefined;

const store = createPortfolioStore({
  githubUsername: initialUser,
  featuredRepo: initialRepo,
});

// Initialize Three.js Scene + Custom Retro Pixel WebGLRenderer + Orthographic Camera
const canvas = document.getElementById('webgl-canvas');
const pixelRenderer = new PixelRenderer(canvas, store.getState().environment.pixelScale);

const scene = new THREE.Scene();
const cameraRig = new OrthoCameraRig(canvas, window.innerWidth / window.innerHeight);
cameraRig.setMode(store.getState().environment.cameraMode);

// Procedural Texture Atlas + Shared Material
const atlas = createPixelTextureAtlas();
const lightingSystem = new LightingSystem(scene, atlas.sharedMaterial);
lightingSystem.apply(store.getState().environment.timeOfDay, true);

// Build Low-Poly Flat-Shaded House, Surrounding Real-World City, Living Creatures, Avatar, Particle Pool & Triggers
const houseBuilder = new HouseBuilder(scene, atlas);
const cityBuilder = new CityBuilder(scene, atlas);
const worldEntities = new WorldEntities(scene);
const avatarBuilder = new AvatarBuilder(scene);
avatarBuilder.rebuild(store.getState().avatar);
avatarBuilder.setVisibleForCameraMode(store.getState().environment.cameraMode);

const particlePool = new ParticlePoolManager(scene);
const triggerSystem = new TriggerSystem(scene);
const worldPopulator = new WorldPopulator(houseBuilder, atlas);
const physicsSystem = new PhysicsSystem();
Object.entries(houseBuilder.physicsPropMeshes).forEach(([id, mesh]) => {
  physicsSystem.attachPropMesh(id, mesh);
});

const droneController = new DroneController();
droneController.attachMeshes(
  houseBuilder.droneRotorGroup,
  houseBuilder.dronePropellers,
  houseBuilder.droneGroundRing
);

// UI Controllers
async function syncGithub(username, featuredRepo, forceRefresh = false) {
  store.setGithubState({
    username,
    featuredRepo,
    source: 'loading',
    error: null,
  });
  try {
    const payload = await loadGithubPortfolio(username, featuredRepo, { forceRefresh });
    store.setGithubState(payload);
    worldPopulator.populate(store.getState().github, store.getState().avatar.customPhotoUrl);
  } catch (err) {
    store.setGithubState({
      source: 'error',
      error: err.message || 'Failed to reach GitHub API',
    });
  }
}

const avatarModal = new AvatarModal(
  document.getElementById('avatar-modal'),
  document.getElementById('avatar-modal-body'),
  document.getElementById('btn-close-avatar'),
  store
);

const githubModal = new GithubModal(
  document.getElementById('github-modal'),
  document.getElementById('github-modal-body'),
  document.getElementById('btn-close-github'),
  store,
  syncGithub
);

const drawer = new InteractiveDrawer({
  drawerEl: document.getElementById('interactive-drawer'),
  roomTagEl: document.getElementById('drawer-room-tag'),
  titleEl: document.getElementById('drawer-title'),
  bodyEl: document.getElementById('drawer-body'),
  closeBtn: document.getElementById('btn-close-drawer'),
  store,
  onEmitBurst: (x, y, z) => particlePool.emitBurst(x, y, z, 14),
  onTeleportRoom: (roomId) => teleportToRoom(roomId),
  onToggleDrone: (forceState) => toggleDroneMode(forceState),
  avatarModal,
  githubModal,
});

let currentNearbyTrigger = null;

const touchControls = new TouchControls(document.getElementById('touch-controls'), {
  onJump: () => {
    if (!drawer.isOpen() && !store.getState().world.activeModal && !droneController.state.active) {
      physicsSystem.requestJump();
    }
  },
  onInteract: () => {
    if (drawer.isOpen()) drawer.close();
    else openActiveTrigger();
  },
  onToggleDrone: () => toggleDroneMode(),
  onRecallDrone: () => droneController.recallToPad(),
});

function toggleDroneMode(forceState) {
  const next = typeof forceState === 'boolean' ? forceState : !droneController.state.active;
  if (next) {
    if (drawer.isOpen()) drawer.close();
    if (worldMap.isOpen()) worldMap.close();
    droneController.enterPilotMode();
    soundService.playOpenDrawer();
  } else {
    droneController.exitPilotMode(false);
    soundService.playClose();
  }
  touchControls.setDroneMode(next);
  hud.setDroneStatus(next, droneController.state.y);
}

function teleportToPoint(x, z) {
  physicsSystem.teleportPlayer(x, z);
  avatarBuilder.root.position.set(x, physicsSystem.player.y, z);
  particlePool.emitBurst(x, 1.0, z, 8);
  if (drawer.isOpen()) drawer.close();
}

const tourGuide = new TourGuide(scene, store, {
  pillEl: document.getElementById('tour-pill'),
  onTeleportPoint: teleportToPoint,
  onEmitBurst: (x, y, z) => particlePool.emitBurst(x, y, z, 12),
});

const worldMap = new WorldMap({
  minimapCanvas: document.getElementById('minimap-canvas'),
  modalEl: document.getElementById('world-map-modal'),
  fullCanvas: document.getElementById('world-map-full-canvas'),
  directoryEl: document.getElementById('map-directory'),
  selectionEl: document.getElementById('map-selection-card'),
  closeBtn: document.getElementById('btn-close-map'),
  store,
  onTeleportRoom: (roomId) => teleportToRoom(roomId),
  onTeleportPoint: teleportToPoint,
  onSetWaypoint: (wp) => tourGuide.setCustomWaypoint(wp),
  onOpenTrigger: (trigger) => {
    cameraRig.unlock();
    tourGuide.markTriggerVisited(trigger.id);
    drawer.open(trigger);
  },
});

function openActiveTrigger() {
  if (!currentNearbyTrigger) return;
  cameraRig.unlock();
  tourGuide.markTriggerVisited(currentNearbyTrigger.id);
  drawer.open(currentNearbyTrigger);
}

function teleportToRoom(roomId) {
  const room = ROOMS.find((r) => r.id === roomId);
  if (!room) return;
  teleportToPoint(room.spawn.x, room.spawn.z);
  store.setWorldState({ activeRoomId: room.id });
}

const hud = new HudController(store, {
  onTeleportRoom: teleportToRoom,
  onToggleLock: () => {
    if (cameraRig.controls.isLocked) cameraRig.unlock();
    else cameraRig.lock();
  },
  onOpenTrigger: openActiveTrigger,
  onOpenProjects: () => {
    cameraRig.unlock();
    drawer.open({
      id: 'quick-repos',
      roomId: 'study',
      title: 'ALL GITHUB REPOSITORIES',
      kind: 'github_repos',
      markerPos: [avatarBuilder.root.position.x, 1.5, avatarBuilder.root.position.z],
    });
  },
  onOpenGuide: () => {
    cameraRig.unlock();
    drawer.open({
      id: 'world-guide',
      roomId: 'patio',
      title: 'PORTFOLIO GUIDE & WORLD MAP',
      kind: 'world_guide',
      markerPos: [avatarBuilder.root.position.x, 1.5, avatarBuilder.root.position.z],
    });
  },
  onOpenContact: () => {
    cameraRig.unlock();
    tourGuide.markTriggerVisited('calling-station');
    drawer.open({
      id: 'calling-station',
      roomId: 'patio',
      title: 'CALLING & CONTACT STATION',
      kind: 'calling_station',
      markerPos: [9.8, 3.6, 15.6],
    });
  },
  onOpenMap: () => {
    cameraRig.unlock();
    if (worldMap.isOpen()) worldMap.close();
    else worldMap.open();
  },
  onToggleDrone: (forceState) => toggleDroneMode(forceState),
  onRecallDrone: () => {
    droneController.exitPilotMode(true);
    touchControls.setDroneMode(false);
    hud.setDroneStatus(false);
    soundService.playCollect();
  },
  onToggleTouch: () => {
    touchControls.toggle();
    soundService.playCollect();
  },
  onZoom: (delta) => {
    cameraRig.setZoom(cameraRig.zoom + delta);
  },
  avatarModal,
  githubModal,
});

// Pointer Lock wiring (desktop fine pointer only so mobile touch taps remain smooth)
canvas.addEventListener('click', (e) => {
  const finePointer = window.matchMedia ? window.matchMedia('(pointer: fine)').matches : true;
  if (
    finePointer &&
    e.button === 0 &&
    !e.shiftKey &&
    !drawer.isOpen() &&
    !store.getState().world.activeModal &&
    !cameraRig.controls.isLocked
  ) {
    cameraRig.lock();
  }
});

cameraRig.onLockChange(
  () => store.setWorldState({ pointerLocked: true }),
  () => store.setWorldState({ pointerLocked: false })
);

// Reactive Store Subscriptions
soundService.setEnabled(store.getState().environment.soundEnabled);

store.subscribe((state, changed) => {
  if (changed.includes('avatar')) {
    avatarBuilder.rebuild(state.avatar);
    avatarBuilder.setVisibleForCameraMode(state.environment.cameraMode);
    worldPopulator.populate(state.github, state.avatar.customPhotoUrl);
  }
  if (changed.includes('environment')) {
    lightingSystem.apply(state.environment.timeOfDay);
    pixelRenderer.setPixelScale(state.environment.pixelScale);
    cameraRig.setMode(state.environment.cameraMode);
    avatarBuilder.setVisibleForCameraMode(state.environment.cameraMode);
    soundService.setEnabled(state.environment.soundEnabled);
  }
  if (changed.includes('github') && drawer.isOpen()) {
    drawer.render();
  }
  hud.sync(state, currentNearbyTrigger);
});

// Keyboard Movement & Hotkeys
const keys = new Set();

window.addEventListener('keydown', (e) => {
  const tag = document.activeElement?.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA') {
    if (e.key === 'Escape') {
      avatarModal.close();
      githubModal.close();
      drawer.close();
    }
    return;
  }

  keys.add(e.code);

  if (e.code === 'Space') {
    if (!drawer.isOpen() && !store.getState().world.activeModal) {
      e.preventDefault();
      if (!droneController.state.active) {
        physicsSystem.requestJump();
      }
    }
  } else if (e.code === 'KeyF') {
    if (!drawer.isOpen() && !store.getState().world.activeModal) {
      toggleDroneMode();
    }
  } else if (e.code === 'KeyE') {
    if (store.getState().world.activeModal) return;
    if (drawer.isOpen()) drawer.close();
    else openActiveTrigger();
  } else if (e.code === 'Escape') {
    if (drawer.isOpen()) drawer.close();
    if (store.getState().world.activeModal === 'avatar') avatarModal.close();
    if (store.getState().world.activeModal === 'github') githubModal.close();
    if (store.getState().world.activeModal === 'map') worldMap.close();
    if (droneController.state.active) toggleDroneMode(false);
  } else if (e.code === 'KeyB') {
    if (worldMap.isOpen()) worldMap.close();
    else {
      cameraRig.unlock();
      worldMap.open();
    }
  } else if (e.code === 'KeyL') {
    soundService.playCollect();
    store.cycleTimeOfDay();
  } else if (e.code === 'KeyV') {
    soundService.playCollect();
    store.toggleCameraMode();
  } else if (e.code === 'KeyP') {
    soundService.playCollect();
    store.cyclePixelScale();
  } else if (e.code === 'KeyC') {
    if (store.getState().world.activeModal === 'avatar') avatarModal.close();
    else {
      cameraRig.unlock();
      avatarModal.open();
    }
  } else if (e.code === 'KeyG') {
    if (store.getState().world.activeModal === 'github') githubModal.close();
    else {
      cameraRig.unlock();
      githubModal.open();
    }
  } else if (e.code === 'KeyM') {
    const next = !store.getState().environment.soundEnabled;
    store.updateEnvironment({ soundEnabled: next });
  } else if (e.code.startsWith('Digit')) {
    const idx = Number(e.code.replace('Digit', '')) - 1;
    if (ROOMS[idx]) {
      soundService.playRoomEnter();
      teleportToRoom(ROOMS[idx].id);
    }
  }
});

window.addEventListener('keyup', (e) => {
  keys.delete(e.code);
});

window.addEventListener('resize', () => {
  pixelRenderer.resize(window.innerWidth, window.innerHeight);
  cameraRig.resize(window.innerWidth / window.innerHeight);
  touchControls.autoDetect();
});

// Kick off live GitHub fetch
syncGithub(store.getState().github.username, store.getState().github.featuredRepo);
hud.sync(store.getState(), null);

// Main Animation Loop
const clock = new THREE.Clock();
let frameCount = 0;
let fpsAccum = 0;
let currentFps = 60;
let stepParticleTimer = 0;
let smokeTimer = 0;
let lastHitSfxAt = 0;
let lastRoomId = store.getState().world.activeRoomId;

function animate() {
  requestAnimationFrame(animate);

  const dt = Math.min(0.05, clock.getDelta());
  const elapsed = clock.elapsedTime;

  // Avatar / Drone Movement & Realistic 3D Physics
  const uiBlocking = drawer.isOpen() || Boolean(store.getState().world.activeModal);
  const droneActive = droneController.state.active;
  let wishX = 0;
  let wishZ = 0;
  let climbInput = 0;

  if (!uiBlocking) {
    const touch = touchControls.getInput();
    const keyForward = (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) - (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0);
    const keyStrafe = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0);
    const forwardInput = keyForward - touch.y;
    const strafeInput = keyStrafe + touch.x;

    climbInput =
      (keys.has('Space') ? 1 : 0) -
      (keys.has('ShiftLeft') || keys.has('ShiftRight') ? 1 : 0) +
      touch.climb;

    // Optional keyboard orbit (Q / R) when not using mouse
    const orbitSpin = (keys.has('KeyQ') ? 1 : 0) - (keys.has('KeyR') ? 1 : 0);
    if (orbitSpin !== 0) {
      const euler = new THREE.Euler().setFromQuaternion(cameraRig.camera.quaternion, 'YXZ');
      cameraRig.setAngles(euler.y + orbitSpin * dt * 1.9, euler.x);
    }

    if (Math.hypot(forwardInput, strafeInput) > 0.05) {
      const { forward, right } = cameraRig.getHorizontalBasis();
      const vx = forward.x * forwardInput + right.x * strafeInput;
      const vz = forward.z * forwardInput + right.z * strafeInput;
      const len = Math.hypot(vx, vz) || 1;
      const mag = Math.min(1, Math.hypot(forwardInput, strafeInput));
      wishX = (vx / len) * mag;
      wishZ = (vz / len) * mag;
    }
  }

  const physState = physicsSystem.step(dt, droneActive ? 0 : wishX, droneActive ? 0 : wishZ, {
    onJump: (p) => {
      soundService.playTone(340, 0.08, 'triangle', 0.04);
      particlePool.emitFootstep(p.x, p.z);
    },
    onLand: (p) => {
      soundService.playTone(120, 0.07, 'triangle', 0.04);
      particlePool.emitLanding(p.x, p.z);
    },
    onPropHit: () => {
      const now = performance.now();
      if (now - lastHitSfxAt > 180) {
        lastHitSfxAt = now;
        soundService.playTone(210, 0.06, 'square', 0.03);
      }
    },
    onPropBounce: (prop) => {
      soundService.playTone(170, 0.04, 'triangle', 0.02);
      particlePool.emitFootstep(prop.x, prop.z);
    },
  });

  const droneState = droneController.step(dt, {
    wishX: droneActive ? wishX : 0,
    wishZ: droneActive ? wishZ : 0,
    climbInput: droneActive ? climbInput : 0,
    elapsed,
  });

  if (droneActive) {
    hud.setDroneStatus(true, droneState.y);
  }

  avatarBuilder.root.position.set(physState.x, physState.y, physState.z);
  const isMoving = !droneActive && physState.speed > 0.35;
  const targetAngle = droneActive
    ? Math.atan2(droneState.x - physState.x, droneState.z - physState.z)
    : wishX !== 0 || wishZ !== 0
      ? Math.atan2(wishX, wishZ)
      : null;

  if (isMoving && physState.grounded) {
    stepParticleTimer += dt;
    if (stepParticleTimer > 0.16) {
      stepParticleTimer = 0;
      particlePool.emitFootstep(physState.x, physState.z);
      soundService.playStep();
    }
  }

  // Chimney pixel smoke puffs (1st-person roof chimney) & warm hearth embers (Lounge)
  smokeTimer += dt;
  if (smokeTimer > 0.55) {
    smokeTimer = 0;
    if (store.getState().environment.cameraMode === 'firstPerson') {
      particlePool.emitSmoke(-8.5, 8.2, -7.0);
    } else {
      particlePool.emitSmoke(-2.3, 1.45, 0.7);
    }
  }

  avatarBuilder.updateAnimation(dt, isMoving, targetAngle, physState, droneActive);

  const focusPos = droneActive
    ? new THREE.Vector3(droneState.x, droneState.y - 0.6, droneState.z)
    : avatarBuilder.root.position;
  cameraRig.updateTarget(focusPos, dt);

  // Room & Proximity Triggers (checks drone aerial position when flying!)
  const { room, nearby } = triggerSystem.update(focusPos, elapsed);
  if (room.id !== lastRoomId) {
    lastRoomId = room.id;
    soundService.playRoomEnter();
    store.setWorldState({ activeRoomId: room.id });
  }

  const prevNearbyId = currentNearbyTrigger?.id || null;
  const nextNearbyId = nearby?.id || null;
  currentNearbyTrigger = nearby;
  if (prevNearbyId !== nextNearbyId) {
    store.setWorldState({ nearbyTriggerId: nextNearbyId });
    if (nextNearbyId) {
      tourGuide.markTriggerVisited(nextNearbyId);
    }
  }

  // Dynamic Cutaway, House Animations, City Traffic, Living Creatures, Tour Waypoint, Map & Follow Shadow
  houseBuilder.updateCutaway(store.getState().environment.cameraMode, cameraRig.getYaw());
  houseBuilder.updateAnimations(elapsed, avatarBuilder.root.position, dt);
  cityBuilder.update(dt, elapsed);
  worldEntities.update(elapsed);
  const activeWaypoint = tourGuide.update(elapsed, focusPos);
  worldMap.update(focusPos, droneActive ? droneState.yaw : avatarBuilder.facingAngle, cityBuilder.cars, activeWaypoint, elapsed);
  lightingSystem.setShadowCenter(focusPos.x, focusPos.z);
  lightingSystem.update(dt);
  particlePool.update(dt, store.getState().environment.timeOfDay);

  pixelRenderer.render(scene, cameraRig.camera);

  // Perf Telemetry (updated 2x/sec)
  frameCount += 1;
  fpsAccum += dt;
  if (fpsAccum >= 0.5) {
    currentFps = Math.round(frameCount / fpsAccum);
    frameCount = 0;
    fpsAccum = 0;
    hud.updatePerf(currentFps, pixelRenderer.getInfo(), particlePool.getStats());
  }
}

animate();

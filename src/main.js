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
import { VehicleSystem } from './engine/VehicleSystem.js';
import { BUS_STOPS, ROOMS, WORLD_BOUNDS } from './world/HouseData.js';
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
const vehicleSystem = new VehicleSystem(scene);

// Animated 3D waypoint ring shown where user taps/holds on screen to walk
const tapMarkerGroup = new THREE.Group();
tapMarkerGroup.visible = false;
const tapOuterGeo = new THREE.RingGeometry(0.32, 0.48, 4);
tapOuterGeo.rotateX(-Math.PI / 2);
tapOuterGeo.rotateY(Math.PI / 4);
const tapOuterMesh = new THREE.Mesh(
  tapOuterGeo,
  new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.92, side: THREE.DoubleSide })
);
const tapInnerMesh = new THREE.Mesh(
  new THREE.BoxGeometry(0.18, 0.08, 0.18),
  new THREE.MeshBasicMaterial({ color: 0xfacc15 })
);
tapInnerMesh.position.y = 0.08;
tapMarkerGroup.add(tapOuterMesh, tapInnerMesh);
scene.add(tapMarkerGroup);

let tapWalkTarget = null;
let holdWalkTarget = null;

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
  onMountVehicle: (vType) => mountRide(vType),
  onTaxiDispatch: (dest) => dispatchTaxiTo(dest),
  onBusDispatch: (dest) => dispatchBusTo(dest),
  getBusStatus: () => ({
    ...vehicleSystem.getBusStatus(),
    playerX: physicsSystem.player.x,
    playerZ: physicsSystem.player.z,
  }),
  avatarModal,
  githubModal,
});

let currentNearbyTrigger = null;

const touchControls = new TouchControls(document.getElementById('touch-controls'), {
  onJump: () => {
    if (
      !drawer.isOpen() &&
      !store.getState().world.activeModal &&
      !droneController.state.active &&
      !vehicleSystem.activeVehicle
    ) {
      physicsSystem.requestJump();
    }
  },
  onInteract: () => {
    if (drawer.isOpen()) drawer.close();
    else openActiveTrigger();
  },
  onToggleDrone: () => toggleDroneMode(),
  onRecallDrone: () => droneController.recallToPad(),
  onCallTaxi: () => openTaxiDispatcher(),
  onExitRide: () => exitRide(),
  onHorn: () => playVehicleHorn(),
});

function playVehicleHorn() {
  if (vehicleSystem.activeVehicle === 'cycle') soundService.playBell();
  else soundService.playHorn();
}

function mountRide(type) {
  if (droneController.state.active) toggleDroneMode(false);
  cameraRig.unlock();
  if (drawer.isOpen()) drawer.close();
  if (worldMap.isOpen()) worldMap.close();

  const { x: px, z: pz } = physicsSystem.player;
  // Vehicles stay strictly outdoors: step player outside if mounting from inside house rooms
  if (Math.abs(px) < 13.0 && pz > -11.0 && pz < 11.5) {
    const outSpot = type === 'cycle' ? { x: -14.2, z: 16.0 } : type === 'motorbike' ? { x: 20.6, z: 16.0 } : { x: 0.0, z: 16.8 };
    physicsSystem.teleportPlayer(outSpot.x, outSpot.z);
    avatarBuilder.root.position.set(outSpot.x, 0, outSpot.z);
    hud.showToast('🚫 Vehicles stay outside! Stepped you outdoors to mount.');
  }

  vehicleSystem.mountVehicle(type, { x: physicsSystem.player.x, z: physicsSystem.player.z });
  if (type === 'cycle') {
    soundService.playBell();
    hud.showToast('🚲 Riding Pixel Bicycle Outdoors · WASD Pedal · H Bell · F Exit');
  } else if (type === 'motorbike') {
    soundService.playHorn();
    hud.showToast('🏍 Riding Turbo Motorbike Outdoors · WASD Drive · H Horn · F Exit');
  } else if (type === 'bus') {
    soundService.playHorn();
    hud.showToast('🚌 Boarding Mohil Express City Bus · Tap Roads / WASD Drive · H Horn · F Exit');
  } else {
    soundService.playHorn();
    hud.showToast('🚖 Driving Yellow Cab Outdoors · Pick Dest or WASD Steer · F Exit');
  }
  particlePool.emitBurst(physicsSystem.player.x, 1.0, physicsSystem.player.z, 10);
  touchControls.setRideMode(true);
  const activeCarrier = vehicleSystem.vehicles[type] || vehicleSystem.vehicles.taxi;
  hud.setRideStatus(
    vehicleSystem.getActiveMountPosition(),
    activeCarrier?.phase || 'driving',
    activeCarrier?.target?.title,
    type
  );
}

function exitRide() {
  const taxi = vehicleSystem.vehicles.taxi;
  const bus = vehicleSystem.vehicles.bus;
  if (!vehicleSystem.activeVehicle && taxi.phase !== 'arriving' && bus.phase !== 'arriving') return;
  const prev = vehicleSystem.dismount();
  taxi.phase = 'parked';
  taxi.pickupPos = null;
  taxi.pendingDest = null;
  bus.phase = 'route';
  bus.pickupPos = null;
  bus.pendingDest = null;

  if (prev && vehicleSystem.vehicles[prev]) {
    const v = vehicleSystem.vehicles[prev];
    const exitX = prev === 'taxi' || prev === 'bus' ? v.x + (prev === 'bus' ? 1.8 : 1.2) : v.x;
    physicsSystem.teleportPlayer(exitX, v.z);
    avatarBuilder.root.position.set(physicsSystem.player.x, 0, physicsSystem.player.z);
  }
  avatarBuilder.updateAnimation(0.016, false, avatarBuilder.facingAngle, physicsSystem.player, false, null);
  touchControls.setRideMode(false);
  hud.setRideStatus(null, 'parked', null);
  soundService.playClose();
}

function openTaxiDispatcher() {
  cameraRig.unlock();
  if (droneController.state.active) toggleDroneMode(false);
  if (worldMap.isOpen()) worldMap.close();
  drawer.open({
    id: 'taxi-stand',
    roomId: 'avenue',
    title: 'CITY TAXI DISPATCH',
    kind: 'call_taxi',
    markerPos: [physicsSystem.player.x, 2.2, physicsSystem.player.z],
  });
}

function openBusService(stopTrigger = null) {
  cameraRig.unlock();
  if (droneController.state.active) toggleDroneMode(false);
  if (worldMap.isOpen()) worldMap.close();
  drawer.open(
    stopTrigger || {
      id: 'city-bus-express',
      roomId: 'avenue',
      title: 'CITY EXPRESS BUS SERVICE',
      kind: 'bus_service',
      stopId: BUS_STOPS[0].id,
      markerPos: [vehicleSystem.vehicles.bus.x, 3.2, vehicleSystem.vehicles.bus.z],
    }
  );
}

function openPassportModal() {
  cameraRig.unlock();
  drawer.open({
    id: 'world-kiosk',
    roomId: 'avenue',
    title: 'VISITOR PASSPORT & GUIDE',
    kind: 'world_passport',
    markerPos: [physicsSystem.player.x, 2.2, physicsSystem.player.z],
  });
}

function openResumeOffice() {
  teleportToRoom('resume-office');
  cameraRig.unlock();
  tourGuide.markTriggerVisited('resume-center');
  if (store.markStationVisited('resume-center')) {
    const n = (store.getState().world.visitedStations || []).length;
    hud.showToast(`⭐ Stamped "RESUME & CV PAVILION" in Passport! (${n} visited)`);
  }
  drawer.open({
    id: 'resume-center',
    roomId: 'resume-office',
    title: 'RESUME & CV PAVILION',
    kind: 'resume_center',
    markerPos: [52.0, 4.2, 39.5],
  });
}

function dispatchTaxiTo(destination) {
  if (droneController.state.active) toggleDroneMode(false);
  if (drawer.isOpen()) drawer.close();
  if (worldMap.isOpen()) worldMap.close();
  if (vehicleSystem.activeVehicle && vehicleSystem.activeVehicle !== 'taxi') {
    vehicleSystem.dismount();
  }
  const status = vehicleSystem.callTaxi({ x: physicsSystem.player.x, z: physicsSystem.player.z }, destination);
  soundService.playHorn();
  particlePool.emitBurst(physicsSystem.player.x, 1.2, physicsSystem.player.z, 10);
  touchControls.setRideMode(Boolean(vehicleSystem.activeVehicle));
  hud.setRideStatus(
    vehicleSystem.getActiveMountPosition(),
    vehicleSystem.vehicles.taxi.phase,
    destination?.title
  );
  if (status === 'arriving') {
    hud.showToast(`🚖 Yellow Taxi dispatched! Driving outdoors to pick you up -> ${destination?.title || 'Ride'}`);
  } else {
    hud.showToast(`🚖 Heading to ${destination?.title || 'destination'}!`);
  }
}

function dispatchBusTo(destination) {
  if (droneController.state.active) toggleDroneMode(false);
  if (drawer.isOpen()) drawer.close();
  if (worldMap.isOpen()) worldMap.close();
  if (vehicleSystem.activeVehicle && vehicleSystem.activeVehicle !== 'bus') {
    vehicleSystem.dismount();
  }
  const status = vehicleSystem.callBus({ x: physicsSystem.player.x, z: physicsSystem.player.z }, destination);
  soundService.playHorn();
  particlePool.emitBurst(physicsSystem.player.x, 1.2, physicsSystem.player.z, 10);
  touchControls.setRideMode(Boolean(vehicleSystem.activeVehicle));
  hud.setRideStatus(
    vehicleSystem.getActiveMountPosition(),
    vehicleSystem.vehicles.bus.phase,
    destination?.title,
    'bus'
  );
  if (status === 'arriving') {
    hud.showToast(
      destination?.title
        ? `🚌 Mohil Express Bus coming to board you -> ${destination.title}!`
        : '🚌 Mohil Express Bus coming to pick you up!'
    );
  } else {
    hud.showToast(
      destination?.title ? `🚌 All aboard! Traveling to ${destination.title}.` : '🚌 Boarded Mohil Express City Bus!'
    );
  }
}

function toggleDroneMode(forceState) {
  const next = typeof forceState === 'boolean' ? forceState : !droneController.state.active;
  if (next) {
    if (
      vehicleSystem.activeVehicle ||
      vehicleSystem.vehicles.taxi.phase === 'arriving' ||
      vehicleSystem.vehicles.bus.phase === 'arriving'
    ) {
      exitRide();
    }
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
  if (vehicleSystem.activeVehicle || vehicleSystem.vehicles.taxi.phase === 'arriving') {
    exitRide();
  }
  physicsSystem.teleportPlayer(x, z);
  avatarBuilder.root.position.set(x, physicsSystem.player.y, z);
  particlePool.emitBurst(x, 1.0, z, 8);
  if (drawer.isOpen()) drawer.close();
}

const tourGuide = new TourGuide(scene, store, {
  pillEl: document.getElementById('tour-pill'),
  onTeleportPoint: teleportToPoint,
  onCallTaxi: (dest) => dispatchTaxiTo(dest),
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
  onCallTaxi: (dest) => dispatchTaxiTo(dest),
  onCallBus: (dest) => dispatchBusTo(dest),
  onOpenTrigger: (trigger) => activateTrigger(trigger),
});

function activateTrigger(trigger) {
  if (!trigger) return;
  cameraRig.unlock();
  tourGuide.markTriggerVisited(trigger.id);
  if (store.markStationVisited(trigger.id)) {
    const n = (store.getState().world.visitedStations || []).length;
    avatarBuilder.triggerCelebration(1.1);
    hud.showToast(`⭐ Stamped "${trigger.title}" in Passport! (${n} visited)`);
  }
  if (trigger.kind === 'bus_service') {
    openBusService(trigger);
    return;
  }
  drawer.open(trigger);
}

function openActiveTrigger() {
  activateTrigger(currentNearbyTrigger);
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
  onOpenResume: () => openResumeOffice(),
  onOpenPassport: () => openPassportModal(),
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
  onCallTaxi: () => openTaxiDispatcher(),
  onCallBus: () => openBusService(),
  onMountCycle: () => mountRide('cycle'),
  onMountMoto: () => mountRide('motorbike'),
  onExitRide: () => exitRide(),
  onVehicleHorn: () => playVehicleHorn(),
  onToggleTouch: () => {
    touchControls.toggle();
    soundService.playCollect();
  },
  onZoom: (delta) => {
    cameraRig.setZoom(cameraRig.zoom + delta);
  },
  onRotateView: () => {
    soundService.playCollect();
    cameraRig.rotateYawBy(Math.PI / 2);
  },
  avatarModal,
  githubModal,
});

function getCanvasWorldPick(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  if (!rect.width || !rect.height) return { trigger: null, groundPoint: null };
  const ndcX = ((clientX - rect.left) / rect.width) * 2 - 1;
  const ndcY = -((clientY - rect.top) / rect.height) * 2 + 1;
  const worldRoots = [
    vehicleSystem.vehicles.cycle.group,
    vehicleSystem.vehicles.motorbike.group,
    vehicleSystem.vehicles.taxi.group,
    vehicleSystem.vehicles.bus.group,
    houseBuilder.root,
    cityBuilder.root,
  ].filter(Boolean);
  return triggerSystem.pickFromScreen(ndcX, ndcY, cameraRig.camera, {
    worldRoots,
    vehicles: vehicleSystem.vehicles,
  });
}

function resolveScreenGroundTarget(clientX, clientY, allowTriggerPick = false) {
  const pick = getCanvasWorldPick(clientX, clientY);
  if (allowTriggerPick && pick.trigger) {
    return { trigger: pick.trigger, point: null };
  }
  if (pick.groundPoint) {
    return { trigger: null, point: { x: pick.groundPoint.x, z: pick.groundPoint.z } };
  }
  // In first-person eye view if tapping near sky/horizon, step smoothly along view direction
  const { forward } = cameraRig.getHorizontalBasis();
  const base = physicsSystem.player;
  return {
    trigger: null,
    point: {
      x: Math.max(WORLD_BOUNDS.minX + 1.5, Math.min(WORLD_BOUNDS.maxX - 1.5, base.x + forward.x * 4.5)),
      z: Math.max(WORLD_BOUNDS.minZ + 1.5, Math.min(WORLD_BOUNDS.maxZ - 1.5, base.z + forward.z * 4.5)),
    },
  };
}

function setWalkDestination(point) {
  if (!point) return;
  if (vehicleSystem.activeVehicle === 'taxi' && vehicleSystem.vehicles.taxi.phase === 'autopilot') {
    vehicleSystem.vehicles.taxi.phase = 'driving';
    vehicleSystem.vehicles.taxi.target = null;
  } else if (vehicleSystem.activeVehicle === 'bus' && vehicleSystem.vehicles.bus.phase === 'autopilot') {
    vehicleSystem.vehicles.bus.phase = 'driving';
    vehicleSystem.vehicles.bus.target = null;
  }
  tapWalkTarget = {
    x: point.x,
    z: point.z,
    prevDist: Infinity,
    stallTime: 0,
  };
}

// Screen-native touch & mobile gestures + desktop fine-pointer lock
touchControls.bindViewport(canvas, {
  isUiBlocking: () => drawer.isOpen() || Boolean(store.getState().world.activeModal),
  onOrbitDelta: (dx, dy) => {
    cameraRig.rotateByPixels(dx, dy, 0.0072);
  },
  onPinchZoom: (ratio) => {
    cameraRig.setZoom(cameraRig.zoom * ratio);
  },
  onHoldWalkStart: (cx, cy) => {
    tapWalkTarget = null;
    const res = resolveScreenGroundTarget(cx, cy, false);
    if (res.point) holdWalkTarget = res.point;
  },
  onHoldWalkMove: (cx, cy) => {
    const res = resolveScreenGroundTarget(cx, cy, false);
    if (res.point) holdWalkTarget = res.point;
  },
  onHoldWalkEnd: () => {
    holdWalkTarget = null;
  },
  onTapScreen: (cx, cy) => {
    const res = resolveScreenGroundTarget(cx, cy, true);
    if (res.trigger) {
      tapWalkTarget = null;
      holdWalkTarget = null;
      activateTrigger(res.trigger);
      return;
    }
    if (res.point) {
      setWalkDestination(res.point);
      particlePool.emitFootstep(res.point.x, res.point.z);
    }
  },
  onDesktopClick: (e) => {
    if (
      e.button === 0 &&
      !e.shiftKey &&
      !drawer.isOpen() &&
      !store.getState().world.activeModal &&
      !cameraRig.controls.isLocked
    ) {
      cameraRig.lock();
    }
  },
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
  if ((changed.includes('github') || changed.includes('resume')) && drawer.isOpen()) {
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
      if (vehicleSystem.activeVehicle) {
        playVehicleHorn();
      } else if (!droneController.state.active) {
        physicsSystem.requestJump();
      }
    }
  } else if (e.code === 'KeyF') {
    if (!drawer.isOpen() && !store.getState().world.activeModal) {
      if (vehicleSystem.activeVehicle || vehicleSystem.vehicles.taxi.phase === 'arriving') {
        exitRide();
      } else {
        toggleDroneMode();
      }
    }
  } else if (e.code === 'KeyT') {
    if (!store.getState().world.activeModal) {
      if (drawer.isOpen() && drawer.activeTrigger?.kind === 'call_taxi') drawer.close();
      else openTaxiDispatcher();
    }
  } else if (e.code === 'KeyH') {
    if (vehicleSystem.activeVehicle) {
      playVehicleHorn();
    }
  } else if (e.code === 'KeyE') {
    if (store.getState().world.activeModal) return;
    if (drawer.isOpen()) drawer.close();
    else openActiveTrigger();
  } else if (e.code === 'Escape') {
    if (drawer.isOpen()) drawer.close();
    hud.toggleTopMenu(false);
    hud.toggleMinimap(false);
    hud.toggleSideTools(false);
    if (store.getState().world.activeModal === 'avatar') avatarModal.close();
    if (store.getState().world.activeModal === 'github') githubModal.close();
    if (store.getState().world.activeModal === 'map') worldMap.close();
    if (droneController.state.active) toggleDroneMode(false);
    if (vehicleSystem.activeVehicle || vehicleSystem.vehicles.taxi.phase === 'arriving') exitRide();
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
    const room =
      e.code === 'Digit0'
        ? ROOMS.find((r) => r.id === 'resume-office')
        : ROOMS[Number(e.code.replace('Digit', '')) - 1];
    if (room) {
      soundService.playRoomEnter();
      teleportToRoom(room.id);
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
if (touchControls.isTouchViewport()) {
  hud.showToast('👆 Tap ground to walk · Swipe 360° to see all sides · Tap objects to open', 'info', 4600);
}

// Main Animation Loop
const clock = new THREE.Clock();
let frameCount = 0;
let fpsAccum = 0;
let currentFps = 60;
let stepParticleTimer = 0;
let smokeTimer = 0;
let lastHitSfxAt = 0;
let lastBlockToastAt = 0;
let lastRoomId = store.getState().world.activeRoomId;
let wasRidingUi = false;

function animate() {
  requestAnimationFrame(animate);

  const dt = Math.min(0.05, clock.getDelta());
  const elapsed = clock.elapsedTime;

  // Avatar / Drone / Vehicle Movement & Realistic 3D Physics
  const uiBlocking = drawer.isOpen() || Boolean(store.getState().world.activeModal);
  const droneActive = droneController.state.active;
  const ridingMount = Boolean(vehicleSystem.activeVehicle);
  let wishX = 0;
  let wishZ = 0;
  let climbInput = 0;

  if (!uiBlocking) {
    const touch = touchControls.getInput();
    const keyForward = (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) - (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0);
    const keyStrafe = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0);

    if (keyForward !== 0 || keyStrafe !== 0) {
      tapWalkTarget = null;
    }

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

    if (Math.hypot(keyForward, keyStrafe) > 0.05) {
      const { forward, right } = cameraRig.getHorizontalBasis();
      const vx = forward.x * keyForward + right.x * keyStrafe;
      const vz = forward.z * keyForward + right.z * keyStrafe;
      const len = Math.hypot(vx, vz) || 1;
      const mag = Math.min(1, Math.hypot(keyForward, keyStrafe));
      wishX = (vx / len) * mag;
      wishZ = (vz / len) * mag;
    } else if (holdWalkTarget || tapWalkTarget) {
      const goal = holdWalkTarget || tapWalkTarget;
      const activeMount = ridingMount ? vehicleSystem.vehicles[vehicleSystem.activeVehicle] : null;
      const curX = droneActive ? droneController.state.x : activeMount ? activeMount.x : physicsSystem.player.x;
      const curZ = droneActive ? droneController.state.z : activeMount ? activeMount.z : physicsSystem.player.z;
      const dx = goal.x - curX;
      const dz = goal.z - curZ;
      const dist = Math.hypot(dx, dz);
      const stopRadius = ridingMount ? 1.05 : 0.36;

      if (dist <= stopRadius) {
        if (tapWalkTarget && !holdWalkTarget) tapWalkTarget = null;
      } else {
        if (tapWalkTarget && !holdWalkTarget) {
          if (dist >= tapWalkTarget.prevDist - 0.015) {
            tapWalkTarget.stallTime += dt;
            if (tapWalkTarget.stallTime > 0.55) {
              tapWalkTarget = null;
            }
          } else {
            tapWalkTarget.prevDist = dist;
            tapWalkTarget.stallTime = 0;
          }
        }
        if (holdWalkTarget || tapWalkTarget) {
          wishX = dx / dist;
          wishZ = dz / dist;
        }
      }
    }
  } else {
    tapWalkTarget = null;
    holdWalkTarget = null;
  }

  const physState = physicsSystem.step(
    dt,
    droneActive || ridingMount ? 0 : wishX,
    droneActive || ridingMount ? 0 : wishZ,
    {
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
    }
  );

  const droneState = droneController.step(dt, {
    wishX: droneActive ? wishX : 0,
    wishZ: droneActive ? wishZ : 0,
    climbInput: droneActive ? climbInput : 0,
    elapsed,
  });

  if (droneActive) {
    hud.setDroneStatus(true, droneState.y);
  }

  const mountPos = vehicleSystem.step(
    dt,
    {
      wishX: ridingMount ? wishX : 0,
      wishZ: ridingMount ? wishZ : 0,
      playerPos: { x: physState.x, z: physState.z },
    },
    {
      onTaxiPickup: (taxi, droppedAtGate) => {
        soundService.playHorn();
        particlePool.emitBurst(taxi.x, 1.2, taxi.z, 12);
        touchControls.setRideMode(true);
        hud.showToast(
          droppedAtGate
            ? '🚖 Picked you up outside Front Gate! On our way.'
            : '🚖 Yellow Cab picked you up! Enjoy the ride.'
        );
      },
      onTaxiArrived: (title, taxi, wasGateDrop) => {
        soundService.playBell();
        particlePool.emitBurst(taxi.x, 1.5, taxi.z, 14);
        hud.showToast(
          wasGateDrop
            ? `🚪 Arrived at ${title}! Vehicles stay outdoors — walk straight inside!`
            : `🚖 Arrived at ${title}! Press [F] to exit cab or keep driving.`
        );
      },
      onBusPickup: (bus, droppedAtGate) => {
        soundService.playHorn();
        particlePool.emitBurst(bus.x, 1.6, bus.z, 14);
        touchControls.setRideMode(true);
        hud.showToast(
          droppedAtGate
            ? '🚌 Boarded outside Front Gate! All aboard Mohil Express.'
            : '🚌 All aboard Mohil Express City Bus! Sit back & enjoy the ride.'
        );
      },
      onBusArrived: (title, bus, wasGateDrop) => {
        soundService.playBell();
        particlePool.emitBurst(bus.x, 1.8, bus.z, 14);
        hud.showToast(
          wasGateDrop
            ? `🚪 Bus arrived at ${title} (Front Gate)! Hop off [F] & walk inside.`
            : `🚌 Arrived at ${title}! Tap EXIT [F] or pick another stop.`
        );
      },
      onBlockedHouse: () => {
        const now = performance.now();
        if (now - lastBlockToastAt > 2200) {
          lastBlockToastAt = now;
          soundService.playHit();
          hud.showToast('🚫 Vehicles stay OUTSIDE only! Press [F] to park & walk inside.', 'warn');
        }
      },
    }
  );

  let isMoving = false;
  let targetAngle = null;
  if (mountPos) {
    physicsSystem.player.x = mountPos.x;
    physicsSystem.player.z = mountPos.z;
    physicsSystem.player.y = 0;
    avatarBuilder.root.position.set(mountPos.x, 0, mountPos.z);
    isMoving = mountPos.speed > 0.35;
    targetAngle = mountPos.yaw;
    if (isMoving) {
      stepParticleTimer += dt;
      if (stepParticleTimer > 0.14) {
        stepParticleTimer = 0;
        particlePool.emitFootstep(mountPos.x, mountPos.z);
      }
    }
    avatarBuilder.updateAnimation(dt, isMoving, targetAngle, physState, false, mountPos.id);
  } else {
    avatarBuilder.root.position.set(physState.x, physState.y, physState.z);
    isMoving = !droneActive && physState.speed > 0.35;
    targetAngle = droneActive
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
    const headLookWorldAngle =
      !droneActive && currentNearbyTrigger?.markerPos
        ? Math.atan2(
            currentNearbyTrigger.markerPos[0] - physState.x,
            currentNearbyTrigger.markerPos[2] - physState.z
          )
        : null;
    avatarBuilder.updateAnimation(dt, isMoving, targetAngle, physState, droneActive, null, headLookWorldAngle);
  }

  const taxiPhase = vehicleSystem.vehicles.taxi.phase;
  const busPhase = vehicleSystem.vehicles.bus.phase;
  if (mountPos || taxiPhase === 'arriving' || busPhase === 'arriving') {
    wasRidingUi = true;
    const isBus = mountPos?.id === 'bus' || (!mountPos && busPhase === 'arriving');
    const carrier = isBus ? vehicleSystem.vehicles.bus : vehicleSystem.vehicles.taxi;
    const carrierPhase = carrier.phase;
    const destLabel = carrier.target?.title || carrier.pendingDest?.title || null;
    hud.setRideStatus(mountPos, carrierPhase, destLabel, isBus ? 'bus' : 'taxi');
  } else if (wasRidingUi) {
    wasRidingUi = false;
    hud.setRideStatus(null, 'parked', null);
  }

  // Chimney pixel smoke puffs, Villa chimney, Hoshiko Cafe steam & NASA Launchpad exhaust shimmer
  smokeTimer += dt;
  if (smokeTimer > 0.55) {
    smokeTimer = 0;
    if (store.getState().environment.cameraMode === 'firstPerson') {
      particlePool.emitSmoke(-8.5, 8.2, -7.0);
    } else {
      particlePool.emitSmoke(-2.3, 1.45, 0.7);
    }
    particlePool.emitSmoke(-58.6, 7.6, 1.5);
    particlePool.emitSmoke(31.0, 9.0, 6.0);
    particlePool.emitSmoke(-23.6, 0.7, 44.5);
  }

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

  // Update animated 3D destination ring when walking/steering via screen tap or hold
  const activeGoal = !uiBlocking ? holdWalkTarget || tapWalkTarget : null;
  if (activeGoal) {
    tapMarkerGroup.visible = true;
    const gy = physicsSystem.getGroundElevation(activeGoal.x, activeGoal.z);
    tapMarkerGroup.position.set(activeGoal.x, gy + 0.08, activeGoal.z);
    const pulse = 1 + Math.sin(elapsed * 7.5) * 0.14;
    tapOuterMesh.scale.setScalar(pulse);
    tapOuterMesh.rotation.z = elapsed * 2.2;
    tapInnerMesh.rotation.y = elapsed * 4.0;
  } else {
    tapMarkerGroup.visible = false;
  }

  // Dynamic Cutaway, House Animations, City Traffic, Living Creatures, Tour Waypoint, Map & Follow Shadow
  houseBuilder.updateCutaway(store.getState().environment.cameraMode, cameraRig.getYaw(), focusPos);
  houseBuilder.updateAnimations(elapsed, avatarBuilder.root.position, dt);
  cityBuilder.update(dt, elapsed);
  worldEntities.update(elapsed);
  const activeWaypoint = tourGuide.update(elapsed, focusPos);
  worldMap.update(
    focusPos,
    droneActive ? droneState.yaw : avatarBuilder.facingAngle,
    cityBuilder.cars,
    activeWaypoint,
    elapsed,
    vehicleSystem.vehicles
  );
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

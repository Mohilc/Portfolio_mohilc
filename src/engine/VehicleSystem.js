import * as THREE from 'three';
import {
  BUS_STOPS,
  FURNITURE_COLLIDERS,
  HOUSE_NO_VEHICLE_ZONE,
  isInsideHouseNoVehicleZone,
  WALL_SEGMENTS,
  WORLD_BOUNDS,
} from '../world/HouseData.js';
import { resolvePlayerCollisions } from '../world/TriggerSystem.js';

export const VEHICLE_SPECS = {
  cycle: { speed: 11.5, accel: 34, turnRate: 10, seatY: 0.42, radius: 0.55 },
  motorbike: { speed: 16.5, accel: 42, turnRate: 9, seatY: 0.48, radius: 0.65 },
  taxi: { speed: 19.0, accel: 38, turnRate: 7, seatY: 0.45, radius: 0.95 },
  bus: { speed: 17.2, accel: 28, turnRate: 5.5, seatY: 0.72, radius: 1.25 },
};

export const OUTDOOR_HOUSE_GATE_DROP = { x: 0, z: 19.2 };

const VEHICLE_COLLIDERS = [...WALL_SEGMENTS, ...FURNITURE_COLLIDERS, HOUSE_NO_VEHICLE_ZONE];

const OUTDOOR_ROAD_NODES = [
  // Expanded Main VisionSafe Avenue (Z = 21.8..26.2)
  { x: -78, z: 23.8 },
  { x: -74, z: 21.8 },
  { x: -74, z: 26.2 },
  { x: -66, z: 23.8 },
  { x: -48, z: 23.8 },
  { x: -25.5, z: 26.2 },
  { x: -24, z: 23.8 },
  { x: -14, z: 23.8 },
  { x: -7.5, z: 21.8 },
  { x: 0, z: 23.8 },
  { x: 14, z: 23.8 },
  { x: 24, z: 23.8 },
  { x: 31, z: 21.8 },
  { x: 42, z: 26.2 },
  { x: 44, z: 23.8 },
  { x: 66, z: 23.8 },
  { x: 74, z: 21.8 },
  { x: 78, z: 23.8 },
  // Homestead Curb & Gates
  { x: 0, z: 19.2 },
  { x: 0, z: 15.8 },
  // Inner Cross Streets (X = -21, X = +21) & West/East Ring Roads (X = -66, X = +66)
  { x: -66, z: 2.0 },
  { x: -66, z: -16.5 },
  { x: -66, z: 44.0 },
  { x: -66, z: 59.5 },
  { x: -21, z: 16.0 },
  { x: 21, z: 16.0 },
  { x: -21, z: 4.5 },
  { x: 21, z: 4.5 },
  { x: -34, z: 15.2 },
  { x: -54, z: 15.5 },
  { x: -34, z: -2.0 },
  { x: -16, z: 23.8 },
  { x: 31, z: 15.8 },
  { x: 45.5, z: 15.8 },
  { x: 45.5, z: 2.0 },
  { x: 66, z: 2.0 },
  { x: 66, z: -16.5 },
  { x: 66, z: 44.0 },
  { x: 66, z: 59.5 },
  // North Tea Valley Road (Z = -16.5)
  { x: -78, z: -16.5 },
  { x: -44, z: -16.5 },
  { x: -22, z: -16.5 },
  { x: 0, z: -16.5 },
  { x: 10.5, z: -17.5 },
  { x: 22, z: -16.5 },
  { x: 44, z: -16.5 },
  { x: 78, z: -16.5 },
  // Downtown Grid & South Harbor Boulevard (Z = 59.5)
  { x: -21, z: 32.0 },
  { x: 0, z: 31.8 },
  { x: 21, z: 32.0 },
  { x: -21, z: 42.0 },
  { x: 21, z: 42.0 },
  { x: -52, z: 34.5 },
  { x: -32, z: 34.5 },
  { x: 32, z: 34.5 },
  { x: 44, z: 34.5 },
  { x: 52, z: 34.5 },
  { x: -21, z: 59.5 },
  { x: 0, z: 59.5 },
  { x: 9.0, z: 61.2 },
  { x: 21, z: 59.5 },
];

const ROAD_GRAPH_CACHE = new Map();

function getRoadGraph(clearancePad) {
  const key = Math.round(clearancePad * 20) / 20;
  if (ROAD_GRAPH_CACHE.has(key)) return ROAD_GRAPH_CACHE.get(key);
  const n = OUTDOOR_ROAD_NODES.length;
  const adj = Array.from({ length: n }, () => []);
  for (let u = 0; u < n; u += 1) {
    const nu = OUTDOOR_ROAD_NODES[u];
    for (let v = u + 1; v < n; v += 1) {
      const nv = OUTDOOR_ROAD_NODES[v];
      const w = Math.hypot(nv.x - nu.x, nv.z - nu.z);
      if (w < 0.1 || segmentBlockedByColliders(nu.x, nu.z, nv.x, nv.z, key)) continue;
      adj[u].push({ to: v, w });
      adj[v].push({ to: u, w });
    }
  }
  ROAD_GRAPH_CACHE.set(key, adj);
  return adj;
}

/**
 * Resolves vehicle collisions strictly outdoors (vehicles cannot enter inside house rooms/porch).
 */
export function resolveVehicleCollisions(nextX, nextZ, radius = 0.65) {
  return resolvePlayerCollisions(nextX, nextZ, radius, VEHICLE_COLLIDERS);
}

/**
 * Clamps any pickup or drop-off point so taxis stay strictly outside the house interior & steps.
 */
export function clampPointOutsideHouse(pt) {
  if (!pt) return { ...OUTDOOR_HOUSE_GATE_DROP };
  if (isInsideHouseNoVehicleZone(pt.x, pt.z, 1.0)) {
    return { ...OUTDOOR_HOUSE_GATE_DROP, title: pt.title, droppedAtGate: true };
  }
  return { ...pt, droppedAtGate: false };
}

function segmentIntersectsExpandedBox(ax, az, bx, bz, box, pad) {
  const hw = box.w / 2 + pad;
  const hd = box.d / 2 + pad;
  const minX = box.x - hw;
  const maxX = box.x + hw;
  const minZ = box.z - hd;
  const maxZ = box.z + hd;

  let t0 = 0;
  let t1 = 1;
  const dx = bx - ax;
  const dz = bz - az;
  for (const [p, q] of [
    [-dx, ax - minX],
    [dx, maxX - ax],
    [-dz, az - minZ],
    [dz, maxZ - az],
  ]) {
    if (Math.abs(p) < 1e-8) {
      if (q < 0) return false;
    } else {
      const t = q / p;
      if (p < 0) {
        if (t > t1) return false;
        if (t > t0) t0 = t;
      } else {
        if (t < t0) return false;
        if (t < t1) t1 = t;
      }
    }
  }
  return t0 <= t1;
}

function segmentBlockedByColliders(ax, az, bx, bz, pad = 0.95) {
  const len = Math.hypot(bx - ax, bz - az);
  if (len < 0.05) return false;
  for (const box of VEHICLE_COLLIDERS) {
    if (segmentIntersectsExpandedBox(ax, az, bx, bz, box, pad)) {
      return true;
    }
  }
  return false;
}

function makePart(w, h, d, color, x = 0, y = 0, z = 0, emissive = 0x000000) {
  const m = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    new THREE.MeshStandardMaterial({
      color,
      emissive,
      emissiveIntensity: emissive ? 0.65 : 0,
      roughness: 0.45,
      metalness: 0.25,
      flatShading: true,
    })
  );
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

/**
 * Manages rideable 3D Pixel Bicycle (Cycle), Turbo Motorbike, and
 * an on-call Autonomous/Driveable Yellow Pixel Taxi Cab.
 */
export class VehicleSystem {
  constructor(scene = null) {
    this.scene = scene;
    this.activeVehicle = null; // null | 'cycle' | 'motorbike' | 'taxi'

    this.vehicles = {
      cycle: {
        id: 'cycle',
        x: -14.2,
        y: 0,
        z: 15.8,
        vx: 0,
        vz: 0,
        yaw: Math.PI * 0.5,
        lean: 0,
        wheels: [],
        group: null,
      },
      motorbike: {
        id: 'motorbike',
        x: 20.6,
        y: 0,
        z: 15.8,
        vx: 0,
        vz: 0,
        yaw: 0,
        lean: 0,
        wheels: [],
        group: null,
      },
      taxi: {
        id: 'taxi',
        x: 6.5,
        y: 0,
        z: 20.6,
        vx: 0,
        vz: 0,
        yaw: Math.PI * 0.5,
        lean: 0,
        wheels: [],
        group: null,
        phase: 'parked', // 'parked' | 'arriving' | 'driving' | 'autopilot'
        target: null,
        pickupPos: null,
        pendingDest: null,
      },
      bus: {
        id: 'bus',
        x: BUS_STOPS[0]?.stopX ?? -7.5,
        y: 0,
        z: 22.0,
        vx: 0,
        vz: 0,
        yaw: -Math.PI * 0.5,
        lean: 0,
        wheels: [],
        hazardMeshes: [],
        group: null,
        phase: 'route', // 'route' | 'boarding' | 'arriving' | 'driving' | 'autopilot'
        routeIdx: 1 % BUS_STOPS.length,
        dwellTimer: 0,
        elapsed: 0,
        target: null,
        pickupPos: null,
        pendingDest: null,
      },
    };

    if (scene) {
      this.buildCycleMesh();
      this.buildMotorbikeMesh();
      this.buildTaxiMesh();
      this.buildBusMesh();
    }
  }

  buildCycleMesh() {
    const g = new THREE.Group();
    const wheelF = makePart(0.14, 0.58, 0.58, 0x0f172a, 0, 0.29, 0.48);
    const wheelB = makePart(0.14, 0.58, 0.58, 0x0f172a, 0, 0.29, -0.48);
    const rimF = makePart(0.16, 0.26, 0.26, 0xe2e8f0, 0, 0.29, 0.48);
    const rimB = makePart(0.16, 0.26, 0.26, 0xe2e8f0, 0, 0.29, -0.48);
    const frame1 = makePart(0.1, 0.1, 0.96, 0x22c55e, 0, 0.55, 0);
    const fork = makePart(0.1, 0.62, 0.1, 0x22c55e, 0, 0.62, 0.42);
    const handlebar = makePart(0.68, 0.08, 0.1, 0x94a3b8, 0, 0.94, 0.42);
    const seat = makePart(0.24, 0.1, 0.3, 0x78350f, 0, 0.72, -0.25);
    const bell = makePart(0.1, 0.08, 0.1, 0xfacc15, 0.2, 0.99, 0.42);
    g.add(wheelF, wheelB, rimF, rimB, frame1, fork, handlebar, seat, bell);
    g.userData.triggerId = 'parked-cycle';
    g.position.set(this.vehicles.cycle.x, 0, this.vehicles.cycle.z);
    g.rotation.y = this.vehicles.cycle.yaw;
    this.scene.add(g);
    this.vehicles.cycle.group = g;
    this.vehicles.cycle.wheels = [wheelF, wheelB];
  }

  buildMotorbikeMesh() {
    const g = new THREE.Group();
    const wheelF = makePart(0.22, 0.62, 0.62, 0x0f172a, 0, 0.31, 0.62);
    const wheelB = makePart(0.26, 0.62, 0.62, 0x0f172a, 0, 0.31, -0.62);
    const body = makePart(0.42, 0.44, 1.35, 0xef4444, 0, 0.56, 0);
    const engine = makePart(0.46, 0.3, 0.48, 0x64748b, 0, 0.38, -0.05);
    const seat = makePart(0.36, 0.14, 0.55, 0x1e293b, 0, 0.82, -0.28);
    const handle = makePart(0.78, 0.1, 0.14, 0x94a3b8, 0, 0.96, 0.45);
    const headlight = makePart(0.22, 0.18, 0.12, 0xfef08a, 0, 0.76, 0.72, 0xfde047);
    const tail = makePart(0.24, 0.12, 0.08, 0xf43f5e, 0, 0.72, -0.74, 0xf43f5e);
    g.add(wheelF, wheelB, body, engine, seat, handle, headlight, tail);
    g.userData.triggerId = 'parked-moto';
    g.position.set(this.vehicles.motorbike.x, 0, this.vehicles.motorbike.z);
    g.rotation.y = this.vehicles.motorbike.yaw;
    this.scene.add(g);
    this.vehicles.motorbike.group = g;
    this.vehicles.motorbike.wheels = [wheelF, wheelB];
  }

  buildTaxiMesh() {
    const g = new THREE.Group();
    const chassis = makePart(1.72, 0.72, 3.1, 0xfacc15, 0, 0.64, 0);
    const cabin = makePart(1.48, 0.62, 1.75, 0x93c5fd, 0, 1.25, -0.1);
    const roof = makePart(1.44, 0.14, 1.7, 0xfacc15, 0, 1.58, -0.1);
    const taxiSign = makePart(0.68, 0.24, 0.36, 0xfef08a, 0, 1.74, -0.05, 0xf59e0b);
    const checkerL = makePart(0.06, 0.22, 2.2, 0x0f172a, -0.87, 0.72, 0);
    const checkerR = makePart(0.06, 0.22, 2.2, 0x0f172a, 0.87, 0.72, 0);
    const hlL = makePart(0.28, 0.2, 0.1, 0xfef9c3, -0.52, 0.62, 1.56, 0xfef08a);
    const hlR = makePart(0.28, 0.2, 0.1, 0xfef9c3, 0.52, 0.62, 1.56, 0xfef08a);
    const tl = makePart(1.4, 0.18, 0.1, 0xf43f5e, 0, 0.62, -1.56, 0xef4444);

    const wFL = makePart(0.28, 0.56, 0.56, 0x0f172a, -0.86, 0.28, 0.95);
    const wFR = makePart(0.28, 0.56, 0.56, 0x0f172a, 0.86, 0.28, 0.95);
    const wBL = makePart(0.28, 0.56, 0.56, 0x0f172a, -0.86, 0.28, -0.95);
    const wBR = makePart(0.28, 0.56, 0.56, 0x0f172a, 0.86, 0.28, -0.95);

    g.add(chassis, cabin, roof, taxiSign, checkerL, checkerR, hlL, hlR, tl, wFL, wFR, wBL, wBR);
    g.userData.triggerId = 'taxi-stand';
    g.position.set(this.vehicles.taxi.x, 0, this.vehicles.taxi.z);
    g.rotation.y = this.vehicles.taxi.yaw;
    this.scene.add(g);
    this.vehicles.taxi.group = g;
    this.vehicles.taxi.wheels = [wFL, wFR, wBL, wBR];
  }

  buildBusMesh() {
    const g = new THREE.Group();
    const transitBlue = 0x0284c7;
    const pearlWhite = 0xf8fafc;
    const navyTrim = 0x0f172a;
    const goldStripe = 0xfacc15;

    // Chassis & Royal Blue/White Livery Coach Body
    const chassis = makePart(2.26, 0.4, 5.4, navyTrim, 0, 0.44, 0);
    const lowerBody = makePart(2.24, 1.05, 5.36, transitBlue, 0, 1.12, 0);
    const goldBelt = makePart(2.28, 0.16, 5.38, goldStripe, 0, 1.48, 0);
    const upperFrame = makePart(2.22, 0.92, 5.3, pearlWhite, 0, 2.08, 0);
    const roofDeck = makePart(2.14, 0.16, 5.15, pearlWhite, 0, 2.58, 0);

    // Panoramic Tinted Side/Front Windows + Glowing Interior Seats
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0x93c5fd,
      transparent: true,
      opacity: 0.56,
      roughness: 0.12,
      metalness: 0.25,
      flatShading: true,
    });
    const sideWinL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.72, 4.3), glassMat);
    sideWinL.position.set(-1.11, 2.04, -0.1);
    const sideWinR = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.72, 4.3), glassMat);
    sideWinR.position.set(1.11, 2.04, -0.1);
    const frontWind = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.82, 0.08), glassMat);
    frontWind.position.set(0, 2.0, 2.66);

    // Interior Passenger Seats visible through windows
    for (let sz = -1.6; sz <= 1.2; sz += 0.95) {
      g.add(makePart(0.55, 0.52, 0.42, 0x334155, -0.58, 1.66, sz));
      g.add(makePart(0.55, 0.52, 0.42, 0x334155, 0.58, 1.66, sz));
    }

    // Glowing "MOHIL EXPRESS" Amber Front Headsign & Curb Boarding Door
    const ledSignF = makePart(1.56, 0.24, 0.1, 0xf59e0b, 0, 2.48, 2.67, 0xfbbf24);
    const doorStep = makePart(0.14, 1.68, 0.86, 0x38bdf8, -1.12, 1.25, 1.55, 0x0284c7);

    // Twin Rooftop HVAC Pods & Clearance Beacons
    const acFront = makePart(1.38, 0.26, 1.15, 0xcbd5e1, 0, 2.75, 1.0);
    const acBack = makePart(1.38, 0.26, 1.15, 0xcbd5e1, 0, 2.75, -1.1);

    // Twin Headlights, Red Taillights & Flashing Boarding Hazard Indicators
    const hlL = makePart(0.32, 0.22, 0.1, 0xfef9c3, -0.74, 0.72, 2.69, 0xfef08a);
    const hlR = makePart(0.32, 0.22, 0.1, 0xfef9c3, 0.74, 0.72, 2.69, 0xfef08a);
    const tl = makePart(1.88, 0.2, 0.1, 0xf43f5e, 0, 0.78, -2.69, 0xef4444);

    const hazFL = makePart(0.18, 0.18, 0.14, 0xf59e0b, -0.98, 2.62, 2.55, 0xf59e0b);
    const hazFR = makePart(0.18, 0.18, 0.14, 0xf59e0b, 0.98, 2.62, 2.55, 0xf59e0b);
    const hazRL = makePart(0.18, 0.18, 0.14, 0xf59e0b, -0.98, 2.62, -2.55, 0xf59e0b);
    const hazRR = makePart(0.18, 0.18, 0.14, 0xf59e0b, 0.98, 2.62, -2.55, 0xf59e0b);

    // Wing Mirrors
    const mirL = makePart(0.28, 0.28, 0.12, navyTrim, -1.24, 1.98, 2.55);
    const mirR = makePart(0.28, 0.28, 0.12, navyTrim, 1.24, 1.98, 2.55);

    // 4 Heavy Transit Tires
    const wFL = makePart(0.32, 0.74, 0.74, 0x0f172a, -1.1, 0.37, 1.62);
    const wFR = makePart(0.32, 0.74, 0.74, 0x0f172a, 1.1, 0.37, 1.62);
    const wBL = makePart(0.32, 0.74, 0.74, 0x0f172a, -1.1, 0.37, -1.62);
    const wBR = makePart(0.32, 0.74, 0.74, 0x0f172a, 1.1, 0.37, -1.62);

    g.add(
      chassis,
      lowerBody,
      goldBelt,
      upperFrame,
      roofDeck,
      sideWinL,
      sideWinR,
      frontWind,
      ledSignF,
      doorStep,
      acFront,
      acBack,
      hlL,
      hlR,
      tl,
      hazFL,
      hazFR,
      hazRL,
      hazRR,
      mirL,
      mirR,
      wFL,
      wFR,
      wBL,
      wBR
    );
    g.userData.triggerId = 'city-bus-express';
    g.position.set(this.vehicles.bus.x, 0, this.vehicles.bus.z);
    g.rotation.y = this.vehicles.bus.yaw;
    this.scene.add(g);
    this.vehicles.bus.group = g;
    this.vehicles.bus.wheels = [wFL, wFR, wBL, wBR];
    this.vehicles.bus.hazardMeshes = [hazFL, hazFR, hazRL, hazRR];
  }

  mountVehicle(type, playerPos = null) {
    if (!this.vehicles[type]) return false;
    this.activeVehicle = type;
    const v = this.vehicles[type];
    v.vx = 0;
    v.vz = 0;
    if (playerPos && Math.hypot(v.x - playerPos.x, v.z - playerPos.z) > 5.0) {
      // Bring ride curb-side outside house cleanly if summoned from across the city
      const safePos = clampPointOutsideHouse(playerPos);
      const resolved = resolveVehicleCollisions(
        Math.max(WORLD_BOUNDS.minX + 2, Math.min(WORLD_BOUNDS.maxX - 2, safePos.x)),
        Math.max(WORLD_BOUNDS.minZ + 2, Math.min(WORLD_BOUNDS.maxZ - 2, safePos.z)),
        VEHICLE_SPECS[type].radius
      );
      v.x = resolved.x;
      v.z = resolved.z;
    } else if (isInsideHouseNoVehicleZone(v.x, v.z, VEHICLE_SPECS[type].radius)) {
      const pushed = resolveVehicleCollisions(v.x, v.z, VEHICLE_SPECS[type].radius);
      v.x = pushed.x;
      v.z = pushed.z;
    }
    if (type === 'taxi' || type === 'bus') {
      v.phase = 'driving';
      v.target = null;
      v.pendingDest = null;
    }
    return true;
  }

  dismount() {
    const prev = this.activeVehicle;
    if (prev && this.vehicles[prev]) {
      this.vehicles[prev].vx = 0;
      this.vehicles[prev].vz = 0;
      if (prev === 'taxi') {
        this.vehicles.taxi.phase = 'parked';
        this.vehicles.taxi.target = null;
      } else if (prev === 'bus') {
        this.vehicles.bus.phase = 'route';
        this.vehicles.bus.target = null;
      }
    }
    this.activeVehicle = null;
    return prev;
  }

  dispatchTransitVehicle(vehicleId, playerPos, destination = null) {
    const v = this.vehicles[vehicleId];
    if (!v) return null;
    const safePickup = clampPointOutsideHouse(playerPos);
    const safeDest = destination ? clampPointOutsideHouse(destination) : null;
    if (safeDest?.droppedAtGate) {
      safeDest.title = `${destination.title} (Front Gate)`;
    }

    const boardRange = vehicleId === 'bus' ? 5.8 : 4.2;
    const dist = Math.hypot(v.x - safePickup.x, v.z - safePickup.z);
    const playerIsInside = isInsideHouseNoVehicleZone(playerPos.x, playerPos.z, 0.5);

    if (dist < boardRange && !playerIsInside) {
      this.activeVehicle = vehicleId;
      if (safeDest) {
        v.phase = 'autopilot';
        v.target = { ...safeDest };
      } else {
        v.phase = 'driving';
        v.target = null;
      }
      return 'boarded';
    }

    v.phase = 'arriving';
    v.pickupPos = { x: safePickup.x, z: safePickup.z };
    v.pendingDest = safeDest ? { ...safeDest } : null;
    return 'arriving';
  }

  /**
   * Summons the Yellow Pixel Taxi to pick up the player outside the house
   * and optionally chauffeur them automatically to any outdoor destination.
   */
  callTaxi(playerPos, destination = null) {
    return this.dispatchTransitVehicle('taxi', playerPos, destination);
  }

  /**
   * Dispatches the City Express Bus from its live loop to board at the player's
   * nearest outdoor curb/stop and travel to any of the 9 Bus Stops or landmarks.
   */
  callBus(playerPos, destination = null) {
    return this.dispatchTransitVehicle('bus', playerPos, destination);
  }

  sendTaxiToDestination(destination) {
    return this.sendCarrierToDestination('taxi', destination);
  }

  sendBusToDestination(destination) {
    return this.sendCarrierToDestination('bus', destination);
  }

  sendCarrierToDestination(vehicleId, destination) {
    const v = this.vehicles[vehicleId];
    if (!v) return;
    const safeDest = clampPointOutsideHouse(destination);
    if (safeDest.droppedAtGate) {
      safeDest.title = `${destination.title} (Front Gate)`;
    }
    this.activeVehicle = vehicleId;
    v.phase = 'autopilot';
    v.target = { ...safeDest };
  }

  getBusStatus() {
    const bus = this.vehicles.bus;
    const stop = BUS_STOPS[bus.routeIdx] || BUS_STOPS[0];
    return {
      x: bus.x,
      z: bus.z,
      phase: bus.phase,
      currentStop: stop,
      targetTitle: bus.target?.title || bus.pendingDest?.title || stop.name,
      speed: Math.hypot(bus.vx, bus.vz),
    };
  }

  getActiveMountPosition() {
    if (!this.activeVehicle) return null;
    const v = this.vehicles[this.activeVehicle];
    const spec = VEHICLE_SPECS[this.activeVehicle];
    return {
      x: v.x,
      y: spec.seatY,
      z: v.z,
      yaw: v.yaw,
      id: this.activeVehicle,
      speed: Math.hypot(v.vx, v.vz),
    };
  }

  pickOutdoorWaypoint(ax, az, tx, tz, clearancePad = 0.95) {
    if (!segmentBlockedByColliders(ax, az, tx, tz, clearancePad)) {
      return { x: tx, z: tz };
    }

    const baseN = OUTDOOR_ROAD_NODES.length;
    const startIdx = baseN;
    const goalIdx = baseN + 1;
    const totalN = baseN + 2;
    const adj = getRoadGraph(clearancePad);

    const startEdges = [];
    const goalEdges = new Array(baseN).fill(Infinity);
    for (let i = 0; i < baseN; i += 1) {
      const node = OUTDOOR_ROAD_NODES[i];
      const dStart = Math.hypot(node.x - ax, node.z - az);
      if (dStart >= 1.8 && !segmentBlockedByColliders(ax, az, node.x, node.z, clearancePad)) {
        startEdges.push({ to: i, w: dStart });
      }
      const dGoal = Math.hypot(tx - node.x, tz - node.z);
      if (dGoal >= 0.05 && !segmentBlockedByColliders(node.x, node.z, tx, tz, clearancePad)) {
        goalEdges[i] = dGoal;
      }
    }

    const dist = new Array(totalN).fill(Infinity);
    const parent = new Array(totalN).fill(-1);
    const visited = new Array(totalN).fill(false);
    dist[startIdx] = 0;

    for (let step = 0; step < totalN; step += 1) {
      let u = -1;
      let best = Infinity;
      for (let i = 0; i < totalN; i += 1) {
        if (!visited[i] && dist[i] < best) {
          best = dist[i];
          u = i;
        }
      }
      if (u === -1 || u === goalIdx) break;
      visited[u] = true;

      if (u === startIdx) {
        for (const e of startEdges) {
          if (!visited[e.to] && dist[u] + e.w < dist[e.to]) {
            dist[e.to] = dist[u] + e.w;
            parent[e.to] = u;
          }
        }
      } else if (u < baseN) {
        for (const e of adj[u]) {
          if (!visited[e.to] && dist[u] + e.w < dist[e.to]) {
            dist[e.to] = dist[u] + e.w;
            parent[e.to] = u;
          }
        }
        const gW = goalEdges[u];
        if (gW < Infinity && dist[u] + gW < dist[goalIdx]) {
          dist[goalIdx] = dist[u] + gW;
          parent[goalIdx] = u;
        }
      }
    }

    if (parent[goalIdx] === -1) {
      return { x: tx, z: tz };
    }

    let cur = goalIdx;
    while (parent[cur] !== startIdx && parent[cur] !== -1) {
      cur = parent[cur];
    }
    if (cur >= baseN) return { x: tx, z: tz };
    return { x: OUTDOOR_ROAD_NODES[cur].x, z: OUTDOOR_ROAD_NODES[cur].z };
  }

  steerToward(v, targetX, targetZ, speed, dt) {
    const dxFinal = targetX - v.x;
    const dzFinal = targetZ - v.z;
    const distFinal = Math.hypot(dxFinal, dzFinal);
    if (distFinal < 0.05) return 0;

    const rad = VEHICLE_SPECS[v.id]?.radius ?? VEHICLE_SPECS.taxi.radius;
    const cache = v._wayCache;
    if (cache) cache.timer -= dt;
    const needRecalc =
      !cache ||
      cache.timer <= 0 ||
      Math.hypot(targetX - cache.tx, targetZ - cache.tz) > 0.6 ||
      Math.hypot(cache.wx - v.x, cache.wz - v.z) < 1.6;
    const waypoint = needRecalc
      ? this.pickOutdoorWaypoint(v.x, v.z, targetX, targetZ, Math.max(0.85, rad))
      : { x: cache.wx, z: cache.wz };
    if (needRecalc) {
      v._wayCache = { tx: targetX, tz: targetZ, wx: waypoint.x, wz: waypoint.z, timer: 0.25 };
    }
    const dx = waypoint.x - v.x;
    const dz = waypoint.z - v.z;
    const dist = Math.hypot(dx, dz) || 0.01;

    const nx = dx / dist;
    const nz = dz / dist;
    v.vx = nx * speed;
    v.vz = nz * speed;

    const rawX = Math.max(WORLD_BOUNDS.minX + 1.5, Math.min(WORLD_BOUNDS.maxX - 1.5, v.x + v.vx * dt));
    const rawZ = Math.max(WORLD_BOUNDS.minZ + 1.5, Math.min(WORLD_BOUNDS.maxZ - 1.5, v.z + v.vz * dt));
    const resolved = resolveVehicleCollisions(rawX, rawZ, rad);
    v.x = resolved.x;
    v.z = resolved.z;

    const targetYaw = Math.atan2(nx, nz);
    let diff = targetYaw - v.yaw;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    v.yaw += diff * Math.min(1, dt * 8);
    return distFinal;
  }

  stepCarrierAutonomous(vehicleId, cDt, playerPos, callbacks) {
    const c = this.vehicles[vehicleId];
    const spec = VEHICLE_SPECS[vehicleId];
    const onPickup = vehicleId === 'bus' ? callbacks.onBusPickup : callbacks.onTaxiPickup;
    const onArrived = vehicleId === 'bus' ? callbacks.onBusArrived : callbacks.onTaxiArrived;

    if (c.phase === 'arriving' && c.pickupPos) {
      const safeTarget = playerPos ? clampPointOutsideHouse(playerPos) : c.pickupPos;
      const dist = this.steerToward(c, safeTarget.x, safeTarget.z, spec.speed, cDt);
      if (dist < (vehicleId === 'bus' ? 3.2 : 2.4)) {
        this.activeVehicle = vehicleId;
        if (onPickup) onPickup(c, safeTarget.droppedAtGate);
        if (c.pendingDest) {
          c.phase = 'autopilot';
          c.target = { ...c.pendingDest };
          c.pendingDest = null;
        } else {
          c.phase = 'driving';
        }
      }
      return;
    }

    if (this.activeVehicle === vehicleId && c.phase === 'autopilot' && c.target) {
      const dist = this.steerToward(c, c.target.x, c.target.z, spec.speed, cDt);
      if (dist < (vehicleId === 'bus' ? 2.5 : 1.8)) {
        const arrivedTitle = c.target.title || 'Stop';
        const wasGateDrop = Boolean(c.target.droppedAtGate);
        c.vx = 0;
        c.vz = 0;
        c.phase = 'driving';
        c.target = null;
        if (onArrived) onArrived(arrivedTitle, c, wasGateDrop);
      }
    }
  }

  step(dt, { wishX = 0, wishZ = 0, playerPos = null } = {}, callbacks = {}) {
    const cDt = Math.min(0.05, dt);
    const taxi = this.vehicles.taxi;
    const bus = this.vehicles.bus;

    // 1. Autonomous Taxi & City Bus Pickups / Chauffeur Trips
    this.stepCarrierAutonomous('taxi', cDt, playerPos, callbacks);
    this.stepCarrierAutonomous('bus', cDt, playerPos, callbacks);

    // 2. Scheduled Live 9-Stop City Bus Loop when idle
    bus.elapsed += cDt;
    if (this.activeVehicle !== 'bus' && bus.phase !== 'arriving') {
      if (bus.phase === 'boarding') {
        bus.vx = 0;
        bus.vz = 0;
        bus.dwellTimer -= cDt;
        if (bus.dwellTimer <= 0) {
          bus.phase = 'route';
          bus.routeIdx = (bus.routeIdx + 1) % BUS_STOPS.length;
        }
      } else {
        const nextStop = BUS_STOPS[bus.routeIdx] || BUS_STOPS[0];
        const dist = this.steerToward(bus, nextStop.stopX, nextStop.stopZ, 14.5, cDt);
        if (dist < 2.2) {
          bus.vx = 0;
          bus.vz = 0;
          bus.phase = 'boarding';
          bus.dwellTimer = 2.6;
        }
      }
    }

    for (const h of bus.hazardMeshes) {
      h.visible = bus.phase === 'boarding' ? Math.sin(bus.elapsed * 8) > 0 : true;
    }

    // 3. Player Manual Driving Outside Only (Cycle, Motorbike, Manual Taxi or Bus)
    const inChauffeur =
      (this.activeVehicle === 'taxi' && taxi.phase === 'autopilot') ||
      (this.activeVehicle === 'bus' && bus.phase === 'autopilot');
    if (this.activeVehicle && !inChauffeur) {
      const v = this.vehicles[this.activeVehicle];
      const spec = VEHICLE_SPECS[this.activeVehicle];

      v.vx += wishX * spec.accel * cDt;
      v.vz += wishZ * spec.accel * cDt;

      const damp = Math.max(0, 1 - 6.0 * cDt);
      if (Math.abs(wishX) < 0.02) v.vx *= damp;
      if (Math.abs(wishZ) < 0.02) v.vz *= damp;

      const spd = Math.hypot(v.vx, v.vz);
      if (spd > spec.speed) {
        v.vx = (v.vx / spd) * spec.speed;
        v.vz = (v.vz / spd) * spec.speed;
      }

      const nextRawX = v.x + v.vx * cDt;
      const nextRawZ = v.z + v.vz * cDt;
      const hitHouseBoundary = isInsideHouseNoVehicleZone(nextRawX, nextRawZ, spec.radius);
      const resolved = resolveVehicleCollisions(nextRawX, nextRawZ, spec.radius);
      if (Math.abs(resolved.x - nextRawX) > 1e-4) v.vx *= 0.2;
      if (Math.abs(resolved.z - nextRawZ) > 1e-4) v.vz *= 0.2;
      v.x = resolved.x;
      v.z = resolved.z;

      if (hitHouseBoundary && spd > 1.0 && callbacks.onBlockedHouse) {
        callbacks.onBlockedHouse(this.activeVehicle);
      }

      if (spd > 0.35) {
        const targetYaw = Math.atan2(v.vx, v.vz);
        let diff = targetYaw - v.yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        v.yaw += diff * Math.min(1, cDt * spec.turnRate);
        v.lean += (Math.max(-0.22, Math.min(0.22, -diff * 0.45)) - v.lean) * Math.min(1, cDt * 8);
      } else {
        v.lean *= Math.max(0, 1 - 8 * cDt);
      }
    }

    // 4. Sync 3D Meshes & Spinning Wheels
    for (const v of Object.values(this.vehicles)) {
      if (!v.group) continue;
      v.group.position.set(v.x, 0, v.z);
      v.group.rotation.y = v.yaw;
      v.group.rotation.z = v.id === 'taxi' || v.id === 'bus' ? 0 : v.lean;
      const spd = Math.hypot(v.vx, v.vz);
      for (const w of v.wheels) {
        w.rotation.x += spd * cDt * 2.4;
      }
    }

    return this.getActiveMountPosition();
  }
}

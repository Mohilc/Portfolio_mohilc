import * as THREE from 'three';
import {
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
};

export const OUTDOOR_HOUSE_GATE_DROP = { x: 0, z: 19.2 };

const VEHICLE_COLLIDERS = [...WALL_SEGMENTS, ...FURNITURE_COLLIDERS, HOUSE_NO_VEHICLE_ZONE];

const OUTDOOR_ROAD_NODES = [
  { x: -48, z: 23.8 },
  { x: -24, z: 23.8 },
  { x: -14, z: 23.8 },
  { x: 0, z: 23.8 },
  { x: 14, z: 23.8 },
  { x: 24, z: 23.8 },
  { x: 44, z: 23.8 },
  { x: 0, z: 19.2 },
  { x: 0, z: 15.8 },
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
  { x: -44, z: -16.5 },
  { x: -22, z: -16.5 },
  { x: 0, z: -16.5 },
  { x: 22, z: -16.5 },
  { x: 44, z: -16.5 },
  { x: -20, z: 32.0 },
  { x: 0, z: 31.8 },
  { x: 20, z: 32.0 },
  { x: -20, z: 42.0 },
  { x: 20, z: 42.0 },
  { x: -52, z: 34.5 },
  { x: -32, z: 34.5 },
  { x: 32, z: 34.5 },
  { x: 44, z: 34.5 },
  { x: 52, z: 34.5 },
  { x: -14, z: 54.0 },
  { x: 0, z: 54.0 },
  { x: 14, z: 54.0 },
];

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

function segmentBlockedByColliders(ax, az, bx, bz, pad = 0.88) {
  const len = Math.hypot(bx - ax, bz - az);
  if (len < 0.1) return false;
  const steps = Math.max(8, Math.ceil(len / 1.4));
  for (let i = 1; i <= steps; i += 1) {
    const t = i / (steps + 1);
    const x = ax + (bx - ax) * t;
    const z = az + (bz - az) * t;
    for (const box of VEHICLE_COLLIDERS) {
      const hw = box.w / 2 + pad;
      const hd = box.d / 2 + pad;
      if (x >= box.x - hw && x <= box.x + hw && z >= box.z - hd && z <= box.z + hd) {
        return true;
      }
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
    };

    if (scene) {
      this.buildCycleMesh();
      this.buildMotorbikeMesh();
      this.buildTaxiMesh();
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
    if (type === 'taxi') {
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
      }
    }
    this.activeVehicle = null;
    return prev;
  }

  /**
   * Summons the Yellow Pixel Taxi to pick up the player outside the house
   * and optionally chauffeur them automatically to any outdoor destination
   * (or to the Front Gate if an indoor room was selected).
   */
  callTaxi(playerPos, destination = null) {
    const taxi = this.vehicles.taxi;
    const safePickup = clampPointOutsideHouse(playerPos);
    const safeDest = destination ? clampPointOutsideHouse(destination) : null;
    if (safeDest?.droppedAtGate) {
      safeDest.title = `${destination.title} (Front Gate)`;
    }

    const dist = Math.hypot(taxi.x - safePickup.x, taxi.z - safePickup.z);
    const playerIsInside = isInsideHouseNoVehicleZone(playerPos.x, playerPos.z, 0.5);

    if (dist < 4.0 && !playerIsInside) {
      this.activeVehicle = 'taxi';
      if (safeDest) {
        taxi.phase = 'autopilot';
        taxi.target = { ...safeDest };
      } else {
        taxi.phase = 'driving';
        taxi.target = null;
      }
      return 'boarded';
    }

    taxi.phase = 'arriving';
    taxi.pickupPos = { x: safePickup.x, z: safePickup.z };
    taxi.pendingDest = safeDest ? { ...safeDest } : null;
    return 'arriving';
  }

  sendTaxiToDestination(destination) {
    const taxi = this.vehicles.taxi;
    const safeDest = clampPointOutsideHouse(destination);
    if (safeDest.droppedAtGate) {
      safeDest.title = `${destination.title} (Front Gate)`;
    }
    this.activeVehicle = 'taxi';
    taxi.phase = 'autopilot';
    taxi.target = { ...safeDest };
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

  pickOutdoorWaypoint(ax, az, tx, tz) {
    if (!segmentBlockedByColliders(ax, az, tx, tz, 0.72)) {
      return { x: tx, z: tz };
    }

    const nodes = [{ x: ax, z: az }, ...OUTDOOR_ROAD_NODES, { x: tx, z: tz }];
    const n = nodes.length;
    const goalIdx = n - 1;
    const dist = Array(n).fill(Infinity);
    const parent = Array(n).fill(-1);
    const visited = Array(n).fill(false);
    dist[0] = 0;

    for (let step = 0; step < n; step += 1) {
      let u = -1;
      for (let i = 0; i < n; i += 1) {
        if (!visited[i] && dist[i] < Infinity && (u === -1 || dist[i] < dist[u])) {
          u = i;
        }
      }
      if (u === -1 || u === goalIdx) break;
      visited[u] = true;

      for (let v = 1; v < n; v += 1) {
        if (visited[v]) continue;
        // Skip nearby road nodes we're already standing on to ensure smooth forward progression
        if (u === 0 && v !== goalIdx && Math.hypot(nodes[v].x - ax, nodes[v].z - az) < 1.6) continue;
        const w = Math.hypot(nodes[v].x - nodes[u].x, nodes[v].z - nodes[u].z);
        if (w < 0.1 || segmentBlockedByColliders(nodes[u].x, nodes[u].z, nodes[v].x, nodes[v].z, 0.72)) continue;
        if (dist[u] + w < dist[v]) {
          dist[v] = dist[u] + w;
          parent[v] = u;
        }
      }
    }

    if (parent[goalIdx] === -1) {
      return { x: tx, z: tz };
    }

    let cur = goalIdx;
    while (parent[cur] > 0) {
      cur = parent[cur];
    }
    return { x: nodes[cur].x, z: nodes[cur].z };
  }

  steerToward(v, targetX, targetZ, speed, dt) {
    const dxFinal = targetX - v.x;
    const dzFinal = targetZ - v.z;
    const distFinal = Math.hypot(dxFinal, dzFinal);
    if (distFinal < 0.05) return 0;

    const waypoint = this.pickOutdoorWaypoint(v.x, v.z, targetX, targetZ);
    const dx = waypoint.x - v.x;
    const dz = waypoint.z - v.z;
    const dist = Math.hypot(dx, dz) || 0.01;

    const nx = dx / dist;
    const nz = dz / dist;
    v.vx = nx * speed;
    v.vz = nz * speed;

    const rawX = Math.max(WORLD_BOUNDS.minX + 1.5, Math.min(WORLD_BOUNDS.maxX - 1.5, v.x + v.vx * dt));
    const rawZ = Math.max(WORLD_BOUNDS.minZ + 1.5, Math.min(WORLD_BOUNDS.maxZ - 1.5, v.z + v.vz * dt));
    const resolved = resolveVehicleCollisions(rawX, rawZ, VEHICLE_SPECS.taxi.radius);
    v.x = resolved.x;
    v.z = resolved.z;

    const targetYaw = Math.atan2(nx, nz);
    let diff = targetYaw - v.yaw;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    v.yaw += diff * Math.min(1, dt * 8);
    return distFinal;
  }

  step(dt, { wishX = 0, wishZ = 0, playerPos = null } = {}, callbacks = {}) {
    const cDt = Math.min(0.05, dt);
    const taxi = this.vehicles.taxi;

    // 1. Autonomous Taxi Arriving to Pick Up Player Outdoors
    if (taxi.phase === 'arriving' && taxi.pickupPos) {
      const safeTarget = playerPos ? clampPointOutsideHouse(playerPos) : taxi.pickupPos;
      const dist = this.steerToward(taxi, safeTarget.x, safeTarget.z, 18.0, cDt);
      if (dist < 2.4) {
        this.activeVehicle = 'taxi';
        if (callbacks.onTaxiPickup) callbacks.onTaxiPickup(taxi, safeTarget.droppedAtGate);
        if (taxi.pendingDest) {
          taxi.phase = 'autopilot';
          taxi.target = { ...taxi.pendingDest };
          taxi.pendingDest = null;
        } else {
          taxi.phase = 'driving';
        }
      }
    }

    // 2. Autonomous Taxi Chauffeur Driving to Destination
    if (this.activeVehicle === 'taxi' && taxi.phase === 'autopilot' && taxi.target) {
      const dist = this.steerToward(taxi, taxi.target.x, taxi.target.z, VEHICLE_SPECS.taxi.speed, cDt);
      if (dist < 1.8) {
        const arrivedTitle = taxi.target.title || 'Destination';
        const wasGateDrop = Boolean(taxi.target.droppedAtGate);
        taxi.vx = 0;
        taxi.vz = 0;
        taxi.phase = 'driving';
        taxi.target = null;
        if (callbacks.onTaxiArrived) callbacks.onTaxiArrived(arrivedTitle, taxi, wasGateDrop);
      }
    }

    // 3. Player Manual Driving Outside Only (Cycle, Motorbike, or Manual Taxi)
    if (this.activeVehicle && !(this.activeVehicle === 'taxi' && taxi.phase === 'autopilot')) {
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
      v.group.rotation.z = v.id === 'taxi' ? 0 : v.lean;
      const spd = Math.hypot(v.vx, v.vz);
      for (const w of v.wheels) {
        w.rotation.x += spd * cDt * 2.4;
      }
    }

    return this.getActiveMountPosition();
  }
}

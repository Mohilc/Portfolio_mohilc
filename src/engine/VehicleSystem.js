import * as THREE from 'three';
import { WORLD_BOUNDS } from '../world/HouseData.js';
import { resolvePlayerCollisions } from '../world/TriggerSystem.js';

export const VEHICLE_SPECS = {
  cycle: { speed: 11.5, accel: 34, turnRate: 10, seatY: 0.42, radius: 0.55 },
  motorbike: { speed: 16.5, accel: 42, turnRate: 9, seatY: 0.48, radius: 0.65 },
  taxi: { speed: 19.0, accel: 38, turnRate: 7, seatY: 0.45, radius: 0.95 },
};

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
        x: -4.2,
        y: 0,
        z: 16.2,
        vx: 0,
        vz: 0,
        yaw: Math.PI * 0.5,
        lean: 0,
        wheels: [],
        group: null,
      },
      motorbike: {
        id: 'motorbike',
        x: -7.2,
        y: 0,
        z: 16.2,
        vx: 0,
        vz: 0,
        yaw: Math.PI * 0.5,
        lean: 0,
        wheels: [],
        group: null,
      },
      taxi: {
        id: 'taxi',
        x: 4.2,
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
    if (playerPos && Math.hypot(v.x - playerPos.x, v.z - playerPos.z) > 4.5) {
      // Bring ride curb-side cleanly if summoned from anywhere across the world
      const resolved = resolvePlayerCollisions(
        Math.max(WORLD_BOUNDS.minX + 2, Math.min(WORLD_BOUNDS.maxX - 2, playerPos.x)),
        Math.max(WORLD_BOUNDS.minZ + 2, Math.min(WORLD_BOUNDS.maxZ - 2, playerPos.z)),
        VEHICLE_SPECS[type].radius
      );
      v.x = resolved.x;
      v.z = resolved.z;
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
   * Summons the Yellow Pixel Taxi to pick up the player and optionally
   * chauffeur them automatically to a chosen destination.
   */
  callTaxi(playerPos, destination = null) {
    const taxi = this.vehicles.taxi;
    const dist = Math.hypot(taxi.x - playerPos.x, taxi.z - playerPos.z);

    if (dist < 4.0) {
      this.activeVehicle = 'taxi';
      if (destination) {
        taxi.phase = 'autopilot';
        taxi.target = { ...destination };
      } else {
        taxi.phase = 'driving';
        taxi.target = null;
      }
      return 'boarded';
    }

    taxi.phase = 'arriving';
    taxi.pickupPos = { x: playerPos.x, z: playerPos.z };
    taxi.pendingDest = destination ? { ...destination } : null;
    return 'arriving';
  }

  sendTaxiToDestination(destination) {
    const taxi = this.vehicles.taxi;
    this.activeVehicle = 'taxi';
    taxi.phase = 'autopilot';
    taxi.target = { ...destination };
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

  steerToward(v, targetX, targetZ, speed, dt) {
    const dx = targetX - v.x;
    const dz = targetZ - v.z;
    const dist = Math.hypot(dx, dz);
    if (dist < 0.05) return 0;

    const nx = dx / dist;
    const nz = dz / dist;
    v.vx = nx * speed;
    v.vz = nz * speed;

    const nextX = Math.max(WORLD_BOUNDS.minX + 1.5, Math.min(WORLD_BOUNDS.maxX - 1.5, v.x + v.vx * dt));
    const nextZ = Math.max(WORLD_BOUNDS.minZ + 1.5, Math.min(WORLD_BOUNDS.maxZ - 1.5, v.z + v.vz * dt));
    v.x = nextX;
    v.z = nextZ;

    const targetYaw = Math.atan2(nx, nz);
    let diff = targetYaw - v.yaw;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    v.yaw += diff * Math.min(1, dt * 8);
    return dist;
  }

  step(dt, { wishX = 0, wishZ = 0, playerPos = null } = {}, callbacks = {}) {
    const cDt = Math.min(0.05, dt);
    const taxi = this.vehicles.taxi;

    // 1. Autonomous Taxi Arriving to Pick Up Player
    if (taxi.phase === 'arriving' && taxi.pickupPos) {
      const targetX = playerPos ? playerPos.x : taxi.pickupPos.x;
      const targetZ = playerPos ? playerPos.z : taxi.pickupPos.z;
      const dist = this.steerToward(taxi, targetX, targetZ, 18.0, cDt);
      if (dist < 2.4) {
        this.activeVehicle = 'taxi';
        if (callbacks.onTaxiPickup) callbacks.onTaxiPickup(taxi);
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
        taxi.vx = 0;
        taxi.vz = 0;
        taxi.phase = 'driving';
        taxi.target = null;
        if (callbacks.onTaxiArrived) callbacks.onTaxiArrived(arrivedTitle, taxi);
      }
    }

    // 3. Player Manual Driving (Cycle, Motorbike, or Manual Taxi)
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

      const resolved = resolvePlayerCollisions(v.x + v.vx * cDt, v.z + v.vz * cDt, spec.radius);
      if (Math.abs(resolved.x - (v.x + v.vx * cDt)) > 1e-4) v.vx *= 0.2;
      if (Math.abs(resolved.z - (v.z + v.vz * cDt)) > 1e-4) v.vz *= 0.2;
      v.x = resolved.x;
      v.z = resolved.z;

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

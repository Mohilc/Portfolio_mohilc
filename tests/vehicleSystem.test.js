import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { VehicleSystem, VEHICLE_SPECS } from '../src/engine/VehicleSystem.js';

describe('VehicleSystem (Cycle, Motorbike & Autonomous Taxi)', () => {
  it('builds cycle, motorbike, and taxi meshes at valid driveway/street spawns', () => {
    const scene = new THREE.Scene();
    const system = new VehicleSystem(scene);

    expect(system.vehicles.cycle.group).toBeTruthy();
    expect(system.vehicles.motorbike.group).toBeTruthy();
    expect(system.vehicles.taxi.group).toBeTruthy();
    expect(VEHICLE_SPECS.motorbike.speed).toBeGreaterThan(VEHICLE_SPECS.cycle.speed);
    expect(VEHICLE_SPECS.taxi.speed).toBeGreaterThan(VEHICLE_SPECS.motorbike.speed);
  });

  it('mounts cycle/motorbike and moves swiftly under manual driving input', () => {
    const scene = new THREE.Scene();
    const system = new VehicleSystem(scene);

    system.mountVehicle('cycle', { x: -4.2, z: 16.2 });
    const startX = system.vehicles.cycle.x;
    for (let i = 0; i < 20; i += 1) {
      system.step(0.05, { wishX: 0, wishZ: 1, playerPos: { x: system.vehicles.cycle.x, z: system.vehicles.cycle.z } });
    }
    const mountPos = system.getActiveMountPosition();
    expect(mountPos.id).toBe('cycle');
    expect(mountPos.z).toBeGreaterThan(17.0);
    expect(mountPos.x).toBeCloseTo(startX, 1);

    const exited = system.dismount();
    expect(exited).toBe('cycle');
    expect(system.getActiveMountPosition()).toBeNull();
  });

  it('summons taxi from afar, picks up player, and chauffeurs to destination', () => {
    const scene = new THREE.Scene();
    const system = new VehicleSystem(scene);
    const playerPos = { x: 0, z: 36 };
    const dest = { x: 31, z: 12.2, title: 'HOSHIKO CAFE' };

    const callResult = system.callTaxi(playerPos, dest);
    expect(callResult).toBe('arriving');

    let pickedUp = false;
    let arrivedTitle = null;

    // Step simulation up to 10s so taxi picks up player at (0, 36) and drives to (31, 12.2)
    for (let i = 0; i < 200; i += 1) {
      system.step(
        0.05,
        { playerPos },
        {
          onTaxiPickup: () => {
            pickedUp = true;
          },
          onTaxiArrived: (title) => {
            arrivedTitle = title;
          },
        }
      );
      if (arrivedTitle) break;
    }

    expect(pickedUp).toBe(true);
    expect(arrivedTitle).toBe('HOSHIKO CAFE');
    expect(Math.hypot(system.vehicles.taxi.x - dest.x, system.vehicles.taxi.z - dest.z)).toBeLessThan(2.5);
    expect(system.activeVehicle).toBe('taxi');
  });
});

import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { isInsideHouseNoVehicleZone } from '../src/world/HouseData.js';
import { VehicleSystem, VEHICLE_SPECS } from '../src/engine/VehicleSystem.js';

describe('VehicleSystem (Cycle, Motorbike & Autonomous Taxi)', () => {
  it('builds cycle, motorbike, and taxi meshes across spread-out outdoor bays', () => {
    const scene = new THREE.Scene();
    const system = new VehicleSystem(scene);

    expect(system.vehicles.cycle.group).toBeTruthy();
    expect(system.vehicles.motorbike.group).toBeTruthy();
    expect(system.vehicles.taxi.group).toBeTruthy();
    expect(VEHICLE_SPECS.motorbike.speed).toBeGreaterThan(VEHICLE_SPECS.cycle.speed);
    expect(VEHICLE_SPECS.taxi.speed).toBeGreaterThan(VEHICLE_SPECS.motorbike.speed);

    // Ensure Cycle, Motorbike, and Taxi are spread out instead of congested in one spot
    const distCycleMoto = Math.hypot(
      system.vehicles.cycle.x - system.vehicles.motorbike.x,
      system.vehicles.cycle.z - system.vehicles.motorbike.z
    );
    const distTaxiCycle = Math.hypot(
      system.vehicles.taxi.x - system.vehicles.cycle.x,
      system.vehicles.taxi.z - system.vehicles.cycle.z
    );
    expect(distCycleMoto).toBeGreaterThan(15);
    expect(distTaxiCycle).toBeGreaterThan(15);
  });

  it('mounts cycle/motorbike and strictly blocks vehicles from driving inside the house', () => {
    const scene = new THREE.Scene();
    const system = new VehicleSystem(scene);

    // Start in front of the open house door and try driving straight North into house
    system.mountVehicle('cycle', { x: 0, z: 14.5 });
    let blockedCount = 0;
    for (let i = 0; i < 40; i += 1) {
      system.step(
        0.05,
        { wishX: 0, wishZ: -1, playerPos: { x: system.vehicles.cycle.x, z: system.vehicles.cycle.z } },
        {
          onBlockedHouse: () => {
            blockedCount += 1;
          },
        }
      );
      expect(isInsideHouseNoVehicleZone(system.vehicles.cycle.x, system.vehicles.cycle.z)).toBe(false);
    }
    expect(blockedCount).toBeGreaterThan(0);

    // Also test driving West/East/South cleanly in open area
    for (let i = 0; i < 20; i += 1) {
      system.step(0.05, { wishX: 0, wishZ: 1, playerPos: { x: system.vehicles.cycle.x, z: system.vehicles.cycle.z } });
    }
    const mountPos = system.getActiveMountPosition();
    expect(mountPos.id).toBe('cycle');
    expect(mountPos.z).toBeGreaterThan(15.0);

    const exited = system.dismount();
    expect(exited).toBe('cycle');
    expect(system.getActiveMountPosition()).toBeNull();
  });

  it('routes autonomous taxi outside around the house and clamps indoor rooms to Front Gate drop-off', () => {
    const scene = new THREE.Scene();
    const system = new VehicleSystem(scene);
    const playerPos = { x: 0, z: 36 };
    const dest = { x: 31, z: 12.2, title: 'HOSHIKO CAFE' };

    const callResult = system.callTaxi(playerPos, dest);
    expect(callResult).toBe('arriving');

    let pickedUp = false;
    let arrivedTitle = null;

    for (let i = 0; i < 220; i += 1) {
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
      expect(isInsideHouseNoVehicleZone(system.vehicles.taxi.x, system.vehicles.taxi.z)).toBe(false);
      if (arrivedTitle) break;
    }

    expect(pickedUp).toBe(true);
    expect(arrivedTitle).toBe('HOSHIKO CAFE');
    expect(Math.hypot(system.vehicles.taxi.x - dest.x, system.vehicles.taxi.z - dest.z)).toBeLessThan(2.5);
    expect(system.activeVehicle).toBe('taxi');

    // Sending taxi to an indoor house room must route to North/South exterior & drop off at Front Gate outside
    let gateDrop = false;
    system.sendTaxiToDestination({ x: -6, z: -5, title: 'STUDY & LIBRARY' });
    for (let i = 0; i < 200; i += 1) {
      system.step(
        0.05,
        { playerPos: { x: system.vehicles.taxi.x, z: system.vehicles.taxi.z } },
        {
          onTaxiArrived: (title, _taxi, wasGateDrop) => {
            arrivedTitle = title;
            gateDrop = wasGateDrop;
          },
        }
      );
      expect(isInsideHouseNoVehicleZone(system.vehicles.taxi.x, system.vehicles.taxi.z)).toBe(false);
      if (gateDrop) break;
    }
    expect(gateDrop).toBe(true);
    expect(arrivedTitle).toContain('Front Gate');
    expect(system.vehicles.taxi.z).toBeGreaterThan(11.5);

    // Routing to newly converted West Downtown HackSphere Arena and House-Price ML Villa
    for (const target of [
      { x: -52, z: 36.2, title: 'HACKSPHERE ARENA' },
      { x: -54, z: 8.8, title: 'HOUSE-PRICE ML VILLA' },
    ]) {
      let reached = false;
      system.sendTaxiToDestination(target);
      for (let i = 0; i < 240; i += 1) {
        system.step(
          0.05,
          { playerPos: { x: system.vehicles.taxi.x, z: system.vehicles.taxi.z } },
          {
            onTaxiArrived: () => {
              reached = true;
            },
          }
        );
        expect(isInsideHouseNoVehicleZone(system.vehicles.taxi.x, system.vehicles.taxi.z)).toBe(false);
        if (reached) break;
      }
      expect(reached).toBe(true);
      expect(Math.hypot(system.vehicles.taxi.x - target.x, system.vehicles.taxi.z - target.z)).toBeLessThan(2.5);
    }
  });
});

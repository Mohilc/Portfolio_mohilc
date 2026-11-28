import { describe, expect, it } from 'vitest';
import { DRONE_PAD_POS, DroneController } from '../src/engine/DroneController.js';
import { WORLD_BOUNDS } from '../src/world/HouseData.js';

describe('DroneController', () => {
  it('takes off into pilot mode, climbs, tilts with flight velocity, and stays within world bounds', () => {
    const drone = new DroneController();
    expect(drone.state.active).toBe(false);

    drone.enterPilotMode();
    expect(drone.state.active).toBe(true);
    expect(drone.state.y).toBeGreaterThanOrEqual(1.8);

    const startY = drone.state.y;
    for (let i = 0; i < 20; i += 1) {
      drone.step(0.03, { wishX: 1, wishZ: 0, climbInput: 1, elapsed: i * 0.03 });
    }

    expect(drone.state.x).toBeGreaterThan(DRONE_PAD_POS.x);
    expect(drone.state.y).toBeGreaterThan(startY);
    expect(drone.state.roll).toBeLessThan(0); // banking into +X turn
    expect(drone.state.x).toBeLessThanOrEqual(WORLD_BOUNDS.maxX);
  });

  it('recalls smoothly back to the AI Lab drone pad when exiting pilot mode', () => {
    const drone = new DroneController();
    drone.enterPilotMode();
    drone.state.x = 22;
    drone.state.z = 18;
    drone.exitPilotMode(true);

    expect(drone.state.active).toBe(false);
    for (let i = 0; i < 120; i += 1) {
      drone.step(0.03, { elapsed: i * 0.03 });
    }
    expect(drone.state.x).toBeCloseTo(DRONE_PAD_POS.x, 1);
    expect(drone.state.z).toBeCloseTo(DRONE_PAD_POS.z, 1);
  });
});

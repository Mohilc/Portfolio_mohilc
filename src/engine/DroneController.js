import { WORLD_BOUNDS } from '../world/HouseData.js';

export const DRONE_PAD_POS = { x: 6.0, y: 1.48, z: -4.2 };

/**
 * Interactive 3D UAV Quadcopter flight physics controller.
 * Lets visitors equip a handheld RC controller and pilot the AI Lab drone
 * smoothly across the house, yard, and downtown city skyline.
 */
export class DroneController {
  constructor() {
    this.state = {
      active: false,
      x: DRONE_PAD_POS.x,
      y: DRONE_PAD_POS.y,
      z: DRONE_PAD_POS.z,
      vx: 0,
      vy: 0,
      vz: 0,
      yaw: 0,
      pitch: 0,
      roll: 0,
      returningToPad: false,
    };
    this.droneGroup = null;
    this.propellers = [];
    this.groundRing = null;
  }

  attachMeshes(droneGroup, propellers = [], groundRing = null) {
    this.droneGroup = droneGroup;
    this.propellers = propellers;
    this.groundRing = groundRing;
  }

  enterPilotMode() {
    this.state.active = true;
    this.state.returningToPad = false;
    this.state.y = Math.max(this.state.y, 1.9);
  }

  exitPilotMode(recallToPad = false) {
    this.state.active = false;
    this.state.returningToPad = recallToPad;
    this.state.vx = 0;
    this.state.vy = 0;
    this.state.vz = 0;
  }

  recallToPad() {
    this.state.returningToPad = true;
  }

  step(dt, { wishX = 0, wishZ = 0, climbInput = 0, elapsed = 0 } = {}) {
    const s = this.state;
    const cDt = Math.min(0.05, dt);

    if (s.active) {
      const accel = 30.0;
      const drag = 3.2;
      const maxHoriz = 14.5;

      s.vx += wishX * accel * cDt;
      s.vz += wishZ * accel * cDt;

      const hDamp = Math.max(0, 1 - drag * cDt);
      if (Math.abs(wishX) < 0.02) s.vx *= hDamp;
      if (Math.abs(wishZ) < 0.02) s.vz *= hDamp;

      const hSpeed = Math.hypot(s.vx, s.vz);
      if (hSpeed > maxHoriz) {
        s.vx = (s.vx / hSpeed) * maxHoriz;
        s.vz = (s.vz / hSpeed) * maxHoriz;
      }

      // Vertical climb/descend thrust
      s.vy += climbInput * 22.0 * cDt;
      s.vy *= Math.max(0, 1 - 5.2 * cDt);
      s.vy = Math.max(-10, Math.min(10, s.vy));

      s.x = Math.max(WORLD_BOUNDS.minX + 1, Math.min(WORLD_BOUNDS.maxX - 1, s.x + s.vx * cDt));
      s.z = Math.max(WORLD_BOUNDS.minZ + 1, Math.min(WORLD_BOUNDS.maxZ - 1, s.z + s.vz * cDt));
      s.y = Math.max(0.65, Math.min(26.0, s.y + s.vy * cDt));

      // Realistic quadcopter tilt banking in direction of acceleration/velocity
      const targetPitch = Math.max(-0.38, Math.min(0.38, s.vz * 0.035));
      const targetRoll = Math.max(-0.38, Math.min(0.38, -s.vx * 0.035));
      s.pitch += (targetPitch - s.pitch) * Math.min(1, cDt * 9);
      s.roll += (targetRoll - s.roll) * Math.min(1, cDt * 9);

      if (Math.hypot(wishX, wishZ) > 0.08) {
        const targetYaw = Math.atan2(wishX, wishZ);
        let diff = targetYaw - s.yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        s.yaw += diff * Math.min(1, cDt * 8);
      }
    } else {
      if (s.returningToPad) {
        const lerp = Math.min(1, cDt * 3.5);
        s.x += (DRONE_PAD_POS.x - s.x) * lerp;
        s.y += (DRONE_PAD_POS.y - s.y) * lerp;
        s.z += (DRONE_PAD_POS.z - s.z) * lerp;
        if (Math.hypot(s.x - DRONE_PAD_POS.x, s.z - DRONE_PAD_POS.z) < 0.08) {
          s.x = DRONE_PAD_POS.x;
          s.z = DRONE_PAD_POS.z;
          s.returningToPad = false;
        }
      }
      s.pitch *= Math.max(0, 1 - cDt * 6);
      s.roll *= Math.max(0, 1 - cDt * 6);
      s.yaw = elapsed * 0.7;
    }

    const hoverBob = Math.sin(elapsed * (s.active ? 5.2 : 3.2)) * (s.active ? 0.06 : 0.14);

    if (this.droneGroup) {
      this.droneGroup.position.set(s.x, s.y + hoverBob, s.z);
      this.droneGroup.rotation.set(s.pitch, s.yaw, s.roll, 'YXZ');
      const propSpeed = s.active ? 36 + Math.abs(s.vy) * 2.5 : 20;
      for (const prop of this.propellers) {
        prop.rotation.y += cDt * propSpeed;
      }
    }

    if (this.groundRing) {
      this.groundRing.position.set(s.x, 0.14, s.z);
      this.groundRing.visible = s.active;
      const ringScale = Math.max(0.45, 1.15 - s.y * 0.04);
      this.groundRing.scale.setScalar(ringScale);
    }

    return s;
  }
}

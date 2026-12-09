import * as THREE from 'three';
import { INTERACTIVE_TRIGGERS } from '../world/HouseData.js';
import { soundService } from '../services/soundService.js';

export const TOUR_STEPS = [
  {
    id: 'step-call',
    title: 'Calling & Contact Station',
    desc: 'Walk to the red Phone Booth on the front lawn to ring or email Mohil.',
    triggerId: 'calling-station',
    roomId: 'patio',
  },
  {
    id: 'step-lounge',
    title: 'Living Lounge & Bio',
    desc: 'Step through the swinging porch doors to view Mohil’s bio, hearth & demos.',
    triggerId: 'sofa',
    roomId: 'living',
  },
  {
    id: 'step-bookshelf',
    title: 'Study Bookshelf (49 Repos)',
    desc: 'Inspect all live GitHub repositories & READMEs on the Study bookshelf.',
    triggerId: 'bookshelf',
    roomId: 'study',
  },
  {
    id: 'step-lab',
    title: 'AI Lab & Drone Scanner',
    desc: 'Check YOLOv8 CrackWise AI & play the UAV Crack Scanner mini-game.',
    triggerId: 'workbench',
    roomId: 'lab',
  },
  {
    id: 'step-arcade',
    title: 'Arcade Den & Git Snake',
    desc: 'Play Git Contribution Snake & see Hackathon / TinkerHub builds.',
    triggerId: 'arcade-cabinet',
    roomId: 'arcade',
  },
  {
    id: 'step-social',
    title: 'GitHub & LinkedIn Spots',
    desc: 'Cross VisionSafe Ave to visit the GitHub & LinkedIn booths in City Plaza.',
    triggerId: 'linkedin-spot',
    roomId: 'city-plaza',
  },
  {
    id: 'step-visionsafe',
    title: 'VisionSafe AI Smart Gantry',
    desc: 'Cross VisionSafe Avenue beneath the live LIDAR road safety gantry.',
    triggerId: 'visionsafe-gantry',
    roomId: 'avenue',
  },
  {
    id: 'step-nasa',
    title: 'NASA Observatory & Rocket',
    desc: 'Visit the geodesic NASA Observatory Dome, shuttle gantry & orbital planet.',
    triggerId: 'nasa-observatory',
    roomId: 'downtown-skyline',
  },
  {
    id: 'step-hackathons',
    title: 'HackSphere 3.0 Maker Arena',
    desc: 'Inspect HackSphere 3.0, TinkerHub & Useless Projects at the cantilevered Arena.',
    triggerId: 'hackathon-hall',
    roomId: 'downtown-skyline',
  },
  {
    id: 'step-houseprice',
    title: 'House-Price ML Villa',
    desc: 'Visit the West A-Frame Villa powering house-price-flask-magic & ML models.',
    triggerId: 'house-price-villa',
    roomId: 'city-park',
  },
  {
    id: 'step-munnar',
    title: 'Munnar Hills & Rescue Rover',
    desc: 'Hike north to the octagonal Munnar Gazebo & East ATC Rescue Rover Arena.',
    triggerId: 'munnar-overlook',
    roomId: 'meadow',
  },
  {
    id: 'step-resume',
    title: 'Resume & CV Rotunda',
    desc: 'Visit the Neo-Classical Resume Pavilion in SE Downtown to view or download CV.',
    triggerId: 'resume-center',
    roomId: 'resume-office',
  },
];

/**
 * Interactive Step-by-Step Guided Portfolio Tour with a 3D animated Waypoint Beacon
 * guiding visitors across every room, social spot, and repository landmark.
 */
export class TourGuide {
  constructor(scene, store, { pillEl, onTeleportPoint, onCallTaxi, onEmitBurst }) {
    this.scene = scene;
    this.store = store;
    this.pillEl = pillEl;
    this.onTeleportPoint = onTeleportPoint;
    this.onCallTaxi = onCallTaxi;
    this.onEmitBurst = onEmitBurst;

    this.customWaypoint = null;
    this.lastDistText = '';
    this.collapsed = typeof window !== 'undefined' && window.innerWidth <= 520;
    this.beaconGroup = new THREE.Group();
    this.beaconGroup.name = 'GuidedWaypointBeacon';
    this.buildBeaconMesh();
    if (scene) scene.add(this.beaconGroup);

    this.renderPill();
  }

  buildBeaconMesh() {
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.32, 9.0, 8),
      new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.28 })
    );
    beam.position.y = 4.5;

    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.65, 0.95, 16),
      new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.14;

    const arrow = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.45, 0),
      new THREE.MeshBasicMaterial({ color: 0xfef08a })
    );
    arrow.position.y = 3.8;

    this.beaconArrow = arrow;
    this.beaconRing = ring;
    this.beaconGroup.add(beam, ring, arrow);
  }

  getActiveStepIndex() {
    const completed = this.store.getState().world.tourCompletedSteps || [];
    const idx = TOUR_STEPS.findIndex((s) => !completed.includes(s.id));
    return idx === -1 ? TOUR_STEPS.length - 1 : idx;
  }

  getActiveWaypoint() {
    if (this.customWaypoint) return this.customWaypoint;
    const completed = this.store.getState().world.tourCompletedSteps || [];
    if (completed.length >= TOUR_STEPS.length) return null;
    const step = TOUR_STEPS[this.getActiveStepIndex()];
    const trigger = INTERACTIVE_TRIGGERS.find((t) => t.id === step.triggerId);
    if (!trigger) return null;
    return { x: trigger.x, z: trigger.z, title: step.title, step };
  }

  setCustomWaypoint(wp) {
    this.customWaypoint = wp;
    this.renderPill();
  }

  clearCustomWaypoint() {
    this.customWaypoint = null;
    this.renderPill();
  }

  markTriggerVisited(triggerId) {
    const matchingStep = TOUR_STEPS.find((s) => s.triggerId === triggerId);
    if (matchingStep) {
      const completed = this.store.getState().world.tourCompletedSteps || [];
      if (!completed.includes(matchingStep.id)) {
        this.store.completeTourStep(matchingStep.id);
        soundService.playCollect();
        const trig = INTERACTIVE_TRIGGERS.find((t) => t.id === triggerId);
        if (trig && this.onEmitBurst) this.onEmitBurst(trig.x, 1.5, trig.z);
        this.renderPill();
      }
    }
    if (this.customWaypoint && Math.hypot(this.customWaypoint.x, this.customWaypoint.z) >= 0) {
      const wpTrigger = INTERACTIVE_TRIGGERS.find((t) => t.id === triggerId);
      if (wpTrigger && Math.hypot(wpTrigger.x - this.customWaypoint.x, wpTrigger.z - this.customWaypoint.z) < 3.5) {
        this.customWaypoint = null;
        this.renderPill();
      }
    }
  }

  renderPill() {
    if (!this.pillEl) return;
    const completed = this.store.getState().world.tourCompletedSteps || [];
    const total = TOUR_STEPS.length;
    const allDone = completed.length >= total && !this.customWaypoint;

    if (this.customWaypoint) {
      this.pillEl.innerHTML = `
        <div class="tour-head">
          <span class="pixel-badge small">WAYPOINT</span>
          <strong>${this.customWaypoint.title}</strong>
        </div>
        <div class="tour-dist" id="tour-dist-tag">${this.lastDistText || 'FOLLOW YELLOW BEAM'}</div>
        <div class="tour-actions">
          <button class="pixel-btn accent small" id="tour-taxi-btn">🚖 TAXI</button>
          <button class="pixel-btn small" id="tour-go-btn">⚡ GO</button>
          <button class="pixel-btn small" id="tour-clear-btn">✕</button>
        </div>
      `;
      this.pillEl.querySelector('#tour-taxi-btn').addEventListener('click', () => {
        if (this.onCallTaxi) this.onCallTaxi(this.customWaypoint);
      });
      this.pillEl.querySelector('#tour-go-btn').addEventListener('click', () => {
        if (this.onTeleportPoint) this.onTeleportPoint(this.customWaypoint.x, this.customWaypoint.z);
      });
      this.pillEl.querySelector('#tour-clear-btn').addEventListener('click', () => this.clearCustomWaypoint());
      return;
    }

    if (allDone) {
      this.pillEl.innerHTML = `
        <div class="tour-head">
          <span class="pixel-badge small">★ ${total}/${total}</span>
          <strong>ALL PORTFOLIO STEPS COMPLETE!</strong>
        </div>
        <p class="tour-desc">You visited every tour station! Keep exploring by Cycle, Motorbike, Drone or Taxi.</p>
        <div class="tour-actions">
          <button class="pixel-btn small" id="tour-reset-btn">↻ RESTART TOUR</button>
        </div>
      `;
      this.pillEl.querySelector('#tour-reset-btn').addEventListener('click', () => {
        this.store.resetTourSteps();
        this.renderPill();
      });
      return;
    }

    const idx = this.getActiveStepIndex();
    const step = TOUR_STEPS[idx];
    const trigger = INTERACTIVE_TRIGGERS.find((t) => t.id === step.triggerId);

    this.pillEl.innerHTML = `
      <div class="tour-head">
        <span class="pixel-badge small">STEP ${idx + 1}/${total}</span>
        <strong>${step.title}</strong>
        <button class="pixel-btn small tour-toggle-btn" id="tour-collapse-btn" title="Minimize / Expand Tour">${this.collapsed ? '▾' : '▴'}</button>
      </div>
      ${
        this.collapsed
          ? ''
          : `<div class="tour-dist" id="tour-dist-tag">${this.lastDistText || 'FOLLOW YELLOW SKY BEAM'}</div>
             <p class="tour-desc">${step.desc}</p>
             <div class="tour-actions">
               <button class="pixel-btn accent small" id="tour-taxi-btn">🚖 TAXI</button>
               <button class="pixel-btn small" id="tour-go-btn">⚡ JUMP HERE</button>
               <button class="pixel-btn small" id="tour-skip-btn">✓ DONE</button>
             </div>`
      }
    `;

    this.pillEl.querySelector('#tour-collapse-btn')?.addEventListener('click', () => {
      this.collapsed = !this.collapsed;
      soundService.playCollect();
      this.renderPill();
    });

    this.pillEl.querySelector('#tour-taxi-btn')?.addEventListener('click', () => {
      if (trigger && this.onCallTaxi) {
        this.onCallTaxi({ x: trigger.x, z: trigger.z, title: step.title });
      }
    });

    this.pillEl.querySelector('#tour-go-btn')?.addEventListener('click', () => {
      if (trigger && this.onTeleportPoint) {
        soundService.playRoomEnter();
        this.onTeleportPoint(trigger.x, trigger.z);
      }
    });

    this.pillEl.querySelector('#tour-skip-btn')?.addEventListener('click', () => {
      this.store.completeTourStep(step.id);
      soundService.playCollect();
      this.renderPill();
    });
  }

  update(elapsed, playerPos) {
    const wp = this.getActiveWaypoint();
    if (!wp) {
      this.beaconGroup.visible = false;
      return null;
    }

    this.beaconGroup.visible = true;
    this.beaconGroup.position.set(wp.x, 0, wp.z);
    if (this.beaconArrow) {
      this.beaconArrow.position.y = 3.9 + Math.sin(elapsed * 4) * 0.35;
      this.beaconArrow.rotation.y = elapsed * 2.5;
    }
    if (this.beaconRing) {
      const s = 0.85 + Math.sin(elapsed * 4) * 0.25;
      this.beaconRing.scale.setScalar(s);
    }

    if (playerPos) {
      const dx = wp.x - playerPos.x;
      const dz = wp.z - playerPos.z;
      const d = Math.round(Math.hypot(dx, dz));
      const ns = dz < -3 ? 'N' : dz > 3 ? 'S' : '';
      const ew = dx > 3 ? 'E' : dx < -3 ? 'W' : '';
      const dir = `${ns}${ew}` || 'HERE';
      const nextDist = d < 3 ? '📍 RIGHT IN FRONT OF YOU · PRESS [E]' : `📍 ${d}m ${dir} · WALK OR TAKE TAXI`;
      if (nextDist !== this.lastDistText) {
        this.lastDistText = nextDist;
        const tag = this.pillEl?.querySelector('#tour-dist-tag');
        if (tag) tag.textContent = nextDist;
      }
    }

    // Auto-clear custom waypoint when player walks right up to it
    if (this.customWaypoint && playerPos && Math.hypot(playerPos.x - wp.x, playerPos.z - wp.z) < 2.2) {
      this.clearCustomWaypoint();
    }

    return wp;
  }
}

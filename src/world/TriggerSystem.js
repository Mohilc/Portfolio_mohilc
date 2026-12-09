import * as THREE from 'three';
import {
  BUS_STOPS,
  CITY_BUS_TRIGGER,
  detectRoomAt,
  FURNITURE_COLLIDERS,
  INTERACTIVE_TRIGGERS,
  WALL_SEGMENTS,
  WORLD_BOUNDS,
} from './HouseData.js';
import { ObjectPool } from '../engine/ObjectPool.js';

/**
 * Resolves 2D circle-vs-AABB sliding collision in the XZ plane.
 */
export function resolvePlayerCollisions(nextX, nextZ, radius = 0.42, colliders = null) {
  let x = Math.max(WORLD_BOUNDS.minX + radius, Math.min(WORLD_BOUNDS.maxX - radius, nextX));
  let z = Math.max(WORLD_BOUNDS.minZ + radius, Math.min(WORLD_BOUNDS.maxZ - radius, nextZ));

  const boxes = colliders || [...WALL_SEGMENTS, ...FURNITURE_COLLIDERS];

  for (let pass = 0; pass < 2; pass += 1) {
    for (const box of boxes) {
      const halfW = box.w / 2;
      const halfD = box.d / 2;
      const minX = box.x - halfW;
      const maxX = box.x + halfW;
      const minZ = box.z - halfD;
      const maxZ = box.z + halfD;

      const closestX = Math.max(minX, Math.min(x, maxX));
      const closestZ = Math.max(minZ, Math.min(z, maxZ));

      const dx = x - closestX;
      const dz = z - closestZ;
      const distSq = dx * dx + dz * dz;

      if (distSq < radius * radius) {
        if (distSq > 1e-6) {
          const dist = Math.sqrt(distSq);
          const overlap = radius - dist;
          x += (dx / dist) * overlap;
          z += (dz / dist) * overlap;
        } else {
          // Center inside AABB: push out along shallowest axis
          const penLeft = Math.abs(x - minX);
          const penRight = Math.abs(maxX - x);
          const penTop = Math.abs(z - minZ);
          const penBottom = Math.abs(maxZ - z);
          const minPen = Math.min(penLeft, penRight, penTop, penBottom);
          if (minPen === penLeft) x = minX - radius;
          else if (minPen === penRight) x = maxX + radius;
          else if (minPen === penTop) z = minZ - radius;
          else z = maxZ + radius;
        }
      }
    }
  }

  return { x, z };
}

const COLLIDER_TO_TRIGGER = {
  'col-bookshelf': { triggerId: 'bookshelf', maxY: 4.5 },
  'col-desk': { triggerId: 'workstation', maxY: 4.2 },
  'col-workbench': { triggerId: 'workbench', maxY: 4.2 },
  'col-server': { triggerId: 'ai-terminal', maxY: 4.4 },
  'col-drone-pad': { triggerId: 'drone-controller', minY: 0.05, maxY: 3.6 },
  'col-sofa': { triggerId: 'sofa', maxY: 3.6 },
  'col-coffee-table': { triggerId: 'sofa', maxY: 3.2 },
  'col-hearth': { triggerId: 'sofa', maxY: 4.2 },
  'col-tv-stand': { triggerId: 'retro-tv', maxY: 4.0 },
  'col-mirror': { triggerId: 'vanity-mirror', maxY: 4.0 },
  'col-arcade': { triggerId: 'arcade-cabinet', maxY: 4.2 },
  'col-trophies': { triggerId: 'trophy-shelf', maxY: 4.2 },
  'col-sundial': { triggerId: 'sundial', minY: 0.05, maxY: 3.6 },
  'col-mailbox': { triggerId: 'mailbox', minY: 0.05, maxY: 3.6 },
  'col-calling-station': { triggerId: 'calling-station', maxY: 5.0 },
  'col-github-spot': { triggerId: 'github-spot', maxY: 5.5 },
  'col-linkedin-spot': { triggerId: 'linkedin-spot', maxY: 5.5 },
  'col-world-kiosk': { triggerId: 'world-kiosk', maxY: 4.5 },
  'col-house-price-villa': { triggerId: 'house-price-villa', maxY: 13.0, pad: 1.0 },
  'col-agrivision-shed': { triggerId: 'agrivision-farm', maxY: 11.0, pad: 1.0 },
  'col-byte-cafe': { triggerId: 'cafe-counter', maxY: 11.5, pad: 1.0 },
  'col-drone-tower': { triggerId: 'rover-arena', maxY: 14.5, pad: 1.0 },
  'col-city-fountain': { triggerId: 'city-fountain', maxY: 8.5, pad: 1.0 },
  'col-nasa-dome': { triggerId: 'nasa-observatory', maxY: 16.5, pad: 1.6 },
  'col-hackathon-hall': { triggerId: 'hackathon-hall', maxY: 15.0, pad: 1.0 },
  'col-github-tower': { triggerId: 'innovation-tower', maxY: 19.0, pad: 1.2 },
  'col-east-office': { triggerId: 'resume-center', maxY: 13.0, pad: 1.2 },
  'col-munnar-gazebo': { triggerId: 'munnar-overlook', maxY: 8.5, pad: 1.0 },
  'col-visionsafe-gantry-n': { triggerId: 'visionsafe-gantry', maxY: 8.0, pad: 0.8 },
  'col-visionsafe-gantry-s': { triggerId: 'visionsafe-gantry', maxY: 8.0, pad: 0.8 },
  'col-iyal-foundry': { triggerId: 'iyal-foundry', maxY: 12.0, pad: 1.0 },
  'col-codehut-campus': { triggerId: 'codehut-campus', maxY: 13.0, pad: 1.0 },
  'col-agentic-cloud': { triggerId: 'agentic-cloud', maxY: 13.0, pad: 1.0 },
  'col-eco-lighthouse': { triggerId: 'eco-harbor', maxY: 16.0, pad: 2.2 },
  'col-north-lookout': { triggerId: 'north-ridge-lookout', maxY: 10.0, pad: 1.0 },
  ...Object.fromEntries(
    BUS_STOPS.map((s) => [`col-${s.id}`, { triggerId: s.triggerId, minY: 0.05, maxY: 4.5, pad: 0.65 }])
  ),
};

const EXTRA_PICK_VOLUMES = [
  { triggerId: 'agrivision-farm', x: -34.0, z: -8.5, w: 13.5, d: 10.0, minY: 0.15, maxY: 10.0 },
  { triggerId: 'nasa-observatory', x: -23.0, z: 44.5, w: 5.8, d: 6.0, minY: 0.15, maxY: 10.5 },
  { triggerId: 'rover-arena', x: 49.0, z: 8.5, w: 12.5, d: 11.0, minY: 0.15, maxY: 8.0 },
  { triggerId: 'visionsafe-gantry', x: -16.0, z: 24.25, w: 4.8, d: 13.5, minY: 0.25, maxY: 7.5 },
  { triggerId: 'parked-cycle', x: -14.2, z: 15.8, w: 2.6, d: 2.6, minY: 0.05, maxY: 3.2 },
  { triggerId: 'parked-moto', x: 20.6, z: 15.8, w: 3.0, d: 3.0, minY: 0.05, maxY: 3.2 },
  { triggerId: 'taxi-stand', x: 6.5, z: 19.3, w: 4.0, d: 3.4, minY: 0.05, maxY: 4.2 },
];

const BASE_PICK_VOLUMES = (() => {
  const vols = [];
  for (const box of FURNITURE_COLLIDERS) {
    const spec = COLLIDER_TO_TRIGGER[box.id];
    if (!spec) continue;
    const pad = spec.pad ?? 0.45;
    vols.push({
      triggerId: spec.triggerId,
      x: box.x,
      z: box.z,
      w: box.w + pad * 2,
      d: box.d + pad * 2,
      minY: spec.minY ?? 0.18,
      maxY: spec.maxY ?? 6.0,
    });
  }
  for (const extra of EXTRA_PICK_VOLUMES) {
    vols.push(extra);
  }
  return vols;
})();

function resolveTriggerById(id, triggers = INTERACTIVE_TRIGGERS) {
  if (!id) return null;
  if (id === 'city-bus-express') return CITY_BUS_TRIGGER;
  return triggers.find((t) => t.id === id) || null;
}

/**
 * Resolves the interactive trigger corresponding to a 3D hit point on a building,
 * station, prop, or vehicle.
 */
export function findTriggerAtWorldPoint(point, triggers = INTERACTIVE_TRIGGERS, vehicles = null) {
  if (!point) return null;
  const volumes = [...BASE_PICK_VOLUMES];
  if (vehicles?.cycle) {
    volumes.push({ triggerId: 'parked-cycle', x: vehicles.cycle.x, z: vehicles.cycle.z, w: 2.6, d: 2.6, minY: 0, maxY: 3.2 });
  }
  if (vehicles?.motorbike) {
    volumes.push({ triggerId: 'parked-moto', x: vehicles.motorbike.x, z: vehicles.motorbike.z, w: 3.0, d: 3.0, minY: 0, maxY: 3.2 });
  }
  if (vehicles?.taxi) {
    volumes.push({ triggerId: 'taxi-stand', x: vehicles.taxi.x, z: vehicles.taxi.z, w: 4.2, d: 4.2, minY: 0, maxY: 3.6 });
  }
  if (vehicles?.bus) {
    volumes.push({ triggerId: 'city-bus-express', x: vehicles.bus.x, z: vehicles.bus.z, w: 5.8, d: 5.8, minY: 0, maxY: 4.5 });
  }

  let bestId = null;
  let bestScore = Infinity;
  for (const v of volumes) {
    const hw = v.w / 2;
    const hd = v.d / 2;
    if (
      point.x >= v.x - hw &&
      point.x <= v.x + hw &&
      point.z >= v.z - hd &&
      point.z <= v.z + hd &&
      point.y >= v.minY &&
      point.y <= v.maxY
    ) {
      const distSq = (point.x - v.x) ** 2 + (point.z - v.z) ** 2;
      if (distSq < bestScore) {
        bestScore = distSq;
        bestId = v.triggerId;
      }
    }
  }
  return resolveTriggerById(bestId, triggers);
}

/**
 * Finds the nearest interactive trigger within activation radius.
 */
export function findNearestTrigger(x, z, triggers = INTERACTIVE_TRIGGERS) {
  let best = null;
  let bestDistSq = Infinity;
  for (const trigger of triggers) {
    const dx = x - trigger.x;
    const dz = z - trigger.z;
    const distSq = dx * dx + dz * dz;
    if (distSq <= trigger.radius * trigger.radius && distSq < bestDistSq) {
      bestDistSq = distSq;
      best = trigger;
    }
  }
  return best;
}

/**
 * Manages room entry detection, proximity triggers, and pooled floating 3D voxel beacons.
 */
export class TriggerSystem {
  constructor(scene) {
    this.scene = scene;
    this.markerGroup = new THREE.Group();
    this.markerGroup.name = 'TriggerMarkers';
    if (scene) this.scene.add(this.markerGroup);

    this.sharedGeo = new THREE.OctahedronGeometry(0.24, 0);
    this.defaultMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    this.activeMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
    this._raycaster = new THREE.Raycaster();
    this._groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    this._planeHit = new THREE.Vector3();
    this._beaconVec = new THREE.Vector3();
    this._rayDelta = new THREE.Vector3();

    this.markerPool = new ObjectPool(
      () => {
        const mesh = new THREE.Mesh(this.sharedGeo, this.defaultMat);
        mesh.visible = false;
        this.markerGroup.add(mesh);
        return { mesh, trigger: null, phase: Math.random() * Math.PI * 2 };
      },
      (item) => {
        item.mesh.visible = false;
        item.trigger = null;
      },
      INTERACTIVE_TRIGGERS.length,
      INTERACTIVE_TRIGGERS.length + 8
    );

    this.activeMarkers = [];
    this.labelSprites = [];
    this.pickableMarkers = [];
    for (const trigger of INTERACTIVE_TRIGGERS) {
      const marker = this.markerPool.acquire();
      if (marker) {
        marker.trigger = trigger;
        marker.mesh.userData.trigger = trigger;
        marker.mesh.position.set(...trigger.markerPos);
        marker.mesh.visible = true;
        this.activeMarkers.push(marker);
        this.pickableMarkers.push(marker.mesh);

        if (typeof document !== 'undefined' && this.scene) {
          const sprite = this.createTriggerLabel(trigger.title);
          sprite.userData.trigger = trigger;
          sprite.position.set(trigger.markerPos[0], trigger.markerPos[1] + 0.72, trigger.markerPos[2]);
          this.markerGroup.add(sprite);
          this.labelSprites.push({ sprite, trigger, baseY: trigger.markerPos[1] + 0.72 });
          this.pickableMarkers.push(sprite);
        }
      }
    }
  }

  createTriggerLabel(text, active = false) {
    const cvs = document.createElement('canvas');
    cvs.width = 560;
    cvs.height = active ? 116 : 92;
    const ctx = cvs.getContext('2d');
    ctx.fillStyle = active ? 'rgba(9, 13, 22, 0.96)' : 'rgba(15, 23, 42, 0.92)';
    ctx.fillRect(3, 3, 554, cvs.height - 6);
    ctx.strokeStyle = active ? '#facc15' : '#38bdf8';
    ctx.lineWidth = active ? 6 : 4;
    ctx.strokeRect(3, 3, 554, cvs.height - 6);

    ctx.fillStyle = active ? '#ffffff' : '#facc15';
    ctx.font = 'bold 30px "JetBrains Mono", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text.slice(0, 28), 280, active ? 42 : 46);

    if (active) {
      ctx.fillStyle = '#4ade80';
      ctx.font = 'bold 22px "JetBrains Mono", system-ui, sans-serif';
      ctx.fillText('TAP TO OPEN · [E]', 280, 86);
    }

    const tex = new THREE.CanvasTexture(cvs);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.magFilter = THREE.LinearFilter;
    tex.minFilter = THREE.LinearFilter;

    const spriteMat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
    const sprite = new THREE.Sprite(spriteMat);
    sprite.scale.set(3.2, active ? 0.72 : 0.56, 1);
    sprite.renderOrder = 999;
    return sprite;
  }

  update(playerPos, elapsed) {
    const room = detectRoomAt(playerPos.x, playerPos.z);
    const nearby = findNearestTrigger(playerPos.x, playerPos.z);

    for (const item of this.activeMarkers) {
      const isActive = nearby && nearby.id === item.trigger.id;
      const baseY = item.trigger.markerPos[1];
      item.mesh.position.y = baseY + Math.sin(elapsed * 3.2 + item.phase) * 0.14;
      item.mesh.rotation.y = elapsed * (isActive ? 3.5 : 1.5);
      item.mesh.scale.setScalar(isActive ? 1.45 : 0.95);
      item.mesh.material = isActive ? this.activeMat : this.defaultMat;
    }

    for (const lbl of this.labelSprites) {
      const isActive = nearby && nearby.id === lbl.trigger.id;
      const dist = Math.hypot(playerPos.x - lbl.trigger.x, playerPos.z - lbl.trigger.z);
      if (lbl.wasActive !== isActive) {
        lbl.wasActive = isActive;
        const fresh = this.createTriggerLabel(lbl.trigger.title, isActive);
        lbl.sprite.material.map.dispose();
        lbl.sprite.material.map = fresh.material.map;
        lbl.sprite.material.needsUpdate = true;
        fresh.material.dispose();
      }
      lbl.sprite.position.y = lbl.baseY + (isActive ? 0.32 : 0) + Math.sin(elapsed * 3.2) * 0.08;
      const s = isActive ? 1.12 : nearby ? 0.74 : dist < 18 ? 0.9 : 0.78;
      lbl.sprite.scale.set(3.2 * s, (isActive ? 0.74 : 0.56) * s, 1);
      // Spotlight active target clearly & fade background labels so mobile viewports stay clutter-free
      const distAlpha = nearby ? 0.22 : dist < 20 ? 0.9 : dist < 36 ? 0.45 : 0.15;
      lbl.sprite.material.opacity = isActive ? 1.0 : distAlpha;
    }

    return { room, nearby };
  }

  /**
   * Raycasts from normalized device coordinates [-1..1] to detect either:
   * - a direct tap/click on an interactive 3D object, building, vehicle, or floating marker/label
   * - or a walkable ground coordinate on the floor/yard/road plane.
   */
  pickFromScreen(ndcX, ndcY, camera, { worldRoots = [], vehicles = null } = {}) {
    if (!camera) return { trigger: null, groundPoint: null };
    camera.updateMatrixWorld(true);
    this.markerGroup.updateMatrixWorld(true);
    for (const root of worldRoots) {
      root?.updateMatrixWorld?.(true);
    }
    this._raycaster.setFromCamera({ x: ndcX, y: ndcY }, camera);

    // 1. Floating 3D beacon crystal or label sprite tap
    if (this.pickableMarkers.length > 0) {
      const spriteHits = this._raycaster.intersectObjects(this.pickableMarkers, false);
      for (const hit of spriteHits) {
        const mat = hit.object?.material;
        const opacity = mat && typeof mat.opacity === 'number' ? mat.opacity : 1;
        if (hit.object?.userData?.trigger && opacity > 0.14) {
          return { trigger: hit.object.userData.trigger, groundPoint: null };
        }
      }
    }

    // 2. Actual 3D meshes (buildings, furniture, kiosks, vehicles, vs ground/floors)
    let groundPoint = null;
    let groundDist = Infinity;
    if (worldRoots.length > 0) {
      const hits = this._raycaster.intersectObjects(worldRoots, true);
      for (const hit of hits) {
        let cur = hit.object;
        let taggedTriggerId = null;
        let isGround = false;
        while (cur) {
          if (cur.userData?.triggerId && !taggedTriggerId) {
            taggedTriggerId = cur.userData.triggerId;
          }
          if (cur.userData?.isGround) {
            isGround = true;
          }
          cur = cur.parent;
        }
        // Ignore cut-down exterior cutaway walls so taps land on interior rooms or furniture
        if (hit.object?.userData?.isExteriorWall && hit.object.scale.y < 0.35) {
          continue;
        }
        if (taggedTriggerId) {
          const matched = resolveTriggerById(taggedTriggerId);
          if (matched) return { trigger: matched, groundPoint: null };
        }
        if (isGround && hit.point.y <= 0.25) {
          groundPoint = hit.point.clone();
          groundDist = hit.distance;
          break;
        }
        const matched = findTriggerAtWorldPoint(hit.point, INTERACTIVE_TRIGGERS, vehicles);
        if (matched) {
          return { trigger: matched, groundPoint: null };
        }
        if (isGround) {
          groundPoint = hit.point.clone();
          groundDist = hit.distance;
          break;
        }
      }
    }

    // 3. Forgiving near-beacon ray tolerance for thin outdoor fixtures (mailbox, sundial, etc.)
    let bestMarker = null;
    let bestRayDist = Infinity;
    for (const trigger of INTERACTIVE_TRIGGERS) {
      const [mx, my, mz] = trigger.markerPos;
      this._beaconVec.set(mx, my + 0.15, mz);
      const alongRay = this._rayDelta
        .subVectors(this._beaconVec, this._raycaster.ray.origin)
        .dot(this._raycaster.ray.direction);
      if (alongRay < 0 || alongRay > groundDist + 1.5) continue;
      const d = this._raycaster.ray.distanceToPoint(this._beaconVec);
      if (d <= 0.95 && d < bestRayDist) {
        bestRayDist = d;
        bestMarker = trigger;
      }
    }
    if (bestMarker) {
      return { trigger: bestMarker, groundPoint: null };
    }

    // 4. Ground plane fallback for angled or edge-of-map walk taps
    if (!groundPoint && this._raycaster.ray.intersectPlane(this._groundPlane, this._planeHit)) {
      groundPoint = this._planeHit.clone();
    }
    if (groundPoint) {
      groundPoint.x = Math.max(WORLD_BOUNDS.minX + 0.8, Math.min(WORLD_BOUNDS.maxX - 0.8, groundPoint.x));
      groundPoint.z = Math.max(WORLD_BOUNDS.minZ + 0.8, Math.min(WORLD_BOUNDS.maxZ - 0.8, groundPoint.z));
    }

    return { trigger: null, groundPoint };
  }

  getStats() {
    return this.markerPool.getStats();
  }

  dispose() {
    this.markerPool.releaseAll();
    this.sharedGeo.dispose();
    this.defaultMat.dispose();
    this.activeMat.dispose();
  }
}

import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { detectRoomAt, INTERACTIVE_TRIGGERS, ROOMS } from '../src/world/HouseData.js';
import { findNearestTrigger, findTriggerAtWorldPoint, resolvePlayerCollisions, TriggerSystem } from '../src/world/TriggerSystem.js';
import { HouseBuilder } from '../src/world/HouseBuilder.js';
import { CityBuilder } from '../src/world/CityBuilder.js';
import { OrthoCameraRig } from '../src/engine/OrthoCameraRig.js';

describe('Room detection, collision clamping, and proximity triggers', () => {
  it('identifies all house rooms, patio, neighborhood, and city zones accurately', () => {
    expect(detectRoomAt(0, 14.5).id).toBe('patio');
    expect(detectRoomAt(-6, 5).id).toBe('living');
    expect(detectRoomAt(-6, -5).id).toBe('study');
    expect(detectRoomAt(6, -5).id).toBe('lab');
    expect(detectRoomAt(6, 5).id).toBe('arcade');
    expect(detectRoomAt(0, 24).id).toBe('avenue');
    expect(detectRoomAt(0, 34).id).toBe('city-plaza');
    expect(detectRoomAt(31, 15).id).toBe('byte-cafe');
    expect(detectRoomAt(-34, 14).id).toBe('city-park');
    expect(detectRoomAt(32, 35.5).id).toBe('downtown-skyline');
  });

  it('keeps every room spawn point inside its room bounds and collision-free', () => {
    for (const room of ROOMS) {
      expect(detectRoomAt(room.spawn.x, room.spawn.z).id).toBe(room.id);
      const resolved = resolvePlayerCollisions(room.spawn.x, room.spawn.z);
      expect(resolved.x).toBeCloseTo(room.spawn.x, 4);
      expect(resolved.z).toBeCloseTo(room.spawn.z, 4);
    }
  });

  it('keeps every interactive trigger reachable and unobstructed', () => {
    for (const trigger of INTERACTIVE_TRIGGERS) {
      const resolved = resolvePlayerCollisions(trigger.x, trigger.z);
      expect(resolved.x).toBeCloseTo(trigger.x, 4);
      expect(resolved.z).toBeCloseTo(trigger.z, 4);
      expect(findNearestTrigger(trigger.x, trigger.z)?.id).toBe(trigger.id);
    }
  });

  it('allows walking cleanly through all doorways and blocks solid walls', () => {
    const doorwayPoints = [
      [0, 10.0], // Patio <-> Foyer (South entrance)
      [0, 8.2], // Foyer clear behind entrance
      [0, 18.0], // Homestead front gate -> City Avenue
      [0, 24.0], // Avenue crosswalk -> City Plaza
      [-18.0, 5.0], // Homestead West garden gate -> Sports Park
      [18.0, 5.0], // Homestead East garden gate -> Byte Cafe
      [-6.1, 0.0], // Living <-> Study
      [0.0, -4.5], // Study <-> AI Lab
      [6.1, 0.0], // AI Lab <-> Arcade
      [0.0, 4.0], // Living <-> Arcade
    ];

    for (const [dx, dz] of doorwayPoints) {
      const res = resolvePlayerCollisions(dx, dz);
      expect(res.x).toBeCloseTo(dx, 3);
      expect(res.z).toBeCloseTo(dz, 3);
    }

    // Walking into solid North back wall at Z=-10 (open wall at X=-2.0) must push back inside room
    const pushed = resolvePlayerCollisions(-2.0, -9.5);
    expect(pushed.z).toBeGreaterThan(-9.35);
  });

  it('activates proximity triggers when approaching objects like bookshelf or sofa', () => {
    const bookshelf = INTERACTIVE_TRIGGERS.find((t) => t.id === 'bookshelf');
    const sofa = INTERACTIVE_TRIGGERS.find((t) => t.id === 'sofa');

    expect(findNearestTrigger(bookshelf.x, bookshelf.z)?.id).toBe('bookshelf');
    expect(findNearestTrigger(sofa.x, sofa.z)?.id).toBe('sofa');
    expect(findNearestTrigger(0, 16.5)).toBeNull();
  });

  it('connects every city project building to a dedicated trigger and keeps VisionSafe Avenue clear under gantry', () => {
    const expectedIds = [
      'house-price-villa',
      'agrivision-farm',
      'munnar-overlook',
      'cafe-counter',
      'rover-arena',
      'nasa-observatory',
      'hackathon-hall',
      'innovation-tower',
      'resume-center',
      'visionsafe-gantry',
    ];
    for (const id of expectedIds) {
      const t = INTERACTIVE_TRIGGERS.find((item) => item.id === id);
      expect(t).toBeTruthy();
      expect(findNearestTrigger(t.x, t.z)?.id).toBe(id);
    }

    // Traffic lanes at z=22 and z=26 must pass unobstructed underneath the VisionSafe AI Gantry at x=-16
    for (const zLane of [22.0, 26.0]) {
      const pass = resolvePlayerCollisions(-16.0, zLane);
      expect(pass.x).toBeCloseTo(-16.0, 4);
      expect(pass.z).toBeCloseTo(zLane, 4);
    }
  });

  it('identifies clicked 3D stations, buildings, and vehicles via world point and ray pick', () => {
    expect(findTriggerAtWorldPoint({ x: -6.0, y: 1.8, z: -9.0 })?.id).toBe('bookshelf');
    expect(findTriggerAtWorldPoint({ x: 13.2, y: 2.0, z: 15.2 })?.id).toBe('calling-station');
    expect(findTriggerAtWorldPoint({ x: -32.0, y: 5.5, z: 45.0 })?.id).toBe('nasa-observatory');
    expect(findTriggerAtWorldPoint({ x: 32.0, y: 8.0, z: 45.0 })?.id).toBe('innovation-tower');
    expect(findTriggerAtWorldPoint({ x: 52.0, y: 4.0, z: 46.0 })?.id).toBe('resume-center');
    // Flat open floor should not accidentally resolve as an object trigger
    expect(findTriggerAtWorldPoint({ x: -6.0, y: 0.11, z: -5.5 })).toBeNull();

    // Verify full 3D ray picking distinguishes ground floor taps vs interactive 3D buildings
    const scene = new THREE.Scene();
    const mockAtlas = { sharedMaterial: new THREE.MeshStandardMaterial({ color: 0xffffff }) };
    const house = new HouseBuilder(scene, mockAtlas);
    const city = new CityBuilder(scene, mockAtlas);
    const triggerSys = new TriggerSystem(scene);
    const fakeDom = {
      addEventListener() {},
      removeEventListener() {},
      ownerDocument: { addEventListener() {}, removeEventListener() {} },
    };
    const rig = new OrthoCameraRig(fakeDom, 0.56);
    rig.target.set(-32.0, 4.0, 45.0);
    rig.syncCameraTransform();

    // Tapping center of screen aimed directly at NASA Observatory dome picks nasa-observatory
    const hitNasa = triggerSys.pickFromScreen(0, 0, rig.camera, {
      worldRoots: [house.root, city.root],
    });
    expect(hitNasa.trigger?.id).toBe('nasa-observatory');

    // Open lawn tap returns groundPoint without opening any trigger
    rig.target.set(0, 0.0, 15.5);
    rig.syncCameraTransform();
    const hitGround = triggerSys.pickFromScreen(0, 0, rig.camera, {
      worldRoots: [house.root, city.root],
    });
    expect(hitGround.trigger).toBeNull();
    expect(hitGround.groundPoint).toBeTruthy();

    // Expanded districts (IYAL_model Rust Foundry, CodeHut, Agentic Cloud, Eco Harbor) & Bus Stops resolve cleanly
    expect(detectRoomAt(-78, 2).id).toBe('iyal-foundry');
    expect(detectRoomAt(-78, 44).id).toBe('codehut-campus');
    expect(detectRoomAt(78, 2).id).toBe('agentic-cloud');
    expect(detectRoomAt(0, 76).id).toBe('eco-harbor');
    expect(findTriggerAtWorldPoint({ x: -78.0, y: 3.0, z: 2.0 })?.id).toBe('iyal-foundry');
    expect(findTriggerAtWorldPoint({ x: -78.0, y: 3.0, z: 44.0 })?.id).toBe('codehut-campus');
    expect(findTriggerAtWorldPoint({ x: 78.0, y: 3.0, z: 2.0 })?.id).toBe('agentic-cloud');
    expect(findTriggerAtWorldPoint({ x: 0.0, y: 4.0, z: 78.0 })?.id).toBe('eco-harbor');
    expect(findTriggerAtWorldPoint({ x: -7.5, y: 1.8, z: 18.9 })?.id).toBe('bus-stop-homestead');
  });
});

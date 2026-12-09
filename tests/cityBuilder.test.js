import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { BUS_STOPS } from '../src/world/HouseData.js';
import { CityBuilder } from '../src/world/CityBuilder.js';
import { HouseBuilder } from '../src/world/HouseBuilder.js';
import { WorldEntities } from '../src/world/WorldEntities.js';
import { AvatarBuilder } from '../src/world/AvatarBuilder.js';
import { createPortfolioStore } from '../src/state/store.js';

describe('3D Project Buildings, House & World Expressions', () => {
  it('constructs all unique 3D project buildings and ticks their animations without error', () => {
    const scene = new THREE.Scene();
    const mockAtlas = { sharedMaterial: new THREE.MeshStandardMaterial({ color: 0xffffff }) };

    const city = new CityBuilder(scene, mockAtlas);
    const house = new HouseBuilder(scene, mockAtlas);
    const entities = new WorldEntities(scene);
    const avatar = new AvatarBuilder(scene);
    const store = createPortfolioStore();
    avatar.rebuild(store.getState().avatar);

    expect(city.agriTurbine).toBeTruthy();
    expect(city.agriSolarPanel).toBeTruthy();
    expect(city.housePriceGem).toBeTruthy();
    expect(city.cafeEmblem).toBeTruthy();
    expect(city.cafeLanterns.length).toBe(3);
    expect(city.atcRadar).toBeTruthy();
    expect(city.crackScanBeam).toBeTruthy();
    expect(city.hackathonTrophy).toBeTruthy();
    expect(city.hackathonBeams.length).toBe(2);
    expect(city.towerGyroOuter).toBeTruthy();
    expect(city.towerGyroInner).toBeTruthy();
    expect(city.resumeScrollEmblem).toBeTruthy();
    expect(city.munnarWindmill).toBeTruthy();
    expect(city.visionScanCones.length).toBe(2);
    expect(city.iyalCore).toBeTruthy();
    expect(city.iyalRing).toBeTruthy();
    expect(city.codeHutHelix).toBeTruthy();
    expect(city.agenticCore).toBeTruthy();
    expect(city.lighthousePivot).toBeTruthy();
    expect(city.northTurbine).toBeTruthy();
    expect(city.harborBoats.length).toBe(2);
    expect(house.labExhaustFan).toBeTruthy();
    expect(entities.butterflies.length).toBe(5);
    expect(entities.npcs.length).toBeGreaterThanOrEqual(10);

    // Every BUS_STOP must have a dedicated tagged 3D shelter group inside city.root
    const shelterIds = new Set();
    city.root.traverse((obj) => {
      if (obj.userData?.triggerId?.startsWith('bus-stop-')) {
        shelterIds.add(obj.userData.triggerId);
      }
    });
    for (const stop of BUS_STOPS) {
      expect(shelterIds.has(stop.triggerId)).toBe(true);
    }

    // Female & Male avatar builds & animations across styles cleanly
    for (const variant of [
      { gender: 'male', outfitStyle: 'casual', hairStyle: 'spiky', accessory: 'visor' },
      { gender: 'female', outfitStyle: 'skirt', hairStyle: 'long', accessory: 'ribbon' },
      { gender: 'female', outfitStyle: 'tunic', hairStyle: 'ponytail', accessory: 'glasses' },
      { gender: 'female', outfitStyle: 'hoodie', hairStyle: 'pigtails', accessory: 'headphones' },
    ]) {
      store.updateAvatar(variant);
      avatar.rebuild(store.getState().avatar);
      expect(avatar.modelGroup.children.length).toBeGreaterThanOrEqual(7);
      avatar.updateAnimation(0.016, true, 1.2, null, false, null, 0.5);
      expect(Number.isFinite(avatar.modelGroup.rotation.y)).toBe(true);
    }

    // Tick animations and ensure valid finite transforms
    for (let i = 0; i < 10; i += 1) {
      const elapsed = 0.25 * (i + 1);
      city.update(0.016, elapsed);
      house.updateCutaway('isometric', 0.78);
      house.updateAnimations(elapsed, avatar.root.position, 0.016);
      entities.update(elapsed);
      avatar.updateAnimation(0.016, false, 0.4, null, false, null, 1.2);
    }

    expect(Number.isFinite(city.housePriceGem.position.y)).toBe(true);
    expect(Number.isFinite(city.crackScanBeam.position.y)).toBe(true);
    expect(Number.isFinite(city.towerGyroOuter.rotation.x)).toBe(true);
    expect(Number.isFinite(avatar.parts.headGroup.rotation.y)).toBe(true);
  });
});

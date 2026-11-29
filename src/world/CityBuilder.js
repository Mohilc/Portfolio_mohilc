import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { applyAtlasUVs, TILES } from '../engine/TextureAtlas.js';

/**
 * Builds the entire real-world setting themed around Mohilc's GitHub repositories:
 * - VisionSafe AI Avenue with smart traffic lights & animated vehicles
 * - West AgriVision AI Crop Farm, Greenhouse & Sports Park
 * - North Munnar Tea Hills & Scenic Overlook Gazebo
 * - East Hoshiko / Byte Cafe & Animated Rescue Rover Test Arena
 * - South Central City Fountain, NASA Space Observatory Dome & GitHub Innovation Tower
 * - Crisp 3D Canvas Billboards labeling every repo district
 */
export class CityBuilder {
  constructor(scene, atlas) {
    this.scene = scene;
    this.atlas = atlas;
    this.sharedMat = atlas.sharedMaterial;

    this.root = new THREE.Group();
    this.root.name = 'RealWorldCity';
    this.scene.add(this.root);

    this.shadowGeos = [];
    this.groundGeos = [];
    this.cars = [];
    this.fountainJets = [];
    this.cityDrone = null;
    this.agriDrone = null;
    this.rescueRover = null;
    this.nasaDish = null;
    this.orbitPlanet = null;
    this.trafficLights = [];
    this.signalPhase = 0;
    this.githubHolo = null;
    this.linkedinHolo = null;
    this.phoneWaves = [];
    this.phoneHandset = null;

    this.buildWorldTerrainAndRoads();
    this.buildHomesteadFence();
    this.buildWestNeighborhoodAndAgriFarm();
    this.buildEastTechCampusAndCafe();
    this.buildDowntownCityAndNasaDome();
    this.buildNorthMunnarTeaHills();
    this.buildStreetLamps();
    this.flushMergedCityGeometry();

    this.buildAnimatedFountainJets();
    this.buildAnimatedCityDrones();
    this.buildAnimatedRescueRover();
    this.buildAnimatedTrafficAndSignals();
    this.buildSocialAndContactBooths();
    this.buildRepoDistrictBillboards();
    this.buildTransitHubsAndWayfinding();
  }

  pushBox(targetList, w, h, d, faceTiles, x, y, z) {
    const geo = new THREE.BoxGeometry(w, h, d);
    applyAtlasUVs(geo, faceTiles);
    geo.translate(x, y, z);
    targetList.push(geo);
  }

  buildWorldTerrainAndRoads() {
    this.pushBox(this.groundGeos, 144, 0.5, 134, TILES.GRASS, 0, -0.32, 5);

    // Main East-West VisionSafe Avenue (Z = 20..28)
    for (let x = -66; x <= 66; x += 6) {
      this.pushBox(this.groundGeos, 6, 0.24, 2.2, TILES.SIDEWALK_CURB, x, -0.02, 19.0);
      this.pushBox(this.groundGeos, 6, 0.24, 2.2, TILES.SIDEWALK_CURB, x, -0.02, 29.0);
      this.pushBox(this.groundGeos, 6, 0.16, 3.6, TILES.ASPHALT_ROAD, x, -0.04, 22.0);
      this.pushBox(this.groundGeos, 6, 0.16, 1.0, TILES.ROAD_STRIPE, x, -0.035, 24.0);
      this.pushBox(this.groundGeos, 6, 0.16, 3.6, TILES.ASPHALT_ROAD, x, -0.04, 26.0);
    }

    // Zebra Crosswalks
    for (const cx of [-34, 0, 31]) {
      this.pushBox(this.groundGeos, 4.4, 0.17, 7.8, TILES.CROSSWALK, cx, -0.03, 24.0);
    }

    // Front Stone Walk & North Munnar Trail
    this.pushBox(this.groundGeos, 3.6, 0.24, 2.4, TILES.STONE_PATH, 0, -0.01, 18.1);
    this.pushBox(this.groundGeos, 3.2, 0.2, 14.0, TILES.STONE_PATH, 0, -0.04, -18.5);

    // South Boulevard Road (Z = 56..62)
    for (let x = -66; x <= 66; x += 6) {
      this.pushBox(this.groundGeos, 6, 0.16, 6.0, TILES.ASPHALT_ROAD, x, -0.04, 59.0);
    }
  }

  buildHomesteadFence() {
    this.pushBox(this.shadowGeos, 14.5, 0.85, 0.35, TILES.FENCE_WHITE, -10.75, 0.42, 18.0);
    this.pushBox(this.shadowGeos, 14.5, 0.85, 0.35, TILES.FENCE_WHITE, 10.75, 0.42, 18.0);
    this.pushBox(this.shadowGeos, 0.35, 0.85, 16.0, TILES.FENCE_WHITE, -18.0, 0.42, -6.0);
    this.pushBox(this.shadowGeos, 0.35, 0.85, 7.0, TILES.FENCE_WHITE, -18.0, 0.42, 11.5);
    this.pushBox(this.shadowGeos, 0.35, 0.85, 16.0, TILES.FENCE_WHITE, 18.0, 0.42, -6.0);
    this.pushBox(this.shadowGeos, 0.35, 0.85, 10.0, TILES.FENCE_WHITE, 18.0, 0.42, 13.0);
  }

  buildWestNeighborhoodAndAgriFarm() {
    // Mini Sports Turf Pitch (-34, 4)
    this.pushBox(this.groundGeos, 16.0, 0.14, 14.0, TILES.COURT_TURF, -34, 0.0, 4.0);
    this.pushBox(this.shadowGeos, 4.8, 1.8, 0.3, TILES.FENCE_WHITE, -34, 0.9, -3.1);
    this.pushBox(this.shadowGeos, 4.8, 1.8, 0.3, TILES.FENCE_WHITE, -34, 0.9, 11.1);
    this.pushBox(this.groundGeos, 3.6, 0.18, 8.0, TILES.STONE_PATH, -34, -0.02, 15.0);
    this.pushBox(this.shadowGeos, 3.0, 0.55, 0.8, TILES.WOOD_OAK, -34, 0.35, 14.5);

    // AgriVision AI Crop Farm & Greenhouse (-34, -9.5) + Tall Crop Stalks & Solar Sensor
    for (let row = 0; row < 3; row += 1) {
      const rz = -4.6 - row * 2.0;
      this.pushBox(this.shadowGeos, 12.0, 0.32, 1.3, TILES.TEA_CROP, -34, 0.16, rz);
      for (let cx = -39; cx <= -29; cx += 2.5) {
        this.pushBox(this.shadowGeos, 0.4, 0.95, 0.4, TILES.LEAF_OAK, cx, 0.72, rz);
      }
    }
    this.pushBox(this.shadowGeos, 0.2, 2.2, 0.2, TILES.METAL_ACCENT, -27.5, 1.1, -6.5);
    this.pushBox(this.shadowGeos, 0.85, 0.12, 0.65, TILES.BUILDING_GLASS, -27.5, 2.25, -6.5);
    this.pushBox(this.shadowGeos, 6.2, 3.0, 4.2, TILES.BUILDING_GLASS, -34, 1.5, -9.5);
    this.pushBox(this.shadowGeos, 6.8, 0.5, 4.8, TILES.WOOD_OAK, -34, 3.25, -9.5);

    // Cozy Neighbor Cottage (-54, 2)
    this.pushBox(this.shadowGeos, 11.0, 4.2, 10.0, TILES.WALL_CREAM, -54, 2.1, 2.0);
    this.pushBox(this.shadowGeos, 12.2, 0.9, 11.2, TILES.ROOF_SHINGLE, -54, 4.65, 2.0);
    this.pushBox(this.shadowGeos, 9.2, 0.9, 8.2, TILES.ROOF_SHINGLE, -54, 5.55, 2.0);
    this.pushBox(this.shadowGeos, 1.4, 2.6, 0.25, TILES.DOOR_WOOD, -54, 1.3, 7.05);
    this.pushBox(this.shadowGeos, 2.0, 1.5, 0.25, TILES.WINDOW_NIGHT, -57.2, 2.3, 7.05);
    this.pushBox(this.shadowGeos, 2.0, 1.5, 0.25, TILES.WINDOW_NIGHT, -50.8, 2.3, 7.05);
  }

  buildEastTechCampusAndCafe() {
    // Hoshiko & Byte Cafe Building (31, 6)
    this.pushBox(this.groundGeos, 18.0, 0.18, 16.0, TILES.SIDEWALK_CURB, 31, -0.01, 10.0);
    this.pushBox(this.shadowGeos, 12.0, 4.8, 9.0, TILES.WALL_BRICK, 31, 2.4, 6.0);
    this.pushBox(this.shadowGeos, 12.8, 0.6, 9.8, TILES.METAL_DARK, 31, 5.1, 6.0);
    this.pushBox(this.shadowGeos, 10.5, 0.35, 2.4, TILES.AWNING_STRIPE, 31, 3.2, 11.4);
    this.pushBox(this.shadowGeos, 3.2, 1.8, 0.22, TILES.WINDOW_NIGHT, 28, 2.0, 10.55);
    this.pushBox(this.shadowGeos, 3.2, 1.8, 0.22, TILES.WINDOW_NIGHT, 34, 2.0, 10.55);
    this.pushBox(this.shadowGeos, 4.2, 1.1, 0.3, TILES.SIGN_TECH_HUB, 31, 4.3, 10.6);

    for (const tx of [27.5, 34.5]) {
      this.pushBox(this.shadowGeos, 1.4, 0.8, 1.4, TILES.WOOD_OAK, tx, 0.45, 14.0);
      this.pushBox(this.shadowGeos, 0.24, 0.26, 0.24, TILES.SOFA_PILLOW, tx - 0.25, 0.96, 14.0);
      this.pushBox(this.shadowGeos, 0.32, 0.12, 0.32, TILES.WALL_CREAM, tx + 0.25, 0.9, 13.8);
      this.pushBox(this.shadowGeos, 2.2, 0.25, 2.2, TILES.AWNING_STRIPE, tx, 2.4, 14.0);
      this.pushBox(this.shadowGeos, 0.18, 2.0, 0.18, TILES.METAL_ACCENT, tx, 1.4, 14.0);
    }
    // Hoshiko Outdoor Espresso Counter & Pastry Case
    this.pushBox(this.shadowGeos, 3.2, 1.05, 0.9, TILES.WOOD_WALNUT, 31, 0.52, 11.1);
    this.pushBox(this.shadowGeos, 0.9, 0.65, 0.65, TILES.METAL_ACCENT, 30.2, 1.35, 11.1);

    // Rescue Rover Test Arena & CrackWise Concrete Bridge Arch (East Campus)
    this.pushBox(this.groundGeos, 14.0, 0.2, 14.0, TILES.LAB_TILE, 52, 0.0, 8.5);
    this.pushBox(this.shadowGeos, 0.9, 2.6, 1.0, TILES.SUNDIAL_STONE, 57.5, 1.3, 13.0);
    this.pushBox(this.shadowGeos, 0.9, 2.6, 1.0, TILES.SUNDIAL_STONE, 57.5, 1.3, 16.2);
    this.pushBox(this.shadowGeos, 1.0, 0.8, 4.4, TILES.SUNDIAL_STONE, 57.5, 2.9, 14.6);
    this.pushBox(this.shadowGeos, 6.2, 8.5, 6.2, TILES.BUILDING_CONCRETE, 53, 4.25, -2.0);
    this.pushBox(this.shadowGeos, 7.0, 1.8, 7.0, TILES.BUILDING_GLASS, 53, 9.4, -2.0);

    // House-Price ML Mini 3D Model House on East Patio Lawn (spaced clearly from Mailbox & Phone Booth)
    this.pushBox(this.shadowGeos, 1.1, 0.7, 1.1, TILES.SUNDIAL_STONE, 7.0, 0.35, 12.8);
    this.pushBox(this.shadowGeos, 0.95, 0.65, 0.85, TILES.WALL_CREAM, 7.0, 1.02, 12.8);
    this.pushBox(this.shadowGeos, 1.15, 0.35, 1.05, TILES.ROOF_SHINGLE, 7.0, 1.5, 12.8);
  }

  buildDowntownCityAndNasaDome() {
    // Central City Cobblestone Fountain Plaza (0, 40)
    this.pushBox(this.groundGeos, 34.0, 0.2, 24.0, TILES.SIDEWALK_CURB, 0, -0.01, 42.0);
    this.pushBox(this.groundGeos, 16.0, 0.24, 16.0, TILES.STONE_PATH, 0, 0.02, 40.0);
    this.pushBox(this.shadowGeos, 6.2, 0.8, 6.2, TILES.SUNDIAL_STONE, 0, 0.45, 40.0);
    this.pushBox(this.groundGeos, 5.2, 0.85, 5.2, TILES.FOUNTAIN_WATER, 0, 0.5, 40.0);
    this.pushBox(this.shadowGeos, 2.2, 1.8, 2.2, TILES.SUNDIAL_STONE, 0, 1.35, 40.0);
    this.pushBox(this.shadowGeos, 1.0, 1.2, 1.0, TILES.SUNDIAL_STONE, 0, 2.6, 40.0);
    this.pushBox(this.shadowGeos, 3.2, 0.55, 0.8, TILES.WOOD_OAK, -7.5, 0.35, 40.0);
    this.pushBox(this.shadowGeos, 3.2, 0.55, 0.8, TILES.WOOD_OAK, 7.5, 0.35, 40.0);

    // West Downtown: NASA Space Observatory Dome (-32, 45) + Rocket Launchpad (-23.5, 44.5) + Studio Tower (-52, 44)
    this.pushBox(this.groundGeos, 28.0, 0.2, 26.0, TILES.SIDEWALK_CURB, -36, -0.01, 43.0);
    this.pushBox(this.shadowGeos, 12.0, 8.0, 12.0, TILES.SPACE_DOME, -32, 4.0, 45.0);
    this.pushBox(this.shadowGeos, 9.0, 3.0, 9.0, TILES.SPACE_DOME, -32, 9.5, 45.0);
    this.pushBox(this.shadowGeos, 5.5, 2.0, 5.5, TILES.BUILDING_GLASS, -32, 12.0, 45.0);
    // NASA Pixel Rocket on Launchpad (looptroopnasa2025)
    this.pushBox(this.shadowGeos, 3.8, 0.4, 3.8, TILES.METAL_DARK, -23.5, 0.2, 44.5);
    this.pushBox(this.shadowGeos, 1.4, 5.2, 1.4, TILES.FENCE_WHITE, -23.5, 3.2, 44.5);
    this.pushBox(this.shadowGeos, 0.9, 1.4, 0.9, TILES.ROOF_SHINGLE, -23.5, 6.4, 44.5);
    this.pushBox(this.shadowGeos, 2.2, 1.0, 0.6, TILES.ROOF_SHINGLE, -23.5, 1.1, 44.5);
    this.pushBox(this.shadowGeos, 0.6, 1.0, 2.2, TILES.ROOF_SHINGLE, -23.5, 1.1, 44.5);
    this.pushBox(this.shadowGeos, 0.7, 0.6, 0.7, TILES.LANTERN_GLOW, -23.5, 0.55, 44.5);

    this.pushBox(this.shadowGeos, 11.0, 12.5, 11.0, TILES.BUILDING_CONCRETE, -52, 6.25, 44.0);
    this.pushBox(this.shadowGeos, 11.6, 0.8, 11.6, TILES.ROOF_SHINGLE, -52, 12.9, 44.0);

    // East Downtown: GitHub Innovation Tower (32, 45) + Standalone Resume & CV Pavilion (52, 46)
    this.pushBox(this.groundGeos, 28.0, 0.2, 26.0, TILES.SIDEWALK_CURB, 42, -0.01, 44.0);
    this.pushBox(this.shadowGeos, 12.0, 22.0, 12.0, TILES.BUILDING_GLASS, 32, 11.0, 45.0);
    this.pushBox(this.shadowGeos, 8.0, 3.2, 8.0, TILES.BUILDING_GLASS, 32, 23.6, 45.0);
    this.pushBox(this.shadowGeos, 0.6, 5.5, 0.6, TILES.LANTERN_GLOW, 32, 27.5, 45.0);
    this.pushBox(this.shadowGeos, 6.4, 1.6, 0.35, TILES.SIGN_TECH_HUB, 32, 4.2, 38.9);

    // Separate Standalone Resume & CV Pavilion Lot (52, 46) with Gold Pillars & Glass Lobby
    this.pushBox(this.groundGeos, 18.0, 0.24, 18.0, TILES.STONE_PATH, 52, 0.01, 44.5);
    this.pushBox(this.shadowGeos, 11.0, 10.5, 11.0, TILES.WALL_CREAM, 52, 5.25, 46.0);
    this.pushBox(this.shadowGeos, 11.8, 1.0, 11.8, TILES.TROPHY_GOLD, 52, 11.0, 46.0);
    this.pushBox(this.shadowGeos, 4.8, 3.4, 0.4, TILES.BUILDING_GLASS, 52, 1.7, 40.45);
    this.pushBox(this.shadowGeos, 0.5, 3.8, 0.5, TILES.TROPHY_GOLD, 49.2, 1.9, 40.2);
    this.pushBox(this.shadowGeos, 0.5, 3.8, 0.5, TILES.TROPHY_GOLD, 54.8, 1.9, 40.2);
  }

  buildNorthMunnarTeaHills() {
    // Munnar Scenic Viewpoint Gazebo (0, -28)
    this.pushBox(this.shadowGeos, 5.2, 0.4, 5.2, TILES.SUNDIAL_STONE, 0, 0.2, -28.0);
    for (const [gx, gz] of [[-2.0, -30.0], [2.0, -30.0], [-2.0, -26.0], [2.0, -26.0]]) {
      this.pushBox(this.shadowGeos, 0.35, 3.2, 0.35, TILES.WOOD_WALNUT, gx, 1.8, gz);
    }
    this.pushBox(this.shadowGeos, 5.8, 0.55, 5.8, TILES.ROOF_SHINGLE, 0, 3.6, -28.0);
    this.pushBox(this.shadowGeos, 3.6, 0.55, 3.6, TILES.ROOF_SHINGLE, 0, 4.15, -28.0);

    // Terraced Tea Bushes flanking the Gazebo
    for (const tx of [-14, -8, 8, 14, -22, 22]) {
      this.pushBox(this.shadowGeos, 4.4, 0.7, 3.2, TILES.TEA_CROP, tx, 0.35, -26.0);
      this.pushBox(this.shadowGeos, 4.4, 1.2, 3.2, TILES.TEA_CROP, tx, 0.6, -32.0);
    }

    const groveCoords = [
      [-46, -24], [-34, -30], [-22, -22], [24, -22], [38, -28], [52, -24],
      [-58, -14], [60, 22], [-60, 24], [-22, 34], [20, 34],
    ];
    for (const [tx, tz] of groveCoords) {
      this.pushBox(this.shadowGeos, 1.0, 2.4, 1.0, TILES.TRUNK_BARK, tx, 1.2, tz);
      this.pushBox(this.shadowGeos, 3.2, 2.2, 3.2, TILES.LEAF_OAK, tx, 3.3, tz);
      this.pushBox(this.shadowGeos, 2.1, 1.4, 2.1, TILES.LEAF_OAK, tx, 4.8, tz);
    }

    // Scenic Munnar Mountain Backdrop & Town Perimeter Ridges
    const hills = [
      [-56, -50, 26, 8, 16],
      [-34, -48, 28, 10, 16],
      [-10, -50, 34, 12, 14],
      [26, -48, 30, 10, 16],
      [54, -46, 24, 8, 16],
      [-65, -24, 10, 6, 28],
      [65, -24, 10, 6, 28],
      [-65, 36, 10, 5, 34],
      [65, 36, 10, 5, 34],
    ];
    for (const [hx, hz, w, h, d] of hills) {
      this.pushBox(this.shadowGeos, w, h, d, TILES.TEA_CROP, hx, h / 2 - 0.2, hz);
      this.pushBox(this.shadowGeos, w * 0.65, h * 0.55, d * 0.65, TILES.LEAF_OAK, hx, h + h * 0.2, hz);
    }

    // Manicured roadside shrubs along Avenue & Plaza edges
    for (const sx of [-28, -20, -14, 14, 20, 28, 40]) {
      this.pushBox(this.shadowGeos, 1.3, 0.7, 1.1, TILES.LEAF_OAK, sx, 0.35, 17.5);
      this.pushBox(this.shadowGeos, 1.3, 0.7, 1.1, TILES.LEAF_OAK, sx, 0.35, 30.6);
    }
  }

  buildStreetLamps() {
    const lampSpots = [
      [-24, 18.8], [-8, 18.8], [8, 18.8], [24, 18.8], [44, 18.8],
      [-24, 29.2], [-8, 29.2], [8, 29.2], [24, 29.2], [44, 29.2],
      [-10, 34.0], [10, 34.0], [-10, 48.0], [10, 48.0],
    ];
    for (const [lx, lz] of lampSpots) {
      this.pushBox(this.shadowGeos, 0.32, 4.4, 0.32, TILES.METAL_DARK, lx, 2.2, lz);
      this.pushBox(this.shadowGeos, 0.72, 0.55, 0.72, TILES.LANTERN_GLOW, lx, 4.5, lz);
    }
  }

  flushMergedCityGeometry() {
    if (this.groundGeos.length > 0) {
      const mergedGround = mergeGeometries(this.groundGeos, false);
      const groundMesh = new THREE.Mesh(mergedGround, this.sharedMat);
      groundMesh.receiveShadow = true;
      groundMesh.castShadow = false;
      this.root.add(groundMesh);
      this.groundGeos.forEach((g) => g.dispose());
      this.groundGeos = [];
    }

    if (this.shadowGeos.length > 0) {
      const mergedCity = mergeGeometries(this.shadowGeos, false);
      const cityMesh = new THREE.Mesh(mergedCity, this.sharedMat);
      cityMesh.castShadow = true;
      cityMesh.receiveShadow = true;
      this.root.add(cityMesh);
      this.shadowGeos.forEach((g) => g.dispose());
      this.shadowGeos = [];
    }
  }

  buildAnimatedFountainJets() {
    const jetGeo = new THREE.BoxGeometry(0.42, 0.42, 0.42);
    const jetMat = new THREE.MeshStandardMaterial({
      color: 0x7dd3fc,
      emissive: 0x0284c7,
      emissiveIntensity: 0.4,
      roughness: 0.1,
      flatShading: true,
    });
    for (let i = 0; i < 8; i += 1) {
      const drop = new THREE.Mesh(jetGeo, jetMat);
      drop.userData.phase = (i / 8) * Math.PI * 2;
      drop.userData.angle = (i / 8) * Math.PI * 2;
      this.root.add(drop);
      this.fountainJets.push(drop);
    }
  }

  buildAnimatedCityDrones() {
    // 1. East Campus Patrol Drone
    this.cityDrone = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 0.35, 1.1),
      new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.35, flatShading: true })
    );
    const beacon = new THREE.Mesh(
      new THREE.BoxGeometry(0.35, 0.25, 0.35),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
    );
    beacon.position.y = 0.25;
    this.cityDrone.add(body, beacon);
    this.root.add(this.cityDrone);

    // 2. AgriVision Crop-Scanner Drone hovering over West Crops
    this.agriDrone = new THREE.Group();
    const aBody = new THREE.Mesh(
      new THREE.BoxGeometry(0.9, 0.28, 0.9),
      new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.35, flatShading: true })
    );
    const aScan = new THREE.Mesh(
      new THREE.ConeGeometry(0.85, 2.2, 4),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.22 })
    );
    aScan.position.y = -1.2;
    this.agriDrone.add(aBody, aScan);
    this.root.add(this.agriDrone);

    // 3. NASA Observatory Rotating Satellite Dish + Orbiting Planet
    this.nasaDish = new THREE.Group();
    this.nasaDish.position.set(-32, 13.8, 45);
    const dish = new THREE.Mesh(
      new THREE.BoxGeometry(2.6, 0.5, 1.8),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.7, roughness: 0.25 })
    );
    dish.rotation.x = 0.45;
    this.nasaDish.add(dish);
    this.root.add(this.nasaDish);

    this.orbitPlanet = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 1.1, 1.1),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.45, flatShading: true })
    );
    this.root.add(this.orbitPlanet);
  }

  buildAnimatedRescueRover() {
    this.rescueRover = new THREE.Group();
    const chassis = new THREE.Mesh(
      new THREE.BoxGeometry(1.7, 0.6, 1.3),
      new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.4, metalness: 0.4, flatShading: true })
    );
    chassis.position.y = 0.55;
    chassis.castShadow = true;

    const camMast = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.75, 0.24),
      new THREE.MeshStandardMaterial({ color: 0x334155 })
    );
    camMast.position.set(0.5, 1.1, 0);

    const camHead = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.28, 0.42),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
    );
    camHead.position.set(0.55, 1.5, 0);

    const wheelGeo = new THREE.BoxGeometry(0.45, 0.45, 1.5);
    const wheelMat = new THREE.MeshLambertMaterial({ color: 0x0f172a });
    const w1 = new THREE.Mesh(wheelGeo, wheelMat);
    w1.position.set(-0.55, 0.26, 0);
    const w2 = new THREE.Mesh(wheelGeo, wheelMat);
    w2.position.set(0.55, 0.26, 0);

    this.rescueRover.add(chassis, camMast, camHead, w1, w2);
    this.rescueRover.position.set(52, 0, 8.5);
    this.root.add(this.rescueRover);
  }

  buildAnimatedTrafficAndSignals() {
    const vehicleSpecs = [
      { color: 0xef4444, x: -48, z: 22.0, dir: -1, speed: 7.5, w: 2.6, h: 1.1 },
      { color: 0xfacc15, x: 18, z: 22.0, dir: -1, speed: 8.8, w: 2.5, h: 1.1 },
      { color: 0x3b82f6, x: -24, z: 26.0, dir: 1, speed: 8.2, w: 2.6, h: 1.1 },
      { color: 0x22c55e, x: 38, z: 26.0, dir: 1, speed: 6.4, w: 4.2, h: 1.6 },
      { color: 0xf97316, x: 10, z: 59.0, dir: -1, speed: 7.2, w: 3.1, h: 1.4 },
    ];

    for (const spec of vehicleSpecs) {
      const car = new THREE.Group();
      const body = new THREE.Mesh(
        new THREE.BoxGeometry(spec.w, spec.h * 0.65, 1.55),
        new THREE.MeshStandardMaterial({ color: spec.color, roughness: 0.3, metalness: 0.35, flatShading: true })
      );
      body.position.y = 0.65;
      body.castShadow = true;

      const cabin = new THREE.Mesh(
        new THREE.BoxGeometry(spec.w * 0.58, spec.h * 0.48, 1.32),
        new THREE.MeshStandardMaterial({ color: 0x93c5fd, roughness: 0.12, metalness: 0.2, flatShading: true })
      );
      cabin.position.y = 0.65 + spec.h * 0.5;
      cabin.castShadow = true;

      const wheelGeo = new THREE.BoxGeometry(0.45, 0.45, 1.68);
      const wheelMat = new THREE.MeshLambertMaterial({ color: 0x0f172a });
      const w1 = new THREE.Mesh(wheelGeo, wheelMat);
      w1.position.set(-spec.w * 0.3, 0.28, 0);
      const w2 = new THREE.Mesh(wheelGeo, wheelMat);
      w2.position.set(spec.w * 0.3, 0.28, 0);

      const hl = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, 0.22, 1.2),
        new THREE.MeshBasicMaterial({ color: 0xfef08a })
      );
      hl.position.set(spec.dir * (spec.w * 0.5), 0.62, 0);
      const tl = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, 0.22, 1.2),
        new THREE.MeshBasicMaterial({ color: 0xf43f5e })
      );
      tl.position.set(-spec.dir * (spec.w * 0.5), 0.62, 0);

      car.add(body, cabin, w1, w2, hl, tl);
      car.position.set(spec.x, 0, spec.z);
      this.root.add(car);
      this.cars.push({
        group: car,
        wheels: [w1, w2],
        dir: spec.dir,
        speed: spec.speed,
        currentSpeed: spec.speed,
        z: spec.z,
      });
    }

    // VisionSafe AI Smart Crosswalk Traffic Signals
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.6 });
    for (const [sx, sz] of [[-3.4, 19.3], [3.4, 28.7]]) {
      const pole = new THREE.Mesh(new THREE.BoxGeometry(0.28, 3.8, 0.28), poleMat);
      pole.position.set(sx, 1.9, sz);
      pole.castShadow = true;
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.6, 1.1, 0.5), poleMat);
      head.position.set(sx, 3.6, sz);
      const lamp = new THREE.Mesh(
        new THREE.BoxGeometry(0.38, 0.38, 0.56),
        new THREE.MeshBasicMaterial({ color: 0x22c55e })
      );
      lamp.position.set(sx, 3.6, sz);
      this.root.add(pole, head, lamp);
      this.trafficLights.push(lamp);
    }
  }

  makeSignTexture(title, sub, accentColor, bgColor = '#0b1120') {
    const cvs = document.createElement('canvas');
    cvs.width = 512;
    cvs.height = 160;
    const ctx = cvs.getContext('2d');
    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, 512, 160);
    ctx.strokeStyle = accentColor;
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, 502, 150);

    // Subtle dark text shadow for maximum outdoor contrast
    ctx.textAlign = 'center';
    ctx.font = 'bold 38px "JetBrains Mono", system-ui, sans-serif';
    ctx.fillStyle = '#020617';
    ctx.fillText(title, 258, 66);
    ctx.fillStyle = accentColor;
    ctx.fillText(title, 256, 64);

    ctx.font = 'bold 22px "JetBrains Mono", system-ui, sans-serif';
    ctx.fillStyle = '#020617';
    ctx.fillText(sub, 258, 120);
    ctx.fillStyle = '#f8fafc';
    ctx.fillText(sub, 256, 118);

    const tex = new THREE.CanvasTexture(cvs);
    tex.magFilter = THREE.LinearFilter;
    tex.minFilter = THREE.LinearFilter;
    tex.generateMipmaps = false;
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  /**
   * Builds a crisp double-sided 3D sign board (+Z front and non-mirrored -Z back planes)
   * so letters are sharp and readable from every camera orientation.
   */
  createSignBoardMesh(title, sub, accentColor, bgColor = '#0b1120', width = 3.4, height = 1.02) {
    const group = new THREE.Group();
    const frameMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.3, flatShading: true });
    const housing = new THREE.Mesh(new THREE.BoxGeometry(width, height, 0.14), frameMat);
    housing.castShadow = true;

    const tex = this.makeSignTexture(title, sub, accentColor, bgColor);
    const faceMat = new THREE.MeshBasicMaterial({ map: tex });

    const frontFace = new THREE.Mesh(new THREE.PlaneGeometry(width - 0.08, height - 0.08), faceMat);
    frontFace.position.z = 0.08;
    const backFace = new THREE.Mesh(new THREE.PlaneGeometry(width - 0.08, height - 0.08), faceMat);
    backFace.position.z = -0.08;
    backFace.rotation.y = Math.PI;

    group.add(housing, frontFace, backFace);
    return group;
  }

  buildSocialAndContactBooths() {
    // 1. Calling & Contact Station (Pixel Phone Booth at 13.2, 15.2 - East Patio Corner)
    const booth = new THREE.Group();
    booth.position.set(13.2, 0, 15.2);
    const redMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.4, flatShading: true });
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0xbae6fd,
      transparent: true,
      opacity: 0.45,
      roughness: 0.1,
      metalness: 0.2,
    });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5 });

    const base = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.2, 1.75), darkMat);
    base.position.y = 0.1;
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(1.6, 2.7, 0.2), redMat);
    backWall.position.set(0, 1.45, -0.72);
    backWall.castShadow = true;
    const sideL = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.7, 1.5), glassMat);
    sideL.position.set(-0.74, 1.45, 0);
    const sideR = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.7, 1.5), glassMat);
    sideR.position.set(0.74, 1.45, 0);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.34, 1.9), redMat);
    roof.position.y = 2.95;
    roof.castShadow = true;

    // Prominent double-sided rooftop sign clearly above roof trim
    const callSign = this.createSignBoardMesh('CALL STATION', 'CONTACT MOHIL C', '#facc15', '#7f1d1d', 2.4, 0.72);
    callSign.position.set(0, 3.55, 0);

    // Pixel Phone Handset inside booth (facing South +Z)
    this.phoneHandset = new THREE.Group();
    this.phoneHandset.position.set(0, 1.75, -0.52);
    const phoneBox = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.55, 0.22), darkMat);
    const receiver = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.52, 0.18),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
    );
    receiver.position.set(-0.26, 0, 0.05);
    this.phoneHandset.add(phoneBox, receiver);

    // Rising pulsing radio/signal waves above the Calling Station
    for (let i = 0; i < 3; i += 1) {
      const wave = new THREE.Mesh(
        new THREE.BoxGeometry(1.1, 0.08, 1.1),
        new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.7, wireframe: true })
      );
      wave.position.y = 4.05;
      wave.userData.phase = i * 0.33;
      booth.add(wave);
      this.phoneWaves.push(wave);
    }

    const boothLight = new THREE.PointLight(0xfef08a, 1.1, 6.5, 1.6);
    boothLight.position.set(0, 2.3, 0);
    booth.add(base, backWall, sideL, sideR, roof, callSign, this.phoneHandset, boothLight);
    this.root.add(booth);

    // 2. GitHub Spot Kiosk (-9.5, 34.0 in City Plaza) - Front-facing double-sided screens
    const ghKiosk = new THREE.Group();
    ghKiosk.position.set(-9.5, 0, 34.0);
    const ghStand = new THREE.Mesh(
      new THREE.BoxGeometry(2.3, 2.2, 1.3),
      new THREE.MeshStandardMaterial({ color: 0x161b22, roughness: 0.35, metalness: 0.4, flatShading: true })
    );
    ghStand.position.y = 1.1;
    ghStand.castShadow = true;
    const ghScreen = this.createSignBoardMesh('GITHUB SPOT', '@MOHILC · 49 REPOS', '#4ade80', '#0d1117', 2.6, 0.88);
    ghScreen.position.set(0, 2.55, 0);
    this.githubHolo = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.5, 0),
      new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x16a34a, emissiveIntensity: 0.75, flatShading: true })
    );
    this.githubHolo.position.set(0, 3.65, 0);
    ghKiosk.add(ghStand, ghScreen, this.githubHolo);
    this.root.add(ghKiosk);

    // 3. LinkedIn Career Spot Kiosk (9.5, 34.0 in City Plaza)
    const liKiosk = new THREE.Group();
    liKiosk.position.set(9.5, 0, 34.0);
    const liStand = new THREE.Mesh(
      new THREE.BoxGeometry(2.3, 2.2, 1.3),
      new THREE.MeshStandardMaterial({ color: 0x0a66c2, roughness: 0.3, metalness: 0.3, flatShading: true })
    );
    liStand.position.y = 1.1;
    liStand.castShadow = true;
    const liScreen = this.createSignBoardMesh('LINKEDIN [in]', 'MOHIL C · CSE-AI', '#ffffff', '#0a66c2', 2.6, 0.88);
    liScreen.position.set(0, 2.55, 0);
    this.linkedinHolo = new THREE.Mesh(
      new THREE.BoxGeometry(0.65, 0.65, 0.65),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0a66c2, emissiveIntensity: 0.6, flatShading: true })
    );
    this.linkedinHolo.position.set(0, 3.65, 0);
    liKiosk.add(liStand, liScreen, this.linkedinHolo);
    this.root.add(liKiosk);
  }

  buildRepoDistrictBillboards() {
    const signs = [
      { title: 'AGRIVISION AI', sub: 'CROP & FARM LAB', x: -34, y: 2.3, z: -3.2, color: '#22c55e' },
      { title: 'MUNNAR HILLS', sub: 'EARTH BLOOM TOUR', x: 0, y: 3.85, z: -25.1, color: '#4ade80' },
      { title: 'HOSHIKO CAFE', sub: 'FOOD & STORIES', x: 31, y: 5.5, z: 10.7, color: '#f472b6' },
      { title: 'RESCUE ROVER', sub: 'ESP32 & UAV LAB', x: 49, y: 2.5, z: 2.5, color: '#facc15' },
      { title: 'NASA SPACE HUB', sub: 'LOOPTROOP 2025', x: -32, y: 2.8, z: 38.6, color: '#38bdf8' },
      { title: 'HOUSE PRICE ML', sub: 'FLASK PREDICTOR', x: 7.0, y: 2.2, z: 14.3, color: '#fb923c' },
    ];

    for (const s of signs) {
      const board = this.createSignBoardMesh(s.title, s.sub, s.color, '#0b1120', 3.6, 1.04);
      board.position.set(s.x, s.y, s.z);

      if (s.y < 3.6) {
        const post = new THREE.Mesh(
          new THREE.BoxGeometry(0.22, s.y - 0.4, 0.22),
          new THREE.MeshLambertMaterial({ color: 0x5e3a24 })
        );
        post.position.set(s.x, (s.y - 0.4) / 2, s.z);
        this.root.add(post);
      }

      this.root.add(board);
    }
  }

  buildTransitHubsAndWayfinding() {
    const steelMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.4, metalness: 0.5 });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5 });
    const taxiYellowMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.35, flatShading: true });
    const stonePadMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.85, flatShading: true });

    // 1. Cycle Parking Dock at (-14.2, 15.8) (West Patio Gate)
    const cyclePad = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.1, 2.6), stonePadMat);
    cyclePad.position.set(-14.2, 0.05, 15.8);
    cyclePad.receiveShadow = true;
    const rackBar = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.55, 0.14), steelMat);
    rackBar.position.set(-14.2, 0.28, 15.0);
    const cycleSign = this.createSignBoardMesh('CYCLE DOCK', 'FREE BIKE RIDE', '#4ade80', '#052e16', 2.4, 0.72);
    cycleSign.position.set(-14.2, 2.25, 14.3);
    const cyclePost = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.9, 0.18), steelMat);
    cyclePost.position.set(-14.2, 0.95, 14.3);
    this.root.add(cyclePad, rackBar, cycleSign, cyclePost);

    // 2. Motorbike Bay at (20.6, 15.8) (East Gate / Cafe Corner)
    const motoPad = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.12, 3.0), darkMat);
    motoPad.position.set(20.6, 0.06, 15.8);
    motoPad.receiveShadow = true;
    const motoSign = this.createSignBoardMesh('MOTO BAY', 'FAST STREET BIKE', '#fb7185', '#4c0519', 2.5, 0.74);
    motoSign.position.set(20.6, 2.25, 14.2);
    const motoPost = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.9, 0.18), steelMat);
    motoPost.position.set(20.6, 0.95, 14.2);
    this.root.add(motoPad, motoSign, motoPost);

    // 3. Illuminated City Taxi Shelter at (6.5, 18.6) -> Curb Taxi Stand at (6.5, 19.3)
    const shelter = new THREE.Group();
    shelter.position.set(6.5, 0, 18.5);
    const pL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.5, 0.18), steelMat);
    pL.position.set(-1.35, 1.25, -0.35);
    const pR = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.5, 0.18), steelMat);
    pR.position.set(1.35, 1.25, -0.35);
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.24, 1.4), taxiYellowMat);
    canopy.position.set(0, 2.55, 0.1);
    canopy.castShadow = true;
    const bench = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.45, 0.5), taxiYellowMat);
    bench.position.set(0, 0.25, -0.2);
    const taxiBanner = this.createSignBoardMesh('TAXI STAND', 'PRESS [T] CALL CAB', '#facc15', '#0f172a', 2.8, 0.82);
    taxiBanner.position.set(0, 3.12, 0.1);
    shelter.add(pL, pR, canopy, bench, taxiBanner);
    this.root.add(shelter);

    // 4. Passport & Guide Kiosk on West Avenue (-21.0, 18.0)
    const kiosk = new THREE.Group();
    kiosk.position.set(-21.0, 0, 18.0);
    const kBase = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.8, 0.7), darkMat);
    kBase.position.y = 0.9;
    kBase.castShadow = true;
    const kScreen = this.createSignBoardMesh('PASSPORT KIOSK', 'GUIDE & LANDMARKS', '#38bdf8', '#082f49', 2.6, 0.8);
    kScreen.position.y = 2.25;
    kiosk.add(kBase, kScreen);
    this.root.add(kiosk);

    // 5. Dedicated Standalone Resume & CV Pavilion Signs at (52.0, 46.0)
    const resumeFacade = this.createSignBoardMesh('RESUME & CV HALL', 'UPLOAD OR VIEW PDF [E]', '#facc15', '#172554', 4.6, 1.2);
    resumeFacade.position.set(52.0, 4.3, 40.3);
    const resumeRoofSign = this.createSignBoardMesh('MOHIL C RESUME', 'SEPARATE CAREER OFFICE', '#ffffff', '#0f172a', 5.2, 1.1);
    resumeRoofSign.position.set(52.0, 12.1, 40.3);
    this.root.add(resumeFacade, resumeRoofSign);

    // 6. Road Directional Wayfinding Signposts along VisionSafe Ave
    const wayposts = [
      { title: '<- AGRI FARM | PARK', sub: 'HOUSE NORTH ^', x: -24.5, z: 19.2, color: '#4ade80' },
      { title: 'CAFE & RESUME HALL ->', sub: 'PLAZA & NASA v', x: 24.5, z: 19.2, color: '#38bdf8' },
      { title: 'v PLAZA · GITHUB', sub: 'EAST: RESUME HALL ->', x: 0.0, z: 30.2, color: '#facc15' },
    ];
    for (const wp of wayposts) {
      const board = this.createSignBoardMesh(wp.title, wp.sub, wp.color, '#090d16', 3.2, 0.86);
      board.position.set(wp.x, 2.55, wp.z);
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.2, 2.2, 0.2), steelMat);
      post.position.set(wp.x, 1.1, wp.z);
      this.root.add(board, post);
    }
  }

  update(dt, elapsed) {
    // Smart VisionSafe traffic signal cycle (Green -> Amber -> Red)
    this.signalPhase = Math.floor(elapsed * 0.35) % 3;
    const signalColor = this.signalPhase === 0 ? 0x22c55e : this.signalPhase === 1 ? 0xfacc15 : 0xef4444;
    for (const lamp of this.trafficLights) {
      lamp.material.color.setHex(signalColor);
    }

    // Realistic vehicles braking before red/amber crosswalk & spinning wheels
    const stopSignal = this.signalPhase !== 0;
    for (const c of this.cars) {
      const x = c.group.position.x;
      const onAvenue = c.z < 30;
      const nearCrosswalk =
        onAvenue &&
        stopSignal &&
        ((c.dir > 0 && x > -11.5 && x < -4.2) || (c.dir < 0 && x < 11.5 && x > 4.2));
      const targetSpeed = nearCrosswalk ? 0 : c.speed;
      c.currentSpeed += (targetSpeed - c.currentSpeed) * Math.min(1, dt * 6);
      c.group.position.x += c.dir * c.currentSpeed * dt;
      c.group.position.y = Math.sin(elapsed * 16 + c.z) * (c.currentSpeed > 1 ? 0.025 : 0.005);

      for (const wheel of c.wheels) {
        wheel.rotation.z -= c.dir * c.currentSpeed * dt * 1.4;
      }

      if (c.dir > 0 && c.group.position.x > 70) c.group.position.x = -70;
      if (c.dir < 0 && c.group.position.x < -70) c.group.position.x = 70;
    }

    // Social & Contact Station animations
    if (this.githubHolo) {
      this.githubHolo.rotation.y = elapsed * 1.4;
      this.githubHolo.position.y = 3.05 + Math.sin(elapsed * 2.6) * 0.14;
    }
    if (this.linkedinHolo) {
      this.linkedinHolo.rotation.y = -elapsed * 1.2;
      this.linkedinHolo.position.y = 3.05 + Math.cos(elapsed * 2.4) * 0.14;
    }
    if (this.phoneHandset) {
      this.phoneHandset.rotation.z = Math.sin(elapsed * 18) * (Math.sin(elapsed * 2.5) > 0.4 ? 0.12 : 0.0);
    }
    for (const wave of this.phoneWaves) {
      const t = (elapsed * 0.75 + wave.userData.phase) % 1;
      wave.position.y = 3.25 + t * 1.25;
      wave.scale.setScalar(0.65 + t * 1.15);
      wave.material.opacity = (1 - t) * 0.75;
    }

    for (const drop of this.fountainJets) {
      const t = (elapsed * 1.4 + drop.userData.phase) % 1;
      const r = 0.4 + t * 1.9;
      drop.position.set(
        Math.cos(drop.userData.angle) * r,
        3.2 + Math.sin(t * Math.PI) * 1.4 - t * 1.9,
        40.0 + Math.sin(drop.userData.angle) * r
      );
    }

    if (this.cityDrone) {
      this.cityDrone.position.set(
        42 + Math.cos(elapsed * 0.55) * 12,
        12.5 + Math.sin(elapsed * 2.2) * 0.6,
        18 + Math.sin(elapsed * 0.55) * 20
      );
      this.cityDrone.rotation.y = -elapsed * 0.55;
    }

    if (this.agriDrone) {
      this.agriDrone.position.set(
        -34 + Math.sin(elapsed * 0.9) * 4.8,
        2.9 + Math.sin(elapsed * 3.1) * 0.18,
        -6.6 + Math.cos(elapsed * 0.45) * 2.2
      );
    }

    if (this.rescueRover) {
      const t = elapsed * 0.7;
      const rx = 52 + Math.cos(t) * 4.5;
      const rz = 8.5 + Math.sin(t) * 4.5;
      const dx = -Math.sin(t);
      const dz = Math.cos(t);
      this.rescueRover.position.set(rx, 0, rz);
      this.rescueRover.rotation.y = Math.atan2(dx, dz) + Math.PI / 2;
    }

    if (this.nasaDish) {
      this.nasaDish.rotation.y = elapsed * 0.5;
    }
    if (this.orbitPlanet) {
      this.orbitPlanet.position.set(
        -32 + Math.cos(elapsed * 0.9) * 6.5,
        15.2 + Math.sin(elapsed * 1.3) * 0.6,
        45 + Math.sin(elapsed * 0.9) * 6.5
      );
      this.orbitPlanet.rotation.y = elapsed * 1.2;
    }

    // Smart VisionSafe traffic signal updated above
  }
}

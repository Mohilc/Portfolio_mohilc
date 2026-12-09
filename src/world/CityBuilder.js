import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { applyAtlasUVs, TILES } from '../engine/TextureAtlas.js';
import { BUS_STOPS } from './HouseData.js';

/**
 * Builds the entire real-world setting themed around Mohilc's GitHub repositories:
 * - House-Price ML Valuation Villa (West Park)
 * - AgriVision AI Bio-Conservatory & Silo Wind Turbine (NW Park)
 * - Hoshiko Pagoda Tea & Cyber Cafe (East Campus)
 * - Rescue Rover Arena, ATC Radar Tower & CrackWise Laser Bridge (Far East)
 * - VisionSafe AI Smart Road Overpass Gantry (VisionSafe Ave)
 * - NASA Geodesic Observatory Dome & Gantry Rocket Launchpad (SW Downtown)
 * - HackSphere 3.0 & TinkerHub Cantilevered Maker Arena (Far SW Downtown)
 * - GitHub Cascading Diagrid Innovation Tower (SE Downtown)
 * - Neo-Classical Standalone Resume & CV Rotunda (Far SE Downtown)
 * - Munnar Kerala Heritage Mandapam Gazebo & Eco Windmill (North Hills)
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
    this.matCache = new Map();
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

    // Expressive building animations
    this.agriTurbine = null;
    this.agriSolarPanel = null;
    this.housePriceGem = null;
    this.cafeLanterns = [];
    this.cafeEmblem = null;
    this.atcRadar = null;
    this.crackScanBeam = null;
    this.crackLaserBar = null;
    this.hackathonTrophy = null;
    this.hackathonBeams = [];
    this.towerGyroOuter = null;
    this.towerGyroInner = null;
    this.towerBeacon = null;
    this.resumeScrollEmblem = null;
    this.munnarWindmill = null;
    this.munnarLanterns = [];
    this.visionScanCones = [];
    this.atcStrobe = null;

    // Expanded world landmark animations
    this.iyalCore = null;
    this.iyalRing = null;
    this.codeHutHelix = null;
    this.agenticCore = null;
    this.lighthousePivot = null;
    this.harborBoats = [];
    this.northTurbine = null;

    this.buildWorldTerrainAndRoads();
    this.buildHomesteadFence();
    this.buildWestNeighborhoodAndAgriFarm();
    this.buildEastTechCampusAndCafe();
    this.buildDowntownCityAndNasaDome();
    this.buildNorthMunnarTeaHills();
    this.buildVisionSafeOverpassGantry();
    this.buildExpandedDistrictsAndHarbor();
    this.buildStreetLamps();
    this.flushMergedCityGeometry();

    this.buildAnimatedFountainJets();
    this.buildAnimatedCityDrones();
    this.buildAnimatedRescueRover();
    this.buildAnimatedTrafficAndSignals();
    this.buildSocialAndContactBooths();
    this.buildRepoDistrictBillboards();
    this.buildTransitHubsAndWayfinding();
    this.buildBusStopShelters();
  }

  getMat(color, opts = {}) {
    const key = `${color}_${opts.emissive || 0}_${opts.emissiveIntensity || 0}_${opts.roughness ?? 0.55}_${opts.metalness ?? 0.2}_${opts.transparent ? opts.opacity : 1}_${opts.wireframe ? 1 : 0}`;
    if (!this.matCache.has(key)) {
      this.matCache.set(
        key,
        new THREE.MeshStandardMaterial({
          color,
          emissive: opts.emissive || 0x000000,
          emissiveIntensity: opts.emissiveIntensity || 0,
          roughness: opts.roughness ?? 0.55,
          metalness: opts.metalness ?? 0.2,
          transparent: Boolean(opts.transparent),
          opacity: opts.opacity ?? 1,
          wireframe: Boolean(opts.wireframe),
          flatShading: true,
        })
      );
    }
    return this.matCache.get(key);
  }

  addShapeMesh(geometry, color, x, y, z, opts = {}, parent = this.root) {
    const mesh = new THREE.Mesh(geometry, this.getMat(color, opts));
    mesh.position.set(x, y, z);
    if (opts.rx) mesh.rotation.x = opts.rx;
    if (opts.ry) mesh.rotation.y = opts.ry;
    if (opts.rz) mesh.rotation.z = opts.rz;
    mesh.castShadow = opts.castShadow ?? !opts.transparent;
    mesh.receiveShadow = opts.receiveShadow ?? true;
    parent.add(mesh);
    return mesh;
  }

  pushBox(targetList, w, h, d, faceTiles, x, y, z) {
    const geo = new THREE.BoxGeometry(w, h, d);
    applyAtlasUVs(geo, faceTiles);
    geo.translate(x, y, z);
    targetList.push(geo);
  }

  buildWorldTerrainAndRoads() {
    // Seamless horizon countryside & coastal ocean aprons so steep or wide mobile views never clip into empty void
    const horizonLand = new THREE.Mesh(
      new THREE.PlaneGeometry(560, 400),
      new THREE.MeshLambertMaterial({ color: 0x3b6e32 })
    );
    horizonLand.rotation.x = -Math.PI / 2;
    horizonLand.position.set(0, -0.56, -45);
    horizonLand.receiveShadow = true;
    horizonLand.userData.isGround = true;

    const horizonSea = new THREE.Mesh(
      new THREE.PlaneGeometry(560, 260),
      new THREE.MeshLambertMaterial({ color: 0x0369a1 })
    );
    horizonSea.rotation.x = -Math.PI / 2;
    horizonSea.position.set(0, -0.44, 175);
    horizonSea.userData.isGround = true;
    this.root.add(horizonLand, horizonSea);

    this.pushBox(this.groundGeos, 196, 0.5, 184, TILES.GRASS, 0, -0.32, 6);

    // Main East-West VisionSafe Avenue across full expanded city (Z = 20..28)
    for (let x = -88; x <= 88; x += 6) {
      this.pushBox(this.groundGeos, 6, 0.24, 2.2, TILES.SIDEWALK_CURB, x, -0.02, 19.0);
      this.pushBox(this.groundGeos, 6, 0.24, 2.2, TILES.SIDEWALK_CURB, x, -0.02, 29.0);
      this.pushBox(this.groundGeos, 6, 0.16, 3.6, TILES.ASPHALT_ROAD, x, -0.04, 22.0);
      this.pushBox(this.groundGeos, 6, 0.16, 1.0, TILES.ROAD_STRIPE, x, -0.035, 24.0);
      this.pushBox(this.groundGeos, 6, 0.16, 3.6, TILES.ASPHALT_ROAD, x, -0.04, 26.0);
    }

    // Zebra Crosswalks along Avenue
    for (const cx of [-66, -34, 0, 31, 66]) {
      this.pushBox(this.groundGeos, 4.4, 0.17, 7.8, TILES.CROSSWALK, cx, -0.03, 24.0);
    }

    // Front Stone Walk & North Munnar Trail (extended to Wind Ridge Lookout)
    this.pushBox(this.groundGeos, 3.6, 0.24, 2.4, TILES.STONE_PATH, 0, -0.01, 18.1);
    this.pushBox(this.groundGeos, 3.2, 0.2, 20.0, TILES.STONE_PATH, 0, -0.04, -20.5);

    // North Tea Valley East-West Road (Z = -16.5)
    for (let x = -84; x <= 84; x += 6) {
      this.pushBox(this.groundGeos, 6, 0.16, 5.2, TILES.ASPHALT_ROAD, x, -0.04, -16.5);
    }

    // West & East Perimeter Ring Roads (X = -66, X = +66) & Cross Connectors (-21, +21)
    for (const rx of [-66, 66]) {
      for (let z = -15; z <= 57; z += 6) {
        this.pushBox(this.groundGeos, 5.4, 0.16, 6, TILES.ASPHALT_ROAD, rx, -0.04, z);
      }
    }
    for (const cx of [-21, 21]) {
      for (let z = -15; z <= 57; z += 6) {
        this.pushBox(this.groundGeos, 4.4, 0.15, 6, TILES.ASPHALT_ROAD, cx, -0.045, z);
      }
    }

    // South Downtown / Harbor Boulevard Road (Z = 59.5) + Curbs
    for (let x = -88; x <= 88; x += 6) {
      this.pushBox(this.groundGeos, 6, 0.16, 6.2, TILES.ASPHALT_ROAD, x, -0.04, 59.5);
      this.pushBox(this.groundGeos, 6, 0.2, 1.4, TILES.SIDEWALK_CURB, x, -0.02, 56.8);
      this.pushBox(this.groundGeos, 6, 0.2, 1.4, TILES.SIDEWALK_CURB, x, -0.02, 63.2);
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

    // 1. AgriVision AI Bio-Conservatory Vault + Telemetry Grain Silo (-34, -9.5)
    for (let row = 0; row < 3; row += 1) {
      const rz = -4.6 - row * 2.0;
      this.pushBox(this.shadowGeos, 12.0, 0.32, 1.3, TILES.TEA_CROP, -34, 0.16, rz);
      for (let cx = -39; cx <= -29; cx += 2.5) {
        this.pushBox(this.shadowGeos, 0.42, 0.95, 0.42, TILES.LEAF_OAK, cx, 0.72, rz);
      }
    }
    // Conservatory stone base & arched glass vault nave
    this.pushBox(this.groundGeos, 8.2, 0.2, 5.2, TILES.STONE_PATH, -33.4, 0.05, -9.5);
    this.pushBox(this.shadowGeos, 7.6, 0.95, 4.4, TILES.SUNDIAL_STONE, -33.4, 0.5, -9.5);
    this.addShapeMesh(
      new THREE.CylinderGeometry(2.15, 2.15, 7.4, 12, 1, false, 0, Math.PI),
      0xbae6fd,
      -33.4,
      1.05,
      -9.5,
      { rx: Math.PI / 2, rz: Math.PI / 2, transparent: true, opacity: 0.48, roughness: 0.12, metalness: 0.25 }
    );
    // 4 Dark steel structural conservatory ribs + inner glowing UV crop beds
    for (let i = -1.5; i <= 1.5; i += 1) {
      this.addShapeMesh(
        new THREE.TorusGeometry(2.2, 0.1, 6, 16, Math.PI),
        0x1e293b,
        -33.4 + i * 2.2,
        1.05,
        -9.5,
        { ry: Math.PI / 2 }
      );
    }
    this.addShapeMesh(
      new THREE.BoxGeometry(6.2, 0.22, 1.3),
      0x22c55e,
      -33.4,
      1.12,
      -9.5,
      { emissive: 0x16a34a, emissiveIntensity: 0.6 }
    );

    // Cylindrical Metallic Agri-Telemetry Grain Silo + Spinning Wind Turbine (-39.4, -9.5)
    this.addShapeMesh(
      new THREE.CylinderGeometry(1.42, 1.52, 5.8, 12),
      0xcbd5e1,
      -39.4,
      2.9,
      -9.5,
      { metalness: 0.55, roughness: 0.35 }
    );
    this.addShapeMesh(
      new THREE.ConeGeometry(1.65, 1.5, 12),
      0x0284c7,
      -39.4,
      6.55,
      -9.5,
      { metalness: 0.4, roughness: 0.3 }
    );
    this.addShapeMesh(new THREE.CylinderGeometry(0.1, 0.1, 1.3, 6), 0x475569, -39.4, 7.6, -9.5);
    this.agriTurbine = new THREE.Group();
    this.agriTurbine.position.set(-39.4, 8.15, -9.5);
    this.addShapeMesh(new THREE.BoxGeometry(0.24, 0.24, 0.34), 0xf8fafc, 0, 0, 0, {}, this.agriTurbine);
    for (let b = 0; b < 3; b += 1) {
      const bladePivot = new THREE.Group();
      bladePivot.rotation.z = (b * Math.PI * 2) / 3;
      this.addShapeMesh(new THREE.BoxGeometry(0.16, 1.35, 0.05), 0xf8fafc, 0, 0.72, 0.16, {}, bladePivot);
      this.agriTurbine.add(bladePivot);
    }
    this.root.add(this.agriTurbine);

    // Motorized Solar Tracker Array beside crop beds (-27.5, -6.5)
    this.pushBox(this.shadowGeos, 0.24, 2.1, 0.24, TILES.METAL_ACCENT, -27.5, 1.05, -6.5);
    this.agriSolarPanel = new THREE.Group();
    this.agriSolarPanel.position.set(-27.5, 2.2, -6.5);
    this.addShapeMesh(
      new THREE.BoxGeometry(1.5, 0.08, 1.0),
      0x1d4ed8,
      0,
      0,
      0,
      { rx: 0.45, emissive: 0x0284c7, emissiveIntensity: 0.25, metalness: 0.7, roughness: 0.2 },
      this.agriSolarPanel
    );
    this.root.add(this.agriSolarPanel);

    // 2. House-Price ML Valuation Villa (-54, 2) - Swiss A-frame Gable Architecture (house-price-flask-magic)
    this.pushBox(this.groundGeos, 12.6, 0.2, 13.0, TILES.STONE_PATH, -54, 0.02, 2.6);
    this.pushBox(this.shadowGeos, 10.6, 0.55, 9.6, TILES.SUNDIAL_STONE, -54, 0.28, 2.0);
    // Warm cream Villa walls & front veranda wooden deck
    this.pushBox(this.shadowGeos, 9.8, 3.3, 8.2, TILES.WALL_CREAM, -54, 2.15, 1.6);
    this.pushBox(this.shadowGeos, 9.8, 0.35, 2.1, TILES.WOOD_OAK, -54, 0.55, 6.4);
    this.pushBox(this.shadowGeos, 3.2, 0.28, 0.9, TILES.SUNDIAL_STONE, -54, 0.18, 7.6);
    for (const px of [-58.4, -55.8, -52.2, -49.6]) {
      this.pushBox(this.shadowGeos, 0.24, 2.7, 0.24, TILES.WOOD_WALNUT, px, 1.9, 7.2);
    }
    // Steep stepped Swiss A-Frame Terracotta Gable Roof
    for (let step = 0; step < 5; step += 1) {
      const rw = 11.8 - step * 1.45;
      const rd = 10.8 - step * 1.3;
      this.pushBox(this.shadowGeos, rw, 0.65, rd, TILES.ROOF_SHINGLE, -54, 4.1 + step * 0.62, 1.8);
    }
    // Projecting Front Dormer Skylight Bay facing South
    this.pushBox(this.shadowGeos, 3.4, 2.1, 2.4, TILES.WALL_CREAM, -54, 4.9, 5.2);
    this.pushBox(this.shadowGeos, 3.9, 0.5, 2.8, TILES.ROOF_SHINGLE, -54, 6.1, 5.2);
    this.pushBox(this.shadowGeos, 1.8, 1.3, 0.22, TILES.WINDOW_NIGHT, -54, 4.95, 6.45);
    // Doors, warm glowing windows & brick chimney on west wall
    this.pushBox(this.shadowGeos, 1.5, 2.5, 0.25, TILES.DOOR_WOOD, -54, 1.75, 5.78);
    this.pushBox(this.shadowGeos, 2.0, 1.4, 0.25, TILES.WINDOW_NIGHT, -57.1, 2.2, 5.78);
    this.pushBox(this.shadowGeos, 2.0, 1.4, 0.25, TILES.WINDOW_NIGHT, -50.9, 2.2, 5.78);
    this.pushBox(this.shadowGeos, 1.5, 6.8, 1.5, TILES.WALL_BRICK, -58.6, 3.7, 1.5);
    this.pushBox(this.shadowGeos, 1.85, 0.45, 1.85, TILES.SUNDIAL_STONE, -58.6, 7.25, 1.5);
    // Glowing Rotating ML Price Valuation Crystal above Villa Peak
    this.housePriceGem = new THREE.Group();
    this.housePriceGem.position.set(-54, 8.2, 1.8);
    this.addShapeMesh(
      new THREE.OctahedronGeometry(0.75, 0),
      0xfacc15,
      0,
      0,
      0,
      { emissive: 0xea580c, emissiveIntensity: 0.7, metalness: 0.5, roughness: 0.25 },
      this.housePriceGem
    );
    this.addShapeMesh(
      new THREE.TorusGeometry(1.15, 0.08, 6, 18),
      0x4ade80,
      0,
      0,
      0,
      { rx: Math.PI / 2, emissive: 0x22c55e, emissiveIntensity: 0.7 },
      this.housePriceGem
    );
    this.root.add(this.housePriceGem);
  }

  buildEastTechCampusAndCafe() {
    // 1. Hoshiko Pagoda Tea & Cyber Cafe (31, 6) - Japanese Two-Tier Upswept Pagoda Roof + Shoji Screen
    this.pushBox(this.groundGeos, 18.0, 0.18, 16.0, TILES.SIDEWALK_CURB, 31, -0.01, 10.0);
    this.pushBox(this.shadowGeos, 11.4, 4.3, 8.8, TILES.WALL_BRICK, 31, 2.15, 6.0);
    // Warm cedar timber lattice framing & backlit shoji windows
    for (const fx of [25.6, 28.0, 34.0, 36.4]) {
      this.pushBox(this.shadowGeos, 0.3, 4.3, 0.3, TILES.WOOD_WALNUT, fx, 2.15, 10.5);
    }
    this.pushBox(this.shadowGeos, 2.8, 1.9, 0.22, TILES.WINDOW_NIGHT, 28, 2.1, 10.48);
    this.pushBox(this.shadowGeos, 2.8, 1.9, 0.22, TILES.WINDOW_NIGHT, 34, 2.1, 10.48);
    this.pushBox(this.shadowGeos, 1.6, 2.6, 0.24, TILES.DOOR_WOOD, 31, 1.35, 10.48);
    // Lower sweeping Pagoda Eave Roof with upturned scarlet wing accents
    this.pushBox(this.shadowGeos, 14.2, 0.5, 11.4, TILES.METAL_DARK, 31, 4.55, 6.0);
    this.pushBox(this.shadowGeos, 15.2, 0.28, 1.2, TILES.ROOF_SHINGLE, 31, 4.88, 11.5);
    this.pushBox(this.shadowGeos, 15.2, 0.28, 1.2, TILES.ROOF_SHINGLE, 31, 4.88, 0.5);
    // Second Pagoda Upper Tea Loft + Flared Tiered Peak
    this.pushBox(this.shadowGeos, 7.6, 2.1, 5.8, TILES.WALL_CREAM, 31, 5.85, 6.0);
    this.pushBox(this.shadowGeos, 4.8, 0.9, 0.2, TILES.WINDOW_NIGHT, 31, 5.85, 8.95);
    this.pushBox(this.shadowGeos, 9.8, 0.55, 7.8, TILES.METAL_DARK, 31, 7.15, 6.0);
    this.pushBox(this.shadowGeos, 6.2, 0.55, 4.4, TILES.ROOF_SHINGLE, 31, 7.7, 6.0);
    // Rooftop Ceramic Matcha Bowl + Floating Spinning Hoshiko Star Emblem
    this.addShapeMesh(new THREE.CylinderGeometry(1.05, 0.72, 0.85, 10), 0x4ade80, 31, 8.35, 6.0);
    this.cafeEmblem = this.addShapeMesh(
      new THREE.OctahedronGeometry(0.6, 0),
      0xf472b6,
      31,
      9.75,
      6.0,
      { emissive: 0xdb2777, emissiveIntensity: 0.75 }
    );

    // Outdoor Timber Pergola Dining Terrace & Hanging Chochin Lanterns
    this.pushBox(this.shadowGeos, 10.6, 0.3, 2.4, TILES.AWNING_STRIPE, 31, 3.2, 11.6);
    for (const px of [26.2, 35.8]) {
      this.pushBox(this.shadowGeos, 0.24, 3.2, 0.24, TILES.WOOD_WALNUT, px, 1.6, 12.6);
    }
    for (const [lx, phase] of [[27.4, 0], [31.0, 2.1], [34.6, 4.2]]) {
      const lanternPivot = new THREE.Group();
      lanternPivot.position.set(lx, 3.05, 12.4);
      this.addShapeMesh(new THREE.CylinderGeometry(0.03, 0.03, 0.35, 4), 0x1e293b, 0, -0.18, 0, {}, lanternPivot);
      this.addShapeMesh(
        new THREE.CylinderGeometry(0.24, 0.2, 0.44, 8),
        0xf43f5e,
        0,
        -0.52,
        0,
        { emissive: 0xf97316, emissiveIntensity: 0.9 },
        lanternPivot
      );
      lanternPivot.userData.phase = phase;
      this.root.add(lanternPivot);
      this.cafeLanterns.push(lanternPivot);
    }
    for (const tx of [27.5, 34.5]) {
      this.pushBox(this.shadowGeos, 1.4, 0.8, 1.4, TILES.WOOD_OAK, tx, 0.45, 14.0);
      this.pushBox(this.shadowGeos, 0.24, 0.26, 0.24, TILES.SOFA_PILLOW, tx - 0.25, 0.96, 14.0);
      this.pushBox(this.shadowGeos, 0.32, 0.12, 0.32, TILES.WALL_CREAM, tx + 0.25, 0.9, 13.8);
      this.pushBox(this.shadowGeos, 2.2, 0.25, 2.2, TILES.AWNING_STRIPE, tx, 2.4, 14.0);
      this.pushBox(this.shadowGeos, 0.18, 2.0, 0.18, TILES.METAL_ACCENT, tx, 1.4, 14.0);
    }
    this.pushBox(this.shadowGeos, 3.2, 1.05, 0.9, TILES.WOOD_WALNUT, 31, 0.52, 11.1);
    this.pushBox(this.shadowGeos, 0.9, 0.65, 0.65, TILES.METAL_ACCENT, 30.2, 1.35, 11.1);

    // 2. Rescue Rover Test Arena, Helipad & Tactical Aviation Control Tower (53, -2 & 52, 8.5)
    this.pushBox(this.groundGeos, 14.0, 0.2, 14.0, TILES.LAB_TILE, 52, 0.0, 8.5);
    // Helipad 'H' Circle Apron west of tower (44.5, -2.0)
    this.addShapeMesh(
      new THREE.RingGeometry(2.1, 2.5, 16),
      0xfacc15,
      44.5,
      0.06,
      -2.0,
      { rx: -Math.PI / 2, emissive: 0xeab308, emissiveIntensity: 0.35, castShadow: false }
    );
    this.addShapeMesh(new THREE.BoxGeometry(0.32, 0.05, 2.2), 0xf8fafc, 43.9, 0.05, -2.0, { castShadow: false });
    this.addShapeMesh(new THREE.BoxGeometry(0.32, 0.05, 2.2), 0xf8fafc, 45.1, 0.05, -2.0, { castShadow: false });
    this.addShapeMesh(new THREE.BoxGeometry(1.2, 0.05, 0.32), 0xf8fafc, 44.5, 0.05, -2.0, { castShadow: false });

    // CrackWise Concrete Inspection Bridge Arch (57.5, 14.6) + Sweeping Laser Scanner Bar
    this.pushBox(this.shadowGeos, 0.9, 2.6, 1.0, TILES.SUNDIAL_STONE, 57.5, 1.3, 13.0);
    this.pushBox(this.shadowGeos, 0.9, 2.6, 1.0, TILES.SUNDIAL_STONE, 57.5, 1.3, 16.2);
    this.pushBox(this.shadowGeos, 1.0, 0.8, 4.4, TILES.SUNDIAL_STONE, 57.5, 2.9, 14.6);
    this.crackScanBeam = this.addShapeMesh(
      new THREE.BoxGeometry(0.14, 0.14, 3.0),
      0x22d3ee,
      57.5,
      1.6,
      14.6,
      { emissive: 0x06b6d4, emissiveIntensity: 1.0, castShadow: false }
    );

    // Tapered Air-Traffic Control Pylon + Cantilevered Octagonal Glass Observation Cab (53, -2)
    this.addShapeMesh(new THREE.CylinderGeometry(1.85, 2.75, 7.6, 8), 0x475569, 53, 3.8, -2.0);
    this.addShapeMesh(
      new THREE.CylinderGeometry(3.25, 2.25, 2.4, 8),
      0x38bdf8,
      53,
      8.8,
      -2.0,
      { transparent: true, opacity: 0.62, emissive: 0x0284c7, emissiveIntensity: 0.45, roughness: 0.12, metalness: 0.4 }
    );
    this.addShapeMesh(new THREE.CylinderGeometry(3.55, 3.55, 0.55, 8), 0x0f172a, 53, 10.25, -2.0);
    // Ribbed Arched UAV Hangar Tunnel Wing on east edge of tower
    this.addShapeMesh(
      new THREE.CylinderGeometry(2.3, 2.3, 4.2, 10, 1, false, 0, Math.PI),
      0x64748b,
      58.5,
      0.0,
      -2.0,
      { ry: Math.PI / 2, metalness: 0.45 }
    );

    // 360-degree Rotating Radar Dish & Red Obstruction Strobe on ATC Roof
    this.atcRadar = new THREE.Group();
    this.atcRadar.position.set(53, 10.8, -2.0);
    this.addShapeMesh(new THREE.CylinderGeometry(0.18, 0.24, 0.7, 6), 0x94a3b8, 0, 0.25, 0, {}, this.atcRadar);
    this.addShapeMesh(
      new THREE.BoxGeometry(2.8, 0.65, 0.28),
      0xe2e8f0,
      0,
      0.75,
      0,
      { metalness: 0.65, emissive: 0x38bdf8, emissiveIntensity: 0.25 },
      this.atcRadar
    );
    this.atcStrobe = this.addShapeMesh(
      new THREE.BoxGeometry(0.32, 0.32, 0.32),
      0xef4444,
      0,
      1.35,
      0,
      { emissive: 0xef4444, emissiveIntensity: 1.0 },
      this.atcRadar
    );
    this.root.add(this.atcRadar);
  }

  buildDowntownCityAndNasaDome() {
    // 1. Central City Cobblestone Fountain Plaza (0, 40)
    this.pushBox(this.groundGeos, 34.0, 0.2, 24.0, TILES.SIDEWALK_CURB, 0, -0.01, 42.0);
    this.pushBox(this.groundGeos, 16.0, 0.24, 16.0, TILES.STONE_PATH, 0, 0.02, 40.0);
    this.pushBox(this.shadowGeos, 6.2, 0.8, 6.2, TILES.SUNDIAL_STONE, 0, 0.45, 40.0);
    this.pushBox(this.groundGeos, 5.2, 0.85, 5.2, TILES.FOUNTAIN_WATER, 0, 0.5, 40.0);
    this.pushBox(this.shadowGeos, 2.2, 1.8, 2.2, TILES.SUNDIAL_STONE, 0, 1.35, 40.0);
    this.pushBox(this.shadowGeos, 1.0, 1.2, 1.0, TILES.SUNDIAL_STONE, 0, 2.6, 40.0);
    this.pushBox(this.shadowGeos, 3.2, 0.55, 0.8, TILES.WOOD_OAK, -7.5, 0.35, 40.0);
    this.pushBox(this.shadowGeos, 3.2, 0.55, 0.8, TILES.WOOD_OAK, 7.5, 0.35, 40.0);

    // 2. NASA Space Observatory Dome (-32, 45) + Shuttle Rocket Gantry (-23.5, 44.5)
    this.pushBox(this.groundGeos, 28.0, 0.2, 26.0, TILES.SIDEWALK_CURB, -36, -0.01, 43.0);
    // Circular Rotunda Base & Buttress Fins
    this.addShapeMesh(new THREE.CylinderGeometry(5.55, 5.85, 6.4, 16), 0xf1f5f9, -32, 3.2, 45.0, { roughness: 0.4 });
    this.addShapeMesh(new THREE.CylinderGeometry(5.95, 5.95, 0.65, 16), 0x0f172a, -32, 6.5, 45.0, { metalness: 0.5 });
    for (let i = 0; i < 6; i += 1) {
      const ang = (i * Math.PI * 2) / 6;
      this.addShapeMesh(
        new THREE.BoxGeometry(0.55, 6.0, 1.1),
        0xcbd5e1,
        -32 + Math.cos(ang) * 5.65,
        3.0,
        45.0 + Math.sin(ang) * 5.65,
        { ry: -ang + Math.PI / 2 }
      );
    }
    // Hemispherical Geodesic Planetarium Dome + Optical Shutter Slot + Protruding Sky Telescope
    this.addShapeMesh(
      new THREE.SphereGeometry(5.55, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.52),
      0xe2e8f0,
      -32,
      6.7,
      45.0,
      { roughness: 0.32, metalness: 0.35 }
    );
    this.addShapeMesh(
      new THREE.CylinderGeometry(0.62, 0.88, 5.2, 10),
      0x334155,
      -32,
      10.8,
      42.6,
      { rx: -0.78, metalness: 0.75, roughness: 0.2 }
    );
    this.addShapeMesh(
      new THREE.CylinderGeometry(0.52, 0.52, 0.25, 10),
      0x38bdf8,
      -32,
      12.7,
      40.75,
      { rx: -0.78, emissive: 0x0ea5e9, emissiveIntensity: 0.9 }
    );
    // Cylindrical Rocket & Steel Gantry Tower (-23.5, 44.5)
    this.pushBox(this.shadowGeos, 4.6, 0.45, 4.6, TILES.METAL_DARK, -23.0, 0.22, 44.5);
    // Lattice Gantry Tower beside pad
    this.addShapeMesh(new THREE.BoxGeometry(1.1, 7.6, 1.1), 0xdc2626, -21.2, 4.0, 44.5, { wireframe: true });
    this.addShapeMesh(new THREE.BoxGeometry(2.1, 0.24, 0.5), 0xfacc15, -22.2, 5.5, 44.5);
    // Streamlined Cylindrical Space Rocket + Twin Boosters + 4 Delta Fins
    this.addShapeMesh(new THREE.CylinderGeometry(0.75, 0.85, 5.4, 12), 0xf8fafc, -23.6, 3.6, 44.5);
    this.addShapeMesh(new THREE.ConeGeometry(0.78, 1.75, 12), 0xef4444, -23.6, 7.15, 44.5);
    for (const bx of [-24.55, -22.65]) {
      this.addShapeMesh(new THREE.CylinderGeometry(0.28, 0.32, 3.6, 8), 0xe2e8f0, bx, 2.4, 44.5);
      this.addShapeMesh(new THREE.ConeGeometry(0.29, 0.75, 8), 0xf97316, bx, 4.55, 44.5);
    }
    this.addShapeMesh(
      new THREE.CylinderGeometry(0.5, 0.65, 0.65, 10),
      0xfacc15,
      -23.6,
      0.65,
      44.5,
      { emissive: 0xf97316, emissiveIntensity: 0.9 }
    );

    // 3. HackSphere 3.0 & TinkerHub Maker Arena (-52, 44) (Cantilevered Asymmetric Esports Hall!)
    this.pushBox(this.groundGeos, 16.0, 0.2, 16.0, TILES.STONE_PATH, -52, 0.01, 42.5);
    // Octagonal Podium & Obsidian Main Stage Hall
    this.addShapeMesh(new THREE.CylinderGeometry(6.2, 6.8, 1.2, 8), 0x1e293b, -52, 0.6, 44.0);
    this.addShapeMesh(new THREE.BoxGeometry(9.8, 5.8, 9.2), 0x334155, -52, 4.1, 44.5);
    this.addShapeMesh(
      new THREE.BoxGeometry(10.3, 0.42, 9.7),
      0xa855f7,
      -52,
      7.1,
      44.5,
      { emissive: 0x9333ea, emissiveIntensity: 0.85 }
    );
    // Overhanging Cantilevered Glass Mezzanine Pod jutting north toward Plaza + Twin Diagonal Struts
    this.addShapeMesh(
      new THREE.BoxGeometry(11.4, 3.6, 10.6),
      0x0f172a,
      -52,
      9.2,
      42.6,
      { metalness: 0.55, roughness: 0.3 }
    );
    this.addShapeMesh(
      new THREE.BoxGeometry(9.6, 2.2, 0.3),
      0x38bdf8,
      -52,
      9.2,
      37.25,
      { transparent: true, opacity: 0.72, emissive: 0x0284c7, emissiveIntensity: 0.65 }
    );
    for (const sx of [-55.6, -48.4]) {
      this.addShapeMesh(
        new THREE.CylinderGeometry(0.24, 0.28, 7.6, 6),
        0xfacc15,
        sx,
        4.2,
        38.8,
        { rx: -0.28, metalness: 0.6 }
      );
    }
    this.addShapeMesh(
      new THREE.BoxGeometry(4.4, 3.0, 0.35),
      0x38bdf8,
      -52,
      2.6,
      39.8,
      { transparent: true, opacity: 0.68, emissive: 0x7c3aed, emissiveIntensity: 0.55 }
    );
    // Rooftop Spinning Golden Hackathon Trophy & Twin Sweeping Stage Spotlights
    this.hackathonTrophy = new THREE.Group();
    this.hackathonTrophy.position.set(-52, 12.8, 42.6);
    this.addShapeMesh(
      new THREE.CylinderGeometry(1.1, 0.45, 1.5, 8),
      0xfacc15,
      0,
      0.55,
      0,
      { emissive: 0xeab308, emissiveIntensity: 0.55, metalness: 0.8 },
      this.hackathonTrophy
    );
    this.addShapeMesh(
      new THREE.TorusGeometry(1.7, 0.12, 6, 20),
      0xc084fc,
      0,
      0.55,
      0,
      { rx: 0.55, emissive: 0xa855f7, emissiveIntensity: 0.8 },
      this.hackathonTrophy
    );
    this.root.add(this.hackathonTrophy);
    for (const [bx, color] of [[-55.5, 0xa855f7], [-48.5, 0x38bdf8]]) {
      const cone = this.addShapeMesh(
        new THREE.ConeGeometry(1.5, 6.2, 8),
        color,
        bx,
        14.0,
        42.6,
        { transparent: true, opacity: 0.16, emissive: color, emissiveIntensity: 0.8, castShadow: false }
      );
      cone.userData.phase = bx;
      this.hackathonBeams.push(cone);
    }

    // 4. GitHub Innovation Tower (32, 45) - Cascading Diagrid Skyscraper + Mid Sky-Garden + Gyro AI Core
    this.pushBox(this.groundGeos, 28.0, 0.2, 26.0, TILES.SIDEWALK_CURB, 42, -0.01, 44.0);
    // Lower Podium & Corner Glowing Cyan Exoskeleton Fins
    this.pushBox(this.shadowGeos, 12.0, 10.6, 12.0, TILES.BUILDING_GLASS, 32, 5.3, 45.0);
    this.pushBox(this.shadowGeos, 12.6, 0.45, 3.0, TILES.METAL_DARK, 32, 4.0, 38.2);
    for (const [fx, fz] of [[25.8, 38.8], [38.2, 38.8], [25.8, 51.2], [38.2, 51.2]]) {
      this.addShapeMesh(
        new THREE.BoxGeometry(0.45, 11.0, 0.45),
        0x38bdf8,
        fx,
        5.5,
        fz,
        { emissive: 0x0284c7, emissiveIntensity: 0.75 }
      );
    }
    // Mid-Level Sky Garden Terrace (y = 10.7) with pixel greenery
    this.pushBox(this.shadowGeos, 12.4, 0.55, 12.4, TILES.SUNDIAL_STONE, 32, 10.85, 45.0);
    for (const [tx, tz] of [[27.0, 40.0], [37.0, 40.0], [27.0, 50.0], [37.0, 50.0]]) {
      this.addShapeMesh(new THREE.BoxGeometry(1.4, 1.3, 1.4), 0x22c55e, tx, 11.75, tz);
    }
    // Upper Tapered Diagrid Tower + Crown Penthouse
    this.pushBox(this.shadowGeos, 8.6, 10.6, 8.6, TILES.BUILDING_GLASS, 32, 16.4, 45.0);
    this.pushBox(this.shadowGeos, 5.6, 2.8, 5.6, TILES.METAL_DARK, 32, 23.1, 45.0);
    // Counter-Rotating Gyroscopic AI Orbital Rings & Pulsing Octocat Beacon Spire
    this.towerGyroOuter = this.addShapeMesh(
      new THREE.TorusGeometry(2.6, 0.14, 6, 20),
      0x38bdf8,
      32,
      26.4,
      45.0,
      { rx: Math.PI / 3, emissive: 0x0284c7, emissiveIntensity: 0.8 }
    );
    this.towerGyroInner = this.addShapeMesh(
      new THREE.TorusGeometry(1.75, 0.14, 6, 18),
      0x4ade80,
      32,
      26.4,
      45.0,
      { ry: Math.PI / 4, emissive: 0x16a34a, emissiveIntensity: 0.85 }
    );
    this.addShapeMesh(
      new THREE.OctahedronGeometry(0.9, 0),
      0xf8fafc,
      32,
      26.4,
      45.0,
      { emissive: 0x38bdf8, emissiveIntensity: 0.9 }
    );
    this.addShapeMesh(new THREE.CylinderGeometry(0.16, 0.28, 4.0, 6), 0x94a3b8, 32, 28.8, 45.0);
    this.towerBeacon = this.addShapeMesh(
      new THREE.BoxGeometry(0.45, 0.45, 0.45),
      0x4ade80,
      32,
      31.0,
      45.0,
      { emissive: 0x22c55e, emissiveIntensity: 1.0 }
    );

    // 5. Standalone Resume & CV Pavilion (52, 46) - Neo-Classical Marble Rotunda with Fluted Gold Colonnade & Cupola
    this.pushBox(this.groundGeos, 18.0, 0.24, 18.0, TILES.STONE_PATH, 52, 0.01, 44.5);
    this.pushBox(this.shadowGeos, 12.6, 0.65, 12.6, TILES.SUNDIAL_STONE, 52, 0.32, 46.0);
    this.pushBox(this.shadowGeos, 9.6, 8.2, 9.6, TILES.WALL_CREAM, 52, 4.75, 46.0);
    this.pushBox(this.shadowGeos, 4.8, 3.6, 0.4, TILES.BUILDING_GLASS, 52, 2.45, 41.15);
    // 8 Cylindrical Fluted Gold-Cream Classical Pillars around Colonnade
    const pillarCoords = [
      [46.8, 40.6], [49.4, 40.6], [54.6, 40.6], [57.2, 40.6],
      [46.8, 45.8], [57.2, 45.8], [46.8, 51.2], [57.2, 51.2],
    ];
    for (const [px, pz] of pillarCoords) {
      this.addShapeMesh(new THREE.CylinderGeometry(0.34, 0.4, 8.3, 10), 0xfde68a, px, 4.8, pz, { metalness: 0.35, roughness: 0.35 });
    }
    // Classical Entablature Pediment + Translucent Gold/Emerald Skylight Cupola
    this.pushBox(this.shadowGeos, 12.0, 1.1, 12.0, TILES.TROPHY_GOLD, 52, 9.5, 46.0);
    this.addShapeMesh(
      new THREE.CylinderGeometry(3.4, 3.8, 2.0, 8),
      0xfef08a,
      52,
      11.0,
      46.0,
      { transparent: true, opacity: 0.78, emissive: 0xd97706, emissiveIntensity: 0.35 }
    );
    this.addShapeMesh(new THREE.ConeGeometry(3.7, 2.4, 8), 0xeab308, 52, 13.2, 46.0, { metalness: 0.65 });
    // Floating Golden Resume Diploma Scroll Emblem out front above Portico
    this.resumeScrollEmblem = new THREE.Group();
    this.resumeScrollEmblem.position.set(52, 6.2, 40.0);
    this.addShapeMesh(
      new THREE.CylinderGeometry(0.32, 0.32, 1.4, 10),
      0xfef9c3,
      0,
      0,
      0,
      { rz: Math.PI / 2, emissive: 0xfacc15, emissiveIntensity: 0.45 },
      this.resumeScrollEmblem
    );
    this.addShapeMesh(
      new THREE.TorusGeometry(0.38, 0.08, 6, 12),
      0xeab308,
      0,
      0,
      0,
      { ry: Math.PI / 2, emissive: 0xca8a04, emissiveIntensity: 0.6 },
      this.resumeScrollEmblem
    );
    this.root.add(this.resumeScrollEmblem);
  }

  buildNorthMunnarTeaHills() {
    // Munnar Scenic Heritage Mandapam Gazebo (0, -28) - Octagonal Kerala Pavilion + Eco Windmill
    this.addShapeMesh(new THREE.CylinderGeometry(3.4, 3.8, 0.55, 8), 0x94a3b8, 0, 0.28, -28.0);
    for (let i = 0; i < 6; i += 1) {
      const ang = (i * Math.PI * 2) / 6;
      const gx = Math.cos(ang) * 2.55;
      const gz = -28.0 + Math.sin(ang) * 2.55;
      this.addShapeMesh(new THREE.CylinderGeometry(0.18, 0.2, 3.3, 6), 0x78350f, gx, 2.15, gz);
    }
    this.addShapeMesh(new THREE.ConeGeometry(4.1, 1.75, 8), 0x991b1b, 0, 4.5, -28.0);
    this.addShapeMesh(new THREE.ConeGeometry(2.5, 1.35, 8), 0xb91c1c, 0, 5.75, -28.0);
    this.addShapeMesh(
      new THREE.SphereGeometry(0.35, 8, 6),
      0xfacc15,
      0,
      6.6,
      -28.0,
      { emissive: 0xeab308, emissiveIntensity: 0.5, metalness: 0.7 }
    );
    // Swaying warm lanterns under gazebo eaves
    for (const [lx, lz, ph] of [[-2.4, -25.8, 0], [2.4, -25.8, 2.1]]) {
      const lan = new THREE.Group();
      lan.position.set(lx, 3.65, lz);
      this.addShapeMesh(new THREE.BoxGeometry(0.28, 0.4, 0.28), 0xfbbf24, 0, -0.35, 0, { emissive: 0xf59e0b, emissiveIntensity: 0.9 }, lan);
      lan.userData.phase = ph;
      this.root.add(lan);
      this.munnarLanterns.push(lan);
    }

    // Scenic Eco-Windmill overlooking Munnar Tea Slopes (9.5, -29)
    this.addShapeMesh(new THREE.CylinderGeometry(0.45, 0.85, 5.2, 6), 0xfef3c7, 9.5, 2.6, -29.0);
    this.addShapeMesh(new THREE.ConeGeometry(0.95, 0.9, 6), 0x92400e, 9.5, 5.5, -29.0);
    this.munnarWindmill = new THREE.Group();
    this.munnarWindmill.position.set(9.5, 4.6, -28.2);
    for (let s = 0; s < 4; s += 1) {
      const sail = new THREE.Group();
      sail.rotation.z = (s * Math.PI) / 2;
      this.addShapeMesh(new THREE.BoxGeometry(0.35, 1.85, 0.08), 0xfde68a, 0.14, 1.0, 0, {}, sail);
      this.munnarWindmill.add(sail);
    }
    this.root.add(this.munnarWindmill);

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

    // Scenic Munnar Mountain Backdrop & Town Perimeter Ridges (pushed cleanly to outer bounds)
    const hills = [
      [-76, -68, 28, 11, 18],
      [-52, -70, 28, 12, 18],
      [-10, -72, 36, 14, 16],
      [28, -70, 32, 12, 18],
      [64, -68, 30, 11, 18],
      [-89, -46, 8, 7, 36],
      [89, -46, 8, 7, 36],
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

  buildVisionSafeOverpassGantry() {
    // High-clearance VisionSafe AI Highway Overpass Gantry (-16, 24) above car lanes
    this.addShapeMesh(new THREE.BoxGeometry(0.65, 5.0, 0.65), 0x334155, -16.0, 2.5, 18.1, { metalness: 0.55 });
    this.addShapeMesh(new THREE.BoxGeometry(0.65, 5.0, 0.65), 0x334155, -16.0, 2.5, 30.4, { metalness: 0.55 });
    this.addShapeMesh(new THREE.BoxGeometry(0.95, 0.65, 13.0), 0x1e293b, -16.0, 5.0, 24.25, { metalness: 0.6 });
    this.addShapeMesh(
      new THREE.BoxGeometry(1.05, 0.16, 12.6),
      0x22c55e,
      -16.0,
      4.68,
      24.25,
      { emissive: 0x16a34a, emissiveIntensity: 0.8 }
    );
    const gantrySign = this.createSignBoardMesh('VISIONSAFE AI', 'SMART ROAD SAFETY', '#22d3ee', '#090d16', 5.2, 1.05);
    gantrySign.rotation.y = Math.PI / 2;
    gantrySign.position.set(-16.0, 5.85, 24.25);
    this.root.add(gantrySign);

    for (const lz of [22.0, 26.0]) {
      this.addShapeMesh(new THREE.BoxGeometry(0.75, 0.4, 0.75), 0x0f172a, -16.0, 4.5, lz);
      const beam = this.addShapeMesh(
        new THREE.ConeGeometry(1.1, 3.2, 8),
        0x38bdf8,
        -16.0,
        2.9,
        lz,
        { transparent: true, opacity: 0.14, emissive: 0x0ea5e9, emissiveIntensity: 0.7, castShadow: false }
      );
      beam.userData.phase = lz;
      this.visionScanCones.push(beam);
    }
  }

  buildExpandedDistrictsAndHarbor() {
    // 1. IYAL Rust Edge-AI & IoT Foundry (-78, 2) -> Mohilc/IYAL_model
    this.pushBox(this.groundGeos, 16.0, 0.18, 16.0, TILES.SIDEWALK_CURB, -78.0, -0.01, 2.0);
    this.addShapeMesh(new THREE.BoxGeometry(11.6, 0.7, 10.6), 0x1e293b, -78.0, 0.35, 2.0);
    this.addShapeMesh(new THREE.BoxGeometry(10.6, 4.4, 9.2), 0x0f172a, -78.0, 2.9, 2.0, { roughness: 0.42, metalness: 0.4 });
    this.addShapeMesh(new THREE.BoxGeometry(11.2, 0.8, 9.8), 0xea580c, -78.0, 5.3, 2.0, { roughness: 0.35, metalness: 0.45 });
    for (let i = -3; i <= 3; i += 2) {
      this.addShapeMesh(new THREE.BoxGeometry(0.45, 3.6, 9.7), 0xf97316, -78.0 + i * 1.25, 2.8, 2.0);
    }
    this.addShapeMesh(new THREE.BoxGeometry(5.6, 2.6, 0.28), 0x38bdf8, -78.0, 2.7, 6.72, {
      transparent: true,
      opacity: 0.36,
      emissive: 0x0284c7,
      emissiveIntensity: 0.4,
    });
    this.iyalCore = this.addShapeMesh(new THREE.OctahedronGeometry(1.05, 0), 0xfb923c, -78.0, 7.4, 2.0, {
      emissive: 0xea580c,
      emissiveIntensity: 0.75,
    });
    this.iyalRing = this.addShapeMesh(new THREE.TorusGeometry(1.65, 0.12, 8, 20), 0x38bdf8, -78.0, 7.4, 2.0, {
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.65,
    });
    this.addShapeMesh(new THREE.BoxGeometry(1.6, 1.1, 1.4), 0x334155, -73.8, 6.1, -1.2);
    this.addShapeMesh(new THREE.CylinderGeometry(0.08, 0.08, 2.8, 6), 0x94a3b8, -73.8, 7.8, -1.2);
    this.addShapeMesh(new THREE.SphereGeometry(0.22, 8, 8), 0x22c55e, -73.8, 9.25, -1.2, {
      emissive: 0x22c55e,
      emissiveIntensity: 0.9,
    });
    const iyalSign = this.createSignBoardMesh('IYAL_model · RUST AI', 'ON-DEVICE LLM + ESP32', '#fb923c', '#090d16', 5.2, 1.15);
    iyalSign.position.set(-78.0, 4.35, 7.15);
    this.root.add(iyalSign);

    // 2. CodeHut Python & ML Study Campus (-78, 44) -> code-hut-py, yuva-intern
    this.pushBox(this.groundGeos, 16.0, 0.18, 16.0, TILES.SIDEWALK_CURB, -78.0, -0.01, 44.0);
    this.addShapeMesh(new THREE.BoxGeometry(11.4, 0.6, 10.6), 0x475569, -78.0, 0.3, 44.0);
    this.addShapeMesh(new THREE.BoxGeometry(10.2, 4.6, 9.2), 0x1e3a8a, -78.0, 2.9, 44.0);
    this.addShapeMesh(new THREE.ConeGeometry(6.8, 2.8, 4), 0xd97706, -78.0, 6.6, 44.0, { ry: Math.PI / 4 });
    this.addShapeMesh(new THREE.BoxGeometry(8.2, 2.0, 0.2), 0xfef08a, -78.0, 2.6, 48.68, {
      emissive: 0xfacc15,
      emissiveIntensity: 0.35,
    });
    this.addShapeMesh(new THREE.BoxGeometry(8.2, 2.0, 0.2), 0xfef08a, -78.0, 2.6, 39.32, {
      emissive: 0xfacc15,
      emissiveIntensity: 0.35,
    });
    this.codeHutHelix = new THREE.Group();
    this.codeHutHelix.position.set(-78.0, 9.2, 44.0);
    this.addShapeMesh(new THREE.BoxGeometry(1.1, 1.1, 1.1), 0x38bdf8, -0.45, 0.4, 0, { emissive: 0x0284c7, emissiveIntensity: 0.6 }, this.codeHutHelix);
    this.addShapeMesh(new THREE.BoxGeometry(1.1, 1.1, 1.1), 0xfacc15, 0.45, -0.4, 0, { emissive: 0xeab308, emissiveIntensity: 0.6 }, this.codeHutHelix);
    this.root.add(this.codeHutHelix);
    const codeHutSign = this.createSignBoardMesh('CODEHUT ACADEMY', 'PYTHON · YUVA INTERN · ML', '#38bdf8', '#090d16', 5.2, 1.15);
    codeHutSign.position.set(-78.0, 4.35, 39.0);
    codeHutSign.rotation.y = Math.PI;
    this.root.add(codeHutSign);

    // 3. Agentic Cloud Citadel (+78, 2) -> MeiyonPersonalAI, AgenticEmail, Elrics-Task
    this.pushBox(this.groundGeos, 16.0, 0.18, 16.0, TILES.SIDEWALK_CURB, 78.0, -0.01, 2.0);
    this.addShapeMesh(new THREE.BoxGeometry(11.6, 0.6, 10.6), 0x1e293b, 78.0, 0.3, 2.0);
    this.addShapeMesh(new THREE.BoxGeometry(4.0, 8.0, 8.2), 0x312e81, 74.6, 4.5, 2.0, { metalness: 0.45, roughness: 0.3 });
    this.addShapeMesh(new THREE.BoxGeometry(4.0, 8.0, 8.2), 0x312e81, 81.4, 4.5, 2.0, { metalness: 0.45, roughness: 0.3 });
    this.addShapeMesh(new THREE.BoxGeometry(10.8, 1.4, 4.8), 0x6d28d9, 78.0, 6.2, 2.0, {
      emissive: 0x7c3aed,
      emissiveIntensity: 0.4,
    });
    this.agenticCore = this.addShapeMesh(new THREE.IcosahedronGeometry(1.2, 0), 0xe879f9, 78.0, 9.4, 2.0, {
      emissive: 0xc026d3,
      emissiveIntensity: 0.85,
    });
    const agenticSign = this.createSignBoardMesh('AGENTIC CLOUD HUB', 'MEIYON AI · AGENTIC EMAIL', '#e879f9', '#0f172a', 5.4, 1.15);
    agenticSign.position.set(78.0, 4.35, 7.2);
    this.root.add(agenticSign);

    // 4. Southern Eco Harbor Bay, Timber Pier, Striped Lighthouse & Sailboats (0, 66..92)
    this.pushBox(this.groundGeos, 192.0, 0.45, 28.0, TILES.FOUNTAIN_WATER, 0, -0.25, 80.0);
    this.pushBox(this.groundGeos, 192.0, 0.36, 3.6, TILES.STONE_PATH, 0, -0.02, 64.8);
    this.pushBox(this.groundGeos, 9.6, 0.34, 21.0, TILES.WOOD_OAK, 0, 0.01, 74.0);
    for (const px of [-4.4, 4.4]) {
      for (const pz of [68, 74, 80, 84]) {
        this.addShapeMesh(new THREE.CylinderGeometry(0.24, 0.28, 1.4, 6), 0x78350f, px, 0.35, pz);
        this.addShapeMesh(new THREE.BoxGeometry(0.32, 0.28, 0.32), 0xfacc15, px, 1.1, pz, { emissive: 0xeab308, emissiveIntensity: 0.55 });
      }
    }
    this.addShapeMesh(new THREE.CylinderGeometry(2.0, 2.3, 1.2, 10), 0x475569, 0, 0.6, 78.0);
    const lhStripes = [
      { y: 2.0, h: 1.8, r1: 1.65, r2: 1.8, color: 0xf8fafc },
      { y: 3.8, h: 1.8, r1: 1.48, r2: 1.65, color: 0xdc2626 },
      { y: 5.6, h: 1.8, r1: 1.32, r2: 1.48, color: 0xf8fafc },
      { y: 7.4, h: 1.8, r1: 1.15, r2: 1.32, color: 0xdc2626 },
    ];
    for (const s of lhStripes) {
      this.addShapeMesh(new THREE.CylinderGeometry(s.r1, s.r2, s.h, 12), s.color, 0, s.y, 78.0);
    }
    this.addShapeMesh(new THREE.CylinderGeometry(1.4, 1.2, 0.35, 12), 0x0f172a, 0, 8.5, 78.0);
    this.addShapeMesh(new THREE.CylinderGeometry(1.05, 1.05, 1.3, 10), 0xfef08a, 0, 9.3, 78.0, {
      transparent: true,
      opacity: 0.78,
      emissive: 0xfacc15,
      emissiveIntensity: 0.9,
    });
    this.addShapeMesh(new THREE.ConeGeometry(1.45, 1.2, 10), 0xb91c1c, 0, 10.55, 78.0);
    this.lighthousePivot = new THREE.Group();
    this.lighthousePivot.position.set(0, 9.3, 78.0);
    this.addShapeMesh(
      new THREE.ConeGeometry(2.6, 15.0, 10),
      0xfef08a,
      7.5,
      0,
      0,
      { rz: Math.PI / 2, transparent: true, opacity: 0.16, emissive: 0xfde047, emissiveIntensity: 0.8, castShadow: false },
      this.lighthousePivot
    );
    this.root.add(this.lighthousePivot);
    const harborSign = this.createSignBoardMesh('ECO-LAUNCH HARBOR', 'WATERFRONT & LIGHTHOUSE', '#38bdf8', '#082f49', 4.6, 1.05);
    harborSign.position.set(0, 3.6, 74.6);
    this.root.add(harborSign);

    for (const [bx, bz, sailColor, phase] of [[-22, 77, 0x38bdf8, 0], [24, 79, 0xf43f5e, 1.8]]) {
      const boat = new THREE.Group();
      boat.position.set(bx, 0.25, bz);
      this.addShapeMesh(new THREE.BoxGeometry(2.6, 0.9, 5.2), 0xf8fafc, 0, 0.35, 0, {}, boat);
      this.addShapeMesh(new THREE.BoxGeometry(2.2, 0.3, 4.4), 0x92400e, 0, 0.85, 0, {}, boat);
      this.addShapeMesh(new THREE.CylinderGeometry(0.1, 0.12, 4.6, 6), 0x78350f, 0, 3.1, 0, {}, boat);
      this.addShapeMesh(new THREE.BoxGeometry(0.12, 3.6, 2.4), sailColor, 0.08, 3.2, -0.3, { emissive: sailColor, emissiveIntensity: 0.18 }, boat);
      boat.userData.baseY = 0.25;
      boat.userData.phase = phase;
      this.root.add(boat);
      this.harborBoats.push(boat);
    }

    // 5. Northern Scenic Pine Wind Ridge Lookout (-36, -64)
    this.pushBox(this.groundGeos, 7.4, 0.22, 7.4, TILES.STONE_PATH, -36.0, 0.04, -64.0);
    this.addShapeMesh(new THREE.CylinderGeometry(2.6, 2.9, 0.55, 8), 0x64748b, -36.0, 0.28, -64.0);
    for (let i = 0; i < 4; i += 1) {
      const ax = i < 2 ? -37.8 : -34.2;
      const az = i % 2 === 0 ? -65.8 : -62.2;
      this.addShapeMesh(new THREE.CylinderGeometry(0.16, 0.18, 3.0, 6), 0x78350f, ax, 2.0, az);
    }
    this.addShapeMesh(new THREE.BoxGeometry(4.8, 0.4, 4.8), 0x9a3412, -36.0, 3.65, -64.0);
    const northLookSign = this.createSignBoardMesh('NORTH WIND RIDGE', 'SCENIC TRAIL & ECO TURBINE', '#4ade80', '#090d16', 4.4, 1.0);
    northLookSign.position.set(-36.0, 2.6, -60.5);
    this.root.add(northLookSign);

    this.addShapeMesh(new THREE.CylinderGeometry(0.32, 0.58, 9.0, 8), 0xf8fafc, -27.0, 4.5, -64.0);
    this.northTurbine = new THREE.Group();
    this.northTurbine.position.set(-27.0, 8.9, -63.4);
    for (let b = 0; b < 3; b += 1) {
      const blade = new THREE.Group();
      blade.rotation.z = (b * Math.PI * 2) / 3;
      this.addShapeMesh(new THREE.BoxGeometry(0.32, 3.2, 0.08), 0xe2e8f0, 0, 1.65, 0, {}, blade);
      this.northTurbine.add(blade);
    }
    this.root.add(this.northTurbine);
  }

  buildBusStopShelters() {
    const steelMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.65, roughness: 0.35, flatShading: true });
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.38,
      roughness: 0.1,
      metalness: 0.2,
      flatShading: true,
    });
    const benchMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.72, flatShading: true });
    const busBlueMat = new THREE.MeshStandardMaterial({
      color: 0x0284c7,
      emissive: 0x0369a1,
      emissiveIntensity: 0.38,
      roughness: 0.4,
      flatShading: true,
    });
    const busGoldMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xeab308,
      emissiveIntensity: 0.45,
      roughness: 0.35,
      flatShading: true,
    });
    const curbMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.85, flatShading: true });

    for (const stop of BUS_STOPS) {
      const g = new THREE.Group();
      g.userData.triggerId = stop.triggerId;
      g.position.set(stop.x, 0, stop.z);
      if (stop.facing < 0) g.rotation.y = Math.PI;

      const pad = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.14, 1.5), curbMat);
      pad.position.set(0, 0.07, 0);
      pad.receiveShadow = true;

      const yellowEdge = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.15, 0.22), busGoldMat);
      yellowEdge.position.set(0, 0.075, 0.64);

      const postL = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.5, 0.16), steelMat);
      postL.position.set(-1.65, 1.32, -0.45);
      const postM = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.5, 0.16), steelMat);
      postM.position.set(0, 1.32, -0.45);
      const postR = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.5, 0.16), steelMat);
      postR.position.set(1.65, 1.32, -0.45);

      const glassBack = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.0, 0.08), glassMat);
      glassBack.position.set(0, 1.35, -0.45);

      const roof = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.18, 1.4), steelMat);
      roof.position.set(0, 2.58, 0.05);
      roof.castShadow = true;
      const roofTrim = new THREE.Mesh(new THREE.BoxGeometry(3.86, 0.1, 1.46), busBlueMat);
      roofTrim.position.set(0, 2.66, 0.05);

      const bench = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.42, 0.5), benchMat);
      bench.position.set(-0.35, 0.35, -0.05);
      bench.castShadow = true;

      const mapBoard = this.createSignBoardMesh('BUS STOP', stop.name.slice(0, 20), '#38bdf8', '#090d16', 2.4, 0.72);
      mapBoard.position.set(0, 3.1, 0.08);

      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 2.9, 6), steelMat);
      pole.position.set(1.9, 1.45, 0.3);
      const badge = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.56, 0.12), busBlueMat);
      badge.position.set(1.9, 2.75, 0.3);
      const beacon = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.18, 0.24), busGoldMat);
      beacon.position.set(1.9, 3.12, 0.3);

      const bin = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.68, 0.42), steelMat);
      bin.position.set(-1.9, 0.44, 0.1);

      g.add(pad, yellowEdge, postL, postM, postR, glassBack, roof, roofTrim, bench, mapBoard, pole, badge, beacon, bin);
      this.root.add(g);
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
      groundMesh.userData.isGround = true;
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

    // 3. NASA Observatory Rotating Satellite Dish + Ringed Orbiting Exoplanet
    this.nasaDish = new THREE.Group();
    this.nasaDish.position.set(-29.5, 11.4, 48.2);
    const dish = new THREE.Mesh(
      new THREE.BoxGeometry(2.4, 0.45, 1.6),
      this.getMat(0xe2e8f0, { metalness: 0.7, roughness: 0.25 })
    );
    dish.rotation.x = 0.45;
    this.nasaDish.add(dish);
    this.root.add(this.nasaDish);

    this.orbitPlanet = new THREE.Group();
    this.addShapeMesh(
      new THREE.SphereGeometry(0.62, 10, 8),
      0x38bdf8,
      0,
      0,
      0,
      { emissive: 0x0284c7, emissiveIntensity: 0.55 },
      this.orbitPlanet
    );
    this.addShapeMesh(
      new THREE.TorusGeometry(1.08, 0.12, 6, 18),
      0xfde047,
      0,
      0,
      0,
      { rx: 1.15, ry: 0.35, emissive: 0xeab308, emissiveIntensity: 0.45 },
      this.orbitPlanet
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
    if (typeof document === 'undefined') return null;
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
    const frameMat = this.getMat(0x1e293b, { roughness: 0.45, metalness: 0.3 });
    const housing = new THREE.Mesh(new THREE.BoxGeometry(width, height, 0.14), frameMat);
    housing.castShadow = true;
    group.add(housing);

    const tex = this.makeSignTexture(title, sub, accentColor, bgColor);
    if (tex) {
      const faceMat = new THREE.MeshBasicMaterial({ map: tex });
      const frontFace = new THREE.Mesh(new THREE.PlaneGeometry(width - 0.08, height - 0.08), faceMat);
      frontFace.position.z = 0.08;
      const backFace = new THREE.Mesh(new THREE.PlaneGeometry(width - 0.08, height - 0.08), faceMat);
      backFace.position.z = -0.08;
      backFace.rotation.y = Math.PI;
      group.add(frontFace, backFace);
    }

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
      { title: 'HOUSE-PRICE ML VILLA', sub: 'FLASK PRICE PREDICTOR', x: -54, y: 2.5, z: 7.4, color: '#facc15' },
      { title: 'AGRIVISION BIO-DOME', sub: 'CROP AI & SILO LAB', x: -34, y: 2.3, z: -3.2, color: '#22c55e' },
      { title: 'MUNNAR MANDAPAM', sub: 'EARTH BLOOM HILLS', x: 0, y: 3.9, z: -24.5, color: '#4ade80' },
      { title: 'HOSHIKO PAGODA CAFE', sub: 'HOSHIKO · FOOD STORIES', x: 31, y: 5.5, z: 10.9, color: '#f472b6' },
      { title: 'RESCUE ROVER & ATC', sub: 'ESP32 · CRACKWISE AI', x: 49, y: 2.5, z: 2.5, color: '#facc15' },
      { title: 'NASA OBSERVATORY', sub: 'LOOPTROOP ROCKET 2025', x: -32, y: 2.8, z: 38.6, color: '#38bdf8' },
      { title: 'HACKSPHERE ARENA', sub: 'HACKATHONS · FOSS BOT', x: -52, y: 3.4, z: 37.3, color: '#c084fc' },
      { title: 'GITHUB TOWER · REPOS', sub: 'PORTFOLIO & MEIYON AI', x: 32, y: 4.5, z: 38.2, color: '#38bdf8' },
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
    const resumeFacade = this.createSignBoardMesh('RESUME & CV ROTUNDA', 'SEPARATE CAREER HALL [E]', '#facc15', '#172554', 4.8, 1.15);
    resumeFacade.position.set(52.0, 4.6, 40.2);
    const resumeRoofSign = this.createSignBoardMesh('MOHIL C RESUME', 'CV & VERIFIED PROJECTS', '#ffffff', '#0f172a', 5.4, 1.1);
    resumeRoofSign.position.set(52.0, 11.4, 40.2);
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

      if (c.dir > 0 && c.group.position.x > 88) c.group.position.x = -88;
      if (c.dir < 0 && c.group.position.x < -88) c.group.position.x = 88;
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
        -32 + Math.cos(elapsed * 0.9) * 7.2,
        14.6 + Math.sin(elapsed * 1.3) * 0.65,
        45 + Math.sin(elapsed * 0.9) * 7.2
      );
      this.orbitPlanet.rotation.y = elapsed * 1.2;
    }

    // Project Building Animated 3D Expressions
    if (this.agriTurbine) {
      this.agriTurbine.rotation.z = -elapsed * 2.8;
    }
    if (this.agriSolarPanel) {
      this.agriSolarPanel.rotation.y = Math.sin(elapsed * 0.45) * 0.5;
    }
    if (this.housePriceGem) {
      this.housePriceGem.rotation.y = elapsed * 1.6;
      this.housePriceGem.position.y = 8.2 + Math.sin(elapsed * 2.2) * 0.25;
    }
    if (this.cafeEmblem) {
      this.cafeEmblem.rotation.y = elapsed * 1.5;
      this.cafeEmblem.position.y = 9.75 + Math.sin(elapsed * 2.5) * 0.2;
    }
    for (const lan of this.cafeLanterns) {
      lan.rotation.z = Math.sin(elapsed * 2.4 + lan.userData.phase) * 0.14;
      lan.rotation.x = Math.cos(elapsed * 1.9 + lan.userData.phase) * 0.08;
    }
    if (this.atcRadar) {
      this.atcRadar.rotation.y = elapsed * 1.65;
    }
    if (this.atcStrobe) {
      this.atcStrobe.visible = Math.sin(elapsed * 6.5) > 0;
    }
    if (this.crackScanBeam) {
      this.crackScanBeam.position.y = 1.4 + Math.sin(elapsed * 3.0) * 1.15;
    }
    if (this.hackathonTrophy) {
      this.hackathonTrophy.rotation.y = elapsed * 1.35;
      this.hackathonTrophy.position.y = 12.8 + Math.sin(elapsed * 2.0) * 0.28;
    }
    for (const beam of this.hackathonBeams) {
      beam.rotation.z = Math.sin(elapsed * 1.3 + beam.userData.phase) * 0.35;
    }
    if (this.towerGyroOuter && this.towerGyroInner) {
      this.towerGyroOuter.rotation.y = elapsed * 1.1;
      this.towerGyroOuter.rotation.x = Math.PI / 3 + Math.sin(elapsed * 0.7) * 0.25;
      this.towerGyroInner.rotation.z = -elapsed * 1.5;
    }
    if (this.towerBeacon) {
      this.towerBeacon.visible = Math.sin(elapsed * 4.5) > -0.2;
    }
    if (this.resumeScrollEmblem) {
      this.resumeScrollEmblem.rotation.y = elapsed * 1.25;
      this.resumeScrollEmblem.position.y = 6.2 + Math.sin(elapsed * 2.3) * 0.22;
    }
    if (this.munnarWindmill) {
      this.munnarWindmill.rotation.z = -elapsed * 1.9;
    }
    for (const lan of this.munnarLanterns) {
      lan.rotation.z = Math.sin(elapsed * 2.1 + lan.userData.phase) * 0.12;
    }
    for (const cone of this.visionScanCones) {
      cone.rotation.z = Math.sin(elapsed * 2.2 + cone.userData.phase) * 0.24;
    }
    if (this.iyalCore && this.iyalRing) {
      this.iyalCore.rotation.y = elapsed * 1.4;
      this.iyalCore.position.y = 7.4 + Math.sin(elapsed * 2.4) * 0.24;
      this.iyalRing.rotation.x = Math.PI / 3 + Math.sin(elapsed * 0.8) * 0.3;
      this.iyalRing.rotation.y = -elapsed * 1.1;
    }
    if (this.codeHutHelix) {
      this.codeHutHelix.rotation.y = elapsed * 1.3;
      this.codeHutHelix.position.y = 9.2 + Math.sin(elapsed * 2.1) * 0.2;
    }
    if (this.agenticCore) {
      this.agenticCore.rotation.y = elapsed * 1.5;
      this.agenticCore.position.y = 9.4 + Math.cos(elapsed * 2.2) * 0.22;
    }
    if (this.lighthousePivot) {
      this.lighthousePivot.rotation.y = elapsed * 0.9;
    }
    if (this.northTurbine) {
      this.northTurbine.rotation.z = -elapsed * 2.1;
    }
    for (const boat of this.harborBoats) {
      boat.position.y = boat.userData.baseY + Math.sin(elapsed * 1.8 + boat.userData.phase) * 0.14;
      boat.rotation.z = Math.sin(elapsed * 1.5 + boat.userData.phase) * 0.05;
    }

    // Smart VisionSafe traffic signal updated above
  }
}

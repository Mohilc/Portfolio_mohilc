<div align="center">

# MOHILC.3D — Interactive 3D Pixel-Art Open-World Portfolio

[![Live Site](https://img.shields.io/badge/LIVE_DEMO-mohilc.me-38bdf8?style=for-the-badge&logo=githubpages&logoColor=white)](https://mohilc.me/)
[![Three.js](https://img.shields.io/badge/Three.js-r172-facc15?style=for-the-badge&logo=threedotjs&logoColor=090d16)](https://threejs.org/)
[![Vite](https://img.shields.io/badge/Vite-6.x-646cff?style=for-the-badge&logo=vite&logoColor=white)](https://vitejs.dev/)
[![Vitest](https://img.shields.io/badge/Vitest-34_Tests_Passing-22c55e?style=for-the-badge&logo=vitest&logoColor=white)](./tests)

Explore **Mohil C's** AI, Computer Vision, UAV Robotics, and Full-Stack GitHub projects inside a playable **3D isometric pixel-art open world** — walk, jump, customize your avatar, pilot an indoor/outdoor RC drone, ride a bicycle/motorbike/taxi outdoors, and inspect live GitHub repositories in real time.

**[Launch Live 3D Portfolio →](https://mohilc.me/)** · **[GitHub (@Mohilc)](https://github.com/Mohilc)** · **[LinkedIn](https://www.linkedin.com/in/mohil-c-469955292)**

![MOHILC.3D Open-World Hero Banner](./docs/images/portfolio-hero-banner.png)

</div>

---

## World Districts & Unique Project Buildings

Every landmark in the 3D city is custom-modeled with distinct architecture and animated details, wired directly to verified GitHub repositories:

![MOHILC.3D Architectural World and Project Districts](./docs/images/world-districts-showcase.png)

| District / Building | Architectural Design | Mapped GitHub Projects & Features |
| :--- | :--- | :--- |
| **Smart Homestead (4 Cutaway Rooms)** | Wall-cutaway villa with Study bookshelves, AI Lab workbench & arm, Lounge hearth, Neon Arcade, 3D Onam Pookalam & Koi pond | `Portfolio_mohilc`, `mohil-c-mbc-pookalam-24`, `deeplearning`, `chatbotgemini`, Git Snake & Crack Scanner |
| **NASA Space Observatory & Launchpad** | Geodesic hemisphere planetarium dome, angled skyward telescope, ringed orbiting exoplanet & red-white rocket gantry | `looptroopnasa2025`, `nasa-project` |
| **GitHub Innovation Tower** | Triple-setback glass diagrid skyscraper with cyan mullions, mid-level sky-garden terrace & counter-rotating gyro AI core | `Portfolio_mohilc`, `meiyonpersonalai`, `agenticemail`, `elrics-task`, `professional` |
| **Standalone Resume & CV Pavilion** | Neo-classical colonnade rotunda with 8 golden pillars, skylight cupola & rotating diploma emblem | Dedicated Resume Hall: PDF/TXT/MD upload, inline PDF viewer, editable CV copy & verified repo links |
| **AgriVision Bio-Dome & Silo** | Ribbed translucent vault greenhouse, UV hydroponic crop beds, grain silo wind turbine & solar tracker | `AgriVision-AI-Crop-Damage-Intelligence-Farmer-Assistant`, `earth-bloom-web` |
| **Hoshiko Pagoda Tea Cafe** | Two-tier Japanese pagoda roof, glowing shoji lattice windows, outdoor pergola & swaying red Chochin lanterns | `Hoshiko`, `Hoshiko-CORP`, `food-order`, `Team_Protein` |
| **Rescue Rover Arena & ATC Tower** | Tapered concrete control pylon, octagonal glass observation cab, 360° radar dish, Helipad `H` & CrackWise laser bridge | `resucerovermain`, `crackwise-ai`, `VisionSafeAIRoadAssistant`, `miniprojectmain` |
| **House-Price ML Villa** | Swiss terracotta A-frame gable villa, smoking brick chimney, front veranda steps & levitating `$` crystal | `house-price-flask-magic`, `Price-Predictor-`, `ml-project` |
| **HackSphere 3.0 Maker Arena** | Cantilevered neon esports studio braced by diagonal struts, spotlight cones & spinning rooftop trophy | `-HackSphere3.0hackathon`, `UselessProjectmbccet`, `uselesss7`, `fossmbccet_bot`, `tinkerhub` |
| **IYAL Rust Edge-AI & IoT Foundry** | Rust-orange industrial pavilion with cooling fins, spinning AVX2 tensor core & rooftop ESP32 antenna mast | `IYAL_model`, `meiyonpersonalai`, `Portfolio_mohilc`, `miniprojectmain` |
| **CodeHut Python & Study Campus** | Slate-amber academy with rotating dual Python helix spire & lecture courtyard benches | `code-hut-py`, `yuva-intern`, `studymaterialml-ai`, `intershipproject`, `mini-project2` |
| **Agentic Cloud Citadel** | Twin indigo server towers linked by illuminated violet skybridge arch & floating holographic core | `meiyonpersonalai`, `agenticemail`, `elrics-task`, `cynexai`, `echo-render-boost` |
| **Eco-Launch Harbor & Lighthouse** | Southern coastal bay, wooden boardwalk pier, 360° sweeping striped lighthouse & bobbing sailboats | `eco-launch-website-craft`, `earth-bloom-web`, `munnarproject` |
| **VisionSafe AI Smart Gantry & Munnar Ridge** | High-clearance highway overpass with sweeping LIDAR scan cones + Kerala tea-hill Mandapam, windmills & North Ridge lookout | `VisionSafeAIRoadAssistant`, `VisionAidAISafetygent`, `munnar`, `munnarproject` |
| **Social, Contact & 9-Stop Bus Shelters** | Red vintage Phone Booth, GitHub/LinkedIn kiosks & 9 steel-and-glass illuminated City Express Bus Shelters | Direct email (`mohilc24@gmail.com`), live GitHub stats & 9-stop transit |

---

## Core Interactive Features

- **Custom 3D Pixel-Art Rendering Engine**: Built from scratch on `Three.js` (`PixelRenderer`, `OrthoCameraRig`, `LightingSystem`) with procedural PBR pixel-art atlases (albedo, tangent-space normal maps, roughness/metalness, and night emissive maps), adaptive shadows, and **Day / Sunset / Night** lighting with dynamic clouds and stars.
- **Manual RC Drone Flight (`[F]`)**: Grab the handheld RC controller inside the AI Lab or anywhere outdoors to pilot the 3D quadcopter with 6-axis movement, altitude controls (`Space` / `Shift`), dynamic ground target ring, and mid-air interactive station scanning.
- **Male & Female Avatar Customizer (`[C]`)**: Switch freely between Male & Female 3D silhouettes, 4 outfit styles (casual, skirt, tunic, hoodie), 8 hairstyles (including long waves, ponytail, pigtails, bob, spiky), accessories, and live front+back preview across every camera view.
- **Outdoor Transit (`🚌 City Bus`, `🚖 Taxi`, `🚲 Cycle`, `🏍 Motorbike`)**: Ride the autonomous 9-stop **Mohil Express City Bus** connecting every district and stop shelter across the expanded `184×172` open world, hail a Yellow Taxi (`[T]`), pedal the West Dock bicycle, or drive the East Bay motorbike (all strictly outdoors via `HOUSE_NO_VEHICLE_ZONE`).
- **Screen-Native Mobile & Multi-Screen HUD**: Collapsible **Top-Left Menu Launcher** and **Top-Right Animated Radar Map**, Right-Side Quick Controls Rail (`⚙`, `↻` 90° orbit, `📷` camera view, rides, sky, zoom, audio), direct **Tap-to-Walk / Tap-Objects-to-Open / 360° Swipe Orbit & Pinch Zoom** on touch devices (zero blocking joystick or redundant open buttons), and zero-overlap collision-aware sizing across desktop, tablet, compact mobile, and landscape screens.
- **Playable Retro Mini-Games & Audio**: Play **Git Contribution Snake** and **Drone Crack Scanner** right inside drawers, powered by a built-in Web Audio 8-bit synthesizer (`soundService.js`).
- **Live GitHub Portfolio Switcher (`[G]`)**: Syncs repositories, READMEs, profile details, and language breakdowns via the GitHub REST API with `localStorage` caching and an offline curated snapshot fallback. Supports URL query overrides (`?user=<github_user>&repo=<featured_repo>`).

---

## Controls & Shortcuts

| Key / Input | Action |
| :--- | :--- |
| **`W A S D` / Arrow Keys** (or Touch Stick) | Walk, drive vehicle, or steer flying drone |
| **`E`** (or Click `[OPEN]`) | Open highlighted building / interactive station drawer |
| **`Space`** | Jump on foot · Ring bell / honk horn on ride · Ascend in drone |
| **`Shift`** | Descend in drone pilot mode |
| **`F`** | Toggle 3D RC Drone flight (or dismount current vehicle) |
| **`T`** | Open City Taxi dispatch & pick outdoor destination |
| **`H`** | Trigger bicycle bell or motorbike / taxi horn |
| **`B`** | Toggle Full Interactive World Atlas Map |
| **`1` – `9`, `0`** | Quick teleport across all 10 districts (`0` = Resume & CV Hall) |
| **`V`** / **`L`** / **`P`** | Cycle Camera (`ISO` ↔ `1ST-P`) · Lighting (`DAY` / `SUNSET` / `NIGHT`) · Pixel Scale (`1X`–`4X`) |
| **`C`** / **`G`** / **`M`** | Open Avatar Customizer · GitHub Connector · Toggle 8-Bit Sound |
| **`Q` / `R`** or **`Shift + Drag`** | Orbit isometric camera angle |
| **`Esc`** | Close active modal, drawer, menu, drone mode, or dismount ride |

---

## Project Architecture

```text
Portfolio_mohilc/
├── .github/workflows/
│   └── deploy.yml                # Automated Vitest + Vite build & GitHub Pages deploy
├── docs/images/                  # README hero & architectural showcase artwork
├── public/
│   ├── CNAME                     # Custom domain configuration (mohilc.me)
│   └── favicon.svg               # Pixel portfolio favicon
├── src/
│   ├── main.js                   # App entrypoint, input loop & system orchestration
│   ├── engine/
│   │   ├── PixelRenderer.js      # Three.js WebGLRenderer, ACESFilmic & dynamic pixelScale
│   │   ├── OrthoCameraRig.js     # Responsive isometric & pointer-lock 1st-person camera
│   │   ├── TextureAtlas.js       # 8x8 procedural PBR albedo/normal/roughness/emissive atlas
│   │   ├── LightingSystem.js     # Day/Sunset/Night presets, adaptive shadows, sky & stars
│   │   ├── PhysicsSystem.js      # Gravity, jump impulse, stairs/ground elevation & props
│   │   ├── DroneController.js    # Manual 3D UAV drone flight controller & lab pad recall
│   │   ├── VehicleSystem.js      # Cycle, Motorbike & outdoor autonomous Taxi routing
│   │   └── ObjectPool.js         # Zero-GC ObjectPool & pooled particle emitters
│   ├── world/
│   │   ├── HouseData.js          # World bounds, rooms, colliders, no-vehicle zone & triggers
│   │   ├── HouseBuilder.js       # 4-room cutaway house, Pookalam, Koi pond & interior anims
│   │   ├── CityBuilder.js        # 10+ unique themed project buildings & road network
│   │   ├── AvatarBuilder.js      # Customizable 3D pixel avatar, eye blinks & expressions
│   │   ├── WorldEntities.js      # Dogs, birds, butterflies, walking citizens & helper bot
│   │   ├── TriggerSystem.js      # Proximity detection & pooled 3D floating markers/labels
│   │   └── WorldPopulator.js     # Populates bookshelves, porch signage & framed portraits
│   ├── ui/
│   │   ├── HudController.js      # Single-button top HUD, side rail, toast & ResizeObserver
│   │   ├── WorldMap.js           # Live radar minimap & full interactive teleport/taxi map
│   │   ├── TourGuide.js          # 12-step guided portfolio tour & glowing 3D waypoint beam
│   │   ├── InteractiveDrawer.js  # Repo explorer, PDF Resume pavilion, CLI, TV & mini-games
│   │   ├── TouchControls.js      # Screen-native mobile tap-to-walk, 360° swipe orbit & action bar
│   │   ├── AvatarModal.js        # Character customization & custom photo frame upload
│   │   ├── GithubModal.js        # Live GitHub user/repo loader
│   │   └── miniGames/            # ContributionSnake.js & DroneCrackScanner.js
│   ├── services/
│   │   ├── githubService.js      # GitHub REST API client, cache & curated fallback snapshot
│   │   └── soundService.js       # Web Audio retro SFX synthesizer
│   ├── state/
│   │   └── store.js              # Centralized state store (avatar, env, resume, github)
│   └── styles/
│       └── main.css              # Responsive retro pixel UI & mobile/landscape breakpoints
├── tests/                        # 11 Vitest test suites (34 automated tests)
├── index.html
├── package.json
└── vite.config.js
```

---

## Local Development & Testing

```bash
# 1. Clone the repository
git clone https://github.com/Mohilc/Portfolio_mohilc.git
cd Portfolio_mohilc

# 2. Install dependencies
npm install

# 3. Run unit & physics test suites (Vitest)
npm test

# 4. Start local dev server (http://localhost:5173)
npm run dev

# 5. Build production bundle (outputs to dist/) and preview locally
npm run build
npm run preview
```

---

## Live Deployment

Pushing to `main` automatically runs [`.github/workflows/deploy.yml`](./.github/workflows/deploy.yml):
1. Installs dependencies (`npm ci`)
2. Runs the full **Vitest** suite (`npm test`)
3. Bundles production static assets (`npm run build`)
4. Publishes `dist/` to **GitHub Pages** at **`https://mohilc.me/`**

You can also customize the displayed portfolio on the fly by appending query parameters:
```text
https://mohilc.me/?user=Mohilc
```

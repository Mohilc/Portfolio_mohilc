import { BUS_STOPS, INTERACTIVE_TRIGGERS, ROOMS, WORLD_BOUNDS } from '../world/HouseData.js';
import { soundService } from '../services/soundService.js';

export function worldToMapPx(wx, wz, width, height) {
  const nx = (wx - WORLD_BOUNDS.minX) / (WORLD_BOUNDS.maxX - WORLD_BOUNDS.minX);
  const nz = (wz - WORLD_BOUNDS.minZ) / (WORLD_BOUNDS.maxZ - WORLD_BOUNDS.minZ);
  return {
    x: nx * width,
    y: nz * height,
  };
}

function triggerPinColor(trigger) {
  switch (trigger.kind) {
    case 'calling_station':
      return '#f43f5e';
    case 'github_spot':
    case 'github_repos':
    case 'github_connect':
      return '#22c55e';
    case 'linkedin_spot':
      return '#0ea5e9';
    case 'snake_game':
    case 'drone_lab':
      return '#a855f7';
    default:
      return '#facc15';
  }
}

/**
 * Renders both the live HUD Minimap and the Full Interactive World Map Modal
 * displaying every house room, neighborhood, city landmark, live traffic,
 * active tour/waypoint beacon, and player position/facing arrow.
 */
export class WorldMap {
  constructor({
    minimapCanvas,
    modalEl,
    fullCanvas,
    directoryEl,
    selectionEl,
    closeBtn,
    store,
    onTeleportRoom,
    onTeleportPoint,
    onSetWaypoint,
    onCallTaxi,
    onCallBus,
    onOpenTrigger,
  }) {
    this.minimapCanvas = minimapCanvas;
    this.modalEl = modalEl;
    this.fullCanvas = fullCanvas;
    this.directoryEl = directoryEl;
    this.selectionEl = selectionEl;
    this.store = store;
    this.onTeleportRoom = onTeleportRoom;
    this.onTeleportPoint = onTeleportPoint;
    this.onSetWaypoint = onSetWaypoint;
    this.onCallTaxi = onCallTaxi;
    this.onCallBus = onCallBus;
    this.onOpenTrigger = onOpenTrigger;

    this.selectedTrigger = INTERACTIVE_TRIGGERS[0];
    this.filterText = '';
    this.lastPlayerPos = { x: 0, z: 14 };
    this.lastPlayerAngle = 0;
    this.lastCars = [];
    this.lastWaypoint = null;
    this.lastElapsed = 0;
    this.lastVehicles = null;

    if (minimapCanvas) {
      minimapCanvas.addEventListener('click', () => this.open());
      this.drawWorldOnCanvas(this.minimapCanvas, this.lastPlayerPos, 0, [], null, 0, false);
    }
    if (typeof document !== 'undefined') {
      document.getElementById('btn-open-full-map')?.addEventListener('click', () => this.open());
    }
    if (closeBtn) {
      closeBtn.addEventListener('click', () => this.close());
    }
    if (fullCanvas) {
      fullCanvas.addEventListener('click', (e) => this.handleCanvasClick(e));
    }
  }

  isOpen() {
    return this.modalEl && !this.modalEl.classList.contains('hidden');
  }

  open() {
    if (!this.modalEl) return;
    this.store.setWorldState({ activeModal: 'map' });
    this.modalEl.classList.remove('hidden');
    this.renderDirectory();
    this.renderSelection();
    this.drawWorldOnCanvas(
      this.fullCanvas,
      this.lastPlayerPos,
      this.lastPlayerAngle,
      this.lastCars,
      this.lastWaypoint,
      this.lastElapsed,
      true,
      this.lastVehicles
    );
    soundService.playOpenDrawer();
  }

  close() {
    if (!this.modalEl) return;
    if (this.store.getState().world.activeModal === 'map') {
      this.store.setWorldState({ activeModal: null });
    }
    this.modalEl.classList.add('hidden');
    soundService.playClose();
  }

  handleCanvasClick(e) {
    const rect = this.fullCanvas.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * this.fullCanvas.width;
    const py = ((e.clientY - rect.top) / rect.height) * this.fullCanvas.height;

    let best = null;
    let bestDist = 26;
    for (const t of INTERACTIVE_TRIGGERS) {
      const pt = worldToMapPx(t.x, t.z, this.fullCanvas.width, this.fullCanvas.height);
      const dist = Math.hypot(pt.x - px, pt.y - py);
      if (dist < bestDist) {
        bestDist = dist;
        best = t;
      }
    }

    if (best) {
      this.selectedTrigger = best;
      soundService.playCollect();
      this.renderSelection();
      this.renderDirectory();
      return;
    }

    // Clicking open ground teleports/sets waypoint to that world coordinate
    const wx = WORLD_BOUNDS.minX + (px / this.fullCanvas.width) * (WORLD_BOUNDS.maxX - WORLD_BOUNDS.minX);
    const wz = WORLD_BOUNDS.minZ + (py / this.fullCanvas.height) * (WORLD_BOUNDS.maxZ - WORLD_BOUNDS.minZ);
    if (this.onSetWaypoint) {
      soundService.playCollect();
      this.onSetWaypoint({ x: wx, z: wz, title: 'CUSTOM MAP PIN' });
    }
  }

  renderDirectory() {
    if (!this.directoryEl) return;
    const roomsList = ROOMS.filter((r) => !['avenue', 'downtown-skyline'].includes(r.id));
    this.directoryEl.innerHTML = `
      <div class="map-dir-group">
        <div class="map-dir-title">DISTRICTS & HOUSE ROOMS</div>
        <div class="chip-row">
          ${roomsList
            .map(
              (r) => `<button class="pixel-btn small" data-map-room="${r.id}">${r.name}</button>`
            )
            .join('')}
        </div>
      </div>
      <div class="map-dir-group">
        <div class="map-dir-title">ALL INTERACTIVE STATIONS (${INTERACTIVE_TRIGGERS.length})</div>
        <div class="map-trigger-list">
          ${INTERACTIVE_TRIGGERS.map(
            (t) => `
            <button class="repo-card ${this.selectedTrigger?.id === t.id ? 'selected' : ''}" data-map-trigger="${t.id}">
              <div class="repo-card-top">
                <strong style="color:${triggerPinColor(t)}">● ${t.title}</strong>
              </div>
              <p>${t.prompt}</p>
            </button>
          `
          ).join('')}
        </div>
      </div>
    `;

    this.directoryEl.querySelectorAll('[data-map-room]').forEach((btn) => {
      btn.addEventListener('click', () => {
        soundService.playRoomEnter();
        this.close();
        if (this.onTeleportRoom) this.onTeleportRoom(btn.dataset.mapRoom);
      });
    });

    this.directoryEl.querySelectorAll('[data-map-trigger]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const found = INTERACTIVE_TRIGGERS.find((t) => t.id === btn.dataset.mapTrigger);
        if (found) {
          this.selectedTrigger = found;
          soundService.playCollect();
          this.renderSelection();
          this.renderDirectory();
        }
      });
    });
  }

  renderSelection() {
    if (!this.selectionEl || !this.selectedTrigger) return;
    const t = this.selectedTrigger;
    this.selectionEl.innerHTML = `
      <div class="map-sel-card">
        <div>
          <span class="pixel-badge small">${t.roomId.toUpperCase()}</span>
          <strong>${t.title}</strong>
          <p class="hint-text">${t.prompt}</p>
        </div>
        <div class="detail-actions">
          <button class="pixel-btn accent small" id="map-btn-bus">🚌 BUS HERE</button>
          <button class="pixel-btn accent small" id="map-btn-taxi">🚖 TAXI HERE</button>
          <button class="pixel-btn small" id="map-btn-teleport">⚡ TELEPORT</button>
          <button class="pixel-btn small" id="map-btn-waypoint">📍 WAYPOINT</button>
          <button class="pixel-btn small" id="map-btn-open">OPEN PANEL</button>
        </div>
      </div>
    `;

    this.selectionEl.querySelector('#map-btn-bus')?.addEventListener('click', () => {
      soundService.playHorn();
      this.close();
      if (this.onCallBus) this.onCallBus({ x: t.x, z: t.z, title: t.title });
    });

    this.selectionEl.querySelector('#map-btn-taxi').addEventListener('click', () => {
      soundService.playHorn();
      this.close();
      if (this.onCallTaxi) this.onCallTaxi({ x: t.x, z: t.z, title: t.title });
    });
    this.selectionEl.querySelector('#map-btn-teleport').addEventListener('click', () => {
      soundService.playRoomEnter();
      this.close();
      if (this.onTeleportPoint) this.onTeleportPoint(t.x, t.z);
    });
    this.selectionEl.querySelector('#map-btn-waypoint').addEventListener('click', () => {
      soundService.playCollect();
      if (this.onSetWaypoint) this.onSetWaypoint({ x: t.x, z: t.z, title: t.title });
      this.close();
    });
    this.selectionEl.querySelector('#map-btn-open').addEventListener('click', () => {
      this.close();
      if (this.onTeleportPoint) this.onTeleportPoint(t.x, t.z);
      if (this.onOpenTrigger) this.onOpenTrigger(t);
    });
  }

  drawWorldOnCanvas(canvas, playerPos, playerAngle, cars = [], waypoint = null, elapsed = 0, showLabels = false, vehicles = null) {
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;
    const mapRect = (wx, wz, ww, wd, color) => {
      const p0 = worldToMapPx(wx - ww / 2, wz - wd / 2, w, h);
      const p1 = worldToMapPx(wx + ww / 2, wz + wd / 2, w, h);
      ctx.fillStyle = color;
      ctx.fillRect(p0.x, p0.y, Math.max(2, p1.x - p0.x), Math.max(2, p1.y - p0.y));
    };

    // Base Terrain
    ctx.fillStyle = '#36692c';
    ctx.fillRect(0, 0, w, h);

    // Munnar Tea Hills (North)
    mapRect(0, -34, 128, 36, '#285925');
    mapRect(0, -28, 5, 5, '#8b3438'); // Munnar Gazebo

    // AgriVision Bio-Dome & Silo + Sports Park + House-Price ML Villa (West)
    mapRect(-35.6, -9.5, 11, 5, '#22c55e');
    mapRect(-34, 4, 16, 14, '#15803d');
    mapRect(-54, 2, 11.4, 10.4, '#f59e0b'); // House-Price ML Valuation Villa

    // Hoshiko Pagoda Cafe & Rescue Rover Arena + ATC Tower (East)
    mapRect(31, 6, 14, 10, '#f43f5e');
    mapRect(52, 8.5, 14, 14, '#94a3b8');
    mapRect(53, -2, 6.5, 6.5, '#38bdf8');

    // Homestead Yard & Pond
    mapRect(0, 2, 36, 32, '#4c943e');
    mapRect(-10.5, 12.6, 4, 2.8, '#0ea5e9');
    mapRect(0, 12.2, 2.4, 2.4, '#facc15'); // Pookalam

    // Main House 4 Rooms
    mapRect(-6, -5, 12, 10, '#60a5fa'); // Study
    mapRect(6, -5, 12, 10, '#22d3ee'); // AI Lab
    mapRect(-6, 5, 12, 10, '#f59e0b'); // Lounge
    mapRect(6, 5, 12, 10, '#a855f7'); // Arcade
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1.5;
    const hTL = worldToMapPx(-12, -10, w, h);
    const hBR = worldToMapPx(12, 10, w, h);
    ctx.strokeRect(hTL.x, hTL.y, hBR.x - hTL.x, hBR.y - hTL.y);

    if (showLabels) {
      const nvTL = worldToMapPx(-13.1, -10.9, w, h);
      const nvBR = worldToMapPx(13.1, 11.5, w, h);
      ctx.save();
      ctx.strokeStyle = '#f87171';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 3]);
      ctx.strokeRect(nvTL.x, nvTL.y, nvBR.x - nvTL.x, nvBR.y - nvTL.y);
      ctx.restore();
    }

    // VisionSafe AI Avenue, Perimeter Ring Roads, Cross Streets & South Boulevard
    mapRect(0, 24, 180, 8, '#1e293b');
    mapRect(0, 24, 180, 0.8, '#facc15');
    mapRect(-16, 24, 1.4, 12, '#22d3ee'); // VisionSafe AI Highway Gantry
    mapRect(0, 59.5, 180, 6.2, '#1e293b');
    mapRect(0, -16.5, 176, 5.2, '#1e293b');
    mapRect(-66, 21, 5.4, 78, '#1e293b');
    mapRect(66, 21, 5.4, 78, '#1e293b');
    mapRect(-21, 21, 4.4, 78, '#1e293b');
    mapRect(21, 21, 4.4, 78, '#1e293b');
    for (const cx of [-66, -34, 0, 31, 66]) {
      mapRect(cx, 24, 4.4, 7.8, '#e2e8f0');
    }

    // Expanded New Repo Districts & Coastal Eco Harbor
    mapRect(-78, 2, 12, 11, '#ea580c'); // IYAL Rust Edge-AI Foundry
    mapRect(-78, 44, 12, 11, '#2563eb'); // CodeHut Python & ML Campus
    mapRect(78, 2, 12, 11, '#9333ea'); // Agentic Cloud Citadel
    mapRect(0, 80, 184, 24, '#0284c7'); // Southern Eco Harbor Bay
    mapRect(0, 74, 9.6, 20, '#92400e'); // Wooden Pier Boardwalk
    mapRect(0, 78, 4.4, 4.4, '#ef4444'); // Candy-Striped Lighthouse
    mapRect(-36, -64, 5.6, 5.6, '#22c55e'); // North Wind Ridge Lookout

    // Bus Stop Shelters along Transit Loop
    for (const s of BUS_STOPS) {
      mapRect(s.x, s.z, 3.6, 1.8, '#38bdf8');
    }

    // Downtown City Fountain Plaza, NASA Dome, HackSphere Arena, GitHub Tower & Resume Rotunda
    mapRect(0, 42, 34, 24, '#64748b');
    mapRect(0, 40, 6.2, 6.2, '#38bdf8');
    mapRect(-32, 45, 12, 12, '#e2e8f0'); // NASA Geodesic Dome
    mapRect(-23.0, 44.5, 4.4, 4.4, '#f43f5e'); // Rocket Gantry
    mapRect(-52, 44, 11.6, 11.6, '#a855f7'); // HackSphere 3.0 & TinkerHub Arena
    mapRect(32, 45, 12, 12, '#0284c7'); // GitHub Innovation Tower
    mapRect(52, 46, 12.2, 12.2, '#eab308'); // Standalone Resume & CV Rotunda

    // Live Traffic Vehicles
    for (const c of cars) {
      mapRect(c.group.position.x, c.group.position.z, 2.8, 1.6, '#fb7185');
    }

    // Interactive Trigger Pins
    for (const t of INTERACTIVE_TRIGGERS) {
      const pt = worldToMapPx(t.x, t.z, w, h);
      const isSelected = showLabels && this.selectedTrigger?.id === t.id;
      ctx.fillStyle = triggerPinColor(t);
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, isSelected ? 6.5 : showLabels ? 4.5 : 2.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#090d16';
      ctx.lineWidth = 1;
      ctx.stroke();

      if (showLabels) {
        const labelText = t.title.slice(0, 18);
        ctx.font = 'bold 10px "JetBrains Mono", system-ui, sans-serif';
        const tw = ctx.measureText(labelText).width;
        ctx.fillStyle = 'rgba(9, 13, 22, 0.86)';
        ctx.fillRect(pt.x + 6, pt.y - 7, tw + 6, 13);
        ctx.fillStyle = isSelected ? '#facc15' : '#f8fafc';
        ctx.fillText(labelText, pt.x + 9, pt.y + 3);
      }
    }

    // Live Parked / Driven Vehicles (Cycle, Motorbike, Taxi, City Express Bus)
    if (vehicles) {
      const vStyles = [
        { v: vehicles.cycle, color: '#4ade80', label: 'CYCLE' },
        { v: vehicles.motorbike, color: '#fb7185', label: 'BIKE' },
        { v: vehicles.taxi, color: '#facc15', label: 'TAXI' },
        { v: vehicles.bus, color: '#38bdf8', label: 'BUS' },
      ];
      for (const item of vStyles) {
        if (!item.v) continue;
        const vp = worldToMapPx(item.v.x, item.v.z, w, h);
        ctx.fillStyle = item.color;
        ctx.fillRect(vp.x - (showLabels ? 4 : 2.5), vp.y - (showLabels ? 4 : 2.5), showLabels ? 8 : 5, showLabels ? 8 : 5);
        ctx.strokeStyle = '#090d16';
        ctx.lineWidth = 1;
        ctx.strokeRect(vp.x - (showLabels ? 4 : 2.5), vp.y - (showLabels ? 4 : 2.5), showLabels ? 8 : 5, showLabels ? 8 : 5);
        if (showLabels) {
          ctx.fillStyle = item.color;
          ctx.font = 'bold 8px monospace';
          ctx.fillText(item.label, vp.x + 6, vp.y + 3);
        }
      }
    }

    // Active Waypoint / Tour Target Pulse
    if (waypoint) {
      const wp = worldToMapPx(waypoint.x, waypoint.z, w, h);
      const pulse = (Math.sin(elapsed * 5) * 0.5 + 0.5) * 5 + 5;
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(wp.x, wp.y, pulse, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Live Player Position & Facing Arrow
    const pl = worldToMapPx(playerPos.x, playerPos.z, w, h);
    ctx.save();
    ctx.translate(pl.x, pl.y);
    ctx.rotate(-playerAngle + Math.PI);
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#090d16';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, -6);
    ctx.lineTo(4.5, 4.5);
    ctx.lineTo(-4.5, 4.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  update(playerPos, playerAngle, cars, waypoint, elapsed, vehicles = null) {
    this.lastPlayerPos = playerPos;
    this.lastPlayerAngle = playerAngle;
    this.lastCars = cars;
    this.lastWaypoint = waypoint;
    this.lastElapsed = elapsed;
    this.lastVehicles = vehicles;
    this.drawWorldOnCanvas(this.minimapCanvas, playerPos, playerAngle, cars, waypoint, elapsed, false, vehicles);
    if (this.isOpen()) {
      this.drawWorldOnCanvas(this.fullCanvas, playerPos, playerAngle, cars, waypoint, elapsed, true, vehicles);
    }
  }
}

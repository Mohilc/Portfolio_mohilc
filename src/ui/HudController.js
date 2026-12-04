import { ROOMS } from '../world/HouseData.js';
import { soundService } from '../services/soundService.js';

/**
 * Syncs top HUD, room quick-navigation buttons, pointer-lock status banner,
 * proximity interaction prompt, and performance telemetry.
 */
export class HudController {
  constructor(
    store,
    {
      onTeleportRoom,
      onToggleLock,
      onOpenTrigger,
      onOpenProjects,
      onOpenResume,
      onOpenPassport,
      onOpenGuide,
      onOpenContact,
      onOpenMap,
      onToggleDrone,
      onRecallDrone,
      onCallTaxi,
      onMountCycle,
      onMountMoto,
      onExitRide,
      onVehicleHorn,
      onToggleTouch,
      onZoom,
      avatarModal,
      githubModal,
    }
  ) {
    this.store = store;
    this.onTeleportRoom = onTeleportRoom;
    this.onToggleLock = onToggleLock;
    this.onOpenTrigger = onOpenTrigger;
    this.onOpenProjects = onOpenProjects;
    this.onOpenResume = onOpenResume;
    this.onOpenPassport = onOpenPassport;
    this.onOpenGuide = onOpenGuide;
    this.onOpenContact = onOpenContact;
    this.onOpenMap = onOpenMap;
    this.onToggleDrone = onToggleDrone;
    this.onRecallDrone = onRecallDrone;
    this.onCallTaxi = onCallTaxi;
    this.onMountCycle = onMountCycle;
    this.onMountMoto = onMountMoto;
    this.onExitRide = onExitRide;
    this.onVehicleHorn = onVehicleHorn;
    this.onToggleTouch = onToggleTouch;
    this.onZoom = onZoom;
    this.avatarModal = avatarModal;
    this.githubModal = githubModal;
    this.toastTimer = null;

    this.els = {
      avatarPhoto: document.getElementById('hud-avatar-photo'),
      roomBadge: document.getElementById('hud-room-badge'),
      roomDesc: document.getElementById('hud-room-desc'),
      title: document.getElementById('hud-portfolio-title'),
      githubStatus: document.getElementById('hud-github-status'),
      menuPanel: document.getElementById('hud-menu-panel'),
      mobileMenuBtn: document.getElementById('btn-mobile-menu'),
      mobileTaxiBtn: document.getElementById('btn-taxi-mobile'),
      mobileDroneBtn: document.getElementById('btn-drone-mode-mobile'),
      mobileMapBtn: document.getElementById('btn-map-modal-mobile'),
      projectsBtn: document.getElementById('btn-projects-modal'),
      resumeBtn: document.getElementById('btn-resume-modal'),
      passportBtn: document.getElementById('btn-passport-modal'),
      guideBtn: document.getElementById('btn-guide-modal'),
      mapBtn: document.getElementById('btn-map-modal'),
      taxiBtn: document.getElementById('btn-taxi-call'),
      cycleBtn: document.getElementById('btn-ride-cycle'),
      motoBtn: document.getElementById('btn-ride-moto'),
      droneBtn: document.getElementById('btn-drone-mode'),
      helpBtn: document.getElementById('btn-help-toggle'),
      helpBanner: document.getElementById('quick-help-banner'),
      helpCloseBtn: document.getElementById('btn-close-help'),
      toastBanner: document.getElementById('toast-banner'),
      touchBtn: document.getElementById('btn-touch-toggle'),
      droneBanner: document.getElementById('drone-hud-banner'),
      droneAlt: document.getElementById('drone-alt'),
      droneRecallBtn: document.getElementById('btn-drone-recall'),
      droneLandBtn: document.getElementById('btn-drone-land'),
      rideBanner: document.getElementById('ride-hud-banner'),
      rideStatusText: document.getElementById('ride-status-text'),
      rideHornBtn: document.getElementById('btn-ride-horn'),
      rideTaxiDestBtn: document.getElementById('btn-ride-taxi-dest'),
      rideExitBtn: document.getElementById('btn-ride-exit'),
      contactBtn: document.getElementById('btn-contact-modal'),
      zoomInBtn: document.getElementById('btn-zoom-in'),
      zoomOutBtn: document.getElementById('btn-zoom-out'),
      envBtn: document.getElementById('btn-env-toggle'),
      envIcon: document.getElementById('env-icon'),
      envLabel: document.getElementById('env-label'),
      camBtn: document.getElementById('btn-camera-toggle'),
      camLabel: document.getElementById('cam-label'),
      pixelBtn: document.getElementById('btn-pixel-toggle'),
      pixelLabel: document.getElementById('pixel-label'),
      avatarBtn: document.getElementById('btn-avatar-modal'),
      githubBtn: document.getElementById('btn-github-modal'),
      soundBtn: document.getElementById('btn-sound-toggle'),
      lockBanner: document.getElementById('pointer-lock-banner'),
      lockDot: document.getElementById('pointer-status-dot'),
      lockText: document.getElementById('pointer-status-text'),
      lockBtn: document.getElementById('btn-lock-pointer'),
      prompt: document.getElementById('proximity-prompt'),
      promptTitle: document.getElementById('prompt-title'),
      promptDesc: document.getElementById('prompt-desc'),
      openTriggerBtn: document.getElementById('btn-open-trigger'),
      perfFps: document.getElementById('perf-fps'),
      perfCalls: document.getElementById('perf-calls'),
      perfTex: document.getElementById('perf-tex'),
      perfPool: document.getElementById('perf-pool'),
    };

    this.bindEvents();
  }

  bindEvents() {
    document.querySelectorAll('.room-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        soundService.playRoomEnter();
        this.els.menuPanel?.classList.remove('open');
        this.onTeleportRoom(btn.dataset.room);
      });
    });

    this.els.mobileMenuBtn?.addEventListener('click', () => {
      this.els.menuPanel?.classList.toggle('open');
    });
    this.els.mobileTaxiBtn?.addEventListener('click', () => this.onCallTaxi?.());
    this.els.mobileDroneBtn?.addEventListener('click', () => this.onToggleDrone());
    this.els.mobileMapBtn?.addEventListener('click', () => this.onOpenMap());

    this.els.projectsBtn.addEventListener('click', () => {
      this.els.menuPanel?.classList.remove('open');
      this.onOpenProjects();
    });
    this.els.resumeBtn?.addEventListener('click', () => {
      this.els.menuPanel?.classList.remove('open');
      this.onOpenResume?.();
    });
    this.els.passportBtn?.addEventListener('click', () => {
      this.els.menuPanel?.classList.remove('open');
      this.onOpenPassport?.();
    });
    this.els.guideBtn.addEventListener('click', () => {
      this.els.menuPanel?.classList.remove('open');
      this.onOpenGuide();
    });
    this.els.mapBtn.addEventListener('click', () => {
      this.els.menuPanel?.classList.remove('open');
      this.onOpenMap();
    });
    this.els.taxiBtn?.addEventListener('click', () => {
      this.els.menuPanel?.classList.remove('open');
      this.onCallTaxi?.();
    });
    this.els.cycleBtn?.addEventListener('click', () => {
      this.els.menuPanel?.classList.remove('open');
      this.onMountCycle?.();
    });
    this.els.motoBtn?.addEventListener('click', () => {
      this.els.menuPanel?.classList.remove('open');
      this.onMountMoto?.();
    });
    this.els.droneBtn?.addEventListener('click', () => {
      this.els.menuPanel?.classList.remove('open');
      this.onToggleDrone();
    });
    this.els.helpBtn?.addEventListener('click', () => {
      this.els.helpBanner?.classList.toggle('hidden');
      this.els.menuPanel?.classList.remove('open');
      soundService.playCollect();
    });
    this.els.helpCloseBtn?.addEventListener('click', () => {
      this.els.helpBanner?.classList.add('hidden');
      soundService.playClose();
    });
    this.els.touchBtn?.addEventListener('click', () => this.onToggleTouch());
    this.els.droneRecallBtn?.addEventListener('click', () => this.onRecallDrone());
    this.els.droneLandBtn?.addEventListener('click', () => this.onToggleDrone(false));
    this.els.rideHornBtn?.addEventListener('click', () => this.onVehicleHorn?.());
    this.els.rideTaxiDestBtn?.addEventListener('click', () => this.onCallTaxi?.());
    this.els.rideExitBtn?.addEventListener('click', () => this.onExitRide?.());
    this.els.contactBtn.addEventListener('click', () => {
      this.els.menuPanel?.classList.remove('open');
      this.onOpenContact();
    });
    this.els.zoomInBtn.addEventListener('click', () => this.onZoom(0.18));
    this.els.zoomOutBtn.addEventListener('click', () => this.onZoom(-0.18));
    this.els.avatarPhoto.addEventListener('click', () => this.onOpenGuide());

    this.els.envBtn.addEventListener('click', () => {
      soundService.playCollect();
      this.store.cycleTimeOfDay();
    });

    this.els.camBtn.addEventListener('click', () => {
      soundService.playCollect();
      this.store.toggleCameraMode();
    });

    this.els.pixelBtn.addEventListener('click', () => {
      soundService.playCollect();
      this.store.cyclePixelScale();
    });

    this.els.avatarBtn.addEventListener('click', () => this.avatarModal.open());
    this.els.githubBtn.addEventListener('click', () => this.githubModal.open());

    this.els.soundBtn.addEventListener('click', () => {
      const next = !this.store.getState().environment.soundEnabled;
      this.store.updateEnvironment({ soundEnabled: next });
      soundService.setEnabled(next);
      if (next) soundService.playCollect();
    });

    this.els.lockBtn.addEventListener('click', () => this.onToggleLock());
    this.els.openTriggerBtn.addEventListener('click', () => this.onOpenTrigger());

    this.setupHudLayoutObserver();
  }

  setupHudLayoutObserver() {
    if (typeof document === 'undefined' || typeof window === 'undefined') return;
    const hudTop = document.getElementById('hud-top');
    const syncTopOffset = () => {
      if (!hudTop) return;
      const rect = hudTop.getBoundingClientRect();
      const topEnd = Math.max(58, Math.ceil(rect.bottom + 8));
      document.documentElement.style.setProperty('--hud-top-end', `${topEnd}px`);
    };
    syncTopOffset();
    window.addEventListener('resize', syncTopOffset);
    if (typeof ResizeObserver !== 'undefined' && hudTop) {
      this._hudObserver = new ResizeObserver(syncTopOffset);
      this._hudObserver.observe(hudTop);
    }
  }

  showToast(message, tone = 'info', durationMs = 3400) {
    if (!this.els.toastBanner) return;
    this.els.toastBanner.textContent = message;
    this.els.toastBanner.classList.toggle('warn', tone === 'warn');
    this.els.toastBanner.classList.remove('hidden');
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => {
      this.els.toastBanner?.classList.add('hidden');
    }, durationMs);
  }

  sync(state, nearbyTrigger) {
    const room = ROOMS.find((r) => r.id === state.world.activeRoomId) || ROOMS[0];
    this.els.roomBadge.textContent = room.name;
    if (this.els.roomDesc) {
      this.els.roomDesc.textContent = `· ${room.subtitle}`;
    }

    document.querySelectorAll('.room-btn').forEach((btn) => {
      btn.classList.toggle('accent', btn.dataset.room === room.id);
    });

    const gh = state.github;
    const customPhoto = state.avatar?.customPhotoUrl;
    const targetSrc =
      customPhoto ||
      (gh.profile?.avatar_url
        ? `${gh.profile.avatar_url}${gh.profile.avatar_url.includes('?') ? '&' : '?'}s=128`
        : '');
    if (this.els.avatarPhoto && targetSrc && this.els.avatarPhoto.src !== targetSrc) {
      this.els.avatarPhoto.src = targetSrc;
    }
    if (this.els.title?.firstChild?.nodeType === 3) {
      this.els.title.firstChild.nodeValue = `${(gh.username || 'MOHILC').toUpperCase()}.3D `;
    }
    this.els.projectsBtn.textContent = `REPOS (${gh.repos.length})`;
    if (this.els.passportBtn) {
      const visitedCount = (state.world.visitedStations || []).length;
      this.els.passportBtn.textContent = `📖 PASSPORT (${visitedCount})`;
    }
    this.els.githubStatus.textContent =
      gh.source === 'loading'
        ? 'SYNCING GITHUB...'
        : `@${gh.username} · ${gh.repos.length} REPOS (${gh.source.toUpperCase()})`;

    // Environment buttons
    const tod = state.environment.timeOfDay;
    this.els.envIcon.textContent = tod === 'day' ? '☀' : tod === 'sunset' ? '🌇' : '🌙';
    this.els.envLabel.textContent = tod.toUpperCase();
    this.els.camLabel.textContent = state.environment.cameraMode === 'isometric' ? 'ISO' : '1ST-P';
    this.els.pixelLabel.textContent = `${state.environment.pixelScale}X PX`;
    this.els.soundBtn.textContent = state.environment.soundEnabled ? 'SFX ON' : 'SFX OFF';

    // Pointer lock status
    const locked = state.world.pointerLocked;
    this.els.lockDot.classList.toggle('locked', locked);
    this.els.lockText.textContent = locked
      ? 'POINTER LOCKED · MOVE MOUSE TO ORBIT · WASD MOVE · SPACE JUMP · E INTERACT · ESC UNLOCK'
      : 'CLICK VIEWPORT FOR POINTER LOCK · WASD MOVE · SPACE JUMP · SHIFT+DRAG ORBIT · E INTERACT';
    this.els.lockBtn.textContent = locked ? 'UNLOCK (ESC)' : 'LOCK MOUSE';

    // Proximity prompt
    if (nearbyTrigger && !state.world.activePanelId && !state.world.activeModal) {
      this.els.promptTitle.textContent = nearbyTrigger.title;
      this.els.promptDesc.textContent = nearbyTrigger.prompt;
      this.els.prompt.classList.remove('hidden');
    } else {
      this.els.prompt.classList.add('hidden');
    }
  }

  updatePerf(fps, rendererInfo, poolStats) {
    this.els.perfFps.textContent = String(fps);
    this.els.perfCalls.textContent = String(rendererInfo.calls);
    this.els.perfTex.textContent = String(rendererInfo.textures);
    this.els.perfPool.textContent = `${poolStats.active}/${poolStats.totalCreated}`;
  }

  setDroneStatus(active, altitude = 1.5) {
    this.els.droneBanner?.classList.toggle('hidden', !active);
    this.els.droneBtn?.classList.toggle('danger', active);
    if (this.els.droneBtn) {
      this.els.droneBtn.textContent = active ? 'LAND DRONE' : '🛸 DRONE';
    }
    if (this.els.droneAlt) {
      this.els.droneAlt.textContent = `${altitude.toFixed(1)}m`;
    }
  }

  setRideStatus(mountInfo, taxiPhase = 'parked', destTitle = null) {
    const isArriving = !mountInfo && taxiPhase === 'arriving';
    const show = Boolean(mountInfo || isArriving);
    this.els.rideBanner?.classList.toggle('hidden', !show);
    if (!show || !this.els.rideStatusText) return;

    const showDestBtn = isArriving || mountInfo?.id === 'taxi';
    this.els.rideTaxiDestBtn?.classList.toggle('hidden', !showDestBtn);

    if (isArriving) {
      this.els.rideStatusText.textContent = destTitle
        ? `🚖 TAXI ON THE WAY TO PICK YOU UP (THEN -> ${destTitle})...`
        : '🚖 YELLOW CAB EN ROUTE TO YOUR LOCATION...';
      return;
    }

    const spdKmh = Math.round((mountInfo.speed || 0) * 3.6);
    if (mountInfo.id === 'cycle') {
      this.els.rideStatusText.textContent = `🚲 PIXEL BICYCLE · ${spdKmh} km/h · WASD PEDAL · H BELL · F EXIT`;
    } else if (mountInfo.id === 'motorbike') {
      this.els.rideStatusText.textContent = `🏍 TURBO MOTORBIKE · ${spdKmh} km/h · WASD DRIVE · H HORN · F EXIT`;
    } else if (taxiPhase === 'autopilot') {
      this.els.rideStatusText.textContent = `🚖 CHAUFFEUR TAXI -> ${destTitle || 'DESTINATION'} (${spdKmh} km/h) · F EXIT`;
    } else {
      this.els.rideStatusText.textContent = `🚖 DRIVING YELLOW TAXI · ${spdKmh} km/h · WASD STEER · H HONK · F EXIT`;
    }
  }
}

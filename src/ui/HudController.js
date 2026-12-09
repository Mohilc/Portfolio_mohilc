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
      onCallBus,
      onMountCycle,
      onMountMoto,
      onExitRide,
      onVehicleHorn,
      onToggleTouch,
      onZoom,
      onRotateView,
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
    this.onCallBus = onCallBus;
    this.onMountCycle = onMountCycle;
    this.onMountMoto = onMountMoto;
    this.onExitRide = onExitRide;
    this.onVehicleHorn = onVehicleHorn;
    this.onToggleTouch = onToggleTouch;
    this.onZoom = onZoom;
    this.onRotateView = onRotateView;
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
      busBtn: document.getElementById('btn-bus-modal'),
      taxiBtn: document.getElementById('btn-taxi-call'),
      drawerBusBtn: document.getElementById('btn-ride-bus'),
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
      camRotateBtn: document.getElementById('btn-cam-rotate'),
      camLabel: document.getElementById('cam-label'),
      pixelBtn: document.getElementById('btn-pixel-toggle'),
      pixelLabel: document.getElementById('pixel-label'),
      avatarBtn: document.getElementById('btn-avatar-modal'),
      githubBtn: document.getElementById('btn-github-modal'),
      soundBtn: document.getElementById('btn-sound-toggle'),
      hudTop: document.getElementById('hud-top'),
      minimapDock: document.getElementById('minimap-dock'),
      minimapToggleBtn: document.getElementById('btn-minimap-toggle'),
      minimapCloseBtn: document.getElementById('btn-close-minimap'),
      minimapWrap: document.getElementById('minimap-collapse-wrap'),
      sideToolsBtn: document.getElementById('btn-side-tools'),
      sideRailToggleBtn: document.getElementById('btn-side-rail-toggle'),
      sideToolsDrawer: document.getElementById('side-tools-drawer'),
      sideToolsCloseBtn: document.getElementById('btn-close-side-tools'),
      sideBusBtn: document.getElementById('side-btn-bus'),
      sideTaxiBtn: document.getElementById('side-btn-taxi'),
      sideDroneBtn: document.getElementById('side-btn-drone'),
      sidePassportBtn: document.getElementById('side-btn-passport'),
      sideCycleBtn: document.getElementById('side-btn-cycle'),
      sideMotoBtn: document.getElementById('side-btn-moto'),
      sideEnvBtn: document.getElementById('side-btn-env'),
      sideCamBtn: document.getElementById('side-btn-cam'),
      sideRotateBtn: document.getElementById('side-btn-rotate'),
      sideZoomInBtn: document.getElementById('side-btn-zoom-in'),
      sideZoomOutBtn: document.getElementById('side-btn-zoom-out'),
      sideSoundBtn: document.getElementById('side-btn-sound'),
      lockBanner: document.getElementById('pointer-lock-banner'),
      lockDot: document.getElementById('pointer-status-dot'),
      lockText: document.getElementById('pointer-status-text'),
      lockBtn: document.getElementById('btn-lock-pointer'),
      prompt: document.getElementById('proximity-prompt'),
      promptKey: document.getElementById('prompt-key'),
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
        this.toggleTopMenu(false);
        this.onTeleportRoom(btn.dataset.room);
      });
    });

    this.els.mobileMenuBtn?.addEventListener('click', () => {
      soundService.playCollect();
      this.toggleTopMenu();
    });
    this.els.minimapToggleBtn?.addEventListener('click', () => {
      soundService.playCollect();
      this.toggleMinimap();
    });
    this.els.minimapCloseBtn?.addEventListener('click', () => {
      soundService.playClose();
      this.toggleMinimap(false);
    });

    this.els.sideToolsBtn?.addEventListener('click', () => {
      soundService.playCollect();
      this.toggleSideTools();
    });
    this.els.sideRailToggleBtn?.addEventListener('click', () => {
      soundService.playCollect();
      this.toggleSideTools();
    });
    this.els.sideToolsCloseBtn?.addEventListener('click', () => {
      soundService.playClose();
      this.toggleSideTools(false);
    });
    document.getElementById('webgl-canvas')?.addEventListener('pointerdown', () => {
      this.toggleSideTools(false);
      this.toggleTopMenu(false);
    });

    this.els.projectsBtn.addEventListener('click', () => {
      this.toggleTopMenu(false);
      this.onOpenProjects();
    });
    this.els.resumeBtn?.addEventListener('click', () => {
      this.toggleTopMenu(false);
      this.onOpenResume?.();
    });
    this.els.passportBtn?.addEventListener('click', () => {
      this.toggleTopMenu(false);
      this.toggleSideTools(false);
      this.onOpenPassport?.();
    });
    this.els.guideBtn.addEventListener('click', () => {
      this.toggleTopMenu(false);
      this.toggleSideTools(false);
      this.onOpenGuide();
    });
    this.els.mapBtn.addEventListener('click', () => {
      this.toggleTopMenu(false);
      this.onOpenMap();
    });
    this.els.taxiBtn?.addEventListener('click', () => {
      this.toggleTopMenu(false);
      this.onCallTaxi?.();
    });
    const openBus = () => {
      this.toggleTopMenu(false);
      this.toggleSideTools(false);
      this.onCallBus?.();
    };
    this.els.busBtn?.addEventListener('click', openBus);
    this.els.drawerBusBtn?.addEventListener('click', openBus);
    this.els.cycleBtn?.addEventListener('click', () => {
      this.toggleTopMenu(false);
      this.toggleSideTools(false);
      this.onMountCycle?.();
    });
    this.els.motoBtn?.addEventListener('click', () => {
      this.toggleTopMenu(false);
      this.toggleSideTools(false);
      this.onMountMoto?.();
    });
    this.els.droneBtn?.addEventListener('click', () => {
      this.toggleTopMenu(false);
      this.onToggleDrone();
    });
    this.els.helpBtn?.addEventListener('click', () => {
      this.els.helpBanner?.classList.toggle('hidden');
      this.toggleTopMenu(false);
      this.toggleSideTools(false);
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
    this.els.rideTaxiDestBtn?.addEventListener('click', () => {
      if (this.activeRideCarrier === 'bus') this.onCallBus?.();
      else this.onCallTaxi?.();
    });
    this.els.rideExitBtn?.addEventListener('click', () => this.onExitRide?.());
    this.els.contactBtn.addEventListener('click', () => {
      this.toggleTopMenu(false);
      this.onOpenContact();
    });
    this.els.zoomInBtn.addEventListener('click', () => this.onZoom(0.18));
    this.els.zoomOutBtn.addEventListener('click', () => this.onZoom(-0.18));

    this.els.envBtn.addEventListener('click', () => {
      soundService.playCollect();
      this.store.cycleTimeOfDay();
    });

    this.els.camBtn.addEventListener('click', () => {
      soundService.playCollect();
      this.store.toggleCameraMode();
    });
    this.els.camRotateBtn?.addEventListener('click', () => {
      this.onRotateView?.();
    });

    this.els.pixelBtn.addEventListener('click', () => {
      soundService.playCollect();
      this.store.cyclePixelScale();
    });

    this.els.avatarBtn.addEventListener('click', () => {
      this.toggleSideTools(false);
      this.avatarModal.open();
    });
    this.els.githubBtn.addEventListener('click', () => {
      this.toggleSideTools(false);
      this.githubModal.open();
    });

    const toggleSound = () => {
      const next = !this.store.getState().environment.soundEnabled;
      this.store.updateEnvironment({ soundEnabled: next });
      soundService.setEnabled(next);
      if (next) soundService.playCollect();
    };
    this.els.soundBtn.addEventListener('click', toggleSound);

    // Quick Right-Side Rail Proxy Actions
    this.els.sideBusBtn?.addEventListener('click', openBus);
    this.els.sideTaxiBtn?.addEventListener('click', () => {
      this.toggleSideTools(false);
      this.onCallTaxi?.();
    });
    this.els.sideDroneBtn?.addEventListener('click', () => {
      this.toggleSideTools(false);
      this.onToggleDrone();
    });
    this.els.sidePassportBtn?.addEventListener('click', () => {
      this.toggleSideTools(false);
      this.onOpenPassport?.();
    });
    this.els.sideCycleBtn?.addEventListener('click', () => this.onMountCycle?.());
    this.els.sideMotoBtn?.addEventListener('click', () => this.onMountMoto?.());
    this.els.sideEnvBtn?.addEventListener('click', () => {
      soundService.playCollect();
      this.store.cycleTimeOfDay();
    });
    this.els.sideCamBtn?.addEventListener('click', () => {
      soundService.playCollect();
      this.store.toggleCameraMode();
    });
    this.els.sideRotateBtn?.addEventListener('click', () => {
      this.onRotateView?.();
    });
    this.els.sideZoomInBtn?.addEventListener('click', () => this.onZoom(0.18));
    this.els.sideZoomOutBtn?.addEventListener('click', () => this.onZoom(-0.18));
    this.els.sideSoundBtn?.addEventListener('click', toggleSound);

    this.els.lockBtn.addEventListener('click', () => this.onToggleLock());
    this.els.prompt?.addEventListener('click', () => this.onOpenTrigger());
    this.els.prompt?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        this.onOpenTrigger();
      }
    });

    this.setupHudLayoutObserver();
  }

  setupHudLayoutObserver() {
    if (typeof document === 'undefined' || typeof window === 'undefined') return;
    const rootStyle = document.documentElement.style;
    const hudTop = document.getElementById('hud-top');
    const tourPill = document.getElementById('tour-pill');
    const touchControls = document.getElementById('touch-controls');
    const minimapDock = document.getElementById('minimap-dock');
    const hudBottomLeft = document.getElementById('hud-bottom-left');
    const pointerBanner = document.getElementById('pointer-lock-banner');
    const helpBanner = document.getElementById('quick-help-banner');

    const isVisible = (el) => {
      if (!el || el.classList.contains('hidden')) return false;
      if (window.getComputedStyle(el).display === 'none') return false;
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0;
    };

    let prevMetrics = '';
    const syncLayoutMetrics = (settled = false) => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      let nextMetrics = `${vw}x${vh}`;

      if (hudTop) {
        const rect = hudTop.getBoundingClientRect();
        const topEnd = Math.max(48, Math.ceil(rect.bottom + 6));
        const launcherEnd = Math.max(170, Math.ceil(rect.right + 10));
        rootStyle.setProperty('--hud-top-end', `${topEnd}px`);
        rootStyle.setProperty('--launcher-reserve', `${launcherEnd}px`);
        nextMetrics += `|t:${topEnd}|le:${launcherEnd}`;

        if (isVisible(tourPill)) {
          const tRect = tourPill.getBoundingClientRect();
          const tourEnd = Math.max(topEnd, Math.ceil(tRect.bottom + 6));
          rootStyle.setProperty('--tour-end', `${tourEnd}px`);
          nextMetrics += `|tr:${tourEnd}`;
        } else {
          rootStyle.setProperty('--tour-end', `${topEnd}px`);
        }
      }

      // Compute bottom-bar height cleanly (no bottom minimap now!)
      let footerClear = 12;
      for (const el of [hudBottomLeft, pointerBanner]) {
        if (isVisible(el)) {
          const r = el.getBoundingClientRect();
          footerClear = Math.max(footerClear, Math.ceil(vh - r.top + 8));
        }
      }
      rootStyle.setProperty('--footer-clear', `${footerClear}px`);

      let touchClear = footerClear;
      if (isVisible(touchControls)) {
        const tr = touchControls.getBoundingClientRect();
        touchClear = Math.max(touchClear, Math.ceil(vh - tr.top + 8));
      }
      rootStyle.setProperty('--touch-clear', `${touchClear}px`);

      const desktopHelpActive = vw > 960 && vh > 540 && isVisible(helpBanner);
      let promptBottom = touchClear;
      if (desktopHelpActive) {
        const hr = helpBanner.getBoundingClientRect();
        promptBottom = Math.max(touchClear, Math.ceil(vh - hr.top + 8));
      }
      rootStyle.setProperty('--prompt-bottom', `${promptBottom}px`);

      // Top-Right Map tracks exact bottom & left so Right-Side Quick Rail glides smoothly underneath it!
      let minimapReserve = 120;
      let mapEnd = 54;
      if (isVisible(minimapDock)) {
        const mr = minimapDock.getBoundingClientRect();
        minimapReserve = Math.max(90, Math.ceil(vw - mr.left + 8));
        mapEnd = Math.max(48, Math.ceil(mr.bottom + 6));
      }
      const sideMaxH = Math.max(100, Math.floor(vh - touchClear - mapEnd - 10));
      rootStyle.setProperty('--minimap-reserve', `${minimapReserve}px`);
      rootStyle.setProperty('--map-end', `${mapEnd}px`);
      rootStyle.setProperty('--side-rail-max-h', `${sideMaxH}px`);

      nextMetrics += `|f:${footerClear}|tc:${touchClear}|pb:${promptBottom}|mm:${minimapReserve}|me:${mapEnd}`;
      if (!settled && nextMetrics !== prevMetrics) {
        prevMetrics = nextMetrics;
        requestAnimationFrame(() => syncLayoutMetrics(true));
      }
    };

    syncLayoutMetrics();
    window.addEventListener('resize', () => syncLayoutMetrics(false));
    window.addEventListener('orientationchange', () => syncLayoutMetrics(false));
    window.visualViewport?.addEventListener('resize', () => syncLayoutMetrics(false));
    if (typeof ResizeObserver !== 'undefined') {
      this._hudObserver = new ResizeObserver(() => syncLayoutMetrics(false));
      for (const el of [hudTop, tourPill, touchControls, minimapDock, hudBottomLeft, pointerBanner, helpBanner]) {
        if (el) this._hudObserver.observe(el);
      }
    }
    if (typeof MutationObserver !== 'undefined') {
      this._classObserver = new MutationObserver(() => {
        requestAnimationFrame(syncLayoutMetrics);
      });
      for (const el of [tourPill, touchControls, helpBanner, minimapDock]) {
        if (el) {
          this._classObserver.observe(el, { attributes: true, attributeFilter: ['class'], childList: true });
        }
      }
    }
    this._syncLayoutMetrics = syncLayoutMetrics;
  }

  toggleTopMenu(forceState) {
    if (!this.els.menuPanel) return;
    const isCurrentlyOpen = this.els.menuPanel.classList.contains('open');
    const nextOpen = typeof forceState === 'boolean' ? forceState : !isCurrentlyOpen;
    if (nextOpen) {
      this.toggleSideTools(false);
      if (typeof window !== 'undefined' && window.innerWidth <= 760) {
        this.toggleMinimap(false);
      }
    }
    this.els.menuPanel.classList.toggle('open', nextOpen);
    this.els.menuPanel.setAttribute('aria-hidden', String(!nextOpen));
    this.els.hudTop?.classList.toggle('menu-open', nextOpen);
    this.els.mobileMenuBtn?.setAttribute('aria-expanded', String(nextOpen));
  }

  toggleMinimap(forceState) {
    if (!this.els.minimapDock) return;
    const isCurrentlyOpen = this.els.minimapDock.classList.contains('open');
    const nextOpen = typeof forceState === 'boolean' ? forceState : !isCurrentlyOpen;
    if (nextOpen && typeof window !== 'undefined' && window.innerWidth <= 760) {
      this.toggleTopMenu(false);
      this.toggleSideTools(false);
    }
    this.els.minimapDock.classList.toggle('open', nextOpen);
    this.els.minimapToggleBtn?.setAttribute('aria-expanded', String(nextOpen));
    this.els.minimapWrap?.setAttribute('aria-hidden', String(!nextOpen));
  }

  toggleSideTools(forceState) {
    if (!this.els.sideToolsDrawer) return;
    const isCurrentlyOpen = !this.els.sideToolsDrawer.classList.contains('hidden');
    const nextOpen = typeof forceState === 'boolean' ? forceState : !isCurrentlyOpen;
    if (nextOpen) {
      this.toggleTopMenu(false);
    }
    this.els.sideToolsDrawer.classList.toggle('hidden', !nextOpen);
    this.els.sideToolsBtn?.classList.toggle('accent', nextOpen);
    this.els.sideToolsBtn?.setAttribute('aria-expanded', String(nextOpen));
    this.els.sideRailToggleBtn?.setAttribute('aria-expanded', String(nextOpen));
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
    const envChar = tod === 'day' ? '☀' : tod === 'sunset' ? '🌇' : '🌙';
    this.els.envIcon.textContent = envChar;
    this.els.envLabel.textContent = tod.toUpperCase();
    this.els.camLabel.textContent = state.environment.cameraMode === 'isometric' ? 'ISO' : '1ST-P';
    this.els.pixelLabel.textContent = `${state.environment.pixelScale}X PX`;
    this.els.soundBtn.textContent = state.environment.soundEnabled ? 'SFX ON' : 'SFX OFF';
    if (this.els.sideEnvBtn) this.els.sideEnvBtn.textContent = envChar;
    if (this.els.sideCamBtn) this.els.sideCamBtn.textContent = state.environment.cameraMode === 'isometric' ? '📷' : '👁';
    if (this.els.sideSoundBtn) this.els.sideSoundBtn.textContent = state.environment.soundEnabled ? '🔊' : '🔇';
    if (this.els.avatarBtn) {
      this.els.avatarBtn.textContent = state.avatar?.gender === 'female' ? '👩 AVATAR' : '👨 AVATAR';
    }

    // Pointer lock status
    const locked = state.world.pointerLocked;
    this.els.lockDot.classList.toggle('locked', locked);
    this.els.lockText.textContent = locked
      ? 'POINTER LOCKED · MOVE MOUSE TO ORBIT · WASD MOVE · SPACE JUMP · E INTERACT · ESC UNLOCK'
      : 'CLICK VIEWPORT FOR POINTER LOCK · WASD MOVE · SPACE JUMP · SHIFT+DRAG ORBIT · E INTERACT';
    this.els.lockBtn.textContent = locked ? 'UNLOCK (ESC)' : 'LOCK MOUSE';

    // Proximity prompt
    if (nearbyTrigger && !state.world.activePanelId && !state.world.activeModal) {
      const isTouchUi =
        typeof window !== 'undefined' &&
        (window.innerWidth <= 960 || window.matchMedia?.('(pointer: coarse)')?.matches);
      if (this.els.promptKey) {
        this.els.promptKey.textContent = isTouchUi ? '👆' : 'E';
      }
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

  setRideStatus(mountInfo, carrierPhase = 'parked', destTitle = null, carrierId = 'taxi') {
    const isArriving = !mountInfo && carrierPhase === 'arriving';
    const show = Boolean(mountInfo || isArriving);
    this.els.rideBanner?.classList.toggle('hidden', !show);
    if (!show || !this.els.rideStatusText) return;

    const activeId = mountInfo?.id || carrierId;
    this.activeRideCarrier = activeId;
    const showDestBtn = isArriving || activeId === 'taxi' || activeId === 'bus';
    this.els.rideTaxiDestBtn?.classList.toggle('hidden', !showDestBtn);
    if (this.els.rideTaxiDestBtn) {
      this.els.rideTaxiDestBtn.textContent = activeId === 'bus' ? '🚌 BUS STOPS' : '🗺 TAXI DEST';
    }

    if (isArriving) {
      if (activeId === 'bus') {
        this.els.rideStatusText.textContent = destTitle
          ? `🚌 MOHIL EXPRESS BUS EN ROUTE TO BOARD YOU (-> ${destTitle})...`
          : '🚌 CITY EXPRESS BUS APPROACHING YOUR STOP...';
      } else {
        this.els.rideStatusText.textContent = destTitle
          ? `🚖 TAXI ON THE WAY TO PICK YOU UP (THEN -> ${destTitle})...`
          : '🚖 YELLOW CAB EN ROUTE TO YOUR LOCATION...';
      }
      return;
    }

    const spdKmh = Math.round((mountInfo.speed || 0) * 3.6);
    if (mountInfo.id === 'cycle') {
      this.els.rideStatusText.textContent = `🚲 PIXEL BICYCLE · ${spdKmh} km/h · WASD PEDAL · H BELL · F EXIT`;
    } else if (mountInfo.id === 'motorbike') {
      this.els.rideStatusText.textContent = `🏍 TURBO MOTORBIKE · ${spdKmh} km/h · WASD DRIVE · H HORN · F EXIT`;
    } else if (mountInfo.id === 'bus') {
      this.els.rideStatusText.textContent =
        carrierPhase === 'autopilot'
          ? `🚌 MOHIL EXPRESS -> ${destTitle || 'NEXT STOP'} (${spdKmh} km/h) · F EXIT`
          : `🚌 DRIVING CITY EXPRESS BUS · ${spdKmh} km/h · H HORN · F EXIT`;
    } else if (carrierPhase === 'autopilot') {
      this.els.rideStatusText.textContent = `🚖 CHAUFFEUR TAXI -> ${destTitle || 'DESTINATION'} (${spdKmh} km/h) · F EXIT`;
    } else {
      this.els.rideStatusText.textContent = `🚖 DRIVING YELLOW TAXI · ${spdKmh} km/h · WASD STEER · H HONK · F EXIT`;
    }
  }
}

import {
  categorizeRepos,
  computeLanguageStats,
  fetchRepoReadme,
  LANGUAGE_COLORS,
  resolvePlaceRepos,
} from '../services/githubService.js';
import { soundService } from '../services/soundService.js';
import { BUS_STOPS, INTERACTIVE_TRIGGERS, ROOMS } from '../world/HouseData.js';
import { mountContributionSnake } from './miniGames/ContributionSnake.js';
import { mountDroneCrackScanner } from './miniGames/DroneCrackScanner.js';

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function renderMarkdownLite(md) {
  const safe = escapeHtml(md || 'No README content available.');
  return safe
    .replace(/^### (.*)$/gm, '<h4>$1</h4>')
    .replace(/^## (.*)$/gm, '<h3>$1</h3>')
    .replace(/^# (.*)$/gm, '<h2>$1</h2>')
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/^- (.*)$/gm, '<li>$1</li>')
    .replace(/\n{2,}/g, '</p><p>')
    .replace(/\n/g, '<br/>');
}

/**
 * Contextual interactive drawer opened when approaching objects like the
 * Bookshelf, Sofa, Retro TV, Drone Workbench, Arcade Cabinet, or Sundial.
 */
export class InteractiveDrawer {
  constructor({
    drawerEl,
    roomTagEl,
    titleEl,
    bodyEl,
    closeBtn,
    store,
    onEmitBurst,
    onTeleportRoom,
    onToggleDrone,
    onMountVehicle,
    onTaxiDispatch,
    onBusDispatch,
    getBusStatus,
    avatarModal,
    githubModal,
  }) {
    this.drawerEl = drawerEl;
    this.roomTagEl = roomTagEl;
    this.titleEl = titleEl;
    this.bodyEl = bodyEl;
    this.store = store;
    this.onEmitBurst = onEmitBurst;
    this.onTeleportRoom = onTeleportRoom;
    this.onToggleDrone = onToggleDrone;
    this.onMountVehicle = onMountVehicle;
    this.onTaxiDispatch = onTaxiDispatch;
    this.onBusDispatch = onBusDispatch;
    this.getBusStatus = getBusStatus;
    this.avatarModal = avatarModal;
    this.githubModal = githubModal;

    this.activeTrigger = null;
    this.cleanupGame = null;
    this.repoFilter = '';
    this.langFilter = 'ALL';

    closeBtn.addEventListener('click', () => this.close());
  }

  isOpen() {
    return !this.drawerEl.classList.contains('hidden');
  }

  open(trigger) {
    if (!trigger) return;

    if (trigger.kind === 'avatar_customizer') {
      this.avatarModal.open();
      return;
    }
    if (trigger.kind === 'github_connect') {
      this.githubModal.open();
      return;
    }
    if (trigger.kind === 'fly_drone') {
      if (this.onToggleDrone) this.onToggleDrone(true);
      return;
    }
    if (trigger.kind === 'ride_cycle' || trigger.kind === 'ride_moto') {
      const vType = trigger.kind === 'ride_cycle' ? 'cycle' : 'motorbike';
      if (this.onMountVehicle) this.onMountVehicle(vType);
      return;
    }

    this.cleanupActiveGame();
    this.activeTrigger = trigger;
    this.roomTagEl.textContent = trigger.roomId.toUpperCase();
    this.titleEl.textContent = trigger.title;
    this.store.setWorldState({ activePanelId: trigger.id });

    if (this.onEmitBurst) {
      this.onEmitBurst(trigger.markerPos[0], trigger.markerPos[1], trigger.markerPos[2]);
    }
    soundService.playOpenDrawer();

    this.render();
    this.drawerEl.classList.remove('hidden');
  }

  close() {
    this.cleanupActiveGame();
    this.activeTrigger = null;
    this.drawerEl.classList.add('hidden');
    this.store.setWorldState({ activePanelId: null });
    soundService.playClose();
  }

  cleanupActiveGame() {
    if (typeof this.cleanupGame === 'function') {
      this.cleanupGame();
      this.cleanupGame = null;
    }
  }

  render() {
    if (!this.activeTrigger) return;
    this.cleanupActiveGame();
    const state = this.store.getState();
    const gh = state.github;

    switch (this.activeTrigger.kind) {
      case 'github_repos':
        this.renderBookshelf(gh);
        break;
      case 'stack_activity':
        this.renderWorkstation(gh);
        break;
      case 'profile_bio':
        this.renderSofaBio(gh);
        break;
      case 'embedded_media':
        this.renderRetroTV(gh);
        break;
      case 'drone_lab':
        this.renderDroneLab(gh, 'droneWorkbench');
        break;
      case 'rover_arena':
        this.renderDroneLab(gh, 'roverArena');
        break;
      case 'cli_terminal':
        this.renderCliTerminal(state);
        break;
      case 'snake_game':
        this.cleanupGame = mountContributionSnake(this.bodyEl, gh.repos, this.store);
        break;
      case 'hackathons':
        this.renderPlaceRepoList(
          gh,
          'hackathons',
          'HACKATHONS, BOTS & USELESS PROJECTS',
          'HackSphere 3.0, NASA Space Apps 2025, FOSS MBCCET Bot & TinkerHub builds — exact live links.',
          { withSynth: true }
        );
        break;
      case 'agri_eco':
        this.renderPlaceRepoList(
          gh,
          'agriFarm',
          'AGRIVISION AI CROP FARM & ECO LAB',
          'Official Mohilc agriculture AI & environmental web repositories.',
        );
        break;
      case 'munnar_hills':
        this.renderPlaceRepoList(
          gh,
          'munnarHills',
          'MUNNAR TEA HILLS & CULTURAL BUILDS',
          'Munnar Tourism, Earth Bloom & Onam Pookalam repositories.',
        );
        break;
      case 'cafe_food':
        this.renderPlaceRepoList(
          gh,
          'cafeFood',
          'HOSHIKO & BYTE CAFÉ WEB PROJECTS',
          'Hoshiko Web, Hoshiko-CORP, Food-Order UI & EmojiStories (Team_Protein).',
        );
        break;
      case 'house_price_ml':
        this.renderPlaceRepoList(
          gh,
          'housePrice',
          'HOUSE-PRICE ML & GITHUB SIGN',
          'House-Price Flask Magic predictor & Price-Predictor ML repositories.',
          { showSwitchGithub: true }
        );
        break;
      case 'nasa_space':
        this.renderPlaceRepoList(
          gh,
          'nasaSpace',
          'NASA SPACE OBSERVATORY',
          'LoopTroop NASA Space Apps 2025 & NASA Space visualization repositories.',
        );
        break;
      case 'visionsafe_ave':
        this.renderPlaceRepoList(
          gh,
          'visionSafe',
          'VISIONSAFE AI ROAD & SAFETY SYSTEMS',
          'VisionSafeAIRoadAssistant, VisionAidAISafetygent & CrackWise AI repositories.',
        );
        break;
      case 'innovation_tower':
        this.renderPlaceRepoList(
          gh,
          'innovationTower',
          'GITHUB INNOVATION TOWER — FEATURED REPOS',
          '3D Portfolio Source (Portfolio_mohilc), IYAL_model, MeiyonPersonalAI & AgenticEmail builds.',
          { showBrowseAll: true }
        );
        break;
      case 'iyal_foundry':
        this.renderPlaceRepoList(
          gh,
          'iyalFoundry',
          'IYAL_model — PURE-RUST EDGE LLM & ESP32 FOUNDRY',
          'Zero-dependency Rust edge ReAct agent (iyal-rs), OKF+RAG+Jev System-1 pipeline & ESP32 Relay IoT.',
          { showBrowseAll: true }
        );
        break;
      case 'codehut_campus':
        this.renderPlaceRepoList(
          gh,
          'codeHutCampus',
          'CODEHUT PYTHON, YUVA-INTERN & ML ACADEMY',
          'code-hut-py, Yuva data-science internship, StudyMaterial ML-AI notebooks & engineering projects.',
          { showBrowseAll: true }
        );
        break;
      case 'agentic_cloud':
        this.renderPlaceRepoList(
          gh,
          'agenticCloud',
          'AGENTIC CLOUD & AUTOMATION CITADEL',
          'MeiyonPersonalAI, AgenticEmail, Elrics-Task, CynexAI & Echo-Render-Boost platforms.',
          { showBrowseAll: true }
        );
        break;
      case 'eco_harbor':
        this.renderPlaceRepoList(
          gh,
          'ecoHarbor',
          'ECO-LAUNCH HARBOR & WATERFRONT SHOWCASE',
          'Eco-Launch Website Craft, Earth-Bloom Web & Munnar Eco-Tourism coastal builds.',
          { showBrowseAll: true }
        );
        break;
      case 'bus_service':
        this.renderBusService();
        break;
      case 'environment_panel':
        this.renderEnvironmentPanel(state.environment);
        break;
      case 'world_guide':
        this.renderWorldGuide(gh);
        break;
      case 'calling_station':
        this.renderCallingStation(gh);
        break;
      case 'github_spot':
        this.renderGithubSpot(gh);
        break;
      case 'linkedin_spot':
        this.renderLinkedinSpot(gh);
        break;
      case 'call_taxi':
        this.renderTaxiDispatch();
        break;
      case 'world_passport':
        this.renderPassportGuide(state);
        break;
      case 'resume_center':
        this.renderResumeCenter(gh, state);
        break;
      default:
        this.bodyEl.innerHTML = `<p>Interactive trigger: ${escapeHtml(this.activeTrigger.title)}</p>`;
    }
  }

  renderBookshelf(gh) {
    const langs = ['ALL', ...new Set(gh.repos.map((r) => r.language).filter(Boolean))];
    const filtered = gh.repos.filter((repo) => {
      const matchLang = this.langFilter === 'ALL' || repo.language === this.langFilter;
      const q = this.repoFilter.toLowerCase();
      const matchQuery =
        !q ||
        repo.name.toLowerCase().includes(q) ||
        (repo.description || '').toLowerCase().includes(q);
      return matchLang && matchQuery;
    });

    const selectedName = this.store.getState().world.selectedRepoName || filtered[0]?.name;
    const selectedRepo = gh.repos.find((r) => r.name === selectedName) || filtered[0];

    this.bodyEl.innerHTML = `
      <div class="bookshelf-layout">
        <div class="filter-bar">
          <input id="repo-search" class="pixel-input" type="search" placeholder="Search ${gh.repos.length} repositories..." value="${escapeHtml(this.repoFilter)}" />
          <div class="chip-row">
            ${langs
              .slice(0, 7)
              .map(
                (lang) => `
              <button class="pixel-btn small ${this.langFilter === lang ? 'accent' : ''}" data-lang="${escapeHtml(lang)}">
                ${escapeHtml(lang)}
              </button>
            `
              )
              .join('')}
          </div>
        </div>
        <div class="bookshelf-grid">
          <div class="repo-list">
            ${
              filtered.length === 0
                ? '<p class="hint-text">No matching repositories.</p>'
                : filtered
                    .map((r) => {
                      const dotColor = LANGUAGE_COLORS[r.language] || LANGUAGE_COLORS.Default;
                      const isSel = selectedRepo && selectedRepo.name === r.name;
                      return `
                        <button class="repo-card ${isSel ? 'selected' : ''}" data-repo="${escapeHtml(r.name)}">
                          <div class="repo-card-top">
                            <strong>${escapeHtml(r.name)}</strong>
                            <span class="lang-tag"><i style="background:${dotColor}"></i>${escapeHtml(r.language || 'Misc')}</span>
                          </div>
                          <p>${escapeHtml(r.description || 'Repository in @' + gh.username)}</p>
                        </button>
                      `;
                    })
                    .join('')
            }
          </div>
          <div class="repo-detail" id="repo-detail-pane">
            ${selectedRepo ? this.buildRepoDetailMarkup(selectedRepo, gh) : '<p>Select a book from the shelf.</p>'}
          </div>
        </div>
      </div>
    `;

    this.bodyEl.querySelector('#repo-search').addEventListener('input', (e) => {
      this.repoFilter = e.target.value;
      this.renderBookshelf(this.store.getState().github);
      const input = this.bodyEl.querySelector('#repo-search');
      if (input) {
        input.focus();
        input.setSelectionRange(this.repoFilter.length, this.repoFilter.length);
      }
    });

    this.bodyEl.querySelectorAll('[data-lang]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.langFilter = btn.dataset.lang;
        soundService.playCollect();
        this.renderBookshelf(this.store.getState().github);
      });
    });

    this.bodyEl.querySelectorAll('[data-repo]').forEach((btn) => {
      btn.addEventListener('click', () => {
        soundService.playCollect();
        this.store.setWorldState({ selectedRepoName: btn.dataset.repo });
        this.renderBookshelf(this.store.getState().github);
      });
    });

    const loadReadmeBtn = this.bodyEl.querySelector('#btn-load-readme');
    if (loadReadmeBtn && selectedRepo) {
      loadReadmeBtn.addEventListener('click', async () => {
        loadReadmeBtn.disabled = true;
        loadReadmeBtn.textContent = 'LOADING...';
        try {
          const text = await fetchRepoReadme(gh.username, selectedRepo.name);
          this.store.cacheRepoReadme(selectedRepo.full_name, text);
          this.renderBookshelf(this.store.getState().github);
        } catch {
          this.store.cacheRepoReadme(selectedRepo.full_name, 'README.md not found in this repository.');
          this.renderBookshelf(this.store.getState().github);
        }
      });
    }
  }

  buildRepoDetailMarkup(repo, gh) {
    const cachedReadme = gh.readmes[repo.full_name];
    return `
      <h3>${escapeHtml(repo.name)}</h3>
      <div class="meta-pills">
        <span class="pixel-badge small">${escapeHtml(repo.language || 'Code')}</span>
        <span class="pixel-badge small">★ ${repo.stargazers_count || 0}</span>
        <span class="pixel-badge small">⑂ ${repo.forks_count || 0}</span>
      </div>
      <p class="detail-desc">${escapeHtml(repo.description || 'No description provided on GitHub.')}</p>
      <div class="detail-actions">
        <a class="pixel-btn accent small" href="${escapeHtml(repo.html_url)}" target="_blank" rel="noopener noreferrer">OPEN ON GITHUB ↗</a>
        ${
          repo.homepage
            ? `<a class="pixel-btn small" href="${escapeHtml(repo.homepage)}" target="_blank" rel="noopener noreferrer">LIVE DEMO ↗</a>`
            : ''
        }
        ${!cachedReadme ? `<button class="pixel-btn small" id="btn-load-readme">FETCH README.MD</button>` : ''}
      </div>
      <div class="readme-box">
        ${
          cachedReadme
            ? `<div class="readme-content"><p>${renderMarkdownLite(cachedReadme.slice(0, 2200))}</p></div>`
            : `<p class="hint-text">Click "FETCH README.MD" to pull live documentation directly from GitHub API.</p>`
        }
      </div>
    `;
  }

  renderWorkstation(gh) {
    const langStats = computeLanguageStats(gh.repos);
    const events = gh.events || [];

    this.bodyEl.innerHTML = `
      <div class="stack-panel">
        <div class="section-block">
          <h3>LANGUAGE BREAKDOWN (${gh.repos.length} REPOS)</h3>
          <div class="lang-bars">
            ${langStats
              .slice(0, 7)
              .map(
                (s) => `
              <div class="lang-bar-row">
                <span class="lang-name">${escapeHtml(s.language)}</span>
                <div class="bar-track"><div class="bar-fill" style="width:${Math.max(6, s.percent)}%;background:${s.color}"></div></div>
                <span class="lang-pct">${s.count} (${s.percent}%)</span>
              </div>
            `
              )
              .join('')}
          </div>
        </div>
        <div class="section-block">
          <h3>RECENT GITHUB ACTIVITY</h3>
          <ul class="event-list">
            ${
              events.length === 0
                ? '<li>No recent public events returned.</li>'
                : events
                    .slice(0, 8)
                    .map(
                      (ev) => `
                  <li>
                    <span class="pixel-badge small">${escapeHtml((ev.type || '').replace('Event', ''))}</span>
                    <strong>${escapeHtml(ev.repo?.name || '')}</strong>
                    <small>${escapeHtml((ev.created_at || '').slice(0, 10))}</small>
                  </li>
                `
                    )
                    .join('')
            }
          </ul>
        </div>
      </div>
    `;
  }

  renderSofaBio(gh) {
    const p = gh.profile || {};
    const customPhoto = this.store.getState().avatar?.customPhotoUrl;
    const photoSrc = customPhoto || p.avatar_url || 'https://avatars.githubusercontent.com/u/176016365?v=4';
    this.bodyEl.innerHTML = `
      <div class="bio-panel">
        <div class="bio-header">
          <img class="pixel-avatar-img" src="${escapeHtml(photoSrc)}" referrerpolicy="no-referrer" alt="${escapeHtml(p.login || gh.username)}" />
          <div>
            <h3>${escapeHtml(p.name || p.login || gh.username)}</h3>
            <p class="bio-handle">@${escapeHtml(p.login || gh.username)}</p>
            <p>${escapeHtml(p.bio || 'CSE-AI Undergraduate · AI/ML, Computer Vision, Full-Stack & UAV Robotics')}</p>
            <div class="meta-pills">
              <span class="pixel-badge small">REPOS: ${p.public_repos ?? gh.repos.length}</span>
              <span class="pixel-badge small">FOLLOWERS: ${p.followers ?? 0}</span>
              <span class="pixel-badge small">FOLLOWING: ${p.following ?? 0}</span>
            </div>
          </div>
        </div>
        <div class="readme-box">
          <div class="readme-content"><p>${renderMarkdownLite((gh.profileReadme || '').slice(0, 2200))}</p></div>
        </div>
        <div class="detail-actions">
          <a class="pixel-btn accent small" href="${escapeHtml(p.html_url || `https://github.com/${gh.username}`)}" target="_blank" rel="noopener noreferrer">VIEW GITHUB PROFILE ↗</a>
        </div>
      </div>
    `;
  }

  renderRetroTV(gh) {
    const mediaRepos = categorizeRepos(gh.repos).webMedia.filter((r) => r.homepage);
    const showcase = mediaRepos.length ? mediaRepos : gh.repos.slice(0, 4);
    let activeIdx = 0;

    const renderChannel = () => {
      const repo = showcase[activeIdx] || showcase[0];
      const hasLive = Boolean(repo?.homepage);
      this.bodyEl.innerHTML = `
        <div class="tv-panel">
          <div class="tv-channels">
            ${showcase
              .slice(0, 6)
              .map(
                (r, idx) => `
              <button class="pixel-btn small ${idx === activeIdx ? 'accent' : ''}" data-ch="${idx}">
                CH${idx + 1}: ${escapeHtml(r.name.slice(0, 14))}
              </button>
            `
              )
              .join('')}
          </div>
          <div class="tv-screen-frame">
            <div class="tv-preview-card" id="tv-preview-stage">
              <div class="tv-scanlines"></div>
              <span class="pixel-badge small">LIVE DEPLOYMENT PREVIEW</span>
              <h3>${escapeHtml(repo?.name || 'Portfolio Channel')}</h3>
              <p>${escapeHtml(repo?.description || 'Interactive web application deployed from GitHub.')}</p>
              <div class="tv-url">${escapeHtml(repo?.homepage || repo?.html_url || '')}</div>
              <div class="detail-actions">
                ${
                  hasLive
                    ? `<button class="pixel-btn accent small" id="btn-embed-iframe">LOAD LIVE IFRAME</button>
                       <a class="pixel-btn small" href="${escapeHtml(repo.homepage)}" target="_blank" rel="noopener noreferrer">LAUNCH FULLSITE ↗</a>`
                    : `<a class="pixel-btn accent small" href="${escapeHtml(repo?.html_url || '#')}" target="_blank" rel="noopener noreferrer">VIEW SOURCE ↗</a>`
                }
              </div>
            </div>
          </div>
        </div>
      `;

      this.bodyEl.querySelectorAll('[data-ch]').forEach((btn) => {
        btn.addEventListener('click', () => {
          activeIdx = Number(btn.dataset.ch);
          soundService.playCollect();
          renderChannel();
        });
      });

      const embedBtn = this.bodyEl.querySelector('#btn-embed-iframe');
      if (embedBtn && hasLive) {
        embedBtn.addEventListener('click', () => {
          const stage = this.bodyEl.querySelector('#tv-preview-stage');
          stage.innerHTML = `
            <iframe class="tv-iframe" src="${escapeHtml(repo.homepage)}" title="${escapeHtml(repo.name)}" loading="lazy" sandbox="allow-scripts allow-same-origin allow-forms"></iframe>
          `;
        });
      }
    };

    renderChannel();
  }

  renderDroneLab(gh, placeKey = 'droneWorkbench') {
    const aiRepos = resolvePlaceRepos(gh.repos, placeKey, gh.username).slice(0, 4);
    const titleText =
      placeKey === 'roverArena'
        ? 'RESCUE ROVER, CRACKWISE AI & UAV REPOS'
        : 'AI, COMPUTER VISION & UAV LAB REPOS';
    this.bodyEl.innerHTML = `
      <div class="lab-split">
        <div class="lab-repos">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px">
            <h3>${titleText}</h3>
            <button class="pixel-btn accent small" id="btn-launch-3d-drone">🛸 FLY 3D LAB DRONE</button>
          </div>
          <div class="chip-grid">
            ${aiRepos
              .map(
                (r) => `
              <div class="repo-card">
                <div class="repo-card-top">
                  <strong>${escapeHtml(r.name)}</strong>
                  <span class="pixel-badge small">${escapeHtml(r.language || 'AI')}</span>
                </div>
                <p>${escapeHtml(r.description || 'AI / Hardware system')}</p>
                <div class="detail-actions" style="margin-top:8px">
                  <a class="pixel-btn accent small" href="${escapeHtml(r.html_url)}" target="_blank" rel="noopener noreferrer">GITHUB ↗</a>
                  ${
                    r.homepage
                      ? `<a class="pixel-btn small" href="${escapeHtml(r.homepage)}" target="_blank" rel="noopener noreferrer">LIVE DEMO ↗</a>`
                      : ''
                  }
                </div>
              </div>
            `
              )
              .join('')}
          </div>
        </div>
        <div id="drone-game-host"></div>
      </div>
    `;

    const launchDroneBtn = this.bodyEl.querySelector('#btn-launch-3d-drone');
    if (launchDroneBtn) {
      launchDroneBtn.addEventListener('click', () => {
        this.close();
        if (this.onToggleDrone) this.onToggleDrone(true);
      });
    }

    const gameHost = this.bodyEl.querySelector('#drone-game-host');
    this.cleanupGame = mountDroneCrackScanner(gameHost, this.store);
  }

  renderCliTerminal(state) {
    const gh = state.github;
    this.bodyEl.innerHTML = `
      <div class="cli-wrap">
        <div class="cli-output" id="cli-output">
          <div>MOHILC-OS v2.6 [CONNECTED TO GITHUB: @${escapeHtml(gh.username)}]</div>
          <div>Type <code>help</code> for commands: <code>whoami</code>, <code>ls</code>, <code>stats</code>, <code>time day|night|sunset</code>, <code>clear</code></div>
        </div>
        <form id="cli-form" class="cli-input-row">
          <span>$</span>
          <input id="cli-input" class="pixel-input" type="text" placeholder="Enter command (e.g. ls, stats, whoami)..." autocomplete="off" />
          <button class="pixel-btn accent small" type="submit">RUN</button>
        </form>
      </div>
    `;

    const out = this.bodyEl.querySelector('#cli-output');
    const form = this.bodyEl.querySelector('#cli-form');
    const input = this.bodyEl.querySelector('#cli-input');
    input.focus();

    const appendLine = (text) => {
      const div = document.createElement('div');
      div.textContent = text;
      out.appendChild(div);
      out.scrollTop = out.scrollHeight;
    };

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const raw = input.value.trim();
      if (!raw) return;
      appendLine(`$ ${raw}`);
      input.value = '';
      soundService.playTone(520, 0.04, 'square', 0.02);

      const [cmd, arg] = raw.toLowerCase().split(/\s+/);
      if (cmd === 'help') {
        appendLine('Commands: whoami | ls | stats | time <day|sunset|night> | clear');
      } else if (cmd === 'whoami') {
        appendLine(`${gh.profile?.name || gh.username} (@${gh.username}) — ${gh.profile?.bio || 'AI & Robotics Developer'}`);
      } else if (cmd === 'ls') {
        appendLine(gh.repos.slice(0, 12).map((r) => `${r.name} [${r.language || 'Misc'}]`).join('  |  '));
      } else if (cmd === 'stats') {
        const top = computeLanguageStats(gh.repos).slice(0, 4).map((l) => `${l.language}:${l.count}`).join(', ');
        appendLine(`Repos: ${gh.repos.length} · Top Stack: ${top}`);
      } else if (cmd === 'time' && ['day', 'sunset', 'night'].includes(arg)) {
        this.store.updateEnvironment({ timeOfDay: arg });
        appendLine(`Environment lighting switched to ${arg.toUpperCase()}.`);
      } else if (cmd === 'clear') {
        out.innerHTML = '';
      } else {
        appendLine(`Unknown command: ${cmd}. Try 'help'.`);
      }
    });
  }

  renderPlaceRepoList(gh, placeKey, heading, subtitle, opts = {}) {
    const items = resolvePlaceRepos(gh.repos, placeKey, gh.username);
    this.bodyEl.innerHTML = `
      <div class="hack-panel">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
          <h3 style="margin:0;color:var(--gold);font-size:13px;">${escapeHtml(heading)}</h3>
          <div class="detail-actions">
            ${opts.showBrowseAll ? `<button class="pixel-btn accent small" id="place-browse-all">EXPLORE ALL ${gh.repos.length} REPOS</button>` : ''}
            ${opts.showSwitchGithub ? `<button class="pixel-btn small" id="place-switch-gh">⚙ SWITCH GITHUB USER</button>` : ''}
          </div>
        </div>
        <p class="hint-text">${escapeHtml(subtitle)}</p>
        <div class="chip-grid">
          ${items
            .map(
              (r) => `
            <div class="repo-card">
              <div class="repo-card-top">
                <strong>${escapeHtml(r.name)}</strong>
                <span class="pixel-badge small">${escapeHtml(r.language || 'Code')}</span>
              </div>
              <p>${escapeHtml(r.description || 'Repository in @' + gh.username)}</p>
              <div class="detail-actions" style="margin-top:8px">
                <a class="pixel-btn accent small" href="${escapeHtml(r.html_url)}" target="_blank" rel="noopener noreferrer">GITHUB REPO ↗</a>
                ${
                  r.homepage
                    ? `<a class="pixel-btn small" href="${escapeHtml(r.homepage)}" target="_blank" rel="noopener noreferrer">LIVE DEMO ↗</a>`
                    : ''
                }
              </div>
            </div>
          `
            )
            .join('')}
        </div>
        ${
          opts.withSynth
            ? `<div class="synth-bar">
                <span>8-BIT TROPHY SYNTH:</span>
                ${[261.6, 329.6, 392.0, 523.2, 659.2]
                  .map((freq, i) => `<button class="pixel-btn small" data-note="${freq}">NOTE ${i + 1}</button>`)
                  .join('')}
              </div>`
            : ''
        }
      </div>
    `;

    this.bodyEl.querySelector('#place-browse-all')?.addEventListener('click', () => {
      this.open({
        id: 'quick-repos',
        roomId: 'study',
        title: 'ALL GITHUB REPOSITORIES',
        kind: 'github_repos',
        markerPos: [0, 1.5, 0],
      });
    });
    this.bodyEl.querySelector('#place-switch-gh')?.addEventListener('click', () => {
      this.close();
      this.githubModal.open();
    });
    this.bodyEl.querySelectorAll('[data-note]').forEach((btn) => {
      btn.addEventListener('click', () => {
        soundService.playTone(Number(btn.dataset.note), 0.16, 'square', 0.05);
      });
    });
  }

  renderEnvironmentPanel(env) {
    this.bodyEl.innerHTML = `
      <div class="env-panel">
        <div class="custom-group">
          <label>LIGHTING & SKY PRESET</label>
          <div class="chip-row">
            ${['day', 'sunset', 'night']
              .map(
                (t) => `
              <button class="pixel-btn ${env.timeOfDay === t ? 'accent' : ''}" data-tod="${t}">
                ${t.toUpperCase()}
              </button>
            `
              )
              .join('')}
          </div>
        </div>
        <div class="custom-group">
          <label>RETRO PIXEL RESOLUTION</label>
          <div class="chip-row">
            ${[1, 2, 3]
              .map(
                (s) => `
              <button class="pixel-btn ${env.pixelScale === s ? 'accent' : ''}" data-px="${s}">
                ${s}X ${s === 1 ? '(HD)' : s === 2 ? '(RETRO)' : '(CHUNKY)'}
              </button>
            `
              )
              .join('')}
          </div>
        </div>
        <div class="custom-group">
          <label>CAMERA PROJECTION MODE</label>
          <div class="chip-row">
            <button class="pixel-btn ${env.cameraMode === 'isometric' ? 'accent' : ''}" data-cam="isometric">ISOMETRIC ORTHO</button>
            <button class="pixel-btn ${env.cameraMode === 'firstPerson' ? 'accent' : ''}" data-cam="firstPerson">1ST-PERSON ORTHO</button>
          </div>
        </div>
      </div>
    `;

    this.bodyEl.querySelectorAll('[data-tod]').forEach((btn) => {
      btn.addEventListener('click', () => {
        soundService.playCollect();
        this.store.updateEnvironment({ timeOfDay: btn.dataset.tod });
        this.renderEnvironmentPanel(this.store.getState().environment);
      });
    });
    this.bodyEl.querySelectorAll('[data-px]').forEach((btn) => {
      btn.addEventListener('click', () => {
        soundService.playCollect();
        this.store.updateEnvironment({ pixelScale: Number(btn.dataset.px) });
        this.renderEnvironmentPanel(this.store.getState().environment);
      });
    });
    this.bodyEl.querySelectorAll('[data-cam]').forEach((btn) => {
      btn.addEventListener('click', () => {
        soundService.playCollect();
        this.store.updateEnvironment({ cameraMode: btn.dataset.cam });
        this.renderEnvironmentPanel(this.store.getState().environment);
      });
    });
  }

  renderWorldGuide(gh) {
    const p = gh.profile || {};
    const customPhoto = this.store.getState().avatar?.customPhotoUrl;
    const photoSrc = customPhoto || p.avatar_url || 'https://avatars.githubusercontent.com/u/176016365?v=4';
    const featuredRooms = ROOMS.filter((r) => !['avenue', 'downtown-skyline'].includes(r.id));

    this.bodyEl.innerHTML = `
      <div class="bio-panel">
        <div class="bio-header">
          <img class="pixel-avatar-img" src="${escapeHtml(photoSrc)}" referrerpolicy="no-referrer" alt="${escapeHtml(p.login || gh.username)}" />
          <div>
            <h3>${escapeHtml(p.name || 'Mohil C')} — INTERACTIVE 3D PORTFOLIO</h3>
            <p class="bio-handle">@${escapeHtml(p.login || gh.username)} · ${gh.repos.length} GitHub Repositories</p>
            <p>${escapeHtml(p.bio || 'CSE-AI Undergraduate · AI/ML, Computer Vision, UAV Robotics & Full-Stack Web')}</p>
            <div class="detail-actions" style="margin-top:6px">
              <button class="pixel-btn accent small" id="guide-open-repos">BROWSE ALL ${gh.repos.length} REPOS</button>
              <a class="pixel-btn small" href="${escapeHtml(p.html_url || `https://github.com/${gh.username}`)}" target="_blank" rel="noopener noreferrer">GITHUB PROFILE ↗</a>
            </div>
          </div>
        </div>
        <p class="hint-text">
          Walk with <strong>WASD</strong>, jump with <strong>SPACE</strong>, click the viewport for <strong>Pointer Lock</strong>, or jump straight to any themed zone below:
        </p>
        <div class="chip-grid">
          ${featuredRooms
            .map((r) => {
              const roomTriggers = INTERACTIVE_TRIGGERS.filter((t) => t.roomId === r.id);
              return `
                <div class="repo-card">
                  <div class="repo-card-top">
                    <strong>${escapeHtml(r.name)}</strong>
                    <button class="pixel-btn accent small" data-go-room="${escapeHtml(r.id)}">GO THERE ➔</button>
                  </div>
                  <p>${escapeHtml(r.subtitle)}</p>
                  <p style="color:var(--accent);margin-top:4px">${escapeHtml(roomTriggers.map((t) => t.title).join(' · '))}</p>
                </div>
              `;
            })
            .join('')}
        </div>
      </div>
    `;

    this.bodyEl.querySelector('#guide-open-repos').addEventListener('click', () => {
      this.open({
        id: 'quick-repos',
        roomId: 'study',
        title: 'ALL GITHUB REPOSITORIES',
        kind: 'github_repos',
        markerPos: [0, 1.5, 0],
      });
    });

    this.bodyEl.querySelectorAll('[data-go-room]').forEach((btn) => {
      btn.addEventListener('click', () => {
        soundService.playRoomEnter();
        if (this.onTeleportRoom) this.onTeleportRoom(btn.dataset.goRoom);
      });
    });
  }

  renderCallingStation(gh) {
    const p = gh.profile || {};
    const email = gh.socialLinks?.email || 'mohilc24@gmail.com';
    const linkedin = gh.socialLinks?.linkedin || 'https://www.linkedin.com/in/mohil-c-469955292';
    const githubUrl = p.html_url || `https://github.com/${gh.username}`;

    this.bodyEl.innerHTML = `
      <div class="bio-panel">
        <div class="info-banner" style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;padding:10px;background:#0f172a;border:2px solid #38bdf8;">
          <div>
            <strong>📞 DIRECT CALLING & CONTACT STATION</strong>
            <div class="hint-text" id="call-status-text">LINE READY · ${escapeHtml(email)}</div>
          </div>
          <button class="pixel-btn accent small" id="btn-ring-phone">🔔 RING MOHIL</button>
        </div>

        <form id="contact-quick-form" class="connect-form">
          <div class="custom-group">
            <label for="contact-sender">YOUR NAME / COMPANY</label>
            <input id="contact-sender" class="pixel-input" type="text" placeholder="e.g. Recruiter / Teammate" required />
          </div>
          <div class="custom-group">
            <label for="contact-msg">MESSAGE</label>
            <input id="contact-msg" class="pixel-input" type="text" placeholder="Hi Mohil, let's collaborate on AI / Web / Robotics..." required />
          </div>
          <div class="detail-actions">
            <button type="submit" class="pixel-btn accent small">✉ SEND VIA EMAIL</button>
            <button type="button" class="pixel-btn small" id="btn-copy-email">📋 COPY EMAIL</button>
            <a class="pixel-btn small" href="${escapeHtml(linkedin)}" target="_blank" rel="noopener noreferrer">LINKEDIN ↗</a>
            <a class="pixel-btn small" href="${escapeHtml(githubUrl)}" target="_blank" rel="noopener noreferrer">GITHUB ↗</a>
          </div>
        </form>
      </div>
    `;

    const statusEl = this.bodyEl.querySelector('#call-status-text');
    this.bodyEl.querySelector('#btn-ring-phone').addEventListener('click', () => {
      soundService.playPhoneRing();
      statusEl.textContent = `RINGING ${p.name || gh.username}... CHECK EMAIL OR LINKEDIN BELOW!`;
      statusEl.style.color = '#facc15';
    });

    this.bodyEl.querySelector('#btn-copy-email').addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(email);
        statusEl.textContent = `COPIED: ${email}`;
        statusEl.style.color = '#4ade80';
        soundService.playCollect();
      } catch {
        statusEl.textContent = `EMAIL: ${email}`;
      }
    });

    this.bodyEl.querySelector('#contact-quick-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const sender = this.bodyEl.querySelector('#contact-sender').value.trim();
      const msg = this.bodyEl.querySelector('#contact-msg').value.trim();
      const subject = encodeURIComponent(`Portfolio Contact from ${sender}`);
      const body = encodeURIComponent(`Hi Mohil,\n\n${msg}\n\n— ${sender}`);
      window.open(`mailto:${email}?subject=${subject}&body=${body}`, '_blank');
      statusEl.textContent = 'OPENED EMAIL CLIENT!';
    });
  }

  renderGithubSpot(gh) {
    const p = gh.profile || {};
    const topLangs = computeLanguageStats(gh.repos).slice(0, 4);
    this.bodyEl.innerHTML = `
      <div class="bio-panel">
        <div class="bio-header">
          <img class="pixel-avatar-img" src="${escapeHtml(p.avatar_url || 'https://avatars.githubusercontent.com/u/176016365?v=4')}" referrerpolicy="no-referrer" alt="${escapeHtml(gh.username)}" />
          <div>
            <h3>GITHUB SPOT — @${escapeHtml(p.login || gh.username)}</h3>
            <p class="bio-handle">${p.public_repos ?? gh.repos.length} Public Repositories · ${p.followers ?? 0} Followers</p>
            <div class="meta-pills">
              ${topLangs.map((l) => `<span class="pixel-badge small">${escapeHtml(l.language)} (${l.count})</span>`).join('')}
            </div>
          </div>
        </div>
        <div class="chip-grid">
          ${gh.repos
            .slice(0, 4)
            .map(
              (r) => `
            <a class="repo-card" href="${escapeHtml(r.html_url)}" target="_blank" rel="noopener noreferrer">
              <div class="repo-card-top">
                <strong>${escapeHtml(r.name)}</strong>
                <span class="pixel-badge small">${escapeHtml(r.language || 'Code')}</span>
              </div>
              <p>${escapeHtml(r.description || 'Repository in @' + gh.username)}</p>
            </a>
          `
            )
            .join('')}
        </div>
        <div class="detail-actions">
          <button class="pixel-btn accent small" id="spot-open-all-repos">EXPLORE ALL ${gh.repos.length} REPOS</button>
          <a class="pixel-btn small" href="${escapeHtml(p.html_url || `https://github.com/${gh.username}`)}" target="_blank" rel="noopener noreferrer">OPEN GITHUB.COM ↗</a>
        </div>
      </div>
    `;

    this.bodyEl.querySelector('#spot-open-all-repos').addEventListener('click', () => {
      this.open({
        id: 'quick-repos',
        roomId: 'study',
        title: 'ALL GITHUB REPOSITORIES',
        kind: 'github_repos',
        markerPos: [0, 1.5, 0],
      });
    });
  }

  renderLinkedinSpot(gh) {
    const p = gh.profile || {};
    const linkedin = gh.socialLinks?.linkedin || 'https://www.linkedin.com/in/mohil-c-469955292';
    const customPhoto = this.store.getState().avatar?.customPhotoUrl;
    const photoSrc = customPhoto || p.avatar_url || 'https://avatars.githubusercontent.com/u/176016365?v=4';

    this.bodyEl.innerHTML = `
      <div class="bio-panel">
        <div class="bio-header">
          <img class="pixel-avatar-img" src="${escapeHtml(photoSrc)}" referrerpolicy="no-referrer" alt="${escapeHtml(p.name || 'Mohil C')}" />
          <div>
            <h3>${escapeHtml(p.name || 'Mohil C')} — LINKEDIN</h3>
            <p class="bio-handle">B.Tech CSE (Artificial Intelligence) · AI/ML, Computer Vision, UAV Robotics & Full-Stack</p>
            <div class="meta-pills">
              <span class="pixel-badge small">PYTHON / YOLOv8</span>
              <span class="pixel-badge small">REACT / THREE.JS</span>
              <span class="pixel-badge small">ESP32 / UAV</span>
              <span class="pixel-badge small">NASA SPACE APPS</span>
            </div>
          </div>
        </div>
        <div class="readme-box">
          <p><strong>Highlights:</strong></p>
          <ul>
            <li>AI-powered Computer Vision systems (<strong>CrackWise AI</strong>, <strong>AgriVision AI</strong>, <strong>VisionSafe AI Road Assistant</strong>)</li>
            <li>Autonomous Robotics & Embedded Systems (<strong>Rescue Rover</strong>, ESP32-CAM, UAV telemetry)</li>
            <li>Full-Stack & Hackathons (<strong>HackSphere 3.0</strong>, <strong>NASA Space Apps 2025</strong>, <strong>FOSS MBCCET Bot</strong>)</li>
          </ul>
        </div>
        <div class="detail-actions">
          <a class="pixel-btn accent small" href="${escapeHtml(linkedin)}" target="_blank" rel="noopener noreferrer">CONNECT ON LINKEDIN ↗</a>
          <button class="pixel-btn small" id="li-visit-resume">📄 VISIT SEPARATE RESUME PAVILION</button>
          <button class="pixel-btn small" id="li-open-call">📞 OPEN CALLING STATION</button>
        </div>
      </div>
    `;

    this.bodyEl.querySelector('#li-visit-resume').addEventListener('click', () => {
      this.onTeleportRoom?.('resume-office');
      this.open({
        id: 'resume-center',
        roomId: 'resume-office',
        title: 'RESUME & CV PAVILION',
        kind: 'resume_center',
        markerPos: [52.0, 4.2, 39.5],
      });
    });
    this.bodyEl.querySelector('#li-open-call').addEventListener('click', () => {
      this.renderCallingStation(this.store.getState().github);
    });
  }

  renderTaxiDispatch() {
    const indoorRooms = new Set(['living', 'study', 'lab', 'arcade']);
    const outdoorSpots = INTERACTIVE_TRIGGERS.filter(
      (t) =>
        !['parked-cycle', 'parked-moto', 'taxi-stand'].includes(t.id) &&
        !t.id.startsWith('bus-stop-') &&
        !indoorRooms.has(t.roomId)
    );
    const outdoorDistricts = ROOMS.filter(
      (r) => !indoorRooms.has(r.id) && !['avenue', 'downtown-skyline'].includes(r.id)
    );
    const indoorRoomList = ROOMS.filter((r) => indoorRooms.has(r.id));

    this.bodyEl.innerHTML = `
      <div class="bio-panel">
        <div class="info-banner" style="padding:12px;background:#0f172a;border:2px solid var(--gold);">
          <strong>🚖 CITY TAXI & EXPRESS OUTDOOR RIDE</strong>
          <p class="hint-text" style="margin-top:5px;">
            Vehicles run <strong>outdoors only</strong> so the house rooms stay cozy! Pick any city landmark for chauffeur drop-off, or hop on the Cycle (West Gate) or Motorbike (East Café Bay).
          </p>
        </div>

        <div class="detail-actions">
          <button class="pixel-btn accent small" id="taxi-drive-self">🚖 DRIVE TAXI MYSELF</button>
          <button class="pixel-btn small" id="taxi-open-bus">🚌 CITY BUS (ALL 9 STOPS)</button>
          <button class="pixel-btn small" id="taxi-ride-cycle">🚲 CYCLE (WEST GATE)</button>
          <button class="pixel-btn small" id="taxi-ride-moto">🏍 MOTORBIKE (EAST BAY)</button>
        </div>

        <div>
          <div class="map-dir-title">OUTDOOR DISTRICTS (DIRECT CHAUFFEUR)</div>
          <div class="chip-row">
            ${outdoorDistricts
              .map(
                (r) =>
                  `<button class="pixel-btn accent small" data-taxi-dest="${r.spawn.x},${r.spawn.z}" data-taxi-title="${escapeHtml(r.name)}">🚖 ${escapeHtml(r.name)}</button>`
              )
              .join('')}
          </div>
        </div>

        <div>
          <div class="map-dir-title">HOUSE ROOMS (DROPS OFF AT FRONT GATE)</div>
          <div class="chip-row">
            ${indoorRoomList
              .map(
                (r) =>
                  `<button class="pixel-btn small" data-taxi-dest="${r.spawn.x},${r.spawn.z}" data-taxi-title="${escapeHtml(r.name)}">🚪 ${escapeHtml(r.name)}</button>`
              )
              .join('')}
          </div>
        </div>

        <div>
          <div class="map-dir-title">ALL OUTDOOR LANDMARKS (${outdoorSpots.length})</div>
          <div class="chip-grid">
            ${outdoorSpots
              .map(
                (s) => `
              <button class="repo-card" data-taxi-dest="${s.x},${s.z}" data-taxi-title="${escapeHtml(s.title)}">
                <div class="repo-card-top">
                  <strong>🚖 ${escapeHtml(s.title)}</strong>
                  <span class="pixel-badge small">${escapeHtml(s.roomId.toUpperCase())}</span>
                </div>
                <p>${escapeHtml(s.prompt)}</p>
              </button>
            `
              )
              .join('')}
          </div>
        </div>
      </div>
    `;

    this.bodyEl.querySelector('#taxi-drive-self').addEventListener('click', () => {
      this.close();
      this.onMountVehicle?.('taxi');
    });
    this.bodyEl.querySelector('#taxi-open-bus')?.addEventListener('click', () => {
      this.renderBusService();
    });
    this.bodyEl.querySelector('#taxi-ride-cycle').addEventListener('click', () => {
      this.close();
      this.onMountVehicle?.('cycle');
    });
    this.bodyEl.querySelector('#taxi-ride-moto').addEventListener('click', () => {
      this.close();
      this.onMountVehicle?.('motorbike');
    });

    this.bodyEl.querySelectorAll('[data-taxi-dest]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const [x, z] = btn.dataset.taxiDest.split(',').map(Number);
        const title = btn.dataset.taxiTitle || 'Destination';
        this.close();
        this.onTaxiDispatch?.({ x, z, title });
      });
    });
  }

  renderBusService() {
    const status = this.getBusStatus?.() || {
      x: -7.5,
      z: 22.0,
      phase: 'route',
      currentStop: BUS_STOPS[0],
      speed: 0,
      playerX: 0,
      playerZ: 14.5,
    };
    const busDist = Math.round(Math.hypot((status.x || 0) - (status.playerX || 0), (status.z || 0) - (status.playerZ || 0)));
    const activeStopId = this.activeTrigger?.stopId || null;

    this.bodyEl.innerHTML = `
      <div class="bio-panel">
        <div class="info-banner" style="padding:12px;background:#0f172a;border:2px solid #38bdf8;">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
            <strong style="color:#38bdf8;">🚌 MOHIL EXPRESS — LIVE 9-STOP CITY BUS SERVICE</strong>
            <span class="pixel-badge small">${escapeHtml(String(status.phase || 'route').toUpperCase())} · ${busDist}m AWAY</span>
          </div>
          <p class="hint-text" style="margin-top:6px;">
            Currently serving: <strong>${escapeHtml(status.currentStop?.name || 'VisionSafe Ave')}</strong> · Free continuous express transit connecting all districts, Harbor Pier, IYAL Foundry &amp; Munnar Hills.
          </p>
        </div>

        <div class="detail-actions">
          <button class="pixel-btn accent small" id="bus-call-here">🚌 CALL BUS TO PICK ME UP</button>
          <button class="pixel-btn small" id="bus-drive-self">🎮 DRIVE BUS MYSELF</button>
          <button class="pixel-btn small" id="bus-switch-taxi">🚖 TAXI INSTEAD</button>
        </div>

        <div>
          <div class="map-dir-title">ALL BUS STOPS &amp; DISTRICTS (${BUS_STOPS.length} EXPRESS STOPS)</div>
          <div class="chip-grid">
            ${BUS_STOPS.map(
              (s, idx) => `
              <div class="repo-card ${activeStopId === s.id ? 'selected' : ''}" style="display:flex;flex-direction:column;justify-content:space-between;gap:6px;">
                <div class="repo-card-top">
                  <strong>🚌 STOP ${idx + 1}: ${escapeHtml(s.name)}</strong>
                  ${activeStopId === s.id ? '<span class="pixel-badge small">HERE</span>' : ''}
                </div>
                <div class="detail-actions">
                  <button class="pixel-btn accent small" data-bus-dest="${s.stopX},${s.stopZ}" data-bus-title="${escapeHtml(s.name)}">
                    🚌 RIDE BUS HERE
                  </button>
                  <button class="pixel-btn small" data-bus-walk="${s.stopX},${s.stopZ}" data-bus-title="${escapeHtml(s.name)}">
                    ⚡ JUMP TO STOP
                  </button>
                </div>
              </div>
            `
            ).join('')}
          </div>
        </div>
      </div>
    `;

    this.bodyEl.querySelector('#bus-call-here')?.addEventListener('click', () => {
      this.close();
      this.onBusDispatch?.(null);
    });
    this.bodyEl.querySelector('#bus-drive-self')?.addEventListener('click', () => {
      this.close();
      this.onMountVehicle?.('bus');
    });
    this.bodyEl.querySelector('#bus-switch-taxi')?.addEventListener('click', () => {
      this.renderTaxiDispatch();
    });
    this.bodyEl.querySelectorAll('[data-bus-dest]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const [x, z] = btn.dataset.busDest.split(',').map(Number);
        const title = btn.dataset.busTitle || 'Bus Stop';
        this.close();
        this.onBusDispatch?.({ x, z, title });
      });
    });
    this.bodyEl.querySelectorAll('[data-bus-walk]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const [x, z] = btn.dataset.busWalk.split(',').map(Number);
        this.close();
        this.onTeleportPoint?.(x, z);
      });
    });
  }

  renderPassportGuide(state) {
    const visited = new Set(state.world.visitedStations || []);
    const total = INTERACTIVE_TRIGGERS.length;
    const count = visited.size;

    this.bodyEl.innerHTML = `
      <div class="bio-panel">
        <div class="info-banner" style="padding:12px;background:#0f172a;border:2px solid var(--accent);display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
          <div>
            <strong>📖 PORTFOLIO VISITOR PASSPORT · ${count}/${total} DISCOVERED</strong>
            <p class="hint-text" style="margin-top:4px;">Walk close to glowing crystals & press <strong>[E]</strong> to stamp each landmark in your passport.</p>
          </div>
          <span class="pixel-badge">${Math.round((count / total) * 100)}% COMPLETE</span>
        </div>

        <div class="info-banner" style="padding:10px;background:#111729;border:2px solid #334155;">
          <strong>🧭 HOW TO EXPLORE IN 10 SECONDS</strong>
          <p class="hint-text" style="margin-top:4px;">
            <strong>Move:</strong> WASD / Arrow Keys · <strong>Open Object:</strong> Walk near crystal & press E ·
            <strong>Travel Faster:</strong> Press T for Taxi, or ride Cycle/Motorbike outside! · <strong>Full Atlas:</strong> Press B.
          </p>
        </div>

        <div class="chip-grid">
          ${INTERACTIVE_TRIGGERS.map((t) => {
            const done = visited.has(t.id);
            return `
              <div class="repo-card ${done ? 'selected' : ''}">
                <div class="repo-card-top">
                  <strong>${done ? '✅' : '⬜'} ${escapeHtml(t.title)}</strong>
                  <span class="pixel-badge small">${escapeHtml(t.roomId.toUpperCase())}</span>
                </div>
                <p>${escapeHtml(t.prompt)}</p>
                <div class="detail-actions" style="margin-top:8px;">
                  <button class="pixel-btn accent small" data-pass-taxi="${t.x},${t.z}" data-pass-title="${escapeHtml(t.title)}">🚖 TAXI HERE</button>
                  <button class="pixel-btn small" data-pass-open="${escapeHtml(t.id)}">OPEN ➔</button>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;

    this.bodyEl.querySelectorAll('[data-pass-taxi]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const [x, z] = btn.dataset.passTaxi.split(',').map(Number);
        const title = btn.dataset.passTitle;
        this.close();
        this.onTaxiDispatch?.({ x, z, title });
      });
    });

    this.bodyEl.querySelectorAll('[data-pass-open]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const trig = INTERACTIVE_TRIGGERS.find((t) => t.id === btn.dataset.passOpen);
        if (trig) this.open(trig);
      });
    });
  }

  renderResumeCenter(gh, state) {
    const p = gh.profile || {};
    const resume = state?.resume || {};
    const email = gh.socialLinks?.email || 'mohilc24@gmail.com';
    const linkedin = gh.socialLinks?.linkedin || 'https://www.linkedin.com/in/mohil-c-469955292';
    const topLangs = computeLanguageStats(gh.repos).slice(0, 6);

    // Build exact verified flagship repositories from all Mohilc domains
    const coreKeys = [
      'droneWorkbench',
      'roverArena',
      'agriFarm',
      'visionSafe',
      'nasaSpace',
      'housePrice',
      'cafeFood',
      'munnarHills',
      'innovationTower',
    ];
    const seen = new Set();
    const featuredRepos = [];
    for (const k of coreKeys) {
      for (const r of resolvePlaceRepos(gh.repos, k, gh.username)) {
        const key = r.name.toLowerCase();
        if (!seen.has(key)) {
          seen.add(key);
          featuredRepos.push(r);
          break;
        }
      }
    }

    const defaultResumeText = `MOHIL C — B.Tech CSE (Artificial Intelligence)
Email: ${email} | GitHub: https://github.com/${gh.username} | LinkedIn: ${linkedin}

CAREER SUMMARY
Computer Science & Artificial Intelligence undergraduate passionate about Computer Vision (YOLOv8, OpenCV), UAV & Embedded Robotics (ESP32, ESP32-CAM), and Full-Stack Web Applications (Python, Flask, JavaScript, TypeScript, Three.js).

CORE PROJECTS (VERIFIED REPOSITORIES)
${featuredRepos.map((r) => `- ${r.name}: ${r.html_url}${r.homepage ? ' (Live: ' + r.homepage + ')' : ''}`).join('\n')}`;

    const hasPdf = Boolean(resume.fileDataUrl && resume.fileDataUrl.startsWith('data:application/pdf'));
    const displayText = resume.rawText || defaultResumeText;

    this.bodyEl.innerHTML = `
      <div class="bio-panel">
        <div class="bio-header">
          <img class="pixel-avatar-img" src="${escapeHtml(p.avatar_url || 'https://avatars.githubusercontent.com/u/176016365?v=4')}" referrerpolicy="no-referrer" alt="${escapeHtml(p.name || 'Mohil C')}" />
          <div>
            <h3>📄 ${escapeHtml(p.name || 'MOHIL C')} — DEDICATED RESUME &amp; CV PAVILION</h3>
            <p class="bio-handle">Separate Resume Building · B.Tech CSE-AI · @${escapeHtml(gh.username)}</p>
            <div class="meta-pills">
              ${topLangs.map((l) => `<span class="pixel-badge small">${escapeHtml(l.language)} (${l.count})</span>`).join('')}
            </div>
          </div>
        </div>

        <div class="info-banner" style="padding:12px;background:#0f172a;border:2px solid var(--gold);">
          <strong>📤 UPLOAD OR PASTE YOUR OWN RESUME (PDF / TXT / MD)</strong>
          <p class="hint-text" style="margin-top:4px;">
            Attach your PDF/Text resume right here to preview &amp; offer downloads in your browser — or paste your resume in chat so we bake it into the repository permanently!
          </p>
          <div class="detail-actions" style="margin-top:8px;align-items:center;">
            <input id="resume-file-input" type="file" accept=".pdf,.txt,.md,application/pdf,text/plain" class="pixel-input" style="max-width:340px;" />
            ${
              resume.fileDataUrl
                ? `<a class="pixel-btn accent small" href="${escapeHtml(resume.fileDataUrl)}" download="${escapeHtml(resume.fileName || 'MohilC_Resume.pdf')}">⬇ DOWNLOAD ${escapeHtml(resume.fileName || 'RESUME')}</a>`
                : ''
            }
            ${
              resume.fileName || resume.rawText
                ? `<button class="pixel-btn danger small" id="resume-reset-btn">↻ CLEAR UPLOAD</button>`
                : ''
            }
          </div>
        </div>

        ${
          hasPdf
            ? `<div class="tv-screen-frame" style="height:360px;">
                 <iframe src="${escapeHtml(resume.fileDataUrl)}" title="Uploaded Resume PDF" style="width:100%;height:100%;border:0;"></iframe>
               </div>`
            : ''
        }

        <div class="custom-group">
          <label for="resume-raw-input">RESUME TEXT / CV PREVIEW (EDITABLE &amp; SAVED LOCALLY)</label>
          <textarea id="resume-raw-input" class="pixel-input" rows="7" style="font-size:12px;line-height:1.45;">${escapeHtml(displayText)}</textarea>
          <div class="detail-actions">
            <button class="pixel-btn accent small" id="resume-save-text">💾 SAVE RESUME TEXT</button>
            <button class="pixel-btn small" id="resume-copy-brief">📋 COPY RESUME</button>
            <span class="hint-text" id="resume-copy-msg"></span>
          </div>
        </div>

        <div>
          <div class="map-dir-title">VERIFIED PORTFOLIO REPOSITORIES (${featuredRepos.length} EXACT LINKS)</div>
          <div class="chip-grid">
            ${featuredRepos
              .map(
                (r) => `
              <div class="repo-card">
                <div class="repo-card-top">
                  <strong>${escapeHtml(r.name)}</strong>
                  <span class="pixel-badge small">${escapeHtml(r.language || 'Code')}</span>
                </div>
                <p>${escapeHtml(r.description || `Official repository at github.com/${gh.username}/${r.name}`)}</p>
                <div class="detail-actions" style="margin-top:8px">
                  <a class="pixel-btn accent small" href="${escapeHtml(r.html_url)}" target="_blank" rel="noopener noreferrer">GITHUB REPO ↗</a>
                  ${
                    r.homepage
                      ? `<a class="pixel-btn small" href="${escapeHtml(r.homepage)}" target="_blank" rel="noopener noreferrer">LIVE DEMO ↗</a>`
                      : ''
                  }
                </div>
              </div>
            `
              )
              .join('')}
          </div>
        </div>

        <div class="detail-actions">
          <a class="pixel-btn small" href="${escapeHtml(linkedin)}" target="_blank" rel="noopener noreferrer">LINKEDIN ↗</a>
          <button class="pixel-btn small" id="resume-open-repos">📚 ALL ${gh.repos.length} REPOS</button>
          <button class="pixel-btn small" id="resume-open-call">📞 CONTACT STATION</button>
        </div>
      </div>
    `;

    const msgEl = this.bodyEl.querySelector('#resume-copy-msg');
    const fileInput = this.bodyEl.querySelector('#resume-file-input');
    const rawArea = this.bodyEl.querySelector('#resume-raw-input');

    fileInput?.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      if (file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')) {
        const reader = new FileReader();
        reader.onload = () => {
          this.store.updateResume({ fileName: file.name, fileDataUrl: String(reader.result || '') });
          soundService.playCollect();
          this.render();
        };
        reader.readAsDataURL(file);
      } else {
        const reader = new FileReader();
        reader.onload = () => {
          this.store.updateResume({ fileName: file.name, rawText: String(reader.result || ''), fileDataUrl: '' });
          soundService.playCollect();
          this.render();
        };
        reader.readAsText(file);
      }
    });

    this.bodyEl.querySelector('#resume-save-text')?.addEventListener('click', () => {
      this.store.updateResume({ rawText: rawArea.value });
      soundService.playCollect();
      if (msgEl) msgEl.textContent = 'Saved Resume text!';
    });

    this.bodyEl.querySelector('#resume-reset-btn')?.addEventListener('click', () => {
      this.store.resetResume();
      soundService.playClose();
      this.render();
    });

    this.bodyEl.querySelector('#resume-copy-brief')?.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(rawArea.value);
        if (msgEl) msgEl.textContent = 'Copied Resume to clipboard!';
        soundService.playCollect();
      } catch {
        if (msgEl) msgEl.textContent = 'Select text above to copy.';
      }
    });

    this.bodyEl.querySelector('#resume-open-repos')?.addEventListener('click', () => {
      this.open({ id: 'quick-repos', roomId: 'study', title: 'ALL GITHUB REPOSITORIES', kind: 'github_repos', markerPos: [0, 1.5, 0] });
    });
    this.bodyEl.querySelector('#resume-open-call')?.addEventListener('click', () => {
      this.renderCallingStation(this.store.getState().github);
    });
  }
}

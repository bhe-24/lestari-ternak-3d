import './styles.css';
import { FarmScene } from './scene/FarmScene.js';
import { CHARACTER_OPTIONS } from './scene/CharacterModel.js';
import { WORLD_STATIONS } from './scene/WorldChunks.js';
import { GameEngine } from './game/GameEngine.js';
import { audio } from './game/AudioManager.js';
import { ITEMS, SPECIES_INFO } from './data/content.js';
import { ModalController } from './ui/MiniGames.js';

function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

const canvas = document.getElementById('farm-canvas');
const badgeLayer = document.getElementById('badge-layer');
const uiRoot = document.getElementById('ui-root');

uiRoot.innerHTML = `
  <div id="title-layer"></div>
  <div id="hud-layer" style="display:none;"></div>
  <div id="controls-layer" style="display:none;"></div>
  <div id="proximity-layer"></div>
  <div id="sheet-layer"></div>
  <div id="modal-layer"></div>
  <div id="toast-layer" class="toast-container"></div>
`;

const titleLayer = document.getElementById('title-layer');
const hudLayer = document.getElementById('hud-layer');
const controlsLayer = document.getElementById('controls-layer');
const proximityLayer = document.getElementById('proximity-layer');
const sheetLayer = document.getElementById('sheet-layer');
const modalLayer = document.getElementById('modal-layer');
const toastLayer = document.getElementById('toast-layer');

let selectedAnimalId = null;
let careTab = 'feed';
let currentZone = 'Kandang Utama';
let discoveredZones = new Set(['Kandang Utama']);
let currentNearby = null;
let lastHudSig = '';
let lastSheetSig = '';
let controlsBound = false;

function showToast(msg, type = '') {
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.textContent = msg;
  toastLayer.appendChild(el);
  setTimeout(() => el.remove(), 3400);
}

let farmScene;
let modals;

const engine = new GameEngine({
  onChange: () => {
    if (engine.state.started) {
      renderHUD();
      if (selectedAnimalId) renderCareSheet();
      if (currentNearby?.type === 'animal') renderProximityBar();
    }
  },
  onCareEffect: (id, particleType) => farmScene?.triggerCareAction(id, particleType),
  onPoisoned: (animal, item) => {
    showToast(`PERINGATAN! ${animal.name} KERACUNAN akibat ${item.name}!`, 'danger');
    audio.speakIndonesian(`Peringatan Peternak! ${animal.name} keracunan karena ${item.poisonReason}`);
  },
  onLevelUp: (lvl) => {
    const first = engine.state.animals[0];
    if (first) farmScene?.triggerCareAction(first.id, 'levelup');
    modals?.openLevelUp(lvl);
  },
  onAnimalDied: (animal) => {
    renderCareSheet(true);
    modals?.openDeathReflection(animal);
  }
});

farmScene = new FarmScene(canvas, badgeLayer, {
  onSelectAnimal: (animalId) => {
    audio.unlock();
    const animal = engine.state.animals.find((a) => a.id === animalId);
    if (!animal || !engine.state.started) return;
    selectedAnimalId = animalId;
    farmScene.selectAnimal(animalId);
    audio.playAnimalSound(animal.species);
    renderCareSheet(true);
  },
  onProximityChange: (nearby) => {
    currentNearby = nearby;
    renderProximityBar();
  },
  onZoneChange: (zoneName) => {
    currentZone = zoneName;
    if (engine.state.started && !discoveredZones.has(zoneName)) {
      discoveredZones.add(zoneName);
      showToast(`Area baru ditemukan: ${zoneName}!`, 'good');
    }
    const zoneEl = hudLayer.querySelector('#hud-zone-pill');
    if (zoneEl) zoneEl.textContent = `📍 ${zoneName}`;
  }
});

// Expose lightweight debug getter for QA/inspection
window.__lestariStats = () => farmScene.getDebugStats();

modals = new ModalController(modalLayer, engine, {
  onToast: showToast,
  onSyncScene: () => {
    farmScene.syncAnimals(engine.state.animals);
    renderHUD(true);
  },
  onClose: () => {
    renderHUD(true);
    if (selectedAnimalId) renderCareSheet(true);
  }
});

function openGuideModal() {
  const s = engine.state;
  const mission = engine.getActiveMission();
  const body = modals._openShell(
    'Pandu Peternak & Peta Desa',
    'Pilih hewan atau lokasi — Peternak akan berjalan halus ke sana',
    `
      <div class="care-tip"><strong>Misi Saat Ini:</strong><br/>${esc(mission)}</div>
      <div>
        <strong style="display:block;font-size:13px;margin-bottom:6px;">Lokasi Desa Nusantara (Streaming 3D)</strong>
        <div style="display:flex;flex-direction:column;gap:7px;">
          ${WORLD_STATIONS.map((st) => `
            <div class="guide-row">
              <div>
                <strong>${st.icon} ${esc(st.name)}</strong>
                <span>${esc(st.description)}</span>
              </div>
              <button type="button" class="btn btn-primary" style="min-height:36px;padding:0 12px;font-size:12px;" data-go-station="${st.id}">Jalan ke Sana</button>
            </div>
          `).join('')}
        </div>
      </div>
      <div>
        <strong style="display:block;font-size:13px;margin-bottom:6px;">Daftar Ternak (Ayam, Sapi, Kerbau)</strong>
        <div style="display:flex;flex-direction:column;gap:7px;">
          ${s.animals.map((a) => {
            const sp = SPECIES_INFO[a.species];
            const st = a.status === 'dead' ? 'Telah Tiada' : a.status === 'poisoned' ? 'KERACUNAN!' : a.harvestReady ? 'Siap Panen ★' : `Sehat ${Math.round(a.health)}%`;
            return `
              <div class="guide-row">
                <div>
                  <strong>${sp.icon} ${esc(a.name)} (${esc(a.breed)})</strong>
                  <span>${esc(st)}</span>
                </div>
                <button type="button" class="btn btn-soft" style="min-height:36px;padding:0 12px;font-size:12px;" data-go-animal="${a.id}">Hampiri</button>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `
  );

  body.querySelectorAll('[data-go-station]').forEach((b) => {
    b.addEventListener('click', () => {
      const id = b.getAttribute('data-go-station');
      farmScene.guideToStation(id);
      const st = WORLD_STATIONS.find((x) => x.id === id);
      modals.close();
      showToast(`Berjalan menuju ${st?.name || 'lokasi'}...`);
    });
  });
  body.querySelectorAll('[data-go-animal]').forEach((b) => {
    b.addEventListener('click', () => {
      const id = b.getAttribute('data-go-animal');
      farmScene.guideToAnimal(id);
      const a = engine.state.animals.find((x) => x.id === id);
      modals.close();
      showToast(`Menghampiri ${a?.name || 'ternak'}...`);
    });
  });
}

let isRunning = false;

function openCharacterCustomizer() {
  selectedAnimalId = null;
  lastSheetSig = '';
  sheetLayer.innerHTML = '';
  proximityLayer.innerHTML = '';
  farmScene.selectAnimal(null);
  farmScene.setCharacterFocus(true);
  farmScene.playCharacterAction('greeting', 1.2);
  engine.setModalOpen(true);

  const renderCharSheet = () => {
    const c = engine.state.character;
    const pills = (field, list) =>
      `<div class="opt-row">${list.map((it) => `<button type="button" class="choice-pill ${c[field] === it.id ? 'active' : ''}" data-cfield="${field}" data-cval="${it.id}">${esc(it.label)}</button>`).join('')}</div>`;
    const swatches = (field, list) =>
      `<div class="opt-row">${list.map((it) => `<button type="button" class="swatch-btn ${c[field] === it.id ? 'active' : ''}" style="background:${it.id};" title="${esc(it.label)}" aria-label="${esc(it.label)}" data-cfield="${field}" data-cval="${it.id}"></button>`).join('')}</div>`;

    sheetLayer.innerHTML = `
      <aside class="char-sheet" aria-label="Kustomisasi Karakter Peternak">
        <div class="sheet-header">
          <div class="sheet-title">
            <h2>🎨 Karakter Peternak</h2>
            <p>Ubah penampilan — terlihat langsung di model 3D</p>
          </div>
          <button type="button" class="sheet-close" id="char-close-btn" aria-label="Tutup">&times;</button>
        </div>
        <div class="sheet-body">
          <div class="opt-group"><label>Postur</label>${pills('bodyType', CHARACTER_OPTIONS.bodyType)}</div>
          <div class="opt-group"><label>Warna Kulit</label>${swatches('skin', CHARACTER_OPTIONS.skin)}</div>
          <div class="opt-group"><label>Model Rambut</label>${pills('hairStyle', CHARACTER_OPTIONS.hairStyle)}</div>
          <div class="opt-group"><label>Warna Rambut</label>${swatches('hairColor', CHARACTER_OPTIONS.hairColor)}</div>
          <div class="opt-group"><label>Bentuk Mata</label>${pills('eyeStyle', CHARACTER_OPTIONS.eyeStyle)}</div>
          <div class="opt-group"><label>Pakaian</label>${pills('shirt', CHARACTER_OPTIONS.shirt)}</div>
          <div class="opt-group"><label>Celana</label>${swatches('pants', CHARACTER_OPTIONS.pants)}</div>
          <div class="opt-group"><label>Sepatu</label>${swatches('shoes', CHARACTER_OPTIONS.shoes)}</div>
          <div class="opt-group"><label>Topi</label>${pills('hat', CHARACTER_OPTIONS.hat)}</div>
          <div class="opt-group"><label>Aksesori</label>${pills('accessory', CHARACTER_OPTIONS.accessory)}</div>
          <button type="button" class="btn btn-primary" id="char-done-btn" style="width:100%;margin-top:4px;">Simpan & Kembali</button>
        </div>
      </aside>
    `;

    const closeChar = () => {
      sheetLayer.innerHTML = '';
      farmScene.setCharacterFocus(false);
      engine.setModalOpen(false);
      renderProximityBar(true);
    };
    sheetLayer.querySelector('#char-close-btn').addEventListener('click', closeChar);
    sheetLayer.querySelector('#char-done-btn').addEventListener('click', () => {
      audio.play('correct');
      showToast('Penampilan Peternak tersimpan!', 'good');
      closeChar();
    });
    sheetLayer.querySelectorAll('[data-cfield]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const f = btn.getAttribute('data-cfield');
        const v = btn.getAttribute('data-cval');
        audio.play('click');
        engine.updateCharacter({ [f]: v });
        farmScene.updateCharacterAppearance(engine.state.character);
        farmScene.playCharacterAction('greeting', 0.8);
        renderCharSheet();
      });
    });
  };

  renderCharSheet();
}

function openSettingsModal() {
  const s = engine.state.settings;
  const body = modals._openShell(
    'Pengaturan Grafis & Audio',
    'Sesuaikan kualitas 3D agar mulus di smartphone Anda',
    `
      <div class="opt-group">
        <label>Kualitas Grafis 3D</label>
        <div class="opt-row">
          <button type="button" class="choice-pill ${s.quality === 'low' ? 'active' : ''}" data-q="low">Low (Ringan)</button>
          <button type="button" class="choice-pill ${s.quality === 'medium' ? 'active' : ''}" data-q="medium">Medium (Seimbang)</button>
          <button type="button" class="choice-pill ${s.quality === 'high' ? 'active' : ''}" data-q="high">High (Detail)</button>
        </div>
      </div>
      <div class="opt-group">
        <label>Target Frame Rate</label>
        <div class="opt-row">
          <button type="button" class="choice-pill ${s.targetFps === 30 ? 'active' : ''}" data-fps="30">30 FPS (Hemat Baterai)</button>
          <button type="button" class="choice-pill ${s.targetFps === 60 ? 'active' : ''}" data-fps="60">60 FPS (Sangat Mulus)</button>
        </div>
      </div>
      <div class="opt-group">
        <label>Audio</label>
        <div class="opt-row">
          <button type="button" class="choice-pill ${!audio.sfxMuted ? 'active' : ''}" id="set-sfx">Efek Suara: ${audio.sfxMuted ? 'Mati' : 'Aktif'}</button>
          <button type="button" class="choice-pill ${!audio.voiceMuted ? 'active' : ''}" id="set-voice">Narasi ID: ${audio.voiceMuted ? 'Mati' : 'Aktif'}</button>
        </div>
      </div>
    `
  );

  body.querySelectorAll('[data-q]').forEach((b) => {
    b.addEventListener('click', () => {
      const q = b.getAttribute('data-q');
      engine.updateSettings({ quality: q });
      farmScene.applyQualitySettings(engine.state.settings);
      audio.play('click');
      openSettingsModal();
    });
  });
  body.querySelectorAll('[data-fps]').forEach((b) => {
    b.addEventListener('click', () => {
      const fps = Number(b.getAttribute('data-fps'));
      engine.updateSettings({ targetFps: fps });
      farmScene.applyQualitySettings(engine.state.settings);
      audio.play('click');
      openSettingsModal();
    });
  });
  body.querySelector('#set-sfx').addEventListener('click', () => {
    audio.sfxMuted = !audio.sfxMuted;
    renderHUD(true);
    openSettingsModal();
  });
  body.querySelector('#set-voice').addEventListener('click', () => {
    audio.voiceMuted = !audio.voiceMuted;
    if (audio.voiceMuted) audio.stopSpeaking();
    renderHUD(true);
    openSettingsModal();
  });
}

function setupControlsLayer() {
  if (controlsBound) return;
  controlsBound = true;

  controlsLayer.innerHTML = `
    <div class="joystick-wrap" aria-label="Kontrol gerak Peternak">
      <div class="joystick-pad" id="joystick-pad">
        <div class="joystick-knob" id="joystick-knob"></div>
      </div>
      <span class="joystick-hint">Geser untuk Jalan</span>
    </div>
    <div class="action-cluster" aria-label="Aksi cepat Peternak">
      <button type="button" class="act-btn" id="btn-run" title="Mode Lari">🏃 Lari</button>
      <button type="button" class="act-btn" id="btn-jump" title="Lompat">⬆ Lompat</button>
    </div>
    <div class="nav-dock">
      <button type="button" class="nav-btn" id="btn-open-mg">🎮 Mini-Game</button>
      <button type="button" class="nav-btn light" id="btn-open-char">🎨 Karakter</button>
      <button type="button" class="nav-btn light" id="btn-open-psych">🧠 Jurnal</button>
      <button type="button" class="nav-btn amber" id="btn-open-guide">🧭 Pandu</button>
    </div>
  `;

  controlsLayer.querySelector('#btn-open-mg').addEventListener('click', () => { audio.play('click'); modals.openMiniGameHub(); });
  controlsLayer.querySelector('#btn-open-char').addEventListener('click', () => { audio.play('click'); openCharacterCustomizer(); });
  controlsLayer.querySelector('#btn-open-psych').addEventListener('click', () => { audio.play('click'); modals.openPsychJournal(); });
  controlsLayer.querySelector('#btn-open-guide').addEventListener('click', () => { audio.play('click'); openGuideModal(); });

  const runBtn = controlsLayer.querySelector('#btn-run');
  runBtn.addEventListener('click', () => {
    isRunning = !isRunning;
    farmScene.setRunning(isRunning);
    runBtn.classList.toggle('active', isRunning);
    audio.play('click');
  });
  controlsLayer.querySelector('#btn-jump').addEventListener('click', () => {
    if (farmScene.jump()) audio.play('click');
  });

  // Multi-touch-safe virtual analog joystick
  const pad = controlsLayer.querySelector('#joystick-pad');
  const knob = controlsLayer.querySelector('#joystick-knob');
  let activeTouchId = null;
  let mouseActive = false;

  const updateStick = (clientX, clientY) => {
    const rect = pad.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.36;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const d = Math.hypot(dx, dy);
    if (d > maxR) {
      dx = (dx / d) * maxR;
      dy = (dy / d) * maxR;
    }
    knob.style.transform = `translate(calc(-50% + ${dx.toFixed(1)}px), calc(-50% + ${dy.toFixed(1)}px))`;
    farmScene.setJoystickInput(dx / maxR, dy / maxR);
  };

  const resetStick = () => {
    activeTouchId = null;
    mouseActive = false;
    knob.style.transform = 'translate(-50%, -50%)';
    farmScene.setJoystickInput(0, 0);
  };

  pad.addEventListener('touchstart', (e) => {
    e.preventDefault();
    e.stopPropagation();
    audio.unlock();
    const t = e.changedTouches[0];
    activeTouchId = t.identifier;
    updateStick(t.clientX, t.clientY);
  }, { passive: false });

  window.addEventListener('touchmove', (e) => {
    if (activeTouchId === null) return;
    for (const t of e.changedTouches) {
      if (t.identifier === activeTouchId) {
        updateStick(t.clientX, t.clientY);
        break;
      }
    }
  }, { passive: true });

  window.addEventListener('touchend', (e) => {
    if (activeTouchId === null) return;
    for (const t of e.changedTouches) {
      if (t.identifier === activeTouchId) {
        resetStick();
        break;
      }
    }
  });
  window.addEventListener('touchcancel', resetStick);

  pad.addEventListener('mousedown', (e) => {
    e.preventDefault();
    e.stopPropagation();
    audio.unlock();
    mouseActive = true;
    updateStick(e.clientX, e.clientY);
  });
  window.addEventListener('mousemove', (e) => {
    if (mouseActive) updateStick(e.clientX, e.clientY);
  });
  window.addEventListener('mouseup', () => {
    if (mouseActive) resetStick();
  });
}

let lastProxSig = '';

function renderProximityBar(force = false) {
  if (!engine.state.started || !currentNearby || selectedAnimalId) {
    lastProxSig = '';
    proximityLayer.innerHTML = '';
    return;
  }

  if (currentNearby.type === 'animal') {
    const a = engine.state.animals.find((x) => x.id === currentNearby.id);
    if (!a) { lastProxSig = ''; proximityLayer.innerHTML = ''; return; }
    const sp = SPECIES_INFO[a.species];
    const isPoison = a.status === 'poisoned';
    const isDead = a.status === 'dead';
    const stText = isDead ? 'Telah Tiada' : isPoison ? 'KERACUNAN!' : `Sehat ${Math.round(a.health)}% • Kenyang ${Math.round(a.hunger)}%`;
    const sig = `animal::${a.id}::${a.status}::${a.harvestReady ? 1 : 0}`;
    if (!force && sig === lastProxSig && proximityLayer.querySelector('#prox-card')) {
      const stEl = proximityLayer.querySelector('[data-prox-status]');
      if (stEl) stEl.textContent = stText;
      return;
    }
    lastProxSig = sig;

    proximityLayer.innerHTML = `
      <div class="proximity-bar ${isPoison ? 'is-poison' : ''}" id="prox-card">
        <div class="prox-head">
          <strong>${sp.icon} Dekat ${esc(a.name)}</strong>
          <span data-prox-status>${esc(stText)}</span>
        </div>
        <div class="prox-actions">
          <button type="button" class="btn btn-primary" id="prox-open-care">🌾 Rawat & Pakan</button>
          ${!isDead ? `<button type="button" class="btn btn-soft" id="prox-pet">💚 Elus</button>` : ''}
          ${isPoison ? `<button type="button" class="btn btn-danger" id="prox-rescue">🚨 Tolong!</button>` : ''}
          ${(!isDead && a.harvestReady) ? `<button type="button" class="btn btn-amber" id="prox-harvest">★ Panen</button>` : ''}
        </div>
      </div>
    `;
    proximityLayer.querySelector('#prox-open-care').addEventListener('click', () => {
      selectedAnimalId = a.id;
      careTab = 'feed';
      farmScene.selectAnimal(a.id);
      renderCareSheet(true);
      renderProximityBar(true);
    });
    const pet = proximityLayer.querySelector('#prox-pet');
    if (pet) pet.addEventListener('click', () => { const m = engine.petAndCalmAnimal(a.id); if (m) showToast(m, 'good'); });
    const rescue = proximityLayer.querySelector('#prox-rescue');
    if (rescue) rescue.addEventListener('click', () => modals.openEmergency(a.id));
    const harv = proximityLayer.querySelector('#prox-harvest');
    if (harv) harv.addEventListener('click', () => { const m = engine.harvestProduce(a.id); if (m) showToast(m, 'good'); });
    return;
  }

  if (currentNearby.type === 'station') {
    const st = currentNearby.data;
    const sig = `station::${st.id}`;
    if (!force && sig === lastProxSig && proximityLayer.querySelector('#prox-card')) return;
    lastProxSig = sig;
    proximityLayer.innerHTML = `
      <div class="proximity-bar" id="prox-card">
        <div class="prox-head">
          <strong>${st.icon} ${esc(st.name)}</strong>
          <span>${esc(st.zone)}</span>
        </div>
        <div class="prox-actions">
          <button type="button" class="btn btn-primary" id="prox-station-act">${st.icon} ${esc(st.actionLabel)}</button>
        </div>
      </div>
    `;
    proximityLayer.querySelector('#prox-station-act').addEventListener('click', () => {
      audio.play('click');
      if (st.id === 'papan_literasi') modals.openFeedSort();
      else if (st.id === 'kebun_hijauan') {
        const res = engine.forageFreshFeed();
        showToast(res.message, res.ok ? 'good' : '');
      } else if (st.id === 'balai_desa') modals.openDilemma();
      else if (st.id === 'pos_drh') modals.openListening();
      else if (st.id === 'warung_koperasi') modals.openShop();
    });
  }
}

function enterGameplay() {
  engine.startGame();
  titleLayer.innerHTML = '';
  hudLayer.style.display = 'block';
  controlsLayer.style.display = 'block';
  setupControlsLayer();
  farmScene.setOverviewMode(false);
  farmScene.syncAnimals(engine.state.animals);
  renderHUD(true);
  renderProximityBar();
}

function renderTitleScreen() {
  if (engine.state.started) {
    enterGameplay();
    return;
  }
  hudLayer.style.display = 'none';
  controlsLayer.style.display = 'none';
  farmScene.setOverviewMode(true);
  titleLayer.innerHTML = `
    <div class="title-overlay">
      <div class="title-card">
        <div class="title-emblem">🐓 🐄 🐃</div>
        <h1>Lestari Ternak 3D</h1>
        <p class="title-sub">
          Jelajahi desa peternakan 3D sebagai <strong>Peternak</strong> Nusantara!
          Gerakkan jarimu untuk berjalan mendekati Ayam, Sapi, Kerbau, perkebunan, hingga pos kesehatan drh. Sari.
        </p>
        <div class="title-features">
          <div class="title-feat"><span>🕹️</span><span>Jalan Bebas 3D</span></div>
          <div class="title-feat"><span>🧠</span><span>5 Level Psikologi</span></div>
          <div class="title-feat"><span>📖</span><span>Baca & Simak ID</span></div>
        </div>
        <div class="title-actions">
          <button type="button" class="btn btn-primary" id="btn-start-game">
            ${engine.hasSavedProgress() ? 'Lanjutkan Peternakan' : 'Mulai Beternak'}
          </button>
          ${engine.hasSavedProgress() ? '<button type="button" class="btn btn-soft" id="btn-reset-game">Mulai Ulang dari Awal</button>' : ''}
        </div>
      </div>
    </div>
  `;
  titleLayer.querySelector('#btn-start-game').addEventListener('click', () => {
    audio.unlock();
    audio.play('correct');
    enterGameplay();
    showToast('Geser joystick kiri bawah untuk berjalan mendekati ternak!', 'good');
  });
  const resetBtn = titleLayer.querySelector('#btn-reset-game');
  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      audio.unlock();
      engine.resetGame();
      enterGameplay();
      showToast('Peternakan baru siap dijelajahi!', 'good');
    });
  }
}

function hudSignature() {
  const s = engine.state;
  const poisoned = s.animals.find((a) => a.status === 'poisoned');
  return [
    s.level, s.coins, s.day,
    audio.sfxMuted ? 1 : 0,
    audio.voiceMuted ? 1 : 0,
    engine.paused ? 1 : 0,
    poisoned ? poisoned.id : ''
  ].join('::');
}

function renderHUD(force = false) {
  const sig = hudSignature();
  const s = engine.state;
  const lvl = engine.getLevelInfo();
  const next = engine.getNextLevelInfo();
  const xpPct = next
    ? Math.min(100, Math.round(((s.xp - lvl.xpRequired) / (next.xpRequired - lvl.xpRequired)) * 100))
    : 100;

  if (!force && sig === lastHudSig && hudLayer.innerHTML) {
    const xpFill = hudLayer.querySelector('.xp-track i');
    if (xpFill) xpFill.style.width = `${xpPct}%`;
    return;
  }
  lastHudSig = sig;
  const poisoned = s.animals.find((a) => a.status === 'poisoned');

  hudLayer.innerHTML = `
    <div class="hud-top">
      <div class="hud-cluster">
        <div class="hud-pill" id="hud-lvl-pill" style="cursor:pointer;" title="Lihat Tingkatan Psikologi">
          <div class="lvl-badge">${s.level}</div>
          <div class="lvl-meta">
            <strong>${esc(lvl.title)}</strong>
            <span>${esc(lvl.psychStage)}</span>
            <div class="xp-track"><i style="width:${xpPct}%;"></i></div>
          </div>
        </div>
        <div class="hud-pill">
          <span class="stat-chip">🪙 ${s.coins}</span>
          <span style="color:var(--border);">|</span>
          <span class="stat-chip">☀️ H${s.day}</span>
        </div>
        <div class="zone-pill" id="hud-zone-pill">📍 ${esc(currentZone)}</div>
        ${poisoned ? `<button type="button" class="alert-pill" id="btn-alert-poison">☠ ${esc(poisoned.name)}!</button>` : ''}
      </div>
      <div class="hud-cluster">
        <button type="button" class="btn-icon" id="btn-zoom-out" title="Perkecil Kamera">−</button>
        <button type="button" class="btn-icon" id="btn-zoom-in" title="Perbesar Kamera">+</button>
        <button type="button" class="btn-icon" id="btn-sfx" title="Efek Suara">${audio.sfxMuted ? '🔇' : '🔔'}</button>
        <button type="button" class="btn-icon" id="btn-voice" title="Narasi Bahasa Indonesia">${audio.voiceMuted ? '🔕' : '🗣️'}</button>
        <button type="button" class="btn-icon" id="btn-pause" title="Jeda Waktu">${engine.paused ? '▶' : '⏸'}</button>
        <button type="button" class="btn-icon" id="btn-settings" title="Grafis & Audio">⚙️</button>
        <button type="button" class="btn-icon" id="btn-reset-cam" title="Reset Kamera">🎥</button>
      </div>
    </div>
  `;

  hudLayer.querySelector('#hud-lvl-pill').addEventListener('click', () => modals.openPsychJournal());
  hudLayer.querySelector('#btn-zoom-out').addEventListener('click', () => farmScene.zoomBy(3.6));
  hudLayer.querySelector('#btn-zoom-in').addEventListener('click', () => farmScene.zoomBy(-3.6));
  hudLayer.querySelector('#btn-sfx').addEventListener('click', () => { audio.sfxMuted = !audio.sfxMuted; renderHUD(true); });
  hudLayer.querySelector('#btn-voice').addEventListener('click', () => { audio.voiceMuted = !audio.voiceMuted; if (audio.voiceMuted) audio.stopSpeaking(); renderHUD(true); });
  hudLayer.querySelector('#btn-pause').addEventListener('click', () => { engine.togglePause(); showToast(engine.paused ? 'Waktu dijeda.' : 'Waktu dilanjutkan.'); });
  hudLayer.querySelector('#btn-settings').addEventListener('click', () => { audio.play('click'); openSettingsModal(); });
  hudLayer.querySelector('#btn-reset-cam').addEventListener('click', () => farmScene.resetCamera());

  const alertBtn = hudLayer.querySelector('#btn-alert-poison');
  if (alertBtn && poisoned) {
    alertBtn.addEventListener('click', () => {
      farmScene.guideToAnimal(poisoned.id);
      selectedAnimalId = poisoned.id;
      careTab = 'feed';
      renderCareSheet(true);
      renderProximityBar();
    });
  }
}

function sheetSignature(animal) {
  if (!animal) return '';
  const invSig = ITEMS.filter((it) => it.species.includes(animal.species))
    .map((it) => `${it.id}:${engine.state.inventory[it.id] || 0}`)
    .join(',');
  return [animal.id, animal.status, animal.harvestReady ? 1 : 0, careTab, invSig].join('::');
}

function patchSheetLive(animal) {
  if (!animal || animal.status === 'dead') return;
  const barColor = (v) => (v > 60 ? '#2b9348' : v > 35 ? '#e09f3e' : '#c62828');
  const map = { health: animal.health, hunger: animal.hunger, hydration: animal.hydration, calmness: animal.calmness };
  Object.entries(map).forEach(([k, val]) => {
    const valEl = sheetLayer.querySelector(`[data-metric-val="${k}"]`);
    const barEl = sheetLayer.querySelector(`[data-metric-bar="${k}"]`);
    if (valEl) valEl.textContent = `${Math.round(val)}%`;
    if (barEl) {
      barEl.style.width = `${val}%`;
      barEl.style.background = barColor(val);
    }
  });
  const timerEl = sheetLayer.querySelector('[data-poison-timer]');
  if (timerEl) timerEl.textContent = `${Math.ceil(animal.poisonTimer)} dtk`;
  const harvestBtn = sheetLayer.querySelector('#btn-harvest');
  if (harvestBtn && !animal.harvestReady) {
    const sp = SPECIES_INFO[animal.species];
    harvestBtn.textContent = `Progres ${sp.produceName}: ${Math.round(animal.harvestProgress * 100)}%`;
  }
}

function renderCareSheet(force = false) {
  const animal = engine.state.animals.find((a) => a.id === selectedAnimalId);
  if (!animal) {
    lastSheetSig = '';
    sheetLayer.innerHTML = '';
    return;
  }
  const sig = sheetSignature(animal);
  if (!force && sig === lastSheetSig && sheetLayer.innerHTML) {
    patchSheetLive(animal);
    return;
  }
  const prevScroll = sheetLayer.querySelector('.sheet-body')?.scrollTop || 0;
  const sameAnimal = lastSheetSig.startsWith(`${animal.id}::`);
  lastSheetSig = sig;

  const sp = SPECIES_INFO[animal.species];
  const isDead = animal.status === 'dead';
  const isPoisoned = animal.status === 'poisoned';
  const statusLabel = isDead ? 'Telah Tiada' : isPoisoned ? 'KERACUNAN!' : animal.status === 'sick' ? 'Sakit / Lemah' : animal.status === 'hungry' ? 'Lapar / Haus' : animal.status === 'stressed' ? 'Cemas / Stres' : 'Sehat & Bahagia';
  const barColor = (v) => (v > 60 ? '#2b9348' : v > 35 ? '#e09f3e' : '#c62828');
  const availableItems = ITEMS.filter((it) => it.species.includes(animal.species) && (engine.state.inventory[it.id] || 0) > 0);

  sheetLayer.innerHTML = `
    <aside class="care-sheet" aria-label="Panel Perawatan Ternak">
      <div class="sheet-header">
        <div class="sheet-title">
          <h2>${sp.icon} ${esc(animal.name)}</h2>
          <p>${esc(animal.breed)} • <strong>${statusLabel}</strong></p>
        </div>
        <button type="button" class="sheet-close" id="sheet-close-btn" aria-label="Tutup panel">&times;</button>
      </div>
      <div class="sheet-body">
        ${isDead ? `
          <div class="poison-banner"><strong>${esc(animal.name)} Telah Tiada</strong>${esc(animal.deathReason)}</div>
          <button type="button" class="btn btn-primary" id="btn-open-reflect">Baca Refleksi & Ternak Pengganti</button>
        ` : `
          ${isPoisoned ? `
            <div class="poison-banner">
              <strong>DARURAT KERACUNAN (<span data-poison-timer>${Math.ceil(animal.poisonTimer)} dtk</span>)</strong>
              ${esc(animal.poisonReason)}
              <button type="button" class="btn btn-danger" id="btn-rescue-drill" style="width:100%;margin-top:8px;">🚨 Selamatkan Lewat Protokol Darurat</button>
            </div>
          ` : ''}
          <div class="metric-grid">
            <div class="metric-box"><div class="metric-head"><span>Kesehatan</span><span data-metric-val="health">${Math.round(animal.health)}%</span></div><div class="metric-bar"><i data-metric-bar="health" style="width:${animal.health}%;background:${barColor(animal.health)};"></i></div></div>
            <div class="metric-box"><div class="metric-head"><span>Kenyang</span><span data-metric-val="hunger">${Math.round(animal.hunger)}%</span></div><div class="metric-bar"><i data-metric-bar="hunger" style="width:${animal.hunger}%;background:${barColor(animal.hunger)};"></i></div></div>
            <div class="metric-box"><div class="metric-head"><span>Hidrasi</span><span data-metric-val="hydration">${Math.round(animal.hydration)}%</span></div><div class="metric-bar"><i data-metric-bar="hydration" style="width:${animal.hydration}%;background:${barColor(animal.hydration)};"></i></div></div>
            <div class="metric-box"><div class="metric-head"><span>Ketenangan</span><span data-metric-val="calmness">${Math.round(animal.calmness)}%</span></div><div class="metric-bar"><i data-metric-bar="calmness" style="width:${animal.calmness}%;background:${barColor(animal.calmness)};"></i></div></div>
          </div>
          <div class="sheet-tabs">
            <button type="button" class="tab-btn ${careTab === 'feed' ? 'active' : ''}" id="tab-feed">🌾 Pakan & Obat</button>
            <button type="button" class="tab-btn ${careTab === 'care' ? 'active' : ''}" id="tab-care">💚 Rawat & Panen</button>
          </div>
          ${careTab === 'feed' ? `
            <div style="font-size:12px;color:var(--ink-muted);">Baca label Bahasa Indonesia dengan teliti! Pakan/obat salah dapat menyebabkan <strong>keracunan</strong>.</div>
            ${availableItems.length === 0 ? `<div class="care-tip">Stok habis. Petik di Perkebunan Hijauan atau beli di Warung Koperasi!</div>` : ''}
            ${availableItems.map((it) => `
              <div class="item-card">
                <div class="item-top">
                  <strong>${it.icon} ${esc(it.name)}</strong>
                  <span class="item-stock">x${engine.state.inventory[it.id]}</span>
                </div>
                <div class="item-label">${esc(it.labelText)}</div>
                <div style="display:flex;gap:6px;">
                  <button type="button" class="btn ${it.curesPoison ? 'btn-danger' : 'btn-primary'}" style="flex:1;min-height:38px;font-size:12px;" data-use-item="${it.id}">
                    ${it.curesPoison ? 'Berikan Penawar' : 'Berikan'}
                  </button>
                  <button type="button" class="btn btn-soft" style="min-height:38px;padding:0 10px;" data-read-item="${it.id}" title="Bacakan label">🔊</button>
                </div>
              </div>
            `).join('')}
          ` : `
            <div class="care-tip"><strong>Sifat:</strong> ${esc(animal.personality)}<br/>${esc(sp.careTip)}</div>
            <button type="button" class="btn btn-primary" id="btn-pet">💚 Elus & Tenangkan (+Empati)</button>
            <button type="button" class="btn btn-soft" id="btn-clean">🧹 Bersihkan Kandang (+Ketelitian)</button>
            <button type="button" class="btn btn-amber" id="btn-harvest" ${animal.harvestReady ? '' : 'disabled'}>
              ${animal.harvestReady ? `★ Panen ${esc(sp.produceName)} (+${sp.produceValue} Koin)` : `Progres ${esc(sp.produceName)}: ${Math.round(animal.harvestProgress * 100)}%`}
            </button>
            <button type="button" class="btn btn-soft" id="btn-listen-tip">🔊 Dengarkan Tips Perawatan</button>
          `}
        `}
      </div>
    </aside>
  `;

  if (sameAnimal && prevScroll > 0) {
    const newBody = sheetLayer.querySelector('.sheet-body');
    if (newBody) newBody.scrollTop = prevScroll;
  }

  sheetLayer.querySelector('#sheet-close-btn').addEventListener('click', () => {
    selectedAnimalId = null;
    lastSheetSig = '';
    farmScene.selectAnimal(null);
    sheetLayer.innerHTML = '';
    renderProximityBar();
  });

  if (isDead) {
    sheetLayer.querySelector('#btn-open-reflect').addEventListener('click', () => modals.openDeathReflection(animal));
    return;
  }

  const drillBtn = sheetLayer.querySelector('#btn-rescue-drill');
  if (drillBtn) drillBtn.addEventListener('click', () => modals.openEmergency(animal.id));
  sheetLayer.querySelector('#tab-feed').addEventListener('click', () => { careTab = 'feed'; renderCareSheet(true); });
  sheetLayer.querySelector('#tab-care').addEventListener('click', () => { careTab = 'care'; renderCareSheet(true); });

  sheetLayer.querySelectorAll('[data-use-item]').forEach((b) => {
    b.addEventListener('click', () => {
      const res = engine.useItemOnAnimal(animal.id, b.getAttribute('data-use-item'));
      showToast(res.message, res.toxic ? 'danger' : res.ok ? 'good' : '');
      renderCareSheet(true);
    });
  });
  sheetLayer.querySelectorAll('[data-read-item]').forEach((b) => {
    b.addEventListener('click', () => {
      const it = ITEMS.find((x) => x.id === b.getAttribute('data-read-item'));
      if (it) audio.speakIndonesian(`${it.name}. ${it.labelText}`);
    });
  });
  const petBtn = sheetLayer.querySelector('#btn-pet');
  if (petBtn) petBtn.addEventListener('click', () => { const m = engine.petAndCalmAnimal(animal.id); if (m) showToast(m, 'good'); });
  const cleanBtn = sheetLayer.querySelector('#btn-clean');
  if (cleanBtn) cleanBtn.addEventListener('click', () => { const m = engine.cleanCoop(animal.id); if (m) showToast(m, 'good'); });
  const harvestBtn = sheetLayer.querySelector('#btn-harvest');
  if (harvestBtn) harvestBtn.addEventListener('click', () => { const m = engine.harvestProduce(animal.id); if (m) showToast(m, 'good'); });
  const tipBtn = sheetLayer.querySelector('#btn-listen-tip');
  if (tipBtn) tipBtn.addEventListener('click', () => audio.speakIndonesian(`Tips merawat ${animal.name}, ${animal.breed}. ${sp.careTip}`));
}

// Boot
farmScene.updateCharacterAppearance(engine.state.character);
farmScene.applyQualitySettings(engine.state.settings);
farmScene.syncAnimals(engine.state.animals);
farmScene.start();
engine.startLoop();
renderTitleScreen();

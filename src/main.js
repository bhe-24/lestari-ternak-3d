import './styles.css';
import { FarmScene } from './scene/FarmScene.js';
import { CHARACTER_OPTIONS } from './scene/CharacterModel.js';
import { WORLD_STATIONS } from './scene/WorldChunks.js';
import { GameEngine } from './game/GameEngine.js';
import { audio } from './game/AudioManager.js';
import {
  ITEMS,
  SPECIES_INFO,
  TRAITS,
  growthInfo,
  CROPS,
  CROP_MAP,
  FARM_PRODUCTS,
  PRODUCT_MAP,
  RECIPES,
  BUILDING_UPGRADES,
  REGIONS,
  REGION_MAP,
  NPCS,
  NPC_MAP,
  SOCIAL_QUESTS,
  getRelationshipTier
} from './data/content.js';
import { FARM_PLOTS } from './scene/layout.js';
import {
  BUILDING_CATALOG,
  BUILDING_MAP,
  FURNITURE_CATALOG,
  FURNITURE_MAP
} from './scene/BuildingModels.js';
import { ModalController } from './ui/MiniGames.js';

function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

// Buka AudioContext hanya setelah interaksi pengguna nyata (0 autoplay warning)
const unlockAudioOnce = () => {
  audio.unlock();
  window.removeEventListener('pointerdown', unlockAudioOnce, true);
  window.removeEventListener('keydown', unlockAudioOnce, true);
};
window.addEventListener('pointerdown', unlockAudioOnce, true);
window.addEventListener('keydown', unlockAudioOnce, true);

const canvas = document.getElementById('farm-canvas');
const badgeLayer = document.getElementById('badge-layer');
const uiRoot = document.getElementById('ui-root');

uiRoot.innerHTML = `
  <div id="title-layer"></div>
  <div id="hud-layer" style="display:none;"></div>
  <div id="water-hud" class="water-hud" style="display:none;"></div>
  <div id="indoor-pill" class="indoor-pill" style="display:none;"></div>
  <div id="build-layer" style="display:none;"></div>
  <div id="controls-layer" style="display:none;"></div>
  <div id="proximity-layer"></div>
  <div id="sheet-layer"></div>
  <div id="modal-layer"></div>
  <div id="toast-layer" class="toast-container"></div>
`;

const titleLayer = document.getElementById('title-layer');
const hudLayer = document.getElementById('hud-layer');
const waterHud = document.getElementById('water-hud');
const indoorPill = document.getElementById('indoor-pill');
const buildLayer = document.getElementById('build-layer');
const controlsLayer = document.getElementById('controls-layer');
const proximityLayer = document.getElementById('proximity-layer');
const sheetLayer = document.getElementById('sheet-layer');
const modalLayer = document.getElementById('modal-layer');
const toastLayer = document.getElementById('toast-layer');

let selectedAnimalId = null;
let renamingAnimalId = null;
let careTab = 'feed';
let currentZone = 'Lembah Hijau';
let currentRegionId = 'green_valley';
let discoveredZones = new Set(['Lembah Hijau']);
let currentNearby = null;
let activeBagTab = null;
let selectedMapRegionId = 'green_valley';
let lastNpcPhase = '';
let isCrouching = false;
let buildCategory = 'all';
let isIndoorsUi = false;
let currentRoomUi = null;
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

function updateBagDot() {
  const dot = controlsLayer.querySelector('#bag-dot');
  if (!dot) return;
  const hasReady = (engine?.state?.craftingQueue || []).some((j) => j.ready);
  dot.classList.toggle('show', hasReady);
}

function updateSocialDot() {
  const dot = controlsLayer.querySelector('#social-dot');
  if (!dot) return;
  const hasClaimable = SOCIAL_QUESTS.some((q) => engine.canCompleteSocialQuest(q.id));
  dot.classList.toggle('show', hasClaimable);
}

function updateJournalDot() {
  const dot = controlsLayer.querySelector('#journal-dot');
  if (!dot) return;
  dot.classList.toggle('show', engine.hasLiteracyNotification());
}

function syncNpcSchedulesToScene(force = false) {
  const phase = engine.getTimeInfo().phase;
  const key = `${phase}::${(engine.state.world?.unlockedRegions || []).length}`;
  if (!force && key === lastNpcPhase) return;
  lastNpcPhase = key;
  const map = {};
  NPCS.forEach((n) => {
    map[n.id] = engine.getNpcScheduleSlot(n.id);
  });
  farmScene?.syncNpcSchedules(map);
}

function syncPauseButton() {
  const pauseBtn = controlsLayer.querySelector('#btn-dock-pause');
  if (!pauseBtn) return;
  pauseBtn.textContent = engine.paused ? '▶️' : '⏸️';
  pauseBtn.classList.toggle('active', engine.paused);
  pauseBtn.title = engine.paused ? 'Lanjutkan Waktu' : 'Jeda Waktu';
  pauseBtn.setAttribute('aria-label', pauseBtn.title);
}

function syncCrouchButton() {
  const cBtn = controlsLayer.querySelector('#btn-dock-crouch');
  if (cBtn) cBtn.classList.toggle('active', isCrouching);
  const rBtn = controlsLayer.querySelector('#btn-dock-run');
  if (rBtn) rBtn.classList.toggle('active', isRunning);
}

function patchCraftJobsLive() {
  if (activeBagTab !== 'craft') return;
  const queue = engine.state.craftingQueue || [];
  let needRerender = false;
  queue.forEach((job) => {
    const row = modalLayer.querySelector(`[data-craft-job="${job.id}"]`);
    if (!row) { needRerender = true; return; }
    const wasReady = row.getAttribute('data-ready') === '1';
    if (Boolean(job.ready) !== wasReady) {
      needRerender = true;
      return;
    }
    const bar = row.querySelector('.craft-progress i');
    const txt = row.querySelector('[data-craft-txt]');
    const pct = Math.min(100, Math.round((job.progress / job.duration) * 100));
    if (bar) bar.style.width = `${pct}%`;
    if (txt) txt.textContent = job.ready ? 'Siap diambil!' : `${pct}% (${Math.ceil(job.duration - job.progress)} dtk)`;
  });
  if (needRerender && modalLayer.querySelector('#bag-content')) {
    openBagModal('craft');
  }
}

const engine = new GameEngine({
  onChange: () => {
    if (engine.state.started) {
      renderHUD();
      if (selectedAnimalId) renderCareSheet();
      if (currentNearby) renderProximityBar();
      farmScene?.syncPlots(engine.state.plots);
      farmScene?.syncStories(engine.state.literacy?.ceritaTerbuka || []);
      farmScene?.setCraftingActive((engine.state.craftingQueue || []).some((j) => !j.ready));
      farmScene?.syncEnvironment({
        dayProgress: engine.state.dayProgress,
        weather: engine.state.world.weather,
        season: engine.getSeasonInfo().key
      });
      syncNpcSchedulesToScene();
      updateBagDot();
      updateSocialDot();
      updateJournalDot();
      syncPauseButton();
      if (activeBagTab === 'craft') patchCraftJobsLive();
    }
  },
  onCareEffect: (id, particleType) => {
    farmScene?.triggerCareAction(id, particleType);
    if (particleType === 'poison') farmScene?.setExpressionOverride('cemas', 3.5);
    else if (particleType === 'heart' || particleType === 'heal' || particleType === 'levelup') farmScene?.setExpressionOverride('senang', 2.4);
  },
  onGrowth: (animal, grown) => {
    showToast(`🌱 ${animal.name} tumbuh menjadi ${grown.label}!`, 'good');
    farmScene?.triggerCareAction(animal.id, 'levelup');
  },
  onPoisoned: (animal, item) => {
    showToast(`PERINGATAN! ${animal.name} KERACUNAN akibat ${item.name}!`, 'danger');
    farmScene?.setExpressionOverride('cemas', 4.5);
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
  },
  onWeatherChange: (w) => {
    audio.setWeatherAudio(w);
    const wi = engine.getWeatherInfo();
    showToast(`${wi.icon} Cuaca berubah: ${wi.label}`);
  },
  onCraftReady: (job) => {
    updateBagDot();
    showToast(`${job.icon} ${job.name} selesai diolah! Ambil di 🎒`, 'good');
  },
  onUpgradeChange: (u) => {
    farmScene?.syncUpgrades(u);
  },
  onRegionUnlock: (list) => {
    farmScene?.setUnlockedRegions(list);
    syncNpcSchedulesToScene(true);
  },
  onPlotAction: (plotId, type) => {
    farmScene?.syncPlots(engine.state.plots);
    farmScene?.triggerPlotAction(plotId, type);
    renderProximityBar(true);
  },
  onNpcReact: (npcId, npcExpr, playerExpr) => {
    farmScene?.triggerNpcReaction(npcId, npcExpr, playerExpr);
    updateSocialDot();
  },
  onVocabDiscovered: (entry) => {
    if (entry?.word) showToast(`📖 Kosakata baru: "${entry.word}"`, 'good');
    updateJournalDot();
  },
  onLetterReady: (letter) => {
    showToast(`✉️ Tugas "${letter.title}" selesai! Klaim di Jurnal (📖)`, 'good');
    updateJournalDot();
  },
  onCookReady: (job) => {
    showToast(`🍳 ${job.name} matang! Ambil di Dapur Peternak.`, 'good');
    farmScene?.setCookingActive((engine.state.cookingQueue || []).some((j) => !j.ready));
  },
  onSleepMorning: (day) => {
    showToast(`🌅 Selamat pagi Hari ke-${day}! Energi pulih 100%.`, 'good');
    farmScene?.syncEnvironment({
      dayProgress: engine.state.dayProgress,
      weather: engine.state.world.weather,
      season: engine.getSeasonInfo().key
    });
  }
});

currentRegionId = engine.state.world?.currentRegion || 'green_valley';
selectedMapRegionId = currentRegionId;

function renderIndoorPill() {
  if (!isIndoorsUi || !engine.state.started || farmScene?.build?.active) {
    indoorPill.style.display = 'none';
    return;
  }
  const r = currentRoomUi || { icon: '🛋️', name: 'Ruang Tamu' };
  indoorPill.style.display = 'flex';
  indoorPill.innerHTML = `
    <span class="indoor-room-label">${r.icon} ${esc(r.name)}</span>
    <div class="indoor-pill-actions">
      <button type="button" class="btn btn-soft btn-xs" id="btn-indoor-build" title="Tata Interior">🏗️</button>
      <button type="button" class="btn btn-soft btn-xs" id="btn-indoor-custom" title="Tema & Hias">🎨</button>
      <button type="button" class="btn btn-amber btn-xs" id="btn-indoor-exit" title="Keluar ke Kebun">🚪 Keluar</button>
    </div>
  `;
  indoorPill.querySelector('#btn-indoor-build').addEventListener('click', () => openBuildMode('indoor'));
  indoorPill.querySelector('#btn-indoor-custom').addEventListener('click', () => {
    modals.openHomeCustomizeModal((h) => farmScene.syncHome(h));
  });
  indoorPill.querySelector('#btn-indoor-exit').addEventListener('click', () => farmScene.exitHome());
}

function handleFurnitureInteract(furn) {
  if (!furn) return;
  const def = furn.def || FURNITURE_MAP[furn.typeId];
  if (!def) return;
  if (def.interact === 'sit') {
    farmScene.sitOnFurniture(furn);
    showToast(`Duduk santai di ${def.name}. Gerakkan joystick untuk berdiri.`, 'good');
  } else if (def.interact === 'sleep') {
    farmScene.lieInBed(furn);
    modals.playSleepTransition(() => {
      engine.sleepInBed();
      farmScene.standUp();
      renderHUD(true);
    });
  } else if (def.interact === 'cook') {
    modals.openCookingModal();
  } else if (def.interact === 'wardrobe') {
    openCharacterCustomizer();
  } else if (def.interact === 'storage') {
    modals.openStorageModal();
  } else if (def.interact === 'bath') {
    const res = engine.freshenUpInBath();
    showToast(res.message, 'good');
    renderHUD(true);
  }
}

function openBuildMode(scope = null) {
  modals.close();
  selectedAnimalId = null;
  sheetLayer.innerHTML = '';
  proximityLayer.innerHTML = '';
  hudLayer.style.display = 'none';
  controlsLayer.style.display = 'none';
  indoorPill.style.display = 'none';
  farmScene.enterBuildMode(scope);
  buildCategory = 'all';
  renderBuildLayer();
}

function closeBuildMode() {
  farmScene.exitBuildMode();
  buildLayer.style.display = 'none';
  buildLayer.innerHTML = '';
  if (engine.state.started) {
    hudLayer.style.display = 'block';
    controlsLayer.style.display = 'block';
    renderIndoorPill();
    renderProximityBar(true);
  }
}

function renderBuildLayer() {
  const bState = farmScene.getBuildPlacementState();
  if (!bState.active) {
    buildLayer.style.display = 'none';
    buildLayer.innerHTML = '';
    return;
  }
  const isIndoor = bState.scope === 'indoor';
  const catalog = isIndoor
    ? FURNITURE_CATALOG
    : (buildCategory === 'all' ? BUILDING_CATALOG : BUILDING_CATALOG.filter((b) => b.category === buildCategory));
  const def = isIndoor ? FURNITURE_MAP[bState.typeId] : BUILDING_MAP[bState.typeId];
  const isMoving = bState.mode === 'move' && bState.selectedUid;
  const statusText = bState.valid
    ? (isMoving ? `✅ Siap pindah ${def?.name || ''}` : `✅ Siap pasang ${def?.name || ''} (${def?.cost || 0} koin)`)
    : '⛔ Area terhalang / terlalu dekat air';

  buildLayer.style.display = 'block';
  buildLayer.innerHTML = `
    <div class="build-top-bar">
      <span class="build-badge">${isIndoor ? '🛋️ Tata Interior' : '🏗️ Mode Bangun'}</span>
      <span class="build-coins">🪙 ${engine.state.coins}</span>
      <div class="build-top-btns">
        <button type="button" class="btn btn-soft btn-xs" id="btn-build-cam-l" title="Putar Kamera Kiri">⟲</button>
        <button type="button" class="btn btn-soft btn-xs" id="btn-build-cam-r" title="Putar Kamera Kanan">⟳</button>
        <button type="button" class="btn btn-soft btn-xs" id="btn-build-undo" title="Undo">↩️</button>
        <button type="button" class="btn btn-soft btn-xs" id="btn-build-redo" title="Redo">↪️</button>
        <button type="button" class="btn btn-primary btn-xs" id="btn-build-done">✅ Selesai</button>
      </div>
    </div>

    <div class="build-bottom-panel">
      <div class="build-status ${bState.valid ? 'ok' : 'bad'}">${esc(statusText)}</div>
      ${!isIndoor ? `
        <div class="build-cats">
          ${[['all', 'Semua'], ['rumah', 'Rumah'], ['kandang', 'Kandang'], ['fasilitas', 'Fasilitas'], ['taman', 'Taman']].map(([id, lbl]) => `
            <button type="button" class="choice-pill ${buildCategory === id ? 'active' : ''}" data-bcat="${id}">${lbl}</button>
          `).join('')}
        </div>
      ` : ''}
      <div class="build-strip">
        ${catalog.map((item) => `
          <button type="button" class="build-item-btn ${!isMoving && bState.typeId === item.id ? 'active' : ''}" data-build-type="${item.id}">
            <span class="bi-ico">${item.icon}</span>
            <span class="bi-name">${esc(item.name)}</span>
            <span class="bi-cost">🪙${item.cost}</span>
          </button>
        `).join('')}
      </div>
      <div class="build-actions-row">
        <div class="build-dpad">
          <button type="button" class="btn btn-soft btn-xs" data-nudge="-0.8,0" aria-label="Geser Kiri">⬅️</button>
          <button type="button" class="btn btn-soft btn-xs" data-nudge="0,-0.8" aria-label="Geser Atas">⬆️</button>
          <button type="button" class="btn btn-soft btn-xs" data-nudge="0,0.8" aria-label="Geser Bawah">⬇️</button>
          <button type="button" class="btn btn-soft btn-xs" data-nudge="0.8,0" aria-label="Geser Kanan">➡️</button>
        </div>
        <div class="build-btns-right">
          <button type="button" class="btn btn-soft btn-xs" id="btn-build-rotate">🔄 Putar</button>
          <button type="button" class="btn btn-primary btn-xs" id="btn-build-confirm" ${bState.valid ? '' : 'disabled'}>${isMoving ? '💾 Simpan' : '✅ Pasang'}</button>
          ${isMoving ? `<button type="button" class="btn btn-danger btn-xs" id="btn-build-remove">🗑️ Hapus</button>` : ''}
        </div>
      </div>
    </div>
  `;

  buildLayer.querySelector('#btn-build-cam-l').addEventListener('click', () => farmScene.rotateCameraBy(0.45));
  buildLayer.querySelector('#btn-build-cam-r').addEventListener('click', () => farmScene.rotateCameraBy(-0.45));
  buildLayer.querySelector('#btn-build-done').addEventListener('click', closeBuildMode);
  buildLayer.querySelector('#btn-build-undo').addEventListener('click', () => {
    const res = isIndoor ? engine.undoHomeBuild() : engine.undoFarmBuild();
    showToast(res.message, res.ok ? 'good' : '');
    if (res.ok) {
      if (isIndoor) farmScene.syncHome(engine.state.home);
      else farmScene.syncPlacedBuildings(engine.state.farmLayout.buildings, engine.state.home);
    }
    renderBuildLayer();
  });
  buildLayer.querySelector('#btn-build-redo').addEventListener('click', () => {
    const res = isIndoor ? engine.redoHomeBuild() : engine.redoFarmBuild();
    showToast(res.message, res.ok ? 'good' : '');
    if (res.ok) {
      if (isIndoor) farmScene.syncHome(engine.state.home);
      else farmScene.syncPlacedBuildings(engine.state.farmLayout.buildings, engine.state.home);
    }
    renderBuildLayer();
  });
  buildLayer.querySelectorAll('[data-bcat]').forEach((b) => {
    b.addEventListener('click', () => {
      buildCategory = b.getAttribute('data-bcat');
      renderBuildLayer();
    });
  });
  buildLayer.querySelectorAll('[data-build-type]').forEach((b) => {
    b.addEventListener('click', () => {
      farmScene.setBuildPreview(b.getAttribute('data-build-type'));
      renderBuildLayer();
    });
  });
  buildLayer.querySelectorAll('[data-nudge]').forEach((b) => {
    b.addEventListener('click', () => {
      const [dx, dz] = b.getAttribute('data-nudge').split(',').map(Number);
      const scale = isIndoor ? 0.55 : 1.0;
      farmScene.nudgeBuildObject(dx * scale, dz * scale);
    });
  });
  buildLayer.querySelector('#btn-build-rotate').addEventListener('click', () => {
    farmScene.rotateBuildObject(Math.PI / 4);
  });
  buildLayer.querySelector('#btn-build-confirm').addEventListener('click', () => {
    const cur = farmScene.getBuildPlacementState();
    if (!cur.valid) return;
    let res;
    if (isIndoor) {
      res = cur.mode === 'move' && cur.selectedUid
        ? engine.moveFurniture(cur.selectedUid, cur.x, cur.z, cur.rot)
        : engine.placeFurniture(cur.typeId, cur.x, cur.z, cur.rot);
      if (res.ok) farmScene.syncHome(engine.state.home);
    } else {
      res = cur.mode === 'move' && cur.selectedUid
        ? engine.moveBuilding(cur.selectedUid, cur.x, cur.z, cur.rot)
        : engine.placeBuilding(cur.typeId, cur.x, cur.z, cur.rot);
      if (res.ok) farmScene.syncPlacedBuildings(engine.state.farmLayout.buildings, engine.state.home);
    }
    showToast(res.message, res.ok ? 'good' : 'danger');
    if (res.ok) {
      if (cur.mode === 'move') farmScene.setBuildPreview(cur.typeId);
      else farmScene.nudgeBuildObject(isIndoor ? 0.9 : 2.6, 0);
    }
    renderHUD(true);
    renderBuildLayer();
  });
  buildLayer.querySelector('#btn-build-remove')?.addEventListener('click', () => {
    const cur = farmScene.getBuildPlacementState();
    if (!cur.selectedUid) return;
    const res = isIndoor ? engine.removeFurniture(cur.selectedUid) : engine.removeBuilding(cur.selectedUid);
    showToast(res.message, res.ok ? 'good' : 'danger');
    if (res.ok) {
      if (isIndoor) farmScene.syncHome(engine.state.home);
      else farmScene.syncPlacedBuildings(engine.state.farmLayout.buildings, engine.state.home);
      farmScene.setBuildPreview(isIndoor ? 'kursi_kayu' : 'kandang_ayam');
    }
    renderHUD(true);
    renderBuildLayer();
  });
}

farmScene = new FarmScene(canvas, badgeLayer, {
  onSelectAnimal: (animalId) => {
    audio.unlock();
    const animal = engine.state.animals.find((a) => a.id === animalId);
    if (!animal || !engine.state.started) return;
    engine.discoverVocabByTrigger('species', animal.species);
    selectedAnimalId = animalId;
    renamingAnimalId = null;
    farmScene.selectAnimal(animalId);
    farmScene.animalVoice(animalId);
    renderCareSheet(true);
  },
  onSelectNpc: (npcId) => {
    audio.unlock();
    if (!engine.state.started) return;
    openNpcDialogModal(npcId, 'talk');
  },
  onSelectStory: (storyId) => {
    audio.unlock();
    if (!engine.state.started) return;
    modals.openStoryReader(storyId, false);
  },
  onSelectBuilding: (b) => {
    if (!b || !engine.state.started) return;
    if (b.typeId === 'dapur_luar') modals.openCookingModal();
    else if (['penyimpanan', 'gudang', 'lumbung'].includes(b.typeId)) modals.openStorageModal();
  },
  onSelectFurniture: (furn) => {
    if (!furn || !engine.state.started) return;
    handleFurnitureInteract(furn);
  },
  onInteractIndoor: (evt) => {
    if (evt?.type === 'exit_door') farmScene.exitHome();
  },
  onIndoorChange: (isIndoor, room) => {
    isIndoorsUi = !!isIndoor;
    currentRoomUi = room;
    renderIndoorPill();
    renderHUD(true);
  },
  onRoomChange: (room) => {
    currentRoomUi = room;
    renderIndoorPill();
  },
  onBuildSelectionChange: () => {
    if (farmScene.build.active) renderBuildLayer();
  },
  onWaterStateChange: (ws) => {
    if (ws.inWater && (ws.depth > 0.45 || ws.breath < 99)) {
      const bodyLabel = ws.body === 'lake' ? 'Danau Biru' : ws.body === 'ocean' ? 'Laut Pelabuhan' : 'Sungai Lembah';
      const pct = Math.max(0, Math.min(100, Math.round(ws.breath)));
      const low = pct < 35;
      waterHud.style.display = 'flex';
      waterHud.innerHTML = `
        <span>${low ? '⚠️' : '🏊'} ${low ? 'Napas menipis!' : `Berenang di ${bodyLabel}`}</span>
        <div class="breath-bar"><div class="breath-fill ${low ? 'low' : ''}" style="width:${pct}%"></div></div>
        <strong>${pct}%</strong>
      `;
    } else {
      waterHud.style.display = 'none';
    }
  },
  onWaterRescue: (body) => {
    const label = body === 'lake' ? 'Danau Biru' : body === 'ocean' ? 'Laut Pelabuhan' : 'Sungai Lembah';
    showToast(`🛟 Terbawa arus di ${label}! Peternak berhasil diselamatkan ke tepi.`, 'danger');
  },
  onHillClimbed: () => {
    if (engine.recordHillClimb()) {
      showToast('⛰️ Hebat! Berhasil mendaki puncak bukit! (+15 XP)', 'good');
      updateSocialDot();
    }
    updateJournalDot();
  },
  onCrouchChange: (flag) => {
    isCrouching = !!flag;
    if (isCrouching) isRunning = false;
    syncCrouchButton();
  },
  onProximityChange: (nearby) => {
    currentNearby = nearby;
    renderProximityBar(true);
  },
  onZoneChange: (zoneName) => {
    currentZone = zoneName;
    if (engine.state.started && !discoveredZones.has(zoneName)) {
      discoveredZones.add(zoneName);
      showToast(`Area baru ditemukan: ${zoneName}!`, 'good');
    }
  },
  onRegionChange: (regionId) => {
    currentRegionId = regionId;
    engine.setCurrentRegion(regionId);
    renderHUD(true);
  },
  onLockedRegionHit: (regionId) => {
    const r = REGION_MAP[regionId];
    showToast(`🔒 ${r?.name || 'Wilayah ini'} terkunci! Buka di 🗺️ (${r?.cost || 0} koin).`);
  }
});

// Expose lightweight debug getter for QA/inspection
window.__lestariStats = () => ({
  ...farmScene.getDebugStats(),
  schemaVersion: engine.state.schemaVersion,
  day: engine.state.day,
  coins: engine.state.coins,
  playerEnergy: Math.round(engine.state.playerEnergy ?? 100),
  homeTheme: engine.state.home?.theme || 'country_house',
  homeFurnitureCount: (engine.state.home?.furniture || []).length,
  literacy: {
    vocab: (engine.state.literacy?.kosakataDikuasai || []).length,
    stories: (engine.state.literacy?.ceritaTerbuka || []).length,
    lettersClaimed: Object.values(engine.state.literacy?.suratStatus || {}).filter((v) => v === 'claimed').length,
    problems: (engine.state.literacy?.masalahSelesai || []).length,
    contextualDialogs: engine.state.literacy?.dialogKontekstual || 0
  }
});

modals = new ModalController(modalLayer, engine, {
  onToast: showToast,
  onSyncDots: () => {
    updateBagDot();
    updateSocialDot();
    updateJournalDot();
  },
  onGuideTo: (target) => {
    if (!target) return;
    modals.close();
    if (target.type === 'plot') {
      const fp = FARM_PLOTS.find((p) => p.id === target.id) || FARM_PLOTS[0];
      if (fp) farmScene.guidePeternakTo(fp.x, fp.z + 1.05);
    } else if (target.type === 'animal') {
      farmScene.guideToAnimal(target.id);
    } else if (target.type === 'station') {
      farmScene.guideToStation(target.id);
    } else if (target.type === 'npc') {
      farmScene.guideToNpc(target.id);
    } else if (target.type === 'story') {
      farmScene.guideToStory(target.id);
    }
    showToast(`Berjalan menuju ${target.label || 'lokasi'}...`);
  },
  onSyncScene: () => {
    farmScene.syncAnimals(engine.state.animals);
    farmScene.syncPlots(engine.state.plots);
    farmScene.syncUpgrades(engine.state.upgrades);
    farmScene.syncStories(engine.state.literacy?.ceritaTerbuka || []);
    farmScene.syncPlacedBuildings(engine.state.farmLayout?.buildings || [], engine.state.home || {});
    farmScene.syncHome(engine.state.home || {});
    farmScene.setCookingActive((engine.state.cookingQueue || []).some((j) => !j.ready));
    farmScene.setUnlockedRegions(engine.state.world.unlockedRegions);
    updateBagDot();
    updateSocialDot();
    updateJournalDot();
    renderHUD(true);
  },
  onClose: () => {
    activeBagTab = null;
    renderHUD(true);
    if (selectedAnimalId) renderCareSheet(true);
    renderProximityBar(true);
  }
});

function openBagModal(initialTab = 'inv') {
  activeBagTab = initialTab;
  const s = engine.state;
  const region = REGION_MAP[currentRegionId] || REGION_MAP.green_valley;
  const body = modals._openShell(
    'Tas, Pengolahan & Kandang',
    `Saldo: ${s.coins} Koin • Lokasi: ${region.icon} ${region.name}`,
    `
      <div class="sheet-tabs tabs-3">
        <button type="button" class="tab-btn ${initialTab === 'inv' ? 'active' : ''}" id="bag-tab-inv">📦 Inventaris</button>
        <button type="button" class="tab-btn ${initialTab === 'craft' ? 'active' : ''}" id="bag-tab-craft">🧀 Olahan</button>
        <button type="button" class="tab-btn ${initialTab === 'build' ? 'active' : ''}" id="bag-tab-build">🏗️ Kandang</button>
      </div>
      <div id="bag-content" style="display:flex;flex-direction:column;gap:8px;margin-top:8px;"></div>
    `
  );

  const updateSub = () => {
    const hdr = modalLayer.querySelector('.modal-header p');
    if (hdr) hdr.textContent = `Saldo: ${engine.state.coins} Koin • Lokasi: ${region.icon} ${region.name}`;
  };

  const renderInv = () => {
    activeBagTab = 'inv';
    const c = body.querySelector('#bag-content');
    const bonusNote = currentRegionId === 'sunny_market'
      ? '✨ Bonus Pasar Cerah aktif: +15% harga jual semua hasil!'
      : currentRegionId === 'harbor_town'
        ? '⚓ Bonus Kota Pelabuhan aktif: +25% harga jual barang olahan!'
        : 'Tips: Jual di Pasar Cerah (+15%) atau Kota Pelabuhan (+25% olahan) untuk untung lebih besar.';
    const ownedProducts = FARM_PRODUCTS.filter((p) => (engine.state.inventory[p.id] || 0) > 0);
    const seedPills = CROPS
      .filter((cr) => (engine.state.inventory[cr.seedId] || 0) > 0)
      .map((cr) => `<span class="stock-pill">${cr.icon} ${esc(cr.seedName)}: ${engine.state.inventory[cr.seedId]}</span>`);
    const supplyPills = ITEMS
      .filter((it) => !it.isToxic && (engine.state.inventory[it.id] || 0) > 0)
      .map((it) => `<span class="stock-pill">${it.icon} ${esc(it.name)}: ${engine.state.inventory[it.id]}</span>`);

    c.innerHTML = `
      <div class="bag-quick-strip">
        <button type="button" class="btn btn-primary btn-xs" id="bag-quick-build">🏗️ ${isIndoorsUi ? 'Tata Interior' : 'Bangun Bebas'}</button>
        <button type="button" class="btn btn-soft btn-xs" id="bag-quick-custom">🎨 Hias Rumah</button>
        <button type="button" class="btn btn-amber btn-xs" id="bag-quick-home">${isIndoorsUi ? '🚪 Keluar' : '🏠 Masuk Rumah'}</button>
      </div>
      <div class="care-tip">${bonusNote}</div>
      <strong style="font-size:13px;color:var(--emerald-dark);">Hasil Ternak, Panen & Olahan</strong>
      ${ownedProducts.length === 0 ? `<div class="item-label">Belum ada hasil panen atau olahan di tas. Panen dari ternak dewasa atau 6 petak lahan pertanian!</div>` : ''}
      ${ownedProducts.map((p) => {
        const qty = engine.state.inventory[p.id] || 0;
        const unit = engine.getSellUnitPrice(p.id);
        return `
          <div class="inv-row">
            <div class="inv-row-top">
              <strong>${p.icon} ${esc(p.name)}</strong>
              <span class="item-stock">x${qty} • ${unit} koin</span>
            </div>
            <div class="inv-actions">
              ${p.energyRestore ? `<button type="button" class="btn btn-soft" data-eat-bag="${p.id}">🍽️ Makan (+${p.energyRestore}⚡)</button>` : ''}
              <button type="button" class="btn btn-primary" data-sell-one="${p.id}">Jual 1 (+${unit})</button>
              ${qty > 1 ? `<button type="button" class="btn btn-amber" data-sell-all="${p.id}">Jual Semua (+${unit * qty})</button>` : ''}
            </div>
          </div>
        `;
      }).join('')}
      ${seedPills.length > 0 ? `<strong style="font-size:12px;color:var(--emerald-dark);margin-top:4px;">Benih Tanaman</strong><div class="chip-wrap">${seedPills.join('')}</div>` : ''}
      ${supplyPills.length > 0 ? `<strong style="font-size:12px;color:var(--emerald-dark);margin-top:4px;">Pakan & Obat Tersimpan</strong><div class="chip-wrap">${supplyPills.join('')}</div>` : ''}
    `;

    c.querySelector('#bag-quick-build')?.addEventListener('click', () => {
      openBuildMode(isIndoorsUi ? 'indoor' : 'outdoor');
    });
    c.querySelector('#bag-quick-custom')?.addEventListener('click', () => {
      modals.openHomeCustomizeModal((h) => farmScene.syncHome(h));
    });
    c.querySelector('#bag-quick-home')?.addEventListener('click', () => {
      modals.close();
      if (isIndoorsUi) farmScene.exitHome();
      else farmScene.enterHome(engine.state.home);
    });
    c.querySelectorAll('[data-eat-bag]').forEach((b) => {
      b.addEventListener('click', () => {
        const res = engine.eatFood(b.getAttribute('data-eat-bag'));
        showToast(res.message, res.ok ? 'good' : 'danger');
        renderInv();
      });
    });

    c.querySelectorAll('[data-sell-one]').forEach((b) => {
      b.addEventListener('click', () => {
        const res = engine.sellItem(b.getAttribute('data-sell-one'), 1);
        showToast(res.message, res.ok ? 'good' : 'danger');
        updateSub();
        renderInv();
      });
    });
    c.querySelectorAll('[data-sell-all]').forEach((b) => {
      b.addEventListener('click', () => {
        const id = b.getAttribute('data-sell-all');
        const res = engine.sellItem(id, engine.state.inventory[id] || 1);
        showToast(res.message, res.ok ? 'good' : 'danger');
        updateSub();
        renderInv();
      });
    });
  };

  const renderCraft = () => {
    activeBagTab = 'craft';
    const c = body.querySelector('#bag-content');
    const dapurLvl = engine.state.upgrades?.dapur_olahan || 1;
    const maxSlots = 1 + dapurLvl;
    const queue = engine.state.craftingQueue || [];

    c.innerHTML = `
      <div class="care-tip">Slot Rumah Olah: <strong>${queue.length}/${maxSlots}</strong> (Lv.${dapurLvl}) • Tingkatkan di tab 🏗️ Kandang agar slot bertambah & lebih cepat!</div>
      ${queue.length > 0 ? `
        <strong style="font-size:13px;color:var(--emerald-dark);">Antrean Pengolahan</strong>
        ${queue.map((job) => {
          const pct = Math.min(100, Math.round((job.progress / job.duration) * 100));
          return `
            <div class="recipe-card" data-craft-job="${job.id}" data-ready="${job.ready ? 1 : 0}">
              <div class="inv-row-top">
                <strong>${job.icon} ${esc(job.name)}</strong>
                <span class="item-stock" data-craft-txt>${job.ready ? 'Siap diambil!' : `${pct}% (${Math.ceil(job.duration - job.progress)} dtk)`}</span>
              </div>
              <div class="craft-progress"><i style="width:${pct}%;"></i></div>
              ${job.ready ? `<button type="button" class="btn btn-amber" data-collect-job="${job.id}">✨ Ambil Hasil</button>` : ''}
            </div>
          `;
        }).join('')}
      ` : ''}
      <strong style="font-size:13px;color:var(--emerald-dark);">Resep Rumah Olah</strong>
      ${RECIPES.map((rec) => {
        const match = engine.getRecipeIngredientMatch(rec);
        const outProd = PRODUCT_MAP[rec.outputId];
        const reqText = match.inputs.map((inp) => `${inp.label} (${inp.avail}/${inp.qty})`).join(', ');
        return `
          <div class="recipe-card">
            <div class="inv-row-top">
              <strong>${rec.icon} ${esc(rec.name)}</strong>
              <span class="item-stock">${rec.duration} dtk • Jual ${outProd?.sellPrice || 0}</span>
            </div>
            <div class="item-label">Bahan: ${esc(reqText)}</div>
            <button type="button" class="btn btn-primary" data-craft-rec="${rec.id}" ${match.ok && queue.length < maxSlots ? '' : 'disabled'}>
              ${queue.length >= maxSlots ? 'Slot Penuh' : match.ok ? `Olah ${esc(rec.name)}` : 'Bahan Belum Cukup'}
            </button>
          </div>
        `;
      }).join('')}
    `;

    c.querySelectorAll('[data-collect-job]').forEach((b) => {
      b.addEventListener('click', () => {
        const res = engine.collectCraft(b.getAttribute('data-collect-job'));
        showToast(res.message, res.ok ? 'good' : 'danger');
        updateBagDot();
        renderCraft();
      });
    });
    c.querySelectorAll('[data-craft-rec]').forEach((b) => {
      b.addEventListener('click', () => {
        const res = engine.startCraft(b.getAttribute('data-craft-rec'));
        showToast(res.message, res.ok ? 'good' : 'danger');
        farmScene?.setCraftingActive(true);
        renderCraft();
      });
    });
  };

  const renderBuild = () => {
    activeBagTab = 'build';
    const c = body.querySelector('#bag-content');
    const plots = engine.state.plots || [];

    c.innerHTML = `
      <strong style="font-size:13px;color:var(--emerald-dark);">Peningkatan Bangunan & Kandang</strong>
      ${BUILDING_UPGRADES.map((b) => {
        const lv = engine.state.upgrades?.[b.id] || 1;
        const isMax = lv >= 3;
        const cost = b.costs[lv] || 0;
        return `
          <div class="upgrade-card">
            <div class="inv-row-top">
              <strong>${b.icon} ${esc(b.name)}</strong>
              <span class="item-stock">Lv.${lv}/3</span>
            </div>
            <div class="item-label">
              Saat ini: <strong>${esc(b.perks[lv - 1])}</strong>
              ${!isMax ? `<br/>Lv.${lv + 1}: ${esc(b.perks[lv])}` : ''}
            </div>
            <button type="button" class="btn ${isMax ? 'btn-soft' : 'btn-amber'}" data-upgrade="${b.id}" ${isMax ? 'disabled' : ''}>
              ${isMax ? 'Level Maksimal' : `Tingkatkan ke Lv.${lv + 1} (${cost} Koin)`}
            </button>
          </div>
        `;
      }).join('')}
      <strong style="font-size:13px;color:var(--emerald-dark);margin-top:4px;">6 Petak Lahan Pertanian 3D</strong>
      ${plots.map((p, idx) => {
        const fp = FARM_PLOTS[idx];
        const crop = p.cropId ? CROP_MAP[p.cropId] : null;
        const stLabel = p.state === 'untilled'
          ? 'Belum dicangkul'
          : p.state === 'tilled'
            ? 'Siap ditanam'
            : p.state === 'ready'
              ? `${crop?.icon || '🌾'} ${crop?.name || 'Tanaman'} — Siap Panen!`
              : `${crop?.icon || '🌱'} ${crop?.name || 'Tanaman'} • ${Math.round((p.growth || 0) * 100)}% ${p.watered ? '💧' : '🏜️'}`;
        return `
          <div class="guide-row">
            <div>
              <strong>Petak #${idx + 1}</strong>
              <span>${esc(stLabel)}</span>
            </div>
            <button type="button" class="btn btn-primary" style="min-height:34px;padding:0 11px;font-size:11px;" data-go-plot="${idx}">Hampirkan</button>
          </div>
        `;
      }).join('')}
    `;

    c.querySelectorAll('[data-upgrade]').forEach((b) => {
      b.addEventListener('click', () => {
        const res = engine.upgradeBuilding(b.getAttribute('data-upgrade'));
        showToast(res.message, res.ok ? 'good' : 'danger');
        updateSub();
        farmScene?.syncUpgrades(engine.state.upgrades);
        renderBuild();
      });
    });
    c.querySelectorAll('[data-go-plot]').forEach((b) => {
      b.addEventListener('click', () => {
        const fp = FARM_PLOTS[Number(b.getAttribute('data-go-plot'))];
        if (fp) {
          modals.close();
          farmScene.guidePeternakTo(fp.x, fp.z + 1.05);
          showToast('Berjalan menuju petak lahan...');
        }
      });
    });
  };

  const tabBtns = {
    inv: body.querySelector('#bag-tab-inv'),
    craft: body.querySelector('#bag-tab-craft'),
    build: body.querySelector('#bag-tab-build')
  };
  const setTab = (key) => {
    Object.entries(tabBtns).forEach(([k, el]) => el.classList.toggle('active', k === key));
    if (key === 'inv') renderInv();
    else if (key === 'craft') renderCraft();
    else renderBuild();
  };
  tabBtns.inv.addEventListener('click', () => setTab('inv'));
  tabBtns.craft.addEventListener('click', () => setTab('craft'));
  tabBtns.build.addEventListener('click', () => setTab('build'));
  setTab(initialTab);
}

function openWorldMapModal(initialTab = 'map') {
  activeBagTab = null;
  if (!REGION_MAP[selectedMapRegionId]) selectedMapRegionId = currentRegionId;
  const body = modals._openShell(
    'Peta Dunia & Pandu Ternak',
    'Jelajahi 9 wilayah Nusantara, pantau cuaca, atau pandu Peternak',
    `
      <div class="sheet-tabs">
        <button type="button" class="tab-btn ${initialTab === 'map' ? 'active' : ''}" id="map-tab-world">🗺️ Peta 9 Wilayah</button>
        <button type="button" class="tab-btn ${initialTab === 'guide' ? 'active' : ''}" id="map-tab-guide">🐾 Pandu Ternak</button>
      </div>
      <div id="map-content" style="display:flex;flex-direction:column;gap:10px;margin-top:8px;"></div>
    `
  );

  const renderMap = () => {
    const c = body.querySelector('#map-content');
    const s = engine.state;
    const t = engine.getTimeInfo();
    const w = engine.getWeatherInfo();
    const se = engine.getSeasonInfo();
    const sel = REGION_MAP[selectedMapRegionId] || REGION_MAP.green_valley;
    const selUnlocked = engine.isRegionUnlocked(sel.id);

    c.innerHTML = `
      <div class="world-env-strip">
        <span>📅 H${s.day}</span>
        <span>•</span>
        <span>${t.icon} ${t.label} ${t.clockStr}</span>
        <span>•</span>
        <span>${w.icon} ${w.label}</span>
        <span>•</span>
        <span>${se.icon} Musim ${se.label}</span>
      </div>
      <div class="world-map-board" aria-label="Peta interaktif 9 wilayah">
        ${REGIONS.map((r) => {
          const unlocked = engine.isRegionUnlocked(r.id);
          const isCur = r.id === currentRegionId;
          const isSel = r.id === sel.id;
          return `
            <button
              type="button"
              class="map-node ${unlocked ? 'unlocked' : 'locked'} ${isCur ? 'current' : ''} ${isSel ? 'selected' : ''}"
              style="left:${r.mapPos.x}%;top:${r.mapPos.y}%;"
              data-map-node="${r.id}"
            >
              <span>${unlocked ? r.icon : '🔒'}</span>
              <span>${esc(r.name.split(' ')[0])}</span>
            </button>
          `;
        }).join('')}
      </div>
      <div class="map-info-card">
        <div class="inv-row-top">
          <h3>${sel.icon} ${esc(sel.name)}</h3>
          <span class="item-stock">${sel.id === currentRegionId ? 'Lokasi Saat Ini' : selUnlocked ? 'Terbuka' : 'Terkunci'}</span>
        </div>
        <p>${esc(sel.desc)}</p>
        <div class="chip-wrap">
          <span class="stock-pill">📦 ${esc(sel.resources)}</span>
          ${sel.sellBonus ? `<span class="stock-pill" style="background:var(--amber-soft);color:#6b3f07;">💰 Bonus +${Math.round(sel.sellBonus * 100)}%</span>` : ''}
        </div>
        <div class="inv-actions">
          ${selUnlocked ? `
            <button type="button" class="btn btn-primary" id="btn-map-visit">🧭 Kunjungi</button>
            <button type="button" class="btn btn-soft" id="btn-map-walk">🚶 Jalan ke Sana</button>
          ` : `
            <button type="button" class="btn btn-amber" id="btn-map-unlock">
              🔓 Buka Wilayah (${sel.cost} Koin${sel.unlockLevel > s.level ? ` • Lv.${sel.unlockLevel}` : ''})
            </button>
          `}
        </div>
      </div>
    `;

    c.querySelectorAll('[data-map-node]').forEach((btn) => {
      btn.addEventListener('click', () => {
        selectedMapRegionId = btn.getAttribute('data-map-node');
        audio.play('click');
        renderMap();
      });
    });

    const unlockBtn = c.querySelector('#btn-map-unlock');
    if (unlockBtn) {
      unlockBtn.addEventListener('click', () => {
        const res = engine.unlockRegion(sel.id);
        showToast(res.message, res.ok ? 'good' : 'danger');
        if (res.ok) {
          farmScene.setUnlockedRegions(engine.state.world.unlockedRegions);
          renderHUD(true);
          renderMap();
        }
      });
    }
    const visitBtn = c.querySelector('#btn-map-visit');
    if (visitBtn) {
      visitBtn.addEventListener('click', () => {
        audio.play('pickup');
        farmScene.teleportTo(sel.spawn.x, sel.spawn.z);
        currentRegionId = sel.id;
        engine.setCurrentRegion(sel.id);
        farmScene.syncEnvironment({
          dayProgress: engine.state.dayProgress,
          weather: engine.state.world.weather,
          season: engine.getSeasonInfo().key
        });
        modals.close();
        showToast(`Tiba di ${sel.icon} ${sel.name}!`, 'good');
      });
    }
    const walkBtn = c.querySelector('#btn-map-walk');
    if (walkBtn) {
      walkBtn.addEventListener('click', () => {
        farmScene.guidePeternakTo(sel.spawn.x, sel.spawn.z);
        modals.close();
        showToast(`Berjalan menuju ${sel.name}...`);
      });
    }
  };

  const renderGuide = () => {
    const c = body.querySelector('#map-content');
    const s = engine.state;
    const mission = engine.getActiveMission();
    const stations = WORLD_STATIONS.filter((st) => {
      const r = REGIONS.find((reg) => reg.name === st.zone);
      return !r || engine.isRegionUnlocked(r.id);
    });

    c.innerHTML = `
      <div class="care-tip"><strong>Misi Saat Ini:</strong><br/>${esc(mission)}</div>
      <strong style="font-size:13px;color:var(--emerald-dark);">Lokasi Desa & Stasiun Terbuka</strong>
      ${stations.map((st) => `
        <div class="guide-row">
          <div>
            <strong>${st.icon} ${esc(st.name)}</strong>
            <span>${esc(st.description)}</span>
          </div>
          <button type="button" class="btn btn-primary" style="min-height:34px;padding:0 11px;font-size:11px;" data-go-station="${st.id}">Jalan ke Sana</button>
        </div>
      `).join('')}
      <strong style="font-size:13px;color:var(--emerald-dark);margin-top:4px;">Daftar Ternak (8 Spesies)</strong>
      ${s.animals.map((a) => {
        const sp = SPECIES_INFO[a.species];
        const gi = growthInfo(a);
        const tr = TRAITS[a.trait] || TRAITS.calm;
        const st = a.status === 'dead' ? 'Telah Tiada' : a.status === 'poisoned' ? 'KERACUNAN!' : a.harvestReady ? 'Siap Panen ★' : `Sehat ${Math.round(a.health)}%`;
        return `
          <div class="guide-row">
            <div>
              <strong>${sp.icon} ${esc(a.name)} (${esc(a.breed)})</strong>
              <span>${esc(gi.label)} • ${tr.icon} ${esc(tr.label)} • ${esc(st)}</span>
            </div>
            <button type="button" class="btn btn-soft" style="min-height:34px;padding:0 11px;font-size:11px;" data-go-animal="${a.id}">Hampiri</button>
          </div>
        `;
      }).join('')}
    `;

    c.querySelectorAll('[data-go-station]').forEach((b) => {
      b.addEventListener('click', () => {
        const id = b.getAttribute('data-go-station');
        farmScene.guideToStation(id);
        const st = WORLD_STATIONS.find((x) => x.id === id);
        modals.close();
        showToast(`Berjalan menuju ${st?.name || 'lokasi'}...`);
      });
    });
    c.querySelectorAll('[data-go-animal]').forEach((b) => {
      b.addEventListener('click', () => {
        const id = b.getAttribute('data-go-animal');
        farmScene.guideToAnimal(id);
        const a = engine.state.animals.find((x) => x.id === id);
        modals.close();
        showToast(`Menghampiri ${a?.name || 'ternak'}...`);
      });
    });
  };

  const tabWorld = body.querySelector('#map-tab-world');
  const tabGuide = body.querySelector('#map-tab-guide');
  const setTab = (k) => {
    tabWorld.classList.toggle('active', k === 'map');
    tabGuide.classList.toggle('active', k === 'guide');
    if (k === 'map') renderMap();
    else renderGuide();
  };
  tabWorld.addEventListener('click', () => setTab('map'));
  tabGuide.addEventListener('click', () => setTab('guide'));
  setTab(initialTab);
}

let isRunning = false;

function openSocialModal(initialTab = 'npcs') {
  activeBagTab = null;
  syncNpcSchedulesToScene(true);
  const body = modals._openShell(
    'Warga Desa & Misi Sosial',
    'Temui 6 warga Nusantara, beri hadiah, dan bantu kebutuhan desa',
    `
      <div class="sheet-tabs">
        <button type="button" class="tab-btn ${initialTab === 'npcs' ? 'active' : ''}" id="soc-tab-npcs">👥 Warga Desa (6)</button>
        <button type="button" class="tab-btn ${initialTab === 'quests' ? 'active' : ''}" id="soc-tab-quests">📜 Misi Warga</button>
      </div>
      <div id="soc-content" style="display:flex;flex-direction:column;gap:8px;margin-top:8px;"></div>
    `
  );

  const renderNpcs = () => {
    const c = body.querySelector('#soc-content');
    c.innerHTML = NPCS.map((npc) => {
      const st = engine.getNpcState(npc.id);
      const slot = engine.getNpcScheduleSlot(npc.id);
      const reg = REGION_MAP[slot?.region] || REGION_MAP.green_valley;
      return `
        <div class="npc-card">
          <div class="inv-row-top">
            <strong>${npc.icon} ${esc(npc.name)} — ${esc(npc.role)}</strong>
            <span class="item-stock">${st.tier.icon} ${esc(st.tier.label)}</span>
          </div>
          <div class="affinity-bar"><i style="width:${st.affinity || 0}%;background:${st.tier.color};"></i></div>
          <div class="item-label">📍 ${esc(reg.name)} • ${esc(slot?.label || 'Bersantai')}</div>
          <div class="inv-actions">
            <button type="button" class="btn btn-primary" data-npc-talk="${npc.id}">💬 Ngobrol</button>
            <button type="button" class="btn btn-soft" data-npc-walk="${npc.id}">🚶 Hampiri</button>
          </div>
        </div>
      `;
    }).join('');

    c.querySelectorAll('[data-npc-talk]').forEach((b) => {
      b.addEventListener('click', () => {
        audio.play('click');
        openNpcDialogModal(b.getAttribute('data-npc-talk'), 'talk');
      });
    });
    c.querySelectorAll('[data-npc-walk]').forEach((b) => {
      b.addEventListener('click', () => {
        const id = b.getAttribute('data-npc-walk');
        const npc = NPC_MAP[id];
        modals.close();
        farmScene.guideToNpc(id);
        showToast(`Berjalan menemui ${npc?.name || 'warga'}...`);
      });
    });
  };

  const renderQuests = () => {
    const c = body.querySelector('#soc-content');
    c.innerHTML = SOCIAL_QUESTS.map((q) => {
      const npc = NPC_MAP[q.npcId];
      const status = engine.getSocialQuestStatus(q.id);
      const canFinish = engine.canCompleteSocialQuest(q.id);
      const stLabel = status === 'done' ? 'Selesai ✓' : canFinish ? 'Siap Diserahkan!' : status === 'accepted' ? 'Sedang Berjalan' : 'Tersedia';
      return `
        <div class="quest-card">
          <div class="inv-row-top">
            <strong>${npc?.icon || '📜'} ${esc(q.title)}</strong>
            <span class="item-stock">${esc(stLabel)}</span>
          </div>
          <div class="item-label">${esc(q.desc)}<br/>Hadiah: <strong>+${q.rewardCoins} Koin</strong> • +${q.rewardXp} XP • +${q.rewardAffinity} Keakraban</div>
          <div class="inv-actions">
            ${status === 'done'
              ? `<button type="button" class="btn btn-soft" disabled>Sudah Selesai</button>`
              : canFinish
                ? `<button type="button" class="btn btn-amber" data-q-finish="${q.id}">✨ Serahkan & Klaim</button>`
                : status === 'accepted'
                  ? `<button type="button" class="btn btn-soft" data-npc-walk="${q.npcId}">🚶 Temui ${esc(npc?.name || 'Warga')}</button>`
                  : `<button type="button" class="btn btn-primary" data-q-accept="${q.id}">📜 Terima Misi</button>`}
          </div>
        </div>
      `;
    }).join('');

    c.querySelectorAll('[data-q-accept]').forEach((b) => {
      b.addEventListener('click', () => {
        const res = engine.acceptSocialQuest(b.getAttribute('data-q-accept'));
        showToast(res.message, res.ok ? 'good' : 'danger');
        renderQuests();
      });
    });
    c.querySelectorAll('[data-q-finish]').forEach((b) => {
      b.addEventListener('click', () => {
        const res = engine.completeSocialQuest(b.getAttribute('data-q-finish'));
        showToast(res.message, res.ok ? 'good' : 'danger');
        updateSocialDot();
        renderQuests();
      });
    });
    c.querySelectorAll('[data-npc-walk]').forEach((b) => {
      b.addEventListener('click', () => {
        const id = b.getAttribute('data-npc-walk');
        modals.close();
        farmScene.guideToNpc(id);
        showToast(`Menemui ${NPC_MAP[id]?.name || 'warga'}...`);
      });
    });
  };

  const tabNpcs = body.querySelector('#soc-tab-npcs');
  const tabQuests = body.querySelector('#soc-tab-quests');
  const setTab = (k) => {
    tabNpcs.classList.toggle('active', k === 'npcs');
    tabQuests.classList.toggle('active', k === 'quests');
    if (k === 'npcs') renderNpcs();
    else renderQuests();
  };
  tabNpcs.addEventListener('click', () => setTab('npcs'));
  tabQuests.addEventListener('click', () => setTab('quests'));
  setTab(initialTab);
}

function openNpcDialogModal(npcId, initialTab = 'talk', lastReply = null) {
  const npc = NPC_MAP[npcId];
  if (!npc) return;
  activeBagTab = null;
  const st0 = engine.getNpcState(npcId);
  const slot = engine.getNpcScheduleSlot(npcId);
  const body = modals._openShell(
    `${npc.icon} ${npc.name}`,
    `${npc.role} • ${st0.tier.icon} ${st0.tier.label} (${st0.affinity}/100)`,
    `
      <div class="affinity-bar"><i id="npc-aff-fill" style="width:${st0.affinity || 0}%;background:${st0.tier.color};"></i></div>
      <div class="sheet-tabs tabs-3">
        <button type="button" class="tab-btn ${initialTab === 'talk' ? 'active' : ''}" id="nd-tab-talk">💬 Ngobrol</button>
        <button type="button" class="tab-btn ${initialTab === 'gift' ? 'active' : ''}" id="nd-tab-gift">🎁 Hadiah</button>
        <button type="button" class="tab-btn ${initialTab === 'quest' ? 'active' : ''}" id="nd-tab-quest">📜 Misi</button>
      </div>
      <div id="nd-content" style="display:flex;flex-direction:column;gap:8px;margin-top:8px;"></div>
    `
  );
  // Putar sapaan suara alami & sinkronkan lip-sync 3D NPC
  {
    const ms = audio.playNpcVoice(npcId, 'greeting');
    farmScene.triggerNpcSpeech(npcId, ms / 1000);
  }

  const refreshHeader = () => {
    const st = engine.getNpcState(npcId);
    const p = modalLayer.querySelector('.modal-header p');
    if (p) p.textContent = `${npc.role} • ${st.tier.icon} ${st.tier.label} (${st.affinity}/100)`;
    const fill = body.querySelector('#npc-aff-fill');
    if (fill) { fill.style.width = `${st.affinity || 0}%`; fill.style.background = st.tier.color; }
  };

  const renderTalk = (replyText = lastReply) => {
    const c = body.querySelector('#nd-content');
    const st = engine.getNpcState(npcId);
    const dNode = npc.dialogs[st.dialogIdx % npc.dialogs.length];
    const isCtx = !!dNode.contextual;
    c.innerHTML = `
      ${replyText ? `<div class="feedback-box ok"><strong>${esc(npc.name)}:</strong> "${esc(replyText)}"</div>` : ''}
      ${isCtx ? `
        <div class="inv-row-top">
          <span class="tier-pill">💬 Obrolan Kontekstual</span>
          <button type="button" class="btn btn-soft" style="min-height:28px;padding:0 9px;font-size:11px;" id="nd-tts-btn" title="Bacakan">🔊 Bacakan</button>
        </div>
        ${dNode.clueText ? `<div class="clue-box" id="nd-clue-box">${dNode.clueText}</div>` : ''}
      ` : ''}
      <div class="npc-dialog-bubble" id="nd-bubble">
        <div style="font-size:11px;color:var(--ink-muted);margin-bottom:4px;">${esc(slot?.label || 'Bersantai')}</div>
        "${esc(dNode.prompt)}"
      </div>
      <div id="nd-vocab-tip" style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;"></div>
      <div class="option-list">
        ${dNode.choices.map((ch, idx) => `<button type="button" class="option-btn" data-reply-idx="${idx}">${esc(ch.text)}</button>`).join('')}
      </div>
    `;
    c.querySelectorAll('mark[data-vocab]').forEach((mk) => {
      mk.addEventListener('click', () => {
        if (dNode.vocab) {
          engine.learnVocab(dNode.vocab.word, dNode.vocab.meaning, dNode.vocab.context || '', 'perawatan', npc.icon);
          engine.save();
          const tip = c.querySelector('#nd-vocab-tip');
          if (tip) tip.innerHTML = `<span class="vocab-chip"><b>${esc(dNode.vocab.word)}</b>: ${esc(dNode.vocab.meaning)}</span>`;
          updateJournalDot();
        }
        audio.play('click');
      });
    });
    c.querySelector('#nd-tts-btn')?.addEventListener('click', () => {
      const clue = c.querySelector('#nd-clue-box')?.textContent || '';
      audio.speakIndonesian(`${clue} ${dNode.prompt}`);
    });
    c.querySelectorAll('[data-reply-idx]').forEach((b) => {
      b.addEventListener('click', () => {
        audio.stopSpeaking();
        const res = engine.talkToNpc(npcId, Number(b.getAttribute('data-reply-idx')));
        if (res.ok) {
          const emo = res.contextual && res.isBest ? 'happy' : 'talk';
          const ms = audio.playNpcVoice(npcId, emo);
          farmScene.triggerNpcSpeech(npcId, ms / 1000);
          const msg = res.contextual && res.isBest
            ? `✨ Jawaban tepat! +${res.affinityDelta} Keakraban & kosakata "${res.vocab?.word || ''}" tersimpan.`
            : `+${res.affinityDelta} Keakraban dengan ${npc.name}!`;
          showToast(msg, 'good');
          updateJournalDot();
          refreshHeader();
          renderTalk(res.reply);
        }
      });
    });
  };

  const renderGift = () => {
    const c = body.querySelector('#nd-content');
    const st = engine.getNpcState(npcId);
    const already = st.giftedDay === engine.state.day;
    const owned = FARM_PRODUCTS.filter((p) => (engine.state.inventory[p.id] || 0) > 0);
    c.innerHTML = `
      <div class="care-tip">
        ${already ? `Kamu sudah memberi hadiah kepada ${esc(npc.name)} hari ini. Kembali besok ya!` : `Pilih hasil ternak/panen/olahan sebagai hadiah (1×/hari). Barang kesukaan memberi bonus keakraban!`}
      </div>
      ${owned.length === 0 ? `<div class="item-label">Belum ada hasil panen atau olahan di 🎒 Tas.</div>` : ''}
      ${owned.map((p) => {
        const isFav = (npc.favorites || []).includes(p.id);
        return `
          <div class="inv-row">
            <div class="inv-row-top">
              <strong>${p.icon} ${esc(p.name)} ${isFav ? '⭐' : ''}</strong>
              <span class="item-stock">x${engine.state.inventory[p.id]}</span>
            </div>
            <button type="button" class="btn ${isFav ? 'btn-amber' : 'btn-primary'}" data-gift-id="${p.id}" ${already ? 'disabled' : ''}>
              ${already ? 'Sudah Diberi Hari Ini' : `🎁 Berikan ${esc(p.name)}`}
            </button>
          </div>
        `;
      }).join('')}
    `;
    c.querySelectorAll('[data-gift-id]').forEach((b) => {
      b.addEventListener('click', () => {
        const res = engine.giftNpc(npcId, b.getAttribute('data-gift-id'));
        if (res.ok) {
          const ms = audio.playNpcVoice(npcId, 'happy');
          farmScene.triggerNpcSpeech(npcId, ms / 1000);
        }
        showToast(res.message, res.ok ? 'good' : 'danger');
        refreshHeader();
        renderGift();
      });
    });
  };

  const renderQuest = () => {
    const c = body.querySelector('#nd-content');
    const q = SOCIAL_QUESTS.find((x) => x.npcId === npcId);
    if (!q) {
      c.innerHTML = `<div class="item-label">Belum ada misi baru dari ${esc(npc.name)}.</div>`;
      return;
    }
    const status = engine.getSocialQuestStatus(q.id);
    const canFinish = engine.canCompleteSocialQuest(q.id);
    c.innerHTML = `
      <div class="quest-card">
        <div class="inv-row-top">
          <strong>📜 ${esc(q.title)}</strong>
          <span class="item-stock">${status === 'done' ? 'Selesai ✓' : canFinish ? 'Siap!' : status === 'accepted' ? 'Aktif' : 'Tersedia'}</span>
        </div>
        <div class="item-label">${esc(q.desc)}<br/>Hadiah: <strong>+${q.rewardCoins} Koin</strong> • +${q.rewardXp} XP • +${q.rewardAffinity} Keakraban</div>
        ${status === 'done'
          ? `<button type="button" class="btn btn-soft" disabled>Misi Telah Selesai</button>`
          : canFinish
            ? `<button type="button" class="btn btn-amber" id="nd-q-finish">✨ Serahkan & Klaim Hadiah</button>`
            : status === 'accepted'
              ? `<button type="button" class="btn btn-soft" disabled>Kumpulkan syaratnya lalu kembali ke sini</button>`
              : `<button type="button" class="btn btn-primary" id="nd-q-accept">📜 Terima Misi</button>`}
      </div>
    `;
    c.querySelector('#nd-q-accept')?.addEventListener('click', () => {
      const res = engine.acceptSocialQuest(q.id);
      showToast(res.message, res.ok ? 'good' : 'danger');
      renderQuest();
    });
    c.querySelector('#nd-q-finish')?.addEventListener('click', () => {
      const res = engine.completeSocialQuest(q.id);
      showToast(res.message, res.ok ? 'good' : 'danger');
      updateSocialDot();
      refreshHeader();
      renderQuest();
    });
  };

  const tabTalk = body.querySelector('#nd-tab-talk');
  const tabGift = body.querySelector('#nd-tab-gift');
  const tabQuest = body.querySelector('#nd-tab-quest');
  const setTab = (k) => {
    tabTalk.classList.toggle('active', k === 'talk');
    tabGift.classList.toggle('active', k === 'gift');
    tabQuest.classList.toggle('active', k === 'quest');
    if (k === 'talk') renderTalk();
    else if (k === 'gift') renderGift();
    else renderQuest();
  };
  tabTalk.addEventListener('click', () => setTab('talk'));
  tabGift.addEventListener('click', () => setTab('gift'));
  tabQuest.addEventListener('click', () => setTab('quest'));
  setTab(initialTab);
}

function openCharacterCustomizer() {
  selectedAnimalId = null;
  lastSheetSig = '';
  sheetLayer.innerHTML = '';
  proximityLayer.innerHTML = '';
  farmScene.selectAnimal(null);
  farmScene.setCharacterFocus(true);
  farmScene.playCharacterAction('greeting', 1.1);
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
            <h2>🎨 Karakter & Ekspresi</h2>
            <p>Ubah rambut, wajah, ekspresi & pakaian secara live</p>
          </div>
          <button type="button" class="sheet-close" id="char-close-btn" aria-label="Tutup">&times;</button>
        </div>
        <div class="sheet-body">
          <div class="char-preview-bar">
            <button type="button" class="btn btn-soft" id="char-rot-l" title="Putar Kiri">↺ Putar</button>
            <button type="button" class="btn btn-soft" id="char-rot-r" title="Putar Kanan">↻ Putar</button>
            <button type="button" class="btn ${isCrouching ? 'btn-amber' : 'btn-soft'}" id="char-try-crouch">🙇 Bungkuk</button>
            <button type="button" class="btn btn-soft" id="char-try-wave">👋 Sapa</button>
          </div>
          <div class="opt-group"><label>Ekspresi Wajah</label>${pills('expression', CHARACTER_OPTIONS.expression)}</div>
          <div class="opt-group"><label>Model Rambut (8 Gaya)</label>${pills('hairStyle', CHARACTER_OPTIONS.hairStyle)}</div>
          <div class="opt-group"><label>Warna Rambut</label>${swatches('hairColor', CHARACTER_OPTIONS.hairColor)}</div>
          <div class="opt-group"><label>Topi & Hiasan</label>${pills('hat', CHARACTER_OPTIONS.hat)}</div>
          <div class="opt-group"><label>Bentuk Wajah</label>${pills('faceShape', CHARACTER_OPTIONS.faceShape)}</div>
          <div class="opt-group"><label>Bentuk Mata</label>${pills('eyeStyle', CHARACTER_OPTIONS.eyeStyle)}</div>
          <div class="opt-group"><label>Pakaian</label>${pills('shirt', CHARACTER_OPTIONS.shirt)}</div>
          <div class="opt-group"><label>Aksesori</label>${pills('accessory', CHARACTER_OPTIONS.accessory)}</div>
          <div class="opt-group"><label>Postur</label>${pills('bodyType', CHARACTER_OPTIONS.bodyType)}</div>
          <div class="opt-group"><label>Warna Kulit</label>${swatches('skin', CHARACTER_OPTIONS.skin)}</div>
          <div class="opt-group"><label>Celana</label>${swatches('pants', CHARACTER_OPTIONS.pants)}</div>
          <div class="opt-group"><label>Sepatu</label>${swatches('shoes', CHARACTER_OPTIONS.shoes)}</div>
          <button type="button" class="btn btn-primary" id="char-done-btn" style="width:100%;margin-top:4px;">Simpan & Kembali</button>
        </div>
      </aside>
    `;

    const closeChar = () => {
      sheetLayer.innerHTML = '';
      farmScene.setCharacterFocus(false);
      engine.setModalOpen(false);
      syncCrouchButton();
      renderProximityBar(true);
    };
    sheetLayer.querySelector('#char-close-btn').addEventListener('click', closeChar);
    sheetLayer.querySelector('#char-done-btn').addEventListener('click', () => {
      audio.play('correct');
      showToast('Penampilan & ekspresi Peternak tersimpan!', 'good');
      closeChar();
    });
    sheetLayer.querySelector('#char-rot-l').addEventListener('click', () => farmScene.rotateCharacterPreview(-0.75));
    sheetLayer.querySelector('#char-rot-r').addEventListener('click', () => farmScene.rotateCharacterPreview(0.75));
    sheetLayer.querySelector('#char-try-crouch').addEventListener('click', () => {
      isCrouching = !isCrouching;
      if (isCrouching) isRunning = false;
      farmScene.setCrouching(isCrouching);
      syncCrouchButton();
      renderCharSheet();
    });
    sheetLayer.querySelector('#char-try-wave').addEventListener('click', () => {
      farmScene.playCharacterAction('greeting', 1.2);
      farmScene.setExpressionOverride('semangat', 1.5);
    });
    sheetLayer.querySelectorAll('[data-cfield]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const f = btn.getAttribute('data-cfield');
        const v = btn.getAttribute('data-cval');
        audio.play('click');
        engine.updateCharacter({ [f]: v });
        farmScene.updateCharacterAppearance(engine.state.character);
        if (f === 'expression') farmScene.setExpressionOverride(v, 3.0);
        else farmScene.playCharacterAction('greeting', 0.6);
        renderCharSheet();
      });
    });
  };

  renderCharSheet();
}

function openSettingsModal() {
  const s = engine.state.settings;
  const aCfg = audio.getSettings();
  const channels = [
    { key: 'master', label: 'Master', icon: '🔊', muteIcon: '🔇' },
    { key: 'music', label: 'Musik', icon: '🎵', muteIcon: '🔇' },
    { key: 'sfx', label: 'Efek Suara', icon: '🔔', muteIcon: '🔕' },
    { key: 'ambient', label: 'Lingkungan', icon: '🍃', muteIcon: '🔇' },
    { key: 'voice', label: 'Narasi ID', icon: '🗣️', muteIcon: '🔕' }
  ];

  const body = modals._openShell(
    'Pengaturan Grafis, Kamera & Audio',
    'Sesuaikan kualitas 3D, jarak kamera, dan volume audio',
    `
      <div class="opt-group">
        <label>Kontrol Kamera</label>
        <div class="opt-row">
          <button type="button" class="choice-pill" id="cam-zoom-out">🔍− Perkecil</button>
          <button type="button" class="choice-pill" id="cam-zoom-in">🔍+ Perbesar</button>
          <button type="button" class="choice-pill" id="cam-reset">🎥 Reset Kamera</button>
        </div>
      </div>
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
        <label>Saluran Audio & Volume</label>
        <div class="vol-list">
          ${channels.map((ch) => {
            const pct = Math.round((aCfg[ch.key] ?? 0.8) * 100);
            const muted = !!aCfg.muted[ch.key];
            return `
              <div class="vol-row" data-vol-row="${ch.key}">
                <button type="button" class="vol-mute ${muted ? 'muted' : ''}" data-mute="${ch.key}" aria-label="Bisu ${ch.label}">${muted ? ch.muteIcon : ch.icon}</button>
                <span class="vol-label">${ch.label}</span>
                <input type="range" class="vol-slider" min="0" max="100" value="${pct}" data-slider="${ch.key}" aria-label="Volume ${ch.label}" />
                <span class="vol-pct" data-pct="${ch.key}">${muted ? 'Bisu' : `${pct}%`}</span>
              </div>
            `;
          }).join('')}
        </div>
      </div>
      <div class="audio-note">
        <strong>Catatan Audio (Fase 2–4):</strong> Suara 8 jenis hewan, hujan, angin, langkah kaki, dan efek tani memakai buffer PCM sintetis lokal (placeholder DSP offline, bukan TTS) agar hemat kuota & tanpa latensi jaringan. Siap diganti rekaman asli.
      </div>
    `
  );

  body.querySelector('#cam-zoom-out')?.addEventListener('click', () => { farmScene.zoomBy(3.6); audio.play('click'); });
  body.querySelector('#cam-zoom-in')?.addEventListener('click', () => { farmScene.zoomBy(-3.6); audio.play('click'); });
  body.querySelector('#cam-reset')?.addEventListener('click', () => { farmScene.resetCamera(); audio.play('click'); });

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

  const persistAudio = () => {
    engine.updateSettings({ audio: audio.getSettings() });
    renderHUD(true);
  };

  body.querySelectorAll('[data-slider]').forEach((sl) => {
    const key = sl.getAttribute('data-slider');
    sl.addEventListener('input', () => {
      const val = Number(sl.value) / 100;
      const cur = audio.getSettings();
      const next = { ...cur, [key]: val };
      if (val > 0 && cur.muted[key]) {
        next.muted = { ...cur.muted, [key]: false };
        const muteBtn = body.querySelector(`[data-mute="${key}"]`);
        const ch = channels.find((c) => c.key === key);
        if (muteBtn && ch) { muteBtn.classList.remove('muted'); muteBtn.textContent = ch.icon; }
      }
      audio.applySettings(next);
      const pctEl = body.querySelector(`[data-pct="${key}"]`);
      if (pctEl) pctEl.textContent = next.muted[key] ? 'Bisu' : `${Math.round(val * 100)}%`;
    });
    sl.addEventListener('change', () => {
      persistAudio();
      if (key === 'sfx' || key === 'master') audio.play('click');
    });
  });

  body.querySelectorAll('[data-mute]').forEach((mb) => {
    const key = mb.getAttribute('data-mute');
    const ch = channels.find((c) => c.key === key);
    mb.addEventListener('click', () => {
      const cur = audio.getSettings();
      const nextMuted = !cur.muted[key];
      const next = { ...cur, muted: { ...cur.muted, [key]: nextMuted } };
      audio.applySettings(next);
      mb.classList.toggle('muted', nextMuted);
      if (ch) mb.textContent = nextMuted ? ch.muteIcon : ch.icon;
      const pctEl = body.querySelector(`[data-pct="${key}"]`);
      if (pctEl) pctEl.textContent = nextMuted ? 'Bisu' : `${Math.round(next[key] * 100)}%`;
      persistAudio();
      if (!nextMuted && (key === 'sfx' || key === 'master')) audio.play('click');
    });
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
    </div>
    <div class="unified-dock" aria-label="Menu utama dan aksi cepat">
      <button type="button" class="dock-icon-btn primary" id="btn-dock-bag" title="Tas, Olahan & Kandang" aria-label="Tas, Olahan dan Kandang">🎒<span class="dock-dot" id="bag-dot"></span></button>
      <button type="button" class="dock-icon-btn primary" id="btn-dock-map" title="Peta 9 Wilayah & Pandu" aria-label="Peta 9 Wilayah dan Pandu">🗺️</button>
      <button type="button" class="dock-icon-btn" id="btn-dock-shop" title="Toko, Benih & Adopsi" aria-label="Toko, Benih dan Adopsi">🏪</button>
      <button type="button" class="dock-icon-btn primary" id="btn-dock-social" title="Warga Desa & Misi Sosial" aria-label="Warga Desa dan Misi Sosial">👥<span class="dock-dot" id="social-dot"></span></button>
      <button type="button" class="dock-icon-btn" id="btn-dock-mg" title="Arena Mini-Game" aria-label="Arena Mini-Game">🎮</button>
      <button type="button" class="dock-icon-btn" id="btn-dock-journal" title="Jurnal Literasi Peternak" aria-label="Jurnal Literasi Peternak">📖<span class="dock-dot" id="journal-dot"></span></button>
      <button type="button" class="dock-icon-btn" id="btn-dock-char" title="Kustomisasi Karakter" aria-label="Kustomisasi Karakter">🎨</button>
      <button type="button" class="dock-icon-btn" id="btn-dock-run" title="Mode Lari" aria-label="Mode Lari">🏃</button>
      <button type="button" class="dock-icon-btn" id="btn-dock-crouch" title="Membungkuk (C)" aria-label="Membungkuk">🙇</button>
      <button type="button" class="dock-icon-btn" id="btn-dock-jump" title="Lompat" aria-label="Lompat">⬆️</button>
      <button type="button" class="dock-icon-btn" id="btn-dock-pause" title="Jeda Waktu" aria-label="Jeda Waktu">⏸️</button>
      <button type="button" class="dock-icon-btn" id="btn-dock-settings" title="Pengaturan & Kamera" aria-label="Pengaturan dan Kamera">⚙️</button>
    </div>
  `;

  controlsLayer.querySelector('#btn-dock-bag').addEventListener('click', () => { audio.play('click'); openBagModal('inv'); });
  controlsLayer.querySelector('#btn-dock-map').addEventListener('click', () => { audio.play('click'); openWorldMapModal('map'); });
  controlsLayer.querySelector('#btn-dock-shop').addEventListener('click', () => { audio.play('click'); modals.openShop(); });
  controlsLayer.querySelector('#btn-dock-social').addEventListener('click', () => { audio.play('click'); openSocialModal('npcs'); });
  controlsLayer.querySelector('#btn-dock-mg').addEventListener('click', () => { audio.play('click'); modals.openMiniGameHub(); });
  controlsLayer.querySelector('#btn-dock-journal').addEventListener('click', () => { audio.play('click'); modals.openLiteracyJournal('progres'); });
  controlsLayer.querySelector('#btn-dock-char').addEventListener('click', () => { audio.play('click'); openCharacterCustomizer(); });

  const runBtn = controlsLayer.querySelector('#btn-dock-run');
  runBtn.addEventListener('click', () => {
    isRunning = !isRunning;
    if (isRunning) isCrouching = false;
    farmScene.setRunning(isRunning);
    syncCrouchButton();
    audio.play('click');
  });
  const crouchBtn = controlsLayer.querySelector('#btn-dock-crouch');
  crouchBtn.addEventListener('click', () => {
    isCrouching = !isCrouching;
    if (isCrouching) isRunning = false;
    farmScene.setCrouching(isCrouching);
    syncCrouchButton();
    audio.play('click');
  });
  controlsLayer.querySelector('#btn-dock-jump').addEventListener('click', () => {
    farmScene.jump();
  });
  controlsLayer.querySelector('#btn-dock-pause').addEventListener('click', () => {
    engine.togglePause();
    syncPauseButton();
    showToast(engine.paused ? 'Waktu dijeda.' : 'Waktu dilanjutkan.');
  });
  controlsLayer.querySelector('#btn-dock-settings').addEventListener('click', () => {
    audio.play('click');
    openSettingsModal();
  });
  updateBagDot();
  updateSocialDot();
  updateJournalDot();
  syncCrouchButton();
  syncPauseButton();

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

const ACT_LABELS = {
  idle: 'Santai',
  walk: 'Berjalan',
  eat: 'Makan',
  drink: 'Minum',
  sleep: 'Tidur',
  alert: 'Waspada',
  play: 'Bermain',
  dead: 'Tiada'
};

function weightLabel(w) {
  if (w < 36) return 'Kurus';
  if (w > 78) return 'Gemuk';
  return 'Ideal';
}

function renderProximityBar(force = false) {
  if (!engine.state.started || !currentNearby || selectedAnimalId || farmScene?.build?.active) {
    lastProxSig = '';
    proximityLayer.innerHTML = '';
    return;
  }

  if (currentNearby.type === 'exit_door') {
    const sig = 'exit_door';
    if (!force && sig === lastProxSig && proximityLayer.querySelector('#prox-card')) return;
    lastProxSig = sig;
    proximityLayer.innerHTML = `
      <div class="proximity-bar" id="prox-card">
        <div class="prox-head">
          <strong>🚪 Pintu Depan Rumah</strong>
          <span>Kembali ke halaman peternakan</span>
        </div>
        <div class="prox-actions">
          <button type="button" class="btn btn-amber" id="prox-exit-home">🚪 Keluar ke Kebun</button>
        </div>
      </div>
    `;
    proximityLayer.querySelector('#prox-exit-home').addEventListener('click', () => farmScene.exitHome());
    return;
  }

  if (currentNearby.type === 'furniture') {
    const furn = currentNearby.data;
    const def = furn?.def || FURNITURE_MAP[furn?.typeId];
    if (!def) return;
    const sig = `furn::${furn.uid}`;
    if (!force && sig === lastProxSig && proximityLayer.querySelector('#prox-card')) return;
    lastProxSig = sig;
    const btnMap = {
      sit: '🛋️ Duduk',
      sleep: '🛏️ Tidur ke Pagi',
      cook: '🍳 Memasak',
      wardrobe: '👗 Ganti Pakaian',
      storage: '📦 Penyimpanan',
      bath: '🛁 Segarkan Diri'
    };
    const lbl = btnMap[def.interact] || '✨ Gunakan';
    proximityLayer.innerHTML = `
      <div class="proximity-bar" id="prox-card">
        <div class="prox-head">
          <strong>${def.icon} ${esc(def.name)}</strong>
          <span>${esc(def.desc || '')}</span>
        </div>
        <div class="prox-actions">
          <button type="button" class="btn btn-primary" id="prox-furn-act">${lbl}</button>
        </div>
      </div>
    `;
    proximityLayer.querySelector('#prox-furn-act').addEventListener('click', () => handleFurnitureInteract(furn));
    return;
  }

  if (currentNearby.type === 'building') {
    const b = currentNearby.data;
    const def = b?.def || BUILDING_MAP[b?.typeId];
    if (!def) return;
    const sig = `bld::${b.uid}::${b.typeId}`;
    if (!force && sig === lastProxSig && proximityLayer.querySelector('#prox-card')) return;
    lastProxSig = sig;
    let acts = '';
    if (b.typeId === 'rumah_utama') {
      acts = `
        <button type="button" class="btn btn-primary" id="prox-bld-enter">🚪 Masuk Rumah</button>
        <button type="button" class="btn btn-soft" id="prox-bld-custom">🎨 Hias</button>
        <button type="button" class="btn btn-amber" id="prox-bld-build">🏗️ Bangun</button>
      `;
    } else if (def.cookable) {
      acts = `<button type="button" class="btn btn-primary" id="prox-bld-cook">🍳 Memasak</button>`;
    } else if (def.storage) {
      acts = `<button type="button" class="btn btn-primary" id="prox-bld-store">📦 Penyimpanan</button>`;
    }
    proximityLayer.innerHTML = `
      <div class="proximity-bar" id="prox-card">
        <div class="prox-head">
          <strong>${def.icon} ${esc(def.name)}</strong>
          <span>${esc(def.desc || '')}</span>
        </div>
        <div class="prox-actions">${acts}</div>
      </div>
    `;
    proximityLayer.querySelector('#prox-bld-enter')?.addEventListener('click', () => farmScene.enterHome(engine.state.home));
    proximityLayer.querySelector('#prox-bld-custom')?.addEventListener('click', () => modals.openHomeCustomizeModal((h) => farmScene.syncHome(h)));
    proximityLayer.querySelector('#prox-bld-build')?.addEventListener('click', () => openBuildMode('outdoor'));
    proximityLayer.querySelector('#prox-bld-cook')?.addEventListener('click', () => modals.openCookingModal());
    proximityLayer.querySelector('#prox-bld-store')?.addEventListener('click', () => modals.openStorageModal());
    return;
  }

  if (currentNearby.type === 'animal') {
    const a = engine.state.animals.find((x) => x.id === currentNearby.id);
    if (!a) { lastProxSig = ''; proximityLayer.innerHTML = ''; return; }
    const sp = SPECIES_INFO[a.species];
    const gi = growthInfo(a);
    const isPoison = a.status === 'poisoned';
    const isDead = a.status === 'dead';
    const needsBrush = !isDead && (a.cleanliness ?? 80) < 75;
    const stText = isDead
      ? 'Telah Tiada'
      : isPoison
        ? 'KERACUNAN!'
        : `${gi.label} • Sehat ${Math.round(a.health)}% • Bersih ${Math.round(a.cleanliness ?? 80)}%`;
    const sig = `animal::${a.id}::${a.name}::${a.stage}::${a.status}::${needsBrush ? 1 : 0}::${a.harvestReady ? 1 : 0}`;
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
          <button type="button" class="btn btn-primary" id="prox-open-care">🌾 Rawat</button>
          ${!isDead ? `<button type="button" class="btn btn-soft" id="prox-pet">💚 Elus</button>` : ''}
          ${needsBrush ? `<button type="button" class="btn btn-soft" id="prox-brush">🪥 Sikat</button>` : ''}
          ${isPoison ? `<button type="button" class="btn btn-danger" id="prox-rescue">🚨 Tolong!</button>` : ''}
          ${(!isDead && a.harvestReady) ? `<button type="button" class="btn btn-amber" id="prox-harvest">★ Panen</button>` : ''}
        </div>
      </div>
    `;
    proximityLayer.querySelector('#prox-open-care').addEventListener('click', () => {
      selectedAnimalId = a.id;
      renamingAnimalId = null;
      careTab = 'feed';
      farmScene.selectAnimal(a.id);
      renderCareSheet(true);
      renderProximityBar(true);
    });
    const pet = proximityLayer.querySelector('#prox-pet');
    if (pet) pet.addEventListener('click', () => { const m = engine.petAndCalmAnimal(a.id); if (m) showToast(m, 'good'); });
    const brush = proximityLayer.querySelector('#prox-brush');
    if (brush) brush.addEventListener('click', () => { const m = engine.groomAnimal(a.id); if (m) showToast(m, 'good'); });
    const rescue = proximityLayer.querySelector('#prox-rescue');
    if (rescue) rescue.addEventListener('click', () => modals.openEmergency(a.id));
    const harv = proximityLayer.querySelector('#prox-harvest');
    if (harv) harv.addEventListener('click', () => { const m = engine.harvestProduce(a.id); if (m) showToast(m, 'good'); });
    return;
  }

  if (currentNearby.type === 'npc') {
    const npc = NPC_MAP[currentNearby.id];
    if (!npc) { lastProxSig = ''; proximityLayer.innerHTML = ''; return; }
    const st = engine.getNpcState(npc.id);
    const sig = `npc::${npc.id}::${st.affinity}`;
    if (!force && sig === lastProxSig && proximityLayer.querySelector('#prox-card')) return;
    lastProxSig = sig;
    proximityLayer.innerHTML = `
      <div class="proximity-bar" id="prox-card">
        <div class="prox-head">
          <strong>${npc.icon} ${esc(npc.name)}</strong>
          <span>${esc(st.tier.icon)} ${esc(st.tier.label)} • ${esc(npc.role)}</span>
        </div>
        <div class="prox-actions">
          <button type="button" class="btn btn-primary" id="prox-npc-talk">💬 Ngobrol</button>
          <button type="button" class="btn btn-amber" id="prox-npc-gift">🎁 Hadiah</button>
        </div>
      </div>
    `;
    proximityLayer.querySelector('#prox-npc-talk').addEventListener('click', () => { audio.play('click'); openNpcDialogModal(npc.id, 'talk'); });
    proximityLayer.querySelector('#prox-npc-gift').addEventListener('click', () => { audio.play('click'); openNpcDialogModal(npc.id, 'gift'); });
    return;
  }

  if (currentNearby.type === 'plot') {
    const p = engine.state.plots.find((x) => x.id === currentNearby.id);
    if (!p) { lastProxSig = ''; proximityLayer.innerHTML = ''; return; }
    const idx = Math.max(0, engine.state.plots.findIndex((x) => x.id === p.id));
    const crop = p.cropId ? CROP_MAP[p.cropId] : null;
    const inv = engine.state.inventory;
    const ownedSeeds = CROPS.filter((cr) => (inv[cr.seedId] || 0) > 0);
    const seedSig = ownedSeeds.map((cr) => `${cr.id}:${inv[cr.seedId]}`).join(',');
    const canFert = !p.fertilized && ((inv.pupuk_organik || 0) > 0 || (inv.kompos_kelinci || 0) > 0);
    const needTend = p.state === 'planted' && (p.hasWeeds || canFert);
    const stText = p.state === 'untilled'
      ? 'Tanah kosong'
      : p.state === 'tilled'
        ? 'Siap ditanam'
        : p.state === 'ready'
          ? `${crop?.icon || '🌾'} Siap Panen!`
          : `${crop?.icon || '🌱'} ${Math.round((p.growth || 0) * 100)}% ${p.watered ? '💧' : '🏜️'}${p.hasWeeds ? ' 🌿Gulma' : ''}`;
    const sig = `plot::${p.id}::${p.state}::${p.cropId || ''}::${p.watered ? 1 : 0}::${p.hasWeeds ? 1 : 0}::${needTend ? 1 : 0}::${seedSig}`;
    if (!force && sig === lastProxSig && proximityLayer.querySelector('#prox-card')) {
      const stEl = proximityLayer.querySelector('[data-prox-status]');
      if (stEl) stEl.textContent = stText;
      return;
    }
    lastProxSig = sig;

    let actionsHtml = '';
    if (p.state === 'untilled') {
      actionsHtml = `<button type="button" class="btn btn-primary" id="prox-till">⛏️ Olah Tanah</button>`;
    } else if (p.state === 'tilled') {
      actionsHtml = ownedSeeds.length > 0
        ? ownedSeeds.map((cr) => `<button type="button" class="btn btn-primary" data-plant-crop="${cr.id}">${cr.icon} ${esc(cr.name)} (${inv[cr.seedId]})</button>`).join('')
        : `<button type="button" class="btn btn-amber" id="prox-buy-seed">🏪 Beli Benih</button>`;
    } else if (p.state === 'planted') {
      actionsHtml = `
        <button type="button" class="btn btn-primary" id="prox-water">💧 Siram</button>
        ${needTend ? `<button type="button" class="btn btn-soft" id="prox-tend">🌿 Rawat/Pupuk</button>` : ''}
      `;
    } else {
      actionsHtml = `<button type="button" class="btn btn-amber" id="prox-harvest-plot">🧺 Panen ${esc(crop?.name || 'Hasil')}</button>`;
    }

    proximityLayer.innerHTML = `
      <div class="proximity-bar" id="prox-card">
        <div class="prox-head">
          <strong>🌱 Petak Lahan #${idx + 1}</strong>
          <span data-prox-status>${esc(stText)}</span>
        </div>
        <div class="prox-actions">${actionsHtml}</div>
      </div>
    `;

    proximityLayer.querySelector('#prox-till')?.addEventListener('click', () => {
      const res = engine.tillPlot(p.id);
      showToast(res.message, res.ok ? 'good' : 'danger');
    });
    proximityLayer.querySelectorAll('[data-plant-crop]').forEach((b) => {
      b.addEventListener('click', () => {
        const res = engine.plantPlot(p.id, b.getAttribute('data-plant-crop'));
        showToast(res.message, res.ok ? 'good' : 'danger');
      });
    });
    proximityLayer.querySelector('#prox-buy-seed')?.addEventListener('click', () => modals.openShop());
    proximityLayer.querySelector('#prox-water')?.addEventListener('click', () => {
      const res = engine.waterPlot(p.id);
      showToast(res.message, res.ok ? 'good' : 'danger');
    });
    proximityLayer.querySelector('#prox-tend')?.addEventListener('click', () => {
      const res = engine.tendPlot(p.id);
      showToast(res.message, res.ok ? 'good' : 'danger');
    });
    proximityLayer.querySelector('#prox-harvest-plot')?.addEventListener('click', () => {
      const res = engine.harvestPlot(p.id);
      showToast(res.message, res.ok ? 'good' : 'danger');
    });
    return;
  }

  if (currentNearby.type === 'story') {
    const ch = currentNearby.data;
    const found = engine.isStoryDiscovered(ch.id);
    const sig = `story::${ch.id}::${found ? 1 : 0}`;
    if (!force && sig === lastProxSig && proximityLayer.querySelector('#prox-card')) return;
    lastProxSig = sig;
    proximityLayer.innerHTML = `
      <div class="proximity-bar" id="prox-card">
        <div class="prox-head">
          <strong>${ch.icon} Bab ${ch.chapter}: ${esc(ch.title)}</strong>
          <span>${esc(ch.regionName)}${found ? ' • Sudah Dibuka' : ' • Cerita Baru!'}</span>
        </div>
        <div class="prox-actions">
          <button type="button" class="btn ${found ? 'btn-primary' : 'btn-amber'}" id="prox-story-read">📖 ${found ? 'Baca Ulang' : 'Baca Cerita'}</button>
        </div>
      </div>
    `;
    proximityLayer.querySelector('#prox-story-read').addEventListener('click', () => {
      audio.play('click');
      modals.openStoryReader(ch.id, false);
    });
    return;
  }

  if (currentNearby.type === 'station') {
    const st = currentNearby.data;
    const sig = `station::${st.id}`;
    if (!force && sig === lastProxSig && proximityLayer.querySelector('#prox-card')) return;
    lastProxSig = sig;
    const extraBtns = st.id === 'papan_literasi'
      ? `<button type="button" class="btn btn-soft" id="prox-st-surat">✉️ Surat</button><button type="button" class="btn btn-amber" id="prox-st-problem">🧩 Kasus</button>`
      : (st.id === 'balai_desa' || st.id === 'pos_drh')
        ? `<button type="button" class="btn btn-soft" id="prox-st-surat">✉️ Surat</button>`
        : '';
    proximityLayer.innerHTML = `
      <div class="proximity-bar" id="prox-card">
        <div class="prox-head">
          <strong>${st.icon} ${esc(st.name)}</strong>
          <span>${esc(st.zone)}</span>
        </div>
        <div class="prox-actions">
          <button type="button" class="btn btn-primary" id="prox-station-act">${st.icon} ${esc(st.actionLabel)}</button>
          ${extraBtns}
        </div>
      </div>
    `;
    proximityLayer.querySelector('#prox-st-surat')?.addEventListener('click', () => {
      audio.play('click');
      modals.openLiteracyJournal('surat');
    });
    proximityLayer.querySelector('#prox-st-problem')?.addEventListener('click', () => {
      audio.play('click');
      modals.openProblemSolving();
    });
    proximityLayer.querySelector('#prox-station-act').addEventListener('click', () => {
      audio.play('click');
      if (st.id === 'papan_literasi') modals.openFeedSort();
      else if (st.id === 'rumah_olah') openBagModal('craft');
      else if (st.id === 'kebun_hijauan') {
        const res = engine.forageFreshFeed();
        showToast(res.message, res.ok ? 'good' : '');
      } else if (st.id === 'balai_desa') modals.openDilemma();
      else if (st.id === 'pos_drh') modals.openListening();
      else if (st.id === 'warung_koperasi') modals.openShop();
      else if (st.id === 'dermaga_pelabuhan') {
        openBagModal('inv');
        showToast('⚓ Bonus +25% harga jual barang olahan aktif di Kota Pelabuhan!', 'good');
      } else if (['dermaga_danau', 'gazebo_bunga', 'hutan_beri', 'pondok_salju'].includes(st.id)) {
        const res = engine.forageRegionResource(st.id);
        showToast(res.message, res.ok ? 'good' : '');
      }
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
  farmScene.setUnlockedRegions(engine.state.world.unlockedRegions);
  farmScene.syncAnimals(engine.state.animals);
  farmScene.syncPlots(engine.state.plots);
  farmScene.syncUpgrades(engine.state.upgrades);
  farmScene.syncStories(engine.state.literacy?.ceritaTerbuka || []);
  farmScene.setCraftingActive((engine.state.craftingQueue || []).some((j) => !j.ready));
  farmScene.syncEnvironment({
    dayProgress: engine.state.dayProgress,
    weather: engine.state.world.weather,
    season: engine.getSeasonInfo().key
  });
  engine.discoverVocabByTrigger('region', currentRegionId);
  audio.setWeatherAudio(engine.state.world.weather);
  updateBagDot();
  updateSocialDot();
  updateJournalDot();
  renderHUD(true);
  renderProximityBar(true);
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
        <div class="title-emblem">🐓 🐄 🐃 🐐 🦆 🐑 🐇 🐎</div>
        <h1>Lestari Ternak 3D</h1>
        <p class="title-sub">
          Jelajahi dunia terbuka 9 wilayah sebagai <strong>Peternak</strong> Nusantara!
          Rawat 8 jenis hewan ternak 3D, bercocok tanam, olah hasil panen, dan jelajahi cuaca dinamis 4 musim.
        </p>
        <div class="title-features">
          <div class="title-feat"><span>🕹️</span><span>Jalan Bebas 3D</span></div>
          <div class="title-feat"><span>🌾</span><span>Tani & Olahan</span></div>
          <div class="title-feat"><span>🗺️</span><span>9 Wilayah</span></div>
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
    showToast('Geser joystick kanan bawah untuk berjalan mendekati ternak!', 'good');
  });
  const resetBtn = titleLayer.querySelector('#btn-reset-game');
  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      audio.unlock();
      engine.resetGame();
      currentRegionId = 'green_valley';
      farmScene.teleportTo(-0.6, -1.2);
      enterGameplay();
      showToast('Peternakan baru siap dijelajahi!', 'good');
    });
  }
}

function hudSignature() {
  const s = engine.state;
  const t = engine.getTimeInfo();
  const w = engine.getWeatherInfo();
  const se = engine.getSeasonInfo();
  const poisoned = s.animals.find((a) => a.status === 'poisoned');
  return [
    s.level, s.coins, s.day,
    t.clockStr, w.key, se.key,
    currentRegionId,
    poisoned ? poisoned.id : ''
  ].join('::');
}

function renderHUD(force = false) {
  const sig = hudSignature();
  if (!force && sig === lastHudSig && hudLayer.innerHTML) return;
  lastHudSig = sig;
  const s = engine.state;
  const t = engine.getTimeInfo();
  const w = engine.getWeatherInfo();
  const se = engine.getSeasonInfo();
  const region = REGION_MAP[currentRegionId] || REGION_MAP.green_valley;
  const poisoned = s.animals.find((a) => a.status === 'poisoned');

  hudLayer.innerHTML = `
    <div class="hud-top">
      <div class="hud-bar" role="status" aria-label="Ringkasan status peternakan">
        <button type="button" class="hud-chip" id="hud-lvl-pill" title="Level & Jurnal Literasi">⭐${s.level}</button>
        <span class="hud-sep">|</span>
        <span class="hud-chip" title="Koin">🪙${s.coins}</span>
        <span class="hud-sep">|</span>
        <span class="hud-chip" title="Hari ${s.day} • ${t.label}">${t.icon}${t.clockStr}</span>
        <span class="hud-chip" title="Cuaca: ${w.label}">${w.icon}</span>
        <span class="hud-chip" title="Musim ${se.label}">${se.icon}</span>
        <span class="hud-sep">|</span>
        <button type="button" class="hud-chip region" id="hud-region-pill" title="Buka Peta Wilayah">📍${esc(region.name)}</button>
        ${poisoned ? `<button type="button" class="hud-alert-icon" id="btn-alert-poison" title="${esc(poisoned.name)} keracunan!">☠</button>` : ''}
      </div>
    </div>
  `;

  hudLayer.querySelector('#hud-lvl-pill').addEventListener('click', () => modals.openPsychJournal());
  hudLayer.querySelector('#hud-region-pill').addEventListener('click', () => openWorldMapModal('map'));

  const alertBtn = hudLayer.querySelector('#btn-alert-poison');
  if (alertBtn && poisoned) {
    alertBtn.addEventListener('click', () => {
      farmScene.guideToAnimal(poisoned.id);
      selectedAnimalId = poisoned.id;
      renamingAnimalId = null;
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
  return [
    animal.id,
    animal.name,
    animal.stage || '',
    renamingAnimalId === animal.id ? 1 : 0,
    animal.careHistory?.length || 0,
    animal.status,
    animal.harvestReady ? 1 : 0,
    careTab,
    invSig
  ].join('::');
}

function patchSheetLive(animal) {
  if (!animal || animal.status === 'dead') return;
  const barColor = (v) => (v > 60 ? '#2b9348' : v > 35 ? '#e09f3e' : '#c62828');
  const weightColor = (w) => (w >= 36 && w <= 78 ? '#2b9348' : '#e09f3e');
  const map = {
    health: animal.health,
    hunger: animal.hunger,
    hydration: animal.hydration,
    cleanliness: animal.cleanliness ?? 80,
    energy: animal.energy ?? 80,
    comfort: animal.comfort ?? 80
  };
  Object.entries(map).forEach(([k, val]) => {
    const valEl = sheetLayer.querySelector(`[data-metric-val="${k}"]`);
    const barEl = sheetLayer.querySelector(`[data-metric-bar="${k}"]`);
    if (valEl) valEl.textContent = `${Math.round(val)}%`;
    if (barEl) {
      barEl.style.width = `${Math.max(0, Math.min(100, val))}%`;
      barEl.style.background = barColor(val);
    }
  });
  const wVal = animal.weight ?? 56;
  const wValEl = sheetLayer.querySelector('[data-metric-val="weight"]');
  const wBarEl = sheetLayer.querySelector('[data-metric-bar="weight"]');
  if (wValEl) wValEl.textContent = `${Math.round(wVal)}% • ${weightLabel(wVal)}`;
  if (wBarEl) {
    wBarEl.style.width = `${Math.max(0, Math.min(100, wVal))}%`;
    wBarEl.style.background = weightColor(wVal);
  }
  const gi = growthInfo(animal);
  const ageEl = sheetLayer.querySelector('[data-age-chip]');
  if (ageEl) ageEl.textContent = `Umur ${gi.days.toFixed(1)} hr`;
  const gValEl = sheetLayer.querySelector('[data-growth-val]');
  const gBarEl = sheetLayer.querySelector('[data-growth-bar]');
  if (gValEl) gValEl.textContent = `${Math.round(gi.t * 100)}%`;
  if (gBarEl) gBarEl.style.width = `${Math.round(gi.t * 100)}%`;
  const actEl = sheetLayer.querySelector('[data-activity-pill]');
  if (actEl) actEl.textContent = ACT_LABELS[animal.activity] || 'Santai';
  const bondEl = sheetLayer.querySelector('[data-bond-val]');
  if (bondEl) bondEl.textContent = `${Math.round(animal.bond ?? 0)}%`;
  const timerEl = sheetLayer.querySelector('[data-poison-timer]');
  if (timerEl) timerEl.textContent = `${Math.ceil(animal.poisonTimer)} dtk`;
  const harvestBtn = sheetLayer.querySelector('#btn-harvest');
  if (harvestBtn && !animal.harvestReady && gi.stage === 'adult') {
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
  const gi = growthInfo(animal);
  const trait = TRAITS[animal.trait] || TRAITS.calm;
  const isDead = animal.status === 'dead';
  const isPoisoned = animal.status === 'poisoned';
  const isRenaming = renamingAnimalId === animal.id;
  const statusLabel = isDead ? 'Telah Tiada' : isPoisoned ? 'KERACUNAN!' : animal.status === 'sick' ? 'Sakit / Lemah' : animal.status === 'hungry' ? 'Lapar / Haus' : animal.status === 'stressed' ? 'Cemas / Stres' : 'Sehat & Bahagia';
  const barColor = (v) => (v > 60 ? '#2b9348' : v > 35 ? '#e09f3e' : '#c62828');
  const wVal = animal.weight ?? 56;
  const wColor = wVal >= 36 && wVal <= 78 ? '#2b9348' : '#e09f3e';
  const availableItems = ITEMS.filter((it) => it.species.includes(animal.species) && (engine.state.inventory[it.id] || 0) > 0);
  const hist = animal.careHistory || [];

  sheetLayer.innerHTML = `
    <aside class="care-sheet" aria-label="Panel Perawatan Ternak">
      <div class="sheet-header">
        <div class="sheet-title">
          <div class="sheet-title-row">
            <h2>${sp.icon} ${esc(animal.name)}</h2>
            <button type="button" class="icon-edit-btn" id="btn-rename-toggle" title="Ubah Nama" aria-label="Ubah nama hewan">✏️</button>
          </div>
          <p>${esc(animal.breed)} • <strong>${statusLabel}</strong></p>
        </div>
        <button type="button" class="sheet-close" id="sheet-close-btn" aria-label="Tutup panel">&times;</button>
      </div>
      <div class="sheet-body">
        ${isRenaming ? `
          <form id="rename-form" class="rename-row">
            <input type="text" id="rename-input" maxlength="18" value="${esc(animal.name)}" aria-label="Nama baru hewan" />
            <button type="submit" class="btn btn-primary" style="min-height:32px;padding:0 10px;font-size:11px;">Simpan</button>
            <button type="button" class="btn btn-soft" id="rename-cancel" style="min-height:32px;padding:0 8px;font-size:11px;">Batal</button>
          </form>
        ` : ''}
        <div class="id-strip">
          <span class="id-chip">ID: ${esc(animal.uid || animal.id)}</span>
          <span class="id-chip stage">🌱 ${esc(gi.label)}</span>
          <span class="id-chip" data-age-chip>Umur ${gi.days.toFixed(1)} hr</span>
          <span class="id-chip">${trait.icon} ${esc(trait.label)}</span>
          ${!isDead ? `<span class="id-chip act" data-activity-pill>${ACT_LABELS[animal.activity] || 'Santai'}</span>` : ''}
        </div>
        ${isDead ? `
          <div class="poison-banner"><strong>${esc(animal.name)} Telah Tiada</strong>${esc(animal.deathReason)}</div>
          <button type="button" class="btn btn-primary" id="btn-open-reflect">Baca Refleksi & Ternak Pengganti</button>
        ` : `
          ${gi.stage !== 'adult' ? `
            <div class="growth-box">
              <div class="growth-head"><span>Pertumbuhan menuju Dewasa (${esc(gi.label)})</span><span data-growth-val>${Math.round(gi.t * 100)}%</span></div>
              <div class="metric-bar"><i data-growth-bar style="width:${Math.round(gi.t * 100)}%;background:#2b9348;"></i></div>
            </div>
          ` : ''}
          ${isPoisoned ? `
            <div class="poison-banner">
              <strong>DARURAT KERACUNAN (<span data-poison-timer>${Math.ceil(animal.poisonTimer)} dtk</span>)</strong>
              ${esc(animal.poisonReason)}
              <button type="button" class="btn btn-danger" id="btn-rescue-drill" style="width:100%;margin-top:8px;">🚨 Selamatkan Lewat Protokol Darurat</button>
            </div>
          ` : ''}
          <div class="metric-grid-compact">
            <div class="metric-box"><div class="metric-head"><span>Kesehatan</span><span data-metric-val="health">${Math.round(animal.health)}%</span></div><div class="metric-bar"><i data-metric-bar="health" style="width:${animal.health}%;background:${barColor(animal.health)};"></i></div></div>
            <div class="metric-box"><div class="metric-head"><span>Kenyang</span><span data-metric-val="hunger">${Math.round(animal.hunger)}%</span></div><div class="metric-bar"><i data-metric-bar="hunger" style="width:${animal.hunger}%;background:${barColor(animal.hunger)};"></i></div></div>
            <div class="metric-box"><div class="metric-head"><span>Hidrasi</span><span data-metric-val="hydration">${Math.round(animal.hydration)}%</span></div><div class="metric-bar"><i data-metric-bar="hydration" style="width:${animal.hydration}%;background:${barColor(animal.hydration)};"></i></div></div>
            <div class="metric-box"><div class="metric-head"><span>Kebersihan</span><span data-metric-val="cleanliness">${Math.round(animal.cleanliness ?? 80)}%</span></div><div class="metric-bar"><i data-metric-bar="cleanliness" style="width:${animal.cleanliness ?? 80}%;background:${barColor(animal.cleanliness ?? 80)};"></i></div></div>
            <div class="metric-box"><div class="metric-head"><span>Energi</span><span data-metric-val="energy">${Math.round(animal.energy ?? 80)}%</span></div><div class="metric-bar"><i data-metric-bar="energy" style="width:${animal.energy ?? 80}%;background:${barColor(animal.energy ?? 80)};"></i></div></div>
            <div class="metric-box"><div class="metric-head"><span>Kenyamanan</span><span data-metric-val="comfort">${Math.round(animal.comfort ?? 80)}%</span></div><div class="metric-bar"><i data-metric-bar="comfort" style="width:${animal.comfort ?? 80}%;background:${barColor(animal.comfort ?? 80)};"></i></div></div>
            <div class="metric-box span-2"><div class="metric-head"><span>Berat Badan</span><span data-metric-val="weight">${Math.round(wVal)}% • ${weightLabel(wVal)}</span></div><div class="metric-bar"><i data-metric-bar="weight" style="width:${wVal}%;background:${wColor};"></i></div></div>
          </div>
          <div class="sheet-tabs tabs-3">
            <button type="button" class="tab-btn ${careTab === 'feed' ? 'active' : ''}" id="tab-feed">🌾 Pakan & Obat</button>
            <button type="button" class="tab-btn ${careTab === 'care' ? 'active' : ''}" id="tab-care">💚 Rawat & Panen</button>
            <button type="button" class="tab-btn ${careTab === 'history' ? 'active' : ''}" id="tab-history">📋 Riwayat</button>
          </div>
          ${careTab === 'feed' ? `
            <div style="font-size:11px;color:var(--ink-muted);">Baca label Bahasa Indonesia dengan teliti! Pakan/obat salah dapat menyebabkan <strong>keracunan</strong>.</div>
            ${availableItems.length === 0 ? `<div class="care-tip">Stok habis. Petik di Perkebunan Hijauan atau beli di Warung Koperasi!</div>` : ''}
            ${availableItems.map((it) => `
              <div class="item-card">
                <div class="item-top">
                  <strong>${it.icon} ${esc(it.name)}</strong>
                  <span class="item-stock">x${engine.state.inventory[it.id]}</span>
                </div>
                <div class="item-label">${esc(it.labelText)}</div>
                <div style="display:flex;gap:6px;">
                  <button type="button" class="btn ${it.curesPoison ? 'btn-danger' : 'btn-primary'}" style="flex:1;min-height:36px;font-size:12px;" data-use-item="${it.id}">
                    ${it.curesPoison ? 'Berikan Penawar' : 'Berikan'}
                  </button>
                  <button type="button" class="btn btn-soft" style="min-height:36px;padding:0 10px;" data-read-item="${it.id}" title="Bacakan label">🔊</button>
                </div>
              </div>
            `).join('')}
          ` : careTab === 'care' ? `
            <div class="care-tip"><strong>Sifat:</strong> ${esc(animal.personality)}<br/>${esc(sp.careTip)}</div>
            <button type="button" class="btn btn-primary" id="btn-pet">💚 Elus & Tenangkan (+Empati)</button>
            <button type="button" class="btn btn-soft" id="btn-groom">🪥 Sikat & Bersihkan Hewan (+Kebersihan)</button>
            <button type="button" class="btn btn-soft" id="btn-clean">🧹 Bersihkan Kandang (+Ketelitian)</button>
            <button type="button" class="btn btn-amber" id="btn-harvest" ${(gi.stage === 'adult' && animal.harvestReady) ? '' : 'disabled'}>
              ${gi.stage !== 'adult'
                ? `Menunggu Dewasa (${esc(gi.label)})`
                : animal.harvestReady
                  ? (sp.produceId ? `★ Panen ${esc(sp.produceName)} (→ 🎒 Tas)` : `★ Panen ${esc(sp.produceName)} (+${sp.produceValue} Koin)`)
                  : `Progres ${esc(sp.produceName)}: ${Math.round(animal.harvestProgress * 100)}%`}
            </button>
            <div style="display:flex;gap:6px;">
              <button type="button" class="btn btn-soft" id="btn-voice-call" style="flex:1;font-size:12px;">🔊 Panggil (${esc(sp.voiceLabel)})</button>
              <button type="button" class="btn btn-soft" id="btn-listen-tip" style="flex:1;font-size:12px;">🗣️ Tips Perawatan</button>
            </div>
          ` : `
            <div class="care-tip">
              <strong>ID Unik:</strong> ${esc(animal.uid || animal.id)} • <strong>Ras:</strong> ${esc(animal.breed)}<br/>
              <strong>Kepribadian:</strong> ${trait.icon} ${esc(trait.label)} — ${esc(trait.desc)}<br/>
              <strong>Keakraban:</strong> <span data-bond-val>${Math.round(animal.bond ?? 0)}%</span> • <strong>Tahap:</strong> ${esc(gi.label)}
            </div>
            <div class="history-list">
              ${hist.length === 0
                ? `<div class="history-item">Belum ada riwayat perawatan tercatat. Mulailah memberi makan, mengelus, atau menyikat ${esc(animal.name)}!</div>`
                : hist.map((h) => `<div class="history-item"><b>Hari ${h.day}:</b> ${esc(h.text)}</div>`).join('')}
            </div>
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
    renamingAnimalId = null;
    lastSheetSig = '';
    farmScene.selectAnimal(null);
    sheetLayer.innerHTML = '';
    renderProximityBar();
  });

  const renameToggle = sheetLayer.querySelector('#btn-rename-toggle');
  if (renameToggle) {
    renameToggle.addEventListener('click', () => {
      renamingAnimalId = renamingAnimalId === animal.id ? null : animal.id;
      renderCareSheet(true);
      const inp = sheetLayer.querySelector('#rename-input');
      if (inp) { inp.focus(); inp.select(); }
    });
  }
  const renameForm = sheetLayer.querySelector('#rename-form');
  if (renameForm) {
    renameForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const val = sheetLayer.querySelector('#rename-input')?.value || '';
      const res = engine.renameAnimal(animal.id, val);
      showToast(res.message, res.ok ? 'good' : 'danger');
      if (res.ok) {
        renamingAnimalId = null;
        farmScene.syncAnimals(engine.state.animals);
        renderCareSheet(true);
        renderProximityBar(true);
      }
    });
  }
  const renameCancel = sheetLayer.querySelector('#rename-cancel');
  if (renameCancel) {
    renameCancel.addEventListener('click', () => {
      renamingAnimalId = null;
      renderCareSheet(true);
    });
  }

  if (isDead) {
    sheetLayer.querySelector('#btn-open-reflect').addEventListener('click', () => modals.openDeathReflection(animal));
    return;
  }

  const drillBtn = sheetLayer.querySelector('#btn-rescue-drill');
  if (drillBtn) drillBtn.addEventListener('click', () => modals.openEmergency(animal.id));
  sheetLayer.querySelector('#tab-feed').addEventListener('click', () => { careTab = 'feed'; renderCareSheet(true); });
  sheetLayer.querySelector('#tab-care').addEventListener('click', () => { careTab = 'care'; renderCareSheet(true); });
  sheetLayer.querySelector('#tab-history').addEventListener('click', () => { careTab = 'history'; renderCareSheet(true); });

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
  const groomBtn = sheetLayer.querySelector('#btn-groom');
  if (groomBtn) groomBtn.addEventListener('click', () => { const m = engine.groomAnimal(animal.id); if (m) showToast(m, 'good'); });
  const cleanBtn = sheetLayer.querySelector('#btn-clean');
  if (cleanBtn) cleanBtn.addEventListener('click', () => { const m = engine.cleanCoop(animal.id); if (m) showToast(m, 'good'); });
  const harvestBtn = sheetLayer.querySelector('#btn-harvest');
  if (harvestBtn) harvestBtn.addEventListener('click', () => { const m = engine.harvestProduce(animal.id); if (m) showToast(m, 'good'); });
  const voiceCallBtn = sheetLayer.querySelector('#btn-voice-call');
  if (voiceCallBtn) voiceCallBtn.addEventListener('click', () => { audio.unlock(); farmScene.animalVoice(animal.id); });
  const tipBtn = sheetLayer.querySelector('#btn-listen-tip');
  if (tipBtn) tipBtn.addEventListener('click', () => audio.speakIndonesian(`Tips merawat ${animal.name}, ${animal.breed}. ${sp.careTip}`));
}

// Boot
farmScene.updateCharacterAppearance(engine.state.character);
farmScene.setUnlockedRegions(engine.state.world.unlockedRegions);
farmScene.syncAnimals(engine.state.animals);
farmScene.syncPlots(engine.state.plots);
farmScene.syncUpgrades(engine.state.upgrades);
farmScene.syncStories(engine.state.literacy?.ceritaTerbuka || []);
farmScene.syncPlacedBuildings(engine.state.farmLayout?.buildings || [], engine.state.home || {});
farmScene.syncHome(engine.state.home || {});
farmScene.setCraftingActive((engine.state.craftingQueue || []).some((j) => !j.ready));
farmScene.setCookingActive((engine.state.cookingQueue || []).some((j) => !j.ready));
farmScene.applyQualitySettings(engine.state.settings);
farmScene.syncEnvironment({
  dayProgress: engine.state.dayProgress,
  weather: engine.state.world.weather,
  season: engine.getSeasonInfo().key
});
if (engine.state.settings.audio) audio.applySettings(engine.state.settings.audio);
audio.setWeatherAudio(engine.state.world.weather);
farmScene.start();
engine.startLoop();
syncNpcSchedulesToScene(true);
renderTitleScreen();
updateBagDot();
updateSocialDot();
updateJournalDot();


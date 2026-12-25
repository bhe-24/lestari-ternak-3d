import './styles.css';
import { FarmScene } from './scene/FarmScene.js';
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
  <div id="sheet-layer"></div>
  <div id="modal-layer"></div>
  <div id="toast-layer" class="toast-container"></div>
`;

const titleLayer = document.getElementById('title-layer');
const hudLayer = document.getElementById('hud-layer');
const sheetLayer = document.getElementById('sheet-layer');
const modalLayer = document.getElementById('modal-layer');
const toastLayer = document.getElementById('toast-layer');

let selectedAnimalId = null;
let careTab = 'feed'; // 'feed' | 'care'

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
    }
  },
  onCareEffect: (id, particleType) => {
    farmScene?.triggerCareAction(id, particleType);
  },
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
    renderCareSheet();
    modals?.openDeathReflection(animal);
  }
});

farmScene = new FarmScene(canvas, badgeLayer, {
  onSelectAnimal: (animalId) => {
    audio.unlock();
    const animal = engine.state.animals.find((a) => a.id === animalId);
    if (!animal || !engine.state.started) return;
    selectedAnimalId = animalId;
    farmScene.selectAnimal(animalId, true);
    audio.playAnimalSound(animal.species);
    renderHUD();
    renderCareSheet();
  }
});

modals = new ModalController(modalLayer, engine, {
  onToast: showToast,
  onSyncScene: () => {
    farmScene.syncAnimals(engine.state.animals);
    renderHUD();
  },
  onClose: () => {
    renderHUD();
    if (selectedAnimalId) renderCareSheet();
  }
});

function renderTitleScreen() {
  if (engine.state.started) {
    titleLayer.innerHTML = '';
    hudLayer.style.display = 'block';
    renderHUD();
    return;
  }
  hudLayer.style.display = 'none';
  titleLayer.innerHTML = `
    <div class="title-overlay">
      <div class="title-card">
        <div class="title-emblem">🐓 🐄 🐃</div>
        <h1>Lestari Ternak 3D</h1>
        <p class="title-sub">
          Jadilah <strong>Peternak</strong> Nusantara yang teliti, empatik, dan literat!
          Rawat Ayam, Sapi, dan Kerbau dalam dunia 3D, baca label pakan dengan cermat agar ternak tidak keracunan,
          dan simak audio drh. Sari untuk naik level.
        </p>
        <div class="title-features">
          <div class="title-feat"><span>🌾</span><span>Dunia 3D Interaktif</span></div>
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
    engine.startGame();
    titleLayer.innerHTML = '';
    hudLayer.style.display = 'block';
    farmScene.syncAnimals(engine.state.animals);
    renderHUD();
    showToast('Selamat datang, Peternak! Ketuk hewan untuk merawatnya.', 'good');
  });
  const resetBtn = titleLayer.querySelector('#btn-reset-game');
  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      audio.unlock();
      engine.resetGame();
      farmScene.syncAnimals(engine.state.animals);
      engine.startGame();
      titleLayer.innerHTML = '';
      hudLayer.style.display = 'block';
      renderHUD();
      showToast('Peternakan baru siap dimulai!', 'good');
    });
  }
}

let lastHudSig = '';
let lastSheetSig = '';

function hudSignature() {
  const s = engine.state;
  const animalsSig = s.animals.map((a) => `${a.id}:${a.status}:${a.harvestReady ? 1 : 0}`).join('|');
  return [
    s.level, s.coins, s.day,
    audio.sfxMuted ? 1 : 0,
    audio.voiceMuted ? 1 : 0,
    engine.paused ? 1 : 0,
    selectedAnimalId || '',
    engine.getActiveMission(),
    animalsSig
  ].join('::');
}

function sheetSignature(animal) {
  if (!animal) return '';
  const invSig = ITEMS.filter((it) => it.species.includes(animal.species))
    .map((it) => `${it.id}:${engine.state.inventory[it.id] || 0}`)
    .join(',');
  return [
    animal.id,
    animal.status,
    animal.harvestReady ? 1 : 0,
    careTab,
    invSig
  ].join('::');
}

function patchHudLive() {
  const s = engine.state;
  const lvl = engine.getLevelInfo();
  const next = engine.getNextLevelInfo();
  const xpPct = next
    ? Math.min(100, Math.round(((s.xp - lvl.xpRequired) / (next.xpRequired - lvl.xpRequired)) * 100))
    : 100;
  const xpFill = hudLayer.querySelector('.xp-track i');
  if (xpFill) xpFill.style.width = `${xpPct}%`;
  hudLayer.classList.toggle('hud-with-sheet', !!selectedAnimalId);
}

function patchSheetLive(animal) {
  if (!animal || animal.status === 'dead') return;
  const barColor = (v) => (v > 60 ? '#2b9348' : v > 35 ? '#e09f3e' : '#c62828');
  const map = {
    health: animal.health,
    hunger: animal.hunger,
    hydration: animal.hydration,
    calmness: animal.calmness
  };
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

function renderHUD(force = false) {
  const sig = hudSignature();
  if (!force && sig === lastHudSig && hudLayer.innerHTML) {
    patchHudLive();
    return;
  }
  lastHudSig = sig;
  hudLayer.classList.toggle('hud-with-sheet', !!selectedAnimalId);

  const s = engine.state;
  const lvl = engine.getLevelInfo();
  const next = engine.getNextLevelInfo();
  const xpPct = next
    ? Math.min(100, Math.round(((s.xp - lvl.xpRequired) / (next.xpRequired - lvl.xpRequired)) * 100))
    : 100;
  const poisoned = s.animals.find((a) => a.status === 'poisoned');
  const mission = engine.getActiveMission();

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
          <span class="stat-chip">☀️ Hari ${s.day}</span>
        </div>
        ${poisoned ? `<button type="button" class="alert-pill" id="btn-alert-poison">☠ ${esc(poisoned.name)} Keracunan!</button>` : ''}
      </div>
      <div class="hud-cluster">
        <button type="button" class="btn-icon" id="btn-sfx" title="Suara Efek">${audio.sfxMuted ? '🔇' : '🔔'}</button>
        <button type="button" class="btn-icon" id="btn-voice" title="Narasi Suara Indonesia">${audio.voiceMuted ? '🔕' : '🗣️'}</button>
        <button type="button" class="btn-icon" id="btn-pause" title="Jeda Waktu">${engine.paused ? '▶' : '⏸'}</button>
        <button type="button" class="btn-icon" id="btn-reset-cam" title="Reset Kamera">🎥</button>
      </div>
    </div>

    <div class="mission-bar ${poisoned ? 'mission-danger' : ''}">${esc(mission)}</div>

    <div class="hud-bottom">
      <div class="animal-dock">
        ${s.animals.map((a) => {
          const ic = SPECIES_INFO[a.species].icon;
          const badge = a.status === 'dead' ? '✝' : a.status === 'poisoned' ? '☠' : a.harvestReady ? '★' : '';
          return `
            <button type="button" class="animal-chip${selectedAnimalId === a.id ? ' active' : ''}${a.status === 'poisoned' ? ' chip-poison' : ''}${a.status === 'dead' ? ' chip-dead' : ''}" data-pick-animal="${a.id}">
              <span>${ic}</span><span>${esc(a.name)}</span>${badge ? `<b>${badge}</b>` : ''}
            </button>
          `;
        }).join('')}
      </div>
      <div class="nav-dock">
        <button type="button" class="nav-btn" id="btn-open-mg">🎮 Mini-Game</button>
        <button type="button" class="nav-btn light" id="btn-open-psych">🧠 Psikologi & Literasi</button>
        <button type="button" class="nav-btn amber" id="btn-open-shop">🏪 Toko & Adopsi</button>
      </div>
    </div>
  `;

  hudLayer.querySelector('#hud-lvl-pill').addEventListener('click', () => modals.openPsychJournal());
  hudLayer.querySelector('#btn-open-mg').addEventListener('click', () => { audio.play('click'); modals.openMiniGameHub(); });
  hudLayer.querySelector('#btn-open-psych').addEventListener('click', () => { audio.play('click'); modals.openPsychJournal(); });
  hudLayer.querySelector('#btn-open-shop').addEventListener('click', () => { audio.play('click'); modals.openShop(); });
  hudLayer.querySelector('#btn-sfx').addEventListener('click', () => { audio.sfxMuted = !audio.sfxMuted; renderHUD(true); });
  hudLayer.querySelector('#btn-voice').addEventListener('click', () => { audio.voiceMuted = !audio.voiceMuted; if (audio.voiceMuted) audio.stopSpeaking(); renderHUD(true); });
  hudLayer.querySelector('#btn-pause').addEventListener('click', () => { engine.togglePause(); showToast(engine.paused ? 'Waktu dijeda.' : 'Waktu dilanjutkan.'); });
  hudLayer.querySelector('#btn-reset-cam').addEventListener('click', () => {
    selectedAnimalId = null;
    lastSheetSig = '';
    farmScene.selectAnimal(null, false);
    farmScene.resetCamera();
    sheetLayer.innerHTML = '';
    renderHUD(true);
  });

  const alertBtn = hudLayer.querySelector('#btn-alert-poison');
  if (alertBtn && poisoned) {
    alertBtn.addEventListener('click', () => {
      selectedAnimalId = poisoned.id;
      careTab = 'feed';
      farmScene.selectAnimal(poisoned.id, true);
      renderHUD(true);
      renderCareSheet(true);
    });
  }

  hudLayer.querySelectorAll('[data-pick-animal]').forEach((chip) => {
    chip.addEventListener('click', () => {
      audio.unlock();
      const id = chip.getAttribute('data-pick-animal');
      const a = engine.state.animals.find((x) => x.id === id);
      selectedAnimalId = id;
      farmScene.selectAnimal(id, true);
      if (a) audio.playAnimalSound(a.species);
      renderHUD(true);
      renderCareSheet(true);
    });
  });
}

function renderCareSheet(force = false) {
  const animal = engine.state.animals.find((a) => a.id === selectedAnimalId);
  if (!animal) {
    lastSheetSig = '';
    sheetLayer.innerHTML = '';
    hudLayer.classList.remove('hud-with-sheet');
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
  hudLayer.classList.add('hud-with-sheet');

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
          <div class="poison-banner">
            <strong>${esc(animal.name)} Telah Tiada</strong>
            ${esc(animal.deathReason)}
          </div>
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
            <div style="font-size:12px;color:var(--ink-muted);">Baca setiap label Bahasa Indonesia dengan teliti! Pakan/obat yang salah dapat menyebabkan <strong>keracunan</strong>.</div>
            ${availableItems.length === 0 ? `<div class="care-tip">Stok habis. Beli pakan bersih di Toko & Adopsi atau menangkan dari Mini-Game!</div>` : ''}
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
    farmScene.selectAnimal(null, false);
    sheetLayer.innerHTML = '';
    renderHUD(true);
  });

  if (isDead) {
    sheetLayer.querySelector('#btn-open-reflect').addEventListener('click', () => modals.openDeathReflection(animal));
    return;
  }

  const drillBtn = sheetLayer.querySelector('#btn-rescue-drill');
  if (drillBtn) {
    drillBtn.addEventListener('click', () => modals.openEmergency(animal.id));
  }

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
farmScene.syncAnimals(engine.state.animals);
farmScene.start();
engine.startLoop();
renderTitleScreen();

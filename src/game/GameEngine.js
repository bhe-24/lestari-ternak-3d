import {
  LEVELS,
  INITIAL_ANIMALS,
  ADOPTABLE_ANIMALS,
  ITEM_MAP,
  SPECIES_INFO,
  TRAIT_KEYS,
  growthInfo,
  CROPS,
  CROP_MAP,
  PRODUCT_MAP,
  RECIPES,
  BUILDING_UPGRADES,
  SEASONS,
  WEATHER_MAP,
  REGIONS,
  REGION_MAP,
  NPCS,
  NPC_MAP,
  SOCIAL_QUESTS,
  getRelationshipTier,
  VOCAB_CATALOG,
  VOCAB_MAP,
  LITERACY_LETTERS,
  LETTER_MAP,
  STORY_MAP,
  PROBLEM_SCENARIOS,
  PROBLEM_MAP,
  COOKING_RECIPES,
  COOKING_MAP,
  MARKET_GROCERIES
} from '../data/content.js';
import { DEFAULT_CHARACTER } from '../scene/CharacterModel.js';
import { DEFAULT_HOME_FURNITURE } from '../scene/HomeInterior.js';
import { DESIGN_THEMES, BUILDING_MAP, FURNITURE_MAP } from '../scene/BuildingModels.js';
import { audio, DEFAULT_AUDIO_SETTINGS } from './AudioManager.js';

const STORAGE_KEY = 'lestari_ternak_3d_v1';
const DAY_SECONDS = 120; // ~2 menit per siklus 24 jam santai (0.0 = 06:00 pagi)
const DEFAULT_UNLOCKED_REGIONS = ['green_valley', 'little_village', 'sunny_market', 'windy_hill'];

function mergeAudioSettings(base, partial) {
  return {
    ...DEFAULT_AUDIO_SETTINGS,
    ...(base || {}),
    ...(partial || {}),
    muted: {
      ...DEFAULT_AUDIO_SETTINGS.muted,
      ...(base?.muted || {}),
      ...(partial?.muted || {})
    }
  };
}

function clamp(v, min = 0, max = 100) {
  return Math.max(min, Math.min(max, v));
}

function hashStr(s) {
  let h = 7;
  for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) | 0;
  return Math.abs(h);
}

function makeStarterPlots() {
  return [
    { id: 'plot-0', state: 'planted', cropId: 'gandum', growth: 0.65, moisture: 75, watered: true, fertilized: false, hasWeeds: false },
    { id: 'plot-1', state: 'tilled', cropId: null, growth: 0, moisture: 0, watered: false, fertilized: false, hasWeeds: false },
    { id: 'plot-2', state: 'tilled', cropId: null, growth: 0, moisture: 0, watered: false, fertilized: false, hasWeeds: false },
    { id: 'plot-3', state: 'untilled', cropId: null, growth: 0, moisture: 0, watered: false, fertilized: false, hasWeeds: false },
    { id: 'plot-4', state: 'untilled', cropId: null, growth: 0, moisture: 0, watered: false, fertilized: false, hasWeeds: false },
    { id: 'plot-5', state: 'untilled', cropId: null, growth: 0, moisture: 0, watered: false, fertilized: false, hasWeeds: false }
  ];
}

function defaultUpgrades() {
  return {
    kandang_unggas: 1,
    kandang_besar: 1,
    kandang_kecil: 1,
    dapur_olahan: 1
  };
}

function defaultWorld() {
  return {
    weather: 'cerah',
    weatherTimer: 55,
    seasonIndex: 0,
    unlockedRegions: [...DEFAULT_UNLOCKED_REGIONS],
    currentRegion: 'green_valley',
    stationCooldowns: {}
  };
}

function defaultSocial() {
  const npcs = {};
  NPCS.forEach((n) => {
    npcs[n.id] = { affinity: 0, talkedDay: 0, giftedDay: 0, dialogIdx: 0 };
  });
  const quests = SOCIAL_QUESTS.map((q) => ({ id: q.id, status: 'available' })); // available | accepted | done
  return { npcs, quests, climbedHill: false, talkedRakaHill: false };
}

function pickWeightedWeather(season, regionId) {
  if (regionId === 'snow_valley') {
    return Math.random() < 0.65 ? 'bersalju' : 'berkabut';
  }
  const weights = season?.weights || { cerah: 1 };
  const entries = Object.entries(weights);
  const total = entries.reduce((acc, [, w]) => acc + w, 0);
  let r = Math.random() * total;
  for (const [k, w] of entries) {
    r -= w;
    if (r <= 0) return k;
  }
  return entries[0][0];
}

// Mengisi kolom Fase 2 pada data hewan (aman untuk save lama). Save lama dianggap hewan dewasa.
export function withAnimalDefaults(a) {
  const d = {
    uid: `LT-${hashStr(a.id).toString(36).toUpperCase().slice(0, 5)}`,
    ageDays: 14,
    cleanliness: 82,
    energy: 85,
    comfort: 80,
    weight: 56,
    bond: 35,
    trait: TRAIT_KEYS[hashStr(a.id) % TRAIT_KEYS.length],
    careHistory: [],
    activity: 'idle'
  };
  Object.keys(d).forEach((k) => {
    if (a[k] === undefined || a[k] === null) a[k] = d[k];
  });
  a.stage = growthInfo(a).stage;
  a.activity = 'idle';
  return a;
}

function defaultLiteracy() {
  return {
    membacaSkor: 0,
    menyimakSkor: 0,
    kosakataDikuasai: [],
    ceritaSelesai: 0,
    suratStatus: {},
    ceritaTerbuka: [],
    masalahSelesai: [],
    dialogKontekstual: 0,
    unreadFlag: false
  };
}

function defaultFarmLayout() {
  return {
    buildings: [
      { uid: 'bld_home_starter', typeId: 'rumah_utama', x: -10.5, z: -13.2, rot: 0 }
    ],
    undoStack: [],
    redoStack: []
  };
}

function defaultHomeState() {
  return {
    theme: 'country_house',
    wallColor: '#f3ead8',
    floorStyle: 'wood_warm',
    roofColor: '#b5543c',
    doorColor: '#6f451f',
    windowStyle: 'warm',
    rugColor: '#c97a16',
    lampWarmth: 'warm',
    furniture: DEFAULT_HOME_FURNITURE.map((f) => ({ ...f })),
    undoStack: [],
    redoStack: []
  };
}

function cloneList(arr) {
  return (Array.isArray(arr) ? arr : []).map((x) => ({ ...x }));
}

function makeInitialState() {
  return {
    schemaVersion: 6,
    started: false,
    level: 1,
    xp: 0,
    coins: 120,
    day: 1,
    dayProgress: 0.1, // Mulai sekitar pukul 08:24 pagi yang cerah
    playerEnergy: 100,
    character: { ...DEFAULT_CHARACTER },
    settings: {
      quality: 'medium', // low | medium | high
      targetFps: 60,     // 30 | 60
      audio: mergeAudioSettings(DEFAULT_AUDIO_SETTINGS)
    },
    animals: INITIAL_ANIMALS.map((a) => withAnimalDefaults({
      ...a,
      health: 92,
      hunger: 82,
      hydration: 84,
      calmness: 88,
      status: 'healthy', // healthy | hungry | stressed | sick | poisoned | dead
      poisonTimer: 0,
      poisonReason: '',
      deathReason: '',
      harvestProgress: 0.45,
      harvestReady: false
    })),
    plots: makeStarterPlots(),
    craftingQueue: [],
    cookingQueue: [],
    homeStorage: {},
    farmLayout: defaultFarmLayout(),
    home: defaultHomeState(),
    upgrades: defaultUpgrades(),
    world: defaultWorld(),
    social: defaultSocial(),
    inventory: {
      dedak_segar: 3,
      jagung_pipil: 2,
      rumput_gajah: 3,
      jerami_fermentasi: 1,
      wortel_segar: 3,
      kangkung_air: 3,
      air_sumur: 4,
      vitamin_ternak: 1,
      penawar_racun: 2,
      // Starter Phase 3 seeds & sample produce for immediate crafting/planting
      benih_gandum: 2,
      benih_buah: 2,
      benih_wortel: 2,
      benih_jagung: 1,
      benih_rumput: 1,
      susu_murni: 2,
      telur_segar: 2,
      gandum: 2,
      // Hazardous items included sparingly so players learn to READ labels carefully!
      jagung_berjamur: 1,
      rumput_pestisida: 1,
      daun_singkong_mentah: 1,
      air_limbah: 1,
      salep_luar: 1
    },
    psychology: {
      empati: 42,
      ketelitian: 40,
      keputusan: 38,
      regulasiEmosi: 42
    },
    literacy: defaultLiteracy(),
    journal: [
      {
        day: 1,
        type: 'info',
        text: 'Selamat datang, Peternak! Rawat ternak, bangun & hias rumahmu, masak resep hangat, jelajahi sungai panjang, dan kumpulkan kosakata serta cerita desa Nusantara.'
      }
    ],
    missions: {
      caredFirst: false,
      playedMiniGame: false,
      checkedJournal: false
    },
    stats: {
      curedCount: 0,
      deathsCount: 0,
      harvestCount: 0
    }
  };
}

export class GameEngine {
  constructor(callbacks = {}) {
    this.callbacks = callbacks;
    this.state = this._load() || makeInitialState();
    this.paused = false;
    this.modalOpen = false;
    this._tickInterval = null;
    this._saveTimer = 0;
  }

  _load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.animals) || parsed.animals.length === 0) return null;
      parsed.character = { ...DEFAULT_CHARACTER, ...(parsed.character || {}) };
      parsed.settings = {
        quality: 'medium',
        targetFps: 60,
        ...(parsed.settings || {}),
        audio: mergeAudioSettings(DEFAULT_AUDIO_SETTINGS, parsed.settings?.audio)
      };
      parsed.animals.forEach(withAnimalDefaults);
      parsed.inventory = parsed.inventory || {};

      if (!parsed.schemaVersion || parsed.schemaVersion < 2) {
        INITIAL_ANIMALS.forEach((starter) => {
          const hasSpecies = parsed.animals.some((a) => a.species === starter.species);
          if (!hasSpecies) {
            parsed.animals.push(withAnimalDefaults({
              ...starter,
              health: 92,
              hunger: 82,
              hydration: 84,
              calmness: 88,
              status: 'healthy',
              poisonTimer: 0,
              poisonReason: '',
              deathReason: '',
              harvestProgress: 0.25,
              harvestReady: false
            }));
          }
        });
        parsed.inventory.wortel_segar = Math.max(parsed.inventory.wortel_segar || 0, 2);
        parsed.inventory.kangkung_air = Math.max(parsed.inventory.kangkung_air || 0, 2);
      }

      if (!parsed.schemaVersion || parsed.schemaVersion < 3) {
        if (!Array.isArray(parsed.plots) || parsed.plots.length < 6) {
          parsed.plots = makeStarterPlots();
        }
        if (!Array.isArray(parsed.craftingQueue)) {
          parsed.craftingQueue = [];
        }
        parsed.upgrades = { ...defaultUpgrades(), ...(parsed.upgrades || {}) };
        parsed.world = {
          ...defaultWorld(),
          ...(parsed.world || {}),
          unlockedRegions: Array.isArray(parsed.world?.unlockedRegions)
            ? [...new Set([...DEFAULT_UNLOCKED_REGIONS, ...parsed.world.unlockedRegions])]
            : [...DEFAULT_UNLOCKED_REGIONS],
          stationCooldowns: parsed.world?.stationCooldowns || {}
        };
        const starterGrants = {
          benih_gandum: 2,
          benih_buah: 2,
          benih_wortel: 2,
          benih_jagung: 1,
          susu_murni: 1,
          telur_segar: 2
        };
        Object.entries(starterGrants).forEach(([k, v]) => {
          parsed.inventory[k] = Math.max(parsed.inventory[k] || 0, v);
        });
        parsed.schemaVersion = 3;
      }

      if (!parsed.schemaVersion || parsed.schemaVersion < 4) {
        parsed.character = { ...DEFAULT_CHARACTER, ...(parsed.character || {}) };
        parsed.social = defaultSocial();
        parsed.schemaVersion = 4;
      }

      if (!parsed.schemaVersion || parsed.schemaVersion < 5) {
        parsed.schemaVersion = 5;
      }

      if (!parsed.schemaVersion || parsed.schemaVersion < 6) {
        if (parsed.playerEnergy === undefined || parsed.playerEnergy === null) parsed.playerEnergy = 100;
        if (!parsed.homeStorage || typeof parsed.homeStorage !== 'object') parsed.homeStorage = {};
        if (!Array.isArray(parsed.cookingQueue)) parsed.cookingQueue = [];
        if (!parsed.farmLayout || !Array.isArray(parsed.farmLayout.buildings) || parsed.farmLayout.buildings.length === 0) {
          parsed.farmLayout = defaultFarmLayout();
        }
        if (!parsed.home || !Array.isArray(parsed.home.furniture) || parsed.home.furniture.length === 0) {
          parsed.home = defaultHomeState();
        }
        parsed.schemaVersion = 6;
      }

      // Defensive hydration
      parsed.playerEnergy = clamp(parsed.playerEnergy ?? 100, 0, 100);
      parsed.homeStorage = parsed.homeStorage && typeof parsed.homeStorage === 'object' ? { ...parsed.homeStorage } : {};
      parsed.cookingQueue = Array.isArray(parsed.cookingQueue) ? parsed.cookingQueue : [];
      const baseLayout = defaultFarmLayout();
      parsed.farmLayout = {
        buildings: Array.isArray(parsed.farmLayout?.buildings) && parsed.farmLayout.buildings.length > 0
          ? parsed.farmLayout.buildings.filter((b) => b && b.typeId && BUILDING_MAP[b.typeId]).map((b) => ({
              uid: String(b.uid || `bld_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`),
              typeId: b.typeId,
              x: Number(b.x) || 0,
              z: Number(b.z) || 0,
              rot: Number(b.rot) || 0
            }))
          : baseLayout.buildings,
        undoStack: Array.isArray(parsed.farmLayout?.undoStack) ? parsed.farmLayout.undoStack.slice(-20) : [],
        redoStack: Array.isArray(parsed.farmLayout?.redoStack) ? parsed.farmLayout.redoStack.slice(-20) : []
      };
      if (!parsed.farmLayout.buildings.some((b) => b.typeId === 'rumah_utama')) {
        parsed.farmLayout.buildings.unshift({ ...baseLayout.buildings[0] });
      }
      const baseHome = defaultHomeState();
      parsed.home = {
        ...baseHome,
        ...(parsed.home || {}),
        furniture: Array.isArray(parsed.home?.furniture) && parsed.home.furniture.length > 0
          ? parsed.home.furniture.filter((f) => f && f.typeId && FURNITURE_MAP[f.typeId]).map((f) => ({
              uid: String(f.uid || `furn_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`),
              typeId: f.typeId,
              x: Number(f.x) || 0,
              z: Number(f.z) || 0,
              rot: Number(f.rot) || 0
            }))
          : baseHome.furniture,
        undoStack: Array.isArray(parsed.home?.undoStack) ? parsed.home.undoStack.slice(-20) : [],
        redoStack: Array.isArray(parsed.home?.redoStack) ? parsed.home.redoStack.slice(-20) : []
      };
      parsed.plots = Array.isArray(parsed.plots) && parsed.plots.length === 6 ? parsed.plots : makeStarterPlots();
      parsed.craftingQueue = Array.isArray(parsed.craftingQueue) ? parsed.craftingQueue : [];
      parsed.upgrades = { ...defaultUpgrades(), ...(parsed.upgrades || {}) };
      parsed.world = {
        ...defaultWorld(),
        ...(parsed.world || {}),
        unlockedRegions: Array.isArray(parsed.world?.unlockedRegions) ? parsed.world.unlockedRegions : [...DEFAULT_UNLOCKED_REGIONS],
        stationCooldowns: parsed.world?.stationCooldowns || {}
      };
      const baseSoc = defaultSocial();
      parsed.social = {
        ...baseSoc,
        ...(parsed.social || {}),
        npcs: { ...baseSoc.npcs, ...(parsed.social?.npcs || {}) },
        quests: SOCIAL_QUESTS.map((q) => {
          const found = (parsed.social?.quests || []).find((x) => x.id === q.id);
          return found ? { ...found } : { id: q.id, status: 'available' };
        })
      };
      const baseLit = defaultLiteracy();
      const rawLit = parsed.literacy || {};
      const normVocab = Array.isArray(rawLit.kosakataDikuasai)
        ? rawLit.kosakataDikuasai
            .filter((v) => v && v.word)
            .map((v) => ({
              word: String(v.word),
              meaning: String(v.meaning || ''),
              context: String(v.context || ''),
              category: String(v.category || 'perawatan'),
              icon: String(v.icon || '📖')
            }))
        : [];
      parsed.literacy = {
        ...baseLit,
        ...rawLit,
        kosakataDikuasai: normVocab,
        suratStatus: rawLit.suratStatus && typeof rawLit.suratStatus === 'object' ? { ...rawLit.suratStatus } : {},
        ceritaTerbuka: Array.isArray(rawLit.ceritaTerbuka) ? [...new Set(rawLit.ceritaTerbuka)] : [],
        masalahSelesai: Array.isArray(rawLit.masalahSelesai) ? [...new Set(rawLit.masalahSelesai)] : [],
        dialogKontekstual: Number(rawLit.dialogKontekstual || 0),
        unreadFlag: !!rawLit.unreadFlag
      };
      parsed.missions = { caredFirst: false, playedMiniGame: false, checkedJournal: false, ...(parsed.missions || {}) };
      parsed.journal = Array.isArray(parsed.journal) ? parsed.journal : [];
      return parsed;
    } catch {
      return null;
    }
  }

  save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
    } catch {}
  }

  resetGame() {
    this.state = makeInitialState();
    this.save();
    this._emit();
  }

  hasSavedProgress() {
    return this.state.started || this.state.xp > 0;
  }

  startGame() {
    this.state.started = true;
    this.save();
    this._emit();
  }

  startLoop() {
    if (this._tickInterval) return;
    this._tickInterval = setInterval(() => this._tick(1.0), 1000);
  }

  stopLoop() {
    if (this._tickInterval) {
      clearInterval(this._tickInterval);
      this._tickInterval = null;
    }
  }

  setModalOpen(isOpen) {
    this.modalOpen = isOpen;
  }

  togglePause() {
    this.paused = !this.paused;
    this._emit();
  }

  _emit() {
    if (this.callbacks.onChange) this.callbacks.onChange(this.state);
  }

  getLevelInfo(levelNum = this.state.level) {
    return LEVELS.find((l) => l.level === levelNum) || LEVELS[0];
  }

  getNextLevelInfo() {
    return LEVELS.find((l) => l.level === this.state.level + 1) || null;
  }

  logJournal(text, type = 'info') {
    if (!Array.isArray(this.state.journal)) this.state.journal = [];
    this.state.journal.unshift({ day: this.state.day, type, text });
    if (this.state.journal.length > 36) this.state.journal.length = 36;
  }

  addPsych(delta = {}) {
    Object.entries(delta).forEach(([k, v]) => {
      if (k in this.state.psychology) {
        this.state.psychology[k] = clamp(this.state.psychology[k] + v, 0, 100);
      }
    });
  }

  learnVocab(word, meaning, context = '', category = 'perawatan', icon = '📖', id = null) {
    if (!word) return { isNew: false, entry: null };
    const lit = this._ensureLiteracy();
    const existing = lit.kosakataDikuasai.find((e) => e.word.toLowerCase() === String(word).toLowerCase());
    if (existing) {
      if (meaning && !existing.meaning) existing.meaning = meaning;
      if (context && !existing.context) existing.context = context;
      if (category && (!existing.category || existing.category === 'perawatan')) existing.category = category;
      if (icon && (!existing.icon || existing.icon === '📖')) existing.icon = icon;
      if (id && !existing.id) existing.id = id;
      return { isNew: false, entry: existing };
    }
    const entry = {
      id: id || `custom_${String(word).toLowerCase().replace(/[^a-z0-9]+/g, '_')}`,
      word: String(word),
      meaning: String(meaning || ''),
      context: String(context || ''),
      category: String(category || 'perawatan'),
      icon: String(icon || '📖')
    };
    lit.kosakataDikuasai.push(entry);
    return { isNew: true, entry };
  }

  addXP(amount) {
    this.state.xp += amount;
    let leveledUpTo = null;
    while (true) {
      const next = this.getNextLevelInfo();
      if (next && this.state.xp >= next.xpRequired) {
        this.state.level = next.level;
        this.state.coins += 40;
        leveledUpTo = next;
        this.logJournal(`Naik level menjadi ${next.title} (${next.literacyStage || next.psychStage})! Bonus +40 koin.`, 'levelup');
      } else {
        break;
      }
    }
    if (leveledUpTo && this.callbacks.onLevelUp) {
      audio.play('levelup');
      this.callbacks.onLevelUp(leveledUpTo);
    }
  }

  _getBuildingLevelForSpecies(species) {
    const b = BUILDING_UPGRADES.find((u) => u.species.includes(species));
    if (!b) return 1;
    return this.state.upgrades?.[b.id] || 1;
  }

  _tick(dt) {
    if (!this.state.started || this.paused) return;

    // --- Fase 3: Antrean Pengolahan (tetap berjalan saat modal Tas dibuka agar progres live) ---
    const dapurLvl = this.state.upgrades?.dapur_olahan || 1;
    const craftSpeed = 1 + (dapurLvl - 1) * 0.3;
    let craftProgressed = false;
    (this.state.craftingQueue || []).forEach((job) => {
      if (job.ready) return;
      job.progress = Math.min(job.duration, job.progress + dt * craftSpeed);
      craftProgressed = true;
      if (job.progress >= job.duration) {
        job.ready = true;
        audio.play('craft');
        this.logJournal(`${job.name} selesai diolah di Rumah Olah! Ambil di Tas.`, 'good');
        if (this.callbacks.onCraftReady) this.callbacks.onCraftReady(job);
      }
    });

    // --- Fase 7: Antrean Memasak (tetap berjalan saat modal Dapur/Tas dibuka) ---
    (this.state.cookingQueue || []).forEach((job) => {
      if (job.ready) return;
      job.progress = Math.min(job.duration, job.progress + dt);
      craftProgressed = true;
      if (job.progress >= job.duration) {
        job.ready = true;
        audio.play('cook_done');
        this.logJournal(`${job.name} matang dan siap disajikan di dapur!`, 'good');
        if (this.callbacks.onCookReady) this.callbacks.onCookReady(job);
      }
    });

    if (this.modalOpen) {
      if (craftProgressed) this._emit();
      return;
    }

    // Energi Peternak berkurang sangat perlahan agar santai & tidak memaksa tidur
    this.state.playerEnergy = clamp((this.state.playerEnergy ?? 100) - 0.045 * dt, 10, 100);

    // --- Waktu, Musim, & Cuaca ---
    const wState = this.state.world;
    this.state.dayProgress += dt / DAY_SECONDS;
    if (this.state.dayProgress >= 1) {
      this.state.dayProgress = 0;
      this.state.day += 1;
      const newSeasonIdx = Math.floor((this.state.day - 1) / 5) % SEASONS.length;
      if (newSeasonIdx !== wState.seasonIndex) {
        wState.seasonIndex = newSeasonIdx;
        const s = SEASONS[newSeasonIdx];
        this.logJournal(`Musim berganti menjadi Musim ${s.label} ${s.icon}!`, 'info');
      } else {
        this.logJournal(`Hari ke-${this.state.day} dimulai di peternakan Nusantara.`, 'info');
      }
    }

    const season = SEASONS[wState.seasonIndex || 0] || SEASONS[0];
    wState.weatherTimer = (wState.weatherTimer ?? 55) - dt;
    if (wState.weatherTimer <= 0) {
      const nextW = pickWeightedWeather(season, wState.currentRegion);
      wState.weatherTimer = 48 + Math.random() * 32;
      if (nextW !== wState.weather) {
        wState.weather = nextW;
        const wi = WEATHER_MAP[nextW] || WEATHER_MAP.cerah;
        this.logJournal(`Cuaca berubah menjadi ${wi.label} ${wi.icon}.`, 'info');
        if (this.callbacks.onWeatherChange) this.callbacks.onWeatherChange(nextW);
      }
    }

    const isRain = wState.weather === 'hujan' || wState.weather === 'hujan_deras';
    const timeInfo = this.getTimeInfo();
    const isNight = timeInfo.phase === 'malam';

    let changed = true;
    this.state.animals.forEach((a) => {
      if (a.status === 'dead') return;

      const bLvl = this._getBuildingLevelForSpecies(a.species);
      const cleanKeep = 1 - (bLvl - 1) * 0.2;
      const prodMult = 1 + (bLvl - 1) * 0.25;

      // Gentle decay so Peternak can explore, read & listen calmly
      a.hunger = clamp(a.hunger - 0.14 * dt);
      a.hydration = clamp(a.hydration - 0.16 * dt);
      a.calmness = clamp(a.calmness - 0.1 * dt);

      // --- Fase 2: pertumbuhan, energi, kebersihan, berat, kenyamanan ---
      const growMult = a.hunger > 35 && a.hydration > 35 && a.health > 40 ? 1 : 0.35;
      a.ageDays += (dt / DAY_SECONDS) * growMult;
      const sleeping = a.activity === 'sleep';
      const energyDelta = sleeping ? (isNight ? 0.78 : 0.55) : (isNight ? -0.02 : -0.05);
      a.energy = clamp(a.energy + energyDelta * dt);
      a.cleanliness = clamp(a.cleanliness - (sleeping ? 0.02 : 0.045) * cleanKeep * dt);
      if (a.hunger < 25) a.weight = clamp(a.weight - 0.05 * dt);
      else if (a.hunger > 55) a.weight = clamp(a.weight + Math.sign(58 - a.weight) * Math.min(0.012 * dt, Math.abs(58 - a.weight)));
      const comfortTarget = a.cleanliness * 0.4 + a.calmness * 0.3 + a.energy * 0.3;
      a.comfort = clamp(a.comfort + (comfortTarget - a.comfort) * Math.min(1, 0.05 * dt));
      a.bond = clamp(a.bond - 0.004 * dt);
      const grown = growthInfo(a);
      if (a.stage !== grown.stage) {
        const prev = a.stage;
        a.stage = grown.stage;
        if (prev) {
          this._hist(a, `Tumbuh menjadi ${grown.label}.`);
          this.logJournal(`${a.name} tumbuh menjadi ${grown.label}!`, 'good');
          audio.play('levelup');
          if (this.callbacks.onGrowth) this.callbacks.onGrowth(a, grown);
        }
      }

      if (a.status === 'poisoned') {
        a.poisonTimer = Math.max(0, a.poisonTimer - dt);
        a.health = clamp(a.health - 1.35 * dt);
        a.calmness = clamp(a.calmness - 0.8 * dt);
      } else {
        if (a.hunger < 12 || a.hydration < 12) {
          a.health = clamp(a.health - 0.85 * dt);
        } else if (a.hunger > 50 && a.hydration > 50 && a.calmness > 45 && a.cleanliness > 20) {
          a.health = clamp(a.health + 0.35 * dt);
          if (!a.harvestReady && grown.stage === 'adult') {
            a.harvestProgress += 0.024 * prodMult * dt;
            if (a.harvestProgress >= 1) {
              a.harvestProgress = 1;
              a.harvestReady = true;
              this.logJournal(`${a.name} (${SPECIES_INFO[a.species].label}) menghasilkan ${SPECIES_INFO[a.species].produceName}!`, 'good');
            }
          }
        }

        if (a.cleanliness < 20 || a.energy < 8) a.health = clamp(a.health - 0.12 * dt);

        // Update derived status
        if (a.health < 45) a.status = 'sick';
        else if (a.hunger < 30 || a.hydration < 30) a.status = 'hungry';
        else if (a.calmness < 35 || a.comfort < 28) a.status = 'stressed';
        else a.status = 'healthy';
      }

      if (a.health <= 0) {
        a.status = 'dead';
        a.deathReason = a.poisonReason
          ? `Keracunan tidak tertangani: ${a.poisonReason}`
          : 'Kekurangan pakan, air bersih, atau perawatan kesehatan dalam waktu lama.';
        this.state.stats.deathsCount += 1;
        this.addPsych({ empati: -5, ketelitian: -6 });
        this.logJournal(`${a.name} telah tiada. Penyebab: ${a.deathReason}`, 'danger');
        audio.play('death');
        if (this.callbacks.onAnimalDied) this.callbacks.onAnimalDied(a);
      }
    });

    // --- Fase 3: Pertumbuhan Tanaman (Plots) ---
    const moistDrain = isRain ? 0 : season.key === 'panas' ? 1.8 : 1.05;
    (this.state.plots || []).forEach((p) => {
      if (p.state === 'planted' && p.cropId) {
        const crop = CROP_MAP[p.cropId];
        if (!crop) return;
        if (isRain) {
          p.watered = true;
          p.moisture = 100;
        } else {
          p.moisture = clamp((p.moisture || 0) - moistDrain * dt);
          if (p.moisture <= 5) p.watered = false;
        }
        if (!p.hasWeeds && p.growth > 0.15 && p.growth < 0.85 && Math.random() < 0.008 * dt) {
          p.hasWeeds = true;
        }
        const rate = (1 / crop.growSeconds)
          * season.cropMult
          * (p.watered ? 1.0 : 0.25)
          * (p.fertilized ? 1.45 : 1.0)
          * (p.hasWeeds ? 0.65 : 1.0);
        p.growth = Math.min(1, p.growth + rate * dt);
        if (p.growth >= 1) {
          p.state = 'ready';
          this.logJournal(`Tanaman ${crop.name} siap dipanen!`, 'good');
        }
      }
    });

    this._saveTimer += dt;
    if (this._saveTimer >= 6) {
      this._saveTimer = 0;
      this.save();
    }
    if (changed) this._emit();
  }

  _hist(animal, text) {
    animal.careHistory = animal.careHistory || [];
    animal.careHistory.unshift({ day: this.state.day, text });
    if (animal.careHistory.length > 14) animal.careHistory.length = 14;
  }

  renameAnimal(animalId, rawName) {
    const animal = this.state.animals.find((a) => a.id === animalId);
    const name = String(rawName || '').replace(/\s+/g, ' ').trim().slice(0, 18);
    if (!animal) return { ok: false, message: 'Ternak tidak ditemukan.' };
    if (name.length < 2) return { ok: false, message: 'Nama minimal 2 huruf.' };
    const old = animal.name;
    animal.name = name;
    this._hist(animal, `Diberi nama baru: ${name} (sebelumnya ${old}).`);
    this.logJournal(`${old} kini diberi nama ${name}.`, 'info');
    this.save();
    this._emit();
    return { ok: true, message: `Nama diubah menjadi ${name}.` };
  }

  groomAnimal(animalId) {
    const animal = this.state.animals.find((a) => a.id === animalId);
    if (!animal || animal.status === 'dead') return null;
    animal.cleanliness = clamp(animal.cleanliness + 38);
    animal.calmness = clamp(animal.calmness + 8);
    animal.comfort = clamp(animal.comfort + 10);
    animal.bond = clamp(animal.bond + 3);
    this.state.missions.caredFirst = true;
    this.discoverVocabByTrigger('species', animal.species);
    this._checkLetterProgress('groom_or_clean');
    this.addPsych({ ketelitian: 3, empati: 2 });
    this.addXP(13);
    this._hist(animal, 'Disikat dan dibersihkan oleh Peternak.');
    this.logJournal(`Peternak menyikat dan membersihkan ${animal.name}.`, 'good');
    audio.play('groom');
    if (this.callbacks.onCareEffect) this.callbacks.onCareEffect(animal.id, 'groom');
    this.save();
    this._emit();
    return `${animal.name} bersih dan nyaman! (+Kebersihan, +13 XP)`;
  }

  useItemOnAnimal(animalId, itemId) {
    const animal = this.state.animals.find((a) => a.id === animalId);
    const item = ITEM_MAP[itemId];
    if (!animal || !item || animal.status === 'dead') return { ok: false, message: 'Tidak dapat merawat ternak ini.' };
    if ((this.state.inventory[itemId] || 0) <= 0) return { ok: false, message: 'Stok barang habis. Beli di Toko atau mainkan Mini-Game!' };
    if (!item.species.includes(animal.species)) {
      return { ok: false, message: `${item.name} tidak cocok untuk ${SPECIES_INFO[animal.species].label}.` };
    }

    this.state.inventory[itemId] -= 1;
    this.state.missions.caredFirst = true;

    if (item.isToxic) {
      animal.status = 'poisoned';
      animal.poisonTimer = 75;
      animal.poisonReason = item.poisonReason;
      animal.health = clamp(animal.health - 22);
      animal.calmness = clamp(animal.calmness - 25);
      this.addPsych({ ketelitian: -5, keputusan: -4 });
      this.logJournal(`PERINGATAN! ${animal.name} keracunan setelah diberi ${item.name}. ${item.poisonReason}`, 'danger');
      audio.play('poison');
      if (this.callbacks.onCareEffect) this.callbacks.onCareEffect(animal.id, 'poison');
      if (this.callbacks.onPoisoned) this.callbacks.onPoisoned(animal, item);
      this.save();
      this._emit();
      return { ok: true, toxic: true, message: `${animal.name} KERACUNAN! ${item.poisonReason}` };
    }

    if (item.curesPoison) {
      const wasPoisoned = animal.status === 'poisoned';
      animal.status = 'healthy';
      animal.poisonTimer = 0;
      animal.poisonReason = '';
      animal.health = clamp(animal.health + (item.effects.health || 28));
      animal.hydration = clamp(animal.hydration + (item.effects.hydration || 20));
      animal.calmness = clamp(animal.calmness + (item.effects.calmness || 15));
      if (wasPoisoned) {
        this.state.stats.curedCount += 1;
        this.addPsych({ ketelitian: 8, keputusan: 10, regulasiEmosi: 6 });
        this.addXP(40);
        this.state.coins += 18;
        this.logJournal(`Hebat! ${animal.name} berhasil diselamatkan dari keracunan dengan ${item.name}.`, 'good');
      } else {
        this.addXP(12);
        this.logJournal(`${animal.name} diberi ${item.name} sebagai pencegahan kesehatan.`, 'good');
      }
      this.discoverVocabByTrigger('species', animal.species);
      this._checkLetterProgress('feed_safe');
      audio.play('heal');
      if (this.callbacks.onCareEffect) this.callbacks.onCareEffect(animal.id, 'heal');
      this.save();
      this._emit();
      return { ok: true, cured: wasPoisoned, message: wasPoisoned ? `${animal.name} berhasil disembuhkan dari keracunan!` : `${animal.name} semakin sehat.` };
    }

    // Safe feed / water / vitamin
    if (item.effects.hunger) animal.hunger = clamp(animal.hunger + item.effects.hunger);
    if (item.effects.hydration) animal.hydration = clamp(animal.hydration + item.effects.hydration);
    if (item.effects.health) animal.health = clamp(animal.health + item.effects.health);
    if (item.effects.calmness) animal.calmness = clamp(animal.calmness + item.effects.calmness);
    if (animal.status !== 'poisoned' && animal.health >= 45) {
      animal.status = animal.hunger < 30 || animal.hydration < 30 ? 'hungry' : 'healthy';
    }

    if (item.effects.hunger) {
      // Terlalu kenyang -> berat badan naik perlahan; pakan saat lapar memulihkan berat badan.
      const overfed = animal.hunger >= 98;
      animal.weight = clamp(animal.weight + item.effects.hunger * (overfed ? 0.12 : 0.05));
    }
    this._hist(animal, `Diberi ${item.name}.`);
    this.discoverVocabByTrigger('species', animal.species);
    this._checkLetterProgress('feed_safe');
    this.addPsych({ ketelitian: 2, empati: 2 });
    this.addXP(15);
    this.logJournal(`${animal.name} diberi ${item.name} yang aman dan bersih.`, 'good');
    audio.play(item.category === 'minum' ? 'water' : item.category === 'obat' ? 'heal' : 'feed');
    if (this.callbacks.onCareEffect) {
      this.callbacks.onCareEffect(animal.id, item.category === 'minum' ? 'water' : item.category === 'obat' ? 'heal' : 'feed');
    }
    this.save();
    this._emit();
    return { ok: true, message: `${animal.name} menikmati ${item.name}! (+15 XP)` };
  }

  petAndCalmAnimal(animalId) {
    const animal = this.state.animals.find((a) => a.id === animalId);
    if (!animal || animal.status === 'dead') return null;
    animal.calmness = clamp(animal.calmness + 22);
    animal.health = clamp(animal.health + 4);
    animal.bond = clamp(animal.bond + 6);
    animal.comfort = clamp(animal.comfort + 5);
    this._hist(animal, 'Dielus dan ditenangkan oleh Peternak.');
    this.state.missions.caredFirst = true;
    this.discoverVocabByTrigger('species', animal.species);
    this.addPsych({ empati: 4, regulasiEmosi: 3 });
    this.addXP(12);
    this.logJournal(`Peternak menenangkan dan mengelus ${animal.name} dengan lembut.`, 'good');
    audio.play('pet');
    audio.playAnimalSound(animal.species, { distance: 1, growthT: growthInfo(animal).t });
    if (this.callbacks.onCareEffect) this.callbacks.onCareEffect(animal.id, 'heart');
    this.save();
    this._emit();
    return `${animal.name} tampak senang dan lebih tenang! (+12 XP)`;
  }

  cleanCoop(animalId) {
    const animal = this.state.animals.find((a) => a.id === animalId);
    if (!animal || animal.status === 'dead') return null;
    animal.calmness = clamp(animal.calmness + 15);
    animal.health = clamp(animal.health + 8);
    animal.cleanliness = clamp(animal.cleanliness + 22);
    this._hist(animal, 'Area kandang dibersihkan.');
    this.state.missions.caredFirst = true;
    this.discoverVocabByTrigger('species', animal.species);
    this._checkLetterProgress('groom_or_clean');
    this.addPsych({ ketelitian: 4 });
    this.addXP(14);
    this.logJournal(`Peternak membersihkan area kandang ${animal.name} hingga higienis.`, 'good');
    audio.play('water');
    if (this.callbacks.onCareEffect) this.callbacks.onCareEffect(animal.id, 'heal');
    this.save();
    this._emit();
    return `Kandang ${animal.name} bersih & sehat! (+14 XP)`;
  }

  harvestProduce(animalId) {
    const animal = this.state.animals.find((a) => a.id === animalId);
    if (!animal || animal.status === 'dead' || !animal.harvestReady) return null;
    const info = SPECIES_INFO[animal.species];
    const bLvl = this._getBuildingLevelForSpecies(animal.species);
    animal.harvestReady = false;
    animal.harvestProgress = 0;
    this.state.stats.harvestCount += 1;
    this.addXP(20);
    audio.play('harvest');
    if (this.callbacks.onCareEffect) this.callbacks.onCareEffect(animal.id, 'levelup');

    if (info.produceId) {
      const qty = bLvl >= 3 && Math.random() < 0.4 ? 2 : 1;
      this.state.inventory[info.produceId] = (this.state.inventory[info.produceId] || 0) + qty;
      this._hist(animal, `Panen ${qty}x ${info.produceName}.`);
      this.logJournal(`Panen ${qty}x ${info.produceName} dari ${animal.name} — tersimpan di Tas!`, 'good');
      this.save();
      this._emit();
      return `Memanen ${qty}x ${info.produceName}! Masuk ke 🎒 Tas untuk diolah/dijual. (+20 XP)`;
    }

    const coinReward = Math.round(info.produceValue * (1 + (bLvl - 1) * 0.25));
    this.state.coins += coinReward;
    this._hist(animal, `Menghasilkan ${info.produceName} (+${coinReward} koin).`);
    this.logJournal(`Panen ${info.produceName} dari ${animal.name}: +${coinReward} koin!`, 'good');
    this.save();
    this._emit();
    return `Berhasil memanen ${info.produceName}! (+${coinReward} koin, +20 XP)`;
  }

  buyItem(itemId, qty = 1) {
    const item = ITEM_MAP[itemId];
    if (!item) return { ok: false, message: 'Barang tidak ditemukan.' };
    const total = item.cost * qty;
    if (this.state.coins < total) return { ok: false, message: 'Koin belum cukup. Panen hasil ternak atau mainkan Mini-Game!' };
    this.state.coins -= total;
    this.state.inventory[itemId] = (this.state.inventory[itemId] || 0) + qty;
    audio.play('coin');
    this.save();
    this._emit();
    return { ok: true, message: `Membeli ${qty}x ${item.name}.` };
  }

  adoptAnimal(templateId) {
    const tpl = ADOPTABLE_ANIMALS.find((t) => t.id === templateId);
    if (!tpl) return { ok: false, message: 'Ternak tidak tersedia.' };
    if (this.state.level < tpl.unlockLevel) return { ok: false, message: `Terbuka di Level ${tpl.unlockLevel}.` };
    if (this.state.coins < tpl.cost) return { ok: false, message: 'Koin belum cukup.' };
    const exists = this.state.animals.some((a) => a.id === tpl.id && a.status !== 'dead');
    if (exists) return { ok: false, message: `${tpl.name} sudah berada di peternakan.` };

    this.state.coins -= tpl.cost;
    const newId = this.state.animals.some((a) => a.id === tpl.id) ? `${tpl.id}-${Date.now()}` : tpl.id;
    this.state.animals.push({
      id: newId,
      name: tpl.name,
      species: tpl.species,
      variant: tpl.variant,
      breed: tpl.breed,
      personality: tpl.personality,
      trait: tpl.trait,
      uid: `LT-${(Date.now().toString(36) + Math.random().toString(36).slice(2, 4)).slice(-6).toUpperCase()}`,
      ageDays: 0.15 * (SPECIES_INFO[tpl.species].growthFactor || 1),
      weight: 38,
      careHistory: [{ day: this.state.day, text: `Diadopsi ke peternakan (${tpl.breed}).` }],
      homeOffset: { x: (Math.random() - 0.5) * 2.4, z: (Math.random() - 0.5) * 1.8 },
      health: 95,
      hunger: 85,
      hydration: 85,
      calmness: 90,
      status: 'healthy',
      poisonTimer: 0,
      poisonReason: '',
      deathReason: '',
      harvestProgress: 0.25,
      harvestReady: false
    });
    withAnimalDefaults(this.state.animals[this.state.animals.length - 1]);
    this.addXP(25);
    this.logJournal(`Mengadopsi ${tpl.name} (${tpl.breed}) ke peternakan!`, 'good');
    audio.playAnimalSound(tpl.species, { distance: 1, growthT: 0.05 });
    this.save();
    this._emit();
    return { ok: true, message: `${tpl.name} kini bergabung di peternakanmu!` };
  }

  updateCharacter(partial) {
    this.state.character = { ...DEFAULT_CHARACTER, ...this.state.character, ...partial };
    this.save();
    this._emit();
  }

  updateSettings(partial) {
    const nextAudio = partial.audio
      ? mergeAudioSettings(this.state.settings.audio, partial.audio)
      : mergeAudioSettings(this.state.settings.audio);
    this.state.settings = {
      quality: 'medium',
      targetFps: 60,
      ...this.state.settings,
      ...partial,
      audio: nextAudio
    };
    this.save();
    this._emit();
  }

  replaceDeadAnimal(deadId) {
    const idx = this.state.animals.findIndex((a) => a.id === deadId);
    if (idx === -1) return;
    const old = this.state.animals[idx];
    const replaceCost = 35;
    if (this.state.coins >= replaceCost) {
      this.state.coins -= replaceCost;
    }
    const baseName = old.name.replace(/(?:\s+(?:II|III|IV|V|VI|\d+))+$/i, '').trim();
    const prevGen = old.generation || 1;
    const nextGen = prevGen + 1;
    const romans = ['', '', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];
    const suffix = romans[nextGen] || `${nextGen}`;
    this.state.animals[idx] = {
      ...old,
      id: `${old.species}-${Date.now()}`,
      name: `${baseName} ${suffix}`,
      generation: nextGen,
      uid: `LT-${(Date.now().toString(36) + Math.random().toString(36).slice(2, 4)).slice(-6).toUpperCase()}`,
      ageDays: 0.2 * (SPECIES_INFO[old.species].growthFactor || 1),
      weight: 40,
      cleanliness: 90,
      energy: 85,
      comfort: 80,
      bond: 20,
      careHistory: [{ day: this.state.day, text: 'Lahir sebagai pengganti di peternakan.' }],
      health: 90,
      hunger: 80,
      hydration: 80,
      calmness: 85,
      status: 'healthy',
      poisonTimer: 0,
      poisonReason: '',
      deathReason: '',
      harvestProgress: 0.1,
      harvestReady: false
    };
    withAnimalDefaults(this.state.animals[idx]);
    this.logJournal(`Memulai lembaran baru bersama ${this.state.animals[idx].name} dengan komitmen merawat lebih teliti.`, 'info');
    audio.play('heal');
    this.save();
    this._emit();
  }

  curePoisonedFromDrill(animalId) {
    const animal = this.state.animals.find((a) => a.id === animalId && a.status === 'poisoned');
    if (!animal) return false;
    animal.status = 'healthy';
    animal.poisonTimer = 0;
    animal.poisonReason = '';
    animal.health = clamp(animal.health + 38);
    animal.hydration = clamp(animal.hydration + 25);
    animal.calmness = clamp(animal.calmness + 22);
    this.state.stats.curedCount += 1;
    this.logJournal(`Protokol darurat berhasil! ${animal.name} sembuh dari keracunan.`, 'good');
    audio.play('heal');
    if (this.callbacks.onCareEffect) this.callbacks.onCareEffect(animal.id, 'heal');
    this.save();
    this._emit();
    return true;
  }

  rewardMiniGame({ type, xp = 30, coins = 25, psych = {}, vocab = null, items = {}, logText = '' }) {
    this.state.missions.playedMiniGame = true;
    this.state.coins += coins;
    this.addPsych(psych);
    if (type === 'membaca') this.state.literacy.membacaSkor += 1;
    if (type === 'menyimak') this.state.literacy.menyimakSkor += 1;
    if (type === 'cerita') this.state.literacy.ceritaSelesai += 1;
    if (vocab) this.learnVocab(vocab.word, vocab.meaning);
    Object.entries(items).forEach(([k, q]) => {
      this.state.inventory[k] = (this.state.inventory[k] || 0) + q;
    });
    if (logText) this.logJournal(logText, 'good');
    this.addXP(xp);
    this.save();
    this._emit();
  }

  forageFreshFeed() {
    const now = Date.now();
    const until = this.state.forageCooldownUntil || 0;
    if (now < until) {
      const rem = Math.ceil((until - now) / 1000);
      return { ok: false, message: `Tanaman hijauan sedang tumbuh kembali. Tunggu ${rem} detik lagi.` };
    }
    this.state.forageCooldownUntil = now + 30000;
    this.state.inventory.rumput_gajah = (this.state.inventory.rumput_gajah || 0) + 1;
    this.state.inventory.jagung_pipil = (this.state.inventory.jagung_pipil || 0) + 1;
    this.state.missions.caredFirst = true;
    this._checkLetterProgress('forage_any');
    this.addPsych({ ketelitian: 3, empati: 2 });
    this.addXP(12);
    this.logJournal('Memetik 1 Rumput Gajah Muda dan 1 Jagung Pipil Kering segar dari Perkebunan Hijauan!', 'good');
    audio.play('feed');
    this.save();
    this._emit();
    return { ok: true, message: 'Berhasil memetik +1 Rumput Gajah Muda & +1 Jagung Pipil Kering! (+12 XP)' };
  }

  // ===== FASE 3: PERTANIAN, BENIH, PENGOLAHAN, PENJUALAN & UPGRADE =====

  tillPlot(plotId) {
    const p = this.state.plots.find((x) => x.id === plotId);
    if (!p || p.state !== 'untilled') return { ok: false, message: 'Lahan ini sudah diolah.' };
    p.state = 'tilled';
    p.hasWeeds = false;
    p.moisture = 20;
    this._checkLetterProgress('farm_plot');
    this.addXP(6);
    audio.play('hoe');
    if (this.callbacks.onPlotAction) this.callbacks.onPlotAction(plotId, 'till');
    this.save();
    this._emit();
    return { ok: true, message: 'Tanah selesai dicangkul! Pilih benih untuk ditanam.' };
  }

  plantPlot(plotId, cropId) {
    const p = this.state.plots.find((x) => x.id === plotId);
    const crop = CROP_MAP[cropId];
    if (!p || !crop) return { ok: false, message: 'Lahan atau benih tidak valid.' };
    if (p.state !== 'tilled') return { ok: false, message: 'Olah tanah terlebih dahulu sebelum menanam.' };
    if ((this.state.inventory[crop.seedId] || 0) <= 0) {
      return { ok: false, message: `${crop.seedName} habis. Beli di Toko Benih!` };
    }
    this.state.inventory[crop.seedId] -= 1;
    p.state = 'planted';
    p.cropId = crop.id;
    p.growth = 0.04;
    p.fertilized = false;
    p.hasWeeds = false;
    const isRain = this.state.world.weather === 'hujan' || this.state.world.weather === 'hujan_deras';
    p.watered = isRain;
    p.moisture = isRain ? 100 : 25;
    this.discoverVocabByTrigger('crop', crop.id);
    this._checkLetterProgress('farm_plot');
    this.addXP(8);
    audio.play('plant');
    if (this.callbacks.onPlotAction) this.callbacks.onPlotAction(plotId, 'plant');
    this.save();
    this._emit();
    return { ok: true, message: `Menanam ${crop.name}! ${isRain ? 'Air hujan langsung menyiram.' : 'Jangan lupa disiram.'}` };
  }

  waterPlot(plotId) {
    const p = this.state.plots.find((x) => x.id === plotId);
    if (!p || p.state !== 'planted') return { ok: false, message: 'Tidak ada tanaman untuk disiram.' };
    p.watered = true;
    p.moisture = 100;
    this._checkLetterProgress('farm_plot');
    this.addXP(5);
    audio.play('water');
    if (this.callbacks.onPlotAction) this.callbacks.onPlotAction(plotId, 'water');
    this.save();
    this._emit();
    return { ok: true, message: 'Tanaman disiram hingga segar!' };
  }

  tendPlot(plotId) {
    const p = this.state.plots.find((x) => x.id === plotId);
    if (!p || p.state !== 'planted') return { ok: false, message: 'Tidak ada tanaman aktif di petak ini.' };
    const msgs = [];
    if (p.hasWeeds) {
      p.hasWeeds = false;
      msgs.push('gulma dibersihkan');
      this.addXP(5);
    }
    if (!p.fertilized) {
      if ((this.state.inventory.pupuk_organik || 0) > 0) {
        this.state.inventory.pupuk_organik -= 1;
        p.fertilized = true;
        msgs.push('diberi Pupuk Organik (+45% cepat)');
        this.addXP(7);
      } else if ((this.state.inventory.kompos_kelinci || 0) > 0) {
        this.state.inventory.kompos_kelinci -= 1;
        p.fertilized = true;
        msgs.push('diberi Kompos Kelinci (+45% cepat)');
        this.addXP(7);
      }
    }
    if (msgs.length === 0) return { ok: false, message: 'Tanaman sudah bersih & terawat (stok pupuk kosong).' };
    this._checkLetterProgress('farm_plot');
    audio.play('plant');
    if (this.callbacks.onPlotAction) this.callbacks.onPlotAction(plotId, 'tend');
    this.save();
    this._emit();
    return { ok: true, message: `Tanaman dirawat: ${msgs.join(', ')}.` };
  }

  harvestPlot(plotId) {
    const p = this.state.plots.find((x) => x.id === plotId);
    if (!p || p.state !== 'ready' || !p.cropId) return { ok: false, message: 'Tanaman belum siap panen.' };
    const crop = CROP_MAP[p.cropId];
    const qty = crop.yieldQty + (p.fertilized ? 1 : 0);
    this.state.inventory[crop.produceId] = (this.state.inventory[crop.produceId] || 0) + qty;
    this.state.stats.harvestCount += 1;
    p.state = 'tilled';
    p.cropId = null;
    p.growth = 0;
    p.watered = false;
    p.moisture = 20;
    p.fertilized = false;
    p.hasWeeds = false;
    this.discoverVocabByTrigger('crop', crop.id);
    this._checkLetterProgress('farm_plot');
    this.addXP(16);
    this.logJournal(`Panen ${qty}x ${crop.name} dari lahan pertanian!`, 'good');
    audio.play('harvest');
    if (this.callbacks.onPlotAction) this.callbacks.onPlotAction(plotId, 'harvest');
    this.save();
    this._emit();
    return { ok: true, message: `Panen ${qty}x ${crop.name}! Masuk ke 🎒 Tas. (+16 XP)` };
  }

  buySeed(cropId, qty = 1) {
    const crop = CROP_MAP[cropId];
    if (!crop) return { ok: false, message: 'Benih tidak ditemukan.' };
    const total = crop.seedCost * qty;
    if (this.state.coins < total) return { ok: false, message: 'Koin belum cukup untuk membeli benih.' };
    this.state.coins -= total;
    this.state.inventory[crop.seedId] = (this.state.inventory[crop.seedId] || 0) + qty;
    audio.play('coin');
    this.save();
    this._emit();
    return { ok: true, message: `Membeli ${qty}x ${crop.seedName}.` };
  }

  getSellUnitPrice(itemId) {
    const prod = PRODUCT_MAP[itemId];
    if (!prod) return 0;
    const region = this.state.world?.currentRegion || 'green_valley';
    let mult = 1.0;
    if (region === 'sunny_market') mult = 1.15;
    else if (region === 'harbor_town' && prod.category === 'olahan') mult = 1.25;
    else if (region === 'harbor_town') mult = 1.1;
    return Math.round(prod.sellPrice * mult);
  }

  sellItem(itemId, qty = 1) {
    const prod = PRODUCT_MAP[itemId];
    if (!prod) return { ok: false, message: 'Barang ini tidak dapat dijual.' };
    const have = this.state.inventory[itemId] || 0;
    const sellQty = Math.min(have, Math.max(1, qty));
    if (sellQty <= 0) return { ok: false, message: 'Stok kosong.' };
    const unit = this.getSellUnitPrice(itemId);
    const total = unit * sellQty;
    this.state.inventory[itemId] = have - sellQty;
    this.state.coins += total;
    audio.play('coin');
    this.logJournal(`Menjual ${sellQty}x ${prod.name} seharga +${total} koin.`, 'good');
    this.save();
    this._emit();
    return { ok: true, message: `Terjual ${sellQty}x ${prod.name} (+${total} koin)!` };
  }

  getRecipeIngredientMatch(recipe) {
    const inv = this.state.inventory;
    const chosen = [];
    let ok = true;
    for (const inp of recipe.inputs) {
      let avail = 0;
      inp.anyOf.forEach((id) => { avail += (inv[id] || 0); });
      if (avail < inp.qty) ok = false;
      chosen.push({ ...inp, avail });
    }
    return { ok, inputs: chosen };
  }

  startCraft(recipeId) {
    const rec = RECIPES.find((r) => r.id === recipeId);
    if (!rec) return { ok: false, message: 'Resep tidak ditemukan.' };
    const dapurLvl = this.state.upgrades?.dapur_olahan || 1;
    const maxSlots = 1 + dapurLvl; // 2 -> 3 -> 4
    if (this.state.craftingQueue.length >= maxSlots) {
      return { ok: false, message: `Slot pengolahan penuh (${maxSlots}/${maxSlots}). Tingkatkan Rumah Olah atau ambil hasil yang selesai!` };
    }
    const match = this.getRecipeIngredientMatch(rec);
    if (!match.ok) return { ok: false, message: 'Bahan belum cukup untuk mengolah resep ini.' };

    // Consume ingredients across anyOf list
    for (const inp of rec.inputs) {
      let need = inp.qty;
      for (const id of inp.anyOf) {
        if (need <= 0) break;
        const have = this.state.inventory[id] || 0;
        const take = Math.min(have, need);
        if (take > 0) {
          this.state.inventory[id] = have - take;
          need -= take;
        }
      }
    }

    const job = {
      id: `job-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      recipeId: rec.id,
      outputId: rec.outputId,
      name: rec.name,
      icon: rec.icon,
      duration: rec.duration,
      progress: 0,
      xp: rec.xp,
      ready: false
    };
    this.state.craftingQueue.push(job);
    this.discoverVocabByTrigger('station', 'rumah_olah');
    this._checkLetterProgress('craft_item');
    audio.play('tool');
    this.save();
    this._emit();
    return { ok: true, message: `Mulai mengolah ${rec.name} (${rec.duration} dtk)...` };
  }

  collectCraft(jobId) {
    const idx = this.state.craftingQueue.findIndex((j) => j.id === jobId);
    if (idx === -1) return { ok: false, message: 'Antrean tidak ditemukan.' };
    const job = this.state.craftingQueue[idx];
    if (!job.ready) return { ok: false, message: 'Masih dalam proses pengolahan.' };
    this.state.craftingQueue.splice(idx, 1);
    this.state.inventory[job.outputId] = (this.state.inventory[job.outputId] || 0) + 1;
    this.discoverVocabByTrigger('station', 'rumah_olah');
    this._checkLetterProgress('craft_item');
    this.addXP(job.xp || 15);
    audio.play('harvest');
    this.logJournal(`Mengambil 1x ${job.name} dari Rumah Olah!`, 'good');
    this.save();
    this._emit();
    return { ok: true, message: `Berhasil mengambil 1x ${job.name}! (+${job.xp || 15} XP)` };
  }

  upgradeBuilding(buildingId) {
    const b = BUILDING_UPGRADES.find((x) => x.id === buildingId);
    if (!b) return { ok: false, message: 'Bangunan tidak ditemukan.' };
    const cur = this.state.upgrades?.[buildingId] || 1;
    if (cur >= 3) return { ok: false, message: `${b.name} sudah mencapai level maksimal!` };
    const cost = b.costs[cur];
    if (this.state.coins < cost) return { ok: false, message: `Koin belum cukup (butuh ${cost} koin).` };
    this.state.coins -= cost;
    this.state.upgrades[buildingId] = cur + 1;
    this.addXP(30);
    audio.play('levelup');
    this.logJournal(`Meningkatkan ${b.name} ke Level ${cur + 1}!`, 'levelup');
    if (this.callbacks.onUpgradeChange) this.callbacks.onUpgradeChange(this.state.upgrades);
    this.save();
    this._emit();
    return { ok: true, message: `${b.name} naik ke Level ${cur + 1}! (+30 XP)` };
  }

  // ===== FASE 4: WAKTU, MUSIM, CUACA & 9 WILAYAH =====

  getTimeInfo() {
    const p = this.state.dayProgress || 0;
    const totalHours = (6 + p * 24) % 24;
    const hour = Math.floor(totalHours);
    const minute = Math.floor((totalHours - hour) * 60);
    const clockStr = `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
    if (hour >= 5 && hour < 11) return { hour, minute, clockStr, phase: 'pagi', label: 'Pagi', icon: '🌅' };
    if (hour >= 11 && hour < 15) return { hour, minute, clockStr, phase: 'siang', label: 'Siang', icon: '☀️' };
    if (hour >= 15 && hour < 19) return { hour, minute, clockStr, phase: 'sore', label: 'Sore', icon: '🌇' };
    return { hour, minute, clockStr, phase: 'malam', label: 'Malam', icon: '🌙' };
  }

  getSeasonInfo() {
    return SEASONS[this.state.world?.seasonIndex || 0] || SEASONS[0];
  }

  getWeatherInfo() {
    const key = this.state.world?.weather || 'cerah';
    return WEATHER_MAP[key] || WEATHER_MAP.cerah;
  }

  getRegionInfo(regionId) {
    return REGION_MAP[regionId] || REGION_MAP.green_valley;
  }

  isRegionUnlocked(regionId) {
    const r = REGION_MAP[regionId];
    if (!r) return false;
    if (r.defaultUnlocked) return true;
    return (this.state.world?.unlockedRegions || []).includes(regionId);
  }

  unlockRegion(regionId) {
    const r = REGION_MAP[regionId];
    if (!r) return { ok: false, message: 'Wilayah tidak ditemukan.' };
    if (this.isRegionUnlocked(regionId)) return { ok: true, message: `${r.name} sudah terbuka.` };
    if (this.state.level < r.unlockLevel) {
      return { ok: false, message: `Terbuka di Level ${r.unlockLevel}.` };
    }
    if (this.state.coins < r.cost) {
      return { ok: false, message: `Koin belum cukup (butuh ${r.cost} koin).` };
    }
    this.state.coins -= r.cost;
    if (!this.state.world.unlockedRegions.includes(regionId)) {
      this.state.world.unlockedRegions.push(regionId);
    }
    this.addXP(35);
    audio.play('levelup');
    this.logJournal(`Wilayah baru terbuka: ${r.icon} ${r.name}!`, 'levelup');
    if (this.callbacks.onRegionUnlock) this.callbacks.onRegionUnlock(this.state.world.unlockedRegions);
    this.save();
    this._emit();
    return { ok: true, message: `${r.name} kini terbuka! (+35 XP)` };
  }

  setCurrentRegion(regionId) {
    if (!REGION_MAP[regionId]) return;
    if (this.state.world.currentRegion !== regionId) {
      this.state.world.currentRegion = regionId;
      this.discoverVocabByTrigger('region', regionId);
      this.save();
    }
  }

  forageRegionResource(stationId) {
    if (stationId === 'kebun_hijauan') return this.forageFreshFeed();
    const now = Date.now();
    this.state.world.stationCooldowns = this.state.world.stationCooldowns || {};
    const until = this.state.world.stationCooldowns[stationId] || 0;
    if (now < until) {
      const rem = Math.ceil((until - now) / 1000);
      return { ok: false, message: `Sumber daya sedang pulih. Tunggu ${rem} detik lagi.` };
    }
    const rewards = {
      dermaga_danau: { inv: { air_sumur: 2, kangkung_air: 1 }, msg: 'Mengambil +2 Air Sumur Jernih & +1 Kangkung Segar dari Danau Biru!' },
      gazebo_bunga: { inv: { buah_segar: 2, benih_buah: 1 }, msg: 'Memetik +2 Buah Berry Segar & +1 Benih Buah dari Taman Bunga!' },
      hutan_beri: { inv: { buah_segar: 1, benih_gandum: 1, rumput_gajah: 1 }, msg: 'Menemukan +1 Buah Segar, +1 Benih Gandum & +1 Rumput Gajah di Hutan Emas!' },
      pondok_salju: { inv: { air_sumur: 2, vitamin_ternak: 1 }, msg: 'Mengambil +2 Air Pegunungan & +1 Vitamin Ternak dari Lembah Salju!' }
    };
    const r = rewards[stationId];
    if (!r) return { ok: false, message: 'Tidak ada sumber daya di lokasi ini.' };
    this.state.world.stationCooldowns[stationId] = now + 30000;
    Object.entries(r.inv).forEach(([k, q]) => {
      this.state.inventory[k] = (this.state.inventory[k] || 0) + q;
    });
    this._checkLetterProgress('forage_any');
    this.addXP(14);
    this.logJournal(r.msg, 'good');
    audio.play('pickup');
    this.save();
    this._emit();
    return { ok: true, message: `${r.msg} (+14 XP)` };
  }

  // ===== FASE 5: SISTEM NPC, DIALOG, HADIAH, HUBUNGAN & MISI WARGA =====

  getNpcState(npcId) {
    const base = this.state.social?.npcs?.[npcId] || { affinity: 0, talkedDay: 0, giftedDay: 0, dialogIdx: 0 };
    return { ...base, tier: getRelationshipTier(base.affinity || 0) };
  }

  getNpcScheduleSlot(npcId) {
    const npc = NPC_MAP[npcId];
    if (!npc) return null;
    const phase = this.getTimeInfo().phase;
    const slot = npc.schedule?.[phase] || npc.fallbackSlot;
    if (slot && this.isRegionUnlocked(slot.region)) return slot;
    return npc.fallbackSlot || slot;
  }

  talkToNpc(npcId, choiceIndex = 0) {
    const npc = NPC_MAP[npcId];
    if (!npc) return { ok: false, message: 'Warga tidak ditemukan.' };
    const st = this.state.social.npcs[npcId] || (this.state.social.npcs[npcId] = { affinity: 0, talkedDay: 0, giftedDay: 0, dialogIdx: 0 });
    const dNode = npc.dialogs[st.dialogIdx % npc.dialogs.length];
    const choice = dNode.choices[choiceIndex] || dNode.choices[0];
    const firstToday = st.talkedDay !== this.state.day;
    const gainAff = firstToday ? choice.affinityDelta : Math.max(2, Math.round(choice.affinityDelta * 0.4));
    st.affinity = clamp((st.affinity || 0) + gainAff, 0, 100);
    st.talkedDay = this.state.day;
    st.dialogIdx = (st.dialogIdx + 1) % npc.dialogs.length;

    if (npcId === 'raka') {
      this.state.social.talkedRakaHill = true;
    }
    if (npcId === 'raka' || npcId === 'drh_sari') {
      this._checkLetterProgress('hill_or_bukit');
    }
    const lit = this._ensureLiteracy();
    let learnedVocab = null;
    if (dNode.contextual && dNode.vocab?.word) {
      this.learnVocab(dNode.vocab.word, dNode.vocab.meaning, dNode.vocab.context || '', 'perawatan', npc.icon || '💬');
      learnedVocab = dNode.vocab;
      if (choice.isBest) {
        lit.dialogKontekstual = (lit.dialogKontekstual || 0) + 1;
      }
    }
    if (choice.psych) this.addPsych(choice.psych);
    this.addXP(firstToday ? (choice.xp || 10) : 4);
    this.logJournal(`Ngobrol bersama ${npc.name} (+${gainAff} keakraban).`, 'good');
    audio.play('correct');
    if (this.callbacks.onNpcReact) this.callbacks.onNpcReact(npcId, choice.npcExpr || 'senang', choice.playerExpr || 'senang');
    this.save();
    this._emit();
    return {
      ok: true,
      reply: choice.reply,
      affinityDelta: gainAff,
      npcExpr: choice.npcExpr || 'senang',
      playerExpr: choice.playerExpr || 'senang',
      tier: getRelationshipTier(st.affinity),
      contextual: !!dNode.contextual,
      isBest: !!choice.isBest,
      vocab: learnedVocab
    };
  }

  giftNpc(npcId, itemId) {
    const npc = NPC_MAP[npcId];
    const prod = PRODUCT_MAP[itemId];
    if (!npc || !prod) return { ok: false, message: 'Barang hadiah tidak valid.' };
    const st = this.state.social.npcs[npcId] || (this.state.social.npcs[npcId] = { affinity: 0, talkedDay: 0, giftedDay: 0, dialogIdx: 0 });
    if (st.giftedDay === this.state.day) {
      return { ok: false, message: `Kamu sudah memberi hadiah kepada ${npc.name} hari ini.` };
    }
    if ((this.state.inventory[itemId] || 0) <= 0) {
      return { ok: false, message: 'Stok barang kosong.' };
    }
    this.state.inventory[itemId] -= 1;
    st.giftedDay = this.state.day;
    const isFav = (npc.favorites || []).includes(itemId);
    const gainAff = isFav ? 16 : 8;
    st.affinity = clamp((st.affinity || 0) + gainAff, 0, 100);
    this.addPsych({ empati: isFav ? 4 : 2 });
    this.addXP(isFav ? 20 : 10);
    const msg = isFav
      ? `${npc.name} sangat senang! "${prod.name} favoritku! Terima kasih banyak, Peternak!" (+${gainAff} keakraban)`
      : `${npc.name} tersenyum: "Wah terima kasih ${prod.name}-nya, Peternak!" (+${gainAff} keakraban)`;
    this.logJournal(`Memberi hadiah ${prod.name} kepada ${npc.name} (+${gainAff} keakraban).`, 'good');
    audio.play(isFav ? 'levelup' : 'pickup');
    if (this.callbacks.onNpcReact) this.callbacks.onNpcReact(npcId, isFav ? 'semangat' : 'senang', 'senang');
    this.save();
    this._emit();
    return { ok: true, isFav, message: msg, affinityDelta: gainAff };
  }

  getSocialQuestStatus(questId) {
    return this.state.social?.quests?.find((q) => q.id === questId)?.status || 'available';
  }

  acceptSocialQuest(questId) {
    const q = SOCIAL_QUESTS.find((x) => x.id === questId);
    const entry = this.state.social?.quests?.find((x) => x.id === questId);
    if (!q || !entry) return { ok: false, message: 'Misi tidak ditemukan.' };
    if (entry.status === 'done') return { ok: false, message: 'Misi ini sudah selesai.' };
    entry.status = 'accepted';
    audio.play('click');
    this.logJournal(`Menerima misi warga: "${q.title}".`, 'info');
    this.save();
    this._emit();
    return { ok: true, message: `Misi diterima: ${q.title}` };
  }

  canCompleteSocialQuest(questId) {
    const q = SOCIAL_QUESTS.find((x) => x.id === questId);
    if (!q) return false;
    if (this.getSocialQuestStatus(questId) === 'done') return false;
    if (q.type === 'visit_hill') {
      return !!(this.state.social?.climbedHill && this.state.social?.talkedRakaHill);
    }
    return (q.anyOf || []).some((id) => (this.state.inventory[id] || 0) >= (q.qty || 1));
  }

  completeSocialQuest(questId) {
    const q = SOCIAL_QUESTS.find((x) => x.id === questId);
    const entry = this.state.social?.quests?.find((x) => x.id === questId);
    if (!q || !entry || entry.status === 'done') return { ok: false, message: 'Misi tidak tersedia.' };
    if (!this.canCompleteSocialQuest(questId)) {
      return { ok: false, message: q.type === 'visit_hill' ? 'Daki Bukit Pandang/Berangin lalu sapa Raka terlebih dahulu!' : 'Barang yang diminta belum tersedia di tas.' };
    }
    if (q.anyOf) {
      const pick = q.anyOf.find((id) => (this.state.inventory[id] || 0) >= (q.qty || 1));
      if (pick) this.state.inventory[pick] -= (q.qty || 1);
    }
    entry.status = 'done';
    this.state.coins += q.rewardCoins || 40;
    const npcSt = this.state.social.npcs[q.npcId];
    if (npcSt) npcSt.affinity = clamp((npcSt.affinity || 0) + (q.rewardAffinity || 15), 0, 100);
    this.addPsych({ empati: 4, keputusan: 3 });
    this.addXP(q.rewardXp || 25);
    this.logJournal(`Misi warga selesai: "${q.title}" (+${q.rewardCoins} koin)!`, 'levelup');
    audio.play('levelup');
    if (this.callbacks.onNpcReact) this.callbacks.onNpcReact(q.npcId, 'semangat', 'semangat');
    this.save();
    this._emit();
    return { ok: true, message: `Misi "${q.title}" selesai! +${q.rewardCoins} Koin, +${q.rewardXp} XP` };
  }

  recordHillClimb() {
    let isNew = false;
    if (!this.state.social?.climbedHill) {
      this.state.social.climbedHill = true;
      this.addXP(15);
      this.logJournal('Peternak berhasil mendaki puncak bukit di desa Nusantara!', 'good');
      audio.play('levelup');
      isNew = true;
    }
    this._checkLetterProgress('hill_or_bukit');
    this.save();
    this._emit();
    return isNew;
  }

  // ===== FASE 6: LITERASI TERINTEGRASI (KOSAKATA, SURAT, CERITA, KASUS LAPANGAN) =====

  _ensureLiteracy() {
    if (!this.state.literacy) this.state.literacy = defaultLiteracy();
    const l = this.state.literacy;
    if (!Array.isArray(l.kosakataDikuasai)) l.kosakataDikuasai = [];
    if (!l.suratStatus || typeof l.suratStatus !== 'object') l.suratStatus = {};
    if (!Array.isArray(l.ceritaTerbuka)) l.ceritaTerbuka = [];
    if (!Array.isArray(l.masalahSelesai)) l.masalahSelesai = [];
    if (typeof l.dialogKontekstual !== 'number') l.dialogKontekstual = 0;
    return l;
  }

  discoverVocab(vocabId) {
    const v = VOCAB_MAP[vocabId];
    if (!v) return { isNew: false, entry: null };
    const res = this.learnVocab(v.word, v.meaning, v.context, v.category, v.icon, v.id);
    if (res.isNew) {
      this._ensureLiteracy().unreadFlag = true;
      this.addXP(6);
      this.logJournal(`Kosakata baru ditemukan: "${v.word}" (${v.category}).`, 'good');
      audio.play('pickup');
      if (this.callbacks.onVocabDiscovered) this.callbacks.onVocabDiscovered(res.entry);
      this.save();
      this._emit();
    }
    return res;
  }

  discoverVocabByTrigger(triggerType, triggerKey) {
    const match = VOCAB_CATALOG.find((v) => v.triggerType === triggerType && v.triggerKey === triggerKey);
    if (!match) return { isNew: false, entry: null };
    return this.discoverVocab(match.id);
  }

  isLetterUnlocked(letterId) {
    const letter = LETTER_MAP[letterId];
    if (!letter) return false;
    return this.state.level >= (letter.unlockLevel || 1);
  }

  getLetterStatus(letterId) {
    const l = this._ensureLiteracy();
    return l.suratStatus[letterId] || 'unread';
  }

  readLetter(letterId) {
    const letter = LETTER_MAP[letterId];
    if (!letter) return { ok: false, message: 'Surat tidak ditemukan.' };
    if (!this.isLetterUnlocked(letterId)) {
      return { ok: false, message: `Terbuka di Level ${letter.unlockLevel}.` };
    }
    const lit = this._ensureLiteracy();
    let status = lit.suratStatus[letterId] || 'unread';
    if (status === 'unread') {
      status = 'active';
      lit.suratStatus[letterId] = 'active';
      if (letter.actionType === 'hill_or_bukit' && this.state.social?.climbedHill) {
        status = 'completed';
        lit.suratStatus[letterId] = 'completed';
        lit.unreadFlag = true;
        if (this.callbacks.onLetterReady) this.callbacks.onLetterReady(letter);
      }
      this.logJournal(`Membaca ${letter.kindLabel}: "${letter.title}".`, 'info');
    }
    if (letter.vocab?.word) {
      this.learnVocab(
        letter.vocab.word,
        letter.vocab.meaning,
        letter.vocab.context || '',
        'perawatan',
        letter.icon || '✉️'
      );
    }
    this.save();
    this._emit();
    return { ok: true, status, letter };
  }

  _checkLetterProgress(actionType) {
    const lit = this._ensureLiteracy();
    let anyReady = false;
    LITERACY_LETTERS.forEach((letter) => {
      if (letter.actionType === actionType && lit.suratStatus[letter.id] === 'active') {
        lit.suratStatus[letter.id] = 'completed';
        lit.unreadFlag = true;
        anyReady = true;
        this.logJournal(`Tugas dari "${letter.title}" selesai! Klaim hadiah di Jurnal (📖).`, 'good');
        if (this.callbacks.onLetterReady) this.callbacks.onLetterReady(letter);
      }
    });
    return anyReady;
  }

  claimLetterReward(letterId) {
    const letter = LETTER_MAP[letterId];
    if (!letter) return { ok: false, message: 'Surat tidak ditemukan.' };
    const lit = this._ensureLiteracy();
    if (lit.suratStatus[letterId] !== 'completed') {
      return { ok: false, message: 'Selesaikan aktivitas dari surat ini terlebih dahulu.' };
    }
    lit.suratStatus[letterId] = 'claimed';
    lit.membacaSkor = (lit.membacaSkor || 0) + 1;
    this.state.coins += letter.rewardCoins || 25;
    Object.entries(letter.rewardItems || {}).forEach(([k, q]) => {
      this.state.inventory[k] = (this.state.inventory[k] || 0) + q;
    });
    if (letter.vocab?.word) {
      this.learnVocab(letter.vocab.word, letter.vocab.meaning, letter.vocab.context || '', 'perawatan', letter.icon || '✉️');
    }
    this.addXP(letter.rewardXp || 25);
    this.logJournal(`Hadiah ${letter.kindLabel} "${letter.title}" diklaim (+${letter.rewardCoins} koin).`, 'levelup');
    audio.play('levelup');
    this.save();
    this._emit();
    return { ok: true, message: `Hadiah diterima: +${letter.rewardCoins} Koin, +${letter.rewardXp} XP!` };
  }

  isStoryDiscovered(storyId) {
    return this._ensureLiteracy().ceritaTerbuka.includes(storyId);
  }

  discoverStory(storyId) {
    const story = STORY_MAP[storyId];
    if (!story) return { ok: false, isNew: false, story: null };
    const lit = this._ensureLiteracy();
    const isNew = !lit.ceritaTerbuka.includes(storyId);
    if (isNew) {
      lit.ceritaTerbuka.push(storyId);
      lit.unreadFlag = true;
      this.state.coins += story.rewardCoins || 15;
      this.addXP(story.rewardXp || 25);
      this.logJournal(`Menemukan Cerita Bab ${story.chapter}: "${story.title}" (+${story.rewardXp} XP).`, 'levelup');
      audio.play('levelup');
    }
    if (story.vocab?.word) {
      this.learnVocab(
        story.vocab.word,
        story.vocab.meaning,
        story.vocab.context || '',
        'wilayah',
        story.icon || '📜'
      );
    }
    this.save();
    this._emit();
    return { ok: true, isNew, story };
  }

  isProblemSolved(scenarioId) {
    return this._ensureLiteracy().masalahSelesai.includes(scenarioId);
  }

  getUnlockedProblems() {
    return PROBLEM_SCENARIOS.filter((p) => this.state.level >= (p.minLevel || 1));
  }

  getNextAdaptiveProblem() {
    const unlocked = this.getUnlockedProblems();
    const unsolvedUnlocked = unlocked.filter((p) => !this.isProblemSolved(p.id));
    if (unsolvedUnlocked.length > 0) {
      // Pick highest appropriate tier matching current player level
      const sorted = [...unsolvedUnlocked].sort((a, b) => (b.minLevel || 1) - (a.minLevel || 1));
      return sorted[0];
    }
    const anyUnsolved = PROBLEM_SCENARIOS.find((p) => !this.isProblemSolved(p.id));
    return anyUnsolved || unlocked[0] || PROBLEM_SCENARIOS[0];
  }

  solveProblemScenario(scenarioId, choiceIndex) {
    const sc = PROBLEM_MAP[scenarioId];
    if (!sc) return { ok: false, message: 'Kasus tidak ditemukan.' };
    const ch = sc.choices[choiceIndex];
    if (!ch) return { ok: false, message: 'Pilihan tidak valid.' };
    const lit = this._ensureLiteracy();
    const alreadySolved = lit.masalahSelesai.includes(scenarioId);
    if (sc.vocab?.word) {
      this.learnVocab(sc.vocab.word, sc.vocab.meaning, sc.vocab.context || '', 'perawatan', sc.icon || '🧩');
    }
    this.state.missions.playedMiniGame = true;
    const xpGain = ch.isBest ? (alreadySolved ? Math.round((ch.xp || 30) * 0.4) : (ch.xp || 30)) : (ch.xp || 8);
    const coinGain = ch.isBest ? (alreadySolved ? Math.round((ch.coins || 20) * 0.4) : (ch.coins || 20)) : (ch.coins || 5);
    this.state.coins += coinGain;
    if (ch.isBest && !alreadySolved) {
      lit.masalahSelesai.push(scenarioId);
      lit.membacaSkor = (lit.membacaSkor || 0) + 1;
      Object.entries(ch.items || {}).forEach(([k, q]) => {
        this.state.inventory[k] = (this.state.inventory[k] || 0) + q;
      });
      this.logJournal(`Kasus lapangan tuntas: "${sc.title}" (+${coinGain} koin).`, 'good');
    }
    audio.play(ch.isBest ? 'correct' : 'wrong');
    this.addXP(xpGain);
    this.save();
    this._emit();
    return {
      ok: true,
      isBest: !!ch.isBest,
      alreadySolved,
      feedback: ch.feedback,
      xpGain,
      coinGain,
      items: ch.isBest && !alreadySolved ? (ch.items || {}) : {},
      vocab: sc.vocab || null
    };
  }

  hasLiteracyNotification() {
    const lit = this._ensureLiteracy();
    if (lit.unreadFlag) return true;
    return LITERACY_LETTERS.some((letter) => {
      if (!this.isLetterUnlocked(letter.id)) return false;
      const st = lit.suratStatus[letter.id] || 'unread';
      return st === 'completed' || st === 'unread';
    });
  }

  clearLiteracyNotification() {
    const lit = this._ensureLiteracy();
    if (lit.unreadFlag) {
      lit.unreadFlag = false;
      this.save();
    }
  }

  getActiveMission() {
    if (!this.state.missions.caredFirst) {
      return 'Misi 1: Gerakkan Peternak mendekati hewan ternak di kandang untuk merawat, mengelus, & memberi pakan aman.';
    }
    if (!this.state.missions.playedMiniGame) {
      return 'Misi 2: Buka Arena Mini-Game atau Kasus Lapangan untuk mengasah literasi membaca, menyimak audio, dan pemecahan masalah.';
    }
    if (!this.state.missions.checkedJournal) {
      return 'Misi 3: Buka Jurnal Literasi (📖) untuk membaca surat warga, daftar kosakata, dan progres cerita desamu!';
    }
    const readyLetter = LITERACY_LETTERS.find((l) => this.getLetterStatus(l.id) === 'completed');
    if (readyLetter) {
      return `Hadiah surat "${readyLetter.title}" siap diklaim di Jurnal Literasi (📖)!`;
    }
    const poisoned = this.state.animals.find((a) => a.status === 'poisoned');
    if (poisoned) {
      return `DARURAT: ${poisoned.name} mengalami keracunan! Segera obati dengan Arang Aktif & Oralit.`;
    }
    const harvest = this.state.animals.find((a) => a.harvestReady && a.status !== 'dead');
    if (harvest) {
      return `${harvest.name} siap dipanen hasilnya! Ketuk untuk mengumpulkan koin dan XP.`;
    }
    return `Jelajahi kosakata, surat, dan cerita desa menuju ${this.getNextLevelInfo()?.title || 'Maestro Peternak Nusantara'}!`;
  }

  // ===== FASE 7: BUILDING, FREE PLACEMENT, HOME LIVING, COOKING, STORAGE & SLEEP =====

  _ensureFarmLayout() {
    if (!this.state.farmLayout) this.state.farmLayout = defaultFarmLayout();
    if (!Array.isArray(this.state.farmLayout.buildings)) this.state.farmLayout.buildings = defaultFarmLayout().buildings;
    if (!Array.isArray(this.state.farmLayout.undoStack)) this.state.farmLayout.undoStack = [];
    if (!Array.isArray(this.state.farmLayout.redoStack)) this.state.farmLayout.redoStack = [];
    return this.state.farmLayout;
  }

  _pushFarmUndo() {
    const fl = this._ensureFarmLayout();
    fl.undoStack.push(cloneList(fl.buildings));
    if (fl.undoStack.length > 20) fl.undoStack.shift();
    fl.redoStack = [];
  }

  placeBuilding(typeId, x, z, rot = 0) {
    const def = BUILDING_MAP[typeId];
    if (!def) return { ok: false, message: 'Jenis bangunan tidak dikenal.' };
    if (this.state.coins < def.cost) {
      return { ok: false, message: `Koin belum cukup untuk ${def.name} (butuh ${def.cost} koin).` };
    }
    const fl = this._ensureFarmLayout();
    this._pushFarmUndo();
    this.state.coins -= def.cost;
    const entry = {
      uid: `bld_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
      typeId,
      x: Number(x.toFixed(2)),
      z: Number(z.toFixed(2)),
      rot: Number(rot) || 0
    };
    fl.buildings.push(entry);
    this.addXP(18);
    this.logJournal(`Membangun ${def.name} di lahan peternakan!`, 'good');
    audio.play('build_place');
    this.save();
    this._emit();
    return { ok: true, building: entry, message: `${def.name} berhasil dibangun!` };
  }

  moveBuilding(uid, x, z, rot = null) {
    const fl = this._ensureFarmLayout();
    const target = fl.buildings.find((b) => b.uid === uid);
    if (!target) return { ok: false, message: 'Bangunan tidak ditemukan.' };
    this._pushFarmUndo();
    target.x = Number(x.toFixed(2));
    target.z = Number(z.toFixed(2));
    if (rot !== null && rot !== undefined) target.rot = Number(rot) || 0;
    audio.play('build_place');
    this.save();
    this._emit();
    return { ok: true, building: target, message: 'Posisi bangunan diperbarui.' };
  }

  removeBuilding(uid) {
    const fl = this._ensureFarmLayout();
    const idx = fl.buildings.findIndex((b) => b.uid === uid);
    if (idx === -1) return { ok: false, message: 'Bangunan tidak ditemukan.' };
    const b = fl.buildings[idx];
    const homeCount = fl.buildings.filter((item) => item.typeId === 'rumah_utama').length;
    if (b.typeId === 'rumah_utama' && homeCount <= 1) {
      return { ok: false, message: 'Rumah Utama terakhir tidak dapat dihapus, hanya bisa dipindahkan.' };
    }
    this._pushFarmUndo();
    const def = BUILDING_MAP[b.typeId];
    const refund = Math.round((def?.cost || 20) * 0.6);
    fl.buildings.splice(idx, 1);
    this.state.coins += refund;
    audio.play('build_remove');
    this.logJournal(`Membongkar ${def?.name || 'bangunan'} (+${refund} koin kembali).`, 'info');
    this.save();
    this._emit();
    return { ok: true, refund, message: `${def?.name || 'Bangunan'} dibongkar (+${refund} koin).` };
  }

  undoFarmBuild() {
    const fl = this._ensureFarmLayout();
    if (fl.undoStack.length === 0) return { ok: false, message: 'Belum ada riwayat Undo.' };
    fl.redoStack.push(cloneList(fl.buildings));
    fl.buildings = fl.undoStack.pop();
    audio.play('build_rotate');
    this.save();
    this._emit();
    return { ok: true, message: 'Perubahan bangunan dibatalkan (Undo).' };
  }

  redoFarmBuild() {
    const fl = this._ensureFarmLayout();
    if (fl.redoStack.length === 0) return { ok: false, message: 'Tidak ada aksi untuk Redo.' };
    fl.undoStack.push(cloneList(fl.buildings));
    fl.buildings = fl.redoStack.pop();
    audio.play('build_rotate');
    this.save();
    this._emit();
    return { ok: true, message: 'Perubahan bangunan diterapkan ulang (Redo).' };
  }

  _ensureHome() {
    if (!this.state.home) this.state.home = defaultHomeState();
    if (!Array.isArray(this.state.home.furniture)) this.state.home.furniture = defaultHomeState().furniture;
    if (!Array.isArray(this.state.home.undoStack)) this.state.home.undoStack = [];
    if (!Array.isArray(this.state.home.redoStack)) this.state.home.redoStack = [];
    return this.state.home;
  }

  _pushHomeUndo() {
    const h = this._ensureHome();
    h.undoStack.push(cloneList(h.furniture));
    if (h.undoStack.length > 20) h.undoStack.shift();
    h.redoStack = [];
  }

  placeFurniture(typeId, x, z, rot = 0) {
    const def = FURNITURE_MAP[typeId];
    if (!def) return { ok: false, message: 'Furnitur tidak dikenal.' };
    if (this.state.coins < def.cost) {
      return { ok: false, message: `Koin belum cukup untuk ${def.name} (butuh ${def.cost} koin).` };
    }
    const h = this._ensureHome();
    this._pushHomeUndo();
    this.state.coins -= def.cost;
    const entry = {
      uid: `furn_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
      typeId,
      x: Number(x.toFixed(2)),
      z: Number(z.toFixed(2)),
      rot: Number(rot) || 0
    };
    h.furniture.push(entry);
    this.addXP(10);
    audio.play('build_place');
    this.logJournal(`Menambahkan ${def.name} ke dalam Rumah Utama.`, 'good');
    this.save();
    this._emit();
    return { ok: true, furniture: entry, message: `${def.name} diletakkan di rumah!` };
  }

  moveFurniture(uid, x, z, rot = null) {
    const h = this._ensureHome();
    const target = h.furniture.find((f) => f.uid === uid);
    if (!target) return { ok: false, message: 'Furnitur tidak ditemukan.' };
    this._pushHomeUndo();
    target.x = Number(x.toFixed(2));
    target.z = Number(z.toFixed(2));
    if (rot !== null && rot !== undefined) target.rot = Number(rot) || 0;
    audio.play('build_place');
    this.save();
    this._emit();
    return { ok: true, furniture: target, message: 'Posisi furnitur diperbarui.' };
  }

  removeFurniture(uid) {
    const h = this._ensureHome();
    const idx = h.furniture.findIndex((f) => f.uid === uid);
    if (idx === -1) return { ok: false, message: 'Furnitur tidak ditemukan.' };
    const f = h.furniture[idx];
    const essential = ['tempat_tidur', 'kompor_dapur', 'rak_simpan'];
    if (essential.includes(f.typeId) && h.furniture.filter((x) => x.typeId === f.typeId).length <= 1) {
      return { ok: false, message: `${FURNITURE_MAP[f.typeId]?.name || 'Perabot'} utama tidak bisa dihapus, cukup dipindahkan.` };
    }
    this._pushHomeUndo();
    const def = FURNITURE_MAP[f.typeId];
    const refund = Math.round((def?.cost || 12) * 0.6);
    h.furniture.splice(idx, 1);
    this.state.coins += refund;
    audio.play('build_remove');
    this.save();
    this._emit();
    return { ok: true, refund, message: `${def?.name || 'Furnitur'} dihapus (+${refund} koin).` };
  }

  undoHomeBuild() {
    const h = this._ensureHome();
    if (h.undoStack.length === 0) return { ok: false, message: 'Belum ada riwayat Undo.' };
    h.redoStack.push(cloneList(h.furniture));
    h.furniture = h.undoStack.pop();
    audio.play('build_rotate');
    this.save();
    this._emit();
    return { ok: true, message: 'Tata ruang dibatalkan (Undo).' };
  }

  redoHomeBuild() {
    const h = this._ensureHome();
    if (h.redoStack.length === 0) return { ok: false, message: 'Tidak ada aksi untuk Redo.' };
    h.undoStack.push(cloneList(h.furniture));
    h.furniture = h.redoStack.pop();
    audio.play('build_rotate');
    this.save();
    this._emit();
    return { ok: true, message: 'Tata ruang diterapkan ulang (Redo).' };
  }

  applyDesignTheme(themeId) {
    const theme = DESIGN_THEMES.find((t) => t.id === themeId);
    if (!theme) return { ok: false, message: 'Tema tidak ditemukan.' };
    const h = this._ensureHome();
    Object.assign(h, { theme: theme.id, ...theme.style });
    audio.play('build_rotate');
    this.logJournal(`Mengganti tema rumah menjadi ${theme.name}.`, 'info');
    this.save();
    this._emit();
    return { ok: true, theme, message: `Tema rumah berubah ke ${theme.name}!` };
  }

  updateHomeStyle(partial = {}) {
    const h = this._ensureHome();
    const allowed = ['wallColor', 'floorStyle', 'roofColor', 'doorColor', 'windowStyle', 'rugColor', 'lampWarmth'];
    allowed.forEach((k) => {
      if (partial[k] !== undefined) h[k] = partial[k];
    });
    audio.play('click');
    this.save();
    this._emit();
    return { ok: true, message: 'Tampilan rumah diperbarui.' };
  }

  startCooking(recipeId) {
    const recipe = COOKING_MAP[recipeId];
    if (!recipe) return { ok: false, message: 'Resep tidak ditemukan.' };
    if (!Array.isArray(this.state.cookingQueue)) this.state.cookingQueue = [];
    // Check ingredients from inventory + homeStorage
    const plan = [];
    for (const req of recipe.inputs) {
      let chosen = null;
      let totalHave = 0;
      for (const id of req.anyOf) {
        const invQ = this.state.inventory[id] || 0;
        if (invQ >= req.qty && !chosen) chosen = id;
        totalHave += invQ;
      }
      if (!chosen) {
        return { ok: false, message: `Bahan kurang: butuh ${req.label} di Tas.` };
      }
      plan.push({ id: chosen, qty: req.qty });
    }
    plan.forEach(({ id, qty }) => {
      this.state.inventory[id] = Math.max(0, (this.state.inventory[id] || 0) - qty);
    });
    const job = {
      id: `cook_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 4)}`,
      recipeId: recipe.id,
      outputId: recipe.outputId,
      name: recipe.name,
      icon: recipe.icon,
      duration: recipe.duration || 5,
      progress: 0,
      ready: false,
      xp: recipe.xp || 16
    };
    this.state.cookingQueue.push(job);
    const sfx = recipe.id.includes('sup') || recipe.id.includes('susu') ? 'cook_boil' : 'cook_sizzle';
    audio.play(sfx);
    this.save();
    this._emit();
    return { ok: true, job, message: `Memasak ${recipe.name}...` };
  }

  collectCookedMeal(jobId) {
    if (!Array.isArray(this.state.cookingQueue)) return { ok: false, message: 'Tidak ada masakan.' };
    const idx = this.state.cookingQueue.findIndex((j) => j.id === jobId);
    if (idx === -1) return { ok: false, message: 'Masakan tidak ditemukan.' };
    const job = this.state.cookingQueue[idx];
    if (!job.ready) return { ok: false, message: `${job.name} masih dimasak.` };
    this.state.cookingQueue.splice(idx, 1);
    this.state.inventory[job.outputId] = (this.state.inventory[job.outputId] || 0) + 1;
    this.addXP(job.xp || 16);
    audio.play('harvest');
    this.logJournal(`Mengambil hasil masakan: ${job.name}!`, 'good');
    this.save();
    this._emit();
    return { ok: true, outputId: job.outputId, message: `${job.name} masuk ke Tas!` };
  }

  eatFood(foodId) {
    const qty = this.state.inventory[foodId] || 0;
    const prod = PRODUCT_MAP[foodId];
    if (!prod || !prod.energyRestore) return { ok: false, message: 'Bukan makanan siap santap.' };
    if (qty <= 0) return { ok: false, message: 'Stok makanan habis.' };
    this.state.inventory[foodId] -= 1;
    this.state.playerEnergy = clamp((this.state.playerEnergy ?? 100) + prod.energyRestore, 0, 100);
    audio.play('feed');
    this.logJournal(`Menikmati ${prod.name}! Energi Peternak +${prod.energyRestore}.`, 'good');
    this.save();
    this._emit();
    return { ok: true, energy: this.state.playerEnergy, message: `Lezat! Energi Peternak +${prod.energyRestore} (${Math.round(this.state.playerEnergy)}%).` };
  }

  buyGrocery(itemId, qty = 1) {
    const g = MARKET_GROCERIES.find((x) => x.id === itemId);
    if (!g) return { ok: false, message: 'Bahan pasar tidak ditemukan.' };
    const total = g.cost * qty;
    if (this.state.coins < total) return { ok: false, message: 'Koin belum cukup.' };
    this.state.coins -= total;
    this.state.inventory[itemId] = (this.state.inventory[itemId] || 0) + qty;
    audio.play('coin');
    this.save();
    this._emit();
    return { ok: true, message: `Membeli ${qty}x ${g.name}!` };
  }

  depositToStorage(itemId, qty = 1) {
    const have = this.state.inventory[itemId] || 0;
    const move = Math.min(have, Math.max(1, qty));
    if (move <= 0) return { ok: false, message: 'Barang tidak ada di Tas.' };
    this.state.inventory[itemId] = have - move;
    this.state.homeStorage[itemId] = (this.state.homeStorage[itemId] || 0) + move;
    audio.play('pickup');
    this.save();
    this._emit();
    return { ok: true, message: `Menyimpan ${move}x barang ke Penyimpanan Rumah.` };
  }

  withdrawFromStorage(itemId, qty = 1) {
    const have = this.state.homeStorage[itemId] || 0;
    const move = Math.min(have, Math.max(1, qty));
    if (move <= 0) return { ok: false, message: 'Barang tidak ada di Penyimpanan.' };
    this.state.homeStorage[itemId] = have - move;
    if (this.state.homeStorage[itemId] <= 0) delete this.state.homeStorage[itemId];
    this.state.inventory[itemId] = (this.state.inventory[itemId] || 0) + move;
    audio.play('pickup');
    this.save();
    this._emit();
    return { ok: true, message: `Mengambil ${move}x barang ke Tas.` };
  }

  sleepInBed() {
    this.state.day += 1;
    this.state.dayProgress = 0.03; // Pagi cerah ~06:20
    this.state.playerEnergy = 100;
    const wState = this.state.world;
    const newSeasonIdx = Math.floor((this.state.day - 1) / 5) % SEASONS.length;
    wState.seasonIndex = newSeasonIdx;
    const season = SEASONS[newSeasonIdx] || SEASONS[0];
    wState.weather = pickWeightedWeather(season, wState.currentRegion);
    wState.weatherTimer = 60;
    // Pulihkan sedikit energi hewan saat malam berlalu
    this.state.animals.forEach((a) => {
      if (a.status !== 'dead') {
        a.energy = clamp((a.energy || 70) + 45);
        a.comfort = clamp((a.comfort || 70) + 12);
      }
    });
    // Percepat tanaman yang sudah disiram sedikit saat malam berganti
    (this.state.plots || []).forEach((p) => {
      if (p.state === 'planted' && p.cropId && p.watered) {
        p.growth = Math.min(1, p.growth + 0.35);
        if (p.growth >= 1) p.state = 'ready';
      }
    });
    this.logJournal(`Peternak tidur nyenyak. Selamat pagi Hari ke-${this.state.day}! Energi pulih 100%.`, 'good');
    audio.play('sleep_chime');
    if (this.callbacks.onWeatherChange) this.callbacks.onWeatherChange(wState.weather);
    if (this.callbacks.onSleepMorning) this.callbacks.onSleepMorning(this.state.day);
    this.save();
    this._emit();
    return { ok: true, day: this.state.day, energy: 100, message: `Selamat pagi Hari ke-${this.state.day}! Energi pulih 100%.` };
  }

  freshenUpInBath() {
    this.state.playerEnergy = clamp((this.state.playerEnergy ?? 100) + 30, 0, 100);
    audio.play('water');
    this.logJournal('Peternak membersihkan diri di kamar mandi (+30 energi).', 'info');
    this.save();
    this._emit();
    return { ok: true, energy: this.state.playerEnergy, message: `Segar kembali! Energi +30 (${Math.round(this.state.playerEnergy)}%).` };
  }
}

import {
  LEVELS,
  INITIAL_ANIMALS,
  ADOPTABLE_ANIMALS,
  ITEM_MAP,
  SPECIES_INFO,
  TRAIT_KEYS,
  growthInfo
} from '../data/content.js';
import { DEFAULT_CHARACTER } from '../scene/CharacterModel.js';
import { audio, DEFAULT_AUDIO_SETTINGS } from './AudioManager.js';

const STORAGE_KEY = 'lestari_ternak_3d_v1';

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

const DAY_SECONDS = 95;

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

function makeInitialState() {
  return {
    schemaVersion: 2,
    started: false,
    level: 1,
    xp: 0,
    coins: 95,
    day: 1,
    dayProgress: 0,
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
    literacy: {
      membacaSkor: 0,
      menyimakSkor: 0,
      kosakataDikuasai: [],
      ceritaSelesai: 0
    },
    journal: [
      {
        day: 1,
        type: 'info',
        text: 'Selamat datang, Peternak! Rawat seluruh ternak di peternakanmu dengan penuh kasih sayang serta baca setiap label pakan dengan teliti.'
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
      if (!parsed.schemaVersion || parsed.schemaVersion < 2) {
        parsed.inventory = parsed.inventory || {};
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
        parsed.schemaVersion = 2;
      }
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

  learnVocab(word, meaning) {
    if (!word) return;
    const exists = this.state.literacy.kosakataDikuasai.some((e) => e.word.toLowerCase() === word.toLowerCase());
    if (!exists) {
      this.state.literacy.kosakataDikuasai.push({ word, meaning });
    }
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
        this.logJournal(`Naik level menjadi ${next.title} (${next.psychStage})! Bonus +40 koin.`, 'levelup');
      } else {
        break;
      }
    }
    if (leveledUpTo && this.callbacks.onLevelUp) {
      audio.play('levelup');
      this.callbacks.onLevelUp(leveledUpTo);
    }
  }

  _tick(dt) {
    if (!this.state.started || this.paused || this.modalOpen) return;

    this.state.dayProgress += dt / 95;
    if (this.state.dayProgress >= 1) {
      this.state.dayProgress = 0;
      this.state.day += 1;
      this.logJournal(`Hari ke-${this.state.day} dimulai di peternakan Nusantara.`, 'info');
    }

    let changed = false;
    this.state.animals.forEach((a) => {
      if (a.status === 'dead') return;
      changed = true;

      // Gentle decay so Peternak can explore, read & listen calmly
      a.hunger = clamp(a.hunger - 0.14 * dt);
      a.hydration = clamp(a.hydration - 0.16 * dt);
      a.calmness = clamp(a.calmness - 0.1 * dt);

      // --- Fase 2: pertumbuhan, energi, kebersihan, berat, kenyamanan ---
      const growMult = a.hunger > 35 && a.hydration > 35 && a.health > 40 ? 1 : 0.35;
      a.ageDays += (dt / DAY_SECONDS) * growMult;
      const sleeping = a.activity === 'sleep';
      a.energy = clamp(a.energy + (sleeping ? 0.55 : -0.05) * dt);
      a.cleanliness = clamp(a.cleanliness - (sleeping ? 0.02 : 0.045) * dt);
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
            a.harvestProgress += 0.024 * dt;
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
    this.addPsych({ empati: 4, regulasiEmosi: 3 });
    this.addXP(12);
    this.logJournal(`Peternak menenangkan dan mengelus ${animal.name} dengan lembut.`, 'good');
    audio.play('pet');
    audio.playAnimalSound(animal.species, { distance: 1, growthT: growthInfo(animal).t });
    if (this.callbacks.onCareEffect) this.callbacks.onCareEffect(animal.id, 'heart');
    this.save();
    this._emit();
    return `${animal.name} tampak senang dan lebih tenang! (+Empati, +12 XP)`;
  }

  cleanCoop(animalId) {
    const animal = this.state.animals.find((a) => a.id === animalId);
    if (!animal || animal.status === 'dead') return null;
    animal.calmness = clamp(animal.calmness + 15);
    animal.health = clamp(animal.health + 8);
    animal.cleanliness = clamp(animal.cleanliness + 22);
    this._hist(animal, 'Area kandang dibersihkan.');
    this.state.missions.caredFirst = true;
    this.addPsych({ ketelitian: 4 });
    this.addXP(14);
    this.logJournal(`Peternak membersihkan area kandang ${animal.name} hingga higienis.`, 'good');
    audio.play('water');
    if (this.callbacks.onCareEffect) this.callbacks.onCareEffect(animal.id, 'heal');
    this.save();
    this._emit();
    return `Kandang ${animal.name} bersih & sehat! (+Ketelitian, +14 XP)`;
  }

  harvestProduce(animalId) {
    const animal = this.state.animals.find((a) => a.id === animalId);
    if (!animal || animal.status === 'dead' || !animal.harvestReady) return null;
    const info = SPECIES_INFO[animal.species];
    animal.harvestReady = false;
    animal.harvestProgress = 0;
    this._hist(animal, `Panen ${info.produceName}.`);
    this.state.coins += info.produceValue;
    this.state.stats.harvestCount += 1;
    this.addXP(20);
    this.logJournal(`Panen ${info.produceName} dari ${animal.name}: +${info.produceValue} koin!`, 'good');
    audio.play('harvest');
    if (this.callbacks.onCareEffect) this.callbacks.onCareEffect(animal.id, 'levelup');
    this.save();
    this._emit();
    return `Berhasil memanen ${info.produceName}! (+${info.produceValue} koin, +20 XP)`;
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
    this.addPsych({ ketelitian: 3, empati: 2 });
    this.addXP(12);
    this.logJournal('Memetik 1 Rumput Gajah Muda dan 1 Jagung Pipil Kering segar dari Perkebunan Hijauan!', 'good');
    audio.play('feed');
    this.save();
    this._emit();
    return { ok: true, message: 'Berhasil memetik +1 Rumput Gajah Muda & +1 Jagung Pipil Kering! (+12 XP)' };
  }

  getActiveMission() {
    if (!this.state.missions.caredFirst) {
      return 'Misi 1: Gerakkan Peternak mendekati hewan ternak di kandang untuk merawat, mengelus, & memberi pakan aman.';
    }
    if (!this.state.missions.playedMiniGame) {
      return 'Misi 2: Buka tombol Mini-Game untuk mengasah literasi membaca, menyimak audio, dan psikologi.';
    }
    if (!this.state.missions.checkedJournal) {
      return 'Misi 3: Buka Psikologi & Literasi untuk melihat perkembangan 4 dimensi psikologimu!';
    }
    const poisoned = this.state.animals.find((a) => a.status === 'poisoned');
    if (poisoned) {
      return `DARURAT: ${poisoned.name} mengalami keracunan! Segera obati dengan Arang Aktif & Oralit.`;
    }
    const harvest = this.state.animals.find((a) => a.harvestReady && a.status !== 'dead');
    if (harvest) {
      return `${harvest.name} siap dipanen hasilnya! Ketuk untuk mengumpulkan koin dan XP.`;
    }
    return `Terus jaga kesehatan ternak & tingkatkan level menuju ${this.getNextLevelInfo()?.title || 'Maestro Peternak Nusantara'}!`;
  }
}

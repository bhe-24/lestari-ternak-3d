// Web Audio Engine — Lestari Ternak 3D (Fase 2)
// Catatan jujur (PLACEHOLDER AUDIO DSP):
// - Seluruh efek suara hewan, interaksi, dan lingkungan saat ini dirender sekali saat boot/unlock
//   menjadi AudioBuffer PCM lokal (DSP sintetis berformat formant/filtered noise, 22050 Hz, offline).
// - TIDAK menggunakan TTS untuk suara hewan maupun suara lingkungan, dan TIDAK memuat file jaringan berulang.
// - Struktur AudioBuffer bank (this.buffers) dirancang siap diganti langsung (drop-in) dengan rekaman
//   asli .ogg/.mp3 ketika aset audio final tersedia.
// - Narasi literasi Bahasa Indonesia (speakIndonesian) tetap memakai AndroidBridge TTS / Web Speech API.

export const DEFAULT_AUDIO_SETTINGS = {
  master: 0.85,
  music: 0.35,
  sfx: 0.85,
  ambient: 0.55,
  voice: 0.9,
  muted: {
    master: false,
    music: false,
    sfx: false,
    ambient: false,
    voice: false
  }
};

const SR = 22050;
const MAX_VOICES = 18;
const MAX_SPATIAL_DIST = 26;

function clamp(v, min = 0, max = 1) {
  return Math.max(min, Math.min(max, v));
}

function cloneAudioSettings(cfg = {}) {
  return {
    master: clamp(cfg.master ?? DEFAULT_AUDIO_SETTINGS.master, 0, 1),
    music: clamp(cfg.music ?? DEFAULT_AUDIO_SETTINGS.music, 0, 1),
    sfx: clamp(cfg.sfx ?? DEFAULT_AUDIO_SETTINGS.sfx, 0, 1),
    ambient: clamp(cfg.ambient ?? DEFAULT_AUDIO_SETTINGS.ambient, 0, 1),
    voice: clamp(cfg.voice ?? DEFAULT_AUDIO_SETTINGS.voice, 0, 1),
    muted: {
      master: !!cfg.muted?.master,
      music: !!cfg.muted?.music,
      sfx: !!cfg.muted?.sfx,
      ambient: !!cfg.muted?.ambient,
      voice: !!cfg.muted?.voice
    }
  };
}

// Helper DSP ringan untuk membangkitkan AudioBuffer PCM yang hangat & tidak kasar
function makeBuf(ctx, seconds, renderFn) {
  const len = Math.max(1, Math.floor(SR * seconds));
  const buf = ctx.createBuffer(1, len, SR);
  const data = buf.getChannelData(0);
  renderFn(data, len);
  let peak = 0;
  for (let i = 0; i < len; i++) {
    const a = Math.abs(data[i]);
    if (a > peak) peak = a;
  }
  if (peak > 0.92) {
    const k = 0.88 / peak;
    for (let i = 0; i < len; i++) data[i] *= k;
  }
  return buf;
}

function envADSR(t, dur, a = 0.015, d = 0.05, s = 0.7, r = 0.08) {
  if (t < 0 || t > dur) return 0;
  if (t < a) return t / Math.max(0.001, a);
  if (t < a + d) return 1 - ((t - a) / Math.max(0.001, d)) * (1 - s);
  if (t > dur - r) return Math.max(0, (dur - t) / Math.max(0.001, r)) * s;
  return s;
}

function lpFilter(data, alpha) {
  let y = 0;
  for (let i = 0; i < data.length; i++) {
    y += alpha * (data[i] - y);
    data[i] = y;
  }
}

function bpState(fc, q) {
  const w = (2 * Math.PI * fc) / SR;
  const sn = Math.sin(w);
  const cs = Math.cos(w);
  const alpha = sn / (2 * q);
  const b0 = alpha;
  const b2 = -alpha;
  const a0 = 1 + alpha;
  const a1 = -2 * cs;
  const a2 = 1 - alpha;
  return { b0: b0 / a0, b2: b2 / a0, a1: a1 / a0, a2: a2 / a0, x1: 0, x2: 0, y1: 0, y2: 0 };
}

function bpStep(f, x) {
  const y = f.b0 * x + f.b2 * f.x2 - f.a1 * f.y1 - f.a2 * f.y2;
  f.x2 = f.x1;
  f.x1 = x;
  f.y2 = f.y1;
  f.y1 = y;
  return y;
}

function seededRand(seed = 12345) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

class AudioManager {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.musicGain = null;
    this.sfxGain = null;
    this.ambientGain = null;
    this.voiceGain = null;
    this.waterGain = null;
    this.windGain = null;
    this.rainGain = null;

    this.settings = cloneAudioSettings();
    this.buffers = new Map();
    this.activeVoices = [];
    this.listener = { x: 0, z: 0, yaw: 0 };
    this._unlocked = false;
    this._ambStarted = false;
    this._birdTimer = null;
    this._musicTimer = null;
    this._musicStep = 0;
    this._indoorMode = false;
    this._lastWeather = 'cerah';
    this._lastWaterDist = 30;

    this.isSpeaking = false;
    this._speakingListeners = new Set();
    this._fallbackTimer = null;

    // Hook for Android native TTS completion callback
    if (typeof window !== 'undefined') {
      window.__onAndroidTtsState = (speaking) => {
        this._setSpeaking(!!speaking);
      };
    }

    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', () => {
        if (!this.ctx) return;
        if (document.hidden) {
          this.ctx.suspend().catch(() => {});
        } else if (this._unlocked) {
          this.ctx.resume().catch(() => {});
        }
      });
    }
  }

  // Compatibility shims for existing code referencing audio.sfxMuted / audio.voiceMuted
  get sfxMuted() {
    return this.settings.muted.sfx;
  }
  set sfxMuted(v) {
    this.settings.muted.sfx = !!v;
    this._syncGains();
  }
  get voiceMuted() {
    return this.settings.muted.voice;
  }
  set voiceMuted(v) {
    this.settings.muted.voice = !!v;
    if (this.settings.muted.voice) this.stopSpeaking();
  }

  getSettings() {
    return cloneAudioSettings(this.settings);
  }

  applySettings(cfg = {}) {
    this.settings = cloneAudioSettings({
      ...this.settings,
      ...cfg,
      muted: { ...this.settings.muted, ...(cfg.muted || {}) }
    });
    if (this.settings.muted.voice) this.stopSpeaking();
    this._syncGains();
  }

  _syncGains() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const s = this.settings;
    const m = s.muted;
    const ambScale = this._indoorMode ? 0.22 : 0.52;
    this.masterGain.gain.setTargetAtTime(m.master ? 0 : s.master, now, 0.04);
    this.musicGain.gain.setTargetAtTime(m.music ? 0 : s.music * 0.48, now, 0.06);
    this.sfxGain.gain.setTargetAtTime(m.sfx ? 0 : s.sfx, now, 0.04);
    this.ambientGain.gain.setTargetAtTime(m.ambient ? 0 : s.ambient * ambScale, now, 0.14);
    if (this.voiceGain) {
      this.voiceGain.gain.setTargetAtTime(m.voice ? 0 : s.voice * 0.9, now, 0.04);
    }
  }

  onSpeakingChange(fn) {
    this._speakingListeners.add(fn);
    return () => this._speakingListeners.delete(fn);
  }

  _setSpeaking(flag) {
    this.isSpeaking = flag;
    this._speakingListeners.forEach((fn) => fn(flag));
  }

  unlock() {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) {
        try {
          this.ctx = new AC();
        } catch {
          this.ctx = null;
          return;
        }
      } else {
        return;
      }

      this.masterGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();
      this.ambientGain = this.ctx.createGain();
      this.voiceGain = this.ctx.createGain();

      this.musicGain.connect(this.masterGain);
      this.sfxGain.connect(this.masterGain);
      this.ambientGain.connect(this.masterGain);
      this.voiceGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);

      this._preloadBuffers();
      this._syncGains();
    }

    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    this._unlocked = true;
    this._startAmbienceAndMusic();
    this.setWeatherAudio(this._lastWeather);
    this.setWaterProximity(this._lastWaterDist);
  }

  _preloadBuffers() {
    const ctx = this.ctx;
    if (!ctx || this.buffers.size > 0) return;

    // ===== 8 SUARA HEWAN (PLACEHOLDER DSP FORMANT, NON-TTS) =====
    // Ayam: tiga kokokan cepat ceria
    this.buffers.set('animal_ayam', makeBuf(ctx, 0.48, (d, n) => {
      const pulses = [[0.0, 0.09, 590, 860], [0.14, 0.1, 680, 480], [0.29, 0.11, 740, 1020]];
      const f1 = bpState(1100, 3.2);
      for (let i = 0; i < n; i++) {
        const t = i / SR;
        let v = 0;
        for (const [st, dur, fA, fB] of pulses) {
          if (t >= st && t < st + dur) {
            const lt = (t - st) / dur;
            const f = fA + (fB - fA) * lt;
            const ph = 2 * Math.PI * (fA * (t - st) + 0.5 * (fB - fA) * (t - st) * lt);
            const raw = Math.sin(ph) * 0.65 + Math.sin(ph * 2) * 0.35 + Math.sin(ph * 3) * 0.2;
            v += bpStep(f1, raw) * envADSR(t - st, dur, 0.008, 0.02, 0.7, 0.03);
          }
        }
        d[i] = v * 0.75;
      }
    }));

    // Sapi: lenguhan hangat rendah-tengah
    this.buffers.set('animal_sapi', makeBuf(ctx, 0.78, (d, n) => {
      const f1 = bpState(340, 2.4);
      const f2 = bpState(720, 3.0);
      let ph = 0;
      for (let i = 0; i < n; i++) {
        const t = i / SR;
        const p = t / 0.78;
        const freq = 132 + Math.sin(Math.min(1, p * 1.4) * Math.PI) * 32 - p * 26 + Math.sin(t * 28) * 2.5;
        ph += (2 * Math.PI * freq) / SR;
        const glottal = (Math.sin(ph) + 0.55 * Math.sin(ph * 2) + 0.32 * Math.sin(ph * 3) + 0.2 * Math.sin(ph * 4)) * 0.45;
        const e = envADSR(t, 0.78, 0.08, 0.12, 0.85, 0.22);
        d[i] = (bpStep(f1, glottal) * 0.9 + bpStep(f2, glottal) * 0.55) * e;
      }
    }));

    // Kerbau: geraman/lenguhan dalam dan beresonansi
    this.buffers.set('animal_kerbau', makeBuf(ctx, 0.85, (d, n) => {
      const f1 = bpState(230, 2.2);
      const f2 = bpState(520, 2.8);
      let ph = 0;
      for (let i = 0; i < n; i++) {
        const t = i / SR;
        const p = t / 0.85;
        const freq = 96 + Math.sin(p * Math.PI) * 16 - p * 22 + Math.sin(t * 20) * 2.2;
        ph += (2 * Math.PI * freq) / SR;
        const raw = (Math.sin(ph) + 0.65 * Math.sin(ph * 2) + 0.4 * Math.sin(ph * 3) + 0.25 * Math.sin(ph * 5)) * 0.42;
        const e = envADSR(t, 0.85, 0.09, 0.14, 0.82, 0.24);
        d[i] = (bpStep(f1, raw) * 1.0 + bpStep(f2, raw) * 0.48) * e;
      }
    }));

    // Kambing: embikan dengan vibrato cepat khas nasal
    this.buffers.set('animal_kambing', makeBuf(ctx, 0.56, (d, n) => {
      const f1 = bpState(920, 3.0);
      const f2 = bpState(1750, 3.5);
      let ph = 0;
      for (let i = 0; i < n; i++) {
        const t = i / SR;
        const freq = 278 + Math.sin(t * 65) * 18 - (t / 0.56) * 24;
        ph += (2 * Math.PI * freq) / SR;
        const trem = 0.65 + 0.35 * Math.sin(t * 62);
        const raw = (Math.sin(ph) + 0.6 * Math.sin(ph * 2) + 0.4 * Math.sin(ph * 3) + 0.28 * Math.sin(ph * 4)) * 0.36 * trem;
        const e = envADSR(t, 0.56, 0.03, 0.06, 0.82, 0.14);
        d[i] = (bpStep(f1, raw) * 0.9 + bpStep(f2, raw) * 0.45) * e;
      }
    }));

    // Bebek: dua kwek sengau ceria
    this.buffers.set('animal_bebek', makeBuf(ctx, 0.46, (d, n) => {
      const f1 = bpState(1350, 4.2);
      const f2 = bpState(780, 2.5);
      const q = [[0.0, 0.14], [0.2, 0.17]];
      const rng = seededRand(88);
      for (let i = 0; i < n; i++) {
        const t = i / SR;
        let v = 0;
        for (const [st, dur] of q) {
          if (t >= st && t < st + dur) {
            const lt = (t - st) / dur;
            const freq = 310 - lt * 75;
            const ph = 2 * Math.PI * freq * (t - st);
            const raw = (Math.sin(ph) + 0.7 * Math.sin(ph * 2) + 0.5 * Math.sin(ph * 3) + (rng() - 0.5) * 0.28) * 0.4;
            const e = envADSR(t - st, dur, 0.012, 0.03, 0.85, 0.045);
            v += (bpStep(f1, raw) * 0.8 + bpStep(f2, raw) * 0.55) * e;
          }
        }
        d[i] = v * 0.9;
      }
    }));

    // Domba: embikan lembut dan bulat
    this.buffers.set('animal_domba', makeBuf(ctx, 0.62, (d, n) => {
      const f1 = bpState(680, 2.6);
      const f2 = bpState(1320, 3.0);
      let ph = 0;
      for (let i = 0; i < n; i++) {
        const t = i / SR;
        const freq = 205 + Math.sin(t * 44) * 10 - (t / 0.62) * 18;
        ph += (2 * Math.PI * freq) / SR;
        const trem = 0.72 + 0.28 * Math.sin(t * 42);
        const raw = (Math.sin(ph) + 0.55 * Math.sin(ph * 2) + 0.3 * Math.sin(ph * 3)) * 0.42 * trem;
        const e = envADSR(t, 0.62, 0.05, 0.08, 0.82, 0.16);
        d[i] = (bpStep(f1, raw) * 0.9 + bpStep(f2, raw) * 0.42) * e;
      }
    }));

    // Kelinci: cit-cit mungil lembut + dengus singkat
    this.buffers.set('animal_kelinci', makeBuf(ctx, 0.28, (d, n) => {
      const rng = seededRand(41);
      const chirps = [[0.0, 0.08, 1280, 1760], [0.12, 0.09, 1460, 1980]];
      for (let i = 0; i < n; i++) {
        const t = i / SR;
        let v = 0;
        for (const [st, dur, fA, fB] of chirps) {
          if (t >= st && t < st + dur) {
            const lt = (t - st) / dur;
            const ph = 2 * Math.PI * (fA * (t - st) + 0.5 * (fB - fA) * (t - st) * lt);
            v += Math.sin(ph) * envADSR(t - st, dur, 0.01, 0.02, 0.55, 0.03) * 0.32;
          }
        }
        v += (rng() - 0.5) * 0.06 * envADSR(t, 0.28, 0.01, 0.05, 0.3, 0.08);
        d[i] = v;
      }
    }));

    // Kuda: ringkikan turun bergelombang
    this.buffers.set('animal_kuda', makeBuf(ctx, 0.82, (d, n) => {
      const f1 = bpState(1150, 3.2);
      const f2 = bpState(2100, 4.0);
      let ph = 0;
      for (let i = 0; i < n; i++) {
        const t = i / SR;
        const p = t / 0.82;
        const freq = 660 - p * 310 + Math.sin(t * 52) * 32 * (1 - p * 0.45);
        ph += (2 * Math.PI * freq) / SR;
        const trem = 0.65 + 0.35 * Math.sin(t * 48);
        const raw = (Math.sin(ph) + 0.55 * Math.sin(ph * 2) + 0.35 * Math.sin(ph * 3)) * 0.38 * trem;
        const e = envADSR(t, 0.82, 0.04, 0.1, 0.78, 0.22);
        d[i] = (bpStep(f1, raw) * 0.85 + bpStep(f2, raw) * 0.45) * e;
      }
    }));

    // ===== EFEK INTERAKSI & LANGKAH KAKI =====
    this.buffers.set('click', makeBuf(ctx, 0.075, (d, n) => {
      for (let i = 0; i < n; i++) {
        const t = i / SR;
        const f = 540 + (t / 0.075) * 140;
        d[i] = Math.sin(2 * Math.PI * f * t) * envADSR(t, 0.075, 0.004, 0.02, 0.4, 0.03) * 0.26;
      }
    }));

    this.buffers.set('feed', makeBuf(ctx, 0.36, (d, n) => {
      const rng = seededRand(99);
      const bursts = [0.0, 0.1, 0.2];
      for (let i = 0; i < n; i++) {
        const t = i / SR;
        let v = 0;
        for (const st of bursts) {
          if (t >= st && t < st + 0.065) {
            v += (rng() - 0.5) * 0.45 * envADSR(t - st, 0.065, 0.004, 0.02, 0.3, 0.03);
          }
        }
        if (t >= 0.18) {
          v += Math.sin(2 * Math.PI * (523 + (t - 0.18) * 600) * t) * envADSR(t - 0.18, 0.16, 0.01, 0.03, 0.5, 0.06) * 0.24;
        }
        d[i] = v;
      }
      lpFilter(d, 0.38);
    }));

    this.buffers.set('water', makeBuf(ctx, 0.34, (d, n) => {
      const drops = [[0.0, 0.12, 420, 920], [0.1, 0.13, 520, 1080], [0.2, 0.12, 620, 1180]];
      for (let i = 0; i < n; i++) {
        const t = i / SR;
        let v = 0;
        for (const [st, dur, fA, fB] of drops) {
          if (t >= st && t < st + dur) {
            const lt = (t - st) / dur;
            const ph = 2 * Math.PI * (fA * (t - st) + 0.5 * (fB - fA) * (t - st) * lt);
            v += Math.sin(ph) * envADSR(t - st, dur, 0.01, 0.02, 0.6, 0.04) * 0.24;
          }
        }
        d[i] = v;
      }
    }));

    this.buffers.set('pet', makeBuf(ctx, 0.36, (d, n) => {
      const rng = seededRand(12);
      for (let i = 0; i < n; i++) {
        const t = i / SR;
        const n1 = t < 0.2 ? Math.sin(2 * Math.PI * 523.25 * t) * envADSR(t, 0.2, 0.02, 0.04, 0.5, 0.1) : 0;
        const n2 = t >= 0.1 ? Math.sin(2 * Math.PI * 659.25 * (t - 0.1)) * envADSR(t - 0.1, 0.24, 0.02, 0.05, 0.45, 0.12) : 0;
        const soft = (rng() - 0.5) * 0.09 * envADSR(t, 0.26, 0.03, 0.05, 0.3, 0.1);
        d[i] = (n1 + n2) * 0.22 + soft;
      }
      lpFilter(d, 0.45);
    }));

    this.buffers.set('groom', makeBuf(ctx, 0.42, (d, n) => {
      const rng = seededRand(77);
      const bp = bpState(1800, 1.8);
      for (let i = 0; i < n; i++) {
        const t = i / SR;
        let sw = 0;
        if (t < 0.18) sw = envADSR(t, 0.18, 0.03, 0.03, 0.7, 0.05);
        else if (t >= 0.2 && t < 0.39) sw = envADSR(t - 0.2, 0.19, 0.03, 0.03, 0.7, 0.05);
        d[i] = bpStep(bp, (rng() - 0.5) * 0.9) * sw * 0.55;
      }
    }));

    this.buffers.set('heal', makeBuf(ctx, 0.58, (d, n) => {
      const notes = [[0.0, 0.22, 523.25], [0.12, 0.22, 659.25], [0.24, 0.32, 783.99]];
      for (let i = 0; i < n; i++) {
        const t = i / SR;
        let v = 0;
        for (const [st, dur, f] of notes) {
          if (t >= st && t < st + dur) {
            v += Math.sin(2 * Math.PI * f * (t - st)) * envADSR(t - st, dur, 0.015, 0.05, 0.65, 0.1) * 0.24;
          }
        }
        d[i] = v;
      }
    }));

    this.buffers.set('harvest', makeBuf(ctx, 0.55, (d, n) => {
      const notes = [[0.0, 0.16, 587.33], [0.09, 0.16, 783.99], [0.18, 0.32, 1046.5]];
      for (let i = 0; i < n; i++) {
        const t = i / SR;
        let v = 0;
        for (const [st, dur, f] of notes) {
          if (t >= st && t < st + dur) {
            v += (Math.sin(2 * Math.PI * f * (t - st)) + 0.25 * Math.sin(4 * Math.PI * f * (t - st))) * envADSR(t - st, dur, 0.01, 0.04, 0.6, 0.12) * 0.22;
          }
        }
        d[i] = v;
      }
    }));

    this.buffers.set('coin', makeBuf(ctx, 0.32, (d, n) => {
      for (let i = 0; i < n; i++) {
        const t = i / SR;
        const n1 = t < 0.15 ? Math.sin(2 * Math.PI * 987.77 * t) * envADSR(t, 0.15, 0.005, 0.03, 0.5, 0.07) : 0;
        const n2 = t >= 0.08 ? Math.sin(2 * Math.PI * 1318.5 * (t - 0.08)) * envADSR(t - 0.08, 0.22, 0.005, 0.04, 0.45, 0.1) : 0;
        d[i] = (n1 + n2) * 0.24;
      }
    }));

    this.buffers.set('poison', makeBuf(ctx, 0.52, (d, n) => {
      for (let i = 0; i < n; i++) {
        const t = i / SR;
        const f = t < 0.24 ? 380 - (t / 0.24) * 160 : 320 - ((t - 0.24) / 0.28) * 160;
        const wave = Math.sin(2 * Math.PI * f * t) + 0.45 * Math.sin(2 * Math.PI * f * 1.41 * t);
        d[i] = wave * envADSR(t, 0.52, 0.015, 0.05, 0.7, 0.14) * 0.24;
      }
      lpFilter(d, 0.32);
    }));

    this.buffers.set('death', makeBuf(ctx, 1.1, (d, n) => {
      for (let i = 0; i < n; i++) {
        const t = i / SR;
        const n1 = t < 0.55 ? Math.sin(2 * Math.PI * (260 - t * 110) * t) * envADSR(t, 0.55, 0.04, 0.1, 0.65, 0.22) : 0;
        const n2 = t >= 0.4 ? Math.sin(2 * Math.PI * (200 - (t - 0.4) * 90) * (t - 0.4)) * envADSR(t - 0.4, 0.68, 0.04, 0.1, 0.6, 0.28) : 0;
        d[i] = (n1 + n2) * 0.24;
      }
    }));

    this.buffers.set('levelup', makeBuf(ctx, 0.85, (d, n) => {
      const notes = [[0.0, 0.18, 523.25], [0.12, 0.18, 659.25], [0.24, 0.18, 783.99], [0.36, 0.46, 1046.5]];
      for (let i = 0; i < n; i++) {
        const t = i / SR;
        let v = 0;
        for (const [st, dur, f] of notes) {
          if (t >= st && t < st + dur) {
            v += (Math.sin(2 * Math.PI * f * (t - st)) + 0.2 * Math.sin(4 * Math.PI * f * (t - st))) * envADSR(t - st, dur, 0.01, 0.04, 0.65, 0.14) * 0.25;
          }
        }
        d[i] = v;
      }
    }));

    this.buffers.set('correct', makeBuf(ctx, 0.34, (d, n) => {
      for (let i = 0; i < n; i++) {
        const t = i / SR;
        const a = t < 0.14 ? Math.sin(2 * Math.PI * 587.33 * t) * envADSR(t, 0.14, 0.008, 0.03, 0.6, 0.05) : 0;
        const b = t >= 0.09 ? Math.sin(2 * Math.PI * 880 * (t - 0.09)) * envADSR(t - 0.09, 0.24, 0.008, 0.04, 0.55, 0.1) : 0;
        d[i] = (a + b) * 0.24;
      }
    }));

    this.buffers.set('wrong', makeBuf(ctx, 0.24, (d, n) => {
      for (let i = 0; i < n; i++) {
        const t = i / SR;
        const f = 250 - (t / 0.24) * 65;
        d[i] = (Math.sin(2 * Math.PI * f * t) + 0.3 * Math.sin(4 * Math.PI * f * t)) * envADSR(t, 0.24, 0.01, 0.04, 0.65, 0.08) * 0.22;
      }
      lpFilter(d, 0.3);
    }));

    this.buffers.set('jump', makeBuf(ctx, 0.16, (d, n) => {
      for (let i = 0; i < n; i++) {
        const t = i / SR;
        const lt = t / 0.16;
        const ph = 2 * Math.PI * (240 * t + 0.5 * 300 * t * lt);
        d[i] = Math.sin(ph) * envADSR(t, 0.16, 0.01, 0.03, 0.5, 0.06) * 0.2;
      }
    }));

    this.buffers.set('door', makeBuf(ctx, 0.28, (d, n) => {
      const rng = seededRand(21);
      for (let i = 0; i < n; i++) {
        const t = i / SR;
        const thump = Math.sin(2 * Math.PI * 120 * t) * envADSR(t, 0.12, 0.005, 0.03, 0.3, 0.05) * 0.3;
        const creak = Math.sin(2 * Math.PI * (320 + Math.sin(t * 25) * 35) * t) * envADSR(t, 0.25, 0.04, 0.05, 0.4, 0.1) * 0.1;
        d[i] = thump + creak + (rng() - 0.5) * 0.04 * envADSR(t, 0.1, 0.01, 0.02, 0.2, 0.04);
      }
    }));

    this.buffers.set('pickup', makeBuf(ctx, 0.18, (d, n) => {
      for (let i = 0; i < n; i++) {
        const t = i / SR;
        const f = 440 + (t / 0.18) * 360;
        d[i] = Math.sin(2 * Math.PI * f * t) * envADSR(t, 0.18, 0.008, 0.03, 0.55, 0.07) * 0.22;
      }
    }));

    this.buffers.set('tool', makeBuf(ctx, 0.2, (d, n) => {
      const rng = seededRand(55);
      for (let i = 0; i < n; i++) {
        const t = i / SR;
        const clank = Math.sin(2 * Math.PI * 260 * t) * envADSR(t, 0.15, 0.004, 0.03, 0.25, 0.06) * 0.25;
        d[i] = clank + (rng() - 0.5) * 0.22 * envADSR(t, 0.12, 0.005, 0.02, 0.3, 0.05);
      }
      lpFilter(d, 0.35);
    }));

    this.buffers.set('footstep_grass', makeBuf(ctx, 0.11, (d, n) => {
      const rng = seededRand(303);
      const bp = bpState(1250, 1.3);
      for (let i = 0; i < n; i++) {
        const t = i / SR;
        d[i] = bpStep(bp, (rng() - 0.5) * 0.7) * envADSR(t, 0.11, 0.008, 0.03, 0.25, 0.05) * 0.32;
      }
    }));

    this.buffers.set('footstep_dirt', makeBuf(ctx, 0.11, (d, n) => {
      const rng = seededRand(404);
      const bp = bpState(680, 1.2);
      for (let i = 0; i < n; i++) {
        const t = i / SR;
        const thud = Math.sin(2 * Math.PI * 105 * t) * envADSR(t, 0.08, 0.004, 0.02, 0.2, 0.04) * 0.18;
        d[i] = thud + bpStep(bp, (rng() - 0.5) * 0.7) * envADSR(t, 0.11, 0.006, 0.025, 0.28, 0.05) * 0.28;
      }
    }));

    this.buffers.set('footstep_wood', makeBuf(ctx, 0.11, (d, n) => {
      for (let i = 0; i < n; i++) {
        const t = i / SR;
        const tap = Math.sin(2 * Math.PI * 220 * t) * 0.24 + Math.sin(2 * Math.PI * 410 * t) * 0.14;
        d[i] = tap * envADSR(t, 0.1, 0.003, 0.02, 0.22, 0.04);
      }
    }));

    // ===== AMBIENT LINGKUNGAN (LOOP SEAMLESS, PLACEHOLDER DSP) =====
    const crossfadeLoop = (arr, fadeLen) => {
      for (let i = 0; i < fadeLen; i++) {
        const a = i / fadeLen;
        const endIdx = arr.length - fadeLen + i;
        arr[i] = arr[i] * a + arr[endIdx] * (1 - a);
      }
    };

    this.buffers.set('amb_wind', makeBuf(ctx, 4.0, (d, n) => {
      const rng = seededRand(707);
      let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < n; i++) {
        const w = rng() - 0.5;
        b0 = 0.99 * b0 + w * 0.05;
        b1 = 0.96 * b1 + w * 0.08;
        b2 = 0.85 * b2 + w * 0.12;
        const gust = 0.55 + 0.45 * Math.sin((2 * Math.PI * i) / n * 2);
        d[i] = (b0 + b1 + b2 * 0.4) * gust * 0.45;
      }
      lpFilter(d, 0.12);
      crossfadeLoop(d, Math.floor(SR * 0.35));
    }));

    this.buffers.set('amb_water', makeBuf(ctx, 3.0, (d, n) => {
      const rng = seededRand(909);
      const bp = bpState(780, 1.4);
      for (let i = 0; i < n; i++) {
        const mod = 0.65 + 0.35 * Math.sin((2 * Math.PI * i) / n * 5);
        d[i] = bpStep(bp, (rng() - 0.5) * 0.8) * mod * 0.35;
      }
      crossfadeLoop(d, Math.floor(SR * 0.3));
    }));

    this.buffers.set('amb_bird', makeBuf(ctx, 0.45, (d, n) => {
      const notes = [[0.0, 0.12, 2200, 2950], [0.18, 0.14, 2400, 3150]];
      for (let i = 0; i < n; i++) {
        const t = i / SR;
        let v = 0;
        for (const [st, dur, fA, fB] of notes) {
          if (t >= st && t < st + dur) {
            const lt = (t - st) / dur;
            const f = fA + Math.sin(lt * Math.PI) * (fB - fA);
            v += Math.sin(2 * Math.PI * f * (t - st)) * envADSR(t - st, dur, 0.015, 0.03, 0.6, 0.04) * 0.16;
          }
        }
        d[i] = v;
      }
    }));

    this.buffers.set('amb_rain', makeBuf(ctx, 3.0, (d, n) => {
      const rng = seededRand(1111);
      const bp = bpState(1950, 0.7);
      for (let i = 0; i < n; i++) {
        const pat = 0.75 + 0.25 * Math.sin((2 * Math.PI * i) / n * 3);
        d[i] = bpStep(bp, (rng() - 0.5) * 0.9) * pat * 0.36;
      }
      crossfadeLoop(d, Math.floor(SR * 0.3));
    }));

    this.buffers.set('hoe', makeBuf(ctx, 0.2, (d, n) => {
      const rng = seededRand(222);
      const bp = bpState(420, 1.3);
      for (let i = 0; i < n; i++) {
        const t = i / SR;
        const thud = Math.sin(2 * Math.PI * (140 - t * 280) * t) * envADSR(t, 0.14, 0.005, 0.03, 0.3, 0.05) * 0.35;
        d[i] = thud + bpStep(bp, (rng() - 0.5) * 0.9) * envADSR(t, 0.18, 0.006, 0.03, 0.3, 0.06) * 0.45;
      }
    }));

    this.buffers.set('plant', makeBuf(ctx, 0.24, (d, n) => {
      const rng = seededRand(333);
      for (let i = 0; i < n; i++) {
        const t = i / SR;
        const pop = Math.sin(2 * Math.PI * (340 + t * 520) * t) * envADSR(t, 0.18, 0.01, 0.03, 0.4, 0.08) * 0.24;
        const rustle = (rng() - 0.5) * 0.2 * envADSR(t, 0.22, 0.01, 0.04, 0.25, 0.08);
        d[i] = pop + rustle;
      }
      lpFilter(d, 0.45);
    }));

    this.buffers.set('craft', makeBuf(ctx, 0.52, (d, n) => {
      const notes = [[0.0, 0.18, 440], [0.1, 0.2, 554.37], [0.2, 0.3, 659.25]];
      for (let i = 0; i < n; i++) {
        const t = i / SR;
        let v = 0;
        for (const [st, dur, f] of notes) {
          if (t >= st && t < st + dur) {
            v += (Math.sin(2 * Math.PI * f * (t - st)) + 0.2 * Math.sin(4 * Math.PI * f * (t - st))) * envADSR(t - st, dur, 0.01, 0.04, 0.6, 0.12) * 0.22;
          }
        }
        d[i] = v;
      }
    }));

    // ===== FASE 7: BUILDING, DOOR, COOKING, WATER, SLEEP (OFFLINE DSP, DROP-IN READY) =====
    this.buffers.set('build_place', makeBuf(ctx, 0.28, (d, n) => {
      const rng = seededRand(515);
      const bp = bpState(520, 1.5);
      for (let i = 0; i < n; i++) {
        const t = i / SR;
        const knock = Math.sin(2 * Math.PI * (155 - t * 220) * t) * envADSR(t, 0.14, 0.004, 0.03, 0.3, 0.06) * 0.42;
        const tap2 = t >= 0.09 ? Math.sin(2 * Math.PI * 310 * (t - 0.09)) * envADSR(t - 0.09, 0.12, 0.004, 0.025, 0.35, 0.05) * 0.28 : 0;
        const wood = bpStep(bp, (rng() - 0.5) * 0.65) * envADSR(t, 0.16, 0.005, 0.03, 0.25, 0.06) * 0.35;
        d[i] = knock + tap2 + wood;
      }
    }));

    this.buffers.set('build_rotate', makeBuf(ctx, 0.14, (d, n) => {
      const rng = seededRand(616);
      const bp = bpState(1450, 2.2);
      for (let i = 0; i < n; i++) {
        const t = i / SR;
        const click = Math.sin(2 * Math.PI * (480 + t * 1400) * t) * envADSR(t, 0.08, 0.004, 0.02, 0.35, 0.04) * 0.22;
        const swish = bpStep(bp, (rng() - 0.5) * 0.5) * envADSR(t, 0.13, 0.01, 0.03, 0.3, 0.05) * 0.25;
        d[i] = click + swish;
      }
    }));

    this.buffers.set('build_remove', makeBuf(ctx, 0.3, (d, n) => {
      const rng = seededRand(717);
      const bp = bpState(380, 1.2);
      for (let i = 0; i < n; i++) {
        const t = i / SR;
        const drop = Math.sin(2 * Math.PI * (190 - t * 320) * t) * envADSR(t, 0.22, 0.005, 0.04, 0.35, 0.08) * 0.34;
        const crumble = bpStep(bp, (rng() - 0.5) * 0.8) * envADSR(t, 0.26, 0.01, 0.05, 0.28, 0.08) * 0.32;
        d[i] = drop + crumble;
      }
    }));

    this.buffers.set('door_open', makeBuf(ctx, 0.44, (d, n) => {
      const rng = seededRand(818);
      const bp = bpState(950, 2.8);
      for (let i = 0; i < n; i++) {
        const t = i / SR;
        const latch = t < 0.09 ? Math.sin(2 * Math.PI * 360 * t) * envADSR(t, 0.09, 0.003, 0.02, 0.35, 0.04) * 0.28 : 0;
        const creakFreq = 260 + Math.sin(t * 28) * 32 + t * 90;
        const creak = (t >= 0.07 && t < 0.34)
          ? Math.sin(2 * Math.PI * creakFreq * (t - 0.07)) * envADSR(t - 0.07, 0.27, 0.03, 0.06, 0.4, 0.09) * 0.14
          : 0;
        const thump = t >= 0.29 ? Math.sin(2 * Math.PI * 115 * (t - 0.29)) * envADSR(t - 0.29, 0.14, 0.005, 0.03, 0.3, 0.06) * 0.32 : 0;
        const air = bpStep(bp, (rng() - 0.5) * 0.3) * envADSR(t, 0.32, 0.04, 0.08, 0.2, 0.1) * 0.12;
        d[i] = latch + creak + thump + air;
      }
    }));

    this.buffers.set('cook_sizzle', makeBuf(ctx, 0.72, (d, n) => {
      const rng = seededRand(919);
      const bp = bpState(3400, 1.1);
      for (let i = 0; i < n; i++) {
        const t = i / SR;
        const crackle = Math.random() > 0.992 ? (rng() - 0.5) * 1.4 : 0;
        const base = (rng() - 0.5) * 0.58 + crackle * 0.35;
        d[i] = bpStep(bp, base) * envADSR(t, 0.72, 0.05, 0.1, 0.75, 0.22) * 0.46;
      }
    }));

    this.buffers.set('cook_boil', makeBuf(ctx, 0.7, (d, n) => {
      const rng = seededRand(1010);
      const pops = [[0.06, 0.08, 320, 680], [0.22, 0.07, 420, 820], [0.38, 0.09, 280, 620], [0.54, 0.08, 460, 910]];
      const bp = bpState(680, 1.4);
      for (let i = 0; i < n; i++) {
        const t = i / SR;
        let v = bpStep(bp, (rng() - 0.5) * 0.25) * envADSR(t, 0.7, 0.05, 0.1, 0.5, 0.2);
        for (const [st, dur, fA, fB] of pops) {
          if (t >= st && t < st + dur) {
            const lt = (t - st) / dur;
            const ph = 2 * Math.PI * (fA * (t - st) + 0.5 * (fB - fA) * (t - st) * lt);
            v += Math.sin(ph) * envADSR(t - st, dur, 0.008, 0.02, 0.55, 0.03) * 0.22;
          }
        }
        d[i] = v;
      }
    }));

    this.buffers.set('cook_done', makeBuf(ctx, 0.65, (d, n) => {
      const notes = [[0.0, 0.28, 783.99], [0.1, 0.3, 1046.5], [0.2, 0.42, 1318.51]];
      for (let i = 0; i < n; i++) {
        const t = i / SR;
        let v = 0;
        for (const [st, dur, f] of notes) {
          if (t >= st && t < st + dur) {
            const lt = t - st;
            v += (Math.sin(2 * Math.PI * f * lt) + 0.3 * Math.sin(4 * Math.PI * f * lt)) * Math.exp(-lt * 5.2) * 0.26;
          }
        }
        d[i] = v;
      }
    }));

    this.buffers.set('water_splash', makeBuf(ctx, 0.52, (d, n) => {
      const rng = seededRand(1212);
      const bp = bpState(1100, 0.9);
      const drops = [[0.14, 0.08, 520, 1060], [0.28, 0.09, 640, 1280]];
      for (let i = 0; i < n; i++) {
        const t = i / SR;
        let v = bpStep(bp, (rng() - 0.5) * 1.15) * envADSR(t, 0.46, 0.008, 0.09, 0.38, 0.22) * 0.62;
        for (const [st, dur, fA, fB] of drops) {
          if (t >= st && t < st + dur) {
            const lt = (t - st) / dur;
            const ph = 2 * Math.PI * (fA * (t - st) + 0.5 * (fB - fA) * (t - st) * lt);
            v += Math.sin(ph) * envADSR(t - st, dur, 0.006, 0.015, 0.4, 0.03) * 0.2;
          }
        }
        d[i] = v;
      }
    }));

    this.buffers.set('water_swim', makeBuf(ctx, 0.38, (d, n) => {
      const rng = seededRand(1313);
      const bp = bpState(680, 1.3);
      for (let i = 0; i < n; i++) {
        const t = i / SR;
        d[i] = bpStep(bp, (rng() - 0.5) * 0.85) * envADSR(t, 0.38, 0.04, 0.09, 0.55, 0.16) * 0.44;
      }
    }));

    this.buffers.set('water_bubbles', makeBuf(ctx, 0.48, (d, n) => {
      const pops = [[0.0, 0.11, 240, 620], [0.13, 0.11, 310, 760], [0.27, 0.12, 380, 920]];
      for (let i = 0; i < n; i++) {
        const t = i / SR;
        let v = 0;
        for (const [st, dur, fA, fB] of pops) {
          if (t >= st && t < st + dur) {
            const lt = (t - st) / dur;
            const ph = 2 * Math.PI * (fA * (t - st) + 0.5 * (fB - fA) * (t - st) * lt);
            v += Math.sin(ph) * envADSR(t - st, dur, 0.012, 0.025, 0.6, 0.04) * 0.28;
          }
        }
        d[i] = v;
      }
    }));

    this.buffers.set('sleep_chime', makeBuf(ctx, 1.25, (d, n) => {
      const notes = [[0.0, 0.65, 392.0], [0.22, 0.72, 493.88], [0.44, 0.78, 587.33], [0.66, 0.58, 783.99]];
      for (let i = 0; i < n; i++) {
        const t = i / SR;
        let v = 0;
        for (const [st, dur, f] of notes) {
          if (t >= st && t < st + dur) {
            const lt = t - st;
            v += Math.sin(2 * Math.PI * f * lt) * Math.exp(-lt * 2.8) * envADSR(lt, dur, 0.04, 0.1, 0.6, 0.28) * 0.22;
          }
        }
        d[i] = v;
      }
    }));

    this.buffers.set('morning_rooster', makeBuf(ctx, 0.95, (d, n) => {
      const segs = [
        [0.0, 0.14, 540, 740],
        [0.16, 0.14, 620, 880],
        [0.33, 0.42, 920, 620]
      ];
      const f1 = bpState(1250, 2.8);
      for (let i = 0; i < n; i++) {
        const t = i / SR;
        let v = 0;
        for (const [st, dur, fA, fB] of segs) {
          if (t >= st && t < st + dur) {
            const lt = (t - st) / dur;
            const ph = 2 * Math.PI * (fA * (t - st) + 0.5 * (fB - fA) * (t - st) * lt);
            const raw = Math.sin(ph) * 0.65 + Math.sin(ph * 2) * 0.3 + Math.sin(ph * 3) * 0.15;
            v += bpStep(f1, raw) * envADSR(t - st, dur, 0.015, 0.04, 0.72, 0.08);
          }
        }
        if (t >= 0.48) {
          const lt = t - 0.48;
          v += Math.sin(2 * Math.PI * 659.25 * lt) * Math.exp(-lt * 4.5) * 0.18;
        }
        d[i] = v * 0.65;
      }
    }));
  }

  _startAmbienceAndMusic() {
    if (this._ambStarted || !this.ctx || !this.buffers.has('amb_wind')) return;
    this._ambStarted = true;

    const windSrc = this.ctx.createBufferSource();
    windSrc.buffer = this.buffers.get('amb_wind');
    windSrc.loop = true;
    this.windGain = this.ctx.createGain();
    this.windGain.gain.value = 0.4;
    windSrc.connect(this.windGain);
    this.windGain.connect(this.ambientGain);
    windSrc.start();

    const waterSrc = this.ctx.createBufferSource();
    waterSrc.buffer = this.buffers.get('amb_water');
    waterSrc.loop = true;
    this.waterGain = this.ctx.createGain();
    this.waterGain.gain.value = 0.04;
    waterSrc.connect(this.waterGain);
    this.waterGain.connect(this.ambientGain);
    waterSrc.start();

    const rainSrc = this.ctx.createBufferSource();
    rainSrc.buffer = this.buffers.get('amb_rain');
    rainSrc.loop = true;
    this.rainGain = this.ctx.createGain();
    this.rainGain.gain.value = 0.0;
    rainSrc.connect(this.rainGain);
    this.rainGain.connect(this.ambientGain);
    rainSrc.start();

    const scheduleBird = () => {
      this._birdTimer = setTimeout(() => {
        if (!document.hidden && this.ctx && this.ctx.state === 'running' && !this.settings.muted.ambient && !this.settings.muted.master) {
          const angle = Math.random() * Math.PI * 2;
          const dist = 6 + Math.random() * 10;
          this.playBuffer('amb_bird', {
            bus: 'ambient',
            volume: 0.35 + Math.random() * 0.25,
            rate: 0.92 + Math.random() * 0.2,
            x: this.listener.x + Math.cos(angle) * dist,
            z: this.listener.z + Math.sin(angle) * dist
          });
        }
        scheduleBird();
      }, 6000 + Math.random() * 8000);
    };
    scheduleBird();

    // Musik santai pentatonik Nusantara (petikan lembut di bus music)
    const scale = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25];
    const pattern = [0, 2, 3, 4, 2, 3, 1, 5, 4, 2, 0, 1];
    this._musicTimer = setInterval(() => {
      if (document.hidden || !this.ctx || this.ctx.state !== 'running') return;
      if (this.settings.muted.master || this.settings.muted.music || this.settings.music <= 0.01) return;
      const now = this.ctx.currentTime;
      const freq = scale[pattern[this._musicStep % pattern.length]];
      this._musicStep += 1;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.085, now + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 1.45);
      osc.connect(g);
      g.connect(this.musicGain);
      osc.start(now);
      osc.stop(now + 1.5);
    }, 1550);
  }

  setListener(x, z, yaw = 0) {
    this.listener.x = x;
    this.listener.z = z;
    this.listener.yaw = yaw;
  }

  setWaterProximity(dist) {
    this._lastWaterDist = dist;
    if (!this.waterGain || !this.ctx || !this._unlocked) return;
    const scale = this._indoorMode ? 0.12 : 1;
    const target = clamp(1 - dist / 18, 0.03, 0.72) * scale;
    this.waterGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.12);
  }

  setWeatherAudio(weather = 'cerah') {
    this._lastWeather = weather;
    if (!this.ctx || !this._unlocked) return;
    const now = this.ctx.currentTime;
    const scale = this._indoorMode ? 0.24 : 1;
    if (this.rainGain) {
      const rTarget = (weather === 'hujan_deras' ? 0.78 : weather === 'hujan' ? 0.42 : 0.0) * scale;
      this.rainGain.gain.setTargetAtTime(rTarget, now, 0.45);
    }
    if (this.windGain) {
      const wTarget = ((weather === 'berangin' || weather === 'hujan_deras') ? 0.85 : weather === 'bersalju' ? 0.55 : 0.38) * scale;
      this.windGain.gain.setTargetAtTime(wTarget, now, 0.5);
    }
  }

  setIndoorMode(isIndoor) {
    this._indoorMode = !!isIndoor;
    if (!this.ctx || !this._unlocked) return;
    this._syncGains();
    this.setWeatherAudio(this._lastWeather);
    this.setWaterProximity(this._lastWaterDist);
  }

  vibrate(ms = 35) {
    if (!this._unlocked || typeof window === 'undefined') return;
    if (window.AndroidBridge && typeof window.AndroidBridge.vibrate === 'function') {
      try { window.AndroidBridge.vibrate(ms); return; } catch {}
    }
    if (typeof navigator !== 'undefined' && navigator.vibrate && (!navigator.userActivation || navigator.userActivation.hasBeenActive)) {
      try { navigator.vibrate(ms); } catch {}
    }
  }

  playBuffer(name, { bus = 'sfx', volume = 1, rate = 1, x = null, z = null, distance = null } = {}) {
    if (!this.ctx || !this._unlocked || !this.buffers.has(name)) return;
    if (this.settings.muted.master) return;
    if (bus === 'sfx' && this.settings.muted.sfx) return;
    if (bus === 'ambient' && this.settings.muted.ambient) return;
    if (bus === 'voice' && this.settings.muted.voice) return;

    let dist = distance;
    let pan = 0;
    if (x !== null && z !== null) {
      const dx = x - this.listener.x;
      const dz = z - this.listener.z;
      dist = Math.hypot(dx, dz);
      const yaw = this.listener.yaw || 0;
      const rightX = Math.cos(yaw);
      const rightZ = -Math.sin(yaw);
      pan = clamp((dx * rightX + dz * rightZ) / Math.max(4, dist), -0.85, 0.85);
    }

    let atten = 1;
    if (dist !== null) {
      if (dist > MAX_SPATIAL_DIST) return;
      atten = 1 / (1 + Math.pow(dist / 6, 1.55));
      if (atten < 0.03) return;
    }

    // Voice pooling limit
    if (this.activeVoices.length >= MAX_VOICES) {
      const oldest = this.activeVoices.shift();
      try { oldest.stop(); } catch {}
    }

    const src = this.ctx.createBufferSource();
    src.buffer = this.buffers.get(name);
    src.playbackRate.value = clamp(rate, 0.5, 2.0);

    const g = this.ctx.createGain();
    g.gain.value = clamp(volume * atten, 0, 1.2);

    const targetBus = bus === 'ambient'
      ? this.ambientGain
      : bus === 'music'
        ? this.musicGain
        : bus === 'voice'
          ? (this.voiceGain || this.sfxGain)
          : this.sfxGain;
    if (pan !== 0 && typeof this.ctx.createStereoPanner === 'function') {
      const panner = this.ctx.createStereoPanner();
      panner.pan.value = pan;
      src.connect(g);
      g.connect(panner);
      panner.connect(targetBus);
    } else {
      src.connect(g);
      g.connect(targetBus);
    }

    this.activeVoices.push(src);
    src.onended = () => {
      const idx = this.activeVoices.indexOf(src);
      if (idx !== -1) this.activeVoices.splice(idx, 1);
    };
    try { src.start(); } catch {}
  }

  play(type, opts = {}) {
    if (this.settings.muted.sfx || this.settings.muted.master) return;
    if (!this._unlocked || !this.ctx) return;

    const alias = {
      cluck: 'animal_ayam',
      moo: 'animal_sapi',
      buffalo: 'animal_kerbau',
      door: 'door_open'
    };
    const key = alias[type] || (this.buffers.has(type) ? type : null);
    if (key && this.buffers.has(key)) {
      this.playBuffer(key, { bus: 'sfx', ...opts });
    }
    if (type === 'poison') this.vibrate(140);
    if (type === 'levelup') this.vibrate(90);
    if (type === 'cook_done') this.vibrate(55);
  }

  playAnimalSound(species, { x = null, z = null, distance = null, growthT = 1 } = {}) {
    if (this.settings.muted.sfx || this.settings.muted.master) return;
    if (!this._unlocked || !this.ctx) return;
    const key = this.buffers.has(`animal_${species}`) ? `animal_${species}` : 'animal_sapi';
    const gT = clamp(growthT, 0, 1);
    const rate = (1.26 - 0.26 * gT) * (0.95 + Math.random() * 0.1);
    this.playBuffer(key, { bus: 'sfx', volume: 0.9, rate, x, z, distance });
  }

  playFootstep(surface = 'grass', running = false) {
    if (this.settings.muted.sfx || this.settings.muted.master) return;
    if (!this.ctx || !this._unlocked) return;
    const key = this.buffers.has(`footstep_${surface}`) ? `footstep_${surface}` : 'footstep_grass';
    this.playBuffer(key, {
      bus: 'sfx',
      volume: running ? 0.55 : 0.34,
      rate: (running ? 1.08 : 0.96) + (Math.random() - 0.5) * 0.12
    });
  }

  // Sistem suara karakter NPC berintonasi & formant unik (drop-in ready untuk rekaman asli .ogg/.mp3).
  // Mengembalikan estimasi durasi dalam milidetik agar animasi mulut (lip-sync) sinkron.
  playNpcVoice(npcId = 'pak_budi', emotion = 'greeting') {
    const profiles = {
      pak_budi: { f0: 122, f1: 460, f2: 1060, f3: 2350, speed: 0.95, vib: 4.8 },
      ibu_ratna: { f0: 215, f1: 580, f2: 1420, f3: 2750, speed: 0.98, vib: 5.5 },
      drh_sari: { f0: 248, f1: 660, f2: 1680, f3: 2950, speed: 1.06, vib: 5.0 },
      bang_darmo: { f0: 104, f1: 420, f2: 920, f3: 2200, speed: 0.9, vib: 4.2 },
      mbak_citra: { f0: 232, f1: 620, f2: 1550, f3: 2850, speed: 1.12, vib: 5.8 },
      raka: { f0: 312, f1: 780, f2: 1950, f3: 3250, speed: 1.22, vib: 6.4 }
    };
    const p = profiles[npcId] || profiles.pak_budi;
    const emoMap = {
      greeting: { syl: 3, pitchMul: 1.0, contour: [1.0, 1.14, 1.04], gap: 0.055 },
      happy: { syl: 4, pitchMul: 1.1, contour: [1.04, 1.2, 1.12, 1.28], gap: 0.045 },
      laugh: { syl: 4, pitchMul: 1.12, contour: [1.22, 1.05, 1.25, 1.08], gap: 0.04 },
      surprised: { syl: 2, pitchMul: 1.22, contour: [1.05, 1.48], gap: 0.05 },
      sad: { syl: 3, pitchMul: 0.86, contour: [1.0, 0.9, 0.78], gap: 0.085 },
      talk: { syl: 4, pitchMul: 1.0, contour: [0.96, 1.1, 0.98, 1.05], gap: 0.05 }
    };
    const emo = emoMap[emotion] || emoMap.greeting;
    const estMs = Math.round(((emo.syl * 0.14 + emo.syl * emo.gap) / p.speed) * 1000) + 220;

    if (this.settings.muted.voice || this.settings.muted.master) return estMs;
    if (!this._unlocked || !this.ctx) return estMs;

    // Jika file rekaman manusia asli sudah dimuat via loadExternalManifest(), pakai langsung
    const exactKey = `npc_${npcId}_${emotion}`;
    const baseKey = `npc_${npcId}`;
    if (this.buffers.has(exactKey)) {
      const durMs = Math.round(this.buffers.get(exactKey).duration * 1000);
      this.playBuffer(exactKey, { bus: 'voice', volume: 0.95, rate: 0.97 + Math.random() * 0.06 });
      return durMs;
    }
    if (this.buffers.has(baseKey)) {
      const durMs = Math.round(this.buffers.get(baseKey).duration * 1000);
      this.playBuffer(baseKey, { bus: 'voice', volume: 0.92, rate: (emotion === 'sad' ? 0.92 : emotion === 'happy' ? 1.06 : 1.0) * (0.97 + Math.random() * 0.06) });
      return durMs;
    }

    // Sintesis formant vokal ringan (non-robotik, variasi intonasi alami)
    const totalSec = estMs / 1000;
    const randSeed = Math.floor(Math.random() * 9000) + 100;
    const key = `_tmp_npc_${npcId}_${emotion}`;
    const buf = makeBuf(this.ctx, totalSec, (d, n) => {
      const rng = seededRand(randSeed);
      const jitter = 0.94 + rng() * 0.12;
      const b1 = bpState(p.f1 * (0.94 + rng() * 0.12), 4.2);
      const b2 = bpState(p.f2 * (0.94 + rng() * 0.12), 5.0);
      const b3 = bpState(p.f3, 5.5);
      let cursor = 0.02;
      let ph = 0;
      const sylDurBase = 0.125 / p.speed;
      const segs = [];
      for (let s = 0; s < emo.syl; s++) {
        const dur = sylDurBase * (0.86 + rng() * 0.3);
        const target = p.f0 * emo.pitchMul * jitter * (emo.contour[s % emo.contour.length] || 1.0);
        segs.push([cursor, dur, target]);
        cursor += dur + (emo.gap / p.speed) * (0.8 + rng() * 0.45);
      }
      for (let i = 0; i < n; i++) {
        const t = i / SR;
        let v = 0;
        for (let s = 0; s < segs.length; s++) {
          const [st, dur, fBase] = segs[s];
          if (t >= st && t < st + dur) {
            const lt = (t - st) / dur;
            const glide = emotion === 'surprised' ? 1 + lt * 0.25 : emotion === 'sad' ? 1 - lt * 0.18 : Math.sin(lt * Math.PI) * 0.08 + 0.96;
            const f = fBase * glide + Math.sin(2 * Math.PI * p.vib * t) * (fBase * 0.018);
            ph += (2 * Math.PI * f) / SR;
            // Sinyal glottal lembut (harmonik meluruh) + sedikit napas
            const glot = (Math.sin(ph) * 0.65 + Math.sin(ph * 2) * 0.38 + Math.sin(ph * 3) * 0.22 + Math.sin(ph * 4) * 0.12 + (rng() - 0.5) * 0.06) * 0.5;
            const env = envADSR(t - st, dur, 0.018, 0.03, 0.78, 0.045);
            v += (bpStep(b1, glot) * 0.85 + bpStep(b2, glot) * 0.55 + bpStep(b3, glot) * 0.24) * env;
          }
        }
        d[i] = v * 0.95;
      }
      lpFilter(d, 0.62);
    });
    this.buffers.set(key, buf);
    this.playBuffer(key, { bus: 'voice', volume: 0.78 });
    return estMs;
  }

  // Drop-in loader untuk mengganti placeholder DSP dengan rekaman asli .ogg/.mp3 berlisensi CC0/Royalty-Free
  async loadExternalManifest(manifest = {}) {
    if (!this.ctx || typeof fetch !== 'function') return { loaded: 0, failed: Object.keys(manifest).length };
    let loaded = 0;
    let failed = 0;
    const entries = Object.entries(manifest);
    await Promise.all(entries.map(async ([key, url]) => {
      try {
        const res = await fetch(url);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const arr = await res.arrayBuffer();
        const decoded = await this.ctx.decodeAudioData(arr);
        this.buffers.set(key, decoded);
        loaded += 1;
      } catch {
        failed += 1;
      }
    }));
    return { loaded, failed };
  }

  speakIndonesian(text) {
    if (this.settings.muted.voice || this.settings.muted.master || !text) return;
    this.stopSpeaking();

    // 1. Native Android TTS bridge inside APK
    if (window.AndroidBridge && typeof window.AndroidBridge.speak === 'function') {
      try {
        this._setSpeaking(true);
        window.AndroidBridge.speak(text);
        clearTimeout(this._fallbackTimer);
        this._fallbackTimer = setTimeout(() => this._setSpeaking(false), Math.min(25000, Math.max(3000, text.length * 85)));
        return;
      } catch {
        this._setSpeaking(false);
      }
    }

    // 2. Web Speech API fallback for browsers
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        const utter = new SpeechSynthesisUtterance(text);
        utter.lang = 'id-ID';
        utter.rate = 0.94;
        utter.pitch = 1.0;
        utter.volume = clamp(this.settings.voice * this.settings.master, 0, 1);
        const voices = window.speechSynthesis.getVoices() || [];
        const idVoice = voices.find((v) => /id[-_]id|indonesian|bahasa indonesia/i.test(`${v.lang} ${v.name}`));
        if (idVoice) utter.voice = idVoice;
        utter.onstart = () => this._setSpeaking(true);
        utter.onend = () => this._setSpeaking(false);
        utter.onerror = () => this._setSpeaking(false);
        this._setSpeaking(true);
        window.speechSynthesis.speak(utter);
        return;
      } catch {
        this._setSpeaking(false);
      }
    }

    // Graceful visual pulse if no TTS engine is present
    this._setSpeaking(true);
    clearTimeout(this._fallbackTimer);
    this._fallbackTimer = setTimeout(() => this._setSpeaking(false), Math.min(6000, Math.max(2000, text.length * 55)));
  }

  stopSpeaking() {
    clearTimeout(this._fallbackTimer);
    if (window.AndroidBridge && typeof window.AndroidBridge.stopSpeak === 'function') {
      try { window.AndroidBridge.stopSpeak(); } catch {}
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try { window.speechSynthesis.cancel(); } catch {}
    }
    this._setSpeaking(false);
  }
}

export const audio = new AudioManager();

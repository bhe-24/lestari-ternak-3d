// Procedural Web Audio SFX + unified Indonesian TTS (AndroidBridge + Web Speech API)

class AudioManager {
  constructor() {
    this.ctx = null;
    this.sfxMuted = false;
    this.voiceMuted = false;
    this.isSpeaking = false;
    this._speakingListeners = new Set();
    this._fallbackTimer = null;

    // Hook for Android native TTS completion callback
    window.__onAndroidTtsState = (speaking) => {
      this._setSpeaking(!!speaking);
    };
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
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) {
        try {
          this.ctx = new AC();
        } catch {
          this.ctx = null;
        }
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  vibrate(ms = 35) {
    if (window.AndroidBridge && typeof window.AndroidBridge.vibrate === 'function') {
      try { window.AndroidBridge.vibrate(ms); return; } catch {}
    }
    if (navigator.vibrate) {
      try { navigator.vibrate(ms); } catch {}
    }
  }

  play(type) {
    if (this.sfxMuted) return;
    this.unlock();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    const tone = (freq, endFreq, dur, shape = 'sine', vol = 0.14, delay = 0) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = shape;
      osc.frequency.setValueAtTime(freq, now + delay);
      if (endFreq !== freq) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + delay + dur);
      }
      gain.gain.setValueAtTime(0.001, now + delay);
      gain.gain.linearRampToValueAtTime(vol, now + delay + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + delay + dur);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now + delay);
      osc.stop(now + delay + dur + 0.03);
    };

    switch (type) {
      case 'click':
        tone(520, 640, 0.06, 'triangle', 0.09);
        break;
      case 'cluck':
        tone(680, 920, 0.08, 'triangle', 0.11, 0);
        tone(760, 520, 0.09, 'triangle', 0.11, 0.11);
        tone(820, 1080, 0.07, 'triangle', 0.1, 0.23);
        break;
      case 'moo':
        tone(175, 130, 0.45, 'sawtooth', 0.06, 0);
        tone(140, 122, 0.4, 'triangle', 0.12, 0.02);
        break;
      case 'buffalo':
        tone(110, 78, 0.55, 'sawtooth', 0.06, 0);
        tone(95, 72, 0.48, 'triangle', 0.11, 0.04);
        break;
      case 'feed':
        tone(340, 260, 0.07, 'square', 0.04, 0);
        tone(390, 280, 0.07, 'square', 0.04, 0.09);
        tone(460, 620, 0.12, 'triangle', 0.1, 0.19);
        break;
      case 'water':
        tone(480, 780, 0.1, 'sine', 0.09, 0);
        tone(560, 920, 0.12, 'sine', 0.08, 0.08);
        break;
      case 'heal':
        tone(523, 523, 0.16, 'sine', 0.12, 0);
        tone(659, 659, 0.18, 'sine', 0.12, 0.12);
        tone(784, 1046, 0.34, 'triangle', 0.14, 0.24);
        break;
      case 'poison':
        tone(420, 220, 0.22, 'sawtooth', 0.09, 0);
        tone(360, 180, 0.28, 'sawtooth', 0.1, 0.25);
        this.vibrate(140);
        break;
      case 'death':
        tone(280, 180, 0.55, 'triangle', 0.1, 0);
        tone(210, 110, 0.75, 'sine', 0.11, 0.45);
        break;
      case 'coin':
        tone(987, 1318, 0.18, 'triangle', 0.12, 0);
        tone(1318, 1568, 0.22, 'sine', 0.1, 0.09);
        break;
      case 'levelup':
        tone(523, 523, 0.16, 'triangle', 0.13, 0);
        tone(659, 659, 0.16, 'triangle', 0.13, 0.12);
        tone(784, 784, 0.16, 'triangle', 0.13, 0.24);
        tone(1046, 1046, 0.48, 'triangle', 0.16, 0.36);
        this.vibrate(90);
        break;
      case 'correct':
        tone(587, 587, 0.12, 'triangle', 0.12, 0);
        tone(880, 880, 0.25, 'triangle', 0.13, 0.1);
        break;
      case 'wrong':
        tone(260, 190, 0.22, 'sawtooth', 0.07, 0);
        break;
      default:
        break;
    }
  }

  playAnimalSound(species) {
    if (species === 'ayam') this.play('cluck');
    else if (species === 'sapi') this.play('moo');
    else this.play('buffalo');
  }

  speakIndonesian(text) {
    if (this.voiceMuted || !text) return;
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

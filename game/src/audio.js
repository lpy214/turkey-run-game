// Gobble Run — all sound is synthesized with WebAudio, no audio files.
// A gobble is a fast wobble of a low square wave; a pickup is a bright
// two-note blip; the farmer's theme is a low, plodding bass line.

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.musicTimer = null;
    this.musicStep = 0;
  }

  // Browsers only let audio start after a gesture; call this from input.
  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.32;
    this.master.connect(this.ctx.destination);
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.32;
    return this.muted;
  }

  // One oscillator blip with an envelope: freq slides from f0 to f1.
  blip({ type = 'sine', f0 = 440, f1 = null, dur = 0.12, vol = 0.5, when = 0 }) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime + when;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(f0, t);
    if (f1 !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t + dur);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  // A short burst of filtered noise: a thud, a swoosh, a landing.
  noise({ dur = 0.15, vol = 0.4, freq = 800, when = 0 }) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime + when;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = freq;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    src.start(t);
  }

  gobble() {
    // gob-bob-bob-bob: four quick downward chirps
    for (let i = 0; i < 4; i++) {
      this.blip({ type: 'square', f0: 300 - i * 30, f1: 140, dur: 0.09, vol: 0.22, when: i * 0.09 });
    }
  }

  flap() {
    this.noise({ dur: 0.09, vol: 0.25, freq: 1400 });
  }

  jump() {
    this.blip({ type: 'sine', f0: 300, f1: 620, dur: 0.14, vol: 0.3 });
  }

  pickup() {
    this.blip({ type: 'sine', f0: 880, f1: 880, dur: 0.08, vol: 0.35 });
    this.blip({ type: 'sine', f0: 1318, f1: 1318, dur: 0.12, vol: 0.35, when: 0.07 });
  }

  feather() {
    [523, 659, 784, 1046].forEach((f, i) =>
      this.blip({ type: 'triangle', f0: f, f1: f, dur: 0.1, vol: 0.3, when: i * 0.06 }),
    );
  }

  hurt() {
    this.blip({ type: 'sawtooth', f0: 220, f1: 60, dur: 0.3, vol: 0.4 });
    this.noise({ dur: 0.2, vol: 0.35, freq: 500 });
  }

  spotted() {
    // the farmer's alarm: two sharp stabs
    this.blip({ type: 'square', f0: 196, f1: 196, dur: 0.12, vol: 0.3 });
    this.blip({ type: 'square', f0: 196, f1: 196, dur: 0.12, vol: 0.3, when: 0.16 });
  }

  caught() {
    [392, 330, 262, 196].forEach((f, i) =>
      this.blip({ type: 'sawtooth', f0: f, f1: f * 0.94, dur: 0.22, vol: 0.32, when: i * 0.2 }),
    );
  }

  escaped() {
    [523, 659, 784, 1046, 1318].forEach((f, i) =>
      this.blip({ type: 'triangle', f0: f, f1: f, dur: 0.22, vol: 0.32, when: i * 0.1 }),
    );
    this.gobble();
  }

  click() {
    this.blip({ type: 'sine', f0: 700, f1: 900, dur: 0.06, vol: 0.25 });
  }

  // A plodding bass line that follows the farmer: starts on the title
  // screen once audio is allowed, keeps time while the turkey runs.
  startMusic() {
    if (!this.ctx || this.musicTimer) return;
    const bass = [110, 0, 110, 0, 130.8, 0, 98, 0, 110, 0, 146.8, 0, 130.8, 0, 98, 0];
    this.musicTimer = setInterval(() => {
      if (this.muted || !this.ctx) return;
      const f = bass[this.musicStep % bass.length];
      this.musicStep++;
      if (f) this.blip({ type: 'triangle', f0: f, f1: f, dur: 0.22, vol: 0.16 });
    }, 230);
  }

  stopMusic() {
    if (this.musicTimer) clearInterval(this.musicTimer);
    this.musicTimer = null;
  }
}

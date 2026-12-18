// Original procedural 16-bit soundtrack for Frequency Z3R0.
// Synthesized with Web Audio: no copyrighted recordings or external audio files.
// The title cue and exploration cue are distinct; gameplay music is deliberately
// mixed well below SFX and ducks further during combat.
const TRACKS = {
  title: {
    bpm: 112,
    lead: [76,null,79,83,81,null,79,null,76,null,72,76,79,null,83,null,81,null,84,88,86,null,84,null,81,null,79,76,72,null,74,null],
    bass: [40,null,null,null,35,null,null,null,36,null,null,null,33,null,null,null,38,null,null,null,35,null,null,null,31,null,null,null,33,null,null,null],
    arp: [64,null,67,null,71,null,67,null,60,null,64,null,67,null,72,null,65,null,69,null,72,null,69,null,62,null,65,null,69,null,74,null],
  },
  game: {
    bpm: 104,
    lead: [71,null,74,null,78,76,null,74,71,null,67,null,71,74,null,null,69,null,72,null,76,74,null,72,69,null,65,null,69,72,null,null],
    bass: [35,null,null,null,31,null,null,null,33,null,null,null,29,null,null,null,38,null,null,null,33,null,null,null,31,null,null,null,28,null,null,null],
    arp: [59,null,62,null,66,null,62,null,55,null,59,null,62,null,67,null,57,null,60,null,64,null,60,null,53,null,57,null,60,null,65,null],
  },
};

const midiHz = (midi) => 440 * Math.pow(2, (midi - 69) / 12);
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

class ChiptuneEngine {
  constructor() {
    this.ctx = null;
    this.bus = null;
    this.timer = null;
    this.mode = "title";
    this.step = 0;
    this.nextAt = 0;
    this.master = 0.8;
    this.music = 0.7;
    this.combat = false;
    this.muted = false;
  }

  init() {
    if (this.ctx) return;
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return;
    this.ctx = new AudioCtor();
    this.bus = this.ctx.createGain();
    this.bus.gain.value = 0;
    this.bus.connect(this.ctx.destination);
    this.timer = window.setInterval(() => this.tick(), 25);
  }

  async resume() {
    this.init();
    if (!this.ctx) return;
    if (this.ctx.state !== "running") await this.ctx.resume();
    this.nextAt = this.ctx.currentTime + 0.04;
  }

  setMode(mode) {
    if (mode !== "title" && mode !== "game") return;
    if (this.mode === mode) return;
    this.mode = mode;
    this.step = 0;
    if (this.ctx) this.nextAt = this.ctx.currentTime + 0.04;
    this.setMix();
  }

  setMix({ master = this.master, music = this.music, combat = this.combat, muted = this.muted } = {}) {
    this.master = clamp(Number(master) || 0, 0, 1);
    this.music = clamp(Number(music) || 0, 0, 1);
    this.combat = !!combat;
    this.muted = !!muted;
    if (!this.ctx || !this.bus) return;
    const level = this.muted ? 0 : this.master * this.music * (this.mode === "title" ? 0.19 : 0.14) * (this.combat ? 0.58 : 1);
    this.bus.gain.setTargetAtTime(level, this.ctx.currentTime, 0.22);
  }

  note(midi, at, duration, waveform, gain, cutoff) {
    if (midi == null || !this.ctx || !this.bus) return;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const amp = this.ctx.createGain();
    osc.type = waveform;
    osc.frequency.setValueAtTime(midiHz(midi), at);
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(cutoff, at);
    amp.gain.setValueAtTime(0.0001, at);
    amp.gain.linearRampToValueAtTime(gain, at + 0.012);
    amp.gain.setValueAtTime(gain * 0.72, at + Math.max(0.02, duration * 0.55));
    amp.gain.exponentialRampToValueAtTime(0.0001, at + duration);
    osc.connect(filter).connect(amp).connect(this.bus);
    osc.start(at);
    osc.stop(at + duration + 0.015);
    osc.onended = () => {
      osc.disconnect();
      filter.disconnect();
      amp.disconnect();
    };
  }

  tick() {
    if (!this.ctx || this.ctx.state !== "running" || !this.bus) return;
    const track = TRACKS[this.mode];
    const now = this.ctx.currentTime;
    const interval = 60 / track.bpm / 2; // eighth-note pulse
    if (this.nextAt < now - interval * 2) this.nextAt = now + 0.035;
    // Schedule a small look-ahead window to avoid timer jitter.
    while (this.nextAt < now + 0.12) {
      const i = this.step % track.lead.length;
      this.note(track.lead[i], this.nextAt, interval * 0.82, "square", 0.24, 3200);
      this.note(track.arp[i], this.nextAt, interval * 0.42, "square", 0.10, 2400);
      if (i % 4 === 0) this.note(track.bass[i], this.nextAt, interval * 1.7, "triangle", 0.26, 900);
      this.step = (this.step + 1) % track.lead.length;
      this.nextAt += interval;
    }
  }

  destroy() {
    if (this.timer) window.clearInterval(this.timer);
    this.timer = null;
    if (this.ctx) {
      const old = this.ctx;
      this.ctx = null;
      this.bus = null;
      old.close().catch(() => {});
    }
  }
}

export const music = new ChiptuneEngine();
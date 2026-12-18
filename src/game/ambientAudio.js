// Procedural ambient environmental audio for Frequency Zero, via the Web Audio
// API. No asset files — every sound is synthesized from noise + oscillators +
// filters, so memory use is negligible and nothing has to be downloaded. The
// engine is a singleton driven by the thin React wrapper (AmbientAudioLayer),
// which calls setZone / setActive / setVolumes / setMuted / setRavineFactor.
//
// Respects the existing device settings: overall level = master * sfx (ambient
// is treated as an SFX-layer channel) and muteOnBackground. It is ducked to
// silence by the wrapper during combat, dialogue, menus, and other overlays so
// existing audio (intro/music/dialogue) always takes priority.
//
// All gains are deliberately conservative for "subtle" ambience. Occasional
// one-shots use randomized timing, pitch, and gain so loops never feel obvious.

let ctx = null;
let masterGain = null;
let noiseBuffer = null;
let started = false;
let active = false;
let muted = false;
let masterVol = 0.8;
let sfxVol = 0.8;
let ravineFactor = 0;
let layers = [];
let oneShots = [];
let schedulerId = null;
let droneGain = null;

const AMBIENT_SCALE = 0.5; // overall ambient level relative to the sfx channel

function makeNoiseBuffer(c) {
  const len = Math.floor(c.sampleRate * 2);
  const buf = c.createBuffer(1, len, c.sampleRate);
  const data = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    const w = Math.random() * 2 - 1;
    last = (last + 0.02 * w) / 1.02; // brownish noise → softer wind
    data[i] = last * 3.5;
  }
  return buf;
}

function noiseSource() {
  const s = ctx.createBufferSource();
  s.buffer = noiseBuffer;
  s.loop = true;
  return s;
}

function targetGain() {
  if (!active || muted) return 0;
  return masterVol * sfxVol * AMBIENT_SCALE;
}

function applyMaster() {
  if (!masterGain || !ctx) return;
  const t = ctx.currentTime;
  masterGain.gain.cancelScheduledValues(t);
  masterGain.gain.setTargetAtTime(targetGain(), t, 0.4);
}

// ── continuous layer builders ──────────────────────────────────────
function buildWind(cfg) {
  const src = noiseSource();
  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = cfg.cutoff;
  filter.Q.value = 0.7;
  const gain = ctx.createGain();
  gain.gain.value = cfg.gain;
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.06 + Math.random() * 0.05;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = cfg.cutoff * 0.35;
  lfo.connect(lfoGain).connect(filter.frequency);
  src.connect(filter).connect(gain).connect(masterGain);
  src.start(); lfo.start();
  return {
    stop: () => { try { src.stop(); lfo.stop(); } catch {} },
    disconnect: () => { src.disconnect(); filter.disconnect(); gain.disconnect(); lfo.disconnect(); lfoGain.disconnect(); },
  };
}

function buildHum(cfg) {
  const o1 = ctx.createOscillator(); o1.type = "sine"; o1.frequency.value = cfg.freq;
  const o2 = ctx.createOscillator(); o2.type = "sine"; o2.frequency.value = cfg.freq * 2.01;
  const g2 = ctx.createGain(); g2.gain.value = 0.35;
  const gain = ctx.createGain(); gain.gain.value = cfg.gain;
  const lfo = ctx.createOscillator(); lfo.frequency.value = 0.08;
  const lfoGain = ctx.createGain(); lfoGain.gain.value = 2;
  lfo.connect(lfoGain).connect(o1.detune);
  o1.connect(gain); o2.connect(g2).connect(gain);
  gain.connect(masterGain);
  o1.start(); o2.start(); lfo.start();
  return {
    stop: () => { try { o1.stop(); o2.stop(); lfo.stop(); } catch {} },
    disconnect: () => { o1.disconnect(); o2.disconnect(); g2.disconnect(); gain.disconnect(); lfo.disconnect(); lfoGain.disconnect(); },
  };
}

function buildMurmur(cfg) {
  // settlement murmur: bandpass noise with a slow gain LFO
  const src = noiseSource();
  const bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 500; bp.Q.value = 0.6;
  const gain = ctx.createGain(); gain.gain.value = cfg.gain;
  const lfo = ctx.createOscillator(); lfo.frequency.value = 0.12;
  const lfoGain = ctx.createGain(); lfoGain.gain.value = cfg.gain * 0.5;
  lfo.connect(lfoGain).connect(gain.gain);
  src.connect(bp).connect(gain).connect(masterGain);
  src.start(); lfo.start();
  return {
    stop: () => { try { src.stop(); lfo.stop(); } catch {} },
    disconnect: () => { src.disconnect(); bp.disconnect(); gain.disconnect(); lfo.disconnect(); lfoGain.disconnect(); },
  };
}

function buildPowerBuzz(cfg) {
  // faint electrical power-line buzz: high faint sawtooth through a highpass
  const o = ctx.createOscillator(); o.type = "sawtooth"; o.frequency.value = cfg.freq;
  const hp = ctx.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 3000;
  const gain = ctx.createGain(); gain.gain.value = cfg.gain;
  o.connect(hp).connect(gain).connect(masterGain);
  o.start();
  return {
    stop: () => { try { o.stop(); } catch {} },
    disconnect: () => { o.disconnect(); hp.disconnect(); gain.disconnect(); },
  };
}

function buildDrone(cfg) {
  // radiation tonal drone; gain is driven by ravineFactor (setRavineFactor)
  const o1 = ctx.createOscillator(); o1.type = "sine"; o1.frequency.value = cfg.freq;
  const o2 = ctx.createOscillator(); o2.type = "sine"; o2.frequency.value = cfg.freq * 1.5;
  const gain = ctx.createGain(); gain.gain.value = 0;
  const lfo = ctx.createOscillator(); lfo.frequency.value = 0.05;
  const lfoGain = ctx.createGain(); lfoGain.gain.value = 3;
  lfo.connect(lfoGain).connect(o1.detune);
  o1.connect(gain); o2.connect(gain);
  gain.connect(masterGain);
  o1.start(); o2.start(); lfo.start();
  return {
    gain,
    stop: () => { try { o1.stop(); o2.stop(); lfo.stop(); } catch {} },
    disconnect: () => { o1.disconnect(); o2.disconnect(); gain.disconnect(); lfo.disconnect(); lfoGain.disconnect(); },
  };
}

// ── occasional one-shots (randomized timing/pitch/gain) ──────────────
function playCreak(cfg) {
  const t = ctx.currentTime;
  const dur = cfg.dur;
  const src = noiseSource();
  const bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.Q.value = 7;
  const f0 = cfg.freqMin + Math.random() * (cfg.freqMax - cfg.freqMin);
  bp.frequency.setValueAtTime(f0, t);
  bp.frequency.linearRampToValueAtTime(f0 * (0.55 + Math.random() * 0.5), t + dur);
  const g = ctx.createGain();
  const peak = cfg.gain * (0.6 + Math.random() * 0.8);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(peak, t + 0.04);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(bp).connect(g).connect(masterGain);
  src.start(t); src.stop(t + dur + 0.05);
}

function playRattle(cfg) {
  // sheet-metal rattle: a few short high metallic bursts
  const t = ctx.currentTime;
  const reps = 2 + Math.floor(Math.random() * 3);
  for (let i = 0; i < reps; i++) {
    const tt = t + i * (0.04 + Math.random() * 0.06);
    const src = noiseSource();
    const bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.Q.value = 12;
    bp.frequency.value = cfg.freqMin + Math.random() * (cfg.freqMax - cfg.freqMin);
    const g = ctx.createGain();
    const peak = cfg.gain * (0.5 + Math.random() * 0.7);
    const dur = 0.05 + Math.random() * 0.06;
    g.gain.setValueAtTime(0.0001, tt);
    g.gain.linearRampToValueAtTime(peak, tt + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, tt + dur);
    src.connect(bp).connect(g).connect(masterGain);
    src.start(tt); src.stop(tt + dur + 0.05);
  }
}

function playDrip(cfg) {
  const t = ctx.currentTime;
  const o = ctx.createOscillator(); o.type = "sine";
  const f = cfg.freqMin + Math.random() * (cfg.freqMax - cfg.freqMin);
  o.frequency.setValueAtTime(f, t);
  o.frequency.exponentialRampToValueAtTime(Math.max(40, f * 0.6), t + 0.12);
  const g = ctx.createGain();
  const peak = cfg.gain * (0.6 + Math.random() * 0.6);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(peak, t + 0.005);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
  o.connect(g).connect(masterGain);
  o.start(t); o.stop(t + 0.25);
}

function playDebris(cfg) {
  // low scuff/thud: lowpass noise burst
  const t = ctx.currentTime;
  const dur = 0.15 + Math.random() * 0.2;
  const src = noiseSource();
  const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 400 + Math.random() * 300;
  const g = ctx.createGain();
  const peak = cfg.gain * (0.5 + Math.random() * 0.7);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(peak, t + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(lp).connect(g).connect(masterGain);
  src.start(t); src.stop(t + dur + 0.05);
}

function playGenHum(cfg) {
  // occasional generator hum burst (2–4s) with subtle amplitude modulation
  const t = ctx.currentTime;
  const dur = 2 + Math.random() * 2;
  const o = ctx.createOscillator(); o.type = "sawtooth"; o.frequency.value = 100 + Math.random() * 20;
  const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 220;
  const g = ctx.createGain();
  const peak = cfg.gain;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(peak, t + 0.4);
  g.gain.setValueAtTime(peak, t + Math.max(0.6, dur - 0.5));
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  const am = ctx.createOscillator(); am.frequency.value = 8 + Math.random() * 4;
  const amG = ctx.createGain(); amG.gain.value = 0.15;
  am.connect(amG).connect(g.gain);
  o.connect(lp).connect(g).connect(masterGain);
  o.start(t); o.stop(t + dur + 0.05); am.start(t); am.stop(t + dur + 0.05);
}

function playElecTonal(cfg) {
  // faint electrical tonal ping
  const t = ctx.currentTime;
  const o = ctx.createOscillator(); o.type = "sine";
  const f = cfg.freqMin + Math.random() * (cfg.freqMax - cfg.freqMin);
  o.frequency.setValueAtTime(f, t);
  const g = ctx.createGain();
  const peak = cfg.gain;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(peak, t + 0.1);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 1.2);
  o.connect(g).connect(masterGain);
  o.start(t); o.stop(t + 1.3);
}

// ── per-zone configurations ─────────────────────────────────────────
const ZONES = {
  reservoir: {
    cont: [
      { type: "wind", cutoff: 480, gain: 0.08 },
      { type: "hum", freq: 58, gain: 0.04 },
    ],
    shots: [
      { play: playCreak, cfg: { freqMin: 250, freqMax: 900, dur: 0.5, gain: 0.06 }, min: 8, max: 18 },
      { play: playDrip, cfg: { freqMin: 800, freqMax: 1500, gain: 0.05 }, min: 6, max: 14 },
    ],
  },
  dryGulch: {
    cont: [
      { type: "wind", cutoff: 700, gain: 0.07 },
      { type: "murmur", gain: 0.03 },
    ],
    shots: [
      { play: playRattle, cfg: { freqMin: 1800, freqMax: 3500, gain: 0.05 }, min: 8, max: 16 },
      { play: playDebris, cfg: { gain: 0.05 }, min: 10, max: 20 },
      { play: playGenHum, cfg: { gain: 0.03 }, min: 15, max: 30 },
    ],
  },
  overworld: {
    cont: [
      { type: "wind", cutoff: 600, gain: 0.11 },
      { type: "powerbuzz", freq: 120, gain: 0.014 },
    ],
    shots: [
      { play: playCreak, cfg: { freqMin: 200, freqMax: 700, dur: 0.6, gain: 0.05 }, min: 10, max: 20 },
      { play: playDebris, cfg: { gain: 0.06 }, min: 8, max: 16 },
    ],
  },
  quietStretch: {
    cont: [
      { type: "wind", cutoff: 400, gain: 0.06 },
      { type: "drone", freq: 1400 },
    ],
    shots: [
      { play: playCreak, cfg: { freqMin: 180, freqMax: 600, dur: 0.7, gain: 0.04 }, min: 12, max: 24 },
      { play: playElecTonal, cfg: { freqMin: 1200, freqMax: 2200, gain: 0.02 }, min: 10, max: 20 },
    ],
  },
};

function teardown() {
  if (schedulerId) { clearInterval(schedulerId); schedulerId = null; }
  for (const l of layers) { l.stop(); l.disconnect(); }
  layers = [];
  oneShots = [];
  droneGain = null;
}

function applyDroneGain() {
  if (!droneGain || !ctx) return;
  const t = ctx.currentTime;
  const v = 0.004 + ravineFactor * 0.018;
  droneGain.gain.cancelScheduledValues(t);
  droneGain.gain.setTargetAtTime(v, t, 0.5);
}

function schedulerTick() {
  if (!ctx || !active || muted) return;
  const now = ctx.currentTime;
  for (const s of oneShots) {
    if (now >= s.nextFire) {
      try { s.play(s.cfg); } catch {}
      s.nextFire = now + s.min + Math.random() * (s.max - s.min);
    }
  }
}

export const ambientAudio = {
  init() {
    if (started) return;
    started = true;
    try {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return;
      ctx = new Ctor();
      masterGain = ctx.createGain();
      masterGain.gain.value = 0;
      masterGain.connect(ctx.destination);
      noiseBuffer = makeNoiseBuffer(ctx);
    } catch {
      ctx = null;
    }
  },
  resume() {
    if (ctx && ctx.state === "suspended") ctx.resume().catch(() => {});
  },
  setZone(z) {
    if (!ctx) return;
    teardown();
    const cfg = ZONES[z];
    if (!cfg) return;
    for (const c of cfg.cont) {
      if (c.type === "wind") layers.push(buildWind(c));
      else if (c.type === "hum") layers.push(buildHum(c));
      else if (c.type === "murmur") layers.push(buildMurmur(c));
      else if (c.type === "powerbuzz") layers.push(buildPowerBuzz(c));
      else if (c.type === "drone") { const d = buildDrone(c); layers.push(d); droneGain = d.gain; }
    }
    const now = ctx.currentTime;
    oneShots = cfg.shots.map((s) => ({ ...s, nextFire: now + s.min + Math.random() * (s.max - s.min) }));
    schedulerId = setInterval(schedulerTick, 400);
    applyDroneGain();
  },
  setActive(a) { active = !!a; applyMaster(); },
  setVolumes(m, s) { masterVol = m; sfxVol = s; applyMaster(); },
  setMuted(m) { muted = !!m; applyMaster(); },
  setRavineFactor(f) { ravineFactor = Math.max(0, Math.min(1, f)); applyDroneGain(); },
  destroy() {
    teardown();
    if (ctx) { try { ctx.close(); } catch {} ctx = null; masterGain = null; }
    started = false;
  },
};
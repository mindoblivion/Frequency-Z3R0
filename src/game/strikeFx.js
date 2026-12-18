// Shared feedback state and audio for the exploration Strike action.
// attackAnim is read by PlayerModel to drive the weapon-swing animation on the
// right (cybernetic) arm. triggerStrikeFx plays the swing sound (always) +
// impact sound (hit only), and dispatches a DOM event the StrikeFx HUD overlay
// listens for. No game logic lives here — it is pure presentation.
import { getSettings, reduceFlashing } from "@/game/settings";

export const attackAnim = { current: { active: false, t: 0, hit: false } };

let ac = null;
function audioCtx() {
  if (typeof window === "undefined") return null;
  if (!ac) {
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return null;
    ac = new C();
  }
  if (ac.state === "suspended") ac.resume();
  return ac;
}

function sfxVolume() {
  const s = getSettings();
  return (s.audio.master / 100) * (s.audio.sfx / 100);
}

// Short filtered-noise whoosh — plays on every strike (hit or whiff).
export function playSwing() {
  const c = audioCtx();
  if (!c) return;
  const vol = sfxVolume();
  if (vol <= 0) return;
  const now = c.currentTime;
  const dur = 0.18;
  const buf = c.createBuffer(1, Math.ceil(c.sampleRate * dur), c.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < data.length; i++) {
    const p = i / data.length;
    data[i] = (Math.random() * 2 - 1) * Math.sin(p * Math.PI) * 0.6;
  }
  const src = c.createBufferSource();
  src.buffer = buf;
  const filter = c.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.setValueAtTime(600, now);
  filter.frequency.exponentialRampToValueAtTime(2400, now + dur * 0.6);
  filter.Q.value = 1.5;
  const gain = c.createGain();
  gain.gain.setValueAtTime(0.12 * vol, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
  src.connect(filter).connect(gain).connect(c.destination);
  src.start(now);
  src.stop(now + dur);
}

// Low thud + high click — plays only when the strike connects with an enemy.
export function playImpact() {
  const c = audioCtx();
  if (!c) return;
  const vol = sfxVolume();
  if (vol <= 0) return;
  const now = c.currentTime;
  const osc = c.createOscillator();
  osc.type = "sine";
  osc.frequency.setValueAtTime(140, now);
  osc.frequency.exponentialRampToValueAtTime(50, now + 0.15);
  const gain = c.createGain();
  gain.gain.setValueAtTime(0.2 * vol, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
  osc.connect(gain).connect(c.destination);
  osc.start(now);
  osc.stop(now + 0.2);
  const dur = 0.04;
  const buf = c.createBuffer(1, Math.ceil(c.sampleRate * dur), c.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (c.sampleRate * 0.008));
  const src = c.createBufferSource();
  src.buffer = buf;
  const hgain = c.createGain();
  hgain.gain.value = 0.15 * vol;
  src.connect(hgain).connect(c.destination);
  src.start(now);
}

// Called by AmbushSystem on every Strike press. Triggers the weapon-swing
// animation (always), the swing sound (always), and on a hit the impact sound
// + a DOM event for the HUD slash flash (suppressed by reduceFlashing).
export function triggerStrikeFx(hit) {
  attackAnim.current = { active: true, t: 0, hit };
  playSwing();
  if (hit) {
    playImpact();
    if (!reduceFlashing()) {
      window.dispatchEvent(new CustomEvent("strike-hit"));
    }
  }
}
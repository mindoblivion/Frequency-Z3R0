import assert from "node:assert/strict";

let intervalCallback;
let startedFrequencies = [];

class AudioParamMock {
  value = 0;
  setValueAtTime(value) { this.value = value; }
  linearRampToValueAtTime(value) { this.value = value; }
  exponentialRampToValueAtTime(value) { this.value = value; }
  setTargetAtTime(value) { this.value = value; }
}
class AudioNodeMock {
  constructor() {
    this.gain = new AudioParamMock();
    this.frequency = new AudioParamMock();
    this.detune = new AudioParamMock();
    this.onended = null;
  }
  connect() { return this; }
  disconnect() {}
  start() { if (this.frequency.value > 0) startedFrequencies.push(this.frequency.value); }
  stop() { this.onended?.(); }
}
class AudioContextMock {
  constructor() { this.state = "suspended"; this.currentTime = 1; this.destination = new AudioNodeMock(); }
  createGain() { return new AudioNodeMock(); }
  createOscillator() { return new AudioNodeMock(); }
  createBiquadFilter() { return new AudioNodeMock(); }
  async resume() { this.state = "running"; }
  async close() { this.state = "closed"; }
}

globalThis.window = {
  AudioContext: AudioContextMock,
  setInterval(callback) { intervalCallback = callback; return 1; },
  clearInterval() {},
};

const { music } = await import("../src/game/music.js");
music.init();
music.setMix({ master: 0.8, music: 0.7, combat: false, muted: false });
await music.resume();
intervalCallback();
const titleFrequencies = [...startedFrequencies];
assert.ok(titleFrequencies.length >= 2, "title theme schedules audible notes");

music.setMode("game");
intervalCallback();
const gameFrequencies = startedFrequencies.slice(titleFrequencies.length);
assert.ok(gameFrequencies.length >= 2, "gameplay theme schedules audible notes");
assert.notDeepEqual(gameFrequencies, titleFrequencies, "title and gameplay arrangements are distinct");

music.setMix({ combat: true });
music.destroy();
assert.equal(music.ctx, null, "audio context is released on teardown");
console.log("Music smoke passed: distinct title/gameplay arrangements, mix control, and teardown.");
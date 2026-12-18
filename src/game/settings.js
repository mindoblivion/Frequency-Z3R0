// Player/device settings — separate from game-save data. Persisted to
// localStorage so a New Game never resets them. Pure external store (no
// dependency on the game store) so combat, camera, and HUD can all read it
// without a circular import. UI open/close state lives here too (not persisted).
import { useSyncExternalStore } from "react";

const STORAGE_KEY = "frequency-zero-settings-v1";

export const DEFAULT_SETTINGS = {
  gameplay: {
    combatCamera: true, // cinematic angle cuts during combat
    tutorialPrompts: true, // show wrist-unit onboarding hints
  },
  display: {
    brightness: 50, // 0..100 (50 = neutral)
    uiScale: 100, // 80..120 (100 = neutral)
    screenShake: true,
    motionBlur: true, // smooth camera motion during cinematic cuts
  },
  audio: {
    master: 80,
    music: 70,
    sfx: 80,
    voice: 80,
    muteOnBackground: true,
  },
  accessibility: {
    textSize: "medium", // "small" | "medium" | "large"
    colorblind: false,
    timingForgiveness: false,
    reduceFlashing: false,
  },
  language: "en",
};

const TEXT_SCALE = { small: 0.9, medium: 1.0, large: 1.15 };

const clone = (o) => JSON.parse(JSON.stringify(o));

function loadSettings() {
  if (typeof localStorage === "undefined") return clone(DEFAULT_SETTINGS);
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return clone(DEFAULT_SETTINGS);
    const p = JSON.parse(raw);
    return {
      gameplay: { ...DEFAULT_SETTINGS.gameplay, ...p.gameplay },
      display: { ...DEFAULT_SETTINGS.display, ...p.display },
      audio: { ...DEFAULT_SETTINGS.audio, ...p.audio },
      accessibility: { ...DEFAULT_SETTINGS.accessibility, ...p.accessibility },
      language: p.language || DEFAULT_SETTINGS.language,
    };
  } catch {
    return clone(DEFAULT_SETTINGS);
  }
}

let settings = loadSettings();
const listeners = new Set();
const setSettings = (patch) => {
  settings = { ...settings, ...patch };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    /* private mode — keep in-memory */
  }
  listeners.forEach((l) => l());
};

export const getSettings = () => settings;
export const subscribeSettings = (l) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
export const useSettings = () => useSyncExternalStore(subscribeSettings, getSettings);

export const settingsActions = {
  update(group, key, value) {
    if (group) setSettings({ [group]: { ...settings[group], [key]: value } });
    else setSettings({ [key]: value });
  },
  reset() {
    setSettings(clone(DEFAULT_SETTINGS));
  },
};

// --- overlay open/close (UI state, not persisted) ---
let open = false;
const openListeners = new Set();
const setOpen = (v) => {
  open = v;
  openListeners.forEach((l) => l());
};
export const getSettingsOpen = () => open;
export const useSettingsOpen = () => useSyncExternalStore(
  (l) => {
    openListeners.add(l);
    return () => openListeners.delete(l);
  },
  getSettingsOpen
);
export const openSettings = () => setOpen(true);
export const closeSettings = () => setOpen(false);

// --- live gameplay helpers (read current settings without subscribing) ---
// Difficulty lives in the game save (per-playthrough), not device settings.
// The store registers a provider so these helpers read the active save's tier
// without a circular import (settings never imports the store).
let difficultyProvider = () => "steady";
export const setDifficultyProvider = (fn) => {
  difficultyProvider = fn;
};
export const enemyDamageMult = () => {
  const d = difficultyProvider();
  if (d === "critical") return 1.25;
  if (d === "clear") return 0.75;
  return 1.0;
};
export const timingWindowMult = () => {
  const d = difficultyProvider();
  const diff = d === "critical" ? 0.85 : d === "clear" ? 1.2 : 1.0;
  const forgive = settings.accessibility.timingForgiveness ? 1.15 : 1.0;
  return diff * forgive;
};
export const combatCameraEnabled = () => settings.gameplay.combatCamera;
export const screenShakeEnabled = () => settings.display.screenShake;
export const motionBlurEnabled = () => settings.display.motionBlur;
export const tutorialPromptsEnabled = () => settings.gameplay.tutorialPrompts;
export const colorblindMode = () => settings.accessibility.colorblind;
export const reduceFlashing = () => settings.accessibility.reduceFlashing;
export const textScale = () => TEXT_SCALE[settings.accessibility.textSize] ?? 1;

export const LANGUAGES = [
  { code: "en", label: "English" },
  { code: "es", label: "Español", soon: true },
  { code: "fr", label: "Français", soon: true },
  { code: "de", label: "Deutsch", soon: true },
  { code: "ja", label: "日本語", soon: true },
];
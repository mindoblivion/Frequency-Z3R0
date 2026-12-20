// Save/load persistence in local storage only (no accounts, "main" slot).
// Snapshots the shared store + player position; auto-saves when quests,
// reputation, or flags change, on a 60s timer, but never mid-combat or
// mid-dialogue. The store is untouched — this module only reads it.
import { getState, subscribe } from "./store";
import { playerPosition } from "./playerRef";

const AUTOSAVE_MS = 60000;
const LOCAL_KEY = "freqz3r0_save_main";

let dirty = false;
let started = false;
let lastSig = "";

const snapshot = () => {
  const s = getState();
  const p = playerPosition.current;
  return {
    savedAt: Date.now(),
    zone: s.zone,
    position: { x: p.x, z: p.z, yaw: p.yaw || 0 },
    stats: s.stats,
    survival: s.survival,
    reputation: s.reputation,
    flags: s.flags,
    hp: s.hp,
    difficulty: s.difficulty,
    quests: s.quests,
    inventory: s.inventory,
    endingPath: s.endingPath,
    wristUnit: s.wristUnit,
    uiTier: s.uiTier,
    modules: s.modules,
    party: s.party,
    tutorial: s.tutorial,
    explored: s.explored,
    upgradePoints: s.upgradePoints,
    upgrades: s.upgrades,
    attributePoints: s.attributePoints,
    skillPoints: s.skillPoints,
    progression: s.progression,
    perks: s.perks,
    relationship: s.relationship,
    equipment: s.equipment,
    flask: s.flask,
  };
};


// Returns true if a save was written, false when skipped (combat/dialogue)
// or when local storage is unavailable/full.
export async function saveGame() {
  const s = getState();
  if (s.combat || s.dialogue) return false;
  const data = snapshot();
  try {
    localStorage.setItem(LOCAL_KEY, JSON.stringify(data));
  } catch {
    return false;
  }
  dirty = false;
  return true;
}

// Returns the saved snapshot, or null for a fresh game.
export async function loadSave() {
  try {
    const local = localStorage.getItem(LOCAL_KEY);
    if (local) {
      const parsed = JSON.parse(local);
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) return parsed;
    }
  } catch {
    // localStorage unavailable or malformed — start fresh.
  }
  return null;
}

// Detect store changes immediately and mutable player-position changes on the
// periodic tick. Flush on background/pagehide so recent movement and survival
// state are not lost when Android suspends or destroys the WebView.
export function initPersistence() {
  if (started) return;
  started = true;

  const signature = () => {
    const s = getState();
    const p = playerPosition.current;
    return JSON.stringify([
      s.zone, p.x, p.z, p.yaw || 0, s.stats, s.survival, s.hp, s.difficulty,
      s.quests, s.reputation, s.flags, s.inventory, s.party, s.tutorial,
      s.explored, s.upgradePoints, s.upgrades, s.attributePoints, s.skillPoints,
      s.progression, s.perks, s.relationship, s.equipment, s.uiTier, s.modules, s.flask,
    ]);
  };
  const syncDirty = () => {
    const sig = signature();
    if (sig !== lastSig) {
      lastSig = sig;
      dirty = true;
    }
  };
  lastSig = signature();
  subscribe(syncDirty);

  const flush = async () => {
    syncDirty(); // player position is mutable and may not notify the store
    if (!dirty) return;
    const s = getState();
    if (s.combat || s.dialogue) return;
    try {
      await saveGame();
    } catch {
      // keep playing; the dirty flag stays set and the next flush retries
    }
  };

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) flush();
  });
  window.addEventListener("pagehide", flush);

  setInterval(async () => {
    syncDirty();
    await flush();
  }, AUTOSAVE_MS);
}
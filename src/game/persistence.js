// Save/load persistence on Base44 storage (one record per user, "main" slot).
// Snapshots the shared store + player position; auto-saves when quests,
// reputation, or flags change, on a 60s timer, but never mid-combat or
// mid-dialogue. The store is untouched — this module only reads it.
import { base44 } from "@/api/base44Client";
import { getState, subscribe } from "./store";
import { playerPosition } from "./playerRef";

const SLOT = "main";
const AUTOSAVE_MS = 60000;
const LOCAL_KEY = "freqz3r0_save_main";

let saveId = null;
let userId = null;
let dirty = false;
let started = false;
let lastSig = "";

const snapshot = () => {
  const s = getState();
  const p = playerPosition.current;
  return {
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

async function getUserId() {
  if (!userId) {
    const me = await base44.auth.me();
    userId = me.id;
  }
  return userId;
}

// Returns true if a save was written, false when skipped (combat/dialogue).
// Authenticated users save to the database; unauthenticated users fall back
// to localStorage so the game is playable (and savable) without login.
export async function saveGame() {
  const s = getState();
  if (s.combat || s.dialogue) return false;
  const data = snapshot();

  // Auth service outages must not disable the local save fallback.
  let authed = false;
  try { authed = await base44.auth.isAuthenticated(); } catch { /* use local storage */ }
  if (authed) {
    try {
      const uid = await getUserId();
      if (!saveId) {
        const existing = await base44.entities.GameSave.filter({ slot: SLOT, created_by_id: uid }, "-updated_date", 5);
        saveId = existing[0]?.id || null;
      }
      if (saveId) {
        await base44.entities.GameSave.update(saveId, { data });
      } else {
        const rec = await base44.entities.GameSave.create({ slot: SLOT, data });
        saveId = rec.id;
      }
      dirty = false;
      return true;
    } catch {
      // DB write failed — fall through to localStorage
    }
  }

  // Local fallback (unauthenticated or DB failure)
  localStorage.setItem(LOCAL_KEY, JSON.stringify(data));
  dirty = false;
  return true;
}

// Returns the saved snapshot, or null for a fresh game.
export async function loadSave() {
  // Auth service outages must not make an existing local save look like a new game.
  let authed = false;
  try { authed = await base44.auth.isAuthenticated(); } catch { /* use local storage */ }
  if (authed) {
    try {
      const uid = await getUserId();
      const list = await base44.entities.GameSave.filter({ slot: SLOT, created_by_id: uid }, "-updated_date", 5);
      if (list[0]) return list[0].data;
    } catch {
      // DB read failed — fall through to localStorage
    }
  }

  // Local fallback
  try {
    const local = localStorage.getItem(LOCAL_KEY);
    if (local) return JSON.parse(local);
  } catch {
    // localStorage unavailable
  }
  return null;
}

// Marks dirty whenever quests, reputation, or completion flags change,
// then flushes on the periodic timer once it's safe to save.
export function initPersistence() {
  if (started) return;
  started = true;
  subscribe(() => {
    const s = getState();
    const sig = JSON.stringify([s.quests, s.reputation, s.flags, s.inventory, s.party, s.perks, s.relationship, s.equipment, s.uiTier, s.modules, s.flask]);
    if (sig !== lastSig) {
      lastSig = sig;
      dirty = true;
    }
  });
  setInterval(async () => {
    if (!dirty) return;
    const s = getState();
    if (s.combat || s.dialogue || s.paused) return;
    try {
      await saveGame();
    } catch {
      // keep playing; the dirty flag stays set and we retry next tick
    }
  }, AUTOSAVE_MS);
}
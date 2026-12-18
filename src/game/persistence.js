// Save/load persistence on Base44 storage (one record per user, "main" slot).
// Snapshots the shared store + player position; auto-saves when quests,
// reputation, or flags change, on a 60s timer, but never mid-combat or
// mid-dialogue. The store is untouched — this module only reads it.
import { base44 } from "@/api/base44Client";
import { getState, subscribe } from "./store";
import { playerPosition } from "./playerRef";
import { chooseNewestSave } from "./saveVersion";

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

  // Write the local recovery copy before any network request so Android page
  // suspension cannot interrupt the only durable save attempt.
  let localSaved = false;
  try {
    localStorage.setItem(LOCAL_KEY, JSON.stringify(data));
    localSaved = true;
  } catch { /* the authenticated database may still accept the save */ }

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
  if (!localSaved) {
    try {
      localStorage.setItem(LOCAL_KEY, JSON.stringify(data));
      localSaved = true;
    } catch {
      return false;
    }
  }
  dirty = false;
  return localSaved;
}

// Returns the saved snapshot, or null for a fresh game.
export async function loadSave() {
  // Read the recovery copy first. A previous database outage may have left it
  // newer than the cloud record, so never blindly prefer any cloud result.
  let localSave = null;
  try {
    const local = localStorage.getItem(LOCAL_KEY);
    if (local) {
      const parsed = JSON.parse(local);
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) localSave = parsed;
    }
  } catch {
    // localStorage unavailable or malformed — try the authenticated copy.
  }

  // Auth service outages must not make an existing local save look like a new game.
  let authed = false;
  try { authed = await base44.auth.isAuthenticated(); } catch { /* use local storage */ }
  if (authed) {
    try {
      const uid = await getUserId();
      const list = await base44.entities.GameSave.filter({ slot: SLOT, created_by_id: uid }, "-updated_date", 5);
      return chooseNewestSave(localSave, list[0]?.data || null);
    } catch {
      // DB read failed — return the recovery copy below.
    }
  }

  return localSave;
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
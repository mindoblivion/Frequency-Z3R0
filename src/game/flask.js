// Healing Flask — isolated, reusable charge-based healing item.
//
// This module is PURE: it holds config + helper functions only. The live state
// lives in the store (state.flask) and is persisted via persistence.js. The
// store wires useFlask() / upgradeFlaskCapacity() / upgradeFlaskPotency() /
// the rest() refill; this module imports nothing from the store so it can be
// reused as the template for future charge-based items.
//
// Upgrade model: capacity and potency each have an explicit upgrade LEVEL
// (0 → 1 → 2). The resolved maxCharges / healPct are DERIVED from the level
// via the tables below — never set directly. state.flask keeps the resolved
// values (maxCharges, healPct) synchronized with the levels so existing
// useFlask / UI code keeps working without reading levels.
export const FLASK = {
  id: "healingFlask",
  name: "Healing Flask",
  description:
    "A pressurized stim-pod in a ribbed metal cage. Restores 35% of a character's max HP. Refills at any Flag checkpoint.",
  // Upgrade-level → resolved value tables. Level 0 is the default for new and
  // migrated saves; level 2 (maxUpgradeLevel) is the hard cap. These tables are
  // the single source of truth — the base/cap scalars below are derived from
  // them so existing FLASK.healPct / FLASK.maxCapacity readers keep working.
  capacityByLevel: [3, 4, 5],
  potencyByLevel: [0.35, 0.425, 0.5],
  maxUpgradeLevel: 2,
  // Upgrade-component requirements: installing the next level of a track
  // consumes one of its corresponding component. The IDs reference items
  // defined in items.js (the item registry); flask.js holds only the string
  // IDs to avoid importing the registry (no circular dependency).
  upgradeComponents: { capacity: "flaskcapcell", potency: "flaskpotcatalyst" },
  get startCharges() { return this.capacityByLevel[0]; },
  get maxCapacity() { return this.capacityByLevel[this.maxUpgradeLevel]; },
  get healPct() { return this.potencyByLevel[0]; },
  get maxHealPct() { return this.potencyByLevel[this.maxUpgradeLevel]; },
};

// Fresh flask slice for initialState — capacity level 0 / potency level 0.
export function defaultFlask() {
  return {
    charges: capacityForLevel(0),
    maxCharges: capacityForLevel(0),
    healPct: potencyForLevel(0),
    capacityLevel: 0,
    potencyLevel: 0,
  };
}

// Coerce a loaded/persisted flask slice into a valid shape. Old saves
// (pre-upgrade-level) carry only { charges, maxCharges, healPct }; their
// legacy resolved values are mapped back to a matching upgrade level when
// possible, otherwise they migrate safely to level 0. The resolved values
// are then re-derived from the levels so state stays synchronized.
export function normalizeFlask(data) {
  const base = defaultFlask();
  if (!data || typeof data !== "object") return base;
  const capacityLevel = clampInt(
    data.capacityLevel ?? levelForCapacity(data.maxCharges),
    0, FLASK.maxUpgradeLevel
  );
  const potencyLevel = clampInt(
    data.potencyLevel ?? levelForPotency(data.healPct),
    0, FLASK.maxUpgradeLevel
  );
  const maxCharges = capacityForLevel(capacityLevel);
  const healPct = potencyForLevel(potencyLevel);
  const charges = clampInt(data.charges, 0, maxCharges);
  return { charges, maxCharges, healPct, capacityLevel, potencyLevel };
}

// Pure use-resolution: given a target descriptor { maxHp, current } and the
// current healPct (from state.flask.healPct), returns whether the flask can
// fire and how much it would heal. Side-effect free; the caller owns state.
export function computeFlaskUse(target, healPct = FLASK.healPct) {
  if (!target || !target.maxHp || target.current == null) return { canUse: false };
  if (target.current >= target.maxHp) return { canUse: false, full: true, maxHp: target.maxHp, current: target.current };
  const heal = Math.round(healPct * target.maxHp);
  return { canUse: true, heal, maxHp: target.maxHp, current: target.current };
}

// Presentation helper: formats the live healPct (0.35 / 0.425 / 0.5) as a
// human label for the Flask UI ("35", "42.5", "50"). Pure — takes the value,
// no store import — so the exploration chip and combat target picker share one
// formatter and both read the live state.flask.healPct as the source of truth.
export function formatHealPct(healPct = FLASK.healPct) {
  const pct = Math.round(healPct * 100 * 10) / 10;
  return Number.isInteger(pct) ? String(pct) : String(pct);
}

// ── Upgrade-level helpers ──────────────────────────────────────────────
// Capacity and potency share the same level structure (0 → maxUpgradeLevel),
// so a single canUpgradeLevel / nextLevel pair drives both. The per-track
// helpers resolve a level to its concrete value.
export function canUpgradeLevel(level) {
  return (level ?? 0) < FLASK.maxUpgradeLevel;
}
export function nextLevel(level) {
  return Math.min(FLASK.maxUpgradeLevel, (level ?? 0) + 1);
}
export function capacityForLevel(level) {
  return FLASK.capacityByLevel[clampInt(level, 0, FLASK.maxUpgradeLevel)];
}
export function potencyForLevel(level) {
  return FLASK.potencyByLevel[clampInt(level, 0, FLASK.maxUpgradeLevel)];
}

// The component item ID required to install the next level of a given upgrade
// track ("capacity" | "potency"). Returns null for an unknown track.
export function requiredFlaskComponent(track) {
  return FLASK.upgradeComponents[track] || null;
}

// Whether the inventory holds at least one of the required component for the
// given track. Pure: takes the inventory array (state.inventory), no store
// import. Used by the Wrist Unit panel (display) and the store's upgrade
// actions (enforcement) so the check lives in one place.
export function hasFlaskUpgradeComponent(inventory, track) {
  const id = requiredFlaskComponent(track);
  if (!id) return false;
  const stack = (inventory || []).find((s) => s.id === id);
  return !!stack && stack.quantity > 0;
}

// Migration helpers — map a legacy resolved value back to its upgrade level
// (used when loading old saves that predate the level fields). Unknown
// values fall back to level 0.
function levelForCapacity(maxCharges) {
  const n = Number(maxCharges);
  if (!Number.isFinite(n)) return 0;
  const idx = FLASK.capacityByLevel.indexOf(Math.round(n));
  return idx >= 0 ? idx : 0;
}
function levelForPotency(healPct) {
  const n = Number(healPct);
  if (!Number.isFinite(n)) return 0;
  const idx = FLASK.potencyByLevel.findIndex((v) => Math.abs(v - n) < 1e-6);
  return idx >= 0 ? idx : 0;
}

function clampInt(v, lo, hi) {
  const n = Math.round(Number(v));
  if (!Number.isFinite(n)) return lo;
  return Math.max(lo, Math.min(hi, n));
}
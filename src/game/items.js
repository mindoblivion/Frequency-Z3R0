// Item registry — pure data, separate from UI (matches the dialogue/quest
// data pattern). Inventory stacks in the store only carry { id, name,
// quantity }; description/type/use are looked up here by id.
//
// type: "consumable" (usable from the inventory panel), "quest" (story
// items that unlock dialogue branches), "misc" (flavor/loot).
// use.survival → [hungerDelta, radiationDelta] applied on use.
export const ITEMS = {
  ration: {
    id: "ration",
    name: "Compact ration",
    type: "consumable",
    icon: "Apple",
    description: "Dusty protein bar. Takes the edge off hunger. Tastes like drywall and standing orders.",
    consumable: {
      target: "self",
      combat: true,
      explore: true,
      effect: { type: "survival", hunger: -25, radiation: 0 },
    },
  },
  radaway: {
    id: "radaway",
    name: "Rad-away",
    type: "consumable",
    icon: "Droplet",
    description: "Bitter amber drops scavenged from a med-cart. Flushes radiation from the blood.",
    consumable: {
      target: "self",
      combat: true,
      explore: true,
      effect: { type: "survival", hunger: 0, radiation: -30 },
    },
  },
  medpatch: {
    id: "medpatch",
    name: "Med Patch",
    type: "consumable",
    icon: "HeartPulse",
    description: "A foil-wrapped trauma patch. Seals wounds and kicks the body's repair into overdrive — restores 25% of a character's max HP.",
    consumable: {
      target: "partyMember",
      combat: true,
      explore: true,
      effect: { type: "hp", healPct: 0.25 },
    },
  },
  // Combat-only revive stim: jolts a downed (0 HP) ally back into the fight at
  // half strength. Uses the dedicated "revive" effect type (not "hp") so
  // computeConsumableUse can enforce the inverse eligibility — usable ONLY on
  // downed members, never on living ones. No pickup placement yet.
  stim: {
    id: "stim",
    name: "Adrenal Stim",
    type: "consumable",
    icon: "Syringe",
    description: "A pressurized adrenal shot scavenged from a med-cart. Jolts a downed ally back into the fight at half strength. Combat only.",
    consumable: {
      target: "partyMember",
      combat: true,
      explore: false,
      effect: { type: "revive", healPct: 0.5 },
    },
  },
  scrap: {
    id: "scrap",
    name: "Machine scrap",
    type: "misc",
    description: "Servo housings and logic-strut stripped from an Administrator frame. No use yet — somebody will want it.",
  },
  // Healing Flask upgrade components — stackable misc materials consumed by
  // the Wrist Unit when installing a flask upgrade (see flask.js →
  // FLASK.upgradeComponents / requiredFlaskComponent). They are NOT consumables
  // (not usable from the pack); the Wrist Unit's install action checks and
  // consumes them. No acquisition source exists yet.
  flaskcapcell: {
    id: "flaskcapcell",
    name: "Flask Capacity Cell",
    type: "misc",
    description:
      "A pressurized charge-cell scavenged from a med-cart reservoir. The Wrist Unit can install it to expand the Healing Flask's charge capacity by one tier.",
  },
  flaskpotcatalyst: {
    id: "flaskpotcatalyst",
    name: "Flask Potency Catalyst",
    type: "misc",
    description:
      "A concentrated amber catalyst that sharpens the Healing Flask's serum. The Wrist Unit can install it to raise the flask's healing potency by one tier.",
  },
  manifest: {
    id: "manifest",
    name: "Subject roster page",
    type: "quest",
    description: "A water-stained pre-blackout donor roster. One name on it matches the wrist unit's loop.",
  },
  mutantgland: {
    id: "mutantgland",
    name: "Irradiated gland",
    type: "misc",
    description: "A fist-sized organ pulled from the mutant's chest, still warm, ticking with the same count as the wrist unit. No use yet — but it hums louder near the Archive.",
  },
  fieldlog: {
    id: "fieldlog",
    name: "Irradiated field log",
    type: "quest",
    description: "A pre-blackout researcher's log, pages fused with glassy radiation burns. The last entries say the Archive was sealed not to protect the data — but to cage what the data woke.",
  },
  journal: {
    id: "journal",
    name: "Scavenger's journal",
    type: "quest",
    description: "The dead picker's bone-dry journal: a count that's wrong at the dam, six names with no graves, and a torn-out last page.",
  },
  cuffcounter: {
    id: "cuffcounter",
    name: "Cuff-counter",
    type: "misc",
    description: "A rusted tally device still ticking on your wrist. Whatever it measures, it hasn't stopped counting since the blackout.",
  },
};

// World pickups for consumable items — mirrors the EQUIP_PICKUPS /
// PERK_PICKUPS pattern. Each entry grants `quantity` of `item` (an ITEMS id)
// through the existing addItem() action and is permanently marked collected
// via state.flags[`item_${id}`], which already persists through the save
// snapshot. No pickup locations are defined yet — add entries here to place
// them in the world.
//
// Entry shape:
//   { id, item, quantity, x, z, zone, visual? }
//   - id:       unique pickup id (used in the flag key)
//   - item:     ITEMS id to grant
//   - quantity: stack size added on collection
//   - x, z:     world position
//   - zone:     zone id the pickup renders in
//   - visual:   optional { color, label? } override. When absent the pickup
//               renders with the default amber cache appearance (unchanged for
//               existing entries). `color` is a CSS color used for the cache
//               octahedron + ground ring; `label` is an optional short string
//               rendered as a floating tag above the cache. See
//               FLASK_PICKUP_VISUALS for ready-made presets.
// Ready-made visual presets for Flask upgrade components, so ITEM_PICKUPS
// entries can give them a distinct appearance without re-specifying the
// color/label each time. Declared BEFORE ITEM_PICKUPS so entries can reference
// the preset by name without hitting a temporal-dead-zone error. The colors
// read clearly against the desert ground at exploration camera distance and
// on mobile: cool cyan for the capacity cell, vivid orange for the potency
// catalyst — both distinct from the default amber.
export const FLASK_PICKUP_VISUALS = {
  flaskcapcell: { color: "#39d0c0", label: "CAP CELL" },
  flaskpotcatalyst: { color: "#ff8c3a", label: "POTENCY" },
};

export const ITEM_PICKUPS = [
  // Early-game Med Patch caches in the Dry Reservoir Valley — placed on open
  // ground along the player's first routes from the spawn (0, 34): the
  // highway approach and the road west toward the radio camp. None overlap a
  // collider (see ZONES.reservoir.colliders) and all sit within bounds (62).
  // Auto-collected on proximity via ItemPickups + collectItemPickup; the
  // item_<id> flag persists collection across save/load.
  { id: "medpatch_01", item: "medpatch", quantity: 1, x: 0, z: 26, zone: "reservoir" },
  { id: "medpatch_02", item: "medpatch", quantity: 1, x: -12, z: 16, zone: "reservoir" },
  { id: "medpatch_03", item: "medpatch", quantity: 1, x: -28, z: 26, zone: "reservoir" },
  // Permanent one-time Flask upgrade-component caches. Both use the
  // FLASK_PICKUP_VISUALS presets (cyan "CAP CELL" / orange "POTENCY") and
  // auto-collect via the existing ItemPickups proximity system; the
  // item_<id> flag permanently marks each collected across save/load.
  //   Capacity Cell  → Dry Gulch (first settlement hub, early-to-mid) at
  //                    (8, 10), open ground east of the town square — the
  //                    player's first discoverable Flask upgrade. Clear of
  //                    all dryGulch colliders/interactables/flags/pickups.
  //   Potency Catalyst → The Quiet Stretch (later, manifest-gated irradiated
  //                    ravine) at (20, 2), deep in the channel past the fallen
  //                    researcher near the east end — a reward for traversing
  //                    the hazardous zone. Clear of all quietStretch
  //                    colliders/interactables/flags/pickups.
  { id: "flaskcapcell_01", item: "flaskcapcell", quantity: 1, x: 8, z: 10, zone: "dryGulch", visual: FLASK_PICKUP_VISUALS.flaskcapcell },
  { id: "flaskpotcatalyst_01", item: "flaskpotcatalyst", quantity: 1, x: 20, z: 2, zone: "quietStretch", visual: FLASK_PICKUP_VISUALS.flaskpotcatalyst },
  // Second (final) Flask upgrade-component caches — the Level 2 tier. Each is
  // placed deeper/later than its _01 counterpart and reuses the existing
  // ITEM_PICKUPS proximity auto-collection + permanent item_<id> flag
  // persistence; no new system, item type, upgrade, or save logic.
  //   Capacity Cell 02 → The Quiet Stretch (manifest-gated, later than Dry
  //                      Gulch) at (14, -5), deep in the east channel on the
  //                      south side, past the fallen researcher — a
  //                      progression-gated reward for traversing the
  //                      irradiated ravine. Clear of all quietStretch
  //                      colliders/interactables/flags/pickups; the nearest
  //                      existing pickup (flaskpotcatalyst_01 at (20,2)) is
  //                      9.2 units away.
  //   Potency Catalyst 02 → The Wastes overworld (endgame deep exploration,
  //                      deeper than The Quiet Stretch) at (55, -35), in the
  //                      far southeast beyond the Wastes East Flag — a reward
  //                      for deep wastes exploration. Clear of all overworld
  //                      colliders/props/flags/entrances.
  { id: "flaskcapcell_02", item: "flaskcapcell", quantity: 1, x: 14, z: -5, zone: "quietStretch", visual: FLASK_PICKUP_VISUALS.flaskcapcell },
  { id: "flaskpotcatalyst_02", item: "flaskpotcatalyst", quantity: 1, x: 55, z: -35, zone: "overworld", visual: FLASK_PICKUP_VISUALS.flaskpotcatalyst },
  // Two permanent Adrenal Stim (revive) caches — a distinct crimson "STIM"
  // visual so they read as medical hardware, not a generic amber cache. Both
  // are one-time (item_<id> flag), granted via the existing addItem pathway,
  // and placed on open ground clear of all colliders/interactables/pickups.
  //   Stim 01 → Dry Gulch (mid-game settlement hub) at (-4, -8): open ground
  //             between the storage shed and the town square, ~8.3 units from
  //             the nearest collider/interactable (shed gate at (4,-10)) and
  //             ~21.6 from flaskcapcell_01. Clear of all dryGulch props.
  //   Stim 02 → The Quiet Stretch (manifest-gated, later/deeper than Dry
  //             Gulch) at (2, -1): mid-channel open ground on the main ravine
  //             path, ~4.5 units min collider clearance (scree at (6,3) r1.2),
  //             ~12.6 from flaskcapcell_02 and ~18.2 from flaskpotcatalyst_01.
  //             A revive found where companions actually go down.
  { id: "stim_01", item: "stim", quantity: 1, x: -4, z: -8, zone: "dryGulch", visual: { color: "#e05a4e", label: "STIM" } },
  { id: "stim_02", item: "stim", quantity: 1, x: 2, z: -1, zone: "quietStretch", visual: { color: "#e05a4e", label: "STIM" } },
];

// ── Reusable consumable helpers ─────────────────────────────────────────
// Pure reads over the registry above — no store import. UI and store logic
// call these instead of hardcoding per-item behavior, so new consumables opt
// in via data alone. The Healing Flask is intentionally NOT part of this
// framework (it has its own isolated module, flask.js).

// Lookup an item definition by id.
export const getItem = (id) => ITEMS[id] || null;

// Whether a def is a consumable (carries a `consumable` block).
export const isConsumable = (def) => !!def?.consumable;

// Validate whether an item can be used in a given context.
// context: "combat" | "explore" | undefined (any context).
export const canUseItem = (def, context) => {
  if (!isConsumable(def)) return false;
  if (context === "combat") return !!def.consumable.combat;
  if (context === "explore") return !!def.consumable.explore;
  return true;
};

// Filter an inventory (array of { id, quantity }) down to the consumables
// usable in a context. Replaces duplicated inline filtering in UI panels.
export const getConsumables = (inventory, context) =>
  (inventory || []).filter((s) => canUseItem(ITEMS[s.id], context));

// Target type: "self" | "partyMember" | "party" | "none".
export const getConsumableTarget = (def) => def?.consumable?.target ?? "self";
// Whether the consumable needs an explicit target-picker step. Only
// "partyMember" requires choosing a recipient; "self"/"party"/"none" resolve
// without a picker.
export const needsTargetPicker = (def) => getConsumableTarget(def) === "partyMember";
// Display icon (Lucide name string) from the top-level item def.
export const getConsumableIcon = (def) => def?.icon || null;

// Resolve an item's effect descriptor. Returns { ok, effect, ... } or
// { ok:false }. Does NOT mutate state. New effect types are added as cases.
export function resolveConsumableEffect(def) {
  const c = def?.consumable;
  if (!c || !c.effect) return { ok: false };
  const eff = c.effect;
  switch (eff.type) {
    case "survival":
      return { ok: true, effect: "survival", hunger: eff.hunger || 0, radiation: eff.radiation || 0 };
    case "hp":
      return { ok: true, effect: "hp", healPct: eff.healPct || 0 };
    case "revive":
      return { ok: true, effect: "revive", healPct: eff.healPct || 0 };
    default:
      return { ok: false };
  }
}

// Pure use-resolution for consumables that need a target check (e.g. HP items
// blocked at full HP). Given a def and a target descriptor { maxHp, current },
// returns { canUse, heal, full } or { canUse:false }. Survival and other
// no-target effects are always usable. Mirrors computeFlaskUse in flask.js.
export function computeConsumableUse(def, target) {
  const res = resolveConsumableEffect(def);
  if (!res.ok) return { canUse: false };
  if (res.effect === "hp") {
    if (!target || !target.maxHp || target.current == null) return { canUse: false };
    if (target.current >= target.maxHp) return { canUse: false, full: true };
    return { canUse: true, heal: Math.round(res.healPct * target.maxHp), effect: "hp" };
  }
  // Revive is the inverse of "hp": usable ONLY when the target is downed
  // (HP <= 0). Living/full-HP targets are ineligible. The heal amount is the
  // single source of truth — the UI never recomputes it.
  if (res.effect === "revive") {
    if (!target || !target.maxHp || target.current == null) return { canUse: false };
    if (target.current > 0) return { canUse: false };
    return { canUse: true, heal: Math.round(res.healPct * target.maxHp), effect: "revive" };
  }
  return { canUse: true, effect: res.effect };
}

// Charge-based consumables carry a max capacity here and own a separate state
// slice (see flask.js for the existing charge-based pattern). Stack-based
// consumables are tracked by quantity on the inventory stack.
export const isChargeBased = (def) => Number.isFinite(def?.consumable?.charges);
export const getChargeCapacity = (def) => (isChargeBased(def) ? def.consumable.charges : null);
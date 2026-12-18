// Equipment registry + effect aggregation. Pure data + helpers (like perks.js).
//
// Equipment is a per-character, 6-slot layer (Main Hand, Off Hand, Head, Body,
// Legs, Accessory). Each item can carry three kinds of modifiers:
//   statMods: { grit, guile, focus }            flat base-stat boosts (→ effectiveStats)
//   attrMods: { vigor, might, agility, defense, focus }  bonus attribute LEVELS for
//                                              effect calc only — NOT respec-able,
//                                              NOT counted as spent points (→ attributeEffects)
//   effects: { ...combatEffectFields }          combat bundle fields (→ charEffects)
//
// All three merge into the EXISTING progression/stat pipeline — no duplicate
// combat logic. The combat engine reads charEffects / effectiveStats /
// attributeEffects exactly as before; equipment only adds to those outputs.
//
// State shape (in the store):
//   equipment: {
//     owned: [itemId, ...]                      available equipment inventory
//     equipped: { player: { mainHand: itemId, ... }, tessa: {...}, coil: {...}, rook: {} }
//   }
// An item is either in `owned` or slotted on exactly one character/slot.

export const SLOTS = ["mainHand", "offHand", "head", "body", "legs", "accessory"];

export const SLOT_LABELS = {
  mainHand: "Main Hand",
  offHand: "Off Hand",
  head: "Head",
  body: "Body",
  legs: "Legs",
  accessory: "Accessory",
};

// `allowed` (optional) restricts an item to specific characters; omit for all.
export const EQUIPMENT = {
  // --- Main Hand ---
  "worn_crowbar": {
    id: "worn_crowbar", name: "Worn Crowbar", slot: "mainHand",
    description: "Bent just enough to be useful. A drifter's first lever.",
    allowed: ["player", "coil"],
    statMods: { grit: 1 },
    attrMods: { might: 1 },
    effects: { breakBonus: 0.1 },
  },
  "census_sidearm": {
    id: "census_sidearm", name: "Census Sidearm", slot: "mainHand",
    description: "Compact-issued pistol. Reads targets before it touches them.",
    allowed: ["tessa"],
    statMods: { focus: 1 },
    effects: { critChance: 0.1, freeAimDmgMult: 0.1 },
  },
  "wreckball_rig": {
    id: "wreckball_rig", name: "Wreckball Rig", slot: "mainHand",
    description: "Chained wreck-ball on a heavy pole. Rook's signature.",
    allowed: ["rook"],
    statMods: { grit: 2 },
    attrMods: { might: 1 },
    effects: { breakBonus: 0.15 },
  },
  // --- Off Hand ---
  "scanner_bracelet": {
    id: "scanner_bracelet", name: "Scanner Bracelet", slot: "offHand",
    description: "Wrist-mounted census scanner. Paints the openings others miss.",
    allowed: ["tessa", "player"],
    effects: { foretellReduce: 1, freeAimMark: 1 },
  },
  "wire_spool": {
    id: "wire_spool", name: "Wire Spool", slot: "offHand",
    description: "A singing coil of salvaged wire. Coil hums along with it.",
    allowed: ["coil"],
    statMods: { guile: 1 },
    effects: { markBonus: 1 },
  },
  // --- Head ---
  "bunker_goggles": {
    id: "bunker_goggles", name: "Bunker Goggles", slot: "head",
    description: "Tinted lenses that cut the glare off the alkali flats.",
    statMods: { focus: 1 },
    effects: { timingWidthMult: 0.05 },
  },
  "scrap_helm": {
    id: "scrap_helm", name: "Scrap Helm", slot: "head",
    description: "Welded servo-housing. Heavy, but it keeps the skull together.",
    statMods: { grit: 1 },
    attrMods: { defense: 1 },
  },
  // --- Body ---
  "road_vest": {
    id: "road_vest", name: "Road Vest", slot: "body",
    description: "Layered canvas and plate. Walks the line between light and alive.",
    attrMods: { vigor: 1, defense: 1 },
    effects: { defenseWindowMult: 0.04 },
  },
  "conductor_coat": {
    id: "conductor_coat", name: "Conductor Coat", slot: "body",
    description: "Wire-woven duster. The Choir's current runs through it.",
    allowed: ["coil", "rook"],
    statMods: { focus: 1 },
    effects: { overchargeRate: 1.2 },
  },
  // --- Legs ---
  "march_boots": {
    id: "march_boots", name: "March Boots", slot: "legs",
    description: "Resoled a dozen times. They still carry the valley.",
    statMods: { guile: 1 },
    attrMods: { agility: 1 },
    effects: { dodgeBreak: 4 },
  },
  // --- Accessory ---
  "wrist_unit_mk2": {
    id: "wrist_unit_mk2", name: "Wrist Unit Mk II", slot: "accessory",
    description: "A second loop, layered over the first. The count runs deeper.",
    allowed: ["player"],
    effects: { critChance: 0.08, apRefundOnTimed: 0.1 },
  },
  "company_pin": {
    id: "company_pin", name: "Company Pin", slot: "accessory",
    description: "Free Company brass. A quiet promise of backup.",
    allowed: ["rook"],
    effects: { parryApGain: 1, parryHeal: 3 },
  },

  // ======================================================================
  // FIRST HAND-DESIGNED SET — 16 items, 4 oriented toward each Drifter,
  // Rook, Coil, and Tessa. A mix of specialization-focused (character-locked)
  // and broadly useful (unrestricted) gear. Modifiers are modest and only use
  // existing statMods / attrMods / combat-effect fields — no new mechanics.
  // ======================================================================

  // --- DRIFTER-ORIENTED (player) ---
  // Aggressive/Focused breaker — a heavier main-hand than the crowbar, tuned
  // for stance strikes and steady Break stacking.
  "breaker_bar": {
    id: "breaker_bar", name: "Breaker Bar", slot: "mainHand",
    description: "A length of rebar weighted at the tip. Sledge-strikes ring true.",
    allowed: ["player"],
    statMods: { grit: 1 },
    effects: { breakOnHit: 3, stanceDmgBonus: 0.1 },
  },
  // Focused/Free Aim — a shoulder-mounted sight for weak-point work.
  "ranger_scope": {
    id: "ranger_scope", name: "Ranger Scope", slot: "offHand",
    description: "Salvaged optics clamped to a bracket. Reads the seams in a thing's hide.",
    allowed: ["player"],
    effects: { freeAimDmgMult: 0.12, freeAimBreak: 6 },
  },
  // Defensive — layered plate for the parry-and-counter drifter.
  "drifter_brigandine": {
    id: "drifter_brigandine", name: "Drifter Brigandine", slot: "body",
    description: "Overlapped steel scales over canvas. Catches the bite, gives back the sting.",
    allowed: ["player"],
    attrMods: { vigor: 1, defense: 1 },
    effects: { defenseWindowMult: 0.05, parryHeal: 3 },
  },
  // Broadly useful — light greaves for any low-HP burst fighter or skirmisher.
  "pathfinder_greaves": {
    id: "pathfinder_greaves", name: "Pathfinder Greaves", slot: "legs",
    description: "Strapped knee-guards from an old survey kit. Move light, hit hard.",
    statMods: { guile: 1 },
    attrMods: { agility: 1 },
    effects: { lowHpDmgMult: 0.1, dodgeBreak: 4 },
  },

  // --- ROOK-ORIENTED ---
  // Heavy/Guardian — a maul that rewards counters and steady Break.
  "spike_maul": {
    id: "spike_maul", name: "Spike Maul", slot: "mainHand",
    description: "A driven-spike maul. Slower than the rig, but it bites back.",
    allowed: ["rook"],
    statMods: { grit: 1 },
    effects: { breakOnHit: 4, parryCounterMult: 1.15 },
  },
  // Overcharge — a bank that fills faster and holds charge after a strike.
  "capacitor_bank": {
    id: "capacitor_bank", name: "Capacitor Bank", slot: "offHand",
    description: "A row of scavenged cells. Holds the storm a breath longer.",
    allowed: ["rook"],
    effects: { overchargeRate: 1.25, overchargeRetain: 15 },
  },
  // Broadly useful — trauma plates for any front-liner who parries and counters.
  "plate_carrier": {
    id: "plate_carrier", name: "Plate Carrier", slot: "body",
    description: "Bolted trauma plates. The wall a body plants between the crew and the hurt.",
    attrMods: { defense: 1, vigor: 1 },
    effects: { defenseWindowMult: 0.05, counterBreak: 4 },
  },
  // Overcharge/Guardian — soles that ground the charge and steady the parry.
  "grounding_soles": {
    id: "grounding_soles", name: "Grounding Soles", slot: "legs",
    description: "Insulated treads. The current runs down, not through.",
    allowed: ["rook"],
    statMods: { grit: 1 },
    effects: { overchargeOnParry: 8, parryHeal: 2 },
  },

  // --- COIL-ORIENTED ---
  // Marksman — a precision driver for crit and Free Aim damage.
  "needle_driver": {
    id: "needle_driver", name: "Needle Driver", slot: "mainHand",
    description: "A slim pick wired for reach. Finds the gap, then widens it.",
    allowed: ["coil"],
    statMods: { guile: 1, focus: 1 },
    effects: { critChance: 0.1, freeAimDmgMult: 0.1 },
  },
  // Detonator — a link that pays back Marks in AP and Break.
  "detonator_link": {
    id: "detonator_link", name: "Detonator Link", slot: "offHand",
    description: "A trip-coupled relay. Every mark on a thing becomes its own fuse.",
    allowed: ["coil"],
    effects: { detonateApPerMark: 1, detonateBreakPerMark: 3 },
  },
  // Broadly useful — a close-cut hood for any dodge-and-strike skirmisher.
  "shrike_hood": {
    id: "shrike_hood", name: "Shrike Hood", slot: "head",
    description: "A close-cut hood. Lets the wind pass, keeps the eye sharp.",
    statMods: { guile: 1 },
    effects: { dodgeBreak: 6, defenseWindowMult: 0.05 },
  },
  // Marksman/Infiltrator — a wrap that marks from counters and sharpens the eye.
  "static_wrap": {
    id: "static_wrap", name: "Static Wrap", slot: "body",
    description: "Charged fabric. A graze against it leaves a mark that sticks.",
    allowed: ["coil"],
    statMods: { focus: 1 },
    effects: { markOnCounter: 1, critChance: 0.06 },
  },

  // --- TESSA-ORIENTED ---
  // Foretell — a lance that lands echoes harder and sooner.
  "echo_lance": {
    id: "echo_lance", name: "Echo Lance", slot: "mainHand",
    description: "A tuned probe. The reading it takes becomes the wound it gives.",
    allowed: ["tessa"],
    statMods: { focus: 1 },
    effects: { foretellBreak: 8, foretellReduce: 1 },
  },
  // Support — a warding focus that heals through echoes and steadies the guard.
  "warding_tome": {
    id: "warding_tome", name: "Warding Tome", slot: "offHand",
    description: "A folio of census wards. Reads the hurt out of a wound.",
    allowed: ["tessa"],
    effects: { foretellHeal: 4, defenseWindowMult: 0.05 },
  },
  // Broadly useful — a half-mask that turns any crit into Break.
  "seer_mask": {
    id: "seer_mask", name: "Seer Mask", slot: "head",
    description: "A half-mask etched with sighting lines. Sees the fault, then cracks it.",
    statMods: { focus: 1 },
    effects: { breakOnCrit: 4, critChance: 0.08 },
  },
  // Support/Tactical — a mantle that breaks through echoes and banks AP on parry.
  "oracle_mantle": {
    id: "oracle_mantle", name: "Oracle Mantle", slot: "body",
    description: "Layered census cloth. Carries the read forward, and the count back.",
    allowed: ["tessa"],
    statMods: { focus: 1 },
    effects: { foretellBreak: 6, parryApGain: 1 },
  },

  // --- BOSS REWARD ---
  // Unique drop from The Warden (Dry Gulch boss). A slab of its industrial hull
  // refitted as a heavy breastplate — a memorable, broadly useful tank piece.
  // Uses only existing statMods/attrMods/effect fields; granted via the existing
  // defeat.equipmentDrop reward pipeline (first-kill only).
  "warden_plating": {
    id: "warden_plating", name: "Warden Plating", slot: "body",
    description: "A slab of the Warden's industrial hull, refitted as a breastplate. Still hums with the old patrol frequency — it does not buckle.",
    attrMods: { vigor: 2, defense: 2 },
    effects: { defenseWindowMult: 0.06, breakBonus: 0.1, parryHeal: 4 },
  },
};

// World collectible gear caches — hand-authored, deterministic, one per
// location. Collected on proximity (see EquipmentPickups.jsx), flag-gated by
// `equip_${id}` so each is a one-time unique reward. Mirrors PERK_PICKUPS.
// No overlap with quest equipment rewards — each item is awarded once.
export const EQUIP_PICKUPS = [
  { id: "eq-reservoir-bunker", zone: "reservoir", x: 38, z: -18, item: "bunker_goggles", label: "Optics cache" },
  { id: "eq-reservoir-ruins", zone: "reservoir", x: -16, z: -28, item: "scrap_helm", label: "Salvaged helm" },
  { id: "eq-gulch-relay", zone: "dryGulch", x: -18, z: -8, item: "conductor_coat", label: "Wire-woven coat" },
  { id: "eq-quiet-ravine", zone: "quietStretch", x: 14, z: -2, item: "seer_mask", label: "Etched mask" },
  { id: "eq-wastes-west", zone: "overworld", x: -35, z: 8, item: "pathfinder_greaves", label: "Survey greaves" },
  { id: "eq-wastes-east", zone: "overworld", x: 40, z: -15, item: "shrike_hood", label: "Shrike hood" },
];

export const getEquipment = (id) => EQUIPMENT[id];

// Default per-character equipment state: all slots empty, nothing owned.
export function defaultEquipment() {
  const equipped = {};
  for (const c of ["player", "tessa", "coil", "rook"]) equipped[c] = {};
  return { owned: [], equipped };
}

// Migrate any saved equipment (including older shapes / missing field) into the
// current schema so existing saves stay compatible. Unknown item ids are
// dropped silently so a removed item can't brick a save.
export function normalizeEquipment(saved) {
  const base = defaultEquipment();
  if (!saved || typeof saved !== "object") return base;
  const equipped = { ...base.equipped };
  const equippedIds = new Set();
  for (const c of ["player", "tessa", "coil", "rook"]) {
    const se = saved.equipped?.[c] || {};
    equipped[c] = {};
    for (const slot of SLOTS) {
      const id = se[slot];
      if (id && EQUIPMENT[id]) { equipped[c][slot] = id; equippedIds.add(id); }
    }
  }
  // owned excludes unknown ids AND anything already equipped (an item can't be
  // in two places at once) — guards against corrupted/duplicate saves
  const owned = (Array.isArray(saved.owned) ? saved.owned : []).filter((id) => EQUIPMENT[id] && !equippedIds.has(id));
  return { owned, equipped };
}

// Can `charId` equip `itemId`? Checks the item exists and the character is in
// the allowed list (omitted = all characters). Slot validity is implicit: an
// item only fits its own `slot` field, enforced by equipItem.
export function canEquip(equipment, charId, itemId) {
  const def = EQUIPMENT[itemId];
  if (!def) return false;
  if (def.allowed && !def.allowed.includes(charId)) return false;
  return true;
}

// Aggregate equipped equipment effects for a character across all 6 slots.
// Returns { statMods, attrMods, ...combatEffectFields }.
// Additive fields sum across slots; multiplicative fields (overchargeRate,
// parryCounterMult) compound — matching how Perks/Skills merge.
export function equipmentEffects(equipment, charId) {
  const statMods = { grit: 0, guile: 0, focus: 0 };
  const attrMods = { vigor: 0, might: 0, agility: 0, defense: 0, focus: 0 };
  const e = {
    critChance: 0, secondaryChance: 0, breakBonus: 0, overchargeRate: 1,
    markBonus: 0, foretellReduce: 0, parryCounterMult: 1, timingWidthMult: 0,
    freeAimDmgMult: 0, breakOnHit: 0, apRefundOnTimed: 0, parryApGain: 0,
    dodgeBreak: 0, freeAimMark: 0, freeAimBreak: 0, stanceApDiscount: 0,
    overchargeOnParry: 0, foretellBreak: 0, defenseWindowMult: 0, apOnStagger: 0,
    breakOnCrit: 0, parryHeal: 0, parryMark: 0, freeAimApRefund: 0,
    stanceDmgBonus: 0, overchargeThreshold: 0, overchargeRetain: 0,
    markOnCounter: 0, detonateApPerMark: 0, detonateBreakPerMark: 0,
    foretellDouble: 0, foretellApDiscount: 0, counterBreak: 0, lowHpDmgMult: 0,
    breakCarry: 0, foretellHeal: 0,
  };
  const eq = equipment?.equipped?.[charId] || {};
  for (const slot of SLOTS) {
    const id = eq[slot];
    if (!id) continue;
    const def = EQUIPMENT[id];
    if (!def) continue;
    if (def.statMods) for (const k of ["grit", "guile", "focus"]) statMods[k] += def.statMods[k] || 0;
    if (def.attrMods) for (const k of ["vigor", "might", "agility", "defense", "focus"]) attrMods[k] += def.attrMods[k] || 0;
    const f = def.effects || {};
    for (const [k, v] of Object.entries(f)) {
      if (k === "overchargeRate" || k === "parryCounterMult") e[k] *= v;
      else e[k] = (e[k] || 0) + v;
    }
  }
  return { ...e, statMods, attrMods };
}
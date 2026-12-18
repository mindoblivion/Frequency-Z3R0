import { equipmentEffects } from "./equipment";

// Perk registry + world pickups. Perks are collectible passive buffs; each
// character can equip up to 3 directly (no cost), and mastered Perks from the
// Signal Archive can be slotted onto any character spending Resonance capacity.
// Effects are structured data read by the combat engine (game/partyCombat.js)
// and the stat builder (game/store.js startCombat) — this file owns no logic.
//
// effect fields (all optional):
//   stat: { grit, guile, focus }   flat stat boosts
//   critChance: 0..1               chance a hit crits (+50% damage)
//   secondaryChance: 0..1          chance a basic attack adds a 2nd strike
//   breakBonus: 0..1               +Break contribution multiplier
//   overchargeRate: mult           Rook: Overcharge fill rate multiplier
//   markBonus: int                 Coil: extra Marks applied per hit
//   foretellReduce: int            Tessa: Foretell delay reduction (turns)
//   parryCounterMult: mult         parry counterattack damage multiplier

export const PERKS = {
  "perk-grit": { id: "perk-grit", name: "Iron Sinew", description: "+1 Grit.", effect: { stat: { grit: 1 } } },
  "perk-guile": { id: "perk-guile", name: "Quick Hands", description: "+1 Guile.", effect: { stat: { guile: 1 } } },
  "perk-focus": { id: "perk-focus", name: "Steady Eye", description: "+1 Focus.", effect: { stat: { focus: 1 } } },
  "perk-crit": { id: "perk-crit", name: "Hair-Trigger", description: "+20% critical hit chance on attacks (crits deal +50% damage).", effect: { critChance: 0.2 } },
  "perk-secondary": { id: "perk-secondary", name: "Twin Tap", description: "Basic attacks have a 25% chance to add a secondary strike (+50% base damage).", effect: { secondaryChance: 0.25 } },
  "perk-break": { id: "perk-break", name: "Hammer Rhythm", description: "+30% Break contribution on hits.", effect: { breakBonus: 0.3 } },
  "perk-overcharge": { id: "perk-overcharge", name: "Overclocked", description: "Rook synergy — Overcharge fills 50% faster.", effect: { overchargeRate: 1.5 } },
  "perk-mark": { id: "perk-mark", name: "Live Wire", description: "Coil synergy — Coil applies +1 extra Mark per hit.", effect: { markBonus: 1 } },
  "perk-foretell": { id: "perk-foretell", name: "Far Echo", description: "Tessa synergy — Foretell tags trigger 1 turn sooner.", effect: { foretellReduce: 1 } },
  "perk-parry": { id: "perk-parry", name: "Riposte Edge", description: "Parry counterattacks deal +50% damage.", effect: { parryCounterMult: 1.5 } },
};

export const getPerk = (id) => PERKS[id];

export const MASTERY_WINS = 4;

// World collectible shards — placed across the existing zones. The remaining
// Perks come from quest rewards (see quests.js perkReward).
export const PERK_PICKUPS = [
  { id: "pk-reservoir-a", zone: "reservoir", x: 30, z: -8, perk: "perk-crit", label: "Hair-trigger shard" },
  { id: "pk-reservoir-b", zone: "reservoir", x: -30, z: 28, perk: "perk-parry", label: "Riposte etching" },
  { id: "pk-gulch", zone: "dryGulch", x: -22, z: 16, perk: "perk-break", label: "Hammer charm" },
  { id: "pk-quiet", zone: "quietStretch", x: 14, z: -3, perk: "perk-focus", label: "Steady-eye totem" },
  { id: "pk-wastes-west", zone: "overworld", x: -40, z: -5, perk: "perk-grit", label: "Iron shard" },
  { id: "pk-wastes-east", zone: "overworld", x: 30, z: 10, perk: "perk-guile", label: "Quick-hands charm" },
  { id: "pk-wastes-mid", zone: "overworld", x: -10, z: 40, perk: "perk-secondary", label: "Twin-tap relic" },
];

// Merge all active Perk effects for a character (equipped + Archive-slotted).
export function charPerkEffects(perks, charId) {
  // Dedup: a mastered perk remains in `owned` (still equippable) AND enters the
  // Archive (slot-able via Resonance). Without dedup a perk stacked in both
  // lists would apply its effect twice — double crit/Break/marks, squared
  // Overcharge/parry-counter multipliers. Each perk applies at most once.
  const ids = [...new Set([...(perks?.equipped?.[charId] || []), ...(perks?.archiveSlots?.[charId] || [])])];
  const e = {
    critChance: 0, secondaryChance: 0, breakBonus: 0, overchargeRate: 1,
    markBonus: 0, foretellReduce: 0, parryCounterMult: 1, stat: { grit: 0, guile: 0, focus: 0 },
  };
  for (const id of ids) {
    const p = PERKS[id];
    if (!p) continue;
    const f = p.effect;
    if (f.critChance) e.critChance += f.critChance;
    if (f.secondaryChance) e.secondaryChance += f.secondaryChance;
    if (f.breakBonus) e.breakBonus += f.breakBonus;
    if (f.overchargeRate) e.overchargeRate *= f.overchargeRate;
    if (f.markBonus) e.markBonus += f.markBonus;
    if (f.foretellReduce) e.foretellReduce += f.foretellReduce;
    if (f.parryCounterMult) e.parryCounterMult *= f.parryCounterMult;
    if (f.stat) for (const k of ["grit", "guile", "focus"]) e.stat[k] += f.stat[k] || 0;
  }
  return e;
}

// Base stats + flat Perk stat boosts (used when building combat members).
export function effectiveStats(perks, charId, baseStats, equipment = {}) {
  const e = charPerkEffects(perks, charId);
  const eq = equipmentEffects(equipment, charId);
  return {
    grit: baseStats.grit + e.stat.grit + eq.statMods.grit,
    guile: baseStats.guile + e.stat.guile + eq.statMods.guile,
    focus: baseStats.focus + e.stat.focus + eq.statMods.focus,
  };
}
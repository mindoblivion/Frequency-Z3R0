// Per-character combat abilities. Every party member shares a basic Strike;
// the special defines their role, each with a distinct timing feel so the
// crew plays differently instead of re-skinned:
//   Drifter — balanced: Grit-gated Sledge (slow windup, wide band, heavy hit)
//   Rook    — heavy weapons: Wreckball, 3 AP, the crew's biggest single hit
//   Coil    — infiltrator: Static Flurry, 1 AP, three fast narrow windows
//   Tessa   — support/analyst: Spot Weakness, marks the enemy for the crew
// `timing` is in ms: center (windup moment the bonus band is centered on),
// window (band width), total (no press by here → base result).
// `breakMult` scales how far the hit fills the enemy's Break meter.
import { basicMemberDamage, specialMemberDamage } from "./combat";

const STRIKE = {
  key: "basic",
  name: "Strike",
  ap: 1,
  kind: "damage",
  damage: "basic",
  hits: 1,
  timedMult: 1.5,
  breakMult: 1,
  label: "time your strike",
  timing: { center: 900, window: 500, total: 1500 },
};

export const ABILITIES = {
  player: {
    basic: STRIKE,
    special: {
      key: "special",
      name: "Sledge",
      ap: 2,
      kind: "damage",
      damage: "sledge",
      hits: 1,
      timedMult: 1.5,
      breakMult: 1.2,
      statReq: { stat: "grit", value: 5 },
      label: "heavy arc — slow windup, wide band",
      timing: { center: 1100, window: 620, total: 1800 },
    },
    // High-tier stance abilities — each only unlocks in its matching stance.
    rampage: {
      key: "rampage",
      name: "Rampage",
      ap: 2,
      kind: "damage",
      damage: "rampage",
      hits: 1,
      timedMult: 1.6,
      breakMult: 1.3,
      stanceReq: "aggressive",
      label: "aggressive stance — reckless flurry, bonus damage",
      timing: { center: 950, window: 560, total: 1600 },
    },
    bulwark: {
      key: "bulwark",
      name: "Bulwark",
      ap: 1,
      kind: "damage",
      damage: "bulwark",
      hits: 1,
      timedMult: 1.2,
      breakMult: 0.8,
      stanceReq: "defensive",
      label: "defensive stance — brace and strike, widens your parry window",
      timing: { center: 700, window: 500, total: 1200 },
    },
    vital: {
      key: "vital",
      name: "Vital Strike",
      ap: 2,
      kind: "damage",
      damage: "vital",
      hits: 1,
      timedMult: 1.5,
      breakMult: 2.2,
      stanceReq: "focused",
      label: "focused stance — precise cut, guaranteed big Break",
      timing: { center: 1000, window: 520, total: 1500 },
    },
    inclination: {
      key: "inclination",
      name: "Bloom",
      ap: 3,
      kind: "damage",
      damage: "bloom",
      hits: 3,
      timedMult: 1.4,
      breakMult: 1.8,
      inclination: true,
      label: "katana combo — the template blooms (once per fight)",
      timing: { center: 600, window: 360, total: 1100 },
    },
  },
  coil: {
    basic: STRIKE,
    special: {
      key: "special",
      name: "Static Flurry",
      ap: 1,
      kind: "damage",
      damage: "flurry",
      hits: 3,
      timedMult: 1.5,
      breakMult: 1.3,
      label: "rapid cuts — three quick, narrow bands",
      timing: { center: 430, window: 220, total: 700 },
    },
    // Detonate: consume all Marks on the enemy for bonus damage scaling with
    // Mark count. Available whenever Coil has at least one Mark stacked.
    detonate: {
      key: "detonate",
      name: "Detonate",
      ap: 1,
      kind: "damage",
      damage: "detonate",
      hits: 1,
      timedMult: 1.4,
      breakMult: 1,
      label: "consume all marks — bonus damage per mark",
      timing: { center: 700, window: 400, total: 1200 },
    },
    inclination: {
      key: "inclination",
      name: "Wirestorm",
      ap: 3,
      kind: "damage",
      damage: "wirestorm",
      hits: 4,
      timedMult: 1.4,
      breakMult: 1.2,
      inclination: true,
      label: "rapid multi-cut storm (once per fight)",
      timing: { center: 420, window: 240, total: 760 },
    },
  },
  rook: {
    basic: STRIKE,
    special: {
      key: "special",
      name: "Wreckball",
      ap: 3,
      kind: "damage",
      damage: "wreck",
      hits: 1,
      timedMult: 1.6,
      breakMult: 1.4,
      label: "chained wreck-ball — longest windup, widest band",
      timing: { center: 1300, window: 700, total: 2200 },
    },
    inclination: {
      key: "inclination",
      name: "Final Reckoning",
      ap: 3,
      kind: "damage",
      damage: "reckoning",
      hits: 1,
      timedMult: 1.6,
      breakMult: 2.5,
      inclination: true,
      label: "devastating heavy finisher (once per fight)",
      timing: { center: 1300, window: 640, total: 2100 },
    },
  },
  tessa: {
    basic: STRIKE,
    special: {
      key: "special",
      name: "Spot Weakness",
      ap: 1,
      kind: "mark",
      damage: "mark",
      hits: 1,
      timedMult: 1,
      breakMult: 1.5,
      label: "steady the scanner — tight band, deeper read",
      timing: { center: 800, window: 300, total: 1200 },
    },
    inclination: {
      key: "inclination",
      name: "Full Read",
      ap: 3,
      kind: "damage",
      damage: "fullread",
      hits: 1,
      timedMult: 1.5,
      breakMult: 2.0,
      inclination: true,
      label: "scanner overload — damage, big Break, +1 AP to the crew (once per fight)",
      timing: { center: 900, window: 460, total: 1500 },
    },
  },
};

export const getAbilities = (memberId) => ABILITIES[memberId] ?? ABILITIES.player;

// Which stance each Drifter ability shifts the protagonist into on use.
export const STANCE_BY_ABILITY = {
  basic: "focused",
  special: "aggressive",
  rampage: "aggressive",
  bulwark: "defensive",
  vital: "focused",
};

export function abilityDamage(ability, member, survival) {
  switch (ability.damage) {
    case "sledge":
      return specialMemberDamage(member, survival);
    case "wreck":
      return Math.max(4, Math.round(basicMemberDamage(member, survival) + 14 + member.stats.grit * 1.2));
    case "flurry":
      return Math.max(1, Math.round(2 + member.stats.guile * 0.7 + Math.random() * 2));
    case "mark":
      return Math.max(1, Math.round(1 + member.stats.focus * 0.3));
    case "rampage":
      return Math.max(3, Math.round(specialMemberDamage(member, survival) * 1.3));
    case "vital":
      return Math.max(3, Math.round(basicMemberDamage(member, survival) + member.stats.focus * 1.5));
    case "bulwark":
      return basicMemberDamage(member, survival);
    case "detonate":
      return basicMemberDamage(member, survival);
    case "reckoning":
      return Math.max(8, Math.round(basicMemberDamage(member, survival) + 22 + member.stats.grit * 1.6));
    case "wirestorm":
      return Math.max(2, Math.round(3 + member.stats.guile * 0.9));
    case "fullread":
      return Math.max(5, Math.round(basicMemberDamage(member, survival) + 12 + member.stats.focus * 1.3));
    case "bloom":
      return Math.max(5, Math.round(basicMemberDamage(member, survival) * 0.7 + 8 + member.stats.grit * 0.7));
    default:
      return basicMemberDamage(member, survival);
  }
}
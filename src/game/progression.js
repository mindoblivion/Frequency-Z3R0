// Attribute + Skill progression architecture — a clean, additive layer on top of
// the existing stat / Perk / ability-tier systems. It does NOT replace them.
//
// Attributes are 5 permanent character-progression tracks (Vigor, Might,
// Agility, Defense, Focus) with diminishing-returns combat effects.
//
// Skills are a SEPARATE layer: each character has a 3-branch tree reflecting
// their combat identity. Nodes are typed passive / flow / active and integrate
// with existing AP, Break, timed defense, Free Aim, Stances, and each
// character's unique Flow system — they never replace existing abilities, only
// enhance them. Effects merge into the same `charEffects` bundle the engine
// already reads.
//
// Pure data + helpers only (imports perks.js; nothing imports it back).
import { charPerkEffects } from "./perks";
import { equipmentEffects } from "./equipment";

export const ATTRIBUTES = {
  vigor: { id: "vigor", name: "Vigor", description: "HP & survivability.", maxLevel: 10 },
  might: { id: "might", name: "Might", description: "Physical damage.", maxLevel: 10 },
  agility: { id: "agility", name: "Agility", description: "Speed, evasion & timing.", maxLevel: 10 },
  defense: { id: "defense", name: "Defense", description: "Damage mitigation & Break resistance.", maxLevel: 10 },
  focus: { id: "focus", name: "Focus", description: "Crit, Free Aim & ability effectiveness.", maxLevel: 10 },
};
export const ATTRIBUTE_LIST = ["vigor", "might", "agility", "defense", "focus"];

export const attributeCost = (level) => level + 1;
export const skillCost = (level) => level + 1;

// --- Skill trees: 3 branches per character, 3 nodes each -------------------
// Each node: { id, charId, type, name, maxLevel, description, perLevel }
//   type: "passive" (always-on bundle mod) | "flow" (enhances the character's
//   Flow system) | "active" (triggers an extra effect on an existing action).
// `perLevel` fields map onto the combat effect bundle (see charSkillEffects).
export const SKILLS_BY_CHAR = {
  player: {
    branches: [
      // AGGRESSIVE — damage & AP generation, built around the Aggressive stance's
      // +damage identity. Nodes modify stance-ability AP/damage, timed-hit AP
      // generation, and low-HP burst — no generic stat bumps.
      { id: "aggressive", name: "Aggressive", skills: [
        { id: "sk_p_agr_econ", charId: "player", type: "flow", name: "Stance Economy", maxLevel: 2, description: "Stance abilities cost -1 AP per level.", perLevel: { stanceApDiscount: 1 } },
        { id: "sk_p_agr_ferocity", charId: "player", type: "passive", name: "Ferocity", maxLevel: 3, description: "Stance abilities (Sledge, stance finishers) deal +15% damage per level.", perLevel: { stanceDmgBonus: 0.15 } },
        { id: "sk_p_agr_momentum", charId: "player", type: "active", name: "Momentum", maxLevel: 3, description: "Timed strikes have a 15% chance/level to bank +1 AP next turn.", perLevel: { apRefundOnTimed: 0.15 } },
        { id: "sk_p_agr_adrenaline", charId: "player", type: "passive", name: "Adrenaline", maxLevel: 3, description: "+20% damage per level while your HP is below 30%.", perLevel: { lowHpDmgMult: 0.20 } },
      ]},
      // DEFENSIVE — parry, counters & survival, built around the Defensive stance's
      // damage-reduction identity. Nodes modify parry counter damage, AP-on-parry,
      // parry healing, and defense timing windows.
      { id: "defensive", name: "Defensive", skills: [
        { id: "sk_p_def_riposte", charId: "player", type: "active", name: "Riposte", maxLevel: 3, description: "+25% parry counter damage per level.", perLevel: { parryCounterMult: 0.25 } },
        { id: "sk_p_def_clarity", charId: "player", type: "active", name: "Clarity", maxLevel: 2, description: "Clean parry banks +1 AP next turn per level.", perLevel: { parryApGain: 1 } },
        { id: "sk_p_def_mending", charId: "player", type: "flow", name: "Mending Guard", maxLevel: 3, description: "Clean parry heals 4 HP per level.", perLevel: { parryHeal: 4 } },
        { id: "sk_p_def_footwork", charId: "player", type: "passive", name: "Footwork", maxLevel: 3, description: "+6% defense timing window per level (dodge & parry).", perLevel: { defenseWindowMult: 0.06 } },
      ]},
      // FOCUSED — Free Aim, weak points, Break & precision timing, built around
      // the Focused stance's +Break identity. Nodes modify Free Aim damage/Break,
      // crit-driven Break, and attack timing width.
      { id: "focused", name: "Focused", skills: [
        { id: "sk_p_foc_vital", charId: "player", type: "passive", name: "Vital Targeting", maxLevel: 3, description: "+15% Free Aim damage per level.", perLevel: { freeAimDmgMult: 0.15 } },
        { id: "sk_p_foc_pierce", charId: "player", type: "passive", name: "Piercing Shot", maxLevel: 3, description: "+8 flat Break on Free Aim hits per level.", perLevel: { freeAimBreak: 8 } },
        { id: "sk_p_foc_eagle", charId: "player", type: "passive", name: "Eagle Eye", maxLevel: 3, description: "Critical hits build +6 flat Break per level.", perLevel: { breakOnCrit: 6 } },
        { id: "sk_p_foc_tempo", charId: "player", type: "passive", name: "Tempo", maxLevel: 3, description: "+6% attack timing window per level.", perLevel: { timingWidthMult: 0.06 } },
      ]},
    ],
  },
  tessa: {
    branches: [
      // FORETELL — prediction, delayed effects, Foretell Break & AP efficiency.
      // The Flow-system path: trigger sooner, add Break on land, place two
      // echoes at once, and drop the AP cost entirely.
      { id: "foretell", name: "Foretell", skills: [
        { id: "sk_t_foretell_echo", charId: "tessa", type: "flow", name: "Deep Echo", maxLevel: 2, description: "Foretell triggers 1 turn sooner per level.", perLevel: { foretellReduce: 1 } },
        { id: "sk_t_foretell_break", charId: "tessa", type: "flow", name: "Echo Break", maxLevel: 3, description: "Foretell adds +10 Break per level when it lands.", perLevel: { foretellBreak: 10 } },
        { id: "sk_t_foretell_double", charId: "tessa", type: "flow", name: "Double Echo", maxLevel: 1, description: "Place two Foretells in a single action.", perLevel: { foretellDouble: 1 } },
        { id: "sk_t_foretell_free", charId: "tessa", type: "flow", name: "Free Echo", maxLevel: 1, description: "Foretell costs no AP.", perLevel: { foretellApDiscount: 1 } },
      ]},
      // SUPPORT — healing, AP support, defensive timing & party utility. The
      // team-care path: heal allies via Foretell, bank AP on parry, widen
      // defense windows, and heal on clean parries.
      { id: "support", name: "Support", skills: [
        { id: "sk_t_insight_mending", charId: "tessa", type: "flow", name: "Mending Echo", maxLevel: 3, description: "When a Foretell empowers an ally, it also heals them 4 HP per level.", perLevel: { foretellHeal: 4 } },
        { id: "sk_t_insight_clarity", charId: "tessa", type: "active", name: "Clarity", maxLevel: 2, description: "Clean parry banks +1 AP next turn per level.", perLevel: { parryApGain: 1 } },
        { id: "sk_t_sup_guard", charId: "tessa", type: "passive", name: "Guardian's Eye", maxLevel: 3, description: "+6% defense timing window per level (dodge & parry).", perLevel: { defenseWindowMult: 0.06 } },
        { id: "sk_t_sup_ward", charId: "tessa", type: "passive", name: "Warding Guard", maxLevel: 3, description: "Clean parry heals 4 HP per level.", perLevel: { parryHeal: 4 } },
      ]},
      // TACTICAL CONTROL — Break, counters, enemy tagging & setup/payoff. The
      // setup path: higher Break contribution, harder counters, Free Aim that
      // tags enemies with Marks, and crit chance to exploit the openings.
      { id: "tactical", name: "Tactical Control", skills: [
        { id: "sk_t_mark_deep", charId: "tessa", type: "passive", name: "Deep Read", maxLevel: 3, description: "+12% Break contribution per level.", perLevel: { breakBonus: 0.12 } },
        { id: "sk_t_insight_read", charId: "tessa", type: "active", name: "Insightful Counter", maxLevel: 3, description: "+20% parry counter damage per level.", perLevel: { parryCounterMult: 0.2 } },
        { id: "sk_t_mark_spot", charId: "tessa", type: "flow", name: "Spotter", maxLevel: 2, description: "Free Aim hits apply +1 Mark per level.", perLevel: { freeAimMark: 1 } },
        { id: "sk_t_mark_expose", charId: "tessa", type: "passive", name: "Expose", maxLevel: 3, description: "+8% crit chance per level.", perLevel: { critChance: 0.08 } },
      ]},
    ],
  },
  coil: {
    branches: [
      // MARKSMAN — Free Aim, weak points, precision & applying Marks. The
      // ranged-precision path: more Marks per hit, Marks on Free Aim hits,
      // higher crit, and harder Free Aim weak-point damage.
      { id: "marksman", name: "Marksman", skills: [
        { id: "sk_c_mks_live", charId: "coil", type: "flow", name: "Live Wire", maxLevel: 2, description: "+1 extra Mark per hit per level.", perLevel: { markBonus: 1 } },
        { id: "sk_c_mks_shot", charId: "coil", type: "flow", name: "Marking Shot", maxLevel: 2, description: "Free Aim hits apply +1 Mark per level.", perLevel: { freeAimMark: 1 } },
        { id: "sk_c_mks_keen", charId: "coil", type: "passive", name: "Keen Eye", maxLevel: 3, description: "+10% crit chance per level.", perLevel: { critChance: 0.1 } },
        { id: "sk_c_mks_vital", charId: "coil", type: "passive", name: "Vital Shot", maxLevel: 3, description: "+15% Free Aim damage per level.", perLevel: { freeAimDmgMult: 0.15 } },
      ]},
      // INFILTRATOR — counters, parries, mobility & Mark-based tactical
      // advantages. The skirmisher path: harder counters, dodge that builds
      // Break, wider defense windows, and counters that plant Marks.
      { id: "infiltrator", name: "Infiltrator", skills: [
        { id: "sk_c_inf_sidestep", charId: "coil", type: "active", name: "Sidestep", maxLevel: 3, description: "+20% parry counter damage per level.", perLevel: { parryCounterMult: 0.2 } },
        { id: "sk_c_inf_afterimage", charId: "coil", type: "active", name: "Afterimage", maxLevel: 3, description: "Clean dodge builds +8 Break per level.", perLevel: { dodgeBreak: 8 } },
        { id: "sk_c_inf_lightfeet", charId: "coil", type: "passive", name: "Light Feet", maxLevel: 3, description: "+6% defense timing window per level.", perLevel: { defenseWindowMult: 0.06 } },
        { id: "sk_c_inf_countermarks", charId: "coil", type: "flow", name: "Counter Marks", maxLevel: 2, description: "Counterattacks apply +1 Mark per level.", perLevel: { markOnCounter: 1 } },
      ]},
      // DETONATOR — Mark detonation, Break, AP rewards & burst. The payload
      // path: higher Break contribution, Detonate that builds Break and refunds
      // AP per Mark consumed, and AP banked on timed hits to fuel the flurry.
      { id: "detonator", name: "Detonator", skills: [
        { id: "sk_c_det_chain", charId: "coil", type: "passive", name: "Chain", maxLevel: 3, description: "+12% Break contribution per level.", perLevel: { breakBonus: 0.12 } },
        { id: "sk_c_det_power", charId: "coil", type: "flow", name: "Detonate Power", maxLevel: 3, description: "Detonate builds +4 Break per level for each Mark consumed.", perLevel: { detonateBreakPerMark: 4 } },
        { id: "sk_c_det_economy", charId: "coil", type: "flow", name: "Detonate Economy", maxLevel: 2, description: "Detonate refunds +1 AP per level for each Mark consumed.", perLevel: { detonateApPerMark: 1 } },
        { id: "sk_c_det_relent", charId: "coil", type: "active", name: "Relentless", maxLevel: 3, description: "Timed hits have a 15% chance/level to bank +1 AP next turn.", perLevel: { apRefundOnTimed: 0.15 } },
      ]},
    ],
  },
  rook: {
    branches: [
      // HEAVY — powerful attacks, Break & counter damage. Built around Rook's
      // big Wreckball hits: Break contribution, flat Break on every hit, harder
      // counters, and AP refunded on staggers to keep the pressure rolling.
      { id: "heavy", name: "Heavy", skills: [
        { id: "sk_r_heavy_rhythm", charId: "rook", type: "passive", name: "Wreck Rhythm", maxLevel: 3, description: "+10% Break contribution per level.", perLevel: { breakBonus: 0.1 } },
        { id: "sk_r_heavy_impact", charId: "rook", type: "passive", name: "Heavy Impact", maxLevel: 3, description: "+4 flat Break on every basic hit per level.", perLevel: { breakOnHit: 4 } },
        { id: "sk_r_heavy_counter", charId: "rook", type: "active", name: "Heavy Counter", maxLevel: 3, description: "+25% parry counter damage per level.", perLevel: { parryCounterMult: 0.25 } },
        { id: "sk_r_heavy_stagger", charId: "rook", type: "active", name: "Staggering Blow", maxLevel: 2, description: "Staggering the enemy refunds +1 AP per level.", perLevel: { apOnStagger: 1 } },
      ]},
      // OVERCHARGE — meter generation, early activation, retention & AP
      // efficiency. The Flow-system path: fill faster, trigger sooner, keep
      // charge after an Overcharged strike, and bank AP on timed hits.
      { id: "overcharge", name: "Overcharge", skills: [
        { id: "sk_r_oc_overclock", charId: "rook", type: "flow", name: "Overclock", maxLevel: 3, description: "+25% Overcharge fill rate per level.", perLevel: { overchargeRate: 0.25 } },
        { id: "sk_r_oc_storm", charId: "rook", type: "flow", name: "Storm Cell", maxLevel: 3, description: "Overcharge triggers at 10% lower meter per level (90/80/70%).", perLevel: { overchargeThreshold: 10 } },
        { id: "sk_r_oc_resonance", charId: "rook", type: "flow", name: "Resonance", maxLevel: 3, description: "Retain 25 Overcharge per level after an Overcharged strike instead of draining to zero.", perLevel: { overchargeRetain: 25 } },
        { id: "sk_r_oc_momentum", charId: "rook", type: "active", name: "Momentum", maxLevel: 3, description: "Timed hits have a 12% chance/level to bank +1 AP next turn.", perLevel: { apRefundOnTimed: 0.12 } },
      ]},
      // GUARDIAN — parries, mitigation, counters & survival. The tank path:
      // AP on clean parries, wider defense windows, counters that build Break,
      // and healing on parry to weather the enemy phase.
      { id: "guardian", name: "Guardian", skills: [
        { id: "sk_r_guard_brace", charId: "rook", type: "active", name: "Brace", maxLevel: 2, description: "Clean parry banks +1 AP next turn per level.", perLevel: { parryApGain: 1 } },
        { id: "sk_r_guard_mitigation", charId: "rook", type: "passive", name: "Bulwark", maxLevel: 3, description: "+6% defense timing window per level (dodge & parry).", perLevel: { defenseWindowMult: 0.06 } },
        { id: "sk_r_guard_counter", charId: "rook", type: "active", name: "Counterstrike", maxLevel: 3, description: "Counterattacks build +6 flat Break per level.", perLevel: { counterBreak: 6 } },
        { id: "sk_r_guard_ironskin", charId: "rook", type: "passive", name: "Iron Skin", maxLevel: 3, description: "Clean parry heals 4 HP per level.", perLevel: { parryHeal: 4 } },
      ]},
    ],
  },
};

export const SKILLS_BY_ID = Object.fromEntries(
  Object.values(SKILLS_BY_CHAR).flatMap((c) => c.branches.flatMap((b) => b.skills)).map((s) => [s.id, s])
);

// Prerequisites: within each branch a skill unlocks only after the previous
// node reaches level 1 (the first node of every branch is always open). This
// keeps each tree a clean linear chain per branch — no grinding gate, just
// story-earned points spent in order.
export function skillPrereqs(charId, skillId) {
  const tree = SKILLS_BY_CHAR[charId];
  if (!tree) return [];
  for (const br of tree.branches) {
    const idx = br.skills.findIndex((s) => s.id === skillId);
    if (idx > 0) return [{ skill: br.skills[idx - 1].id, level: 1 }];
  }
  return [];
}

// Per-skill purchase state, derived from saved progression:
//   "locked"     — prereqs not met, cannot buy
//   "unlocked"   — prereqs met, not yet purchased
//   "purchased"  — owned at least 1 level, still upgradeable
//   "maxed"      — reached maxLevel
export function skillState(progression, charId, skillId) {
  const def = SKILLS_BY_ID[skillId];
  if (!def || def.charId !== charId) return "locked";
  const lvl = progression?.skills?.[charId]?.[skillId] || 0;
  if (lvl >= def.maxLevel) return "maxed";
  if (lvl >= 1) return "purchased";
  const met = skillPrereqs(charId, skillId).every((p) => (progression?.skills?.[charId]?.[p.skill] || 0) >= p.level);
  return met ? "unlocked" : "locked";
}

const PROGRESSION_CHARS = ["player", "tessa", "coil", "rook"];

export function defaultProgression() {
  const attributes = {};
  const skills = {};
  for (const c of PROGRESSION_CHARS) {
    attributes[c] = { vigor: 0, might: 0, agility: 0, defense: 0, focus: 0 };
    skills[c] = {};
  }
  return { attributes, skills };
}

// Migrate any saved progression (including older shapes) into the current
// schema so existing saves stay compatible.
export function normalizeProgression(saved) {
  const base = defaultProgression();
  if (!saved || typeof saved !== "object") return base;
  for (const c of PROGRESSION_CHARS) {
    const sa = saved.attributes?.[c] || {};
    base.attributes[c] = {
      vigor: sa.vigor || 0, might: sa.might || 0, agility: sa.agility || 0,
      defense: sa.defense || 0, focus: sa.focus || 0,
    };
    base.skills[c] = { ...(saved.skills?.[c] || {}) };
  }
  return base;
}

// Diminishing-returns curve for Attributes: bonus = cap * level / (level + half).
const dim = (lvl, cap, half) => (lvl <= 0 ? 0 : (cap * lvl) / (lvl + half));

export function attributeEffects(progression, charId, equipment = {}) {
  const a = progression?.attributes?.[charId] || {};
  const eq = equipmentEffects(equipment, charId);
  return {
    maxHp: dim((a.vigor || 0) + eq.attrMods.vigor, 60, 5),
    mightMult: dim((a.might || 0) + eq.attrMods.might, 0.5, 6),
    agilityWindow: dim((a.agility || 0) + eq.attrMods.agility, 0.2, 6),
    defenseMit: dim((a.defense || 0) + eq.attrMods.defense, 0.4, 6),
    defenseBreak: dim((a.defense || 0) + eq.attrMods.defense, 0.5, 6),
    focusCrit: dim((a.focus || 0) + eq.attrMods.focus, 0.4, 6),
    focusFreeAim: dim((a.focus || 0) + eq.attrMods.focus, 0.5, 6),
    focusSpecial: dim((a.focus || 0) + eq.attrMods.focus, 0.3, 6),
    focusForetell: dim((a.focus || 0) + eq.attrMods.focus, 0.5, 6),
  };
}

// Skill effect fields. Additive fields sum linearly with level; multiplicative
// fields compound as (1 + perLevel*level). These map onto every combat system
// the engine already touches via charEffects.
const ADDITIVE_FIELDS = [
  "critChance", "secondaryChance", "breakBonus", "markBonus", "foretellReduce",
  "timingWidthMult", "freeAimDmgMult", "breakOnHit", "apRefundOnTimed",
  "parryApGain", "dodgeBreak", "freeAimMark", "freeAimBreak", "stanceApDiscount",
  "overchargeOnParry", "foretellBreak", "defenseWindowMult",
  "apOnStagger", "breakOnCrit", "parryHeal", "parryMark", "freeAimApRefund",
  "stanceDmgBonus", "overchargeThreshold", "overchargeRetain", "markOnCounter",
  "detonateApPerMark", "detonateBreakPerMark", "foretellDouble", "foretellApDiscount",
  "counterBreak", "lowHpDmgMult", "breakCarry", "foretellHeal",
];
const MULT_FIELDS = ["overchargeRate", "parryCounterMult"];

export function charSkillEffects(progression, charId) {
  const e = {
    critChance: 0, secondaryChance: 0, breakBonus: 0, overchargeRate: 1,
    markBonus: 0, foretellReduce: 0, parryCounterMult: 1,
    stat: { grit: 0, guile: 0, focus: 0 }, timingWidthMult: 0, freeAimDmgMult: 0,
    breakOnHit: 0, apRefundOnTimed: 0, parryApGain: 0, dodgeBreak: 0,
    freeAimMark: 0, freeAimBreak: 0, stanceApDiscount: 0, overchargeOnParry: 0,
    foretellBreak: 0, defenseWindowMult: 0,
    apOnStagger: 0, breakOnCrit: 0, parryHeal: 0, parryMark: 0, freeAimApRefund: 0,
    stanceDmgBonus: 0, overchargeThreshold: 0, overchargeRetain: 0, markOnCounter: 0,
    detonateApPerMark: 0, detonateBreakPerMark: 0, foretellDouble: 0, foretellApDiscount: 0,
    counterBreak: 0, lowHpDmgMult: 0, breakCarry: 0, foretellHeal: 0,
  };
  const skills = progression?.skills?.[charId] || {};
  for (const [sid, level] of Object.entries(skills)) {
    if (!level) continue;
    const def = SKILLS_BY_ID[sid];
    if (!def || def.charId !== charId) continue;
    const p = def.perLevel || {};
    for (const f of ADDITIVE_FIELDS) e[f] += (p[f] || 0) * level;
    for (const f of MULT_FIELDS) if (p[f]) e[f] *= 1 + p[f] * level;
    if (p.stat) for (const k of ["grit", "guile", "focus"]) e.stat[k] += (p.stat[k] || 0) * level;
  }
  return e;
}

// Combined Perk + Skill + Attribute effect bundle — the single source the
// combat engine reads. Existing Perk behavior is unchanged; Skills/Attributes
// only add.
export function charEffects(perks, progression, charId, equipment = {}) {
  const a = charPerkEffects(perks, charId);
  const b = charSkillEffects(progression, charId);
  const t = attributeEffects(progression, charId, equipment);
  const eq = equipmentEffects(equipment, charId);
  return {
    critChance: a.critChance + b.critChance + t.focusCrit + eq.critChance,
    secondaryChance: a.secondaryChance + b.secondaryChance + eq.secondaryChance,
    breakBonus: a.breakBonus + b.breakBonus + eq.breakBonus,
    overchargeRate: a.overchargeRate * b.overchargeRate * eq.overchargeRate,
    markBonus: a.markBonus + b.markBonus + eq.markBonus,
    foretellReduce: a.foretellReduce + b.foretellReduce + eq.foretellReduce,
    parryCounterMult: a.parryCounterMult * b.parryCounterMult * eq.parryCounterMult,
    timingWidthMult: (a.timingWidthMult || 0) + b.timingWidthMult + eq.timingWidthMult,
    freeAimDmgMult: (a.freeAimDmgMult || 0) + b.freeAimDmgMult + t.focusFreeAim + eq.freeAimDmgMult,
    stat: {
      grit: a.stat.grit + b.stat.grit + eq.statMods.grit,
      guile: a.stat.guile + b.stat.guile + eq.statMods.guile,
      focus: a.stat.focus + b.stat.focus + eq.statMods.focus,
    },
    // Attribute-derived
    mightMult: t.mightMult, agilityWindow: t.agilityWindow,
    defenseMit: t.defenseMit, defenseBreak: t.defenseBreak, focusSpecialMult: t.focusSpecial,
    focusForetell: t.focusForetell,
    // Skill + Equipment (Perks/Attributes don't contribute these)
    breakOnHit: b.breakOnHit + eq.breakOnHit, apRefundOnTimed: b.apRefundOnTimed + eq.apRefundOnTimed, parryApGain: b.parryApGain + eq.parryApGain,
    dodgeBreak: b.dodgeBreak + eq.dodgeBreak, freeAimMark: b.freeAimMark + eq.freeAimMark, freeAimBreak: b.freeAimBreak + eq.freeAimBreak,
    stanceApDiscount: b.stanceApDiscount + eq.stanceApDiscount, overchargeOnParry: b.overchargeOnParry + eq.overchargeOnParry,
    foretellBreak: b.foretellBreak + eq.foretellBreak, defenseWindowMult: b.defenseWindowMult + eq.defenseWindowMult,
    apOnStagger: b.apOnStagger + eq.apOnStagger, breakOnCrit: b.breakOnCrit + eq.breakOnCrit, parryHeal: b.parryHeal + eq.parryHeal,
    parryMark: b.parryMark + eq.parryMark, freeAimApRefund: b.freeAimApRefund + eq.freeAimApRefund, stanceDmgBonus: b.stanceDmgBonus + eq.stanceDmgBonus,
    overchargeThreshold: b.overchargeThreshold + eq.overchargeThreshold, overchargeRetain: b.overchargeRetain + eq.overchargeRetain,
    markOnCounter: b.markOnCounter + eq.markOnCounter, detonateApPerMark: b.detonateApPerMark + eq.detonateApPerMark,
    detonateBreakPerMark: b.detonateBreakPerMark + eq.detonateBreakPerMark, foretellDouble: b.foretellDouble + eq.foretellDouble,
    foretellApDiscount: b.foretellApDiscount + eq.foretellApDiscount, counterBreak: b.counterBreak + eq.counterBreak,
    lowHpDmgMult: b.lowHpDmgMult + eq.lowHpDmgMult, breakCarry: b.breakCarry + eq.breakCarry, foretellHeal: b.foretellHeal + eq.foretellHeal,
  };
}
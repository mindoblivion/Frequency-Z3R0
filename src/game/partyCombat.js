// Party combat turn engine. Turn phases and HP/AP live in the shared store;
// the sub-second timing windows (attack windups, enemy telegraphs) live here
// in a mutable runtime that HUD components poll at animation rate, so the
// React store never re-renders per frame. Resolutions write back through
// store actions, keeping victory/defeat/flee outcomes identical to before.
//
// Windows are countdown-based (timestamped) rather than tied to animation
// frames — reliable and responsive on both touch and desktop.
//
// Attacks are driven by each character's ability (game/abilities.js): every
// ability carries its own timing feel (band center/width/speed, multi-hit).
// Well-timed hits deal bonus damage AND fill the enemy's Break meter; a full
// meter staggers the enemy (it takes bonus damage and loses its next turn).
// Tessa's Spot Weakness marks the enemy — the next attack winds up on a
// wider band and builds extra Break.
import { getState, actions } from "./store";
import { ENEMIES, incomingMemberDamage, AP_MAX } from "./combat";
import { getAbilities, abilityDamage, STANCE_BY_ABILITY } from "./abilities";
import { ITEMS } from "./items";
import { charEffects } from "./progression";
import { isInclinationUnlocked } from "./relationships";
import { timingWindowMult } from "./settings";
import { QUESTS } from "./quests";

// Drifter Stance passive modifiers (applied on the protagonist's hits/defense)
const stanceDmgMult = (m) => (m && m.id === "player" && m.stance === "aggressive" ? 1.15 : 1);
const stanceBreakMult = (m) => (m && m.id === "player" && m.stance === "focused" ? 1.25 : 1);
const stanceDefMult = (m) => (m && m.id === "player" && m.stance === "defensive" ? 0.85 : 1);

// Defense telegraph defaults (ms). Attacks take their timing from the
// acting character's ability definition instead.
// Defense telegraph defaults (ms). Dodge is the forgiving wide window; parry is
// the tight late window — higher risk, but it now grants AP + a counterattack.
// Jump is the reaction for party-wide shockwave (AoE) attacks.
export const TIMING = {
  telegraphTotal: 1400,
  parryStart: 850, // tight: 250ms
  parryEnd: 1100,
  dodgeStart: 500, // wide: 600ms
  dodgeEnd: 1100,
  jumpStart: 750, // shockwave: 400ms
  jumpEnd: 1150,
  betweenTelegraphs: 450,
  enemyPhaseDelay: 500,
};

// Parry reward tuning: a clean parry grants bonus AP next turn and triggers a
// counterattack. For multi-hit combos, only parrying EVERY hit pays out.
export const PARRY_AP_BONUS = 1;
export const PARRY_COUNTER_MULT = 0.5;
export const JUMP_COUNTER_MULT = 0.6;

// Free Aim weak-point targeting: 1 AP to enter, one shot. A hit deals bonus
// damage and a big Break chunk; a miss wastes the AP. Weak points reposition
// every enemy turn cycle (regenerated in startPartyTurn).
export const FREE_AIM_MS = 6000;
export const FREE_AIM_HIT_RADIUS = 0.085;

export const timing = { attack: null, defense: null, freeAim: null, nextTelegraphAt: 0, flash: null };

const enemyDef = () => ENEMIES[getState().combat.enemy.id];

let enemyQueue = [];
let lastPhase = "party";

export function resetTiming() {
  timing.attack = null;
  timing.defense = null;
  timing.freeAim = null;
  timing.nextTelegraphAt = 0;
  enemyQueue = [];
}

// --- Party turn: ability attacks --------------------------------------------

export function beginAttack(kind) {
  const state = getState();
  const c = state.combat;
  if (!c || c.phase !== "party" || timing.attack || timing.defense || timing.freeAim || state.dialogue || state.paused) return;
  const member = c.members.find((m) => m.id === c.actingId);
  if (!member || member.hp <= 0) return;
  const ability = getAbilities(member.id)[kind];
  if (!ability) return;
  const fx = charEffects(state.perks, state.progression, member.id, state.equipment);
  const apCost = ability.stanceReq ? Math.max(1, ability.ap - (fx.stanceApDiscount || 0)) : ability.ap;
  if (member.ap < apCost) return;
  if (ability.statReq && member.stats[ability.statReq.stat] < ability.statReq.value) return;
  // stance-gated abilities (Drifter high-tier) require the matching stance
  if (ability.stanceReq && member.stance !== ability.stanceReq) return;
  // Inclination Attacks: gated by Relationship level, once per combat
  if (ability.inclination) {
    if (!isInclinationUnlocked(state.relationship, member.id)) return;
    if (c.inclinationUsed?.[member.id]) return;
  }
  const now = Date.now();
  // Rook Overcharge: a full meter promotes this strike to an Overcharged one.
  // Skill: Overcharge can trigger below 100% (overchargeThreshold) and retain
  // some charge after use (overchargeRetain).
  const ocThreshold = 100 - (fx.overchargeThreshold || 0);
  const overcharged = member.id === "rook" && (member.overcharge || 0) >= ocThreshold;
  if (overcharged) actions.addOvercharge(member.id, -(100 - (fx.overchargeRetain || 0)));
  // an active mark is spent here: the band widens now, its Break bonus rides
  // along on this attack's resolution
  const mark = c.enemy.mark;
  const width = ability.timing.window * (mark?.widthMult ?? 1) * timingWindowMult() * (1 + (fx.timingWidthMult || 0) + (fx.agilityWindow || 0));
  timing.attack = {
    memberId: member.id,
    kind,
    ability,
    markBreak: mark?.breakMult ?? 1,
    overcharged,
    startAt: now,
    windowStart: now + ability.timing.center - width / 2,
    windowEnd: now + ability.timing.center + width / 2,
    endAt: now + ability.timing.total,
    total: ability.timing.total,
    windowMs: width,
    hitsLeft: ability.hits,
    hitIndex: 0,
    spent: false,
    press: null,
    inclination: !!ability.inclination,
  };
  if (mark) actions.markEnemy(null);
  if (ability.inclination) {
    actions.markInclinationUsed(member.id);
    if (member.id === "tessa") actions.applyInclinationBuff(member.id);
  }
}

export function pressAttack() {
  const a = timing.attack;
  const state = getState();
  if (!a || a.press || state.dialogue || state.paused) return;
  a.press = Date.now();
  resolveAttackInternal();
}

// --- Free Aim weak-point targeting -------------------------------------------

export function beginFreeAim() {
  const state = getState();
  const c = state.combat;
  if (!c || c.phase !== "party" || timing.attack || timing.defense || timing.freeAim || state.dialogue || state.paused) return;
  const member = c.members.find((m) => m.id === c.actingId);
  if (!member || member.hp <= 0 || member.ap < 1) return;
  // the scanner's mark is consumed here and amplifies this shot's Break, the
  // same way it amplifies a normal attack — Free Aim stacks with the mark.
  const mark = c.enemy.mark;
  if (mark) actions.markEnemy(null);
  actions.spendAp(member.id, 1);
  timing.freeAim = {
    memberId: member.id,
    markBreak: mark?.breakMult ?? 1,
    weakPoints: (c.enemy.weakPoints || []).map((wp) => ({ x: wp.x, y: wp.y })),
    reticle: { x: 0.5, y: 0.5 },
    startAt: Date.now(),
    endAt: Date.now() + FREE_AIM_MS,
    resolved: false,
  };
  // release pointer lock so the mouse can aim the reticle freely
  try { document?.exitPointerLock?.(); } catch { /* not locked */ }
}

export function fireFreeAim() {
  const fa = timing.freeAim;
  const state = getState();
  if (!fa || fa.resolved || !state.combat || state.dialogue || state.paused) return;
  fa.resolved = true;
  const c = state.combat;
  const member = c.members.find((m) => m.id === fa.memberId);
  let hit = null;
  for (const wp of fa.weakPoints) {
    if (Math.hypot(fa.reticle.x - wp.x, fa.reticle.y - wp.y) < FREE_AIM_HIT_RADIUS) { hit = wp; break; }
  }
  const now = Date.now();
  timing.freeAim = null;
  if (hit && member) {
    const fx = charEffects(state.perks, state.progression, member.id, state.equipment);
    let dmg = abilityDamage(getAbilities(member.id).basic, member, state.survival);
    dmg = Math.max(2, Math.round(dmg * 1.8 * stanceDmgMult(member) * (1 + (fx.freeAimDmgMult || 0))));
    const faCrit = Math.random() < fx.critChance;
    if (faCrit) dmg = Math.round(dmg * 1.5);
    if (c.enemy.staggered) dmg = Math.round(dmg * 1.5);
    actions.hitEnemy(dmg);
    // Skill: Free Aim can apply Marks (Coil/Tessa flow)
    if (fx.freeAimMark) actions.addEnemyMarks(fx.freeAimMark);
    // big Break contribution — the fastest way to fill the bar, stacking with
    // the mark bonus and any Break already built by timed hits / parry counters
    const gain = (25 + dmg * 1.5) * fa.markBreak * (c.enemy.breakResist ?? 1) * stanceBreakMult(member) * (1 + fx.breakBonus) + (fx.freeAimBreak || 0) + (faCrit ? (fx.breakOnCrit || 0) : 0);
    if (gain > 0) actions.enemyBreak(gain);
    // Skill: Free Aim hit can refund its AP cost
    if (fx.freeAimApRefund && Math.random() < fx.freeAimApRefund) actions.addApBonus(member.id, 1);
    const after = getState();
    if (after.combat && after.combat.enemy.hp <= 0) { victory(); return; }
    timing.flash = { text: `Weak point! ${member.name} drills it for ${dmg} — big Break.`, kind: "good", t: now };
    if (after.combat?.enemy.staggered && !c.enemy.staggered) {
      if (fx.apOnStagger) actions.addApBonus(member.id, fx.apOnStagger); // Skill: AP for staggering
      timing.flash = { text: `BREAK! ${c.enemy.name} staggers — bonus damage, its next turn is lost.`, kind: "good", t: now };
    }
  } else {
    timing.flash = { text: "Shot goes wide — no damage, 1 AP spent.", kind: "bad", t: now };
  }
}

// Context-sensitive Flow action for the acting member (desktop [V]):
// Drifter → matching stance ability, Coil → Detonate, Tessa → Foretell.
export function triggerFlowAction() {
  const c = getState().combat;
  if (!c || c.phase !== "party" || timing.attack || timing.defense || timing.freeAim || c.foretellTargeting) return;
  const member = c.members.find((m) => m.id === c.actingId);
  if (!member || member.hp <= 0) return;
  if (member.id === "player") {
    const ab = Object.values(getAbilities("player")).find((a) => a.stanceReq && a.stanceReq === member.stance);
    if (ab && member.ap >= ab.ap) beginAttack(ab.key);
  } else if (member.id === "coil") {
    if ((c.enemy.marks || 0) > 0 && member.ap >= 1) beginAttack("detonate");
  } else if (member.id === "tessa") {
    if (member.ap >= 1) actions.beginForetellTargeting();
  }
}

function resolveAttackInternal() {
  const a = timing.attack;
  const state = getState();
  const c = state.combat;
  const member = c?.members.find((m) => m.id === a.memberId);
  if (!c || !member || member.hp <= 0) {
    timing.attack = null;
    return;
  }
  const timed = a.press && a.press >= a.windowStart && a.press <= a.windowEnd;
  const fx = charEffects(state.perks, state.progression, member.id, state.equipment); // Perks + Skills + Attributes
  if (!a.spent) {
    const apCost = a.ability.stanceReq ? Math.max(1, a.ability.ap - (fx.stanceApDiscount || 0)) : a.ability.ap;
    actions.spendAp(member.id, apCost);
    a.spent = true;
  }

  const staggeredBefore = c.enemy.staggered;
  let dmg = abilityDamage(a.ability, member, state.survival);
  // Attributes: Might boosts basic (physical) hits; Focus boosts specials.
  if (a.ability.key === "basic") dmg = Math.round(dmg * (1 + (fx.mightMult || 0)));
  else if (a.ability.key === "special") dmg = Math.round(dmg * (1 + (fx.focusSpecialMult || 0)));
  // unlocked ability tiers amplify the special's damage and Break
  const tierMult = a.ability.key === "special" && member.tier ? 1 + 0.4 * member.tier : 1;
  if (tierMult !== 1) dmg = Math.round(dmg * tierMult);
  if (timed) dmg = Math.round(dmg * a.ability.timedMult);
  if (c.enemy.staggered) dmg = Math.round(dmg * 1.5); // staggered enemies eat bonus damage
  dmg = Math.round(dmg * stanceDmgMult(member)); // Drifter Aggressive stance
  // Skill: stance-req abilities hit harder; low-HP conditional bonus
  if (a.ability.stanceReq) dmg = Math.round(dmg * (1 + (fx.stanceDmgBonus || 0)));
  if (member.hp < member.maxHp * 0.3) dmg = Math.round(dmg * (1 + (fx.lowHpDmgMult || 0)));
  // Perk: critical hit chance (crits deal +50% damage)
  const crit = Math.random() < fx.critChance;
  if (crit) dmg = Math.round(dmg * 1.5);

  // Coil Detonate: consume all Marks for bonus damage (scaling with count)
  let markBonus = 0;
  if (a.ability.key === "detonate") markBonus = (c.enemy.marks || 0) * 4;
  const marksConsumed = a.ability.key === "detonate" ? (c.enemy.marks || 0) : 0; // pre-consume count for Detonate skills
  const baseDmg = dmg; // for Break calc (pre mark-bonus / overcharge / secondary)
  // Perk: secondary strike on basic attacks (+50% base damage)
  const secondary = a.ability.key === "basic" && Math.random() < fx.secondaryChance;
  if (secondary) dmg += Math.round(baseDmg * 0.5);
  if (markBonus > 0) dmg += markBonus;
  // Rook Overcharge: a full meter makes this strike Overcharged (bonus dmg)
  if (a.overcharged) dmg = Math.round(dmg * 1.6);
  actions.hitEnemy(dmg);

  // Flow: apply Marks (Coil) / Overcharge gain (Rook) on landed hits
  if (a.ability.key === "detonate") actions.setEnemyMarks(0);
  else if (member.id === "coil") actions.addEnemyMarks(1 + fx.markBonus);
  if (member.id === "rook" && !a.overcharged) actions.addOvercharge(member.id, Math.round(20 * fx.overchargeRate));

  // Break: the hit's damage (bonus included, if timed) fills the meter —
  // each ability at its own rate, the mark amplifying it
  const breakTier = a.ability.key === "special" && member.tier ? 1 + 0.5 * member.tier : 1;
  // Defense attribute's defenseBreak adds to the player's Break output (a
  // tank who breaks guards faster) — it must NOT reduce it. Enemy breakResist
  // still scales the gain, and breakMax still caps it (enemyBreak clamps).
  let gain = baseDmg * (timed ? 2.2 : 0.7) * a.ability.breakMult * a.markBreak * ((c.enemy.breakResist ?? 1) * (1 + (fx.defenseBreak || 0))) * breakTier * stanceBreakMult(member) * (1 + fx.breakBonus);
  if (a.ability.key === "detonate") gain += markBonus * 1.5; // consumed Marks also boost Break
  if (marksConsumed > 0) gain += marksConsumed * (fx.detonateBreakPerMark || 0); // Skill: extra Break per mark
  if (a.overcharged) gain *= 1.8; // Overcharged strikes build far more Break
  gain += (fx.breakOnHit || 0); // Skill: flat Break on every damaging hit
  if (crit) gain += (fx.breakOnCrit || 0); // Skill: crits build extra Break
  if (gain > 0) actions.enemyBreak(gain);
  // Skill: a timed hit can bank bonus AP for next turn
  if (timed && Math.random() < (fx.apRefundOnTimed || 0)) actions.addApBonus(member.id, 1);
  // Skill: Detonate refunds AP per mark consumed
  // AP refund capped at AP_MAX so hoarded Marks can't bank unbounded AP —
  // Detonate still rewards, but no more than a maxed Clarity parry (+3 AP).
  if (marksConsumed > 0 && fx.detonateApPerMark) actions.addApBonus(member.id, Math.min(marksConsumed * fx.detonateApPerMark, AP_MAX));

  // the scanner's mark: a chip hit that paints the crew's next opening
  if (a.ability.kind === "mark") {
    actions.markEnemy(timed ? { widthMult: 1.8, breakMult: 2.5 } : { widthMult: 1.4, breakMult: 1.6 });
  }

  const after = getState();
  if (after.combat && after.combat.enemy.hp <= 0) {
    timing.attack = null;
    victory();
    return;
  }
  if (after.combat?.enemy.staggered && !staggeredBefore) {
    timing.attack = null;
    if (fx.apOnStagger) actions.addApBonus(member.id, fx.apOnStagger); // Skill: AP for staggering
    timing.flash = {
      text: `BREAK! ${c.enemy.name} staggers — bonus damage, its next turn is lost.`,
      kind: "good",
      t: Date.now(),
    };
    return;
  }

  // multi-hit abilities (Coil's flurry): set up the next cut's window
  a.hitsLeft -= 1;
  a.hitIndex += 1;
  if (a.hitsLeft > 0 && after.combat) {
    const now = Date.now();
    a.startAt = now;
    a.windowStart = now + a.ability.timing.center - a.windowMs / 2;
    a.windowEnd = now + a.ability.timing.center + a.windowMs / 2;
    a.endAt = now + a.ability.timing.total;
    a.press = null;
    timing.flash = {
      text: `${member.name}'s cut lands${timed ? " — timed!" : ""}`,
      kind: timed ? "good" : "info",
      t: Date.now(),
    };
    return;
  }

  // Drifter Stances: the ability used shifts the protagonist's stance for
  // subsequent turns (Strike→Focused, Sledge→Aggressive, stance abilities hold)
  if (member.id === "player") {
    const st = STANCE_BY_ABILITY[a.ability.key];
    if (st) actions.setStance(st);
  }
  const hitTag = (crit ? "CRIT! " : "") + (a.overcharged ? "OVERCHARGED! " : "") + (a.inclination ? "INCLINATION! " : "");
  const secTag = secondary ? " (+2nd strike)" : "";
  timing.attack = null;
  timing.flash =
    a.ability.kind === "mark"
      ? {
          text: timed
            ? `${member.name} exposes the weak point — wide band, double Break on the next strike.`
            : `${member.name} scans — the next strike's band widens a little.`,
          kind: timed ? "good" : "info",
          t: Date.now(),
        }
      : {
          text: timed ? `${hitTag}Perfect! ${member.name} lands ${dmg}${secTag}.` : `${hitTag}${member.name} hits for ${dmg}${secTag}.`,
          kind: timed ? "good" : "info",
          t: Date.now(),
        };
}

// --- Enemy turn: telegraphed attacks, timed dodge/parry -------------------

export function pressDefense(kind) {
  const state = getState();
  const d = timing.defense;
  if (!d || d.press || !state.combat || state.dialogue || state.paused) return;
  // shockwaves only accept Jump; single-target attacks only accept dodge/parry
  if (d.aoe ? kind !== "jump" : kind === "jump") return;
  d.press = { kind, t: Date.now() };
  resolveDefenseInternal();
}

function startTelegraph(member, now) {
  const def = enemyDef();
  // single-target telegraphs never roll the AoE attack — that's a phase-level event
  const pool = def.attacks.filter((a) => !a.aoe);
  const atk = pool[Math.floor(Math.random() * pool.length)];
  const t = { ...TIMING, ...def.timing };
  // Drifter Defensive stance widens the parry window on telegraphs aimed at them
  const defWide = member.id === "player" && member.stance === "defensive" ? 120 : 0;
  const mult = timingWindowMult();
  const fxDef = charEffects(getState().perks, getState().progression, member.id, getState().equipment);
  const agMult = 1 + (fxDef.agilityWindow || 0) + (fxDef.defenseWindowMult || 0);
  const pc = (t.parryStart + t.parryEnd) / 2;
  const ph = ((t.parryEnd - t.parryStart) / 2) * mult * agMult;
  const dc = (t.dodgeStart + t.dodgeEnd) / 2;
  const dh = ((t.dodgeEnd - t.dodgeStart) / 2) * mult * agMult;
  timing.defense = {
    targetId: member.id,
    name: atk.name,
    damage: atk.damage,
    hits: atk.hits || 1,
    hitIndex: 0,
    parriedCount: 0,
    startAt: now,
    parryStart: now + pc - ph - defWide,
    parryEnd: now + pc + ph + defWide,
    dodgeStart: now + dc - dh,
    dodgeEnd: now + dc + dh,
    endAt: now + t.telegraphTotal,
    between: t.betweenTelegraphs,
    spread: def.spread ?? 2,
    flavor: def.flavor,
    press: null,
  };
  actions.setTelegraph({ name: atk.name, damage: atk.damage }, member.id);
}

// Party-wide shockwave: one telegraph, one Jump input saves the whole crew.
function startAoETelegraph(atk, now) {
  const def = enemyDef();
  const t = { ...TIMING, ...def.timing };
  const mult = timingWindowMult();
  const fxDef = charEffects(getState().perks, getState().progression, "player", getState().equipment);
  const agMult = 1 + (fxDef.agilityWindow || 0) + (fxDef.defenseWindowMult || 0);
  const jA = t.jumpStart ?? TIMING.jumpStart;
  const jB = t.jumpEnd ?? TIMING.jumpEnd;
  const jc = (jA + jB) / 2;
  const jh = ((jB - jA) / 2) * mult * agMult;
  timing.defense = {
    aoe: true,
    targetId: null,
    name: atk.name,
    damage: atk.damage,
    startAt: now,
    jumpStart: now + jc - jh,
    jumpEnd: now + jc + jh,
    endAt: now + t.telegraphTotal,
    between: t.betweenTelegraphs,
    spread: def.spread ?? 2,
    flavor: def.flavor,
    press: null,
  };
  actions.setTelegraph({ name: atk.name, damage: atk.damage, aoe: true }, null);
}

// Counterattack: a small bonus-damage strike back at the enemy, reusing the
// basic Strike's damage resolution. Used by parry and mid-air jump counters.
function counterattack(member, mult) {
  const c = getState().combat;
  if (!c) return 0;
  const fx = charEffects(getState().perks, getState().progression, member.id, getState().equipment);
  const ability = getAbilities(member.id).basic;
  let dmg = abilityDamage(ability, member, getState().survival);
  dmg = Math.max(1, Math.round(dmg * mult * stanceDmgMult(member) * fx.parryCounterMult * (1 + (fx.mightMult || 0))));
  if (c.enemy.staggered) dmg = Math.round(dmg * 1.5);
  actions.hitEnemy(dmg);
  const gain = dmg * 0.7 * (c.enemy.breakResist ?? 1) * stanceBreakMult(member) * (1 + fx.breakBonus) + (fx.breakOnHit || 0) + (fx.counterBreak || 0);
  if (gain > 0) actions.enemyBreak(gain);
  // Flow: counters contribute to Rook's Overcharge and Coil's Marks
  if (member.id === "rook") actions.addOvercharge(member.id, Math.round(20 * fx.overchargeRate));
  else if (member.id === "coil") actions.addEnemyMarks(1 + fx.markBonus);
  // Skill: counters apply Marks (Coil flow)
  if (fx.markOnCounter) actions.addEnemyMarks(fx.markOnCounter);
  return dmg;
}

function resolveDefenseInternal() {
  const d = timing.defense;
  const c = getState().combat;

  // --- party-wide shockwave (Jump) ---
  if (d.aoe) {
    timing.defense = null;
    timing.nextTelegraphAt = Date.now() + (d.between ?? TIMING.betweenTelegraphs);
    if (c) actions.setTelegraph(null, null);
    const p = d.press;
    const jumped = !!p && p.kind === "jump" && p.t >= d.jumpStart && p.t <= d.jumpEnd;
    let text, kind;
    if (jumped) {
      const lead = c?.members.find((m) => m.hp > 0);
      const cd = lead ? counterattack(lead, JUMP_COUNTER_MULT) : 0;
      text = cd > 0 ? `The crew leaps the shockwave — mid-air counter for ${cd}!` : "The crew leaps the shockwave clean!";
      kind = "good";
    } else {
      const live = c?.members.filter((m) => m.hp > 0) || [];
      live.forEach((m) => {
        const mfx = charEffects(getState().perks, getState().progression, m.id, getState().equipment);
        actions.damageMember(m.id, Math.round(incomingMemberDamage(m, d.damage, d.spread) * (1 - (mfx.defenseMit || 0))));
      });
      text = p && p.kind === "jump" ? "Late jump — the shockwave catches the crew!" : `The shockwave slams the crew (~${d.damage} each).`;
      kind = "bad";
    }
    timing.flash = { text, kind, t: Date.now() };
    enemyQueue = []; // an AoE ends the enemy phase's strikes
    const mid = getState();
    if (mid.combat && mid.combat.enemy.hp <= 0) { victory(); return; }
    if (mid.combat && mid.combat.members.every((m) => m.hp <= 0)) { defeat(); return; }
    return;
  }

  // --- single-target attack (dodge / parry, optionally a multi-hit combo) ---
  const member = c?.members.find((m) => m.id === d.targetId);
  if (!member) {
    timing.defense = null;
    timing.nextTelegraphAt = Date.now() + (d.between ?? TIMING.betweenTelegraphs);
    return;
  }
  const p = d.press;
  const fx = charEffects(getState().perks, getState().progression, member.id, getState().equipment);
  let dmg = Math.round(incomingMemberDamage(member, d.damage, d.spread) * stanceDefMult(member) * (1 - (fx.defenseMit || 0)));
  let text, kind, parriedThisHit = false;
  if (p && p.kind === "dodge" && p.t >= d.dodgeStart && p.t <= d.dodgeEnd) {
    dmg = 0;
    if (fx.dodgeBreak) actions.enemyBreak(fx.dodgeBreak); // Skill: dodge builds Break
    text = `${member.name} dodges clean!`;
    kind = "good";
  } else if (p && p.kind === "parry" && p.t >= d.parryStart && p.t <= d.parryEnd) {
    dmg = Math.round(dmg * 0.4);
    parriedThisHit = true;
    if (fx.overchargeOnParry) actions.addOvercharge(member.id, fx.overchargeOnParry); // Skill: parry feeds Flow
    if (fx.parryHeal) actions.healMember(member.id, fx.parryHeal); // Skill: parry heals
    if (fx.parryMark) actions.addEnemyMarks(fx.parryMark); // Skill: parry applies Marks
    text = `${member.name} parries — only ${dmg} gets through.`;
    kind = "good";
  } else if (p && p.kind) {
    text = `Off-beat! ${member.name} takes ${dmg}.`;
    kind = "bad";
  } else {
    text = `${member.name} takes ${dmg}.`;
    kind = "bad";
  }
  actions.damageMember(d.targetId, dmg);
  if (parriedThisHit) d.parriedCount += 1;
  // Drifter: a clean parry shifts the protagonist into Defensive stance
  if (parriedThisHit && d.targetId === "player") actions.setStance("defensive");

  // multi-hit combo: chain the next hit on this same target (a downed member
  // stops the combo early — they can't parry what they can't face)
  const isCombo = d.hits > 1;
  const memberDown = (getState().combat?.members.find((m) => m.id === d.targetId)?.hp ?? 0) <= 0;
  if (isCombo && d.hitIndex < d.hits - 1 && !memberDown) {
    d.hitIndex += 1;
    const now = Date.now();
    const t = { ...TIMING, ...enemyDef().timing };
    d.startAt = now;
    d.parryStart = now + t.parryStart;
    d.parryEnd = now + t.parryEnd;
    d.dodgeStart = now + t.dodgeStart;
    d.dodgeEnd = now + t.dodgeEnd;
    d.endAt = now + t.telegraphTotal;
    d.press = null;
    timing.defense = d; // keep the telegraph alive for the next hit
    timing.flash = { text: `${text} (${d.hitIndex}/${d.hits})`, kind, t: Date.now() };
    return;
  }

  // last hit (or single hit): finalize and pay out the parry reward
  const fullParry = isCombo ? d.parriedCount === d.hits : parriedThisHit;
  if (fullParry) {
    actions.addApBonus(d.targetId, PARRY_AP_BONUS + (fx.parryApGain || 0));
    const cd = counterattack(member, PARRY_COUNTER_MULT);
    text = isCombo
      ? `${member.name} parries every strike — counter for ${cd}! (+${PARRY_AP_BONUS} AP)`
      : `${member.name} parries and counters for ${cd}! (+${PARRY_AP_BONUS} AP)`;
    kind = "good";
  }
  timing.defense = null;
  timing.nextTelegraphAt = Date.now() + (d.between ?? TIMING.betweenTelegraphs);
  if (getState().combat) actions.setTelegraph(null, null);
  timing.flash = { text, kind, t: Date.now() };
  const mid = getState();
  if (mid.combat && mid.combat.enemy.hp <= 0) { victory(); return; }
  if (mid.combat && mid.combat.members.every((m) => m.hp <= 0)) { defeat(); return; }
}

// --- Frame driver (called from CombatSystem's useFrame) -------------------

export function advanceCombat(now) {
  const state = getState();
  const c = state.combat;
  if (!c) {
    lastPhase = "party";
    enemyQueue = [];
    return;
  }
  if (state.dialogue || state.paused) return;
  // the battlefield is holding for the end-of-battle presentation — do not
  // advance the turn engine or re-trigger victory/defeat during the hold.
  if (c.concluding) return;

  // open windows with no press → resolve with base/full damage
  if (timing.attack && !timing.attack.press && now >= timing.attack.endAt) {
    timing.attack.press = 0;
    resolveAttackInternal();
  }
  if (timing.defense && !timing.defense.press && now >= timing.defense.endAt) {
    timing.defense.press = "timeout";
    resolveDefenseInternal();
  }
  if (timing.freeAim && !timing.freeAim.resolved && now >= timing.freeAim.endAt) {
    timing.freeAim.resolved = true;
    timing.freeAim = null;
    timing.flash = { text: "Free aim timed out — no shot, 1 AP spent.", kind: "bad", t: now };
  }
  if (!getState().combat) return;

  const c2 = getState().combat;
  if (c2.enemy.hp <= 0) { victory(); return; }
  if (c2.phase !== lastPhase) {
    lastPhase = c2.phase;
    if (c2.phase === "enemy") {
      if (c2.enemy.staggered) {
        // a staggered enemy loses its turn — hold a beat to sell the opening
        enemyQueue = [];
        timing.nextTelegraphAt = now + 900;
        timing.flash = { text: `${c2.enemy.name} reels — turn lost to the Break.`, kind: "good", t: Date.now() };
      } else if (c2.enemy.surprised) {
        // ambushed: the enemy's opening move is skipped — it never saw the crew coming
        enemyQueue = [];
        timing.nextTelegraphAt = now + 900;
        timing.flash = { text: `${c2.enemy.name} is caught flat-footed — its opening move lost to the ambush.`, kind: "good", t: Date.now() };
        actions.clearSurprised();
      } else {
        // a shockwave (AoE) is a phase-level event: if the enemy has one, there's
        // a chance the whole phase is one party-wide attack; otherwise each
        // living member is telegraphed individually as before.
        const aoeAtks = ENEMIES[c2.enemy.id]?.attacks.filter((a) => a.aoe) || [];
        if (aoeAtks.length && Math.random() < 0.35) {
          const aoeAtk = aoeAtks[Math.floor(Math.random() * aoeAtks.length)];
          enemyQueue = [{ aoe: true, attack: aoeAtk }];
        } else {
          enemyQueue = c2.members.filter((m) => m.hp > 0).map((m) => m.id);
        }
        timing.nextTelegraphAt = now + (ENEMIES[c2.enemy.id]?.timing?.enemyPhaseDelay ?? TIMING.enemyPhaseDelay);
      }
    }
  }

  // party phase: everyone out of AP → enemy's move
  if (c2.phase === "party" && !timing.attack && !c2.members.some((m) => m.hp > 0 && m.ap > 0)) {
    actions.startEnemyPhase();
    return;
  }

  // enemy phase: telegraph the next living target, or hand the turn back
  if (c2.phase === "enemy" && !timing.defense && now >= timing.nextTelegraphAt) {
    while (enemyQueue.length) {
      const entry = enemyQueue.shift();
      if (typeof entry === "string") {
        const m = c2.members.find((x) => x.id === entry);
        if (m && m.hp > 0) {
          startTelegraph(m, now);
          return;
        }
      } else if (entry.aoe) {
        startAoETelegraph(entry.attack, now);
        return;
      }
    }
    actions.startPartyTurn();
  }
}

// --- Outcomes — same shared-state writes as the original encounter ---------

function victory() {
  const c = getState().combat;
  if (!c) return;
  const enemyId = c.enemy.id;
  // first kill only: rep + quest-completion points. A respawned enemy (cleared
  // defeat flag from a Flag interaction) keeps its defeatedOnce marker, so
  // re-defeating it skips rep/points and only yields the drop — no farming of
  // upgrade points or faction reputation.
  const firstKill = !!enemyId && !getState().flags["defeatedOnce_" + enemyId];
  const cfg = enemyDef().defeat;
  const drop =
    cfg.drop && Math.random() < cfg.drop.chance
      ? cfg.drop.pool[Math.floor(Math.random() * cfg.drop.pool.length)]
      : null;

  // snapshot combat stats before endCombat clears the combat object
  const damageDealt = c.damageDealt || 0;
  const combatTimeMs = Date.now() - (c.startedAt || Date.now());

  // rewards to display on the result screen (rep/loot/quest are applied below)
  const repGains = firstKill && cfg.rep ? Object.entries(cfg.rep).map(([faction, delta]) => ({ faction, delta })) : [];
  let questTitle = null;
  let upgradePts = 0;
  if (firstKill && cfg.completeQuest) {
    const q = QUESTS.find((x) => x.id === cfg.completeQuest);
    if (q) {
      questTitle = q.title;
      upgradePts = q.category === "main" ? 3 : q.category === "faction" ? 2 : 0;
    }
  }

  resetTiming();
  actions.recordPerkWins(c.members);
  actions.beginConclusion("victory");
  if (firstKill) {
    if (cfg.rep) Object.entries(cfg.rep).forEach(([faction, delta]) => actions.addReputation(faction, delta));
    if (cfg.completeQuest) actions.completeQuest(cfg.completeQuest);
    actions.setFlag("defeatedOnce_" + enemyId);
  }
  if (cfg.flag) actions.setFlag(cfg.flag);
  if (firstKill && cfg.equipmentDrop) actions.addEquipment(cfg.equipmentDrop);
  if (drop) actions.addItem(drop);

  actions.setCombatResult({
    outcome: "victory",
    enemyName: c.enemy.name,
    message: cfg.message(drop ? ITEMS[drop].name : null),
    stats: { damageDealt, enemiesDefeated: 1, combatTimeMs },
    rewards: { repGains, loot: drop ? ITEMS[drop].name : null, upgradePts, questTitle },
  });
}

function defeat() {
  const c = getState().combat;
  if (!c) return;
  const def = enemyDef();
  const damageDealt = c.damageDealt || 0;
  const combatTimeMs = Date.now() - (c.startedAt || Date.now());
  resetTiming();
  actions.beginConclusion("defeat");
  actions.setHp(30);
  actions.setCombatResult({
    outcome: "defeat",
    enemyName: c.enemy.name,
    message: def.loss,
    stats: { damageDealt, enemiesDefeated: 0, combatTimeMs },
    rewards: { repGains: [], loot: null, upgradePts: 0, questTitle: null },
  });
}
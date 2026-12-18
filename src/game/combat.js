// Combat data + roll math for party combat. Damage reads each acting
// member's own stats (Grit/Guile/Focus) and the shared survival state,
// so dialogue, combat and quests all react to the same numbers.
//
// Each enemy carries its own encounter config: timing window overrides,
// damage-roll spread (machines fire precisely), attack telegraphs, and
// the outcome texts/effects applied on victory, defeat, and fleeing.
import { enemyDamageMult } from "./settings";

export const AP_MAX = 3; // AP per party turn, per member
export const SPECIAL_AP_COST = 2; // sledgehammer ability cost
export const SPECIAL_STAT_REQ = 5; // Grit gate for the sledgehammer

// Pre-emptive strike (ambush) tuning. A world-space melee strike on an enemy
// that hasn't noticed the player triggers combat with these opener bonuses:
export const AMBUSH_HP_PCT = 0.25; // surprise hit pre-applies 25% of maxHp as damage
export const AMBUSH_BREAK_PCT = 0.35; // surprise hit pre-fills 35% of the Break meter
export const STRIKE_RANGE_PAD = 5; // world strike reaches this far beyond an enemy's aggro radius
export const STRIKE_ARC = 0.6; // min dot of facing→enemy for a strike to land (~97° cone)

export const ENEMIES = {
  "highway-raider": {
    id: "highway-raider",
    name: "Highway Raider",
    zone: "reservoir",
    maxHp: 40,
    spawn: { x: -19, z: 14 },
    aggroRadius: 11,
    spread: 2, // human swings: ±2 damage roll
    breakMax: 100, // Break meter: fill it to stagger the enemy
    breakResist: 1, // humans crack easily
    attacks: [
      { name: "Rusty Slash", damage: 8 },
      { name: "Wreck-Bar Swing", damage: 11 },
      { name: "Gravel Kick", damage: 6 },
    ],
    intro: "A raider peels off the wreck, knife out. Pick your crew, spend AP, time your strikes — and watch for the telegraphs.",
    flee: "The raider gives up the chase, hurling curses at your back.",
    loss: "Beaten down, your crew drags each other into the scrub until the raider loses interest. You live — barely.",
    defeat: {
      flag: "raiderDefeated",
      rep: { freeCompany: 5 },
      drop: { chance: 0.4, pool: ["ration", "radaway"] },
      message: (n) =>
        `The raider crumples beside the wreck. Somewhere, a Company ledger gains a favorable line. [+5 Free Company]${
          n ? ` You rifle the body: ${n}.` : ""
        }`,
    },
  },
  "administrator-sentry": {
    id: "administrator-sentry",
    name: "Administrator Sentry",
    zone: "reservoir",
    maxHp: 34,
    spawn: { x: 44, z: 2 },
    aggroRadius: 10,
    spread: 0, // machine accuracy: damage lands exactly on the roll
    flavor: "machine",
    breakMax: 100,
    breakResist: 0.65, // reinforced frame resists Break
    attacks: [
      { name: "TARGET LOCK: LANCE", damage: 9 },
      { name: "SUPPRESSION BURST", damage: 6, hits: 3 }, // multi-hit combo — parry all 3 for the payoff
      { name: "GROUND SLAM", damage: 8, aoe: true }, // party-wide shockwave — Jump to avoid
      { name: "OVERSEER'S VERDICT", damage: 13 },
    ],
    // longer, exact cadence: windows are narrower but land dead on schedule.
    // dodge is the wide forgiving window; parry is the tight late window.
    timing: { telegraphTotal: 1600, parryStart: 1300, parryEnd: 1450, dodgeStart: 1150, dodgeEnd: 1450, jumpStart: 1100, jumpEnd: 1500, enemyPhaseDelay: 700, betweenTelegraphs: 350 },
    intro: "An Administrator sentry rises from the dust beside the bunker road, lens irising, laser sweeping. Fight or run.",
    flee: "The sentry's protocol resets. It logs you as weather and returns to its watch.",
    loss: "The sentry's shock prods drop your crew in the dust. It tags you NON-COMBATANT and resumes its watch. You live — barely.",
    defeat: {
      flag: "sentryDefeated",
      rep: { compact: 4 },
      equipmentDrop: "scanner_bracelet",
      drop: { chance: 1, pool: ["scrap"] },
      message: (n) =>
        `The sentry folds mid-hum, lamp-eyes guttering out. Somewhere behind the sandbags, a Compact observer marks the kill and nods. [+4 Compact]${
          n ? ` You strip the frame: ${n}.` : ""
        }`,
    },
  },
  "irradiated-mutant": {
    id: "irradiated-mutant",
    name: "Irradiated Mutant",
    zone: "quietStretch",
    maxHp: 46,
    spawn: { x: 0, z: 0 },
    aggroRadius: 12,
    spread: 4, // erratic: wide damage roll, hard to read
    flavor: "mutant",
    breakMax: 100,
    breakResist: 0.8,
    attacks: [
      { name: "Loping Claw", damage: 9 },
      { name: "Wild Lunge", damage: 13 },
      { name: "Jittering Bite", damage: 7 },
      { name: "Quaking Lunge", damage: 10, aoe: true }, // body-slam shockwave — Jump the whole crew
    ],
    // erratic telegraphs: short windup, narrow/odd windows, fast cadence —
    // dodge/parry feels more dangerous than the raider's human swings.
    // dodge is the wide forgiving window; parry is the tight late window.
    timing: { telegraphTotal: 1050, parryStart: 520, parryEnd: 760, dodgeStart: 300, dodgeEnd: 760, jumpStart: 400, jumpEnd: 800, enemyPhaseDelay: 350, betweenTelegraphs: 220 },
    intro: "Something wet and wrong uncurls from the ravine shadow — too many joints, breathing hard. It doesn't move like a person. Stay mobile.",
    flee: "You break away through the scree. The thing screams after you, but the rocks swallow it.",
    loss: "The mutant drags you down into the ash. It isn't even eating — just counting. Your crew drags you out, barely.",
    defeat: {
      flag: "mutantDefeated",
      completeQuest: "main-mutants", // no faction rep — mutants aren't faction-aligned
      drop: { chance: 0.5, pool: ["mutantgland", "radaway"] },
      message: (n) =>
        `The mutant folds into itself, ticking down to stillness. No faction will note this — only the rads keep score.${
          n ? ` You pick the ash off it: ${n}.` : ""
        }`,
    },
  },
  // The Warden — the first boss. A large abandoned industrial security machine
  // still patrolling the outskirts of Dry Gulch long after its yard was
  // abandoned. Single-phase: no phases, no waves, no immunity, no new combat
  // system — just a heavy, deliberate, high-HP/high-Break machine built from
  // the existing enemy schema plus an optional `boss` metadata block. Defeat
  // is one-time (wardenDefeated) and, because it is `boss`-marked, is never
  // cleared by rest()/respawnEnemies() (see store.js). Rewards flow through
  // the existing defeat pipeline: rep + unique equipmentDrop + guaranteed scrap.
  "warden": {
    id: "warden",
    name: "The Warden",
    zone: "dryGulch",
    maxHp: 110,
    spawn: { x: 8, z: -26 },
    aggroRadius: 14,
    bodyRadius: 1.5, // substantially larger than a normal enemy (default 0.6)
    spread: 1, // low — attacks feel deliberate, not erratic
    flavor: "machine",
    breakMax: 140,
    breakResist: 0.45, // reinforced industrial hull — very Break-resistant
    attacks: [
      { name: "Hammer Strike", damage: 14 },                  // heavy single-target
      { name: "Twin Barrage", damage: 8, hits: 2 },            // two-hit combo — parry both for the payoff
      { name: "Suppressive Fire", damage: 7, aoe: true },      // party-wide shockwave (Jump)
      { name: "Overhead Crush", damage: 20 },                  // very heavy single-target — high risk/reward
      { name: "Emergency Pulse", damage: 5, aoe: true },       // low-damage disruptor shockwave
    ],
    // slow, generous, readable cadence — deliberate like a machine. All five
    // attacks share this one timing block (per-enemy timing is the existing
    // architecture; per-attack timing would require engine changes, out of scope).
    timing: { telegraphTotal: 1800, parryStart: 1350, parryEnd: 1600, dodgeStart: 1100, dodgeEnd: 1600, jumpStart: 1150, jumpEnd: 1650, enemyPhaseDelay: 800, betweenTelegraphs: 450 },
    intro: "A hulking industrial security machine grinds out of the yard's shadow, lamp-eye swiveling, hammer-arm cycling. Its patrol log predates the settlement. It does not recognize the living.",
    flee: "You break line-of-sight behind the yard's scrap. The Warden's patrol loop resets — it logs you as debris and resumes its rounds.",
    loss: "The Warden's hammer comes down one last time. Your crew drags you clear before it cycles again. You live — barely.",
    boss: {
      arena: "warden-yard",   // reserved for a future ArenaEnvironment variant pass
      figureScale: 1.5,       // reserved for a future presentation pass (not wired yet)
    },
    defeat: {
      flag: "wardenDefeated",
      rep: { freeCompany: 12 },
      equipmentDrop: "warden_plating", // unique boss reward — granted first-kill only
      drop: { chance: 1, pool: ["scrap"] },
      message: (n) =>
        `The Warden's frame locks mid-stride, lamp-eye guttering to embers. The old patrol frequency goes silent — Dry Gulch's outskirts are clear. [+12 Free Company]${
          n ? ` You strip the hull: ${n}.` : ""
        }`,
    },
  },
};

// High hunger/radiation shave damage — desperate, not dead.
export function desperationPenalty(survival) {
  return (survival.hunger > 70 ? 2 : 0) + (survival.radiation > 70 ? 2 : 0);
}

export function basicMemberDamage(member, survival) {
  const base = 5 + member.stats.grit * 0.8;
  return Math.max(2, Math.round(base - desperationPenalty(survival) + (Math.random() * 3 - 1)));
}

export function specialMemberDamage(member, survival) {
  return basicMemberDamage(member, survival) + 7 + Math.round(member.stats.grit * 0.8);
}

export function incomingMemberDamage(member, base, spread = 2) {
  const mitigation = member.stats.grit * 0.4;
  const roll = spread > 0 ? Math.random() * 2 * spread - spread : 0;
  return Math.max(1, Math.round((base + roll - mitigation) * enemyDamageMult()));
}

// Free Aim weak points: 1-2 glowing markers, positioned in normalized screen
// space within the targeting frame. Regenerated each enemy turn cycle (see
// startPartyTurn) so they don't stay fixed indefinitely.
export function genWeakPoints() {
  const n = 1 + Math.floor(Math.random() * 2);
  const pts = [];
  for (let i = 0; i < n; i++) {
    pts.push({ x: 0.2 + Math.random() * 0.6, y: 0.25 + Math.random() * 0.5 });
  }
  return pts;
}
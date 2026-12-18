// Live character summary for the Progression screen. Derives every value from
// the existing sources of truth (charEffects / attributeEffects / CHARACTERS /
// PERKS / SKILLS_BY_ID / store state) — it owns no stats of its own and only
// formats them for display. Reads useGame(), so it re-renders immediately when
// an Attribute or Skill is purchased.
import { useGame } from "@/game/store";
import { CHARACTERS } from "@/game/party";
import {
  ATTRIBUTES,
  ATTRIBUTE_LIST,
  attributeEffects,
  charEffects,
  SKILLS_BY_CHAR,
} from "@/game/progression";
import { PERKS } from "@/game/perks";
import { CUT_SM } from "../hudKit";

// Each character's Flow system + the charEffects fields that describe it.
const FLOW_INFO = {
  player: {
    name: "Stances",
    stats: (fx) => [
      ["Stance AP", fx.stanceApDiscount ? `-${fx.stanceApDiscount} AP` : "—"],
      ["Stance dmg", fx.stanceDmgBonus ? `+${Math.round(fx.stanceDmgBonus * 100)}%` : "—"],
      ["Free Aim", fx.freeAimDmgMult ? `+${Math.round(fx.freeAimDmgMult * 100)}%` : "—"],
    ],
  },
  rook: {
    name: "Overcharge",
    stats: (fx) => [
      ["Fill rate", `x${fx.overchargeRate.toFixed(2)}`],
      ["Trigger", `${100 - fx.overchargeThreshold}%`],
      ["Retain", fx.overchargeRetain ? `${fx.overchargeRetain}` : "0"],
    ],
  },
  coil: {
    name: "Marks",
    stats: (fx) => [
      ["Marks/hit", `+${fx.markBonus}`],
      ["Counter marks", fx.markOnCounter ? `+${fx.markOnCounter}` : "—"],
      ["Detonate AP", fx.detonateApPerMark ? `+${fx.detonateApPerMark}/mark` : "—"],
    ],
  },
  tessa: {
    name: "Foretell",
    stats: (fx) => [
      ["Delay", `${Math.max(1, 2 - fx.foretellReduce)}t`],
      ["Echoes", fx.foretellDouble >= 1 ? "x2" : "x1"],
      ["Ally heal", fx.foretellHeal ? `+${fx.foretellHeal}` : "—"],
      ["Power", `+${pct(fx.focusForetell)}`],
    ],
  },
};

const pct = (v) => `${Math.round(v * 100)}%`;

export default function CharacterSummary({ charId }) {
  const s = useGame();
  const def = CHARACTERS[charId];
  if (!def) return null;

  const attrs = s.progression.attributes[charId] || {};
  const t = attributeEffects(s.progression, charId);
  const fx = charEffects(s.perks, s.progression, charId);

  // "Level" is a derived display value: total invested Attribute + Skill levels
  // for this character. Not a stored stat — recomputed from existing data.
  const attrLevels = ATTRIBUTE_LIST.reduce((n, aid) => n + (attrs[aid] || 0), 0);
  const skillLevels = Object.values(s.progression.skills[charId] || {}).reduce((n, l) => n + (l || 0), 0);
  const level = attrLevels + skillLevels;

  const maxHp = def.maxHp + Math.round(t.maxHp);

  // Curated derived combat stats from the single charEffects bundle.
  const derived = [
    ["Max HP", maxHp],
    ["Crit", pct(fx.critChance)],
    ["Break", `+${pct(fx.breakBonus)}`],
    ["Might", `+${pct(fx.mightMult)}`],
    ["Def mit", `-${pct(fx.defenseMit)}`],
    ["Parry ct", `x${fx.parryCounterMult.toFixed(2)}`],
    ["Timing", `+${pct(fx.timingWidthMult + fx.agilityWindow)}`],
  ];

  const flow = FLOW_INFO[charId];

  // Equipped Perks (direct) + Signal Archive slots (Resonance)
  const equipped = s.perks.equipped[charId] || [];
  const archiveSlots = s.perks.archiveSlots[charId] || [];
  const resonance = s.perks.resonance[charId] || { capacity: 0 };
  const perks = [
    ...equipped.map((id) => ({ id, name: PERKS[id]?.name || id, kind: "eq" })),
    ...archiveSlots.map((id) => ({ id, name: PERKS[id]?.name || id, kind: "res" })),
  ];

  // Learned Skills (purchased nodes with level > 0)
  const learned = [];
  for (const br of SKILLS_BY_CHAR[charId]?.branches || []) {
    for (const sk of br.skills) {
      const lvl = (s.progression.skills[charId] || {})[sk.id] || 0;
      if (lvl > 0) learned.push({ name: sk.name, lvl, max: sk.maxLevel });
    }
  }

  return (
    <div className={`mt-3 border hud-divider hud-surface-30 p-2.5 ${CUT_SM}`}>
      {/* Identity + level + available points */}
      <div className="flex items-center justify-between">
        <div>
          <div className="text-sm font-semibold hud-text">{def.name}</div>
          <div className="font-mono text-[10px] hud-text-muted">{def.role}</div>
        </div>
        <div className="text-right">
          <div className="font-mono text-base font-bold text-amber-200">Lv {level}</div>
          <div className="font-mono text-[9px] text-neutral-400/70">attr {attrLevels} · skill {skillLevels}</div>
        </div>
      </div>

      {/* Available points */}
      <div className="mt-2 flex flex-wrap gap-1.5 font-mono text-[10px]">
        <span className="rounded-sm border border-amber-700/50 bg-amber-500/10 px-1.5 py-0.5 text-amber-100">{s.attributePoints} AP</span>
        <span className="rounded-sm border border-cyan-700/50 bg-cyan-500/10 px-1.5 py-0.5 text-cyan-100">{s.skillPoints} SP</span>
        <span className="rounded-sm border hud-badge px-1.5 py-0.5">{s.upgradePoints} UP</span>
      </div>

      {/* Attributes row */}
      <div className="mt-2 grid grid-cols-5 gap-1">
        {ATTRIBUTE_LIST.map((aid) => {
          const lvl = attrs[aid] || 0;
          return (
            <div key={aid} className="rounded-sm border border-amber-800/40 hud-surface-40 px-1 py-1 text-center">
              <div className="font-mono text-[8px] uppercase text-amber-300/60">{ATTRIBUTES[aid].name.slice(0, 3)}</div>
              <div className="font-mono text-[11px] font-semibold text-amber-100">{lvl}</div>
            </div>
          );
        })}
      </div>

      {/* Derived combat stats */}
      <div className="mt-2 grid grid-cols-3 gap-1">
        {derived.map(([label, val]) => (
          <div key={label} className="rounded-sm border hud-divider hud-surface-40 px-1.5 py-1">
            <div className="font-mono text-[8px] uppercase hud-text-muted">{label}</div>
            <div className="font-mono text-[11px] hud-text">{val}</div>
          </div>
        ))}
      </div>

      {/* Flow system */}
      {flow && (
        <div className="mt-2 rounded-sm border border-fuchsia-800/40 bg-fuchsia-500/5 px-2 py-1.5">
          <div className="font-mono text-[9px] uppercase tracking-wider text-fuchsia-300/80">Flow · {flow.name}</div>
          <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 font-mono text-[10px] text-fuchsia-100/90">
            {flow.stats(fx).map(([label, val]) => (
              <span key={label}>{label} <span className="text-fuchsia-300/70">{val}</span></span>
            ))}
          </div>
        </div>
      )}

      {/* Perks + Resonance */}
      <div className="mt-2">
        <div className="font-mono text-[9px] uppercase tracking-wider text-violet-300/80">
          Perks · {perks.length} · Resonance {archiveSlots.length}/{resonance.capacity}
        </div>
        <div className="mt-1 flex flex-wrap gap-1">
          {perks.length === 0 && <span className="font-mono text-[10px] text-neutral-500">None equipped</span>}
          {perks.map((p) => (
            <span key={p.id + p.kind} className={`rounded-sm px-1.5 py-0.5 font-mono text-[9px] ${p.kind === "res" ? "border border-violet-700/50 bg-violet-500/10 text-violet-100" : "hud-badge"}`}>
              {p.name}
            </span>
          ))}
        </div>
      </div>

      {/* Learned Skills */}
      <div className="mt-2">
        <div className="font-mono text-[9px] uppercase tracking-wider text-cyan-300/80">Skills · {learned.length} learned</div>
        <div className="mt-1 flex flex-wrap gap-1">
          {learned.length === 0 && <span className="font-mono text-[10px] text-neutral-500">None learned</span>}
          {learned.map((sk) => (
            <span key={sk.name} className="rounded-sm border border-cyan-800/50 bg-cyan-500/10 px-1.5 py-0.5 font-mono text-[9px] text-cyan-100">
              {sk.name} <span className="text-cyan-300/60">{sk.lvl}/{sk.max}</span>
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
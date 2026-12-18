// Attributes tab — per-character permanent growth (Vigor/Might/Agility/Defense/
// Focus) with diminishing-returns derived effects. Shows available points, current
// values, derived effects, spend (+) controls, and a per-character Reset that
// refunds all spent attribute points for this character.
import { Plus } from "lucide-react";
import { useGame, actions } from "@/game/store";
import { ATTRIBUTES, ATTRIBUTE_LIST, attributeCost, attributeEffects } from "@/game/progression";
import RespecButton from "./RespecButton";

const derivedLabel = (aid, fx) => {
  switch (aid) {
    case "vigor": return `+${Math.round(fx.maxHp)} HP`;
    case "might": return `+${Math.round(fx.mightMult * 100)}% dmg`;
    case "agility": return `+${Math.round(fx.agilityWindow * 100)}% ev`;
    case "defense": return `-${Math.round(fx.defenseMit * 100)}% dmg`;
    case "focus": return `+${Math.round(fx.focusCrit * 100)}% crit`;
    default: return "";
  }
};

export default function AttributesTab({ charId }) {
  const s = useGame();
  const attrs = s.progression.attributes[charId] || {};
  const fx = attributeEffects(s.progression, charId);
  const spent = ATTRIBUTE_LIST.reduce((sum, aid) => {
    const lvl = attrs[aid] || 0;
    return sum + (lvl * (lvl + 1)) / 2;
  }, 0);

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between font-mono text-[11px]">
        <span className="text-amber-200">{s.attributePoints} attribute points</span>
        <RespecButton spent={spent} onConfirm={() => actions.resetAttributes(charId)} tone="amber" />
      </div>
      {ATTRIBUTE_LIST.map((aid) => {
        const a = ATTRIBUTES[aid];
        const lvl = attrs[aid] || 0;
        const maxed = lvl >= a.maxLevel;
        const cost = attributeCost(lvl);
        const can = !maxed && s.attributePoints >= cost;
        return (
          <div key={aid} className="rounded-sm border border-amber-800/40 hud-surface-30 p-2.5">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-amber-100">{a.name}</span>
              <span className="font-mono text-[11px] text-amber-300/70">{lvl}/{a.maxLevel}</span>
            </div>
            <div className="text-[11px] text-neutral-400/70">{a.description}</div>
            <div className="mt-0.5 font-mono text-[10px] hud-text-secondary">{derivedLabel(aid, fx)}</div>
            <button
              type="button"
              disabled={!can}
              onClick={() => actions.levelAttribute(charId, aid)}
              className="mt-2 flex w-full items-center justify-center gap-1 rounded-sm border border-amber-700/50 bg-amber-500/10 px-3 py-2.5 text-sm text-amber-100 hover:bg-amber-500/20 disabled:opacity-40"
            >
              {maxed ? "Maxed" : <span className="flex items-center gap-1"><Plus className="h-4 w-4" /> {cost} pts</span>}
            </button>
          </div>
        );
      })}
    </div>
  );
}
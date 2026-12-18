// Reusable exploration target-selection list for stack-based consumables whose
// target mode requires choosing a recipient ("partyMember"). Rendered inline
// inside the Pack tab when the player taps Use on such an item. The item
// definition (items.js → consumable.target / consumable.effect) drives all
// behavior via the pure consumables helpers — no per-item hardcoding here.
//
// Outside combat only the player has persistent HP; companions are treated as
// full (no persistent HP), so HP-effect items disable them automatically via
// computeConsumableUse. Exploration use is free (no AP cost).
import { useGame, actions } from "@/game/store";
import { CHARACTERS } from "@/game/party";
import { attributeEffects } from "@/game/progression";
import { ITEMS, getConsumableTarget, getConsumableIcon, computeConsumableUse } from "@/game/items";
import ConsumableIcon from "@/components/game/hud/ConsumableIcon";

function charMaxHp(id, progression, equipment) {
  const base = id === "player" ? 100 : CHARACTERS[id]?.maxHp || 0;
  return base + attributeEffects(progression, id, equipment).maxHp;
}

export default function ConsumableExploreTargets({ itemId, onDone }) {
  const { hp, party, progression, equipment } = useGame();
  const def = ITEMS[itemId];
  if (!def) return null;
  const mode = getConsumableTarget(def);
  const icon = getConsumableIcon(def);
  const roster = (party?.active || ["player"]).filter(
    (id) => id === "player" || party?.recruited?.includes(id)
  );
  const rows = roster.map((id) => {
    const maxHp = charMaxHp(id, progression, equipment);
    const current = id === "player" ? hp : maxHp;
    const use = computeConsumableUse(def, { maxHp, current });
    return { id, name: CHARACTERS[id]?.name || id, maxHp, current, disabled: !use.canUse, full: !!use.full };
  });

  const apply = (targetId) => {
    actions.useItem(itemId, targetId);
    onDone();
  };

  if (mode !== "partyMember") return null;
  return (
    <div className="mt-2 space-y-1 border-t border-teal-900/50 pt-2">
      <div className="flex items-center gap-1.5 font-mono text-[9px] uppercase tracking-wider text-teal-300/60">
        {icon && <ConsumableIcon name={icon} className="h-3 w-3 text-lime-300/80" />}
        {def.name} · select target
      </div>
      {rows.map((r) => {
        const pct = Math.max(0, Math.min(100, (r.current / r.maxHp) * 100));
        return (
          <button
            key={r.id}
            type="button"
            disabled={r.disabled}
            onClick={() => apply(r.id)}
            className={`flex w-full items-center justify-between gap-2 rounded-sm border px-2 py-1.5 text-left transition-colors ${
              r.disabled
                ? "cursor-not-allowed border-teal-900/40 bg-black/20 opacity-50"
                : "border-lime-500/40 bg-lime-500/10 hover:bg-lime-500/20"
            }`}
          >
            <span className="flex flex-1 flex-col gap-1">
              <span className="flex items-center justify-between font-mono text-[10px] text-teal-100">
                <span>{r.name}</span>
                <span className={r.full ? "text-teal-300/40" : "text-teal-300/70"}>{Math.round(r.current)}/{r.maxHp}</span>
              </span>
              <span className="h-1.5 w-full overflow-hidden rounded-sm bg-black/50">
                <span className="block h-full rounded-sm bg-teal-400" style={{ width: `${pct}%` }} />
              </span>
            </span>
            <span className={`shrink-0 rounded-sm border px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-wider ${r.full ? "border-transparent text-teal-300/40" : "border-lime-400/60 text-lime-200"}`}>
              {r.full ? "FULL" : "USE"}
            </span>
          </button>
        );
      })}
      <button type="button" onClick={onDone} className="font-mono text-[9px] uppercase tracking-wider text-teal-300/50 hover:text-teal-100">
        Cancel
      </button>
    </div>
  );
}
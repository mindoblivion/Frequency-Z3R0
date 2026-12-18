// Reusable combat target-selection step for stack-based consumables. Slotted
// into the ActionPanel ITEMS submenu when a consumable's target mode requires
// choosing a recipient. The item definition (items.js → consumable.target)
// drives the layout — no per-item hardcoding here, so future HP/status/buff/
// utility consumables opt in via data alone.
//
// Target modes (consumables.js):
//   "partyMember" → list of living party members; click to use on that member.
//   ("self" / "party" / "none" resolve without this picker — handled in ActionPanel)
//
// Uses the existing actions.useItem(id, targetId) + actions.spendAp to apply the
// effect and consume the acting character's turn. No effect logic lives here.
import { useRef } from "react";
import { motion } from "framer-motion";
import { ChevronLeft } from "lucide-react";
import { actions } from "@/game/store";
import { ITEMS, getConsumableTarget, getConsumableIcon, computeConsumableUse, resolveConsumableEffect } from "@/game/items";
import ConsumableIcon from "@/components/game/hud/ConsumableIcon";
import { CUT_SM } from "../hudKit";

const MENU_T = { duration: 0.15, ease: "easeOut" };
const ROW = "pointer-events-auto flex items-center justify-between gap-2 border font-mono uppercase tracking-wide whitespace-nowrap transition-all active:scale-95 disabled:opacity-30 disabled:active:scale-100 disabled:pointer-events-none touch-manipulation select-none";

export default function ConsumableCombatTargets({ itemId, members, acting, onBack, onConfirm }) {
  // One-shot lock: framer-motion keeps this panel mounted during its exit
  // animation after onConfirm(), so an unguarded rapid double-tap would fire
  // useItem twice from a single press. This ref ensures exactly one use.
  const used = useRef(false);
  const def = ITEMS[itemId];
  if (!def) return null;
  const mode = getConsumableTarget(def);
  const icon = getConsumableIcon(def);
  const eff = resolveConsumableEffect(def);
  // Revive items target downed (0 HP) members; all other consumables target
  // living members. Eligibility per row still comes from computeConsumableUse
  // — this only scopes which members are listable.
  const isRevive = eff?.effect === "revive";
  const targets = (members || []).filter((m) => (isRevive ? m.hp <= 0 : m.hp > 0));

  const apply = (targetId) => {
    if (used.current) return;
    used.current = true;
    // Turn cost is charged only on a successful use (same mechanism as the
    // Healing Flask — drain all AP). The picker disables invalid targets, so
    // failure is defensive; on failure no AP is spent.
    if (actions.useItem(itemId, targetId)) {
      actions.spendAp(acting.id, acting.ap);
    }
    onConfirm();
  };

  return (
    <motion.div
      key="consumableTargets"
      initial={{ opacity: 0, x: 8 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 8 }}
      transition={MENU_T}
      className={`flex max-w-[96vw] flex-col gap-1 ${CUT_SM} border border-teal-800/40 bg-[#0a1412]/85 p-1.5 backdrop-blur-md`}
    >
      <button
        type="button"
        onClick={onBack}
        className="pointer-events-auto flex items-center gap-1 border-b border-teal-800/30 pb-1 font-mono text-[9px] uppercase tracking-wider text-teal-300/70 transition-colors active:scale-95 touch-manipulation select-none hover:text-teal-100"
      >
        <ChevronLeft className="h-3 w-3" /> Back
      </button>
      <div className="flex items-center gap-1.5 px-1 font-mono text-[9px] uppercase tracking-wider text-teal-300/60">
        {icon && <ConsumableIcon name={icon} className="h-3 w-3 text-lime-300/80" />}
        {def.name} · select target
      </div>
      {eff?.effect === "hp" && (
        <div className="px-1 font-mono text-[9px] uppercase tracking-wider text-teal-300/50">
          Restores {Math.round(eff.healPct * 100)}% max HP · consumes turn
        </div>
      )}
      {mode === "partyMember" && targets.map((m) => {
        const use = computeConsumableUse(def, { maxHp: m.maxHp, current: m.hp });
        const disabled = !use.canUse;
        const full = !!use.full;
        const pct = Math.max(0, Math.min(100, (m.hp / m.maxHp) * 100));
        return (
          <button
            key={m.id}
            type="button"
            disabled={disabled}
            onClick={() => apply(m.id)}
            className={`${ROW} ${CUT_SM} px-3 py-2 text-left text-[10px] font-bold border-teal-600/50 bg-teal-900/30 text-teal-50 active:bg-teal-700/50`}
          >
            <span className="flex flex-1 flex-col gap-1">
              <span className="flex items-center justify-between">
                <span>{m.id === "player" ? "Drifter" : m.name.split(" ")[0]}</span>
                <span className={full ? "text-teal-300/40" : "text-teal-300/70"}>{Math.round(m.hp)}/{m.maxHp}</span>
              </span>
              <span className="h-1.5 w-full overflow-hidden rounded-sm bg-black/50">
                <span className="block h-full rounded-sm bg-teal-400" style={{ width: `${pct}%` }} />
              </span>
            </span>
            <span className={`shrink-0 rounded-sm border px-1.5 py-0.5 text-[9px] uppercase tracking-wider ${full ? "border-transparent text-teal-300/40" : "border-teal-400/60 text-teal-100"}`}>
              {full ? "FULL" : "USE"}
            </span>
          </button>
        );
      })}
      {targets.length === 0 && (
        <div className="px-3 py-2 text-center font-mono text-[9px] uppercase tracking-wide text-teal-300/40">
          No valid targets
        </div>
      )}
    </motion.div>
  );
}
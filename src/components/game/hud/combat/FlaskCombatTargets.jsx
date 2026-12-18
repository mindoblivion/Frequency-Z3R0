// Combat target-selection step for the Healing Flask. Slotted into the
// ActionPanel command menu when the player picks the flask from ITEMS.
// Shows each living party member with current/max HP; full-HP members are
// disabled. Confirming a target calls the existing actions.useFlask(charId)
// (which decrements one charge and applies the 35% max-HP heal) and drains
// the acting character's remaining AP via actions.spendAp — the existing
// action-cost mechanism — so their turn is consumed. No healing logic here.
import { useRef } from "react";
import { motion } from "framer-motion";
import { ChevronLeft } from "lucide-react";
import { useGameSelector, actions } from "@/game/store";
import { formatHealPct } from "@/game/flask";
import { CUT_SM } from "../hudKit";

const MENU_T = { duration: 0.15, ease: "easeOut" };
const ROW = "pointer-events-auto flex items-center justify-between gap-2 border font-mono uppercase tracking-wide whitespace-nowrap transition-all active:scale-95 disabled:opacity-30 disabled:active:scale-100 disabled:pointer-events-none touch-manipulation select-none";

export default function FlaskCombatTargets({ members, flaskCharges, acting, onBack, onConfirm }) {
  // One-shot lock: framer-motion keeps this panel mounted during its exit
  // animation after onConfirm(), so an unguarded rapid double-tap would fire
  // useFlask twice from a single press. This ref ensures exactly one use.
  const used = useRef(false);
  const { maxCharges, healPct } = useGameSelector((s) => ({
    maxCharges: s.flask?.maxCharges ?? 0,
    healPct: s.flask?.healPct ?? 0,
  }));
  const targets = (members || []).filter((m) => m.hp > 0);
  return (
    <motion.div
      key="flaskTargets"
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
      <div className="px-1 font-mono text-[9px] uppercase tracking-wider text-teal-300/60">
        Healing Flask · {flaskCharges}/{maxCharges} charges · select target
      </div>
      <div className="px-1 font-mono text-[9px] uppercase tracking-wider text-teal-300/50">
        Restores {formatHealPct(healPct)}% Max HP · consumes turn
      </div>
      {targets.map((m) => {
        const full = m.hp >= m.maxHp;
        const disabled = full || flaskCharges <= 0;
        const pct = Math.max(0, Math.min(100, (m.hp / m.maxHp) * 100));
        return (
          <button
            key={m.id}
            type="button"
            disabled={disabled}
            onClick={() => {
              if (used.current) return;
              used.current = true;
              actions.useFlask(m.id);
              actions.spendAp(acting.id, acting.ap);
              onConfirm();
            }}
            className={`${ROW} ${CUT_SM} px-3 py-2 text-left text-[10px] font-bold border-teal-600/50 bg-teal-900/30 text-teal-50 active:bg-teal-700/50`}
          >
            <span className="flex flex-1 flex-col gap-1">
              <span className="flex items-center justify-between">
                <span>{m.id === "player" ? "Drifter" : m.name.split(" ")[0]}</span>
                <span className={full ? "text-teal-300/40" : "text-teal-300/70"}>
                  {Math.round(m.hp)}/{m.maxHp}
                </span>
              </span>
              <span className="h-1.5 w-full overflow-hidden rounded-sm bg-black/50">
                <span
                  className={`block h-full rounded-sm transition-[width] duration-200 ${full ? "bg-teal-400" : "bg-rose-500"}`}
                  style={{ width: `${pct}%` }}
                />
              </span>
            </span>
            <span
              className={`shrink-0 rounded-sm border px-1.5 py-0.5 text-[9px] uppercase tracking-wider ${
                full ? "border-transparent text-teal-300/40" : "border-teal-400/60 text-teal-100"
              }`}
            >
              {full ? "FULL" : "HEAL"}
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
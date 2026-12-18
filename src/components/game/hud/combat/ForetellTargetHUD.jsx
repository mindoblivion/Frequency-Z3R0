// Foretell target picker — shown while combat.foretellTargeting is active.
// Tessa (1 AP) places a delayed tag on any target: enemy (damage + Break on
// trigger) or ally (+1 AP on trigger). Buttons work for both touch and desktop.
import { useGame, actions } from "@/game/store";
import { CUT_SM } from "../hudKit";

export default function ForetellTargetHUD() {
  const { combat } = useGame();
  if (!combat || !combat.foretellTargeting) return null;
  const allies = combat.members.filter((m) => m.hp > 0);
  return (
    <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-black/60 pointer-events-auto">
      <div className="font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-indigo-300">FORETELL — CHOOSE TARGET</div>
      <div className="mt-0.5 font-mono text-[9px] uppercase tracking-wide text-indigo-200/60">triggers in 2 turns</div>
      <div className="mt-3 flex max-w-[90vw] flex-wrap justify-center gap-2">
        <button
          type="button"
          onClick={() => actions.placeForetell("enemy")}
          className={`${CUT_SM} border border-red-400/70 bg-red-900/40 px-3 py-2 font-mono text-[11px] uppercase tracking-wide text-red-100 hover:bg-red-900/60`}
        >
          {combat.enemy.name} · dmg + break
        </button>
        {allies.map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => actions.placeForetell(m.id)}
            className={`${CUT_SM} border border-teal-400/70 bg-teal-900/40 px-3 py-2 font-mono text-[11px] uppercase tracking-wide text-teal-100 hover:bg-teal-900/60`}
          >
            {m.name} · +1 AP
          </button>
        ))}
      </div>
      <button
        type="button"
        onClick={() => actions.cancelForetellTargeting()}
        className={`mt-4 ${CUT_SM} border border-neutral-500/60 bg-black/60 px-4 py-1.5 font-mono text-[10px] uppercase tracking-wide text-neutral-300 hover:bg-black/80`}
      >
        Cancel
      </button>
    </div>
  );
}
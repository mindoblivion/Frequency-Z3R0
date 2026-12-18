// Compact party HP bars — positioned in the upper area below the enemy card.
// Highlights the acting member on party turns and the targeted member on
// enemy telegraphs. AP pips show each member's remaining action points.
// Per-character Flow indicators: Drifter stance badge, Rook Overcharge bar,
// and Foretell countdowns on tagged allies.
import { useGame } from "@/game/store";
import { AP_MAX } from "@/game/combat";
import { CUT_SM } from "../hudKit";

const STANCE_LABEL = { aggressive: "AGG", defensive: "DEF", focused: "FOC" };
const STANCE_COLOR = { aggressive: "text-amber-300", defensive: "text-teal-300", focused: "text-cyan-300" };
const shortName = (m) => (m.id === "player" ? "You" : m.name.split(" ")[0]);

export default function PartyBars() {
  const { combat } = useGame();
  if (!combat) return null;
  return (
    <div className="absolute top-[5.25rem] left-1/2 flex -translate-x-1/2 gap-1.5 sm:top-24">
      {combat.members.map((m) => {
        const acting = combat.phase === "party" && combat.actingId === m.id;
        const aoe = combat.phase === "enemy" && combat.intent?.aoe;
        const targeted = aoe || (combat.phase === "enemy" && combat.targetId === m.id);
        const downed = m.hp <= 0;
        const foretell = (combat.foretells || []).filter((f) => f.targetId === m.id);
        const border = downed
          ? "border-black/60 opacity-40"
          : targeted
            ? "border-red-400/80"
            : acting
              ? "border-teal-300/80"
              : "border-teal-800/40";
        const oc = m.overcharge ?? 0;
        const ocReady = oc >= 80;
        return (
          <div key={m.id} className={`relative w-[4.5rem] border bg-[#0a1412]/90 p-1.5 backdrop-blur-sm ${CUT_SM} ${border}`}>
            {acting && (
              <div className="absolute -top-px left-1/2 -translate-x-1/2 font-mono text-[7px] font-bold tracking-[0.2em] text-teal-200">▸</div>
            )}
            {targeted && !downed && (
              <div className="absolute -top-px left-1/2 -translate-x-1/2 font-mono text-[7px] font-bold tracking-[0.2em] text-red-300">◎</div>
            )}
            <div className="flex items-center justify-between gap-0.5">
              <div className="truncate font-mono text-[9px] font-semibold text-teal-100">{shortName(m)}</div>
              {m.id === "player" && m.stance && (
                <span className={`font-mono text-[7px] font-bold ${STANCE_COLOR[m.stance]}`}>{STANCE_LABEL[m.stance]}</span>
              )}
            </div>
            <div className="mt-1 h-2 overflow-hidden rounded-sm border border-teal-900/40 bg-black/40">
              <div className={`h-full transition-[width] duration-200 ${downed ? "bg-neutral-600" : "bg-gradient-to-r from-red-600 to-red-400"}`} style={{ width: `${(m.hp / m.maxHp) * 100}%` }} />
            </div>
            <div className="mt-1 flex gap-0.5">
              {Array.from({ length: AP_MAX }, (_, i) => (
                <span key={i} className={`h-1.5 w-1.5 rounded-full ${m.ap > i ? "bg-cyan-300" : "bg-white/10"}`} />
              ))}
            </div>
            {m.id === "rook" && (
              <div className="mt-1 h-1 overflow-hidden rounded-sm border border-cyan-900/40 bg-black/40">
                <div className={`h-full transition-[width] duration-200 ${ocReady ? "animate-pulse bg-cyan-200" : "bg-cyan-400/70"}`} style={{ width: `${oc}%` }} />
              </div>
            )}
            {foretell.length > 0 && (
              <div className="mt-1 text-center font-mono text-[7px] uppercase tracking-wide text-violet-300/90">
                ◆{foretell.map((f) => f.delay).join("·")}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
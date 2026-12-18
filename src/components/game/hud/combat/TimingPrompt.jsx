// Timing UI — appears in the lower-center area above the action dock.
// Attack windup meter (press inside the lime band for bonus damage) and
// enemy telegraph (parry band is wide, dodge band is tight). Machine enemies
// render an exact countdown. Driven by requestAnimationFrame off the engine's
// timing runtime. All buttons use pointer-events-auto for reliable taps.
import { useEffect, useState } from "react";
import { useGameSelector } from "@/game/store";
import { timing, pressDefense } from "@/game/partyCombat";
import { useSettings } from "@/game/settings";
import { IS_TOUCH } from "@/game/input";
import { CUT_SM } from "../hudKit";

const DEF_BTN = "pointer-events-auto border font-mono font-bold uppercase tracking-wide transition-all active:scale-95 touch-manipulation select-none";

export default function TimingPrompt() {
  const combat = useGameSelector((s) => s.combat);
  const settings = useSettings();
  const cb = settings.accessibility.colorblind;
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    let raf;
    const loop = () => {
      setNow(Date.now());
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  if (!combat) return null;
  const a = timing.attack;
  const d = timing.defense;

  if (a) {
    const p = Math.min(1, (now - a.startAt) / a.total);
    const bandL = ((a.windowStart - a.startAt) / a.total) * 100;
    const bandW = (a.windowMs / a.total) * 100;
    return (
      <div className="absolute bottom-56 left-1/2 w-64 -translate-x-1/2 text-center sm:bottom-40">
        <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-teal-200">{a.ability.label}</div>
        <div className="relative mt-1 h-3 overflow-hidden rounded-sm border border-teal-700/60 bg-black/70">
          <div className="absolute inset-y-0 bg-lime-400/30" style={{ left: `${bandL}%`, width: `${bandW}%` }} />
          <div className="absolute inset-y-0 w-0.5 bg-teal-100" style={{ left: `${p * 100}%` }} />
        </div>
        <div className="mt-1 text-[10px] text-neutral-300/70">
          {a.ability.hits > 1 && (
            <span className="mr-1 font-mono text-cyan-300/80">
              {a.hitIndex + 1}/{a.ability.hits}{" "}
            </span>
          )}
          {IS_TOUCH ? "tap the button again inside the band — bonus damage" : "press [F] again inside the band — bonus damage"}
        </div>
      </div>
    );
  }

  if (d) {
    const machine = d.flavor === "machine";
    const total = d.endAt - d.startAt;
    const pct = (abs) => ((abs - d.startAt) / total) * 100;
    const p = Math.min(1, (now - d.startAt) / total);
    const fireIn = Math.max(0, (d.endAt - now) / 1000).toFixed(1);

    if (d.aoe) {
      return (
        <div className="absolute bottom-56 left-1/2 w-72 max-w-[calc(100vw-1.5rem)] -translate-x-1/2 text-center sm:bottom-40">
          <div className="font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-amber-300 animate-pulse">{d.name} — SHOCKWAVE</div>
          <div className="font-mono text-[10px] text-amber-200/80">
            incoming on <span className="font-semibold text-amber-300">the whole party</span> (~{d.damage} each)
            {machine && <span className="ml-1 text-red-300/90">FIRE IN {fireIn}s</span>}
          </div>
          <div className="relative mt-1.5 h-3 overflow-hidden rounded-sm border border-amber-700/70 bg-black/70">
            <div
              className="absolute inset-y-0 bg-amber-400/40"
              style={{ left: `${pct(d.jumpStart)}%`, width: `${pct(d.jumpEnd) - pct(d.jumpStart)}%` }}
            />
            <div className="absolute inset-y-0 w-0.5 bg-amber-200" style={{ left: `${p * 100}%` }} />
          </div>
          <div className="mt-2 flex justify-center">
            <button
              type="button"
              onClick={() => pressDefense("jump")}
              className={`${DEF_BTN} ${CUT_SM} border-amber-400/70 bg-amber-900/40 px-5 py-2 text-[11px] text-amber-100 active:bg-amber-700/60 animate-pulse`}
            >
              Jump{!IS_TOUCH && " [Space/R]"}
            </button>
          </div>
          <div className="mt-1 font-mono text-[9px] uppercase tracking-wide text-amber-200/60">jump the blast — clean avoid + mid-air counter</div>
        </div>
      );
    }

    const target = combat.members.find((m) => m.id === d.targetId);
    const combo = d.hits > 1;
    return (
      <div className="absolute bottom-56 left-1/2 w-72 max-w-[calc(100vw-1.5rem)] -translate-x-1/2 text-center sm:bottom-40">
        <div className={`font-mono text-[11px] font-semibold ${machine ? "text-red-400" : "text-red-300"}`}>
          {d.name}{combo && <span className="ml-1 text-amber-300/90">×{d.hits}</span>}
        </div>
        <div className="font-mono text-[10px] text-neutral-300/70">
          {combo && <span className="mr-1 font-mono text-amber-300/80">{d.hitIndex + 1}/{d.hits} </span>}
          incoming on <span className="font-semibold text-amber-300">{target?.name}</span> (~{d.damage})
          {machine && <span className="ml-1 text-red-300/90">FIRE IN {fireIn}s</span>}
        </div>
        <div className="relative mt-1.5 h-3 overflow-hidden rounded-sm border border-red-800/70 bg-black/70">
          <div
            className={`absolute inset-y-0 ${cb ? "bg-blue-500/50" : "bg-cyan-400/40"}`}
            style={{ left: `${pct(d.dodgeStart)}%`, width: `${pct(d.dodgeEnd) - pct(d.dodgeStart)}%` }}
          />
          <div
            className={`absolute inset-y-0 ${cb ? "bg-orange-500/45" : "bg-lime-400/30"}`}
            style={{ left: `${pct(d.parryStart)}%`, width: `${pct(d.parryEnd) - pct(d.parryStart)}%` }}
          />
          <div className="absolute inset-y-0 w-0.5 bg-red-200" style={{ left: `${p * 100}%` }} />
        </div>
        <div className="mt-1 flex justify-center gap-3 font-mono text-[9px] uppercase tracking-wide">
          <span className={cb ? "text-blue-300" : "text-cyan-300"}>■ Dodge (wide)</span>
          <span className={cb ? "text-orange-300" : "text-lime-300"}>■ Parry (tight)</span>
        </div>
        <div className="mt-2 flex justify-center gap-2">
          <button
            type="button"
            onClick={() => pressDefense("dodge")}
            className={`${DEF_BTN} ${CUT_SM} border-cyan-500/60 bg-cyan-900/40 px-4 py-2 text-[11px] text-cyan-100 active:bg-cyan-700/60`}
          >
            Dodge{!IS_TOUCH && " [Space]"}
          </button>
          <button
            type="button"
            onClick={() => pressDefense("parry")}
            className={`${DEF_BTN} ${CUT_SM} border-lime-500/60 bg-lime-900/30 px-4 py-2 text-[11px] text-lime-100 active:bg-lime-700/50`}
          >
            Parry{!IS_TOUCH && " [E]"}
          </button>
        </div>
        <div className="mt-1 font-mono text-[9px] uppercase tracking-wide text-neutral-300/50">
          {combo ? "parry every hit — counter + AP (miss one, no payoff)" : "dodge: no damage (wide) · parry: −60% + counter/AP (tight)"}
        </div>
      </div>
    );
  }

  return null;
}
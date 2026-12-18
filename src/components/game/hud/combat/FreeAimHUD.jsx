// Free Aim weak-point targeting overlay. Shown while timing.freeAim is active.
// A screen-space targeting frame renders 1-2 glowing weak-point markers (re-
// positioned each enemy turn cycle) and a reticle the player aims with the
// mouse (desktop) or a drag (touch). Firing — click / Fire button / tap —
// resolves a hit test in normalized frame space. Driven by requestAnimationFrame
// off the engine's timing runtime, like TimingPrompt.
import { useEffect, useRef, useState } from "react";
import { timing, fireFreeAim, FREE_AIM_MS } from "@/game/partyCombat";
import { IS_TOUCH } from "@/game/input";
import { CUT_SM } from "../hudKit";

export default function FreeAimHUD() {
  const [, setNow] = useState(Date.now());
  const boxRef = useRef(null);

  useEffect(() => {
    let raf;
    const loop = () => {
      setNow(Date.now());
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  const aim = (clientX, clientY) => {
    const el = boxRef.current;
    const fa = timing.freeAim;
    if (!el || !fa) return;
    const r = el.getBoundingClientRect();
    fa.reticle.x = Math.max(0, Math.min(1, (clientX - r.left) / r.width));
    fa.reticle.y = Math.max(0, Math.min(1, (clientY - r.top) / r.height));
  };

  const fa = timing.freeAim;
  if (!fa) return null;

  const timeLeft = Math.max(0, fa.endAt - Date.now());
  const pct = Math.min(1, timeLeft / FREE_AIM_MS);

  return (
    <div
      className="absolute inset-0 z-30 flex flex-col items-center justify-center pointer-events-auto"
      onMouseMove={(e) => { if (!IS_TOUCH) aim(e.clientX, e.clientY); }}
    >
      <div className="font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-amber-300 animate-pulse">FREE AIM — WEAK POINT</div>
      <div className="mt-0.5 font-mono text-[10px] text-amber-200/70">
        {IS_TOUCH ? "drag to aim · tap Fire" : "move mouse to aim · click to fire"}
      </div>
      <div
        ref={boxRef}
        onClick={() => { if (!IS_TOUCH) fireFreeAim(); }}
        onTouchMove={(e) => { const t = e.touches[0]; if (t) aim(t.clientX, t.clientY); }}
        className={`relative mt-2 h-[300px] max-h-[58vh] w-[300px] max-w-[calc(100vw-1.5rem)] cursor-crosshair touch-none border-2 border-amber-500/60 bg-black/40 overflow-hidden ${CUT_SM}`}
      >
        <div className="absolute inset-x-0 top-0 h-1 bg-amber-900/40">
          <div className="h-full bg-amber-400" style={{ width: `${pct * 100}%` }} />
        </div>
        {fa.weakPoints.map((wp, i) => (
          <div
            key={i}
            className="absolute -translate-x-1/2 -translate-y-1/2 animate-pulse rounded-full border-2 border-amber-300 bg-amber-400/30"
            style={{ left: `${wp.x * 100}%`, top: `${wp.y * 100}%`, width: 26, height: 26, boxShadow: "0 0 12px rgba(251,191,36,0.85)" }}
          />
        ))}
        <div
          className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2"
          style={{ left: `${fa.reticle.x * 100}%`, top: `${fa.reticle.y * 100}%` }}
        >
          <div className="relative h-6 w-6">
            <div className="absolute left-1/2 top-0 h-2 w-0.5 -translate-x-1/2 bg-teal-200" />
            <div className="absolute bottom-0 left-1/2 h-2 w-0.5 -translate-x-1/2 bg-teal-200" />
            <div className="absolute left-0 top-1/2 h-0.5 w-2 -translate-y-1/2 bg-teal-200" />
            <div className="absolute right-0 top-1/2 h-0.5 w-2 -translate-y-1/2 bg-teal-200" />
            <div className="absolute left-1/2 top-1/2 h-1 w-1 -translate-x-1/2 -translate-y-1/2 rounded-full bg-teal-100" />
          </div>
        </div>
      </div>
      <button
        type="button"
        onClick={() => fireFreeAim()}
        className={`mt-3 ${CUT_SM} border border-amber-400/70 bg-amber-900/50 px-6 py-2 font-mono text-[12px] font-bold uppercase tracking-wide text-amber-100 active:bg-amber-800/60`}
      >
        Fire{!IS_TOUCH && " [Click]"}
      </button>
    </div>
  );
}
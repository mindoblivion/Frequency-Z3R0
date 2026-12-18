// Battle-entry flash: during the encounter transition (before the combat
// system initializes), a cinematic overlay sells the cut into the battle scene
// — letterbox bars slide in, a vignette tightens, and an eased banner reads.
// The overlay fades out just before the transition completes so the combat HUD
// lands on a clean frame. Pure presentation; no state or combat logic.
import { useEffect, useState } from "react";
import { useGame } from "@/game/store";
import { CUT_SM } from "./hudKit";

const TRANSITION_MS = 1350;
const LOCK_MS = 450;
const FADE_OUT_START = 0.85; // begin fading at 85% of the transition

const smoothstep = (t) => t * t * (3 - 2 * t);

export default function EncounterFlash() {
  const { encounter } = useGame();
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (!encounter) {
      setProgress(0);
      return;
    }
    let raf;
    const tick = () => {
      setProgress(Math.min(1, (Date.now() - encounter.startedAt) / TRANSITION_MS));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [encounter]);

  if (!encounter) return null;

  const easeIn = smoothstep(Math.min(1, (progress * TRANSITION_MS) / LOCK_MS));
  // fade out in the final stretch so combat lands on a clean frame
  const fadeOut =
    progress > FADE_OUT_START
      ? Math.max(0, 1 - (progress - FADE_OUT_START) / (1 - FADE_OUT_START))
      : 1;
  const ambush = encounter.ambush;
  const barColor = ambush ? "border-amber-500/60" : "border-red-500/60";
  const titleColor = ambush ? "text-amber-300" : "text-red-200";
  const subColor = ambush ? "text-amber-400/70" : "text-red-300/70";

  return (
    <div
      className="absolute inset-0 overflow-hidden pointer-events-none"
      style={{ opacity: fadeOut }}
    >
      {/* vignette — tightens during the lock */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse at center, transparent 35%, rgba(0,0,0,0.45) 78%, rgba(0,0,0,0.68) 100%)",
          opacity: easeIn,
        }}
      />
      {/* letterbox bars */}
      <div
        className="absolute top-0 left-0 right-0 bg-black"
        style={{
          height: "8vh",
          transform: `translateY(${easeIn > 0.01 ? "0%" : "-100%"})`,
          transition: "transform 0.45s cubic-bezier(0.22, 1, 0.36, 1)",
        }}
      />
      <div
        className="absolute bottom-0 left-0 right-0 bg-black"
        style={{
          height: "8vh",
          transform: `translateY(${easeIn > 0.01 ? "0%" : "100%"})`,
          transition: "transform 0.45s cubic-bezier(0.22, 1, 0.36, 1)",
        }}
      />
      {/* banner */}
      <div className="absolute inset-0 flex items-center justify-center">
        <div
          className={`border ${barColor} bg-[#160707]/90 px-8 py-3 text-center ${CUT_SM}`}
          style={{
            transform: `scale(${0.82 + easeIn * 0.18})`,
            opacity: easeIn,
            transition:
              "transform 0.5s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.4s ease-out",
          }}
        >
          <div className={`font-mono text-lg font-bold uppercase tracking-[0.4em] ${titleColor}`}>
            {ambush ? "Ambush" : "Encounter"}
          </div>
          <div className={`mt-1 font-mono text-[10px] uppercase tracking-[0.25em] ${subColor}`}>
            {ambush ? "pre-emptive strike — first blood" : "hostile signal — drawing steel"}
          </div>
        </div>
      </div>
    </div>
  );
}
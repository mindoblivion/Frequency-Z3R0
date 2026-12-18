// Reflective ending panel shown once an endingPath is chosen. Reads final
// faction standings from the shared store; dismissible so play continues.
import { useState } from "react";
import { useGame } from "@/game/store";
import { ENDINGS, standingsSummary } from "@/game/endings";
import { PANEL } from "./hudKit";

export default function EndingPanel() {
  const { endingPath, reputation } = useGame();
  const [dismissed, setDismissed] = useState(false);

  if (!endingPath || dismissed) return null;
  const ending = ENDINGS[endingPath];

  return (
    <div
      className="absolute inset-0 z-20 flex items-center justify-center bg-black/75 pointer-events-auto"
      style={{
        paddingTop: "calc(1.5rem + env(safe-area-inset-top))",
        paddingBottom: "calc(1.5rem + env(safe-area-inset-bottom))",
        paddingLeft: "calc(1rem + env(safe-area-inset-left))",
        paddingRight: "calc(1rem + env(safe-area-inset-right))",
      }}
    >
      <div className={`w-full max-w-md p-6 text-neutral-100 ${PANEL}`}>
        <div className="font-mono text-[10px] uppercase tracking-[0.3em] hud-text-accent">
          Signal: Dry Gulch — Epilogue
        </div>
        <h2 className="mt-1 font-heading text-2xl font-bold hud-text">{ending.title}</h2>
        <p className="mt-3 text-sm leading-relaxed">{ending.text}</p>
        <p className="mt-3 text-xs italic leading-relaxed text-neutral-300/70">{standingsSummary(reputation)}</p>
        <button
          type="button"
          onClick={() => setDismissed(true)}
          className="mt-4 w-full rounded-sm hud-btn-primary px-4 py-2 text-sm font-semibold"
        >
          Keep wandering the valley
        </button>
      </div>
    </div>
  );
}
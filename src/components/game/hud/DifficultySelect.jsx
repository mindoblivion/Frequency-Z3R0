// One-time difficulty calibration shown when starting a New Game. Three tiers
// reusing the faceted teal/cyan panel language of the Settings/Flag menus.
// Selecting a tier applies it to the save and proceeds with the normal start.
import { useEffect } from "react";
import { ChevronLeft } from "lucide-react";
import { PANEL } from "./hudKit";

const TIERS = [
  {
    id: "clear",
    name: "Signal: Clear",
    tag: "story-first",
    desc: "The valley hums low. Raiders telegraph slow and wide, their blows land soft. Read the signals at your own pace — the story leads, the fight follows. For those here to walk the dust, not wrestle it.",
  },
  {
    id: "steady",
    name: "Signal: Steady",
    tag: "intended",
    desc: "The intended frequency. Raiders strike as meant — windows fair, damage honest. Dodge, parry, jump reward the attentive without demanding perfection. The valley tests you; it does not break you.",
  },
  {
    id: "critical",
    name: "Signal: Critical",
    tag: "mastery",
    desc: "The signal screams. Raiders hit hard and their windows clamp shut. Every dodge, parry, and jump must be clean — the valley punishes hesitation. For those who want the dust to push back.",
  },
];

export default function DifficultySelect({ onSelect, onBack }) {
  // Keyboard selection: 1/2/3 picks a tier directly, Enter picks the intended
  // default (steady) — so keyboard-only test agents and key-preferring players
  // can start a fresh game without clicking.
  useEffect(() => {
    const onKey = (e) => {
      const k = (e.key || "").toLowerCase();
      if (k === "1") { e.preventDefault(); onSelect(TIERS[0].id); }
      else if (k === "2") { e.preventDefault(); onSelect(TIERS[1].id); }
      else if (k === "3") { e.preventDefault(); onSelect(TIERS[2].id); }
      else if (k === "enter") { e.preventDefault(); onSelect(TIERS[1].id); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onSelect]);
  return (
    <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/85 p-3 backdrop-blur-sm pointer-events-auto">
      <div className={`flex w-full max-w-md flex-col overflow-hidden ${PANEL}`}>
        <div className="flex items-center justify-between border-b border-teal-800/40 px-4 py-3">
          {onBack ? (
            <button
              type="button"
              onClick={onBack}
              className="text-teal-300/70 transition-colors hover:text-teal-100"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
          ) : (
            <span className="w-4" />
          )}
          <h2 className="font-mono text-sm tracking-[0.3em] text-teal-200">CALIBRATE SIGNAL</h2>
          <span className="w-4" />
        </div>

        <div className="flex-1 space-y-2 overflow-y-auto p-3">
          {TIERS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => onSelect(t.id)}
              className="w-full rounded-sm border border-teal-800/50 bg-black/40 p-3 text-left transition-colors hover:border-teal-400/60 hover:bg-teal-500/10"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-xs uppercase tracking-[0.2em] text-teal-100">
                  {t.name}
                </span>
                <span className="rounded-sm border border-cyan-500/30 px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-wider text-cyan-300/80">
                  {t.tag}
                </span>
              </div>
              <p className="mt-1.5 text-[11px] leading-snug text-neutral-300/85">{t.desc}</p>
            </button>
          ))}
        </div>

        <div className="border-t border-teal-800/40 px-4 py-2.5 text-center">
          <p className="font-mono text-[9px] uppercase tracking-wider text-neutral-400/60">
            choose once — changeable later in settings
          </p>
        </div>
      </div>
    </div>
  );
}
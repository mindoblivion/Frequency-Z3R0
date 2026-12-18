// Character Progression — full-screen overlay with tabs (Attributes / Skills / Gear).
// Mobile-first: large touch targets, character selector. Reached from the Flag
// menu and Pause menu. All panel chrome uses tier token CSS variable classes.
import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { useGameSelector, getState, actions } from "@/game/store";
import { useBackButton } from "@/game/backNav";
import { CHARACTERS } from "@/game/party";
import { requestCanvasLock } from "@/game/input";
import { PANEL, CUT_SM } from "./hudKit";
import AttributesTab from "./progression/AttributesTab";
import SkillsTab from "./progression/SkillsTab";
import EquipmentTab from "./progression/EquipmentTab";
import CharacterSummary from "./progression/CharacterSummary";

export default function ProgressionScreen() {
  const s = useGameSelector((st) => ({
    progressionOpen: st.progressionOpen,
    partyActive: st.party.active,
    partyRecruited: st.party.recruited,
  }));
  const [tab, setTab] = useState("attributes");
  const [charId, setCharId] = useState(s.partyActive[0] || "player");

  useBackButton(s.progressionOpen, () => actions.closeProgression());

  useEffect(() => {
    if (!s.progressionOpen) return undefined;
    const onKey = (e) => {
      if (e.code !== "Escape" && e.key !== "Escape") return;
      if (getState().progressionOpen) {
        actions.closeProgression();
        requestCanvasLock();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [s.progressionOpen]);

  if (!s.progressionOpen) return null;

  const roster = Array.from(new Set([...s.partyActive, ...s.partyRecruited, "player"]));
  const chars = roster.filter((id) => CHARACTERS[id]);

  return (
    <div
      className="absolute inset-0 z-40 flex items-center justify-center bg-black/80 backdrop-blur-[3px] pointer-events-auto"
      style={{
        paddingTop: "calc(0.5rem + env(safe-area-inset-top))",
        paddingBottom: "calc(0.5rem + env(safe-area-inset-bottom))",
        paddingLeft: "calc(0.5rem + env(safe-area-inset-left))",
        paddingRight: "calc(0.5rem + env(safe-area-inset-right))",
      }}
    >
      <div className={`w-full max-w-md mx-auto max-h-[92vh] overflow-y-auto overscroll-contain p-4 sm:p-5 ${PANEL}`}>
        <div className="flex items-center justify-between">
          <h2 className="font-mono text-sm tracking-[0.3em] hud-text">PROGRESSION</h2>
          <button type="button" onClick={() => { actions.closeProgression(); requestCanvasLock(); }} className="inline-flex items-center justify-center p-1 hud-text-secondary hover:opacity-80">
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Character selector — large touch targets */}
        <div className="mt-3 flex flex-wrap gap-1.5">
          {chars.map((id) => (
            <button
              key={id}
              type="button"
              onClick={() => setCharId(id)}
              className={`flex-1 min-w-[5rem] px-3 py-2.5 text-xs font-semibold transition-colors ${CUT_SM} ${
                charId === id
                  ? "hud-panel hud-chip-active"
                  : "hud-panel hud-chip-default"
              }`}
            >
              {CHARACTERS[id].name}
            </button>
          ))}
        </div>

        {/* Live character summary — updates immediately on any purchase */}
        <CharacterSummary charId={charId} />

        {/* Tabs — each category keeps its thematic accent color */}
        <div className="mt-3 flex gap-1">
          <button
            type="button"
            onClick={() => setTab("attributes")}
            className={`flex-1 rounded-sm border px-3 py-2.5 font-mono text-[11px] uppercase tracking-wider ${tab === "attributes" ? "border-amber-500/50 bg-amber-500/15 text-amber-100" : "hud-divider hud-surface-30 text-amber-300/60"}`}
          >
            Attributes
          </button>
          <button
            type="button"
            onClick={() => setTab("skills")}
            className={`flex-1 rounded-sm border px-3 py-2.5 font-mono text-[11px] uppercase tracking-wider ${tab === "skills" ? "border-cyan-500/50 bg-cyan-500/15 text-cyan-100" : "hud-divider hud-surface-30 text-cyan-300/60"}`}
          >
            Skills
          </button>
          <button
            type="button"
            onClick={() => setTab("equipment")}
            className={`flex-1 rounded-sm border px-3 py-2.5 font-mono text-[11px] uppercase tracking-wider ${tab === "equipment" ? "border-teal-500/50 bg-teal-500/15 text-teal-100" : "hud-divider hud-surface-30 text-teal-300/60"}`}
          >
            Gear
          </button>
        </div>

        <div className="mt-3">
          {tab === "attributes" ? (
            <AttributesTab charId={charId} />
          ) : tab === "skills" ? (
            <SkillsTab charId={charId} />
          ) : (
            <EquipmentTab charId={charId} />
          )}
        </div>

        <button
          type="button"
          onClick={() => { actions.closeProgression(); requestCanvasLock(); }}
          className="mt-4 w-full rounded-sm hud-btn-default px-3 py-2.5 text-sm"
        >
          Close
        </button>
        <p className="mt-2 text-center font-mono text-[10px] text-neutral-400/50">Esc — close</p>
      </div>
    </div>
  );
}
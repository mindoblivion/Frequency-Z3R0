// Full-screen Menu overlay: Pack / Party / Factions tabs + action buttons.
// All visual styles use tier token CSS variable classes (.hud-panel,
// .hud-chip-*, .hud-btn-*, .hud-text-*).
import { useState } from "react";
import { Save, History, Settings, User, Package, Users, Flag, Cpu } from "lucide-react";
import { useGameSelector, actions } from "@/game/store";
import { saveGame, loadSave } from "@/game/persistence";
import { openSettings } from "@/game/settings";
import { CUT_SM, PANEL } from "../hudKit";
import PackTab from "./PackTab";
import PartyTab from "./PartyTab";
import FactionsTab from "./FactionsTab";

const TAB_BTN = "flex flex-1 items-center justify-center gap-1 px-2 py-1.5 font-mono text-[9px] uppercase tracking-wider transition-colors";
const ACTION_BTN = "flex w-full items-center justify-center gap-2 rounded-sm px-3 py-2 text-sm font-semibold transition-colors disabled:opacity-40";

export default function MenuOverlay({ onClose }) {
  const { combat, tutorialActive } = useGameSelector((s) => ({
    combat: s.combat,
    tutorialActive: s.tutorial?.active,
  }));
  const [tab, setTab] = useState("pack");
  const [status, setStatus] = useState(null);

  const onSave = async () => {
    setStatus("saving");
    try {
      const ok = await saveGame();
      setStatus(ok ? "saved" : "blocked");
    } catch {
      setStatus("error");
    }
  };

  // Reload the latest "main"-slot save: zone, position, stats, survival,
  // inventory, party, quests, endingPath and the rest all come back from
  // applySave, letting the player verify the save -> change -> reload cycle.
  const onLoad = async () => {
    setStatus("loading");
    try {
      const data = await loadSave();
      if (!data) {
        setStatus("noSave");
        return;
      }
      actions.applySave(data);
      setStatus("loaded");
    } catch {
      setStatus("loadError");
    }
  };

  return (
    <div
      className="fixed inset-0 z-20 flex items-center justify-center bg-black/70 backdrop-blur-[2px] pointer-events-auto overflow-x-hidden"
      style={{
        paddingTop: "calc(0.75rem + env(safe-area-inset-top))",
        paddingBottom: "calc(0.75rem + env(safe-area-inset-bottom))",
        paddingLeft: "calc(0.75rem + env(safe-area-inset-left))",
        paddingRight: "calc(0.75rem + env(safe-area-inset-right))",
      }}
    >
      <div
        className={`hud-panel-shadow flex w-full max-w-[20rem] flex-col overflow-hidden p-4 ${PANEL}`}
        style={{ maxHeight: "min(85vh, calc(100vh - 1.5rem - env(safe-area-inset-top) - env(safe-area-inset-bottom)))" }}
      >
        <h2 className="text-center font-mono text-base tracking-[0.3em] hud-text">PAUSED</h2>
        {combat ? (
          <p className="mt-1 text-center text-[11px] hud-text-danger">Cannot save during combat.</p>
        ) : (
          <p className="mt-1 text-center text-[11px] text-neutral-300/60">The valley waits, patient as ever.</p>
        )}

        {/* tabs */}
        <div className="mt-3 flex gap-1">
          <button type="button" onClick={() => setTab("pack")} className={`hud-panel ${TAB_BTN} ${CUT_SM} ${tab === "pack" ? "hud-chip-active" : "hud-chip-default"}`}>
            <Package className="h-3 w-3" /> Pack
          </button>
          <button type="button" onClick={() => setTab("party")} className={`hud-panel ${TAB_BTN} ${CUT_SM} ${tab === "party" ? "hud-chip-active" : "hud-chip-default"}`}>
            <Users className="h-3 w-3" /> Party
          </button>
          <button type="button" onClick={() => setTab("factions")} className={`hud-panel ${TAB_BTN} ${CUT_SM} ${tab === "factions" ? "hud-chip-active" : "hud-chip-default"}`}>
            <Flag className="h-3 w-3" /> Factions
          </button>
        </div>

        {/* tab content */}
        <div className="mt-2 flex-1 overflow-y-auto overflow-x-hidden pr-1">
          {tab === "pack" && <PackTab />}
          {tab === "party" && <PartyTab />}
          {tab === "factions" && <FactionsTab />}
        </div>

        {/* status feedback */}
        {status === "saved" && <p className="mt-2 text-center text-xs text-lime-300">Progress recorded in the valley ledger.</p>}
        {status === "blocked" && <p className="mt-2 text-center text-xs hud-text-warning">Too hot to save right now.</p>}
        {status === "error" && <p className="mt-2 text-center text-xs hud-text-danger">Save failed — the archive refused. Try again.</p>}
        {status === "loaded" && <p className="mt-2 text-center text-xs text-lime-300">Valley record restored — state reloaded from the ledger.</p>}
        {status === "noSave" && <p className="mt-2 text-center text-xs hud-text-warning">No saved record found in the ledger.</p>}
        {status === "loadError" && <p className="mt-2 text-center text-xs hud-text-danger">Load failed — the archive refused. Try again.</p>}

        {/* actions */}
        <div className="mt-3 space-y-1.5">
          <button type="button" onClick={onSave} disabled={status === "saving" || combat} className={`${ACTION_BTN} hud-btn-primary`}>
            <Save className="h-4 w-4" />
            {status === "saving" ? "Saving…" : "Save"}
          </button>
          <button type="button" onClick={onLoad} disabled={status === "loading" || combat} className={`${ACTION_BTN} hud-btn-default`}>
            <History className="h-4 w-4" />
            {status === "loading" ? "Loading…" : "Load Last Save"}
          </button>
          <button type="button" onClick={() => actions.openProgression()} disabled={combat} className={`${ACTION_BTN} hud-btn-warning`}>
            <User className="h-4 w-4" /> Progression
          </button>
          <button type="button" onClick={() => actions.openWristUnit()} disabled={combat} className={`${ACTION_BTN} hud-btn-primary`}>
            <Cpu className="h-4 w-4" /> Wrist Unit
          </button>
          <button type="button" onClick={() => openSettings()} className={`${ACTION_BTN} hud-btn-default`}>
            <Settings className="h-4 w-4" /> Settings
          </button>
          {tutorialActive && (
            <button type="button" onClick={() => actions.endTutorial()} className={`${ACTION_BTN} hud-btn-warning`}>
              Skip Onboarding <span className="font-mono text-[10px] opacity-70">[T]</span>
            </button>
          )}
          <button type="button" onClick={onClose} className={`${ACTION_BTN} hud-btn-default`}>
            Resume
          </button>
        </div>
      </div>
    </div>
  );
}
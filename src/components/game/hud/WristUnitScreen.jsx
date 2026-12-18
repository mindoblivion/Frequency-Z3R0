// Wrist Unit Upgrade screen — full-screen overlay showing the current UI
// tier, installed modules (hardware + software), and available/locked
// modules. Reached from the Pause menu. Uses the centralized Wrist Unit
// theme system (useUITheme + tier token CSS variables from the HUD root)
// so the screen automatically follows the current UI tier.
//
// This screen does NOT change gameplay logic, HUD layout, or module
// effects — it only displays state and wires Install/Remove buttons to
// the existing store actions (the future gameplay-effect hook).
import { useEffect, useState, useRef } from "react";
import { X, Cpu, Code } from "lucide-react";
import { useGameSelector, getState, actions } from "@/game/store";
import { useBackButton } from "@/game/backNav";
import { requestCanvasLock } from "@/game/input";
import { MODULE_LIST, MODULE_TYPES } from "@/game/modules";
import { PANEL } from "./hudKit";
import TierStatus from "./wristunit/TierStatus";
import ModuleSection from "./wristunit/ModuleSection";
import { AnimatePresence } from "framer-motion";
import InstallFlicker from "./wristunit/InstallFlicker";
import DataArchive from "./wristunit/DataArchive";
import FlaskUpgrade from "./wristunit/FlaskUpgrade";

export default function WristUnitScreen() {
  const open = useGameSelector((s) => s.wristUnitOpen);
  const [updating, setUpdating] = useState(null);
  const timeoutRef = useRef(null);

  const handleInstall = (module) => {
    if (updating) return;
    setUpdating({ id: module.id, name: module.name });
    timeoutRef.current = setTimeout(() => {
      actions.installModule(module.id);
      setUpdating(null);
      timeoutRef.current = null;
    }, 600);
  };

  useBackButton(open, () => actions.closeWristUnit());

  useEffect(() => () => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
  }, []);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.code !== "Escape" && e.key !== "Escape") return;
      if (getState().wristUnitOpen) {
        actions.closeWristUnit();
        requestCanvasLock();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  if (!open) return null;

  const hardware = MODULE_LIST.filter((m) => m.type === MODULE_TYPES.HARDWARE);
  const software = MODULE_LIST.filter((m) => m.type === MODULE_TYPES.SOFTWARE);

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
          <div className="flex items-center gap-2">
            <span className="inline-flex h-1.5 w-1.5 rounded-full" style={{ background: "var(--hud-accent-primary)", boxShadow: "0 0 4px var(--hud-accent-primary)" }} />
            <h2 className="font-mono text-sm tracking-[0.3em] hud-text">WRIST UNIT</h2>
            <span className="font-mono text-[8px] tracking-wider hud-text-muted">R-01</span>
          </div>
          <button
            type="button"
            onClick={() => { actions.closeWristUnit(); requestCanvasLock(); }}
            className="hud-bracket hud-chip-default inline-flex items-center justify-center p-1.5"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-2.5 hud-line-h" />

        <TierStatus />

        <div className="my-3 hud-line-h" />

        <ModuleSection title="Hardware Modules" modules={hardware} icon={Cpu} onInstall={handleInstall} />

        <div className="my-3 hud-line-h" />

        <ModuleSection title="Software Modules" modules={software} icon={Code} onInstall={handleInstall} />

        <FlaskUpgrade />

        <DataArchive />

        <div className="mt-4 hud-line-h" />

        <button
          type="button"
          onClick={() => { actions.closeWristUnit(); requestCanvasLock(); }}
          className="mt-3 w-full hud-bracket hud-chip-default flex items-center justify-center gap-2 px-3 py-2.5 font-mono text-xs uppercase tracking-[0.2em]"
        >
          <X className="h-3.5 w-3.5" /> Close
        </button>
        <p className="mt-2 text-center font-mono text-[8px] tracking-wider hud-text-muted">
          ESC — EXIT // FIELD UNIT R-01
        </p>
      </div>
      <AnimatePresence>
        {updating && <InstallFlicker moduleName={updating.name} />}
      </AnimatePresence>
    </div>
  );
}
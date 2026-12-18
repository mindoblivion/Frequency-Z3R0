// Compact Wrist Unit access button — bottom-right HUD area, positioned to
// the left of the JournalChip so it clears the VirtualJoystick (bottom-left),
// TouchControls (above-right), and all other controls. Opens the
// WristUnitScreen directly via actions.openWristUnit(). Gated during combat
// (same pattern as JournalChip). Uses corner bracket framing with a cyan
// status indicator dot and tiny technical marking — Mk I hardware aesthetic.
import { Cpu } from "lucide-react";
import { actions } from "@/game/store";

export default function WristUnitChip() {
  return (
    <div
      className="absolute pointer-events-auto"
      style={{
        bottom: "calc(1.25rem + env(safe-area-inset-bottom))",
        right: "calc(4.5rem + env(safe-area-inset-right))",
      }}
    >
      <button
        type="button"
        onClick={() => actions.openWristUnit()}
        aria-label="Open Wrist Unit"
        className="hud-bracket hud-chip-default pointer-events-auto relative flex h-11 w-11 flex-col items-center justify-center gap-0.5 transition-transform active:scale-95"
      >
        <span
          className="absolute right-1 top-1 inline-flex h-1.5 w-1.5 rounded-full"
          style={{ background: "var(--hud-accent-primary)", boxShadow: "0 0 3px var(--hud-accent-primary)" }}
        />
        <Cpu className="h-4 w-4" />
        <span className="font-mono text-[7px] tracking-wider">WRIST</span>
      </button>
    </div>
  );
}
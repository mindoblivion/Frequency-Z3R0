// Environmental Scanner readout — shows the nearest interactable/flag within
// scanner range when the Signal Amplifier module (long_range_scan capability)
// is installed. Displays the target's type and distance. Without the
// capability the readout is absent — exploration behavior is unchanged.
// Uses Mk I tier tokens and mobile-safe positioning.
import { useGameSelector, useCapability } from "@/game/store";
import { CAPABILITIES } from "@/game/modules";

const TYPE_LABELS = {
  terminal: "TERMINAL",
  gate: "GATE",
  body: "REMAINS",
  radio: "RADIO",
  shrine: "SHRINE",
  npc: "CONTACT",
  sign: "SIGN",
  note: "DOCUMENT",
  board: "BOARD",
  flag: "CHECKPOINT",
};

export default function ScannerReadout() {
  const hasScanner = useCapability(CAPABILITIES.LONG_RANGE_SCAN);
  const { scannerTarget, busy } = useGameSelector((s) => ({
    scannerTarget: s.scannerTarget,
    busy: !!(s.combat || s.encounter),
  }));

  if (!hasScanner || !scannerTarget || busy) return null;

  const typeLabel = TYPE_LABELS[scannerTarget.type] || "POINT OF INTEREST";

  return (
    <div
      className="absolute pointer-events-none"
      style={{ top: "calc(4.5rem + env(safe-area-inset-top))", left: "calc(0.5rem + env(safe-area-inset-left))" }}
    >
      <div className="hud-bracket px-2.5 py-1.5 w-[180px] max-w-[calc(100vw-1rem)]">
        <div className="flex items-center gap-1.5">
          <div
            className="h-1.5 w-1.5 rounded-full"
            style={{ background: "var(--hud-accent-primary)", boxShadow: "0 0 4px var(--hud-glow-color)" }}
          />
          <div className="font-mono text-[9px] uppercase tracking-[0.2em] hud-text-muted">SCAN</div>
        </div>
        <div className="hud-line-h my-1" />
        <div className="font-mono text-[10px] font-bold uppercase tracking-wider hud-text truncate">
          {scannerTarget.label}
        </div>
        <div className="mt-0.5 flex items-center justify-between">
          <span className="font-mono text-[9px] uppercase tracking-wider hud-text-secondary">{typeLabel}</span>
          <span className="font-mono text-[9px] hud-text-accent">{scannerTarget.dist}m</span>
        </div>
      </div>
    </div>
  );
}
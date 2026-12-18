// Crew Comm indicator — shows a subtle unread/active communication indicator
// when the Comm Link module (crew_comm capability) is installed and recruited
// companions have available quest-related dialogue. Clicking opens the existing
// camp dialogue interface. Without the module, no indicator appears.
import { MessageCircle } from "lucide-react";
import { useGameSelector, useCapability, actions } from "@/game/store";
import { CAPABILITIES } from "@/game/modules";
import { getAvailableCrewComms } from "@/game/crewComms";

export default function CommChip() {
  const hasComm = useCapability(CAPABILITIES.CREW_COMM);
  // Select comms-relevant state for reactivity (recruited/flags/inventory drive
  // the available-comms check; busy hides the chip during overlays).
  const { busy } = useGameSelector((s) => ({
    recruited: s.party.recruited,
    flags: s.flags,
    inventory: s.inventory,
    busy: !!(s.combat || s.encounter || s.dialogue || s.camp || s.paused),
  }));

  if (!hasComm || busy) return null;

  const available = getAvailableCrewComms();
  if (available.length === 0) return null;

  return (
    <button
      type="button"
      onClick={() => actions.openCamp(null)}
      className="hud-bracket hud-bracket-primary pointer-events-auto absolute flex items-center gap-1.5 px-2 py-1"
      style={{ top: "calc(3rem + env(safe-area-inset-top))", right: "calc(0.5rem + env(safe-area-inset-right))" }}
    >
      <MessageCircle className="h-3.5 w-3.5 hud-text" />
      <span className="font-mono text-[8px] uppercase tracking-wider hud-text">COMM</span>
      <span
        className="h-1.5 w-1.5 animate-pulse rounded-full"
        style={{ background: "var(--hud-accent-highlight)", boxShadow: "0 0 4px var(--hud-glow-color)" }}
      />
    </button>
  );
}
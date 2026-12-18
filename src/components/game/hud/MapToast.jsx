// Small HUD toast for map discoveries that fire while the map is closed.
// When the map is open, the in-map banner in MapPanel handles it instead.
import { useGame } from "@/game/store";
import { CUT_SM } from "./hudKit";

export default function MapToast() {
  const { mapDiscovery, mapOpen } = useGame();
  if (!mapDiscovery || mapOpen) return null;
  return (
    <div className="absolute left-1/2 -translate-x-1/2 pointer-events-none" style={{ top: "calc(4rem + env(safe-area-inset-top))" }}>
      <div className={`hud-panel max-w-[calc(100vw-2rem)] px-3 py-1.5 ${CUT_SM}`}>
        <div className="font-mono text-[9px] uppercase tracking-[0.25em] hud-text-accent">New location discovered</div>
        <div className="mt-0.5 break-words font-mono text-[11px] hud-text">{mapDiscovery.name}</div>
      </div>
    </div>
  );
}
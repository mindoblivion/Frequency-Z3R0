// Watches story-gated map markers and fires a "new location discovered"
// notification the first time each one unlocks. On load (Continue) the already-
// unlocked set is seeded silently so restored progress doesn't re-notify.
// Also auto-clears the pending discovery after a few seconds.
import { useEffect, useRef } from "react";
import { useGame, actions } from "@/game/store";
import { MARKER_GATES, markerLabel } from "@/game/mapMarkers";

export default function MapDiscoverySystem() {
  const state = useGame();
  const prev = useRef(null);

  useEffect(() => {
    const unlocked = Object.keys(MARKER_GATES).filter((id) => MARKER_GATES[id](state));
    if (prev.current === null) {
      prev.current = new Set(unlocked);
      return;
    }
    for (const id of unlocked) {
      if (!prev.current.has(id)) {
        prev.current.add(id);
        actions.notifyMapDiscovery(markerLabel(id));
      }
    }
  }, [state]);

  useEffect(() => {
    if (!state.mapDiscovery) return;
    const t = setTimeout(() => actions.clearMapDiscovery(), 4200);
    return () => clearTimeout(t);
  }, [state.mapDiscovery]);

  return null;
}
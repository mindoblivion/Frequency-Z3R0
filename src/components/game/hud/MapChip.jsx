// Map toggle chip for the top-right cluster, plus the M-key shortcut.
import { useEffect } from "react";
import { Map } from "lucide-react";
import { useGameSelector, getState, actions } from "@/game/store";
import { HudChip } from "./hudKit";

export default function MapChip() {
  const { mapOpen, combat, dialogue, paused, encounter } = useGameSelector((s) => ({
    mapOpen: s.mapOpen,
    combat: s.combat,
    dialogue: s.dialogue,
    paused: s.paused,
    encounter: s.encounter,
  }));
  const disabled = !!(combat || dialogue || paused || encounter);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== "m" && e.key !== "M") return;
      const s = getState();
      if (s.combat || s.dialogue || s.paused || s.encounter) return;
      // release the desktop pointer lock so the cursor is free to click the map
      document.exitPointerLock?.();
      actions.setMapOpen(!s.mapOpen);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <HudChip
      icon={Map}
      chevron={false}
      onClick={() => !disabled && actions.setMapOpen(!mapOpen)}
      className={disabled ? "opacity-40" : ""}
    />
  );
}
// Pause/menu button (top-right, icon-only) + Esc key handler.
// The full overlay (with Pack/Party/Factions tabs) lives in MenuOverlay.
import { useEffect } from "react";
import { Menu } from "lucide-react";
import { useGameSelector, getState, actions } from "@/game/store";
import { getSettingsOpen } from "@/game/settings";
import { requestCanvasLock } from "@/game/input";
import { useBackButton } from "@/game/backNav";
import { HudChip } from "./hudKit";
import MenuOverlay from "./menu/MenuOverlay";

export default function PauseMenu() {
  const paused = useGameSelector((s) => s.paused);

  useBackButton(paused, () => actions.setPaused(false));

  // release the desktop pointer lock when the menu opens so buttons are clickable
  useEffect(() => {
    if (paused) document.exitPointerLock?.();
  }, [paused]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.code !== "Escape" && e.key !== "Escape") return;
      // Ignore Escape before the player has entered the world — the intro
      // skip and title-start both use Escape, and a stray paused=true here
      // would dismiss the title and freeze movement at game start.
      if (!getState().started) return;
      if (getSettingsOpen()) return;
      if (getState().combatResult) return;
      if (getState().progressionOpen) return;
      if (getState().dialogue || getState().flagMenu) return;
      const next = !getState().paused;
      actions.setPaused(next);
      if (!next) requestCanvasLock();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  if (!paused) {
    return <HudChip icon={Menu} chevron={false} onClick={() => actions.setPaused(true)} />;
  }

  return <MenuOverlay onClose={() => { actions.setPaused(false); requestCanvasLock(); }} />;
}
import { useEffect } from "react";
import { getState, actions } from "@/game/store";
import { initPersistence } from "@/game/persistence";
import { playerPosition } from "@/game/playerRef";
import GameCanvas from "@/components/game/GameCanvas";
import HUD from "@/components/game/hud/HUD";
import IntroVideo from "@/components/game/hud/IntroVideo";

export default function Game() {
  useEffect(() => {
    // Persistence: auto-save checkpoints + 60s timer
    initPersistence();
    // Survival pulse: hunger creeps up, radiation decays naturally.
    const timer = setInterval(() => {
      if (getState().paused) return;
      // hunger creeps up; radiation pools around the bunker mouth
      const { x, z } = playerPosition.current;
      const nearBunker = getState().zone === "reservoir" && (x - 46) ** 2 + (z + 22) ** 2 < 18 ** 2;
      actions.adjustSurvival(1, nearBunker ? 1.6 : -0.6);
    }, 5000);
    return () => clearInterval(timer);
  }, []);
  return (
    <div className="w-screen h-screen overflow-hidden relative" style={{ background: "#1a0f08" }}>
      <GameCanvas />
      <HUD />
      <IntroVideo />
    </div>
  );
}
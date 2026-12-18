// End-of-battle presentation sequencer (Canvas system). Watches the existing
// combat state: when the engine flags combat as concluding (victory/defeat),
// it holds the battlefield for a beat, then reveals the result panel, and —
// once the player continues — drives a return fade that releases the arena
// and hands the camera back to the exploration follow rig. Pure presentation:
// it calls the existing endCombat/clearCombatResult actions at the right
// moments; it does not touch rewards, progression, AP, Break, timing, or any
// combat rule.
import { useFrame } from "@react-three/fiber";
import { getState, actions } from "@/game/store";
import { conclusion, HOLD_MS, RETURN_FADE_MS, resetConclusion } from "@/game/battleConclusion";

export default function BattleConclusion() {
  useFrame(() => {
    const st = getState();
    const now = Date.now();
    const c = st.combat;

    // Begin the hold the first frame combat is flagged concluding.
    if (c?.concluding && conclusion.phase === "idle") {
      conclusion.phase = "hold";
      conclusion.outcome = c.conclusionOutcome;
      conclusion.startedAt = now;
    }

    // Hold → reveal the result panel.
    if (conclusion.phase === "hold" && now - conclusion.startedAt >= HOLD_MS) {
      conclusion.phase = "result";
    }

    // Return fade → release the battlefield behind the opaque beat, then clear.
    if (conclusion.phase === "return") {
      if (conclusion.returnStartedAt === 0) conclusion.returnStartedAt = now;
      const elapsed = now - conclusion.returnStartedAt;
      // Mid-fade (screen covered by the fade overlay): end combat so the arena
      // unmounts and the follow-camera blends back in, and clear the result
      // panel — all hidden behind the opaque overlay.
      if (!conclusion.combatCleared && elapsed >= RETURN_FADE_MS * 0.5) {
        conclusion.combatCleared = true;
        actions.endCombat();
        actions.clearCombatResult();
      }
      if (elapsed >= RETURN_FADE_MS) {
        resetConclusion();
      }
    }
  });
  return null;
}
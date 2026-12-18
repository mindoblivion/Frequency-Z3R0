import { Card, Row, Toggle } from "./controls";
import { useGame, actions } from "@/game/store";
import { Crosshair, GraduationCap } from "lucide-react";

const DIFFICULTY_TIERS = [
  { id: "clear", label: "Clear" },
  { id: "steady", label: "Steady" },
  { id: "critical", label: "Critical" },
];

export default function GameplayTab() {
  const { combat, difficulty } = useGame();
  const inCombat = !!combat;
  return (
    <div>
      <Card icon={Crosshair} title="Combat" subtitle="Adjust combat difficulty and camera behavior.">
        <Row
          label="Difficulty"
          hint="Calibrates enemy damage and timing-window widths. Changeable any time outside active combat."
        >
          <div className="flex gap-1">
            {DIFFICULTY_TIERS.map((t) => (
              <button
                key={t.id}
                type="button"
                disabled={inCombat}
                onClick={() => actions.setDifficulty(t.id)}
                className={`rounded-sm px-2.5 py-1 font-mono text-[10px] uppercase tracking-wide transition-colors ${
                  difficulty === t.id
                    ? "border border-teal-400/60 bg-teal-500/25 text-teal-100"
                    : "border border-teal-800/50 text-teal-300/60 hover:border-teal-500/40 hover:text-teal-100"
                } ${inCombat ? "cursor-not-allowed opacity-40" : ""}`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </Row>
        <Toggle
          group="gameplay"
          settingKey="combatCamera"
          label="Combat camera cuts"
          hint="Cinematic angle cuts during attacks and telegraphs. Turn off for a static camera during timing-sensitive combat."
        />
        <Toggle
          group="gameplay"
          settingKey="tutorialPrompts"
          label="Tutorial prompts"
          hint="Show wrist-unit onboarding hints. Replay them with the button below."
        />
      </Card>

      <Card icon={GraduationCap} title="Onboarding" subtitle="Replay the wrist-unit tutorial from the top.">
        <div className="px-3 py-2.5">
          <button
            type="button"
            onClick={() => actions.replayTutorial()}
            className="w-full rounded-sm border border-teal-700/50 bg-teal-500/10 px-3 py-2.5 text-sm text-teal-100 hover:bg-teal-500/20"
          >
            Replay tutorial
          </button>
          <p className="mt-1.5 text-[10px] leading-snug text-neutral-400/60">
            Best done at a safe spot, not mid-fight.
          </p>
        </div>
      </Card>
    </div>
  );
}
// Small unobtrusive Journal button (bottom-right). Icon-only with a quest-count
// badge; opens upward into the full quest log. Uses tier token classes.
import { useState } from "react";
import { ScrollText, CheckCircle2 } from "lucide-react";
import { useGameSelector, getState } from "@/game/store";
import { getQuest, currentStage } from "@/game/quests";
import { PANEL, HudChip, HudCollapse } from "./hudKit";

function QuestRow({ quest, state }) {
  const liveState = state || getState();
  const stage = currentStage(quest, liveState) || quest.stages[quest.stages.length - 1];
  return (
    <div>
      <div className="font-mono text-xs font-semibold hud-text">{quest.title}</div>
      <div className="text-[11px] leading-snug text-neutral-200/75">— {stage.text}</div>
    </div>
  );
}

function DoneRow({ quest }) {
  return (
    <div className="flex items-start gap-1.5 text-xs text-lime-300/80">
      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
      <span className="line-through">{quest.title}</span>
    </div>
  );
}

export default function JournalChip() {
  const quests = useGameSelector((s) => s.quests);
  const [open, setOpen] = useState(false);

  const active = quests.active.map(getQuest).filter(Boolean);
  const completed = quests.completed.map(getQuest).filter(Boolean);
  const total = active.length + completed.length;

  const mainActive = active.filter((q) => q.category === "main");
  const mainDone = completed.filter((q) => q.category === "main");
  const factionActive = active.filter((q) => q.category !== "main");
  const factionDone = completed.filter((q) => q.category !== "main");

  return (
    <div
      className="absolute pointer-events-auto"
      style={{ bottom: "calc(1.25rem + env(safe-area-inset-bottom))", right: "calc(1.25rem + env(safe-area-inset-right))" }}
    >
      <HudChip icon={ScrollText} badge={total || null} open={open} onToggle={() => setOpen(!open)} chevron={false} className="h-11 w-11" />
      <HudCollapse
        open={open}
        className="absolute bottom-full right-0 mb-1.5 w-80 max-w-[calc(100vw-1.5rem)]"
      >
        <div className={`space-y-2 p-2.5 text-left ${PANEL}`}>
          {total === 0 && <p className="text-xs text-neutral-300/60">No charges yet. Talk to the valley.</p>}
          {mainActive.length + mainDone.length > 0 && (
            <div className="space-y-2">
              <div className="font-mono text-[9px] uppercase tracking-[0.25em] hud-text-accent">The Signal</div>
              {mainActive.map((q) => <QuestRow key={q.id} quest={q} state={null} />)}
              {mainDone.map((q) => <DoneRow key={q.id} quest={q} />)}
            </div>
          )}
          {factionActive.length + factionDone.length > 0 && (
            <div className="space-y-2">
              <div className="font-mono text-[9px] uppercase tracking-[0.25em] hud-text-secondary">Faction Charges</div>
              {factionActive.map((q) => <QuestRow key={q.id} quest={q} state={null} />)}
              {factionDone.map((q) => <DoneRow key={q.id} quest={q} />)}
            </div>
          )}
        </div>
      </HudCollapse>
    </div>
  );
}
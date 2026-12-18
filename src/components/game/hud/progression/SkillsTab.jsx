// Skills tab — the character's 3-branch tree with prerequisites, costs,
// descriptions, type tags, and locked/unlocked/purchased states. Purchased
// skills show their current level; locked skills name their prerequisite.
import { Plus, Lock } from "lucide-react";
import { useGame, actions } from "@/game/store";
import { SKILLS_BY_CHAR, SKILLS_BY_ID, skillCost, skillState, skillPrereqs } from "@/game/progression";
import RespecButton from "./RespecButton";

export default function SkillsTab({ charId }) {
  const s = useGame();
  const skills = s.progression.skills[charId] || {};
  const tree = SKILLS_BY_CHAR[charId];
  const spent = Object.values(skills).reduce((sum, l) => sum + ((l || 0) * ((l || 0) + 1)) / 2, 0);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between font-mono text-[11px]">
        <span className="text-cyan-200">{s.skillPoints} skill points</span>
        <RespecButton spent={spent} onConfirm={() => actions.resetSkills(charId)} tone="cyan" />
      </div>
      {(tree?.branches || []).map((br) => (
        <div key={br.id}>
          <div className="font-mono text-[10px] uppercase tracking-wider text-cyan-300/80">{br.name}</div>
          <div className="mt-1 space-y-1.5">
            {br.skills.map((sk) => {
              const lvl = skills[sk.id] || 0;
              const st = skillState(s.progression, charId, sk.id);
              const maxed = st === "maxed";
              const cost = skillCost(lvl);
              const can = (st === "unlocked" || st === "purchased") && s.skillPoints >= cost;
              const typeColor = sk.type === "flow" ? "text-fuchsia-300/80" : sk.type === "active" ? "text-amber-300/80" : "hud-text-muted";
              const prereqs = skillPrereqs(charId, sk.id);
              const prereqName = prereqs.length ? SKILLS_BY_ID[prereqs[0].skill]?.name : "";
              return (
                <div key={sk.id} className={`rounded-sm border p-2.5 ${st === "locked" ? "border-neutral-700/40 hud-surface-30 opacity-60" : "border-cyan-800/40 hud-surface-30"}`}>
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-cyan-100">{sk.name}</span>
                    <span className="font-mono text-[10px] text-cyan-300/70">{lvl}/{sk.maxLevel}</span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-[11px] text-neutral-400/70">{sk.description}</div>
                    <span className={`shrink-0 font-mono text-[9px] uppercase ${typeColor}`}>{sk.type}</span>
                  </div>
                  {st === "locked" && prereqName && (
                    <div className="mt-0.5 text-[10px] text-neutral-500">Requires: {prereqName}</div>
                  )}
                  <button
                    type="button"
                    disabled={!can}
                    onClick={() => actions.levelSkill(charId, sk.id)}
                    className="mt-2 flex w-full items-center justify-center gap-1 rounded-sm border border-cyan-700/50 bg-cyan-500/10 px-3 py-2.5 text-sm text-cyan-100 hover:bg-cyan-500/20 disabled:opacity-40"
                  >
                    {maxed ? "Maxed" : st === "locked" ? (
                      <span className="flex items-center gap-1"><Lock className="h-4 w-4" /> Locked</span>
                    ) : (
                      <span className="flex items-center gap-1"><Plus className="h-4 w-4" /> {lvl >= 1 ? "Level" : "Learn"} · {cost} pts</span>
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
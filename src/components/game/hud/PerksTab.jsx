// Flag menu "Perks" tab — equipped Perks (with mastery progress), the Signal
// Archive (mastered Perks any character can slot via Resonance), and Resonance
// capacity upgrades. All actions are taps (touch + desktop parity).
import { Sparkles } from "lucide-react";
import { useGame, actions } from "@/game/store";
import { PERKS, MASTERY_WINS } from "@/game/perks";
import { CHARACTERS } from "@/game/party";

function PerkRow({ charId, perkId, kind, s }) {
  const def = PERKS[perkId];
  const wins = (s.perks.mastery[charId] || {})[perkId] || 0;
  const mastered = s.perks.archive.includes(perkId);
  return (
    <div className="flex items-center justify-between rounded-sm border border-violet-700/40 bg-violet-900/20 px-2 py-1">
      <div className="min-w-0">
        <div className="truncate text-[11px] text-violet-100">
          {def?.name || perkId} {kind === "archive" && <span className="text-indigo-300">◆</span>}
        </div>
        <div className="font-mono text-[9px] text-neutral-400/70">
          {mastered ? "mastered" : `${Math.min(wins, MASTERY_WINS)}/${MASTERY_WINS} wins`}
        </div>
      </div>
      <button
        type="button"
        onClick={() => (kind === "equipped" ? actions.unequipPerk(charId, perkId) : actions.unslotArchivePerk(charId, perkId))}
        className="font-mono text-[9px] text-rose-300/80 hover:text-rose-200"
      >
        remove
      </button>
    </div>
  );
}

function PerkCard({ charId, s }) {
  const def = CHARACTERS[charId];
  if (!def) return null;
  const equipped = s.perks.equipped[charId] || [];
  const archiveSlots = s.perks.archiveSlots[charId] || [];
  const res = s.perks.resonance[charId] || { capacity: 0 };
  const resAvail = res.capacity - archiveSlots.length;
  const equipCandidates = s.perks.owned.filter((p) => !equipped.includes(p) && !archiveSlots.includes(p));
  const slotCandidates = s.perks.archive.filter((p) => !equipped.includes(p) && !archiveSlots.includes(p));
  return (
    <div className="rounded-sm border border-violet-800/40 hud-surface-30 p-2">
      <div className="flex items-center justify-between">
        <div className="text-xs font-semibold hud-text">{def.name}</div>
        <div className="font-mono text-[10px] text-violet-300">Resonance {res.capacity} ({resAvail} free)</div>
      </div>
      <div className="mt-1 space-y-1">
        {equipped.map((p) => <PerkRow key={`e${p}`} charId={charId} perkId={p} kind="equipped" s={s} />)}
        {archiveSlots.map((p) => <PerkRow key={`a${p}`} charId={charId} perkId={p} kind="archive" s={s} />)}
        {equipped.length === 0 && archiveSlots.length === 0 && (
          <div className="text-[10px] text-neutral-500">No perks equipped.</div>
        )}
      </div>
      {equipped.length < 3 && equipCandidates.length > 0 && (
        <div className="mt-1.5">
          <div className="font-mono text-[9px] uppercase text-neutral-400/60">Equip ({equipped.length}/3)</div>
          <div className="mt-1 flex flex-wrap gap-1">
            {equipCandidates.map((p) => (
              <button key={p} type="button" onClick={() => actions.equipPerk(charId, p)} title={PERKS[p]?.description} className="rounded-sm hud-btn-primary px-2 py-1 text-[10px]">
                {PERKS[p]?.name || p}
              </button>
            ))}
          </div>
        </div>
      )}
      {resAvail > 0 && slotCandidates.length > 0 && (
        <div className="mt-1.5">
          <div className="font-mono text-[9px] uppercase text-indigo-300/70">Signal Archive (1 resonance)</div>
          <div className="mt-1 flex flex-wrap gap-1">
            {slotCandidates.map((p) => (
              <button key={p} type="button" onClick={() => actions.slotArchivePerk(charId, p)} title={PERKS[p]?.description} className="rounded-sm border border-indigo-600/50 bg-indigo-500/10 px-2 py-1 text-[10px] text-indigo-100 hover:bg-indigo-500/20">
                ◆ {PERKS[p]?.name || p}
              </button>
            ))}
          </div>
        </div>
      )}
      <button
        type="button"
        onClick={() => actions.raiseResonance(charId)}
        disabled={s.upgradePoints < 1}
        className="mt-1.5 flex w-full items-center justify-center gap-1 rounded-sm border border-violet-700/50 bg-violet-500/10 px-2 py-1 text-[11px] text-violet-100 hover:bg-violet-500/20 disabled:opacity-40"
      >
        <Sparkles className="h-3 w-3" /> Raise Resonance · 1 pt
      </button>
    </div>
  );
}

export default function PerksTab() {
  const s = useGame();
  const chars = ["player", ...s.party.recruited];
  return (
    <div className="space-y-2">
      <p className="text-[10px] text-neutral-400/70">
        Equip up to 3 Perks (free). Win {MASTERY_WINS} fights with a Perk to master it into the Signal Archive — then slot mastered Perks onto anyone via Resonance.
      </p>
      {chars.map((id) => <PerkCard key={id} charId={id} s={s} />)}
    </div>
  );
}
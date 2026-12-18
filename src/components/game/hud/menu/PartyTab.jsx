// Party tab for the Menu overlay — active crew and bench with swap controls.
// Content extracted from the old always-visible PartyHUD chip.
import { Lock, UserPlus, UserMinus } from "lucide-react";
import { useGame, actions } from "@/game/store";
import { CHARACTERS, PARTY_LIMIT } from "@/game/party";
import { relProgress } from "@/game/relationships";

const BTN = "flex items-center gap-1 rounded-sm border px-2 py-1 font-mono text-[9px] uppercase tracking-wide disabled:opacity-40";

function MemberCard({ id, active, canManage, partyFull, relationship }) {
  const def = CHARACTERS[id];
  if (!def) return null;
  const bond = !def.required && relationship ? relProgress(relationship[id] || 0) : null;
  return (
    <div className="rounded-sm border border-teal-900/60 bg-black/40 p-2">
      <div className="flex items-center justify-between gap-2">
        <div className="font-mono text-xs font-semibold text-teal-200">{def.name}</div>
        {def.required ? (
          <Lock className="h-3 w-3 text-teal-100/50" />
        ) : active ? (
          <button
            type="button"
            onClick={() => actions.toggleActiveMember(id)}
            disabled={!canManage}
            className={`${BTN} border-teal-700/50 bg-teal-900/30 text-teal-200 hover:bg-teal-900/50`}
          >
            <UserMinus className="h-3 w-3" /> Bench
          </button>
        ) : (
          <button
            type="button"
            onClick={() => actions.toggleActiveMember(id)}
            disabled={!canManage || partyFull}
            className={`${BTN} border-lime-500/40 bg-lime-500/10 text-lime-200 hover:bg-lime-500/20`}
          >
            <UserPlus className="h-3 w-3" /> Activate
          </button>
        )}
      </div>
      <div className="mt-0.5 font-mono text-[10px] uppercase tracking-wider text-neutral-300/60">{def.role}</div>
      <div className="flex gap-2 text-[10px] text-neutral-300/70">
        <span>Grit {def.stats.grit}</span>
        <span>Guile {def.stats.guile}</span>
        <span>Focus {def.stats.focus}</span>
      </div>
      <div className="text-[10px] text-neutral-300/70">Max HP {def.maxHp}</div>
      {bond && (
        <div className="mt-0.5 flex items-center gap-1">
          <span className="font-mono text-[9px] uppercase tracking-wide text-violet-300/80">Bond Lv {bond.level}{bond.maxed ? " ★" : ""}</span>
          <div className="h-1 flex-1 overflow-hidden rounded-sm border border-violet-900/50 bg-black/50">
            <div className="h-full bg-violet-400/80" style={{ width: `${bond.maxed ? 100 : (bond.cur / bond.need) * 100}%` }} />
          </div>
        </div>
      )}
      <div className="mt-1 rounded-sm bg-teal-950/40 p-1.5">
        <div className="font-mono text-[10px] font-semibold text-cyan-300">{def.ability.name}</div>
        <div className="text-[10px] leading-snug text-neutral-300/60">{def.ability.description}</div>
      </div>
    </div>
  );
}

export default function PartyTab() {
  const { party, combat, dialogue, relationship } = useGame();
  const canManage = !combat && !dialogue;
  const bench = party.recruited.filter((id) => !party.active.includes(id));
  const partyFull = party.active.length >= PARTY_LIMIT;

  return (
    <div className="space-y-2">
      {!canManage && (
        <p className="font-mono text-[10px] uppercase tracking-wide text-red-300/80">
          Roster locked — finish the fight or the conversation first.
        </p>
      )}
      <div className="font-mono text-[9px] uppercase tracking-[0.25em] text-cyan-300/80">Active Crew</div>
      {party.active.map((id) => (
        <MemberCard key={id} id={id} active canManage={canManage} partyFull={partyFull} relationship={relationship} />
      ))}
      <div className="pt-1 font-mono text-[9px] uppercase tracking-[0.25em] text-teal-300/70">The Bench</div>
      {bench.length === 0 ? (
        <p className="text-xs text-neutral-300/60">No one benched. Recruits wait here until you field them.</p>
      ) : (
        bench.map((id) => <MemberCard key={id} id={id} active={false} canManage={canManage} partyFull={partyFull} relationship={relationship} />)
      )}
      {party.recruited.length === 0 && (
        <p className="text-xs text-neutral-300/60">You walk alone. The valley has people worth asking.</p>
      )}
    </div>
  );
}
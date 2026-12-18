// Combat HUD container — three-zone layout:
//   TOP     — compact enemy card (name, HP, Break, stagger, intent)
//   CENTER  — battlefield (kept clear; only transient timing/flash/turn banner)
//   BOTTOM  — action dock (party chips + grouped combat controls)
// Key commands mirror the touch buttons (F/Q attack, Space dodge/jump,
// R jump, E parry, C free aim, V flow, Z inclination, X end turn).
import { useEffect, useState } from "react";
import { useGame, getState, actions } from "@/game/store";
import { timing, beginAttack, beginFreeAim, pressAttack, pressDefense, triggerFlowAction } from "@/game/partyCombat";
import PartyBars from "./combat/PartyBars";
import ActionPanel from "./combat/ActionPanel";
import TimingPrompt from "./combat/TimingPrompt";
import FreeAimHUD from "./combat/FreeAimHUD";
import ForetellTargetHUD from "./combat/ForetellTargetHUD";
import { PANEL } from "./hudKit";
import TurnBanner from "./TurnBanner";

// ── TOP: compact enemy card ──────────────────────────────────────────
// One row: name + stagger badge + HP bar + HP number.
// Second row: Break bar + flow pips (marks, foretell countdowns).
// Third row: intent (winding / shockwave / circling).
function EnemyBar() {
  const { combat } = useGame();
  const e = combat.enemy;
  const hpPct = (e.hp / e.maxHp) * 100;
  const brkPct = (e.break / e.breakMax) * 100;
  const marks = e.marks || 0;
  const enemyForetells = (combat.foretells || []).filter((f) => f.targetId === "enemy");
  const intent = combat.intent;
  return (
    <div className="absolute top-2 left-1/2 w-[17rem] max-w-[calc(100vw-1rem)] sm:w-[20rem] -translate-x-1/2">
      <div className={`px-2.5 py-1.5 ${PANEL}`}>
        {/* name + HP */}
        <div className="flex items-center gap-2">
          <span className="font-mono text-[11px] font-bold uppercase tracking-[0.15em] text-red-100 shrink-0">{e.name}</span>
          {e.staggered && (
            <span className="rounded-sm border border-amber-300/70 bg-amber-500/20 px-1 font-mono text-[8px] font-bold uppercase tracking-[0.1em] text-amber-200 animate-pulse shrink-0">stgd</span>
          )}
          <div className="h-2 flex-1 overflow-hidden rounded-sm border border-red-900/50 bg-black/50">
            <div className="h-full bg-gradient-to-r from-red-700 to-red-500 transition-[width] duration-200" style={{ width: `${hpPct}%` }} />
          </div>
          <span className="font-mono text-[9px] text-red-100/80 tabular-nums shrink-0">{Math.ceil(e.hp)}</span>
        </div>
        {/* break + flow */}
        <div className="mt-1 flex items-center gap-2">
          <span className="font-mono text-[8px] uppercase tracking-[0.1em] text-amber-300/60 shrink-0 w-6">brk</span>
          <div className="relative h-1.5 flex-1 overflow-hidden rounded-sm border border-amber-900/40 bg-black/50">
            <div className={`h-full transition-[width] duration-200 ${e.staggered ? "animate-pulse bg-amber-200" : brkPct >= 80 ? "bg-amber-300" : "bg-amber-400/70"}`} style={{ width: `${brkPct}%` }} />
          </div>
          <span className="font-mono text-[8px] text-amber-200/70 tabular-nums shrink-0 w-6 text-right">{Math.round(brkPct)}</span>
          {marks > 0 && (
            <span className="flex items-center gap-0.5 shrink-0">
              {Array.from({ length: Math.min(marks, 6) }).map((_, i) => (
                <span key={i} className="h-1 w-1 rounded-full bg-amber-300" />
              ))}
              {marks > 6 && <span className="font-mono text-[8px] text-amber-300/90">×{marks}</span>}
            </span>
          )}
          {enemyForetells.map((f) => (
            <span key={f.id} className="font-mono text-[8px] text-violet-300/90 shrink-0">◆{f.delay}</span>
          ))}
        </div>
        {/* intent */}
        <div className="mt-0.5 font-mono text-[9px] leading-tight">
          {intent ? (
            <span className={intent.aoe ? "text-amber-300" : "text-red-300"}>
              {intent.aoe ? "◈ shockwave" : "▸ winding"}: {intent.name} <span className="text-neutral-400/60">~{intent.damage}</span>
            </span>
          ) : (
            combat.phase === "enemy" && !e.staggered && <span className="text-neutral-400/40">circling…</span>
          )}
        </div>
      </div>
    </div>
  );
}

// ── CENTER: transient combat feedback ────────────────────────────────
const FLASH_KEYWORDS = [
  { re: /weak point/i, label: "WEAK POINT", color: "text-cyan-300" },
  { re: /crit/i, label: "CRITICAL", color: "text-orange-300" },
  { re: /perfect/i, label: "PERFECT", color: "text-lime-300" },
  { re: /parry|parries/i, label: "PARRY", color: "text-sky-300" },
  { re: /counter/i, label: "COUNTER", color: "text-sky-200" },
  { re: /reels/i, label: "STAGGERED", color: "text-amber-200" },
  { re: /break/i, label: "BREAK", color: "text-amber-300" },
  { re: /leaps/i, label: "EVADE", color: "text-cyan-200" },
  { re: /dodges/i, label: "DODGE", color: "text-cyan-200" },
];

function Flash() {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 120);
    return () => clearInterval(id);
  }, []);
  const f = timing.flash;
  if (!f || now - f.t > 1000) return null;
  if (f.text === "AMBUSH") {
    return (
      <div className="absolute top-[38%] left-1/2 -translate-x-1/2 text-3xl font-extrabold font-mono tracking-[0.3em] text-amber-300 drop-shadow-[0_2px_6px_rgba(0,0,0,0.85)] animate-pulse">
        AMBUSH
      </div>
    );
  }
  const tint = f.kind === "good" ? "text-lime-300" : f.kind === "bad" ? "text-red-300" : "text-teal-200";
  const kw = FLASH_KEYWORDS.find((k) => k.re.test(f.text));
  return (
    <div className="absolute top-[38%] left-1/2 -translate-x-1/2 text-center">
      {kw && (
        <div className={`text-lg font-extrabold font-mono tracking-[0.3em] ${kw.color} drop-shadow-[0_2px_4px_rgba(0,0,0,0.85)]`}>{kw.label}</div>
      )}
      <div className={`mt-0.5 text-xs font-semibold font-mono ${tint} drop-shadow-[0_1px_3px_rgba(0,0,0,0.85)]`}>{f.text}</div>
    </div>
  );
}

export default function CombatHUD() {
  const { combat } = useGame();

  useEffect(() => {
    const onKey = (e) => {
      if (e.repeat) return;
      const s = getState();
      if (!s.combat || s.dialogue || s.paused) return;
      if (e.code === "KeyF") {
        if (timing.attack) pressAttack();
        else beginAttack("basic");
      } else if (e.code === "KeyQ") {
        if (timing.attack) pressAttack();
        else beginAttack("special");
      } else if (e.code === "Space") {
        e.preventDefault();
        pressDefense(timing.defense?.aoe ? "jump" : "dodge");
      } else if (e.code === "KeyR") {
        pressDefense("jump");
      } else if (e.code === "KeyE") {
        pressDefense("parry");
      } else if (e.code === "KeyC" && s.combat.phase === "party") {
        beginFreeAim();
      } else if (e.code === "KeyV" && s.combat.phase === "party") {
        triggerFlowAction();
      } else if (e.code === "KeyX" && s.combat.phase === "party") {
        actions.startEnemyPhase();
      } else if (e.code === "KeyZ" && s.combat.phase === "party") {
        if (timing.attack) pressAttack();
        else beginAttack("inclination");
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  if (!combat || combat.concluding) return null;
  return (
    <>
      <EnemyBar />
      <PartyBars />
      <ActionPanel />
      <TimingPrompt />
      <FreeAimHUD />
      <ForetellTargetHUD />
      <Flash />
      <TurnBanner />
    </>
  );
}
// Camp overlay — opened via "Make Camp" at an activated Flag. Approach each
// recruited companion (bench included) for a camp conversation; the first
// approach per camp visit deepens that companion's bond (capped gain). Reuses
// the dialogue engine's option helpers (isOptionVisible / applyOption) over
// the camp trees in game/campDialogues.js. Pauses the world while open.
import { useEffect, useState } from "react";
import { X, Tent, MessageCircle, Sparkles } from "lucide-react";
import { useGame, actions } from "@/game/store";
import { CHARACTERS } from "@/game/party";
import { isOptionVisible, applyOption } from "@/game/dialogue";
import { getCampTree } from "@/game/campDialogues";
import { relProgress, isInclinationUnlocked } from "@/game/relationships";
import { PANEL } from "./hudKit";

const COMPANIONS = ["rook", "coil", "tessa"];

export default function CampOverlay() {
  const s = useGame();
  const [talking, setTalking] = useState(null);
  const [nodeId, setNodeId] = useState(null);

  useEffect(() => {
    if (!s.camp) {
      setTalking(null);
      setNodeId(null);
      return undefined;
    }
    const onKey = (e) => {
      if (e.code === "Escape") actions.closeCamp();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [s.camp]);

  if (!s.camp) return null;

  const approach = (charId) => {
    // one meaningful bond gain per camp visit per companion (not per line)
    if (charId !== "protagonist") actions.gainRelationship(charId);
    setTalking(charId);
    const tree = getCampTree(`camp-${charId}`);
    setNodeId(tree ? tree.entry(s) : null);
  };
  const back = () => {
    setTalking(null);
    setNodeId(null);
  };

  let node = null;
  let options = [];
  if (talking) {
    const tree = getCampTree(`camp-${talking}`);
    node = tree && nodeId ? tree.nodes[nodeId] : null;
    options = node ? (node.options || []).filter(isOptionVisible) : [];
  }
  const choose = (opt) => {
    const next = applyOption(opt);
    if (next) setNodeId(next);
    else back();
  };

  const companions = COMPANIONS.filter((id) => s.party.recruited.includes(id));
  const showProtagonist = !!s.flags.protagonistBloom;

  return (
    <div
      className="absolute inset-0 z-30 flex items-center justify-center bg-black/75 backdrop-blur-[2px] pointer-events-auto"
      style={{
        paddingTop: "calc(1rem + env(safe-area-inset-top))",
        paddingBottom: "calc(1rem + env(safe-area-inset-bottom))",
        paddingLeft: "calc(1rem + env(safe-area-inset-left))",
        paddingRight: "calc(1rem + env(safe-area-inset-right))",
      }}
    >
      <div className={`w-[22rem] max-w-[calc(100vw-2rem)] max-h-[88vh] overflow-y-auto p-5 ${PANEL}`}>
        <div className="flex items-center justify-between">
          <h2 className="font-mono text-sm tracking-[0.3em] text-violet-200">CAMP</h2>
          <button type="button" onClick={() => actions.closeCamp()} className="text-violet-300/70 hover:text-violet-100">
            <X className="h-4 w-4" />
          </button>
        </div>
        <p className="mt-1 text-xs text-neutral-300/70">The fire is low and the count is quiet. Talk to your crew.</p>

        {talking && node ? (
          <div className="mt-4">
            <div className="font-mono text-[10px] uppercase tracking-[0.25em] hud-text-accent">{node.speaker}</div>
            <p className="mt-1 text-sm leading-relaxed text-neutral-100">{node.text}</p>
            <div className="mt-3 space-y-1.5">
              {options.map((opt, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => choose(opt)}
                  className="block w-full rounded-sm border border-violet-800/50 hud-surface-50 px-3 py-2 text-left text-sm text-neutral-100 hover:border-violet-400/60 hover:bg-violet-950/40"
                >
                  <span className="mr-2 font-mono font-bold text-violet-400">{i + 1}.</span>
                  {opt.text}
                </button>
              ))}
            </div>
            <button type="button" onClick={back} className="mt-3 w-full rounded-sm border border-violet-900/60 hud-surface-40 px-3 py-2 text-xs text-violet-200 hover:border-violet-500/60">
              Back to the fire
            </button>
          </div>
        ) : (
          <div className="mt-4 space-y-2">
            {companions.length === 0 && !showProtagonist && (
              <p className="text-xs text-neutral-400/60">No one to talk to yet. The valley has people worth asking.</p>
            )}
            {companions.map((id) => {
              const def = CHARACTERS[id];
              const bond = relProgress(s.relationship[id] || 0);
              const incl = isInclinationUnlocked(s.relationship, id);
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => approach(id)}
                  className="flex w-full items-center justify-between rounded-sm border border-violet-800/50 hud-surface-40 px-3 py-2.5 text-left hover:border-violet-500/60"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-violet-100">{def.name}</div>
                    <div className="font-mono text-[10px] uppercase tracking-wider text-neutral-400/70">{def.role}</div>
                    <div className="mt-0.5 font-mono text-[10px] text-violet-300/80">
                      Bond Lv {bond.level}{bond.maxed ? " ★" : ""} · {bond.maxed ? "maxed" : `${bond.cur}/${bond.need}`}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {incl && <Sparkles className="h-3.5 w-3.5 text-amber-300" title="Inclination Attack unlocked" />}
                    <MessageCircle className="h-4 w-4 text-violet-300/70" />
                  </div>
                </button>
              );
            })}
            {showProtagonist && (
              <button
                type="button"
                onClick={() => approach("protagonist")}
                className="flex w-full items-center justify-between rounded-sm border border-amber-500/50 bg-amber-500/10 px-3 py-2.5 text-left hover:bg-amber-500/20"
              >
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-amber-100">The Drifter</div>
                  <div className="font-mono text-[10px] uppercase tracking-wider text-amber-300/70">Subject 7 — the template</div>
                </div>
                <Sparkles className="h-4 w-4 text-amber-300" />
              </button>
            )}
          </div>
        )}

        <button
          type="button"
          onClick={() => actions.closeCamp()}
          className="mt-4 flex w-full items-center justify-center gap-2 rounded-sm border border-violet-800/50 hud-surface-50 px-3 py-2.5 text-sm text-violet-100 hover:border-violet-500/60"
        >
          <Tent className="h-4 w-4" /> Break camp
        </button>
        <p className="mt-2 text-center font-mono text-[10px] text-neutral-400/50">Esc — close</p>
      </div>
    </div>
  );
}
// Bottom-third dialogue overlay. Click an option to advance; Esc closes.
// The 3D view stays visible and unblocked above the panel.
import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { useGame, actions } from "@/game/store";
import { getTree, entryNode, isOptionVisible, applyOption } from "@/game/dialogue";
import { IS_TOUCH } from "@/game/input";

export default function DialoguePanel() {
  const { dialogue } = useGame();
  const [nodeId, setNodeId] = useState(null);

  useEffect(() => {
    setNodeId(dialogue ? entryNode(dialogue.id) : null);
  }, [dialogue]);

  useEffect(() => {
    if (!dialogue) return undefined;
    const onKey = (e) => {
      if (e.code === "Escape") actions.closeDialogue();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [dialogue]);

  if (!dialogue || !nodeId) return null;

  const tree = getTree(dialogue.id);
  const node = tree.nodes[nodeId];
  const options = (node.options || []).filter(isOptionVisible);

  const choose = (opt) => {
    const next = applyOption(opt);
    if (next) setNodeId(next);
    else actions.closeDialogue();
  };

  return (
    <div className="absolute bottom-0 left-0 right-0 pointer-events-auto">
      <div className="relative px-4 pt-3 pb-4" style={{ borderTop: "1px solid var(--hud-border-color)", paddingBottom: "calc(1rem + env(safe-area-inset-bottom))", background: "linear-gradient(to top, rgba(var(--hud-surface-rgb), 0.95), rgba(var(--hud-surface-rgb), 0.85) 50%, rgba(var(--hud-surface-rgb), 0.4))" }}>
        {IS_TOUCH && (
          <button
            type="button"
            onClick={() => actions.closeDialogue()}
            className="absolute right-3 top-2 rounded-sm hud-btn-default p-1.5"
          >
            <X className="h-4 w-4" />
          </button>
        )}
        <div className="font-mono text-[10px] uppercase tracking-[0.25em] hud-text-accent">{node.speaker}</div>
        <p className="mt-1 max-w-2xl text-sm leading-relaxed text-neutral-100">{node.text}</p>
        <div className="mt-3 max-w-2xl space-y-1.5">
          {options.map((opt, i) => (
            <button
              key={i}
              type="button"
              onClick={() => choose(opt)}
              className="block w-full rounded-sm border hud-divider hud-surface-50 px-3 py-2 text-left text-sm text-neutral-100 transition-colors hover:opacity-80"
            >
              <span className="mr-2 font-mono font-bold hud-text-accent">{i + 1}.</span>
              {opt.req && (
                <span className="mr-2 font-mono text-[10px] uppercase tracking-wider hud-text-accent">
                  [{opt.req.stat} {opt.req.value}]
                </span>
              )}
              {opt.text}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
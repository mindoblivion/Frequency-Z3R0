// Shared overlays: crosshair, interact prompt, and toast. Pure presentation.
// Crosshair: thin tier-colored reticle. Interact prompt: floating text, no
// panel. Message toast: corner-bracket frame. All colors from tier CSS vars.
import { useEffect, useState } from "react";
import { useGameSelector } from "@/game/store";

export function Crosshair() {
  return (
    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-5 h-5">
      <div className="absolute inset-0 rounded-full" style={{ border: "1px solid var(--hud-accent-highlight)", boxShadow: "0 0 4px var(--hud-glow-color)" }} />
      <div className="absolute left-1/2 -translate-x-1/2 top-[-3px] w-[2px] h-2" style={{ background: "var(--hud-accent-highlight)" }} />
      <div className="absolute left-1/2 -translate-x-1/2 bottom-[-3px] w-[2px] h-2" style={{ background: "var(--hud-accent-highlight)" }} />
      <div className="absolute top-1/2 -translate-y-1/2 left-[-3px] h-[2px] w-2" style={{ background: "var(--hud-accent-highlight)" }} />
      <div className="absolute top-1/2 -translate-y-1/2 right-[-3px] h-[2px] w-2" style={{ background: "var(--hud-accent-highlight)" }} />
    </div>
  );
}

export function InteractionPrompt() {
  const { nearby, nearbyFlag } = useGameSelector((s) => ({ nearby: s.nearby, nearbyFlag: s.nearbyFlag }));
  const target = nearbyFlag || nearby;
  if (!target) return null;
  return (
    <div className="hud-floating absolute left-1/2 -translate-x-1/2 max-w-[calc(100vw-2rem)] break-words px-4 py-1 text-center font-mono text-sm" style={{ bottom: "calc(4rem + env(safe-area-inset-bottom))" }}>
      <span className="font-bold hud-text-accent">[E]</span> <span className="hud-text">{target.label}</span>
      {nearbyFlag ? <span className="hud-text-muted"> · rest</span> : null}
    </div>
  );
}

export function MessageToast() {
  const message = useGameSelector((s) => s.message);
  const [shown, setShown] = useState(null);
  useEffect(() => {
    if (!message) return undefined;
    setShown(message);
    const t = setTimeout(() => setShown(null), 5000);
    return () => clearTimeout(t);
  }, [message?.time]);
  if (!shown) return null;
  return (
    <div role="status" aria-live="polite" className="hud-bracket absolute left-1/2 -translate-x-1/2 max-w-[calc(100vw-2rem)] break-words px-4 py-2 text-center text-sm" style={{ bottom: "calc(14rem + env(safe-area-inset-bottom))" }}>
      <span className="hud-text">{shown.text}</span>
    </div>
  );
}
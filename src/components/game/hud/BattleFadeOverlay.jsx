// Return-to-exploration fade overlay. A plain DOM layer that fades to opaque
// over the first half of the return (covering the arena unmount + camera blend)
// and back to transparent over the second half (revealing exploration). Driven
// by the presentation-only conclusion runtime; no combat/result state.
import { useEffect, useState } from "react";
import { conclusion, RETURN_FADE_MS } from "@/game/battleConclusion";

export default function BattleFadeOverlay() {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    let raf;
    const loop = () => {
      setNow(Date.now());
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  if (conclusion.phase !== "return" || !conclusion.returnStartedAt) return null;
  const elapsed = now - conclusion.returnStartedAt;
  const t = Math.min(1, Math.max(0, elapsed / RETURN_FADE_MS));
  // triangular fade: 0 → 1 over the first half, 1 → 0 over the second half.
  const opacity = t < 0.5 ? t / 0.5 : 1 - (t - 0.5) / 0.5;
  return (
    <div
      className="absolute inset-0 z-[60] pointer-events-none"
      style={{ background: "#1a0f08", opacity }}
    />
  );
}
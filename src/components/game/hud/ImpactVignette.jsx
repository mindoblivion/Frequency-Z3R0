// Restrained screen-edge impact vignette. Reads the shared combatFx vignette
// signal (set by the impact watcher on hits/breaks/parries/damage) and fades a
// soft colored edge pulse in and out. Only reacts to combat events — no
// constant flashing. The center stays fully clear (Free Aim reticle and
// combatants are never obscured), it never blocks input, and it never alters
// the camera.
import { useEffect, useRef } from "react";
import { vignette } from "@/game/combatFx";

export default function ImpactVignette() {
  const el = useRef(null);
  useEffect(() => {
    let raf;
    const tick = () => {
      const node = el.current;
      const now = Date.now();
      if (node) {
        if (now < vignette.until && vignette.until > vignette.born) {
          const total = vignette.until - vignette.born;
          const k = 1 - (now - vignette.born) / total; // 1 → 0 over the pulse
          const op = Math.max(0, Math.min(1, k)) * vignette.intensity;
          node.style.opacity = op.toFixed(3);
          node.style.boxShadow = `inset 0 0 130px 50px ${vignette.color}`;
        } else {
          node.style.opacity = "0";
        }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);
  return <div ref={el} style={{ position: "fixed", inset: 0, pointerEvents: "none", opacity: 0, zIndex: 70 }} />;
}
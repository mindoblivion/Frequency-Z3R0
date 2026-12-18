// Top-center compass + zone name. Floating text with thin dividers — no panel.
// The compass strip has thin tier-colored side rails; a gradient divider sits
// between the compass and the zone name. All colors use tier CSS variables.
import { useEffect, useState } from "react";
import { useGameSelector } from "@/game/store";
import { ZONES } from "@/game/world";
import { playerPosition } from "@/game/playerRef";

const POINTS = [
  ["N", 0], ["NE", 45], ["E", 90], ["SE", 135],
  ["S", 180], ["SW", 225], ["W", 270], ["NW", 315],
];

export default function WorldPanel() {
  const zoneId = useGameSelector((s) => s.zone);
  const [yaw, setYaw] = useState(0);

  useEffect(() => {
    const id = setInterval(() => setYaw(playerPosition.current.yaw || 0), 100);
    return () => clearInterval(id);
  }, []);

  const zone = ZONES[zoneId];
  const marks = POINTS.map(([label, deg]) => {
    const offset = ((deg - yaw + 540) % 360) - 180;
    return { label, deg, offset };
  }).filter((m) => Math.abs(m.offset) <= 60);

  return (
    <div className="absolute left-1/2 -translate-x-1/2 text-center hud-floating" style={{ top: "calc(0.5rem + env(safe-area-inset-top))" }}>
      <div
        className="relative h-4 w-24 overflow-hidden sm:w-32"
        style={{
          borderLeft: "1px solid var(--hud-border-color)",
          borderRight: "1px solid var(--hud-border-color)",
        }}
      >
        {marks.map((m) => (
          <span
            key={m.label}
            className={`absolute -translate-x-1/2 font-mono ${
              m.deg % 90 === 0 ? "text-[9px] font-bold hud-text" : "text-[8px] hud-text-muted"
            }`}
            style={{ left: `${50 + (m.offset / 60) * 50}%` }}
          >
            {m.label}
          </span>
        ))}
        <div
          className="absolute left-1/2 top-0 h-full w-px"
          style={{ background: "var(--hud-accent-highlight)", boxShadow: "0 0 3px var(--hud-glow-color)" }}
        />
      </div>
      <div className="hud-line-h mx-auto mt-px w-16" />
      <div className="mt-px break-words px-2 text-[9px] uppercase tracking-[0.2em] hud-text-muted sm:text-[10px]">
        {zone.name}
      </div>
    </div>
  );
}
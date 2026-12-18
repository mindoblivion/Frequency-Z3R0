// Navigation Overlay — Wrist Unit pathfinding projection. When the Navigation
// Overlay module (path_overlay capability) is installed, projects a subtle
// directional indicator toward the player's current quest objective using
// existing world/quest data. Without the module, the overlay is absent and
// exploration behavior is unchanged. Mk I tier visual language, mobile-safe.
import { useEffect, useState } from "react";
import { Navigation } from "lucide-react";
import { useGameSelector, useCapability } from "@/game/store";
import { CAPABILITIES } from "@/game/modules";
import { getNavDestination } from "@/game/navTargets";
import { playerPosition } from "@/game/playerRef";
import { ZONES, OVERWORLD_ENTRANCES } from "@/game/world";

export default function NavOverlay() {
  const hasNav = useCapability(CAPABILITIES.PATH_OVERLAY);
  const { active, flags, zone, encounter, dialogue } = useGameSelector((s) => ({
    active: s.quests.active,
    flags: s.flags,
    zone: s.zone,
    encounter: s.encounter,
    dialogue: s.dialogue,
  }));
  const [player, setPlayer] = useState({ x: 0, z: 0, yaw: 0 });

  useEffect(() => {
    const id = setInterval(() => {
      const p = playerPosition.current;
      setPlayer({ x: p.x, z: p.z, yaw: p.yaw || 0 });
    }, 100);
    return () => clearInterval(id);
  }, []);

  if (!hasNav || encounter || dialogue) return null;

  const dest = getNavDestination({ quests: { active }, flags });
  if (!dest) return null;

  const sameZone = dest.zone === zone;
  let targetX = dest.x;
  let targetZ = dest.z;
  let targetLabel = dest.label;
  let crossZone = false;

  if (!sameZone) {
    // If in the overworld, point toward the destination region's entrance.
    if (zone === "overworld") {
      const entrance = OVERWORLD_ENTRANCES.find((e) => e.region === dest.zone);
      if (entrance) {
        targetX = entrance.x;
        targetZ = entrance.z;
        targetLabel = entrance.label;
      } else {
        crossZone = true;
      }
    } else {
      crossZone = true;
    }
  }

  const dx = targetX - player.x;
  const dz = targetZ - player.z;
  const distance = Math.round(Math.hypot(dx, dz));
  const destAngle = (Math.atan2(dx, -dz) * 180) / Math.PI;
  const relAngle = ((destAngle - (player.yaw || 0) + 360) % 360);

  return (
    <div
      className="pointer-events-none absolute left-1/2 -translate-x-1/2"
      style={{ top: "calc(3.5rem + env(safe-area-inset-top))" }}
    >
      <div className="hud-bracket flex items-center gap-2 px-2.5 py-1.5">
        {!crossZone && (
          <Navigation
            className="h-3.5 w-3.5 shrink-0 hud-text-accent"
            style={{ transform: `rotate(${relAngle}deg)` }}
          />
        )}
        <div className="min-w-0 text-center">
          <div className="font-mono text-[8px] uppercase tracking-[0.2em] hud-text-muted">NAV</div>
          <div className="max-w-[140px] truncate font-mono text-[10px] font-bold uppercase tracking-wider hud-text">
            {crossZone ? ZONES[dest.zone]?.name || dest.zone : targetLabel}
          </div>
        </div>
        {!crossZone && (
          <div className="shrink-0 font-mono text-[9px] hud-text-accent">{distance}m</div>
        )}
      </div>
    </div>
  );
}
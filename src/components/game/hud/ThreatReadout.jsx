// Threat Analysis readout — exploration overlay that shows enhanced
// hostile-enemy information when the Threat Database module is installed.
// Reads the existing strikeTarget (set by AmbushSystem) and enemy data
// (ENEMIES) to display name, threat status, and basic combat-relevant
// info. Without the capability the readout is absent — exploration
// presentation is unchanged. Purely presentational; no combat math,
// targeting, or save changes.
import { useGameSelector, useCapability } from "@/game/store";
import { CAPABILITIES } from "@/game/modules";
import { ENEMIES } from "@/game/combat";

// Qualitative threat level from maxHp — purely a flavor label, not a
// combat modifier. Reads existing data only.
function threatLevel(maxHp) {
  if (maxHp <= 36) return { label: "LOW", cls: "hud-text-warning", border: "var(--hud-accent-warning)" };
  if (maxHp <= 44) return { label: "MODERATE", cls: "hud-text", border: "var(--hud-accent-primary)" };
  return { label: "HIGH", cls: "hud-text-danger", border: "var(--hud-accent-danger)" };
}

function typeLabel(enemy) {
  if (enemy.flavor === "machine") return "MECHANICAL";
  if (enemy.flavor === "mutant") return "MUTANT";
  return "HUMAN";
}

function breakLabel(enemy) {
  if (enemy.breakResist >= 0.75) return "Reinforced";
  if (enemy.breakResist <= 0.5) return "Brittle";
  return "Standard";
}

function profileLabel(enemy) {
  const parts = [];
  parts.push(enemy.spread === 0 ? "Precise" : enemy.spread >= 3 ? "Erratic" : "Standard");
  if (enemy.attacks.some((a) => a.aoe)) parts.push("AoE");
  if (enemy.attacks.some((a) => a.hits && a.hits > 1)) parts.push("Multi");
  return parts.join(" · ");
}

export default function ThreatReadout() {
  const hasThreatDb = useCapability(CAPABILITIES.ENEMY_IDENTIFICATION);
  const { strikeTarget, busy } = useGameSelector((s) => ({
    strikeTarget: s.strikeTarget,
    busy: !!(s.combat || s.encounter),
  }));

  if (!hasThreatDb || !strikeTarget || busy) return null;
  const enemy = ENEMIES[strikeTarget.id];
  if (!enemy) return null;

  const threat = threatLevel(enemy.maxHp);

  return (
    <div
      className="absolute left-1/2 -translate-x-1/2 pointer-events-none"
      style={{ top: "calc(50% + 30px)" }}
    >
      <div className="hud-bracket px-3 py-2 w-[230px] max-w-[calc(100vw-2rem)]">
        <div className="flex items-center justify-between gap-2">
          <div className="font-mono text-[10px] font-bold uppercase tracking-wider hud-text truncate">
            {enemy.name}
          </div>
          <div
            className="font-mono text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 border whitespace-nowrap"
            style={{ borderColor: threat.border }}
          >
            <span className={threat.cls}>{threat.label}</span>
          </div>
        </div>
        <div className="hud-line-h my-1.5" />
        <div className="space-y-1">
          <div className="flex justify-between font-mono text-[9px]">
            <span className="hud-text-muted uppercase tracking-wider">Type</span>
            <span className="hud-text-secondary">{typeLabel(enemy)}</span>
          </div>
          <div className="flex justify-between font-mono text-[9px]">
            <span className="hud-text-muted uppercase tracking-wider">Integrity</span>
            <span className="hud-text-secondary">{enemy.maxHp} HP</span>
          </div>
          <div className="flex justify-between font-mono text-[9px]">
            <span className="hud-text-muted uppercase tracking-wider">Break</span>
            <span className="hud-text-secondary">{breakLabel(enemy)}</span>
          </div>
          <div className="flex justify-between font-mono text-[9px]">
            <span className="hud-text-muted uppercase tracking-wider">Profile</span>
            <span className="hud-text-secondary">{profileLabel(enemy)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
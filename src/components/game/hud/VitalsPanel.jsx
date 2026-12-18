// Compact vitals (top-left): three slim segmented status bars — HP, Hunger, Rad.
// Floating text with no panel — the bars and labels float over the 3D world
// with a readability shadow. Segmented indicators read as cybernetic readouts.
import { useGameSelector, useCapability } from "@/game/store";
import { CAPABILITIES } from "@/game/modules";
import { attributeEffects } from "@/game/progression";

export default function VitalsPanel() {
  const { hp, survival, progression } = useGameSelector((s) => ({
    hp: s.hp,
    survival: s.survival,
    progression: s.progression,
  }));
  const maxHp = 100 + attributeEffects(progression, "player").maxHp;
  const hasDetailedVitals = useCapability(CAPABILITIES.DETAILED_VITALS);
  const hasRadForecast = useCapability(CAPABILITIES.RAD_FORECAST);
  const rad = survival.radiation;
  const radForecast = rad >= 70 ? { label: "CRITICAL", cls: "hud-text-danger" }
    : rad >= 50 ? { label: "HIGH", cls: "hud-text-warning" }
    : rad >= 25 ? { label: "ELEVATED", cls: "hud-text-secondary" }
    : { label: "NOMINAL", cls: "hud-text-muted" };
  return (
    <div className="hud-bracket absolute w-24 space-y-0.5 px-1.5 py-1 sm:w-28" style={{ top: "calc(0.5rem + env(safe-area-inset-top))", left: "calc(0.5rem + env(safe-area-inset-left))" }}>
      <SlimBar label="HP" value={hp} max={maxHp} fill="var(--hud-accent-danger)" warn={hp <= 30} />
      <SlimBar label="Hunger" value={survival.hunger} fill="var(--hud-accent-warning)" warn={survival.hunger <= 25} />
      <SlimBar label="Rad" value={survival.radiation} fill="var(--hud-accent-primary)" warn={survival.radiation >= 70} />
      {hasDetailedVitals && <div className="hud-line-h" />}
      {hasDetailedVitals && (
        <div className="flex justify-between font-mono text-[8px]">
          <span><span className="hud-text-muted">HP</span> <span className="hud-text">{hp}</span></span>
          <span><span className="hud-text-muted">HG</span> <span className="hud-text">{survival.hunger}</span></span>
          <span><span className="hud-text-muted">RD</span> <span className="hud-text">{rad}</span></span>
        </div>
      )}
      {hasRadForecast && (
        <div className="font-mono text-[8px]">
          <span className="hud-text-muted">FCST</span> <span className={radForecast.cls}>{radForecast.label}</span>
        </div>
      )}
    </div>
  );
}

function SlimBar({ label, value, max = 100, fill, warn }) {
  const pct = Math.max(0, Math.min(100, (value / max) * 100));
  const color = warn ? "var(--hud-accent-warning)" : fill;
  return (
    <div className="flex items-center gap-1 hud-floating">
      <span className={`w-5 shrink-0 font-mono text-[8px] uppercase tracking-wide ${warn ? "hud-text-warning" : "hud-text-muted"}`}>{label}</span>
      <div className="hud-bar-track hud-bar-segmented h-1 flex-1 overflow-hidden rounded-sm">
        <div className="h-full rounded-sm transition-[width] duration-200" style={{ width: `${pct}%`, background: color, boxShadow: `0 0 3px ${color}` }} />
      </div>
    </div>
  );
}
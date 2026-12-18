// Factions tab for the Menu overlay — reputation meters.
// Content extracted from the old always-visible ReputationHUD chip.
import { useGame } from "@/game/store";

const FACTIONS = [
  { key: "compact", label: "Compact", color: "#4a7fa0" },
  { key: "rustChoir", label: "Rust Choir", color: "#c07a2a" },
  { key: "freeCompany", label: "Free Company", color: "#5a8a5a" },
];

export default function FactionsTab() {
  const { reputation } = useGame();
  return (
    <div className="space-y-2.5">
      {FACTIONS.map((f) => {
        const v = reputation[f.key];
        const pct = ((v + 100) / 2).toFixed(1);
        return (
          <div key={f.key}>
            <div className="flex justify-between font-mono text-[10px] uppercase tracking-wider text-neutral-200/80">
              <span>{f.label}</span>
              <span className={v < 0 ? "text-red-400" : "text-lime-300"}>
                {v > 0 ? "+" : ""}{v}
              </span>
            </div>
            <div className="mt-0.5 h-1.5 overflow-hidden rounded-sm bg-black/60">
              <div className="h-full rounded-sm" style={{ width: `${pct}%`, background: f.color }} />
            </div>
          </div>
        );
      })}
    </div>
  );
}
// Current Wrist Unit tier display: tier name, label, description, system
// status, and a segmented LED-style tier ladder (Mk I–V). Reads from
// useUITheme() so it automatically follows the current UI tier.
//
// No nested panel — sits inline within the Wrist Unit screen, separated
// by thin divider lines. Technical markings (TIER, SYS STATUS) reinforce
// the recovered-hardware instrumentation feel.
import { useUITheme } from "../uiTheme";
import { UI_TIER_LIST, MAX_UI_TIER } from "@/game/uiTiers";

export default function TierStatus() {
  const { tier, tierInfo } = useUITheme();
  return (
    <div className="mt-3">
      <div className="flex items-end justify-between">
        <div>
          <div className="flex items-baseline gap-1.5">
            <span className="font-mono text-[8px] tracking-wider hud-text-muted">TIER</span>
            <div className="font-mono text-2xl font-bold hud-text leading-none">{tierInfo.name}</div>
          </div>
          <div className="mt-0.5 font-mono text-[10px] tracking-[0.2em] hud-text-accent uppercase">{tierInfo.label}</div>
        </div>
        <div className="text-right">
          <div className="font-mono text-[8px] uppercase tracking-wider hud-text-muted">Sys Status</div>
          <div className="mt-0.5 flex items-center justify-end gap-1">
            <span className="inline-flex h-1.5 w-1.5 rounded-full" style={{ background: "var(--hud-accent-primary)", boxShadow: "0 0 4px var(--hud-accent-primary)" }} />
            <span className="font-mono text-[10px] hud-text-secondary uppercase">Operational</span>
          </div>
          <div className="mt-0.5 font-mono text-[8px] hud-text-muted">{tier} / {MAX_UI_TIER}</div>
        </div>
      </div>
      <p className="mt-2 text-[11px] leading-snug hud-text-secondary">{tierInfo.description}</p>
      {/* Tier ladder — LED segments */}
      <div className="mt-3 flex gap-0.5">
        {UI_TIER_LIST.map((t) => (
          <div
            key={t.id}
            className="flex-1 h-2 hud-bar-track"
            style={t.id <= tier ? {
              background: "var(--hud-accent-primary)",
              boxShadow: t.id === tier
                ? "inset 0 1px 1px rgba(0,0,0,0.4), 0 0 4px var(--hud-accent-primary)"
                : "inset 0 1px 1px rgba(0,0,0,0.4)",
              opacity: t.id === tier ? 1 : 0.4,
            } : { opacity: 0.2 }}
          />
        ))}
      </div>
      <div className="mt-1 flex justify-between font-mono text-[7px] uppercase tracking-wider hud-text-muted">
        {UI_TIER_LIST.map((t) => (
          <span key={t.id} className={t.id === tier ? "hud-text-accent" : ""}>
            {t.name.replace("Mk ", "")}
          </span>
        ))}
      </div>
    </div>
  );
}
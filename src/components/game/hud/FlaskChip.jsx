// Healing Flask access chip — bottom-right exploration HUD. Shows remaining
// charges as pips and opens a compact character-heal panel. Only rendered
// outside combat (gated in HUD.jsx). Calls the existing actions.useFlask
// (src/game/store.js) — no healing logic lives here; this is presentation only.
import { useState } from "react";
import { FlaskRound } from "lucide-react";
import { useGameSelector, actions } from "@/game/store";
import { CHARACTERS } from "@/game/party";
import { attributeEffects } from "@/game/progression";
import { formatHealPct } from "@/game/flask";
import { HudCollapse, PANEL } from "./hudKit";

// Max HP per character. The player uses the same formula as the store
// (100 + attr.maxHp); companions use def.maxHp + attr.maxHp. Outside combat
// companions have no persistent HP — they are always at full, so they show
// as full and are disabled (the existing useFlask blocks them anyway).
function charMaxHp(charId, progression, equipment) {
  const base = charId === "player" ? 100 : CHARACTERS[charId]?.maxHp || 0;
  return base + attributeEffects(progression, charId, equipment).maxHp;
}

export default function FlaskChip() {
  const { flask, hp, party, progression, equipment } = useGameSelector((s) => ({
    flask: s.flask,
    hp: s.hp,
    party: s.party,
    progression: s.progression,
    equipment: s.equipment,
  }));
  const [open, setOpen] = useState(false);

  const charges = flask?.charges ?? 0;
  const maxCharges = flask?.maxCharges ?? 0;
  const empty = charges <= 0;

  const roster = (party?.active || ["player"]).filter(
    (id) => id === "player" || party?.recruited?.includes(id)
  );

  const rows = roster.map((id) => {
    const maxHp = charMaxHp(id, progression, equipment);
    const current = id === "player" ? hp : maxHp;
    const full = current >= maxHp;
    return {
      id,
      name: CHARACTERS[id]?.name || id,
      maxHp,
      current,
      full,
      disabled: full || empty,
    };
  });

  // The chip itself is disabled when there is nothing to heal with or nothing
  // to heal — no charges, or every available character already at full HP.
  const allFull = rows.length > 0 && rows.every((r) => r.full);
  const noHeals = empty || allFull;

  return (
    <div
      className="absolute pointer-events-auto"
      style={{
        bottom: "calc(1.25rem + env(safe-area-inset-bottom))",
        right: "calc(8rem + env(safe-area-inset-right))",
      }}
    >
      <button
        type="button"
        disabled={noHeals}
        onClick={() => setOpen(!open)}
        aria-label="Healing Flask"
        className={`hud-bracket pointer-events-auto relative flex h-11 w-11 flex-col items-center justify-center gap-1 transition-transform ${
          noHeals ? "cursor-not-allowed opacity-50" : "active:scale-95"
        } ${open && !noHeals ? "hud-chip-active" : "hud-chip-default"}`}
      >
        <FlaskRound
          className="h-4 w-4 shrink-0"
          style={{ color: empty ? undefined : "var(--hud-accent-danger)" }}
        />
        {/* Charge pips — filled up to `charges` out of `maxCharges`. */}
        <div className="flex items-center gap-[2px]">
          {Array.from({ length: Math.max(1, maxCharges) }).map((_, i) => (
            <span
              key={i}
              className="h-1 w-1 rounded-full"
              style={{
                background:
                  i < charges ? "var(--hud-accent-danger)" : "rgba(255,255,255,0.18)",
                boxShadow: i < charges ? "0 0 3px var(--hud-accent-danger)" : "none",
              }}
            />
          ))}
        </div>
      </button>
      <HudCollapse
        open={open && !noHeals}
        className="absolute bottom-full right-0 mb-1.5 w-72 max-w-[calc(100vw-1.5rem)]"
      >
        <div className={`space-y-1.5 p-2.5 text-left ${PANEL}`}>
          <div className="flex items-center justify-between">
            <span className="font-mono text-[9px] uppercase tracking-[0.25em] hud-text-accent">
              Healing Flask
            </span>
            <span className="font-mono text-[9px] hud-text-secondary">
              {charges}/{maxCharges} charges
            </span>
          </div>
          <div className="hud-line-h" />
          {rows.map((r) => {
            const pct = Math.max(0, Math.min(100, (r.current / r.maxHp) * 100));
            const fill = r.full ? "var(--hud-accent-primary)" : "var(--hud-accent-danger)";
            return (
              <button
                key={r.id}
                type="button"
                disabled={r.disabled}
                onClick={() => {
                  actions.useFlask(r.id);
                  setOpen(false);
                }}
                className={`flex w-full items-center gap-2 px-1.5 py-1 text-left transition-colors ${
                  r.disabled
                    ? "cursor-not-allowed opacity-50"
                    : "hud-card hud-chip-default"
                }`}
              >
                <div className="flex-1">
                  <div className="flex justify-between font-mono text-[10px]">
                    <span className="hud-text">{r.name}</span>
                    <span className={r.full ? "hud-text-muted" : "hud-text-secondary"}>
                      {Math.round(r.current)}/{r.maxHp}
                    </span>
                  </div>
                  <div className="hud-bar-track hud-bar-segmented mt-0.5 h-1.5 overflow-hidden rounded-sm">
                    <div
                      className="h-full rounded-sm transition-[width] duration-200"
                      style={{ width: `${pct}%`, background: fill, boxShadow: `0 0 3px ${fill}` }}
                    />
                  </div>
                </div>
                <span
                  className={`shrink-0 rounded-sm border px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-wider ${
                    r.full
                      ? "border-transparent hud-text-muted"
                      : "border-[var(--hud-accent-primary)] hud-text-accent hud-surface-30"
                  }`}
                >
                  {r.full ? "FULL" : "HEAL"}
                </span>
              </button>
            );
          })}
          <div className="font-mono text-[8px] leading-snug hud-text-muted">
            Restores {formatHealPct(flask?.healPct)}% Max HP. Refills at Flags.
          </div>
        </div>
      </HudCollapse>
    </div>
  );
}
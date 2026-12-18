// Healing Flask upgrade readout — mounted in the Wrist Unit screen (the
// global upgrade hub). Reads the live flask upgrade LEVELS (state.flask:
// capacityLevel / potencyLevel) and the resolved values (maxCharges /
// healPct) derived from them in flask.js. Shows the next available upgrade
// for each track. The Install buttons are enabled when the player holds the
// required component and the track is not maxed; they call the existing store
// actions (upgradeFlaskCapacity / upgradeFlaskPotency) which authoritatively
// re-check possession, consume exactly one component, and raise the level.
import { FlaskRound, Lock } from "lucide-react";
import { useGameSelector, actions } from "@/game/store";
import { FLASK, canUpgradeLevel, nextLevel, capacityForLevel, potencyForLevel, requiredFlaskComponent } from "@/game/flask";
import { getItem } from "@/game/items";

const pct = (v) => {
  const p = v * 100;
  return Number.isInteger(p) ? p : Math.round(p * 10) / 10;
};
const MAX = FLASK.maxUpgradeLevel;
// Install button styling — enabled (actionable accent) vs disabled (muted
// lock). The enabled/disabled decision is computed in the component from the
// live flask level + inventory; the store action remains the authoritative
// enforcement layer (it re-checks and consumes), so the UI never duplicates
// the upgrade calculation.
const installClass = (can) =>
  can
    ? "hud-btn-primary cursor-pointer"
    : "border border-[var(--hud-border-color)] hud-text-muted cursor-not-allowed opacity-60";

export default function FlaskUpgrade() {
  const flask = useGameSelector((s) => s.flask);
  const inventory = useGameSelector((s) => s.inventory);
  const charges = flask?.charges ?? capacityForLevel(0);
  const maxCharges = flask?.maxCharges ?? capacityForLevel(0);
  const healPct = flask?.healPct ?? potencyForLevel(0);
  const capLevel = flask?.capacityLevel ?? 0;
  const potLevel = flask?.potencyLevel ?? 0;

  const capMaxed = !canUpgradeLevel(capLevel);
  const potMaxed = !canUpgradeLevel(potLevel);
  const nextCapCharges = capacityForLevel(nextLevel(capLevel));
  const nextPotPct = potencyForLevel(nextLevel(potLevel));

  // Component requirement check — the Wrist Unit reads the inventory to show
  // whether the player possesses the component needed for the next install.
  const capCompId = requiredFlaskComponent("capacity");
  const potCompId = requiredFlaskComponent("potency");
  const capCompName = getItem(capCompId)?.name || "Capacity Cell";
  const potCompName = getItem(potCompId)?.name || "Potency Catalyst";
  const capHave = inventory.find((s) => s.id === capCompId)?.quantity || 0;
  const potHave = inventory.find((s) => s.id === potCompId)?.quantity || 0;

  // An Install button is enabled only when the track is not maxed AND the
  // player holds at least one required component. After a successful install
  // the store synchronously removes the component and raises the level, so the
  // button re-disables on re-render before a second click can land — no
  // double-consume. The store action re-checks regardless (authoritative).
  const canInstallCap = !capMaxed && capHave >= 1;
  const canInstallPot = !potMaxed && potHave >= 1;

  return (
    <div className="mt-4">
      <div className="flex items-center gap-2">
        <FlaskRound className="h-3 w-3 hud-text-accent shrink-0" />
        <h3 className="font-mono text-[10px] uppercase tracking-[0.2em] hud-text">Healing Flask</h3>
        <div className="flex-1 hud-line-h" />
        <span className="font-mono text-[8px] uppercase tracking-wider hud-text-muted">
          {charges}/{maxCharges} charges
        </span>
      </div>

      <div className="mt-2 space-y-1.5">
        {/* Capacity track — current level vs resolved maxCharges. */}
        <div className="hud-card p-2.5">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] uppercase tracking-wider hud-text">Capacity</span>
            <span className="font-mono text-[10px] hud-text-secondary">
              LV {capLevel}/{MAX} · {maxCharges}/{FLASK.maxCapacity}
            </span>
          </div>
          <div className="mt-1.5 flex items-center gap-1">
            {Array.from({ length: FLASK.maxCapacity }).map((_, i) => (
              <span
                key={i}
                className="h-1.5 flex-1 rounded-sm"
                style={{
                  background: i < maxCharges ? "var(--hud-accent-primary)" : "rgba(255,255,255,0.12)",
                  boxShadow: i < maxCharges ? "0 0 3px var(--hud-accent-primary)" : "none",
                }}
              />
            ))}
          </div>
          {capMaxed ? (
            <div className="mt-2 flex items-center gap-1.5 font-mono text-[9px] uppercase tracking-wider hud-text-accent">
              <span className="inline-block h-1.5 w-1.5 rounded-full" style={{ background: "var(--hud-accent-primary)" }} />
              Max capacity — fully upgraded
            </div>
          ) : (
            <div className="mt-2 space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[9px] uppercase tracking-wider hud-text-muted">
                  Next · LV {nextLevel(capLevel)} → {nextCapCharges} charges
                </span>
                <button
                  type="button"
                  disabled={!canInstallCap}
                  onClick={() => actions.upgradeFlaskCapacity()}
                  className={`flex items-center gap-1 rounded-sm px-1.5 py-1 font-mono text-[9px] uppercase tracking-wider ${installClass(canInstallCap)}`}
                >
                  <Lock className="h-3 w-3" /> Install
                </button>
              </div>
              <div className="flex items-center gap-1.5 font-mono text-[8px] uppercase tracking-wider">
                <span className="hud-text-muted">Requires 1 {capCompName}</span>
                <span style={{ color: capHave >= 1 ? "var(--hud-accent-primary)" : "var(--hud-text-danger)" }}>
                  · {capHave}/1
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Potency track — current level vs resolved healPct. */}
        <div className="hud-card p-2.5">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] uppercase tracking-wider hud-text">Potency</span>
            <span className="font-mono text-[10px] hud-text-secondary">
              LV {potLevel}/{MAX} · {pct(healPct)}%
            </span>
          </div>
          <div className="hud-bar-track hud-bar-segmented mt-1.5 h-1.5 overflow-hidden rounded-sm">
            <div
              className="h-full rounded-sm"
              style={{
                width: `${Math.max(0, Math.min(100, (healPct / FLASK.maxHealPct) * 100))}%`,
                background: "var(--hud-accent-danger)",
                boxShadow: "0 0 3px var(--hud-accent-danger)",
              }}
            />
          </div>
          {potMaxed ? (
            <div className="mt-2 flex items-center gap-1.5 font-mono text-[9px] uppercase tracking-wider hud-text-accent">
              <span className="inline-block h-1.5 w-1.5 rounded-full" style={{ background: "var(--hud-accent-primary)" }} />
              Max potency — fully upgraded
            </div>
          ) : (
            <div className="mt-2 space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[9px] uppercase tracking-wider hud-text-muted">
                  Next · LV {nextLevel(potLevel)} → {pct(nextPotPct)}%
                </span>
                <button
                  type="button"
                  disabled={!canInstallPot}
                  onClick={() => actions.upgradeFlaskPotency()}
                  className={`flex items-center gap-1 rounded-sm px-1.5 py-1 font-mono text-[9px] uppercase tracking-wider ${installClass(canInstallPot)}`}
                >
                  <Lock className="h-3 w-3" /> Install
                </button>
              </div>
              <div className="flex items-center gap-1.5 font-mono text-[8px] uppercase tracking-wider">
                <span className="hud-text-muted">Requires 1 {potCompName}</span>
                <span style={{ color: potHave >= 1 ? "var(--hud-accent-primary)" : "var(--hud-text-danger)" }}>
                  · {potHave}/1
                </span>
              </div>
            </div>
          )}
        </div>

        <p className="px-0.5 font-mono text-[8px] leading-snug hud-text-muted">
          Field upgrades locked. Restore charges at Flags.
        </p>
      </div>
    </div>
  );
}
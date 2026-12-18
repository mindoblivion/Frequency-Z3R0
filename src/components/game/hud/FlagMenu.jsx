// Flag menu — opens at an activated Flag (E). A compact checkpoint menu with
// three primary actions (SAVE GAME, TRAVEL, LEAVE) inspired by the role of
// flags in Expedition 33, kept in Frequency Zero's grounded wrist-unit style.
//
// TRAVEL lists every previously discovered flag across all regions, grouped
// by zone, with the current flag shown distinctly and self-travel prevented.
// Undiscovered flags never appear as destinations. The pre-existing camp and
// progression features (Rest, Make Camp, Character Progression, Upgrades/Perks)
// remain available under a collapsible "Camp & Progression" section so no
// progression is lost. Pauses the game while open.
import { useEffect, useState } from "react";
import { X, Save, MapPin, Sparkles, Plus, Heart, Tent, User, ChevronDown } from "lucide-react";
import { useGameSelector, getState, actions, TIER_COST, MAX_TIER } from "@/game/store";
import { saveGame } from "@/game/persistence";
import { FLAGS } from "@/game/world";
import { CHARACTERS } from "@/game/party";
import { useBackButton } from "@/game/backNav";
import { PANEL } from "./hudKit";
import PerksTab from "./PerksTab";

const STAT_KEYS = [
  ["grit", "Grit"],
  ["guile", "Guile"],
  ["focus", "Focus"],
];

const ZONE_LABELS = {
  reservoir: "Reservoir",
  dryGulch: "Dry Gulch",
  overworld: "Wastes",
  quietStretch: "Quiet Stretch",
};
const ZONE_ORDER = ["reservoir", "dryGulch", "overworld", "quietStretch"];

function effectiveStat(s, id, key) {
  if (id === "player") return s.stats[key];
  return (CHARACTERS[id]?.stats[key] || 0) + (s.upgrades[id]?.stats?.[key] || 0);
}

export default function FlagMenu() {
  const s = useGameSelector((st) => ({
    flagMenu: st.flagMenu,
    flags: st.flags,
    upgradePoints: st.upgradePoints,
    upgrades: st.upgrades,
    party: st.party,
    stats: st.stats,
  }));
  const flag = FLAGS.find((f) => f.id === s.flagMenu);
  const [status, setStatus] = useState(null);
  const [moreOpen, setMoreOpen] = useState(false);
  const [tab, setTab] = useState("upgrades");

  useBackButton(!!s.flagMenu, () => actions.closeFlagMenu());

  useEffect(() => {
    if (!s.flagMenu) {
      setStatus(null);
      return undefined;
    }
    const onKey = (e) => {
      if (e.code !== "Escape") return;
      if (getState().flagMenu) actions.closeFlagMenu();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [s.flagMenu]);

  if (!flag) return null;

  const onSave = async () => {
    setStatus("saving");
    try {
      const ok = await saveGame();
      setStatus(ok ? "saved" : "blocked");
    } catch {
      setStatus("error");
    }
  };

  // TRAVEL — every discovered flag across all regions, grouped by zone. The
  // current flag is rendered distinctly and cannot be traveled to.
  const discovered = FLAGS.filter((f) => s.flags[f.id]);
  const byZone = {};
  for (const f of discovered) (byZone[f.zone] ||= []).push(f);

  return (
    <div
      className="absolute inset-0 z-30 flex items-center justify-center bg-black/70 backdrop-blur-[2px] pointer-events-auto"
      style={{
        paddingTop: "calc(1rem + env(safe-area-inset-top))",
        paddingBottom: "calc(1rem + env(safe-area-inset-bottom))",
        paddingLeft: "calc(1rem + env(safe-area-inset-left))",
        paddingRight: "calc(1rem + env(safe-area-inset-right))",
      }}
    >
      <div className={`w-[22rem] max-w-full max-h-[88vh] overflow-y-auto overscroll-contain p-5 ${PANEL}`}>
        {/* header */}
        <div className="flex items-center justify-between">
          <h2 className="font-mono text-sm tracking-[0.3em] hud-text">FLAG</h2>
          <button type="button" onClick={() => actions.closeFlagMenu()} className="inline-flex items-center justify-center hud-text-secondary hover:opacity-80">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="mt-1 flex items-center gap-2">
          <p className="text-xs text-neutral-300/70">{flag.label}</p>
          <span className="inline-flex items-center gap-1 rounded-sm hud-badge px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-wider">
            <span className="h-1.5 w-1.5 rounded-full bg-cyan-300" /> Waypoint active
          </span>
        </div>

        {/* SAVE GAME */}
        <button
          type="button"
          onClick={onSave}
          disabled={status === "saving"}
          className="mt-4 flex w-full items-center justify-center gap-2 rounded-sm hud-btn-primary px-3 py-2.5 text-sm font-semibold disabled:opacity-40"
        >
          <Save className="h-4 w-4" />
          {status === "saving" ? "Saving…" : "Save Game"}
        </button>
        {status === "saved" && <p className="mt-1 text-xs text-lime-300">Progress recorded in the valley ledger.</p>}
        {status === "blocked" && <p className="mt-1 text-xs hud-text-warning">Too hot to save right now.</p>}
        {status === "error" && <p className="mt-1 text-xs hud-text-danger">Save failed — try again.</p>}

        {/* TRAVEL */}
        <div className="mt-4">
          <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-wider hud-text-secondary">
            <MapPin className="h-3 w-3" /> Travel
          </div>
          <div className="mt-1.5 space-y-2">
            {discovered.length <= 1 ? (
              <p className="text-[11px] text-neutral-400/60">No other discovered flags yet. Activate more flags to unlock travel.</p>
            ) : (
              ZONE_ORDER.filter((z) => byZone[z]?.length).map((z) => (
                <div key={z}>
                  <div className="font-mono text-[9px] uppercase tracking-wider hud-text-muted">{ZONE_LABELS[z] || z}</div>
                  <div className="mt-1 space-y-1">
                    {byZone[z].map((f) =>
                      f.id === flag.id ? (
                        <div key={f.id} className="flex w-full items-center justify-between rounded-sm hud-chip-active px-3 py-2 text-left text-xs">
                          <span className="hud-text">{f.label}</span>
                          <span className="font-mono text-[10px] hud-text-accent">current</span>
                        </div>
                      ) : (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => actions.fastTravel(f.id)}
                          className="flex w-full items-center justify-between rounded-sm hud-btn-default px-3 py-2 text-left text-xs"
                        >
                          <span>{f.label}</span>
                          <span className="font-mono text-[10px] hud-text-muted">travel</span>
                        </button>
                      )
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* LEAVE */}
        <button
          type="button"
          onClick={() => actions.closeFlagMenu()}
          className="mt-4 w-full rounded-sm hud-btn-default px-3 py-2.5 text-sm font-semibold"
        >
          Leave
        </button>

        {/* Camp & Progression (collapsible) — preserves existing features */}
        <div className="mt-4">
          <button
            type="button"
            onClick={() => setMoreOpen((v) => !v)}
            className="flex w-full items-center justify-between rounded-sm hud-card px-3 py-2 text-xs hud-text-secondary"
          >
            <span className="flex items-center gap-2"><Tent className="h-3.5 w-3.5" /> Camp & Progression</span>
            <ChevronDown className={`h-3.5 w-3.5 transition-transform ${moreOpen ? "rotate-180" : ""}`} />
          </button>
          {moreOpen && (
            <div className="mt-2 space-y-2">
              <div className="flex items-center gap-2 font-mono text-[11px] hud-text-accent">
                <Sparkles className="h-3.5 w-3.5" /> {s.upgradePoints} upgrade points
              </div>

              <button
                type="button"
                onClick={() => actions.rest()}
                className="flex w-full items-center justify-center gap-2 rounded-sm hud-btn-primary px-3 py-2.5 text-sm font-semibold"
              >
                <Heart className="h-4 w-4" /> Rest — restore HP & restock
              </button>

              <button
                type="button"
                onClick={() => actions.openCamp(flag.id)}
                disabled={s.party.recruited.length === 0}
                className="flex w-full items-center justify-center gap-2 rounded-sm border border-violet-500/50 hud-surface-50 px-3 py-2.5 text-sm font-semibold text-violet-100 hover:bg-violet-500/25 disabled:opacity-40"
              >
                <Tent className="h-4 w-4" /> Make Camp — talk to the crew
              </button>
              {s.party.recruited.length === 0 && (
                <p className="text-xs text-neutral-400/60">Recruit a companion before you can make camp together.</p>
              )}

              <button
                type="button"
                onClick={() => actions.openProgression()}
                className="flex w-full items-center justify-center gap-2 rounded-sm hud-btn-warning px-3 py-2.5 text-sm font-semibold"
              >
                <User className="h-4 w-4" /> Character Progression
              </button>

              {/* Upgrades / Perks */}
              <div className="mt-1">
                <div className="flex gap-1">
                  <button type="button" onClick={() => setTab("upgrades")} className={`rounded-sm hud-card px-3 py-1 font-mono text-[10px] uppercase tracking-wider ${tab === "upgrades" ? "hud-chip-active" : "hud-chip-default"}`}>Upgrades</button>
                  <button type="button" onClick={() => setTab("perks")} className={`rounded-sm border border-violet-500/30 px-3 py-1 font-mono text-[10px] uppercase tracking-wider ${tab === "perks" ? "bg-violet-500/20 text-violet-100" : "text-violet-300/60"}`}>Perks</button>
                </div>
                {tab === "perks" ? <PerksTab /> : (
                <div className="mt-1.5 space-y-2">
                  {s.party.active.map((id) => {
                    const def = CHARACTERS[id];
                    if (!def) return null;
                    return (
                      <div key={`stat-${id}`} className="rounded-sm hud-card p-2">
                        <div className="text-xs font-semibold hud-text">{def.name}</div>
                        <div className="mt-1 flex flex-wrap gap-1.5">
                          {STAT_KEYS.map(([key, label]) => (
                            <button
                              key={key}
                              type="button"
                              disabled={s.upgradePoints < 1}
                              onClick={() => actions.spendUpgrade({ charId: id, kind: "stat", stat: key })}
                              className="flex items-center gap-1 rounded-sm hud-btn-primary px-2 py-1 text-[11px] disabled:opacity-40"
                            >
                              <Plus className="h-3 w-3" /> {label} {effectiveStat(s, id, key)}
                            </button>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                  {s.party.recruited.map((id) => {
                    const def = CHARACTERS[id];
                    if (!def || def.required) return null;
                    const tier = s.upgrades[id]?.tier || 0;
                    const maxed = tier >= MAX_TIER;
                    const cost = maxed ? null : TIER_COST[tier];
                    const canAfford = !maxed && s.upgradePoints >= cost;
                    return (
                      <div key={`tier-${id}`} className="rounded-sm hud-card p-2">
                        <div className="flex items-center justify-between">
                          <div className="text-xs font-semibold hud-text">{def.name}</div>
                          <div className="font-mono text-[10px] hud-text-accent">Tier {tier}</div>
                        </div>
                        <div className="mt-0.5 text-[10px] text-neutral-400/70">{def.ability.name}</div>
                        <button
                          type="button"
                          disabled={!canAfford}
                          onClick={() => actions.spendUpgrade({ charId: id, kind: "tier" })}
                          className="mt-1.5 flex w-full items-center justify-center gap-1 rounded-sm hud-btn-primary px-2 py-1.5 text-[11px] disabled:opacity-40"
                        >
                          {maxed ? "Tier maxed" : (
                            <span className="flex items-center gap-1">
                              <Sparkles className="h-3 w-3" /> Upgrade · {cost} pts
                            </span>
                          )}
                        </button>
                      </div>
                    );
                  })}
                  {s.party.recruited.length === 0 && (
                    <p className="text-[11px] text-neutral-400/60">No companions recruited yet.</p>
                  )}
                </div>
                )}
              </div>
            </div>
          )}
        </div>

        <p className="mt-3 text-center font-mono text-[10px] text-neutral-400/50">Esc — close</p>
      </div>
    </div>
  );
}
// Desktop keybinds — categorized, read-only reference. No rebind system exists
// yet, so rows show the current bound key as-is. Positions/keys pulled from the
// live HUD key handlers (CombatHUD, MapChip, PauseMenu, TouchControls, etc.).
import { SectionLabel } from "./controls";

const GROUPS = [
  {
    label: "Exploration",
    binds: [
      { action: "Move", key: "W A S D" },
      { action: "Camera look", key: "Mouse" },
      { action: "Run", key: "Shift" },
      { action: "Interact", key: "E" },
    ],
  },
  {
    label: "Combat",
    binds: [
      { action: "Attack (basic)", key: "F" },
      { action: "Special", key: "Q" },
      { action: "Dodge", key: "Space" },
      { action: "Parry", key: "E" },
      { action: "Jump (shockwave)", key: "R / Space" },
      { action: "Free Aim", key: "C" },
      { action: "Flow action", key: "V" },
      { action: "Inclination", key: "Z" },
      { action: "End turn", key: "X" },
    ],
  },
  {
    label: "Menus",
    binds: [
      { action: "Map", key: "M" },
      { action: "Pause / Settings", key: "Esc" },
      { action: "Journal", key: "HUD chip" },
      { action: "Pack", key: "HUD chip" },
      { action: "Party", key: "HUD chip" },
      { action: "Camp", key: "Flag menu → Make Camp" },
    ],
  },
];

export default function KeybindsTab() {
  return (
    <div>
      {GROUPS.map((g) => (
        <div key={g.label}>
          <SectionLabel>{g.label}</SectionLabel>
          <div className="space-y-1">
            {g.binds.map((b) => (
              <div
                key={b.action}
                className="flex items-center justify-between rounded-sm border border-teal-800/40 bg-black/30 px-3 py-2"
              >
                <span className="text-xs text-teal-100">{b.action}</span>
                <span className="font-mono text-[11px] text-cyan-200">{b.key}</span>
              </div>
            ))}
          </div>
        </div>
      ))}
      <p className="mt-3 text-[10px] leading-snug text-neutral-400/60">
        Read-only reference. Journal, Pack, and Party are HUD-chip toggles (no key yet); full rebinding is on the roadmap.
      </p>
    </div>
  );
}
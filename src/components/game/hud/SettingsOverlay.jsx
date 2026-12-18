// Settings overlay shell — card-based sections with a responsive wrapping
// tab grid (no sidebar). Opened from the title screen and the pause menu via
// openSettings(); closing returns to whatever was underneath. Esc closes.
import { useEffect, useState } from "react";
import { X, RotateCcw, Check, Settings as SettingsIcon, Gamepad, Monitor, Volume2, Accessibility, Languages, Keyboard, User } from "lucide-react";
import { useSettingsOpen, settingsActions, closeSettings } from "@/game/settings";
import { useBackButton } from "@/game/backNav";
import { PANEL } from "./hudKit";
import GameplayTab from "./settings/GameplayTab";
import DisplayTab from "./settings/DisplayTab";
import AudioTab from "./settings/AudioTab";
import AccessibilityTab from "./settings/AccessibilityTab";
import LanguageTab from "./settings/LanguageTab";
import ControlsTab from "./settings/ControlsTab";
import AccountTab from "./settings/AccountTab";

const TABS = [
  { id: "gameplay", label: "Gameplay", icon: Gamepad },
  { id: "display", label: "Display", icon: Monitor },
  { id: "audio", label: "Audio", icon: Volume2 },
  { id: "accessibility", label: "Access", icon: Accessibility },
  { id: "language", label: "Language", icon: Languages },
  { id: "controls", label: "Controls", icon: Keyboard },
  { id: "account", label: "Account", icon: User },
];

export default function SettingsOverlay() {
  const open = useSettingsOpen();
  const [tab, setTab] = useState("gameplay");

  useBackButton(open, closeSettings);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.code === "Escape") closeSettings();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  if (!open) return null;

  return (
    <div
      className="absolute inset-0 z-40 flex items-center justify-center bg-black/80 backdrop-blur-sm pointer-events-auto"
      style={{
        paddingTop: "calc(0.5rem + env(safe-area-inset-top))",
        paddingBottom: "calc(0.5rem + env(safe-area-inset-bottom))",
        paddingLeft: "calc(0.5rem + env(safe-area-inset-left))",
        paddingRight: "calc(0.5rem + env(safe-area-inset-right))",
      }}
    >
      <div className={`flex h-full max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden ${PANEL}`}>
        {/* header */}
        <div className="flex items-center justify-between border-b hud-divider px-4 py-3">
          <div className="flex items-center gap-2">
            <SettingsIcon className="h-4 w-4 hud-text-secondary" />
            <h2 className="font-mono text-sm tracking-[0.3em] hud-text">SETTINGS</h2>
          </div>
          <button
            type="button"
            onClick={closeSettings}
            className="inline-flex items-center justify-center hud-text-secondary transition-opacity hover:opacity-80"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* tab bar — wrapping grid, works on all screen sizes */}
        <nav className="grid grid-cols-4 gap-1 border-b hud-divider p-2 lg:grid-cols-7">
          {TABS.map((t) => (
            <TabButton key={t.id} t={t} active={tab === t.id} onClick={() => setTab(t.id)} />
          ))}
        </nav>

        {/* content */}
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-3">
          {tab === "gameplay" && <GameplayTab />}
          {tab === "display" && <DisplayTab />}
          {tab === "audio" && <AudioTab />}
          {tab === "accessibility" && <AccessibilityTab />}
          {tab === "language" && <LanguageTab />}
          {tab === "controls" && <ControlsTab />}
          {tab === "account" && <AccountTab />}
        </div>

        {/* footer */}
        <div className="flex items-center justify-between border-t hud-divider px-4 py-3">
          <button
            type="button"
            onClick={() => settingsActions.reset()}
            className="flex items-center gap-1.5 rounded-sm hud-btn-default px-3 py-2 text-xs"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset to defaults
          </button>
          <button
            type="button"
            onClick={closeSettings}
            className="flex items-center gap-1.5 rounded-sm hud-btn-solid px-4 py-2 text-sm font-semibold"
          >
            <Check className="h-3.5 w-3.5" /> Done
          </button>
        </div>
      </div>
    </div>
  );
}

function TabButton({ t, active, onClick }) {
  const Icon = t.icon;
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex flex-col items-center justify-center gap-1 rounded-sm border px-1 py-2 font-mono text-[10px] uppercase tracking-wider transition-colors lg:flex-row lg:gap-1.5 lg:px-2 ${
        active
          ? "hud-chip-active hud-surface-50"
          : "border-transparent hud-text-muted hover:opacity-80"
      }`}
    >
      <Icon className="h-4 w-4 shrink-0" />
      {t.label}
    </button>
  );
}
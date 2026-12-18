// Controls shell: three sub-tabs (Keybinds / Touch / Controller) under the
// existing Settings -> Controls entry. Sub-tab styling mirrors the top-level
// Settings tab language.
import { useState } from "react";
import { Keyboard, Smartphone, Gamepad2 } from "lucide-react";
import KeybindsTab from "./KeybindsTab";
import TouchLayoutTab from "./TouchLayoutTab";
import ControllerTab from "./ControllerTab";

const SUBTABS = [
  { id: "keybinds", label: "Keybinds", icon: Keyboard },
  { id: "touch", label: "Touch", icon: Smartphone },
  { id: "controller", label: "Controller", icon: Gamepad2 },
];

export default function ControlsTab() {
  const [sub, setSub] = useState("keybinds");
  return (
    <div>
      <div className="mb-3 flex gap-1">
        {SUBTABS.map((t) => {
          const Icon = t.icon;
          const active = sub === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setSub(t.id)}
              className={`flex flex-1 items-center justify-center gap-1.5 rounded-sm border px-2 py-2 font-mono text-[10px] uppercase tracking-wider transition-colors ${
                active
                  ? "border-teal-400/50 bg-teal-500/20 text-teal-100"
                  : "border-transparent text-teal-300/60 hover:text-teal-100"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>
      {sub === "keybinds" && <KeybindsTab />}
      {sub === "touch" && <TouchLayoutTab />}
      {sub === "controller" && <ControllerTab />}
    </div>
  );
}
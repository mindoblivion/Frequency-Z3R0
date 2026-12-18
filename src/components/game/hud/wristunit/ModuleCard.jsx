// Single module entry — name, type, description, installation status, required
// UI tier, and an Install/Remove action button. Three visual forms:
//   installed — corner brackets + glowing left accent bar ("mounted in slot")
//   available — thin-border cut-corner card ("open slot")
//   locked    — dimmed corner brackets with lock icon ("sealed slot")
// Tiny technical markings (HW-/SW- tier code) reinforce the hardware feel.
// The Install/Remove buttons call store actions — the future gameplay-effect
// hook. No effects are implemented here; the store action only tracks state.
import { Cpu, Code, Lock, Check, Download, Trash2 } from "lucide-react";
import { actions } from "@/game/store";
import { canInstallModule } from "@/game/modules";
import { CUT_SM } from "../hudKit";

const TYPE_ICON = { hardware: Cpu, software: Code };

export default function ModuleCard({ module, installed, uiTier, onInstall }) {
  const meetsTier = canInstallModule(uiTier, module.id);
  const locked = !installed && !meetsTier;
  const TypeIcon = TYPE_ICON[module.type] || Cpu;
  const typeCode = module.type === "hardware" ? "HW" : "SW";

  // ── Installed: corner brackets + left accent bar ──
  if (installed) {
    return (
      <div className="relative hud-bracket p-2.5 pl-3.5">
        <div
          className="absolute left-0 top-0 bottom-0 w-0.5"
          style={{ background: "var(--hud-accent-primary)", boxShadow: "0 0 4px var(--hud-accent-primary)" }}
        />
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <TypeIcon className="h-3.5 w-3.5 hud-text-accent shrink-0" />
            <span className="font-mono text-xs font-semibold hud-text truncate">{module.name}</span>
          </div>
          <span className="inline-flex items-center gap-0.5 font-mono text-[8px] uppercase tracking-wider hud-text-accent shrink-0">
            <Check className="h-3 w-3" /> Active
          </span>
        </div>
        <p className="mt-1 text-[11px] leading-snug hud-text-secondary">{module.description}</p>
        <div className="mt-2 flex items-center justify-between">
          <span className="font-mono text-[8px] uppercase tracking-wider hud-text-muted">
            {typeCode}-{module.requiredUiTier}0 // INSTALLED
          </span>
          <button
            type="button"
            onClick={() => actions.uninstallModule(module.id)}
            className="hud-btn-default px-2 py-1 text-[10px] inline-flex items-center gap-1"
          >
            <Trash2 className="h-3 w-3" /> Remove
          </button>
        </div>
      </div>
    );
  }

  // ── Locked: dimmed corner brackets, no button ──
  if (locked) {
    return (
      <div className="relative hud-bracket p-2.5 opacity-50">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <TypeIcon className="h-3.5 w-3.5 hud-text-muted shrink-0" />
            <span className="font-mono text-xs font-semibold hud-text-muted truncate">{module.name}</span>
          </div>
          <Lock className="h-3.5 w-3.5 hud-text-warning shrink-0" />
        </div>
        <p className="mt-1 text-[11px] leading-snug hud-text-muted">{module.description}</p>
        <div className="mt-2">
          <span className="inline-flex items-center gap-0.5 font-mono text-[8px] uppercase tracking-wider hud-text-warning">
            <Lock className="h-2.5 w-2.5" /> Requires Mk {module.requiredUiTier}
          </span>
        </div>
      </div>
    );
  }

  // ── Available: thin-border cut-corner card ──
  return (
    <div className={`p-2.5 hud-card ${CUT_SM}`}>
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <TypeIcon className="h-3.5 w-3.5 hud-text-accent shrink-0" />
          <span className="font-mono text-xs font-semibold hud-text truncate">{module.name}</span>
        </div>
        <span className="font-mono text-[8px] uppercase tracking-wider hud-text-muted shrink-0">
          {typeCode}-{module.requiredUiTier}0
        </span>
      </div>
      <p className="mt-1 text-[11px] leading-snug hud-text-secondary">{module.description}</p>
      <div className="mt-2 flex items-center justify-between">
        <span className="inline-flex items-center gap-0.5 font-mono text-[9px] uppercase tracking-wider hud-text-muted">
          Requires Mk {module.requiredUiTier}
        </span>
        <button
          type="button"
          onClick={() => onInstall?.(module)}
          className="hud-btn-primary px-2 py-1 text-[10px] inline-flex items-center gap-1"
        >
          <Download className="h-3 w-3" /> Install
        </button>
      </div>
    </div>
  );
}
// Groups modules by type (Hardware / Software). Sorts: installed first,
// then available, then locked. Shows an installed-count summary in the
// section header. Reads modules + uiTier from the store reactively.
import { useGameSelector } from "@/game/store";
import { canInstallModule, isModuleInstalled } from "@/game/modules";
import ModuleCard from "./ModuleCard";

export default function ModuleSection({ title, modules, icon: Icon, onInstall }) {
  const { installedIds, uiTier } = useGameSelector((s) => ({
    installedIds: s.modules,
    uiTier: s.uiTier,
  }));

  const sorted = [...modules].sort((a, b) => {
    const aInst = isModuleInstalled(installedIds, a.id);
    const bInst = isModuleInstalled(installedIds, b.id);
    const aLock = !canInstallModule(uiTier, a.id);
    const bLock = !canInstallModule(uiTier, b.id);
    const aRank = aInst ? 0 : aLock ? 2 : 1;
    const bRank = bInst ? 0 : bLock ? 2 : 1;
    return aRank - bRank;
  });

  const installedCount = modules.filter((m) => isModuleInstalled(installedIds, m.id)).length;

  return (
    <div className="mt-4">
      <div className="flex items-center gap-2">
        <Icon className="h-3 w-3 hud-text-accent shrink-0" />
        <h3 className="font-mono text-[10px] uppercase tracking-[0.2em] hud-text">{title}</h3>
        <div className="flex-1 hud-line-h" />
        <span className="font-mono text-[8px] uppercase tracking-wider hud-text-muted">
          {installedCount}/{modules.length}
        </span>
      </div>
      <div className="mt-2 space-y-1.5">
        {sorted.map((m) => (
          <ModuleCard
            key={m.id}
            module={m}
            installed={isModuleInstalled(installedIds, m.id)}
            uiTier={uiTier}
            onInstall={onInstall}
          />
        ))}
      </div>
    </div>
  );
}
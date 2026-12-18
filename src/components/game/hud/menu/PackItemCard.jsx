// One Pack inventory card: compact row (icon, name, ×qty, type, Use) with the
// item's short description and effect stats revealed on hover — tap-to-toggle
// on touch devices, where hover isn't available. Owns its consumable
// target-picker state. Presentation only.
import { useState } from "react";
import { ChevronDown, Info } from "lucide-react";
import { actions } from "@/game/store";
import { ITEMS, canUseItem, getConsumableIcon, needsTargetPicker, resolveConsumableEffect } from "@/game/items";
import { IS_TOUCH } from "@/game/input";
import ConsumableIcon from "@/components/game/hud/ConsumableIcon";
import ConsumableExploreTargets from "./ConsumableExploreTargets";

const TYPE_TINT = {
  consumable: "text-lime-300/80",
  quest: "text-cyan-300/80",
  misc: "text-neutral-300/60",
};

// Human-readable effect summary from the item's consumable descriptor.
// Null for items with no mechanical effect (quest/misc flavor items).
function statLine(def) {
  const res = resolveConsumableEffect(def);
  if (res.ok) {
    let line = null;
    if (res.effect === "survival") {
      const parts = [];
      if (res.hunger) parts.push(`Hunger ${res.hunger < 0 ? "−" : "+"}${Math.abs(res.hunger)}`);
      if (res.radiation) parts.push(`Rads ${res.radiation < 0 ? "−" : "+"}${Math.abs(res.radiation)}`);
      line = parts.join(" · ");
    } else if (res.effect === "hp") {
      line = `Restores ${Math.round(res.healPct * 100)}% of max HP`;
    } else if (res.effect === "revive") {
      line = `Revives a downed ally at ${Math.round(res.healPct * 100)}% HP`;
    }
    if (line && def.consumable && !def.consumable.explore) line += " · Combat only";
    return line;
  }
  if (def?.type === "quest") return "Story item — opens doors in conversation";
  if (def?.type === "misc") return "Salvage — no use yet";
  return null;
}

export default function PackItemCard({ stack }) {
  const [open, setOpen] = useState(false);
  const [targeting, setTargeting] = useState(false);
  const def = ITEMS[stack.id] || {};
  const usable = canUseItem(def, "explore");
  const needsPicker = usable && needsTargetPicker(def);
  const stats = statLine(def);

  const handleUse = (e) => {
    e.stopPropagation(); // don't toggle the touch info panel on Use
    if (needsPicker) setTargeting((t) => !t);
    else actions.useItem(stack.id);
  };

  return (
    <div
      className={`group rounded-sm border border-teal-900/60 bg-black/40 p-2 transition-colors hover:border-teal-700/60 ${open ? "border-teal-700/60" : ""}`}
      onClick={IS_TOUCH ? () => setOpen((o) => !o) : undefined}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 font-mono text-xs font-semibold text-teal-200">
          {getConsumableIcon(def) && <ConsumableIcon name={getConsumableIcon(def)} className="h-3.5 w-3.5 text-lime-300/80" />}
          {stack.name}
          <span className="ml-1 text-neutral-300/70">×{stack.quantity}</span>
          {def.type && (
            <span className={`ml-2 font-mono text-[9px] uppercase tracking-[0.2em] ${TYPE_TINT[def.type] || TYPE_TINT.misc}`}>
              {def.type}
            </span>
          )}
        </div>
        <div className="flex items-center gap-1.5">
          {IS_TOUCH && (
            <ChevronDown className={`h-3.5 w-3.5 text-teal-300/50 transition-transform ${open ? "rotate-180" : ""}`} />
          )}
          {!IS_TOUCH && (
            <Info className="h-3 w-3 text-teal-300/0 transition-colors group-hover:text-teal-300/60" />
          )}
          {usable && (
            <button
              type="button"
              onClick={handleUse}
              className="rounded-sm border border-lime-500/40 bg-lime-500/10 px-2.5 py-1 font-mono text-[10px] uppercase tracking-wide text-lime-200 transition-colors hover:bg-lime-500/20"
            >
              {targeting ? "Close" : "Use"}
            </button>
          )}
        </div>
      </div>
      {/* Hover-revealed details (desktop); tap-toggled on touch */}
      <div className={`${IS_TOUCH ? (open ? "block" : "hidden") : "hidden group-hover:block"}`}>
        <div className="mt-1.5 border-t border-teal-900/50 pt-1.5 text-[11px] leading-snug text-neutral-300/70">
          {def.description}
        </div>
        {stats && (
          <div className="mt-1 font-mono text-[9px] uppercase tracking-[0.2em] hud-text-accent">{stats}</div>
        )}
      </div>
      {targeting && needsPicker && (
        <ConsumableExploreTargets itemId={stack.id} onDone={() => setTargeting(false)} />
      )}
    </div>
  );
}
// Shared HUD kit — one cohesive cybernetic visual language for the Wrist Unit.
// Small HUD elements use corner brackets (.hud-bracket) instead of full
// rectangles; floating text (.hud-floating) has no panel at all, just a
// readability shadow. Full-screen overlays keep .hud-panel (with bevel/recess
// depth). All visual properties are controlled by CSS variables from the
// Wrist Unit UI tier tokens (see uiTiers.js / uiTheme.js).
import { ChevronDown } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

// Angular "cut-corner" clip shapes for panels and chips.
export const CUT_SM = "[clip-path:polygon(0_0,calc(100%_-_7px)_0,100%_7px,100%_100%,0_100%)]";
export const CUT_LG =
  "[clip-path:polygon(0_0,calc(100%_-_10px)_0,100%_10px,100%_100%,10px_100%,0_calc(100%_-_10px))]";

// Panel: beveled/recessed surface with noise + scanlines + border + blur.
// Used for full-screen overlays (Menu, Flag, Map, Progression, Settings, etc.)
export const PANEL = `hud-panel ${CUT_LG}`;

// Bracket: L-shaped corner marks, translucent surface, no full border.
// Used for small HUD elements (chips, buttons, toasts).
export const BRACKET = `hud-bracket`;

export function HudChip({ icon: Icon, label, badge, open = false, chevron = true, onToggle, onClick, className = "" }) {
  return (
    <button
      type="button"
      onClick={onToggle || onClick}
      className={`hud-bracket pointer-events-auto flex items-center justify-center gap-1.5 px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-wider transition-colors ${
        open ? "hud-chip-active" : "hud-chip-default"
      } ${className}`}
    >
      {Icon && <Icon className="h-3.5 w-3.5 shrink-0" />}
      {label && <span>{label}</span>}
      {badge != null && badge !== false && (
        <span className="hud-badge rounded-sm px-1 text-[9px]">{badge}</span>
      )}
      {chevron && <ChevronDown className={`h-3 w-3 shrink-0 transition-transform ${open ? "rotate-180" : ""}`} />}
    </button>
  );
}

// Consistent animated open/close for every collapsible panel.
export function HudCollapse({ open, className = "", children }) {
  return (
    <div className={className}>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.16, ease: "easeOut" }}
            className="z-10"
          >
            {children}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// Labeled progress bar with segmented indicator overlay and warning state.
// Fill is a CSS variable reference so the bar color evolves with the tier.
export function HudBar({ label, value, max = 100, fill, warn = false }) {
  const pct = Math.max(0, Math.min(100, (value / max) * 100));
  const color = warn ? "var(--hud-accent-warning)" : fill;
  return (
    <div>
      <div className={`flex justify-between font-mono text-[9px] uppercase tracking-wider ${warn ? "hud-text-warning" : "hud-text-secondary"}`}>
        <span>{label}</span>
        <span>{Math.round(value)}</span>
      </div>
      <div className="hud-bar-track hud-bar-segmented mt-0.5 h-1.5 overflow-hidden rounded-sm">
        <div className="h-full rounded-sm transition-[width] duration-200" style={{ width: `${pct}%`, background: color, boxShadow: `0 0 4px ${color}` }} />
      </div>
    </div>
  );
}
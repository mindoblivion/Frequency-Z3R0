// ═══════════════════════════════════════════════════════════════════
// WRIST UNIT THEME HOOK
// ═══════════════════════════════════════════════════════════════════
//
// React hook that provides the current Wrist Unit UI tier and resolved
// visual tokens to HUD components. Components call useUITheme() to get
// their visual properties — the store is the single source of truth for
// the current tier, and resolveTokens() merges the base design with any
// per-tier overrides.
//
// For now, all tiers return the same tokens (the current visual design).
// When per-tier visual changes are implemented, only the token overrides
// in uiTiers.js need to change — components already wired to useUITheme()
// will pick up the new tokens automatically.
//
// Usage:
//   const { tier, tokens, tierInfo } = useUITheme();
//   // tokens.panel.borderColor, tokens.accent.primary, etc.
import { useMemo } from "react";
import { useGameSelector } from "@/game/store";
import { resolveTokens, getTierInfo, DEFAULT_UI_TIER } from "@/game/uiTiers";

export function useUITheme() {
  const tier = useGameSelector((s) => s.uiTier ?? DEFAULT_UI_TIER);
  const tokens = useMemo(() => resolveTokens(tier), [tier]);
  const tierInfo = useMemo(() => getTierInfo(tier), [tier]);
  return { tier, tokens, tierInfo };
}
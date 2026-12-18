// ═══════════════════════════════════════════════════════════════════
// WRIST UNIT UI TIER SYSTEM
// ═══════════════════════════════════════════════════════════════════
//
// The entire exploration HUD is one unified "Wrist Unit" — the cyborg's
// diegetic wrist-mounted interface. Its visual sophistication evolves
// through five tiers (Mk I–V) as the cyborg installs upgrades found in
// the wasteland.
//
// Component POSITIONS, FUNCTIONALITY, STATE, and GAMEPLAY LOGIC are stable
// across all tiers. Only TEXTURES, BORDERS, TYPOGRAPHY, EFFECTS, ANIMATIONS,
// MATERIALS, and VISUAL SOPHISTICATION change between tiers.
//
// This module is pure data (no React). Components consume tokens via the
// useUITheme() hook (see uiTheme.js). Each tier defines token overrides on
// top of BASE_TOKENS; resolveTokens() merges them. For now, all tiers
// share the same tokens (the current visual design) — the architecture is
// in place for future per-tier visual differentiation.

export const DEFAULT_UI_TIER = 1;
export const MAX_UI_TIER = 5;

// ── Base visual tokens ─────────────────────────────────────────────
// The current HUD design. Every tier inherits these and can override
// individual tokens to evolve the look without touching component code.
const BASE_TOKENS = {
  // Panel surface treatment
  panel: {
    surface: "#0a1412", // base background color
    surfaceAlpha: 0.9, // opacity (translucency)
    borderColor: "rgba(20, 184, 166, 0.5)", // illuminated border color
    borderWidth: 1,
    blur: "md", // backdrop-blur level: none | sm | md | lg
    texture: "noise", // surface texture: none | noise | scanlines | holographic
    glowColor: null, // border glow color (null = no glow)
    glowIntensity: 0, // 0–1, how strongly the border glows
    shadowColor: "rgba(0, 0, 0, 0.55)", // drop shadow color
    shadowBlur: 12, // drop shadow blur radius (px)
    cornerClip: "sm", // cut-corner clip variant: none | sm | lg
  },
  // Accent / status colors
  accent: {
    primary: "#39d0c0", // teal — primary HUD accent
    secondary: "#0d9488", // darker teal — secondary
    warning: "#f5b83d", // amber — warnings (low HP, etc.)
    danger: "#e05a4e", // red — danger (combat, strike)
    highlight: "#67e8f9", // cyan — highlights, active states
  },
  // Typography scale
  typography: {
    fontFamily: "mono", // font family: mono | heading | body | display
    heading: { size: 10, weight: 700, tracking: "0.15em", case: "upper" },
    body: { size: 10, weight: 400, leading: "snug" },
    micro: { size: 8, weight: 400, tracking: "0.25em", case: "upper" },
  },
  // Visual effects
  effects: {
    noise: true, // worn noise texture overlay
    scanlines: false, // CRT scanline overlay
    flicker: false, // subtle screen flicker
    holographic: false, // holographic shimmer
    animationSpeed: 1, // transition/animation speed multiplier
    transitionEasing: "easeOut", // default easing for panel transitions
  },
  // Material quality / feel
  material: {
    type: "matte", // matte | brushed | holographic | crystalline
    reflectivity: 0, // 0–1, surface reflectivity
    wear: 0.3, // 0–1, how worn / industrial the surface looks
  },
  // Text colors — tier-dependent instrumentation readout colors
  text: {
    primary: "rgba(45, 212, 191, 0.95)",
    secondary: "rgba(45, 212, 191, 0.72)",
    muted: "rgba(20, 184, 166, 0.5)",
    accent: "rgba(103, 232, 249, 0.9)",
    warning: "rgba(245, 184, 61, 0.95)",
    danger: "rgba(224, 90, 78, 0.95)",
  },
};

// ── Tier definitions ───────────────────────────────────────────────
// Metadata (name, label, description) is shown in progression UIs.
// `tokens` overrides are EMPTY for now — all tiers look identical.
// Future visual evolution goes here: override any BASE_TOKENS section
// per tier (e.g., mk3.tokens.effects.scanlines = true).
export const UI_TIERS = {
  1: {
    id: 1,
    name: "Mk I",
    label: "Standard Issue",
    description: "Basic field-issue wrist unit. Functional, unadorned.",
    // Damaged but functional recovered cybernetic hardware: worn dark
    // materials, faint teal instrumentation, restrained glow, thin
    // technical borders, understated scanline display artifacts.
    tokens: {
      panel: {
        surfaceAlpha: 0.92,
        borderColor: "rgba(20, 184, 166, 0.45)",
        glowColor: "rgba(20, 184, 166, 0.1)",
        glowIntensity: 0.1,
        shadowBlur: 10,
      },
      effects: {
        scanlines: true,
      },
      material: {
        wear: 0.4,
      },
    },
  },
  2: {
    id: 2,
    name: "Mk II",
    label: "Reinforced",
    description: "Reinforced housing with improved signal shielding.",
    tokens: {},
  },
  3: {
    id: 3,
    name: "Mk III",
    label: "Enhanced",
    description: "Enhanced optics with clearer signal processing.",
    tokens: {},
  },
  4: {
    id: 4,
    name: "Mk IV",
    label: "Advanced",
    description: "Advanced interface with integrated diagnostic suite.",
    tokens: {},
  },
  5: {
    id: 5,
    name: "Mk V",
    label: "Prototype",
    description: "Experimental prototype. Pre-war technology fully awakened.",
    tokens: {},
  },
};

// Ordered list for UI display (tier selection, progression screens).
export const UI_TIER_LIST = Object.values(UI_TIERS);

// Shallow-merge per section — each section is a flat object, so a
// single-level merge is sufficient.
function mergeTokens(base, overrides) {
  if (!overrides || Object.keys(overrides).length === 0) return base;
  const result = { ...base };
  for (const key of Object.keys(overrides)) {
    result[key] = { ...(base[key] || {}), ...(overrides[key] || {}) };
  }
  return result;
}

// Resolve the full token set for a given tier (base + tier overrides).
export function resolveTokens(tierId) {
  const tier = UI_TIERS[tierId] || UI_TIERS[DEFAULT_UI_TIER];
  return mergeTokens(BASE_TOKENS, tier.tokens);
}

// Get tier metadata (name, label, description) without tokens.
export function getTierInfo(tierId) {
  return UI_TIERS[tierId] || UI_TIERS[DEFAULT_UI_TIER];
}

// Validate a tier value (integer 1–5).
export function isValidTier(tier) {
  return Number.isInteger(tier) && tier >= 1 && tier <= MAX_UI_TIER;
}

// ── CSS variable bridge ─────────────────────────────────────────────
// Convert resolved tokens to a CSS custom-property style object applied
// to the HUD root element. Components use classes that reference these
// variables, so the tier controls the visual appearance without any
// component-level logic changes.

const BLUR_MAP = { none: "0px", sm: "4px", md: "12px", lg: "24px" };

export function hexToRgb(hex) {
  const m = hex.match(/^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i);
  if (!m) return "10, 20, 18";
  return `${parseInt(m[1], 16)}, ${parseInt(m[2], 16)}, ${parseInt(m[3], 16)}`;
}

export function tokensToCssVars(tokens) {
  return {
    "--hud-surface-rgb": hexToRgb(tokens.panel.surface),
    "--hud-surface-alpha": tokens.panel.surfaceAlpha,
    "--hud-border-color": tokens.panel.borderColor,
    "--hud-border-width": `${tokens.panel.borderWidth}px`,
    "--hud-blur": BLUR_MAP[tokens.panel.blur] || "12px",
    "--hud-glow-color": tokens.panel.glowColor || "transparent",
    "--hud-shadow-color": tokens.panel.shadowColor || "transparent",
    "--hud-shadow-blur": `${tokens.panel.shadowBlur || 0}px`,
    "--hud-accent-primary": tokens.accent.primary,
    "--hud-accent-secondary": tokens.accent.secondary,
    "--hud-accent-warning": tokens.accent.warning,
    "--hud-accent-danger": tokens.accent.danger,
    "--hud-accent-highlight": tokens.accent.highlight,
    "--hud-text": tokens.text.primary,
    "--hud-text-secondary": tokens.text.secondary,
    "--hud-text-muted": tokens.text.muted,
    "--hud-text-accent": tokens.text.accent,
    "--hud-text-warning": tokens.text.warning,
    "--hud-text-danger": tokens.text.danger,
    "--hud-scanline-opacity": tokens.effects.scanlines ? "0.03" : "0",
    "--hud-wear": tokens.material.wear,
  };
}
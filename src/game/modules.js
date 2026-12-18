// ═══════════════════════════════════════════════════════════════════
// WRIST UNIT INSTALLED-MODULE REGISTRY
// ═══════════════════════════════════════════════════════════════════
//
// A SEPARATE progression axis from the visual UI tier (Mk I–V, see
// uiTiers.js). The UI tier controls how the Wrist Unit LOOKS; installed
// modules control what it CAN DO. The two are intentionally decoupled —
// a player can have Mk II hardware while still missing advanced
// software modules, or vice-versa.
//
// This file is pure data + helpers. No React, no gameplay effects, no
// visual changes — it establishes the reusable progression foundation.
// Gameplay systems will read from this registry via the store actions
// once features are built on top of it.
//
// Module shape:
//   id              — unique string identifier (used in save data)
//   name            — display name
//   description     — short flavor / functional description
//   type            — "hardware" | "software"
//   requiredUiTier  — minimum UI tier (1–5) the wrist unit must reach
//                     before this module can be installed
//   capabilities    — array of capability string keys this module
//                     unlocks (semantic; no gameplay effects wired yet)

export const MODULE_TYPES = {
  HARDWARE: "hardware",
  SOFTWARE: "software",
};

// Centralized capability registry — every capability key a module can unlock,
// as a named constant. Gameplay systems reference these (e.g.
// CAPABILITIES.SUSTAINED_SCAN) instead of raw strings so capability names are
// discoverable and typo-proof. This is the single source of truth for the
// capability API; the module definitions below use the same string values.
export const CAPABILITIES = {
  SUSTAINED_SCAN: "sustained_scan",
  LONG_RANGE_SCAN: "long_range_scan",
  DETAILED_VITALS: "detailed_vitals",
  RAD_FORECAST: "rad_forecast",
  CREW_COMM: "crew_comm",
  DECRYPT_CACHES: "decrypt_caches",
  ENEMY_IDENTIFICATION: "enemy_identification",
  WEAKNESS_PREVIEW: "weakness_preview",
  PATH_OVERLAY: "path_overlay",
  INTEL_STORAGE: "intel_storage",
  CAMP_REVIEW: "camp_review",
};

// ── Module definitions ──────────────────────────────────────────────
export const MODULES = {
  power_cell: {
    id: "power_cell",
    name: "Extended Power Cell",
    description: "Sustains wrist unit operations through high-demand scans.",
    type: "hardware",
    requiredUiTier: 1,
    capabilities: ["sustained_scan"],
  },
  signal_amp: {
    id: "signal_amp",
    name: "Signal Amplifier",
    description: "Boosts wrist unit signal range for distant detection.",
    type: "hardware",
    requiredUiTier: 2,
    capabilities: ["long_range_scan"],
  },
  bio_monitor: {
    id: "bio_monitor",
    name: "Biosign Monitor",
    description: "Tracks detailed vitals and radiation exposure in real time.",
    type: "hardware",
    requiredUiTier: 2,
    capabilities: ["detailed_vitals", "rad_forecast"],
  },
  comm_link: {
    id: "comm_link",
    name: "Comm Link",
    description: "Enables short-burst communication with recruited crew.",
    type: "hardware",
    requiredUiTier: 3,
    capabilities: ["crew_comm"],
  },
  encrypt_suite: {
    id: "encrypt_suite",
    name: "Encryption Suite",
    description: "Decrypts sealed data caches encountered in the field.",
    type: "software",
    requiredUiTier: 2,
    capabilities: ["decrypt_caches"],
  },
  threat_db: {
    id: "threat_db",
    name: "Threat Database",
    description: "Identifies enemy types and weakness patterns on contact.",
    type: "software",
    requiredUiTier: 3,
    capabilities: ["enemy_identification", "weakness_preview"],
  },
  nav_overlay: {
    id: "nav_overlay",
    name: "Navigation Overlay",
    description: "Projects enhanced pathfinding data onto the field map.",
    type: "software",
    requiredUiTier: 3,
    capabilities: ["path_overlay"],
  },
  data_archive: {
    id: "data_archive",
    name: "Data Archive",
    description: "Stores field-collected intel for later review at camp.",
    type: "software",
    requiredUiTier: 4,
    capabilities: ["intel_storage", "camp_review"],
  },
};

// Ordered list for UI display (module selection, progression screens).
export const MODULE_LIST = Object.values(MODULES);

// ── Helpers ─────────────────────────────────────────────────────────

// Lookup a module definition by ID. Returns null for unknown IDs.
export function getModule(id) {
  return MODULES[id] || null;
}

// Check whether a module is installed. `modules` is the array from
// save/progression state (array of installed module ID strings).
export function isModuleInstalled(modules, id) {
  return Array.isArray(modules) && modules.includes(id);
}

// Check whether a module CAN be installed given the current UI tier.
// Returns false for unknown module IDs.
export function canInstallModule(uiTier, id) {
  const mod = getModule(id);
  if (!mod) return false;
  return uiTier >= mod.requiredUiTier;
}

// List all installed module definitions (resolves IDs to their full
// definitions, filtering out any unknown IDs from older saves).
export function getInstalledModules(modules) {
  if (!Array.isArray(modules)) return [];
  return modules.map(getModule).filter(Boolean);
}

// Check whether a specific capability is unlocked via any installed module.
export function hasCapability(modules, capability) {
  if (!Array.isArray(modules)) return false;
  return getInstalledModules(modules).some((m) => m.capabilities.includes(capability));
}

// Return the set of all capabilities currently unlocked by the installed
// modules. Gameplay systems can use this to batch-check or enumerate active
// features without scanning the module registry themselves.
export function getUnlockedCapabilities(modules) {
  if (!Array.isArray(modules)) return new Set();
  return new Set(getInstalledModules(modules).flatMap((m) => m.capabilities));
}

// ── Save normalization ──────────────────────────────────────────────
// Ensures `modules` is always an array of strings. Existing saves
// without the field get an empty array (nothing installed) — fully
// backward-compatible. Unknown IDs are kept so re-adding a removed
// module to the registry later restores it from old saves.
export function normalizeModules(saved) {
  if (!Array.isArray(saved)) return [];
  return saved.filter((id) => typeof id === "string");
}
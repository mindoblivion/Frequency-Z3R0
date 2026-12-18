// Presentation-only combat impact feedback. A small ring buffer of short-lived
// visual events derived from existing combat signals (timing.flash, HP/Break
// changes, parry/dodge). This is NOT combat state — nothing reads it for
// gameplay; the combat engine, camera, figures, AP/Break/timing are untouched.
// Effects are brief, mobile-friendly, and self-cleaning.

export const impacts = []; // active impact events
export const vignette = { until: 0, born: 0, color: "#ffffff", intensity: 0 };
let _id = 0;

export function spawnImpact(type, x, z, opts = {}) {
  const now = Date.now();
  impacts.push({
    id: ++_id, type, x, z,
    mode: opts.mode ?? "ring", // "ring" (flat on ground) | "bill" (billboard flash)
    y: opts.y ?? (opts.mode === "bill" ? 1.2 : 0.06),
    born: now,
    ttl: opts.ttl ?? 360,
    color: opts.color ?? "#ffffff",
    scale: opts.scale ?? 1,
    intensity: opts.intensity ?? 1,
    stretch: opts.stretch ?? 1, // billboard x-stretch (dodge afterimage streak)
  });
  if (impacts.length > 36) impacts.shift(); // hard cap so a burst can't clutter
}

export function pulseVignette(color, intensity, ttl = 300) {
  const now = Date.now();
  vignette.born = now;
  vignette.until = now + ttl;
  vignette.color = color;
  vignette.intensity = intensity;
}

export function cullImpacts() {
  const now = Date.now();
  for (let i = impacts.length - 1; i >= 0; i--) {
    if (now - impacts[i].born > impacts[i].ttl) impacts.splice(i, 1);
  }
}

// Classify a timing.flash into an impact type using its kind + text. Returns
// null for events that need no fx (player damage is handled via HP drops for
// precise position).
export function classifyFlash(flash) {
  const t = flash.text || "";
  if (flash.kind === "good") {
    if (/weak point/i.test(t)) return "weakpoint";
    if (/break/i.test(t)) return "break";
    if (/parry|parries/i.test(t)) return "parry";
    if (/leaps/i.test(t)) return "dodge"; // jump over a shockwave
    if (/dodges/i.test(t)) return "dodge"; // clean single-target dodge
    if (/crit/i.test(t)) return "crit";
    if (/perfect/i.test(t)) return "perfect";
    return "hit";
  }
  if (flash.kind === "info") {
    if (/scans|exposes/i.test(t)) return "mark";
    if (/hits|lands|cut/i.test(t)) return "hit";
    return null;
  }
  if (flash.kind === "bad" && /shockwave/i.test(t)) return "aoe";
  return null;
}

// Emit the 3D + vignette effects for a flash-classified impact. Strength scales
// by type: normal < perfect < crit / weak-point; parry flashes blue + a counter
// impact on the enemy; AoE lays a broad ground ripple at the arena center.
export function emitImpact(type, ctx) {
  const { ex, ez, cx, cz, pos } = ctx;
  switch (type) {
    case "hit":
      spawnImpact("hit", ex, ez, { mode: "ring", color: "#ffd9a0", scale: 0.9, ttl: 320 });
      spawnImpact("hit", ex, ez, { mode: "bill", color: "#ffe6c0", scale: 0.8, ttl: 240, y: 1.2 });
      pulseVignette("#ffd9a0", 0.1, 220);
      break;
    case "perfect":
      spawnImpact("perfect", ex, ez, { mode: "ring", color: "#ffe6a0", scale: 1.2, ttl: 360 });
      spawnImpact("perfect", ex, ez, { mode: "bill", color: "#fff0c0", scale: 1.0, ttl: 280, y: 1.2, intensity: 1.2 });
      pulseVignette("#ffe6a0", 0.16, 260);
      break;
    case "crit":
      spawnImpact("crit", ex, ez, { mode: "ring", color: "#ff8a3a", scale: 1.5, ttl: 420 });
      spawnImpact("crit", ex, ez, { mode: "bill", color: "#ffb060", scale: 1.4, ttl: 360, y: 1.2, intensity: 1.4 });
      spawnImpact("crit", ex, ez, { mode: "bill", color: "#ffd080", scale: 0.9, ttl: 300, y: 1.6 });
      pulseVignette("#ff8a3a", 0.24, 320);
      break;
    case "weakpoint":
      spawnImpact("weakpoint", ex, ez, { mode: "bill", color: "#35e0d2", scale: 0.9, ttl: 520, y: 1.5, intensity: 1.5 });
      spawnImpact("weakpoint", ex, ez, { mode: "ring", color: "#35e0d2", scale: 1.3, ttl: 420 });
      pulseVignette("#35e0d2", 0.2, 300);
      break;
    case "break":
      spawnImpact("break", ex, ez, { mode: "ring", color: "#7fe0ff", scale: 1.6, ttl: 560, intensity: 1.3 });
      spawnImpact("break", ex, ez, { mode: "bill", color: "#aef0ff", scale: 1.2, ttl: 420, y: 1.2, intensity: 1.2 });
      pulseVignette("#7fe0ff", 0.28, 380);
      break;
    case "mark":
      spawnImpact("mark", ex, ez, { mode: "ring", color: "#9fd0e0", scale: 0.7, ttl: 300, intensity: 0.7 });
      break;
    case "parry": {
      const p = pos;
      spawnImpact("parry", p.x, p.z, { mode: "bill", color: "#9fe8ff", scale: 1.1, ttl: 380, y: 1.2, intensity: 1.2 });
      spawnImpact("parry", p.x, p.z, { mode: "ring", color: "#9fe8ff", scale: 1.0, ttl: 340 });
      // the counterattack lands on the enemy
      spawnImpact("counter", ex, ez, { mode: "ring", color: "#ffd9a0", scale: 0.9, ttl: 300 });
      spawnImpact("counter", ex, ez, { mode: "bill", color: "#ffe6c0", scale: 0.8, ttl: 240, y: 1.2 });
      pulseVignette("#9fe8ff", 0.2, 300);
      break;
    }
    case "dodge": {
      const p = pos;
      spawnImpact("dodge", p.x, p.z, { mode: "bill", color: "#cfe8ff", scale: 0.9, ttl: 360, y: 1.1, intensity: 0.9, stretch: 2.2 });
      pulseVignette("#cfe8ff", 0.12, 240);
      break;
    }
    case "aoe":
      spawnImpact("aoe", cx, cz, { mode: "ring", color: "#ff7a4a", scale: 2.4, ttl: 640, intensity: 1.1 });
      spawnImpact("aoe", cx, cz, { mode: "ring", color: "#ffa070", scale: 1.6, ttl: 520 });
      pulseVignette("#ff7a4a", 0.2, 300);
      break;
  }
}
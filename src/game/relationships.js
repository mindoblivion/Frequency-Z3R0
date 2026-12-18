// Relationship tracks — one per companion, rising via camp conversations and
// personal side quests. Pure helpers (no store import) so the store and combat
// engine can both call them without a circular dependency.
//
// Level is derived from points: 0→L1, 3→L2, 7→L3, 12→L4, 18→L5 (max).
// Inclination Attacks unlock at L5 for companions; the protagonist's unlocks
// when all three companions reach L3 (the crew's collective trust).

export const REL_THRESHOLDS = [0, 3, 7, 12, 18];
export const REL_MAX_POINTS = 18;
export const REL_MAX_LEVEL = 5;
export const PROTAGONIST_BLOOM_LEVEL = 3;

export function relLevel(points = 0) {
  let lvl = 1;
  for (let i = 0; i < REL_THRESHOLDS.length; i++) {
    if (points >= REL_THRESHOLDS[i]) lvl = i + 1;
  }
  return Math.min(lvl, REL_MAX_LEVEL);
}

// Level + progress to the next threshold (for meters).
export function relProgress(points = 0) {
  const level = relLevel(points);
  if (level >= REL_MAX_LEVEL) return { level, cur: points, need: REL_MAX_POINTS, maxed: true };
  const cur = points - REL_THRESHOLDS[level - 1];
  const need = REL_THRESHOLDS[level] - REL_THRESHOLDS[level - 1];
  return { level, cur, need, maxed: false };
}

export function isInclinationUnlocked(relationship = {}, charId) {
  if (charId === "player") return protagonistBloomUnlocked(relationship);
  return relLevel(relationship[charId] || 0) >= REL_MAX_LEVEL;
}

export function protagonistBloomUnlocked(relationship = {}) {
  return ["rook", "coil", "tessa"].every((c) => relLevel(relationship[c] || 0) >= PROTAGONIST_BLOOM_LEVEL);
}
// Resolve competing local save snapshots by timestamp.
// Older snapshots without a valid timestamp remain compatible (timestamp 0).
export function chooseNewestSave(firstSave, secondSave) {
  if (!firstSave) return secondSave || null;
  if (!secondSave) return firstSave;
  const firstTime = Number.isFinite(firstSave.savedAt) ? firstSave.savedAt : 0;
  const secondTime = Number.isFinite(secondSave.savedAt) ? secondSave.savedAt : 0;
  return firstTime > secondTime ? firstSave : secondSave;
}

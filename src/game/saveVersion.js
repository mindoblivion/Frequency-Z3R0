// Resolve competing local save snapshots by timestamp.
// Older snapshots without a valid timestamp remain compatible (timestamp 0).
export function chooseNewestSave(localSave, cloudSave) {
  if (!localSave) return cloudSave || null;
  if (!cloudSave) return localSave;
  const localTime = Number.isFinite(localSave.savedAt) ? localSave.savedAt : 0;
  const cloudTime = Number.isFinite(cloudSave.savedAt) ? cloudSave.savedAt : 0;
  return localTime > cloudTime ? localSave : cloudSave;
}

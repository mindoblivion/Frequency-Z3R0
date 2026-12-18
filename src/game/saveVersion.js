// Resolve local recovery copies against the authenticated cloud save.
// Older saves without a timestamp remain compatible (timestamp 0).
export function chooseNewestSave(localSave, cloudSave) {
  if (!localSave) return cloudSave || null;
  if (!cloudSave) return localSave;
  const localTime = Number.isFinite(localSave.savedAt) ? localSave.savedAt : 0;
  const cloudTime = Number.isFinite(cloudSave.savedAt) ? cloudSave.savedAt : 0;
  return localTime > cloudTime ? localSave : cloudSave;
}
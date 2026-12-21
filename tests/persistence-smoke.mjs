import assert from "node:assert/strict";
import { chooseNewestSave } from "../src/game/saveVersion.js";

// Saves are local-only since the auth scaffold was removed; saveVersion
// remains for choosing between timestamped local snapshots/legacy saves.
const older = { savedAt: 100, hp: 90 };
const newer = { savedAt: 200, hp: 40 };

assert.equal(chooseNewestSave(newer, older), newer, "newer local save must win");
assert.equal(chooseNewestSave(older, newer), newer, "newer save must win regardless of order");
assert.equal(chooseNewestSave(null, newer), newer, "only save must load");
assert.equal(chooseNewestSave(newer, null), newer, "only save must load");
assert.deepEqual(chooseNewestSave({ hp: 1 }, { hp: 2 }), { hp: 2 }, "legacy untimestamped saves remain compatible");
assert.equal(chooseNewestSave({ savedAt: "200", hp: 1 }, { savedAt: 100, hp: 2 }).hp, 2, "non-numeric timestamps must not outrank valid timestamps");
assert.equal(chooseNewestSave({ savedAt: 100, hp: 1 }, { savedAt: 100, hp: 2 }).hp, 2, "equal timestamps use the second candidate deterministically");
console.log("Persistence smoke passed: local-only save selection and legacy saves remain compatible.");

import assert from "node:assert/strict";
import { chooseNewestSave } from "../src/game/saveVersion.js";

const localNewer = { savedAt: 200, hp: 40 };
const cloudOlder = { savedAt: 100, hp: 90 };
const cloudNewer = { savedAt: 300, hp: 80 };

assert.equal(chooseNewestSave(localNewer, cloudOlder), localNewer, "newer local recovery must beat stale cloud data");
assert.equal(chooseNewestSave(localNewer, cloudNewer), cloudNewer, "newer cloud save must win");
assert.equal(chooseNewestSave(null, cloudNewer), cloudNewer, "cloud-only save must load");
assert.equal(chooseNewestSave(localNewer, null), localNewer, "local-only save must load");
assert.deepEqual(chooseNewestSave({ hp: 1 }, { hp: 2 }), { hp: 2 }, "legacy untimestamped saves remain compatible");
console.log("Persistence smoke passed: newest local/cloud save wins and legacy saves remain compatible.");
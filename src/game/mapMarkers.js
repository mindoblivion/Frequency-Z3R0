// Story-gated map markers. A marker listed here stays hidden on the map —
// even if physically walked past — until its predicate over existing
// flags/quest state is true. These reuse the EXACT flags that gate each
// location's dialogue/quest access elsewhere (dialogueData.js / quests.js);
// no new gating logic is invented.
import { ZONES } from "./world";

export const MARKER_GATES = {
  // Deep Archive entrance: the endgame terminal. Becomes the next destination
  // once "Subject Manifest" is complete (manifestRead) — the player has the
  // roster and the archive is where the truth is kept.
  "deep-archive": (s) => !!s.flags.manifestRead,
  // Choir wayshrine: relevant once the main quest has traced all three tones
  // (freqAll → "The Wayshrine Names") OR the Choir faction quest to sing the
  // missing names has been accepted (choirNamesTaken).
  "camp-shrine": (s) => !!(s.flags.freqAll || s.flags.choirNamesTaken),
  // The Cactus Bar: the bar's own dialogue entry keys on mainWireTaken (the
  // "Static in the Wires" notice says "ask at the bar").
  "town-bar": (s) => !!s.flags.mainWireTaken,
  // Free Company storage shed: Company property — appears once the Free
  // Company faction quest is complete (fcHighwayDone), reusing that gate.
  "fc-shed": (s) => !!s.flags.fcHighwayDone,
};

const LABELS = {};
for (const z of Object.values(ZONES)) for (const it of z.interactables) LABELS[it.id] = it.label;
export const markerLabel = (id) => LABELS[id] || id;
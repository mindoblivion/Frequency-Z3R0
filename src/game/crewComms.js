// Crew communication resolver — checks whether recruited companions have
// available quest-related dialogue options using existing camp dialogue trees
// and the dialogue engine's visibility checker. No new dialogue data; reuses
// the trees in campDialogues.js and the option visibility logic in dialogue.js.
import { getState } from "./store";
import { isOptionVisible } from "./dialogue";
import { getCampTree } from "./campDialogues";

const CREW_COMPANIONS = ["rook", "coil", "tessa"];

// Returns the character IDs of recruited companions with at least one visible
// quest-related dialogue option in their camp tree's entry node. "Quest-related"
// means the option is gated by flags/items (reqFlag, reqNoFlag, reqItem) —
// these are the options that advance or report companion quests.
export function getAvailableCrewComms() {
  const state = getState();
  const recruited = state.party?.recruited || [];
  const result = [];
  for (const charId of CREW_COMPANIONS) {
    if (!recruited.includes(charId)) continue;
    const tree = getCampTree(`camp-${charId}`);
    if (!tree) continue;
    const node = tree.nodes[tree.entry(state)];
    if (!node?.options) continue;
    const hasComm = node.options.some(
      (opt) => isOptionVisible(opt) && (opt.reqFlag || opt.reqNoFlag || opt.reqItem)
    );
    if (hasComm) result.push(charId);
  }
  return result;
}
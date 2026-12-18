// Dialogue engine — resolves trees, gates options behind stats, and applies
// reputation/flag side effects. UI-agnostic: combat and quest systems can
// call these same helpers.
import { getState, actions } from "./store";
import { DIALOGUES } from "./dialogueData";
import { hasCapability } from "./modules";

export function getTree(id) {
  return DIALOGUES[id];
}

// Picks the entry node for a tree based on current game state
// (e.g. terminal/guard react to faction reputation).
export function entryNode(id) {
  const tree = DIALOGUES[id];
  return tree.entry(getState());
}

// Gated options are hidden entirely until the requirement is met:
// req.stat → SPECIAL-lite stats, req.survival → hunger/radiation
// ("desperate" options), req.rep → minimum faction reputation,
// reqFlag / reqNoFlag → shared flag gates (quest state, kills, etc.),
// reqItem → requires an item stack in inventory (e.g. showing the roster).
export function isOptionVisible(opt) {
  if (!opt.req && !opt.reqFlag && !opt.reqNoFlag && !opt.reqItem && !opt.reqCapability) return true;
  const s = getState();
  if (opt.reqCapability && !hasCapability(s.modules, opt.reqCapability)) return false;
  if (opt.reqItem && !s.inventory.some((stack) => stack.id === opt.reqItem)) return false;
  if (opt.req) {
    if (opt.req.stat && s.stats[opt.req.stat] < opt.req.value) return false;
    if (opt.req.survival && s.survival[opt.req.survival] < opt.req.value) return false;
    if (opt.req.rep) {
      for (const [faction, min] of Object.entries(opt.req.rep)) {
        if (s.reputation[faction] < min) return false;
      }
    }
  }
  if (opt.reqFlag) {
    const keys = Array.isArray(opt.reqFlag) ? opt.reqFlag : [opt.reqFlag];
    if (!keys.every((k) => s.flags[k])) return false;
  }
  if (opt.reqNoFlag && s.flags[opt.reqNoFlag]) return false;
  if (opt.reqNoRecruit && s.party?.recruited?.includes(opt.reqNoRecruit)) return false;
  return true;
}

// Applies an option's effects and returns the next node id (or null to close).
export function applyOption(opt) {
  const { flags } = getState();
  if (opt.rep && !(opt.onceFlag && flags[opt.onceFlag])) {
    for (const [faction, delta] of Object.entries(opt.rep)) {
      actions.addReputation(faction, delta);
    }
  }
  if (opt.onceFlag && !flags[opt.onceFlag]) {
    actions.setFlag(opt.onceFlag);
  }
  if (opt.survival) {
    actions.adjustSurvival(opt.survival[0], opt.survival[1]);
  }
  if (opt.acceptQuest) actions.acceptQuest(opt.acceptQuest);
  if (opt.item) [].concat(opt.item).forEach((id) => actions.addItem(id));
  if (opt.travel) actions.travel(opt.travel[0], opt.travel[1]);
  if (opt.completeQuest) {
    [].concat(opt.completeQuest).forEach((id) => actions.completeQuest(id));
  }
  if (opt.ending) actions.setEndingPath(opt.ending);
  if (opt.recruit) actions.recruitCharacter(opt.recruit);
  if (opt.message) {
    actions.showMessage(opt.message);
  }
  return opt.next ?? null;
}
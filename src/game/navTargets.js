// Navigation Overlay destination resolver — bridges active quest stages to
// physical world locations (interactables). Reuses existing interactable
// positions from world.js; no duplicate coordinate data. Only stages that
// correspond to a fixed world location are mapped; narrative/combat stages
// have no destination and the overlay falls through to the next quest.
import { ZONES } from "./world";
import { getQuest, currentStage } from "./quests";

// Maps quest ID → destination interactable for each stage (by index).
// null = no fixed location (narrative event, combat, or companion talk).
const QUEST_STAGE_DESTINATIONS = {
  "main-static": [{ interactableId: "dam-terminal", zone: "reservoir" }],
  "main-threedoors": [
    { interactableId: "dam-terminal", zone: "reservoir" },
    { interactableId: "bunker-gate", zone: "reservoir" },
    { interactableId: "camp-radio", zone: "reservoir" },
  ],
  "main-names": [{ interactableId: "camp-shrine", zone: "reservoir" }],
  "main-manifest": [{ interactableId: "dam-manifest", zone: "reservoir" }],
  "main-louder": [null],
  "main-quiet": [null, null],
  "main-mutants": [null],
  "main-wire": [{ interactableId: "town-bar", zone: "dryGulch" }],
  "compact-census": [
    { interactableId: "crash-body", zone: "reservoir" },
    { interactableId: "dam-terminal", zone: "reservoir" },
  ],
  "free-company-highway": [null, { interactableId: "fc-quartermaster", zone: "dryGulch" }],
  "choir-names": [
    { interactableId: "crash-body", zone: "reservoir" },
    { interactableId: "camp-shrine", zone: "reservoir" },
  ],
  "rook-company": [null, { interactableId: "fc-shed", zone: "dryGulch" }, null],
  "coil-eleven": [
    { interactableId: "coil", zone: "reservoir" },
    { interactableId: "camp-shrine", zone: "reservoir" },
    { interactableId: "coil", zone: "reservoir" },
  ],
  "tessa-donor": [
    { interactableId: "tessa", zone: "reservoir" },
    { interactableId: "tessa", zone: "reservoir" },
  ],
};

function lookupInteractable(zoneId, interactableId) {
  const zone = ZONES[zoneId];
  if (!zone) return null;
  const it = zone.interactables.find((i) => i.id === interactableId);
  if (!it) return null;
  return { x: it.x, z: it.z, zone: zoneId, label: it.label };
}

// Returns the world location of the player's current objective, or null.
// Iterates active quests in order; the first quest with a destination for
// its current (incomplete) stage wins. Positions come from world.js — no
// duplicate navigation data.
export function getNavDestination(state) {
  if (!state.quests?.active?.length) return null;
  for (const questId of state.quests.active) {
    const quest = getQuest(questId);
    if (!quest) continue;
    const stage = currentStage(quest, state);
    if (!stage) continue;
    const stageIndex = quest.stages.indexOf(stage);
    const dest = QUEST_STAGE_DESTINATIONS[questId]?.[stageIndex];
    if (!dest) continue;
    const loc = lookupInteractable(dest.zone, dest.interactableId);
    if (loc) return loc;
  }
  return null;
}
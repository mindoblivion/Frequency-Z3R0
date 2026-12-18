// Central game state store — phase 1 foundation for stats, survival, reputation, world zone.
import { useSyncExternalStore, useRef } from "react";
import { QUESTS } from "./quests";
import { CHARACTERS, PARTY_LIMIT } from "./party";
import { AP_MAX, AMBUSH_HP_PCT, AMBUSH_BREAK_PCT, ENEMIES, genWeakPoints } from "./combat";
import { ITEMS, ITEM_PICKUPS, getItem, isConsumable, resolveConsumableEffect, computeConsumableUse } from "./items";
import { FLAGS } from "./world";
import { PERKS, effectiveStats } from "./perks";
import { ATTRIBUTES, SKILLS_BY_ID, defaultProgression, charEffects, attributeEffects, normalizeProgression, attributeCost, skillCost, skillState } from "./progression";
import { defaultEquipment, normalizeEquipment, canEquip, EQUIPMENT } from "./equipment";
import { REL_MAX_POINTS, protagonistBloomUnlocked } from "./relationships";
import { DEFAULT_UI_TIER, isValidTier, getTierInfo } from "./uiTiers";
import { getModule, canInstallModule, isModuleInstalled, normalizeModules, hasCapability } from "./modules";
import { setDifficultyProvider } from "./settings";
import { FLASK, defaultFlask, normalizeFlask, computeFlaskUse, canUpgradeLevel, nextLevel, capacityForLevel, potencyForLevel, hasFlaskUpgradeComponent, requiredFlaskComponent } from "./flask";


// Ability-tier upgrade costs (flat spend, no skill tree). Tier 0 is the base
// special; each step costs the entry at the current tier index.
export const TIER_COST = [3, 6];
export const MAX_TIER = 2;

const PERK_CHARS = ["player", "tessa", "coil", "rook"];
function defaultPerks() {
  return {
    owned: [],
    equipped: Object.fromEntries(PERK_CHARS.map((c) => [c, []])),
    archive: [],
    archiveSlots: Object.fromEntries(PERK_CHARS.map((c) => [c, []])),
    mastery: Object.fromEntries(PERK_CHARS.map((c) => [c, {}])),
    resonance: Object.fromEntries(PERK_CHARS.map((c) => [c, { capacity: 0 }])),
  };
}

const initialState = {
  zone: "reservoir",
  spawn: { x: 0, z: 34 },
  stats: { grit: 6, guile: 4, focus: 5 },
  survival: { hunger: 25, radiation: 0 },
  reputation: { compact: 0, rustChoir: 0, freeCompany: 0 },
  nearby: null,
  nearbyFlag: null,
  flagMenu: null,
  progressionOpen: false,
  wristUnitOpen: false,
  upgradePoints: 0,
  upgrades: {},
  attributePoints: 0,
  skillPoints: 0,
  progression: defaultProgression(),
  message: null,
  dialogue: null,
  flags: {},
  hp: 100,
  difficulty: "steady",
  combat: null,
  encounter: null,
  strikeTarget: null,
  scannerTarget: null,
  combatResult: null,
  tutorial: { active: false, step: null, target: null },
  mapOpen: false,
  mapDiscovery: null,
  explored: {},
  quests: { active: [], completed: [] },
  endingPath: null,
  wristUnit: { active: false },
  uiTier: DEFAULT_UI_TIER,
  modules: [],
  paused: false,
  started: false,
  inventory: [],
  party: { active: ["player"], recruited: [] },
  perks: defaultPerks(),
  camp: null,
  campTalked: {},
  relationship: { rook: 0, coil: 0, tessa: 0 },
  equipment: defaultEquipment(),
  flask: defaultFlask(),
};

let state = initialState;
const listeners = new Set();

const setState = (patch) => {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
};

export const getState = () => state;
export const subscribe = (l) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
export const useGame = () => useSyncExternalStore(subscribe, getState);

// Selector-scoped subscription: only re-renders when the selected slice changes
// (shallow-equal). Use this in leaf HUD components instead of useGame() to
// avoid the whole-store render fan-out — e.g. a chip that only needs `paused`
// no longer re-renders when `combat` or `inventory` changes.
function shallowEqual(a, b) {
  if (a === b) return true;
  if (!a || !b || typeof a !== "object" || typeof b !== "object") return false;
  const ka = Object.keys(a), kb = Object.keys(b);
  if (ka.length !== kb.length) return false;
  for (const k of ka) if (a[k] !== b[k]) return false;
  return true;
}
export function useGameSelector(selector) {
  const valueRef = useRef();
  const getSnap = () => {
    const next = selector(state);
    if (!valueRef.current || !shallowEqual(valueRef.current, next)) {
      valueRef.current = next;
    }
    return valueRef.current;
  };
  return useSyncExternalStore(subscribe, getSnap, getSnap);
}

// Reactive capability check for React components — re-renders when the
// capability's unlocked state changes (i.e. when a module is installed or
// removed). Gameplay systems use this to gate features behind modules.
export function useCapability(capability) {
  return useGameSelector((s) => hasCapability(s.modules, capability));
}

// Wire combat helpers to read difficulty from the active save (one-way;
// settings never imports the store, avoiding a cycle).
setDifficultyProvider(() => getState().difficulty);

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

// Resolve Foretell tags at the start of each party turn: decrement delay, and
// trigger any that reach 0 (enemy: damage + Break; ally: +1 AP).
function processForetells(members, enemy, foretells) {
  if (!foretells || foretells.length === 0) return { members, enemy, foretells: [], msgs: [] };
  const tessa = members.find((m) => m.id === "tessa");
  const focus = tessa ? tessa.stats.focus : 5;
  const tessaFx = charEffects(state.perks, state.progression, "tessa", state.equipment);
  const remaining = [];
  const msgs = [];
  let eHp = enemy.hp;
  let eBreak = enemy.break;
  let eStaggered = enemy.staggered;
  const m2 = members.map((m) => ({ ...m }));
  for (const f of foretells) {
    const d = f.delay - 1;
    if (d > 0) { remaining.push({ ...f, delay: d }); continue; }
    if (f.targetId === "enemy") {
      const dmg = Math.round((8 + focus) * (1 + (tessaFx.focusForetell || 0)));
      eHp = Math.max(0, eHp - dmg);
      eBreak = Math.min(enemy.breakMax, eBreak + 30 + (tessaFx.foretellBreak || 0));
      if (eBreak >= enemy.breakMax) eStaggered = true;
      msgs.push(`Foretell lands on ${enemy.name}: ${dmg} dmg, +Break.`);
    } else {
      const ally = m2.find((m) => m.id === f.targetId);
      if (ally && ally.hp > 0) {
        ally.ap += 1;
        if (tessaFx.foretellHeal) ally.hp = Math.min(ally.maxHp, ally.hp + tessaFx.foretellHeal);
        msgs.push(`Foretell empowers ${ally.name}: +1 AP${tessaFx.foretellHeal ? `, +${tessaFx.foretellHeal} HP` : ""}.`);
      }
      else msgs.push(`Foretell fizzles.`);
    }
  }
  return { members: m2, enemy: { ...enemy, hp: eHp, break: eBreak, staggered: eStaggered }, foretells: remaining, msgs };
}

export const actions = {
  setNearby(target) {
    if (state.nearby?.id !== target?.id) setState({ nearby: target });
  },
  showMessage(text) {
    setState({ message: { text, time: Date.now() } });
  },
  openDialogue(target) {
    setState({ dialogue: target, nearby: null });
  },
  closeDialogue() {
    setState({ dialogue: null });
  },
  setNearbyFlag(target) {
    if ((state.nearbyFlag?.id ?? null) !== (target?.id ?? null)) setState({ nearbyFlag: target });
  },
  openFlagMenu(id) {
    // interacting with a flag respawns previously-defeated non-boss enemies in
    // this region (for loot farming). First-kill rep/points are gated separately
    // in the victory hook, so respawned defeats only yield drops.
    this.respawnEnemies();
    setState({ flagMenu: id, nearbyFlag: null, paused: true });
  },
  closeFlagMenu() {
    setState({ flagMenu: null, paused: false });
  },
  openProgression() {
    if (state.combat || state.dialogue) return;
    setState({ progressionOpen: true, paused: true, flagMenu: null });
  },
  closeProgression() {
    setState({ progressionOpen: false, paused: false });
  },
  openWristUnit() {
    if (state.combat || state.dialogue) return;
    setState({ wristUnitOpen: true, paused: true, flagMenu: null });
  },
  closeWristUnit() {
    setState({ wristUnitOpen: false, paused: false });
  },
  resetAttributes(charId) {
    const attrs = state.progression.attributes[charId] || {};
    let refund = 0;
    const cleared = {};
    for (const aid of Object.keys(ATTRIBUTES)) {
      const lvl = attrs[aid] || 0;
      refund += (lvl * (lvl + 1)) / 2;
      cleared[aid] = 0;
    }
    if (refund <= 0) return;
    setState({
      attributePoints: state.attributePoints + refund,
      progression: { ...state.progression, attributes: { ...state.progression.attributes, [charId]: cleared } },
    });
    this.showMessage(`Attributes reset — ${refund} points refunded.`);
  },
  resetSkills(charId) {
    const skills = state.progression.skills[charId] || {};
    let refund = 0;
    for (const lvl of Object.values(skills)) {
      const l = lvl || 0;
      refund += (l * (l + 1)) / 2;
    }
    if (refund <= 0) return;
    setState({
      skillPoints: state.skillPoints + refund,
      progression: { ...state.progression, skills: { ...state.progression.skills, [charId]: {} } },
    });
    this.showMessage(`Skills reset — ${refund} points refunded.`);
  },
  openCamp(flagId) {
    setState({ camp: { flagId, t: Date.now() }, campTalked: {}, flagMenu: null, paused: true });
  },
  closeCamp() {
    setState({ camp: null, campTalked: {}, paused: false });
  },
  bumpRelationship(charId, amount, { useCampCap }) {
    if (useCampCap && state.campTalked?.[charId]) return false;
    const cur = state.relationship[charId] || 0;
    const next = Math.min(REL_MAX_POINTS, cur + amount);
    if (next === cur) return false;
    const patch = { relationship: { ...state.relationship, [charId]: next } };
    if (useCampCap) patch.campTalked = { ...state.campTalked, [charId]: true };
    setState(patch);
    this.checkProtagonistBloom();
    return true;
  },
  gainRelationship(charId, amount = 1) {
    const gained = this.bumpRelationship(charId, amount, { useCampCap: true });
    if (gained) this.showMessage(`Bond with ${CHARACTERS[charId]?.name || charId} deepens.`);
  },
  grantRelationship(charId, amount) {
    const gained = this.bumpRelationship(charId, amount, { useCampCap: false });
    if (gained) this.showMessage(`Bond with ${CHARACTERS[charId]?.name || charId} deepens.`);
  },
  checkProtagonistBloom() {
    if (!state.flags.protagonistBloom && protagonistBloomUnlocked(state.relationship)) {
      setState({ flags: { ...state.flags, protagonistBloom: true } });
      this.showMessage("The crew's trust settles into you. The template takes hold — Bloom unlocked.");
    }
  },
  markInclinationUsed(charId) {
    const c = state.combat;
    if (!c) return;
    setState({ combat: { ...c, inclinationUsed: { ...(c.inclinationUsed || {}), [charId]: true } } });
  },
  applyInclinationBuff(charId) {
    const c = state.combat;
    if (!c) return;
    c.members.forEach((m) => {
      if (m.hp > 0 && m.id !== charId) this.addApBonus(m.id, 1);
    });
    this.showMessage("Full Read — the crew sees the openings. +1 AP each.");
  },
  fastTravel(flagId) {
    const f = FLAGS.find((x) => x.id === flagId);
    // only discovered flags may be travel destinations; never to an undiscovered
    // flag or to the flag the player is currently standing at. Cross-region
    // travel loads the destination zone and places the player at the flag.
    if (!f || f.id === state.flagMenu || !state.flags[f.id]) return;
    this.travel(f.zone, { x: f.x, z: f.z });
    setState({ flagMenu: null, paused: false, nearbyFlag: null });
    this.showMessage(`Traveled to ${f.label}.`);
  },
  rest() {
    // restores party HP (player HP; companions reset to max on next combat) and
    // restocks consumables to a baseline. Hunger/Radiation are untouched.
    this.setHp(100 + attributeEffects(state.progression, "player", state.equipment).maxHp);
    const RESTOCK = { ration: 3, radaway: 2 };
    const inv = state.inventory.map((s) =>
      RESTOCK[s.id] && s.quantity < RESTOCK[s.id] ? { ...s, quantity: RESTOCK[s.id] } : s
    );
    for (const [id, qty] of Object.entries(RESTOCK)) {
      if (!inv.find((s) => s.id === id)) inv.push({ id, name: ITEMS[id].name, quantity: qty });
    }
    setState({ inventory: inv, flask: { ...state.flask, charges: state.flask.maxCharges } });
    this.showMessage("You rest. Wounds bind, packs restock, and the Healing Flask refills — HP restored.");
  },
  respawnEnemies() {
    const zone = state.zone;
    const flags = { ...state.flags };
    let changed = false;
    for (const e of Object.values(ENEMIES)) {
      if ((e.zone || "reservoir") !== zone) continue;
      if (e.boss) continue; // boss-marked enemies are permanently defeated — never respawned by Flag interaction
      const f = e.defeat?.flag;
      if (f && flags[f]) {
        flags[f] = false;
        changed = true;
      }
    }
    if (changed) setState({ flags });
  },
  addUpgradePoints(n) {
    if (n <= 0) return;
    setState({ upgradePoints: state.upgradePoints + n });
  },
  addAttributePoints(n) {
    if (n <= 0) return;
    setState({ attributePoints: state.attributePoints + n });
  },
  addSkillPoints(n) {
    if (n <= 0) return;
    setState({ skillPoints: state.skillPoints + n });
  },
  levelAttribute(charId, attrId) {
    const def = ATTRIBUTES[attrId];
    if (!def) return;
    const cur = state.progression.attributes[charId]?.[attrId] || 0;
    if (cur >= def.maxLevel) return;
    const cost = attributeCost(cur);
    if (state.attributePoints < cost) return;
    const charAttrs = { ...state.progression.attributes[charId], [attrId]: cur + 1 };
    setState({
      attributePoints: state.attributePoints - cost,
      progression: { ...state.progression, attributes: { ...state.progression.attributes, [charId]: charAttrs } },
    });
    this.showMessage(`${def.name} → ${cur + 1}.`);
  },
  levelSkill(charId, skillId) {
    const def = SKILLS_BY_ID[skillId];
    if (!def || def.charId !== charId) return;
    const cur = state.progression.skills[charId]?.[skillId] || 0;
    if (cur >= def.maxLevel) return;
    // prerequisite gate: locked skills cannot be purchased until their branch
    // predecessor reaches level 1 — prevents invalid/out-of-order buys
    if (skillState(state.progression, charId, skillId) === "locked") return;
    const cost = skillCost(cur);
    if (state.skillPoints < cost) return;
    const charSkills = { ...state.progression.skills[charId], [skillId]: cur + 1 };
    setState({
      skillPoints: state.skillPoints - cost,
      progression: { ...state.progression, skills: { ...state.progression.skills, [charId]: charSkills } },
    });
    this.showMessage(`${def.name} → ${cur + 1}.`);
  },
  spendUpgrade({ charId, kind, stat }) {
    if (kind === "stat") {
      if (state.upgradePoints < 1) return;
      if (charId === "player") {
        setState({ upgradePoints: state.upgradePoints - 1, stats: { ...state.stats, [stat]: state.stats[stat] + 1 } });
      } else {
        const cur = state.upgrades[charId] || {};
        const cs = cur.stats || {};
        setState({
          upgradePoints: state.upgradePoints - 1,
          upgrades: { ...state.upgrades, [charId]: { ...cur, stats: { ...cs, [stat]: (cs[stat] || 0) + 1 } } },
        });
      }
      this.showMessage(`${stat.toUpperCase()} +1.`);
    } else if (kind === "tier") {
      const cur = state.upgrades[charId] || {};
      const tier = cur.tier || 0;
      if (tier >= MAX_TIER) return;
      const cost = TIER_COST[tier];
      if (state.upgradePoints < cost) return;
      setState({
        upgradePoints: state.upgradePoints - cost,
        upgrades: { ...state.upgrades, [charId]: { ...cur, tier: tier + 1 } },
      });
      this.showMessage(`${CHARACTERS[charId]?.name || charId} ability → Tier ${tier + 1}.`);
    }
  },
  collectPerk(perkId, pickupId) {
    if (state.perks.owned.includes(perkId)) return;
    setState({ perks: { ...state.perks, owned: [...state.perks.owned, perkId] }, flags: { ...state.flags, [`perk_${pickupId}`]: true } });
    this.showMessage(`Perk found: ${PERKS[perkId]?.name || perkId}. Slot it at a Flag.`);
  },
  // Exploration gear cache: flag-gated so each cache is a one-time unique reward.
  // addEquipment is itself duplicate-safe (blocks re-adding owned/equipped), so
  // a cache whose item was already acquired via a quest still disappears without
  // creating a duplicate.
  collectEquipment(itemId, pickupId) {
    if (state.flags[`equip_${pickupId}`]) return;
    this.addEquipment(itemId);
    setState({ flags: { ...state.flags, [`equip_${pickupId}`]: true } });
  },
  // Consumable world pickup — grants the configured quantity of an item via
  // the existing addItem() and permanently marks the pickup collected through
  // state.flags[`item_${id}`] (already covered by the save snapshot, so
  // collected pickups stay collected across save/load). Mirrors
  // collectEquipment / collectPerk.
  collectItemPickup(pickupId) {
    if (state.flags[`item_${pickupId}`]) return;
    const p = ITEM_PICKUPS.find((x) => x.id === pickupId);
    if (!p) return;
    this.addItem(p.item, p.quantity || 1);
    setState({ flags: { ...state.flags, [`item_${pickupId}`]: true } });
  },
  equipPerk(charId, perkId) {
    if (!state.perks.owned.includes(perkId)) return;
    const cur = state.perks.equipped[charId] || [];
    if (cur.includes(perkId) || cur.length >= 3) return;
    setState({ perks: { ...state.perks, equipped: { ...state.perks.equipped, [charId]: [...cur, perkId] } } });
  },
  unequipPerk(charId, perkId) {
    const cur = state.perks.equipped[charId] || [];
    if (!cur.includes(perkId)) return;
    setState({ perks: { ...state.perks, equipped: { ...state.perks.equipped, [charId]: cur.filter((p) => p !== perkId) } } });
  },
  slotArchivePerk(charId, perkId) {
    if (!state.perks.archive.includes(perkId)) return;
    const cur = state.perks.archiveSlots[charId] || [];
    if (cur.includes(perkId)) return;
    const res = state.perks.resonance[charId] || { capacity: 0 };
    if (cur.length >= res.capacity) return;
    setState({ perks: { ...state.perks, archiveSlots: { ...state.perks.archiveSlots, [charId]: [...cur, perkId] } } });
    this.showMessage(`${PERKS[perkId]?.name || perkId} slotted from the Signal Archive.`);
  },
  unslotArchivePerk(charId, perkId) {
    const cur = state.perks.archiveSlots[charId] || [];
    if (!cur.includes(perkId)) return;
    setState({ perks: { ...state.perks, archiveSlots: { ...state.perks.archiveSlots, [charId]: cur.filter((p) => p !== perkId) } } });
  },
  raiseResonance(charId) {
    if (state.upgradePoints < 1) return;
    const res = state.perks.resonance[charId] || { capacity: 0 };
    setState({ upgradePoints: state.upgradePoints - 1, perks: { ...state.perks, resonance: { ...state.perks.resonance, [charId]: { capacity: res.capacity + 1 } } } });
    this.showMessage(`${CHARACTERS[charId]?.name || charId} Resonance capacity → ${res.capacity + 1}.`);
  },
  recordPerkWins(members) {
    const perks = state.perks;
    const mastery = { ...perks.mastery };
    const archive = [...perks.archive];
    const newMastered = [];
    for (const m of members) {
      if (m.hp <= 0) continue;
      const charId = m.id;
      const active = [...(perks.equipped[charId] || []), ...(perks.archiveSlots[charId] || [])];
      const cm = { ...(mastery[charId] || {}) };
      for (const pid of active) {
        cm[pid] = (cm[pid] || 0) + 1;
        if (cm[pid] >= 4 && !archive.includes(pid)) {
          archive.push(pid);
          newMastered.push(pid);
        }
      }
      mastery[charId] = cm;
    }
    setState({ perks: { ...perks, mastery, archive } });
    if (newMastered.length) this.showMessage(`Perk mastered — added to the Signal Archive: ${newMastered.map((p) => PERKS[p]?.name || p).join(", ")}.`);
  },
  addEquipment(itemId) {
    const def = EQUIPMENT[itemId];
    if (!def) return;
    if (state.equipment.owned.includes(itemId)) return;
    // don't re-add an item that's currently equipped somewhere — that would
    // duplicate it (one copy equipped, one in owned)
    const alreadyEquipped = Object.values(state.equipment.equipped).some((slots) => Object.values(slots).includes(itemId));
    if (alreadyEquipped) return;
    setState({ equipment: { ...state.equipment, owned: [...state.equipment.owned, itemId] } });
    this.showMessage(`Equipment acquired: ${def.name}.`);
  },
  equipItem(charId, itemId) {
    const def = EQUIPMENT[itemId];
    if (!def) return;
    if (!canEquip(state.equipment, charId, itemId)) return;
    const slot = def.slot;
    const equipped = state.equipment.equipped;
    if (equipped[charId]?.[slot] === itemId) return;
    // equipped on another character? must unequip there first
    const holder = Object.entries(equipped).find(([c, s]) => s?.[slot] === itemId)?.[0];
    if (holder && holder !== charId) {
      this.showMessage(`${def.name} is equipped on ${CHARACTERS[holder]?.name || holder}. Unequip it first.`);
      return;
    }
    // item must be available in owned
    if (!state.equipment.owned.includes(itemId)) return;
    let owned = state.equipment.owned.filter((id) => id !== itemId);
    // return current occupant of target slot to owned
    const cur = equipped[charId]?.[slot];
    if (cur) owned = [...owned, cur];
    const newEquipped = { ...equipped, [charId]: { ...(equipped[charId] || {}), [slot]: itemId } };
    setState({ equipment: { ...state.equipment, owned, equipped: newEquipped } });
    this.showMessage(`${def.name} equipped on ${CHARACTERS[charId]?.name || charId}.`);
  },
  unequipItem(charId, slot) {
    const cur = state.equipment.equipped[charId]?.[slot];
    if (!cur) return;
    const def = EQUIPMENT[cur];
    const equipped = { ...state.equipment.equipped, [charId]: { ...state.equipment.equipped[charId] } };
    delete equipped[charId][slot];
    setState({ equipment: { ...state.equipment, owned: [...state.equipment.owned, cur], equipped } });
    if (def) this.showMessage(`${def.name} unequipped.`);
  },
  setFlag(key) {
    if (!state.flags[key]) setState({ flags: { ...state.flags, [key]: true } });
  },
  setDifficulty(d) {
    if (state.combat) return; // changeable any time outside active combat
    if (state.difficulty === d) return;
    setState({ difficulty: d });
  },
  setUITier(tier) {
    if (!isValidTier(tier) || state.uiTier === tier) return;
    const info = getTierInfo(tier);
    setState({ uiTier: tier });
    this.showMessage(`Wrist Unit upgraded — ${info.name} ${info.label}.`);
  },
  // ── Wrist Unit installed modules ─────────────────────────────────
  // Separate from uiTier: modules are hardware/software capabilities
  // installed into the wrist unit. The UI tier gates which modules CAN
  // be installed (requiredUiTier), but installing a module does not
  // change the visual tier and vice-versa.
  installModule(id) {
    const mod = getModule(id);
    if (!mod) return;
    if (state.modules.includes(id)) return;
    if (!canInstallModule(state.uiTier, id)) return;
    setState({ modules: [...state.modules, id] });
    this.showMessage(`Module installed: ${mod.name}.`);
  },
  uninstallModule(id) {
    if (!state.modules.includes(id)) return;
    const mod = getModule(id);
    setState({ modules: state.modules.filter((m) => m !== id) });
    if (mod) this.showMessage(`Module removed: ${mod.name}.`);
  },
  hasModule(id) {
    return isModuleInstalled(state.modules, id);
  },
  // Centralized capability query — gameplay systems call this to check whether
  // a capability is currently unlocked. Installing a module immediately grants
  // its capabilities; removing it immediately revokes them (state.modules is
  // the single source of truth, updated synchronously by install/uninstall).
  hasCapability(capability) {
    return hasCapability(state.modules, capability);
  },
  // Battle-scene entry: an encounter is detected ONCE (aggro proximity or a
  // pre-emptive strike), the world locks for a beat while BattleTransition
  // sweeps the camera into the combat presentation, and only then does
  // startCombat initialize the existing turn-based system.
  beginEncounter(enemy, opts = {}) {
    if (state.combat || state.encounter) return;
    // Clear any stray pause (e.g. a pointer-lock-drop auto-pause that landed in
    // the window between a QA Trigger click and this call) so the
    // BattleTransition sweep + countdown can actually run — otherwise the
    // encounter freezes mid-lock with no combat UI.
    setState({ encounter: { enemyId: enemy.id, ambush: !!opts.ambush, startedAt: Date.now() }, paused: false });
  },
  endEncounter() {
    setState({ encounter: null });
  },
  startCombat(enemy, opts = {}) {
    if (state.combat) return;
    const members = state.party.active.map((id) => {
      const def = CHARACTERS[id];
      const up = state.upgrades[id];
      let stats = def.stats;
      if (id === "player") {
        // player stats already carry their own upgrades in state.stats
        stats = state.stats;
      } else if (up?.stats) {
        stats = {
          grit: def.stats.grit + (up.stats.grit || 0),
          guile: def.stats.guile + (up.stats.guile || 0),
          focus: def.stats.focus + (up.stats.focus || 0),
        };
      }
      stats = effectiveStats(state.perks, id, stats, state.equipment);
      const attr = attributeEffects(state.progression, id, state.equipment);
      return {
        id,
        name: def.name,
        stats,
        maxHp: def.maxHp + attr.maxHp,
        hp: id === "player" ? state.hp : def.maxHp + attr.maxHp,
        ap: AP_MAX,
        tier: up?.tier || 0,
        ...(id === "player" ? { stance: "focused" } : {}),
        ...(id === "rook" ? { overcharge: 0 } : {}),
      };
    });
    // the raider scales a little with crew size; solo stays exactly as before
    const hp = enemy.maxHp + Math.max(0, members.length - 1) * 15;
    // a pre-emptive strike (ambush) lands the opener before combat begins: the
    // surprised enemy starts wounded, its Break meter already part-filled, and
    // it loses its opening turn. Normal entry leaves everything at zero.
    const ambush = !!opts.ambush;
    const startHp = ambush ? Math.max(1, Math.round(hp * (1 - AMBUSH_HP_PCT))) : hp;
    const startBreak = ambush ? Math.round((enemy.breakMax ?? 100) * AMBUSH_BREAK_PCT) : 0;
    setState({
      combat: {
        enemy: {
          id: enemy.id,
          name: enemy.name,
          hp: startHp,
          maxHp: hp,
          break: startBreak,
          breakMax: enemy.breakMax ?? 100,
          breakResist: enemy.breakResist ?? 1,
          staggered: false,
          surprised: ambush,
          mark: null,
          weakPoints: genWeakPoints(),
          marks: 0,
        },
        members,
        phase: "party",
        actingId: members[0]?.id || null,
        intent: null,
        targetId: null,
        ambush,
        foretells: [],
        foretellTargeting: false,
        inclinationUsed: {},
        startedAt: Date.now(),
        damageDealt: ambush ? Math.round(hp - startHp) : 0,
      },
    });
  },
  endCombat() {
    setState({ combat: null, strikeTarget: null });
  },
  // Presentation flag: the engine has resolved the fight (victory/defeat) but
  // the battlefield holds for a beat so the defeat reaction + victory settle
  // play before the result panel reveals. The conclusion sequencer
  // (BattleConclusion) calls endCombat() to release the arena after the hold.
  // No combat logic changes — this only adds a presentation phase.
  beginConclusion(outcome) {
    const c = state.combat;
    if (!c || c.concluding) return;
    setState({ combat: { ...c, concluding: true, conclusionOutcome: outcome, conclusionAt: Date.now() } });
  },
  setCombatResult(result) {
    setState({ combatResult: result });
  },
  clearCombatResult() {
    setState({ combatResult: null });
  },
  clearSurprised() {
    const c = state.combat;
    if (!c || !c.enemy.surprised) return;
    setState({ combat: { ...c, enemy: { ...c.enemy, surprised: false } } });
  },
  setStrikeTarget(target) {
    if ((state.strikeTarget?.id ?? null) !== (target?.id ?? null)) setState({ strikeTarget: target });
  },
  // Environmental Scanner — publishes the nearest interactable/flag within
  // scanner range so the ScannerReadout HUD can display it. Only updates when
  // the target ID or rounded distance changes, to avoid per-frame re-renders.
  setScannerTarget(target) {
    const cur = state.scannerTarget;
    if (!cur && !target) return;
    if (cur && target && cur.id === target.id && cur.dist === target.dist) return;
    setState({ scannerTarget: target });
  },
  startTutorial() {
    if (state.flags.tutorialCompleted || state.tutorial?.active) return;
    setState({ tutorial: { active: true, step: "move", target: null } });
  },
  endTutorial() {
    setState({
      tutorial: { active: false, step: null, target: null },
      flags: state.flags.tutorialCompleted ? state.flags : { ...state.flags, tutorialCompleted: true },
    });
  },
  replayTutorial() {
    if (state.combat || state.dialogue) return;
    setState({
      flags: { ...state.flags, tutorialCompleted: false },
      tutorial: { active: true, step: "move", target: null },
    });
    this.showMessage("Wrist unit // onboarding replay.");
  },
  setTutorialStep(step) {
    if (!state.tutorial?.active || state.tutorial.step === step) return;
    setState({ tutorial: { ...state.tutorial, step, target: step === "interact" ? state.tutorial.target : null } });
  },
  setTutorialTarget(target) {
    if (!state.tutorial?.active) return;
    if ((state.tutorial.target?.id ?? null) !== (target?.id ?? null)) {
      setState({ tutorial: { ...state.tutorial, target } });
    }
  },
  toggleMap() {
    setState({ mapOpen: !state.mapOpen });
  },
  setMapOpen(open) {
    if (state.mapOpen === open) return;
    setState({ mapOpen: open });
  },
  markExplored(zone, key) {
    const cur = state.explored[zone] || [];
    if (cur.includes(key)) return;
    setState({ explored: { ...state.explored, [zone]: [...cur, key] } });
  },
  notifyMapDiscovery(name) {
    setState({ mapDiscovery: { name, t: Date.now() } });
  },
  clearMapDiscovery() {
    if (state.mapDiscovery) setState({ mapDiscovery: null });
  },
  setActing(id) {
    const c = state.combat;
    if (!c || c.phase !== "party") return;
    const m = c.members.find((x) => x.id === id);
    if (!m || m.hp <= 0 || m.ap <= 0) return;
    if (c.actingId !== id) setState({ combat: { ...c, actingId: id } });
  },
  spendAp(id, cost) {
    const c = state.combat;
    if (!c) return;
    setState({ combat: { ...c, members: c.members.map((m) => (m.id === id ? { ...m, ap: Math.max(0, m.ap - cost) } : m)) } });
  },
  hitEnemy(dmg) {
    const c = state.combat;
    if (!c) return;
    setState({ combat: { ...c, damageDealt: (c.damageDealt || 0) + dmg, enemy: { ...c.enemy, hp: Math.max(0, c.enemy.hp - dmg) } } });
  },
  enemyBreak(gain) {
    const c = state.combat;
    if (!c || gain <= 0) return;
    const e = c.enemy;
    const b = Math.min(e.breakMax, e.break + gain);
    const staggered = e.staggered || b >= e.breakMax;
    if (b !== e.break || staggered !== e.staggered) {
      setState({ combat: { ...c, enemy: { ...e, break: b, staggered } } });
    }
  },
  markEnemy(mark) {
    const c = state.combat;
    if (!c) return;
    if (c.enemy.mark !== mark) setState({ combat: { ...c, enemy: { ...c.enemy, mark } } });
  },
  damageMember(id, dmg) {
    const c = state.combat;
    if (!c || dmg <= 0) return;
    setState({ combat: { ...c, members: c.members.map((m) => (m.id === id ? { ...m, hp: Math.max(0, m.hp - dmg) } : m)) } });
    if (id === "player") this.setHp(Math.max(0, state.hp - dmg));
  },
  healMember(id, amt) {
    const c = state.combat;
    if (!c || amt <= 0) return;
    setState({ combat: { ...c, members: c.members.map((m) => (m.id === id ? { ...m, hp: Math.min(m.maxHp, m.hp + amt) } : m)) } });
    if (id === "player") this.setHp(state.hp + amt);
  },
  startEnemyPhase() {
    const c = state.combat;
    if (!c || c.phase === "enemy") return;
    setState({ combat: { ...c, phase: "enemy", actingId: null, intent: null, targetId: null } });
  },
  startPartyTurn() {
    const c = state.combat;
    if (!c || c.phase === "party") return;
    // AP resets to max, plus any parry-earned bonus AP carried over from the
    // enemy phase (a clean parry banks +1 AP for next turn).
    const baseMembers = c.members.map((m) => (m.hp > 0 ? { ...m, ap: AP_MAX + (m.apBonus || 0), apBonus: 0 } : m));
    // a spent stagger is consumed here — the Break meter drains for a fresh run,
    // unless a living member's Skill retains part of it (faster re-staggers).
    // Weak points reposition every enemy turn cycle (regenerate on each party turn).
    const carry = Math.max(0, ...c.members.filter((m) => m.hp > 0).map((m) => charEffects(state.perks, state.progression, m.id).breakCarry || 0));
    const baseEnemy = c.enemy.staggered
      ? { ...c.enemy, staggered: false, break: Math.round(c.enemy.breakMax * carry), weakPoints: genWeakPoints() }
      : { ...c.enemy, weakPoints: genWeakPoints() };
    // Foretell tags tick down at each party turn; those reaching 0 trigger now.
    const { members, enemy, foretells, msgs } = processForetells(baseMembers, baseEnemy, c.foretells || []);
    const first = members.find((m) => m.hp > 0);
    setState({ combat: { ...c, members, enemy, foretells, phase: "party", actingId: first?.id || null, intent: null, targetId: null } });
    if (msgs.length) this.showMessage(msgs.join(" "));
  },
  addApBonus(id, n) {
    const c = state.combat;
    if (!c) return;
    setState({ combat: { ...c, members: c.members.map((m) => (m.id === id ? { ...m, apBonus: (m.apBonus || 0) + n } : m)) } });
  },
  setStance(stance) {
    const c = state.combat;
    if (!c) return;
    setState({ combat: { ...c, members: c.members.map((m) => (m.id === "player" && m.stance !== stance ? { ...m, stance } : m)) } });
  },
  addOvercharge(id, n) {
    const c = state.combat;
    if (!c) return;
    setState({ combat: { ...c, members: c.members.map((m) => (m.id === id ? { ...m, overcharge: Math.max(0, Math.min(100, (m.overcharge || 0) + n)) } : m)) } });
  },
  addEnemyMarks(n) {
    const c = state.combat;
    if (!c) return;
    const marks = Math.max(0, (c.enemy.marks || 0) + n);
    if (marks !== (c.enemy.marks || 0)) setState({ combat: { ...c, enemy: { ...c.enemy, marks } } });
  },
  setEnemyMarks(n) {
    const c = state.combat;
    if (!c) return;
    if ((c.enemy.marks || 0) !== n) setState({ combat: { ...c, enemy: { ...c.enemy, marks: n } } });
  },
  beginForetellTargeting() {
    const c = state.combat;
    if (!c || c.foretellTargeting) return;
    setState({ combat: { ...c, foretellTargeting: true } });
  },
  cancelForetellTargeting() {
    const c = state.combat;
    if (!c || !c.foretellTargeting) return;
    setState({ combat: { ...c, foretellTargeting: false } });
  },
  placeForetell(targetId) {
    const c = state.combat;
    if (!c || !c.foretellTargeting) return;
    const tessa = c.members.find((m) => m.id === "tessa");
    if (!tessa) { setState({ combat: { ...c, foretellTargeting: false } }); return; }
    const tessaFx = charEffects(state.perks, state.progression, "tessa", state.equipment);
    // Free Echo reduces the configured cost, but Foretell placement always
    // consumes at least 1 AP — a 0-cost action would allow unlimited placements.
    const cost = Math.max(1, 1 - (tessaFx.foretellApDiscount || 0));
    if (tessa.ap < cost) { setState({ combat: { ...c, foretellTargeting: false } }); return; }
    const members = c.members.map((m) => (m.id === "tessa" ? { ...m, ap: m.ap - cost } : m));
    const delay = Math.max(1, 2 - tessaFx.foretellReduce);
    const make = () => ({ id: `f${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, targetId, delay, kind: targetId === "enemy" ? "damage" : "buff" });
    const foretells = [make()];
    if ((tessaFx.foretellDouble || 0) >= 1) foretells.push(make());
    setState({ combat: { ...c, members, foretells: [...(c.foretells || []), ...foretells], foretellTargeting: false } });
    const label = targetId === "enemy" ? c.enemy.name : (CHARACTERS[targetId]?.name || targetId);
    this.showMessage(`Foretell placed on ${label} — triggers in ${delay} turn${delay > 1 ? "s" : ""}.`);
  },
  setTelegraph(intent, targetId) {
    const c = state.combat;
    if (!c) return;
    if (c.intent !== intent || c.targetId !== targetId) setState({ combat: { ...c, intent, targetId } });
  },
  setHp(v) {
    const max = 100 + attributeEffects(state.progression, "player", state.equipment).maxHp;
    setState({ hp: Math.max(0, Math.min(max, Math.round(v))) });
  },
  // ── Healing Flask ─────────────────────────────────────────────────
  // Charge-based healing item (state.flask). Restores 35% of the target's
  // max HP, blocked at full HP. Charges persist in saves and refill on rest.
  // Capacity can be raised by future map pickups via upgradeFlaskCapacity.
  // No combat/rest/attribute logic is changed — this only reads existing HP
  // (state.hp for the player, combat member hp for a party member) and calls
  // the existing setHp / healMember actions.
  useFlask(charId = "player") {
    const f = state.flask;
    if (f.charges <= 0) { this.showMessage("The Healing Flask is empty."); return; }
    let target;
    if (charId === "player") {
      const maxHp = 100 + attributeEffects(state.progression, "player", state.equipment).maxHp;
      target = { maxHp, current: state.hp };
    } else {
      const m = state.combat?.members?.find((x) => x.id === charId);
      if (!m) { this.showMessage(`${CHARACTERS[charId]?.name || charId} is already at full strength.`); return; }
      target = { maxHp: m.maxHp, current: m.hp };
    }
    const use = computeFlaskUse(target, f.healPct);
    if (!use.canUse) {
      const who = charId === "player" ? "You are" : `${CHARACTERS[charId]?.name || charId} is`;
      this.showMessage(`${who} already at full HP.`);
      return;
    }
    // In combat, healMember updates the combat member's HP bar (PartyBars)
    // AND state.hp — setHp alone only updates state.hp, leaving the in-combat
    // HP bar stuck at the pre-heal value. Outside combat, setHp is correct
    // (no combat member exists). Mirrors the useItem pattern.
    if (state.combat) this.healMember(charId, use.heal);
    else this.setHp(state.hp + use.heal);
    const remaining = f.charges - 1;
    setState({ flask: { ...f, charges: remaining } });
    const who = charId === "player" ? "You" : CHARACTERS[charId]?.name || charId;
    const resulting = Math.min(target.maxHp, target.current + use.heal);
    this.showMessage(`Healing Flask — ${who} recover ${use.heal} HP (${target.current}→${resulting}/${target.maxHp}). ${remaining} charge${remaining === 1 ? "" : "s"} left.`);
  },
  // ── Healing Flask upgrades ────────────────────────────────────────
  // Explicit upgrade LEVELS drive the resolved maxCharges / healPct (see
  // flask.js → capacityByLevel / potencyByLevel). These actions raise the
  // level by one and re-derive the resolved values so state.flask stays
  // synchronized. No acquisition mechanism is wired yet — the Wrist Unit
  // panel Install buttons remain permanently disabled, so these are never
  // called from the UI until an upgrade source exists. Returns true when
  // the upgrade applied, false when already maxed.
  upgradeFlaskCapacity() {
    const f = state.flask;
    const level = f.capacityLevel ?? 0;
    if (!canUpgradeLevel(level)) { this.showMessage("Healing Flask capacity is already maxed."); return false; }
    if (!hasFlaskUpgradeComponent(state.inventory, "capacity")) { this.showMessage("Requires 1 Flask Capacity Cell."); return false; }
    const capacityLevel = nextLevel(level);
    const maxCharges = capacityForLevel(capacityLevel);
    const charges = Math.min(maxCharges, f.charges + 1);
    setState({ flask: { ...f, capacityLevel, maxCharges, charges } });
    this.removeItem(requiredFlaskComponent("capacity"), 1);
    this.showMessage(`Healing Flask capacity upgraded — ${maxCharges} charges.`);
    return true;
  },
  upgradeFlaskPotency() {
    const f = state.flask;
    const level = f.potencyLevel ?? 0;
    if (!canUpgradeLevel(level)) { this.showMessage("Healing Flask potency is already maxed."); return false; }
    if (!hasFlaskUpgradeComponent(state.inventory, "potency")) { this.showMessage("Requires 1 Flask Potency Catalyst."); return false; }
    const potencyLevel = nextLevel(level);
    const healPct = potencyForLevel(potencyLevel);
    setState({ flask: { ...f, potencyLevel, healPct } });
    this.removeItem(requiredFlaskComponent("potency"), 1);
    this.showMessage(`Healing Flask potency upgraded — ${Math.round(healPct * 100)}%.`);
    return true;
  },
  travel(zoneId, spawn) {
    setState({ zone: zoneId, spawn, nearby: null });
  },
  addItem(id, qty = 1) {
    const def = ITEMS[id];
    if (!def) return;
    const existing = state.inventory.find((s) => s.id === id);
    if (existing) {
      setState({ inventory: state.inventory.map((s) => (s.id === id ? { ...s, quantity: s.quantity + qty } : s)) });
    } else {
      setState({ inventory: [...state.inventory, { id, name: def.name, quantity: qty }] });
    }
    this.showMessage(`${def.name} added to your pack.`);
  },
  removeItem(id, qty = 1) {
    const stack = state.inventory.find((s) => s.id === id);
    if (!stack) return;
    const remaining = stack.quantity - qty;
    setState({
      inventory:
        remaining > 0
          ? state.inventory.map((s) => (s.id === id ? { ...s, quantity: remaining } : s))
          : state.inventory.filter((s) => s.id !== id),
    });
  },
  // Use a stack-based consumable. Returns true on a successful use, false on
  // any failed/invalid use (missing item, non-consumable, unresolvable effect,
  // or an HP item blocked at full HP). The boolean lets combat callers charge
  // the acting character's full turn ONLY on success — failed uses consume no
  // turn. Exploration callers ignore the return value (use is always free).
  useItem(id, targetId) {
    const def = getItem(id);
    const stack = state.inventory.find((s) => s.id === id);
    if (!def || !stack || !isConsumable(def)) return false;
    const res = resolveConsumableEffect(def);
    if (!res.ok) return false;
    let msg = `You use the ${def.name.toLowerCase()}.`;
    if (res.effect === "survival") {
      this.adjustSurvival(res.hunger, res.radiation);
    } else if (res.effect === "hp") {
      const target = this._consumableHpTarget(targetId);
      if (!target) return false;
      const use = computeConsumableUse(def, target);
      if (!use.canUse) { this.showMessage(`${target.name} already at full HP.`); return false; }
      // healMember clamps to maxHp (combat); setHp clamps (exploration player).
      if (state.combat) this.healMember(targetId, use.heal);
      else this.setHp(state.hp + use.heal);
      // Rich HP-heal feedback (mirrors the Flask message): actual heal amount
      // from computeConsumableUse, before→after/max, and remaining quantity.
      const resulting = Math.min(target.maxHp, target.current + use.heal);
      const remaining = stack.quantity - 1;
      msg = `${def.name}: recover ${use.heal} HP (${target.current}→${resulting}/${target.maxHp}). ${remaining} left.`;
    } else if (res.effect === "revive") {
      // Revive is combat-only — there is no downed state outside combat.
      if (!state.combat) return false;
      const target = this._consumableHpTarget(targetId);
      if (!target) return false;
      const use = computeConsumableUse(def, target);
      if (!use.canUse) { this.showMessage(`${target.name} is not downed.`); return false; }
      // healMember clamps to maxHp and lifts a 0-HP member back up.
      this.healMember(targetId, use.heal);
      const resulting = Math.min(target.maxHp, target.current + use.heal);
      const remaining = stack.quantity - 1;
      msg = `${def.name}: revive ${target.name} — ${use.heal} HP (${target.current}→${resulting}/${target.maxHp}). ${remaining} left.`;
    }
    this.removeItem(id, 1);
    this.showMessage(msg);
    return true;
  },
  // Build a target descriptor { name, maxHp, current } for HP-effect consumables.
  // In combat, reads the live member. Outside combat, only the player has
  // persistent HP; companions are treated as full (no persistent HP), so HP
  // items block them via computeConsumableUse.
  _consumableHpTarget(targetId) {
    if (!targetId) return null;
    if (state.combat) {
      const m = state.combat.members.find((x) => x.id === targetId);
      if (!m) return null;
      return { name: m.id === "player" ? "You" : m.name, maxHp: m.maxHp, current: m.hp };
    }
    const maxHp = (cid) => (cid === "player" ? 100 : (CHARACTERS[cid]?.maxHp || 0)) + attributeEffects(state.progression, cid, state.equipment).maxHp;
    if (targetId === "player") return { name: "You", maxHp: maxHp("player"), current: state.hp };
    const cdef = CHARACTERS[targetId];
    if (!cdef) return null;
    const m = maxHp(targetId);
    return { name: cdef.name, maxHp: m, current: m };
  },
  adjustSurvival(dHunger, dRadiation) {
    const hunger = clamp(state.survival.hunger + dHunger, 0, 100);
    const radiation = clamp(state.survival.radiation + dRadiation, 0, 100);
    if (hunger !== state.survival.hunger || radiation !== state.survival.radiation) {
      setState({ survival: { hunger, radiation } });
    }
  },
  addReputation(faction, delta) {
    setState({ reputation: { ...state.reputation, [faction]: clamp(state.reputation[faction] + delta, -100, 100) } });
  },
  recruitCharacter(id) {
    const def = CHARACTERS[id];
    if (!def || state.party.recruited.includes(id)) return;
    setState({ party: { ...state.party, recruited: [...state.party.recruited, id] } });
    this.showMessage(`${def.name} joins your roster. Field them from the Party panel.`);
  },
  toggleActiveMember(id) {
    if (state.combat || state.dialogue) return;
    const def = CHARACTERS[id];
    if (!def || def.required || !state.party.recruited.includes(id)) return;
    if (state.party.active.includes(id)) {
      setState({ party: { ...state.party, active: state.party.active.filter((x) => x !== id) } });
      this.showMessage(`${def.name} moves to the bench.`);
    } else if (state.party.active.length < PARTY_LIMIT) {
      setState({ party: { ...state.party, active: [...state.party.active, id] } });
      this.showMessage(`${def.name} takes an active slot.`);
    }
  },
  acceptQuest(id) {
    const q = state.quests;
    if (q.active.includes(id) || q.completed.includes(id)) return;
    setState({ quests: { ...q, active: [...q.active, id] } });
  },
  completeQuest(id) {
    if (!state.quests.active.includes(id)) return;
    const quest = QUESTS.find((x) => x.id === id);
    if (!quest) return;
    if (quest.canComplete && !quest.canComplete(state)) return;
    setState({
      quests: {
        active: state.quests.active.filter((x) => x !== id),
        completed: [...state.quests.completed, id],
      },
    });
    if (quest.completionFlag) this.setFlag(quest.completionFlag);
    Object.entries(quest.rewards).forEach(([faction, delta]) => this.addReputation(faction, delta));
    if (quest.perkReward) this.collectPerk(quest.perkReward, "quest_" + quest.id);
    if (quest.equipmentReward) this.addEquipment(quest.equipmentReward);
    if (quest.relReward) this.grantRelationship(quest.relReward.char, quest.relReward.amount);
    if (quest.uiTierReward) this.setUITier(quest.uiTierReward);
    // Upgrade points only for meaningful story progress — main-chain and
    // faction quests. Regular combat victories never call completeQuest, so
    // they grant no points; a quest-tied fight (e.g. the mutant) awards via
    // its completeQuest hook here.
    const pts = quest.category === "main" ? 3 : quest.category === "faction" ? 2 : 0;
    if (pts > 0) this.addUpgradePoints(pts);
    // Attribute + Skill points ride the same quest hook (main/faction only) so
    // no new earning triggers are needed; combat victories grant neither.
    if (quest.category === "main") { this.addAttributePoints(2); this.addSkillPoints(1); }
    else if (quest.category === "faction") { this.addAttributePoints(1); this.addSkillPoints(1); }
    this.showMessage(`Quest complete: ${quest.title}.${quest.completionText ? ` ${quest.completionText}` : ""}${pts ? ` [+${pts} upgrade points]` : ""}`);
    if (quest.next) {
      this.acceptQuest(quest.next);
      const nextQuest = QUESTS.find((x) => x.id === quest.next);
      if (nextQuest) this.showMessage(`New charge: ${nextQuest.title}.`);
    }
  },
  setEndingPath(path) {
    if (!state.endingPath) setState({ endingPath: path });
  },
  activateWristUnit() {
    if (!state.wristUnit.active) setState({ wristUnit: { active: true } });
  },
  setPaused(v) {
    // don't pause during the encounter transition — the wall-clock countdown
    // in BattleTransition would skip the remaining lock/sweep on resume
    if (state.encounter && v) return;
    if (state.paused !== v) setState({ paused: v });
  },
  // Session flag: set once the player has cleared the intro/title/difficulty
  // gates and entered the world. Pre-game Escape handlers (intro skip, title
  // start) must not also toggle the pause menu — a stray paused=true during
  // the start sequence dismisses the title overlay and freezes movement.
  setStarted() {
    if (!state.started) setState({ started: true });
  },
  applySave(data) {
    setState({
      zone: data.zone || "reservoir",
      spawn: data.position ? { x: data.position.x, z: data.position.z, yaw: data.position.yaw } : state.spawn,
      stats: data.stats || state.stats,
      survival: data.survival || state.survival,
      reputation: data.reputation || state.reputation,
      flags: data.flags || {},
      hp: typeof data.hp === "number" ? data.hp : state.hp,
      difficulty: data.difficulty || "steady",
      quests: data.quests || state.quests,
      inventory: data.inventory || [],
      party: data.party || state.party,
      endingPath: data.endingPath || null,
      wristUnit: data.wristUnit || state.wristUnit,
      uiTier: data.uiTier ?? DEFAULT_UI_TIER,
      modules: normalizeModules(data.modules),
      upgradePoints: data.upgradePoints || 0,
      upgrades: data.upgrades || {},
      attributePoints: data.attributePoints || 0,
      skillPoints: data.skillPoints || 0,
      progression: normalizeProgression(data.progression),
      perks: data.perks || defaultPerks(),
      relationship: data.relationship || { rook: 0, coil: 0, tessa: 0 },
      equipment: normalizeEquipment(data.equipment),
      flask: normalizeFlask(data.flask),
      camp: null,
      campTalked: {},
      nearby: null,
      nearbyFlag: null,
      flagMenu: null,
      dialogue: null,
      combat: null,
      encounter: null,
      strikeTarget: null,
      scannerTarget: null,
      combatResult: null,
      tutorial: data.tutorial || { active: false, step: null, target: null },
      explored: data.explored || {},
      mapOpen: false,
      mapDiscovery: null,
      wristUnitOpen: false,
    });
  },
};
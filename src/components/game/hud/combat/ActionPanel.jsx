// BOTTOM action dock — layered command menu.
// Top-level: ATTACK | SKILLS | ITEMS | FREE AIM
// Submenus: ATTACK → basic attacks, SKILLS → learned skills, ITEMS → consumables
// END TURN always visible, separated below.
// Winding state: single NOW! button replaces the menu.
// All handlers, AP rules, disabled states, and winding states preserved.
// No new combat state — menuLevel is local UI navigation only.
import { useState, useEffect, useRef } from "react";
import { useGame, actions } from "@/game/store";
import { getAbilities } from "@/game/abilities";
import { beginAttack, beginFreeAim, pressAttack, timing } from "@/game/partyCombat";
import { isInclinationUnlocked } from "@/game/relationships";
import { IS_TOUCH } from "@/game/input";
import { AP_MAX } from "@/game/combat";
import { ITEMS, getConsumables, getConsumableIcon, getConsumableTarget, needsTargetPicker } from "@/game/items";
import { FLASK } from "@/game/flask";
import { motion, AnimatePresence } from "framer-motion";
import { Sword, Zap, Package, Target, ChevronLeft, RotateCcw } from "lucide-react";
import { CUT_SM } from "../hudKit";
import FlaskCombatTargets from "./FlaskCombatTargets";
import ConsumableCombatTargets from "./ConsumableCombatTargets";
import ConsumableIcon from "@/components/game/hud/ConsumableIcon";

const STANCE_LABEL = { aggressive: "AGG", defensive: "DEF", focused: "FOC" };
const STANCE_COLOR = { aggressive: "text-amber-300", defensive: "text-teal-300", focused: "text-cyan-300" };
const charName = (m) => (m.id === "player" ? "Drifter" : m.name.split(" ")[0]);
const shortName = (m) => (m.id === "player" ? "You" : m.name.split(" ")[0]);
const meetsReq = (m, ability) => !ability.statReq || m.stats[ability.statReq.stat] >= ability.statReq.value;

const ACT_BTN = "pointer-events-auto border font-mono uppercase tracking-wide whitespace-nowrap transition-all active:scale-95 disabled:opacity-30 disabled:active:scale-100 disabled:pointer-events-none touch-manipulation select-none";

function ApPill({ ap }) {
  return <span className="ml-1.5 rounded-sm bg-cyan-500/15 px-1 text-[9px] font-bold text-cyan-300">{ap}AP</span>;
}

const MENU_T = { duration: 0.15, ease: "easeOut" };

// Top-level command button — icon + label, large touch target
function CmdBtn({ icon: Icon, label, onClick, disabled, accent, badge }) {
  const color = accent === "amber"
    ? "border-amber-500/60 bg-amber-900/30 text-amber-200 active:bg-amber-700/50"
    : "border-teal-600/50 bg-teal-900/30 text-teal-100 active:bg-teal-700/50";
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`pointer-events-auto flex flex-1 flex-col items-center justify-center gap-0.5 border px-2 py-2 transition-all active:scale-95 disabled:opacity-30 disabled:active:scale-100 disabled:pointer-events-none touch-manipulation select-none ${CUT_SM} ${color}`}
    >
      <Icon className="h-4 w-4" />
      <span className="font-mono text-[9px] font-bold uppercase tracking-wide">{label}</span>
      {badge != null && badge > 0 && (
        <span className="rounded-sm bg-teal-500/20 px-1 text-[8px] text-teal-100">{badge}</span>
      )}
    </button>
  );
}

export default function ActionPanel() {
  const { combat, relationship, inventory, flask } = useGame();
  const [menuLevel, setMenuLevel] = useState(null); // null | "attack" | "skills" | "items" | "flaskTargets" | "consumableTargets"
  const [consumableTargeting, setConsumableTargeting] = useState(null);

  // Reset menu to top level on character switch or new turn
  useEffect(() => { setMenuLevel(null); setConsumableTargeting(null); }, [combat?.actingId]);

  // Poll timing.attack (a mutable runtime object, not store state) so the
  // component re-renders when an attack starts or resolves. Without this, the
  // NOW! button never appears: beginAttack sets timing.attack directly without
  // a store update, so useGame won't trigger a re-render for a basic attack.
  // Also resets the menu to top-level when the winding ends.
  const [, setTick] = useState(0);
  const wasWinding = useRef(false);
  useEffect(() => {
    let raf;
    const poll = () => {
      const cur = !!timing.attack;
      if (cur !== wasWinding.current) {
        wasWinding.current = cur;
        if (!cur) setMenuLevel(null);
        setTick((n) => n + 1);
      }
      raf = requestAnimationFrame(poll);
    };
    raf = requestAnimationFrame(poll);
    return () => cancelAnimationFrame(raf);
  }, []);

  if (!combat || combat.phase !== "party" || timing.defense || timing.freeAim || combat.foretellTargeting) return null;

  const winding = !!timing.attack;
  const acting = combat.members.find((m) => m.id === combat.actingId);
  if (!acting) return null;
  const abilities = getAbilities(acting.id);
  const inFlight = winding ? timing.attack : null;
  const activeMembers = combat.members.filter((m) => m.hp > 0 && m.ap > 0);
  const oc = acting.overcharge ?? 0;

  // ── Compute available actions (existing handlers, no duplicates) ──
  const stanceAbility = acting.id === "player" ? Object.values(abilities).find((ab) => ab.stanceReq && ab.stanceReq === acting.stance) : null;
  const canDetonate = acting.id === "coil" && (combat.enemy.marks || 0) > 0;
  const canForetell = acting.id === "tessa" && acting.ap >= 1;
  const inclination = abilities.inclination;
  const canInclination = !!inclination && acting.ap >= inclination.ap && isInclinationUnlocked(relationship, acting.id) && !combat.inclinationUsed?.[acting.id];

  // ATTACK submenu: basic + special
  const attackActions = [
    { key: "basic", name: abilities.basic.name, ap: abilities.basic.ap, disabled: acting.ap < 1, onClick: () => beginAttack("basic") },
  ];
  if (abilities.special && meetsReq(acting, abilities.special)) {
    attackActions.push({
      key: "special", name: abilities.special.name, ap: abilities.special.ap,
      hits: abilities.special.hits > 1 ? abilities.special.hits : null,
      disabled: acting.ap < abilities.special.ap,
      onClick: () => beginAttack("special"),
    });
  }

  // SKILLS submenu: stance, detonate, foretell, inclination
  const skillActions = [];
  if (stanceAbility) {
    skillActions.push({ key: stanceAbility.key, name: stanceAbility.name, ap: stanceAbility.ap, disabled: acting.ap < stanceAbility.ap, onClick: () => beginAttack(stanceAbility.key) });
  }
  if (canDetonate) {
    skillActions.push({ key: "detonate", name: "Detonate", ap: 1, badge: `${combat.enemy.marks}◎`, disabled: acting.ap < 1, onClick: () => beginAttack("detonate") });
  }
  if (canForetell) {
    skillActions.push({ key: "foretell", name: "Foretell", ap: 1, disabled: false, onClick: () => actions.beginForetellTargeting() });
  }
  if (canInclination) {
    skillActions.push({
      key: "inclination", name: inclination.name, ap: inclination.ap,
      hits: inclination.hits > 1 ? inclination.hits : null,
      disabled: acting.ap < inclination.ap,
      onClick: () => beginAttack("inclination"),
    });
  }

  // ITEMS submenu: consumables from existing inventory + the charge-based
  // Healing Flask (selecting it opens a target-picker sub-step). The flask
  // uses the existing actions.useFlask; no healing logic is duplicated here.
  const flaskCharges = flask?.charges ?? 0;
  const itemActions = [
    ...getConsumables(inventory, "combat").map((s) => {
      const def = ITEMS[s.id];
      const mode = getConsumableTarget(def);
        const targetId = mode === "self" ? acting.id : mode === "party" ? "party" : null;
        return {
          key: s.id,
          name: s.name,
          qty: s.quantity,
          cost: "TURN",
          icon: getConsumableIcon(def),
          onClick: () => {
            if (needsTargetPicker(def)) {
              setConsumableTargeting(s.id);
              setMenuLevel("consumableTargets");
            } else {
              // Combat consumable use costs the acting character's full turn
              // (same mechanism as the Healing Flask — drain all AP via
              // spendAp), charged ONLY on a successful use. Exploration use is
              // free (no spendAp there). On failure the menu stays open.
              if (actions.useItem(s.id, targetId)) {
                actions.spendAp(acting.id, acting.ap);
                setMenuLevel(null);
              }
            }
          },
        };
      }),
    ...(flaskCharges > 0
      ? [{ key: "healingFlask", name: FLASK.name, qty: flaskCharges, cost: "TURN", onClick: () => setMenuLevel("flaskTargets") }]
      : []),
  ];

  const hasSkills = skillActions.length > 0;
  const hasItems = itemActions.length > 0;
  const canFreeAim = acting.ap >= 1;
  const submenuActions = menuLevel === "attack" ? attackActions : menuLevel === "skills" ? skillActions : menuLevel === "items" ? itemActions : [];

  return (
    <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 flex-col items-center gap-1 pointer-events-auto" style={{ paddingBottom: "env(safe-area-inset-bottom)" }}>
      {/* active character + member switcher */}
      <div className={`flex max-w-[96vw] items-center gap-2 ${CUT_SM} border border-teal-800/40 bg-[#0a1412]/85 px-2 py-1 backdrop-blur-md`}>
        <span className="font-mono text-[8px] text-teal-300/60">▸</span>
        <span className="font-mono text-[10px] font-bold uppercase tracking-wide text-teal-50">{charName(acting)}</span>
        {acting.id === "player" && acting.stance && (
          <span className={`font-mono text-[8px] font-bold ${STANCE_COLOR[acting.stance]}`}>{STANCE_LABEL[acting.stance]}</span>
        )}
        {acting.id === "rook" && oc > 0 && (
          <span className={`font-mono text-[8px] font-bold ${oc >= 80 ? "text-cyan-200 animate-pulse" : "text-cyan-400/80"}`}>OC{Math.round(oc)}</span>
        )}
        <div className="flex gap-0.5">
          {Array.from({ length: AP_MAX }, (_, i) => (
            <span key={i} className={`h-1.5 w-1.5 rounded-full ${acting.ap > i ? "bg-cyan-300" : "bg-white/10"}`} />
          ))}
        </div>
        <div className="h-4 w-px bg-teal-800/40" />
        <div className="flex gap-0.5">
          {activeMembers.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => !timing.attack && actions.setActing(m.id)}
              disabled={!!timing.attack}
              className={`pointer-events-auto rounded-full border px-1.5 py-0.5 font-mono text-[8px] uppercase tracking-wide transition-all active:scale-95 disabled:opacity-50 disabled:active:scale-100 touch-manipulation select-none ${
                combat.actingId === m.id
                  ? "border-teal-400/60 bg-teal-400/15 text-teal-100"
                  : "border-teal-800/30 bg-black/20 text-teal-200/40 active:bg-teal-900/30"
              }`}
            >
              {shortName(m)}
            </button>
          ))}
        </div>
      </div>

      {/* command menu / submenu / winding — smooth transitions */}
      <AnimatePresence mode="wait">
        {winding ? (
          <motion.div
            key="winding"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={MENU_T}
            className={`flex justify-center ${CUT_SM} border border-lime-400/50 bg-[#0a1412]/85 p-1.5 backdrop-blur-md`}
          >
            <button
              type="button"
              onClick={() => pressAttack()}
              className={`${ACT_BTN} ${CUT_SM} px-6 py-2.5 text-[11px] font-bold border-lime-300 bg-lime-500/30 text-lime-50 animate-pulse`}
            >
              NOW!{inFlight?.ability?.hits > 1 ? ` ${inFlight.hitIndex + 1}/${inFlight.ability.hits}` : ""}
            </button>
          </motion.div>
        ) : menuLevel === null ? (
          <motion.div
            key="top"
            initial={{ opacity: 0, x: -8 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -8 }}
            transition={MENU_T}
            className={`flex max-w-[96vw] gap-1.5 ${CUT_SM} border border-teal-800/40 bg-[#0a1412]/85 p-1.5 backdrop-blur-md`}
          >
            <CmdBtn icon={Sword} label="Attack" onClick={() => setMenuLevel("attack")} />
            <CmdBtn icon={Zap} label="Skills" onClick={() => hasSkills && setMenuLevel("skills")} disabled={!hasSkills} />
            <CmdBtn icon={Package} label="Items" onClick={() => hasItems && setMenuLevel("items")} disabled={!hasItems} badge={hasItems ? itemActions.length : null} />
            <CmdBtn icon={Target} label="Free Aim" onClick={() => canFreeAim && beginFreeAim()} disabled={!canFreeAim} accent="amber" />
          </motion.div>
        ) : menuLevel === "flaskTargets" ? (
          <FlaskCombatTargets
            members={combat.members}
            flaskCharges={flaskCharges}
            acting={acting}
            onBack={() => setMenuLevel("items")}
            onConfirm={() => setMenuLevel(null)}
          />
        ) : menuLevel === "consumableTargets" ? (
          <ConsumableCombatTargets
            itemId={consumableTargeting}
            members={combat.members}
            acting={acting}
            onBack={() => setMenuLevel("items")}
            onConfirm={() => { setMenuLevel(null); setConsumableTargeting(null); }}
          />
        ) : (
          <motion.div
            key={menuLevel}
            initial={{ opacity: 0, x: 8 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 8 }}
            transition={MENU_T}
            className={`flex max-w-[96vw] flex-col gap-1 ${CUT_SM} border border-teal-800/40 bg-[#0a1412]/85 p-1.5 backdrop-blur-md`}
          >
            <button
              type="button"
              onClick={() => setMenuLevel(null)}
              className="pointer-events-auto flex items-center gap-1 border-b border-teal-800/30 pb-1 font-mono text-[9px] uppercase tracking-wider text-teal-300/70 transition-colors active:scale-95 touch-manipulation select-none hover:text-teal-100"
            >
              <ChevronLeft className="h-3 w-3" /> Back
            </button>
            {submenuActions.map((a) => (
              <button
                key={a.key}
                type="button"
                onClick={a.onClick}
                disabled={a.disabled}
                className={`${ACT_BTN} ${CUT_SM} flex items-center justify-between px-3 py-2 text-[10px] font-bold border-teal-600/50 bg-teal-900/30 text-teal-50 active:bg-teal-700/50`}
              >
                <span className="flex items-center gap-1.5">
                  {a.icon && <ConsumableIcon name={a.icon} className="h-3 w-3 text-lime-300/80" />}
                  {a.name}
                  {a.hits && <span className="text-teal-300/60">×{a.hits}</span>}
                  {a.badge && <span className="text-amber-300/90">{a.badge}</span>}
                  {a.qty != null && <span className="text-teal-300/50">×{a.qty}</span>}
                </span>
                {a.cost ? (
                  <span className="ml-1.5 text-[9px] font-bold uppercase tracking-wide text-amber-300/80">{a.cost}</span>
                ) : a.ap != null ? (
                  <ApPill ap={a.ap} />
                ) : (
                  <span className="ml-1.5 text-[9px] text-teal-300/40">FREE</span>
                )}
              </button>
            ))}
            {submenuActions.length === 0 && (
              <div className="px-3 py-2 text-center font-mono text-[9px] uppercase tracking-wide text-teal-300/40">
                {menuLevel === "skills" ? "No skills available" : "No usable items"}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* End Turn — smaller secondary control, separated */}
      <button
        type="button"
        onClick={() => actions.startEnemyPhase()}
        disabled={winding}
        className={`pointer-events-auto flex items-center gap-1 ${CUT_SM} border border-teal-800/40 bg-black/50 px-4 py-1 font-mono text-[9px] uppercase tracking-wider text-teal-300/50 transition-all active:scale-95 disabled:opacity-30 disabled:active:scale-100 hover:text-teal-200/80 hover:border-teal-600/50 touch-manipulation select-none`}
      >
        <RotateCcw className="h-2.5 w-2.5" />
        End Turn{!IS_TOUCH && " [X]"}
      </button>
    </div>
  );
}
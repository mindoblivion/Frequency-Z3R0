// Development-only encounter QA harness. Hidden from normal players — only
// mounts when the app is opened with ?qa=1 (see src/game/dev.js). It teleports
// the player near a selected enemy and calls the existing
// actions.beginEncounter entry point, so the full BattleTransition →
// PartyField staging → camera choreography → startCombat pipeline runs
// unchanged. No production combat logic or encounter timing is modified.
import { useEffect, useState } from "react";
import { useGame, getState, actions } from "@/game/store";
import { ENEMIES } from "@/game/combat";
import { ZONES, FLAGS } from "@/game/world";
import { isDevQA, enableDevQA, setQaPanelOpen } from "@/game/dev";
import { cine } from "@/game/combatCamera";
import { playerPosition } from "@/game/playerRef";
import { timing as combatTiming } from "@/game/partyCombat";

const ENEMY_LABELS = {
  "highway-raider": "Raider",
  "administrator-sentry": "Sentry",
  "irradiated-mutant": "Mutant",
  "warden": "Warden",
};

const ZONE_LABELS = {
  reservoir: "Reservoir",
  dryGulch: "Dry Gulch",
  quietStretch: "Quiet Stretch",
  overworld: "The Wastes",
};

// front/rear/left/right are cardinal approaches; wall uses the nearest collider
// (wreck/ruin stress), slope uses the largest collider (tallest geometry).
const APPROACHES = ["front", "rear", "left", "right", "wall", "slope"];

function nearestCollider(pos, colliders) {
  let best = null;
  let bestD = Infinity;
  for (const c of colliders) {
    const d = (c.x - pos.x) ** 2 + (c.z - pos.z) ** 2;
    if (d < bestD) {
      bestD = d;
      best = c;
    }
  }
  return best;
}

function largestCollider(colliders) {
  let best = null;
  let bestR = -1;
  for (const c of colliders) if (c.r > bestR) { bestR = c.r; best = c; }
  return best;
}

// player yaw (degrees) so a character at (px,pz) faces (tx,tz). The Player
// controller's forward at yaw θ is (sin θ, -cos θ), so θ = atan2(dx, -dz).
function yawToFace(px, pz, tx, tz) {
  const rad = Math.atan2(tx - px, -(tz - pz));
  return ((rad * 180) / Math.PI + 360) % 360;
}

function playerPosForApproach(enemy, approach) {
  const colliders = ZONES[enemy.zone]?.colliders || [];
  const d = Math.max(7, enemy.aggroRadius - 1); // just inside aggro, like a real approach
  const { x: ex, z: ez } = enemy.spawn;
  if (approach === "front") return { x: ex, z: ez + d, yaw: 0 };
  if (approach === "rear") return { x: ex, z: ez - d, yaw: 180 };
  if (approach === "left") return { x: ex - d, z: ez, yaw: 90 };
  if (approach === "right") return { x: ex + d, z: ez, yaw: 270 };
  const col = approach === "wall" ? nearestCollider(enemy.spawn, colliders) : largestCollider(colliders);
  if (!col) return { x: ex, z: ez + d, yaw: 0 };
  // place the player just outside the collider, on the side toward the enemy,
  // so the player↔enemy line runs near the geometry and the camera sweep +
  // anti-clipping are exercised.
  const dx = ex - col.x;
  const dz = ez - col.z;
  const len = Math.hypot(dx, dz) || 1;
  const off = col.r + 2.5;
  const px = col.x + (dx / len) * off;
  const pz = col.z + (dz / len) * off;
  return { x: px, z: pz, yaw: yawToFace(px, pz, ex, ez) };
}

// Teleport the player via the existing actions.travel (which the Player
// controller reads to reposition + snap), then trigger the encounter through
// the same beginEncounter entry point the world uses. The transition pipeline
// runs unchanged.
function triggerEncounter(enemyId, approach, ambush = false) {
  const st = getState();
  if (st.combat || st.encounter) return; // never stack encounters
  const enemy = ENEMIES[enemyId];
  if (!enemy) return;
  clearBlockingState();
  const pos = playerPosForApproach(enemy, approach);
  actions.travel(enemy.zone, { x: pos.x, z: pos.z, yaw: pos.yaw });
  // let the Player controller apply the new spawn and publish playerPosition
  // before the encounter begins (a couple of frames)
  setTimeout(() => {
    if (!getState().combat && !getState().encounter) actions.beginEncounter(enemy, { ambush });
  }, 160);
}

// Dev-only zone teleport: jumps to a zone's spawn without triggering an
// encounter, so the agent can verify overworld models, respawn behavior, and
// pickup/interactable placement in any region. Uses the existing
// actions.travel entry point (same as fast-travel) — no new movement logic.
// Clear any blocking UI state (paused, dialogue, menus, tutorial) so the
// player can move and act freely after a QA action. The close* actions also
// clear `paused`, so this covers a stray Escape-pause, open menus, and the
// onboarding tutorial — all of which would otherwise block WASD movement.
function clearBlockingState() {
  const st = getState();
  actions.setPaused(false);
  if (st.dialogue) actions.closeDialogue();
  if (st.flagMenu) actions.closeFlagMenu();
  if (st.progressionOpen) actions.closeProgression();
  if (st.wristUnitOpen) actions.closeWristUnit();
  if (st.camp) actions.closeCamp();
  if (st.tutorial?.active) actions.endTutorial();
}

function teleportToZone(zoneId) {
  const st = getState();
  if (st.combat || st.encounter || st.combatResult) return;
  const z = ZONES[zoneId];
  if (!z) return;
  clearBlockingState();
  actions.travel(zoneId, { x: z.spawn.x, z: z.spawn.z, yaw: z.spawn.yaw ?? 0 });
  actions.showMessage(`Teleported to ${z.name}.`);
}

// Dev-only scout: teleports near an enemy but OUTSIDE its aggro radius (and
// facing it), so the agent can verify the overworld model without triggering
// combat. The player can then click the enemy or use Trigger to engage.
function scoutEnemy(enemyId) {
  const st = getState();
  if (st.combat || st.encounter) return;
  const enemy = ENEMIES[enemyId];
  if (!enemy) return;
  clearBlockingState();
  const { x: ex, z: ez } = enemy.spawn;
  // Place the player just outside contact range so the overworld model is
  // visible up close and a few steps forward trigger the encounter — close
  // enough for QA agents that navigate via keyboard taps.
  const bodyR = enemy.bodyRadius ?? 0.6;
  const d = bodyR + 5;
  actions.travel(enemy.zone, { x: ex, z: ez + d, yaw: 0 });
  actions.showMessage(`Scouting ${enemy.name} at (${ex}, ${ez}).`);
}

// Dev-only narrative shortcuts: teleport the player within interact range of
// a zone interactable (or faction flag) so QA agents that can't drive the 3D
// world can still reach dialogue choices, flag menus, quest advancement,
// reputation shifts, and the branching ending path. Teleports use the existing
// actions.travel entry point; dialogues and flag menus open through the same
// actions the in-world E-key handler calls — no production logic is modified.
function gotoInteractable(it) {
  const st = getState();
  if (st.combat || st.encounter || st.combatResult) return;
  clearBlockingState();
  // stand just south of the target, facing it, inside the E-interact radius
  actions.travel(st.zone, { x: it.x, z: it.z + 1.6, yaw: 180 });
  // wait for the Player to apply the spawn and InteractionSystem to register
  // the target as nearby, then open the dialogue the E key would open
  setTimeout(() => {
    const s = getState();
    if (!s.combat && !s.encounter && !s.dialogue) {
      actions.openDialogue(s.nearby || { kind: "interactable", ...it });
    }
  }, 240);
}

// Teleport next to a faction flag (navigation beacon) without opening menus —
// the agent can then press E (or the QA Interact button) to raise the flag,
// rest, or fast-travel.
function gotoFlag(f) {
  const st = getState();
  if (st.combat || st.encounter || st.combatResult) return;
  clearBlockingState();
  actions.travel(f.zone, { x: f.x, z: f.z + 2, yaw: 180 });
  actions.showMessage(`Standing at ${f.label} — press E (or QA Interact) to raise it.`);
}

// Dev-only replica of the InteractionSystem E-key handler for agents whose
// keyboard events are unreliable: opens the flag menu or dialogue for
// whatever the player currently stands next to.
function interactHere() {
  const st = getState();
  if (st.combat || st.encounter) return;
  clearBlockingState();
  if (st.nearbyFlag) {
    actions.openFlagMenu(st.nearbyFlag.id);
    return;
  }
  if (st.nearby) actions.openDialogue(st.nearby);
}

// Dev-only instant win: deals massive damage to the current enemy so the
// victory pipeline (rewards, flags, reputation, loot, result screen) runs
// without a full playthrough. Lets QA agents verify post-combat steps
// (warden_plating, faction rep, scrap, non-respawn, pickups) quickly.
function devWinCombat() {
  const st = getState();
  if (!st.combat) return;
  actions.hitEnemy(99999);
}

// Dev-only: skip directly to the enemy phase so QA agents can verify the
// enemy's attack telegraphs (e.g. the Warden's 5 attacks) without playing
// through the party phase. Clears any active timing window, then starts the
// enemy phase via the existing actions.startEnemyPhase entry point.
function forceEnemyTurn() {
  const st = getState();
  if (!st.combat || st.combat.phase !== "party") return;
  combatTiming.attack = null;
  combatTiming.defense = null;
  combatTiming.freeAim = null;
  actions.startEnemyPhase();
}

// Dev-only hard reset: abort the current encounter/combat and release the
// cinematic camera so the next preset can be triggered without fighting.
// Calls existing store actions only; no production combat logic is changed.
function endCombatNow() {
  actions.endEncounter();
  actions.endCombat();
  actions.clearCombatResult();
  cine.active = false;
  cine.mode = null;
  cine.requestSnap = true;
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export default function DevEncounterHarness() {
  const [open, setOpen] = useState(true);
  const [enemyId, setEnemyId] = useState("highway-raider");
  const [approach, setApproach] = useState("front");
  const [cycling, setCycling] = useState(false);
  const [ambush, setAmbush] = useState(false);
  const [, forceQa] = useState(0);
  const [coords, setCoords] = useState({ x: 0, z: 0 });
  // Runtime QA toggle: backtick (~) enables the harness without ?qa=1, so
  // automated test agents that can't drive the 3D world can still reach any
  // zone and trigger encounters. The listener runs before the isDevQA() early
  // return so it stays active even while the harness is hidden.
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "`" || e.key === "~") {
        e.preventDefault();
        enableDevQA();
        forceQa((n) => n + 1);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  useGame(); // re-render on store changes so the Trigger button disables in combat

  // When the panel is open, exit pointer lock and signal the Player controller
  // to skip pointer-lock requests — otherwise pointer lock captures all mouse
  // events to the canvas, making the panel's buttons unclickable.
  useEffect(() => {
    setQaPanelOpen(open);
    if (open) document.exitPointerLock?.();
    return () => setQaPanelOpen(false);
  }, [open]);

  // Live coordinate readout — polls the player's world position so the agent
  // can confirm movement and verify it reached a target location.
  useEffect(() => {
    const id = setInterval(() => {
      setCoords({ x: playerPosition.current.x, z: playerPosition.current.z });
    }, 200);
    return () => clearInterval(id);
  }, []);

  if (!isDevQA()) return null;

  const st = getState();
  const busy = !!(st.combat || st.encounter || st.combatResult);

  const runCycle = async () => {
    if (cycling) return;
    setCycling(true);
    try {
      for (const id of Object.keys(ENEMIES)) {
        // wait for a clear state before each encounter
        while (getState().combat || getState().encounter || getState().combatResult) {
          await wait(200);
        }
        triggerEncounter(id, approach);
        // wait until the encounter begins, then until it fully clears
        // (the dev fights and dismisses the result screen)
        let guard = 0;
        while (!getState().combat && !getState().encounter) {
          if (++guard > 50) break;
          await wait(100);
        }
        while (getState().combat || getState().encounter || getState().combatResult) {
          await wait(200);
        }
        await wait(400);
      }
    } finally {
      setCycling(false);
    }
  };

  const btn = (key, active, disabled, onClick, label) => (
    <button
      key={key}
      disabled={disabled}
      onClick={onClick}
      className={`text-[9px] uppercase py-1 rounded border ${active ? "border-cyan-300 bg-cyan-400 text-black font-bold" : "border-cyan-500/30 text-cyan-300/70"} disabled:opacity-40`}
    >
      {active ? "▶ " : ""}{label}
    </button>
  );

  return (
    <div
      className="absolute pointer-events-auto"
      style={{ left: "0.5rem", bottom: "calc(5rem + env(safe-area-inset-bottom))", zIndex: 50 }}
    >
      {open ? (
        <div
          className="rounded-md border border-cyan-500/40 bg-black/85 backdrop-blur p-2.5 w-[176px]"
          style={{ fontFamily: "ui-monospace, monospace" }}
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-[10px] uppercase tracking-[0.2em] text-cyan-300">QA // Encounters</span>
            <button onClick={() => setOpen(false)} className="text-cyan-300/70 text-xs px-1">–</button>
          </div>

          <div className="text-[9px] font-mono text-cyan-400/70 mb-2">
            Pos ({coords.x.toFixed(1)}, {coords.z.toFixed(1)}){ENEMIES[enemyId]?.spawn ? <span className="text-cyan-500/50"> → {ENEMIES[enemyId].name} ({ENEMIES[enemyId].spawn.x}, {ENEMIES[enemyId].spawn.z})</span> : null}
          </div>

          <div className="text-[9px] uppercase tracking-widest text-cyan-400/60 mb-1">Zone</div>
          <div className="grid grid-cols-2 gap-1 mb-2">
            {Object.keys(ZONES).map((id) =>
              btn(id, false, busy || cycling, () => teleportToZone(id), ZONE_LABELS[id] || id)
            )}
          </div>

          <div className="text-[9px] uppercase tracking-widest text-cyan-400/60 mb-1">Narrative — Goto & Talk</div>
          <div className="grid grid-cols-2 gap-1 mb-1 max-h-28 overflow-y-auto">
            {(ZONES[st.zone]?.interactables || []).map((it) =>
              btn(it.id, false, busy || cycling, () => gotoInteractable(it), it.label.length > 14 ? `${it.label.slice(0, 13)}…` : it.label)
            )}
          </div>
          <div className="grid grid-cols-2 gap-1 mb-1">
            {FLAGS.filter((f) => f.zone === st.zone).map((f) =>
              btn(f.id, false, busy || cycling, () => gotoFlag(f), f.label.replace(" Flag", ""))
            )}
            <button
              disabled={busy || cycling}
              onClick={interactHere}
              className="text-[9px] uppercase py-1 rounded border border-teal-400/60 bg-teal-500/15 text-teal-100 disabled:opacity-40"
            >
              Interact [E]
            </button>
          </div>

          <div className="text-[9px] uppercase tracking-widest text-cyan-400/60 mb-1">Enemy</div>
          <div className="grid grid-cols-3 gap-1 mb-2">
            {Object.keys(ENEMIES).map((id) =>
              btn(id, enemyId === id, cycling, () => setEnemyId(id), ENEMY_LABELS[id] || id)
            )}
          </div>

          <div className="text-[9px] uppercase tracking-widest text-cyan-400/60 mb-1">Approach</div>
          <div className="grid grid-cols-3 gap-1 mb-2">
            {APPROACHES.map((a) =>
              btn(a, approach === a, cycling, () => setApproach(a), a === "wall" ? "Wall/Ruin" : a === "slope" ? "Slope" : a)
            )}
          </div>

          <button
            onClick={() => setAmbush(!ambush)}
            className={`w-full text-[9px] uppercase tracking-widest py-1 rounded border mb-2 ${ambush ? "border-amber-400 bg-amber-500/20 text-amber-100" : "border-cyan-500/30 text-cyan-300/70"}`}
          >
            Ambush {ambush ? "On" : "Off"}
          </button>
          <button
            disabled={busy || cycling}
            onClick={() => triggerEncounter(enemyId, approach, ambush)}
            className="w-full text-[10px] uppercase tracking-widest py-1.5 rounded border border-cyan-400 bg-cyan-500/25 text-cyan-50 mb-1 disabled:opacity-40"
          >
            Trigger
          </button>
          <button
            disabled={busy || cycling}
            onClick={() => scoutEnemy(enemyId)}
            className="w-full text-[10px] uppercase tracking-widest py-1.5 rounded border border-teal-400/60 bg-teal-500/15 text-teal-100 mb-1 disabled:opacity-40"
          >
            Scout
          </button>
          <button
            disabled={busy || cycling}
            onClick={runCycle}
            className="w-full text-[10px] uppercase tracking-widest py-1.5 rounded border border-amber-400/70 bg-amber-500/15 text-amber-100 disabled:opacity-40"
          >
            {cycling ? "Cycling…" : "Multi-Enemy"}
          </button>
          <button
            disabled={!busy}
            onClick={forceEnemyTurn}
            className="w-full text-[10px] uppercase tracking-widest py-1.5 rounded border border-purple-400/60 bg-purple-500/15 text-purple-100 disabled:opacity-30 mt-1"
          >
            Force Enemy Turn
          </button>
          <button
            disabled={!busy}
            onClick={devWinCombat}
            className="w-full text-[10px] uppercase tracking-widest py-1.5 rounded border border-green-400/60 bg-green-500/15 text-green-100 disabled:opacity-30 mt-1"
          >
            Dev Win
          </button>
          <button
            disabled={!busy}
            onClick={endCombatNow}
            className="w-full text-[10px] uppercase tracking-widest py-1.5 rounded border border-red-400/60 bg-red-500/15 text-red-100 disabled:opacity-30 mt-1"
          >
            End Combat
          </button>
        </div>
      ) : (
        <button
          onClick={() => setOpen(true)}
          className="text-[10px] uppercase tracking-[0.2em] text-cyan-300 border border-cyan-500/40 bg-black/80 rounded px-2 py-1"
        >
          QA
        </button>
      )}
    </div>
  );
}
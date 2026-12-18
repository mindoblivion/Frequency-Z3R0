// Battle-scene transition driver. Once an encounter is detected (aggro radius
// or ambush strike — see store.beginEncounter), exploration is locked and the
// camera sweeps from the follow rig into a side framing of the crew and the
// enemy — the battle presentation. When the sweep settles, the EXISTING
// turn-based combat system initializes via the same startCombat entry point
// and the combat HUD appears. No combat logic is changed here; this only
// sequences the entry and owns the camera during the sweep.
//
// Pipeline: EXPLORATION → encounter detected → ENCOUNTER LOCK (450ms, FOV
// narrows for tension) → COMBAT PRESENTATION (900ms, eased camera sweep +
// crew staging) → combat initialization → BATTLE.
//
// The lock holds the follow-cam framing while the FOV gently narrows for a
// tunnel-vision beat. The sweep then eases (smoothstep) the camera along an
// arc — rising, pivoting to a wide side framing of the crew↔enemy line, with
// a rule-of-thirds look offset — and eases the FOV back. At engage the camera
// blends (not snaps) back to the follow rig via cine.requestBlend.
import { useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { getState, actions } from "@/game/store";
import { ENEMIES } from "@/game/combat";
import { timing, resetTiming } from "@/game/partyCombat";
import { cine } from "@/game/combatCamera";
import { playerPosition } from "@/game/playerRef";
import { ZONES } from "@/game/world";
import { combatCameraEnabled } from "@/game/settings";

const LOCK_MS = 450; // encounter transition: movement locks, camera holds
const SWEEP_MS = 900; // combat presentation: camera swings into battle framing
const TRANSITION_MS = LOCK_MS + SWEEP_MS;
const DEFAULT_FOV = 72;
const TENSION_FOV = 66; // FOV narrows during the lock for a tunnel-vision beat

const _dir = new THREE.Vector3();
const _side = new THREE.Vector3();
const _mid = new THREE.Vector3();
const _camPos = new THREE.Vector3();
const _look = new THREE.Vector3();

// smoothstep ease-in-out for intentional, directed camera motion
const smoothstep = (t) => t * t * (3 - 2 * t);

// shared completion: hand the scene to the existing combat engine
function engage(enemy, ambush) {
  resetTiming();
  actions.startCombat(enemy, { ambush });
  if (ambush) {
    timing.flash = { text: "AMBUSH", kind: "good", t: Date.now() };
    actions.showMessage(`You catch the ${enemy.name} off-guard — AMBUSH! Your crew strikes first.`);
  } else {
    actions.showMessage(enemy.intro);
  }
  actions.endEncounter();
  // hand the camera to the dedicated CombatArena (the battle presentation
  // layer) — it blends from this sweep into the arena combat camera
  cine.active = true;
  cine.mode = "arena";
  cine.requestBlend = false;
  }

// push the camera out of any zone collider it would be inside (anti-clipping)
function pushOutOfColliders(pos, colliders, margin) {
  // Iterate to convergence: pushing out of one collider can drop the camera
  // into a neighbour, which a single pass leaves it stuck inside (clipping).
  // Runs at most 3 passes — enough for the clustered walls/ruins in the valley.
  for (let iter = 0; iter < 3; iter++) {
    let moved = false;
    for (const col of colliders) {
      const dx = pos.x - col.x;
      const dz = pos.z - col.z;
      const r = col.r + margin;
      const d2 = dx * dx + dz * dz;
      if (d2 < r * r && d2 > 1e-6) {
        const d = Math.sqrt(d2);
        pos.x = col.x + (dx / d) * r;
        pos.z = col.z + (dz / d) * r;
        moved = true;
      }
    }
    if (!moved) break;
  }
}

export default function BattleTransition() {
  const camera = useThree((s) => s.camera);
  // camera position captured at the lock, so the sweep can arc from it
  const sweepStart = useRef(null);

  useFrame(() => {
    const state = getState();
    const enc = state.encounter;
    if (!enc) {
      if (sweepStart.current) sweepStart.current = null;
      return;
    }
    if (state.paused) return; // hold the sweep while a menu is open
    const enemy = ENEMIES[enc.enemyId];
    if (!enemy) {
      // unknown id (removed config) — just clear the lock, no combat
      camera.fov = DEFAULT_FOV;
      camera.updateProjectionMatrix();
      actions.endEncounter();
      cine.active = false;
      cine.mode = null;
      cine.requestSnap = true;
      sweepStart.current = null;
      return;
    }

    // countdown runs regardless of camera mode; combat starts when it ends
    if (Date.now() - enc.startedAt >= TRANSITION_MS) {
      camera.fov = DEFAULT_FOV;
      camera.updateProjectionMatrix();
      engage(enemy, enc.ambush);
      return;
    }

    // Static combat camera setting: keep the third-person rig, just lock
    if (!combatCameraEnabled()) return;

    // take camera ownership for the sweep (Player's rig steps aside while
    // cine.active and keeps publishing the player's position)
    cine.active = true;
    cine.mode = "encounter";
    cine.holdUntil = Date.now() + 400; // keep CombatCamera from releasing early

    const elapsed = Date.now() - enc.startedAt;

    // --- LOCK phase (0–450ms): FOV narrows for tension, camera holds ---
    if (elapsed < LOCK_MS) {
      if (!sweepStart.current) {
        sweepStart.current = { pos: camera.position.clone() };
      }
      const lockProg = smoothstep(elapsed / LOCK_MS);
      camera.fov = DEFAULT_FOV + (TENSION_FOV - DEFAULT_FOV) * lockProg;
      camera.updateProjectionMatrix();
      return;
    }

    // --- SWEEP phase (450–1350ms): eased camera choreography ---
    if (!sweepStart.current) {
      sweepStart.current = { pos: camera.position.clone() };
    }

    const t = smoothstep(Math.min(1, (elapsed - LOCK_MS) / SWEEP_MS));

    // direction from player to enemy (positions are frozen during the lock)
    const p = playerPosition.current;
    const e = enemy.spawn;
    _dir.set(e.x - p.x, 0, e.z - p.z);
    const dist = Math.max(_dir.length(), 0.001);
    _dir.x /= dist;
    _dir.z /= dist;
    _mid.set((p.x + e.x) / 2, 0, (p.z + e.z) / 2);

    // framing: wide enough to include the staging party, to one side of the
    // player↔enemy line. Pick the side that sits in fewer colliders so the
    // camera isn't shoved into a wall/ruin — cleaner framing near geometry.
    const colliders = ZONES[state.zone]?.colliders || [];
    const radius = 3.4 + dist * 0.55;
    const sideScore = (sx, sz) => {
      const cx = _mid.x + sx * radius - _dir.x * 0.3;
      const cz = _mid.z + sz * radius - _dir.z * 0.3;
      let n = 0;
      for (const col of colliders) {
        const dx = cx - col.x, dz = cz - col.z, rr = col.r + 0.4;
        if (dx * dx + dz * dz < rr * rr) n++;
      }
      return n;
    };
    const sAx = -_dir.z, sAz = _dir.x;
    const sBx = _dir.z, sBz = -_dir.x;
    const useB = sideScore(sBx, sBz) < sideScore(sAx, sAz);
    _side.set(useB ? sBx : sAx, 0, useB ? sBz : sAz);
    const targetX = _mid.x + _side.x * radius - _dir.x * 0.3;
    const targetZ = _mid.z + _side.z * radius - _dir.z * 0.3;

    // height: arc from the follow-cam height up to an elevated angle, with a
    // subtle lift at the apex, then settle into the final framing
    const startHeight = sweepStart.current.pos.y;
    const endHeight = 1.6 + dist * 0.1;
    const arcLift = Math.sin(t * Math.PI) * 0.45; // peaks at the sweep midpoint
    const height = startHeight + (endHeight - startHeight) * t + arcLift;

    // interpolate from the locked start position to the battle framing
    _camPos.set(
      sweepStart.current.pos.x + (targetX - sweepStart.current.pos.x) * t,
      height,
      sweepStart.current.pos.z + (targetZ - sweepStart.current.pos.z) * t
    );

    // anti-clipping: keep the camera out of zone colliders and above the ground
    pushOutOfColliders(_camPos, colliders, 0.4);
    _camPos.y = Math.max(_camPos.y, 0.6);
    camera.position.copy(_camPos);

    // lookAt: blend from the player (follow-cam focus) toward the midpoint of
    // the line, with a slight rule-of-thirds shift toward the enemy for weight
    const lookEndX = _mid.x + _dir.x * dist * 0.12;
    const lookEndZ = _mid.z + _dir.z * dist * 0.12;
    _look.set(
      p.x + (lookEndX - p.x) * t,
      1.15 + 0.1 * t,
      p.z + (lookEndZ - p.z) * t
    );
    camera.lookAt(_look);

    // ease FOV back from tension to default as the sweep settles
    camera.fov = TENSION_FOV + (DEFAULT_FOV - TENSION_FOV) * t;
    camera.updateProjectionMatrix();
  });

  return null;
}
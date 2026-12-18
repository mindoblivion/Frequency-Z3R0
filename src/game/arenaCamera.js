// Dedicated combat camera system for the CombatArena. Pure presentation:
// reads the battlefield orientation, combatant positions (`actors`), the live
// timing/action state, and the zone colliders, then drives the camera with
// frame-rate-independent damping — smooth, stable, readable. It never snaps,
// never flips sides, stays above the surface and out of walls/props, and only
// eases a subtle push-in on important moments (perfect hits, counters, parries,
// finishing blows). No combat logic is touched; the caller owns the
// BattleTransition hand-off and the combat-end release.
import * as THREE from "three";
import { cine } from "./combatCamera";

const ENEMY_DIST = 8;       // party↔enemy spacing (matches CombatArena formation)
const BASE_SIDE = 11;       // camera offset perpendicular to the battle line
const BASE_HEIGHT = 4.6;
const MIN_HEIGHT = 1.4;     // never dip below the battlefield surface
const COLLIDER_MARGIN = 0.5;// safe clearance from walls/props/ruins
const MIN_SIDE = 4;         // never collapse onto the battle line
const POS_K = 5;            // position damping rate (1/s) — smooth, ~0.5s settle
const LOOK_K = 7;           // look damping rate (1/s) — snappier, focus stays locked
const BLEND_MS = 480;       // hand-off from the encounter sweep into arena framing

const _final = new THREE.Vector3();
const _desiredPos = new THREE.Vector3();
const _desiredLook = new THREE.Vector3();

export function createArenaCamState() {
  return {
    inited: false,
    pos: new THREE.Vector3(),   // smoothed camera position
    look: new THREE.Vector3(),  // smoothed look target
    pushUntil: 0,
    pushStrength: 0,
    lastFlashT: 0,
  };
}

// push a position out of every zone collider it sits inside. Iterated (≤3) so
// correcting out of one collider doesn't park the camera inside a neighbour —
// the clustered walls/ruins in the valley need more than a single pass.
function pushOutOfColliders(pos, colliders, margin) {
  for (let iter = 0; iter < 3; iter++) {
    let moved = false;
    for (const col of colliders) {
      const dx = pos.x - col.x, dz = pos.z - col.z;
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

// acting character + target from the live combat/timing state (no duplicate state)
function actionFocus(ctx) {
  const { timing, actors } = ctx;
  const a = timing.attack, d = timing.defense, fa = timing.freeAim;
  if (fa) return { mode: "freeAim", focus: actors.enemy, target: actors.enemy, spread: 1.5 };
  if (a) {
    const f = a.memberId ? actors.members[a.memberId] : null;
    return { mode: "attack", focus: f || actors.enemy, target: actors.enemy, spread: 1, big: !!(a.inclination || a.overcharged) };
  }
  if (d) {
    const f = d.targetId ? actors.members[d.targetId] : null;
    return { mode: "defense", focus: f || actors.enemy, target: actors.enemy, spread: d.aoe ? 1.7 : 1, aoe: !!d.aoe };
  }
  return { mode: null, focus: null, target: null, spread: 1 };
}

export function arenaCameraStep(cam, st, ctx, delta) {
  const now = Date.now();
  const o = ctx.orient;

  // own the camera for the whole combat; Player's follow rig stands down while
  // cine.active and keeps publishing the player's position
  cine.active = true;
  cine.mode = "arena";
  cine.holdUntil = now + 400;

  // first frame: seed the smoothed pose from the live camera so damping eases
  // from wherever the encounter sweep left it (no snap to the framing)
  if (!st.inited) {
    st.pos.copy(cam.position);
    st.look.set(o.px + o.dx * (ENEMY_DIST / 2), 1.2, o.pz + o.dz * (ENEMY_DIST / 2));
    st.inited = true;
  }

  const centerX = o.px + o.dx * (ENEMY_DIST / 2);
  const centerZ = o.pz + o.dz * (ENEMY_DIST / 2);

  // --- framing: stable side-on three-quarter, pulled back for wide actions ---
  const f = actionFocus(ctx);
  const living = (ctx.combat.members || []).filter((m) => m.hp > 0).length;
  let spread = f.spread + Math.max(0, living - 2) * 0.12; // bigger crew → a touch more room
  spread = Math.min(spread, 2.0);
  const side = Math.max(MIN_SIDE, BASE_SIDE * (0.85 + 0.25 * spread));
  const height = BASE_HEIGHT * (0.9 + 0.2 * spread);

  // the perpendicular side is fixed at combat start (captured in `orient`) so
  // the camera never flips sides or re-orients the battlefield mid-fight
  _desiredPos.set(centerX + o.perpX * side, height, centerZ + o.perpZ * side);
  // very subtle breathe for life (never enough to read as camera motion)
  const bt = now * 0.0006;
  _desiredPos.x += Math.sin(bt) * 0.06;
  _desiredPos.z += Math.sin(bt * 1.3) * 0.05;
  _desiredPos.y += Math.sin(bt * 1.3) * 0.04;

  // --- look: battlefield center, gently biased toward acting char + target ---
  _desiredLook.set(centerX, 1.2, centerZ);
  if (f.focus) {
    const bias = 0.3;
    _desiredLook.x += (f.focus.x - centerX) * bias;
    _desiredLook.z += (f.focus.z - centerZ) * bias;
    if (f.target && f.target !== f.focus) {
      _desiredLook.x += (f.target.x - centerX) * bias * 0.5;
      _desiredLook.z += (f.target.z - centerZ) * bias * 0.5;
    }
  }

  // --- subtle cinematic push-in: only on important moments, eased in and out ---
  const flash = ctx.timing.flash;
  if (flash && flash.t !== st.lastFlashT && flash.kind === "good") {
    st.lastFlashT = flash.t;
    st.pushUntil = now + 380;
    st.pushStrength = f.big ? 0.18 : 0.13;
  }
  // finishing-blow windup: a gentle held push as the enemy is about to fall
  const maxHp = ctx.combat.enemy?.maxHp || 1;
  const hpPct = (ctx.combat.enemy?.hp ?? 0) / maxHp;
  if (f.mode === "attack" && hpPct > 0 && hpPct < 0.25 && st.pushUntil < now) {
    st.pushUntil = now + 220;
    st.pushStrength = 0.1;
  }
  let push = 0;
  if (now < st.pushUntil) {
    const remain = (st.pushUntil - now) / 380;
    push = st.pushStrength * Math.sin(Math.min(1, Math.max(0, remain)) * Math.PI);
  }
  _desiredPos.x -= o.dx * push * 2.0;
  _desiredPos.z -= o.dz * push * 2.0;
  _desiredPos.y -= push * 0.8;

  // --- geometry clearance: above the surface and out of walls/props ---
  pushOutOfColliders(_desiredPos, ctx.colliders, COLLIDER_MARGIN);
  _desiredPos.y = Math.max(_desiredPos.y, MIN_HEIGHT);

  // --- smooth hand-off from the encounter sweep, then stable damping ---
  const elapsed = now - o.startedAt;
  const blend = Math.min(1, elapsed / BLEND_MS);
  if (blend < 1) {
    _final.copy(_desiredPos);
    const e = blend * blend * (3 - 2 * blend); // smoothstep
    _desiredPos.lerpVectors(o.camStart, _final, e);
  }

  // frame-rate-independent damping toward the desired pose (no snapping)
  const kp = 1 - Math.exp(-POS_K * Math.min(delta, 0.05));
  const kl = 1 - Math.exp(-LOOK_K * Math.min(delta, 0.05));
  st.pos.lerp(_desiredPos, kp);
  st.look.lerp(_desiredLook, kl);

  cam.position.copy(st.pos);
  cam.lookAt(st.look);
}

// combat ended: hand the camera back to the exploration follow rig (smooth blend)
export function releaseArenaCam(st) {
  cine.active = false;
  cine.mode = null;
  cine.requestBlend = true;
  st.inited = false;
  st.pushUntil = 0;
  st.lastFlashT = 0;
}
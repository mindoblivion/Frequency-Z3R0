// Third-person over-the-shoulder controller. Owns the character's world
// position/facing, the follow camera (offset to one side, smoothed, with
// collision pull-in), desktop pointer-lock look, touch drag-look and the
// shared playerPosition ref used by interactions/combat.
import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { useGame, getState, actions } from "@/game/store";
import { ZONES } from "@/game/world";
import { playerPosition, playerIntent } from "@/game/playerRef";
import { moveInput, IS_TOUCH } from "@/game/input";
import { isDevQA, isQaPanelOpen } from "@/game/dev";
import PlayerModel from "./PlayerModel";
import { cine } from "@/game/combatCamera";
import { conclusion } from "@/game/battleConclusion";

const PLAYER_R = 0.45;
const CAM_DIST = 3.6; // boom length
const SHOULDER = 0.8; // side offset for over-the-shoulder framing
const CAM_MIN_T = 0.22; // collision pull-in floor along the boom
const COLLISION_MARGIN = 0.3;
const MOVE_GRACE_MS = 300; // a key TAP moves for this long (automation can't hold keys)
const TURN_SPEED = 2.6; // rad/s — keyboard turn rate (arrow left/right)

const _target = new THREE.Vector3();

export default function Player() {
  const { zone, spawn } = useGame();
  const camera = useThree((s) => s.camera);
  const gl = useThree((s) => s.gl);
  const rig = useRef();
  const motion = useRef({ speed: 0, phase: 0, blend: 0 });
  const keys = useRef({}).current;
  const moveGrace = useRef({}).current;

  // controller state — persists across renders
  const ctl = useRef(null);
  if (!ctl.current) {
    ctl.current = {
      pos: new THREE.Vector3(0, 0, 34),
      yaw: 0, // input facing (steered by mouse/drag)
      yawS: 0, // smoothed character facing — shared by body and camera so they turn in sync
      pitch: 0.14,
      camPos: new THREE.Vector3(0, 2, 40),
      snap: true,
    };
  }
  const c = ctl.current;

  // spawn placement per zone
  useEffect(() => {
    c.pos.set(spawn.x, 0, spawn.z);
    c.yaw = typeof spawn.yaw === "number" ? THREE.MathUtils.degToRad(spawn.yaw) : 0;
    c.yawS = c.yaw;
    c.snap = true;
  }, [c, zone, spawn]);

  // keyboard — some environments (automation, virtual keyboards) dispatch
  // events without a `code`, so fall back to deriving it from `key`
  useEffect(() => {
    const codeOf = (e) => {
      if (e.code) return e.code;
      const k = (e.key || "").toUpperCase();
      if (k.length === 1 && k >= "A" && k <= "Z") return `Key${k}`;
      if (k === "SHIFT") return "ShiftLeft";
      if (k === "ARROWUP") return "ArrowUp";
      if (k === "ARROWDOWN") return "ArrowDown";
      if (k === "ARROWLEFT") return "ArrowLeft";
      if (k === "ARROWRIGHT") return "ArrowRight";
      // legacy keyCode fallback for automation/virtual keyboards
      if (e.keyCode && e.keyCode >= 65 && e.keyCode <= 90) return `Key${String.fromCharCode(e.keyCode)}`;
      return null;
    };
    const onDown = (e) => {
      const c = codeOf(e);
      if (c) {
        keys[c] = true;
        // Grace burst: a key TAP (keydown→keyup within a single frame, as
        // automated agents and quick-fingered players produce) would otherwise
        // yield at most ~1 frame of movement — easily lost between frames. Each
        // keydown grants a short burst so every tap produces visible, reliable
        // motion. Held keys are unaffected: keys[code] stays true throughout the
        // hold, so the grace only matters for quick taps. Always-on so no input
        // is ever missed, regardless of build environment.
        moveGrace[c] = Date.now() + MOVE_GRACE_MS;
      }
      else if (e.shiftKey) keys.ShiftLeft = true;
    };
    const onUp = (e) => {
      const c = codeOf(e);
      if (c) keys[c] = false;
      if (!e.shiftKey) keys.ShiftLeft = false;
    };
    window.addEventListener("keydown", onDown);
    window.addEventListener("keyup", onUp);
    return () => {
      window.removeEventListener("keydown", onDown);
      window.removeEventListener("keyup", onUp);
    };
  }, [keys]);

  // desktop: click to lock, mouse steers the character's facing
  useEffect(() => {
    if (IS_TOUCH) return undefined;
    const el = gl.domElement;
    const lock = () => {
      if (isQaPanelOpen()) return; // QA panel open — keep DOM UI clickable
      if (document.pointerLockElement) return;
      try {
        const p = el.requestPointerLock?.();
        if (p && typeof p.catch === "function") p.catch(() => {});
      } catch {
        /* browser refused the lock — the overlay prompt stays up */
      }
    };
    const onMove = (e) => {
      if (!document.pointerLockElement) return;
      const st = getState();
      if (st.dialogue || st.paused || st.combatResult || st.encounter) return;
      looked = true;
      c.yaw += (e.movementX || 0) * 0.0023;
      c.pitch = THREE.MathUtils.clamp(c.pitch + (e.movementY || 0) * 0.0016, -0.22, 0.8);
    };
    // A real Esc press under pointer lock is consumed by the browser just to
    // release the lock — it never reaches the pause handler. So when the lock
    // drops mid-play, open the pause menu directly: the cursor comes back free
    // and every menu button is clickable (canvas click re-locks on resume).
    // Guard: only treat a drop as an Esc-pause if the lock was held long enough
    // to be a real play session. A transient engage-then-revoke (common in
    // automation where pointer lock briefly engages then is revoked) must NOT
    // pause the game — a false pause strands the player with WASD/F dead while
    // the dim pause scrim sits over the world.
    let lockedAt = 0;
    let looked = false; // true once the user actually steers with the mouse while locked
    const onLockChange = () => {
      if (document.pointerLockElement) { lockedAt = Date.now(); looked = false; return; }
      // In dev/preview builds, skip the Esc-released-lock auto-pause entirely.
      // Automated test agents click QA panel buttons (zone teleport, trigger,
      // scout) which exit pointer lock mid-play; the auto-pause would strand
      // the agent with movement dead and freeze the encounter transition.
      // Real players in production builds still get Esc-to-pause; dev builds
      // can still pause via Esc-when-not-locked (the PauseMenu keydown handler).
      if (isDevQA()) return;
      const wasPlaying = lockedAt > 0 && Date.now() - lockedAt > 500;
      const wasLooked = looked;
      lockedAt = 0;
      looked = false;
      // Only treat the drop as a genuine Esc-pause if the user actually
      // steered with the mouse while locked. A transient engage→revoke with
      // no mouse movement (common in automation/headless browsers) never
      // pauses — so a false pause can never strand a keyboard-only agent
      // with movement dead. A real player who looked around and hit Esc to
      // release the lock still gets the pause menu as before.
      if (!wasPlaying || !wasLooked) return;
      const st = getState();
      if (st.paused || st.dialogue || st.combat || st.encounter || st.combatResult || st.mapOpen || st.progressionOpen || st.flagMenu || st.camp) return;
      actions.setPaused(true);
    };
    el.addEventListener("click", lock);
    window.addEventListener("pointermove", onMove);
    document.addEventListener("pointerlockchange", onLockChange);
    return () => {
      el.removeEventListener("click", lock);
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerlockchange", onLockChange);
    };
  }, [gl, c]);

  // touch: drag on the right half of the screen to steer the character
  useEffect(() => {
    if (!IS_TOUCH) return undefined;
    const el = gl.domElement;
    let lookId = null;
    let lastX = 0;
    let lastY = 0;
    const find = (e) => [...e.changedTouches].find((t) => t.identifier === lookId);
    const onStart = (e) => {
      for (const t of e.changedTouches) {
        if (lookId === null && t.clientX > window.innerWidth / 2) {
          lookId = t.identifier;
          lastX = t.clientX;
          lastY = t.clientY;
        }
      }
    };
    const onMove = (e) => {
      const t = find(e);
      const st = getState();
      if (!t || st.dialogue || st.encounter) return;
      c.yaw += (t.clientX - lastX) * 0.006;
      c.pitch = THREE.MathUtils.clamp(c.pitch + (t.clientY - lastY) * 0.004, -0.22, 0.8);
      lastX = t.clientX;
      lastY = t.clientY;
    };
    const onEnd = (e) => {
      if (find(e)) lookId = null;
    };
    el.addEventListener("touchstart", onStart, { passive: true });
    el.addEventListener("touchmove", onMove, { passive: true });
    el.addEventListener("touchend", onEnd);
    el.addEventListener("touchcancel", onEnd);
    return () => {
      el.removeEventListener("touchstart", onStart);
      el.removeEventListener("touchmove", onMove);
      el.removeEventListener("touchend", onEnd);
      el.removeEventListener("touchcancel", onEnd);
    };
  }, [gl, c]);

  useFrame((state, delta) => {
    const st = getState();
    // the dedicated CombatArena renders the party during battle; hide the
    // overworld model so it doesn't overlap the arena formation
    if (rig.current) rig.current.visible = !st.combat;
    const bounds = ZONES[st.zone].bounds;
    const colliders = ZONES[st.zone].colliders || [];
    const active = !st.dialogue && !st.paused && !st.combatResult && !st.encounter && !st.combat && conclusion.phase !== "return";

    // a movement key counts as held if it's physically down OR within its grace
    // burst (so a quick TAP produces visible motion instead of a single
    // imperceptible frame — no input is ever lost between frames)
    const down = (code) => keys[code] || (moveGrace[code] && Date.now() < moveGrace[code]);

    // keyboard turning (arrow left/right) — lets keyboard-only agents and
    // players rotate the character's facing without mouse-look. Applied to the
    // raw yaw before the smoothed yaw damps toward it, so the body and camera
    // turn in sync. Arrow up/down still move forward/back (alongside W/S).
    if (active) {
      const turn = (down("ArrowRight") ? 1 : 0) - (down("ArrowLeft") ? 1 : 0);
      if (turn !== 0) c.yaw += turn * TURN_SPEED * delta;
    }

    // the character turns toward input; the camera boom turns with it in sync
    c.yawS = THREE.MathUtils.damp(c.yawS, c.yaw, 12, delta);

    // movement relative to the character's facing
    const fx = Math.sin(c.yawS);
    const fz = -Math.cos(c.yawS);
    const rx = -fz;
    const rz = fx;
    let ix = 0;
    let iz = 0;
    if (active) {
      iz = (down("KeyW") || down("ArrowUp") ? 1 : 0) - (down("KeyS") || down("ArrowDown") ? 1 : 0);
      ix = (down("KeyD") ? 1 : 0) - (down("KeyA") ? 1 : 0);
      if (IS_TOUCH) {
        iz += moveInput.z;
        ix += moveInput.x;
      }
    }
    const base = down("ShiftLeft") ? 8 : 4.5;
    const speed = base * (1 - (st.survival.hunger / 100) * 0.4);
    const moving = ix !== 0 || iz !== 0;
    // Publish intended movement for the QA debug overlay
    playerIntent.moving = moving;
    playerIntent.blocked = false;
    if (moving) {
      const len = Math.hypot(ix, iz);
      const wdx = (fx * iz + rx * ix) / len;
      const wdz = (fz * iz + rz * ix) / len;
      playerIntent.dx = wdx;
      playerIntent.dz = wdz;
      c.pos.x += wdx * speed * delta;
      c.pos.z += wdz * speed * delta;
      // circle collision push-out against the zone's colliders
      for (const col of colliders) {
        const dx = c.pos.x - col.x;
        const dz = c.pos.z - col.z;
        const r = col.r + PLAYER_R;
        const d2 = dx * dx + dz * dz;
        if (d2 < r * r && d2 > 1e-6) {
          const d = Math.sqrt(d2);
          const push = (r - d) / d;
          c.pos.x += dx * push;
          c.pos.z += dz * push;
          // record the collision contact for the QA debug overlay
          playerIntent.blocked = true;
          playerIntent.blockedX = col.x + (dx / d) * col.r;
          playerIntent.blockedZ = col.z + (dz / d) * col.r;
        }
      }
    }
    c.pos.x = THREE.MathUtils.clamp(c.pos.x, -bounds, bounds);
    c.pos.z = THREE.MathUtils.clamp(c.pos.z, -bounds, bounds);
    motion.current.speed = moving ? speed : 0;

    // cinematic combat cuts own the camera while they play; the follow rig
    // snaps back to the character once the cut releases
    if (cine.requestSnap) {
      c.snap = true;
      cine.requestSnap = false;
    }
    // blend from the cinematic camera position instead of snapping back —
    // syncs the follow rig's internal camPos to where the sweep left the camera
    // so it lerps smoothly toward the over-the-shoulder target
    if (cine.requestBlend) {
      c.camPos.copy(camera.position);
      c.snap = false;
      cine.requestBlend = false;
    }
    if (cine.active) {
      if (rig.current) {
        rig.current.position.set(c.pos.x, 0, c.pos.z);
        rig.current.rotation.y = Math.PI - c.yawS;
      }
      playerPosition.current.x = c.pos.x;
      playerPosition.current.z = c.pos.z;
      playerPosition.current.yaw = ((c.yawS * 180) / Math.PI + 360) % 360;
      return;
    }

    // over-the-shoulder camera boom with collision pull-in (orbits in sync with the body)
    const cy = c.yawS;
    const px = c.pos.x + Math.cos(cy) * SHOULDER; // shoulder pivot
    const pz = c.pos.z + Math.sin(cy) * SHOULDER;
    const py = 1.45;
    const bx = -Math.sin(cy) * CAM_DIST; // boom vector, behind the character
    const bz = Math.cos(cy) * CAM_DIST;
    const by = Math.sin(c.pitch) * CAM_DIST + 0.35;
    // sample along the boom; keep the furthest point clear of colliders
    let t = CAM_MIN_T;
    for (let s = 1; s >= CAM_MIN_T; s -= 0.08) {
      const qx = px + bx * s;
      const qz = pz + bz * s;
      let blocked = false;
      for (const col of colliders) {
        const ddx = qx - col.x;
        const ddz = qz - col.z;
        const rr = col.r + COLLISION_MARGIN;
        if (ddx * ddx + ddz * ddz < rr * rr) {
          blocked = true;
          break;
        }
      }
      if (!blocked) {
        t = s;
        break;
      }
    }
    _target.set(px + bx * t, Math.max(py + by * t, 0.35), pz + bz * t);
    if (c.snap) {
      c.camPos.copy(_target);
      c.snap = false;
    } else {
      c.camPos.lerp(_target, 1 - Math.exp(-10 * delta));
    }
    camera.position.copy(c.camPos);
    camera.lookAt(px, py + 0.1, pz);

    // apply to the visible character and publish for interactions/combat
    if (rig.current) {
      rig.current.position.set(c.pos.x, 0, c.pos.z);
      rig.current.rotation.y = Math.PI - c.yawS;
    }
    playerPosition.current.x = c.pos.x;
    playerPosition.current.z = c.pos.z;
    playerPosition.current.yaw = ((c.yawS * 180) / Math.PI + 360) % 360;
  });

  return (
    <group ref={rig}>
      <PlayerModel motionRef={motion} />
    </group>
  );
}
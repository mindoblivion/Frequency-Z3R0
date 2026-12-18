// Onboarding tutorial driver — runs only on a fresh game (no `tutorialCompleted`
// flag). Watches the player's world movement/look/interact via useFrame and
// advances the sequential steps stored in `state.tutorial`. Renders a floating
// beacon over the nearest interactable during the interact step. Combat timing
// hints are handled in the DOM (TutorialHUD); this file is detection + beacon.
import { useRef, useEffect } from "react";
import { useFrame } from "@react-three/fiber";
import { useGame, getState, actions } from "@/game/store";
import { ZONES } from "@/game/world";
import { playerPosition } from "@/game/playerRef";

const MOVE_D2 = 36; // ~6 units of travel clears the move step
const MOVE_PRESS_N = 3; // 3 discrete movement-key presses also clears it
const LOOK_TOTAL = 20; // 20° of accumulated look clears the look step
const LOOK_MOVE_N = 3; // 3 discrete look-input events also clears it
const PARTY_MS = 5000; // party callout lingers, then hands off to free play

const angDelta = (a, b) => Math.abs(((a - b) % 360 + 540) % 360 - 180);

function nearestInteractable(pos, zone) {
  const z = ZONES[zone];
  if (!z?.interactables) return null;
  let best = null;
  let bestD = Infinity;
  for (const it of z.interactables) {
    const d = (it.x - pos.x) ** 2 + (it.z - pos.z) ** 2;
    if (d < bestD) {
      bestD = d;
      best = it;
    }
  }
  return best ? { id: best.id, x: best.x, z: best.z, label: best.label } : null;
}

function Beacon() {
  const ref = useRef();
  useFrame(({ clock }) => {
    const g = ref.current;
    if (!g) return;
    const t = clock.elapsedTime;
    g.position.y = 2.2 + Math.sin(t * 3) * 0.18;
    g.rotation.y = t * 1.5;
  });
  return (
    <mesh ref={ref} position={[0, 2.2, 0]}>
      <octahedronGeometry args={[0.28]} />
      <meshBasicMaterial color="#7dd3fc" />
    </mesh>
  );
}

export default function TutorialSystem() {
  const { tutorial } = useGame();
  const refs = useRef({ active: false, step: null, startX: 0, startZ: 0, lastYaw: 0, accYaw: 0, partyAt: 0, movePresses: 0, lookMoves: 0 });

  // Discrete-input fallbacks. Some environments (automation, virtual keyboards)
  // can't HOLD a key — a synchronous keydown+keyup pair never leaves the key
  // down at a frame, so continuous travel never accrues and the move step would
  // stick. Count movement-key presses and look-input events instead; a human
  // holding W still clears via travel/yaw, this just adds a path for discrete
  // input so the tutorial never dead-ends on an input that won't latch.
  useEffect(() => {
    const MOVE_KEYS = new Set(["KeyW", "KeyA", "KeyS", "KeyD", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"]);
    const onKey = (e) => {
      const st = getState();
      if (!st.tutorial?.active || st.tutorial.step !== "move") return;
      const c = e.code || (e.key ? `Key${e.key.toUpperCase()}` : null);
      if (c && MOVE_KEYS.has(c)) refs.current.movePresses += 1;
    };
    const onLook = (e) => {
      const st = getState();
      if (!st.tutorial?.active || st.tutorial.step !== "look") return;
      // mousemove with movementX/Y (desktop pointer-lock look) OR touchmove
      // (drag-look) both count as discrete look input
      const moved = (e.movementX || 0) !== 0 || (e.movementY || 0) !== 0;
      if (moved) refs.current.lookMoves += 1;
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("mousemove", onLook);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("mousemove", onLook);
    };
  }, []);

  useFrame(() => {
    const state = getState();
    const t = state.tutorial;
    if (!t?.active) {
      if (refs.current.active) {
        refs.current = { active: false, step: null, startX: 0, startZ: 0, lastYaw: 0, accYaw: 0, partyAt: 0, movePresses: 0, lookMoves: 0 };
      }
      return;
    }
    const r = refs.current;
    if (!r.active) {
      r.active = true;
      r.startX = playerPosition.current.x;
      r.startZ = playerPosition.current.z;
      r.lastYaw = playerPosition.current.yaw;
      r.accYaw = 0;
      r.step = t.step;
    }
    if (r.step !== t.step) {
      r.step = t.step;
      if (t.step === "look") {
        r.lastYaw = playerPosition.current.yaw;
        r.accYaw = 0;
        r.lookMoves = 0;
      }
      if (t.step === "party") r.partyAt = Date.now();
    }

    if (t.step === "move") {
      const dx = playerPosition.current.x - r.startX;
      const dz = playerPosition.current.z - r.startZ;
      if (dx * dx + dz * dz > MOVE_D2 || r.movePresses >= MOVE_PRESS_N) actions.setTutorialStep("look");
    } else if (t.step === "look") {
      const y = playerPosition.current.yaw;
      r.accYaw += angDelta(y, r.lastYaw);
      r.lastYaw = y;
      if (r.accYaw > LOOK_TOTAL || r.lookMoves >= LOOK_MOVE_N) actions.setTutorialStep("interact");
    } else if (t.step === "interact") {
      if (!t.target) {
        const target = nearestInteractable(playerPosition.current, state.zone);
        if (target) actions.setTutorialTarget(target);
      }
      if (state.dialogue) actions.setTutorialStep("party");
    } else if (t.step === "party") {
      if (r.partyAt && Date.now() - r.partyAt > PARTY_MS) actions.endTutorial();
    }
  });

  if (tutorial?.active && tutorial.step === "interact" && tutorial.target) {
    return (
      <group position={[tutorial.target.x, 0, tutorial.target.z]}>
        <Beacon />
      </group>
    );
  }
  return null;
}
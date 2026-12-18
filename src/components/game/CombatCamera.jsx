// Cinematic combat camera: on every attack windup and enemy telegraph, hard
// cut to an angle framing attacker and target, with a slow push-in while the
// timing window plays out. After the window resolves the cut holds a brief
// beat, then hands the camera back to the third-person rig — which snaps to
// it (a cut back, not a pan).
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { getState } from "@/game/store";
import { timing } from "@/game/partyCombat";
import { cine, actors } from "@/game/combatCamera";
import { playerPosition } from "@/game/playerRef";
import { combatCameraEnabled, screenShakeEnabled, motionBlurEnabled } from "@/game/settings";

const _dir = new THREE.Vector3();
const _side = new THREE.Vector3();
const _mid = new THREE.Vector3();
const _camPos = new THREE.Vector3();
const _look = new THREE.Vector3();

const HOLD_MS = 280; // beat after the window resolves before cutting back
let shakeUntil = 0;
let lastFlashT = 0;

const memberPos = (id) => (id === "player" || !actors.members[id] ? playerPosition.current : actors.members[id]);

export default function CombatCamera() {
  const camera = useThree((s) => s.camera);

  useFrame((_, delta) => {
    const state = getState();
    const now = Date.now();
    // The dedicated CombatArena owns the camera for the duration of combat;
    // stand down so the arena's readable framing + action push-in control it.
    if (state.combat) return;
    const a = timing.attack;
    const d = timing.defense;
    const fa = timing.freeAim;
    const mode = fa ? "freeAim" : a ? "attack" : d ? "defense" : null;

    // Static combat camera: skip all cinematic cuts, let the third-person rig stay
    if (!combatCameraEnabled()) {
      if (cine.active) {
        cine.active = false;
        cine.mode = null;
        cine.requestSnap = true;
      }
      return;
    }
    if (!state.combat || !mode) {
      if (cine.active && now >= cine.holdUntil) {
        cine.active = false;
        cine.mode = null;
        cine.requestSnap = true;
      }
      return;
    }

    const attacker = mode === "attack" ? memberPos(a.memberId) : actors.enemy;
    const target = mode === "attack" ? actors.enemy : memberPos(d.targetId);

    const cut = !cine.active || cine.mode !== mode;
    cine.active = true;
    cine.mode = mode;
    cine.holdUntil = now + (mode === "attack" && a.inclination ? 700 : HOLD_MS);

    if (mode === "freeAim") {
      // tight targeting close-up on the enemy for the weak-point shot
      const e = actors.enemy;
      _camPos.set(e.x + 2.4, 1.7, e.z + 2.4);
      _look.set(e.x, 1.15, e.z);
      if (cut || !motionBlurEnabled()) camera.position.copy(_camPos);
      else camera.position.lerp(_camPos, 1 - Math.exp(-12 * delta));
      camera.lookAt(_look);
      return;
    }

    // frame both: sit to the side of the line between attacker and target
    _dir.set(target.x - attacker.x, 0, target.z - attacker.z);
    const dist = Math.max(_dir.length(), 0.001);
    _dir.x /= dist;
    _dir.z /= dist;
    _side.set(-_dir.z, 0, _dir.x);
    _mid.set((attacker.x + target.x) / 2, 0, (attacker.z + target.z) / 2);

    const w = mode === "attack" ? a : d;
    const prog = Math.min(1, (now - w.startAt) / Math.max(1, w.endAt - w.startAt));
    // Inclination Attacks get a wider, lower, more dramatic framing
    const incl = mode === "attack" && a.inclination;
    const radius = (incl ? 5.4 : 3.4 + dist * 0.55) * (1 - 0.14 * prog);
    _camPos.set(
      _mid.x + _side.x * radius - _dir.x * 0.5,
      incl ? 1.05 : 1.5 + dist * 0.1,
      _mid.z + _side.z * radius - _dir.z * 0.5
    );
    _look.set(_mid.x, incl ? 0.95 : 1.15, _mid.z);

    // Screen shake on big combat impacts (perfect hits, parries, staggers)
    if (screenShakeEnabled() && timing.flash && timing.flash.kind === "good" && timing.flash.t !== lastFlashT) {
      lastFlashT = timing.flash.t;
      shakeUntil = now + 180;
    }
    if (screenShakeEnabled() && now < shakeUntil) {
      const m = ((shakeUntil - now) / 180) * 0.16;
      _camPos.x += (Math.random() - 0.5) * m;
      _camPos.y += (Math.random() - 0.5) * m;
    }
    if (cut || !motionBlurEnabled()) {
      camera.position.copy(_camPos); // snappy cut, no pan
    } else {
      camera.position.lerp(_camPos, 1 - Math.exp(-16 * delta)); // fast micro push-in
    }
    camera.lookAt(_look);
  });

  return null;
}
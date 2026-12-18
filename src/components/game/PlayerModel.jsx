// Main playable character loaded from the Cyborg GLB asset. Drives the
// asset's own skeleton animations (idle/walk) via drei's useAnimations,
// crossfading between them from the controller's motionRef. Falls back to a
// procedural whole-body bob/lean if the asset has no walk clip. The attack
// lunge is applied on the root group so it composes with either path.
import { useRef, useMemo, useEffect } from "react";
import { useFrame } from "@react-three/fiber";
import { useGLTF, useAnimations } from "@react-three/drei";
import * as THREE from "three";
import { clone as cloneSkeleton } from "three/examples/jsm/utils/SkeletonUtils.js";
import { attackAnim } from "@/game/strikeFx";

const MODEL_URL =
  "https://media.base44.com/files/public/6aa6ddb0eba7dc9f901091ee/a68b25751_cybo.glb";

const TARGET_HEIGHT = 1.8; // normalize asset to roughly human scale
const MODEL_FACING = 0; // radians; rotate asset so it faces +Z

useGLTF.preload(MODEL_URL);

// Prefer the plain standing clips; only fall back to crouch/fighting variants.
function pickWalk(actions) {
  for (const n of ["Walk", "Run", "Jog", "Walk_RM", "Run_RM"]) {
    if (actions[n]) return actions[n];
  }
  for (const name of Object.keys(actions)) {
    if (/walk|run/i.test(name) && !/crouch|crawl|fight/i.test(name)) return actions[name];
  }
  for (const name of Object.keys(actions)) {
    if (/walk|run/i.test(name)) return actions[name];
  }
  return null;
}
function pickIdle(actions) {
  const preferred = ["Idle", "Idle_Neutral", "Idle_Bored", "Idle_Breathing", "Idle_Stand", "Idle_01", "Idle_RM"];
  for (const n of preferred) {
    if (actions[n]) return actions[n];
  }
  for (const name of Object.keys(actions)) {
    if (/idle/i.test(name) && !/crouch|fight|hurt|injured|dizzy|dead|death/i.test(name)) return actions[name];
  }
  for (const name of Object.keys(actions)) {
    if (/idle/i.test(name) && !/crouch|fight/i.test(name)) return actions[name];
  }
  return null;
}

// Primary Strike animation: the asset's jab. Falls back to any punch/jab clip,
// then to the procedural lunge in useFrame when no clip is available.
function pickPunch(actions) {
  if (actions["Punch_Jab"]) return actions["Punch_Jab"];
  for (const n of ["Punch", "Jab", "Punching", "Attack", "Strike"]) {
    if (actions[n]) return actions[n];
  }
  for (const name of Object.keys(actions)) {
    if (/punch|jab/i.test(name) && !/crouch|crawl/i.test(name)) return actions[name];
  }
  return null;
}

// Strike window length — must match the procedural lunge timing below so the
// punch clip stays synchronized with the existing Strike attack timing.
const STRIKE_DUR = 0.5;

export default function PlayerModel({ motionRef }) {
  const root = useRef();
  const { scene, animations } = useGLTF(MODEL_URL);
  const animApi = useAnimations(animations, root);

  const idleA = useRef(null);
  const walkA = useRef(null);
  const punchA = useRef(null);
  const punchPlaying = useRef(false);
  const prevT = useRef(0);

  // Clone (skeleton-safe) and normalize: scale to TARGET_HEIGHT, feet at y=0,
  // centered on X/Z. Cast shadows on every mesh.
  const model = useMemo(() => {
    const clone = cloneSkeleton(scene);
    clone.traverse((o) => {
      if (o.isMesh) {
        o.castShadow = true;
        o.receiveShadow = false;
      }
    });
    const box = new THREE.Box3().setFromObject(clone);
    const size = new THREE.Vector3();
    box.getSize(size);
    const s = size.y > 0 ? TARGET_HEIGHT / size.y : 1;
    clone.scale.setScalar(s);
    clone.updateMatrixWorld(true);
    const box2 = new THREE.Box3().setFromObject(clone);
    const c2 = new THREE.Vector3();
    box2.getCenter(c2);
    clone.position.x -= c2.x;
    clone.position.z -= c2.z;
    clone.position.y -= box2.min.y;
    return clone;
  }, [scene]);

  useEffect(() => {
    const actions = animApi.actions;
    idleA.current = pickIdle(actions);
    walkA.current = pickWalk(actions);
    punchA.current = pickPunch(actions);
    // start looping clips; control via weight so we can crossfade in useFrame.
    // The punch clip is played one-shot on each Strike press (see useFrame).
    if (idleA.current) {
      idleA.current.reset().setLoop(THREE.LoopRepeat, Infinity).play();
      idleA.current.weight = 1;
    }
    if (walkA.current) {
      walkA.current.reset().setLoop(THREE.LoopRepeat, Infinity).play();
      walkA.current.weight = 0;
    }
    if (punchA.current) {
      punchA.current.reset().setLoop(THREE.LoopOnce, 1);
      punchA.current.weight = 0;
      punchA.current.enabled = true;
    }
  }, [animApi]);

  useFrame((_, delta) => {
    const m = motionRef.current;
    if (!m) return;
    if (m.speed > 0.3) m.phase += delta * (5 + m.speed * 1.5);
    const target = m.speed > 0.3 ? Math.min(m.speed / 4.5, 1) : 0;
    m.blend += (target - m.blend) * Math.min(1, delta * 9);

    const walk = walkA.current;
    const idle = idleA.current;
    const punch = punchA.current;
    const a = attackAnim.current;

    // advance the shared strike timer — drives both punch-clip sync and the
    // procedural lunge fallback. This is the existing Strike attack timing.
    if (a.active) {
      a.t += delta;
      if (a.t >= STRIKE_DUR) { a.active = false; a.t = 0; }
    }

    // (re)start the punch clip on a rising edge, or on a re-trigger (timer
    // reset to 0 while still active). Time-scaled to play once over STRIKE_DUR.
    const retrigger = a.active && a.t < prevT.current - 0.05;
    if (a.active && punch && (!punchPlaying.current || retrigger)) {
      punchPlaying.current = true;
      const clipDur = punch.getClip().duration || STRIKE_DUR;
      punch.reset();
      punch.setLoop(THREE.LoopOnce, 1);
      punch.time = 0;
      punch.setEffectiveTimeScale(clipDur / STRIKE_DUR);
      punch.weight = 1;
      punch.play();
    }
    if (!a.active && punchPlaying.current) {
      punchPlaying.current = false;
      if (punch) { punch.stop(); punch.weight = 0; }
    }
    prevT.current = a.t;

    const attacking = punchPlaying.current && !!punch;

    if (attacking) {
      // punch clip drives the whole body; keep the root neutral and suppress
      // locomotion so the jab reads cleanly. Returns to idle/walk naturally
      // once the clip finishes (a.active flips back at STRIKE_DUR).
      punch.weight = 1;
      if (idle) idle.weight = 0;
      if (walk) walk.weight = 0;
      if (root.current) {
        root.current.position.y = 0;
        root.current.rotation.x = 0;
        root.current.rotation.z = 0;
      }
    } else if (walk) {
      const desiredWalk = m.blend > 0.05 ? 1 : 0;
      walk.weight = THREE.MathUtils.damp(walk.weight, desiredWalk, 8, delta);
      if (idle) idle.weight = 1 - walk.weight;
      walk.setEffectiveTimeScale(0.8 + m.speed * 0.15);
      // clips drive the body; keep the root transform neutral
      if (root.current) {
        root.current.position.y = 0;
        root.current.rotation.x = 0;
        root.current.rotation.z = 0;
      }
    } else {
      // fallback procedural walk bob/lean
      const swing = Math.sin(m.phase) * 0.6 * m.blend;
      if (root.current) {
        root.current.position.y = Math.abs(Math.cos(m.phase)) * 0.06 * m.blend;
        root.current.rotation.z = swing * 0.04;
        root.current.rotation.x = 0.12 * m.blend;
      }
    }

    // procedural lunge fallback — whole-body thrust on the root, only when no
    // punch clip is available. Composes with either locomotion path.
    if (a.active && !attacking) {
      const p = a.t / STRIKE_DUR;
      let lunge;
      if (p < 0.2) lunge = (p / 0.2) * 0.5;
      else if (p < 0.5) lunge = 0.5 - ((p - 0.2) / 0.3) * 0.7;
      else lunge = -0.2 + ((p - 0.5) / 0.5) * 0.2;
      if (root.current) {
        root.current.rotation.x = (walk ? 0 : 0.12 * m.blend) + lunge;
      }
    }
  });

  return (
    <group ref={root} rotation-y={MODEL_FACING}>
      <primitive object={model} />
    </group>
  );
}
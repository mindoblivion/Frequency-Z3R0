// Drifter — STANCES visual identity. Reads the protagonist's stance and the live
// timing signals; presentation only (no combat state changes).
//   • A subtle stance-colored ground aura under the Drifter, gently pulsing.
//   • A brief stance-shift ripple when the stance changes.
//   • Aggressive: an amber attack-emphasis accent at the Drifter on each strike.
//   • Defensive: a restrained protective shimmer while guarding, stronger on a parry.
//   • Focused: a cyan targeting reticle on the enemy during Free Aim.
import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { getState } from "@/game/store";
import { timing } from "@/game/partyCombat";
import { spawnImpact, pulseVignette } from "@/game/combatFx";
import { FLOW, memberPos, enemyPos } from "@/game/flowFx";

const stanceColor = (s) => (s === "aggressive" ? FLOW.aggressive : s === "defensive" ? FLOW.defensive : s === "focused" ? FLOW.focused : null);

export default function StanceFx() {
  const aura = useRef(null);
  const guard = useRef(null);
  const aim = useRef(null);
  const w = useRef({ prevStance: null, prevAtk: false, pendingPlayer: false, pendingDef: null });

  useFrame((state) => {
    const st = getState();
    const now = Date.now();
    const ws = w.current;
    if (!st.combat) {
      for (const r of [aura, guard, aim]) if (r.current) r.current.visible = false;
      ws.prevStance = null; ws.prevAtk = false; ws.pendingPlayer = false; ws.pendingDef = null;
      return;
    }
    const player = st.combat.members.find((m) => m.id === "player");
    if (!player) return;
    const stance = player.stance;
    const pos = memberPos("player");

    // stance-shift ripple on change
    if (stance && stance !== ws.prevStance) {
      const col = stanceColor(stance);
      spawnImpact("stance", pos.x, pos.z, { mode: "ring", color: col, scale: 1.0, ttl: 440 });
      ws.prevStance = stance;
    }

    // persistent stance aura under the Drifter
    const col = stanceColor(stance);
    const ar = aura.current;
    if (ar) {
      if (col) {
        ar.visible = true;
        ar.position.set(pos.x, 0.06, pos.z);
        const pulse = 0.5 + 0.5 * Math.sin(now * 0.004);
        const sc = 0.92 + 0.12 * pulse;
        ar.scale.set(sc, sc, sc);
        ar.material.color.set(col);
        ar.material.opacity = 0.1 + 0.07 * pulse;
      } else ar.visible = false;
    }

    // defensive guard shimmer while the Drifter is the telegraph target
    const d = timing.defense;
    const guarding = d && d.targetId === "player" && !d.aoe;
    const gr = guard.current;
    if (gr) {
      if (guarding) {
        gr.visible = true;
        gr.position.set(pos.x, 0.08, pos.z);
        const p = 0.5 + 0.5 * Math.sin(now * 0.008);
        const sc = 1.0 + 0.18 * p;
        gr.scale.set(sc, sc, sc);
        gr.material.color.set(FLOW.defensive);
        gr.material.opacity = 0.14 + 0.12 * p;
      } else gr.visible = false;
    }

    // focused Free Aim targeting reticle on the enemy
    const aiming = timing.freeAim && timing.freeAim.memberId === "player";
    const am = aim.current;
    if (am) {
      if (aiming) {
        const e = enemyPos();
        am.visible = true;
        am.position.set(e.x, 1.3, e.z);
        am.quaternion.copy(state.camera.quaternion);
        const p = 0.5 + 0.5 * Math.sin(now * 0.01);
        const sc = 0.7 + 0.12 * p;
        am.scale.set(sc, sc, 1);
        am.material.color.set(FLOW.focused);
        am.material.opacity = 0.28 + 0.18 * p;
      } else am.visible = false;
    }

    // track whose attack is active + the defense target, for one-shot emphasis
    const a = timing.attack;
    if (a && a.memberId === "player") ws.pendingPlayer = true;
    ws.pendingDef = d && d.targetId === "player" && !d.aoe ? "player" : (!d ? null : ws.pendingDef);

    // fire one-shots at the moment the player's attack resolves (attack just ended)
    const atkNow = !!a;
    if (ws.prevAtk && !atkNow && ws.pendingPlayer && stance === "aggressive") {
      spawnImpact("stance-atk", pos.x, pos.z, { mode: "ring", color: FLOW.aggressive, scale: 1.1, ttl: 360 });
      spawnImpact("stance-atk", pos.x, pos.z, { mode: "bill", color: "#ffb070", scale: 0.9, ttl: 280, y: 1.1, intensity: 1.1 });
      pulseVignette(FLOW.aggressive, 0.12, 240);
    }
    // defensive protective pulse on a clean parry (flash text) by the Drifter
    const f = timing.flash;
    if (f && /parry|parries/i.test(f.text || "") && ws.pendingDef === "player") {
      // throttle to one pulse per parry flash via the flash timestamp
      if (f.t !== ws._lastParryT) {
        ws._lastParryT = f.t;
        spawnImpact("stance-parry", pos.x, pos.z, { mode: "ring", color: FLOW.defensive, scale: 1.2, ttl: 420, intensity: 1.2 });
      }
    }
    if (ws.prevAtk && !atkNow) ws.pendingPlayer = false;
    ws.prevAtk = atkNow;
  });

  return (
    <group>
      <mesh ref={aura} rotation-x={-Math.PI / 2} visible={false}>
        <ringGeometry args={[0.55, 0.72, 32]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} side={THREE.DoubleSide} />
      </mesh>
      <mesh ref={guard} rotation-x={-Math.PI / 2} visible={false}>
        <ringGeometry args={[0.5, 0.78, 32]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} side={THREE.DoubleSide} blending={THREE.AdditiveBlending} />
      </mesh>
      <mesh ref={aim} visible={false}>
        <ringGeometry args={[0.34, 0.46, 24]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} side={THREE.DoubleSide} blending={THREE.AdditiveBlending} />
      </mesh>
    </group>
  );
}
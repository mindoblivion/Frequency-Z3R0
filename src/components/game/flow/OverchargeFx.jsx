// Rook — OVERCHARGE visual identity. Reads Rook's overcharge meter (0–100) and
// the live attack state; presentation only.
//   • A ground energy ring + camera-facing glow under/around Rook that build
//     in intensity and pulse faster as the meter rises.
//   • A stronger, faster "ready" glow when the meter nears its trigger point so
//     the charged state is immediately readable.
//   • A distinct electrical impact at the enemy when an Overcharged strike lands.
import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { getState } from "@/game/store";
import { timing } from "@/game/partyCombat";
import { spawnImpact, pulseVignette } from "@/game/combatFx";
import { FLOW, memberPos, enemyPos } from "@/game/flowFx";

export default function OverchargeFx() {
  const ring = useRef(null);
  const glow = useRef(null);
  const w = useRef({ prevAtk: false, pendingOver: false });

  useFrame((state) => {
    const st = getState();
    const now = Date.now();
    const ws = w.current;
    if (!st.combat) {
      for (const r of [ring, glow]) if (r.current) r.current.visible = false;
      ws.prevAtk = false; ws.pendingOver = false;
      return;
    }
    const rook = st.combat.members.find((m) => m.id === "rook");
    if (!rook) return;
    const oc = Math.max(0, Math.min(100, rook.overcharge || 0));
    const t = oc / 100;
    const ready = oc >= 80;
    const pos = memberPos("rook");

    const r = ring.current;
    if (r) {
      r.visible = true;
      r.position.set(pos.x, 0.06, pos.z);
      const pulse = 0.5 + 0.5 * Math.sin(now * (ready ? 0.012 : 0.004 + t * 0.006));
      const sc = 0.85 + 0.25 * pulse + t * 0.15;
      r.scale.set(sc, sc, sc);
      r.material.color.set(ready ? FLOW.overchargeReady : FLOW.overcharge);
      r.material.opacity = 0.08 + 0.22 * t + (ready ? 0.16 * pulse : 0.05 * pulse);
    }
    const g = glow.current;
    if (g) {
      g.visible = t > 0.02;
      if (g.visible) {
        g.position.set(pos.x, 1.15, pos.z);
        g.quaternion.copy(state.camera.quaternion);
        const pulse = 0.5 + 0.5 * Math.sin(now * (ready ? 0.014 : 0.005));
        const sc = 0.5 + 0.5 * t + (ready ? 0.15 * pulse : 0.0);
        g.scale.set(sc, sc, 1);
        g.material.color.set(ready ? FLOW.overchargeReady : FLOW.overcharge);
        g.material.opacity = 0.06 + 0.28 * t + (ready ? 0.2 * pulse : 0.0);
      }
    }

    // track an overcharged Rook strike; fire the electrical impact when it resolves
    const a = timing.attack;
    if (a && a.memberId === "rook" && a.overcharged) ws.pendingOver = true;
    const atkNow = !!a;
    if (ws.prevAtk && !atkNow && ws.pendingOver) {
      const e = enemyPos();
      spawnImpact("over-atk", e.x, e.z, { mode: "ring", color: FLOW.overchargeReady, scale: 1.6, ttl: 460, intensity: 1.4 });
      spawnImpact("over-atk", e.x, e.z, { mode: "ring", color: FLOW.overcharge, scale: 1.1, ttl: 360 });
      spawnImpact("over-atk", e.x, e.z, { mode: "bill", color: FLOW.overchargeReady, scale: 1.3, ttl: 360, y: 1.2, intensity: 1.4 });
      spawnImpact("over-atk", e.x, e.z, { mode: "bill", color: "#b0e8ff", scale: 0.8, ttl: 300, y: 1.6 });
      pulseVignette(FLOW.overchargeReady, 0.24, 320);
      ws.pendingOver = false;
    }
    ws.prevAtk = atkNow;
  });

  return (
    <group>
      <mesh ref={ring} rotation-x={-Math.PI / 2} visible={false}>
        <ringGeometry args={[0.55, 0.74, 32]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} side={THREE.DoubleSide} blending={THREE.AdditiveBlending} />
      </mesh>
      <mesh ref={glow} visible={false}>
        <planeGeometry args={[0.8, 0.8]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} side={THREE.DoubleSide} blending={THREE.AdditiveBlending} />
      </mesh>
    </group>
  );
}
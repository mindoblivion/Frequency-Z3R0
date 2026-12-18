// Coil — MARKS visual identity. Reads combat.enemy.marks (Coil's accumulated
// count) and the live attack state; presentation only.
//   • Small readable tracking pips orbiting the enemy's upper body, one per
//     accumulated Mark (capped for readability), brightening slightly as more
//     accumulate — never large floating icons.
//   • On Detonate: the Marks visibly consume (pips vanish as the count clears)
//     and a stronger payoff detonation fires at the enemy, scaling with the
//     number of Marks spent.
import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { getState } from "@/game/store";
import { timing } from "@/game/partyCombat";
import { spawnImpact, pulseVignette } from "@/game/combatFx";
import { FLOW, enemyPos } from "@/game/flowFx";

const MAX_DOTS = 6;

export default function MarksFx() {
  const dots = useRef([]);
  const w = useRef({ prevAtk: false, pendingDet: false, marksBefore: 0 });

  useFrame(() => {
    const st = getState();
    const now = Date.now();
    const ws = w.current;
    if (!st.combat) {
      for (const d of dots.current) if (d) d.visible = false;
      ws.prevAtk = false; ws.pendingDet = false; ws.marksBefore = 0;
      return;
    }
    const marks = Math.max(0, Math.min(MAX_DOTS, st.combat.enemy?.marks || 0));
    const e = enemyPos();

    // track a Detonate windup and remember how many Marks it will consume
    const a = timing.attack;
    if (a && a.ability?.key === "detonate") {
      ws.pendingDet = true;
      ws.marksBefore = Math.max(ws.marksBefore, st.combat.enemy?.marks || 0);
    }

    // render the orbiting Mark pips (only as many as currently accumulated)
    for (let i = 0; i < MAX_DOTS; i++) {
      const d = dots.current[i];
      if (!d) continue;
      if (i < marks) {
        const ang = (i / Math.max(1, marks)) * Math.PI * 2 + now * 0.0015;
        const rad = 0.55;
        d.visible = true;
        d.position.set(e.x + Math.cos(ang) * rad, 1.35 + Math.sin(ang * 2) * 0.06, e.z + Math.sin(ang) * rad);
        const sc = 0.12 + 0.015 * marks;
        d.scale.set(sc, sc, sc);
        d.material.color.set(FLOW.mark);
        d.material.opacity = 0.55 + 0.25 * Math.sin(now * 0.006 + i);
      } else {
        d.visible = false;
      }
    }

    // Detonate payoff when the detonate attack resolves
    const atkNow = !!a;
    if (ws.prevAtk && !atkNow && ws.pendingDet) {
      const consumed = Math.max(1, ws.marksBefore);
      const scale = 1.2 + Math.min(consumed, MAX_DOTS) * 0.22;
      spawnImpact("detonate", e.x, e.z, { mode: "ring", color: FLOW.detonate, scale, ttl: 560, intensity: 1.4 });
      spawnImpact("detonate", e.x, e.z, { mode: "ring", color: "#ffd080", scale: scale * 0.6, ttl: 420 });
      spawnImpact("detonate", e.x, e.z, { mode: "bill", color: "#ffb060", scale: 1.0 + 0.1 * consumed, ttl: 400, y: 1.2, intensity: 1.3 });
      pulseVignette(FLOW.detonate, 0.18 + 0.02 * Math.min(consumed, MAX_DOTS), 340);
      ws.pendingDet = false; ws.marksBefore = 0;
    }
    ws.prevAtk = atkNow;
  });

  return (
    <group>
      {Array.from({ length: MAX_DOTS }).map((_, i) => (
        <mesh key={i} ref={(el) => (dots.current[i] = el)} visible={false}>
          <sphereGeometry args={[1, 10, 10]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
      ))}
    </group>
  );
}
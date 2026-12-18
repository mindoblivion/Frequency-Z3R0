// Tessa — FORETELL visual identity. Reads combat.foretells[] (each
// { id, targetId, delay, kind }) and combat.foretellTargeting; presentation only.
//   • A subtle predictive echo at the target when a Foretell is placed.
//   • A persistent, gently pulsing echo at each target while it waits; it pulses
//     faster as the delay shortens (about to fire).
//   • A distinct delayed impact when a Foretell resolves (damage on the enemy,
//     empower pulse on an ally).
//   • Double Echo is distinguishable without UI clutter: two twins placed at
//     once pulse out of phase in a lighter hue (no extra HUD elements).
//   • A faint violet ready pulse on Tessa while she is choosing a target.
import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { getState } from "@/game/store";
import { spawnImpact, pulseVignette } from "@/game/combatFx";
import { FLOW, memberPos, enemyPos } from "@/game/flowFx";

const POOL = 4;

export default function ForetellFx() {
  const echoes = useRef([]);
  const ready = useRef(null);
  // known[id] = { targetId, double } — remembers a foretell's target + twin flag
  // so its resolution impact can fire even after it leaves the foretells array.
  const w = useRef({ known: {} });

  useFrame((state) => {
    const st = getState();
    const now = Date.now();
    const ws = w.current;
    if (!st.combat) {
      for (const r of echoes.current) if (r) r.visible = false;
      if (ready.current) ready.current.visible = false;
      ws.known = {};
      return;
    }
    const foretells = st.combat.foretells || [];

    // detect newly placed and resolved foretells
    const seen = new Set();
    const newOnes = [];
    for (const f of foretells) {
      seen.add(f.id);
      if (!ws.known[f.id]) newOnes.push(f);
    }
    const isDouble = newOnes.length >= 2; // Double Echo: two placed in one frame
    for (const f of newOnes) {
      ws.known[f.id] = { targetId: f.targetId, double: isDouble };
      const p = f.targetId === "enemy" ? enemyPos() : memberPos(f.targetId);
      const col = isDouble ? FLOW.foretellDouble : FLOW.foretell;
      spawnImpact("foretell-place", p.x, p.z, { mode: "ring", color: col, scale: isDouble ? 1.1 : 0.9, ttl: 480 });
    }
    for (const id of Object.keys(ws.known)) {
      if (!seen.has(id)) {
        const meta = ws.known[id];
        const p = meta.targetId === "enemy" ? enemyPos() : memberPos(meta.targetId);
        const col = meta.double ? FLOW.foretellDouble : FLOW.foretell;
        if (meta.targetId === "enemy") {
          spawnImpact("foretell-resolve", p.x, p.z, { mode: "ring", color: col, scale: 1.5, ttl: 520, intensity: 1.3 });
          spawnImpact("foretell-resolve", p.x, p.z, { mode: "bill", color: "#d0b0ff", scale: 1.2, ttl: 420, y: 1.2, intensity: 1.3 });
          pulseVignette(col, 0.22, 360);
        } else {
          spawnImpact("foretell-resolve", p.x, p.z, { mode: "ring", color: col, scale: 1.0, ttl: 460, intensity: 1.2 });
          spawnImpact("foretell-resolve", p.x, p.z, { mode: "bill", color: "#e0c8ff", scale: 0.9, ttl: 360, y: 1.2, intensity: 1.1 });
        }
        delete ws.known[id];
      }
    }

    // render one persistent echo per active foretell (twin echoes pulse out of phase)
    for (let i = 0; i < POOL; i++) {
      const r = echoes.current[i];
      if (!r) continue;
      const f = foretells[i];
      if (f) {
        const meta = ws.known[f.id] || { double: false };
        const p = f.targetId === "enemy" ? enemyPos() : memberPos(f.targetId);
        const urgency = 1 / Math.max(1, f.delay);
        const speed = 0.004 + urgency * 0.01;
        const pulse = 0.5 + 0.5 * Math.sin(now * speed + (meta.double ? i * 1.7 : 0));
        const sc = (meta.double ? 0.6 : 0.5) + 0.1 * pulse;
        r.visible = true;
        r.position.set(p.x, 1.2, p.z);
        r.quaternion.copy(state.camera.quaternion);
        r.scale.set(sc, sc, 1);
        r.material.color.set(meta.double ? FLOW.foretellDouble : FLOW.foretell);
        r.material.opacity = 0.18 + 0.2 * pulse + (meta.double ? 0.05 : 0);
      } else {
        r.visible = false;
      }
    }

    // faint ready pulse on Tessa while she targets
    const rd = ready.current;
    if (rd) {
      if (st.combat.foretellTargeting) {
        const p = memberPos("tessa");
        rd.visible = true;
        rd.position.set(p.x, 0.08, p.z);
        const pulse = 0.5 + 0.5 * Math.sin(now * 0.008);
        const sc = 0.8 + 0.15 * pulse;
        rd.scale.set(sc, sc, sc);
        rd.material.color.set(FLOW.foretell);
        rd.material.opacity = 0.12 + 0.1 * pulse;
      } else rd.visible = false;
    }
  });

  return (
    <group>
      {Array.from({ length: POOL }).map((_, i) => (
        <mesh key={i} ref={(el) => (echoes.current[i] = el)} visible={false}>
          <ringGeometry args={[0.3, 0.42, 24]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} side={THREE.DoubleSide} blending={THREE.AdditiveBlending} />
        </mesh>
      ))}
      <mesh ref={ready} rotation-x={-Math.PI / 2} visible={false}>
        <ringGeometry args={[0.5, 0.66, 28]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}
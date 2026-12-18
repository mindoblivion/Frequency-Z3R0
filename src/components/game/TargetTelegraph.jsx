// Subtle ground telegraph under the party member(s) an enemy is targeting
// during the enemy phase. Reads existing combat state (phase, targetId,
// intent.aoe) and the arena positions published into `actors` by CombatArena.
// Presentation only — no combat state writes; the camera, figures, timing,
// and intent system are untouched. A low-opacity ring at the target's feet
// so the player reads *who* is being attacked in the world, not just in the HUD.
import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { getState } from "@/game/store";
import { actors } from "@/game/combatCamera";

const MAX = 4; // max party size

export default function TargetTelegraph() {
  const rings = useRef([]);
  const op = useRef(0);

  useFrame((_, delta) => {
    const c = getState().combat;
    const target = c && c.phase === "enemy" && c.intent ? 1 : 0;
    op.current += (target - op.current) * (1 - Math.exp(-8 * Math.min(delta, 0.05)));

    const aoe = !!c?.intent?.aoe;
    const members = c?.members || [];
    const targets = aoe
      ? members.filter((m) => m.hp > 0)
      : members.filter((m) => m.id === c?.targetId && m.hp > 0);

    const pulse = 1 + Math.sin(Date.now() * 0.008) * 0.06;
    for (let i = 0; i < MAX; i++) {
      const r = rings.current[i];
      if (!r) continue;
      const t = targets[i];
      if (t && actors.members[t.id] && op.current > 0.02) {
        r.position.set(actors.members[t.id].x, 0.06, actors.members[t.id].z);
        r.visible = true;
        r.material.opacity = op.current * (aoe ? 0.45 : 0.7);
        r.material.color.set(aoe ? "#ff9a3a" : "#ff4d4d");
        r.scale.setScalar((aoe ? 1.15 : 1) * pulse);
      } else {
        r.visible = false;
      }
    }
  });

  return (
    <group>
      {Array.from({ length: MAX }).map((_, i) => (
        <mesh
          key={i}
          ref={(el) => (rings.current[i] = el)}
          rotation-x={-Math.PI / 2}
          visible={false}
        >
          <ringGeometry args={[0.5, 0.66, 40]} />
          <meshBasicMaterial color="#ff4d4d" transparent opacity={0} depthWrite={false} />
        </mesh>
      ))}
    </group>
  );
}
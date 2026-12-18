// Animated enemy figure for the CombatArena — stages the enemy at its
// formation spot and, each frame, reads live combat/timing state to animate
// it: facing the current opponent, lunging on its own telegraphed attack,
// recoiling when its HP drops (hits/counters), leaning/trembling while
// staggered, plus idle breathing. Presentation only: never writes back to
// combat state or `actors` (the arena camera stays stable on the formation),
// and all motion is a visual offset that returns to the spot.
import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { getState } from "@/game/store";
import { timing } from "@/game/partyCombat";
import { actors } from "@/game/combatCamera";
import { EnemyFigure } from "./CombatFigures";

const dampYaw = (cur, target, k, dt) => {
  let diff = target - cur;
  diff = Math.atan2(Math.sin(diff), Math.cos(diff));
  return cur + diff * (1 - Math.exp(-k * dt));
};

export default function EnemyFigureStage({ enemyId, baseX, baseZ, baseYaw, partyCx, partyCz }) {
  const group = useRef(null);
  const inner = useRef(null);
  const s = useRef({ yaw: baseYaw, atkEnd: 0, hpPrev: 0, hitUntil: 0, inited: false });

  useFrame((_, delta) => {
    const g = group.current, inn = inner.current;
    if (!g || !inn) return;
    const st = getState();
    if (!st.combat) return;
    const now = Date.now();
    const dt = Math.min(delta, 0.05);

    if (!s.current.inited) { s.current.hpPrev = st.combat.enemy?.hp ?? 0; s.current.inited = true; }

    // face the current opponent: the member being attacked, else the acting
    // member, else the party center — smooth shortest-path turn
    let tx = partyCx, tz = partyCz;
    const d = timing.defense;
    if (d && d.targetId && actors.members[d.targetId]) {
      tx = actors.members[d.targetId].x; tz = actors.members[d.targetId].z;
    } else if (st.combat.actingId && actors.members[st.combat.actingId]) {
      tx = actors.members[st.combat.actingId].x; tz = actors.members[st.combat.actingId].z;
    }
    const targetYaw = Math.atan2(tx - baseX, tz - baseZ);
    s.current.yaw = dampYaw(s.current.yaw, targetYaw, 7, dt);
    g.rotation.y = s.current.yaw;

    // idle breathing + weight shift
    const breath = Math.sin(now * 0.0022 + baseZ * 1.5) * 0.012;
    let fwd = 0, lean = 0, shake = 0;
    const roll = Math.sin(now * 0.0017 + baseX) * 0.015;

    // enemy attacking (its own telegraph) → lunge toward the target, then return
    if (d) {
      const total = Math.max(1, d.endAt - d.startAt);
      const p = Math.min(1, (now - d.startAt) / total);
      const pks = Math.sin(p * Math.PI);
      fwd = 0.5 * pks;
      lean = 0.14 * pks;
      s.current.atkEnd = d.endAt;
    } else if (now < s.current.atkEnd + 260) {
      const k = 1 - (now - s.current.atkEnd) / 260;
      fwd = 0.05 * k;
      lean = -0.04 * k;
    }

    // hit reaction: the enemy's HP dropped (a landed hit / counter) → recoil
    const hp = st.combat.enemy?.hp ?? 0;
    if (hp < s.current.hpPrev - 0.5) s.current.hitUntil = now + 240;
    s.current.hpPrev = hp;
    if (now < s.current.hitUntil) {
      const k = (s.current.hitUntil - now) / 240;
      lean -= 0.2 * Math.sin(k * Math.PI);
      shake = 0.05 * k;
    }

    // stagger: lean and tremble while the Break has the enemy reeling
    if (st.combat.enemy?.staggered) {
      lean += Math.sin(now * 0.02) * 0.09;
      shake += 0.03;
    }

    // --- conclusion: collapse on defeat (victory) — sink and pitch forward ---
    let sink = 0;
    if (st.combat.concluding && st.combat.conclusionOutcome === "victory") {
      const ct = (now - (st.combat.conclusionAt || now)) / 1000;
      const k = Math.min(1, ct / 0.8);
      const ease = k * k * (3 - 2 * k);
      sink = ease * 0.9;
      lean += ease * 1.2;
      shake = 0;
    }

    const sy = Math.sin(s.current.yaw), cy = Math.cos(s.current.yaw);
    g.position.x = baseX + fwd * sy + shake * (Math.random() - 0.5);
    g.position.z = baseZ + fwd * cy;
    g.position.y = breath - sink;
    inn.rotation.x = lean + breath * 0.4;
    inn.rotation.z = roll;
  });

  return (
    <group ref={group} position={[baseX, 0, baseZ]} rotation-y={baseYaw}>
      <group ref={inner}>
        <EnemyFigure enemyId={enemyId} />
      </group>
    </group>
  );
}
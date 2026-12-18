// Animated party figure for the CombatArena — stages a single party member
// at their formation spot and, each frame, reads the live combat/timing state
// to animate them with believable facing, anticipation, attack motion, and
// idle breathing. Presentation only: it never writes back to combat state or
// to `actors` (so the CombatArena camera stays stable on the formation), and
// all motion is a visual offset that returns to the formation spot — figures
// never teleport, slide excessively, or leave their position after an action.
import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { getState } from "@/game/store";
import { timing } from "@/game/partyCombat";
import { Figure, FIGURE_PALETTES } from "./CombatFigures";

// smooth shortest-path yaw damping so turns toward a target ease in
const dampYaw = (cur, target, k, dt) => {
  let diff = target - cur;
  diff = Math.atan2(Math.sin(diff), Math.cos(diff));
  return cur + diff * (1 - Math.exp(-k * dt));
};

export default function PartyFigureStage({ member, baseX, baseZ, baseYaw, enemyX, enemyZ }) {
  const group = useRef(null);
  const inner = useRef(null);
  const s = useRef({ yaw: baseYaw, atkEnd: 0, defEnd: 0, faEnd: 0 });

  useFrame((_, delta) => {
    const g = group.current, inn = inner.current;
    if (!g || !inn) return;
    const st = getState();
    if (!st.combat) return;
    const id = member.id;
    const now = Date.now();
    const dt = Math.min(delta, 0.05);

    // face the opponent (single enemy) — smooth shortest-path turn
    const targetYaw = Math.atan2(enemyX - baseX, enemyZ - baseZ);
    s.current.yaw = dampYaw(s.current.yaw, targetYaw, 8, dt);
    g.rotation.y = s.current.yaw;

    // idle breathing + subtle weight shift so the figure never reads as frozen
    const breath = Math.sin(now * 0.0025 + baseX * 1.7) * 0.012;
    const sway = Math.sin(now * 0.0019 + baseZ * 1.3) * 0.02;
    let fwd = 0;   // forward offset toward the enemy (local +Z)
    let lift = 0;  // vertical
    let lean = 0;  // inner pitch (x-rot): + leans forward into a strike
    let roll = sway;

    // --- this member's attack cycle (anticipation → strike → recoil) ---
    const a = timing.attack;
    if (a && a.memberId === id) {
      const total = Math.max(1, a.endAt - a.startAt);
      const p = Math.min(1, (now - a.startAt) / total);
      const ws = (a.windowStart - a.startAt) / total;
      const we = (a.windowEnd - a.startAt) / total;
      const isMark = a.ability?.kind === "mark"; // scanner/aim action, not a melee lunge
      if (p < ws) {
        // anticipation / ready pose (never instant)
        const k = p / Math.max(0.01, ws);
        if (isMark) { lean = -0.06 * k; lift = 0.04 * k; }
        else { lean = -0.14 * k; fwd = -0.06 * k; }
      } else if (p < we) {
        // strike: lunge forward (peaks mid-window), then begin to return
        const k = (p - ws) / Math.max(0.01, we - ws);
        const pks = Math.sin(k * Math.PI);
        if (isMark) { lean = 0.08 * pks; fwd = 0.05 * pks; }
        else { lean = 0.18 * pks; fwd = 0.5 * pks; }
      } else {
        // recoil + return
        const k = (p - we) / Math.max(0.01, 1 - we);
        const fall = 1 - k;
        lean = -0.1 * fall;
        fwd = 0.08 * fall;
      }
      s.current.atkEnd = a.endAt;
    } else if (now < s.current.atkEnd + 260) {
      // ease back to the formation spot after the action resolved
      const k = 1 - (now - s.current.atkEnd) / 260;
      fwd = 0.05 * k;
      lean = -0.03 * k;
    }

    // --- defense: the enemy is attacking this member → brace ---
    const d = timing.defense;
    if (d && d.targetId === id && !d.aoe) {
      const total = Math.max(1, d.endAt - d.startAt);
      const p = Math.min(1, (now - d.startAt) / total);
      const pks = Math.sin(p * Math.PI);
      lean -= 0.1 * pks;
      fwd -= 0.08 * pks;
      s.current.defEnd = d.endAt;
    } else if (d && d.aoe && now < s.current.defEnd + 200) {
      // party-wide shockwave: everyone braces a touch
      const k = 1 - (now - s.current.defEnd) / 200;
      lean -= 0.05 * k;
    }

    // --- free aim (ranged): stay at distance, aim lean only, oriented to the enemy ---
    const fa = timing.freeAim;
    if (fa && fa.memberId === id) {
      const p = Math.min(1, (now - fa.startAt) / 1500);
      lean = 0.06 + Math.sin(p * Math.PI) * 0.03;
      lift = 0.03;
      s.current.faEnd = fa.endAt;
    }

    // --- conclusion: restrained victory settle for the surviving party ---
    if (st.combat.concluding && st.combat.conclusionOutcome === "victory") {
      const ct = (now - (st.combat.conclusionAt || now)) / 1000;
      const k = Math.min(1, ct / 0.6);
      const ease = 1 - Math.pow(1 - k, 3);
      lift = 0.06 * ease + Math.sin(ct * 3.2) * 0.02 * ease;
      lean = -0.05 * ease;
      fwd = 0;
    }

    // apply the forward offset along the figure's facing (local +Z → world)
    const sy = Math.sin(s.current.yaw), cy = Math.cos(s.current.yaw);
    g.position.x = baseX + fwd * sy;
    g.position.z = baseZ + fwd * cy;
    g.position.y = lift + breath;
    inn.rotation.x = lean + breath * 0.4;
    inn.rotation.z = roll;
  });

  return (
    <group ref={group} position={[baseX, 0, baseZ]} rotation-y={baseYaw}>
      <group ref={inner}>
        <Figure palette={FIGURE_PALETTES[member.id] || FIGURE_PALETTES.player} />
      </group>
    </group>
  );
}
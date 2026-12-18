// Dedicated 3D combat arena — the battle presentation layer that takes over
// once the exploration→battle transition (BattleTransition) completes. It
// renders a separate battlefield, intentional party/enemy formations with
// depth, and softer battle lighting, all grounded at the encounter spot so it
// never feels like a disconnected loading screen.
//
// The combat camera lives in its own dedicated system (`game/arenaCamera.js`),
// called from this component's frame loop: it reads the formation positions
// published here, the live timing/action state, and the zone colliders, and
// drives a smooth, stable, readable side-on framing with geometry clearance.
//
// Pure presentation: reads combat/party/enemy state from the store and
// publishes arena formation positions to `actors`, but does NOT touch combat
// logic, AP, Break, timing windows, parry/dodge/jump, Free Aim, Skills, Flow,
// Perks, Equipment, turn order, or the combat-end flow. Exploration resumes
// through the existing endCombat path — the arena simply releases `cine` so
// the Player follow rig blends back in.
import { useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { useGame, getState } from "@/game/store";
import { ZONES } from "@/game/world";
import { actors, cine } from "@/game/combatCamera";
import { playerPosition } from "@/game/playerRef";
import { timing } from "@/game/partyCombat";
import { createArenaCamState, arenaCameraStep, releaseArenaCam } from "@/game/arenaCamera";
import ArenaEnvironment from "./ArenaEnvironment";
import PartyFigureStage from "./PartyFigureStage";
import EnemyFigureStage from "./EnemyFigureStage";

const ENEMY_DIST = 8; // party↔enemy spacing: room for melee, ranged, Free Aim, AoE

// Staggered formation with depth — the player (members[0]) fronts center,
// companions form a back arc. Keeps figures from overlapping and gives the
// crew readable depth from the side-on camera. Offsets are (perp, depth)
// along the battle line; the player stays anchored to the encounter spot.
function partyFormation(n) {
  if (n <= 1) return [{ p: 0, d: 0.3 }];
  if (n === 2) return [{ p: 0, d: 0.7 }, { p: 1.6, d: -0.6 }];
  if (n === 3) return [{ p: 0, d: 0.9 }, { p: -1.7, d: -0.6 }, { p: 1.7, d: -0.6 }];
  return [{ p: 0, d: 1.1 }, { p: -1.7, d: -0.3 }, { p: 1.7, d: -0.3 }, { p: 0, d: -1.5 }];
}

export default function CombatArena() {
  const { combat, zone } = useGame();
  const camera = useThree((s) => s.camera);
  const cap = useRef(null); // battlefield orientation: { px, pz, dx, dz, perpX, perpZ, camStart, startedAt }
  const camState = useRef(createArenaCamState());

  useFrame((_, delta) => {
    const st = getState();
    if (!st.combat) {
      // combat ended — hand the camera back to the exploration follow rig
      if (cine.mode === "arena") releaseArenaCam(camState.current);
      cap.current = null;
      return;
    }

    // capture the battlefield orientation once at combat start, from the
    // player's facing (the encounter staged the player toward the enemy) —
    // grounds the arena at the encounter spot, aligned with the sweep
    if (!cap.current) {
      const p = playerPosition.current;
      const yawRad = THREE.MathUtils.degToRad(p.yaw || 0);
      const dx = Math.sin(yawRad);
      const dz = -Math.cos(yawRad);
      cap.current = {
        px: p.x, pz: p.z, dx, dz,
        perpX: dz, perpZ: -dx, // perpendicular to the battle line (fixed side)
        camStart: camera.position.clone(),
        startedAt: Date.now(),
      };
    }
    const c = cap.current;

    // formation positions (world space) — published to `actors` so the
    // camera (and anything reading combatant positions) sees the arena
    // formation, not the overworld
    const members = (st.combat.members || []).filter((m) => m.hp > 0);
    const form = partyFormation(members.length);
    const memPos = {};
    members.forEach((m, i) => {
      const off = form[i] || form[form.length - 1];
      memPos[m.id] = {
        x: c.px + c.perpX * off.p + c.dx * off.d,
        z: c.pz + c.perpZ * off.p + c.dz * off.d,
      };
    });
    actors.members = memPos;
    actors.enemy.x = c.px + c.dx * ENEMY_DIST;
    actors.enemy.z = c.pz + c.dz * ENEMY_DIST;

    // dedicated combat camera: stable side-on framing, smooth damping,
    // geometry clearance, subtle action push-in (presentation only)
    const colliders = ZONES[st.zone]?.colliders || [];
    arenaCameraStep(camera, camState.current, {
      combat: st.combat,
      timing,
      actors,
      colliders,
      playerPos: playerPosition.current,
      orient: c,
    }, delta);
  });

  if (!combat) return null;

  const z = ZONES[zone] || ZONES.reservoir;
  const p = playerPosition.current;
  const yawRad = THREE.MathUtils.degToRad(p.yaw || 0);
  const dx = Math.sin(yawRad), dz = -Math.cos(yawRad);
  const perpX = dz, perpZ = -dx;
  const cx = p.x + dx * (ENEMY_DIST / 2), cz = p.z + dz * (ENEMY_DIST / 2);
  const enemyX = p.x + dx * ENEMY_DIST, enemyZ = p.z + dz * ENEMY_DIST;
  const members = (combat.members || []).filter((m) => m.hp > 0);
  const form = partyFormation(members.length);

  return (
    <group>
      {/* battlefield ground, curb, dressing, mist — grounded in the zone */}
      <ArenaEnvironment cx={cx} cz={cz} groundColor={z.groundColor} />

      {/* battle lighting — soft hemisphere-dominant fill + gentle key + cool
          rim + a low warm bounce, so combatants stay readable with directional
          shading but no artificial spotlight */}
      <hemisphereLight args={["#e8c8a0", "#2a2018", 0.62]} />
      <directionalLight position={[-dx * 4 + perpX * 6, 7, -dz * 4 + perpZ * 6]} intensity={0.45} color="#ffe6c0" />
      <directionalLight position={[dx * 5 - perpX * 4, 5, dz * 5 - perpZ * 4]} intensity={0.3} color="#90aaff" />
      <directionalLight position={[perpX * 3, 2.2, perpZ * 3]} intensity={0.22} color="#ffb878" />

      {/* party formation — one side, facing the enemy */}
      {members.map((m, i) => {
        const off = form[i] || form[form.length - 1];
        const mx = p.x + perpX * off.p + dx * off.d;
        const mz = p.z + perpZ * off.p + dz * off.d;
        return (
          <PartyFigureStage
            key={m.id}
            member={m}
            baseX={mx}
            baseZ={mz}
            baseYaw={Math.atan2(dx, dz)}
            enemyX={enemyX}
            enemyZ={enemyZ}
          />
        );
      })}

      {/* enemy formation — opposite side, facing the party */}
      <EnemyFigureStage
        enemyId={combat.enemy?.id}
        baseX={enemyX}
        baseZ={enemyZ}
        baseYaw={Math.atan2(-dx, -dz)}
        partyCx={cx}
        partyCz={cz}
      />
    </group>
  );
}
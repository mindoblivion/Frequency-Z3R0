// 3D impact-feedback layer for the CombatArena. Watches existing combat
// signals each frame (timing.flash, enemy/member HP, stagger) and spawns
// short-lived visual impacts from the shared `combatFx` buffer, then renders
// them through a fixed mesh pool updated imperatively (no per-frame React
// re-renders). Presentation only — never touches the camera, combatants,
// combat state, or timing; effects never obscure characters and clean up
// automatically. Ground rings = flat impact rings; billboards = camera-facing
// flashes (hit glow, weak-point marker, dodge afterimage streak).
import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { getState } from "@/game/store";
import { timing } from "@/game/partyCombat";
import { actors } from "@/game/combatCamera";
import { playerPosition } from "@/game/playerRef";
import { impacts, spawnImpact, pulseVignette, cullImpacts, classifyFlash, emitImpact } from "@/game/combatFx";

const RING_POOL = 16;
const BILL_POOL = 12;

export default function CombatImpactFx() {
  const ringRefs = useRef([]);
  const billRefs = useRef([]);
  const w = useRef({ lastFlashT: 0, staggeredPrev: false, memberHp: {}, pendingDef: null });

  useFrame((state) => {
    const st = getState();
    const now = Date.now();
    const ws = w.current;

    if (!st.combat) {
      for (const r of ringRefs.current) if (r) r.visible = false;
      for (const b of billRefs.current) if (b) b.visible = false;
      ws.lastFlashT = 0; ws.staggeredPrev = false; ws.memberHp = {}; ws.pendingDef = null;
      impacts.length = 0;
      return;
    }

    // remember the active defense target so a parry/dodge flash (which fires
    // after timing.defense clears) still knows which member to highlight
    const d = timing.defense;
    if (d) ws.pendingDef = { targetId: d.targetId, aoe: !!d.aoe };

    const ex = actors.enemy.x, ez = actors.enemy.z;
    const px = playerPosition.current.x, pz = playerPosition.current.z;
    const cx = (ex + px) / 2, cz = (ez + pz) / 2;
    const memberPos = (id) => actors.members[id] || { x: px, z: pz };

    // flash-derived impacts: enemy hits, perfect, crit, weak-point, break, parry, dodge, aoe, mark
    const f = timing.flash;
    if (f && f.t !== ws.lastFlashT) {
      ws.lastFlashT = f.t;
      const type = classifyFlash(f);
      if (type) {
        const pos = ws.pendingDef && ws.pendingDef.targetId ? memberPos(ws.pendingDef.targetId) : { x: px, z: pz };
        emitImpact(type, { ex, ez, cx, cz, pos });
      }
    }

    // enemy stagger transition → distinctive stagger reaction (one-shot)
    const staggered = !!st.combat.enemy?.staggered;
    if (staggered && !ws.staggeredPrev) {
      spawnImpact("stagger", ex, ez, { mode: "ring", color: "#7fe0ff", scale: 1.4, ttl: 500, intensity: 1.2 });
      spawnImpact("stagger", ex, ez, { mode: "bill", color: "#aef0ff", scale: 1.0, ttl: 380, y: 1.2, intensity: 1.1 });
      pulseVignette("#7fe0ff", 0.22, 360);
    }
    ws.staggeredPrev = staggered;

    // player/party damage → restrained red reaction at the hit member (precise position via HP drops)
    for (const m of st.combat.members || []) {
      const prev = ws.memberHp[m.id] ?? m.hp;
      if (m.hp < prev - 0.5) {
        const p = memberPos(m.id);
        spawnImpact("playerhit", p.x, p.z, { mode: "ring", color: "#ff5050", scale: 0.8, ttl: 300, intensity: 0.8 });
        spawnImpact("playerhit", p.x, p.z, { mode: "bill", color: "#ff7070", scale: 0.7, ttl: 240, y: 1.1, intensity: 0.8 });
        pulseVignette("#ff4040", 0.18, 260);
      }
      ws.memberHp[m.id] = m.hp;
    }

    cullImpacts();

    // render active impacts into the mesh pools imperatively (no re-render)
    let ri = 0, bi = 0;
    for (const imp of impacts) {
      const age = (now - imp.born) / imp.ttl; // 0..1
      const fade = Math.max(0, 1 - age);
      if (imp.mode === "ring") {
        const r = ringRefs.current[ri];
        if (r) {
          r.visible = true;
          r.position.set(imp.x, imp.y, imp.z);
          const sc = imp.scale * (0.5 + age * 1.5); // expand outward
          r.scale.set(sc, sc, sc);
          r.material.opacity = fade * imp.intensity;
          r.material.color.set(imp.color);
          ri++;
          if (ri >= RING_POOL) break;
        }
      } else {
        const b = billRefs.current[bi];
        if (b) {
          b.visible = true;
          b.position.set(imp.x, imp.y, imp.z);
          b.quaternion.copy(state.camera.quaternion); // face the camera
          const sc = imp.scale * (0.5 + age * 0.9);
          b.scale.set(sc * imp.stretch, sc, 1);
          b.material.opacity = fade * imp.intensity;
          b.material.color.set(imp.color);
          bi++;
          if (bi >= BILL_POOL) break;
        }
      }
    }
    for (let i = ri; i < RING_POOL; i++) if (ringRefs.current[i]) ringRefs.current[i].visible = false;
    for (let i = bi; i < BILL_POOL; i++) if (billRefs.current[i]) billRefs.current[i].visible = false;
  });

  return (
    <group>
      {Array.from({ length: RING_POOL }).map((_, i) => (
        <mesh key={i} ref={(el) => (ringRefs.current[i] = el)} rotation-x={-Math.PI / 2} visible={false}>
          <ringGeometry args={[0.5, 0.72, 28]} />
          <meshBasicMaterial color="#ffffff" transparent opacity={0} depthWrite={false} side={THREE.DoubleSide} />
        </mesh>
      ))}
      {Array.from({ length: BILL_POOL }).map((_, i) => (
        <mesh key={i} ref={(el) => (billRefs.current[i] = el)} visible={false}>
          <planeGeometry args={[0.7, 0.7]} />
          <meshBasicMaterial color="#ffffff" transparent opacity={0} depthWrite={false} side={THREE.DoubleSide} blending={THREE.AdditiveBlending} />
        </mesh>
      ))}
    </group>
  );
}
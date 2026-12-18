// Static environment for the CombatArena: a packed-earth clearing (irregular,
// two-tone, with low terrain mounds) laid on top of the zone ground, a broken
// concrete curb for separation, post-apocalyptic perimeter dressing, sparse
// ground detail for footing/scale, and subtle atmospheric mist. The zone
// ground (kept visible by ZoneScene) extends past the clearing into the fog,
// so the arena reads as a clearing in the terrain, not a disc on a void.
// Presentation only — no combat logic.
import * as THREE from "three";
import { useMemo } from "react";

// per-vertex radius variation so the clearing reads as a natural plateau
const SHAPE_VARIANCE = [1.0, 0.84, 1.18, 0.82, 1.06, 0.9, 1.16, 0.88, 1.04, 0.94, 1.14, 0.86, 1.08, 0.92];

function irregularShape(baseR, count, phase) {
  const shape = new THREE.Shape();
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    const r = baseR * SHAPE_VARIANCE[(i + phase) % SHAPE_VARIANCE.length];
    const x = Math.cos(a) * r, y = Math.sin(a) * r;
    if (i === 0) shape.moveTo(x, y); else shape.lineTo(x, y);
  }
  shape.closePath();
  return shape;
}

// broken concrete curb — partial flat torus arcs with gaps between them
const CURB_ARCS = [
  { start: 0.1, len: 1.0 },
  { start: 1.5, len: 0.9 },
  { start: 2.8, len: 1.1 },
  { start: 4.3, len: 0.8 },
  { start: 5.5, len: 1.0 },
];

// low terrain mounds at the inner perimeter for verticality — placed on the
// perpendicular sides (off the party↔enemy sightline), where no figure stands
const MOUNDS = [
  { a: Math.PI / 2 - 0.5, r: 8.0, s: 2.0, h: 0.5 },
  { a: Math.PI / 2 + 0.6, r: 7.4, s: 1.6, h: 0.4 },
  { a: -Math.PI / 2 - 0.4, r: 8.2, s: 1.8, h: 0.45 },
  { a: -Math.PI / 2 + 0.7, r: 7.6, s: 1.4, h: 0.36 },
];

// perimeter dressing on the zone ground around the clearing — varied
// post-apocalyptic debris plus subtle Frequency Zero details
const DRESSING = [
  { a: 0.32, r: 11.6, kind: "slab" },
  { a: 0.78, r: 12.8, kind: "rock" },
  { a: 1.22, r: 11.9, kind: "scrap" },
  { a: 1.68, r: 13.1, kind: "cable" },
  { a: 2.12, r: 11.7, kind: "barrel" },
  { a: 2.58, r: 12.9, kind: "slab" },
  { a: 3.04, r: 12.1, kind: "rock" },
  { a: 3.48, r: 12.5, kind: "beacon" },
  { a: 3.94, r: 11.8, kind: "scrap" },
  { a: 4.38, r: 13.0, kind: "rock" },
  { a: 4.84, r: 12.2, kind: "wrist" },
  { a: 5.28, r: 12.6, kind: "slab" },
  { a: 5.74, r: 12.0, kind: "cable" },
  { a: 6.12, r: 12.8, kind: "rock" },
];

// sparse flat ground detail inside the clearing — cracks/rubble, never tall
// enough to embed a figure
const GROUND_DETAIL = [
  { a: 0.55, r: 7.0, w: 0.6, rot: 0.3 },
  { a: 1.4, r: 5.6, w: 0.4, rot: 1.1 },
  { a: 1.85, r: 6.5, w: 0.45, rot: 0.6 },
  { a: 3.15, r: 7.3, w: 0.55, rot: 0.7 },
  { a: 4.0, r: 5.4, w: 0.38, rot: 1.4 },
  { a: 4.65, r: 6.3, w: 0.4, rot: 2.0 },
  { a: 5.55, r: 6.9, w: 0.5, rot: 0.4 },
  { a: 6.0, r: 5.2, w: 0.36, rot: 1.0 },
];

// subtle darker dust patches on the inner floor for ground texture variation
const FLOOR_PATCHES = [
  { a: 0.8, r: 3.2, s: 1.8 },
  { a: 2.5, r: 4.0, s: 1.4 },
  { a: 4.1, r: 3.4, s: 1.6 },
  { a: 5.3, r: 4.4, s: 1.2 },
];

function DressingItem({ item, cx, cz }) {
  const a = item.a, r = item.r;
  const x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r;
  const rot = a + 0.4;
  switch (item.kind) {
    case "slab":
      return (
        <group position={[x, 0, z]} rotation-y={rot}>
          <mesh position={[0, 0.06, 0]} rotation-z={0.15}>
            <boxGeometry args={[1.7, 0.14, 1.05]} />
            <meshLambertMaterial color="#6a6258" />
          </mesh>
          <mesh position={[0.5, 0.32, -0.2]} rotation-z={0.4}>
            <boxGeometry args={[0.75, 0.55, 0.55]} />
            <meshLambertMaterial color="#5a524a" />
          </mesh>
          <mesh position={[-0.5, 0.12, 0.3]} rotation-z={-0.2}>
            <boxGeometry args={[0.5, 0.22, 0.4]} />
            <meshLambertMaterial color="#4a423a" />
          </mesh>
        </group>
      );
    case "rock":
      return (
        <group position={[x, 0, z]} rotation-y={rot}>
          <mesh position={[0, 0.38, 0]}>
            <dodecahedronGeometry args={[0.62]} />
            <meshLambertMaterial color="#7a6a54" flatShading />
          </mesh>
          <mesh position={[0.5, 0.22, 0.3]} rotation-y={1.2}>
            <dodecahedronGeometry args={[0.36]} />
            <meshLambertMaterial color="#6a5a44" flatShading />
          </mesh>
        </group>
      );
    case "scrap":
      return (
        <group position={[x, 0, z]} rotation-y={rot}>
          <mesh position={[0, 0.7, 0]} rotation-z={0.5}>
            <boxGeometry args={[0.1, 1.5, 0.5]} />
            <meshLambertMaterial color="#4a4a52" />
          </mesh>
          <mesh position={[0.22, 0.32, 0.22]} rotation-z={-0.3}>
            <boxGeometry args={[0.08, 0.7, 0.3]} />
            <meshLambertMaterial color="#5a5a62" />
          </mesh>
          <mesh position={[-0.2, 0.1, 0.1]}>
            <boxGeometry args={[0.4, 0.08, 0.3]} />
            <meshLambertMaterial color="#3a3a42" />
          </mesh>
        </group>
      );
    case "cable":
      return (
        <group position={[x, 0, z]} rotation-y={rot}>
          <mesh position={[0, 0.09, 0]} rotation-z={0.1}>
            <cylinderGeometry args={[0.07, 0.07, 1.9, 6]} />
            <meshLambertMaterial color="#2a2622" />
          </mesh>
          <mesh position={[0.95, 0.07, 0.05]} rotation-z={Math.PI / 2}>
            <cylinderGeometry args={[0.05, 0.05, 0.55, 6]} />
            <meshLambertMaterial color="#3a3632" />
          </mesh>
          <mesh position={[-0.7, 0.06, -0.1]} rotation-z={Math.PI / 2}>
            <cylinderGeometry args={[0.05, 0.05, 0.4, 6]} />
            <meshLambertMaterial color="#3a3632" />
          </mesh>
        </group>
      );
    case "barrel":
      return (
        <group position={[x, 0, z]} rotation-y={rot}>
          <mesh position={[0, 0.55, 0]}>
            <cylinderGeometry args={[0.32, 0.3, 1.1, 12]} />
            <meshLambertMaterial color="#5a3a28" />
          </mesh>
          <mesh position={[0, 0.55, 0.32]} rotation-x={Math.PI / 2}>
            <cylinderGeometry args={[0.33, 0.33, 0.06, 12]} />
            <meshLambertMaterial color="#3a2620" />
          </mesh>
          <mesh position={[0, 0.3, 0]} rotation-x={Math.PI / 2}>
            <cylinderGeometry args={[0.33, 0.33, 0.05, 12]} />
            <meshLambertMaterial color="#3a2620" />
          </mesh>
        </group>
      );
    case "beacon":
      return (
        <group position={[x, 0, z]} rotation-y={rot}>
          <mesh position={[0, 0.05, 0]}>
            <boxGeometry args={[0.45, 0.12, 0.45]} />
            <meshLambertMaterial color="#4a4038" />
          </mesh>
          <mesh position={[0, 0.6, 0]}>
            <cylinderGeometry args={[0.05, 0.05, 1.2, 6]} />
            <meshLambertMaterial color="#6a6258" />
          </mesh>
          <mesh position={[0, 1.28, 0]}>
            <sphereGeometry args={[0.09, 8, 8]} />
            <meshBasicMaterial color="#35e0d2" />
          </mesh>
        </group>
      );
    case "wrist":
      return (
        <group position={[x, 0, z]} rotation-y={rot}>
          <mesh position={[0, 0.13, 0]} rotation-z={0.2}>
            <boxGeometry args={[0.52, 0.2, 0.36]} />
            <meshLambertMaterial color="#2a2a26" />
          </mesh>
          <mesh position={[0, 0.22, 0.13]} rotation-z={0.2}>
            <boxGeometry args={[0.36, 0.07, 0.03]} />
            <meshBasicMaterial color="#35e0d2" />
          </mesh>
          <mesh position={[-0.15, 0.04, 0]} rotation-z={0.2}>
            <boxGeometry args={[0.3, 0.05, 0.2]} />
            <meshLambertMaterial color="#1a1a16" />
          </mesh>
        </group>
      );
    default:
      return null;
  }
}

export default function ArenaEnvironment({ cx, cz, groundColor }) {
  const inner = useMemo(() => irregularShape(9.6, 14, 3), []);
  const innerColor = useMemo(() => {
    const c = new THREE.Color(groundColor || "#a87b53");
    c.multiplyScalar(0.78).lerp(new THREE.Color("#2a2018"), 0.2);
    return "#" + c.getHexString();
  }, [groundColor]);
  const crackColor = useMemo(() => {
    const c = new THREE.Color(groundColor || "#a87b53");
    c.multiplyScalar(0.5).lerp(new THREE.Color("#1a1410"), 0.5);
    return "#" + c.getHexString();
  }, [groundColor]);
  const patchColor = useMemo(() => {
    const c = new THREE.Color(groundColor || "#a87b53");
    c.multiplyScalar(0.62).lerp(new THREE.Color("#1a1410"), 0.3);
    return "#" + c.getHexString();
  }, [groundColor]);

  return (
    <group>
      {/* inner packed-earth clearing — darker, slightly raised, sits on the
          zone ground which extends past it into the fog */}
      <mesh rotation-x={-Math.PI / 2} position={[cx, 0.02, cz]}>
        <shapeGeometry args={[inner]} />
        <meshLambertMaterial color={innerColor} />
      </mesh>

      {/* subtle darker dust patches for ground texture variation */}
      {FLOOR_PATCHES.map((f, i) => {
        const x = cx + Math.cos(f.a) * f.r, z = cz + Math.sin(f.a) * f.r;
        return (
          <mesh key={i} rotation-x={-Math.PI / 2} position={[x, 0.024, z]}>
            <circleGeometry args={[f.s, 16]} />
            <meshBasicMaterial color={patchColor} transparent opacity={0.35} depthWrite={false} />
          </mesh>
        );
      })}

      {/* broken concrete curb — separation between clearing and perimeter */}
      {CURB_ARCS.map((arc, i) => (
        <mesh key={i} rotation-x={-Math.PI / 2} position={[cx, 0.18, cz]} rotation-z={arc.start}>
          <torusGeometry args={[10.1, 0.18, 6, 16, arc.len]} />
          <meshLambertMaterial color="#5a544a" />
        </mesh>
      ))}

      {/* low terrain mounds for verticality (off the party↔enemy sightline) */}
      {MOUNDS.map((m, i) => {
        const x = cx + Math.cos(m.a) * m.r, z = cz + Math.sin(m.a) * m.r;
        return (
          <mesh key={i} position={[x, m.h * 0.25, z]} scale={[m.s, m.h, m.s]}>
            <sphereGeometry args={[1, 10, 8]} />
            <meshLambertMaterial color={innerColor} flatShading />
          </mesh>
        );
      })}

      {/* sparse flat ground detail — cracks/rubble for footing + scale */}
      {GROUND_DETAIL.map((g, i) => {
        const x = cx + Math.cos(g.a) * g.r, z = cz + Math.sin(g.a) * g.r;
        return (
          <mesh key={i} rotation-x={-Math.PI / 2} position={[x, 0.028, z]} rotation-z={g.rot}>
            <planeGeometry args={[g.w, g.w * 0.35]} />
            <meshBasicMaterial color={crackColor} transparent opacity={0.55} />
          </mesh>
        );
      })}

      {/* perimeter dressing on the zone ground */}
      {DRESSING.map((item, i) => (
        <DressingItem key={i} item={item} cx={cx} cz={cz} />
      ))}

      {/* subtle ground mist for atmospheric depth (thin so visibility stays high) */}
      <mesh rotation-x={-Math.PI / 2} position={[cx, 0.35, cz]}>
        <circleGeometry args={[9.2, 32]} />
        <meshBasicMaterial color="#c8a878" transparent opacity={0.1} depthWrite={false} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position={[cx, 0.7, cz]}>
        <circleGeometry args={[7, 24]} />
        <meshBasicMaterial color="#d8b888" transparent opacity={0.07} depthWrite={false} />
      </mesh>
    </group>
  );
}
import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useMat } from "@/game/materials";

const MARKER_COLORS = {
  terminal: "#57d0c2",
  gate: "#e8a03a",
  body: "#b0a090",
  radio: "#8adf6a",
  shrine: "#c58ad0",
  note: "#d0a357",
  sign: "#7acda8",
  npc: "#e8c06a",
  board: "#d0a357",
};

function Marker({ color }) {
  const ref = useRef();
  useFrame((_, delta) => {
    if (ref.current) ref.current.rotation.y += delta * 1.5;
  });
  return (
    <mesh ref={ref} position={[0, 2.4, 0]}>
      <octahedronGeometry args={[0.26]} />
      <meshBasicMaterial color={color} />
    </mesh>
  );
}

function TerminalBox() {
  const box = useMat("metal", { color: "#4a4540" });
  const base = useMat("concrete", { color: "#5a5550" });
  return (
    <group>
      {/* Concrete base mount */}
      <mesh position={[0, 0.08, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.1, 0.16, 0.7]} />
        <meshStandardMaterial {...base} />
      </mesh>
      <mesh position={[0, 0.45, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.9, 0.9, 0.5]} />
        <meshStandardMaterial {...box} />
      </mesh>
      {/* Screen bezel frame */}
      <mesh position={[0, 1.02, 0.235]}>
        <boxGeometry args={[0.7, 0.5, 0.04]} />
        <meshStandardMaterial color="#2a2724" roughness={0.4} metalness={0.3} />
      </mesh>
      <mesh position={[0, 1.02, 0.26]} rotation-x={-0.35}>
        <planeGeometry args={[0.6, 0.4]} />
        <meshBasicMaterial color="#57d0c2" side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

function LockedGate() {
  const post = useMat("metal", { color: "#4a4640" });
  const bar = useMat("metal", { color: "#5a5650" });
  const lock = useMat("metal", { color: "#8a7a30", roughness: 0.5 });
  const chain = useMat("metal", { color: "#3a3730" });
  return (
    <group>
      <mesh position={[0, 1.6, -1.7]} castShadow>
        <boxGeometry args={[0.18, 3.2, 0.18]} />
        <meshStandardMaterial {...post} />
      </mesh>
      <mesh position={[0, 1.6, 1.7]} castShadow>
        <boxGeometry args={[0.18, 3.2, 0.18]} />
        <meshStandardMaterial {...post} />
      </mesh>
      {/* Top rail connecting posts */}
      <mesh position={[0, 3.1, 0]} castShadow>
        <boxGeometry args={[0.08, 0.08, 3.5]} />
        <meshStandardMaterial {...post} />
      </mesh>
      {[-1.4, -0.7, 0, 0.7, 1.4].map((z, i) => (
        <mesh key={i} position={[0, 1.3, z]} castShadow>
          <boxGeometry args={[0.06, 2.6, 0.06]} />
          <meshStandardMaterial {...bar} />
        </mesh>
      ))}
      <mesh position={[0.1, 1.1, 0]} castShadow>
        <boxGeometry args={[0.3, 0.36, 0.14]} />
        <meshStandardMaterial {...lock} />
      </mesh>
      <mesh position={[0.12, 1.5, 0.55]} rotation-z={0.4} castShadow>
        <cylinderGeometry args={[0.045, 0.045, 1.2, 6]} />
        <meshStandardMaterial {...chain} />
      </mesh>
    </group>
  );
}

function DeadBody() {
  const body = useMat("plastic", { color: "#4a3a2a" });
  const head = useMat("plastic", { color: "#a8917a" });
  const arm = useMat("plastic", { color: "#5a4a38" });
  return (
    <group>
      <mesh position={[0, 0.015, 0]} rotation-x={-Math.PI / 2}>
        <circleGeometry args={[0.8, 12]} />
        <meshBasicMaterial color="#3a2a1a" transparent opacity={0.55} />
      </mesh>
      <mesh position={[0, 0.22, 0]} rotation-y={0.5} castShadow>
        <boxGeometry args={[0.55, 0.3, 1.4]} />
        <meshStandardMaterial {...body} />
      </mesh>
      <mesh position={[0.25, 0.2, 0.85]} castShadow>
        <sphereGeometry args={[0.17, 8, 8]} />
        <meshStandardMaterial {...head} />
      </mesh>
      <mesh position={[-0.35, 0.12, 0.5]} rotation-z={0.5} castShadow>
        <boxGeometry args={[0.16, 0.7, 0.16]} />
        <meshStandardMaterial {...arm} />
      </mesh>
    </group>
  );
}

function Radio() {
  const crate = useMat("wood", { color: "#7a5a30" });
  const body = useMat("plastic", { color: "#4a5a3a" });
  const antenna = useMat("metal", { color: "#6a6a68" });
  const knob = useMat("metal", { color: "#3a3530" });
  return (
    <group>
      <mesh position={[0, 0.4, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.8, 0.8, 0.8]} />
        <meshStandardMaterial {...crate} />
      </mesh>
      <mesh position={[0, 1.05, 0]} castShadow>
        <boxGeometry args={[0.55, 0.35, 0.28]} />
        <meshStandardMaterial {...body} />
      </mesh>
      <mesh position={[-0.13, 1.05, 0.15]}>
        <planeGeometry args={[0.24, 0.22]} />
        <meshBasicMaterial color="#2e2b26" />
      </mesh>
      {/* Knobs */}
      <mesh position={[0.18, 1.05, 0.15]} rotation-x={Math.PI / 2} castShadow>
        <cylinderGeometry args={[0.04, 0.04, 0.04, 6]} />
        <meshStandardMaterial {...knob} />
      </mesh>
      <mesh position={[0.18, 1.15, 0.15]} rotation-x={Math.PI / 2} castShadow>
        <cylinderGeometry args={[0.03, 0.03, 0.04, 6]} />
        <meshStandardMaterial {...knob} />
      </mesh>
      <mesh position={[0.22, 1.5, 0]} castShadow>
        <cylinderGeometry args={[0.02, 0.02, 0.9, 6]} />
        <meshStandardMaterial {...antenna} />
      </mesh>
      <mesh position={[0.16, 1.12, 0.15]}>
        <sphereGeometry args={[0.035, 6, 6]} />
        <meshBasicMaterial color="#8adf6a" />
      </mesh>
    </group>
  );
}

function Wayshrine() {
  const base = useMat("concrete", { color: "#6a5a48" });
  const mid = useMat("concrete", { color: "#7a6a58" });
  const top = useMat("concrete", { color: "#857056" });
  const step = useMat("concrete", { color: "#5a4e3e" });
  return (
    <group>
      {/* Base step */}
      <mesh position={[0, 0.06, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.05, 0.12, 1.05]} />
        <meshStandardMaterial {...step} />
      </mesh>
      <mesh position={[0, 0.3, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.85, 0.6, 0.85]} />
        <meshStandardMaterial {...base} />
      </mesh>
      <mesh position={[0, 0.78, 0]} rotation-y={0.4} castShadow>
        <boxGeometry args={[0.55, 0.34, 0.55]} />
        <meshStandardMaterial {...mid} />
      </mesh>
      <mesh position={[0, 0.98, 0]} rotation-y={-0.5} castShadow>
        <boxGeometry args={[0.34, 0.26, 0.34]} />
        <meshStandardMaterial {...top} />
      </mesh>
      <mesh position={[0, 0.42, 0.43]}>
        <planeGeometry args={[0.5, 0.22]} />
        <meshBasicMaterial color="#c9a03a" side={THREE.DoubleSide} />
      </mesh>
      {[0, 1, 2].map((i) => (
        <mesh key={i} position={[0.35, 0.5 + i * 0.28, 0.1]} rotation-z={0.2} castShadow>
          <boxGeometry args={[0.12, 0.2, 0.06]} />
          <meshStandardMaterial color={i === 1 ? "#57d0c2" : "#c58ad0"} roughness={0.4} />
        </mesh>
      ))}
    </group>
  );
}

function WedgedNote() {
  const slab = useMat("concrete", { color: "#5a554e" });
  const board = useMat("wood", { color: "#3a2a16" });
  const step = useMat("concrete", { color: "#4a4540" });
  return (
    <group>
      {/* Base step */}
      <mesh position={[0, 0.04, 0]} castShadow receiveShadow>
        <boxGeometry args={[1, 0.08, 1]} />
        <meshStandardMaterial {...step} />
      </mesh>
      <mesh position={[0, 0.35, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.8, 0.7, 0.8]} />
        <meshStandardMaterial {...slab} />
      </mesh>
      <mesh position={[0, 0.73, 0]} rotation-y={0.25} rotation-z={-0.08} castShadow>
        <boxGeometry args={[0.55, 0.02, 0.75]} />
        <meshStandardMaterial {...board} />
      </mesh>
      <mesh position={[0.02, 0.75, 0.06]} rotation-y={0.25} rotation-z={-0.08} rotation-x={-Math.PI / 2}>
        <planeGeometry args={[0.45, 0.62]} />
        <meshBasicMaterial color="#d8cfb8" side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

function RoadSign() {
  const post = useMat("wood", { color: "#4a3a28" });
  const board = useMat("wood", { color: "#6a5a40" });
  const brace = useMat("wood", { color: "#3a2a18" });
  return (
    <group>
      <mesh position={[0, 0.9, 0]} castShadow>
        <boxGeometry args={[0.12, 1.8, 0.12]} />
        <meshStandardMaterial {...post} />
      </mesh>
      {/* Diagonal support brace */}
      <mesh position={[0, 0.6, 0.3]} rotation-x={0.5} castShadow>
        <boxGeometry args={[0.06, 0.06, 0.7]} />
        <meshStandardMaterial {...brace} />
      </mesh>
      <mesh position={[0, 1.62, 0.03]} castShadow>
        <boxGeometry args={[1.15, 0.42, 0.06]} />
        <meshStandardMaterial {...board} />
      </mesh>
      <mesh position={[0, 1.62, 0.07]} rotation-x={-Math.PI / 2}>
        <planeGeometry args={[1.0, 0.32]} />
        <meshBasicMaterial color="#d8cfb8" side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

function Townsfolk() {
  const leg = useMat("plastic", { color: "#3a2a1e" });
  const coat = useMat("plastic", { color: "#6a4a2e" });
  const arm = useMat("plastic", { color: "#5a3a23" });
  const head = useMat("plastic", { color: "#a8917a" });
  const hat = useMat("plastic", { color: "#2a2118" });
  return (
    <group>
      <mesh position={[-0.12, 0.4, 0]} castShadow>
        <boxGeometry args={[0.18, 0.8, 0.18]} />
        <meshStandardMaterial {...leg} />
      </mesh>
      <mesh position={[0.12, 0.4, 0]} castShadow>
        <boxGeometry args={[0.18, 0.8, 0.18]} />
        <meshStandardMaterial {...leg} />
      </mesh>
      <mesh position={[0, 1.15, 0]} castShadow>
        <boxGeometry args={[0.6, 0.75, 0.38]} />
        <meshStandardMaterial {...coat} />
      </mesh>
      <mesh position={[0, 1.38, 0.2]} castShadow>
        <boxGeometry args={[0.34, 0.14, 0.08]} />
        <meshStandardMaterial color="#8a7a30" roughness={0.5} />
      </mesh>
      <mesh position={[-0.4, 1.12, 0]} castShadow>
        <boxGeometry args={[0.16, 0.66, 0.16]} />
        <meshStandardMaterial {...arm} />
      </mesh>
      <mesh position={[0.4, 1.12, 0]} castShadow>
        <boxGeometry args={[0.16, 0.66, 0.16]} />
        <meshStandardMaterial {...arm} />
      </mesh>
      <mesh position={[0, 1.72, 0]} castShadow>
        <boxGeometry args={[0.32, 0.32, 0.32]} />
        <meshStandardMaterial {...head} />
      </mesh>
      <mesh position={[0, 1.88, 0]} castShadow>
        <boxGeometry args={[0.3, 0.14, 0.3]} />
        <meshStandardMaterial {...hat} />
      </mesh>
      <mesh position={[0, 1.94, 0]} castShadow>
        <boxGeometry args={[0.5, 0.08, 0.5]} />
        <meshStandardMaterial {...hat} />
      </mesh>
    </group>
  );
}

function BulletinBoard() {
  const post = useMat("wood", { color: "#4a3a28" });
  const frame = useMat("wood", { color: "#5a4a34" });
  const roof = useMat("wood", { color: "#3a2a18" });
  return (
    <group>
      <mesh position={[-0.55, 0.8, 0]} castShadow>
        <boxGeometry args={[0.1, 1.6, 0.1]} />
        <meshStandardMaterial {...post} />
      </mesh>
      <mesh position={[0.55, 0.8, 0]} castShadow>
        <boxGeometry args={[0.1, 1.6, 0.1]} />
        <meshStandardMaterial {...post} />
      </mesh>
      <mesh position={[0, 1.25, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.5, 0.95, 0.08]} />
        <meshStandardMaterial {...frame} />
      </mesh>
      {/* Roof overhang */}
      <mesh position={[0, 1.82, 0]} rotation-x={-0.3} castShadow>
        <boxGeometry args={[1.7, 0.06, 0.5]} />
        <meshStandardMaterial {...roof} />
      </mesh>
      <mesh position={[-0.32, 1.4, 0.06]} rotation-z={0.06}>
        <planeGeometry args={[0.45, 0.5]} />
        <meshBasicMaterial color="#d8cfb8" side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0.3, 1.18, 0.06]} rotation-z={-0.09} rotation-y={0.05}>
        <planeGeometry args={[0.4, 0.55]} />
        <meshBasicMaterial color="#c9a03a" side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[-0.05, 1.05, 0.06]} rotation-z={0.04}>
        <planeGeometry args={[0.35, 0.35]} />
        <meshBasicMaterial color="#e0d8c0" side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

const VISUALS = {
  terminal: TerminalBox,
  gate: LockedGate,
  body: DeadBody,
  radio: Radio,
  shrine: Wayshrine,
  note: WedgedNote,
  sign: RoadSign,
  npc: Townsfolk,
  board: BulletinBoard,
};

export default function Interactables({ items }) {
  return items.map((it) => {
    const Visual = VISUALS[it.type];
    return (
      <group key={it.id} position={[it.x, 0, it.z]} rotation-y={it.rot || 0}>
        <Visual />
        <Marker color={MARKER_COLORS[it.type]} />
      </group>
    );
  });
}
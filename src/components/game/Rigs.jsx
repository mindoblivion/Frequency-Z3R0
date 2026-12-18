import { useMat } from "@/game/materials";
import { TopEdge, BaseEdge } from "./DetailKit";

export function Wagon() {
  const body = useMat("wood", { color: "#5a4a38" });
  const roof = useMat("wood", { color: "#4a3a28" });
  const wheel = useMat("wood", { color: "#3a2a1a" });
  const hub = useMat("metal", { color: "#3a3530" });
  const wheels = [
    [-1.2, -1],
    [1.2, -1],
    [-1.2, 1],
    [1.2, 1],
  ];
  return (
    <group>
      <mesh position={[0, 1, 0]} castShadow receiveShadow>
        <boxGeometry args={[3.4, 1, 1.8]} />
        <meshStandardMaterial {...body} />
      </mesh>
      <TopEdge w={3.4} d={1.8} y={1.5} color="#3a2e1e" />
      <BaseEdge w={3.4} d={1.8} y={0.55} color="#2a2010" />
      <mesh position={[0, 1.9, 0]} rotation-x={0.28} castShadow>
        <boxGeometry args={[3.5, 0.16, 2.1]} />
        <meshStandardMaterial {...roof} />
      </mesh>
      {wheels.map(([x, z], i) => (
        <group key={i} position={[x, 0.35, z]} rotation-x={Math.PI / 2}>
          <mesh castShadow>
            <cylinderGeometry args={[0.35, 0.35, 0.2, 10]} />
            <meshStandardMaterial {...wheel} />
          </mesh>
          {/* Wheel hub */}
          <mesh position={[0, 0.12, 0]}>
            <cylinderGeometry args={[0.1, 0.1, 0.06, 6]} />
            <meshStandardMaterial {...hub} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

export function Shrine() {
  const base = useMat("concrete", { color: "#5a5a58" });
  const cap = useMat("wood", { color: "#6a5a3a" });
  const step = useMat("concrete", { color: "#6a655e" });
  return (
    <group>
      {/* Base step */}
      <mesh position={[0, 0.08, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[1.25, 1.3, 0.16, 8]} />
        <meshStandardMaterial {...step} />
      </mesh>
      <mesh position={[0, 0.5, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.9, 1.1, 1, 8]} />
        <meshStandardMaterial {...base} />
      </mesh>
      <mesh position={[0, 1.6, 0]}>
        <octahedronGeometry args={[0.55]} />
        <meshBasicMaterial color="#ffb84a" />
      </mesh>
      <mesh position={[0, 2.4, 0]} castShadow>
        <boxGeometry args={[1.6, 0.15, 1.6]} />
        <meshStandardMaterial {...cap} />
      </mesh>
    </group>
  );
}

export function RuinWall() {
  const mat = useMat("concrete", { color: "#888078" });
  const mat2 = useMat("concrete", { color: "#787068" });
  const mat3 = useMat("concrete", { color: "#82786c" });
  const rebar = useMat("metal", { color: "#5a4530" });
  return (
    <group>
      <mesh position={[0, 1, 0]} castShadow receiveShadow>
        <boxGeometry args={[4, 2, 0.4]} />
        <meshStandardMaterial {...mat} />
      </mesh>
      {/* Rebar sticking out of top edge */}
      {[-1.6, -0.5, 0.6, 1.5].map((x, i) => (
        <mesh key={i} position={[x, 2.15, 0]} rotation={[0, 0, (i - 1.5) * 0.12]} castShadow>
          <cylinderGeometry args={[0.03, 0.03, 0.3 + i * 0.06, 4]} />
          <meshStandardMaterial {...rebar} />
        </mesh>
      ))}
      <mesh position={[1.4, 1.8, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.2, 0.8, 0.4]} />
        <meshStandardMaterial {...mat2} />
      </mesh>
      {/* Rebar on broken section */}
      {[-0.3, 0.5].map((x, i) => (
        <mesh key={"r" + i} position={[1.4 + x, 2.25, 0]} rotation={[0, 0, (i ? 0.15 : -0.1)]} castShadow>
          <cylinderGeometry args={[0.03, 0.03, 0.25, 4]} />
          <meshStandardMaterial {...rebar} />
        </mesh>
      ))}
      <mesh position={[-1.7, 0.6, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.7, 1.2, 0.4]} />
        <meshStandardMaterial {...mat3} />
      </mesh>
    </group>
  );
}

export function Wreck() {
  const body = useMat("metal", { color: "#5a3a28" });
  const cabin = useMat("metal", { color: "#4a2a20" });
  const wheel = useMat("metal", { color: "#2a2a2a" });
  const glass = useMat("plastic", { color: "#1a1a18", roughness: 0.3 });
  return (
    <group>
      <mesh position={[0, 0.5, 0]} castShadow receiveShadow>
        <boxGeometry args={[3, 0.8, 1.5]} />
        <meshStandardMaterial {...body} />
      </mesh>
      <mesh position={[-0.2, 1.05, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.6, 0.6, 1.3]} />
        <meshStandardMaterial {...cabin} />
      </mesh>
      {/* Broken window insets */}
      <mesh position={[-0.2, 1.1, 0.66]}>
        <boxGeometry args={[1.2, 0.35, 0.02]} />
        <meshStandardMaterial {...glass} />
      </mesh>
      <mesh position={[-0.2, 1.1, -0.66]}>
        <boxGeometry args={[1.2, 0.35, 0.02]} />
        <meshStandardMaterial {...glass} />
      </mesh>
      <mesh position={[1.5, 0.35, 0]} rotation-x={Math.PI / 2} castShadow>
        <cylinderGeometry args={[0.35, 0.35, 0.3, 8]} />
        <meshStandardMaterial {...wheel} />
      </mesh>
      <mesh position={[-1.5, 0.35, 0]} rotation-x={Math.PI / 2} castShadow>
        <cylinderGeometry args={[0.35, 0.35, 0.3, 8]} />
        <meshStandardMaterial {...wheel} />
      </mesh>
    </group>
  );
}
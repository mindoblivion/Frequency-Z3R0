import * as THREE from "three";
import { useMat } from "@/game/materials";
import { TopEdge, BaseEdge, RimBand } from "./DetailKit";

export function Shack() {
  const wall = useMat("concrete", { color: "#8e8678" });
  const roof = useMat("wood", { color: "#5a4a36" });
  const door = useMat("wood", { color: "#3e3630" });
  const frame = useMat("wood", { color: "#4a3a28" });
  return (
    <group>
      <mesh position={[0, 1.1, 0]} castShadow receiveShadow>
        <boxGeometry args={[3, 2.2, 2.4]} />
        <meshStandardMaterial {...wall} />
      </mesh>
      <BaseEdge w={3} d={2.4} y={0.05} />
      <TopEdge w={3} d={2.4} y={2.2} color="#4a443e" />
      <mesh position={[0, 2.5, 0]} rotation-x={0.18} castShadow receiveShadow>
        <boxGeometry args={[3.4, 0.2, 2.9]} />
        <meshStandardMaterial {...roof} />
      </mesh>
      {/* Door frame trim */}
      <mesh position={[-0.45, 0.9, 1.22]} castShadow>
        <boxGeometry args={[0.06, 1.7, 0.08]} />
        <meshStandardMaterial {...frame} />
      </mesh>
      <mesh position={[0.45, 0.9, 1.22]} castShadow>
        <boxGeometry args={[0.06, 1.7, 0.08]} />
        <meshStandardMaterial {...frame} />
      </mesh>
      <mesh position={[0, 1.78, 1.22]} castShadow>
        <boxGeometry args={[0.96, 0.06, 0.08]} />
        <meshStandardMaterial {...frame} />
      </mesh>
      <mesh position={[0, 0.9, 1.24]} castShadow>
        <boxGeometry args={[0.8, 1.6, 0.06]} />
        <meshStandardMaterial {...door} />
      </mesh>
    </group>
  );
}

export function WaterTower() {
  const legs = useMat("metal", { color: "#5a5550" });
  const tank = useMat("metal", { color: "#6a6458", repeat: 2 });
  const cap = useMat("metal", { color: "#7a5a3a" });
  const brace = useMat("metal", { color: "#4a4540" });
  const legPos = [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ];
  return (
    <group>
      {legPos.map(([x, z], i) => (
        <mesh key={i} position={[x * 0.9, 2, z * 0.9]} castShadow>
          <cylinderGeometry args={[0.12, 0.16, 4, 6]} />
          <meshStandardMaterial {...legs} />
        </mesh>
      ))}
      {/* Cross-bracing between legs */}
      {[0, 1].map((i) => (
        <mesh key={"b" + i} position={[0, 1.5, 0]} rotation-y={i * Math.PI / 2} castShadow>
          <boxGeometry args={[2.6, 0.04, 0.04]} />
          <meshStandardMaterial {...brace} />
        </mesh>
      ))}
      {[0, 1].map((i) => (
        <mesh key={"b2" + i} position={[0, 3.2, 0]} rotation-y={i * Math.PI / 2} castShadow>
          <boxGeometry args={[2.6, 0.04, 0.04]} />
          <meshStandardMaterial {...brace} />
        </mesh>
      ))}
      {/* Tank with rim bands */}
      <mesh position={[0, 4.6, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[1.4, 1.4, 1.8, 10]} />
        <meshStandardMaterial {...tank} />
      </mesh>
      <RimBand r={1.4} y={3.8} />
      <RimBand r={1.4} y={5.4} />
      <mesh position={[0, 5.8, 0]} castShadow>
        <coneGeometry args={[1.5, 0.8, 10]} />
        <meshStandardMaterial {...cap} />
      </mesh>
    </group>
  );
}

export function Antenna() {
  const mast = useMat("metal", { color: "#6a6a68" });
  const dish = useMat("metal", { color: "#a0a098" });
  const base = useMat("concrete", { color: "#6a6560" });
  return (
    <group>
      {/* Concrete base mount */}
      <mesh position={[0, 0.15, 0]} castShadow receiveShadow>
        <boxGeometry args={[1, 0.3, 1]} />
        <meshStandardMaterial {...base} />
      </mesh>
      <mesh position={[0, 5, 0]} castShadow>
        <cylinderGeometry args={[0.1, 0.2, 10, 6]} />
        <meshStandardMaterial {...mast} />
      </mesh>
      {/* Dish support arm */}
      <mesh position={[0.45, 6, 0]} rotation-z={0.6} castShadow>
        <cylinderGeometry args={[0.04, 0.04, 1, 5]} />
        <meshStandardMaterial {...mast} />
      </mesh>
      <mesh position={[0.9, 6.5, 0]} rotation-z={-0.6} castShadow>
        <circleGeometry args={[1, 12]} />
        <meshStandardMaterial {...dish} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 10.2, 0]}>
        <sphereGeometry args={[0.15, 8, 8]} />
        <meshBasicMaterial color="#ff5a4a" />
      </mesh>
    </group>
  );
}
// Large landmark geometry for the reservoir valley — built purely from
// low-poly primitives, no external models. Weathered with procedural textures.
// Repeat values tuned so texture features read at correct scale on large surfaces.
import { useMat } from "@/game/materials";
import { TopEdge, WaterStreak, WaterLine } from "./DetailKit";

export function Dam() {
  const wall = useMat("concrete", { color: "#8a8580", repeat: 4 });
  const cap = useMat("concrete", { color: "#7a7570", repeat: 4 });
  const rust = useMat("metal", { color: "#6a5442" });
  const buttress = useMat("concrete", { color: "#807a74" });
  const tower = useMat("concrete", { color: "#6d6863", repeat: 2 });
  const towerCap = useMat("concrete", { color: "#4a4640" });
  const channel = useMat("concrete", { color: "#3a3530" });
  const buttresses = [-24, -16, -8, 0, 8, 16, 24];
  return (
    <group>
      <mesh position={[0, 6.5, 0]} castShadow receiveShadow>
        <boxGeometry args={[64, 13, 5]} />
        <meshStandardMaterial {...wall} />
      </mesh>
      <WaterLine w={64} y={3.5} z={2.55} h={0.6} />
      {[-20, -5, 8, 20].map((x, i) => (
        <WaterStreak key={i} x={x} h={8} y={7} z={2.56} />
      ))}
      <mesh position={[0, 13.4, 0]} castShadow receiveShadow>
        <boxGeometry args={[65, 0.9, 5.8]} />
        <meshStandardMaterial {...cap} />
      </mesh>
      <TopEdge w={65} d={5.8} y={13.85} color="#5a5550" />
      {[-18, -4, 10, 22].map((x, i) => (
        <mesh key={i} position={[x, 5, 2.55]} castShadow>
          <boxGeometry args={[1.6, 9, 0.1]} />
          <meshStandardMaterial {...rust} />
        </mesh>
      ))}
      {buttresses.map((x, i) => (
        <mesh key={i} position={[x, 4, 3.4]} castShadow receiveShadow>
          <boxGeometry args={[1.6, 8, 1.6]} />
          <meshStandardMaterial {...buttress} />
        </mesh>
      ))}
      {[-16, 16].map((x, i) => (
        <group key={i}>
          <mesh position={[x, 15.5, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[1.8, 2.2, 5, 8]} />
            <meshStandardMaterial {...tower} />
          </mesh>
          <mesh position={[x, 18.4, 0]} castShadow>
            <cylinderGeometry args={[1.4, 1.4, 0.8, 8]} />
            <meshStandardMaterial {...towerCap} />
          </mesh>
          {/* beacon mast + dim amber light — industrial silhouette punctuation
              visible from the far spawn approach, reads as "mysterious / active" */}
          <mesh position={[x, 19.1, 0]} castShadow>
            <cylinderGeometry args={[0.05, 0.05, 0.6, 4]} />
            <meshStandardMaterial {...towerCap} />
          </mesh>
          <mesh position={[x, 19.5, 0]}>
            <sphereGeometry args={[0.18, 8, 8]} />
            <meshBasicMaterial color="#d4882a" />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 1.2, 3.2]} receiveShadow>
        <boxGeometry args={[7, 2.4, 1.6]} />
        <meshStandardMaterial {...channel} />
      </mesh>
      {/* dark damp seepage strip along the dam base — mood + ground contrast,
          reads as long-dry waterline staining on the face */}
      <mesh position={[0, 0.6, 2.56]} receiveShadow>
        <boxGeometry args={[64, 1.2, 0.1]} />
        <meshStandardMaterial color="#3a3a32" roughness={0.95} transparent opacity={0.55} />
      </mesh>
    </group>
  );
}

export function CrackedHighway() {
  const asphalt = useMat("asphalt", { color: "#3a3937", repeat: 4 });
  const crack = useMat("asphalt", { color: "#1a1918", repeat: 4 });
  const slab = useMat("asphalt", { color: "#4a4844" });
  const post = useMat("concrete", { color: "#8a8378" });
  const edge = useMat("asphalt", { color: "#2a2928", repeat: 4 });
  return (
    <group>
      <mesh position={[-31, 0.04, 0]} rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[62, 8]} />
        <meshStandardMaterial {...asphalt} />
      </mesh>
      <mesh position={[31, 0.04, 0]} rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[62, 8]} />
        <meshStandardMaterial {...asphalt} />
      </mesh>
      <mesh position={[-31, 0.05, 4.1]} rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[62, 0.4]} />
        <meshStandardMaterial {...edge} />
      </mesh>
      <mesh position={[31, 0.05, -4.1]} rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[62, 0.4]} />
        <meshStandardMaterial {...edge} />
      </mesh>
      <mesh position={[-31, 0.05, -4.1]} rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[62, 0.4]} />
        <meshStandardMaterial {...edge} />
      </mesh>
      <mesh position={[31, 0.05, 4.1]} rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[62, 0.4]} />
        <meshStandardMaterial {...edge} />
      </mesh>
      <mesh position={[0, 0.02, 0]} rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[3, 8]} />
        <meshStandardMaterial {...crack} />
      </mesh>
      <mesh position={[-2, 0.3, -1]} rotation={[0.06, 0, 0.18]} castShadow receiveShadow>
        <boxGeometry args={[4, 0.4, 3]} />
        <meshStandardMaterial {...slab} />
      </mesh>
      <mesh position={[2, 0.4, 1.5]} rotation={[-0.05, 0, -0.14]} castShadow receiveShadow>
        <boxGeometry args={[4, 0.4, 3]} />
        <meshStandardMaterial {...slab} />
      </mesh>
      {Array.from({ length: 14 }, (_, i) => (
        <mesh key={i} position={[-57 + i * 9, 0.05, 0]} rotation-x={-Math.PI / 2}>
          <planeGeometry args={[3, 0.25]} />
          <meshBasicMaterial color="#7a7560" />
        </mesh>
      ))}
      {Array.from({ length: 12 }, (_, i) => (
        <mesh key={i} position={[-55 + i * 10, 0.5, i % 2 ? 4.6 : -4.6]} castShadow>
          <boxGeometry args={[0.18, 1, 0.18]} />
          <meshStandardMaterial {...post} />
        </mesh>
      ))}
    </group>
  );
}

export function Bunker() {
  const mound = useMat("rock", { color: "#8f7f5e", flatShading: true });
  const wall = useMat("concrete", { color: "#7a7570", repeat: 2 });
  const lintel = useMat("concrete", { color: "#6d6863", repeat: 2 });
  const recess = useMat("concrete", { color: "#2e2b28" });
  const door = useMat("metal", { color: "#4a4640" });
  const frame = useMat("concrete", { color: "#5a5550" });
  return (
    <group>
      <mesh position={[0, 0.8, -4]} receiveShadow>
        <dodecahedronGeometry args={[7]} />
        <meshStandardMaterial {...mound} />
      </mesh>
      <mesh position={[-4, 3, 1.5]} castShadow receiveShadow>
        <boxGeometry args={[1.5, 6, 5]} />
        <meshStandardMaterial {...wall} />
      </mesh>
      <mesh position={[4, 3, 1.5]} castShadow receiveShadow>
        <boxGeometry args={[1.5, 6, 5]} />
        <meshStandardMaterial {...wall} />
      </mesh>
      <mesh position={[0, 6.4, 1.5]} castShadow receiveShadow>
        <boxGeometry args={[9.5, 1.6, 5]} />
        <meshStandardMaterial {...lintel} />
      </mesh>
      <mesh position={[0, 2.5, 1.2]}>
        <boxGeometry args={[6.5, 5, 3]} />
        <meshStandardMaterial {...recess} />
      </mesh>
      {[-3, -1.8, -0.6, 0.6, 1.8, 3].map((x, i) => (
        <mesh key={i} position={[x, 6.4, 4.05]} castShadow>
          <boxGeometry args={[0.8, 1.4, 0.1]} />
          <meshStandardMaterial color={i % 2 ? "#3a352e" : "#8a7a30"} roughness={0.7} />
        </mesh>
      ))}
      {[-3, -1.8, -0.6, 0.6, 1.8, 3].map((x, i) => (
        <mesh key={"r" + i} position={[x, 5.3, 4.06]}>
          <boxGeometry args={[0.5, 1.6, 0.04]} />
          <meshStandardMaterial color="#6a4530" roughness={0.8} transparent opacity={0.5} />
        </mesh>
      ))}
      <mesh position={[0, 2.4, 3.1]} castShadow>
        <boxGeometry args={[6.2, 5.2, 0.2]} />
        <meshStandardMaterial {...frame} />
      </mesh>
      <mesh position={[0, 2.4, 2.9]} rotation={[0.12, 0, 0]} castShadow receiveShadow>
        <boxGeometry args={[5.6, 4.8, 0.35]} />
        <meshStandardMaterial {...door} />
      </mesh>
      <mesh position={[0, 7.8, 2.4]}>
        <sphereGeometry args={[0.22, 8, 8]} />
        <meshBasicMaterial color="#c94a3a" />
      </mesh>
    </group>
  );
}
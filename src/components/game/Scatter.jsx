import { useMat } from "@/game/materials";
import { RimBand, DirtBase } from "./DetailKit";
import CampfireFlame from "./CampfireFlame";

export function Rock() {
  const mat = useMat("rock", { color: "#8a7e68", flatShading: true });
  const mat2 = useMat("rock", { color: "#6e6450", flatShading: true });
  return (
    <group>
      <DirtBase r={1.4} />
      <mesh position={[0, 0.4, 0]} rotation={[0.4, 0.8, 0.2]} castShadow receiveShadow>
        <dodecahedronGeometry args={[0.8]} />
        <meshStandardMaterial {...mat} />
      </mesh>
      <mesh position={[0.9, 0.2, 0.5]} rotation={[0.2, 1.4, 0.6]} scale={0.5} castShadow receiveShadow>
        <dodecahedronGeometry args={[0.8]} />
        <meshStandardMaterial {...mat2} />
      </mesh>
    </group>
  );
}

export function Cactus() {
  const mat = useMat("plastic", { color: "#4a7a3a", roughness: 0.7 });
  return (
    <group>
      <DirtBase r={0.7} color="#4a3a24" />
      <mesh position={[0, 1.5, 0]} castShadow>
        <cylinderGeometry args={[0.28, 0.34, 3, 7]} />
        <meshStandardMaterial {...mat} />
      </mesh>
      <mesh position={[0.55, 1.7, 0]} rotation-z={-0.9} castShadow>
        <cylinderGeometry args={[0.16, 0.18, 1.4, 6]} />
        <meshStandardMaterial {...mat} />
      </mesh>
      <mesh position={[-0.5, 1.2, 0]} rotation-z={0.9} castShadow>
        <cylinderGeometry args={[0.14, 0.16, 1.2, 6]} />
        <meshStandardMaterial {...mat} />
      </mesh>
    </group>
  );
}

export function Crate() {
  const mat = useMat("wood", { color: "#8a6a3a" });
  const edge = useMat("wood", { color: "#5a4220" });
  return (
    <group>
      <mesh position={[0, 0.4, 0]} rotation-y={0.3} castShadow receiveShadow>
        <boxGeometry args={[0.8, 0.8, 0.8]} />
        <meshStandardMaterial {...mat} />
      </mesh>
      {/* Edge framing strips */}
      <mesh position={[0, 0.78, 0]} rotation-y={0.3} castShadow>
        <boxGeometry args={[0.84, 0.06, 0.84]} />
        <meshStandardMaterial {...edge} />
      </mesh>
      <mesh position={[0, 0.02, 0]} rotation-y={0.3} receiveShadow>
        <boxGeometry args={[0.84, 0.06, 0.84]} />
        <meshStandardMaterial {...edge} />
      </mesh>
    </group>
  );
}

export function Barrel() {
  const mat = useMat("metal", { color: "#5a5048" });
  return (
    <group>
      <DirtBase r={0.7} />
      <mesh position={[0, 0.55, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.45, 0.45, 1.1, 10]} />
        <meshStandardMaterial {...mat} />
      </mesh>
      <RimBand r={0.45} y={0.2} />
      <RimBand r={0.45} y={0.55} />
      <RimBand r={0.45} y={0.9} />
    </group>
  );
}

export function Campfire() {
  const log = useMat("wood", { color: "#3a2212" });
  const stone = useMat("rock", { color: "#5a5048", flatShading: true });
  return (
    <group>
      {/* Stone ring */}
      {[0, 1, 2, 3, 4, 5].map((i) => {
        const a = (i / 6) * Math.PI * 2;
        return (
          <mesh key={i} position={[Math.cos(a) * 0.55, 0.08, Math.sin(a) * 0.55]} castShadow>
            <dodecahedronGeometry args={[0.12]} />
            <meshStandardMaterial {...stone} />
          </mesh>
        );
      })}
      {[0, 1, 2].map((i) => (
        <mesh key={"l" + i} position={[0, 0.12, 0]} rotation={[1.35, i * 2.1, 0]} castShadow>
          <cylinderGeometry args={[0.07, 0.07, 1.1, 5]} />
          <meshStandardMaterial {...log} />
        </mesh>
      ))}
      <CampfireFlame />
    </group>
  );
}
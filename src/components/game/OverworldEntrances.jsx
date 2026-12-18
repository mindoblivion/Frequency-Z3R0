// Region entrances rendered in the overworld. Each entrance is a themed
// marker (a highway apron for the settlements, a ravine mouth for the Quiet
// Stretch) with a glowing beacon — cyan when open, amber when locked. The
// Quiet Stretch entrance shows a welded hazard gate while locked and an open
// gate once manifestRead is set, so a locked entrance reads as visibly blocked
// rather than invisible. Proximity travel is handled by OverworldTravelSystem.
import { useGame } from "@/game/store";
import { OVERWORLD_ENTRANCES } from "@/game/world";

function Beacon({ locked }) {
  const color = locked ? "#f59e0b" : "#22d3ee";
  return (
    <group>
      <mesh position={[0, 0.05, 0]} rotation-x={-Math.PI / 2}>
        <ringGeometry args={[1.3, 1.7, 18]} />
        <meshBasicMaterial color={color} transparent opacity={0.45} side={2} />
      </mesh>
      <mesh position={[0, 1.6, 0]}>
        <cylinderGeometry args={[0.07, 0.07, 3.2, 6]} />
        <meshLambertMaterial color="#5a5448" />
      </mesh>
      <mesh position={[0, 3.3, 0]}>
        <octahedronGeometry args={[0.42]} />
        <meshBasicMaterial color={color} />
      </mesh>
    </group>
  );
}

function HighwayApron() {
  // short asphalt apron + marker posts reading as a road into the region
  return (
    <group>
      <mesh position={[0, 0.05, 0]} rotation-x={-Math.PI / 2}>
        <planeGeometry args={[11, 7]} />
        <meshLambertMaterial color="#4c4a48" />
      </mesh>
      {[-3.4, 3.4].map((z, i) => (
        <mesh key={i} position={[0, 0.5, z]}>
          <boxGeometry args={[0.16, 1, 0.16]} />
          <meshLambertMaterial color="#9a9384" />
        </mesh>
      ))}
    </group>
  );
}

function WeldedGate() {
  // locked: a welded gate with hazard stripes blocks the gap
  return (
    <group>
      <mesh position={[0, 1.4, 0]}>
        <boxGeometry args={[1.6, 2.8, 0.18]} />
        <meshLambertMaterial color="#5f5b54" />
      </mesh>
      {[-0.6, -0.2, 0.2, 0.6].map((x, i) => (
        <mesh key={i} position={[x, 2.6, 0.1]}>
          <boxGeometry args={[0.28, 0.4, 0.04]} />
          <meshLambertMaterial color={i % 2 ? "#3a352e" : "#c9a03a"} />
        </mesh>
      ))}
    </group>
  );
}

function OpenGate() {
  // unlocked: the gate is swung aside
  return (
    <mesh position={[1.7, 1.4, 0]} rotation-y={0.9}>
      <boxGeometry args={[1.6, 2.8, 0.16]} />
      <meshLambertMaterial color="#5f5b54" />
    </mesh>
  );
}

function RavineMouth({ locked }) {
  return (
    <group>
      {/* two rocks forming a gap */}
      <mesh position={[-2.4, 1.2, 0]} rotation={[0.3, 0.6, 0.2]}>
        <dodecahedronGeometry args={[2.4]} />
        <meshLambertMaterial color="#7a6a52" flatShading />
      </mesh>
      <mesh position={[2.4, 1.1, 0]} rotation={[-0.2, -0.5, 0.3]}>
        <dodecahedronGeometry args={[2.2]} />
        <meshLambertMaterial color="#6a5a48" flatShading />
      </mesh>
      {locked ? <WeldedGate /> : <OpenGate />}
    </group>
  );
}

function Entrance({ e, locked }) {
  const themed = e.region === "quietStretch" ? <RavineMouth locked={locked} /> : <HighwayApron />;
  return (
    <group position={[e.x, 0, e.z]}>
      {themed}
      <Beacon locked={locked} />
    </group>
  );
}

export default function OverworldEntrances() {
  const { zone, flags } = useGame();
  if (zone !== "overworld") return null;
  return (
    <group>
      {OVERWORLD_ENTRANCES.map((e) => (
        <Entrance key={e.id} e={e} locked={!!(e.gate && !flags[e.gate])} />
      ))}
    </group>
  );
}
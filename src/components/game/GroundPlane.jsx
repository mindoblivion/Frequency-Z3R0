import { useMat } from "@/game/materials";

// Procedural dust-and-crack texture so the ground reads as weathered terrain
// instead of a single flat color plate. Uses the shared ground texture with
// dirt patches, pebbles, dry cracks, and surface variation.
export default function GroundPlane({ bounds, color }) {
  const mat = useMat("ground", { color, repeat: 18 });
  return (
    <mesh rotation-x={-Math.PI / 2} receiveShadow>
      <planeGeometry args={[bounds * 2 + 120, bounds * 2 + 120]} />
      <meshStandardMaterial {...mat} />
    </mesh>
  );
}
// Reusable low-poly detail primitives for silhouette and weathering enhancement.
// Thickness tuned for visibility at normal gameplay camera distance (~10-15 units).

// Thin dark strip at the top edge of a box — water staining and edge wear.
export function TopEdge({ w, d, y, color = "#3a3530" }) {
  return (
    <mesh position={[0, y, 0]} castShadow>
      <boxGeometry args={[w + 0.06, 0.08, d + 0.06]} />
      <meshStandardMaterial color={color} roughness={0.85} />
    </mesh>
  );
}

// Thin dark strip at the bottom edge — ground contact dirt and grime.
export function BaseEdge({ w, d, y, color = "#2e2924" }) {
  return (
    <mesh position={[0, y, 0]} receiveShadow>
      <boxGeometry args={[w + 0.08, 0.1, d + 0.08]} />
      <meshStandardMaterial color={color} roughness={0.95} />
    </mesh>
  );
}

// Thin ring around a cylinder — rim band for barrels, tanks, pipes.
export function RimBand({ r, y, color = "#3a3530" }) {
  return (
    <mesh position={[0, y, 0]} castShadow>
      <cylinderGeometry args={[r + 0.02, r + 0.02, 0.06, 8]} />
      <meshStandardMaterial color={color} roughness={0.6} metalness={0.2} />
    </mesh>
  );
}

// Flat dark circle at ground level — dirt accumulation around object base.
export function DirtBase({ r = 1.2, color = "#3a2e24" }) {
  return (
    <mesh position={[0, 0.01, 0]} rotation-x={-Math.PI / 2} receiveShadow>
      <circleGeometry args={[r, 10]} />
      <meshStandardMaterial color={color} roughness={0.95} transparent opacity={0.5} />
    </mesh>
  );
}

// Thin dark vertical strip on a wall — water stain run from top edge.
export function WaterStreak({ x, h, y, z, color = "#3a3530" }) {
  return (
    <mesh position={[x, y, z]} castShadow>
      <boxGeometry args={[0.12, h, 0.03]} />
      <meshStandardMaterial color={color} roughness={0.9} transparent opacity={0.6} />
    </mesh>
  );
}

// Thin horizontal band on a wall — waterline stain.
export function WaterLine({ w, y, z, h = 0.4, color = "#4a4035" }) {
  return (
    <mesh position={[0, y, z]} receiveShadow>
      <boxGeometry args={[w, h, 0.04]} />
      <meshStandardMaterial color={color} roughness={0.9} transparent opacity={0.5} />
    </mesh>
  );
}
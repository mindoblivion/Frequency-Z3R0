// Flag checkpoint beacons rendered in the world. A planted staff with a banner
// and a glowing orb — dim and dark while undiscovered, bright cyan-teal with a
// ground glow ring once activated. Tall enough to read from a distance so
// players navigate toward it. Activation state lives in state.flags[id].
import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { useGame } from "@/game/store";
import { FLAGS } from "@/game/world";

function Beacon({ activated, isCurrent }) {
  const ref = useRef();
  const ringRef = useRef();
  useFrame((_, delta) => {
    if (ref.current && activated) ref.current.rotation.y += delta * 1.2;
    if (ringRef.current && isCurrent) {
      const p = 1 + Math.sin(performance.now() / 400) * 0.08;
      ringRef.current.scale.set(p, p, p);
    }
  });
  const orbColor = isCurrent ? "#67e8f9" : activated ? "#39d0c0" : "#3a4a48";
  const bannerColor = activated ? "#1f8a7a" : "#2a3a38";
  return (
    <group>
      {/* planted staff */}
      <mesh position={[0, 2, 0]}>
        <cylinderGeometry args={[0.06, 0.1, 4, 6]} />
        <meshLambertMaterial color="#5a4a38" />
      </mesh>
      {/* banner */}
      <mesh position={[0.38, 3.4, 0]}>
        <planeGeometry args={[0.75, 0.95]} />
        <meshBasicMaterial color={bannerColor} side={2} />
      </mesh>
      {/* beacon orb */}
      <mesh ref={ref} position={[0, 4.5, 0]}>
        <octahedronGeometry args={[0.42]} />
        <meshBasicMaterial color={orbColor} />
      </mesh>
      {/* ground glow ring when activated; current flag gets a pulsing inner ring */}
      {activated && (
        <>
          <mesh position={[0, 0.06, 0]} rotation-x={-Math.PI / 2}>
            <ringGeometry args={[1.1, 1.9, 22]} />
            <meshBasicMaterial color="#39d0c0" transparent opacity={0.35} side={2} />
          </mesh>
          {isCurrent && (
            <mesh ref={ringRef} position={[0, 0.07, 0]} rotation-x={-Math.PI / 2}>
              <ringGeometry args={[0.5, 0.9, 20]} />
              <meshBasicMaterial color="#67e8f9" transparent opacity={0.5} side={2} />
            </mesh>
          )}
        </>
      )}
    </group>
  );
}

export default function FlagBeacons() {
  const { zone, flags, nearbyFlag, flagMenu } = useGame();
  const inZone = FLAGS.filter((f) => f.zone === zone);
  return (
    <group>
      {inZone.map((f) => (
        <group key={f.id} position={[f.x, 0, f.z]} rotation-y={f.rot || 0}>
          <Beacon activated={!!flags[f.id]} isCurrent={nearbyFlag?.id === f.id || flagMenu === f.id} />
        </group>
      ))}
    </group>
  );
}
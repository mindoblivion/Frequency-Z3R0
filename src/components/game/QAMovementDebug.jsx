// QA-only 3D overlay: draws the player's intended movement path, collision
// contact points, and zone collider outlines so you can see exactly where
// collision blocks movement. Only mounts in dev/QA mode (see src/game/dev.js).
// Reads playerIntent (published by Player.jsx each frame) and the active
// zone's colliders — no production gameplay logic is affected.
import { useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useGame } from "@/game/store";
import { ZONES } from "@/game/world";
import { playerPosition, playerIntent } from "@/game/playerRef";
import { isDevQA } from "@/game/dev";

export default function QAMovementDebug() {
  if (!isDevQA()) return null;
  return <DebugVisuals />;
}

function DebugVisuals() {
  const { zone } = useGame();
  const colliders = ZONES[zone]?.colliders || [];

  // Player position ring (cyan) — where the player currently stands
  const playerRing = useMemo(() => {
    const mesh = new THREE.Mesh(
      new THREE.RingGeometry(0.45, 0.6, 32),
      new THREE.MeshBasicMaterial({ color: 0x22d3ee, depthTest: false, transparent: true, opacity: 0.9 })
    );
    mesh.rotation.x = -Math.PI / 2;
    mesh.renderOrder = 999;
    return mesh;
  }, []);

  // Intended-path arrow (green) — the direction the player is trying to move
  const intentArrow = useMemo(() => {
    const arrow = new THREE.ArrowHelper(
      new THREE.Vector3(0, 0, 1),
      new THREE.Vector3(0, 0.06, 0),
      3,
      0x84cc16,
      0.6,
      0.35
    );
    arrow.line.material.depthTest = false;
    arrow.cone.material.depthTest = false;
    arrow.line.renderOrder = 999;
    arrow.cone.renderOrder = 999;
    return arrow;
  }, []);

  // Collision contact marker (red) — where a collider is blocking movement
  const blockedRing = useMemo(() => {
    const mesh = new THREE.Mesh(
      new THREE.RingGeometry(0.25, 0.5, 24),
      new THREE.MeshBasicMaterial({ color: 0xef4444, depthTest: false, transparent: true, opacity: 0.95 })
    );
    mesh.rotation.x = -Math.PI / 2;
    mesh.visible = false;
    mesh.renderOrder = 999;
    return mesh;
  }, []);

  useFrame(() => {
    const { x, z } = playerPosition.current;

    playerRing.position.set(x, 0.06, z);

    if (playerIntent.moving) {
      intentArrow.visible = true;
      intentArrow.position.set(x, 0.06, z);
      intentArrow.setDirection(
        new THREE.Vector3(playerIntent.dx, 0, playerIntent.dz).normalize()
      );
    } else {
      intentArrow.visible = false;
    }

    blockedRing.visible = playerIntent.blocked;
    if (playerIntent.blocked) {
      blockedRing.position.set(playerIntent.blockedX, 0.06, playerIntent.blockedZ);
    }
  });

  return (
    <group>
      <primitive object={playerRing} />
      <primitive object={intentArrow} />
      <primitive object={blockedRing} />
      {colliders.map((c, i) => (
        <mesh key={`${zone}-${i}`} position={[c.x, 0.03, c.z]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[c.r - 0.15, c.r, 48]} />
          <meshBasicMaterial color="orange" transparent opacity={0.25} depthTest={false} />
        </mesh>
      ))}
    </group>
  );
}
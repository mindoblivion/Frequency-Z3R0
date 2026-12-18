// Blockout figures for the dedicated combat arena. The party uses a shared
// humanoid figure (palette per character); the enemy uses a type-specific
// blockout matching the overworld Raider/Sentry/Mutant silhouettes so the
// arena reads as the same foe. Presentation only — no combat logic; the arena
// reads party/enemy state from the store.

import WardenModel from "@/components/game/WardenModel";

export const FIGURE_PALETTES = {
  player: { jacket: "#3a4036", pants: "#2a2a26", accent: "#35e0d2" },
  tessa: { jacket: "#7a6a42", pants: "#4a4234", accent: "#35e0d2" },
  coil: { jacket: "#8a4a2e", pants: "#3f3a33", accent: "#e0a435" },
  rook: { jacket: "#4a5a6a", pants: "#3a3f45", accent: "#e06a35" },
};

// Humanoid blockout (matches PartyField's companion figure) — faces +Z.
export function Figure({ palette }) {
  const p = palette || FIGURE_PALETTES.player;
  return (
    <group>
      <mesh position={[0.13, 0.4, 0]}>
        <boxGeometry args={[0.2, 0.8, 0.22]} />
        <meshLambertMaterial color={p.pants} />
      </mesh>
      <mesh position={[-0.13, 0.4, 0]}>
        <boxGeometry args={[0.2, 0.8, 0.22]} />
        <meshLambertMaterial color={p.pants} />
      </mesh>
      <mesh position={[0, 1.18, 0]}>
        <boxGeometry args={[0.56, 0.72, 0.32]} />
        <meshLambertMaterial color={p.jacket} />
      </mesh>
      <mesh position={[0, 1.24, 0.18]}>
        <boxGeometry args={[0.34, 0.14, 0.03]} />
        <meshBasicMaterial color={p.accent} />
      </mesh>
      <mesh position={[0.36, 1.12, 0]}>
        <boxGeometry args={[0.15, 0.6, 0.15]} />
        <meshLambertMaterial color={p.jacket} />
      </mesh>
      <mesh position={[-0.36, 1.12, 0]}>
        <boxGeometry args={[0.15, 0.6, 0.15]} />
        <meshLambertMaterial color={p.jacket} />
      </mesh>
      <mesh position={[0, 1.72, 0]}>
        <boxGeometry args={[0.28, 0.3, 0.28]} />
        <meshLambertMaterial color="#a8875f" />
      </mesh>
      <mesh position={[0, 1.86, 0]}>
        <boxGeometry args={[0.32, 0.12, 0.32]} />
        <meshLambertMaterial color="#2e2a26" />
      </mesh>
    </group>
  );
}

// Enemy blockout per type — recognizable silhouettes matching the overworld
// enemies. Faces +Z.
export function EnemyFigure({ enemyId }) {
  if (enemyId === "administrator-sentry") {
    return (
      <group>
        <mesh position={[0.34, 0.45, 0.2]} rotation-z={0.32} rotation-x={-0.18}>
          <boxGeometry args={[0.12, 1.0, 0.12]} /><meshLambertMaterial color="#5a6270" />
        </mesh>
        <mesh position={[-0.34, 0.45, 0.2]} rotation-z={-0.32} rotation-x={-0.18}>
          <boxGeometry args={[0.12, 1.0, 0.12]} /><meshLambertMaterial color="#5a6270" />
        </mesh>
        <mesh position={[0, 0.45, -0.38]} rotation-x={0.42}>
          <boxGeometry args={[0.12, 1.0, 0.12]} /><meshLambertMaterial color="#5a6270" />
        </mesh>
        <mesh position={[0, 0.92, 0]}>
          <cylinderGeometry args={[0.16, 0.16, 0.18, 8]} /><meshLambertMaterial color="#3a3f48" />
        </mesh>
        <mesh position={[0, 1.32, 0]}>
          <boxGeometry args={[0.72, 0.72, 0.44]} /><meshLambertMaterial color="#6a7280" />
        </mesh>
        <mesh position={[0, 1.32, 0.23]}>
          <boxGeometry args={[0.5, 0.44, 0.05]} /><meshLambertMaterial color="#8a92a0" />
        </mesh>
        <mesh position={[0, 1.32, 0.27]}>
          <boxGeometry args={[0.14, 0.44, 0.02]} /><meshBasicMaterial color="#c9a03a" />
        </mesh>
        <mesh position={[-0.48, 1.32, 0]}>
          <boxGeometry args={[0.18, 0.6, 0.18]} /><meshLambertMaterial color="#525a66" />
        </mesh>
        <mesh position={[0.48, 1.32, 0]}>
          <boxGeometry args={[0.18, 0.6, 0.18]} /><meshLambertMaterial color="#525a66" />
        </mesh>
        <mesh position={[0.48, 1.12, 0.34]} rotation-x={Math.PI / 2}>
          <cylinderGeometry args={[0.06, 0.06, 0.55, 8]} /><meshLambertMaterial color="#9aa0a6" />
        </mesh>
        <mesh position={[0, 1.85, 0]}>
          <boxGeometry args={[0.36, 0.28, 0.34]} /><meshLambertMaterial color="#5a6270" />
        </mesh>
        <mesh position={[0, 1.85, 0.19]}>
          <sphereGeometry args={[0.09, 10, 10]} /><meshBasicMaterial color="#e04a3a" />
        </mesh>
        <mesh position={[0, 2.6, 0]}>
          <octahedronGeometry args={[0.2]} /><meshBasicMaterial color="#e04a3a" />
        </mesh>
      </group>
    );
  }
  if (enemyId === "irradiated-mutant") {
    return (
      <group>
        <mesh position={[-0.16, 0.35, 0]}>
          <boxGeometry args={[0.24, 0.7, 0.24]} /><meshLambertMaterial color="#4a5a3a" />
        </mesh>
        <mesh position={[0.14, 0.3, 0]}>
          <boxGeometry args={[0.22, 0.6, 0.22]} /><meshLambertMaterial color="#4a5a3a" />
        </mesh>
        <mesh position={[0.05, 1.0, 0]} rotation-z={0.18}>
          <boxGeometry args={[0.7, 0.85, 0.45]} /><meshLambertMaterial color="#5a6a44" />
        </mesh>
        <mesh position={[0.2, 1.2, 0.18]}>
          <dodecahedronGeometry args={[0.28]} /><meshLambertMaterial color="#6a7a4a" flatShading />
        </mesh>
        <mesh position={[-0.5, 0.95, 0]} rotation-z={0.3}>
          <boxGeometry args={[0.18, 0.9, 0.18]} /><meshLambertMaterial color="#4f5a38" />
        </mesh>
        <mesh position={[0.55, 0.9, 0]} rotation-z={-0.25}>
          <boxGeometry args={[0.18, 0.95, 0.18]} /><meshLambertMaterial color="#4f5a38" />
        </mesh>
        <mesh position={[0.1, 1.6, 0]}>
          <boxGeometry args={[0.36, 0.3, 0.34]} /><meshLambertMaterial color="#6a7a4a" />
        </mesh>
        <mesh position={[0.18, 1.62, 0.18]}>
          <sphereGeometry args={[0.06, 6, 6]} /><meshBasicMaterial color="#a3e635" />
        </mesh>
        <mesh position={[0, 2.3, 0]}>
          <octahedronGeometry args={[0.2]} /><meshBasicMaterial color="#9a3a3a" />
        </mesh>
      </group>
    );
  }
  // The Warden — the boss GLB asset, slightly larger than average, with the
  // shared red hostility marker overhead. Presentation only.
  if (enemyId === "warden") {
    return (
      <group>
        <WardenModel />
        {/* hostility marker */}
        <mesh position={[0, 3.1, 0]}>
          <octahedronGeometry args={[0.24]} /><meshBasicMaterial color="#e04a3a" />
        </mesh>
      </group>
    );
  }
  // highway-raider (default)
  return (
    <group>
      <mesh position={[-0.13, 0.4, 0]}>
        <boxGeometry args={[0.22, 0.8, 0.22]} /><meshLambertMaterial color="#4a3a2e" />
      </mesh>
      <mesh position={[0.13, 0.4, 0]}>
        <boxGeometry args={[0.22, 0.8, 0.22]} /><meshLambertMaterial color="#4a3a2e" />
      </mesh>
      <mesh position={[0, 1.2, 0]}>
        <boxGeometry args={[0.7, 0.8, 0.4]} /><meshLambertMaterial color="#6a5a48" />
      </mesh>
      <mesh position={[0, 1.3, 0.22]}>
        <boxGeometry args={[0.5, 0.5, 0.06]} /><meshLambertMaterial color="#8a857e" />
      </mesh>
      <mesh position={[-0.46, 1.15, 0]}>
        <boxGeometry args={[0.18, 0.7, 0.18]} /><meshLambertMaterial color="#5a4a3a" />
      </mesh>
      <mesh position={[0.46, 1.15, 0]}>
        <boxGeometry args={[0.18, 0.7, 0.18]} /><meshLambertMaterial color="#5a4a3a" />
      </mesh>
      <mesh position={[0, 1.82, 0]}>
        <boxGeometry args={[0.34, 0.34, 0.34]} /><meshLambertMaterial color="#a8917a" />
      </mesh>
      <mesh position={[0, 1.94, 0.14]}>
        <boxGeometry args={[0.36, 0.12, 0.12]} /><meshLambertMaterial color="#b03a2e" />
      </mesh>
      <mesh position={[0.5, 0.95, 0.25]} rotation-x={0.3}>
        <boxGeometry args={[0.06, 0.06, 0.9]} /><meshLambertMaterial color="#9aa0a6" />
      </mesh>
      <mesh position={[0, 2.6, 0]}>
        <octahedronGeometry args={[0.2]} /><meshBasicMaterial color="#e04a3a" />
      </mesh>
    </group>
  );
}
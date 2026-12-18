// Day/night cycle: drives sky, fog and light colors through a dusty
// orange-graded palette. Cheap per-frame lerps, mobile friendly.
// Directional light casts shadows that follow the player for grounded
// contact shadows without a full-scene shadow camera.
import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { getState } from "@/game/store";
import { playerPosition } from "@/game/playerRef";

const CYCLE_SECONDS = 240;

// Per-zone atmospheric grade: sky tint, fog falloff, light intensity and
// desaturation. Applied on top of the day-cycle keyframe lerp so each region
// reads with a distinct mood while sharing one lighting architecture.
//   reservoir     — dusty industrial, slightly cool/gray infrastructure contrast
//   dryGulch      — warmer, drier frontier-town
//   overworld     — brighter exposed highway, stronger distant haze
//   quietStretch  — cooler/desaturated, restrained sickly olive-teal influence
const ZONE_ATMOS = {
  reservoir:    { tint: "#9c9c8e", tintAmt: 0.22, fogNearAdd: -2, fogFarMul: 0.92, hemiMul: 0.92, sunMul: 0.95, sat: 0.85 },
  dryGulch:     { tint: "#d0a070", tintAmt: 0.22, fogNearAdd: 0,  fogFarMul: 0.97, hemiMul: 1.05, sunMul: 1.05, sat: 0.95 },
  overworld:    { tint: "#e0b884", tintAmt: 0.18, fogNearAdd: 2,  fogFarMul: 0.9,  hemiMul: 1.1,  sunMul: 1.1,  sat: 0.92 },
  quietStretch: { tint: "#6a7a72", tintAmt: 0.3,  fogNearAdd: -3, fogFarMul: 0.88, hemiMul: 0.85, sunMul: 0.88, sat: 0.78 },
};

const KEYS = [
  { sky: "#b09068", sunColor: "#f5cca0", sunI: 0.9, hemiI: 0.7, fogNear: 24, fogFar: 108, elev: 0.25, azim: -1.2 },
  { sky: "#c0a878", sunColor: "#f5dab0", sunI: 1.25, hemiI: 1.05, fogNear: 30, fogFar: 122, elev: 1, azim: 0.3 },
  { sky: "#906848", sunColor: "#e8a070", sunI: 0.55, hemiI: 0.45, fogNear: 18, fogFar: 92, elev: 0.15, azim: 1.6 },
  { sky: "#1a1830", sunColor: "#8a97c8", sunI: 0.18, hemiI: 0.22, fogNear: 12, fogFar: 70, elev: -0.25, azim: 2.6 },
];

export default function DayNightCycle() {
  const dirRef = useRef();
  const hemiRef = useRef();
  const skyColor = useMemo(() => new THREE.Color("#d98f52"), []);
  const zoneTint = useMemo(() => new THREE.Color("#d98f52"), []);
  const sunColor = useMemo(() => new THREE.Color(), []);
  const a = useMemo(() => new THREE.Color(), []);
  const b = useMemo(() => new THREE.Color(), []);

  useFrame(({ scene, clock }) => {
    const t = (clock.elapsedTime / CYCLE_SECONDS) % 1;
    const seg = t * 4;
    const i = Math.floor(seg) % 4;
    const j = (i + 1) % 4;
    let f = seg - Math.floor(seg);
    f = f * f * (3 - 2 * f);
    const A = KEYS[i];
    const B = KEYS[j];

    const atm = ZONE_ATMOS[getState().zone] || ZONE_ATMOS.reservoir;

    a.set(A.sky);
    b.set(B.sky);
    skyColor.lerpColors(a, b, f);
    zoneTint.set(atm.tint);
    skyColor.lerp(zoneTint, atm.tintAmt);
    // restrained weathered desaturation for a cinematic, non-neon grade
    skyColor.offsetHSL(0, atm.sat - 1, 0);
    if (scene.background) scene.background.copy(skyColor);
    if (scene.fog) {
      scene.fog.color.copy(skyColor);
      scene.fog.near = THREE.MathUtils.lerp(A.fogNear, B.fogNear, f) + atm.fogNearAdd;
      scene.fog.far = THREE.MathUtils.lerp(A.fogFar, B.fogFar, f) * atm.fogFarMul;
    }

    a.set(A.sunColor);
    b.set(B.sunColor);
    sunColor.lerpColors(a, b, f);
    if (dirRef.current) {
      dirRef.current.color.copy(sunColor);
      dirRef.current.intensity = THREE.MathUtils.lerp(A.sunI, B.sunI, f) * atm.sunMul;
      const elev = THREE.MathUtils.lerp(A.elev, B.elev, f);
      const azim = THREE.MathUtils.lerp(A.azim, B.azim, f);
      // Shadow camera follows the player so contact shadows stay crisp
      const p = playerPosition.current;
      dirRef.current.position.set(p.x + Math.sin(azim) * 60, Math.max(elev, 0.05) * 60 + 6, p.z + Math.cos(azim) * 40);
      dirRef.current.target.position.set(p.x, 0, p.z);
      dirRef.current.target.updateMatrixWorld();
    }
    if (hemiRef.current) {
      hemiRef.current.intensity = THREE.MathUtils.lerp(A.hemiI, B.hemiI, f) * atm.hemiMul;
    }
  });

  return (
    <>
      <hemisphereLight ref={hemiRef} args={["#e8d8b8", "#5a5a4a", 0.85]} />
      <directionalLight
        ref={dirRef}
        position={[40, 60, 20]}
        intensity={1.1}
        color="#ffe0b0"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-near={1}
        shadow-camera-far={200}
        shadow-camera-left={-50}
        shadow-camera-right={50}
        shadow-camera-top={50}
        shadow-camera-bottom={-50}
        shadow-bias={-0.0005}
        shadow-normalBias={0.05}
      />
    </>
  );
}
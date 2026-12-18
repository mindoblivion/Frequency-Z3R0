// Reusable GPU-friendly particle system for environmental VFX.
// Uses a single InstancedMesh per emitter — one draw call for all particles.
// Particles are simulated on CPU (position/scale/opacity updates) but rendered
// in one batched draw call, keeping it lightweight for mobile.
//
// Usage: <ParticleEmitter count={20} spawn={fn} update={fn} material={props} />
//   spawn(i)        → { pos:[x,y,z], scale, opacity, life, vel, ... }  called once per particle on birth
//   update(p, dt, t) → mutate p in-place (pos, scale, opacity, life)  called every frame
//   material        → props for meshBasicMaterial (color, blending, opacity, etc.) — overrides defaults
//   geometry        → optional geometry override (default: small 0.04 plane)
//   origin          → world offset added to every particle position
import { useRef, useMemo, useEffect } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

export default function ParticleEmitter({
  count = 20,
  spawn,
  update,
  material,
  geometry,
  origin = [0, 0, 0],
}) {
  const meshRef = useRef();
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const colorObj = useMemo(() => new THREE.Color(), []);
  const geo = useMemo(() => geometry || new THREE.PlaneGeometry(0.04, 0.04), [geometry]);

  // Initialize particles synchronously so first useFrame has data
  const particlesRef = useRef(null);
  if (!particlesRef.current) {
    particlesRef.current = Array.from({ length: count }, (_, i) => {
      const p = spawn(i, count);
      p.life = p.life ?? 1;
      p.maxLife = p.life;
      p.pos = p.pos || [0, 0, 0];
      p.scale = p.scale ?? 1;
      p.opacity = p.opacity ?? 1;
      return p;
    });
  }

  useEffect(() => () => { if (!geometry) geo.dispose(); }, [geo, geometry]);

  useFrame((state, delta) => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const t = state.clock.elapsedTime;
    const dt = Math.min(delta, 0.05); // clamp for tab-switch spikes
    const parts = particlesRef.current;

    for (let i = 0; i < parts.length; i++) {
      const p = parts[i];
      update(p, dt, t);

      if (p.life <= 0) {
        const np = spawn(i, count);
        p.pos = np.pos || [0, 0, 0];
        p.scale = np.scale ?? 1;
        p.opacity = np.opacity ?? 1;
        p.life = np.life ?? 1;
        p.maxLife = p.life;
        p.vel = np.vel;
      }

      const lifeRatio = p.life / p.maxLife;
      dummy.position.set(p.pos[0] + origin[0], p.pos[1] + origin[1], p.pos[2] + origin[2]);
      dummy.scale.setScalar(Math.max(0.001, p.scale));
      dummy.rotation.z = p.rot || 0;
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      // Per-instance brightness via instanceColor — reads as opacity with additive blending
      const op = (p.opacity ?? 1) * Math.min(1, lifeRatio * 2.5);
      colorObj.setRGB(op, op, op);
      mesh.setColorAt(i, colorObj);
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  });

  return (
    <instancedMesh ref={meshRef} args={[geo, undefined, count]} frustumCulled={false}>
      <meshBasicMaterial
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        side={THREE.DoubleSide}
        toneMapped={false}
        {...material}
      />
    </instancedMesh>
  );
}
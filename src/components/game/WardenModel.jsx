// The Warden's character model, loaded from the boss GLB asset (raz.glb).
// Shared by the overworld Warden figure and the combat figure stage so the
// arena reads as the same machine. Skeleton-safe clones the scene, normalizes
// to a boss height slightly larger than average, and loops an idle clip when
// the asset provides one. Presentation only.
import { useRef, useMemo, useEffect } from "react";
import { useGLTF, useAnimations } from "@react-three/drei";
import * as THREE from "three";
import { clone as cloneSkeleton } from "three/examples/jsm/utils/SkeletonUtils.js";

export const WARDEN_MODEL_URL =
  "https://media.base44.com/files/public/6aa896808963e897bf513ee0/46b998408_raz.glb";

const TARGET_HEIGHT = 2.4; // player is 1.8 — the boss stands a little larger
const MODEL_FACING = 0; // radians; rotate asset so it faces +Z

useGLTF.preload(WARDEN_MODEL_URL);

export default function WardenModel() {
  const root = useRef();
  const { scene, animations } = useGLTF(WARDEN_MODEL_URL);
  const animApi = useAnimations(animations, root);

  const model = useMemo(() => {
    const clone = cloneSkeleton(scene);
    clone.traverse((o) => {
      if (o.isMesh) {
        o.castShadow = true;
        o.receiveShadow = false;
      }
    });
    const box = new THREE.Box3().setFromObject(clone);
    const size = new THREE.Vector3();
    box.getSize(size);
    const s = size.y > 0 ? TARGET_HEIGHT / size.y : 1;
    clone.scale.setScalar(s);
    clone.updateMatrixWorld(true);
    const box2 = new THREE.Box3().setFromObject(clone);
    const c2 = new THREE.Vector3();
    box2.getCenter(c2);
    clone.position.x -= c2.x;
    clone.position.z -= c2.z;
    clone.position.y -= box2.min.y;
    return clone;
  }, [scene]);

  // Loop an idle clip if the asset has one; otherwise pose as-authored.
  useEffect(() => {
    const actions = Object.values(animApi.actions);
    const idle =
      actions.find((a) => /idle/i.test(a.getClip().name)) || actions[0];
    if (idle) idle.reset().setLoop(THREE.LoopRepeat, Infinity).play();
  }, [animApi]);

  return (
    <group ref={root} rotation-y={MODEL_FACING}>
      <primitive object={model} />
    </group>
  );
}
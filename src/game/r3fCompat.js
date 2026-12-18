// Dev-preview compatibility shim for React Three Fiber.
//
// In the Base44 sandbox preview, the visual-edit tooling annotates JSX
// elements with data-* attributes (data-source-location, data-dynamic-
// content, data-item-*, ...) to map preview clicks back to source files.
// R3F passes unknown attributes on lowercase elements (mesh, group,
// geometry, ...) through to applyProps, which resolves dashed keys
// against the three.js instance:  instance.data.item...
// Unpatched, the first annotated 3D element mounting throws
// "Cannot read properties of undefined (reading 'source' | 'item' | ...)"
// and unmounts the whole scene. Published builds never run the annotation
// transform, so the crash only shows up in preview.
//
// Earlier this shim enumerated specific types and annotation keys — but
// both drift, which re-broke the scene. Now the sink is a self-resolving
// proxy chain installed on every THREE class prototype: ANY data-* prop on
// ANY three.js instance resolves into the chain instead of crashing, no
// matter which type carries it or what the annotation key is. Legit
// three.js code that assigns its own `.data` (e.g. InterleavedBuffer)
// shadows the prototype value with its own property, so nothing real is
// affected.
import * as THREE from "three";

// Chainable no-op sink. It must survive everything applyProps can throw at
// it after resolving a data-* chain: property reads (never undefined, so
// no "reading X" crash), property writes (swallowed), and arbitrary method
// probes — R3F calls targetProp.setScalar(...) / target.set(...) / etc. on
// whatever it resolved, so the sink itself is a callable proxy: calling any
// "method" on it is a harmless no-op. `then` is masked so nothing ever
// mistakes the sink for a promise, and Symbol.toPrimitive keeps accidental
// string coercion sane.
const chain = new Proxy(
  function sink() {},
  {
    get: (_, key) => {
      if (key === Symbol.toPrimitive) return () => "";
      if (key === "then") return undefined;
      return chain;
    },
    set: () => true,
    apply: () => undefined,
  }
);

for (const name of Object.keys(THREE)) {
  const T = THREE[name];
  if (typeof T !== "function" || !T.prototype || "data" in T.prototype) continue;
  Object.defineProperty(T.prototype, "data", {
    value: chain,
    writable: true, // legit own assignments shadow the sink
    configurable: true,
    enumerable: false,
  });
}
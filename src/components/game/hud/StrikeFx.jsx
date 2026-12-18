// Brief HUD slash flash when the exploration Strike connects with an enemy.
// Listens for the "strike-hit" DOM event dispatched by triggerStrikeFx. The
// flash is a diagonal cyan/white slash band that fades in ~250ms — subtle,
// on-brand, and suppressed entirely when reduceFlashing is on. No game logic.
import { useState, useEffect } from "react";
import { motion } from "framer-motion";

export default function StrikeFx() {
  const [count, setCount] = useState(0);

  useEffect(() => {
    const onHit = () => setCount((c) => c + 1);
    window.addEventListener("strike-hit", onHit);
    return () => window.removeEventListener("strike-hit", onHit);
  }, []);

  if (count === 0) return null;

  return (
    <div className="absolute inset-0 pointer-events-none z-50 overflow-hidden">
      <motion.div
        key={count}
        className="absolute inset-0"
        initial={{ opacity: 0.85 }}
        animate={{ opacity: 0 }}
        transition={{ duration: 0.25, ease: "easeOut" }}
        style={{
          background:
            "linear-gradient(120deg, transparent 40%, rgba(103,232,249,0.35) 48%, rgba(255,255,255,0.55) 50%, rgba(103,232,249,0.35) 52%, transparent 60%)",
        }}
      />
    </div>
  );
}
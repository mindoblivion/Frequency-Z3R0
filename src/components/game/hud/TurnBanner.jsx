// Brief, restrained announce of combat phase transitions (your move / enemy
// turn) so the turn rhythm reads as announce → anticipate → act → impact →
// recover → next. Reads existing combat state only — no new turn timer or
// state. Fades in/out and auto-hides; never blocks input and never covers the
// battlefield (a thin line near the top, above the enemy panel).
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useGame, getState } from "@/game/store";

const label = (m) => (m?.id === "player" ? "DRIFTER" : (m?.name || "").toUpperCase());

export default function TurnBanner() {
  const { combat } = useGame();
  const [banner, setBanner] = useState(null);
  const prevPhase = useRef(null);
  const timer = useRef(null);

  useEffect(() => {
    const c = getState().combat;
    if (!c) {
      prevPhase.current = null;
      setBanner(null);
      clearTimeout(timer.current);
      return;
    }
    const phase = c.phase;
    if (phase !== prevPhase.current) {
      prevPhase.current = phase;
      let text, sub, tone;
      if (phase === "party") {
        const acting = c.members.find((m) => m.id === c.actingId);
        text = "YOUR MOVE";
        sub = acting ? label(acting) : "";
        tone = "teal";
      } else {
        text = "ENEMY TURN";
        sub = c.enemy?.name?.toUpperCase() || "";
        tone = "red";
      }
      setBanner({ text, sub, tone, key: Date.now() });
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setBanner(null), 1100);
    }
    // fire only on phase transitions — never on every combat state change
     
  }, [combat?.phase]);

  return (
    <AnimatePresence>
      {banner && (
        <motion.div
          key={banner.key}
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.26, ease: "easeOut" }}
          className="absolute top-[4rem] sm:top-[4.5rem] left-1/2 -translate-x-1/2 text-center pointer-events-none"
        >
          <div
            className={`font-mono text-base font-extrabold tracking-[0.4em] drop-shadow-[0_2px_4px_rgba(0,0,0,0.85)] ${
              banner.tone === "red" ? "text-red-300" : "text-teal-200"
            }`}
          >
            {banner.text}
          </div>
          {banner.sub && (
            <div className="mt-0.5 font-mono text-[10px] uppercase tracking-[0.3em] text-neutral-200/80 drop-shadow-[0_1px_3px_rgba(0,0,0,0.85)]">
              {banner.sub}
            </div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
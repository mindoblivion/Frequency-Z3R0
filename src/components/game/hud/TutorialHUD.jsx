// Onboarding tutorial prompts — compact wrist-unit notification near the
// bottom-center, above the joystick/action area. One at a time: a small
// "WRIST UNIT" header, a bold action name, and 1-2 lines of concise text.
// A small Skip link sits in the notification header (hidden in combat — the
// pause menu has its own Skip Onboarding button). All step state, combat
// hint triggers, skip logic, and the tutorialCompleted flag are unchanged.
import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useGame, actions } from "@/game/store";
import { timing } from "@/game/partyCombat";
import { useSettings } from "@/game/settings";
import { IS_TOUCH } from "@/game/input";


const STEP = {
  move: {
    head: "MOVEMENT",
    body: IS_TOUCH ? ["Left stick to move. Hold to run."] : ["WASD to move. Hold Shift to run."],
  },
  look: {
    head: "LOOK",
    body: IS_TOUCH ? ["Drag the right side of the screen to look."] : ["Click the scene, then move", "the mouse to look around."],
  },
  interact: {
    head: "INTERACT",
    body: IS_TOUCH
      ? ["Approach the glowing beacon,", "then tap the Interact marker."]
      : ["Approach the glowing beacon,", "then press E to interact."],
  },
  party: {
    head: "PARTY",
    body: ["Open Menu — top-right.", "Swap field units there. No action needed."],
  },
};

const COMBAT = {
  attack: {
    head: "STRIKE",
    body: IS_TOUCH
      ? ["Tap the action button as the marker hits the lit band — timed strikes deal bonus damage."]
      : ["Press F as the marker hits the lit band — timed strikes deal bonus damage."],
  },
  defense: {
    head: "DODGE",
    body: IS_TOUCH
      ? ["Tap Dodge or Parry inside the window to avoid the incoming hit."]
      : ["Press Space (dodge) or E (parry) inside the window to avoid the incoming hit."],
  },
};

function Notification({ head, body, showSkip }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 8 }}
      transition={{ duration: 0.2, ease: "easeOut" }}
      className="hud-bracket absolute w-[calc(50vw-1rem)] max-w-[18rem] overflow-hidden pointer-events-none"
      style={{ bottom: "calc(10rem + env(safe-area-inset-bottom))", left: "calc(1rem + env(safe-area-inset-left))" }}
    >
      <div className="flex items-center justify-between gap-2 overflow-hidden border-b hud-divider px-2.5 py-1">
        <span className="shrink-0 whitespace-nowrap font-mono text-[8px] uppercase tracking-[0.25em] hud-text-accent">WRIST UNIT //</span>
        {showSkip && (
          <button
            type="button"
            onClick={() => actions.endTutorial()}
            className="hud-link pointer-events-auto shrink-0 whitespace-nowrap font-mono text-[8px] uppercase tracking-wider transition-opacity opacity-60 hover:opacity-100"
            style={{ color: "var(--hud-text-warning)" }}
          >
            Skip [T]
          </button>
        )}
      </div>
      <div className="px-2.5 py-1.5">
        <div className="font-mono text-[10px] font-bold uppercase tracking-[0.15em] hud-text">{head}</div>
        <div className="mt-0.5 space-y-0.5">
          {body.map((line, i) => (
            <div key={i} className="break-words font-mono text-[10px] leading-snug hud-text-secondary">{line}</div>
          ))}
        </div>
      </div>
    </motion.div>
  );
}

export default function TutorialHUD() {
  const { tutorial, combat } = useGame();
  const settings = useSettings();
  const [now, setNow] = useState(Date.now());
  const [hints, setHints] = useState({});
  const shown = useRef({ attack: false, defense: false });

  // keyboard skip (T) — keeps skipping reachable while the desktop pointer lock
  // is engaged (the on-screen Skip link can't be clicked then)
  useEffect(() => {
    if (!tutorial?.active) return undefined;
    const onKey = (e) => {
      if ((e.key || "").toLowerCase() === "t" || e.code === "KeyT") actions.endTutorial();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [tutorial?.active]);

  useEffect(() => {
    if (!tutorial?.active) {
      shown.current = { attack: false, defense: false };
      setHints({});
      return;
    }
    const id = setInterval(() => {
      setNow(Date.now());
      if (!shown.current.attack && timing.attack) {
        shown.current.attack = true;
        setHints((h) => ({ ...h, attack: Date.now() }));
      }
      if (!shown.current.defense && timing.defense) {
        shown.current.defense = true;
        setHints((h) => ({ ...h, defense: Date.now() }));
      }
    }, 150);
    return () => clearInterval(id);
  }, [tutorial?.active]);

  if (!settings.gameplay.tutorialPrompts) return null;
  if (!tutorial?.active) return null;

  const step = tutorial.step;
  const s = STEP[step];
  const attackOn = hints.attack && now - hints.attack < 4500;
  const defenseOn = hints.defense && now - hints.defense < 4500;
  const combatHintOn = attackOn || defenseOn;

  return (
    <AnimatePresence>
      {attackOn && <Notification key="attack" {...COMBAT.attack} showSkip={!combat} />}
      {defenseOn && <Notification key="defense" {...COMBAT.defense} showSkip={!combat} />}
      {s && !combatHintOn && !combat && <Notification key="step" {...s} showSkip={!combat} />}
    </AnimatePresence>
  );
}
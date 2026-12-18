// Start overlay: pointer-lock prompt on desktop, tap-to-start on touch.
// If a saved game exists in Base44 storage, offers Continue vs New Game
// before the start prompt. Presentation lives in TitleScreen; this file
// owns the behavior (lock detection, save loading, continue/new choice).
import { useEffect, useState } from "react";
import { useGame, actions } from "@/game/store";
import { IS_TOUCH } from "@/game/input";
import { loadSave } from "@/game/persistence";
import { openSettings } from "@/game/settings";
import { isDevQA } from "@/game/dev";
import TitleScreen from "./TitleScreen";
import DifficultySelect from "./DifficultySelect";

const BTN_PRIMARY =
  "rounded-sm border border-lime-400/60 bg-black/50 px-6 py-3 font-mono text-xs uppercase tracking-[0.35em] text-lime-200 transition-colors hover:border-lime-300 hover:bg-lime-400/10";
const BTN_GHOST =
  "rounded-sm border border-cyan-400/40 bg-black/30 px-6 py-3 font-mono text-xs uppercase tracking-[0.35em] text-cyan-200/85 transition-colors hover:border-cyan-300/70 hover:bg-black/60";

export default function LockOverlay() {
  const { dialogue, paused, combat, encounter, started } = useGame();
  const [save, setSave] = useState(undefined); // undefined = checking, null = none
  const [chosen, setChosen] = useState(false);
  const [difficultyOpen, setDifficultyOpen] = useState(false); // New Game (save exists)
  const [difficultyDone, setDifficultyDone] = useState(false); // no-save fresh start

  useEffect(() => {
    loadSave()
      .then(setSave)
      .catch(() => setSave(null));
  }, []);

  // Keyboard start: Enter/Space/Esc lets keyboard-only agents (and players who
  // never click) dismiss the title screen. Only active before the player has
  // entered the game and never during difficulty/save selection, so it can't
  // close exploration or combat flows. Uses only top-of-component state
  // (defined above this effect) to avoid temporal-dead-zone references.
  useEffect(() => {
    if (started || save === undefined) return;
    const showDiff = difficultyOpen || (save === null && !difficultyDone);
    if (showDiff) return;
    const onKey = (e) => {
      const k = (e.key || "").toLowerCase();
      if (k === "enter" || k === " " || k === "escape" || k === "spacebar") {
        e.preventDefault();
        if (save) { actions.applySave(save); setChosen(true); }
        actions.setStarted();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [started, save, difficultyOpen, difficultyDone]);

  // Start the onboarding tutorial the moment the player enters the game, but
  // only on a fresh game — Continue applies a save whose `tutorialCompleted`
  // flag makes startTutorial a no-op. Also kick off the main quest chain:
  // `mainStaticStarted` gates the Three Doors tone-trace interactions, and
  // `main-static` is the opening quest that chains into them. Both setFlag
  // and acceptQuest are idempotent, so a save that already progressed past
  // this point is untouched.
  useEffect(() => {
    if (!started) return;
    if (!isDevQA()) actions.startTutorial();
    actions.setFlag("mainStaticStarted");
    actions.acceptQuest("main-static");
  }, [started]);

  // Dismiss the title once the player has entered the game, or once the game
  // is already active — never layer the title over exploration or combat.
  if (started || combat || encounter || dialogue || paused) return null;
  if (save === undefined) return null; // still checking for a save — no flash

  const choose = (load) => {
    if (load && save) actions.applySave(save);
    setChosen(true);
    actions.setStarted();
  };

  // Fresh start (no save): after the difficulty pick, the player taps/clicks
  // to enter. A desktop click also requests pointer lock (best-effort — in
  // environments without pointer lock the title still dismisses so the game is
  // reachable for testing).
  const enterGame = () => {
    actions.setStarted();
    // Don't auto-engage pointer lock on entry. A fresh start runs the
    // onboarding tutorial, whose Skip button and movement step must stay
    // mouse/keyboard reachable — under pointer lock the browser routes all
    // clicks to the canvas, trapping the player in the tutorial. The player
    // clicks the canvas to lock for mouse-look when ready (Player.jsx binds
    // canvas-click -> requestPointerLock), same as the Continue path.
  };

  // New Game: pick a difficulty tier, then begin. No-save fresh starts show
  // this once before the start prompt; Continue never shows it.
  const handleDifficulty = (tier) => {
    actions.setDifficulty(tier);
    if (save) {
      setDifficultyOpen(false);
      choose(false);
    } else {
      setDifficultyDone(true);
    }
  };

  const showDifficulty = difficultyOpen || (save === null && !difficultyDone);

  let base;
  if (save && !chosen) {
    base = (
      <TitleScreen interactive>
        <p className="max-w-sm text-sm leading-relaxed text-neutral-200/85">
          A previous survivor's trail was found in the valley record. Pick up where they fell — or start clean.
        </p>
        <div className="flex w-64 flex-col gap-3">
          <button type="button" onClick={() => choose(true)} className={BTN_PRIMARY}>
            Continue
          </button>
          <button type="button" onClick={() => setDifficultyOpen(true)} className={BTN_GHOST}>
            New Game
          </button>
          <button type="button" onClick={() => openSettings()} className={BTN_GHOST}>
            Settings
          </button>
        </div>
      </TitleScreen>
    );
  } else {
    base = (
      <TitleScreen interactive onClick={enterGame}>
        <div className="grid grid-cols-2 gap-x-8 gap-y-1 font-mono text-[10px] uppercase tracking-[0.2em] text-neutral-200/75">
          {IS_TOUCH ? (
            <>
              <span>Left stick — move</span>
              <span>Right side — look</span>
              <span>Interact button — use</span>
              <span>F / Q — fight</span>
            </>
          ) : (
            <>
              <span>WASD — move</span>
              <span>←/→ — turn</span>
              <span>Shift — run</span>
              <span>E — interact</span>
              <span>F — strike</span>
            </>
          )}
        </div>
        <button type="button" onClick={(e) => { e.stopPropagation(); openSettings(); }} className={BTN_GHOST}>
          Settings
        </button>
        <p className="font-mono text-xs uppercase tracking-[0.3em] text-cyan-300 animate-pulse">
          {IS_TOUCH ? "Tap anywhere to explore" : "Click anywhere to explore"}
        </p>
      </TitleScreen>
    );
  }

  return (
    <>
      {base}
      {showDifficulty && (
        <DifficultySelect
          onSelect={handleDifficulty}
          onBack={save ? () => setDifficultyOpen(false) : null}
        />
      )}
    </>
  );
}
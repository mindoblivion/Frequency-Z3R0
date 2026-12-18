// Cosmetic signal-glitch overlay + the "Static Grows Louder" beat. After the
// Subject Manifest is read, the wrist unit's count surges and the player gets
// brief visual glitches (no gameplay penalty). The first surge completes the
// quest; recurrences continue as atmosphere until the Deep Archive is opened.
import { useEffect, useState } from "react";
import { useGame, getState, actions } from "@/game/store";
import { useSettings } from "@/game/settings";

export default function SignalGlitchSystem() {
  const { flags } = useGame();
  const settings = useSettings();
  const reduce = settings.accessibility.reduceFlashing;
  const [glitch, setGlitch] = useState(false);
  const [intense, setIntense] = useState(false);

  // First surge → flag + complete "Static Grows Louder" (accept it first if
  // an older save set manifestRead before this quest existed).
  useEffect(() => {
    if (!flags.manifestRead || flags.louderWitnessed) return;
    const t = setTimeout(() => {
      setIntense(true);
      setGlitch(true);
      actions.showMessage("The wrist unit's count surges — your vision stutters, your teeth hum. It passes. It will pass again.");
      actions.setFlag("louderWitnessed");
      const q = getState().quests;
      if (!q.completed.includes("main-louder")) {
        if (!q.active.includes("main-louder")) actions.acceptQuest("main-louder");
        actions.completeQuest("main-louder");
      }
      setTimeout(() => {
        setGlitch(false);
        setIntense(false);
      }, 1500);
    }, 2500);
    return () => clearTimeout(t);
  }, [flags.manifestRead, flags.louderWitnessed]);

  // Recurring cosmetic glitches until the Archive is opened (skip during
  // combat/dialogue/pause so they never obscure a fight or a conversation).
  useEffect(() => {
    if (!flags.manifestRead || flags.archiveOpened || reduce) return;
    let stopped = false;
    let t;
    const loop = () => {
      t = setTimeout(() => {
        if (stopped) return;
        const s = getState();
        if (s.flags.archiveOpened || s.combat || s.dialogue || s.paused) {
          loop();
          return;
        }
        setGlitch(true);
        setTimeout(() => setGlitch(false), 650);
        loop();
      }, 16000 + Math.random() * 14000);
    };
    loop();
    return () => {
      stopped = true;
      clearTimeout(t);
    };
  }, [flags.manifestRead, flags.archiveOpened]);

  if (!glitch) return null;
  const dim = reduce ? 0.4 : 1;
  return (
    <div className="absolute inset-0 pointer-events-none z-20" aria-hidden>
      <div className={`absolute inset-0 animate-pulse ${intense ? "bg-cyan-400/10" : "bg-cyan-400/5"}`} style={{ opacity: dim }} />
      <div className="absolute inset-0" style={{ boxShadow: "inset 0 0 90px rgba(34,211,238,0.45)", opacity: dim }} />
      <div className="absolute inset-x-0 top-1/3 h-px bg-cyan-200/40" style={{ opacity: dim }} />
      <div className="absolute inset-x-0 top-2/3 h-px bg-fuchsia-300/30" style={{ opacity: dim }} />
    </div>
  );
}
// React bridge for the original title and gameplay chiptune soundtrack.
import { useEffect, useState } from "react";
import { useGameSelector } from "@/game/store";
import { useSettings, getSettings } from "@/game/settings";
import { music } from "@/game/music";

export default function MusicLayer() {
  const started = useGameSelector((s) => s.started);
  const combat = useGameSelector((s) => !!s.combat);
  const settings = useSettings();
  const [introActive, setIntroActive] = useState(() => {
    try { return sessionStorage.getItem("fz_introSeen") !== "1"; } catch { return false; }
  });

  useEffect(() => {
    music.init();
    const resume = () => music.resume();
    window.addEventListener("pointerdown", resume);
    window.addEventListener("keydown", resume);
    window.addEventListener("touchstart", resume);
    return () => {
      window.removeEventListener("pointerdown", resume);
      window.removeEventListener("keydown", resume);
      window.removeEventListener("touchstart", resume);
      music.destroy();
    };
  }, []);

  useEffect(() => {
    music.setMode(started ? "game" : "title");
  }, [started]);

  useEffect(() => {
    const onIntroStarted = () => setIntroActive(true);
    const onIntroFinished = () => setIntroActive(false);
    window.addEventListener("frequency:intro-started", onIntroStarted);
    window.addEventListener("frequency:intro-finished", onIntroFinished);
    return () => {
      window.removeEventListener("frequency:intro-started", onIntroStarted);
      window.removeEventListener("frequency:intro-finished", onIntroFinished);
    };
  }, []);

  useEffect(() => {
    const apply = (windowBlurred = false) => {
      const audio = getSettings().audio;
      music.setMix({
        master: audio.master / 100,
        music: audio.music / 100,
        combat,
        muted: introActive || (audio.muteOnBackground && (document.hidden || windowBlurred)),
      });
    };
    const onBlur = () => apply(true);
    const onFocus = () => apply(false);
    const onVisibility = () => apply(false);
    apply();
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("blur", onBlur);
    window.addEventListener("focus", onFocus);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("blur", onBlur);
      window.removeEventListener("focus", onFocus);
    };
  }, [combat, introActive, settings.audio.master, settings.audio.music, settings.audio.muteOnBackground]);

  return null;
}
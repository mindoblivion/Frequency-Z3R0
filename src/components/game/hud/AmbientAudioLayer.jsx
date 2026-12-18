// Thin React wrapper that drives the procedural ambient audio engine
// (ambientAudio.js) from the game store + device settings. No UI, no gameplay.
// Ducks ambience to silence during combat, dialogue, menus, and other overlays
// so existing audio always takes priority. Respects master/sfx volume and
// muteOnBackground. Resumes the AudioContext on the first user gesture (the
// browser autoplay policy requires it). For the Quiet Stretch, raises the
// radiation drone toward the ravine center via the player's world x.
import { useEffect } from "react";
import { useGameSelector } from "@/game/store";
import { useSettings, getSettings, useSettingsOpen } from "@/game/settings";
import { ambientAudio } from "@/game/ambientAudio";
import { playerPosition } from "@/game/playerRef";

export default function AmbientAudioLayer() {
  const zone = useGameSelector((s) => s.zone);
  const blocked = useGameSelector(
    (s) => !!(s.combat || s.dialogue || s.paused || s.flagMenu || s.camp || s.progressionOpen || s.wristUnitOpen || s.mapOpen)
  );
  const settingsOpen = useSettingsOpen();
  const settings = useSettings();

  // init engine once; resume on first gesture; tear down on unmount
  useEffect(() => {
    ambientAudio.init();
    const resume = () => ambientAudio.resume();
    window.addEventListener("pointerdown", resume, { once: true });
    window.addEventListener("keydown", resume, { once: true });
    window.addEventListener("touchstart", resume, { once: true });
    return () => {
      window.removeEventListener("pointerdown", resume);
      window.removeEventListener("keydown", resume);
      window.removeEventListener("touchstart", resume);
      ambientAudio.destroy();
    };
  }, []);

  // switch ambient layers when the zone changes
  useEffect(() => { ambientAudio.setZone(zone); }, [zone]);

  // duck during combat / dialogue / menus / overlays
  useEffect(() => { ambientAudio.setActive(!blocked && !settingsOpen); }, [blocked, settingsOpen]);

  // live volume from device settings (master * sfx)
  useEffect(() => {
    ambientAudio.setVolumes(settings.audio.master / 100, settings.audio.sfx / 100);
  }, [settings.audio.master, settings.audio.sfx]);

  // mute when backgrounded (if the player opted in)
  useEffect(() => {
    const apply = () => {
      const on = getSettings().audio.muteOnBackground;
      ambientAudio.setMuted(on ? document.hidden : false);
    };
    const onBlur = () => { if (getSettings().audio.muteOnBackground) ambientAudio.setMuted(true); };
    const onFocus = () => { if (getSettings().audio.muteOnBackground) ambientAudio.setMuted(false); };
    document.addEventListener("visibilitychange", apply);
    window.addEventListener("blur", onBlur);
    window.addEventListener("focus", onFocus);
    apply();
    return () => {
      document.removeEventListener("visibilitychange", apply);
      window.removeEventListener("blur", onBlur);
      window.removeEventListener("focus", onFocus);
    };
  }, [settings.audio.muteOnBackground]);

  // radiation drone intensity follows proximity to the ravine center (x≈0)
  useEffect(() => {
    if (zone !== "quietStretch") { ambientAudio.setRavineFactor(0); return; }
    let raf = 0;
    let last = 0;
    const tick = () => {
      const now = performance.now();
      if (now - last > 250) {
        last = now;
        const x = playerPosition.current.x;
        ambientAudio.setRavineFactor(Math.max(0, 1 - Math.abs(x) / 24));
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [zone]);

  return null;
}
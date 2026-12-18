// Applies non-interactive settings effects at runtime: brightness overlay,
// global text-size (root font-size for rem-based text), and audio master
// volume + mute-on-background. Rendered OUTSIDE the zoomed HUD root so the
// brightness overlay covers the full viewport regardless of UI scale.
import { useEffect } from "react";
import { useSettings, textScale } from "@/game/settings";

export default function SettingsEffects() {
  const s = useSettings();
  const brightness = s.display.brightness;
  const tScale = textScale();
  const master = s.audio.master / 100;
  const muteBg = s.audio.muteOnBackground;

  // text size — scale rem-based text app-wide (dialogue, HUD labels)
  useEffect(() => {
    document.documentElement.style.fontSize = `${16 * tScale}px`;
    return () => {
      document.documentElement.style.fontSize = "";
    };
  }, [tScale]);

  // audio: apply master volume to media elements; mute when tab hidden
  useEffect(() => {
    const apply = () => {
      document.querySelectorAll("video, audio").forEach((el) => {
        if (muteBg && document.hidden) {
          el.muted = true;
        } else {
          el.volume = master;
          el.muted = master === 0;
        }
      });
    };
    apply();
    const onVis = () => apply();
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, [master, muteBg]);

  // brightness: 50 = neutral; below darkens (black), above lightens (white)
  const dark = brightness < 50 ? ((50 - brightness) / 50) * 0.6 : 0;
  const light = brightness > 50 ? ((brightness - 50) / 50) * 0.18 : 0;

  return (
    <div className="pointer-events-none fixed inset-0 z-[60]" aria-hidden>
      {dark > 0 && <div className="absolute inset-0 bg-black" style={{ opacity: dark }} />}
      {light > 0 && <div className="absolute inset-0 bg-white" style={{ opacity: light }} />}
    </div>
  );
}
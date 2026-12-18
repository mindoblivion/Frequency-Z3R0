import { Card, Slider, Toggle } from "./controls";
import { Volume2, SlidersHorizontal } from "lucide-react";

export default function AudioTab() {
  return (
    <div>
      <Card icon={Volume2} title="Volume" subtitle="Adjust master and per-channel audio levels.">
        <Slider group="audio" settingKey="master" label="Master" min={0} max={100} suffix="%" />
        <Slider group="audio" settingKey="music" label="Music" min={0} max={100} suffix="%" />
        <Slider group="audio" settingKey="sfx" label="SFX" min={0} max={100} suffix="%" />
        <Slider group="audio" settingKey="voice" label="Voice / Dialogue" min={0} max={100} suffix="%" />
      </Card>

      <Card icon={SlidersHorizontal} title="Behavior" subtitle="Control when audio plays and mutes.">
        <Toggle
          group="audio"
          settingKey="muteOnBackground"
          label="Mute when backgrounded"
          hint="Silences audio when the browser tab isn't focused."
        />
      </Card>

      <p className="px-1 text-[10px] leading-snug text-neutral-400/60">
        Voice lines are limited to the intro cinematic for now; the voice slider is ready for future dialogue audio.
      </p>
    </div>
  );
}
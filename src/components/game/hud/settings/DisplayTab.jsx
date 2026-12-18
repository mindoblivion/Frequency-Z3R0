import { Card, Slider, Toggle } from "./controls";
import { Monitor, Sparkles } from "lucide-react";

export default function DisplayTab() {
  return (
    <div>
      <Card icon={Monitor} title="Screen" subtitle="Adjust brightness and interface scaling.">
        <Slider
          group="display"
          settingKey="brightness"
          label="Brightness"
          hint="Adjusts overall scene brightness across the whole view."
          min={0}
          max={100}
        />
        <Slider
          group="display"
          settingKey="uiScale"
          label="UI scale"
          hint="Scales the whole HUD up or down."
          min={80}
          max={120}
          step={5}
          suffix="%"
        />
      </Card>

      <Card icon={Sparkles} title="Effects" subtitle="Adjust camera and visual effects.">
        <Toggle
          group="display"
          settingKey="screenShake"
          label="Screen shake"
          hint="Camera shake on big combat impacts — perfect hits, parries, staggers."
        />
        <Toggle
          group="display"
          settingKey="motionBlur"
          label="Camera smoothing"
          hint="Smooth camera motion during cinematic cuts. Turn off for hard cuts only."
        />
      </Card>
    </div>
  );
}
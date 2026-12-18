import { Card, Segmented, Toggle } from "./controls";
import { Type, Eye, Sparkles } from "lucide-react";

export default function AccessibilityTab() {
  return (
    <div>
      <Card icon={Type} title="Text" subtitle="Adjust text size for readability.">
        <Segmented
          group="accessibility"
          settingKey="textSize"
          label="Text size"
          hint="Scales dialogue and HUD text (small / medium / large)."
          options={[
            { value: "small", label: "S" },
            { value: "medium", label: "M" },
            { value: "large", label: "L" },
          ]}
        />
      </Card>

      <Card icon={Eye} title="Combat readability" subtitle="Make combat timing and indicators easier to read.">
        <Toggle
          group="accessibility"
          settingKey="colorblind"
          label="Colorblind-friendly mode"
          hint="Recolors the timing-window bands (dodge/parry/jump) to blue/orange and adds text labels, so reads don't rely on color alone."
        />
        <Toggle
          group="accessibility"
          settingKey="timingForgiveness"
          label="Wider timing windows"
          hint="Pure accessibility aid — widens every combat timing window. Separate from difficulty."
        />
      </Card>

      <Card icon={Sparkles} title="Visuals" subtitle="Reduce distracting or flashing effects.">
        <Toggle
          group="accessibility"
          settingKey="reduceFlashing"
          label="Reduce flashing / glitch effects"
          hint="Suppresses the recurring wrist-unit signal glitch overlay."
        />
      </Card>
    </div>
  );
}
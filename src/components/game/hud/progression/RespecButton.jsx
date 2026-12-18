// Two-tap respec confirm button. A single tap only arms the button (no
// destructive action); the reset fires only on a deliberate second tap while
// armed, and auto-disarms after a short timeout so an accidental mobile tap
// can never reset on its own.
import { useEffect, useRef, useState } from "react";
import { RotateCcw } from "lucide-react";

const TONES = {
  amber: "border-amber-700/50 bg-amber-500/10 text-amber-100 hover:bg-amber-500/20",
  cyan: "border-cyan-700/50 bg-cyan-500/10 text-cyan-100 hover:bg-cyan-500/20",
};
const ARMED = "border-red-500/70 bg-red-500/25 text-red-100";

export default function RespecButton({ spent, onConfirm, tone = "amber" }) {
  const [armed, setArmed] = useState(false);
  const timer = useRef(null);

  useEffect(() => () => clearTimeout(timer.current), []);

  if (spent <= 0) {
    return (
      <button type="button" disabled className={`flex items-center gap-1 rounded-sm border px-2 py-1 text-[10px] opacity-40 ${TONES[tone]}`}>
        <RotateCcw className="h-3 w-3" /> Reset
      </button>
    );
  }

  const arm = () => {
    setArmed(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setArmed(false), 3500);
  };
  const confirm = () => {
    clearTimeout(timer.current);
    setArmed(false);
    onConfirm();
  };

  return (
    <button
      type="button"
      onClick={armed ? confirm : arm}
      className={`flex items-center gap-1 rounded-sm border px-2 py-1 text-[10px] transition-colors ${armed ? ARMED : TONES[tone]}`}
    >
      <RotateCcw className="h-3 w-3" />
      {armed ? `Confirm? · refund ${spent}` : `Reset · ${spent}`}
    </button>
  );
}
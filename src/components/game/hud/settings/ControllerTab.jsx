// Controller layout — stub for future gamepad support. A generic Xbox-style
// diagram with the proposed button mapping mirrored from the keyboard scheme.
// Gamepad input isn't wired up yet, so this is explicitly a "Coming Soon"
// preview; the mapping list gives a clean foundation to wire real input into.
import { SectionLabel } from "./controls";

const MAP = [
  { btn: "Left Stick", action: "Move" },
  { btn: "Right Stick", action: "Camera look" },
  { btn: "A", action: "Interact" },
  { btn: "B", action: "Dodge" },
  { btn: "X", action: "Attack (basic)" },
  { btn: "Y", action: "Jump" },
  { btn: "LB", action: "Parry" },
  { btn: "RB", action: "Free Aim" },
  { btn: "LT", action: "Flow action" },
  { btn: "RT", action: "Special" },
  { btn: "Start", action: "Pause / Settings" },
  { btn: "Back", action: "Map" },
  { btn: "D-pad", action: "Journal / Party / Pack quick-access" },
];

function Pad({ label, className }) {
  return (
    <div
      className={`flex items-center justify-center rounded-sm border border-teal-600/50 bg-teal-900/50 font-mono text-[8px] text-teal-100 ${className}`}
    >
      {label}
    </div>
  );
}

export default function ControllerTab() {
  return (
    <div>
      <div className="mb-3 rounded-sm border border-amber-500/40 bg-amber-900/20 px-3 py-2 text-center">
        <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-amber-300">Coming Soon</span>
        <p className="mt-0.5 text-[10px] leading-snug text-amber-200/70">
          Gamepad input isn't wired up yet — this is the proposed mapping for reference.
        </p>
      </div>

      <SectionLabel>Proposed layout</SectionLabel>
      <div className="relative mx-auto h-[150px] w-full max-w-[260px]">
        {/* triggers */}
        <Pad label="LT" className="absolute left-[44px] top-0 h-4 w-10 rounded-t-md" />
        <Pad label="RT" className="absolute right-[44px] top-0 h-4 w-10 rounded-t-md" />
        {/* body */}
        <div className="absolute left-1/2 top-6 h-[100px] w-[224px] -translate-x-1/2 rounded-[2.8rem] border-2 border-teal-700/50 bg-black/40" />
        {/* bumpers */}
        <Pad label="LB" className="absolute left-2 top-7 h-3.5 w-12" />
        <Pad label="RB" className="absolute right-2 top-7 h-3.5 w-12" />
        {/* d-pad */}
        <div className="absolute left-[56px] top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center">
          <div className="absolute h-2 w-8 rounded-sm border border-teal-600/50 bg-teal-900/50" />
          <div className="absolute h-8 w-2 rounded-sm border border-teal-600/50 bg-teal-900/50" />
        </div>
        {/* face buttons (Y top, X left, B right, A bottom) */}
        <div className="absolute right-[56px] top-1/2 h-12 w-12 -translate-y-1/2">
          <Pad label="Y" className="absolute left-1/2 top-0 h-5 w-5 -translate-x-1/2 rounded-full" />
          <Pad label="X" className="absolute left-0 top-1/2 h-5 w-5 -translate-y-1/2 rounded-full" />
          <Pad label="B" className="absolute right-0 top-1/2 h-5 w-5 -translate-y-1/2 rounded-full" />
          <Pad label="A" className="absolute bottom-0 left-1/2 h-5 w-5 -translate-x-1/2 rounded-full" />
        </div>
        {/* sticks */}
        <Pad label="L" className="absolute bottom-3 left-[58px] h-7 w-7 rounded-full border-2" />
        <Pad label="R" className="absolute bottom-3 right-[58px] h-7 w-7 rounded-full border-2" />
        {/* start / back */}
        <div className="absolute left-1/2 top-9 flex -translate-x-1/2 gap-4">
          <Pad label="Back" className="h-3 w-8 rounded-full" />
          <Pad label="Start" className="h-3 w-8 rounded-full" />
        </div>
      </div>

      <SectionLabel>Mapping</SectionLabel>
      <div className="space-y-1">
        {MAP.map((m) => (
          <div
            key={m.btn}
            className="flex items-center justify-between rounded-sm border border-teal-800/40 bg-black/30 px-3 py-1.5"
          >
            <span className="font-mono text-[11px] text-cyan-200">{m.btn}</span>
            <span className="text-[11px] text-teal-100">{m.action}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
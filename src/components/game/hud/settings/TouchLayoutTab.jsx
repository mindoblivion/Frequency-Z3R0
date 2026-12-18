// Mobile touch layout — a simplified phone outline with each control zone
// placed at its real HUD position (pulled from VirtualJoystick, TouchControls,
// ActionPanel, TimingPrompt, and the top-right menu cluster), plus a numbered
// legend. The right half is the drag-look zone.
import { SectionLabel } from "./controls";

const ZONES = [
  { n: 1, short: "Vitals", name: "Vitals", desc: "HP, hunger, radiation — top-left", pos: "top-1 left-1" },
  { n: 2, short: "Compass / Journal", name: "Compass · Zone · Journal", desc: "Heading, region, quest-log chip — top-center", pos: "top-1 left-1/2 -translate-x-1/2" },
  { n: 3, short: "Menus", name: "Map · Pause · Pack · Party", desc: "Menu chips, stacked — top-right", pos: "top-1 right-1" },
  { n: 4, short: "Dodge / Parry / Jump", name: "Dodge / Parry / Jump", desc: "Timing reactions — center, combat only", pos: "top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" },
  { n: 5, short: "Abilities", name: "Ability buttons", desc: "Basic, special, Flow, Free Aim, End Turn — bottom-center, combat only", pos: "bottom-8 left-1/2 -translate-x-1/2" },
  { n: 6, short: "Joystick", name: "Virtual joystick", desc: "Move — 128px circle, bottom-left", pos: "bottom-2 left-2" },
  { n: 7, short: "Interact", name: "Interact / Strike", desc: "Context buttons on a nearby target or ambush — bottom-right", pos: "bottom-12 right-2" },
];

export default function TouchLayoutTab() {
  return (
    <div>
      <SectionLabel>Touch layout</SectionLabel>
      <div className="mx-auto max-w-[210px]">
        <div className="relative aspect-[9/16] w-full rounded-[1.5rem] border-2 border-teal-700/50 bg-black/40">
          {/* drag-look zone — right half */}
          <div className="absolute right-0 top-0 flex h-full w-1/2 items-center justify-center bg-cyan-500/5">
            <span className="rotate-90 font-mono text-[8px] uppercase tracking-wider text-cyan-300/40">
              drag to look
            </span>
          </div>
          {ZONES.map((z) => (
            <div
              key={z.n}
              className={`absolute whitespace-nowrap rounded-sm border border-teal-400/60 bg-teal-900/70 px-1 py-0.5 font-mono text-[7px] uppercase tracking-tight text-teal-100 ${z.pos}`}
            >
              <span className="mr-0.5 inline-flex h-2.5 w-2.5 items-center justify-center rounded-full bg-teal-400/80 text-[6px] text-black">
                {z.n}
              </span>
              {z.short}
            </div>
          ))}
        </div>
      </div>

      <div className="mt-3 space-y-1">
        {ZONES.map((z) => (
          <div key={z.n} className="flex gap-2">
            <span className="mt-0.5 inline-flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full bg-teal-400/80 text-[8px] text-black">
              {z.n}
            </span>
            <span className="text-[10px] leading-snug text-neutral-300/80">
              <span className="text-teal-100">{z.name}.</span> {z.desc}
            </span>
          </div>
        ))}
      </div>
      <p className="mt-2 text-[10px] leading-snug text-neutral-400/60">
        Drag the right half to look; the left stick moves. Combat buttons (4 & 5) appear only in encounters.
      </p>
    </div>
  );
}
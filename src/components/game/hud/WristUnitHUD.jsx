// Wrist unit flicker overlay: periodically surfaces garbled signal fragments
// while active; resolves to the looping name once the manifest has been read.
// Repositioned to top-left below the compact vitals so it never overlaps the
// joystick or bottom controls. CRT scanlines add an analog-tech feel.
// Purely presentational.
import { useEffect, useState } from "react";
import { useGame } from "@/game/store";


const GARBLED = [
  "…zzt… -na… ve…",
  "..mar.. —ell.. -ll..",
  "…count… count… zz—",
  "..d—onor… —onor..",
  "…vel… -na… vel…",
];
const RESOLVED = "MARA VELL — MARA VELL — MARA VELL";

export default function WristUnitHUD() {
  const { wristUnit, flags } = useGame();
  const [flicker, setFlicker] = useState(false);
  const [line, setLine] = useState(0);

  useEffect(() => {
    if (!wristUnit.active) return undefined;
    let showT;
    let hideT;
    const cycle = () => {
      setLine(Math.floor(Math.random() * GARBLED.length));
      setFlicker(true);
      hideT = setTimeout(() => setFlicker(false), 4000);
      showT = setTimeout(cycle, 15000 + Math.random() * 9000);
    };
    showT = setTimeout(cycle, 5000);
    return () => {
      clearTimeout(showT);
      clearTimeout(hideT);
    };
  }, [wristUnit.active]);

  if (!wristUnit.active || !flicker) return null;
  const resolved = flags.manifestRead;

  return (
    <div className="hud-scanlines hud-floating absolute w-[200px] max-w-[calc(100vw-1rem)] animate-pulse p-2" style={{ top: "calc(5rem + env(safe-area-inset-top))", left: "calc(0.5rem + env(safe-area-inset-left))" }}>
      <div className="font-mono text-[9px] uppercase tracking-[0.25em] hud-text-accent">Wrist unit</div>
      <div className="mt-0.5 font-mono text-[11px] leading-snug hud-text">
        {resolved ? RESOLVED : GARBLED[line]}
      </div>
    </div>
  );
}
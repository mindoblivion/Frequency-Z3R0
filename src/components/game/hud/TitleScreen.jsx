import { useState } from "react";

// FREQUENCY ZERO title card. The hosted key art is an enhancement, not a
// requirement: when offline or when the media host is unavailable, render a
// local procedural title treatment so the start screen remains usable.
const KEY_ART =
  "https://media.base44.com/images/public/6aa09cc0fce218cfd0eec03e/ad9da2450_edited_image_f6418b22-356f-4ee7-a0b5-3f14388cf04e_01.png";

function ProceduralTitleArt() {
  return (
    <div
      aria-hidden="true"
      className="absolute inset-0 overflow-hidden bg-[#10131b]"
      style={{
        backgroundImage:
          "radial-gradient(ellipse at 50% 42%, rgba(34,211,238,.18), transparent 42%), linear-gradient(135deg, #10131b 0%, #191525 52%, #080b12 100%)",
      }}
    >
      <div className="absolute inset-0 opacity-20" style={{ backgroundImage: "linear-gradient(rgba(148,163,184,.25) 1px, transparent 1px), linear-gradient(90deg, rgba(148,163,184,.25) 1px, transparent 1px)", backgroundSize: "42px 42px", transform: "perspective(500px) rotateX(58deg) scale(1.7)", transformOrigin: "center 65%" }} />
      <div className="absolute left-1/2 top-[37%] h-48 w-48 -translate-x-1/2 -translate-y-1/2 rounded-full border border-cyan-300/30 shadow-[0_0_70px_rgba(34,211,238,.16)] sm:h-64 sm:w-64" />
      <div className="absolute inset-x-0 top-[27%] text-center font-mono">
        <div className="text-[10px] tracking-[.65em] text-cyan-200/70">SIGNAL LOST // CREW ACTIVE</div>
        <div className="mt-4 text-5xl font-black italic tracking-[-.08em] text-white drop-shadow-[0_0_22px_rgba(34,211,238,.5)] sm:text-7xl">FREQUENCY</div>
        <div className="mt-[-.1em] text-4xl font-black tracking-[.32em] text-cyan-300 sm:text-6xl">Z3R0</div>
        <div className="mt-4 text-[9px] tracking-[.4em] text-slate-300/60">THE GRID IS DEAD. THE FREQUENCY ISN'T.</div>
      </div>
    </div>
  );
}

export default function TitleScreen({ interactive = false, onClick, children }) {
  const [artFailed, setArtFailed] = useState(false);

  return (
    <div
      className={`absolute inset-0 overflow-hidden bg-[#121216] ${interactive ? "pointer-events-auto" : "pointer-events-none"}`}
      onClick={onClick}
    >
      {artFailed ? (
        <ProceduralTitleArt />
      ) : (
        <img
          src={KEY_ART}
          alt="Frequency Zero key art"
          draggable={false}
          onError={() => setArtFailed(true)}
          className="absolute inset-0 h-full w-full object-contain object-center select-none"
        />
      )}
      <div className="absolute inset-x-0 bottom-0 h-[55%] bg-gradient-to-t from-black/90 via-black/45 to-transparent" />
      <div className="absolute inset-x-0 top-0 h-1/4 bg-gradient-to-b from-black/45 to-transparent" />
      <div
        className={`absolute inset-0 flex flex-col items-center justify-end gap-5 px-6 pb-10 text-center ${interactive ? "pointer-events-auto" : ""}`}
      >
        {!artFailed && (
          <p className="font-mono text-[10px] uppercase tracking-[0.3em] text-neutral-200/70">
            The grid is dead. The frequency isn't.
          </p>
        )}
        <div className="flex w-full max-w-xs flex-col items-center gap-3">{children}</div>
      </div>
    </div>
  );
}

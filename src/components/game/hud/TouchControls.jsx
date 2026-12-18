// Strike (always available) + contextual Interact buttons — touch only.
// The Strike button is always shown during exploration so the player can
// attack at any time, even with no enemy nearby. Uses corner bracket framing
// with danger/primary bracket color modifiers. All visual properties from
// tier CSS variables.
import { useGameSelector } from "@/game/store";
import { IS_TOUCH } from "@/game/input";

const tap = (code) => window.dispatchEvent(new KeyboardEvent("keydown", { code }));

export default function TouchControls() {
  const state = useGameSelector((s) => ({
    dialogue: s.dialogue,
    combat: s.combat,
    encounter: s.encounter,
    nearby: s.nearby,
    strikeTarget: s.strikeTarget,
  }));

  if (!IS_TOUCH || state.dialogue || state.combat || state.encounter) return null;

  return (
    <div
      className="absolute flex flex-col items-end gap-2 pointer-events-auto"
      style={{ bottom: "calc(5.5rem + env(safe-area-inset-bottom))", right: "calc(1.25rem + env(safe-area-inset-right))" }}
    >
      <button
        type="button"
        onPointerDown={() => tap("KeyF")}
        className="hud-bracket hud-bracket-danger px-4 py-2 text-center transition-transform active:scale-95 touch-manipulation select-none"
      >
        <div className="font-mono text-xs font-bold uppercase tracking-wider hud-text-danger">Strike</div>
        {state.strikeTarget && (
          <div className="max-w-[140px] break-words font-mono text-[10px] leading-tight hud-text-muted">{state.strikeTarget.name}</div>
        )}
      </button>
      {state.nearby && (
        <button
          type="button"
          onPointerDown={() => tap("KeyE")}
          className="hud-bracket hud-bracket-primary px-4 py-2 text-center transition-transform active:scale-95 touch-manipulation select-none"
        >
          <div className="font-mono text-xs font-bold uppercase tracking-wider hud-text">Interact</div>
          <div className="max-w-[140px] break-words font-mono text-[10px] leading-tight hud-text-muted">{state.nearby.label}</div>
        </button>
      )}
    </div>
  );
}
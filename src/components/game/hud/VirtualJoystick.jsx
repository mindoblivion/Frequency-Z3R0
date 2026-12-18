// Bottom-left virtual joystick (touch devices only). Uses tier token CSS
// variables for all colors — border, surface, glow, knob highlight.
import { useRef, useState } from "react";
import { moveInput, IS_TOUCH } from "@/game/input";

const R = 40; // px travel of the knob

export default function VirtualJoystick() {
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const touchId = useRef(null);
  const baseRef = useRef();

  if (!IS_TOUCH) return null;

  const update = (t) => {
    const rect = baseRef.current.getBoundingClientRect();
    let dx = t.clientX - (rect.left + rect.width / 2);
    let dy = t.clientY - (rect.top + rect.height / 2);
    const d = Math.hypot(dx, dy) || 1;
    const cl = Math.min(1, d / R);
    dx = (dx / d) * cl * R;
    dy = (dy / d) * cl * R;
    setKnob({ x: dx, y: dy });
    moveInput.x = dx / R;
    moveInput.z = -dy / R; // screen-up = forward
  };

  const find = (e) => [...e.changedTouches].find((t) => t.identifier === touchId.current);

  const onStart = (e) => {
    const t = e.changedTouches[0];
    if (t) {
      touchId.current = t.identifier;
      update(t);
    }
  };
  const onMove = (e) => {
    const t = find(e);
    if (t) update(t);
  };
  const onEnd = (e) => {
    if (find(e)) {
      touchId.current = null;
      setKnob({ x: 0, y: 0 });
      moveInput.x = 0;
      moveInput.z = 0;
    }
  };

  return (
    <div
      ref={baseRef}
      onTouchStart={onStart}
      onTouchMove={onMove}
      onTouchEnd={onEnd}
      onTouchCancel={onEnd}
      className="hud-texture absolute h-28 w-28 touch-none rounded-full pointer-events-auto"
      style={{
        bottom: "calc(1.25rem + env(safe-area-inset-bottom))",
        left: "calc(1.25rem + env(safe-area-inset-left))",
        border: "1px solid var(--hud-border-color)",
        backgroundColor: "rgba(var(--hud-surface-rgb), 0.4)",
        boxShadow: "0 0 12px var(--hud-glow-color), inset 0 2px 8px rgba(0, 0, 0, 0.5)",
      }}
    >
      <div
        className="absolute h-11 w-11 rounded-full"
        style={{
          left: "50%",
          top: "50%",
          transform: `translate(calc(-50% + ${knob.x}px), calc(-50% + ${knob.y}px))`,
          border: "1px solid var(--hud-accent-highlight)",
          backgroundColor: "rgba(var(--hud-surface-rgb), 0.5)",
          boxShadow: "0 0 8px var(--hud-glow-color), inset 0 1px 0 rgba(255, 255, 255, 0.05)",
        }}
      />
    </div>
  );
}
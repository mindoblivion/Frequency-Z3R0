// Android hardware back-button support for overlays. When an overlay opens on
// a touch device, push a history entry so the back button closes the overlay
// instead of leaving the app. When the overlay closes via its own close
// affordance (button/Escape), pop the entry to keep browser history in sync.
//
// Desktop behavior is untouched — this hook is gated on IS_TOUCH so desktop
// Escape and X-button behavior is identical to before. Multiple overlays
// stacking (e.g. Settings from Pause) each manage their own entry, so back
// closes them in LIFO order. Each entry carries a unique token so that when
// multiple overlays close at once (e.g. FlagMenu closing also clears paused),
// only the overlay that owns the current history entry calls history.back().
import { useEffect, useRef } from "react";
import { IS_TOUCH } from "./input";

let overlayCounter = 0;

export function useBackButton(open, close) {
  const closeRef = useRef(close);
  closeRef.current = close;
  const tokenRef = useRef(null);

  useEffect(() => {
    if (!IS_TOUCH || !open) return;
    const token = ++overlayCounter;
    tokenRef.current = token;
    history.pushState({ _overlay: true, _token: token }, "");
    const onPop = () => closeRef.current();
    window.addEventListener("popstate", onPop);
    return () => {
      window.removeEventListener("popstate", onPop);
      // Only go back if the current history entry is OURS. If another overlay
      // was on top and already popped, the current state belongs to a different
      // overlay (or the initial page) — calling back would pop the wrong entry.
      if (history.state?._token === token) {
        history.back();
      }
      tokenRef.current = null;
    };
  }, [open]);
}
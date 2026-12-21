// Full-screen intro video, played before the title screen appears on every
// load. Skippable from the first frame (bottom-right); it is independent of
// save-game state.
// Audio: tries to autoplay with sound; if the browser's autoplay policy
// blocks it, playback falls back to muted and a "tap to enable sound"
// prompt appears. A loading spinner covers buffering instead of a blank
// screen, and a load error skips straight to the title.
import { useCallback, useEffect, useRef, useState } from "react";

const SRC = "https://media.base44.com/videos/public/6aa09cc0fce218cfd0eec03e/aa2ef5b9f_lv_0_20260909074055.mp4";
const FADE_MS = 600;
const INTRO_LOAD_TIMEOUT_MS = 15000;

export default function IntroVideo() {
  const videoRef = useRef();
  const [done, setDone] = useState(() => {
    try { return sessionStorage.getItem("fz_introSeen") === "1"; } catch { return false; }
  });
  const [fading, setFading] = useState(false);
  const [ready, setReady] = useState(false);
  const [audioBlocked, setAudioBlocked] = useState(false);

  const finish = useCallback(() => {
    if (fading || done) return;
    try { sessionStorage.setItem("fz_introSeen", "1"); } catch { /* sessionStorage unavailable */ }
    window.dispatchEvent(new Event("frequency:intro-finished"));
    setFading(true);
    setTimeout(() => setDone(true), FADE_MS);
  }, [done, fading]);

  // Tell the music layer to stay silent while the cinematic owns the audio mix.
  useEffect(() => {
    if (!done) window.dispatchEvent(new Event("frequency:intro-started"));
  }, [done]);

  // try to autoplay with sound; fall back to muted playback + a sound prompt
  useEffect(() => {
    const v = videoRef.current;
    if (!v || done) return;
    v.play().catch(() => {
      v.muted = true;
      v.play().then(() => setAudioBlocked(true)).catch(() => setAudioBlocked(true));
    });
  }, [done]);

  // A stalled remote video must not trap the player on the loading screen.
  // Give the cinematic a short chance to load, then fall through to the title.
  useEffect(() => {
    if (done || ready) return;
    const timeoutId = window.setTimeout(finish, INTRO_LOAD_TIMEOUT_MS);
    return () => window.clearTimeout(timeoutId);
  }, [done, ready, finish]);

  // Keyboard skip: Enter/Space/Esc lets keyboard-only agents (and players who
  // never click Skip) clear the intro so the game becomes reachable.
  useEffect(() => {
    if (done) return;
    const onKey = (e) => {
      const k = (e.key || "").toLowerCase();
      if (k === "enter" || k === " " || k === "escape" || k === "spacebar") {
        e.preventDefault();
        finish();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [done, finish]);

  const enableSound = () => {
    const v = videoRef.current;
    if (!v) return;
    v.muted = false;
    v.play().catch(() => {
      // browser still refuses sound mid-playback — resume muted
      v.muted = true;
      v.play().catch(() => {});
    });
    setAudioBlocked(false);
  };

  if (done) return null;

  return (
    <div
      className={`fixed inset-0 z-[100] bg-[#1a0f08] transition-opacity duration-500 ${
        fading ? "opacity-0 pointer-events-none" : "opacity-100"
      }`}
    >
      <video
        ref={videoRef}
        src={SRC}
        className="h-full w-full object-cover"
        autoPlay
        playsInline
        preload="auto"
        onCanPlay={() => setReady(true)}
        onEnded={finish}
        onError={finish}
      />
      {!ready && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-amber-200/30 border-t-amber-200" />
          <span className="font-mono text-[10px] uppercase tracking-[0.3em] text-amber-100/60">loading</span>
        </div>
      )}
      {audioBlocked && (
        <button
          type="button"
          onClick={enableSound}
          className="absolute top-4 left-1/2 -translate-x-1/2 rounded-sm border border-cyan-400/50 bg-black/60 px-4 py-2 font-mono text-[10px] uppercase tracking-[0.25em] text-cyan-200/90 backdrop-blur-sm"
        >
          tap to enable sound
        </button>
      )}
      <button
        type="button"
        onClick={finish}
        className="absolute bottom-6 right-6 rounded-sm border border-lime-400/50 bg-black/50 px-5 py-2 font-mono text-[11px] uppercase tracking-[0.3em] text-lime-200 backdrop-blur-sm transition-colors hover:border-lime-300 hover:bg-lime-400/10"
      >
        Skip
      </button>
    </div>
  );
}
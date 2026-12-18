// Cinematic end-of-combat result screen. Shown when a fight resolves via the
// store's `combatResult` (set by partyCombat's victory()/defeat()). A full-
// screen translucent black vignette with heavy background blur lets the dimmed
// gameplay read through for atmosphere; gold (Victory) or deep red (Combat
// Failed) accents, elegant serif display type, thin decorative lines and
// drifting motes frame the title, stats and rewards, which fade/slide into
// place. CONTINUE / TRY AGAIN hands control back to the world.
import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { useGame } from "@/game/store";
import { conclusion } from "@/game/battleConclusion";

const FACTIONS = {
  compact: "Compact",
  rustChoir: "Rust Choir",
  freeCompany: "Free Company",
};

const SERIF = '"Cinzel", serif';
const BODY = '"Cormorant Garamond", serif';

function fmtTime(ms) {
  const s = Math.max(0, Math.round(ms / 1000));
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  return `${m}:${String(s % 60).padStart(2, "0")}`;
}

function Ornament({ color }) {
  return (
    <div className="flex items-center justify-center gap-2 my-3">
      <div className="h-px w-12 sm:w-24" style={{ background: `linear-gradient(to right, transparent, ${color})` }} />
      <div className="w-1.5 h-1.5 rotate-45" style={{ background: color, boxShadow: `0 0 6px ${color}` }} />
      <div className="h-px w-12 sm:w-24" style={{ background: `linear-gradient(to left, transparent, ${color})` }} />
    </div>
  );
}

function Stat({ label, value, accent }) {
  return (
    <div className="rounded-sm px-2 py-2.5" style={{ background: "rgba(0,0,0,0.35)", border: `1px solid ${accent.line}` }}>
      <div className="text-[9px] uppercase tracking-[0.25em]" style={{ fontFamily: SERIF, color: accent.chip }}>
        {label}
      </div>
      <div className="mt-1 text-xl sm:text-2xl text-neutral-50" style={{ fontFamily: SERIF }}>
        {value}
      </div>
    </div>
  );
}

function RewardRow({ label, value }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-[10px] uppercase tracking-[0.2em] text-neutral-400/80" style={{ fontFamily: SERIF }}>
        {label}
      </span>
      <span className="text-sm text-neutral-100" style={{ fontFamily: BODY }}>
        {value}
      </span>
    </div>
  );
}

export default function CombatResult() {
  const { combatResult } = useGame();
  // Re-render at animation rate while a result is pending so the panel picks
  // up the conclusion sequencer's phase change (hold → result) without the
  // combat engine touching React state for presentation timing.
  const [, setNow] = useState(Date.now());
  useEffect(() => {
    if (!combatResult) return;
    let raf;
    const loop = () => {
      setNow(Date.now());
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [combatResult]);

  // stable particle field (drifting embers behind the content)
  const particles = useMemo(
    () =>
      Array.from({ length: 12 }, (_, i) => ({
        id: i,
        left: Math.random() * 100,
        size: 2 + Math.random() * 3,
        delay: Math.random() * 6,
        duration: 7 + Math.random() * 6,
        drift: (Math.random() - 0.5) * 50,
      })),
    []
  );

  if (!combatResult) return null;
  // Hold the result panel back until the end-of-battle hold has played out.
  if (conclusion.phase !== "result" && conclusion.phase !== "return") return null;

  const win = combatResult.outcome === "victory";
  const title = win ? "VICTORY" : "COMBAT FAILED";
  const accent = win
    ? {
        title: "#e8c66b",
        glow: "0 2px 22px rgba(212,175,55,0.55)",
        line: "rgba(212,175,55,0.5)",
        chip: "#e8c66b",
        mote: "#d4af37",
        btnBorder: "rgba(212,175,55,0.7)",
        btnText: "#f5e6c8",
        btnBg: "rgba(212,175,55,0.12)",
      }
    : {
        title: "#dc2626",
        glow: "0 2px 22px rgba(220,38,38,0.55)",
        line: "rgba(220,38,38,0.5)",
        chip: "#dc2626",
        mote: "#b91c1c",
        btnBorder: "rgba(220,38,38,0.7)",
        btnText: "#fecaca",
        btnBg: "rgba(220,38,38,0.12)",
      };

  const r = combatResult.rewards || {};
  const stats = combatResult.stats || {};
  const vignette =
    "radial-gradient(ellipse at center, rgba(0,0,0,0.5) 0%, rgba(0,0,0,0.78) 62%, rgba(0,0,0,0.95) 100%)";

  return (
    <div
      className="absolute inset-0 z-50 flex items-center justify-center px-5 py-6 pointer-events-auto overflow-y-auto"
      style={{
        background: vignette,
        backdropFilter: "blur(16px)",
        WebkitBackdropFilter: "blur(16px)",
      }}
    >
      {/* drifting embers */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {particles.map((p) => (
          <motion.span
            key={p.id}
            className="absolute bottom-0 rounded-full"
            style={{ left: `${p.left}%`, width: p.size, height: p.size, background: accent.mote, boxShadow: `0 0 6px ${accent.mote}` }}
            initial={{ y: 0, opacity: 0 }}
            animate={{ y: -760, x: p.drift, opacity: [0, 0.85, 0] }}
            transition={{ duration: p.duration, delay: p.delay, repeat: Infinity, ease: "easeOut" }}
          />
        ))}
      </div>

      <div className="relative w-full max-w-md text-center my-auto">
        {/* title */}
        <motion.div initial={{ opacity: 0, y: -26 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease: "easeOut" }}>
          <Ornament color={accent.line} />
          <h1
            className="text-4xl sm:text-6xl font-semibold leading-tight"
            style={{ fontFamily: SERIF, color: accent.title, textShadow: accent.glow, letterSpacing: "0.15em" }}
          >
            {title}
          </h1>
          <Ornament color={accent.line} />
        </motion.div>

        {/* flavor */}
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4, duration: 0.6 }}
          className="mt-1 text-base sm:text-lg italic text-neutral-200/85 px-4 leading-relaxed"
          style={{ fontFamily: BODY }}
        >
          {combatResult.message}
        </motion.p>

        {/* combat stats */}
        <motion.div
          initial={{ opacity: 0, y: 22 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5, duration: 0.6, ease: "easeOut" }}
          className="mt-6 grid grid-cols-3 gap-2 sm:gap-3"
        >
          <Stat label="Damage" value={stats.damageDealt ?? 0} accent={accent} />
          <Stat label="Defeated" value={stats.enemiesDefeated ?? 0} accent={accent} />
          <Stat label="Time" value={fmtTime(stats.combatTimeMs ?? 0)} accent={accent} />
        </motion.div>

        {/* rewards */}
        <motion.div
          initial={{ opacity: 0, y: 22 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.65, duration: 0.6, ease: "easeOut" }}
          className="mt-4 rounded-sm px-4 py-3 text-left"
          style={{ background: "rgba(0,0,0,0.35)", border: `1px solid ${accent.line}` }}
        >
          <div className="text-[10px] uppercase tracking-[0.3em] mb-2" style={{ fontFamily: SERIF, color: accent.chip }}>
            Rewards
          </div>
          <div className="space-y-2">
            <RewardRow
              label="Reputation"
              value={
                r.repGains && r.repGains.length
                  ? r.repGains.map((g) => `${FACTIONS[g.faction] || g.faction} +${g.delta}`).join("  ·  ")
                  : "—"
              }
            />
            <RewardRow label="Loot" value={r.loot || "—"} />
            <RewardRow label="Upgrade Points" value={r.upgradePts > 0 ? `+${r.upgradePts}` : "—"} />
            {r.questTitle && <RewardRow label="Quest" value={r.questTitle} />}
          </div>
        </motion.div>

        {/* action */}
        <motion.button
          type="button"
          onClick={() => {
            // hand off to the conclusion sequencer: it fades the battlefield
            // out, releases the arena camera, and clears the result — restoring
            // exploration only after the transition completes.
            conclusion.phase = "return";
            conclusion.returnStartedAt = 0;
            conclusion.combatCleared = false;
          }}
          initial={{ opacity: 0, y: 22 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.8, duration: 0.6, ease: "easeOut" }}
          whileHover={{ scale: 1.02 }}
          className="mt-6 w-full max-w-xs mx-auto rounded-sm px-6 py-3 uppercase tracking-[0.35em] text-sm transition-colors"
          style={{ fontFamily: SERIF, color: accent.btnText, background: accent.btnBg, border: `1px solid ${accent.btnBorder}` }}
        >
          {win ? "Continue" : "Try Again"}
        </motion.button>
      </div>
    </div>
  );
}
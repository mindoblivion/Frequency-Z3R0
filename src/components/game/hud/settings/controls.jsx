// Reusable settings controls — one visual language for every row, matching
// the faceted teal/cyan HUD system. Each reads/writes through the settings
// store so tabs stay declarative. Sections are grouped into Cards with an
// icon + title + subtitle header; rows inside a card are divider-separated.
import { useSettings, settingsActions } from "@/game/settings";

export function Card({ icon: Icon, title, subtitle, children }) {
  return (
    <div className="mb-3 overflow-hidden rounded-md border border-teal-800/40 bg-black/20">
      <div className="flex items-start gap-2.5 border-b border-teal-800/30 px-3 py-2.5">
        {Icon && <Icon className="mt-0.5 h-4 w-4 shrink-0 text-cyan-400/80" />}
        <div className="min-w-0">
          <div className="font-mono text-[11px] uppercase tracking-[0.2em] text-teal-200">{title}</div>
          {subtitle && <div className="mt-0.5 text-[10px] leading-snug text-neutral-400/70">{subtitle}</div>}
        </div>
      </div>
      <div className="divide-y divide-teal-800/30">{children}</div>
    </div>
  );
}

export function Row({ label, hint, children }) {
  return (
    <div className="flex items-center justify-between gap-3 px-3 py-2.5">
      <div className="min-w-0">
        <div className="text-xs font-semibold text-teal-100">{label}</div>
        {hint && <div className="mt-0.5 text-[10px] leading-snug text-neutral-400/70">{hint}</div>}
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  );
}

// Kept for tabs not yet migrated to Card.
export function SectionLabel({ children }) {
  return (
    <div className="mb-1.5 mt-4 font-mono text-[10px] uppercase tracking-[0.25em] text-cyan-300/80 first:mt-0">
      {children}
    </div>
  );
}

export function Toggle({ group, settingKey, label, hint }) {
  const s = useSettings();
  const value = group ? s[group][settingKey] : s[settingKey];
  return (
    <Row label={label} hint={hint}>
      <button
        type="button"
        onClick={() => settingsActions.update(group, settingKey, !value)}
        aria-pressed={value}
        className={`relative h-6 w-11 rounded-full border transition-colors ${
          value ? "border-teal-400/70 bg-teal-500/30" : "border-teal-800/60 bg-black/60"
        }`}
      >
        <span
          className={`absolute top-0.5 h-4 w-4 rounded-full transition-all ${
            value ? "left-6 bg-teal-200" : "left-0.5 bg-teal-700/70"
          }`}
        />
      </button>
    </Row>
  );
}

export function Slider({ group, settingKey, label, hint, min = 0, max = 100, step = 1, suffix = "" }) {
  const s = useSettings();
  const value = group ? s[group][settingKey] : s[settingKey];
  return (
    <Row label={label} hint={hint}>
      <div className="flex items-center gap-2">
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => settingsActions.update(group, settingKey, Number(e.target.value))}
          className="h-1.5 w-24 cursor-pointer accent-teal-400 sm:w-28"
        />
        <span className="w-10 text-right font-mono text-[11px] text-teal-200">
          {value}
          {suffix}
        </span>
      </div>
    </Row>
  );
}

export function Segmented({ group, settingKey, label, hint, options }) {
  const s = useSettings();
  const value = group ? s[group][settingKey] : s[settingKey];
  return (
    <Row label={label} hint={hint}>
      <div className="flex gap-1">
        {options.map((o) => (
          <button
            key={o.value}
            type="button"
            onClick={() => settingsActions.update(group, settingKey, o.value)}
            className={`rounded-sm px-2.5 py-1 font-mono text-[10px] uppercase tracking-wide transition-colors ${
              value === o.value
                ? "border border-teal-400/60 bg-teal-500/25 text-teal-100"
                : "border border-teal-800/50 text-teal-300/60 hover:border-teal-500/40 hover:text-teal-100"
            }`}
          >
            {o.label}
          </button>
        ))}
      </div>
    </Row>
  );
}
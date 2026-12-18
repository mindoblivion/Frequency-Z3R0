import { Card } from "./controls";
import { LANGUAGES, useSettings, settingsActions } from "@/game/settings";
import { Languages } from "lucide-react";

export default function LanguageTab() {
  const s = useSettings();
  return (
    <Card icon={Languages} title="Language" subtitle="Choose the game's display language.">
      <div className="space-y-1.5 px-3 py-2.5">
        {LANGUAGES.map((l) => {
          const active = s.language === l.code;
          return (
            <button
              key={l.code}
              type="button"
              disabled={l.soon}
              onClick={() => settingsActions.update(null, "language", l.code)}
              className={`flex w-full items-center justify-between rounded-sm border px-3 py-2.5 text-left transition-colors ${
                active
                  ? "border-teal-400/60 bg-teal-500/15 text-teal-100"
                  : "border-teal-800/40 bg-black/30 text-teal-200/80 hover:border-teal-500/40"
              } ${l.soon ? "cursor-not-allowed opacity-40" : ""}`}
            >
              <span className="text-sm">{l.label}</span>
              <span className="font-mono text-[10px] uppercase tracking-wider text-neutral-400/70">
                {l.soon ? "coming soon" : active ? "active" : "select"}
              </span>
            </button>
          );
        })}
        <p className="pt-1 text-[10px] leading-snug text-neutral-400/60">
          Localization is English-only this pass. The selector structure is in place for future translations.
        </p>
      </div>
    </Card>
  );
}
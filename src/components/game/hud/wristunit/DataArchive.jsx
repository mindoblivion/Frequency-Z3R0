// Data Archive panel — read-only intel review in the Wrist Unit screen.
// Gated by intel_storage and camp_review capabilities (Data Archive module).
// Surfaces only existing state: quest-type inventory items (ITEMS descriptions),
// completed quest completionText, companion bond levels (relProgress), and
// the protagonistBloomSeen flag. No new flags, save fields, or data created.
import { FileText, Users, Sparkles } from "lucide-react";
import { useGameSelector, useCapability } from "@/game/store";
import { CAPABILITIES } from "@/game/modules";
import { ITEMS } from "@/game/items";
import { getQuest } from "@/game/quests";
import { CHARACTERS } from "@/game/party";
import { relProgress } from "@/game/relationships";

const COMPANIONS = ["rook", "coil", "tessa"];

function SectionHeader({ icon: Icon, title }) {
  return (
    <div className="flex items-center gap-2 mb-2">
      <Icon className="h-3.5 w-3.5 hud-text-accent" />
      <h3 className="font-mono text-[10px] uppercase tracking-[0.2em] hud-text">{title}</h3>
    </div>
  );
}

function DocEntry({ title, body }) {
  return (
    <div className="mb-2 hud-card px-2 py-1.5">
      <div className="font-mono text-[9px] uppercase tracking-wider hud-text-accent">{title}</div>
      <p className="mt-0.5 text-[10px] leading-snug hud-text-secondary">{body}</p>
    </div>
  );
}

export default function DataArchive() {
  const hasIntel = useCapability(CAPABILITIES.INTEL_STORAGE);
  const hasCampReview = useCapability(CAPABILITIES.CAMP_REVIEW);

  const { inventory, completed, relationship, bloomSeen } = useGameSelector((s) => ({
    inventory: s.inventory,
    completed: s.quests.completed,
    relationship: s.relationship,
    bloomSeen: !!s.flags.protagonistBloomSeen,
  }));

  if (!hasIntel && !hasCampReview) return null;

  // intel_storage: quest-type items currently in inventory
  const questDocs = inventory.filter((st) => ITEMS[st.id]?.type === "quest");

  // intel_storage: completed non-companion quests with completionText
  const intelQuests = completed
    .map(getQuest)
    .filter((q) => q && !q.companion && q.completionText);

  // camp_review: completed companion quests
  const companionQuests = completed
    .map(getQuest)
    .filter((q) => q && q.companion && q.completionText);

  return (
    <>
      <div className="my-3 hud-line-h" />

      {hasIntel && (
        <section>
          <SectionHeader icon={FileText} title="Field Intel" />
          {questDocs.length === 0 && intelQuests.length === 0 ? (
            <p className="px-1 text-[10px] hud-text-muted">No documents archived yet.</p>
          ) : (
            <>
              {questDocs.length > 0 && (
                <div className="mb-2">
                  <div className="mb-1 font-mono text-[8px] uppercase tracking-wider hud-text-muted">Collected Documents</div>
                  {questDocs.map((doc) => (
                    <DocEntry key={doc.id} title={ITEMS[doc.id].name} body={ITEMS[doc.id].description} />
                  ))}
                </div>
              )}
              {intelQuests.length > 0 && (
                <div>
                  <div className="mb-1 font-mono text-[8px] uppercase tracking-wider hud-text-muted">Recovered Records</div>
                  {intelQuests.map((q) => (
                    <DocEntry key={q.id} title={q.title} body={q.completionText} />
                  ))}
                </div>
              )}
            </>
          )}
        </section>
      )}

      {hasCampReview && (
        <>
          {hasIntel && <div className="my-3 hud-line-h" />}
          <section>
            <SectionHeader icon={Users} title="Crew Review" />
            {COMPANIONS.map((id) => {
              const def = CHARACTERS[id];
              if (!def) return null;
              const bond = relProgress(relationship[id] || 0);
              const quest = companionQuests.find((q) => q.companion === id);
              return (
                <div key={id} className="mb-2.5">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[10px] hud-text">{def.name}</span>
                    <span className="font-mono text-[8px] hud-text-muted">
                      BOND LV {bond.level}{bond.maxed ? " ★" : ""}
                    </span>
                  </div>
                  <div className="mt-1 h-1 hud-bar-track">
                    <div
                      className="h-full"
                      style={{
                        width: `${bond.maxed ? 100 : (bond.cur / bond.need) * 100}%`,
                        background: "var(--hud-accent-primary)",
                      }}
                    />
                  </div>
                  {quest && (
                    <p className="mt-1 text-[10px] leading-snug hud-text-secondary">{quest.completionText}</p>
                  )}
                </div>
              );
            })}
            {bloomSeen && (
              <div className="mt-2 border-t hud-divider pt-2">
                <div className="flex items-center gap-1.5">
                  <Sparkles className="h-3 w-3 hud-text-warning" />
                  <span className="font-mono text-[8px] uppercase tracking-wider hud-text-warning">TEMPLATE BLOOM</span>
                </div>
                <p className="mt-1 text-[10px] leading-snug hud-text-secondary">
                  The crew&apos;s trust settled the template into its own name. Inclination Attack unlocked.
                </p>
              </div>
            )}
          </section>
        </>
      )}
    </>
  );
}
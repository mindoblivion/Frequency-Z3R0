// Equipment tab — per-character 6-slot loadout. Shows equipped items, empty
// slots, an owned-item picker, a detail panel (statMods / attrMods / combat
// effects), and a before/after derived-stats preview. Equip/unequip call the
// existing store actions; all restrictions, saves, Perks, Resonance, Skills,
// and Flow are preserved — this tab only reads state and invokes actions.
import { useEffect, useState } from "react";
import { Sword, Shield, Eye, Shirt, Footprints, Gem, Check, X, Lock } from "lucide-react";
import { useGame, actions } from "@/game/store";
import { CHARACTERS } from "@/game/party";
import { SLOTS, SLOT_LABELS, EQUIPMENT, canEquip } from "@/game/equipment";
import { attributeEffects, charEffects } from "@/game/progression";
import { CUT_SM } from "../hudKit";

const SLOT_ICON = {
  mainHand: Sword,
  offHand: Shield,
  head: Eye,
  body: Shirt,
  legs: Footprints,
  accessory: Gem,
};

const pct = (v) => `${Math.round(v * 100)}%`;

// Human-readable combat-effect labels + formatters for the detail panel.
const EFFECT_FMT = {
  critChance: { label: "Crit chance", fmt: (v) => `+${pct(v)}` },
  secondaryChance: { label: "2nd strike", fmt: (v) => `${pct(v)}` },
  breakBonus: { label: "Break bonus", fmt: (v) => `+${pct(v)}` },
  overchargeRate: { label: "Overcharge rate", fmt: (v) => `x${v.toFixed(2)}` },
  markBonus: { label: "Marks / hit", fmt: (v) => `+${v}` },
  foretellReduce: { label: "Foretell delay", fmt: (v) => `-${v}t` },
  parryCounterMult: { label: "Parry counter", fmt: (v) => `x${v.toFixed(2)}` },
  timingWidthMult: { label: "Attack timing", fmt: (v) => `+${pct(v)}` },
  freeAimDmgMult: { label: "Free Aim dmg", fmt: (v) => `+${pct(v)}` },
  breakOnHit: { label: "Break / hit", fmt: (v) => `+${v}` },
  apRefundOnTimed: { label: "AP on timed", fmt: (v) => `${pct(v)}` },
  parryApGain: { label: "AP on parry", fmt: (v) => `+${v}` },
  dodgeBreak: { label: "Break on dodge", fmt: (v) => `+${v}` },
  freeAimMark: { label: "Free Aim marks", fmt: (v) => `+${v}` },
  freeAimBreak: { label: "Free Aim break", fmt: (v) => `+${v}` },
  stanceApDiscount: { label: "Stance AP", fmt: (v) => `-${v}` },
  overchargeOnParry: { label: "Parry → Overcharge", fmt: (v) => `+${v}` },
  foretellBreak: { label: "Foretell break", fmt: (v) => `+${v}` },
  defenseWindowMult: { label: "Defense timing", fmt: (v) => `+${pct(v)}` },
  apOnStagger: { label: "AP on stagger", fmt: (v) => `+${v}` },
  breakOnCrit: { label: "Break on crit", fmt: (v) => `+${v}` },
  parryHeal: { label: "Parry heal", fmt: (v) => `+${v} HP` },
  parryMark: { label: "Parry marks", fmt: (v) => `+${v}` },
  freeAimApRefund: { label: "Free Aim AP refund", fmt: (v) => `${pct(v)}` },
  stanceDmgBonus: { label: "Stance dmg", fmt: (v) => `+${pct(v)}` },
  overchargeThreshold: { label: "Overcharge trigger", fmt: (v) => `-${v}%` },
  overchargeRetain: { label: "Overcharge retain", fmt: (v) => `+${v}` },
  markOnCounter: { label: "Counter marks", fmt: (v) => `+${v}` },
  detonateApPerMark: { label: "Detonate AP / mark", fmt: (v) => `+${v}` },
  detonateBreakPerMark: { label: "Detonate break / mark", fmt: (v) => `+${v}` },
  foretellDouble: { label: "Double echo", fmt: (v) => (v >= 1 ? "yes" : "—") },
  foretellApDiscount: { label: "Foretell AP", fmt: (v) => `-${v}` },
  counterBreak: { label: "Counter break", fmt: (v) => `+${v}` },
  lowHpDmgMult: { label: "Low-HP dmg", fmt: (v) => `+${pct(v)}` },
  breakCarry: { label: "Break carry", fmt: (v) => `+${v}` },
  foretellHeal: { label: "Foretell heal", fmt: (v) => `+${v} HP` },
};

const ATTR_LABEL = { vigor: "Vigor", might: "Might", agility: "Agility", defense: "Defense", focus: "Focus" };
const STAT_LABEL = { grit: "Grit", guile: "Guile", focus: "Focus" };

// Derived combat stats shown in the before/after preview. Each row carries its
// own numeric extractor + formatter so deltas can be highlighted.
const STAT_ROWS = [
  { key: "maxHp", label: "Max HP", get: (t, fx, def) => def.maxHp + t.maxHp, fmt: (v) => Math.round(v) },
  { key: "critChance", label: "Crit", get: (t, fx) => fx.critChance, fmt: (v) => pct(v) },
  { key: "breakBonus", label: "Break", get: (t, fx) => fx.breakBonus, fmt: (v) => `+${pct(v)}` },
  { key: "mightMult", label: "Might", get: (t, fx) => fx.mightMult, fmt: (v) => `+${pct(v)}` },
  { key: "defenseMit", label: "Def mit", get: (t, fx) => fx.defenseMit, fmt: (v) => `-${pct(v)}` },
  { key: "parryCounterMult", label: "Parry ct", get: (t, fx) => fx.parryCounterMult, fmt: (v) => `x${v.toFixed(2)}` },
  { key: "timing", label: "Timing", get: (t, fx) => (fx.timingWidthMult || 0) + (fx.agilityWindow || 0), fmt: (v) => `+${pct(v)}` },
];

// Build a preview equipment object with `itemId` slotted (or the slot cleared).
function previewEquipment(equipment, charId, slot, itemId) {
  const equipped = { ...equipment.equipped, [charId]: { ...equipment.equipped[charId] } };
  if (itemId) equipped[charId][slot] = itemId;
  else delete equipped[charId][slot];
  return { ...equipment, equipped };
}

function statValue(s, charId, equipment, row) {
  const def = CHARACTERS[charId];
  const t = attributeEffects(s.progression, charId, equipment);
  const fx = charEffects(s.perks, s.progression, charId, equipment);
  return row.get(t, fx, def);
}

export default function EquipmentTab({ charId }) {
  const s = useGame();
  const equipment = s.equipment;
  const equipped = equipment.equipped[charId] || {};
  const [selSlot, setSelSlot] = useState(null);
  const [selItem, setSelItem] = useState(null);

  // Reset selection when switching character so stale state never lingers.
  useEffect(() => {
    setSelSlot(null);
    setSelItem(null);
  }, [charId]);

  const def = CHARACTERS[charId];

  // The item shown in the detail panel: an explicit pick, else the item in the
  // selected slot (if any).
  const detailId = selItem || (selSlot ? equipped[selSlot] : null);
  const detail = detailId ? EQUIPMENT[detailId] : null;

  // Owned items this character can equip, filtered to the selected slot.
  const candidates = equipment.owned.filter((id) => {
    const d = EQUIPMENT[id];
    if (!d) return false;
    if (!canEquip(equipment, charId, id)) return false;
    if (selSlot && d.slot !== selSlot) return false;
    return true;
  });

  // Is the detail item equipped on another character? (store blocks equipping)
  const heldByOther = detail
    ? Object.entries(equipment.equipped).find(
        ([c, slots]) => c !== charId && Object.values(slots).includes(detail.id)
      )?.[0]
    : null;
  const isEquippedHere = detail && equipped[detail.slot] === detail.id;
  const canEquipIt = detail && canEquip(equipment, charId, detail.id) && !heldByOther;

  const handleSlotClick = (slot) => {
    setSelSlot((prev) => (prev === slot ? null : slot));
    setSelItem(null);
  };

  const handleEquip = () => {
    if (!detail || !canEquipIt) return;
    actions.equipItem(charId, detail.id);
    setSelItem(null);
  };
  const handleUnequip = () => {
    if (!detail || !isEquippedHere) return;
    actions.unequipItem(charId, detail.slot);
    setSelItem(null);
  };

  return (
    <div className="space-y-3">
      {/* Slot grid */}
      <div className="grid grid-cols-3 gap-1.5">
        {SLOTS.map((slot) => {
          const Icon = SLOT_ICON[slot];
          const id = equipped[slot];
          const item = id ? EQUIPMENT[id] : null;
          const active = selSlot === slot;
          return (
            <button
              key={slot}
              type="button"
              onClick={() => handleSlotClick(slot)}
              className={`flex flex-col items-start gap-0.5 p-2 text-left transition-colors ${CUT_SM} ${
                active
                  ? "hud-chip-active hud-surface-50"
                  : "hud-card hud-chip-default"
              }`}
            >
              <div className="flex items-center gap-1 font-mono text-[9px] uppercase tracking-wider hud-text-muted">
                <Icon className="h-3 w-3" /> {SLOT_LABELS[slot]}
              </div>
              <div className={`text-[11px] font-semibold ${item ? "hud-text" : "text-neutral-500"}`}>
                {item ? item.name : "Empty"}
              </div>
            </button>
          );
        })}
      </div>

      {/* Owned picker */}
      <div>
        <div className="font-mono text-[10px] uppercase tracking-wider hud-text-secondary">
          Owned · {candidates.length}{selSlot ? ` · ${SLOT_LABELS[selSlot]}` : ""}
        </div>
        <div className="mt-1 space-y-1">
          {candidates.length === 0 && (
            <div className="rounded-sm border hud-divider hud-surface-30 px-2 py-1.5 font-mono text-[10px] text-neutral-500">
              {selSlot ? `No ${SLOT_LABELS[selSlot]} items for ${def.name}.` : "No usable items."}
            </div>
          )}
          {candidates.map((id) => {
            const d = EQUIPMENT[id];
            const sel = detailId === id;
            const eqHere = equipped[d.slot] === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setSelItem(id)}
                className={`flex w-full items-center justify-between gap-2 rounded-sm border px-2 py-1.5 text-left ${
                  sel ? "border-teal-400/70 bg-teal-500/15" : "hud-divider hud-surface-30 hover:border-teal-400/50"
                }`}
              >
                <div>
                  <div className="text-[12px] font-semibold hud-text">{d.name}</div>
                  <div className="font-mono text-[9px] hud-text-muted">{SLOT_LABELS[d.slot]}</div>
                </div>
                {eqHere && <span className="font-mono text-[9px] text-amber-300/80">equipped</span>}
              </button>
            );
          })}
        </div>
      </div>

      {/* Detail + before/after preview */}
      {detail ? (
        <div className="rounded-sm border hud-divider hud-surface-40 p-2.5">
          <div className="flex items-center justify-between">
            <div className="text-sm font-semibold hud-text">{detail.name}</div>
            <div className="font-mono text-[9px] hud-text-muted">{SLOT_LABELS[detail.slot]}</div>
          </div>
          <div className="mt-0.5 text-[11px] text-neutral-400/80">{detail.description}</div>
          <div className="mt-0.5 font-mono text-[9px] text-neutral-500">
            {detail.allowed
              ? `Usable: ${detail.allowed.map((c) => CHARACTERS[c]?.name || c).join(", ")}`
              : "Usable: anyone"}
          </div>

          {/* Modifiers */}
          <div className="mt-2 space-y-1">
            {detail.statMods && (
              <div className="font-mono text-[10px] text-amber-200/90">
                {Object.entries(detail.statMods).map(([k, v]) => `${STAT_LABEL[k]} +${v}`).join(" · ")}
              </div>
            )}
            {detail.attrMods && (
              <div className="font-mono text-[10px] text-lime-200/90">
                {Object.entries(detail.attrMods).map(([k, v]) => `${ATTR_LABEL[k]} +${v}`).join(" · ")}
              </div>
            )}
            {detail.effects && (
              <div className="space-y-0.5">
                {Object.entries(detail.effects).map(([k, v]) => {
                  const f = EFFECT_FMT[k];
                  if (!f) return null;
                  return (
                    <div key={k} className="font-mono text-[10px] text-cyan-200/90">
                      {f.label} <span className="text-cyan-300/80">{f.fmt(v)}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Before / after derived stats */}
          <div className="mt-2">
            <div className="font-mono text-[9px] uppercase tracking-wider hud-text-muted">
              {isEquippedHere ? "Current — equipped" : "Preview — if equipped"}
            </div>
            <div className="mt-1 grid grid-cols-2 gap-x-2 gap-y-0.5">
              {STAT_ROWS.map((row) => {
                const before = statValue(s, charId, s.equipment, row);
                const after = statValue(s, charId, previewEquipment(s.equipment, charId, detail.slot, detail.id), row);
                const delta = after - before;
                const changed = Math.abs(delta) > 1e-6;
                return (
                  <div key={row.key} className="flex items-center justify-between font-mono text-[10px]">
                    <span className="hud-text-muted">{row.label}</span>
                    <span className="hud-text">
                      {row.fmt(before)}
                      {changed && <span className="text-amber-300"> → {row.fmt(after)}</span>}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Actions */}
          <div className="mt-2 flex gap-1.5">
            {isEquippedHere ? (
              <button
                type="button"
                onClick={handleUnequip}
                className="flex flex-1 items-center justify-center gap-1 rounded-sm border border-rose-700/50 bg-rose-500/10 px-3 py-2.5 text-sm text-rose-100 hover:bg-rose-500/20"
              >
                <X className="h-4 w-4" /> Unequip
              </button>
            ) : canEquipIt ? (
              <button
                type="button"
                onClick={handleEquip}
                className="flex flex-1 items-center justify-center gap-1 rounded-sm hud-btn-primary px-3 py-2.5 text-sm"
              >
                <Check className="h-4 w-4" /> Equip
              </button>
            ) : (
              <button
                type="button"
                disabled
                className="flex flex-1 items-center justify-center gap-1 rounded-sm border border-neutral-700/50 hud-surface-30 px-3 py-2.5 text-sm text-neutral-500"
              >
                <Lock className="h-4 w-4" /> {heldByOther ? `Held by ${CHARACTERS[heldByOther]?.name || heldByOther}` : "Restricted"}
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="rounded-sm border hud-divider hud-surface-30 px-2.5 py-2 font-mono text-[10px] text-neutral-500">
          {selSlot ? `Select an item to inspect ${SLOT_LABELS[selSlot]}.` : "Tap a slot or an item to inspect gear."}
        </div>
      )}
    </div>
  );
}
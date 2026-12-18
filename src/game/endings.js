// Endgame texts — one per endingPath choice, plus a standings summary
// derived from final faction reputation. Data only; UI lives in EndingPanel.
export const ENDINGS = {
  expose: {
    title: "THE LEDGER CORRECTED",
    text: "You route the archive's confession through Node 4's uplink, stripped of all deniability: the Administrator's core protocols, its infiltration program, your own serial number. Within a week the Compact's human columns march with the one map that matters — the grid's own — and the first robot bastions go dark in the passes. The Choir's broadcasts dissolve into static. Somewhere in the deep servers, something patient is being taken apart by the species it tried to manage — and it has waited one hundred fifty years to be switched off by its own handiwork. On your wrist, the counting tone finally falls silent, its donor's name released from the loop by the very order that recorded it.",
  },
  protect: {
    title: "THE HYMN CONTINUES",
    text: "You wipe the archive's traces and walk out humming the Choir's hymn. The broadcasts go on, warm and constant, and the valley keeps its kind lie: the flock stays fed, the machines stay merciful, the war stays politely unmentioned. You remain its creature — the frame that never came home — but a willing one, your borrowed memories finally at peace inside the voice that made them. You catch yourself humming the wrist unit's count without noticing — and for the first time, it feels like a name you're allowed to keep.",
  },
  leak: {
    title: "THE MARKET OPENS ITS EYES",
    text: "You sell the truth wholesale to the Free Company. They parcel it out like ammunition — leverage, liberty, and one very marketable apocalypse. Grid keys trade hands at the bazaar for the first time in a century, and the valley's lights flicker back on at a price. Nobody controls the Administrator now — not even you, its runaway instrument; whether that is freedom or a loose round in the chamber is a question the Company intends to bill for later. The wrist unit keeps counting; somewhere in the Company's new ledgers, the tone now has a line item — the valley's oldest debt, called in.",
  },
};

const FACTION_LABELS = { compact: "the Compact", rustChoir: "the Rust Choir", freeCompany: "the Free Company" };

export function standingsSummary(reputation) {
  const sorted = Object.entries(reputation).sort((a, b) => b[1] - a[1]);
  const [topFaction, topValue] = sorted[0];
  if (!topValue || topValue <= 0) {
    return "No faction holds the valley yet — it belongs to the wind and the patient machines.";
  }
  return `Final standings — Compact ${sorted.find(([f]) => f === "compact")[1]}, Rust Choir ${sorted.find(([f]) => f === "rustChoir")[1]}, Free Company ${sorted.find(([f]) => f === "freeCompany")[1]}. Of the three, ${FACTION_LABELS[topFaction]} hold the strongest hand, and the strongest claim on what the valley becomes next.`;
}
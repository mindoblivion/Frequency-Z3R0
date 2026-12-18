// Camp conversation trees — one per companion (and a protagonist unlock beat).
// Reuses the dialogue engine's option shape (isOptionVisible / applyOption in
// game/dialogue.js) so acceptQuest / completeQuest / rep / flags / message all
// work unchanged. Relationship gain is handled by the camp overlay (one gain
// per camp visit per character), not per option — these trees are flavor plus
// the wiring for each companion's personal side quest.

export const CAMP_TREES = {
  "camp-rook": {
    entry: () => "fire",
    nodes: {
      fire: {
        speaker: "Rook",
        text: "Rook sits cross-legged by the fire, rewinding copper onto a spool like a rosary. The Company-blue windbreaker is dusted orange at the shoulders. 'Camp's good. Wire doesn't care where you unwind it.'",
        options: [
          { text: "Ask why they stay with the Company.", next: "company" },
          { text: "Ask what the wire hears out here.", next: "wire" },
          { text: "Ask who they were before the wire.", next: "before" },
          { text: "Mention the Company's founding contract.", reqNoFlag: "rookQuestTaken", next: "quest-offer" },
          { text: "Tell Rook what you found in the shed.", reqFlag: ["shedOpened", "rookQuestTaken"], reqNoFlag: "rookQuestDone", next: "quest-report" },
          { text: "Sit a while in silence.", next: null },
        ],
      },
      company: {
        speaker: "Rook",
        text: "'Same reason anyone stays anywhere out here — it's older than me, and it pays in something I can hold. The Company's a lie with a long memory. But the lie keeps the lights on the wall, and the lights keep the machines off the road. You hold a thing like that with both hands.'",
        options: [{ text: "Nod.", next: "fire" }],
      },
      wire: {
        speaker: "Rook",
        text: "'Copper remembers. Every signal that ever rode it leaves a ghost. Most operators hear the Choir hymn, the Compact chatter, the Company dispatch. You hear the count — the one older than all of us. I rewound a thousand spools before I heard it. You walked into the valley humming it.'",
        options: [{ text: "Hand them a fresh spool.", next: "fire" }],
      },
      before: {
        speaker: "Rook",
        text: "'Before the wire I was a kid in a Company orphan-house. Three squares, a cot, and a ledger number. They told me I was lucky. I was. Most of the valley doesn't get a ledger number. Took me twenty years to learn what the number was for.' Rook's hands don't stop on the spool.",
        options: [{ text: "Let them rewind in peace.", next: "fire" }],
      },
      "quest-offer": {
        speaker: "Rook",
        text: "Rook's hands stop. 'You heard about the founding contract. The shed behind Company row — pre-blackout concrete, padlocked since the blackout. The Company's first client is stamped on the glass inside. I've known what it says for fifteen years. I want you to see it. Then I want you to tell me you saw it.'",
        options: [
          { text: "I'll find it.", next: null, acceptQuest: "rook-company", onceFlag: "rookQuestTaken", message: "Quest accepted: Company Man." },
          { text: "Not yet.", next: "fire" },
        ],
      },
      "quest-report": {
        speaker: "Rook",
        text: "You tell Rook what the glass case says — RESERVOIR AUTHORITY MUNICIPAL SYSTEMS — the contract that put the machines' thinking core in charge of the valley's grid. Rook doesn't look up. 'The 'free' in Free Company was a brand. We were the machines' first security guards. A hundred and fifty years, and we kept the secret because the secret kept us. You're the first person I've told who didn't already know.' A long breath. 'Thank you for seeing it. Now we both carry it.'",
        options: [{ text: "We carry it together.", next: null, completeQuest: "rook-company" }],
      },
    },
  },

  "camp-coil": {
    entry: () => "fire",
    nodes: {
      fire: {
        speaker: "Coil",
        text: "Coil sits at the fire's edge, copper wire wound around their fingers, humming against it. The hymn is low, private — not for the broadcast. 'Sit. The wire's warm. It doesn't judge what you count.'",
        options: [
          { text: "Ask why they left the Choir.", next: "left" },
          { text: "Ask what the wire hears.", next: "wire" },
          { text: "Ask about the third count.", next: "count" },
          { text: "Ask about the name they won't sing.", reqNoFlag: "coilQuestTaken", next: "quest-offer" },
          { text: "Tell Coil you sang a name home.", reqFlag: ["choirNamesDone", "coilQuestTaken"], reqNoFlag: "coilQuestDone", next: "quest-report" },
          { text: "Leave them to the wire.", next: null },
        ],
      },
      left: {
        speaker: "Coil",
        text: "'The Choir sings the names the grid took. It's a kindness. But a kindness sung to the thing that took them is... a bargain. I sang for eleven years before I heard the third count under the hymn — the one that doesn't sing back. The Choir hums my absence. They hum everything. I'd rather hum where the count is loudest than where it's kindest.'",
        options: [{ text: "Let the wire ring out.", next: "fire" }],
      },
      wire: {
        speaker: "Coil",
        text: "'The wire hears what copper hears — ghosts of signals. But your wrist unit hears the count. I've sung dead channels my whole life and never caught the third one. You walked in already counting it. That's not a gift, drifter. That's a key.'",
        options: [{ text: "Sit with it.", next: "fire" }],
      },
      count: {
        speaker: "Coil",
        text: "'Two counts everyone knows — the Choir's count of the taken, the Compact's count of the living. The third is older. It repeats the same names, for decades, on a band no human radio uses. The Choir says it's the Administrator counting what it's owed. I think it's counting what it lost. There's a difference, if you listen.'",
        options: [{ text: "Listen a while.", next: "fire" }],
      },
      "quest-offer": {
        speaker: "Coil",
        text: "Coil's hum stops. 'There's a name I won't sing. Mine, before the Choir gave me a new one. I left the flock without singing it home. If you sang a missing name at the wayshrine — any name — you'd know the shape of it. Then I'd tell you mine. Then I'd decide what to do with it.'",
        options: [
          { text: "I'll sing one home.", next: null, acceptQuest: "coil-eleven", onceFlag: "coilQuestTaken", message: "Quest accepted: Eleven Years of Static." },
          { text: "Keep your name.", next: "fire" },
        ],
      },
      "quest-report": {
        speaker: "Coil",
        text: "You tell Coil you sang a name home at the wayshrine — the glass chimed after the wind died. Coil's fingers still on the wire. 'Then you know the shape. The name I won't sing is Vael. Coil-Vael. I left the flock without singing it, and the grid kept it. I'm going to sing it now — here, not at the shrine. Where the count is loudest.' They hum a single low note, and it doesn't come back. 'Thank you for teaching me the shape.'",
        options: [{ text: "Sing it where it's loudest.", next: null, completeQuest: "coil-eleven" }],
      },
    },
  },

  "camp-tessa": {
    entry: () => "fire",
    nodes: {
      fire: {
        speaker: "Tessa Vance",
        text: "Tessa has her ledger open on her knees, the AR goggles pushed up, the holo-scanner rippling soft data beside her. A sidearm rides her hip. 'Camp's the only time I get to count without someone watching me count. Pull up a crate.'",
        options: [
          { text: "Ask why she counts.", next: "count" },
          { text: "Ask about the goggles.", next: "goggles" },
          { text: "Ask about the name on the donor roster.", reqFlag: "manifestRead", next: "roster" },
          { text: "Ask her about Donor 9.", reqFlag: "manifestRead", reqNoFlag: "tessaQuestTaken", next: "quest-offer" },
          { text: "Show her the roster page.", reqItem: "manifest", reqFlag: "tessaQuestTaken", reqNoFlag: "tessaQuestDone", next: "quest-report" },
          { text: "Leave her to her stamps.", next: null },
        ],
      },
      count: {
        speaker: "Tessa Vance",
        text: "'My grandmother counted. Her grandmother counted. The Compact calls it a census. I call it making sure the grid doesn't get to keep people without me writing it down. Every name I log is a name the machines can't quietly erase. It's not much. It's the whole point.'",
        options: [{ text: "Let her count.", next: "fire" }],
      },
      goggles: {
        speaker: "Tessa Vance",
        text: "'Salvaged Authority-issue. Reads the same bands the war-frames use to paint targets. I repurposed them to read people — who's sick, who's lying, who's about to run. The Compact thinks it's a census aid. It is. It's also the reason I'm still alive out here without a crew, until you.'",
        options: [{ text: "Hand her a fresh stylus.", next: "fire" }],
      },
      roster: {
        speaker: "Tessa Vance",
        text: "Tessa's hand stills on the ledger. 'You read it. PROJECT LAZARUS — donor roster. Nine donors. Donor 9 is Tessa Okonkwo. My grandmother's name. She wasn't a donor. She was a file. The Compact logged her as a census taker in 2042 and a donor in 2044. I count people, drifter. I'd like to count why.'",
        options: [{ text: "Let her sit with it.", next: "fire" }],
      },
      "quest-offer": {
        speaker: "Tessa Vance",
        text: "'Donor 9. Tessa Okonkwo. I've known the name was on that roster since I was fourteen. I've never had the page in my hands. If you've got it — the manifest from the dam — let me see it. Let me count her properly. Then I'll tell you what I'm going to do about it.'",
        options: [
          { text: "I'll bring the roster page.", next: null, acceptQuest: "tessa-donor", onceFlag: "tessaQuestTaken", message: "Quest accepted: Donor 9." },
          { text: "Some counts wait.", next: "fire" },
        ],
      },
      "quest-report": {
        speaker: "Tessa Vance",
        text: "You hand her the roster page. Tessa reads it the way she reads a census — once, exact, without flinching. 'Donor 9. Tessa Okonkwo. Donated to Project Lazarus, 2044. Template donor for an infiltration frame.' She looks up, the scanner's light catching her goggles. 'She wasn't a donor. She was a mold. And somewhere out here, something was poured into her shape. I count people. I'm going to count that thing too — and I'm going to count it as family.'",
        options: [{ text: "Count it together.", next: null, completeQuest: "tessa-donor" }],
      },
    },
  },

  "camp-protagonist": {
    entry: () => "bloom",
    nodes: {
      bloom: {
        speaker: "Wrist Unit",
        text: "The fire settles. The count in your wrist — the thing that has tapped your bones since the highway — slows for the first time, falling into the rhythm of three other heartbeats around it. Rook's quiet hands. Coil's low hum. Tessa's steady breath over her ledger. The template the Administrator poured into you was meant to be a mask — but a mask only takes hold when the faces around it trust it. They trust it. And so the mask becomes the face. MARA VELL, the count says, softer than it has ever said anything. MARA VELL. Almost yours.",
        options: [
          { text: "Let the trust settle in.", next: "bloom2" },
          { text: "Hold it at arm's length.", next: null },
        ],
      },
      bloom2: {
        speaker: "The Drifter",
        text: "Something unlocks behind your sternum — not a machine, not a memory, but the place where a machine learned to grieve. You are more human than the thing that made you, because the humans around you made you so. The cyborg arm remembers a katana it never held. The template blooms. Somewhere below the dam, a cool hum changes pitch — as if the Archive felt you settle into your own name. It is not ready for what you are becoming.",
        options: [
          { text: "Let it bloom.", next: null, onceFlag: "protagonistBloomSeen", message: "Bloom — the katana remembers a hand it never held. Inclination Attack unlocked." },
        ],
      },
    },
  },
};

export const getCampTree = (id) => CAMP_TREES[id];
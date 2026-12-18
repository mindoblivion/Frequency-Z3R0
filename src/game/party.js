// Party data — the player's roster entry and recruitable companions.
// Pure data, no UI. Each character follows the existing Grit/Guile/Focus
// stat pattern; the `ability` blurb mirrors their combat special from
// game/abilities.js (names/descriptions only — the engine owns the numbers).
export const PARTY_LIMIT = 4;

export const CHARACTERS = {
  player: {
    id: "player",
    name: "The Drifter",
    role: "Drifter — Subject 7",
    stats: { grit: 6, guile: 4, focus: 5 },
    maxHp: 100,
    ability: {
      name: "Sledge",
      description: "Grit-gated heavy arc (Grit 5, 2 AP): slow windup, wide timing band, crushing damage that builds Break fast.",
    },
    required: true,
  },
  tessa: {
    id: "tessa",
    name: "Tessa Vance",
    role: "Compact — census clerk",
    stats: { grit: 4, guile: 6, focus: 5 },
    maxHp: 80,
    ability: {
      name: "Spot Weakness",
      description: "Marks the target with the census scanner: the crew's next attack lands on a wider timing band and builds far more Break. 1 AP.",
    },
  },
  coil: {
    id: "coil",
    name: "Coil",
    role: "Rust Choir — wire-singer",
    stats: { grit: 3, guile: 5, focus: 7 },
    maxHp: 70,
    ability: {
      name: "Static Flurry",
      description: "Three rapid dagger cuts — one press each in quick, narrow timing bands. Cheap, fast, fills Break fast. 1 AP.",
    },
  },
  rook: {
    id: "rook",
    name: "Rook",
    role: "Free Company — wire operator",
    stats: { grit: 6, guile: 4, focus: 4 },
    maxHp: 90,
    ability: {
      name: "Wreckball",
      description: "Chained wreck-ball on a heavy pole — the crew's biggest single hit. Longest windup, widest band. 3 AP.",
    },
  },
};

export const getCharacter = (id) => CHARACTERS[id];
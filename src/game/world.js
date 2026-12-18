// World data: a single dead-reservoir valley — ruined dam, cracked highway,
// bunker entrance. Landmarks, scatter props, colliders and interactables.
export const ZONES = {
  reservoir: {
    id: "reservoir",
    name: "Dry Reservoir Valley",
    groundColor: "#988878",
    skyColor: "#c0a070",
    subtitle: "Perimeter of the dead reservoir",
    bounds: 62,
    spawn: { x: 0, z: 34 },
    colliders: [
      // dam wall front
      { x: -27, z: -40.2, r: 4.8 },
      { x: -18, z: -40.2, r: 4.8 },
      { x: -9, z: -40.2, r: 4.8 },
      { x: 0, z: -40.2, r: 4.8 },
      { x: 9, z: -40.2, r: 4.8 },
      { x: 18, z: -40.2, r: 4.8 },
      { x: 27, z: -40.2, r: 4.8 },
      // dam-side ruins and wreck
      { x: -14, z: -32, r: 2 },
      { x: 10, z: -33, r: 2 },
      { x: 14, z: -30, r: 3 },
      // bunker mouth
      { x: 46, z: -22, r: 5.5 },
      // antenna mast
      { x: 52, z: -14, r: 1.2 },
      // wrecks on and near the highway
      { x: -22, z: 10.5, r: 3 },
      { x: -38, z: 15, r: 3 },
      // radio camp shack
      { x: -42, z: 22, r: 3.5 },
      // big rocks
      { x: -16, z: -20, r: 2.2 },
      { x: 20, z: 28, r: 2.4 },
      { x: 28, z: -30, r: 1.4 },
      { x: -30, z: -12, r: 1.4 },
      { x: -52, z: -30, r: 1.4 },
    ],
    props: [
      { kind: "dam", x: 0, z: -46 },
      { kind: "highway", x: 0, z: 10 },
      { kind: "bunker", x: 46, z: -22, rot: -Math.PI / 2 },
      { kind: "antenna", x: 52, z: -14 },
      // dam ruins
      { kind: "ruinWall", x: -14, z: -32, rot: 0.2 },
      { kind: "ruinWall", x: 10, z: -33, rot: 1.4 },
      { kind: "wreck", x: 14, z: -30, rot: -1.1 },
      // radio camp, west
      { kind: "shack", x: -42, z: 22, rot: 0.8 },
      { kind: "wreck", x: -38, z: 15, rot: 0.5 },
      { kind: "campfire", x: -34, z: 20 },
      { kind: "crate", x: -33, z: 16 },
      { kind: "barrel", x: -31.5, z: 17 },
      // highway wreck + debris
      { kind: "wreck", x: -22, z: 10.5, rot: 0.3 },
      { kind: "crate", x: 2, z: 6.5, rot: 0.7 },
      { kind: "barrel", x: 5, z: 16 },
      // scattered rocks and cacti
      { kind: "rock", x: -16, z: -20, scale: 1.3 },
      { kind: "rock", x: 20, z: 28, scale: 1.5 },
      { kind: "rock", x: 28, z: -30 },
      { kind: "rock", x: -30, z: -12 },
      { kind: "rock", x: 44, z: 30 },
      { kind: "rock", x: -52, z: -30 },
      { kind: "rock", x: 12, z: 44, scale: 1.2 },
      { kind: "rock", x: -10, z: 46, scale: 1.1 },
      { kind: "cactus", x: 24, z: 34 },
      { kind: "cactus", x: -24, z: 30 },
      { kind: "cactus", x: 18, z: -8 },
      { kind: "cactus", x: -20, z: -2 },
      { kind: "cactus", x: 34, z: 12 },
      { kind: "cactus", x: -52, z: 8 },
    ],
    interactables: [
      {
        id: "dam-terminal",
        type: "terminal",
        x: -8,
        z: -34,
        label: "Dam control terminal",
        text: "RESERVOIR AUTHORITY NODE 4 — STATUS: OFFLINE. GRID UPLINK: SEVERED 204 DAYS AGO. BUNKER GATE OVERRIDE: REVOKED. COMPACT OCCUPANCY: TOLERATED. HAVE A PRODUCTIVE DAY.",
      },
      { id: "bunker-gate", type: "gate", x: 40, z: -22, label: "Sealed bunker blast gate" },
      { id: "crash-body", type: "body", x: 6, z: 14, label: "Dead scavenger" },
      { id: "camp-radio", type: "radio", x: -36, z: 19, label: "Battered field radio" },
      { id: "camp-shrine", type: "shrine", x: -31, z: 23, rot: 0.6, label: "Choir wayshrine" },
      { id: "deep-archive", type: "terminal", x: 44, z: -27, rot: Math.PI, label: "Deep Archive terminal" },
      { id: "dam-manifest", type: "note", x: -12, z: -30, rot: 0.4, label: "Wedged clipboard" },
      { id: "tessa", type: "npc", x: -6, z: -26, rot: 0.8, label: "Compact census clerk" },
      { id: "coil", type: "npc", x: -38, z: 27, rot: -0.5, label: "Rust Choir wire-singer" },
      { id: "exit-drygulch", type: "sign", x: 56, z: 12, rot: -0.3, label: "Highway east — the Wastes" },
    ],
  },

  dryGulch: {
    id: "dryGulch",
    name: "Dry Gulch",
    groundColor: "#8a7a62",
    skyColor: "#b08860",
    subtitle: "The last free settlement",
    bounds: 40,
    spawn: { x: 0, z: 30 },
    colliders: [
      // Company row (west)
      { x: -14, z: 6, r: 2.6 },
      { x: -14, z: -4, r: 2.6 },
      // storage shed building (north-center)
      { x: 4, z: -12, r: 2.6 },
      // bar + store (east)
      { x: 14, z: 6, r: 2.6 },
      { x: 16, z: -4, r: 2.6 },
      // Company wire relay
      { x: -20, z: -10, r: 1.2 },
      // wreck on the road in
      { x: 2, z: 20, r: 3 },
      // rocks
      { x: -24, z: 14, r: 1.4 },
      { x: 22, z: 18, r: 1.2 },
      { x: -6, z: -22, r: 1.6 },
      { x: 26, z: -18, r: 1.3 },
    ],
    props: [
      // Company row
      { kind: "shack", x: -14, z: 6, rot: 0.15 },
      { kind: "shack", x: -14, z: -4, rot: -0.1 },
      // storage shed building
      { kind: "shack", x: 4, z: -12, rot: 0 },
      // the Cactus Bar
      { kind: "shack", x: 14, z: 6, rot: -0.3 },
      // quartermaster's store
      { kind: "shack", x: 16, z: -4, rot: 0.4 },
      // Company wire relay
      { kind: "antenna", x: -20, z: -10 },
      // town square
      { kind: "campfire", x: 0, z: 2 },
      { kind: "crate", x: 3, z: -1, rot: 0.4 },
      { kind: "crate", x: 4.5, z: 0, rot: 0.9 },
      { kind: "barrel", x: -3, z: 5 },
      { kind: "barrel", x: -4, z: 4 },
      // road wreck and scrub
      { kind: "wreck", x: 2, z: 20, rot: 0.9 },
      { kind: "rock", x: -24, z: 14, scale: 1.2 },
      { kind: "rock", x: 22, z: 18 },
      { kind: "rock", x: -6, z: -22, scale: 1.4 },
      { kind: "rock", x: 26, z: -18 },
      { kind: "cactus", x: -8, z: 16 },
      { kind: "cactus", x: 10, z: 14 },
      { kind: "cactus", x: -18, z: 2 },
      { kind: "cactus", x: 20, z: -14 },
      { kind: "ruinWall", x: -10, z: -18, rot: 0.8 },
    ],
    interactables: [
      { id: "exit-reservoir", type: "sign", x: 0, z: 25, rot: 0.2, label: "Highway west — the Wastes" },
      { id: "town-board", type: "board", x: -3, z: 3, rot: 0.6, label: "Settlement bulletin board" },
      { id: "town-bar", type: "npc", x: 12, z: 4.5, rot: -0.5, label: "The Cactus Bar" },
      { id: "fc-quartermaster", type: "npc", x: 13.5, z: -1.5, rot: 0.6, label: "Company quartermaster" },
      { id: "fc-shed", type: "gate", x: 4, z: -10, rot: Math.PI, label: "Locked storage shed" },
    ],
  },

  quietStretch: {
    id: "quietStretch",
    name: "The Quiet Stretch",
    groundColor: "#6e7a4e",
    skyColor: "#98906a",
    subtitle: "An irradiated runoff ravine between the valley and Dry Gulch",
    bounds: 30,
    spawn: { x: -14, z: 0 },
    colliders: [
      // canyon walls — north
      { x: -20, z: -9, r: 2.6 },
      { x: -10, z: -10, r: 2.6 },
      { x: 0, z: -9, r: 2.6 },
      { x: 10, z: -10, r: 2.6 },
      { x: 20, z: -9, r: 2.6 },
      // canyon walls — south
      { x: -20, z: 9, r: 2.6 },
      { x: -10, z: 10, r: 2.6 },
      { x: 0, z: 9, r: 2.6 },
      { x: 10, z: 10, r: 2.6 },
      { x: 20, z: 9, r: 2.6 },
      // scattered scree in the channel
      { x: -12, z: 0, r: 1.4 },
      { x: 12, z: -2, r: 1.4 },
      { x: 6, z: 3, r: 1.2 },
    ],
    props: [
      // canyon walls (tall rocks)
      { kind: "rock", x: -20, z: -9, scale: 2.2 },
      { kind: "rock", x: -10, z: -10, scale: 2.4 },
      { kind: "rock", x: 0, z: -9, scale: 2.2 },
      { kind: "rock", x: 10, z: -10, scale: 2.4 },
      { kind: "rock", x: 20, z: -9, scale: 2.2 },
      { kind: "rock", x: -20, z: 9, scale: 2.2 },
      { kind: "rock", x: -10, z: 10, scale: 2.4 },
      { kind: "rock", x: 0, z: 9, scale: 2.2 },
      { kind: "rock", x: 10, z: 10, scale: 2.4 },
      { kind: "rock", x: 20, z: 9, scale: 2.2 },
      // loose scree
      { kind: "rock", x: -12, z: 0, scale: 1.1 },
      { kind: "rock", x: 12, z: -2, scale: 1.1 },
      { kind: "rock", x: 6, z: 3, scale: 1.0 },
      // wreckage + debris
      { kind: "wreck", x: -4, z: 3, rot: 0.6 },
      { kind: "barrel", x: -6, z: -3 },
      { kind: "crate", x: 4, z: -4, rot: 0.4 },
      { kind: "barrel", x: 14, z: 4 },
      // dead scrub
      { kind: "cactus", x: -16, z: 2 },
      { kind: "cactus", x: 8, z: -5 },
      { kind: "cactus", x: 16, z: 3 },
    ],
    interactables: [
      { id: "ravine-warning", type: "sign", x: -22, z: 0, rot: 0.3, label: "Hazard sign" },
      { id: "ravine-corpse", type: "body", x: 8, z: 4, rot: 0.2, label: "Fallen researcher" },
      { id: "ravine-exit-east", type: "sign", x: 24, z: 0, rot: -0.3, label: "Ravine east — the Wastes" },
    ],
  },

  overworld: {
    id: "overworld",
    name: "The Wastes",
    groundColor: "#b29868",
    skyColor: "#c8a878",
    subtitle: "The dead land between the regions",
    bounds: 90,
    spawn: { x: -68, z: 0 },
    colliders: [
      { x: -30, z: 20, r: 3 },
      { x: -20, z: 25, r: 2.5 },
      { x: 25, z: -15, r: 3 },
      { x: 40, z: 20, r: 2.5 },
      { x: -50, z: -25, r: 2.5 },
      { x: 10, z: 30, r: 2 },
      { x: -15, z: -10, r: 2 },
      { x: 55, z: -25, r: 2.5 },
      { x: -65, z: 15, r: 2 },
      { x: 65, z: 15, r: 2 },
    ],
    props: [
      { kind: "ruinWall", x: -30, z: 20, rot: 0.3 },
      { kind: "ruinWall", x: -20, z: 25, rot: 1.2 },
      { kind: "ruinWall", x: 25, z: -15, rot: 0.8 },
      { kind: "ruinWall", x: 40, z: 20, rot: -0.4 },
      { kind: "ruinWall", x: -50, z: -25, rot: 0.6 },
      { kind: "shack", x: 10, z: 30, rot: 0.2 },
      { kind: "shack", x: -15, z: -10, rot: 1.5 },
      { kind: "wreck", x: 55, z: -25, rot: 0.5 },
      { kind: "wreck", x: -65, z: 15, rot: -0.8 },
      { kind: "wreck", x: 65, z: 15, rot: 0.3 },
      { kind: "rock", x: -40, z: -5, scale: 2.2 },
      { kind: "rock", x: 30, z: 10, scale: 2.0 },
      { kind: "rock", x: -10, z: 40, scale: 1.8 },
      { kind: "rock", x: 20, z: -40, scale: 2.2 },
      { kind: "rock", x: -60, z: 30, scale: 1.6 },
      { kind: "rock", x: 60, z: -40, scale: 1.8 },
      { kind: "rock", x: -25, z: -30, scale: 1.5 },
      { kind: "rock", x: 45, z: 40, scale: 1.6 },
      { kind: "cactus", x: -45, z: 10 },
      { kind: "cactus", x: 35, z: -5 },
      { kind: "cactus", x: -5, z: 25 },
      { kind: "cactus", x: 15, z: -25 },
      { kind: "cactus", x: 50, z: 5 },
      { kind: "cactus", x: -55, z: -10 },
      { kind: "cactus", x: -70, z: 20 },
      { kind: "cactus", x: 70, z: -20 },
    ],
    interactables: [],
  },
};

// Region entrances in the overworld. Walking into an unlocked entrance loads
// that region; a gated entrance stays visibly blocked until its flag is set.
// Reuses existing flags — e.g. the Quiet Stretch entrance is gated by
// manifestRead, the same flag that previously gated the in-zone ravine sign.
export const OVERWORLD_ENTRANCES = [
  { id: "enter-reservoir", region: "reservoir", label: "Dry Reservoir Valley", x: -78, z: 0, spawn: { x: 30, z: 20 }, gate: null },
  { id: "enter-quietstretch", region: "quietStretch", label: "The Quiet Stretch", x: 0, z: -40, spawn: { x: -14, z: 0 }, gate: "manifestRead" },
  { id: "enter-drygulch", region: "dryGulch", label: "Dry Gulch", x: 78, z: 0, spawn: { x: 0, z: 5 }, gate: null },
];

// Flag checkpoints — save points, fast-travel stations, and upgrade hubs.
// One per region plus two along the overworld. Activation is stored as a flag
// keyed by the flag id (state.flags[id]); fast travel is only allowed to
// activated flags. Positions double as fast-travel destinations.
export const FLAGS = [
  { id: "flag-reservoir", label: "Reservoir Flag", zone: "reservoir", x: 10, z: 0, rot: 0 },
  { id: "flag-drygulch", label: "Dry Gulch Flag", zone: "dryGulch", x: 0, z: 5, rot: 0 },
  { id: "flag-quietstretch", label: "Ravine Flag", zone: "quietStretch", x: -18, z: 4, rot: 0 },
  { id: "flag-wastes-west", label: "Wastes West Flag", zone: "overworld", x: -35, z: 0, rot: 0 },
  { id: "flag-wastes-east", label: "Wastes East Flag", zone: "overworld", x: 40, z: 0, rot: 0 },
];
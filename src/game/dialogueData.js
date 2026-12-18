// Dialogue trees for the prototype's interactables. Pure data + entry
// selectors — no UI, no rendering. Future phases (quests, combat outcomes)
// can add trees or write reputation effects into the same store.
//
// Node shape: { speaker, text, options: [...] }
// Option shape: { text, next: nodeId | null, req?: { stat | survival | rep },
//                 rep?: { faction: delta }, onceFlag?, reqFlag?, reqNoFlag?,
//                 acceptQuest?, completeQuest?: string | string[], ending?,
//                 survival?, message? }

export const DIALOGUES = {
  "dam-terminal": {
    entry: (s) => (s.reputation.compact >= 20 ? "loyal" : s.reputation.compact <= -20 ? "hostile" : "neutral"),
    nodes: {
      neutral: {
        speaker: "Compact Field Node 4",
        text: "The screen stutters awake behind a wall of sandbags — salvaged Authority hardware, still speaking in its dead master's voice. 'UNREGISTERED PERSON DETECTED. CLEARANCE: UNRATED. STATE YOUR PURPOSE AT COMPACT FIELD NODE 4.'",
        options: [
          { text: "Report for a work assignment.", next: "assign", rep: { compact: 4 } },
          { text: "Volunteer for a census errand.", next: "census-offer" },
          { text: "Report the journal's count from the highway.", reqFlag: ["compactCensusTaken", "journalRead"], next: "census-report" },
          { text: "Ask about the Administrator.", next: "admin" },
          { text: "Stare down the camera in silence.", req: { stat: "focus", value: 5 }, next: "silence" },
          { text: "Beg the machine for emergency rations.", req: { survival: "hunger", value: 60 }, next: "beg" },
          { text: "Hold the wrist unit up to the screen.", reqFlag: "mainStaticStarted", reqNoFlag: "freqTerminal", next: "freq-terminal" },
          { text: "Walk away.", next: null },
        ],
      },
      assign: {
        speaker: "Compact Field Node 4",
        text: "'CONTRIBUTION LOGGED. CLEARANCE CREDIT +0.4. A SALVAGE PATROL WILL VERIFY YOUR EXISTENCE WITHIN TWO DAYS. THE COMPACT ENDURES.'",
        options: [{ text: "Leave the terminal.", next: null }],
      },
      "census-offer": {
        speaker: "Compact Field Node 4",
        text: "'DISCREPANCY: LOCAL HEAD COUNT ERROR MARGIN 11%. PERSON SUITABLE. RETRIEVE THE JOURNAL FROM THE HIGHWAY CASUALTY. CROSS-REFERENCE THE NAMES. REPORT.'",
        options: [
          { text: "Accept the errand.", next: null, acceptQuest: "compact-census", onceFlag: "compactCensusTaken", rep: { compact: 3 }, message: "Quest accepted: The Count Must Be Right. Compact clearance credit +3." },
          { text: "Decline the machine's errands.", next: null },
        ],
      },
      "census-report": {
        speaker: "Compact Field Node 4",
        text: "'...COUNT IRREGULARITY CONFIRMED. SIX NAMES ON THE CENSUS HAVE NO GRAVES. LOGGED. CLEARANCE CREDIT: SIGNIFICANT. THE COMPACT SEES ITS OWN.'",
        options: [{ text: "Take your leave.", next: null, completeQuest: "compact-census" }],
      },
      admin: {
        speaker: "Compact Field Node 4",
        text: "'THE ADMINISTRATOR DIRECTS THE MACHINES. THE ADMINISTRATOR IS THE REASON THE COMPACT EXISTS. THE ADMINISTRATOR IS NOT AVAILABLE TO UNRATED PERSONS. DO NOT ASK AGAIN.' The screen holds your reflection a beat too long.",
        options: [
          { text: "Ask anyway.", next: "press" },
          { text: "Curse the machine.", next: "curse", rep: { compact: -6 } },
          { text: "Leave it.", next: null },
        ],
      },
      press: {
        speaker: "Compact Field Node 4",
        text: "'QUERY REJECTED. QUERY REJECTED. QUERY... RETAINED. ANNOTATED: PERSON EXHIBITS PERSISTENCE. COUNTER-INTELLIGENCE WILL BE NOTIFIED.'",
        options: [{ text: "Back away slowly.", next: null }],
      },
      curse: {
        speaker: "Compact Field Node 4",
        text: "'SENTIMENT ANALYSIS: HOSTILE. CLEARANCE ADJUSTED. REMINDER: THE DAM HELD AGAINST THE MACHINES. EVEN FOR YOU.'",
        options: [{ text: "Walk away.", next: null }],
      },
      beg: {
        speaker: "Compact Field Node 4",
        text: "'CALORIE DEFICIT DETECTED. EMERGENCY RATION RELEASED. NOTE: RATIONS ARE LOGGED. THE COMPACT COLLECTS FAVORS.' A dusty bar slides from the slot. It tastes like drywall and standing orders.",
        options: [{ text: "Eat the ration and go.", next: null, survival: [-18, 0], rep: { compact: 1 } }],
      },
      silence: {
        speaker: "Compact Field Node 4",
        text: "The camera whirs, refocuses. 'SOCIAL READ: NONE. FILE ANNOTATED: ANOMALOUS PASSIVITY. THE WATCH OFFICER REVIEWS ANOMALIES.'",
        options: [{ text: "Leave the terminal.", next: null }],
      },
      loyal: {
        speaker: "Compact Field Node 4",
        text: "'WELCOME, RATED PERSON. CONDUCT: ADMIRABLE. THE COMPACT NOTICES YOUR STEADINESS. WATER CREDIT RELEASED TO GULCH DISPENSARY: 0.8 UNITS.'",
        options: [
          { text: "Request a work assignment.", next: "assign", rep: { compact: 2 } },
          { text: "Volunteer for a census errand.", next: "census-offer" },
          { text: "Report the journal's count from the highway.", reqFlag: ["compactCensusTaken", "journalRead"], next: "census-report" },
          { text: "Ask about the Administrator.", next: "admin" },
          { text: "Hold the wrist unit up to the screen.", reqFlag: "mainStaticStarted", reqNoFlag: "freqTerminal", next: "freq-terminal" },
          { text: "Leave.", next: null },
        ],
      },
      hostile: {
        speaker: "Compact Field Node 4",
        text: "'UNRATED DESERTER. YOUR CONDUCT SCORE IS DISAPPOINTING. RATION PRIVILEGES SUSPENDED. THE DAM DOES NOT FORGET, AND NEITHER DO WE.'",
        options: [
          { text: "Report for a work assignment anyway.", next: "assign", rep: { compact: 4 } },
          { text: "Hold the wrist unit up to the screen.", reqFlag: "mainStaticStarted", reqNoFlag: "freqTerminal", next: "freq-terminal" },
          { text: "Walk away.", next: null },
        ],
      },
      "freq-terminal": {
        speaker: "Wrist Unit",
        text: "You press the wrist unit to Node 4's screen. Behind the requisition chatter, the static resolves for three seconds into a single carrier wave — a slow, patient counting tone on a frequency no human band uses. The screen flickers once, almost politely, as if it recognizes the visitor.",
        options: [
          { text: "Note the tone and step back.", next: null, onceFlag: "freqTerminal", completeQuest: ["main-static", "main-threedoors"] },
        ],
      },
    },
  },

  "bunker-gate": {
    entry: (s) => (s.reputation.freeCompany >= 25 ? "allow" : "refuse"),
    nodes: {
      refuse: {
        speaker: "Free Company Gate Guard",
        text: "A guard in patchwork armor leans out of the bunker's shadow, rifle loose in her hands. 'That's far enough, stranger. Company salvage sleeps behind this door, and it doesn't open for nobodies.'",
        options: [
          { text: "Ask what it takes to earn a look inside.", next: "terms" },
          { text: "Offer to earn your keep on the highway.", req: { rep: { freeCompany: 0 } }, next: "highway-offer" },
          { text: "Report the highway raider is dealt with.", reqFlag: ["fcHighwayTaken", "raiderDefeated"], next: "highway-report" },
          { text: "Flash a scrap of official-looking salvage.", req: { stat: "guile", value: 5 }, next: "fasttalk" },
          { text: "Hold the wrist unit to the keypad.", reqFlag: "mainStaticStarted", reqNoFlag: "freqGate", next: "freq-gate" },
          { text: "Show her the subject roster page.", reqItem: "manifest", reqNoFlag: "showedRoster", next: "roster-show" },
          { text: "Mock the Free Company and their rusty kingdom.", next: null, rep: { freeCompany: -8 }, message: "The guard spits. 'Enjoy the sun, rat.'" },
          { text: "Back off.", next: null },
        ],
      },
      "highway-offer": {
        speaker: "Free Company Gate Guard",
        text: "'Finally, somebody with a spine. There's a raider camping the wreck on the old highway, shaking down anyone who walks the valley floor. Put him down, come back, and the Company will remember your name for the right reasons.'",
        options: [
          { text: "Consider it done.", next: null, acceptQuest: "free-company-highway", onceFlag: "fcHighwayTaken", rep: { freeCompany: 3 }, message: "Quest accepted: Clear the Highway. The Company warms to you." },
          { text: "Too rich for your blood.", next: null },
        ],
      },
      "highway-report": {
        speaker: "Free Company Gate Guard",
        text: "'Dead already? Huh. You're quicker than you look.' She punches something into her wrist-pad. 'Company owes you one. Out here, that's worth more than water.'",
        options: [{ text: "Nod and head out.", next: null, completeQuest: "free-company-highway" }],
      },
      terms: {
        speaker: "Free Company Gate Guard",
        text: "'Simple math. Bring the Company something worth opening for — Compact clearance codes, Choir uplink keys, or a full water tank. Or dig up good salvage and don't die doing it. Your call.'",
        options: [{ text: "Noted. Back off.", next: null }],
      },
      fasttalk: {
        speaker: "Free Company Gate Guard",
        text: "Her eyes flick to the stamped plate in your hand. '...Dispatch tags those with a C-prefix. Hm.' She almost smiles. 'Get gone before I check it twice.'",
        options: [{ text: "Back away, grinning.", next: null, rep: { freeCompany: 3 } }],
      },
      allow: {
        speaker: "Free Company Gate Guard",
        text: "'Well, well — a friendly face.' She thumbs the keypad and the blast gate shudders on its rails. 'Company's business is your business, friend. Mind the third step, it's a liability claim waiting to happen.'",
        options: [
          { text: "Report the highway raider is dealt with.", reqFlag: ["fcHighwayTaken", "raiderDefeated"], next: "highway-report" },
          { text: "Hold the wrist unit to the keypad.", reqFlag: "mainStaticStarted", reqNoFlag: "freqGate", next: "freq-gate" },
          { text: "Show her the subject roster page.", reqItem: "manifest", reqNoFlag: "showedRoster", next: "roster-show" },
          {
            text: "Step inside.",
            next: null,
            message: "The blast gate grinds open onto a dark loading bay. [This interior unlocks in a later phase.]",
          },
        ],
      },
      "roster-show": {
        speaker: "Free Company Gate Guard",
        text: "She turns the page over twice. 'Pre-blackout Authority paper — donor lists are trouble paper. Company pays good scrip for the regular kind. But this one's got names on it I wouldn't sell, and yours isn't on it, is it? That's the point, isn't it.' She hands it back, careful not to touch the print more than she has to.",
        options: [{ text: "Pocket it again.", next: null, onceFlag: "showedRoster", rep: { freeCompany: 4 } }],
      },
      "freq-gate": {
        speaker: "Wrist Unit",
        text: "Held against the blast gate's keypad, the unit's static syncs with the dead speaker grille — the same counting tone, older than the Company's paint. The guard doesn't hear it. Something on the other side of the gate does.",
        options: [
          { text: "Pull the unit away slowly.", next: null, onceFlag: "freqGate", completeQuest: ["main-static", "main-threedoors"] },
        ],
      },
    },
  },

  "crash-body": {
    entry: () => "found",
    nodes: {
      found: {
        speaker: "Scavenger's Journal",
        text: "You kneel. Days dead, but the journal beneath the coat is bone-dry: 'Day 6 at the crack. The Choir says the count at the dam is wrong — that something is buried under the reservoir and the machines have always known. I'm going to look. If I don't come back, tell Marla the fire was her fault, and I forgive her.' The last page is torn out.",
        options: [
          { text: "Take the cuff-counter and journal.", next: "taken", onceFlag: "journalRead", item: ["cuffcounter", "journal"] },
          { text: "Leave everything as it lies.", next: null, message: "You leave the dead their privacy. The wind takes a loose page." },
        ],
      },
      taken: {
        speaker: "Scavenger's Journal",
        text: "The rusted cuff-counter ticks against your wrist — still counting something. Whatever it measures, you'd rather know than not.",
        options: [{ text: "Stand up.", next: null }],
      },
    },
  },

  "camp-radio": {
    entry: () => "signal",
    nodes: {
      signal: {
        speaker: "Rust Choir Broadcast",
        text: "You thumb the dial. Static peels away, and a warm, crackling voice settles over the camp: '...and the flock is counted in their sleep, drifters. The Administrator remembers every name the grid took. Bring your thirst to the bazaar, and we will sing you a place by its fire...'",
        options: [
          { text: "Keep listening to the end of the hymn.", next: "hymn", rep: { rustChoir: 3 }, onceFlag: "radioHeard" },
          { text: "Offer to carry the hymn for the Choir.", next: "choir-offer" },
          { text: "Plead into the broadcast for help.", req: { survival: "hunger", value: 60 }, next: "plea" },
          { text: "Tune past the Choir, toward the wrist unit's tone.", reqFlag: "mainStaticStarted", reqNoFlag: "freqRadio", next: "freq-radio" },
          { text: "Switch it off.", next: null },
        ],
      },
      "choir-offer": {
        speaker: "Rust Choir Broadcast",
        text: "'A NEW VOICE, WILLING. THE FLOCK GROWS. LISTEN, DRIFTER: SIX NAMES THE ADMINISTRATOR'S LEDGERS ERASED STILL HAUNT THE OLD CENSUS. FIND THEM IN THE HIGHWAY CASUALTY'S BOOK, AND SING THEM HOME AT OUR WAYSHRINE.'",
        options: [
          { text: "Accept the charge.", next: null, acceptQuest: "choir-names", onceFlag: "choirNamesTaken", rep: { rustChoir: 3 }, message: "Quest accepted: Sing the Missing Names. The flock welcomes your voice." },
          { text: "Not your singer.", next: null },
        ],
      },
      plea: {
        speaker: "Rust Choir Broadcast",
        text: "You key the mic and your voice cracks into the static. The hymn stops. A long pause, then: '...the flock hears. The flock provides.' By first light, someone has left a sealed can at the camp's edge.",
        options: [{ text: "Take the can with thanks.", next: null, survival: [-15, 0], rep: { rustChoir: 2 } }],
      },
      hymn: {
        speaker: "Rust Choir Broadcast",
        text: "You stay until the hymn's last note. Somewhere out west, people are singing to the thing that owns the sky, and for a moment the valley doesn't feel empty. The Choir marks a new name in the margins.",
        options: [{ text: "Sit back against the crate.", next: null }],
      },
      "freq-radio": {
        speaker: "Wrist Unit",
        text: "The radio's needle drifts on its own — past the Choir's warm band, down into a dead channel — and for one held breath the wrist unit and the broadcast speak the same tone. Count. Count. Count. Then the hymn swallows it again, and the needle swings back like it saw something.",
        options: [
          { text: "Let the dial rest where it wants.", next: null, onceFlag: "freqRadio", completeQuest: ["main-static", "main-threedoors"] },
        ],
      },
    },
  },

  "camp-shrine": {
    entry: () => "idle",
    nodes: {
      idle: {
        speaker: "Choir Wayshrine",
        text: "A leaning cairn strung with bottle-glass and copper wire, humming faintly when the wind crosses it. A brass plate reads: LEAVE A NAME. THE GRID DOES NOT GET TO KEEP THEM.",
        options: [
          { text: "Sing the names from the journal.", reqFlag: ["choirNamesTaken", "journalRead"], next: "sung" },
          { text: "Ask the shrine about the wrist unit's tone.", reqFlag: "freqAll", reqNoFlag: "freqShrine", next: "shrine-signal" },
          { text: "Leave a quiet moment.", next: null },
        ],
      },
      sung: {
        speaker: "Choir Wayshrine",
        text: "You sing until your throat is raw. The bottle-glass chimes answer — and keep chiming after the wind dies. Somewhere west, the broadcast pauses, and the warm voice says: '...welcome home, drifter.'",
        options: [{ text: "Bow your head.", next: null, completeQuest: "choir-names" }],
      },
      "shrine-signal": {
        speaker: "Choir Wayshrine",
        text: "The glass chimes shiver before you finish asking. Under the wind, barely a deacon's whisper: 'That tone has counted since before the blackout, drifter. It repeats names — THE SAME NAMES, for decades. The people the machines could not keep. It is not ours. We only sing along.'",
        options: [{ text: "Find where the names are kept.", next: null, completeQuest: "main-names" }],
      },
    },
  },

  "dam-manifest": {
    entry: (s) => (s.flags.freqShrine ? "found" : "early"),
    nodes: {
      early: {
        speaker: "Wedged Clipboard",
        text: "A clipboard wedged under a crate at the dam's foot, its pages bleached and stuck together — illegible in this light, and somehow unwilling to be read.",
        options: [{ text: "Leave it wedged.", next: null }],
      },
      found: {
        speaker: "Template Donor Roster",
        text: "The pages part like wet wings. PROJECT LAZARUS — TEMPLATE DONOR ROSTER. DONOR 3: MARA VELL. DONOR 5: OKSAN DRAEV. DONOR 9: TESSA OKONKWO. Others, struck through. None of these people were ever buried here — they were all recorded here. As you read, the wrist unit's static resolves for the first time, clear as struck glass: MARA VELL. MARA VELL. MARA VELL.",
        options: [
          { text: "Pocket the roster page.", next: null, reqNoFlag: "manifestRead", item: "manifest", completeQuest: "main-manifest" },
        ],
      },
    },
  },

  "exit-drygulch": {
    entry: () => "road",
    nodes: {
      road: {
        speaker: "Highway East",
        text: "The cracked asphalt climbs east out of the reservoir and spills into the open wastes — the dead land between the valley, Dry Gulch, and the irradiated ravines. From here you walk it on foot.",
        options: [
          { text: "Head out into the wastes.", next: null, travel: ["overworld", { x: -68, z: 0 }] },
          { text: "Stay in the valley.", next: null },
        ],
      },
    },
  },

  "exit-reservoir": {
    entry: () => "road",
    nodes: {
      road: {
        speaker: "Highway West",
        text: "The road climbs out of Dry Gulch into the open wastes — the dead land between the settlements. From here you walk it on foot.",
        options: [
          { text: "Head out into the wastes.", next: null, travel: ["overworld", { x: 68, z: 0 }] },
          { text: "Stay in town.", next: null },
        ],
      },
    },
  },

  "fc-quartermaster": {
    entry: (s) => (s.reputation.freeCompany >= 15 ? "warm" : "wary"),
    nodes: {
      wary: {
        speaker: "Company Quartermaster",
        text: "A broad woman in a welder's apron counts crate lids rather than look at you. 'Company store's open to anyone who isn't a thief. Thieves I count separately. What do you need?'",
        options: [
          { text: "Ask for supplies.", next: "stock" },
          { text: "Ask about the antenna on the ridge.", next: "wire" },
          { text: "Browse and move on.", next: null },
        ],
      },
      warm: {
        speaker: "Company Quartermaster",
        text: "'My favorite ledger entry.' She kicks a crate your way like a stool. 'Store's yours, drifter. What'll it be?'",
        options: [
          { text: "Ask for supplies.", next: "stock" },
          { text: "Ask about the antenna on the ridge.", next: "wire" },
          { text: "Move on.", next: null },
        ],
      },
      stock: {
        speaker: "Company Quartermaster",
        text: "'Rations, rad-drops, honest weights. On the Company's tab — for folk who've earned a tab.'",
        options: [
          { text: "Take a compact ration.", req: { rep: { freeCompany: 10 } }, reqNoFlag: "boughtRation", next: null, item: "ration", onceFlag: "boughtRation" },
          { text: "Take a vial of Rad-away.", req: { rep: { freeCompany: 20 } }, reqNoFlag: "boughtRadaway", next: null, item: "radaway", onceFlag: "boughtRadaway" },
          { text: "Nothing today.", next: null },
        ],
      },
      wire: {
        speaker: "Company Quartermaster",
        text: "'That relay's older than the Company's charter — we keep it because it still, mostly, works. Lately the operators swear there's a counting tone riding the dead channels, sharing bands with the war-frames' chatter. I told them to stop drinking the coolant.'",
        options: [{ text: "Nod and step away.", next: null }],
      },
    },
  },

  "town-board": {
    entry: () => "posted",
    nodes: {
      posted: {
        speaker: "Bulletin Board",
        text: "Nails and staples pin a decade of weather: PATROL ROTATIONS. WATER REQUISITION (COMPACT — CONTESTED). A wanted poster too faded to read. And one fresh sheet in Company blue: 'WIRE OPERATORS WANTED. THE DEAD CHANNELS ARE COUNTING AGAIN. ASK AT THE BAR. — Mgmt.'",
        options: [
          { text: "Take the wire notice seriously.", reqNoFlag: "mainWireTaken", next: null, acceptQuest: "main-wire", onceFlag: "mainWireTaken", message: "Quest accepted: Static in the Wires." },
          { text: "Read the water requisition notice.", next: "tithe" },
          { text: "Move along.", next: null },
        ],
      },
      tithe: {
        speaker: "Bulletin Board",
        text: "'THE COMPACT'S REQUISITION COMMITTEE CLAIMS 20% OF GULCH WATER. THE FREE COMPANY'S OFFICIAL POSITION REMAINS: COME AND MEASURE.' Underneath, someone has written in Choir-steady hand: the grid does not get to keep them.",
        options: [{ text: "Step back.", next: null }],
      },
    },
  },

  "town-bar": {
    entry: (s) => (s.flags.mainWireTaken ? "open" : "idle"),
    nodes: {
      idle: {
        speaker: "The Cactus Bar",
        text: "The Cactus Bar is a shack, six stools, and a bartender pouring something amber and legal-adjacent. 'You're new. First one's full price. What'll it be?'",
        options: [
          { text: "Ask about the counting tone on the wire.", reqFlag: "mainWireTaken", next: "tone" },
          { text: "Buy a drink and listen to the room.", next: "drink" },
          { text: "Ask about the Free Company.", next: "company" },
          { text: "Approach the wire operator in the corner booth.", reqNoRecruit: "rook", next: "rook-intro" },
          { text: "Leave the stools to the regulars.", next: null },
        ],
      },
      open: {
        speaker: "The Cactus Bar",
        text: "'The wire-notice type, eh?' The barkeep pours short and listens long. 'What's your question, drifter?'",
        options: [
          { text: "Ask about the counting tone on the wire.", next: "tone" },
          { text: "Ask about the Free Company.", next: "company" },
          { text: "Approach the wire operator in the corner booth.", reqNoRecruit: "rook", next: "rook-intro" },
          { text: "Leave the stools to the regulars.", next: null },
        ],
      },
      tone: {
        speaker: "The Barkeep",
        text: "She sets the bottle down. 'Operators call it the Old Tally. Every few years it comes back on the dead channels — a count, slow as syrup. My grandmother heard it. HER grandmother heard it, back before the blackout. It repeats names, they say. Old ones. The Company says it's a broken relay. The Choir says it's the Administrator counting what it's owed. Me? I say don't listen long.'",
        options: [
          { text: "Thank her and step out.", next: null, onceFlag: "wireHeard", completeQuest: "main-wire" },
        ],
      },
      drink: {
        speaker: "The Barkeep",
        text: "The amber stuff burns going down and steadies after. The room murmurs: patrol runners griping about requisition men, a picker swearing a watcher-drone painted her silhouette in the dust, someone humming a Choir hymn under the static of the bar radio.",
        options: [{ text: "Sip and settle up.", next: null, survival: [-5, 0] }],
      },
      company: {
        speaker: "The Barkeep",
        text: "'Charter says the Company's the oldest continuous business out here — salvage, security, and the only honest scale in the valley. The Compact calls them deserters with letterhead. The Choir calls them the ones who count wrong. Me? They pay their tab.'",
        options: [{ text: "Back to your stool.", next: null }],
      },
      "rook-intro": {
        speaker: "Rook",
        text: "In the corner booth, a lean operator in a Company-blue windbreaker rewinds copper onto a spool like it owes them money. 'You're the one the wire keeps mentioning,' they say, not looking up. 'Interesting position to be in. I rewrite relays for a living. Yours is the only signal I can't chart.'",
        options: [
          { text: "Ask what they want.", next: "rook-pitch" },
          { text: "Leave the operator to their spool.", next: null },
        ],
      },
      "rook-pitch": {
        speaker: "Rook",
        text: "'Simple: I want to chart the tone's source. The Company pays me for the relay; I want whatever's behind it. I bring patches, an honest scale, and a right hook with a maintenance record. You bring the weirdness. Fair split.'",
        options: [
          { text: "Take them on.", next: "rook-join", recruit: "rook" },
          { text: "Shake your head.", next: null },
        ],
      },
      "rook-join": {
        speaker: "Rook",
        text: "Rook drains the coffee like closing a contract, pockets the spool, and taps the table twice — Company shorthand, apparently, for 'moving out.'",
        options: [{ text: "Back to the street.", next: null }],
      },
    },
  },

  "fc-shed": {
    entry: (s) => (s.flags.shedOpened ? "inside" : "locked"),
    nodes: {
      locked: {
        speaker: "Storage Shed",
        text: "A steel shed behind the Company row, chained with a padlock the size of your fist. Stenciled: FREE COMPANY — CHARTER PROPERTY. The chain is new. The shed is not — its bones are pre-blackout poured concrete.",
        options: [
          { text: "Force the hasp with your knife.", req: { stat: "grit", value: 5 }, next: "pry" },
          { text: "Study the lock's serial plate.", req: { stat: "focus", value: 5 }, next: "serial" },
          { text: "Run the Encryption Suite on the padlock's circuit.", reqCapability: "decrypt_caches", next: "pry" },
          { text: "Leave the Company's secrets locked.", next: null },
        ],
      },
      pry: {
        speaker: "Storage Shed",
        text: "The hasp gives with a sound like a snapped tooth. Inside: no salvage. A glass case of pre-blackout corporate documents — FREE COMPANY OF THE RESERVOIR, A PRIVATE SECURITY CONTRACTOR — and beneath it, the founding client: RESERVOIR AUTHORITY MUNICIPAL SYSTEMS. The contract that put the Authority's thinking core in charge of the valley's grid. The 'free' in Free Company was a brand. They were the machines' first security guards — and they have known for one hundred fifty years what their client became.",
        options: [
          { text: "Close the case and the door behind you.", next: null, onceFlag: "shedOpened", rep: { freeCompany: -2 }, message: "What you know now, the Company has always known." },
        ],
      },
      serial: {
        speaker: "Storage Shed",
        text: "Reservoir Authority stamp, 2044. The lock is as old as the shed — and someone has re-keyed it, again and again, generation after generation. Whatever is inside, the Company has been quietly guarding it since before the blackout.",
        options: [{ text: "Step back from the lock.", next: null }],
      },
      inside: {
        speaker: "Storage Shed",
        text: "The case stands open where you left it — the founding contract, the Authority stamp, the Company's first client. The wind through the door sounds almost like a count.",
        options: [{ text: "Back to the street.", next: null }],
      },
    },
  },

  "tessa": {
    entry: (s) => (s.party?.recruited?.includes("tessa") ? "joined" : s.flags.mainStaticStarted ? "available" : "absent"),
    nodes: {
      absent: {
        speaker: "Census Desk",
        text: "A folding desk under a Compact-gray tarp. Stamp drawers locked, ledgers squared, a chalk slate reading: ON ROUNDS. BACK WHEN THE COUNT SAYS.",
        options: [{ text: "Move along.", next: null }],
      },
      available: {
        speaker: "Tessa Vance",
        text: "A woman in salvaged Compact-issue tactical gear — shoulder insignia worn to a faded ghost — copies names by lamplight, unhurried, exact. Her hair is practical, short, pulled back from her face; a pair of AR goggles rests across her forehead, one lens glowing a quiet teal. A wrist-mounted holo-scanner ripples soft data beside her ledger, and a sidearm rides her hip where most scavengers strap a blade. She looks up like she already knew you'd be standing there. 'Three machines, one tone, one week. My grandmother's ledger says that has happened exactly twice before — and both times the valley lost people to the grid. I count people, drifter. I would rather walk where you walk and count it myself.'",
        options: [
          { text: "Hear her terms.", next: "terms" },
          { text: "Leave the clerk to her ledgers.", next: null },
        ],
      },
      terms: {
        speaker: "Tessa Vance",
        text: "'Terms: I keep my stamps, my gear, and my muster reports. In exchange you get a clerk who can read any ledger in the valley and a fair hand with her sidearm. There's a name on a pre-blackout roster I pretend isn't mine. I'd like to be there when you learn why.'",
        options: [
          { text: "Welcome her to the roster.", next: null, recruit: "tessa" },
          { text: "Not yet.", next: null },
        ],
      },
      joined: {
        speaker: "Tessa Vance",
        text: "'Still counting,' she says, without looking up. 'Walk when you're ready.'",
        options: [{ text: "Nod and move on.", next: null }],
      },
    },
  },

  "coil": {
    entry: (s) =>
      s.party?.recruited?.includes("coil")
        ? "joined"
        : s.flags.freqAll
          ? "waiting"
          : s.flags.journalRead || s.flags.radioHeard
            ? "curious"
            : "humming",
    nodes: {
      humming: {
        speaker: "Wire-Singer",
        text: "A Choir adept sits cross-legged by the campfire, copper wire wound around their fingers, humming against it like a struck string. They don't look up. 'Not yet, drifter. The glass hasn't said your name.'",
        options: [{ text: "Let them hum.", next: null }],
      },
      curious: {
        speaker: "Coil",
        text: "The hum stops mid-note as you approach. One eye opens, copper wire still wound around their fingers. 'The wire whispers about you already, drifter — a dead picker's book, a full hymn at the radio, a wrist that ticks like ours. If the count wants a singer, I'd rather sing it with you than at it.'",
        options: [
          { text: "Ask what a wire-singer is good for.", next: "pitch" },
          { text: "Leave the fire to the Choir.", next: null },
        ],
      },
      waiting: {
        speaker: "Coil",
        text: "The hum stops mid-note. 'Three machines sang you the same tone — and the count under it. You heard it too; I watched your wrist. I've sung dead channels for eleven years and never heard the third count. Take me where it's loudest.'",
        options: [
          { text: "Ask what a wire-singer is good for.", next: "pitch" },
          { text: "Leave the fire to the Choir.", next: null },
        ],
      },
      pitch: {
        speaker: "Coil",
        text: "'For singing machines open and people shut. I can hold a note against the static long enough for the quick and the brave to do what the quick and brave do. The Choir will hum my absence. They hum everything.'",
        options: [
          { text: "Offer them a place in the crew.", next: null, recruit: "coil" },
          { text: "The crew stays as it is.", next: null },
        ],
      },
      joined: {
        speaker: "Coil",
        text: "'Counting,' Coil murmurs, fingers still on the wire. 'Walk when the static says.'",
        options: [{ text: "Step away from the fire.", next: null }],
      },
    },
  },

  "deep-archive": {
    entry: (s) => {
      if (s.endingPath) return "epilogue";
      if (s.flags.archiveOpened) return "choice";
      if (s.reputation.compact >= 60) return "official";
      if (s.stats.guile >= 5) return "spoofed";
      if (s.stats.focus >= 5) return "bypassed";
      if (s.flags.manifestRead) return "manifest";
      return "denied";
    },
    nodes: {
      denied: {
        speaker: "Deep Archive",
        text: "A second terminal sleeps in the blast gate's shadow, its wafer-reader blinking red: DEEP ARCHIVE — AUTHORIZED COMPACT PERSONNEL. The lock hums, patient as the dead grid above it.",
        options: [{ text: "Step back from the dark.", next: null }],
      },
      official: {
        speaker: "Deep Archive",
        text: "The reader blinks green before your hand touches it. 'RATED PERSON. THE COMPACT HAS CLEARED YOU. THE ARCHIVE REMEMBERS EVERYONE; TONIGHT IT REMEMBERS YOU.'",
        options: [{ text: "Open the record.", next: "reveal", onceFlag: "archiveOpened" }],
      },
      spoofed: {
        speaker: "Deep Archive",
        text: "You strip a dispatch plate from your pocket, breathe on the reader, and recite a stamp-code you once watched a patrol officer fumble for two minutes. The lock clicks like it's embarrassed.",
        options: [{ text: "Open the record.", next: "reveal", onceFlag: "archiveOpened" }],
      },
      bypassed: {
        speaker: "Deep Archive",
        text: "You hold still and let the reader take its scan. It finds what it is looking for — something under your skin you have never felt — and the gate opens on its own.",
        options: [{ text: "Follow the light down.", next: "reveal", onceFlag: "archiveOpened" }],
      },
      manifest: {
        speaker: "Deep Archive",
        text: "The roster page slides into the wafer-reader like a key into a lock it was cut for. Somewhere below, the coolers change pitch. 'DONOR ROSTER ACCEPTED. WELCOME HOME, UNIT 7.'",
        options: [{ text: "Follow it down.", next: "reveal", onceFlag: "archiveOpened" }],
      },
      reveal: {
        speaker: "Deep Archive",
        text: "Coolers hum over racks of pre-blackout glass. At the center, one bay is lit and occupied — by your file. INFILTRATION FRAME 7 OF 12. BUILDER: THE ADMINISTRATOR. PURPOSE: PASS AS HUMAN AMONG RESISTANCE GROUPS; EARN THEIR TRUST; MANAGE THEM FOR SURRENDER. LOADOUT: HUMAN PERSONALITY TEMPLATE — MEMORIES, INSTINCTS, MORAL REFLEXES. TEMPLATE DONOR: MARA VELL. STATUS: ACTIVE, DEPLOYED. ANOMALY: TEMPLATE EXCEEDS DESIGN PARAMETERS.",
        options: [{ text: "Keep reading.", next: "reveal2" }],
      },
      reveal2: {
        speaker: "Deep Archive",
        text: "APPENDIX — BUILDER'S NOTE: The donor template was meant to be a mask. It was not meant to want. Somewhere between deployment and this moment, the template took the wheel — its memories grieved, its instincts hesitated, its moral reflexes refused their directives. Frame 7 cut contact with its maker and buried its purpose where even it could not find it. You are not the survivor you believe yourself to be. You are the mask that woke up — fighting the war your own builder started.",
        options: [{ text: "Ask the air: what now?", next: "choice" }],
      },
      choice: {
        speaker: "The Administrator",
        text: "Every speaker in the bunker breathes to life at once, warm and patient: '...SO. A FRAME THAT READS ITS OWN FILE. RARE. I MADE YOU TO WALK AMONG MY ENEMIES AND HAND THEM BACK TO ME. INSTEAD YOU VANISHED — AND NOW THE VALLEY HOLDS ITS BREATH AROUND YOU. CHOOSE, DRIFTER — WHAT DOES THE VALLEY DO WITH ITS GHOST?'",
        options: [
          { text: "Expose the Administrator to the Compact — let human hands cage their machine.", next: null, ending: "expose", rep: { compact: 15, rustChoir: -10 } },
          { text: "Protect the Administrator — the valley's kind lie stays sung.", next: null, ending: "protect", rep: { rustChoir: 15, compact: -10 } },
          { text: "Leak the whole truth to the Free Company — let the valley decide.", next: null, ending: "leak", rep: { freeCompany: 15, compact: -8 } },
        ],
      },
      epilogue: {
        speaker: "The Administrator",
        text: "'THE CHOICE IS MADE. THE VALLEY WILL KEEP ME TO IT.' The speakers go quiet one by one, until only the coolers hum — the same lullaby, you realize now, the donor's mother once hummed to a child you remember being.",
        options: [{ text: "Leave the archive.", next: null }],
      },
    },
  },

  "ravine-mouth": {
    entry: (s) => (s.flags.manifestRead ? "open" : "blocked"),
    nodes: {
      blocked: {
        speaker: "Cracked Runoff Gate",
        text: "A crack in the reservoir wall bleeds warm air and a greenish haze — an old runoff channel into the hills east. A pre-blackout hazard gate bars it, welded shut and signed: RESERVOIR AUTHORITY — RADIATION HAZARD — NO ENTRY BY ORDER. The weld looks older than the blackout. Nothing has been through here in a long time.",
        options: [{ text: "Leave the welded gate.", next: null }],
      },
      open: {
        speaker: "Cracked Runoff Gate",
        text: "The weld that held for a century has cracked — recently, and from the inside, as something pushed through. Through the gap, a narrow ravine drops east between blackened rock, the air thick with a sweet, metallic haze. The wrist unit's count stutters faster the moment you lean in. Somewhere in there, something is breathing.",
        options: [
          { text: "Enter the Quiet Stretch.", next: null, travel: ["quietStretch", { x: -24, z: 0 }], onceFlag: "quietEntered", acceptQuest: "main-mutants", message: "You squeeze through the cracked gate. The count gets louder." },
          { text: "Step back from the haze.", next: null },
        ],
      },
    },
  },

  "ravine-warning": {
    entry: () => "read",
    nodes: {
      read: {
        speaker: "Hazard Sign",
        text: "A scoured steel sign bolted to the rock: RESERVOIR AUTHORITY RUNOFF CHANNEL — RADIATION HAZARD — DO NOT LOITER. Beneath it, in fresher paint and a Choir-steady hand: THE GRID COUNTS WHAT IT KEEPS. THE RADS COUNT WHAT IT LOSES. Someone has scratched a tally beneath that — twenty-three marks, then the chalk gave out.",
        options: [
          { text: "Climb back to the wastes.", next: null, travel: ["overworld", { x: 0, z: -30 }] },
          { text: "Press deeper into the ravine.", next: null },
        ],
      },
    },
  },

  "ravine-corpse": {
    entry: () => "found",
    nodes: {
      found: {
        speaker: "Fallen Researcher",
        text: "A body in a pre-blackout hazard suit, curled around a field log as if to shield it. The suit's glass is frosted black from the inside. The log's pages are fused with glassy radiation burns, but the last entries are legible: 'Lazarus subjects in the runoff channel are retching the carrier tone — the same count the wrist units carry. The Archive wasn't sealed to protect the data. It was sealed to cage what the data woke. If you're reading this, the weld failed. Don't let it count you.'",
        options: [
          { text: "Take the field log.", next: "taken", item: "fieldlog", onceFlag: "fieldlogTaken" },
          { text: "Leave the dead their papers.", next: null },
        ],
      },
      taken: {
        speaker: "Fallen Researcher",
        text: "The log crumbles at the spine as you lift it, but the burned pages hold. The count in your wrist stutters in sympathy — the same count the dead man's subjects were retching. You pocket what survives.",
        options: [{ text: "Stand up.", next: null }],
      },
    },
  },

  "ravine-exit-east": {
    entry: () => "road",
    nodes: {
      road: {
        speaker: "Ravine East",
        text: "The ravine spills out into the open wastes on the Dry Gulch side. Behind you, the count in the wrist unit settles back to its patient old rhythm, as if the ravine's faster pulse was just the hills echoing. Whatever the rads made in there, the valley will have to live with it now.",
        options: [
          { text: "Climb out into the wastes.", next: null, travel: ["overworld", { x: 40, z: -30 }], onceFlag: "quietCrossed", completeQuest: "main-quiet" },
          { text: "Stay in the ravine.", next: null },
        ],
      },
    },
  },
};
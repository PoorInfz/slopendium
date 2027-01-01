import type { aiProposalCollaborators, aiProposals, games, users } from "../src/db/schema";
import type { feedbackCategory, feedbackStatus, proposalCommentCategory } from "../src/db/schema";
import type { ReportReason } from "../src/lib/catalog";

type NewGame = typeof games.$inferInsert;
type NewProposal = typeof aiProposals.$inferInsert;

// The URLs use example.org, a domain reserved for examples: nobody gets visits or notices
// because of these projects, which are made up. The X accounts have the sl_demo_ prefix so
// they don't match real people's.
const repo = (name: string) => `https://git.example.org/${name}`;

export const DEMO_USERS = [
  { username: "admin", role: "ADMIN", bio: "Keeps this site running." },
  {
    username: "nora_vidal",
    xHandle: "sl_demo_nora",
    bio: "I code in Godot and collect lighthouses.",
    socialLinks: { codeberg: repo("nora_vidal") },
  },
  {
    username: "teo-ruiz",
    xHandle: "sl_demo_teo",
    bio: "Rust, roguelikes and coffee.",
    socialLinks: { github: repo("teo-ruiz") },
  },
  {
    username: "ines_fields",
    xHandle: "sl_demo_ines",
    bio: "I design puzzles that fit in a coffee break.",
    socialLinks: { website: "https://ines.example.org" },
  },
  {
    username: "marcos3d",
    xHandle: "sl_demo_marcos",
    bio: "Browser graphics with Three.js.",
    socialLinks: { mastodon: "https://social.example.org/@marcos3d" },
  },
  { username: "lucia-sfx", xHandle: "sl_demo_lucia", bio: "Music and sound effects under free licenses." },
  { username: "dani_tests", xHandle: "sl_demo_dani", bio: "I find the bug nobody wanted to find." },
  { username: "aitana_writes", xHandle: "sl_demo_aitana", bio: "Scriptwriter. Short dialogue, long endings." },
] satisfies Omit<typeof users.$inferInsert, "email">[];

export type DemoUsername = (typeof DEMO_USERS)[number]["username"];

type Reply = { author: DemoUsername; body: string };
type Thread<Category> = Reply & { category: Category; daysAgo: number; replies?: Reply[] };
type FeedbackThread = Thread<(typeof feedbackCategory.enumValues)[number]> & {
  status?: (typeof feedbackStatus.enumValues)[number];
  helpful?: DemoUsername[];
};
type Review = {
  author: DemoUsername;
  overall: number;
  gameplay?: number;
  originality?: number;
  artAudio?: number;
  docs?: number;
  body?: string;
};

export type DemoGame = {
  author: DemoUsername;
  daysAgo: number;
  // Slug of the proposal from The Lab it remixes.
  remixOf?: string;
  values: Omit<NewGame, "authorId" | "creatorX" | "createdAt" | "updatedAt">;
  upvotes: DemoUsername[];
  // Plays over the last few days, from today backwards.
  recentPlays?: number[];
  // Number of different days each person has played.
  players?: Partial<Record<DemoUsername, number>>;
  // Days since the last change to the page.
  editedDaysAgo?: number;
  favorites?: DemoUsername[];
  reviews: Review[];
  feedback: FeedbackThread[];
};

export const DEMO_GAMES: DemoGame[] = [
  {
    author: "nora_vidal",
    daysAgo: 64,
    values: {
      slug: "salt-lighthouse",
      title: "Salt Lighthouse",
      summary: "A platformer where the lighthouse beam decides which ground exists. Jump while the light is with you.",
      descriptionMd:
        "The lighthouse keeper has lost her keys and the tide is rising.\n\n## How to play\n\n- The beam never stops turning and **you can only stand on what it lights up**.\n- Bells reverse the direction it spins.\n- Each island takes less than three minutes.\n\n## Status\n\nTwelve finished islands and a level editor built into the game.",
      genre: ["platformer", "puzzle"],
      tags: ["pixel-art", "light", "single-player"],
      licenseCode: "MIT",
      licenseAssets: "CC-BY-4.0",
      engine: "godot",
      platforms: ["web", "linux", "windows"],
      status: "BETA",
      repoUrl: repo("nora_vidal/salt-lighthouse"),
      demoUrl: "https://lighthouse.example.org/play",
      downloadUrl: repo("nora_vidal/salt-lighthouse/releases"),
      socialLinks: { itch: "https://nora.example.org/salt-lighthouse", mastodon: "https://social.example.org/@nora" },
      vibeStack: ["Claude Code", "Aseprite", "Suno"],
      vibeLogMd:
        "I started on a Friday with a single sentence, and by Sunday the lighthouse was turning.\n\n1. **The beam:** the first version computed the light pixel by pixel and the browser crawled. I asked for the same idea with a polygon and it was back to 60 fps.\n2. **Collisions:** here the AI insisted on using timers. I rewrote them by hand.\n3. **The art** is mine, made in Aseprite. The music was born in Suno and I trimmed it to fit each turn.",
      seedPrompt:
        "Make a 2D platformer in Godot 4 where a lighthouse turns in the middle of the level.\nPlatforms only have collision while the beam is touching them.\nThe beam makes a full turn every 6 seconds. Start with a single level of 5 platforms\nand a lighthouse keeper in a yellow raincoat. No menus yet.",
      playsCount: 1284,
      thumbnailUrl: "/seed/salt-lighthouse.webp",
      seekingContributors: true,
      contributionRoles: ["audio", "translation"],
      issuesUrl: repo("nora_vidal/salt-lighthouse/issues"),
      contributingUrl: repo("nora_vidal/salt-lighthouse/CONTRIBUTING.md"),
      localSetupMd:
        "```sh\ngit clone https://git.example.org/nora_vidal/salt-lighthouse\ncd salt-lighthouse\ngodot --path . --editor\n```",
      isFeatured: true,
    },
    editedDaysAgo: 2,
    recentPlays: [38, 41, 35, 52, 60, 33, 29, 31],
    players: { "teo-ruiz": 6, ines_fields: 4, marcos3d: 1, "lucia-sfx": 3, dani_tests: 9, aitana_writes: 1 },
    upvotes: ["admin", "teo-ruiz", "ines_fields", "marcos3d", "lucia-sfx", "dani_tests", "aitana_writes"],
    favorites: ["ines_fields", "lucia-sfx"],
    reviews: [
      {
        author: "ines_fields",
        overall: 5,
        gameplay: 5,
        originality: 5,
        artAudio: 4,
        docs: 4,
        body: "The island with two bells had me thinking for half an hour. The light trick explains itself.",
      },
      {
        author: "teo-ruiz",
        overall: 4,
        gameplay: 4,
        originality: 5,
        docs: 5,
        body: "Compiles on the first try and the code reads well. I miss gamepad support.",
      },
      { author: "dani_tests", overall: 5, gameplay: 5, artAudio: 5 },
    ],
    feedback: [
      {
        author: "dani_tests",
        category: "BUG",
        status: "IN_PROGRESS",
        daysAgo: 12,
        helpful: ["teo-ruiz", "ines_fields"],
        body: "On island 7, if you jump right when the beam reverses, you fall through the platform. It happens 1 in 5 times on Firefox.",
        replies: [
          {
            author: "nora_vidal",
            body: "Reproduced. The collision kicks in one frame late. I almost have it fixed.",
          },
          { author: "dani_tests", body: "When you push the branch I'll test it on Linux too." },
        ],
      },
      {
        author: "lucia-sfx",
        category: "SUGGESTION",
        status: "ACKNOWLEDGED",
        daysAgo: 9,
        helpful: ["nora_vidal"],
        body: "What if the music goes up a tone when the beam gets close? I can put together a test with three tracks.",
      },
    ],
  },
  {
    author: "teo-ruiz",
    daysAgo: 41,
    values: {
      slug: "the-hollow",
      title: "The Hollow",
      summary: "An exploration roguelike with a single torch. Whatever you can see can see you too.",
      descriptionMd:
        "Dungeons generated in layers, with runs of about twenty minutes.\n\n- The torch is your life, your weapon and your map.\n- Slimes run from the light; **mimics go looking for it**.\n- Every seed can be shared with a six-letter code.",
      genre: ["roguelike", "rpg"],
      tags: ["dungeons", "rust", "seeds"],
      licenseCode: "GPL-3.0",
      engine: "bevy",
      platforms: ["linux", "windows", "macos"],
      status: "ALPHA",
      repoUrl: repo("teo-ruiz/the-hollow"),
      downloadUrl: repo("teo-ruiz/the-hollow/releases"),
      socialLinks: { discord: "https://chat.example.org/the-hollow" },
      vibeStack: ["Cursor", "Ollama"],
      vibeLogMd:
        "All the code was reviewed line by line: it is GPL and I want to be able to explain it.\n\nWhat worked best was asking for **tests before dungeons**. With a test that says “there is always a path to the exit”, the generator stopped locking me in.\n\nWhat worked worst: names. At one point there were three different systems called `LightManager`.",
      seedPrompt:
        "Write a 20x12 cell dungeon generator for Bevy in Rust.\nInput: a six-letter seed. Output: a grid of floor and wall.\nGuarantee with a test that there is always a path between the entrance and the exit.",
      crypto: "REQUIRED",
      cryptoNetwork: "near",
      cryptoToken: "ORE",
      cryptoPurpose: "You buy a pickaxe as an NFT to get in, and the ore you dig up can be swapped for ORE.",
      cryptoFlags: ["PAY_TO_START", "EARNINGS", "TRADABLE", "ADMIN_KEYS"],
      thumbnailUrl: "/seed/the-hollow.webp",
      seekingContributors: true,
      contributionRoles: ["art", "game_design", "qa"],
      issuesUrl: repo("teo-ruiz/the-hollow/issues"),
      localSetupMd:
        "```sh\ngit clone https://git.example.org/teo-ruiz/the-hollow\ncd the-hollow\ncargo run --release\n```",
      isFeatured: true,
    },
    editedDaysAgo: 6,
    upvotes: ["nora_vidal", "marcos3d", "dani_tests", "aitana_writes", "lucia-sfx"],
    favorites: ["dani_tests"],
    reviews: [
      {
        author: "dani_tests",
        overall: 4,
        gameplay: 4,
        originality: 4,
        artAudio: 3,
        docs: 4,
        body: "The first mimic took four hearts off me and I happily started over.",
      },
      {
        author: "nora_vidal",
        overall: 4,
        gameplay: 5,
        docs: 3,
        body: "Great tension. The contributing guide is still one sentence.",
      },
    ],
    feedback: [
      {
        author: "aitana_writes",
        category: "BALANCE",
        daysAgo: 6,
        helpful: ["dani_tests"],
        body: "From floor 4 on, the torch lasts less than the shortest corridor. I ended up in the dark three times without making a mistake.",
        replies: [
          {
            author: "teo-ruiz",
            body: "You're right: it burns faster than the refills can keep up. I'll try a gentler curve.",
          },
        ],
      },
      {
        author: "marcos3d",
        category: "GENERAL",
        status: "RESOLVED",
        daysAgo: 20,
        body: "On macOS with a Retina display it showed at a quarter of its size. The latest version works fine.",
      },
    ],
  },
  {
    author: "ines_fields",
    daysAgo: 88,
    values: {
      slug: "waterways",
      title: "Waterways",
      summary: "An irrigation puzzle: open and close gates so the water reaches every flower without flooding any.",
      descriptionMd:
        "Eighty handmade gardens, with no timer and no score.\n\nThe whole game is **a single 90 KB HTML file**: save it and play offline.",
      genre: ["puzzle"],
      tags: ["relaxing", "offline", "accessible"],
      licenseCode: "AGPL-3.0",
      licenseAssets: "CC0-1.0",
      engine: "html5",
      platforms: ["web", "android", "ios"],
      status: "STABLE",
      repoUrl: repo("ines_fields/waterways"),
      demoUrl: "https://waterways.example.org",
      websiteUrl: "https://waterways.example.org/about",
      vibeStack: ["Claude Code"],
      vibeLogMd:
        "House rule: **no dependencies**. Every time a suggestion came with a library, I sent it back.\n\nI designed the eighty gardens on paper. From the AI I asked for a checker that warns me when a garden has more than one solution.",
      seedPrompt:
        "A single HTML file, no libraries. A grid of irrigation channels with gates.\nTapping a gate opens or closes it and the water is recalculated.\nYou win by watering every flower without the water touching a hedge.",
      playsCount: 3907,
      thumbnailUrl: "/seed/waterways.webp",
      localSetupMd:
        "```sh\ngit clone https://git.example.org/ines_fields/waterways\ncd waterways\nnpm install && npm run dev\n```",
      isFeatured: true,
    },
    editedDaysAgo: 30,
    recentPlays: [22, 25, 19, 24, 31, 40, 21, 18],
    players: {
      admin: 12,
      nora_vidal: 5,
      "teo-ruiz": 2,
      "lucia-sfx": 8,
      dani_tests: 3,
      aitana_writes: 21,
      marcos3d: 1,
    },
    upvotes: ["admin", "nora_vidal", "teo-ruiz", "lucia-sfx", "aitana_writes", "dani_tests"],
    favorites: ["aitana_writes", "admin"],
    reviews: [
      {
        author: "aitana_writes",
        overall: 5,
        gameplay: 5,
        originality: 4,
        artAudio: 5,
        body: "I play it on the train. Working offline changes everything.",
      },
      { author: "lucia-sfx", overall: 5, artAudio: 5, docs: 4 },
      {
        author: "marcos3d",
        overall: 4,
        gameplay: 4,
        originality: 3,
        docs: 5,
        body: "Commented code with no dependencies. Great for learning.",
      },
      { author: "nora_vidal", overall: 5, gameplay: 5 },
    ],
    feedback: [
      {
        author: "dani_tests",
        category: "SUGGESTION",
        status: "RESOLVED",
        daysAgo: 30,
        helpful: ["aitana_writes", "lucia-sfx", "admin"],
        body: "With color blindness, dry and full channels look the same. A wave pattern would help.",
        replies: [{ author: "ines_fields", body: "Done in 1.4: the water now has waves and a lighter shade." }],
      },
    ],
  },
  {
    author: "marcos3d",
    daysAgo: 15,
    values: {
      slug: "orbital-workshop",
      title: "Orbital Workshop",
      summary: "Build a space station piece by piece in your browser and keep it in orbit.",
      descriptionMd:
        "A sandbox with simplified orbital physics.\n\n- Dock modules, panels and cranes.\n- The **center of mass** matters: a lopsided station spins.\n- Export your designs as JSON and share them.",
      genre: ["sandbox", "simulation"],
      tags: ["space", "building", "3d"],
      licenseCode: "Apache-2.0",
      engine: "threejs",
      platforms: ["web"],
      status: "PROTOTYPE",
      repoUrl: repo("marcos3d/orbital-workshop"),
      demoUrl: "https://orbital.example.org",
      socialLinks: {
        bluesky: "https://social.example.org/orbital",
        youtube: "https://video.example.org/orbital-workshop",
      },
      vibeStack: ["Cursor", "v0", "Blender"],
      vibeLogMd:
        "This is my first 3D game. The camera gave me more trouble than the physics.\n\nI sent it screenshots of what I saw and described what I expected to see. I learned to write “the Y axis points up” in every message.",
      seedPrompt:
        "A Three.js scene with a ringed planet and a space module.\nI can drag solar panels and dock them to the module.\nIf the center of mass shifts, the station slowly starts to spin.",
      playsCount: 412,
      crypto: "OPTIONAL",
      cryptoNetwork: "solana",
      cryptoToken: "BOLT",
      cryptoPurpose: "Paint jobs for your ship. They're cosmetic: every module is earned by playing.",
      cryptoFlags: ["TRADABLE"],
      cryptoContractUrl: "https://explorer.example.org/token/bolt",
      thumbnailUrl: "/seed/orbital-workshop.webp",
      seekingContributors: true,
      contributionRoles: ["programming", "art", "docs"],
      issuesUrl: repo("marcos3d/orbital-workshop/issues"),
      localSetupMd:
        "```sh\ngit clone https://git.example.org/marcos3d/orbital-workshop\ncd orbital-workshop\nnpm install && npm run dev\n```",
    },
    editedDaysAgo: 1,
    recentPlays: [64, 71, 48, 39, 22, 10],
    players: { "teo-ruiz": 2, ines_fields: 1, "lucia-sfx": 1, admin: 1, nora_vidal: 2 },
    upvotes: ["teo-ruiz", "ines_fields", "lucia-sfx", "admin"],
    reviews: [
      {
        author: "teo-ruiz",
        overall: 4,
        gameplay: 3,
        originality: 4,
        artAudio: 4,
        docs: 3,
        body: "It's still a toy, but I've already lost an afternoon to the crane.",
      },
    ],
    feedback: [
      {
        author: "ines_fields",
        category: "BUG",
        daysAgo: 3,
        helpful: ["teo-ruiz"],
        body: "Deleting the central module leaves the panels floating, and the saved game no longer loads.",
      },
    ],
  },
  {
    author: "lucia-sfx",
    daysAgo: 120,
    values: {
      slug: "mycelium",
      title: "Mycelium",
      summary: "Turn-based strategy underground: spread your fungal network and cut off your rival's.",
      descriptionMd:
        "Two colonies, one forest and very little sugar.\n\nEvery connection that grows **sounds like a note**, so each match composes its own music.\n\nI am looking for someone to take over the project: the game is complete, but I cannot keep up with the issues.",
      genre: ["strategy"],
      tags: ["turn-based", "music", "two-player"],
      licenseCode: "MPL-2.0",
      licenseAssets: "CC-BY-SA-4.0",
      engine: "love2d",
      platforms: ["linux", "windows", "macos"],
      status: "SEEKING_MAINTAINER",
      repoUrl: repo("lucia-sfx/mycelium"),
      downloadUrl: repo("lucia-sfx/mycelium/releases"),
      thumbnailUrl: "/seed/mycelium.webp",
      seekingContributors: true,
      contributionRoles: ["programming", "qa"],
      issuesUrl: repo("lucia-sfx/mycelium/issues"),
      localSetupMd: "```sh\ngit clone https://git.example.org/lucia-sfx/mycelium\nlove mycelium\n```",
    },
    upvotes: ["nora_vidal", "aitana_writes", "teo-ruiz"],
    reviews: [
      {
        author: "aitana_writes",
        overall: 4,
        originality: 5,
        artAudio: 5,
        body: "I lost the match and still wanted to keep listening to it.",
      },
      {
        author: "teo-ruiz",
        overall: 3,
        gameplay: 3,
        originality: 4,
        artAudio: 5,
        docs: 2,
        body: "Great idea. The computer rival always plays the same opening.",
      },
    ],
    feedback: [
      {
        author: "teo-ruiz",
        category: "GENERAL",
        status: "ACKNOWLEDGED",
        daysAgo: 18,
        body: "I could look after the issues for a few months. Is there anything pending I should know about first?",
        replies: [
          {
            author: "lucia-sfx",
            body: "Thank you! Saving is the most fragile part. I'll leave you my notes in the repository.",
          },
        ],
      },
    ],
  },
  {
    author: "aitana_writes",
    daysAgo: 5,
    remixOf: "the-village-that-remembers",
    values: {
      slug: "last-car-home",
      title: "Last Car Home",
      summary: "A real-time visual novel: nine stops to find out why someone saved you a seat.",
      descriptionMd:
        "A conversation between two strangers on the last subway of the night.\n\n- **Staying silent is an answer too**, and it has consequences.\n- Five endings, about 40 minutes per playthrough.\n- Text ready to be translated.",
      genre: ["narrative", "adventure"],
      tags: ["visual-novel", "choices", "spanish"],
      licenseCode: "MIT",
      licenseAssets: "CC-BY-4.0",
      engine: "renpy",
      platforms: ["windows", "linux", "macos", "android"],
      status: "BETA",
      repoUrl: repo("aitana_writes/last-car-home"),
      downloadUrl: repo("aitana_writes/last-car-home/releases"),
      vibeStack: ["ChatGPT", "ElevenLabs"],
      vibeLogMd:
        "Every line of dialogue is written by hand. The AI was my reader: I asked it to point out where I was obviously fishing for sympathy.\n\nThe station announcements are synthetic voices, and the credits say so.",
      thumbnailUrl: "/seed/last-car-home.webp",
      seekingContributors: true,
      contributionRoles: ["translation", "audio"],
      localSetupMd: "Open the repository folder from the Ren'Py launcher and press **Launch Project**.",
    },
    upvotes: ["ines_fields", "nora_vidal"],
    reviews: [
      {
        author: "ines_fields",
        overall: 5,
        originality: 4,
        artAudio: 4,
        body: "The silence at the sixth stop gave me chills. Superb.",
      },
    ],
    feedback: [
      {
        author: "dani_tests",
        category: "SUGGESTION",
        daysAgo: 2,
        helpful: ["ines_fields"],
        body: "The time to answer is short if you read slowly. It would help to extend it or turn it off in the options.",
      },
    ],
  },
  {
    author: "dani_tests",
    daysAgo: 9,
    values: {
      slug: "thermal",
      title: "Thermal",
      summary: "Paragliding with no engine: read the wind, chain thermals and land as far away as you can.",
      descriptionMd:
        "A flight lasts as long as you can stay up.\n\n- Birds show you where the air is rising.\n- Cloud shadows **cool the slopes** and switch the thermals off.\n- Each valley keeps someone else’s flight for you to beat.\n\nThe code is not public, but I explain how it was made in the Vibe Log.",
      genre: ["simulation", "racing"],
      tags: ["flying", "relaxing", "single-player"],
      licenseCode: "PROPRIETARY",
      engine: "unity",
      platforms: ["windows", "macos"],
      status: "ALPHA",
      downloadUrl: "https://thermal.example.org/download",
      websiteUrl: "https://thermal.example.org",
      thumbnailUrl: "/seed/thermal.webp",
      vibeStack: ["GitHub Copilot", "Blender"],
      vibeLogMd:
        "The wing physics came from a flight manual, not from a prompt. I used AI for the boring parts: menus, saving and translations.\n\nIt saved me weeks and cost me two days hunting for a flipped sign.",
    },
    upvotes: ["marcos3d", "nora_vidal"],
    reviews: [
      {
        author: "marcos3d",
        overall: 4,
        gameplay: 5,
        artAudio: 4,
        body: "You understand the wind without a single arrow on screen. I wish I could see the code.",
      },
    ],
    feedback: [
      {
        author: "ines_fields",
        category: "SUGGESTION",
        daysAgo: 4,
        body: "A mode with no time or distance, just flying for a while, would have me here every night.",
      },
    ],
  },
];

export type DemoProposal = {
  author: DemoUsername;
  daysAgo: number;
  // Slug of the catalogue game it remixes.
  remixOf?: string;
  values: Omit<NewProposal, "authorId" | "createdAt" | "updatedAt">;
  votes: { user: DemoUsername; daysAgo: number }[];
  comments: Thread<(typeof proposalCommentCategory.enumValues)[number]>[];
  collaborators: { user: DemoUsername; role: (typeof aiProposalCollaborators.$inferInsert)["role"]; note?: string }[];
};

export const DEMO_PROPOSALS: DemoProposal[] = [
  {
    author: "aitana_writes",
    daysAgo: 19,
    values: {
      slug: "the-village-that-remembers",
      title: "The Village That Remembers",
      pitch:
        "A village of twelve neighbors with memories of their own. What you tell the baker reaches the mayor the next day, distorted.",
      targetAudience: "People who enjoy investigation and conversational role-playing.",
      genre: ["narrative", "simulation"],
      aiFocus: ["llm_npcs", "assisted_design"],
      status: "SEEKING_TEAM",
      gddCoreLoopMd:
        "1. You talk to a neighbor.\n2. They keep a summarized memory, with their own bias.\n3. At night, the neighbors share memories with each other.\n4. At dawn you discover how your story has changed.",
      gddMechanicsMd:
        "- **Rumor:** every memory loses accuracy as it passes from one person to another.\n- **Trust:** decides what they tell you and what they keep quiet.\n- **Notebook:** compares what you said with what people are saying now.",
      gddVisualStyleMd: "A cardboard model seen from above, in afternoon light. Voices played on a clarinet.",
      gddArchitectureMd:
        "A quantized open 7B–8B model running locally with `llama.cpp`. Memories are stored in SQLite as validated JSON. If no model is available, the neighbors use a handwritten dialogue tree.",
      seedPromptsMd:
        '```text\nYou are {name}, the village {job}. Your dominant trait is {trait}.\nMemories you have of the visitor: {memories}\nAnswer in two sentences at most. Do not make up new facts.\nReturn JSON: {"answer": string, "memory": string, "trust": -1 | 0 | 1}\n```',
      boardUrl: "https://board.example.org/the-village-that-remembers",
      socialLinks: { discord: "https://chat.example.org/village" },
    },
    votes: [
      { user: "nora_vidal", daysAgo: 17 },
      { user: "teo-ruiz", daysAgo: 12 },
      { user: "ines_fields", daysAgo: 6 },
      { user: "lucia-sfx", daysAgo: 4 },
      { user: "dani_tests", daysAgo: 3 },
      { user: "marcos3d", daysAgo: 1 },
    ],
    comments: [
      {
        author: "teo-ruiz",
        category: "TECH",
        daysAgo: 11,
        body: "With twelve neighbors talking every night, an 8B model on CPU could take minutes. I suggest resolving rumors with rules and using the model only for the wording.",
        replies: [{ author: "aitana_writes", body: "I'm sold: that way rumors are also reproducible and testable." }],
      },
      {
        author: "ines_fields",
        category: "DESIGN",
        daysAgo: 5,
        body: "The notebook could underline the word that changed in red. People would get the mechanic on the first night.",
      },
      {
        author: "dani_tests",
        category: "PROMPT",
        daysAgo: 3,
        body: "With “do not make up facts” the model kept adding relatives. Giving it a closed list of people who exist worked better for me.",
      },
    ],
    collaborators: [
      { user: "teo-ruiz", role: "DEV", note: "I can build the rumor engine in Rust." },
      { user: "lucia-sfx", role: "AUDIO", note: "Leave the clarinet voices to me." },
      { user: "dani_tests", role: "QA" },
    ],
  },
  {
    author: "marcos3d",
    daysAgo: 33,
    values: {
      slug: "mapmaker",
      title: "Mapmaker",
      pitch:
        "You draw a map by hand and the game builds that island. Draw the coast badly and you will be shipwrecked on it.",
      targetAudience: "Everyone, ages 8 and up.",
      genre: ["adventure", "sandbox"],
      aiFocus: ["procedural", "assisted_dev"],
      status: "COMMUNITY_DESIGN",
      gddCoreLoopMd:
        "Watch the coast from the ship, draw it, land on the island your drawing creates and correct the map with what you find.",
      gddMechanicsMd:
        "- Your stroke sets the terrain; pressure sets the height.\n- The symbols you draw (tree, cave, lighthouse) appear on the island.\n- Ink is limited: erasing uses it up too.",
      gddVisualStyleMd: "Paper, sepia ink and watercolor. The 3D world keeps the texture of the paper.",
      gddArchitectureMd:
        "A small stroke classifier trained on drawings donated by the community, running in the browser with ONNX Runtime Web. The terrain is generated with noise and rules, no model.",
      seedPromptsMd:
        "```yaml\nsymbols: [tree, cave, lighthouse, bridge, ruin]\nstroke_resolution: 64x64\nseed: hash(strokes)\ncoast_rule: no beach steeper than 12 degrees\n```",
      prototypeUrl: "https://mapmaker.example.org",
      repoUrl: repo("marcos3d/mapmaker"),
    },
    votes: [
      { user: "nora_vidal", daysAgo: 30 },
      { user: "ines_fields", daysAgo: 28 },
      { user: "aitana_writes", daysAgo: 25 },
      { user: "admin", daysAgo: 9 },
    ],
    comments: [
      {
        author: "nora_vidal",
        category: "DEBATE",
        daysAgo: 22,
        body: "What happens if someone draws something impossible, like an island inside another one?",
        replies: [
          {
            author: "marcos3d",
            body: "The inner one becomes a lake with an islet. I'd rather interpret a drawing than reject it.",
          },
        ],
      },
      {
        author: "ines_fields",
        category: "DESIGN",
        daysAgo: 8,
        body: "If the ink runs out mid-stroke, the island should literally be left half finished.",
      },
    ],
    collaborators: [
      { user: "ines_fields", role: "DESIGN", note: "I'm interested in the ink rules." },
      { user: "nora_vidal", role: "DEV" },
    ],
  },
  {
    author: "lucia-sfx",
    daysAgo: 4,
    remixOf: "mycelium",
    values: {
      slug: "blank-tape",
      title: "Blank Tape",
      pitch: "Audio horror: a tape recorder finishes your sentences with sounds that have not happened yet.",
      targetAudience: "Adults who love psychological horror. Played with headphones.",
      genre: ["adventure", "puzzle"],
      aiFocus: ["generative_media"],
      status: "DRAFT",
      gddCoreLoopMd:
        "You record ten seconds of a room, rewind and hear twenty. The extra ten warn you of what is coming.",
      gddMechanicsMd:
        "- Future sounds are clues: a door, footsteps, your own voice.\n- Recording over changes the warning, but uses up tape.\n- The screen only shows the recorder.",
      gddVisualStyleMd: "Almost everything in the dark. Tape grain, hiss and a red recording light.",
      gddArchitectureMd:
        "Sounds are generated before release with an open audio model and checked by hand. The game only mixes them, so it needs no GPU or connection.",
      seedPromptsMd:
        "```text\nBare footsteps on an old wooden floor, small room, cassette microphone, constant hiss, no music, 4 seconds\n```",
    },
    votes: [
      { user: "aitana_writes", daysAgo: 3 },
      { user: "dani_tests", daysAgo: 2 },
      { user: "teo-ruiz", daysAgo: 1 },
    ],
    comments: [
      {
        author: "aitana_writes",
        category: "DEBATE",
        daysAgo: 2,
        body: "How would we make it accessible to deaf players? A spectrogram you have to learn to read could be another way to play.",
      },
    ],
    collaborators: [{ user: "aitana_writes", role: "NARRATIVE", note: "I have a short script that fits." }],
  },
];

// So the admin panel doesn't start empty.
export const DEMO_REPORTS: {
  reporter: DemoUsername;
  slug: string;
  reason: ReportReason;
  details?: string;
  daysAgo: number;
}[] = [
  {
    reporter: "lucia-sfx",
    slug: "thermal",
    reason: "LICENSE",
    details:
      "The music in the second valley sounds a lot like someone else's track. Could you ask where it comes from?",
    daysAgo: 1,
  },
  {
    reporter: "teo-ruiz",
    slug: "thermal",
    reason: "OTHER",
    details: "The download link returns an error.",
    daysAgo: 3,
  },
];

import type { SeedScenario } from "@/usecases/SeedNetwork";

/** NPC indices (keys are derived from the node key, see KeyStore.deriveNpcKeys). */
const ROSNAH = 0;
const AH_SENG = 1;
const PRIYA = 2;
const DANISH = 3;
const MEI_LING = 4;

/** The guild's founding taverns + a small, lively demo world. All offsets are relative to node start-up. */
export const GUILD_SCENARIO: SeedScenario = {
  nodeProfile: {
    name: "Tavern Keeper",
    about: "Keeper of this KitaQuest guild node. Pull up a stool, adventurer.",
  },

  taverns: [
    {
      slug: "general",
      name: "The Rusty Tankard",
      emoji: "🍺",
      description: "The all-purpose common room — any quest, any neighbour, any time of day.",
    },
    {
      slug: "repairs",
      name: "Handyman's Hall",
      emoji: "🔨",
      description: "Leaky pipes, wobbly fans and stubborn hinges — bring your toolbox and your pride.",
    },
    {
      slug: "errands",
      name: "Courier's Rest",
      emoji: "📦",
      description: "Pickups, drop-offs and pasar runs for the swift of foot (and motorbike).",
    },
    {
      slug: "tutoring",
      name: "Scholar's Nook",
      emoji: "📚",
      description: "Where SPM survivors pass their wisdom on — one kind explanation at a time.",
    },
    {
      slug: "gardening",
      name: "Green Thumb Lodge",
      emoji: "🌿",
      description: "Pruning, planting and taming the jungle that is your backyard.",
    },
  ],

  npcs: [
    { name: "Mak Cik Rosnah", about: "Retired cikgu, famous nasi lemak, too many cats. Always has a quest for you." },
    { name: "Ah Seng", about: "Runs the kopitiam on Jalan Bunga Raya. Pays in MYR and kopi-o." },
    { name: "Priya", about: "Maths tutor by day, plant hoarder by night. Will explain calculus with a smile." },
    { name: "Danish", about: "Uni student with a kapchai and a lot of free afternoons. Errands are my cardio." },
    { name: "Mei Ling", about: "Mechanical engineer who fixes things for fun. If it squeaks, I'll find it." },
  ],

  quests: [
    {
      author: MEI_LING,
      dTag: "demo-resume-proofread",
      tavern: "general",
      draft: {
        title: "Proofread my resume before Monday's interview",
        description:
          "Applying for a senior engineer role and my English goes a bit rojak when I'm nervous. Need a sharp pair of eyes on a 2-page resume + cover letter. Google Docs link will be shared with whoever takes this.",
        category: "other",
        difficulty: "F",
        rewards: { xp: 50, rep: 5, item: "Kopi + kaya toast at Ah Seng's" },
        location: "Online",
      },
      postedHoursAgo: 210,
      applications: [{ by: PRIYA, message: "I mark essays for a living — send it over!", hoursAfter: 1 }],
      assign: { to: PRIYA, hoursAfter: 2 },
      submission: { note: "Done! Tightened the summary and fixed tenses throughout. Comments left in the doc.", hoursAfter: 9 },
      completion: { rating: 5, review: "Super detailed and fast. Got the interview callback!", hoursAfter: 12 },
      votes: [{ by: ROSNAH, direction: 1 }, { by: DANISH, direction: 1 }],
      comments: [{ by: AH_SENG, content: "Good luck for the interview, Mei Ling! 💪", hoursAfter: 3 }],
    },
    {
      author: AH_SENG,
      dTag: "demo-kopitiam-fan",
      tavern: "repairs",
      draft: {
        title: "Kopitiam ceiling fan wobbling — fix before lunch rush",
        description:
          "One of the big ceiling fans above table 6 wobbles like it wants to fly away. Customers scared already. Need someone with a ladder and some know-how to balance or remount it. Must be done before 11:30am.",
        category: "repairs",
        difficulty: "D",
        rewards: { xp: 180, rep: 12, money: { amount: 80, currency: "MYR" } },
        location: "Jalan Bunga Raya, Melaka",
      },
      postedHoursAgo: 140,
      applications: [
        { by: MEI_LING, message: "I have a balancing kit and a ladder. Can come at 9am.", hoursAfter: 0.5 },
        { by: DANISH, message: "Can help hold the ladder at least 😅", hoursAfter: 1 },
      ],
      assign: { to: MEI_LING, hoursAfter: 1.5 },
      submission: { note: "Blade bracket was cracked — replaced it and balanced all five fans while I was up there.", hoursAfter: 4 },
      completion: { rating: 4, review: "Fan steady already. Very professional, came a bit late only.", hoursAfter: 5 },
      votes: [{ by: ROSNAH, direction: 1 }, { by: PRIYA, direction: 1 }, { by: DANISH, direction: 1 }],
      comments: [
        { by: ROSNAH, content: "Aiyo finally! Last week it almost hit my teh tarik.", hoursAfter: 2 },
        { by: MEI_LING, content: "All five fans balanced, no extra charge boss.", hoursAfter: 4.5 },
      ],
    },
    {
      author: ROSNAH,
      dTag: "demo-pasar-kuih-run",
      tavern: "errands",
      draft: {
        title: "Fetch 30 kuih from Pasar Tani before 8am",
        description:
          "Ordered 30 pieces of kuih lapis and onde-onde for the surau's Saturday class. Stall is Kak Yah's, near the entrance. Already paid — just collect and bring to my house in Section 7 by 8am.",
        category: "errands",
        difficulty: "F",
        rewards: { xp: 40, rep: 4, item: "Nasi lemak breakfast" },
        location: "Pasar Tani Section 7, Shah Alam",
      },
      postedHoursAgo: 96,
      applications: [
        { by: DANISH, message: "I wake up early for subuh anyway. On it!", hoursAfter: 1 },
        { by: MEI_LING, message: "Can do if Danish cannot.", hoursAfter: 2 },
      ],
      assign: { to: DANISH, hoursAfter: 3 },
      submission: { note: "Delivered 30 kuih at 7:45am. Kak Yah threw in 2 extra for free!", hoursAfter: 14 },
      completion: { rating: 5, review: "Punctual and polite. Nasi lemak waiting for you anytime, Danish.", hoursAfter: 15 },
      votes: [{ by: AH_SENG, direction: 1 }, { by: PRIYA, direction: 1 }, { by: MEI_LING, direction: 1 }],
      comments: [{ by: PRIYA, content: "Mak Cik's nasi lemak is legendary, this reward is S-rank honestly.", hoursAfter: 4 }],
    },
    {
      author: ROSNAH,
      dTag: "demo-mango-tree",
      tavern: "gardening",
      draft: {
        title: "Prune my mango tree & bag the leaves",
        description:
          "The mango tree is blocking the porch light and dropping leaves into the longkang. Need a few branches cut back and all the leaves bagged. I have a saw and gloves, just bring energy.",
        category: "gardening",
        difficulty: "E",
        rewards: { xp: 90, rep: 8, money: { amount: 30, currency: "MYR" }, item: "Bag of harum manis mangoes" },
        location: "Section 7, Shah Alam",
      },
      postedHoursAgo: 50,
      deadlineInHours: 72,
      applications: [{ by: DANISH, message: "Free on Thursday afternoon, can do it in 2 hours.", hoursAfter: 2 }],
      assign: { to: DANISH, hoursAfter: 4 },
      submission: { note: "Cut 4 branches, 6 bags of leaves by the gate. Longkang clear now.", hoursAfter: 30 },
      votes: [{ by: PRIYA, direction: 1 }],
      comments: [{ by: PRIYA, content: "If there are cuttings left, can I have some for my balcony? 🌱", hoursAfter: 6 }],
    },
    {
      author: AH_SENG,
      dTag: "demo-duitnow-qr",
      tavern: "general",
      draft: {
        title: "Set up DuitNow QR payment at my stall",
        description:
          "Customers keep asking 'boss, can scan or not?'. Need help registering DuitNow QR with my bank and printing a nice stand for the counter. Bring patience, the bank app is confusing.",
        category: "tech",
        difficulty: "E",
        rewards: { xp: 100, rep: 8, money: { amount: 50, currency: "MYR" } },
        location: "Jalan Bunga Raya, Melaka",
      },
      postedHoursAgo: 30,
      deadlineInHours: 96,
      applications: [
        { by: PRIYA, message: "Did this for my aunt's salon last month. Easy peasy.", hoursAfter: 1 },
        { by: DANISH, message: "I can design the counter stand on Canva!", hoursAfter: 3 },
      ],
      assign: { to: PRIYA, hoursAfter: 5 },
      votes: [{ by: MEI_LING, direction: 1 }, { by: DANISH, direction: 1 }],
    },
    {
      author: MEI_LING,
      dTag: "demo-sofa-4th-floor",
      tavern: "general",
      draft: {
        title: "Help carry a 3-seater sofa up to a 4th floor flat (no lift)",
        description:
          "Bought a second-hand sofa from Carousell. The seller drops it at the ground floor, but I need two strong adventurers to carry it up four flights of stairs. Saturday 10am.",
        category: "moving",
        difficulty: "D",
        rewards: { xp: 160, rep: 10, money: { amount: 60, currency: "MYR" } },
        location: "SS2, Petaling Jaya",
      },
      postedHoursAgo: 10,
      deadlineInHours: 48,
      applications: [{ by: DANISH, message: "Leg day! Count me in.", hoursAfter: 1 }],
      votes: [{ by: ROSNAH, direction: 1 }, { by: AH_SENG, direction: 1 }],
      comments: [{ by: AH_SENG, content: "Measure the staircase first ah, my cousin's sofa got stuck halfway.", hoursAfter: 2 }],
    },
    {
      author: DANISH,
      dTag: "demo-addmaths-buddy",
      tavern: "tutoring",
      draft: {
        title: "Add Maths study buddy for 2 sessions (differentiation)",
        description:
          "My little sister has SPM in 3 months and differentiation is killing her. Looking for someone patient to do two 90-minute sessions at the library or online.",
        category: "tutoring",
        difficulty: "C",
        rewards: { xp: 250, rep: 15, money: { amount: 100, currency: "MYR" } },
        location: "Kuala Lumpur or online",
      },
      postedHoursAgo: 20,
      deadlineInHours: 24 * 10,
      applications: [{ by: PRIYA, message: "Differentiation is my favourite topic. I'll bring past-year papers.", hoursAfter: 2 }],
      votes: [{ by: PRIYA, direction: 1 }, { by: ROSNAH, direction: 1 }, { by: MEI_LING, direction: 1 }],
      comments: [{ by: ROSNAH, content: "Retired cikgu here — first principles first, then the shortcuts!", hoursAfter: 3 }],
    },
    {
      author: PRIYA,
      dTag: "demo-balcony-herbs",
      tavern: "gardening",
      draft: {
        title: "Start a small herb garden on my balcony",
        description:
          "I want pandan, serai, curry leaves and chilli growing on a tiny condo balcony. Need advice on pots, soil and sunlight, plus help setting it all up one evening.",
        category: "gardening",
        difficulty: "E",
        rewards: { xp: 80, rep: 6, item: "Homemade sambal jar" },
        location: "Mont Kiara, KL",
      },
      postedHoursAgo: 40,
      votes: [{ by: ROSNAH, direction: 1 }, { by: AH_SENG, direction: -1 }],
      comments: [
        { by: ROSNAH, content: "Serai grows like crazy, give it the biggest pot.", hoursAfter: 1 },
        { by: AH_SENG, content: "Chilli padi also can! Then you supply my stall.", hoursAfter: 5 },
      ],
    },
    {
      author: MEI_LING,
      dTag: "demo-playground-gotong-royong",
      tavern: "general",
      draft: {
        title: "Gotong-royong: clean up the Taman Melati playground",
        description:
          "The playground is full of rubbish and the swings need repainting. Looking for a team lead to organise volunteers, sort the rubbish and repaint the swings on Sunday morning. Paint and bags provided by the RA.",
        category: "events",
        difficulty: "B",
        rewards: { xp: 450, rep: 25, item: "Free-flow teh tarik & curry puffs for the crew" },
        location: "Taman Melati, KL",
      },
      postedHoursAgo: 26,
      deadlineInHours: 24 * 5,
      votes: [
        { by: ROSNAH, direction: 1 },
        { by: AH_SENG, direction: 1 },
        { by: PRIYA, direction: 1 },
        { by: DANISH, direction: 1 },
      ],
      comments: [
        { by: DANISH, content: "My whole futsal team can join, we just need gloves.", hoursAfter: 4 },
        { by: PRIYA, content: "I'll bring the kids from my tuition class. Community service hours!", hoursAfter: 8 },
      ],
    },
    {
      author: ROSNAH,
      dTag: "demo-cat-sitting",
      tavern: "general",
      draft: {
        title: "Feed my 4 cats while I balik kampung (3 days)",
        description:
          "Going back to Kelantan for a kenduri. Need someone to feed Comot, Oyen, Belang and Tompok twice a day and clean the litter. Key with the neighbour. Cats are friendly except Oyen.",
        category: "pets",
        difficulty: "E",
        rewards: { xp: 100, rep: 10, money: { amount: 90, currency: "MYR" } },
        location: "Section 7, Shah Alam",
      },
      postedHoursAgo: 3,
      deadlineInHours: 24 * 5,
      votes: [{ by: MEI_LING, direction: 1 }],
    },
    {
      author: AH_SENG,
      dTag: "demo-surau-nasi-lemak",
      tavern: "errands",
      draft: {
        title: "Deliver 20 packets of nasi lemak to the surau for Friday",
        description:
          "Sponsoring breakfast after Friday prayers. Pick up 20 packets from my kopitiam at 12:30pm and deliver to Surau Al-Ikhlas (5 minutes away). Got motorbike better.",
        category: "errands",
        difficulty: "F",
        rewards: { xp: 50, rep: 5, money: { amount: 20, currency: "MYR" } },
        location: "Jalan Bunga Raya, Melaka",
      },
      postedHoursAgo: 2,
      deadlineInHours: 30,
    },
    {
      author: PRIYA,
      dTag: "demo-whatsapp-mum",
      tavern: "tutoring",
      draft: {
        title: "Teach my mum to make WhatsApp video calls",
        description:
          "Amma wants to video call her sisters in Ipoh but keeps calling them by accident at 3am. One patient session at her house, with written steps she can keep by the phone.",
        category: "tech",
        difficulty: "F",
        rewards: { xp: 45, rep: 5, item: "Teh tarik & roti canai" },
        location: "Brickfields, KL",
      },
      postedHoursAgo: 6,
      applications: [{ by: DANISH, message: "My grandma learned from me, your mum will be a pro.", hoursAfter: 1 }],
      votes: [{ by: ROSNAH, direction: 1 }],
      comments: [{ by: ROSNAH, content: "Write the steps BIG, trust me.", hoursAfter: 2 }],
    },
  ],
};

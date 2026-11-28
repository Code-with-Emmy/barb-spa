export interface ArtisanServiceOffer {
  id: string;
  name: string;
  whatItIs: string;
  price: number;
  duration: number;
  image: string;
}

export interface TeamArtisan {
  id: string;
  name: string;
  firstName: string;
  lastName: string;
  kind: "barber" | "spa";
  role: string;
  image: string;
  actionPhoto: string;
  description: string;
  specialties: string[];
  offers: ArtisanServiceOffer[];
}

export interface ShowcaseCell {
  id: string;
  title: string;
  image: string;
  selected?: boolean;
}

export interface StepCardItem {
  image: string;
  wide?: boolean;
  pick?: boolean;
  chip?: string;
  spinningChip?: boolean;
  caption?: string;
  captionArrow?: string;
  focalPos?: string;
  hideOnMobile?: boolean;
}

export interface SimpleStepSlide {
  number: string;
  gradientClass: string;
  headlineTop: string;
  headlineBottomPrefix?: string;
  headlineItalic: string;
  bullets: [
    { tag: string; line1: string; line2: string },
    { tag: string; line1: string; line2: string }
  ];
  cards: [StepCardItem, StepCardItem, StepCardItem, StepCardItem];
}

// Preloader 4 frames: 2 Barber + 2 Spa
export const PRELOADER_FRAMES = [
  "https://images.unsplash.com/photo-1503951914875-452162b0f3f1?auto=format&fit=crop&w=1000&q=85",
  "https://images.unsplash.com/photo-1544161515-4ab6ce6db874?auto=format&fit=crop&w=1000&q=85",
  "https://images.unsplash.com/photo-1621605815971-fbc98d665033?auto=format&fit=crop&w=1000&q=85",
  "https://images.unsplash.com/photo-1570172619644-dfd03ed5d881?auto=format&fit=crop&w=1000&q=85",
];

// Hero 8 orbiting photo cards
export const HERO_RING_ITEMS: { deg: number; image: string; alt: string }[] = [
  {
    deg: 0,
    image: "https://images.unsplash.com/photo-1503951914875-452162b0f3f1?auto=format&fit=crop&w=900&q=85",
    alt: "Haircut",
  },
  {
    deg: 45,
    image: "https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=900&q=85",
    alt: "Hot stone spa",
  },
  {
    deg: 90,
    image: "https://images.unsplash.com/photo-1599351431202-1e0f0137899a?auto=format&fit=crop&w=900&q=85",
    alt: "Clean fade",
  },
  {
    deg: 135,
    image: "https://images.unsplash.com/photo-1570172619644-dfd03ed5d881?auto=format&fit=crop&w=900&q=85",
    alt: "Face care",
  },
  {
    deg: 180,
    image: "https://images.unsplash.com/photo-1622286342621-4bd786c2447c?auto=format&fit=crop&w=900&q=85",
    alt: "Beard trim",
  },
  {
    deg: 225,
    image: "https://images.unsplash.com/photo-1544161515-4ab6ce6db874?auto=format&fit=crop&w=900&q=85",
    alt: "Back massage",
  },
  {
    deg: 270,
    image: "https://images.unsplash.com/photo-1585747860715-2ba37e788b70?auto=format&fit=crop&w=900&q=85",
    alt: "Barber chair",
  },
  {
    deg: 315,
    image: "https://images.unsplash.com/photo-1519823551278-64ac92734fb1?auto=format&fit=crop&w=900&q=85",
    alt: "Relaxing spa",
  },
];

// Simple everyday words for Hero chips
export const HERO_CHIPS = [
  "Haircuts",
  "Beard trims",
  "Hot towel shave",
  "Body massage",
  "Face care",
  "Spa packages",
];

// Simple 1-2 word marquee tiles (no clutter)
export const PARTNER_WORDMARKS: {
  name: string;
  variant: "a" | "b" | "c" | "d" | "e";
}[] = [
  { name: "Haircuts", variant: "a" },
  { name: "Face Care", variant: "b" },
  { name: "SHAVES", variant: "c" },
  { name: "massage", variant: "d" },
  { name: "beard trim.", variant: "e" },
  { name: "Hot Towel", variant: "b" },
  { name: "skin fade", variant: "a" },
  { name: "FULL SPA", variant: "c" },
  { name: "easy book", variant: "d" },
  { name: "no wait.", variant: "e" },
];

export const SHOWCASE_INPUT_IMAGE =
  "https://images.unsplash.com/photo-1621605815971-fbc98d665033?auto=format&fit=crop&w=1000&q=85";

export const SHOWCASE_CELLS: ShowcaseCell[] = [
  {
    id: "svc-haircut",
    title: "Haircut",
    image: "https://images.unsplash.com/photo-1503951914875-452162b0f3f1?auto=format&fit=crop&w=700&q=80",
    selected: true,
  },
  {
    id: "svc-beard",
    title: "Beard Trim",
    image: "https://images.unsplash.com/photo-1622286342621-4bd786c2447c?auto=format&fit=crop&w=700&q=80",
  },
  {
    id: "svc-fade",
    title: "Clean Fade",
    image: "https://images.unsplash.com/photo-1599351431202-1e0f0137899a?auto=format&fit=crop&w=700&q=80",
  },
  {
    id: "svc-massage",
    title: "Massage",
    image: "https://images.unsplash.com/photo-1544161515-4ab6ce6db874?auto=format&fit=crop&w=700&q=80",
    selected: true,
  },
  {
    id: "svc-stones",
    title: "Hot Stones",
    image: "https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=700&q=80",
  },
  {
    id: "svc-shave",
    title: "Warm Shave",
    image: "https://images.unsplash.com/photo-1517832606299-7ae9b720a186?auto=format&fit=crop&w=700&q=80",
  },
  {
    id: "svc-facial",
    title: "Face Care",
    image: "https://images.unsplash.com/photo-1570172619644-dfd03ed5d881?auto=format&fit=crop&w=700&q=80",
    selected: true,
  },
  {
    id: "svc-neck",
    title: "Neck & Back",
    image: "https://images.unsplash.com/photo-1519823551278-64ac92734fb1?auto=format&fit=crop&w=700&q=80",
  },
  {
    id: "svc-wash",
    title: "Hair Wash",
    image: "https://images.unsplash.com/photo-1560066984-138dadb4c035?auto=format&fit=crop&w=700&q=80",
  },
  {
    id: "svc-combo",
    title: "Full Day",
    image: "https://images.unsplash.com/photo-1585747860715-2ba37e788b70?auto=format&fit=crop&w=700&q=80",
  },
];

// 8 People in clean, simple, friendly everyday language + their services & prices
export const TEAM_ARTISANS: TeamArtisan[] = [
  {
    id: "artisan-1",
    name: "Marcus Vance",
    firstName: "Marcus",
    lastName: "Vance",
    kind: "barber",
    role: "Master Barber",
    image: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=1600&q=85",
    actionPhoto: "https://images.unsplash.com/photo-1503951914875-452162b0f3f1?auto=format&fit=crop&w=1600&q=85",
    description:
      "Marcus gives clean haircuts and fades that look great and are easy to manage every day. He listens first so you leave with the exact look you want.",
    specialties: ["Haircuts", "Clean Fades", "Hair Wash"],
    offers: [
      {
        id: "m-cut",
        name: "Classic Haircut & Wash",
        whatItIs: "Clean scissor or clipper cut, warm wash, and simple style.",
        price: 35,
        duration: 40,
        image: "https://images.unsplash.com/photo-1503951914875-452162b0f3f1?auto=format&fit=crop&w=900&q=85",
      },
      {
        id: "m-fade",
        name: "Sharp Skin Fade",
        whatItIs: "Smooth skin fade on the sides and neat trim on top.",
        price: 40,
        duration: 45,
        image: "https://images.unsplash.com/photo-1599351431202-1e0f0137899a?auto=format&fit=crop&w=900&q=85",
      },
      {
        id: "m-combo",
        name: "Haircut + Beard Trim",
        whatItIs: "Full haircut plus neat beard shape and warm towel.",
        price: 55,
        duration: 60,
        image: "https://images.unsplash.com/photo-1621605815971-fbc98d665033?auto=format&fit=crop&w=900&q=85",
      },
    ],
  },
  {
    id: "artisan-2",
    name: "Elena Rostova",
    firstName: "Elena",
    lastName: "Rostova",
    kind: "spa",
    role: "Face & Skin Spa",
    image: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=1600&q=85",
    actionPhoto: "https://images.unsplash.com/photo-1570172619644-dfd03ed5d881?auto=format&fit=crop&w=1600&q=85",
    description:
      "Elena cleans and refreshes tired skin with gentle face treatments. Whether your skin feels dry or stressed, she helps it look bright and healthy.",
    specialties: ["Face Care", "Deep Clean", "Smooth Skin"],
    offers: [
      {
        id: "e-fresh",
        name: "Fresh Face Cleanse",
        whatItIs: "Gentle wash, steam, pore clean, and soft face lotion.",
        price: 60,
        duration: 45,
        image: "https://images.unsplash.com/photo-1570172619644-dfd03ed5d881?auto=format&fit=crop&w=900&q=85",
      },
      {
        id: "e-glow",
        name: "Deep Moisture Face Care",
        whatItIs: "Soothing mask and face massage for dry or tired skin.",
        price: 75,
        duration: 60,
        image: "https://images.unsplash.com/photo-1512290923902-8a9f81dc236c?auto=format&fit=crop&w=900&q=85",
      },
      {
        id: "e-shave-skin",
        name: "Men's Razor-Bump Care",
        whatItIs: "Calms red skin and bumps around the beard and neck.",
        price: 55,
        duration: 40,
        image: "https://images.unsplash.com/photo-1560066984-138dadb4c035?auto=format&fit=crop&w=900&q=85",
      },
    ],
  },
  {
    id: "artisan-3",
    name: "Julian Thorne",
    firstName: "Julian",
    lastName: "Thorne",
    kind: "barber",
    role: "Beard & Shave Barber",
    image: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=1600&q=85",
    actionPhoto: "https://images.unsplash.com/photo-1622286342621-4bd786c2447c?auto=format&fit=crop&w=1600&q=85",
    description:
      "Julian shapes neat beards and gives warm towel shaves that never sting. Sit back, relax, and step out looking sharp and clean.",
    specialties: ["Beard Trim", "Warm Towel Shave", "Clean Lines"],
    offers: [
      {
        id: "j-beard",
        name: "Beard Shape & Oil",
        whatItIs: "Neat beard trim, clean cheek lines, and soft beard oil.",
        price: 25,
        duration: 25,
        image: "https://images.unsplash.com/photo-1622286342621-4bd786c2447c?auto=format&fit=crop&w=900&q=85",
      },
      {
        id: "j-shave",
        name: "Hot Towel Razor Shave",
        whatItIs: "Two warm steam towels, rich foam, and smooth close shave.",
        price: 35,
        duration: 35,
        image: "https://images.unsplash.com/photo-1517832606299-7ae9b720a186?auto=format&fit=crop&w=900&q=85",
      },
      {
        id: "j-full",
        name: "Haircut + Hot Towel Shave",
        whatItIs: "Full haircut paired with a relaxing warm towel shave.",
        price: 62,
        duration: 65,
        image: "https://images.unsplash.com/photo-1585747860715-2ba37e788b70?auto=format&fit=crop&w=900&q=85",
      },
    ],
  },
  {
    id: "artisan-4",
    name: "Amara Chen",
    firstName: "Amara",
    lastName: "Chen",
    kind: "spa",
    role: "Hot Stone Spa",
    image: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=1600&q=85",
    actionPhoto: "https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=1600&q=85",
    description:
      "Amara uses warm smooth stones and calming oils to melt away stress. Perfect when you want quiet time to rest your mind and body.",
    specialties: ["Hot Stones", "Calming Oils", "Head & Neck"],
    offers: [
      {
        id: "a-stones",
        name: "Warm Stone Massage",
        whatItIs: "Heated smooth stones along your back and shoulders.",
        price: 90,
        duration: 75,
        image: "https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=900&q=85",
      },
      {
        id: "a-oil",
        name: "Calming Oil Massage",
        whatItIs: "Gentle full-body massage with warm scent oils.",
        price: 75,
        duration: 60,
        image: "https://images.unsplash.com/photo-1519823551278-64ac92734fb1?auto=format&fit=crop&w=900&q=85",
      },
      {
        id: "a-head",
        name: "Head, Neck & Shoulder Relax",
        whatItIs: "Eases headaches and stiff neck tension in 35 minutes.",
        price: 45,
        duration: 35,
        image: "https://images.unsplash.com/photo-1544161515-4ab6ce6db874?auto=format&fit=crop&w=900&q=85",
      },
    ],
  },
  {
    id: "artisan-5",
    name: "Mateo Silva",
    firstName: "Mateo",
    lastName: "Silva",
    kind: "barber",
    role: "Hair Stylist & Barber",
    image: "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=1600&q=85",
    actionPhoto: "https://images.unsplash.com/photo-1599351431202-1e0f0137899a?auto=format&fit=crop&w=1600&q=85",
    description:
      "Mateo works with curly, wavy, and thick hair for men and kids. He makes haircuts simple, friendly, and comfortable from start to finish.",
    specialties: ["Curly Hair", "Taper Cuts", "Kids Cuts"],
    offers: [
      {
        id: "mt-curl",
        name: "Curly & Wavy Haircut",
        whatItIs: "Shapes natural curls and waves so they sit right.",
        price: 38,
        duration: 45,
        image: "https://images.unsplash.com/photo-1599351431202-1e0f0137899a?auto=format&fit=crop&w=900&q=85",
      },
      {
        id: "mt-kids",
        name: "Kids Haircut (Under 12)",
        whatItIs: "Patient, friendly haircut for boys and young teens.",
        price: 24,
        duration: 30,
        image: "https://images.unsplash.com/photo-1503951914875-452162b0f3f1?auto=format&fit=crop&w=900&q=85",
      },
      {
        id: "mt-taper",
        name: "Clean Taper & Lineup",
        whatItIs: "Sharp neck and sideburn taper with crisp edges.",
        price: 32,
        duration: 35,
        image: "https://images.unsplash.com/photo-1621605815971-fbc98d665033?auto=format&fit=crop&w=900&q=85",
      },
    ],
  },
  {
    id: "artisan-6",
    name: "Nadia Lindqvist",
    firstName: "Nadia",
    lastName: "Lindqvist",
    kind: "spa",
    role: "Body Massage",
    image: "https://images.unsplash.com/photo-1531746020798-e6953c6e8e04?auto=format&fit=crop&w=1600&q=85",
    actionPhoto: "https://images.unsplash.com/photo-1544161515-4ab6ce6db874?auto=format&fit=crop&w=1600&q=85",
    description:
      "Nadia eases sore backs, tight shoulders, and tired muscles after long workdays. You walk out feeling loose, light, and rested.",
    specialties: ["Back Massage", "Sore Muscles", "Stretch Care"],
    offers: [
      {
        id: "n-deep",
        name: "Deep Back & Body Massage",
        whatItIs: "Firm, steady pressure to loosen tight knots and sore backs.",
        price: 85,
        duration: 60,
        image: "https://images.unsplash.com/photo-1544161515-4ab6ce6db874?auto=format&fit=crop&w=900&q=85",
      },
      {
        id: "n-sport",
        name: "After-Work / Gym Recovery",
        whatItIs: "Works out tired legs, shoulders, and stiff joints.",
        price: 95,
        duration: 75,
        image: "https://images.unsplash.com/photo-1519823551278-64ac92734fb1?auto=format&fit=crop&w=900&q=85",
      },
      {
        id: "n-quick",
        name: "Quick Back & Neck Fix",
        whatItIs: "Focused 30-minute relief for desk and driving soreness.",
        price: 48,
        duration: 30,
        image: "https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=900&q=85",
      },
    ],
  },
  {
    id: "artisan-7",
    name: "Devon Brooks",
    firstName: "Devon",
    lastName: "Brooks",
    kind: "barber",
    role: "Grooming Barber",
    image: "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=1600&q=85",
    actionPhoto: "https://images.unsplash.com/photo-1621605815971-fbc98d665033?auto=format&fit=crop&w=1600&q=85",
    description:
      "Devon handles full haircut and beard combos for everyday wear, big meetings, or weddings — paying care to every small detail.",
    specialties: ["Cut & Beard", "Scalp Wash", "Wedding Ready"],
    offers: [
      {
        id: "d-vip",
        name: "Full Grooming Package",
        whatItIs: "Haircut, beard trim, hot towel, and cooling scalp wash.",
        price: 65,
        duration: 60,
        image: "https://images.unsplash.com/photo-1621605815971-fbc98d665033?auto=format&fit=crop&w=900&q=85",
      },
      {
        id: "d-event",
        name: "Wedding / Big Day Prep",
        whatItIs: "Unhurried cut, close razor finish, and quick face refresh.",
        price: 85,
        duration: 75,
        image: "https://images.unsplash.com/photo-1585747860715-2ba37e788b70?auto=format&fit=crop&w=900&q=85",
      },
      {
        id: "d-scalp",
        name: "Haircut + Deep Scalp Wash",
        whatItIs: "Clears dry scalp buildup and finishes with a sharp cut.",
        price: 48,
        duration: 45,
        image: "https://images.unsplash.com/photo-1560066984-138dadb4c035?auto=format&fit=crop&w=900&q=85",
      },
    ],
  },
  {
    id: "artisan-8",
    name: "Clara Moreau",
    firstName: "Clara",
    lastName: "Moreau",
    kind: "spa",
    role: "Spa Packages",
    image: "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=1600&q=85",
    actionPhoto: "https://images.unsplash.com/photo-1519823551278-64ac92734fb1?auto=format&fit=crop&w=1600&q=85",
    description:
      "Clara puts together full rest packages — body scrubs, hand & foot care, and combined haircut + spa visits so you feel brand new.",
    specialties: ["Full Spa Day", "Body Scrub", "Hands & Feet"],
    offers: [
      {
        id: "c-combo",
        name: "Haircut + Full Massage Day",
        whatItIs: "Get a fresh haircut first, then a 60-minute body massage.",
        price: 115,
        duration: 105,
        image: "https://images.unsplash.com/photo-1519823551278-64ac92734fb1?auto=format&fit=crop&w=900&q=85",
      },
      {
        id: "c-scrub",
        name: "Smooth Body Scrub & Lotion",
        whatItIs: "Gently buffs away dry skin and leaves you soft and fresh.",
        price: 70,
        duration: 50,
        image: "https://images.unsplash.com/photo-1570172619644-dfd03ed5d881?auto=format&fit=crop&w=900&q=85",
      },
      {
        id: "c-hands",
        name: "Clean Hands & Feet Care",
        whatItIs: "Warm soak, nail trim, rough-skin care, and foot rub.",
        price: 55,
        duration: 50,
        image: "https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=900&q=85",
      },
    ],
  },
];

// 4 Visual Steps in plain, easy words for both customers and barbers/spas
export const SIMPLE_STEPS: SimpleStepSlide[] = [
  {
    number: "01",
    gradientClass: "step-s1",
    headlineTop: "Pick haircut",
    headlineBottomPrefix: "or ",
    headlineItalic: "spa.",
    bullets: [
      {
        tag: "Easy for customers",
        line1: "Choose a haircut, shave, massage,",
        line2: "or face care in one simple tap.",
      },
      {
        tag: "Great for barbers & spas",
        line1: "Show your work clearly so new",
        line2: "people can find and book you.",
      },
    ],
    cards: [
      {
        image: "https://images.unsplash.com/photo-1585747860715-2ba37e788b70?auto=format&fit=crop&w=1100&q=85",
        wide: true,
        caption: "Haircuts & Spa Care",
        captionArrow: "→",
      },
      {
        image: "https://images.unsplash.com/photo-1503951914875-452162b0f3f1?auto=format&fit=crop&w=700&q=85",
        pick: true,
        chip: "Barber",
      },
      {
        image: "https://images.unsplash.com/photo-1544161515-4ab6ce6db874?auto=format&fit=crop&w=700&q=85",
        chip: "Spa",
      },
      {
        image: "https://images.unsplash.com/photo-1570172619644-dfd03ed5d881?auto=format&fit=crop&w=700&q=85",
        hideOnMobile: true,
      },
    ],
  },
  {
    number: "02",
    gradientClass: "step-s2",
    headlineTop: "Choose your",
    headlineItalic: "person.",
    bullets: [
      {
        tag: "Know who is helping you",
        line1: "Pick the barber or spa worker",
        line2: "you feel most comfortable with.",
      },
      {
        tag: "Built for workers too",
        line1: "Every barber and spa worker sees",
        line2: "their own bookings right away.",
      },
    ],
    cards: [
      {
        image: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=1100&q=85",
        wide: true,
        chip: "Open today",
        spinningChip: true,
        caption: "Trusted Barbers & Spa Pros",
        captionArrow: "→",
      },
      {
        image: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=700&q=85",
      },
      {
        image: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=700&q=85",
      },
      {
        image: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=700&q=85",
        hideOnMobile: true,
      },
    ],
  },
  {
    number: "03",
    gradientClass: "step-s3",
    headlineTop: "Pick a day",
    headlineBottomPrefix: "& ",
    headlineItalic: "time.",
    bullets: [
      {
        tag: "No phone calls needed",
        line1: "Pick a morning or evening time",
        line2: "from your phone in seconds.",
      },
      {
        tag: "No messy notebooks",
        line1: "Shops stay calm with clear times",
        line2: "and zero double bookings.",
      },
    ],
    cards: [
      {
        image: "https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=1100&q=85",
        wide: true,
        caption: "Pick Any Open Time",
        captionArrow: "→",
      },
      {
        image: "https://images.unsplash.com/photo-1599351431202-1e0f0137899a?auto=format&fit=crop&w=700&q=85",
        pick: true,
        chip: "Saved",
        focalPos: "center 30%",
      },
      {
        image: "https://images.unsplash.com/photo-1519823551278-64ac92734fb1?auto=format&fit=crop&w=700&q=85",
      },
      {
        image: "https://images.unsplash.com/photo-1621605815971-fbc98d665033?auto=format&fit=crop&w=700&q=85",
        pick: true,
        chip: "Saved",
        hideOnMobile: true,
      },
    ],
  },
  {
    number: "04",
    gradientClass: "step-s4",
    headlineTop: "Walk in &",
    headlineItalic: "enjoy.",
    bullets: [
      {
        tag: "Skip the waiting line",
        line1: "Come in at your chosen time and",
        line2: "sit right down — no waiting around.",
      },
      {
        tag: "Pay before or after",
        line1: "Pay online when you book or pay in",
        line2: "person right after your service.",
      },
    ],
    cards: [
      {
        image: "https://images.unsplash.com/photo-1517832606299-7ae9b720a186?auto=format&fit=crop&w=1100&q=85",
        wide: true,
        caption: "Tap Book Now to Start",
        captionArrow: "→",
        focalPos: "center 35%",
      },
      {
        image: "https://images.unsplash.com/photo-1560066984-138dadb4c035?auto=format&fit=crop&w=700&q=85",
        focalPos: "center 20%",
      },
      {
        image: "https://images.unsplash.com/photo-1503951914875-452162b0f3f1?auto=format&fit=crop&w=700&q=85",
      },
      {
        image: "https://images.unsplash.com/photo-1570172619644-dfd03ed5d881?auto=format&fit=crop&w=700&q=85",
        focalPos: "center 30%",
        hideOnMobile: true,
      },
    ],
  },
];

// Simple Services list for the dedicated /book page
export const BOOKING_PAGE_SERVICES = [
  {
    id: "svc-haircut",
    name: "Haircut & Wash",
    description: "Clean haircut, wash, and simple styling.",
    category: "Barber",
    price: 35,
    duration: 40,
  },
  {
    id: "svc-fade",
    name: "Skin Fade",
    description: "Sharp fade on the sides and neat top.",
    category: "Barber",
    price: 40,
    duration: 45,
  },
  {
    id: "svc-beard",
    name: "Beard Trim & Warm Towel",
    description: "Neat beard shape with a relaxing hot towel.",
    category: "Barber",
    price: 25,
    duration: 25,
  },
  {
    id: "svc-massage",
    name: "Full Body Massage",
    description: "Eases sore back, neck, and shoulder tension.",
    category: "Spa",
    price: 80,
    duration: 60,
  },
  {
    id: "svc-facial",
    name: "Refreshing Face Care",
    description: "Gentle deep clean and moisture for bright skin.",
    category: "Spa",
    price: 65,
    duration: 50,
  },
  {
    id: "svc-combo",
    name: "Haircut + Spa Relax Combo",
    description: "Full haircut, warm shave, and 45-minute massage.",
    category: "Both",
    price: 110,
    duration: 90,
  },
];

export const FALLBACK_SERVICES = BOOKING_PAGE_SERVICES;



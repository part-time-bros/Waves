/**
 * TWINWAVES: THE DIGITAL FRONTIER — World configuration
 *
 * Single source of truth for the world layout, the six destinations and every
 * piece of portfolio content shown inside them. The 3D scene, the mini-map, the
 * proximity system and the interior overlays all read from this file, so moving
 * a building here moves it everywhere.
 *
 * Coordinate system: Y is up. The visitor spawns to the south (+Z) and walks
 * north (-Z) down the wet neon road toward the TwinWaves Tower at the origin.
 */

export const WHATSAPP_NUMBER = '7034525123';
export const WHATSAPP_INTL = '917034525123';
export const BUSINESS_EMAIL = 'Parttimebros@gmail.com';

export function whatsappLink(message: string): string {
  return `https://wa.me/${WHATSAPP_INTL}?text=${encodeURIComponent(message)}`;
}

/** Neon palette — the whole world is graded from these. */
export const PALETTE = {
  backgroundDeep: '#070a14',
  surfaceDark: '#0d1120',
  horizon: '#1a1035',
  neonBlue: '#00c8ff',
  neonTeal: '#00ffcc',
  neonPink: '#ff2d9a',
  neonAmber: '#ff9900',
  neonRed: '#ff2020',
  chrome: '#dceeff',
  rain: '#b4dcff',
} as const;

/** Where the visitor appears on load, and where they are looking. */
export const SPAWN = { x: 0, y: 1.7, z: 56 } as const;

/**
 * Render layer for the backwater.
 *
 * The wet ground is a planar mirror at y=0 and the water sits at y=-0.35 —
 * near enough to coplanar that reflecting it lands its own image back on top
 * of itself, smearing teal across the whole plaza. drei's reflector renders
 * with its own camera on layer 0 and never copies the main camera's layers,
 * so putting the water on its own layer removes it from the reflection while
 * leaving it fully visible to the player.
 */
export const WATER_LAYER = 1;

/**
 * Scene fog density. Shared, because three.js only injects its fog chunks into
 * its own materials — every custom shader in `shaders/` applies fog itself and
 * must use the same value as the scene's `fogExp2`.
 */
export const FOG_DENSITY = 0.0092;

/** Ground/water split. Everything north of WATER_EDGE_Z is backwater. */
export const WATER_EDGE_Z = -20;
export const WORLD_RADIUS = 150;

/** Mini-map viewport in world units. */
export const MAP_BOUNDS = { minX: -72, maxX: 72, minZ: -62, maxZ: 70 } as const;

export type BuildingSlug =
  | 'clinic'
  | 'homestay'
  | 'salon'
  | 'photography'
  | 'restaurant'
  | 'tower';

export type ApproachStyle = 'door' | 'gangway' | 'bridge' | 'glass' | 'lobby';

export interface PortfolioItem {
  title: string;
  meta: string;
  body: string;
  tags: string[];
}

export interface BuildingConfig {
  slug: BuildingSlug;
  /** English name on the neon sign. */
  name: string;
  /** Malayalam name on the neon sign. */
  malayalam: string;
  /** Longer label used in the HUD tooltip and interior header. */
  category: string;
  /** Position of the structure's centre on the ground plane. */
  position: [number, number, number];
  /** Rotation around Y so facades face the plaza. */
  rotation: number;
  /** Footprint used for collision and for the mini-map icon. */
  footprint: [number, number, number];
  /** The point the visitor walks to in order to enter. */
  entrance: [number, number, number];
  /** Proximity radius, in units, at which the tooltip and door trigger fire. */
  triggerRadius: number;
  color: string;
  accent: string;
  /** Starting price in rupees, or null for the tower. */
  price: number | null;
  /** Whether the structure floats on the backwater. */
  onWater: boolean;
  approach: ApproachStyle;
  /** Headline shown on the glass nameplate when the door opens. */
  nameplate: string;
  tagline: string;
  ctaHeadline: string;
  ctaMalayalam: string;
  ambience: 'clinic' | 'homestay' | 'salon' | 'shutter' | 'restaurant' | 'lobby';
  portfolio: PortfolioItem[];
}

export const BUILDINGS: BuildingConfig[] = [
  {
    slug: 'clinic',
    name: 'CLINICS',
    malayalam: 'ക്ലിനിക്ക്',
    category: 'Clinics & Healthcare',
    position: [-36, 0, 22],
    rotation: Math.PI * 0.12,
    footprint: [16, 18, 16],
    entrance: [-36, 0, 32],
    triggerRadius: 9,
    color: PALETTE.neonBlue,
    accent: PALETTE.neonRed,
    price: 75000,
    onWater: false,
    approach: 'door',
    nameplate: 'Healthcare & Clinic Websites — Starting at ₹75,000',
    tagline: 'Appointment systems, AI triage and payments for Kerala clinics.',
    ctaHeadline: 'Get this for your clinic',
    ctaMalayalam: 'നിങ്ങളുടെ ക്ലിനിക്കിനായി ഇത് നേടൂ',
    ambience: 'clinic',
    portfolio: [
      {
        title: 'MediCare Clinic Trivandrum',
        meta: 'Full clinic platform · Live demo',
        body: 'A complete patient-facing clinic site: department directory, doctor profiles with live availability, and an appointment funnel that converts a phone-first audience without a single phone call.',
        tags: ['Next.js', 'Firebase', 'Responsive'],
      },
      {
        title: 'Appointment Booking System',
        meta: 'Scheduling engine',
        body: 'Slot-based booking with per-doctor calendars, buffer times and instant WhatsApp confirmation. Reception staff get a single dashboard instead of three notebooks.',
        tags: ['Realtime DB', 'WhatsApp API', 'Admin panel'],
      },
      {
        title: 'Gemini AI Chatbot',
        meta: 'Patient triage assistant',
        body: 'A bilingual assistant that answers timing, fee and department questions in Malayalam or English, then hands the patient straight into the booking flow.',
        tags: ['Gemini', 'Malayalam', 'Bilingual'],
      },
      {
        title: 'Razorpay Integration',
        meta: 'Payments & consultation fees',
        body: 'Consultation fees collected upfront with UPI, cards and netbanking. Automatic receipts, refund handling and a reconciliation view for the clinic accountant.',
        tags: ['Razorpay', 'UPI', 'Receipts'],
      },
    ],
  },
  {
    slug: 'homestay',
    name: 'HOMESTAY',
    malayalam: 'ഹോംസ്റ്റേ',
    category: 'Homestays & Hospitality',
    position: [-38, 0, -34],
    rotation: Math.PI * 0.06,
    footprint: [26, 9, 12],
    entrance: [-38, 0, -16],
    triggerRadius: 10,
    color: PALETTE.neonTeal,
    accent: '#ffcf7a',
    price: 60000,
    onWater: true,
    approach: 'gangway',
    nameplate: 'Homestay & Resort Websites — Starting at ₹60,000',
    tagline: 'Direct bookings, zero commission, full property management.',
    ctaHeadline: 'Bring your homestay online',
    ctaMalayalam: 'നിങ്ങളുടെ ഹോംസ്റ്റേ ഓൺലൈനിൽ എത്തിക്കൂ',
    ambience: 'homestay',
    portfolio: [
      {
        title: 'Venad House',
        meta: 'Heritage homestay · Live demo',
        body: 'A cinematic property site built to win the direct booking. Room stories, backwater galleries and a rate card that undercuts the OTA listing by the exact commission the owner used to lose.',
        tags: ['Direct booking', 'Gallery', 'SEO'],
      },
      {
        title: 'PMS Dashboard',
        meta: 'Property management system',
        body: 'Occupancy at a glance, per-room revenue, guest history and housekeeping status. Built for an owner running the property from a phone, not a back office.',
        tags: ['Dashboard', 'Analytics', 'Mobile-first'],
      },
      {
        title: 'Booking Calendar',
        meta: 'Availability engine',
        body: 'Seasonal pricing, minimum-stay rules and instant blocking across every connected channel so the same room never sells twice.',
        tags: ['Channel sync', 'Seasonal rates'],
      },
      {
        title: 'Admin Panel',
        meta: 'Owner control room',
        body: 'Edit rooms, rates, photos and offers without touching code. Every change is live in seconds and the site stays fast because content is statically revalidated.',
        tags: ['CMS', 'ISR', 'Role-based'],
      },
    ],
  },
  {
    slug: 'salon',
    name: 'BEAUTY',
    malayalam: 'സൗന്ദര്യം',
    category: 'Salons & Beauty',
    position: [36, 0, 22],
    rotation: -Math.PI * 0.12,
    footprint: [20, 10, 16],
    entrance: [36, 0, 32],
    triggerRadius: 9,
    color: PALETTE.neonPink,
    accent: '#c77dff',
    price: 50000,
    onWater: false,
    approach: 'glass',
    nameplate: 'Salon & Beauty Websites — Starting at ₹50,000',
    tagline: 'Booked-out calendars for salons, spas and bridal studios.',
    ctaHeadline: 'Make your salon the most booked in Kerala',
    ctaMalayalam: 'കേരളത്തിലെ ഏറ്റവും തിരക്കുള്ള സലൂൺ ആകൂ',
    ambience: 'salon',
    portfolio: [
      {
        title: 'Salon Demo Site',
        meta: 'Full service salon',
        body: 'Service menu with live pricing, stylist profiles and a booking flow that takes three taps from Instagram bio to confirmed slot.',
        tags: ['Booking', 'Instagram-ready'],
      },
      {
        title: 'Bridal Studio',
        meta: 'Premium bridal package site',
        body: 'A slow, luxurious editorial layout for bridal packages — the kind of site that justifies a premium price before the client ever asks for a quote.',
        tags: ['Editorial', 'Packages', 'Enquiry funnel'],
      },
      {
        title: 'Online Booking Integration',
        meta: 'Calendar + reminders',
        body: 'Stylist-level availability, deposit collection and automated WhatsApp reminders that cut no-shows dramatically.',
        tags: ['Deposits', 'Reminders', 'No-show guard'],
      },
      {
        title: 'Before / After Gallery',
        meta: 'Interactive component',
        body: 'A draggable split-image comparison built for touch. The single highest-converting element on every salon site we ship.',
        tags: ['Touch', 'Conversion', 'Reusable'],
      },
    ],
  },
  {
    slug: 'photography',
    name: 'PHOTOGRAPHY',
    malayalam: 'ഫോട്ടോ',
    category: 'Photography & Studios',
    position: [0, 0, -46],
    rotation: 0,
    footprint: [16, 16, 16],
    entrance: [0, 0, -16],
    triggerRadius: 10,
    color: PALETTE.chrome,
    accent: PALETTE.neonBlue,
    price: 55000,
    onWater: true,
    approach: 'bridge',
    nameplate: 'Photography Portfolios — Starting at ₹55,000',
    tagline: 'Gallery-grade portfolios that win the wedding enquiry.',
    ctaHeadline: 'Your work deserves a world-class portfolio',
    ctaMalayalam: 'നിങ്ങളുടെ സൃഷ്ടികൾക്ക് ലോകോത്തര പോർട്ട്ഫോളിയോ',
    ambience: 'shutter',
    portfolio: [
      {
        title: 'Arjun Nair Photography',
        meta: 'Trivandrum · Live demo',
        body: 'A photographer portfolio built like a gallery opening — full-bleed imagery, zero chrome, and a booking enquiry that appears exactly when the visitor is most impressed.',
        tags: ['Full-bleed', 'Wedding', 'Enquiry'],
      },
      {
        title: 'Lightbox Gallery',
        meta: 'Image system',
        body: 'Progressive AVIF/WebP delivery, keyboard navigation and a lightbox that opens instantly even on a village 4G connection.',
        tags: ['AVIF', 'Lazy load', 'Keyboard'],
      },
      {
        title: 'Client Booking Form',
        meta: 'Enquiry to contract',
        body: 'Date-aware enquiries that check availability before the client submits, with package selection and an automatic WhatsApp handoff.',
        tags: ['Availability', 'Packages'],
      },
      {
        title: 'Gemini AI Caption Generator',
        meta: 'Content assistant',
        body: 'Upload a shoot, get on-brand captions and alt text in Malayalam and English. Turns a two-hour posting chore into a two-minute one.',
        tags: ['Gemini', 'Alt text', 'Bilingual'],
      },
    ],
  },
  {
    slug: 'restaurant',
    name: 'RESTAURANT',
    malayalam: 'ഭക്ഷണം',
    category: 'Restaurants & Food',
    position: [38, 0, -34],
    rotation: -Math.PI * 0.06,
    footprint: [30, 11, 14],
    entrance: [38, 0, -16],
    triggerRadius: 10,
    color: PALETTE.neonAmber,
    accent: '#ffd166',
    price: 45000,
    onWater: true,
    approach: 'gangway',
    nameplate: 'Restaurant Websites — Starting at ₹45,000',
    tagline: 'Online ordering, reservations and QR menus that fill tables.',
    ctaHeadline: 'Fill every table. Every night.',
    ctaMalayalam: 'എല്ലാ രാത്രിയും എല്ലാ മേശയും നിറയ്ക്കൂ',
    ambience: 'restaurant',
    portfolio: [
      {
        title: 'Online Ordering',
        meta: 'Direct orders, no aggregator cut',
        body: 'A full ordering flow with live menu availability, delivery radius checks and UPI payment — every order lands in the kitchen without a 30% commission.',
        tags: ['UPI', 'Kitchen display', 'Zero commission'],
      },
      {
        title: 'Table Reservation System',
        meta: 'Seating & waitlist',
        body: 'Floor-plan aware reservations with turn-time estimates and an automated waitlist that texts guests when their table is ready.',
        tags: ['Floor plan', 'Waitlist', 'SMS'],
      },
      {
        title: 'QR Code Menu',
        meta: 'Contactless dine-in',
        body: 'One QR per table, an instantly editable menu, and dish photography that lifts average order value the day it goes live.',
        tags: ['QR', 'Live edits', 'Multilingual'],
      },
      {
        title: 'Delivery Partnership Widget',
        meta: 'Aggregator bridge',
        body: 'Keeps Swiggy and Zomato listings in sync with the house menu so prices and availability never contradict each other.',
        tags: ['Swiggy', 'Zomato', 'Sync'],
      },
    ],
  },
  {
    slug: 'tower',
    name: 'TWINWAVES',
    malayalam: 'ട്വിൻവേവ്സ്',
    category: 'About & Contact',
    position: [0, 0, 0],
    rotation: Math.PI * 0.25,
    footprint: [14, 40, 14],
    entrance: [0, 0, 12],
    triggerRadius: 11,
    color: '#ffffff',
    accent: PALETTE.neonBlue,
    price: null,
    onWater: false,
    approach: 'lobby',
    nameplate: 'TwinWaves Digital — Kerala',
    tagline: 'The studio behind every building in this world.',
    ctaHeadline: "Let's build yours",
    ctaMalayalam: 'നിങ്ങളുടേത് നമുക്ക് നിർമ്മിക്കാം',
    ambience: 'lobby',
    portfolio: [],
  },
];

export const BUILDINGS_BY_SLUG: Record<BuildingSlug, BuildingConfig> = Object.fromEntries(
  BUILDINGS.map((b) => [b.slug, b]),
) as Record<BuildingSlug, BuildingConfig>;

export const BUILDING_SLUGS = BUILDINGS.map((b) => b.slug);

/** Founders shown as holographic avatars in the tower lobby. */
export const FOUNDERS = [
  {
    name: 'Anandhu',
    role: 'Co-founder · Design & Experience',
    bio: 'Builds the part clients feel — motion, light and the moment a page earns trust.',
    color: PALETTE.neonBlue,
  },
  {
    name: 'Ananthakrishnan',
    role: 'Co-founder · Engineering & Systems',
    bio: 'Builds the part clients rely on — the booking engines, dashboards and integrations under the surface.',
    color: PALETTE.neonTeal,
  },
] as const;

/** Studio story, rendered as a neon timeline etched into the tower glass. */
export const TIMELINE = [
  { year: '2023', title: 'Two developers, one rented room', body: 'TwinWaves Digital starts in Kerala building sites for businesses that had been quoted lakhs for a template.' },
  { year: '2024', title: 'The hospitality breakthrough', body: 'Homestay and resort platforms with real property management ship, and direct bookings start replacing commission-heavy listings.' },
  { year: '2025', title: 'AI moves into production', body: 'Gemini-powered assistants, bilingual chatbots and caption tooling ship inside client products, not as demos.' },
  { year: '2026', title: 'The Digital Frontier', body: 'The studio portfolio becomes a first-person 3D world — the site you are standing in right now.' },
] as const;

export const BUSINESS_TYPES = [
  'Clinic / Healthcare',
  'Homestay / Resort',
  'Salon / Beauty',
  'Photography / Studio',
  'Restaurant / Food',
  'Other',
] as const;

export function formatPrice(price: number): string {
  return `₹${price.toLocaleString('en-IN')}`;
}

/**
 * index.js — TWINWAVES: THE DIGITAL FRONTIER
 *
 * The build brief requires the main entry file to be named `index.js`, so this
 * is it: the single place that describes and exports the world.
 *
 * Next.js's App Router owns HTTP routing itself (`app/page.tsx` renders the
 * world, `app/building/[slug]/page.tsx` renders each interior), so this file is
 * the *project* entry rather than a server entry — the manifest anything
 * embedding or introspecting the experience should read. Importing from here
 * gives you the world and its configuration without reaching into `components/`.
 *
 *   import { WORLD, BUILDINGS, mountInfo } from './index.js';
 */

export { WorldExperience } from './components/world/WorldExperience';
export { WorldScene } from './components/world/WorldScene';

export {
  BUILDINGS,
  BUILDINGS_BY_SLUG,
  BUILDING_SLUGS,
  PALETTE,
  SPAWN,
  FOUNDERS,
  TIMELINE,
  WHATSAPP_NUMBER,
  BUSINESS_EMAIL,
  whatsappLink,
  formatPrice,
} from './lib/worldConfig';

export { useWorldStore, playerTracker } from './store/worldStore';
export { getAudioEngine } from './lib/audio';

/** Identity and capabilities of this build. */
export const WORLD = {
  name: 'TwinWaves: The Digital Frontier',
  studio: 'TwinWaves Digital',
  location: 'Kerala, India',
  entry: 'app/page.tsx → components/world/WorldExperience.tsx',
  engine: 'Three.js r175 + React Three Fiber',
  framework: 'Next.js 15 App Router',
  physics: 'Cannon-ES',
  state: 'Zustand',
  animation: 'GSAP 3 + ScrollTrigger',
  audio: 'Web Audio (procedural) with Howler.js sample layer',
  buildings: 6,
  rainParticles: { desktop: 10000, mobile: 3000 },
  targetFps: { desktop: 60, mobile: 30 },
};

/** One-line summary, handy for embeds and status output. */
export function mountInfo() {
  return `${WORLD.name} — ${WORLD.buildings} buildings, ${WORLD.rainParticles.desktop} raindrops, ${WORLD.engine}`;
}

export default WORLD;

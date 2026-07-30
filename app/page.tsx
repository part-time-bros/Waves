/**
 * The world loader.
 *
 * The entire experience is a WebGL canvas that reads `window` on mount, so it
 * is imported client-side only. What ships in the server HTML instead is a
 * `<noscript>` copy of the studio's offer — which means the page is still
 * meaningful to a crawler and to anyone whose JavaScript never arrives.
 */

import dynamic from 'next/dynamic';

import { BUILDINGS, formatPrice, WHATSAPP_NUMBER } from '@/lib/worldConfig';

const WorldExperience = dynamic(
  () => import('@/components/world/WorldExperience').then((m) => m.WorldExperience),
  {
    loading: () => (
      <div className="flex h-[100dvh] w-full items-center justify-center bg-[#070a14]">
        <p className="display text-[11px] uppercase tracking-[0.34em] text-[#3d5a78]">
          Entering The Digital Frontier
        </p>
      </div>
    ),
  },
);

export default function Home() {
  return (
    <>
      <WorldExperience />

      <noscript>
        <div style={{ padding: '48px 20px', maxWidth: 720, margin: '0 auto', color: '#dceeff' }}>
          <h1 style={{ fontSize: 32, marginBottom: 8 }}>
            TwinWaves Digital — The Digital Frontier
          </h1>
          <p style={{ color: '#8fa8c4', marginBottom: 24 }}>
            A first-person 3D portfolio for a web studio in Kerala, India. This experience needs
            JavaScript. Here is what is inside it.
          </p>
          <ul style={{ lineHeight: 1.9 }}>
            {BUILDINGS.filter((b) => b.price !== null).map((building) => (
              <li key={building.slug}>
                <strong>{building.category}</strong> — {building.tagline} (from{' '}
                {formatPrice(building.price as number)})
              </li>
            ))}
          </ul>
          <p style={{ marginTop: 24 }}>WhatsApp {WHATSAPP_NUMBER}</p>
        </div>
      </noscript>
    </>
  );
}

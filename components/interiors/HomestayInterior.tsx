'use client';

/**
 * HomestayInterior.jsx — inside the kettuvallam.
 *
 * Warm amber light, exposed wooden beams, and glass walls with the glowing
 * backwater moving past outside. The portfolio hangs on the wall in wooden
 * frames, the way artwork would in a heritage property.
 */

import { BUILDINGS_BY_SLUG } from '@/lib/worldConfig';
import { InteriorIntro, InteriorShell, PortfolioCard, StatRow } from './InteriorShell';

const building = BUILDINGS_BY_SLUG.homestay;

function HomestayBackdrop() {
  return (
    <div className="absolute inset-0">
      {/* Lamplit interior. */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'linear-gradient(180deg, #1a1006 0%, #120b04 40%, #080602 100%)',
        }}
      />

      {/* Bioluminescent water seen through the glass wall. */}
      <div
        className="absolute inset-x-0 bottom-0 h-2/5 opacity-70"
        style={{
          background:
            'linear-gradient(to top, rgba(0,255,204,0.28), rgba(0,120,110,0.08) 55%, transparent)',
        }}
      />
      {/* Slow-moving glow bands standing in for water movement. */}
      {[0, 1, 2].map((i) => (
        <div
          key={i}
          className="animate-float absolute inset-x-0 opacity-40"
          style={{
            bottom: `${6 + i * 9}%`,
            height: '3px',
            background:
              'linear-gradient(90deg, transparent, rgba(0,255,204,0.55), transparent)',
            animationDelay: `${i * 1.4}s`,
            animationDuration: `${6 + i * 2}s`,
          }}
        />
      ))}

      {/* Exposed ceiling beams. */}
      <div className="absolute inset-x-0 top-0 h-full">
        {Array.from({ length: 7 }).map((_, i) => (
          <div
            key={i}
            className="absolute inset-x-0"
            style={{
              top: `${i * 5.5}%`,
              height: `${10 - i}px`,
              background: `linear-gradient(180deg, #3a2410, #1c1107)`,
              opacity: 0.55 - i * 0.06,
              transform: `perspective(700px) rotateX(${58 - i * 3}deg)`,
              boxShadow: '0 2px 12px rgba(0,0,0,0.6)',
            }}
          />
        ))}
      </div>

      {/* Warm lamp pools. */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(45% 40% at 18% 30%, rgba(255,190,110,0.16), transparent 70%), radial-gradient(40% 38% at 82% 42%, rgba(255,170,90,0.12), transparent 70%)',
        }}
      />
    </div>
  );
}

export default function HomestayInterior() {
  return (
    <InteriorShell slug="homestay" backdrop={<HomestayBackdrop />}>
      <InteriorIntro
        color={building.color}
        title="Stop paying commission on your own guests."
        malayalam="ഓരോ ബുക്കിംഗും നേരിട്ട് — കമ്മീഷൻ ഇല്ലാതെ"
        body="An OTA takes 15–20% of every night you sell. A property site that actually converts pays for itself in one season. We build the booking engine, the property management dashboard behind it, and the photography-first storytelling that makes someone choose your backwater over the next one."
      />

      <StatRow
        color={building.color}
        stats={[
          { value: '0%', label: 'commission on direct bookings' },
          { value: '18%', label: 'typical OTA cut you stop paying' },
          { value: '1', label: 'dashboard for every room and rate' },
          { value: '3–6 wk', label: 'to launch, photography included' },
        ]}
      />

      <div className="grid gap-5 sm:grid-cols-2">
        {building.portfolio.map((item, index) => (
          <PortfolioCard
            key={item.title}
            item={item}
            color={building.color}
            index={index}
            variant="frame"
          />
        ))}
      </div>

      {/* Rate comparison — the argument that closes the sale. */}
      <section data-reveal className="glass mt-12 overflow-hidden rounded-2xl">
        <div className="border-b border-white/10 p-6 sm:p-8">
          <p className="display text-[10px] uppercase tracking-[0.26em] text-[#00ffcc]/75">
            The maths
          </p>
          <h3 className="display mt-2 text-2xl font-semibold text-white sm:text-3xl">
            A ₹4,500 room, 200 nights a year
          </h3>
        </div>
        <div className="grid divide-y divide-white/10 sm:grid-cols-2 sm:divide-x sm:divide-y-0">
          <div className="p-6 sm:p-8">
            <p className="display text-[11px] uppercase tracking-[0.2em] text-white/40">
              Through an OTA
            </p>
            <p className="display mt-3 text-4xl font-bold text-white/70">₹7,20,000</p>
            <p className="mt-2 text-sm text-white/40">
              minus ₹1,62,000 commission at 18%
            </p>
            <p className="display mt-4 text-2xl font-semibold text-[#ff6b6b]">₹5,58,000 kept</p>
          </div>
          <div className="p-6 sm:p-8">
            <p className="display text-[11px] uppercase tracking-[0.2em] text-[#00ffcc]/75">
              Direct, on your own site
            </p>
            <p className="display mt-3 text-4xl font-bold text-white">₹7,20,000</p>
            <p className="mt-2 text-sm text-white/40">
              minus ₹60,000 one-time build and ~2% payment fees
            </p>
            <p className="display mt-4 text-2xl font-semibold text-[#00ffcc]">₹6,45,600 kept</p>
          </div>
        </div>
        <p className="border-t border-white/10 px-6 py-4 text-[12px] text-white/35 sm:px-8">
          Illustrative figures at a common Kerala homestay rate and occupancy — your numbers will
          differ, and we will run them with you before you commit.
        </p>
      </section>
    </InteriorShell>
  );
}

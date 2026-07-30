'use client';

/**
 * SalonInterior.jsx — dark marble and rose gold.
 *
 * Mirrors along the wall reflect the portfolio cards back at you, which is the
 * one visual idea a salon interior has to land. The before/after component is
 * live rather than illustrated, because it is the single highest-converting
 * element on every salon site we ship and it should be demonstrable here.
 */

import { useRef, useState } from 'react';

import { BUILDINGS_BY_SLUG } from '@/lib/worldConfig';
import { InteriorIntro, InteriorShell, PortfolioCard, StatRow } from './InteriorShell';

const building = BUILDINGS_BY_SLUG.salon;

function SalonBackdrop() {
  return (
    <div className="absolute inset-0">
      {/* Dark marble. */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'linear-gradient(160deg, #150a15 0%, #0d060f 45%, #060309 100%)',
        }}
      />
      {/* Veining. */}
      <div
        className="absolute inset-0 opacity-[0.13]"
        style={{
          backgroundImage:
            'repeating-linear-gradient(118deg, transparent 0 42px, rgba(255,190,225,0.5) 42px 43px, transparent 43px 96px), repeating-linear-gradient(64deg, transparent 0 70px, rgba(255,214,170,0.35) 70px 71px, transparent 71px 150px)',
        }}
      />

      {/* Mirror panels along the back wall. */}
      <div className="absolute inset-x-0 top-[12%] flex h-[46%] justify-center gap-4 px-6 opacity-55">
        {Array.from({ length: 5 }).map((_, i) => (
          <div
            key={i}
            className="h-full flex-1 rounded-t-full border border-[#ffd9b0]/25"
            style={{
              background:
                'linear-gradient(180deg, rgba(255,45,154,0.10), rgba(255,255,255,0.05) 45%, transparent)',
              boxShadow: 'inset 0 0 40px rgba(255,45,154,0.12), 0 0 30px rgba(255,45,154,0.08)',
            }}
          />
        ))}
      </div>

      {/* Breathing pink light. */}
      <div
        className="animate-pulse-glow absolute inset-0"
        style={{
          background:
            'radial-gradient(60% 50% at 50% 25%, rgba(255,45,154,0.20), transparent 70%)',
        }}
      />

      {/* Rose gold floor line. */}
      <div
        className="absolute inset-x-0 bottom-[28%] h-px"
        style={{
          background:
            'linear-gradient(90deg, transparent, rgba(255,200,150,0.65), transparent)',
        }}
      />
    </div>
  );
}

/** A real draggable before/after comparison — the component we ship. */
function BeforeAfter() {
  const [split, setSplit] = useState(52);
  const containerRef = useRef<HTMLDivElement>(null);

  const setFromClientX = (clientX: number) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    setSplit(Math.max(2, Math.min(98, ((clientX - rect.left) / rect.width) * 100)));
  };

  return (
    <section data-reveal className="glass mt-12 overflow-hidden rounded-2xl p-6 sm:p-8">
      <p className="display text-[10px] uppercase tracking-[0.26em] text-[#ff2d9a]/80">
        Component demo · before / after
      </p>
      <h3 className="display mt-2 text-2xl font-semibold text-white sm:text-3xl">
        Drag it. This is the live component.
      </h3>

      <div
        ref={containerRef}
        className="relative mt-6 h-56 cursor-ew-resize select-none overflow-hidden rounded-xl border border-white/10 sm:h-72"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          setFromClientX(e.clientX);
        }}
        onPointerMove={(e) => {
          if (e.buttons > 0) setFromClientX(e.clientX);
        }}
      >
        {/* "Before" — a flat, dated layout. */}
        <div className="absolute inset-0 bg-[#1a1016] p-5">
          <p className="display text-[10px] uppercase tracking-[0.2em] text-white/30">Before</p>
          <div className="mt-4 space-y-2">
            <div className="h-6 w-2/3 rounded bg-white/12" />
            <div className="h-2.5 w-full rounded bg-white/7" />
            <div className="h-2.5 w-5/6 rounded bg-white/7" />
            <div className="mt-4 h-16 w-full rounded bg-white/5" />
            <div className="h-8 w-28 rounded bg-white/10" />
          </div>
        </div>

        {/* "After" — the shipped design, clipped to the split. */}
        <div
          className="absolute inset-0 p-5"
          style={{
            clipPath: `inset(0 0 0 ${split}%)`,
            background:
              'linear-gradient(145deg, #2a0c22 0%, #150714 60%, #0c040c 100%)',
          }}
        >
          <p className="display text-[10px] uppercase tracking-[0.2em] text-[#ff2d9a]">After</p>
          <div className="mt-4 space-y-2">
            <div
              className="h-6 w-2/3 rounded"
              style={{ background: 'linear-gradient(90deg,#ff2d9a,#c77dff)' }}
            />
            <div className="h-2.5 w-full rounded bg-white/25" />
            <div className="h-2.5 w-5/6 rounded bg-white/18" />
            <div
              className="mt-4 h-16 w-full rounded border border-[#ff2d9a]/30"
              style={{ background: 'rgba(255,45,154,0.10)' }}
            />
            <div
              className="h-8 w-36 rounded-full"
              style={{ background: '#ff2d9a', boxShadow: '0 0 24px rgba(255,45,154,0.6)' }}
            />
          </div>
        </div>

        {/* Handle. */}
        <div
          className="pointer-events-none absolute inset-y-0 w-0.5 bg-white"
          style={{ left: `${split}%`, boxShadow: '0 0 16px rgba(255,255,255,0.8)' }}
        >
          <div className="absolute left-1/2 top-1/2 flex h-9 w-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-white/70 bg-black/70 text-[11px] text-white">
            ⇄
          </div>
        </div>
      </div>
    </section>
  );
}

export default function SalonInterior() {
  return (
    <InteriorShell slug="salon" backdrop={<SalonBackdrop />}>
      <InteriorIntro
        color={building.color}
        title="Be the salon people screenshot and send to a friend."
        malayalam="ഇൻസ്റ്റഗ്രാമിൽ നിന്ന് നേരിട്ട് ബുക്കിംഗിലേക്ക്"
        body="Your work is already good enough. What loses the booking is the three taps between an Instagram story and a confirmed slot. We close that gap: a service menu that prices itself clearly, stylist-level availability, deposits that stop no-shows, and a gallery that does the persuading."
      />

      <StatRow
        color={building.color}
        stats={[
          { value: '3 taps', label: 'from Instagram bio to booked' },
          { value: '−60%', label: 'no-shows once deposits are on' },
          { value: '24/7', label: 'bookings while you are cutting' },
          { value: '2–4 wk', label: 'to launch' },
        ]}
      />

      <div className="grid gap-4 sm:grid-cols-2">
        {building.portfolio.map((item, index) => (
          <PortfolioCard key={item.title} item={item} color={building.color} index={index} />
        ))}
      </div>

      <BeforeAfter />
    </InteriorShell>
  );
}

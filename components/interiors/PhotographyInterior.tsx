'use client';

/**
 * PhotographyInterior.jsx — film noir.
 *
 * Black walls, hard white spots, and prints hung as if for a gallery opening.
 * The lightbox is real: click a frame and it opens, with keyboard navigation,
 * because the lightbox *is* the deliverable in this category and describing one
 * would be weaker than showing it.
 */

import { useCallback, useEffect, useState } from 'react';

import { BUILDINGS_BY_SLUG } from '@/lib/worldConfig';
import { InteriorIntro, InteriorShell, PortfolioCard, StatRow } from './InteriorShell';

const building = BUILDINGS_BY_SLUG.photography;

/**
 * Stand-in artwork. Real client photography is not ours to redistribute, so the
 * gallery is filled with generated compositions in the world's own palette —
 * each one a deterministic gradient study rather than a stock photo.
 */
const PLATES = [
  { title: 'Backwater, 5:40am', tone: ['#0b2a3a', '#1d5f6e', '#7fd4c8'], caption: 'Long exposure, Alappuzha' },
  { title: 'Mandapam light', tone: ['#2a1206', '#8a3d12', '#f0a45a'], caption: 'Temple festival, Thrissur' },
  { title: 'Monsoon window', tone: ['#0a1020', '#1c3050', '#6f9bd8'], caption: 'Fort Kochi' },
  { title: 'The first look', tone: ['#2b0a1e', '#7a1c4a', '#ff9fc4'], caption: 'Wedding, Trivandrum' },
  { title: 'Theyyam', tone: ['#2c0705', '#a01f10', '#ffb03a'], caption: 'Kannur, night' },
  { title: 'Low tide', tone: ['#06161c', '#134048', '#57b9b0'], caption: 'Varkala' },
];

function Plate({ index, onOpen }: { index: number; onOpen: (index: number) => void }) {
  const plate = PLATES[index];
  return (
    <button
      type="button"
      data-reveal
      onClick={() => onOpen(index)}
      className="group relative aspect-[4/5] overflow-hidden border border-white/10 transition duration-500 hover:border-white/40"
      aria-label={`Open ${plate.title}`}
    >
      <div
        className="absolute inset-0 transition-transform duration-700 group-hover:scale-105"
        style={{
          background: `linear-gradient(155deg, ${plate.tone[0]} 0%, ${plate.tone[1]} 55%, ${plate.tone[2]} 100%)`,
        }}
      />
      {/* Grain. */}
      <div
        className="absolute inset-0 opacity-25 mix-blend-overlay"
        style={{
          backgroundImage:
            'repeating-conic-gradient(rgba(255,255,255,0.5) 0% 0.0006%, transparent 0% 0.0012%)',
        }}
      />
      {/* Gallery spotlight from above. */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(60% 42% at 50% -8%, rgba(255,255,255,0.32), transparent 68%), linear-gradient(to top, rgba(0,0,0,0.75), transparent 55%)',
        }}
      />
      <div className="absolute inset-x-0 bottom-0 p-4 text-left">
        <p className="display text-sm font-semibold text-white">{plate.title}</p>
        <p className="mt-0.5 text-[11px] text-white/50">{plate.caption}</p>
      </div>
      <span className="absolute right-3 top-3 rounded-full border border-white/25 bg-black/50 px-2 py-1 text-[9px] uppercase tracking-widest text-white/60 opacity-0 transition group-hover:opacity-100">
        View
      </span>
    </button>
  );
}

function Lightbox({
  index,
  onClose,
  onStep,
}: {
  index: number;
  onClose: () => void;
  onStep: (delta: number) => void;
}) {
  const plate = PLATES[index];

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      // Swallow Escape here so it closes the lightbox rather than the building.
      if (event.code === 'Escape') {
        event.stopPropagation();
        onClose();
      }
      if (event.code === 'ArrowRight') onStep(1);
      if (event.code === 'ArrowLeft') onStep(-1);
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [onClose, onStep]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/92 p-4 backdrop-blur-md"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={plate.title}
    >
      <div
        className="relative w-full max-w-3xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div
          className="aspect-[3/2] w-full rounded-sm"
          style={{
            background: `linear-gradient(155deg, ${plate.tone[0]} 0%, ${plate.tone[1]} 55%, ${plate.tone[2]} 100%)`,
            boxShadow: '0 0 120px rgba(255,255,255,0.10)',
          }}
        />
        <div className="mt-4 flex items-center justify-between gap-4">
          <div>
            <p className="display text-lg font-semibold text-white">{plate.title}</p>
            <p className="text-[12px] text-white/45">{plate.caption}</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onStep(-1)}
              className="rounded border border-white/20 px-3 py-2 text-white/60 transition hover:text-white"
              aria-label="Previous"
            >
              ←
            </button>
            <button
              type="button"
              onClick={() => onStep(1)}
              className="rounded border border-white/20 px-3 py-2 text-white/60 transition hover:text-white"
              aria-label="Next"
            >
              →
            </button>
            <button
              type="button"
              onClick={onClose}
              className="display rounded border border-white/20 px-3 py-2 text-[10px] uppercase tracking-[0.18em] text-white/60 transition hover:text-white"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function LensBackdrop() {
  return (
    <div className="absolute inset-0 bg-black">
      {/* Hard gallery spots on the back wall. */}
      {[18, 50, 82].map((x, i) => (
        <div
          key={x}
          className="absolute top-0 h-3/4"
          style={{
            left: `${x}%`,
            width: '30%',
            transform: 'translateX(-50%)',
            background:
              'radial-gradient(50% 60% at 50% 0%, rgba(255,255,255,0.16), transparent 72%)',
            animation: `tw-pulse-glow ${7 + i * 2}s ease-in-out infinite`,
          }}
        />
      ))}
      {/* Floor sheen. */}
      <div
        className="absolute inset-x-0 bottom-0 h-1/4"
        style={{
          background: 'linear-gradient(to top, rgba(255,255,255,0.07), transparent)',
        }}
      />
    </div>
  );
}

export default function PhotographyInterior() {
  const [lightbox, setLightbox] = useState<number | null>(null);

  const step = useCallback((delta: number) => {
    setLightbox((current) =>
      current === null ? null : (current + delta + PLATES.length) % PLATES.length,
    );
  }, []);

  return (
    <>
      <InteriorShell slug="photography" backdrop={<LensBackdrop />}>
        <InteriorIntro
          color={building.color}
          title="A portfolio that behaves like a gallery, not a folder."
          malayalam="നിങ്ങളുടെ ചിത്രങ്ങൾക്ക് അർഹമായ ഇടം"
          body="Photographers lose enquiries to load time and clutter. We build the opposite: full-bleed work, nothing competing with it, images that arrive instantly on a village 4G connection, and an enquiry form that appears at the exact moment someone is most impressed."
        />

        <StatRow
          color={building.color}
          stats={[
            { value: '<1.2s', label: 'largest contentful paint' },
            { value: 'AVIF', label: 'progressive image delivery' },
            { value: '100%', label: 'keyboard navigable lightbox' },
            { value: '2–4 wk', label: 'to launch' },
          ]}
        />

        <section className="mb-12">
          <p className="display mb-4 text-[10px] uppercase tracking-[0.26em] text-white/40">
            The gallery — click any frame
          </p>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
            {PLATES.map((_, index) => (
              <Plate key={index} index={index} onOpen={setLightbox} />
            ))}
          </div>
          <p className="mt-3 text-[11px] text-white/30">
            Compositions generated for this demo. Your gallery ships with your own work.
          </p>
        </section>

        <div className="grid gap-4 sm:grid-cols-2">
          {building.portfolio.map((item, index) => (
            <PortfolioCard
              key={item.title}
              item={item}
              color={building.color}
              index={index}
              variant="gallery"
            />
          ))}
        </div>
      </InteriorShell>

      {lightbox !== null && (
        <Lightbox index={lightbox} onClose={() => setLightbox(null)} onStep={step} />
      )}
    </>
  );
}

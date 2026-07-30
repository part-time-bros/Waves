'use client';

/**
 * BuildingTooltip.jsx — the card that slides in from the right when you get
 * close to something. This is the world's entire wayfinding UI: it names the
 * building, prices the work and tells you how to get in, then leaves.
 */

import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';

import { BUILDINGS_BY_SLUG, formatPrice, type BuildingSlug } from '@/lib/worldConfig';
import { useWorldStore } from '@/store/worldStore';
import { requestEnter } from '@/components/world/EntrySystem';

const ICONS: Record<BuildingSlug, string> = {
  clinic: '✚',
  homestay: '⌂',
  salon: '✦',
  photography: '◎',
  restaurant: '❋',
  tower: '▲',
};

export function BuildingTooltip() {
  const nearby = useWorldStore((s) => s.nearby);
  const isMobile = useWorldStore((s) => s.isMobile);
  const phase = useWorldStore((s) => s.phase);

  const cardRef = useRef<HTMLDivElement>(null);
  // Held one beat past `nearby` clearing so the card can animate out with its
  // content still in place.
  const [displayed, setDisplayed] = useState<BuildingSlug | null>(null);

  useEffect(() => {
    if (nearby) setDisplayed(nearby);
  }, [nearby]);

  useEffect(() => {
    const card = cardRef.current;
    if (!card) return;

    if (nearby) {
      gsap.fromTo(
        card,
        { x: 48, opacity: 0 },
        { x: 0, opacity: 1, duration: 0.45, ease: 'power3.out', overwrite: true },
      );
    } else {
      gsap.to(card, {
        x: 48,
        opacity: 0,
        duration: 0.3,
        ease: 'power2.in',
        overwrite: true,
        onComplete: () => setDisplayed(null),
      });
    }
  }, [nearby]);

  if (!displayed || (phase !== 'exploring' && phase !== 'ready')) return null;

  const building = BUILDINGS_BY_SLUG[displayed];

  return (
    <div
      ref={cardRef}
      className="glass pointer-events-auto w-[min(86vw,320px)] rounded-xl p-4 opacity-0"
      style={{ borderColor: `${building.color}44`, boxShadow: `0 0 40px ${building.color}22` }}
    >
      <div className="flex items-start gap-3">
        <span
          className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-sm font-bold"
          style={{ background: `${building.color}1f`, color: building.color }}
        >
          {ICONS[building.slug]}
        </span>

        <div className="min-w-0 flex-1">
          <p
            className="display truncate text-[13px] font-semibold uppercase tracking-[0.14em]"
            style={{ color: building.color }}
          >
            {building.category}
          </p>
          <p className="malayalam mt-0.5 text-[13px] text-white/55">{building.malayalam}</p>

          {building.price !== null ? (
            <p className="mt-2 text-sm text-white/85">
              Starting at{' '}
              <span className="display font-semibold text-white">{formatPrice(building.price)}</span>
            </p>
          ) : (
            <p className="mt-2 text-sm text-white/85">About the studio &amp; contact</p>
          )}

          <p className="mt-1 text-[12px] leading-snug text-white/45">{building.tagline}</p>
        </div>
      </div>

      {isMobile ? (
        <button
          type="button"
          onClick={() => requestEnter(building.slug)}
          className="display mt-3 w-full rounded-lg py-2.5 text-[11px] font-semibold uppercase tracking-[0.22em] text-[#04070d] transition active:scale-[0.98]"
          style={{ background: building.color }}
        >
          Tap to enter
        </button>
      ) : (
        <p className="display mt-3 flex items-center gap-2 border-t border-white/10 pt-2.5 text-[10px] uppercase tracking-[0.2em] text-white/40">
          <kbd className="rounded border border-white/15 bg-white/5 px-1.5 py-0.5 text-white/70">
            E
          </kbd>
          or walk in to explore
        </p>
      )}
    </div>
  );
}

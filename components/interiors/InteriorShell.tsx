'use client';

/**
 * The shared chrome every building interior sits inside.
 *
 * Each interior is effectively a standalone site, so they need one consistent
 * frame: how you got here, what this costs, how you leave, and how you get in
 * touch. What changes between them is the room — the backdrop each interior
 * supplies, which is what makes the clinic feel like a hospital lobby and the
 * lens studio feel like a gallery opening.
 *
 * Scroll-driven reveals use GSAP ScrollTrigger bound to this component's own
 * scroll container rather than the window, because the page body never scrolls.
 */

import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

import {
  BUILDINGS_BY_SLUG,
  formatPrice,
  whatsappLink,
  WHATSAPP_NUMBER,
  type BuildingSlug,
} from '@/lib/worldConfig';
import { useWorldStore } from '@/store/worldStore';

if (typeof window !== 'undefined') {
  gsap.registerPlugin(ScrollTrigger);
}

interface InteriorShellProps {
  slug: BuildingSlug;
  /** The room itself — rendered behind the content, non-interactive. */
  backdrop: React.ReactNode;
  children: React.ReactNode;
  /** Overrides the default CTA line. */
  ctaNote?: string;
}

export function InteriorShell({ slug, backdrop, children, ctaNote }: InteriorShellProps) {
  const building = BUILDINGS_BY_SLUG[slug];
  const exitBuilding = useWorldStore((s) => s.exitBuilding);

  const rootRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Esc leaves, as promised in the controls hint.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.code === 'Escape') exitBuilding();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [exitBuilding]);

  // Entry animation and scroll-driven reveals.
  useEffect(() => {
    const scroller = scrollRef.current;
    if (!scroller) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        rootRef.current,
        { opacity: 0 },
        { opacity: 1, duration: 0.65, ease: 'power2.out' },
      );

      gsap.fromTo(
        '[data-interior-header]',
        { y: -26, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.7, delay: 0.15, ease: 'power3.out' },
      );

      // Every element marked as a reveal rises into place as it scrolls in.
      gsap.utils.toArray<HTMLElement>('[data-reveal]').forEach((element, index) => {
        gsap.fromTo(
          element,
          { y: 42, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.75,
            ease: 'power3.out',
            delay: Math.min(index * 0.06, 0.35),
            scrollTrigger: {
              trigger: element,
              scroller,
              start: 'top 92%',
              toggleActions: 'play none none reverse',
            },
          },
        );
      });

      ScrollTrigger.refresh();
    }, rootRef);

    return () => ctx.revert();
  }, [slug]);

  const message = `Hi TwinWaves — I saw the ${building.category} showcase in The Digital Frontier${
    building.price ? ` (from ${formatPrice(building.price)})` : ''
  }. I'd like a quote.`;

  return (
    <div
      ref={rootRef}
      className="fixed inset-0 z-40 opacity-0"
      role="dialog"
      aria-modal="true"
      aria-label={`${building.category} showcase`}
    >
      {/* The room. */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">{backdrop}</div>

      {/* Depth vignette so content always reads over the room. */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(120% 90% at 50% 0%, transparent 20%, rgba(4,7,13,0.72) 78%), linear-gradient(to bottom, rgba(4,7,13,0.55), rgba(4,7,13,0.9))',
        }}
      />

      {/* Header. */}
      <header
        data-interior-header
        className="glass absolute inset-x-0 top-0 z-10 flex items-center gap-3 px-4 py-3 sm:px-6"
        style={{ borderBottomColor: `${building.color}33` }}
      >
        <span
          className="hidden h-9 w-1 shrink-0 rounded-full sm:block"
          style={{ background: building.color, boxShadow: `0 0 16px ${building.color}` }}
        />
        <div className="min-w-0 flex-1">
          <p
            className="display truncate text-[11px] font-semibold uppercase tracking-[0.26em]"
            style={{ color: building.color }}
          >
            {building.category}
          </p>
          <p className="malayalam truncate text-[13px] text-white/45">{building.malayalam}</p>
        </div>

        {building.price !== null && (
          <p className="hidden shrink-0 text-right text-[12px] text-white/50 sm:block">
            from{' '}
            <span className="display font-semibold text-white">{formatPrice(building.price)}</span>
          </p>
        )}

        <button
          type="button"
          onClick={exitBuilding}
          className="display shrink-0 rounded-lg border border-white/15 px-3 py-2 text-[10px] uppercase tracking-[0.2em] text-white/60 transition hover:border-white/40 hover:text-white"
        >
          <span className="hidden sm:inline">Esc · </span>Exit
        </button>
      </header>

      {/* Content. */}
      <div
        ref={scrollRef}
        className="interior-scroll absolute inset-0 z-[5] px-4 pb-28 pt-24 sm:px-6 sm:pt-28"
      >
        <div className="mx-auto max-w-5xl">
          {children}

          {/* CTA. */}
          <section
            data-reveal
            className="glass mt-14 overflow-hidden rounded-2xl p-6 sm:p-10"
            style={{
              borderColor: `${building.color}44`,
              boxShadow: `0 0 80px ${building.color}18`,
            }}
          >
            <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
              <div className="max-w-xl">
                <h2 className="display text-2xl font-bold leading-tight text-white sm:text-4xl">
                  {building.ctaHeadline}
                </h2>
                <p className="malayalam mt-2 text-base" style={{ color: building.color }}>
                  {building.ctaMalayalam}
                </p>
                <p className="mt-3 text-sm leading-relaxed text-white/55">
                  {ctaNote ??
                    (building.price !== null
                      ? `Projects in this category start at ${formatPrice(building.price)} and ship in 3–6 weeks. Message us and we'll send a fixed quote, not an estimate.`
                      : 'Tell us what you are building. We reply on WhatsApp within 24 hours.')}
                </p>
              </div>

              <div className="flex shrink-0 flex-col gap-2">
                <a
                  href={whatsappLink(message)}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="display flex items-center justify-center gap-2 rounded-xl px-6 py-3.5 text-[12px] font-bold uppercase tracking-[0.16em] text-[#04070d] transition hover:brightness-110"
                  style={{ background: building.color, boxShadow: `0 0 34px ${building.color}55` }}
                >
                  WhatsApp {WHATSAPP_NUMBER}
                </a>
                <button
                  type="button"
                  onClick={exitBuilding}
                  className="display rounded-xl border border-white/15 px-6 py-3 text-[11px] uppercase tracking-[0.16em] text-white/50 transition hover:border-white/35 hover:text-white"
                >
                  Back to the world
                </button>
              </div>
            </div>
          </section>

          <p className="mt-8 text-center text-[11px] tracking-wide text-white/25">
            TwinWaves Digital · Kerala, India · Press Esc to step back outside
          </p>
        </div>
      </div>
    </div>
  );
}

/* ── Shared building blocks used across the six interiors ─────────────────── */

export function InteriorIntro({
  title,
  malayalam,
  body,
  color,
}: {
  title: string;
  malayalam?: string;
  body: string;
  color: string;
}) {
  return (
    <section data-reveal className="mb-12 max-w-3xl">
      <h1 className="display text-3xl font-bold leading-[1.05] tracking-tight text-white sm:text-6xl">
        {title}
      </h1>
      {malayalam && (
        <p className="malayalam mt-3 text-lg" style={{ color }}>
          {malayalam}
        </p>
      )}
      <p className="mt-5 text-base leading-relaxed text-white/60 sm:text-lg">{body}</p>
    </section>
  );
}

export function PortfolioCard({
  item,
  color,
  index,
  variant = 'glass',
}: {
  item: { title: string; meta: string; body: string; tags: string[] };
  color: string;
  index: number;
  variant?: 'glass' | 'frame' | 'gallery' | 'menu';
}) {
  const base = 'group relative overflow-hidden transition duration-500';

  const variants = {
    glass: 'glass rounded-2xl p-6 hover:-translate-y-1',
    frame:
      'rounded-lg border-[6px] border-[#33210f] bg-[#120c06]/80 p-6 shadow-[0_18px_50px_rgba(0,0,0,0.6)] hover:-translate-y-1',
    gallery:
      'rounded-none border border-white/10 bg-black/70 p-6 hover:border-white/35 hover:bg-black/85',
    menu: 'rounded-xl border border-dashed border-white/15 bg-black/45 p-6 hover:border-solid',
  } as const;

  return (
    <article data-reveal className={`${base} ${variants[variant]}`}>
      {/* Colour wash that answers to hover. */}
      <div
        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500 group-hover:opacity-100"
        style={{ background: `radial-gradient(70% 60% at 15% 0%, ${color}1c, transparent 70%)` }}
      />

      <div className="relative">
        <div className="flex items-baseline gap-3">
          <span
            className="display text-[11px] font-bold tabular-nums"
            style={{ color }}
          >
            {String(index + 1).padStart(2, '0')}
          </span>
          <p className="display text-[10px] uppercase tracking-[0.24em] text-white/35">
            {item.meta}
          </p>
        </div>

        <h3 className="display mt-2 text-xl font-semibold leading-snug text-white sm:text-2xl">
          {item.title}
        </h3>

        <p className="mt-3 text-[14px] leading-relaxed text-white/55">{item.body}</p>

        <ul className="mt-4 flex flex-wrap gap-1.5">
          {item.tags.map((tag) => (
            <li
              key={tag}
              className="rounded-full border px-2.5 py-1 text-[10px] uppercase tracking-wider"
              style={{ borderColor: `${color}44`, color: `${color}` }}
            >
              {tag}
            </li>
          ))}
        </ul>
      </div>
    </article>
  );
}

export function StatRow({
  stats,
  color,
}: {
  stats: { value: string; label: string }[];
  color: string;
}) {
  return (
    <div data-reveal className="mb-12 grid grid-cols-2 gap-3 sm:grid-cols-4">
      {stats.map((stat) => (
        <div key={stat.label} className="glass-soft rounded-xl px-4 py-4">
          <p className="display text-2xl font-bold tabular-nums sm:text-3xl" style={{ color }}>
            {stat.value}
          </p>
          <p className="mt-1 text-[11px] leading-tight text-white/40">{stat.label}</p>
        </div>
      ))}
    </div>
  );
}

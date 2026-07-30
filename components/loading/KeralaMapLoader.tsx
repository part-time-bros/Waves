'use client';

/**
 * KeralaMapLoader.jsx — the way in.
 *
 * A black void in which the outline of Kerala draws itself like a circuit board
 * tracing a board. The line is real state geometry (see `lib/keralaOutline.ts`)
 * animated with stroke-dashoffset timed to actual load progress, so the drawing
 * genuinely tracks the world becoming ready rather than running a fixed
 * animation and hoping.
 *
 * When it completes the outline goes white-hot and shatters outward — the
 * fragments are copies of the same path, each flung along its own vector, which
 * keeps the shape recognisable as it breaks.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';

import { KERALA_PATH, KERALA_VIEWBOX } from '@/lib/keralaOutline';
import { PALETTE } from '@/lib/worldConfig';
import { useWorldStore } from '@/store/worldStore';
import { getAudioEngine } from '@/lib/audio';

const SHARD_COUNT = 14;

export function KeralaMapLoader() {
  const phase = useWorldStore((s) => s.phase);
  const progress = useWorldStore((s) => s.progress);
  const setPhase = useWorldStore((s) => s.setPhase);
  const setAudioEnabled = useWorldStore((s) => s.setAudioEnabled);

  const rootRef = useRef<HTMLDivElement>(null);
  const pathRef = useRef<SVGPathElement>(null);
  const glowRef = useRef<SVGPathElement>(null);
  const shardsRef = useRef<HTMLDivElement>(null);
  const [pathLength, setPathLength] = useState(1200);
  const [shattering, setShattering] = useState(false);

  // Shards fly out on evenly spread bearings with jittered speed.
  const shards = useMemo(
    () =>
      Array.from({ length: SHARD_COUNT }, (_, i) => {
        const angle = (i / SHARD_COUNT) * Math.PI * 2 + Math.random() * 0.4;
        const distance = 340 + Math.random() * 460;
        return {
          id: i,
          x: Math.cos(angle) * distance,
          y: Math.sin(angle) * distance * 0.75,
          rotation: (Math.random() - 0.5) * 150,
          scale: 0.5 + Math.random() * 0.8,
          duration: 0.9 + Math.random() * 0.7,
          clip: `polygon(${Array.from({ length: 4 }, () => `${Math.random() * 100}% ${Math.random() * 100}%`).join(', ')})`,
        };
      }),
    [],
  );

  useEffect(() => {
    if (pathRef.current) setPathLength(pathRef.current.getTotalLength());
  }, []);

  /** Runs the shatter, then hands the world over. */
  const enterWorld = useCallback(async () => {
    if (shattering) return;
    setShattering(true);

    // Audio has to start inside the user gesture that got us here.
    try {
      await getAudioEngine().start();
      setAudioEnabled(true);
    } catch {
      // Autoplay refusal is survivable — the world is not silent-dependent.
    }

    const timeline = gsap.timeline({
      onComplete: () => {
        setPhase('exploring');
      },
    });

    // White-hot before it breaks.
    timeline.to([pathRef.current, glowRef.current], {
      stroke: '#ffffff',
      strokeWidth: 2.6,
      duration: 0.32,
      ease: 'power2.in',
    });

    timeline.to(
      '[data-loader-copy]',
      { opacity: 0, y: -14, duration: 0.3, ease: 'power2.in' },
      '<',
    );

    // The intact outline gives way to the shards.
    timeline.set('[data-loader-outline]', { opacity: 0 });
    timeline.set(shardsRef.current, { opacity: 1 });

    timeline.to(
      '[data-shard]',
      {
        x: (i: number) => shards[i].x,
        y: (i: number) => shards[i].y,
        rotation: (i: number) => shards[i].rotation,
        scale: (i: number) => shards[i].scale,
        opacity: 0,
        duration: (i: number) => shards[i].duration,
        ease: 'power3.out',
        stagger: 0.012,
      },
      '<',
    );

    timeline.to(
      rootRef.current,
      { opacity: 0, duration: 0.6, ease: 'power2.inOut' },
      '-=0.55',
    );
  }, [shards, shattering, setPhase, setAudioEnabled]);

  // Keyboard shortcut for the impatient.
  useEffect(() => {
    if (phase !== 'ready') return;
    const onKey = (event: KeyboardEvent) => {
      if (event.code === 'Enter' || event.code === 'Space') enterWorld();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase, enterWorld]);

  if (phase !== 'loading' && phase !== 'ready') return null;

  const ready = phase === 'ready';
  const drawn = ready ? 1 : progress;
  const percent = Math.round(drawn * 100);

  return (
    <div
      ref={rootRef}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#04060c] px-6"
    >
      {/* Faint circuit grid behind the map. */}
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.16]"
        style={{
          backgroundImage:
            'linear-gradient(rgba(0,200,255,0.14) 1px, transparent 1px), linear-gradient(90deg, rgba(0,200,255,0.14) 1px, transparent 1px)',
          backgroundSize: '46px 46px',
          maskImage: 'radial-gradient(circle at 50% 45%, black 0%, transparent 72%)',
          WebkitMaskImage: 'radial-gradient(circle at 50% 45%, black 0%, transparent 72%)',
        }}
      />

      <div className="relative flex h-[52vh] max-h-[440px] items-center justify-center">
        <div data-loader-outline className="relative h-full">
          <svg
            viewBox={KERALA_VIEWBOX}
            className="h-full w-auto overflow-visible"
            fill="none"
            aria-hidden="true"
          >
            {/* Wide, low-opacity copy underneath = the bloom halo. */}
            <path
              ref={glowRef}
              d={KERALA_PATH}
              stroke={PALETTE.neonBlue}
              strokeWidth={5}
              strokeLinejoin="round"
              opacity={0.28}
              style={{
                strokeDasharray: pathLength,
                strokeDashoffset: pathLength * (1 - drawn),
                filter: 'blur(7px)',
                transition: 'stroke-dashoffset 420ms cubic-bezier(0.22, 1, 0.36, 1)',
              }}
            />
            <path
              ref={pathRef}
              d={KERALA_PATH}
              stroke={PALETTE.neonBlue}
              strokeWidth={1}
              strokeLinejoin="round"
              style={{
                strokeDasharray: pathLength,
                strokeDashoffset: pathLength * (1 - drawn),
                transition: 'stroke-dashoffset 420ms cubic-bezier(0.22, 1, 0.36, 1)',
              }}
            />
          </svg>

          {/* The bright head of the tracing line. */}
          {!ready && (
            <div
              className="pointer-events-none absolute inset-0 animate-pulse-glow"
              style={{
                background: `radial-gradient(circle at 50% ${100 - percent}%, rgba(0,200,255,0.18), transparent 42%)`,
              }}
            />
          )}
        </div>

        {/* Shatter fragments — clones of the outline, each clipped differently. */}
        <div
          ref={shardsRef}
          className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-0"
        >
          {shards.map((shard) => (
            <div
              key={shard.id}
              data-shard
              className="absolute h-full"
              style={{ clipPath: shard.clip }}
            >
              <svg
                viewBox={KERALA_VIEWBOX}
                className="h-full w-auto overflow-visible"
                fill="none"
                aria-hidden="true"
              >
                <path d={KERALA_PATH} stroke="#ffffff" strokeWidth={1.6} strokeLinejoin="round" />
              </svg>
            </div>
          ))}
        </div>
      </div>

      <div data-loader-copy className="relative mt-10 flex flex-col items-center text-center">
        <h1
          className="malayalam text-3xl font-bold tracking-wide text-[#9fe6ff] sm:text-4xl"
          style={{ textShadow: '0 0 24px rgba(0,200,255,0.55)' }}
        >
          ട്വിൻവേവ്സ് ഡിജിറ്റൽ
        </h1>
        <p className="display mt-3 text-xs uppercase tracking-[0.42em] text-[#5b7fa8] sm:text-sm">
          Entering The Digital Frontier
        </p>

        {/* Progress rail. */}
        <div className="mt-10 h-px w-[min(78vw,460px)] bg-white/10">
          <div
            className="h-px bg-[#00c8ff] transition-[width] duration-500 ease-out"
            style={{
              width: `${percent}%`,
              boxShadow: '0 0 12px #00c8ff, 0 0 30px rgba(0,200,255,0.6)',
            }}
          />
        </div>

        <div className="mt-4 flex h-12 items-center justify-center">
          {ready ? (
            <button
              type="button"
              onClick={enterWorld}
              className="group display cursor-pointer rounded-full border border-[#00c8ff]/45 bg-[#00c8ff]/[0.07] px-8 py-3 text-xs uppercase tracking-[0.3em] text-[#bfefff] transition hover:border-[#00c8ff] hover:bg-[#00c8ff]/15 hover:text-white"
              style={{ boxShadow: '0 0 26px rgba(0,200,255,0.22)' }}
            >
              Enter the world
              <span className="ml-3 inline-block transition-transform group-hover:translate-x-1">
                →
              </span>
            </button>
          ) : (
            <p className="display text-[11px] uppercase tracking-[0.34em] text-[#3d5a78]">
              Building the frontier · {percent}%
            </p>
          )}
        </div>

        {ready && (
          <p className="mt-1 text-[11px] tracking-wide text-[#3d5a78]">
            Headphones recommended · sound is generated live
          </p>
        )}
      </div>
    </div>
  );
}

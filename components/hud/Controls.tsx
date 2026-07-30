'use client';

/**
 * Controls.jsx — the dismissible hint.
 *
 * A world with no navigation needs exactly one moment of instruction. It
 * appears on arrival, can be dismissed, and re-surfaces only if the visitor has
 * not moved for a while — which is the signal that they are lost, not that they
 * are enjoying the view.
 */

import { useEffect, useRef, useState } from 'react';

import { playerTracker, useWorldStore } from '@/store/worldStore';

const DESKTOP_KEYS: [string, string][] = [
  ['WASD / ↑←↓→', 'Move'],
  ['Shift', 'Sprint'],
  ['Mouse', 'Look around'],
  ['E', 'Enter building'],
  ['Esc', 'Exit building'],
];

const MOBILE_KEYS: [string, string][] = [
  ['Joystick', 'Move'],
  ['Drag / tilt', 'Look around'],
  ['Tap prompt', 'Enter building'],
];

export function Controls() {
  const showHint = useWorldStore((s) => s.showControlsHint);
  const dismissHint = useWorldStore((s) => s.dismissControlsHint);
  const isMobile = useWorldStore((s) => s.isMobile);
  const pointerLocked = useWorldStore((s) => s.pointerLocked);
  const phase = useWorldStore((s) => s.phase);

  const [idlePrompt, setIdlePrompt] = useState(false);
  const lastMoved = useRef(Date.now());

  // Watch for a visitor who has stopped moving entirely.
  useEffect(() => {
    if (phase !== 'exploring') return;
    const timer = setInterval(() => {
      if (playerTracker.moving) {
        lastMoved.current = Date.now();
        setIdlePrompt(false);
      } else if (Date.now() - lastMoved.current > 22000) {
        setIdlePrompt(true);
      }
    }, 1500);
    return () => clearInterval(timer);
  }, [phase]);

  if (phase !== 'exploring' && phase !== 'ready') return null;

  const keys = isMobile ? MOBILE_KEYS : DESKTOP_KEYS;
  const visible = showHint || idlePrompt;

  return (
    <>
      {visible && (
        <div className="glass pointer-events-auto relative w-[min(88vw,300px)] rounded-xl p-4">
          <button
            type="button"
            onClick={() => {
              dismissHint();
              setIdlePrompt(false);
              lastMoved.current = Date.now();
            }}
            aria-label="Dismiss controls"
            className="absolute right-2 top-2 flex h-6 w-6 items-center justify-center rounded text-white/40 transition hover:bg-white/10 hover:text-white"
          >
            ✕
          </button>

          <p className="display text-[10px] uppercase tracking-[0.3em] text-white/40">Controls</p>

          <dl className="mt-3 space-y-1.5">
            {keys.map(([key, action]) => (
              <div key={key} className="flex items-center justify-between gap-3">
                <dt className="display shrink-0 rounded border border-white/12 bg-white/5 px-1.5 py-0.5 text-[10px] uppercase tracking-wider text-white/70">
                  {key}
                </dt>
                <dd className="text-[12px] text-white/50">{action}</dd>
              </div>
            ))}
          </dl>

          <p className="mt-3 border-t border-white/10 pt-2.5 text-[11px] leading-snug text-white/40">
            Six buildings surround the tower. Each one is a different thing we build.
          </p>
        </div>
      )}

      {/* Desktop reminder to grab the mouse. */}
      {!isMobile && !pointerLocked && phase === 'exploring' && (
        <div className="glass pointer-events-none mt-2 w-fit rounded-lg px-3 py-2">
          <p className="display text-[10px] uppercase tracking-[0.22em] text-white/55">
            Click to look around
          </p>
        </div>
      )}
    </>
  );
}

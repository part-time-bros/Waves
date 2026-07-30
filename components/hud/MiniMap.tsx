'use client';

/**
 * MiniMap.jsx — the only map in the world.
 *
 * A top-down SVG of the frontier with the player as a glowing dot. The dot and
 * its view cone are updated by writing SVG attributes directly from a rAF loop
 * rather than through React state: this runs at display refresh rate and a
 * re-render per frame would cost more than the entire 3D scene.
 */

import { useEffect, useRef } from 'react';

import { BUILDINGS, MAP_BOUNDS, WATER_EDGE_Z } from '@/lib/worldConfig';
import { playerTracker, useWorldStore } from '@/store/worldStore';

const VIEW_W = 160;
const VIEW_H = 150;

function toMapX(worldX: number): number {
  return ((worldX - MAP_BOUNDS.minX) / (MAP_BOUNDS.maxX - MAP_BOUNDS.minX)) * VIEW_W;
}

function toMapY(worldZ: number): number {
  return ((worldZ - MAP_BOUNDS.minZ) / (MAP_BOUNDS.maxZ - MAP_BOUNDS.minZ)) * VIEW_H;
}

const ICONS: Record<string, string> = {
  clinic: '✚',
  homestay: '⌂',
  salon: '✦',
  photography: '◎',
  restaurant: '❋',
  tower: '▲',
};

export function MiniMap() {
  const nearby = useWorldStore((s) => s.nearby);
  const playerRef = useRef<SVGGElement>(null);

  useEffect(() => {
    let frame = 0;

    const tick = () => {
      const group = playerRef.current;
      if (group) {
        const x = toMapX(playerTracker.x);
        const y = toMapY(playerTracker.z);
        // Heading 0 looks down -Z, which is up on the map.
        const degrees = (-playerTracker.heading * 180) / Math.PI;
        group.setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${degrees.toFixed(1)})`);
      }
      frame = requestAnimationFrame(tick);
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, []);

  const waterY = toMapY(WATER_EDGE_Z);

  return (
    <div className="relative h-[104px] w-[112px] shrink-0 overflow-hidden rounded-lg border border-white/10 bg-black/50">
      <svg viewBox={`0 0 ${VIEW_W} ${VIEW_H}`} className="h-full w-full" aria-label="World map">
        <defs>
          <radialGradient id="tw-player-glow">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#00c8ff" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="tw-water" x1="0" y1="1" x2="0" y2="0">
            <stop offset="0%" stopColor="#00ffcc" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#00ffcc" stopOpacity="0.02" />
          </linearGradient>
        </defs>

        {/* Backwaters. */}
        <rect x="0" y="0" width={VIEW_W} height={waterY} fill="url(#tw-water)" />
        <line x1="0" y1={waterY} x2={VIEW_W} y2={waterY} stroke="#00ffcc" strokeOpacity="0.4" strokeWidth="0.7" />

        {/* The road. */}
        <rect
          x={toMapX(-7.5)}
          y={toMapY(10)}
          width={toMapX(7.5) - toMapX(-7.5)}
          height={toMapY(72) - toMapY(10)}
          fill="#ffffff"
          fillOpacity="0.05"
        />

        {/* Plaza ring. */}
        <circle
          cx={toMapX(0)}
          cy={toMapY(0)}
          r={(toMapX(16) - toMapX(0))}
          fill="none"
          stroke="#00ffcc"
          strokeOpacity="0.3"
          strokeWidth="0.6"
        />

        {/* Buildings. */}
        {BUILDINGS.map((building) => {
          const x = toMapX(building.position[0]);
          const y = toMapY(building.position[2]);
          const isNear = nearby === building.slug;
          return (
            <g key={building.slug}>
              {isNear && (
                <circle cx={x} cy={y} r="9" fill={building.color} fillOpacity="0.18">
                  <animate attributeName="r" values="7;12;7" dur="2s" repeatCount="indefinite" />
                </circle>
              )}
              <rect
                x={x - 4}
                y={y - 4}
                width="8"
                height="8"
                rx="1.4"
                fill={building.color}
                fillOpacity={isNear ? 0.95 : 0.5}
              />
              <text
                x={x}
                y={y + 2.6}
                textAnchor="middle"
                fontSize="6"
                fill="#04070d"
                fontWeight="700"
              >
                {ICONS[building.slug]}
              </text>
            </g>
          );
        })}

        {/* Player: view cone plus dot, rotated to heading. */}
        <g ref={playerRef}>
          <circle r="10" fill="url(#tw-player-glow)" />
          <path d="M0,-11 L6,5 L0,2 L-6,5 Z" fill="#ffffff" fillOpacity="0.28" />
          <circle r="2.6" fill="#ffffff" />
          <circle r="4.4" fill="none" stroke="#ffffff" strokeOpacity="0.45" strokeWidth="0.7" />
        </g>
      </svg>

      <span className="display pointer-events-none absolute bottom-1 left-2 text-[7px] uppercase tracking-[0.24em] text-white/35">
        N ↑
      </span>
    </div>
  );
}

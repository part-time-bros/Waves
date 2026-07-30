'use client';

/**
 * The heads-up display.
 *
 * A dark glass bar at the bottom holding the map, the location and the studio
 * mark; the tooltip and controls hint float above it. The whole thing is
 * pointer-events-none except for the pieces that are actually interactive, so
 * it never steals a click meant for the world.
 */

import { WHATSAPP_NUMBER, whatsappLink } from '@/lib/worldConfig';
import { useWorldStore } from '@/store/worldStore';
import { getAudioEngine } from '@/lib/audio';

import { BuildingTooltip } from './BuildingTooltip';
import { Controls } from './Controls';
import { MiniMap } from './MiniMap';
import { DirectionArrow, MobileControls } from './MobileControls';

function AudioToggle() {
  const audioEnabled = useWorldStore((s) => s.audioEnabled);
  const setAudioEnabled = useWorldStore((s) => s.setAudioEnabled);

  return (
    <button
      type="button"
      onClick={async () => {
        const engine = getAudioEngine();
        if (!audioEnabled) {
          await engine.start();
          engine.setMuted(false);
          setAudioEnabled(true);
        } else {
          engine.setMuted(true);
          setAudioEnabled(false);
        }
      }}
      aria-label={audioEnabled ? 'Mute ambient sound' : 'Unmute ambient sound'}
      className="pointer-events-auto flex h-8 w-8 items-center justify-center rounded-md border border-white/10 text-white/55 transition hover:border-white/25 hover:text-white"
    >
      {audioEnabled ? '♪' : '✕'}
    </button>
  );
}

export function Hud() {
  const phase = useWorldStore((s) => s.phase);
  const isMobile = useWorldStore((s) => s.isMobile);

  const visible = phase === 'exploring' || phase === 'ready';

  return (
    <div
      className={`pointer-events-none fixed inset-0 z-20 transition-opacity duration-500 ${
        visible ? 'opacity-100' : 'opacity-0'
      }`}
      aria-hidden={!visible}
    >
      {/* Crosshair — a small anchor for a first-person camera. */}
      {!isMobile && phase === 'exploring' && (
        <div className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
          <div className="h-1 w-1 rounded-full bg-white/45 shadow-[0_0_6px_rgba(255,255,255,0.7)]" />
        </div>
      )}

      {/* Top-left: controls hint. */}
      <div className="absolute left-4 top-4 flex flex-col items-start gap-2 sm:left-6 sm:top-6">
        <Controls />
      </div>

      {/* Right: proximity tooltip and, on mobile, the direction arrow. */}
      <div className="absolute right-4 top-1/2 flex -translate-y-1/2 flex-col items-end gap-3 sm:right-6">
        {isMobile && <DirectionArrow />}
        <BuildingTooltip />
      </div>

      {/* Bottom bar. */}
      <div className="absolute inset-x-0 bottom-0 p-3 sm:p-4">
        <div className="glass pointer-events-auto mx-auto flex max-w-3xl items-center gap-3 rounded-xl p-2.5 sm:gap-4 sm:p-3">
          {!isMobile && <MiniMap />}

          <div className="min-w-0 flex-1">
            <p className="display flex items-center gap-2 text-[11px] uppercase tracking-[0.24em] text-white/45">
              <span className="inline-block h-1.5 w-1.5 rounded-full bg-[#00c8ff] shadow-[0_0_8px_#00c8ff]" />
              The Digital Frontier
            </p>
            <p className="display mt-1 truncate text-sm font-semibold tracking-tight text-white sm:text-base">
              TwinWaves Digital
              <span className="ml-2 font-normal text-white/35">Kerala, India</span>
            </p>
            <p className="malayalam mt-0.5 hidden truncate text-[11px] text-white/30 sm:block">
              ട്വിൻവേവ്സ് ഡിജിറ്റൽ — ദൈവത്തിന്റെ സ്വന്തം നാട്
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <AudioToggle />
            <a
              href={whatsappLink(
                "Hi TwinWaves — I just walked through The Digital Frontier and I'd like to talk about a website.",
              )}
              target="_blank"
              rel="noreferrer noopener"
              className="display pointer-events-auto rounded-lg bg-[#00c8ff] px-3 py-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#04070d] transition hover:bg-white sm:px-4 sm:text-[11px]"
            >
              <span className="hidden sm:inline">WhatsApp </span>
              {WHATSAPP_NUMBER}
            </a>
          </div>
        </div>
      </div>

      {isMobile && <MobileControls />}
    </div>
  );
}

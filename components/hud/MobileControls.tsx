'use client';

/**
 * Mobile navigation: nipplejs joystick, gyroscope permission, and the
 * directional arrow that replaces the mini-map.
 *
 * The arrow exists because a 112px map is unreadable on a phone but a visitor
 * still needs to know which way something is. It points at the nearest building
 * in screen space, showing distance, and turns into the building's colour when
 * you are close enough to walk in.
 */

import { useEffect, useRef, useState } from 'react';

import { BUILDINGS, type BuildingConfig } from '@/lib/worldConfig';
import { playerTracker, useWorldStore } from '@/store/worldStore';
import { movementInput } from '@/hooks/usePlayerMovement';
import { useGyroscope } from '@/hooks/useGyroscope';

/** nipplejs has no exported handle type; derive it from `create`. */
type JoystickCollection = ReturnType<typeof import('nipplejs')['create']>;

function Joystick() {
  const zoneRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const zone = zoneRef.current;
    if (!zone) return;

    let manager: JoystickCollection | null = null;
    let cancelled = false;

    // nipplejs touches `document` on import, so it can only load in the browser.
    import('nipplejs').then(({ default: nipplejs }) => {
      if (cancelled || !zone) return;

      manager = nipplejs.create({
        zone,
        mode: 'static',
        position: { left: '50%', top: '50%' },
        color: '#00c8ff',
        size: 108,
        fadeTime: 120,
        restOpacity: 0.55,
      });

      manager.on('move', (event) => {
        const data = event.data;
        if (!data?.vector) return;
        // nipplejs y is positive upward, which is forward.
        movementInput.forward = data.vector.y;
        movementInput.right = data.vector.x;
        movementInput.analog = true;
        // Push the stick most of the way out to run.
        movementInput.sprint = (data.force ?? 0) > 1.35;
      });

      manager.on('end', () => {
        movementInput.forward = 0;
        movementInput.right = 0;
        movementInput.sprint = false;
      });
    });

    return () => {
      cancelled = true;
      manager?.destroy();
      movementInput.forward = 0;
      movementInput.right = 0;
      movementInput.sprint = false;
    };
  }, []);

  return (
    <div
      ref={zoneRef}
      className="pointer-events-auto fixed bottom-24 left-6 h-[132px] w-[132px] touch-none rounded-full border border-white/10 bg-black/25 backdrop-blur-sm"
      aria-label="Movement joystick"
    />
  );
}

function DirectionArrow() {
  const arrowRef = useRef<HTMLDivElement>(null);
  const [target, setTarget] = useState<BuildingConfig | null>(null);
  const [distance, setDistance] = useState(0);

  useEffect(() => {
    let frame = 0;
    let lastSlug = '';

    const tick = () => {
      let nearest: BuildingConfig | null = null;
      let nearestDistance = Infinity;

      for (const building of BUILDINGS) {
        const d = Math.hypot(
          playerTracker.x - building.entrance[0],
          playerTracker.z - building.entrance[2],
        );
        if (d < nearestDistance) {
          nearest = building;
          nearestDistance = d;
        }
      }

      if (nearest) {
        if (nearest.slug !== lastSlug) {
          lastSlug = nearest.slug;
          setTarget(nearest);
        }
        setDistance(Math.round(nearestDistance));

        // Bearing to the target, relative to where the player is looking.
        const dx = nearest.entrance[0] - playerTracker.x;
        const dz = nearest.entrance[2] - playerTracker.z;
        const bearing = Math.atan2(dx, -dz);
        const relative = bearing - playerTracker.heading;

        if (arrowRef.current) {
          arrowRef.current.style.transform = `rotate(${(relative * 180) / Math.PI}deg)`;
        }
      }

      frame = requestAnimationFrame(tick);
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, []);

  if (!target) return null;

  const inRange = distance < target.triggerRadius;
  const color = inRange ? target.color : '#7ba7cc';

  return (
    <div className="glass pointer-events-none flex items-center gap-2.5 rounded-full px-3 py-2">
      <div
        ref={arrowRef}
        className="text-base leading-none transition-colors"
        style={{ color, filter: `drop-shadow(0 0 6px ${color})` }}
      >
        ▲
      </div>
      <div className="min-w-0">
        <p
          className="display truncate text-[10px] font-semibold uppercase tracking-[0.16em]"
          style={{ color }}
        >
          {target.name}
        </p>
        <p className="text-[10px] text-white/40">{inRange ? 'You have arrived' : `${distance}m`}</p>
      </div>
    </div>
  );
}

function MotionPermissionPrompt() {
  const { permission, requestPermission } = useGyroscope(true);
  const [dismissed, setDismissed] = useState(false);

  // Only iOS gates motion behind a prompt; everywhere else this resolves
  // silently and the prompt never renders.
  const needsPrompt =
    permission === 'unknown' &&
    typeof window !== 'undefined' &&
    typeof (window.DeviceOrientationEvent as unknown as { requestPermission?: unknown })
      ?.requestPermission === 'function';

  if (!needsPrompt || dismissed) return null;

  return (
    <div className="glass pointer-events-auto fixed left-1/2 top-6 z-30 w-[min(90vw,340px)] -translate-x-1/2 rounded-xl p-3.5">
      <p className="display text-[11px] uppercase tracking-[0.2em] text-[#7fe0ff]">
        Tilt to look around
      </p>
      <p className="mt-1.5 text-[12px] leading-snug text-white/55">
        Allow motion access and your phone becomes the camera. You can also drag to look.
      </p>
      <div className="mt-3 flex gap-2">
        <button
          type="button"
          onClick={async () => {
            await requestPermission();
            setDismissed(true);
          }}
          className="display flex-1 rounded-lg bg-[#00c8ff] py-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#04070d]"
        >
          Enable
        </button>
        <button
          type="button"
          onClick={() => setDismissed(true)}
          className="display rounded-lg border border-white/15 px-4 py-2 text-[11px] uppercase tracking-[0.16em] text-white/50"
        >
          No
        </button>
      </div>
    </div>
  );
}

export function MobileControls() {
  const phase = useWorldStore((s) => s.phase);
  if (phase !== 'exploring' && phase !== 'ready') return null;

  return (
    <>
      <MotionPermissionPrompt />
      <Joystick />
    </>
  );
}

export { DirectionArrow };

'use client';

/**
 * Code-split interior loading.
 *
 * Six interiors, each essentially a standalone site, would roughly double the
 * initial bundle if they shipped with the world. They don't: each is a separate
 * chunk fetched the moment the player commits to entering a building, which is
 * during the 1.45s camera fly-in — so by the time the camera arrives, the
 * interior is already there.
 */

import dynamic from 'next/dynamic';
import { useEffect } from 'react';

import type { BuildingSlug } from '@/lib/worldConfig';
import { useWorldStore } from '@/store/worldStore';

const loading = () => (
  <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#04070d]/85 backdrop-blur-sm">
    <div className="flex flex-col items-center gap-3">
      <div className="h-8 w-8 animate-spin rounded-full border-2 border-white/10 border-t-[#00c8ff]" />
      <p className="display text-[10px] uppercase tracking-[0.28em] text-white/40">Entering</p>
    </div>
  </div>
);

const INTERIORS: Record<BuildingSlug, React.ComponentType> = {
  clinic: dynamic(() => import('./ClinicInterior'), { ssr: false, loading }),
  homestay: dynamic(() => import('./HomestayInterior'), { ssr: false, loading }),
  salon: dynamic(() => import('./SalonInterior'), { ssr: false, loading }),
  photography: dynamic(() => import('./PhotographyInterior'), { ssr: false, loading }),
  restaurant: dynamic(() => import('./RestaurantInterior'), { ssr: false, loading }),
  tower: dynamic(() => import('./TowerInterior'), { ssr: false, loading }),
};

export function InteriorOverlay() {
  const phase = useWorldStore((s) => s.phase);
  const activeBuilding = useWorldStore((s) => s.activeBuilding);
  const exitBuilding = useWorldStore((s) => s.exitBuilding);

  // Interiors scroll; the world does not. Hand the body back on the way out.
  useEffect(() => {
    if (phase === 'inside') {
      document.body.style.overflow = 'hidden';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [phase]);

  // A browser back press should step outside rather than leave the site.
  useEffect(() => {
    if (phase !== 'inside' || !activeBuilding) return;

    window.history.pushState({ interior: activeBuilding }, '', `#${activeBuilding}`);
    const onPopState = () => exitBuilding();
    window.addEventListener('popstate', onPopState);

    return () => {
      window.removeEventListener('popstate', onPopState);
      if (window.location.hash) {
        window.history.replaceState(null, '', window.location.pathname + window.location.search);
      }
    };
  }, [phase, activeBuilding, exitBuilding]);

  if (phase !== 'inside' || !activeBuilding) return null;

  const Interior = INTERIORS[activeBuilding];
  return <Interior />;
}

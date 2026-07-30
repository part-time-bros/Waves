'use client';

/**
 * An interior rendered on its own, without the world behind it.
 *
 * The interiors are written against the world's state machine (they close by
 * setting the phase back to `exploring`). Arriving here by URL means there is
 * no world to go back to, so this component seeds the store into the `inside`
 * phase and redirects the exit to the world's front door instead.
 */

import { useEffect } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

import { BUILDINGS_BY_SLUG, type BuildingSlug } from '@/lib/worldConfig';
import { useWorldStore } from '@/store/worldStore';

const loading = () => (
  <div className="flex h-[100dvh] w-full items-center justify-center bg-[#04070d]">
    <div className="h-8 w-8 animate-spin rounded-full border-2 border-white/10 border-t-[#00c8ff]" />
  </div>
);

const INTERIORS: Record<BuildingSlug, React.ComponentType> = {
  clinic: dynamic(() => import('@/components/interiors/ClinicInterior'), { ssr: false, loading }),
  homestay: dynamic(() => import('@/components/interiors/HomestayInterior'), { ssr: false, loading }),
  salon: dynamic(() => import('@/components/interiors/SalonInterior'), { ssr: false, loading }),
  photography: dynamic(() => import('@/components/interiors/PhotographyInterior'), {
    ssr: false,
    loading,
  }),
  restaurant: dynamic(() => import('@/components/interiors/RestaurantInterior'), {
    ssr: false,
    loading,
  }),
  tower: dynamic(() => import('@/components/interiors/TowerInterior'), { ssr: false, loading }),
};

export function StandaloneInterior({ slug }: { slug: BuildingSlug }) {
  const router = useRouter();
  const building = BUILDINGS_BY_SLUG[slug];

  useEffect(() => {
    const store = useWorldStore.getState();
    store.enterBuilding(slug);
    store.setPhase('inside');
  }, [slug]);

  // The interiors' exit control sets the phase; here that means "go outside",
  // and outside is the world's entrance.
  const phase = useWorldStore((s) => s.phase);
  useEffect(() => {
    if (phase === 'exploring') router.push('/');
  }, [phase, router]);

  const Interior = INTERIORS[slug];

  return (
    <div className="h-[100dvh] w-full bg-[#04070d]">
      <Interior />

      {/* Standalone visitors get an explicit way into the full experience. */}
      <Link
        href="/"
        className="glass display fixed bottom-4 left-1/2 z-[45] -translate-x-1/2 rounded-full px-5 py-3 text-[10px] uppercase tracking-[0.22em] text-white/70 transition hover:text-white"
        style={{ borderColor: `${building.color}44` }}
      >
        Explore the whole world →
      </Link>
    </div>
  );
}

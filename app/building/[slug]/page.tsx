/**
 * Deep links into a single building.
 *
 * The world is the site, but a building's showcase is also the thing you send
 * someone: "here is what we do for clinics". These routes give each interior a
 * shareable, indexable URL and its own metadata, and they are code-split from
 * the world exactly as the in-world overlays are.
 */

import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import {
  BUILDINGS,
  BUILDINGS_BY_SLUG,
  formatPrice,
  type BuildingSlug,
} from '@/lib/worldConfig';
import { StandaloneInterior } from './StandaloneInterior';

export function generateStaticParams() {
  return BUILDINGS.map((building) => ({ slug: building.slug }));
}

export const dynamicParams = false;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const building = BUILDINGS_BY_SLUG[slug as BuildingSlug];
  if (!building) return { title: 'Not found — TwinWaves Digital' };

  const price = building.price !== null ? ` from ${formatPrice(building.price)}` : '';
  const title = `${building.category} — TwinWaves Digital`;
  const description = `${building.tagline}${price}. Part of The Digital Frontier, a first-person 3D portfolio by TwinWaves Digital, Kerala.`;

  return {
    title,
    description,
    openGraph: { title, description, type: 'article', locale: 'en_IN' },
  };
}

export default async function BuildingPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  if (!BUILDINGS_BY_SLUG[slug as BuildingSlug]) notFound();

  return <StandaloneInterior slug={slug as BuildingSlug} />;
}

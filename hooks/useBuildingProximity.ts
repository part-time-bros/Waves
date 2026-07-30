'use client';

/**
 * Proximity: the world's only navigation system.
 *
 * There are no menus, so "how close am I" has to do everything — open doors,
 * extend gangways, raise the tooltip, fade in a building's ambient sound and
 * decide what pressing E or tapping the screen means.
 *
 * The measurement runs in the render loop against the mutable `playerTracker`
 * rather than React state; only the *identity* of the nearest building is
 * pushed into the store, so walking around does not re-render the tree.
 */

import { useCallback, useRef } from 'react';
import { useFrame } from '@react-three/fiber';

import { BUILDINGS, type BuildingSlug } from '@/lib/worldConfig';
import { playerTracker, useWorldStore } from '@/store/worldStore';
import { getAudioEngine, type AmbienceKey } from '@/lib/audio';

export function distanceToEntrance(slug: BuildingSlug): number {
  const building = BUILDINGS.find((b) => b.slug === slug);
  if (!building) return Infinity;
  const dx = playerTracker.x - building.entrance[0];
  const dz = playerTracker.z - building.entrance[2];
  return Math.hypot(dx, dz);
}

/**
 * Per-building openness, smoothed. Read by each structure to drive its own
 * approach animation (door, gangway, bridge, glass tint).
 */
export type OpennessMap = Record<BuildingSlug, number>;

export function useProximitySystem() {
  const setNearby = useWorldStore((s) => s.setNearby);
  const openness = useRef<OpennessMap>({
    clinic: 0,
    homestay: 0,
    salon: 0,
    photography: 0,
    restaurant: 0,
    tower: 0,
  });
  const lastNearby = useRef<BuildingSlug | null>(null);
  const audioAccumulator = useRef(0);

  useFrame((_, delta) => {
    let nearest: BuildingSlug | null = null;
    let nearestDistance = Infinity;
    const weights: Partial<Record<AmbienceKey, number>> = {};

    for (const building of BUILDINGS) {
      const dx = playerTracker.x - building.entrance[0];
      const dz = playerTracker.z - building.entrance[2];
      const distance = Math.hypot(dx, dz);

      // Openness ramps from the trigger radius down to the doorstep.
      const target = distance < building.triggerRadius ? 1 : 0;
      const current = openness.current[building.slug];
      const speed = target > current ? 2.4 : 1.6;
      openness.current[building.slug] = current + (target - current) * Math.min(1, delta * speed);

      // Ambience reaches further than the door trigger so the sound arrives
      // before the building does.
      const audioRange = building.triggerRadius * 3.2;
      const weight = Math.max(0, 1 - distance / audioRange);
      weights[building.ambience] = Math.max(weights[building.ambience] ?? 0, weight * weight);

      if (distance < building.triggerRadius && distance < nearestDistance) {
        nearest = building.slug;
        nearestDistance = distance;
      }
    }

    if (nearest !== lastNearby.current) {
      lastNearby.current = nearest;
      setNearby(nearest);
      if (nearest) getAudioEngine().doorOpen();
    }

    // Ambience crossfades are ramps in the audio graph; recomputing them every
    // frame would keep cancelling the previous ramp.
    audioAccumulator.current += delta;
    if (audioAccumulator.current > 0.35) {
      audioAccumulator.current = 0;
      getAudioEngine().setAmbienceWeights(weights);
    }
  });

  return useCallback((slug: BuildingSlug) => openness.current[slug], []);
}

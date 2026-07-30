/**
 * Global world state.
 *
 * Deliberately small: the player position is written every frame from the 3D
 * loop, so it lives in a plain mutable ref-like object rather than in reactive
 * state. Only things the React tree actually needs to re-render on are stored
 * as Zustand state.
 */

import { create } from 'zustand';
import { SPAWN, type BuildingSlug } from '@/lib/worldConfig';

export type WorldPhase = 'loading' | 'ready' | 'exploring' | 'entering' | 'inside';

/** Written every frame by the 3D loop, read by the HUD on its own cadence. */
export const playerTracker = {
  // Widened from SPAWN's literal types — these are mutated every frame.
  x: SPAWN.x as number,
  z: SPAWN.z as number,
  /** Heading in radians, 0 = looking down -Z. */
  heading: 0,
  moving: false,
  sprinting: false,
  /** Surface the player is standing on, drives footstep timbre. */
  surface: 'asphalt' as 'asphalt' | 'wood' | 'plaza',
};

interface WorldState {
  phase: WorldPhase;
  /** 0..1 asset load progress driving the loader bar. */
  progress: number;
  /** Building the player is currently within trigger range of. */
  nearby: BuildingSlug | null;
  /** Building whose interior is open, if any. */
  activeBuilding: BuildingSlug | null;
  isMobile: boolean;
  audioEnabled: boolean;
  showControlsHint: boolean;
  pointerLocked: boolean;
  /** Rises toward 1 near the backwaters, drives rain density and audio. */
  rainIntensity: number;
  quality: 'high' | 'low';

  setPhase: (phase: WorldPhase) => void;
  setProgress: (progress: number) => void;
  setNearby: (slug: BuildingSlug | null) => void;
  enterBuilding: (slug: BuildingSlug) => void;
  exitBuilding: () => void;
  setIsMobile: (isMobile: boolean) => void;
  setAudioEnabled: (enabled: boolean) => void;
  dismissControlsHint: () => void;
  setPointerLocked: (locked: boolean) => void;
  setRainIntensity: (value: number) => void;
  setQuality: (quality: 'high' | 'low') => void;
}

export const useWorldStore = create<WorldState>((set, get) => ({
  phase: 'loading',
  progress: 0,
  nearby: null,
  activeBuilding: null,
  isMobile: false,
  audioEnabled: false,
  showControlsHint: true,
  pointerLocked: false,
  rainIntensity: 0.55,
  quality: 'high',

  setPhase: (phase) => set({ phase }),
  setProgress: (progress) => set({ progress: Math.min(1, Math.max(0, progress)) }),
  setNearby: (nearby) => {
    if (get().nearby !== nearby) set({ nearby });
  },
  enterBuilding: (slug) => set({ phase: 'entering', activeBuilding: slug }),
  exitBuilding: () => set({ phase: 'exploring', activeBuilding: null }),
  setIsMobile: (isMobile) => set({ isMobile, quality: isMobile ? 'low' : 'high' }),
  setAudioEnabled: (audioEnabled) => set({ audioEnabled }),
  dismissControlsHint: () => set({ showControlsHint: false }),
  setPointerLocked: (pointerLocked) => set({ pointerLocked }),
  setRainIntensity: (value) => {
    // Coarse quantisation — this is driven from the render loop and must not
    // trigger a React update on every frame.
    const next = Math.round(value * 20) / 20;
    if (get().rainIntensity !== next) set({ rainIntensity: next });
  },
  setQuality: (quality) => set({ quality }),
}));

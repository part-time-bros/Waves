'use client';

/**
 * WorldScene.jsx — the Digital Frontier itself.
 *
 * Assembly order matters here: the proximity system is created first so every
 * structure can read its own openness, and the loader progress is reported once
 * the scene's first real frames are on screen rather than when React mounts.
 */

import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';

import { FOG_DENSITY, PALETTE, WATER_EDGE_Z, WATER_LAYER } from '@/lib/worldConfig';
import { useWorldStore } from '@/store/worldStore';
import { useProximitySystem } from '@/hooks/useBuildingProximity';

import { Backwater } from './Backwater';
import { Buildings } from './Buildings';
import { CameraRig } from './CameraRig';
import { Effects } from './Effects';
import { EntrySystem } from './EntrySystem';
import { Ground } from './Ground';
import { Mountains } from './Mountains';
import { NeonEnvironment } from './NeonEnvironment';
import { NightSky } from './NightSky';
import { Player } from './Player';
import { Rain } from './Rain';
import { TwinWavesTower } from './TwinWavesTower';
import { Vegetation } from './Vegetation';

/**
 * Reports readiness once the renderer has actually drawn a few frames.
 * `useProgress` only tracks loader-managed assets, and this world has almost
 * none — its cost is shader compilation and canvas texture generation, which
 * only "finish" when frames start arriving at a steady rate.
 */
function ReadinessProbe() {
  const gl = useThree((state) => state.gl);
  const scene = useThree((state) => state.scene);
  const camera = useThree((state) => state.camera);
  const frames = useRef(0);
  const setProgress = useWorldStore((s) => s.setProgress);
  const done = useRef(false);

  useEffect(() => {
    // Compile every material up front so the first walk is not a slideshow of
    // shader stalls.
    try {
      gl.compile(scene, camera);
    } catch {
      // Compilation is an optimisation; never let it block the world.
    }
  }, [gl, scene, camera]);

  useFrame(() => {
    if (done.current) return;
    frames.current += 1;
    // Ramp the last stretch of the bar across the first 40 rendered frames.
    setProgress(0.55 + Math.min(0.45, (frames.current / 40) * 0.45));
    if (frames.current >= 40) {
      done.current = true;
      const state = useWorldStore.getState();
      if (state.phase === 'loading') state.setPhase('ready');
    }
  });

  return null;
}

export function WorldScene() {
  const getOpenness = useProximitySystem();
  const camera = useThree((state) => state.camera);

  // The backwater lives on its own layer to keep it out of the ground's
  // reflection; the player still has to see it.
  useEffect(() => {
    camera.layers.enable(WATER_LAYER);
  }, [camera]);

  return (
    <>
      {/* Fog is what turns a set of objects into a city at night. */}
      <fogExp2 attach="fog" args={[PALETTE.backgroundDeep, FOG_DENSITY]} />
      <color attach="background" args={[PALETTE.backgroundDeep]} />

      <NeonEnvironment />

      {/* Base illumination. The world is lit almost entirely by its own signs;
          these two only stop unlit faces from going pure black. */}
      <ambientLight intensity={0.1} color="#3a4d78" />
      <hemisphereLight args={['#1a2848', '#04070d', 0.3]} />
      <directionalLight position={[-40, 60, -30]} intensity={0.18} color="#6f8fd0" />

      <NightSky />
      <Mountains />
      <Ground />
      <Backwater />
      <Vegetation />

      <Buildings getOpenness={getOpenness} />
      <TwinWavesTower getOpenness={getOpenness} />

      <Rain />

      {/* Teal wash where the water meets the shore. Kept tight and low: given
          any real radius this becomes a pool of light in the middle of the
          plaza rather than a glow at the water's edge. */}
      <pointLight
        position={[0, 1.4, WATER_EDGE_Z - 1]}
        color={PALETTE.neonTeal}
        intensity={22}
        distance={16}
        decay={2}
      />

      <Player />
      <CameraRig />
      <EntrySystem />
      <ReadinessProbe />

      <Effects />
    </>
  );
}

/** Shared renderer configuration for the Canvas. */
export const rendererProps = {
  antialias: false,
  alpha: false,
  powerPreference: 'high-performance' as const,
  stencil: false,
  depth: true,
};

export const cameraProps = {
  fov: 70,
  near: 0.1,
  far: 600,
  position: [0, 1.7, 56] as [number, number, number],
};

export const toneMapping = THREE.ACESFilmicToneMapping;

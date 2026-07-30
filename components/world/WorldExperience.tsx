'use client';

/**
 * The whole experience: canvas, loader, HUD and interiors.
 *
 * This is the only component that knows the world is a WebGL canvas rather than
 * a page. It also owns the two decisions that have to be made before anything
 * renders — is this a phone, and can this device run WebGL at all — because
 * both change what gets mounted rather than how it looks.
 */

import { useEffect, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { AdaptiveDpr, AdaptiveEvents, Preload } from '@react-three/drei';
import * as THREE from 'three';

import { KeralaMapLoader } from '@/components/loading/KeralaMapLoader';
import { Hud } from '@/components/hud/Hud';
import { InteriorOverlay } from '@/components/interiors/InteriorOverlay';
import { WorldScene } from '@/components/world/WorldScene';
import { useKeyboardControls } from '@/hooks/usePlayerMovement';
import { useWorldStore } from '@/store/worldStore';
import { SPAWN } from '@/lib/worldConfig';
import { NoWebGLFallback } from '@/components/NoWebGLFallback';

const MOBILE_BREAKPOINT = 768;

function detectWebGL(): boolean {
  if (typeof document === 'undefined') return true;
  try {
    const canvas = document.createElement('canvas');
    return Boolean(
      canvas.getContext('webgl2') ??
        canvas.getContext('webgl') ??
        canvas.getContext('experimental-webgl'),
    );
  } catch {
    return false;
  }
}

export function WorldExperience() {
  const setIsMobile = useWorldStore((s) => s.setIsMobile);
  const setProgress = useWorldStore((s) => s.setProgress);
  const phase = useWorldStore((s) => s.phase);

  const [supported, setSupported] = useState<boolean | null>(null);

  // Keyboard is live only while the world has the input.
  useKeyboardControls(phase === 'exploring' || phase === 'ready');

  useEffect(() => {
    setSupported(detectWebGL());

    const applyBreakpoint = () => {
      setIsMobile(window.innerWidth < MOBILE_BREAKPOINT);
    };
    applyBreakpoint();
    window.addEventListener('resize', applyBreakpoint);

    // The loader's first half covers font loading and chunk fetch; the scene
    // takes it from 0.55 once frames start arriving.
    setProgress(0.12);
    const steps = [0.24, 0.36, 0.48, 0.55];
    const timers = steps.map((value, index) =>
      window.setTimeout(() => {
        const state = useWorldStore.getState();
        if (state.progress < value) state.setProgress(value);
      }, 260 * (index + 1)),
    );

    return () => {
      window.removeEventListener('resize', applyBreakpoint);
      timers.forEach(clearTimeout);
    };
  }, [setIsMobile, setProgress]);

  if (supported === false) return <NoWebGLFallback />;

  return (
    <main className="relative h-[100dvh] w-full overflow-hidden bg-[#070a14]">
      <Canvas
        shadows={false}
        dpr={[1, 1.75]}
        gl={{
          antialias: false,
          alpha: false,
          powerPreference: 'high-performance',
          stencil: false,
          // The post-processing chain expects a linear working space and does
          // its own tone mapping at the end of the stack.
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 0.95,
        }}
        camera={{ fov: 70, near: 0.1, far: 600, position: [SPAWN.x, SPAWN.y, SPAWN.z] }}
        // Pointer events are handled manually; skip R3F's raycasting entirely.
        raycaster={{ enabled: false } as never}
      >
        <WorldScene />
        <AdaptiveDpr pixelated={false} />
        <AdaptiveEvents />
        <Preload all />
      </Canvas>

      <Hud />
      <InteriorOverlay />
      <KeralaMapLoader />
    </main>
  );
}

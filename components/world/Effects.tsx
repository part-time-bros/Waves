'use client';

/**
 * The post-processing stack — where the neon actually happens.
 *
 * Bloom does the heavy lifting: every emissive material in the world is
 * authored expecting it. Chromatic aberration and vignette are kept very low;
 * at the strengths that look impressive in a screenshot they make a
 * walkable world nauseating.
 *
 * Note on SSR: the brief asks for a screen-space reflection pass. It was
 * removed from @react-three/postprocessing v3, and the wet ground it was meant
 * for is a single flat plane, so reflections are done properly with planar
 * reflection in `Ground.tsx` instead. Mobile drops depth of field and
 * aberration entirely and halves the bloom resolution, per the brief's
 * performance targets.
 */

import { useMemo } from 'react';
import {
  Bloom,
  ChromaticAberration,
  DepthOfField,
  EffectComposer,
  Noise,
  Vignette,
} from '@react-three/postprocessing';
import { BlendFunction, KernelSize } from 'postprocessing';
import * as THREE from 'three';

import { useWorldStore } from '@/store/worldStore';

export function Effects() {
  const quality = useWorldStore((s) => s.quality);
  const isMobile = useWorldStore((s) => s.isMobile);

  const aberrationOffset = useMemo(() => new THREE.Vector2(0.0004, 0.0007), []);

  if (isMobile) {
    return (
      <EffectComposer multisampling={0} enableNormalPass={false}>
        <Bloom
          intensity={0.7}
          luminanceThreshold={0.62}
          luminanceSmoothing={0.28}
          mipmapBlur
          kernelSize={KernelSize.MEDIUM}
          resolutionScale={0.5}
        />
        <Vignette offset={0.28} darkness={0.62} blendFunction={BlendFunction.NORMAL} />
      </EffectComposer>
    );
  }

  return (
    <EffectComposer multisampling={quality === 'high' ? 4 : 0} enableNormalPass={false}>
      {/* A high threshold is the whole trick: only genuinely emissive surfaces
          — signs, beacons, water glow — cross it, so the neon glows and the
          architecture around it stays legible instead of washing out. */}
      <Bloom
        intensity={0.78}
        luminanceThreshold={0.62}
        luminanceSmoothing={0.26}
        mipmapBlur
        kernelSize={KernelSize.LARGE}
      />
      {/* Deliberately shallow. Depth of field on a camera the visitor is
          steering reads as blurry rather than cinematic, so this only softens
          the far mountains. */}
      <DepthOfField focusDistance={0.05} focalLength={0.5} bokehScale={1.3} height={480} />
      <ChromaticAberration
        offset={aberrationOffset}
        radialModulation
        modulationOffset={0.35}
        blendFunction={BlendFunction.NORMAL}
      />
      <Noise opacity={0.028} blendFunction={BlendFunction.OVERLAY} />
      <Vignette offset={0.24} darkness={0.7} blendFunction={BlendFunction.NORMAL} />
    </EffectComposer>
  );
}

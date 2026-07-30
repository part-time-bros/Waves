'use client';

/**
 * The shared glass material.
 *
 * Every facade in the world — temple panels, houseboat hulls, the salon's
 * refracting front, the tower monolith — is this one shader with different
 * tints, so the city reads as a single material system.
 *
 * `pulse` is driven per-building: the salon breathes with it, the clinic's
 * doors ride it, the tower uses it for the beacon sweep.
 */

import { forwardRef, useImperativeHandle, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

import { glassFragmentShader, glassVertexShader } from '@/shaders/glass.glsl';
import { FOG_DENSITY, PALETTE } from '@/lib/worldConfig';

export interface GlassSurfaceProps {
  tint?: string;
  neon: string;
  opacity?: number;
  rimPower?: number;
  scanSpeed?: number;
  /** 0..1 extra emission, animated by the owning building. */
  pulse?: number;
}

export interface GlassSurfaceHandle {
  setPulse: (value: number) => void;
}

export const GlassSurface = forwardRef<GlassSurfaceHandle, GlassSurfaceProps>(
  function GlassSurface(
    { tint = '#060912', neon, opacity = 0.34, rimPower = 2.6, scanSpeed = 0.6, pulse = 0 },
    ref,
  ) {
    const materialRef = useRef<THREE.ShaderMaterial>(null);

    const uniforms = useMemo(
      () => ({
        uTint: { value: new THREE.Color(tint) },
        uNeon: { value: new THREE.Color(neon) },
        uTime: { value: 0 },
        uOpacity: { value: opacity },
        uRimPower: { value: rimPower },
        uScanSpeed: { value: scanSpeed },
        uPulse: { value: pulse },
        uFogColor: { value: new THREE.Color(PALETTE.backgroundDeep) },
        uFogDensity: { value: FOG_DENSITY },
      }),
      [tint, neon, opacity, rimPower, scanSpeed, pulse],
    );

    useImperativeHandle(ref, () => ({
      setPulse: (value: number) => {
        uniforms.uPulse.value = value;
      },
    }));

    useFrame((state) => {
      if (materialRef.current) uniforms.uTime.value = state.clock.elapsedTime;
    });

    return (
      <shaderMaterial
        ref={materialRef}
        vertexShader={glassVertexShader}
        fragmentShader={glassFragmentShader}
        uniforms={uniforms}
        transparent
        side={THREE.DoubleSide}
        depthWrite={false}
        toneMapped={false}
      />
    );
  },
);

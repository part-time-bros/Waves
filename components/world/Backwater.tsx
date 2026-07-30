'use client';

/**
 * Backwater.jsx — the glowing backwaters.
 *
 * A displaced, self-illuminated water surface driven by `waterRipple.glsl`.
 * The teal comes from beneath: a subsurface algae bloom layer that drifts and
 * pulses independently of the surface waves, plus rain impact rings that scale
 * with the same intensity the rain particles use.
 *
 * A second, darker plane sits below the surface to give the water depth when
 * viewed at a grazing angle from the shore.
 */

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

import { waterFragmentShader, waterVertexShader } from '@/shaders/waterRipple.glsl';
import { FOG_DENSITY, PALETTE, WATER_EDGE_Z, WATER_LAYER } from '@/lib/worldConfig';
import { useWorldStore } from '@/store/worldStore';

const WATER_WIDTH = 340;
const WATER_DEPTH = 240;
const WATER_CENTER_Z = WATER_EDGE_Z - WATER_DEPTH / 2;

export function Backwater() {
  const groupRef = useRef<THREE.Group>(null);
  const materialRef = useRef<THREE.ShaderMaterial>(null);
  const rainIntensity = useWorldStore((s) => s.rainIntensity);
  const quality = useWorldStore((s) => s.quality);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uWaveHeight: { value: 0.55 },
      uDeepColor: { value: new THREE.Color('#02121a') },
      uGlowColor: { value: new THREE.Color(PALETTE.neonTeal) },
      uNeonColor: { value: new THREE.Color(PALETTE.neonBlue) },
      uRainIntensity: { value: 0.7 },
      uGlowStrength: { value: 0.6 },
      uFogColor: { value: new THREE.Color(PALETTE.backgroundDeep) },
      uFogDensity: { value: FOG_DENSITY },
    }),
    [],
  );

  useFrame((state) => {
    if (!materialRef.current) return;
    uniforms.uTime.value = state.clock.elapsedTime;
    uniforms.uRainIntensity.value = rainIntensity;
  });

  // Move the whole backwater onto its own layer so the ground's planar mirror
  // cannot see it. See WATER_LAYER for why.
  useEffect(() => {
    groupRef.current?.traverse((object) => object.layers.set(WATER_LAYER));
  }, [quality]);

  // Enough subdivision for the wave displacement to read, but the vertex count
  // is the single biggest cost of the water so mobile gets a coarser grid.
  const segments = quality === 'high' ? 220 : 90;

  return (
    <group ref={groupRef}>
      {/* Opaque bed under the water so the sky never shows through it. */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -2.2, WATER_CENTER_Z]}>
        <planeGeometry args={[WATER_WIDTH, WATER_DEPTH]} />
        <meshBasicMaterial color="#01080e" toneMapped={false} />
      </mesh>

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.35, WATER_CENTER_Z]} renderOrder={0}>
        <planeGeometry args={[WATER_WIDTH, WATER_DEPTH, segments, segments]} />
        <shaderMaterial
          ref={materialRef}
          vertexShader={waterVertexShader}
          fragmentShader={waterFragmentShader}
          uniforms={uniforms}
          transparent
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Bioluminescence spilling onto the shoreline. */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, WATER_EDGE_Z + 1.2]}>
        <planeGeometry args={[WATER_WIDTH, 5]} />
        <meshBasicMaterial
          color={PALETTE.neonTeal}
          toneMapped={false}
          transparent
          opacity={0.13}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}

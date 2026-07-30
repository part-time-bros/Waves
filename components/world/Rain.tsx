'use client';

/**
 * Rain.jsx — 10,000 instanced raindrops (3,000 on mobile).
 *
 * One draw call, one instanced mesh, and no per-frame CPU work beyond writing
 * three uniforms. Fall, wind shear, wrapping and per-drop culling all happen in
 * the vertex shader (see `shaders/rain.glsl.ts`).
 *
 * Rain intensity rises as the visitor approaches the backwaters, which the
 * shader implements by discarding drops above the intensity threshold rather
 * than reallocating the buffer.
 */

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

import { rainFragmentShader, rainVertexShader } from '@/shaders/rain.glsl';
import { BUILDINGS, PALETTE, WATER_EDGE_Z } from '@/lib/worldConfig';
import { playerTracker, useWorldStore } from '@/store/worldStore';

const COLUMN_RADIUS = 90;
const COLUMN_HEIGHT = 55;
const FALL_SPEED = 15; // units per second, per the brief

export function Rain() {
  const isMobile = useWorldStore((s) => s.isMobile);
  const count = isMobile ? 3000 : 10000;

  const materialRef = useRef<THREE.ShaderMaterial>(null);
  const intensity = useRef(0.55);

  const geometry = useMemo(() => {
    // A 3-sided cylinder is visually indistinguishable from a round drop at
    // this scale and costs a third of the vertices.
    const geo = new THREE.CylinderGeometry(0.02, 0.02, 1, 3, 1);
    const instanced = new THREE.InstancedBufferGeometry();
    instanced.setIndex(geo.getIndex());
    instanced.setAttribute('position', geo.getAttribute('position'));
    instanced.setAttribute('normal', geo.getAttribute('normal'));
    instanced.setAttribute('uv', geo.getAttribute('uv'));

    const seeds = new Float32Array(count * 3);
    const scales = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      seeds[i * 3 + 0] = Math.random() - 0.5;
      seeds[i * 3 + 1] = Math.random();
      seeds[i * 3 + 2] = Math.random() - 0.5;
      scales[i] = Math.random();
    }

    instanced.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seeds, 3));
    instanced.setAttribute('aScale', new THREE.InstancedBufferAttribute(scales, 1));
    instanced.instanceCount = count;
    // The column is repositioned in the shader, so the CPU-side bounds are
    // meaningless — disable culling rather than compute a fake sphere.
    instanced.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
    geo.dispose();
    return instanced;
  }, [count]);

  const uniforms = useMemo(() => {
    const neonPos = BUILDINGS.map(
      (b) => new THREE.Vector3(b.position[0], b.position[1] + b.footprint[1] * 0.9, b.position[2]),
    );
    const neonColor = BUILDINGS.map((b) => new THREE.Color(b.color).multiplyScalar(0.3));

    return {
      uTime: { value: 0 },
      uHeight: { value: COLUMN_HEIGHT },
      uSpeed: { value: FALL_SPEED },
      uRadius: { value: COLUMN_RADIUS },
      uPlayer: { value: new THREE.Vector3() },
      uWind: { value: new THREE.Vector2(0.35, 0.12) },
      uIntensity: { value: 1 },
      uColor: { value: new THREE.Color(PALETTE.rain).multiplyScalar(0.34) },
      uNeonPos: { value: neonPos },
      uNeonColor: { value: neonColor },
    };
  }, []);

  useFrame((state, delta) => {
    const material = materialRef.current;
    if (!material) return;

    material.uniforms.uTime.value = state.clock.elapsedTime;
    material.uniforms.uPlayer.value.set(playerTracker.x, 0, playerTracker.z);

    // Rain gets heavier toward the backwaters.
    const distanceToWater = Math.max(0, playerTracker.z - WATER_EDGE_Z);
    const target = THREE.MathUtils.clamp(1.05 - distanceToWater / 90, 0.45, 1);
    intensity.current = THREE.MathUtils.damp(intensity.current, target, 1.5, delta);
    material.uniforms.uIntensity.value = intensity.current;

    // Wind drifts slowly so the storm never feels looped.
    const t = state.clock.elapsedTime;
    material.uniforms.uWind.value.set(
      0.3 + Math.sin(t * 0.11) * 0.22,
      0.1 + Math.cos(t * 0.07) * 0.15,
    );

    useWorldStore.getState().setRainIntensity(intensity.current);
  });

  return (
    <mesh geometry={geometry} frustumCulled={false} renderOrder={2}>
      <shaderMaterial
        ref={materialRef}
        vertexShader={rainVertexShader}
        fragmentShader={rainFragmentShader}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </mesh>
  );
}

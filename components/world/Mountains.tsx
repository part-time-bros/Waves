'use client';

/**
 * The Western Ghats, barely there.
 *
 * Three displaced planes at increasing distance, each dimmer and bluer than the
 * one in front, so the range reads as depth rather than as a wall. They are
 * unlit basic material with a height gradient — real lighting at this distance
 * would be invisible under the fog and cost a shadow cascade.
 *
 * A lightning flash lifts the silhouette for a frame, which is the only time
 * they are properly visible.
 */

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

import { noiseChunk } from '@/shaders/glass.glsl';

const ridgeVertex = /* glsl */ `
uniform float uAmplitude;
uniform float uSeed;
varying vec3 vWorldPos;
varying float vHeight;

${noiseChunk}

float ridgeNoise(vec2 p) {
  float total = 0.0;
  float amp = 1.0;
  float freq = 1.0;
  for (int i = 0; i < 4; i++) {
    total += (1.0 - abs(valueNoise(p * freq) * 2.0 - 1.0)) * amp;
    freq *= 2.1;
    amp *= 0.48;
  }
  return total;
}

void main() {
  vec3 pos = position;
  // Peaks fall away toward the edges of the plane so the range has ends.
  float falloff = 1.0 - pow(abs(pos.x) / 220.0, 2.5);
  float h = ridgeNoise(vec2(pos.x * 0.006 + uSeed, uSeed * 3.0)) * uAmplitude * max(falloff, 0.0);
  // Only lift the top edge of the plane — the base stays welded to the horizon.
  float topMask = smoothstep(-30.0, 30.0, pos.y);
  pos.y += h * topMask;
  vHeight = h * topMask / max(uAmplitude, 0.001);

  vec4 worldPos = modelMatrix * vec4(pos, 1.0);
  vWorldPos = worldPos.xyz;
  gl_Position = projectionMatrix * viewMatrix * worldPos;
}
`;

const ridgeFragment = /* glsl */ `
uniform vec3 uColor;
uniform vec3 uRimColor;
uniform float uOpacity;
uniform float uFlash;
varying vec3 vWorldPos;
varying float vHeight;

void main() {
  // Ridgelines catch a touch of the sky; valleys sink into fog.
  vec3 color = mix(uColor * 0.55, uColor, smoothstep(0.0, 0.7, vHeight));
  color += uRimColor * pow(vHeight, 3.0) * 0.5;
  color += vec3(0.5, 0.62, 0.9) * uFlash * (0.4 + vHeight);

  float alpha = uOpacity * smoothstep(0.0, 0.12, vHeight + 0.12);
  gl_FragColor = vec4(color, alpha);
}
`;

interface RidgeProps {
  z: number;
  amplitude: number;
  seed: number;
  color: string;
  opacity: number;
  scale: number;
}

function Ridge({ z, amplitude, seed, color, opacity, scale }: RidgeProps) {
  const uniforms = useMemo(
    () => ({
      uAmplitude: { value: amplitude },
      uSeed: { value: seed },
      uColor: { value: new THREE.Color(color) },
      uRimColor: { value: new THREE.Color('#4a7fd8') },
      uOpacity: { value: opacity },
      uFlash: { value: 0 },
    }),
    [amplitude, seed, color, opacity],
  );

  return (
    <mesh position={[0, 8, z]} scale={[scale, 1, 1]} frustumCulled={false}>
      <planeGeometry args={[440, 120, 260, 2]} />
      <shaderMaterial
        vertexShader={ridgeVertex}
        fragmentShader={ridgeFragment}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        toneMapped={false}
        side={THREE.DoubleSide}
      />
    </mesh>
  );
}

export function Mountains() {
  const groupRef = useRef<THREE.Group>(null);

  // A whisper of parallax: the range drifts a fraction of the camera's motion,
  // which reads as enormous distance.
  useFrame((state) => {
    if (!groupRef.current) return;
    groupRef.current.position.x = state.camera.position.x * 0.55;
  });

  return (
    <group ref={groupRef}>
      <Ridge z={-260} amplitude={62} seed={1.7} color="#0e1730" opacity={0.95} scale={1} />
      <Ridge z={-320} amplitude={78} seed={4.3} color="#111c38" opacity={0.7} scale={1.25} />
      <Ridge z={-380} amplitude={95} seed={8.9} color="#16223f" opacity={0.45} scale={1.5} />
    </group>
  );
}

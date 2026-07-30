'use client';

/**
 * The wet neon road and plaza.
 *
 * The brief asks for a Screen Space Reflection pass on the ground. SSR was
 * removed from @react-three/postprocessing v3, and for a flat ground plane it
 * is the wrong tool anyway: planar reflection renders the scene once from the
 * mirrored camera and reflects geometry that SSR cannot — signs above the
 * frame, buildings off-screen, the tower beacon overhead. drei's
 * MeshReflectorMaterial gives exactly that, with blur and distortion, at a
 * fraction of the cost. Mobile drops to a plain rough material, as specified.
 *
 * A second additive pass sits a centimetre above the road drawing expanding
 * rain rings, so the reflection is broken up by live impacts rather than by a
 * static distortion map.
 */

import { useMemo, useRef } from 'react';
import { MeshReflectorMaterial } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

import { PALETTE, WATER_EDGE_Z } from '@/lib/worldConfig';
import { useWorldStore } from '@/store/worldStore';
import { noiseChunk } from '@/shaders/glass.glsl';

const GROUND_SIZE = 260;
/** Ground spans from the water's edge south past the spawn point. */
const GROUND_CENTER_Z = WATER_EDGE_Z + GROUND_SIZE / 2;

/** Small tiling noise used to ripple the reflection. */
function useDistortionMap() {
  return useMemo(() => {
    const size = 128;
    const data = new Uint8Array(size * size * 4);
    for (let i = 0; i < size * size; i++) {
      const v = Math.random() * 255;
      data[i * 4 + 0] = v;
      data[i * 4 + 1] = v;
      data[i * 4 + 2] = v;
      data[i * 4 + 3] = 255;
    }
    const texture = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(6, 6);
    texture.needsUpdate = true;
    return texture;
  }, []);
}

const rippleVertex = /* glsl */ `
varying vec3 vWorldPos;
void main() {
  vec4 worldPos = modelMatrix * vec4(position, 1.0);
  vWorldPos = worldPos.xyz;
  gl_Position = projectionMatrix * viewMatrix * worldPos;
}
`;

const rippleFragment = /* glsl */ `
uniform float uTime;
uniform float uIntensity;
uniform vec3 uColor;
uniform vec3 uPlayer;
varying vec3 vWorldPos;

${noiseChunk}

void main() {
  // One impact per grid cell, each with its own phase, so rings never pulse in
  // unison across the plaza.
  vec2 grid = vWorldPos.xz * 0.75;
  vec2 cell = floor(grid);
  vec2 local = fract(grid) - 0.5;

  float seed = hash21(cell);
  float phase = fract(uTime * 1.15 + seed * 5.0);
  float radius = phase * 0.48;
  float ring = smoothstep(0.05, 0.0, abs(length(local) - radius));
  ring *= (1.0 - phase) * (1.0 - phase);

  // A second, offset impact per cell doubles the apparent rain density.
  float phase2 = fract(uTime * 0.83 + seed * 11.0 + 0.5);
  float radius2 = phase2 * 0.4;
  vec2 local2 = local + vec2(seed - 0.5, hash21(cell + 7.0) - 0.5) * 0.5;
  float ring2 = smoothstep(0.04, 0.0, abs(length(local2) - radius2));
  ring2 *= (1.0 - phase2) * (1.0 - phase2);

  float strength = (ring + ring2 * 0.7) * uIntensity;

  // Fade out with distance — far ripples become moire otherwise.
  float dist = distance(vWorldPos.xz, uPlayer.xz);
  strength *= 1.0 - smoothstep(18.0, 55.0, dist);

  if (strength < 0.002) discard;
  gl_FragColor = vec4(uColor * strength, strength * 0.5);
}
`;

function RainRipples() {
  const meshRef = useRef<THREE.Mesh>(null);
  const materialRef = useRef<THREE.ShaderMaterial>(null);
  const rainIntensity = useWorldStore((s) => s.rainIntensity);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uIntensity: { value: 0.7 },
      uColor: { value: new THREE.Color(PALETTE.rain) },
      uPlayer: { value: new THREE.Vector3() },
    }),
    [],
  );

  useFrame((state) => {
    if (!materialRef.current) return;
    uniforms.uTime.value = state.clock.elapsedTime;
    uniforms.uIntensity.value = rainIntensity;
    uniforms.uPlayer.value.copy(state.camera.position);

    // The ripple patch is only 140 units across, so it has to travel with the
    // player rather than sit at a fixed point on the map. The pattern is
    // computed from world position, so moving the plane does not slide it.
    if (meshRef.current) {
      meshRef.current.position.x = state.camera.position.x;
      meshRef.current.position.z = state.camera.position.z;
    }
  });

  return (
    <mesh ref={meshRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 0]} renderOrder={1}>
      <planeGeometry args={[140, 140]} />
      <shaderMaterial
        ref={materialRef}
        vertexShader={rippleVertex}
        fragmentShader={rippleFragment}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        toneMapped={false}
      />
    </mesh>
  );
}

/** Glowing lane markings and kerb strips down the approach road. */
function RoadMarkings() {
  const dashes = useMemo(() => {
    const items: { z: number }[] = [];
    for (let z = 68; z > 14; z -= 6) items.push({ z });
    return items;
  }, []);

  return (
    <group>
      {/* Kerb light strips either side of the road. */}
      {[-7.4, 7.4].map((x) => (
        <mesh key={x} position={[x, 0.02, 40]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.28, 62]} />
          <meshBasicMaterial color={PALETTE.neonBlue} toneMapped={false} transparent opacity={0.85} />
        </mesh>
      ))}

      {/* Centre dashes. */}
      {dashes.map((d) => (
        <mesh key={d.z} position={[0, 0.02, d.z]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.22, 2.6]} />
          <meshBasicMaterial color="#7fe9ff" toneMapped={false} transparent opacity={0.32} />
        </mesh>
      ))}

      {/* Plaza ring around the tower. */}
      <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[15.6, 16, 96]} />
        <meshBasicMaterial color={PALETTE.neonTeal} toneMapped={false} transparent opacity={0.3} />
      </mesh>
      <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[25.6, 25.9, 96]} />
        <meshBasicMaterial color={PALETTE.neonBlue} toneMapped={false} transparent opacity={0.14} />
      </mesh>
    </group>
  );
}

export function Ground() {
  const quality = useWorldStore((s) => s.quality);
  const distortionMap = useDistortionMap();

  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, GROUND_CENTER_Z]} receiveShadow>
        <planeGeometry args={[GROUND_SIZE, GROUND_SIZE]} />
        {quality === 'high' ? (
          <MeshReflectorMaterial
            resolution={1024}
            // Wet asphalt is a poor mirror. Pushed any harder, the backwater's
            // glow reflects as a solid sheet of colour across the plaza instead
            // of as light on a wet road.
            mirror={0.35}
            mixBlur={8}
            mixStrength={0.42}
            blur={[340, 110]}
            depthScale={1.2}
            minDepthThreshold={0.4}
            maxDepthThreshold={1.4}
            distortion={0.32}
            distortionMap={distortionMap}
            color="#04060b"
            // High metalness keeps the response specular; a diffuse road would
            // pool every neon sign into a flat wash.
            metalness={0.88}
            roughness={0.24}
            envMapIntensity={0.18}
          />
        ) : (
          <meshStandardMaterial color="#070a12" metalness={0.4} roughness={0.38} envMapIntensity={0.35} />
        )}
      </mesh>

      <RoadMarkings />
      <RainRipples />
    </group>
  );
}

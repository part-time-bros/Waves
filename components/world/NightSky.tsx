'use client';

/**
 * The night over the Digital Frontier.
 *
 * A gradient dome (deep navy at the zenith, violet at the horizon), 2,000
 * instanced star points rotating slowly, and a lightning system that fires
 * every 15–40 seconds — a two-stage flash, because a single linear fade reads
 * as a lamp being switched on rather than as a strike.
 */

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

import { PALETTE } from '@/lib/worldConfig';
import { getAudioEngine } from '@/lib/audio';

const skyVertex = /* glsl */ `
varying vec3 vWorldPos;
void main() {
  vec4 worldPos = modelMatrix * vec4(position, 1.0);
  vWorldPos = worldPos.xyz;
  gl_Position = projectionMatrix * viewMatrix * worldPos;
}
`;

const skyFragment = /* glsl */ `
uniform vec3 uTop;
uniform vec3 uHorizon;
uniform vec3 uGlowColor;
uniform float uFlash;
varying vec3 vWorldPos;

void main() {
  float h = normalize(vWorldPos).y;
  // Bias the mix toward the horizon so most of the visible sky is the warmer
  // violet the city lights bounce off.
  float t = pow(clamp(h, 0.0, 1.0), 0.55);
  vec3 color = mix(uHorizon, uTop, t);

  // Light pollution from the plaza lifts the sky just above the skyline.
  float bounce = pow(1.0 - clamp(abs(h) * 3.2, 0.0, 1.0), 3.0);
  color += uGlowColor * bounce * 0.16;

  // Lightning bleaches the cloud deck low in the sky.
  color += vec3(0.55, 0.65, 0.95) * uFlash * (0.25 + bounce * 0.8);

  gl_FragColor = vec4(color, 1.0);
}
`;

function Stars({ count = 2000 }: { count?: number }) {
  const groupRef = useRef<THREE.Points>(null);

  const geometry = useMemo(() => {
    const positions = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const colors = new Float32Array(count * 3);
    const color = new THREE.Color();

    for (let i = 0; i < count; i++) {
      // Distribute over the upper hemisphere only — stars below the horizon
      // would be visible through the reflective ground.
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(Math.random() * 0.9 + 0.06);
      const radius = 380 + Math.random() * 60;

      positions[i * 3 + 0] = radius * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = radius * Math.cos(phi);
      positions[i * 3 + 2] = radius * Math.sin(phi) * Math.sin(theta);

      sizes[i] = 0.6 + Math.random() * 2.4;

      // Slight blue/white variance keeps the field from looking printed.
      color.setHSL(0.55 + Math.random() * 0.1, 0.35, 0.7 + Math.random() * 0.3);
      colors[i * 3 + 0] = color.r;
      colors[i * 3 + 1] = color.g;
      colors[i * 3 + 2] = color.b;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    return geo;
  }, [count]);

  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: { uTime: { value: 0 } },
        vertexShader: /* glsl */ `
          attribute float aSize;
          varying vec3 vColor;
          varying float vTwinkle;
          uniform float uTime;
          void main() {
            vColor = color;
            vTwinkle = 0.65 + 0.35 * sin(uTime * 1.7 + position.x * 0.7 + position.z * 0.3);
            vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
            gl_PointSize = aSize * (300.0 / -mvPosition.z);
            gl_Position = projectionMatrix * mvPosition;
          }
        `,
        fragmentShader: /* glsl */ `
          varying vec3 vColor;
          varying float vTwinkle;
          void main() {
            float d = length(gl_PointCoord - 0.5);
            float alpha = smoothstep(0.5, 0.0, d);
            gl_FragColor = vec4(vColor * vTwinkle, alpha * vTwinkle * 0.9);
          }
        `,
        vertexColors: true,
      }),
    [],
  );

  useFrame((state) => {
    if (!groupRef.current) return;
    groupRef.current.rotation.y = state.clock.elapsedTime * 0.006;
    material.uniforms.uTime.value = state.clock.elapsedTime;
  });

  return <points ref={groupRef} geometry={geometry} material={material} frustumCulled={false} />;
}

/**
 * Distant strikes. The light is parented high and far so it rakes the world
 * from the side, silhouetting the mountains the way the brief describes.
 */
function Lightning({ onFlash }: { onFlash: (value: number) => void }) {
  const lightRef = useRef<THREE.PointLight>(null);
  const nextStrike = useRef(6 + Math.random() * 10);
  const flash = useRef(0);
  const strikeQueue = useRef<number[]>([]);
  const elapsed = useRef(0);

  useFrame((_, delta) => {
    elapsed.current += delta;

    if (elapsed.current > nextStrike.current) {
      // 15–40s between storms, per the brief.
      nextStrike.current = elapsed.current + 15 + Math.random() * 25;
      // Real lightning strobes: a leader flash, then the main return stroke.
      strikeQueue.current = [0, 0.06 + Math.random() * 0.05];
      if (Math.random() < 0.4) strikeQueue.current.push(0.22 + Math.random() * 0.1);
      getAudioEngine().thunder(1 + Math.random() * 2.5);
    }

    if (strikeQueue.current.length) {
      const strikeTime = strikeQueue.current[0];
      if (strikeTime <= 0) {
        flash.current = 0.7 + Math.random() * 0.6;
        strikeQueue.current.shift();
      } else {
        strikeQueue.current[0] -= delta;
      }
    }

    flash.current = Math.max(0, flash.current - delta * 4.2);
    onFlash(flash.current);

    if (lightRef.current) {
      lightRef.current.intensity = flash.current * 260;
    }
  });

  return (
    <pointLight
      ref={lightRef}
      position={[-70, 120, -180]}
      color="#b8d4ff"
      intensity={0}
      distance={0}
      decay={0}
    />
  );
}

export function NightSky() {
  const skyMaterial = useRef<THREE.ShaderMaterial>(null);

  const uniforms = useMemo(
    () => ({
      uTop: { value: new THREE.Color(PALETTE.backgroundDeep) },
      uHorizon: { value: new THREE.Color(PALETTE.horizon) },
      uGlowColor: { value: new THREE.Color(PALETTE.neonBlue) },
      uFlash: { value: 0 },
    }),
    [],
  );

  return (
    <>
      <mesh scale={[-1, 1, 1]} frustumCulled={false} renderOrder={-100}>
        <sphereGeometry args={[440, 32, 24]} />
        <shaderMaterial
          ref={skyMaterial}
          vertexShader={skyVertex}
          fragmentShader={skyFragment}
          uniforms={uniforms}
          depthWrite={false}
          side={THREE.BackSide}
          toneMapped={false}
        />
      </mesh>

      <Stars />

      <Lightning
        onFlash={(value) => {
          uniforms.uFlash.value = value;
        }}
      />
    </>
  );
}

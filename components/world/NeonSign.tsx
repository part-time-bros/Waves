'use client';

/**
 * NeonSign.jsx — bilingual neon above every building.
 *
 * Two stacked planes: Malayalam on top in Noto Sans Malayalam, English below in
 * Bebas Neue, both rendered through the canvas text pipeline so complex script
 * shaping is the browser's problem rather than ours.
 *
 * The flicker is a GSAP timeline with randomised intervals. Two things happen
 * on a flicker: the whole tube dips in brightness for a couple of frames, and a
 * narrow vertical slice of the sign is blanked for ~80ms — which reads as one
 * letter dying and snapping back, exactly the way failing neon behaves.
 *
 * A point light behind each sign spills its colour onto the wet ground.
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import gsap from 'gsap';
import * as THREE from 'three';

import { neonFragmentShader, neonVertexShader } from '@/shaders/neonGlow.glsl';
import { createTextTexture, waitForFonts } from '@/lib/textTexture';

interface NeonPanelProps {
  text: string;
  font: string;
  color: string;
  /** Sign width in world units; height follows the text's aspect ratio. */
  width: number;
  position: [number, number, number];
  intensity: number;
  letterSpacing?: string;
}

function NeonPanel({
  text,
  font,
  color,
  width,
  position,
  intensity,
  letterSpacing,
}: NeonPanelProps) {
  const [texture, setTexture] = useState<THREE.CanvasTexture | null>(null);
  const [aspect, setAspect] = useState(4);

  useEffect(() => {
    let cancelled = false;
    let created: THREE.CanvasTexture | null = null;

    // Drawing before the webfont resolves silently falls back to a system font,
    // so every sign waits for the real face.
    waitForFonts().then(() => {
      if (cancelled) return;
      const result = createTextTexture({ text, font, letterSpacing });
      created = result.texture;
      setTexture(result.texture);
      setAspect(result.aspect);
    });

    return () => {
      cancelled = true;
      created?.dispose();
    };
  }, [text, font, letterSpacing]);

  const uniforms = useMemo(
    () => ({
      uMap: { value: null as THREE.Texture | null },
      uColor: { value: new THREE.Color(color) },
      uIntensity: { value: intensity },
      uFlicker: { value: 1 },
      uTime: { value: 0 },
      uDeadZone: { value: new THREE.Vector2(0.5, 0) },
    }),
    [color, intensity],
  );

  useEffect(() => {
    uniforms.uMap.value = texture;
  }, [texture, uniforms]);

  // Randomised flicker. Each sign runs its own schedule so a row of buildings
  // never blinks in unison.
  useEffect(() => {
    const ctx = gsap.context(() => {
      const flicker = uniforms.uFlicker;
      const deadZone = uniforms.uDeadZone;
      let call: gsap.core.Tween;

      const schedule = () => {
        call = gsap.delayedCall(1.2 + Math.random() * 5.5, () => {
          const burst = gsap.timeline({ onComplete: schedule });

          // Kill a letter-width slice for ~80ms.
          deadZone.value.x = Math.random();
          burst.to(deadZone.value, {
            y: 0.02 + Math.random() * 0.035,
            duration: 0.01,
          });
          burst.to(deadZone.value, { y: 0, duration: 0.01, delay: 0.08 });

          // And stutter the whole tube.
          const dips = 1 + Math.floor(Math.random() * 3);
          for (let i = 0; i < dips; i++) {
            burst.to(flicker, { value: 0.15 + Math.random() * 0.3, duration: 0.03 }, i * 0.07);
            burst.to(flicker, { value: 1, duration: 0.05 }, i * 0.07 + 0.03);
          }
        });
      };

      schedule();
      return () => call?.kill();
    });

    return () => ctx.revert();
  }, [uniforms]);

  useFrame((state) => {
    uniforms.uTime.value = state.clock.elapsedTime;
  });

  if (!texture) return null;

  return (
    <mesh position={position}>
      <planeGeometry args={[width, width / aspect]} />
      <shaderMaterial
        vertexShader={neonVertexShader}
        fragmentShader={neonFragmentShader}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        side={THREE.DoubleSide}
        toneMapped={false}
        blending={THREE.AdditiveBlending}
      />
    </mesh>
  );
}

export interface NeonSignProps {
  english: string;
  malayalam: string;
  color: string;
  position: [number, number, number];
  rotation?: [number, number, number];
  width?: number;
  /** Adds a glowing mounting bar behind the text. */
  showBacking?: boolean;
}

export function NeonSign({
  english,
  malayalam,
  color,
  position,
  rotation = [0, 0, 0],
  width = 12,
  showBacking = true,
}: NeonSignProps) {
  return (
    <group position={position} rotation={rotation}>
      {showBacking && (
        <mesh position={[0, 0.2, -0.35]}>
          <boxGeometry args={[width * 1.14, 4.4, 0.35]} />
          <meshStandardMaterial
            color="#05080f"
            metalness={0.8}
            roughness={0.45}
            emissive={color}
            emissiveIntensity={0.06}
          />
        </mesh>
      )}

      <NeonPanel
        text={malayalam}
        font='700 128px "Noto Sans Malayalam", sans-serif'
        color={color}
        width={width * 0.86}
        position={[0, 1.35, 0]}
        intensity={1.35}
        letterSpacing="0.01em"
      />

      <NeonPanel
        text={english}
        font='400 128px "Bebas Neue", sans-serif'
        color={color}
        width={width * 0.78}
        position={[0, -1.15, 0.02]}
        intensity={1.6}
        letterSpacing="0.12em"
      />

      {/* Spill light onto the ground and the rain in front of the sign. */}
      <pointLight color={color} intensity={20} distance={26} decay={2} position={[0, -1, 2]} />
    </group>
  );
}

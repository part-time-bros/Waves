'use client';

/**
 * The glass nameplate that rises out of the ground when a door opens.
 *
 * In-world 3D rather than a DOM overlay: it has to sit at the doorway, be
 * occluded by the building when you walk past, and pick up the bloom pass. The
 * text is a canvas texture for the same reason the neon signs are.
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

import { createTextTexture, waitForFonts } from '@/lib/textTexture';

interface GlassNameplateProps {
  text: string;
  color: string;
  position: [number, number, number];
  rotation?: [number, number, number];
  width?: number;
  /** 0..1 — drives fade and the small rise into place. */
  reveal: () => number;
}

export function GlassNameplate({
  text,
  color,
  position,
  rotation = [0, 0, 0],
  width = 9,
  reveal,
}: GlassNameplateProps) {
  const groupRef = useRef<THREE.Group>(null);
  const textMaterial = useRef<THREE.MeshBasicMaterial>(null);
  const panelMaterial = useRef<THREE.MeshBasicMaterial>(null);
  const [texture, setTexture] = useState<THREE.CanvasTexture | null>(null);
  const [aspect, setAspect] = useState(8);

  useEffect(() => {
    let cancelled = false;
    let created: THREE.CanvasTexture | null = null;
    waitForFonts().then(() => {
      if (cancelled) return;
      const result = createTextTexture({
        text,
        font: '500 64px "Space Grotesk", sans-serif',
        fontSize: 64,
        letterSpacing: '0.02em',
      });
      created = result.texture;
      setTexture(result.texture);
      setAspect(result.aspect);
    });
    return () => {
      cancelled = true;
      created?.dispose();
    };
  }, [text]);

  const glow = useMemo(() => new THREE.Color(color), [color]);

  useFrame(() => {
    const group = groupRef.current;
    if (!group) return;
    const value = reveal();
    group.visible = value > 0.01;
    if (!group.visible) return;

    // Ease the rise so the plate settles rather than snapping.
    const eased = value * value * (3 - 2 * value);
    group.position.y = position[1] - 0.5 + eased * 0.5;
    group.scale.setScalar(0.92 + eased * 0.08);
    if (textMaterial.current) textMaterial.current.opacity = eased;
    if (panelMaterial.current) panelMaterial.current.opacity = eased * 0.5;
  });

  const height = width / Math.max(aspect, 0.5);

  return (
    <group ref={groupRef} position={position} rotation={rotation}>
      {/* Glass backing. */}
      <mesh>
        <planeGeometry args={[width * 1.1, height * 2.6]} />
        <meshBasicMaterial
          ref={panelMaterial}
          color="#0a1424"
          transparent
          opacity={0}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>

      {/* Neon edge. */}
      <mesh position={[0, -height * 1.3, 0.01]}>
        <planeGeometry args={[width * 1.1, 0.06]} />
        <meshBasicMaterial color={glow} toneMapped={false} transparent opacity={0.9} />
      </mesh>

      {texture && (
        <mesh position={[0, 0, 0.02]}>
          <planeGeometry args={[width, height]} />
          <meshBasicMaterial
            ref={textMaterial}
            map={texture}
            transparent
            opacity={0}
            depthWrite={false}
            toneMapped={false}
            color={glow}
          />
        </mesh>
      )}
    </group>
  );
}

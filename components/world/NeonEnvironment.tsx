'use client';

/**
 * A procedural environment map.
 *
 * The mirrored photography cube and every metal surface in the world need
 * something to reflect. Shipping an HDRI would mean a multi-megabyte download
 * for a scene whose entire point is that it loads fast, so the environment is
 * built from geometry instead: coloured emissive panels standing in for the
 * city's neon, baked once into a cube render target by drei's `<Environment>`.
 *
 * The result is a reflection that genuinely matches the world's palette,
 * because it is made of the same colours the buildings are.
 *
 * Intensities are kept deliberately low. This map lights every metal surface in
 * the scene, and the wet ground is by far the largest of them — pushed harder,
 * it stops reading as a reflection and becomes a flat coloured sheet.
 */

import { Environment, Lightformer } from '@react-three/drei';

import { PALETTE } from '@/lib/worldConfig';

export function NeonEnvironment() {
  return (
    <Environment resolution={128} frames={1} background={false}>
      {/* Ground bounce — dark, so metals do not wash out. */}
      <Lightformer
        form="rect"
        intensity={0.08}
        color="#0a1220"
        scale={[40, 40, 1]}
        position={[0, -10, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
      />

      {/* Sky. */}
      <Lightformer
        form="rect"
        intensity={0.18}
        color={PALETTE.horizon}
        scale={[40, 40, 1]}
        position={[0, 14, 0]}
        rotation={[Math.PI / 2, 0, 0]}
      />

      {/* The neon skyline, one panel per service colour. */}
      <Lightformer
        form="rect"
        intensity={0.85}
        color={PALETTE.neonBlue}
        scale={[12, 6, 1]}
        position={[-11, 2, -8]}
        rotation={[0, Math.PI / 3, 0]}
      />
      <Lightformer
        form="rect"
        intensity={0.7}
        color={PALETTE.neonTeal}
        scale={[14, 4, 1]}
        position={[0, 1, -13]}
      />
      <Lightformer
        form="rect"
        intensity={0.8}
        color={PALETTE.neonPink}
        scale={[10, 7, 1]}
        position={[11, 2, -7]}
        rotation={[0, -Math.PI / 3, 0]}
      />
      <Lightformer
        form="rect"
        intensity={0.55}
        color={PALETTE.neonAmber}
        scale={[9, 5, 1]}
        position={[9, 1.5, 9]}
        rotation={[0, -Math.PI * 0.75, 0]}
      />
      <Lightformer
        form="rect"
        intensity={0.45}
        color="#ffffff"
        scale={[4, 12, 1]}
        position={[-9, 5, 8]}
        rotation={[0, Math.PI * 0.75, 0]}
      />

      {/* The tower beacon overhead. */}
      <Lightformer
        form="circle"
        intensity={0.9}
        color="#ffffff"
        scale={[3, 3, 1]}
        position={[0, 12, 0]}
        rotation={[Math.PI / 2, 0, 0]}
      />
    </Environment>
  );
}

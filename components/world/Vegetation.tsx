'use client';

/**
 * Palm trees and fireflies.
 *
 * The palms are cylindrical billboards — they rotate to face the camera around
 * Y but stay upright, which is the classic trick for foliage and the reason a
 * few hundred trees cost one draw call. Their silhouette is painted into a
 * canvas at runtime rather than loaded, so there is no texture to download and
 * no licence to track.
 *
 * Sway is a sine wave weighted by height up the sprite, so the crown moves and
 * the base does not. Fireflies orbit the tree line on slow, phase-offset
 * ellipses.
 */

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

import { PALETTE, WATER_EDGE_Z } from '@/lib/worldConfig';
import { useWorldStore } from '@/store/worldStore';

/** Paints a palm silhouette with a faint bioluminescent rim. */
function createPalmTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const baseX = size / 2;
  const baseY = size;
  const topY = size * 0.36;

  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Trunk — a tapering curve leaning slightly off vertical.
  ctx.strokeStyle = '#050a10';
  ctx.beginPath();
  ctx.moveTo(baseX - 14, baseY);
  ctx.quadraticCurveTo(baseX - 4, size * 0.66, baseX + 10, topY);
  ctx.lineWidth = 26;
  ctx.stroke();

  ctx.strokeStyle = '#0a1620';
  ctx.lineWidth = 14;
  ctx.stroke();

  // Fronds radiating from the crown.
  const crownX = baseX + 10;
  const fronds = 9;
  for (let i = 0; i < fronds; i++) {
    const spread = (i / (fronds - 1)) * Math.PI * 1.12 - Math.PI * 0.06;
    const angle = Math.PI + spread;
    const length = size * (0.24 + Math.random() * 0.12);
    const droop = size * 0.13;

    const midX = crownX + Math.cos(angle) * length * 0.55;
    const midY = topY + Math.sin(angle) * length * 0.55;
    const endX = crownX + Math.cos(angle) * length;
    const endY = topY + Math.sin(angle) * length + droop;

    // Spine.
    ctx.strokeStyle = '#060d14';
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(crownX, topY);
    ctx.quadraticCurveTo(midX, midY, endX, endY);
    ctx.stroke();

    // Leaflets along the spine.
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#08131c';
    for (let t = 0.18; t < 1; t += 0.075) {
      const px = (1 - t) * (1 - t) * crownX + 2 * (1 - t) * t * midX + t * t * endX;
      const py = (1 - t) * (1 - t) * topY + 2 * (1 - t) * t * midY + t * t * endY;
      const leafLen = 26 * (1 - Math.abs(t - 0.5) * 1.3);
      const perp = angle + Math.PI / 2;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px + Math.cos(perp) * leafLen, py + Math.sin(perp) * leafLen + 6);
      ctx.moveTo(px, py);
      ctx.lineTo(px - Math.cos(perp) * leafLen, py - Math.sin(perp) * leafLen + 6);
      ctx.stroke();
    }

    // Teal rim light picked up from the backwaters.
    ctx.strokeStyle = 'rgba(0, 255, 204, 0.30)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(crownX, topY);
    ctx.quadraticCurveTo(midX, midY, endX, endY);
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

const palmVertex = /* glsl */ `
uniform float uTime;
uniform float uWindStrength;
uniform vec2 uWindDir;

attribute vec3 aOffset;
attribute vec2 aScale;
attribute float aPhase;
attribute float aFlip;

varying vec2 vUv;
varying float vDepth;

void main() {
  // Mirror half the sprites so a single texture does not read as a repeat.
  vUv = vec2(aFlip > 0.5 ? 1.0 - uv.x : uv.x, uv.y);

  // Cylindrical billboard: face the camera around Y, stay upright.
  vec3 camRight = normalize(vec3(viewMatrix[0][0], 0.0, viewMatrix[2][0]));

  float heightFactor = uv.y * uv.y;
  float sway = sin(uTime * 0.9 + aPhase) * uWindStrength * heightFactor;
  float sway2 = sin(uTime * 2.3 + aPhase * 1.7) * uWindStrength * 0.28 * heightFactor;

  vec3 worldPos = aOffset;
  worldPos += camRight * (position.x * aScale.x + (sway + sway2) * uWindDir.x);
  worldPos.y += (position.y + 0.5) * aScale.y;
  worldPos.z += (sway + sway2) * uWindDir.y;

  vec4 mvPosition = viewMatrix * vec4(worldPos, 1.0);
  vDepth = -mvPosition.z;
  gl_Position = projectionMatrix * mvPosition;
}
`;

const palmFragment = /* glsl */ `
uniform sampler2D uMap;
uniform vec3 uFogColor;
uniform float uFogNear;
uniform float uFogFar;

varying vec2 vUv;
varying float vDepth;

void main() {
  vec4 tex = texture2D(uMap, vUv);
  if (tex.a < 0.12) discard;
  float fog = smoothstep(uFogNear, uFogFar, vDepth);
  vec3 color = mix(tex.rgb, uFogColor, fog);
  gl_FragColor = vec4(color, tex.a * (1.0 - fog * 0.85));
}
`;

/** Tree positions: a line along the shore plus clusters flanking the road. */
function usePalmPlacements(count: number) {
  return useMemo(() => {
    const points: { x: number; z: number; scale: number }[] = [];
    const rand = (min: number, max: number) => min + Math.random() * (max - min);

    // Shoreline, skipping the middle where the photography bridge crosses.
    for (let i = 0; i < count * 0.45; i++) {
      const x = rand(-130, 130);
      if (Math.abs(x) < 12) continue;
      points.push({ x, z: WATER_EDGE_Z + rand(0.5, 7), scale: rand(0.85, 1.35) });
    }

    // Flanking the approach road, well clear of the walkable lane.
    for (let i = 0; i < count * 0.35; i++) {
      const side = Math.random() < 0.5 ? -1 : 1;
      points.push({
        x: side * rand(11, 34),
        z: rand(14, 74),
        scale: rand(0.8, 1.25),
      });
    }

    // Scattered depth toward the edges of the world.
    for (let i = 0; i < count * 0.2; i++) {
      points.push({ x: rand(-140, 140), z: rand(-16, 88), scale: rand(0.7, 1.1) });
    }

    return points;
  }, [count]);
}

function PalmTrees() {
  const quality = useWorldStore((s) => s.quality);
  const count = quality === 'high' ? 160 : 70;
  const placements = usePalmPlacements(count);
  const materialRef = useRef<THREE.ShaderMaterial>(null);

  const texture = useMemo(() => createPalmTexture(), []);

  const geometry = useMemo(() => {
    const base = new THREE.PlaneGeometry(1, 1);
    const instanced = new THREE.InstancedBufferGeometry();
    instanced.setIndex(base.getIndex());
    instanced.setAttribute('position', base.getAttribute('position'));
    instanced.setAttribute('uv', base.getAttribute('uv'));

    const n = placements.length;
    const offsets = new Float32Array(n * 3);
    const scales = new Float32Array(n * 2);
    const phases = new Float32Array(n);
    const flips = new Float32Array(n);

    placements.forEach((p, i) => {
      const height = 11 * p.scale;
      offsets[i * 3 + 0] = p.x;
      offsets[i * 3 + 1] = 0;
      offsets[i * 3 + 2] = p.z;
      scales[i * 2 + 0] = height * 0.85;
      scales[i * 2 + 1] = height;
      phases[i] = Math.random() * Math.PI * 2;
      flips[i] = Math.random() < 0.5 ? 0 : 1;
    });

    instanced.setAttribute('aOffset', new THREE.InstancedBufferAttribute(offsets, 3));
    instanced.setAttribute('aScale', new THREE.InstancedBufferAttribute(scales, 2));
    instanced.setAttribute('aPhase', new THREE.InstancedBufferAttribute(phases, 1));
    instanced.setAttribute('aFlip', new THREE.InstancedBufferAttribute(flips, 1));
    instanced.instanceCount = n;
    instanced.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, 20), 400);
    base.dispose();
    return instanced;
  }, [placements]);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uMap: { value: texture },
      uWindStrength: { value: 0.45 },
      uWindDir: { value: new THREE.Vector2(1, 0.35) },
      uFogColor: { value: new THREE.Color(PALETTE.backgroundDeep) },
      uFogNear: { value: 45 },
      uFogFar: { value: 190 },
    }),
    [texture],
  );

  useFrame((state) => {
    if (!materialRef.current) return;
    uniforms.uTime.value = state.clock.elapsedTime;
    // Wind direction rotates slowly, and the palms follow it.
    const t = state.clock.elapsedTime * 0.05;
    uniforms.uWindDir.value.set(Math.cos(t), Math.sin(t) * 0.4);
  });

  return (
    <mesh geometry={geometry} frustumCulled={false}>
      <shaderMaterial
        ref={materialRef}
        vertexShader={palmVertex}
        fragmentShader={palmFragment}
        uniforms={uniforms}
        transparent
        depthWrite
        side={THREE.DoubleSide}
      />
    </mesh>
  );
}

const fireflyVertex = /* glsl */ `
uniform float uTime;
attribute vec3 aAnchor;
attribute vec3 aOrbit;
attribute float aPhase;
attribute float aSize;
varying float vGlow;

void main() {
  float t = uTime * 0.32 + aPhase;
  vec3 pos = aAnchor;
  pos.x += sin(t) * aOrbit.x;
  pos.y += sin(t * 1.7 + aPhase) * aOrbit.y;
  pos.z += cos(t * 0.85) * aOrbit.z;

  // Fireflies pulse rather than glow steadily, and each on its own clock.
  vGlow = pow(0.5 + 0.5 * sin(uTime * 2.1 + aPhase * 4.0), 2.5);

  vec4 mvPosition = viewMatrix * vec4(pos, 1.0);
  gl_PointSize = aSize * (150.0 / -mvPosition.z);
  gl_Position = projectionMatrix * mvPosition;
}
`;

const fireflyFragment = /* glsl */ `
uniform vec3 uColor;
varying float vGlow;

void main() {
  float d = length(gl_PointCoord - 0.5);
  float core = smoothstep(0.5, 0.0, d);
  gl_FragColor = vec4(uColor * (0.6 + vGlow), core * vGlow * 0.9);
}
`;

function Fireflies() {
  const quality = useWorldStore((s) => s.quality);
  const count = quality === 'high' ? 700 : 220;
  const materialRef = useRef<THREE.ShaderMaterial>(null);

  const geometry = useMemo(() => {
    const anchors = new Float32Array(count * 3);
    const orbits = new Float32Array(count * 3);
    const phases = new Float32Array(count);
    const sizes = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      // Cluster along the shoreline and the tree line rather than uniformly.
      const alongShore = Math.random() < 0.6;
      const x = alongShore ? (Math.random() - 0.5) * 220 : (Math.random() - 0.5) * 70;
      const z = alongShore
        ? WATER_EDGE_Z + Math.random() * 12 - 4
        : 16 + Math.random() * 58;

      anchors[i * 3 + 0] = x;
      anchors[i * 3 + 1] = 0.8 + Math.random() * 7;
      anchors[i * 3 + 2] = z;

      orbits[i * 3 + 0] = 1.2 + Math.random() * 3;
      orbits[i * 3 + 1] = 0.4 + Math.random() * 1.6;
      orbits[i * 3 + 2] = 1.2 + Math.random() * 3;

      phases[i] = Math.random() * Math.PI * 2;
      sizes[i] = 1.4 + Math.random() * 2.6;
    }

    const geo = new THREE.BufferGeometry();
    // `position` is required by three even though the vertex shader ignores it.
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
    geo.setAttribute('aAnchor', new THREE.BufferAttribute(anchors, 3));
    geo.setAttribute('aOrbit', new THREE.BufferAttribute(orbits, 3));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 4, 10), 260);
    return geo;
  }, [count]);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(PALETTE.neonTeal) },
    }),
    [],
  );

  useFrame((state) => {
    if (materialRef.current) uniforms.uTime.value = state.clock.elapsedTime;
  });

  return (
    <points geometry={geometry} frustumCulled={false}>
      <shaderMaterial
        ref={materialRef}
        vertexShader={fireflyVertex}
        fragmentShader={fireflyFragment}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        toneMapped={false}
      />
    </points>
  );
}

export function Vegetation() {
  return (
    <>
      <PalmTrees />
      <Fireflies />
    </>
  );
}

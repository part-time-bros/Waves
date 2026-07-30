'use client';

/**
 * Buildings.jsx — the five service structures.
 *
 * Each is a different piece of Kerala rebuilt in glass and neon: a temple
 * gopuram, two kettuvallam houseboats, a low crystal salon and a mirrored cube
 * floating on the water. They share the glass shader and the neon sign system,
 * and each owns one approach animation driven by proximity — a door that
 * slides, a gangway that extends, glass that clears, a bridge that reaches out.
 *
 * All geometry is generated in code. Nothing here loads a model file, which is
 * what keeps the world inside the bundle budget.
 */

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

import { BUILDINGS_BY_SLUG, PALETTE, type BuildingSlug } from '@/lib/worldConfig';
import { GlassSurface } from './GlassSurface';
import { NeonSign } from './NeonSign';
import { GlassNameplate } from './GlassNameplate';

type OpennessGetter = (slug: BuildingSlug) => number;

interface StructureProps {
  getOpenness: OpennessGetter;
}

/* ────────────────────────────────────────────────────────────────────────────
 * Shared geometry helpers
 * ──────────────────────────────────────────────────────────────────────── */

/** A kettuvallam hull: pointed bow and stern, extruded upward. */
function createHullGeometry(length: number, width: number, depth: number) {
  const shape = new THREE.Shape();
  const hl = length / 2;
  const hw = width / 2;
  shape.moveTo(-hl, 0);
  shape.bezierCurveTo(-hl * 0.55, hw, hl * 0.55, hw, hl, 0);
  shape.bezierCurveTo(hl * 0.55, -hw, -hl * 0.55, -hw, -hl, 0);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelSize: 0.25,
    bevelThickness: 0.3,
    bevelSegments: 2,
    curveSegments: 18,
  });
  // The shape is authored in XY and extruded along Z; lay it flat so the boat
  // sits in XZ with its depth running up Y.
  geo.rotateX(-Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

/** Glowing edge outline around a box, the trim on every structure. */
function NeonTrim({
  size,
  color,
  y = 0,
  opacity = 0.9,
}: {
  size: [number, number];
  color: string;
  y?: number;
  opacity?: number;
}) {
  const [w, d] = size;
  const bars: { pos: [number, number, number]; args: [number, number, number] }[] = [
    { pos: [0, y, d / 2], args: [w, 0.12, 0.12] },
    { pos: [0, y, -d / 2], args: [w, 0.12, 0.12] },
    { pos: [w / 2, y, 0], args: [0.12, 0.12, d] },
    { pos: [-w / 2, y, 0], args: [0.12, 0.12, d] },
  ];
  return (
    <group>
      {bars.map((bar, i) => (
        <mesh key={i} position={bar.pos}>
          <boxGeometry args={bar.args} />
          <meshBasicMaterial color={color} toneMapped={false} transparent opacity={opacity} />
        </mesh>
      ))}
    </group>
  );
}

/* ────────────────────────────────────────────────────────────────────────────
 * 1 — The Digital Clinic (temple gopuram)
 * ──────────────────────────────────────────────────────────────────────── */

/**
 * The red cross that morphs into a caduceus. Both symbols live in one shader
 * and `uMorph` crossfades between their signed-distance fields, so the change
 * is a real transformation rather than two textures dissolving.
 */
const caduceusFragment = /* glsl */ `
uniform float uMorph;
uniform float uTime;
uniform vec3 uColorA;
uniform vec3 uColorB;
varying vec2 vUv;

float crossField(vec2 p) {
  vec2 q = abs(p);
  // Two overlapping bars.
  float bar1 = max(q.x - 0.12, q.y - 0.36);
  float bar2 = max(q.x - 0.36, q.y - 0.12);
  return min(bar1, bar2);
}

float segment(vec2 p, vec2 a, vec2 b, float r) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
  return length(pa - ba * h) - r;
}

float caduceusField(vec2 p) {
  // Central staff.
  float d = segment(p, vec2(0.0, -0.42), vec2(0.0, 0.42), 0.035);

  // Two snakes coiling around it.
  for (int i = 0; i < 7; i++) {
    float t = float(i) / 6.0;
    float y0 = -0.34 + t * 0.62;
    float y1 = -0.34 + (t + 0.166) * 0.62;
    float x0 = sin(t * 9.4) * 0.16;
    float x1 = sin((t + 0.166) * 9.4) * 0.16;
    d = min(d, segment(p, vec2(x0, y0), vec2(x1, y1), 0.028));
    d = min(d, segment(p, vec2(-x0, y0), vec2(-x1, y1), 0.028));
  }

  // Wings at the top.
  d = min(d, segment(p, vec2(0.0, 0.34), vec2(0.26, 0.46), 0.03));
  d = min(d, segment(p, vec2(0.0, 0.34), vec2(-0.26, 0.46), 0.03));
  d = min(d, segment(p, vec2(0.0, 0.30), vec2(0.20, 0.36), 0.026));
  d = min(d, segment(p, vec2(0.0, 0.30), vec2(-0.20, 0.36), 0.026));
  return d;
}

void main() {
  vec2 p = vUv - 0.5;
  float d = mix(crossField(p), caduceusField(p), uMorph);

  float core = smoothstep(0.012, -0.006, d);
  float halo = smoothstep(0.10, 0.0, d);

  vec3 color = mix(uColorA, uColorB, uMorph);
  float pulse = 0.82 + 0.18 * sin(uTime * 1.6);
  vec3 rgb = color * (halo * 0.5 + core * 2.4) * pulse;
  float alpha = clamp(halo * 0.55 + core, 0.0, 1.0);
  if (alpha < 0.01) discard;
  gl_FragColor = vec4(rgb, alpha);
}
`;

const simpleUvVertex = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

function CaduceusEmblem({ position }: { position: [number, number, number] }) {
  const uniforms = useMemo(
    () => ({
      uMorph: { value: 0 },
      uTime: { value: 0 },
      uColorA: { value: new THREE.Color(PALETTE.neonRed) },
      uColorB: { value: new THREE.Color(PALETTE.neonBlue) },
    }),
    [],
  );

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    uniforms.uTime.value = t;
    // Hold each symbol, then morph across — a constant sine would never let
    // either read clearly.
    const cycle = (Math.sin(t * 0.28) + 1) / 2;
    uniforms.uMorph.value = THREE.MathUtils.smoothstep(cycle, 0.32, 0.68);
  });

  return (
    <mesh position={position}>
      <planeGeometry args={[5, 5]} />
      <shaderMaterial
        vertexShader={simpleUvVertex}
        fragmentShader={caduceusFragment}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        toneMapped={false}
        blending={THREE.AdditiveBlending}
      />
    </mesh>
  );
}

function DigitalClinic({ getOpenness }: StructureProps) {
  const config = BUILDINGS_BY_SLUG.clinic;
  const leftDoor = useRef<THREE.Mesh>(null);
  const rightDoor = useRef<THREE.Mesh>(null);
  const doorGlow = useRef<THREE.PointLight>(null);

  // A gopuram is a stack of receding tiers; generate rather than hand-place.
  const tiers = useMemo(() => {
    const list: { y: number; bottom: number; top: number; height: number }[] = [];
    let y = 5;
    let bottom = 7.4;
    for (let i = 0; i < 5; i++) {
      const height = 2.6 - i * 0.18;
      const top = bottom * 0.82;
      list.push({ y: y + height / 2, bottom, top, height });
      y += height;
      bottom = top;
    }
    return list;
  }, []);

  useFrame((state) => {
    const open = getOpenness('clinic');
    const slide = open * 1.9;
    if (leftDoor.current) leftDoor.current.position.x = -1.05 - slide;
    if (rightDoor.current) rightDoor.current.position.x = 1.05 + slide;
    if (doorGlow.current) {
      doorGlow.current.intensity =
        open * (70 + Math.sin(state.clock.elapsedTime * 3) * 12);
    }
  });

  return (
    <group position={config.position} rotation={[0, config.rotation, 0]}>
      {/* Plinth. */}
      <mesh position={[0, 1.2, 0]} castShadow receiveShadow>
        <boxGeometry args={[17, 2.4, 15]} />
        <meshStandardMaterial color="#0a1018" metalness={0.7} roughness={0.35} />
      </mesh>
      <NeonTrim size={[17, 15]} color={config.color} y={2.42} />

      {/* Main body. */}
      <mesh position={[0, 3.7, 0]}>
        <boxGeometry args={[15, 5, 13]} />
        <GlassSurface neon={config.color} opacity={0.3} />
      </mesh>

      {/* Receding gopuram tiers. */}
      {tiers.map((tier, i) => (
        <group key={i}>
          <mesh position={[0, tier.y, 0]} rotation={[0, Math.PI / 4, 0]}>
            <cylinderGeometry args={[tier.top, tier.bottom, tier.height, 4, 1]} />
            <GlassSurface neon={config.color} opacity={0.26} scanSpeed={0.4 + i * 0.1} />
          </mesh>
          {/* Neon cornice between tiers. */}
          <mesh position={[0, tier.y + tier.height / 2, 0]} rotation={[0, Math.PI / 4, 0]}>
            <cylinderGeometry args={[tier.top * 1.04, tier.top * 1.04, 0.14, 4, 1]} />
            <meshBasicMaterial color={config.color} toneMapped={false} />
          </mesh>
        </group>
      ))}

      {/* Finial. */}
      <mesh position={[0, 18.6, 0]}>
        <coneGeometry args={[0.9, 2.4, 4]} />
        <meshBasicMaterial color={config.color} toneMapped={false} />
      </mesh>
      <pointLight position={[0, 19, 0]} color={config.color} intensity={34} distance={30} decay={2} />

      <CaduceusEmblem position={[0, 6.4, 6.6]} />

      {/* Sliding glass entrance. */}
      <group position={[0, 2.9, 6.55]}>
        <mesh position={[0, 0, -0.12]}>
          <planeGeometry args={[5.4, 3.4]} />
          <meshBasicMaterial color="#02060c" toneMapped={false} />
        </mesh>
        <mesh ref={leftDoor} position={[-1.05, 0, 0]}>
          <boxGeometry args={[2.1, 3.4, 0.14]} />
          <GlassSurface neon={config.color} opacity={0.5} rimPower={1.8} />
        </mesh>
        <mesh ref={rightDoor} position={[1.05, 0, 0]}>
          <boxGeometry args={[2.1, 3.4, 0.14]} />
          <GlassSurface neon={config.color} opacity={0.5} rimPower={1.8} />
        </mesh>
        <pointLight ref={doorGlow} position={[0, 0, 2]} color={config.color} intensity={0} distance={26} decay={2} />
      </group>

      <GlassNameplate
        text={config.nameplate}
        color={config.color}
        position={[0, 5.6, 8.6]}
        width={11}
        reveal={() => getOpenness('clinic')}
      />

      <NeonSign
        english={config.name}
        malayalam={config.malayalam}
        color={config.color}
        position={[0, 21.6, 3]}
        width={13}
      />
    </group>
  );
}

/* ────────────────────────────────────────────────────────────────────────────
 * 2 & 5 — Houseboats (homestay and restaurant)
 * ──────────────────────────────────────────────────────────────────────── */

interface HouseboatProps extends StructureProps {
  slug: 'homestay' | 'restaurant';
}

function Houseboat({ slug, getOpenness }: HouseboatProps) {
  const config = BUILDINGS_BY_SLUG[slug];
  const isRestaurant = slug === 'restaurant';
  const [length, , width] = config.footprint;

  const boatRef = useRef<THREE.Group>(null);
  const gangwayRef = useRef<THREE.Mesh>(null);
  const steamRef = useRef<THREE.Points>(null);

  const hullGeometry = useMemo(
    () => createHullGeometry(length, width, 2.6),
    [length, width],
  );

  const portholes = useMemo(() => {
    const list: number[] = [];
    const span = length * 0.72;
    const count = isRestaurant ? 9 : 6;
    for (let i = 0; i < count; i++) {
      list.push(-span / 2 + (span / (count - 1)) * i);
    }
    return list;
  }, [length, isRestaurant]);

  // Kitchen steam, restaurant only.
  const steamGeometry = useMemo(() => {
    if (!isRestaurant) return null;
    const count = 260;
    const seeds = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      seeds[i * 3 + 0] = Math.random();
      seeds[i * 3 + 1] = Math.random();
      seeds[i * 3 + 2] = Math.random();
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
    geo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 3));
    geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 4, 0), 12);
    return geo;
  }, [isRestaurant]);

  const steamUniforms = useMemo(
    () => ({ uTime: { value: 0 }, uColor: { value: new THREE.Color('#ffd9a0') } }),
    [],
  );

  useFrame((state) => {
    const t = state.clock.elapsedTime;

    // The boat rides the same waves the water shader draws.
    if (boatRef.current) {
      boatRef.current.position.y = Math.sin(t * 0.55 + config.position[0] * 0.09) * 0.28 - 0.5;
      boatRef.current.rotation.z = Math.sin(t * 0.42 + config.position[0] * 0.11) * 0.016;
      boatRef.current.rotation.x = Math.cos(t * 0.37) * 0.01;
    }

    // Gangway reaches for the shore as you approach.
    const open = getOpenness(slug);
    if (gangwayRef.current) {
      const eased = open * open * (3 - 2 * open);
      gangwayRef.current.scale.z = Math.max(0.001, eased);
      gangwayRef.current.visible = eased > 0.01;
    }

    if (steamRef.current) steamUniforms.uTime.value = t;
  });

  const woodColor = isRestaurant ? '#2a170c' : '#1d1108';

  return (
    <group position={config.position} rotation={[0, config.rotation, 0]}>
      <group ref={boatRef}>
        {/* Hull. */}
        <mesh geometry={hullGeometry} position={[0, 0, 0]} castShadow>
          <meshStandardMaterial color={woodColor} metalness={0.35} roughness={0.55} />
        </mesh>

        {/* Waterline neon. */}
        <mesh position={[0, 0.35, 0]}>
          <boxGeometry args={[length * 0.94, 0.1, width * 0.99]} />
          <meshBasicMaterial color={config.color} toneMapped={false} transparent opacity={0.85} />
        </mesh>
        <mesh position={[0, 0.62, 0]}>
          <boxGeometry args={[length * 0.9, 0.06, width * 0.96]} />
          <meshBasicMaterial color={config.accent} toneMapped={false} transparent opacity={0.6} />
        </mesh>

        {/* Cabin: arched kettuvallam roof over glass walls. */}
        <mesh position={[0, 2.6 + 1.6, 0]}>
          <boxGeometry args={[length * 0.78, 3.2, width * 0.78]} />
          <GlassSurface neon={config.color} opacity={0.28} tint="#0b0803" />
        </mesh>

        {/* Arched roof. A cylinder's axis is Y and its half-arc opens along +X,
            so rotating +90° about Z lays it along the boat with the arch up. */}
        <mesh position={[0, 2.6 + 3.2, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry
            args={[width * 0.42, width * 0.42, length * 0.8, 20, 1, false, 0, Math.PI]}
          />
          <meshStandardMaterial
            color={woodColor}
            metalness={0.3}
            roughness={0.6}
            side={THREE.DoubleSide}
          />
        </mesh>

        {/* Woven roof ribs. A torus arc lies in XY; turn it into the YZ plane so
            each rib hoops across the boat rather than along it. */}
        {Array.from({ length: 9 }).map((_, i) => (
          <mesh
            key={i}
            position={[-length * 0.36 + (i * length * 0.72) / 8, 2.6 + 3.2, 0]}
            rotation={[0, Math.PI / 2, 0]}
          >
            <torusGeometry args={[width * 0.42, 0.05, 6, 20, Math.PI]} />
            <meshBasicMaterial color={config.accent} toneMapped={false} transparent opacity={0.35} />
          </mesh>
        ))}

        {/* Portholes glowing with interior light. */}
        {portholes.map((x, i) => (
          <group key={i}>
            {[width * 0.4, -width * 0.4].map((z) => (
              <mesh key={z} position={[x, 3.6, z]} rotation={[0, z > 0 ? 0 : Math.PI, 0]}>
                <circleGeometry args={[0.42, 20]} />
                <meshBasicMaterial
                  color={isRestaurant ? '#ffb347' : '#ffcf8a'}
                  toneMapped={false}
                />
              </mesh>
            ))}
          </group>
        ))}

        <pointLight
          position={[0, 4, 0]}
          color={isRestaurant ? '#ff9d3c' : '#ffc46b'}
          intensity={58}
          distance={28}
          decay={2}
        />

        {/* Restaurant extras: exhaust stack and steam. */}
        {isRestaurant && (
          <>
            <mesh position={[length * 0.3, 2.6 + 5.4, 0]}>
              <cylinderGeometry args={[0.5, 0.6, 2.4, 12]} />
              <meshStandardMaterial color="#14100c" metalness={0.85} roughness={0.4} />
            </mesh>
            {steamGeometry && (
              <points ref={steamRef} geometry={steamGeometry} position={[length * 0.3, 2.6 + 6.6, 0]}>
                <shaderMaterial
                  transparent
                  depthWrite={false}
                  blending={THREE.AdditiveBlending}
                  toneMapped={false}
                  uniforms={steamUniforms}
                  vertexShader={/* glsl */ `
                    uniform float uTime;
                    attribute vec3 aSeed;
                    varying float vFade;
                    void main() {
                      float life = fract(uTime * 0.22 + aSeed.x);
                      vec3 pos = vec3(
                        sin(aSeed.y * 6.28 + life * 3.0) * life * 2.4,
                        life * 7.0,
                        cos(aSeed.z * 6.28 + life * 2.4) * life * 2.0
                      );
                      vFade = (1.0 - life) * smoothstep(0.0, 0.15, life);
                      vec4 mv = modelViewMatrix * vec4(pos, 1.0);
                      gl_PointSize = (14.0 + life * 60.0) * (60.0 / -mv.z);
                      gl_Position = projectionMatrix * mv;
                    }
                  `}
                  fragmentShader={/* glsl */ `
                    uniform vec3 uColor;
                    varying float vFade;
                    void main() {
                      float d = length(gl_PointCoord - 0.5);
                      float a = smoothstep(0.5, 0.0, d) * vFade * 0.16;
                      if (a < 0.002) discard;
                      gl_FragColor = vec4(uColor, a);
                    }
                  `}
                />
              </points>
            )}
          </>
        )}
      </group>

      {/* Gangway to the shore — scales out from the hull. */}
      <mesh
        ref={gangwayRef}
        position={[0, 0.4, width * 0.5 + 6.2]}
        rotation={[0, Math.PI / 2, 0]}
        scale={[1, 1, 0.001]}
      >
        <boxGeometry args={[2.6, 0.22, 13]} />
        <meshStandardMaterial color="#2b1c0f" metalness={0.2} roughness={0.8} />
      </mesh>

      <GlassNameplate
        text={config.nameplate}
        color={config.color}
        position={[0, 5.2, width * 0.5 + 5]}
        width={11}
        reveal={() => getOpenness(slug)}
      />

      <NeonSign
        english={isRestaurant ? 'KERALAM' : config.name}
        malayalam={config.malayalam}
        color={config.color}
        position={[0, 12.4, 0]}
        width={13}
      />
    </group>
  );
}

/* ────────────────────────────────────────────────────────────────────────────
 * 3 — The Crystal Salon
 * ──────────────────────────────────────────────────────────────────────── */

function CrystalSalon({ getOpenness }: StructureProps) {
  const config = BUILDINGS_BY_SLUG.salon;
  const glassRef = useRef<THREE.Mesh>(null);
  const breathRef = useRef<THREE.PointLight>(null);
  const [w, h, d] = config.footprint;

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    // Slow breathing pulse, in and out.
    const breath = (Math.sin(t * 0.8) + 1) / 2;
    if (breathRef.current) breathRef.current.intensity = 38 + breath * 54;

    // The facade clears as you approach, revealing the silhouettes inside.
    const open = getOpenness('salon');
    const material = glassRef.current?.material as THREE.ShaderMaterial | undefined;
    if (material?.uniforms) {
      material.uniforms.uOpacity.value = 0.46 - open * 0.26;
      material.uniforms.uPulse.value = breath * 0.5 + open * 0.4;
    }
  });

  return (
    <group position={config.position} rotation={[0, config.rotation, 0]}>
      <mesh position={[0, 0.4, 0]} receiveShadow>
        <boxGeometry args={[w + 3, 0.8, d + 3]} />
        <meshStandardMaterial color="#0b0710" metalness={0.75} roughness={0.25} />
      </mesh>
      <NeonTrim size={[w + 3, d + 3]} color={config.color} y={0.82} />

      {/* Salon chairs, visible as silhouettes once the glass clears. */}
      {[-5.5, 0, 5.5].map((x) => (
        <group key={x} position={[x, 1.2, -2]}>
          <mesh position={[0, 0.5, 0]}>
            <cylinderGeometry args={[0.9, 1.1, 0.4, 14]} />
            <meshStandardMaterial color="#170a14" metalness={0.6} roughness={0.4} />
          </mesh>
          <mesh position={[0, 1.5, -0.7]}>
            <boxGeometry args={[1.6, 2, 0.35]} />
            <meshStandardMaterial color="#1c0c18" metalness={0.5} roughness={0.5} />
          </mesh>
          <mesh position={[0, 0.15, 0]}>
            <cylinderGeometry args={[0.14, 0.14, 0.6, 8]} />
            <meshStandardMaterial color="#2a1524" metalness={0.9} roughness={0.2} />
          </mesh>
        </group>
      ))}

      {/* Mirrors on the back wall. */}
      {[-5.5, 0, 5.5].map((x) => (
        <mesh key={`m${x}`} position={[x, 3.4, -d / 2 + 0.4]}>
          <planeGeometry args={[3, 4]} />
          <meshStandardMaterial
            color="#2a1020"
            metalness={1}
            roughness={0.08}
            emissive={config.accent}
            emissiveIntensity={0.12}
          />
        </mesh>
      ))}

      {/* The refracting facade. */}
      <mesh ref={glassRef} position={[0, h / 2 + 0.8, 0]}>
        <boxGeometry args={[w, h, d]} />
        <GlassSurface neon={config.color} tint="#12061a" opacity={0.46} rimPower={2.2} scanSpeed={0.35} />
      </mesh>

      {/* Etched TwinWaves mark — sandblasted, so low contrast and no glow. */}
      <mesh position={[0, h / 2 + 1.2, d / 2 + 0.06]}>
        <planeGeometry args={[6.4, 3.2]} />
        <shaderMaterial
          transparent
          depthWrite={false}
          toneMapped={false}
          vertexShader={simpleUvVertex}
          fragmentShader={/* glsl */ `
            varying vec2 vUv;
            // Two offset waves — the TwinWaves mark.
            float wave(vec2 p, float phase, float yOff) {
              float y = sin(p.x * 9.0 + phase) * 0.11 + yOff;
              return smoothstep(0.045, 0.0, abs(p.y - y));
            }
            void main() {
              vec2 p = vUv - 0.5;
              float m = max(wave(p, 0.0, 0.07), wave(p, 3.14159, -0.07));
              if (m < 0.02) discard;
              gl_FragColor = vec4(vec3(0.85, 0.9, 1.0) * m * 0.5, m * 0.4);
            }
          `}
        />
      </mesh>

      <pointLight ref={breathRef} position={[0, 5, 0]} color={config.color} intensity={48} distance={32} decay={2} />
      <pointLight position={[0, 2, d / 2 + 3]} color={config.accent} intensity={18} distance={16} decay={2} />

      <GlassNameplate
        text={config.nameplate}
        color={config.color}
        position={[0, 4.4, d / 2 + 3.4]}
        width={11}
        reveal={() => getOpenness('salon')}
      />

      <NeonSign
        english={config.name}
        malayalam={config.malayalam}
        color={config.color}
        position={[0, h + 5.4, 0]}
        width={12}
      />
    </group>
  );
}

/* ────────────────────────────────────────────────────────────────────────────
 * 4 — The Lens Studio
 * ──────────────────────────────────────────────────────────────────────── */

const apertureFragment = /* glsl */ `
uniform float uTime;
uniform float uOpen;
uniform vec3 uColor;
varying vec2 vUv;

const float BLADES = 8.0;
const float TAU = 6.28318530718;

void main() {
  vec2 p = (vUv - 0.5) * 2.0;
  float r = length(p);
  float a = atan(p.y, p.x) + uTime * 0.12;

  // Rotating polygon: the iris opening.
  float sector = TAU / BLADES;
  float ang = mod(a, sector) - sector * 0.5;
  float polyR = uOpen / cos(ang);

  float hole = smoothstep(polyR, polyR - 0.03, r);

  // Blade edges radiating from the opening.
  float bladeEdge = smoothstep(0.03, 0.0, abs(mod(a, sector) - sector * 0.5));
  bladeEdge *= smoothstep(polyR - 0.02, polyR + 0.05, r) * smoothstep(1.0, 0.75, r);

  // The lit rim of the aperture itself.
  float rim = smoothstep(0.05, 0.0, abs(r - polyR));

  // Outer barrel ring.
  float barrel = smoothstep(0.02, 0.0, abs(r - 0.92));

  float glow = rim * 1.6 + bladeEdge * 0.35 + barrel * 0.9;
  vec3 color = uColor * glow + vec3(0.15, 0.55, 0.95) * hole * 0.5;

  float alpha = clamp(glow + hole * 0.35, 0.0, 1.0);
  if (alpha < 0.01) discard;
  gl_FragColor = vec4(color, alpha);
}
`;

function LensStudio({ getOpenness }: StructureProps) {
  const config = BUILDINGS_BY_SLUG.photography;
  const bridgeRef = useRef<THREE.Mesh>(null);
  const cubeRef = useRef<THREE.Group>(null);
  const [size] = config.footprint;

  const apertureUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uOpen: { value: 0.22 },
      uColor: { value: new THREE.Color(config.color) },
    }),
    [config.color],
  );

  const edgeGeometry = useMemo(
    () => new THREE.EdgesGeometry(new THREE.BoxGeometry(size * 1.002, size * 1.002, size * 1.002)),
    [size],
  );

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    apertureUniforms.uTime.value = t;
    // Iris breathing between f-stops.
    apertureUniforms.uOpen.value = 0.34 + Math.sin(t * 0.55) * 0.2;

    if (cubeRef.current) {
      cubeRef.current.position.y = 4.6 + Math.sin(t * 0.4) * 0.22;
      cubeRef.current.rotation.y = Math.sin(t * 0.12) * 0.05;
    }

    const open = getOpenness('photography');
    if (bridgeRef.current) {
      const eased = open * open * (3 - 2 * open);
      bridgeRef.current.scale.z = Math.max(0.001, eased);
      bridgeRef.current.visible = eased > 0.01;
    }
  });

  return (
    <group position={config.position} rotation={[0, config.rotation, 0]}>
      {/* Floating platform. */}
      <mesh position={[0, 0.3, 0]}>
        <cylinderGeometry args={[size * 0.85, size * 0.9, 0.6, 6]} />
        <meshStandardMaterial color="#080b12" metalness={0.8} roughness={0.3} />
      </mesh>

      {/* Spotlights from below, throwing caustics onto the water. */}
      {[-1, 1].map((s) => (
        <spotLight
          key={s}
          position={[s * size * 0.6, 0.8, size * 0.5]}
          target-position={[0, 10, 0]}
          angle={0.7}
          penumbra={0.6}
          color={config.color}
          intensity={170}
          distance={30}
          decay={2}
        />
      ))}
      <pointLight position={[0, 1.4, 0]} color={config.accent} intensity={38} distance={22} decay={2} />

      <group ref={cubeRef}>
        {/* The mirrored cube. Metalness 1 + the procedural environment gives it
            the neon skyline on every face. */}
        <mesh castShadow>
          <boxGeometry args={[size, size, size]} />
          <meshStandardMaterial
            color="#0d1420"
            metalness={1}
            roughness={0.045}
            envMapIntensity={2.4}
          />
        </mesh>

        {/* Chrome edge trim. */}
        <lineSegments geometry={edgeGeometry}>
          <lineBasicMaterial color={config.color} toneMapped={false} transparent opacity={0.7} />
        </lineSegments>

        {/* Aperture on the face turned toward the plaza. */}
        <mesh position={[0, 0, size / 2 + 0.05]}>
          <planeGeometry args={[size * 0.78, size * 0.78]} />
          <shaderMaterial
            vertexShader={simpleUvVertex}
            fragmentShader={apertureFragment}
            uniforms={apertureUniforms}
            transparent
            depthWrite={false}
            toneMapped={false}
            blending={THREE.AdditiveBlending}
          />
        </mesh>
      </group>

      {/* Bridge reaching back toward the shore. */}
      <mesh
        ref={bridgeRef}
        position={[0, 0.5, size * 0.7 + 6]}
        rotation={[0, Math.PI / 2, 0]}
        scale={[1, 1, 0.001]}
      >
        <boxGeometry args={[3.2, 0.24, 13]} />
        <meshStandardMaterial color="#0d131c" metalness={0.7} roughness={0.35} />
      </mesh>

      <GlassNameplate
        text={config.nameplate}
        color={config.color}
        position={[0, 3.6, size * 0.7 + 4]}
        width={11}
        reveal={() => getOpenness('photography')}
      />

      <NeonSign
        english={config.name}
        malayalam={config.malayalam}
        color={config.color}
        position={[0, size + 9.5, 0]}
        width={13}
      />
    </group>
  );
}

/* ────────────────────────────────────────────────────────────────────────────
 * Export
 * ──────────────────────────────────────────────────────────────────────── */

export function Buildings({ getOpenness }: StructureProps) {
  return (
    <>
      <DigitalClinic getOpenness={getOpenness} />
      <Houseboat slug="homestay" getOpenness={getOpenness} />
      <Houseboat slug="restaurant" getOpenness={getOpenness} />
      <CrystalSalon getOpenness={getOpenness} />
      <LensStudio getOpenness={getOpenness} />
    </>
  );
}

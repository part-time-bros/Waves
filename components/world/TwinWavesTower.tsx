'use client';

/**
 * TwinWavesTower.jsx — the central hub.
 *
 * A 40-unit glass monolith. Every face is a screen: project mockups are drawn
 * into a canvas and scrolled as a vertical reel, so the tower is genuinely
 * showing work rather than displaying a texture of work.
 *
 * At the top, a beacon — a rotating light beam swept into the sky, visible from
 * anywhere in the world, which is what lets the tower function as the compass
 * the world otherwise lacks.
 */

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

import { BUILDINGS, BUILDINGS_BY_SLUG, PALETTE, type BuildingSlug } from '@/lib/worldConfig';
import { GlassSurface } from './GlassSurface';
import { NeonSign } from './NeonSign';
import { GlassNameplate } from './GlassNameplate';

const CANVAS_W = 512;
const CANVAS_H = 2048;

/**
 * Paints the reel of project mockups shown on the tower's faces: a stack of
 * wireframe "screens", one per service, in that service's neon colour.
 */
function createShowreelTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = CANVAS_W;
  canvas.height = CANVAS_H;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#05080f';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  const services = BUILDINGS.filter((b) => b.slug !== 'tower');
  const cardH = CANVAS_H / services.length;

  services.forEach((service, index) => {
    const top = index * cardH;
    const pad = 46;
    const x = pad;
    const y = top + pad;
    const w = CANVAS_W - pad * 2;
    const h = cardH - pad * 2;

    // Screen body.
    ctx.fillStyle = 'rgba(255,255,255,0.03)';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = service.color;
    ctx.lineWidth = 2;
    ctx.globalAlpha = 0.85;
    ctx.strokeRect(x, y, w, h);
    ctx.globalAlpha = 1;

    // Browser chrome dots.
    ctx.fillStyle = service.color;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(x + 26 + i * 22, y + 26, 6, 0, Math.PI * 2);
      ctx.fill();
    }

    // Hero block.
    ctx.globalAlpha = 0.22;
    ctx.fillRect(x + 20, y + 54, w - 40, h * 0.34);
    ctx.globalAlpha = 1;

    // Headline bars.
    ctx.fillStyle = 'rgba(220,238,255,0.75)';
    ctx.fillRect(x + 40, y + h * 0.44, w * 0.55, 14);
    ctx.fillStyle = 'rgba(220,238,255,0.35)';
    ctx.fillRect(x + 40, y + h * 0.44 + 26, w * 0.72, 8);
    ctx.fillRect(x + 40, y + h * 0.44 + 42, w * 0.62, 8);

    // Feature cards.
    const cardW = (w - 80) / 3;
    for (let i = 0; i < 3; i++) {
      ctx.strokeStyle = 'rgba(220,238,255,0.22)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x + 40 + i * (cardW + 10), y + h * 0.62, cardW, h * 0.18);
    }

    // CTA pill.
    ctx.fillStyle = service.color;
    ctx.globalAlpha = 0.9;
    ctx.beginPath();
    ctx.roundRect(x + 40, y + h * 0.86, 180, 34, 17);
    ctx.fill();
    ctx.globalAlpha = 1;

    // Service label.
    ctx.fillStyle = service.color;
    ctx.font = '600 26px "Space Grotesk", sans-serif';
    ctx.fillText(service.category.toUpperCase(), x + 40, y + h + 4);
  });

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/** The rotating beam the tower throws into the sky. */
function Beacon({ height }: { height: number }) {
  const beamRef = useRef<THREE.Group>(null);
  const coreRef = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (beamRef.current) beamRef.current.rotation.y = t * 0.35;
    if (coreRef.current) {
      const pulse = 0.85 + Math.sin(t * 1.9) * 0.15;
      coreRef.current.scale.setScalar(pulse);
    }
  });

  return (
    <group position={[0, height, 0]}>
      {/* Beacon core. */}
      <mesh ref={coreRef}>
        <sphereGeometry args={[1.5, 20, 16]} />
        <meshBasicMaterial color="#ffffff" toneMapped={false} />
      </mesh>
      <pointLight color={PALETTE.neonBlue} intensity={240} distance={72} decay={2} />

      {/* Sweeping beam: a long, soft, additive cone. */}
      <group ref={beamRef}>
        <mesh position={[0, 26, 0]} rotation={[Math.PI, 0, 0.32]}>
          <coneGeometry args={[6, 58, 24, 1, true]} />
          <meshBasicMaterial
            color={PALETTE.neonBlue}
            transparent
            opacity={0.05}
            side={THREE.DoubleSide}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            toneMapped={false}
          />
        </mesh>
      </group>

      {/* Aircraft-warning halo. */}
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[2.4, 3.1, 32]} />
        <meshBasicMaterial
          color={PALETTE.neonBlue}
          transparent
          opacity={0.5}
          side={THREE.DoubleSide}
          toneMapped={false}
        />
      </mesh>
    </group>
  );
}

interface TowerProps {
  getOpenness: (slug: BuildingSlug) => number;
}

export function TwinWavesTower({ getOpenness }: TowerProps) {
  const config = BUILDINGS_BY_SLUG.tower;
  const [width, height] = config.footprint;

  const showreelRef = useRef<THREE.MeshBasicMaterial>(null);
  const lobbyLight = useRef<THREE.PointLight>(null);

  const showreel = useMemo(() => createShowreelTexture(), []);

  useEffect(() => () => showreel.dispose(), [showreel]);

  useFrame((state) => {
    // Scroll the reel down the faces.
    showreel.offset.y = (state.clock.elapsedTime * 0.035) % 1;

    const open = getOpenness('tower');
    if (lobbyLight.current) {
      lobbyLight.current.intensity = 52 + open * 90;
    }
    if (showreelRef.current) {
      showreelRef.current.opacity = 0.5 + Math.sin(state.clock.elapsedTime * 0.4) * 0.08;
    }
  });

  return (
    <group position={config.position} rotation={[0, config.rotation, 0]}>
      {/* Plaza base. */}
      <mesh position={[0, 0.3, 0]} receiveShadow>
        <cylinderGeometry args={[13, 14, 0.6, 8]} />
        <meshStandardMaterial color="#080c16" metalness={0.8} roughness={0.22} envMapIntensity={0.35} />
      </mesh>
      <mesh position={[0, 0.62, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[12.4, 13, 64]} />
        <meshBasicMaterial color={PALETTE.neonTeal} toneMapped={false} transparent opacity={0.38} />
      </mesh>

      {/* The monolith. */}
      <mesh position={[0, height / 2 + 0.6, 0]}>
        <boxGeometry args={[width, height, width]} />
        <GlassSurface neon={PALETTE.neonBlue} tint="#050810" opacity={0.3} rimPower={3} scanSpeed={0.9} />
      </mesh>

      {/* Project showreel on all four faces. */}
      {[0, Math.PI / 2, Math.PI, -Math.PI / 2].map((rot, i) => (
        <mesh
          key={i}
          rotation={[0, rot, 0]}
          position={[
            Math.sin(rot) * (width / 2 + 0.08),
            height / 2 + 0.6,
            Math.cos(rot) * (width / 2 + 0.08),
          ]}
        >
          <planeGeometry args={[width * 0.86, height * 0.9]} />
          <meshBasicMaterial
            ref={i === 0 ? showreelRef : undefined}
            map={showreel}
            transparent
            opacity={0.5}
            depthWrite={false}
            toneMapped={false}
            blending={THREE.AdditiveBlending}
          />
        </mesh>
      ))}

      {/* Vertical neon spines on the corners. */}
      {[
        [1, 1],
        [1, -1],
        [-1, 1],
        [-1, -1],
      ].map(([sx, sz], i) => (
        <mesh key={i} position={[(sx * width) / 2, height / 2 + 0.6, (sz * width) / 2]}>
          <boxGeometry args={[0.16, height, 0.16]} />
          <meshBasicMaterial color={PALETTE.neonBlue} toneMapped={false} transparent opacity={0.75} />
        </mesh>
      ))}

      {/* Ground-floor lobby — open on all sides, the way the brief describes. */}
      <mesh position={[0, 3, 0]}>
        <boxGeometry args={[width * 1.16, 5.6, width * 1.16]} />
        <GlassSurface neon="#8fd4ff" tint="#0a1020" opacity={0.1} rimPower={2.6} />
      </mesh>
      <pointLight ref={lobbyLight} position={[0, 3.4, 0]} color="#cfe9ff" intensity={52} distance={26} decay={2} />

      {/* Two founder holograms standing in the lobby. */}
      {[-3.2, 3.2].map((x, i) => (
        <FounderHologram key={x} x={x} color={i === 0 ? PALETTE.neonBlue : PALETTE.neonTeal} phase={i * 1.7} />
      ))}

      <Beacon height={height + 2} />

      <GlassNameplate
        text={config.nameplate}
        color="#ffffff"
        position={[0, 7.4, width * 0.62 + 3]}
        width={12}
        reveal={() => getOpenness('tower')}
      />

      <NeonSign
        english="TWINWAVES DIGITAL"
        malayalam={config.malayalam}
        color="#ffffff"
        position={[0, height + 8.5, 0]}
        width={15}
        showBacking={false}
      />
    </group>
  );
}

/** A low-poly founder avatar, rendered as a scanning hologram. */
function FounderHologram({ x, color, phase }: { x: number; color: string; phase: number }) {
  const groupRef = useRef<THREE.Group>(null);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(color) },
    }),
    [color],
  );

  useFrame((state) => {
    uniforms.uTime.value = state.clock.elapsedTime + phase;
    if (groupRef.current) {
      groupRef.current.position.y = 0.9 + Math.sin(state.clock.elapsedTime * 0.7 + phase) * 0.08;
      groupRef.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.25 + phase) * 0.35;
    }
  });

  const hologramMaterial = (
    <shaderMaterial
      uniforms={uniforms}
      transparent
      depthWrite={false}
      side={THREE.DoubleSide}
      toneMapped={false}
      blending={THREE.AdditiveBlending}
      vertexShader={/* glsl */ `
        varying vec3 vWorldPos;
        varying vec3 vNormalW;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          vNormalW = normalize(mat3(modelMatrix) * normal);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `}
      fragmentShader={/* glsl */ `
        uniform float uTime;
        uniform vec3 uColor;
        varying vec3 vWorldPos;
        varying vec3 vNormalW;
        void main() {
          vec3 viewDir = normalize(cameraPosition - vWorldPos);
          float rim = pow(1.0 - abs(dot(viewDir, normalize(vNormalW))), 2.0);

          // Horizontal scan lines plus one bright band travelling upward.
          float lines = 0.5 + 0.5 * sin(vWorldPos.y * 44.0 - uTime * 2.0);
          float sweep = smoothstep(0.9, 1.0, sin(vWorldPos.y * 1.6 - uTime * 1.2));

          float alpha = (rim * 0.65 + lines * 0.14 + sweep * 0.4) * 0.9;
          gl_FragColor = vec4(uColor * (rim * 1.6 + sweep + 0.25), alpha);
        }
      `}
    />
  );

  return (
    <group ref={groupRef} position={[x, 0.9, 0]}>
      {/* Head. */}
      <mesh position={[0, 1.62, 0]}>
        <icosahedronGeometry args={[0.26, 1]} />
        {hologramMaterial}
      </mesh>
      {/* Torso. */}
      <mesh position={[0, 1.0, 0]}>
        <capsuleGeometry args={[0.24, 0.62, 4, 10]} />
        {hologramMaterial}
      </mesh>
      {/* Legs. */}
      {[-0.13, 0.13].map((lx) => (
        <mesh key={lx} position={[lx, 0.34, 0]}>
          <capsuleGeometry args={[0.09, 0.5, 4, 8]} />
          {hologramMaterial}
        </mesh>
      ))}
      {/* Arms. */}
      {[-0.32, 0.32].map((ax) => (
        <mesh key={ax} position={[ax, 1.02, 0]} rotation={[0, 0, ax > 0 ? -0.16 : 0.16]}>
          <capsuleGeometry args={[0.075, 0.52, 4, 8]} />
          {hologramMaterial}
        </mesh>
      ))}
      {/* Projector pad. */}
      <mesh position={[0, -0.86, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.4, 0.62, 28]} />
        <meshBasicMaterial color={color} toneMapped={false} transparent opacity={0.55} />
      </mesh>
      <pointLight position={[0, 0.9, 0]} color={color} intensity={18} distance={9} decay={2} />
    </group>
  );
}

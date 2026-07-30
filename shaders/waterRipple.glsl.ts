/**
 * waterRipple.glsl — the bioluminescent backwaters.
 *
 * Kerala's backwaters rendered as if the algae under the surface were lit from
 * within. Three layers stack up: gerstner-ish surface waves, a teal subsurface
 * glow that pulses in slow blooms, and rain impact rings driven by the same
 * intensity value that drives the rain particle count.
 */

import { fogChunk, fresnelChunk, noiseChunk } from './glass.glsl';

export const waterVertexShader = /* glsl */ `
uniform float uTime;
uniform float uWaveHeight;

varying vec3 vWorldPos;
varying vec2 vUv;
varying float vWave;

${noiseChunk}

float surfaceHeight(vec2 p, float t) {
  float h = 0.0;
  h += sin(p.x * 0.09 + t * 0.55) * 0.55;
  h += sin(p.y * 0.13 - t * 0.42) * 0.42;
  h += sin((p.x + p.y) * 0.21 + t * 0.9) * 0.22;
  h += valueNoise(p * 0.08 + t * 0.05) * 0.5;
  return h;
}

void main() {
  vUv = uv;
  vec4 worldPos = modelMatrix * vec4(position, 1.0);

  float h = surfaceHeight(worldPos.xz, uTime) * uWaveHeight;
  worldPos.y += h;
  vWave = h;
  vWorldPos = worldPos.xyz;

  gl_Position = projectionMatrix * viewMatrix * worldPos;
}
`;

export const waterFragmentShader = /* glsl */ `
uniform float uTime;
uniform vec3 uDeepColor;
uniform vec3 uGlowColor;
uniform vec3 uNeonColor;
uniform float uRainIntensity;
uniform float uGlowStrength;

varying vec3 vWorldPos;
varying vec2 vUv;
varying float vWave;

${fresnelChunk}
${noiseChunk}
${fogChunk}

void main() {
  // Reconstruct a normal from the analytic wave gradient.
  vec2 e = vec2(0.35, 0.0);
  float hx = valueNoise((vWorldPos.xz + e.xy) * 0.08 + uTime * 0.05)
           - valueNoise((vWorldPos.xz - e.xy) * 0.08 + uTime * 0.05);
  float hz = valueNoise((vWorldPos.xz + e.yx) * 0.08 + uTime * 0.05)
           - valueNoise((vWorldPos.xz - e.yx) * 0.08 + uTime * 0.05);
  vec3 normal = normalize(vec3(-hx * 6.0, 1.0, -hz * 6.0));

  vec3 viewDir = normalize(cameraPosition - vWorldPos);
  float rim = fresnel(viewDir, normal, 2.6);

  // Bioluminescent algae: slow drifting blooms beneath the surface.
  float bloomA = valueNoise(vWorldPos.xz * 0.035 - uTime * 0.045);
  float bloomB = valueNoise(vWorldPos.xz * 0.11 + uTime * 0.08);
  float algae = pow(bloomA * 0.7 + bloomB * 0.45, 2.2);
  algae *= 0.65 + 0.35 * sin(uTime * 0.7 + vWorldPos.x * 0.05);

  // Rain impact rings — expanding circles on a jittered grid.
  vec2 cell = floor(vWorldPos.xz * 0.55);
  vec2 cellUv = fract(vWorldPos.xz * 0.55) - 0.5;
  float ringPhase = fract(uTime * 0.9 + hash21(cell) * 3.0);
  float ringRadius = ringPhase * 0.55;
  float ring = smoothstep(0.055, 0.0, abs(length(cellUv) - ringRadius));
  ring *= (1.0 - ringPhase) * uRainIntensity;

  vec3 color = uDeepColor;
  color += uGlowColor * algae * uGlowStrength;
  color += uGlowColor * rim * 0.42;
  color += uNeonColor * rim * 0.22;
  color += vec3(0.6, 0.95, 1.0) * ring * 0.3;
  color += uGlowColor * max(vWave, 0.0) * 0.1;

  float alpha = clamp(0.72 + rim * 0.28, 0.0, 1.0);

  // Without this the backwater stays at full brightness to the horizon and
  // reads as a lit slab instead of water disappearing into the rain.
  float fog = fogFactor(vWorldPos);
  color = mix(color, uFogColor, fog);

  gl_FragColor = vec4(color, alpha);
}
`;

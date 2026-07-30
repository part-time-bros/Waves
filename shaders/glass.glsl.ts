/**
 * glass.glsl — shared GLSL chunks for the world's glass surfaces.
 *
 * Every building in the Digital Frontier is glass of some kind: temple gopuram
 * panels, houseboat hulls, the salon's refracting facade, the tower monolith.
 * They all share this fresnel + edge-glow model so the world reads as one
 * material system rather than six unrelated shaders.
 *
 * (Authored as a .glsl.ts module so the strings bundle with zero loader
 * configuration and stay type-checked at the call site.)
 */

/** Fresnel term — rim brightness that sells transparent glass. */
export const fresnelChunk = /* glsl */ `
float fresnel(vec3 viewDir, vec3 normal, float power) {
  return pow(1.0 - clamp(dot(viewDir, normal), 0.0, 1.0), power);
}
`;

/**
 * Exponential-squared fog, matching the `fogExp2` on the scene.
 *
 * three.js only injects its fog chunks into its own materials, so every custom
 * shader in this world has to apply fog itself. Without this, distant water and
 * glass stay at full brightness while everything around them fades — which
 * reads as a glowing slab pasted over the night rather than as a city
 * receding into rain.
 */
export const fogChunk = /* glsl */ `
uniform vec3 uFogColor;
uniform float uFogDensity;

float fogFactor(vec3 worldPos) {
  float dist = distance(cameraPosition, worldPos);
  float d = uFogDensity * dist;
  return 1.0 - clamp(exp(-d * d), 0.0, 1.0);
}
`;

/** Cheap hash/noise pair used by the glass, rain and water shaders. */
export const noiseChunk = /* glsl */ `
float hash11(float p) {
  p = fract(p * 0.1031);
  p *= p + 33.33;
  p *= p + p;
  return fract(p);
}

float hash21(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

float valueNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
    mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}
`;

export const glassVertexShader = /* glsl */ `
varying vec3 vWorldPos;
varying vec3 vNormalW;
varying vec2 vUv;

void main() {
  vUv = uv;
  vec4 worldPos = modelMatrix * vec4(position, 1.0);
  vWorldPos = worldPos.xyz;
  vNormalW = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * worldPos;
}
`;

/**
 * Transmission-flavoured glass: dark tinted body, bright fresnel rim in the
 * building's neon colour, and a slow scan of light travelling up the surface so
 * the facades feel powered rather than painted.
 */
export const glassFragmentShader = /* glsl */ `
uniform vec3 uTint;
uniform vec3 uNeon;
uniform float uTime;
uniform float uOpacity;
uniform float uRimPower;
uniform float uScanSpeed;
uniform float uPulse;

varying vec3 vWorldPos;
varying vec3 vNormalW;
varying vec2 vUv;

${fresnelChunk}
${noiseChunk}
${fogChunk}

void main() {
  vec3 viewDir = normalize(cameraPosition - vWorldPos);
  float rim = fresnel(viewDir, normalize(vNormalW), uRimPower);

  // Vertical light scan — a band of neon crawling up the facade.
  float scan = smoothstep(0.86, 1.0, sin(vWorldPos.y * 0.35 - uTime * uScanSpeed) * 0.5 + 0.5);

  // Faint internal structure so flat panels are never truly flat.
  float grain = valueNoise(vUv * 26.0 + uTime * 0.05) * 0.06;

  vec3 color = uTint + grain;
  color += uNeon * rim * 0.8;
  color += uNeon * scan * 0.16;
  color += uNeon * uPulse * 0.12;

  float alpha = clamp(uOpacity + rim * 0.55 + scan * 0.12, 0.0, 1.0);

  // Distant facades sink into the rain.
  float fog = fogFactor(vWorldPos);
  color = mix(color, uFogColor, fog);
  alpha *= 1.0 - fog * 0.7;

  gl_FragColor = vec4(color, alpha);
}
`;

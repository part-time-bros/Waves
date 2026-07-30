/**
 * rain.glsl — GPU-driven rain.
 *
 * 10,000 instanced cylinders (3,000 on mobile) whose fall is computed entirely
 * in the vertex shader. Nothing is written per-frame from JavaScript except a
 * time uniform and the player's position, so the whole storm costs one draw
 * call and zero matrix uploads.
 *
 * The rain column follows the player, which is what makes a finite particle
 * budget feel like weather covering an entire city.
 */

import { noiseChunk } from './glass.glsl';

export const rainVertexShader = /* glsl */ `
uniform float uTime;
uniform float uHeight;
uniform float uSpeed;
uniform float uRadius;
uniform vec3 uPlayer;
uniform vec2 uWind;
uniform float uIntensity;

// Per-instance seed: xz = position in the column, y = phase offset.
attribute vec3 aSeed;
attribute float aScale;

varying float vFade;
varying float vSeed;
varying vec3 vWorldPos;

void main() {
  vSeed = aSeed.y;

  // Drops beyond the current intensity budget collapse to zero size, which is
  // how mobile and light-rain states shed particles without a rebuild.
  // Named "alive" and not "active": the latter is a reserved word in GLSL ES.
  float alive = step(fract(aSeed.y * 7.13), uIntensity);

  // Fall, wrapped into [0, uHeight). Faster drops get a longer streak.
  float speed = uSpeed * (0.82 + aScale * 0.4);
  float fall = uHeight - mod(uTime * speed + aSeed.y * uHeight, uHeight);

  // Wind shear: horizontal drift proportional to how far the drop has fallen.
  vec2 drift = uWind * (uHeight - fall) * 0.06;

  // Stretch the cylinder along Y into a streak, and shear it into the wind so
  // the drop geometry lines up with its own motion.
  vec3 local = position;
  local.y *= (2.2 + aScale * 2.6) * alive;
  local.xz *= alive;
  local.x += local.y * uWind.x * 0.16;
  local.z += local.y * uWind.y * 0.16;

  // Column centred on the player, but snapped to a coarse grid: following the
  // camera exactly would make drops look welded to the viewer while running.
  vec2 columnCenter = floor(uPlayer.xz / 5.0) * 5.0;
  vec3 instancePos = vec3(
    columnCenter.x + aSeed.x * uRadius + drift.x,
    fall,
    columnCenter.y + aSeed.z * uRadius + drift.y
  );

  vec3 worldPos = local + instancePos;
  vWorldPos = worldPos;

  // Fade drops at the edge of the column and as they near the ground, so the
  // rain has no visible boundary.
  float distXZ = length(worldPos.xz - uPlayer.xz);
  vFade = (1.0 - smoothstep(uRadius * 0.28, uRadius * 0.52, distXZ)) * alive;
  vFade *= smoothstep(0.0, 2.0, worldPos.y);

  gl_Position = projectionMatrix * viewMatrix * vec4(worldPos, 1.0);
}
`;

/**
 * Each drop picks up colour from the nearest neon source, which is the detail
 * that makes rain read as *lit* rather than as grey streaks over a dark scene.
 */
export const rainFragmentShader = /* glsl */ `
uniform vec3 uColor;
uniform vec3 uNeonPos[6];
uniform vec3 uNeonColor[6];
uniform float uTime;

varying float vFade;
varying float vSeed;
varying vec3 vWorldPos;

${noiseChunk}

void main() {
  if (vFade <= 0.001) discard;

  vec3 color = uColor;

  // Refract the nearest neon signs into the drop.
  for (int i = 0; i < 6; i++) {
    float d = distance(vWorldPos, uNeonPos[i]);
    float influence = 1.0 - smoothstep(0.0, 26.0, d);
    color += uNeonColor[i] * influence * influence * 0.45;
  }

  // Per-drop sparkle so the storm never looks like a uniform sheet.
  float sparkle = 0.75 + hash11(vSeed * 97.0 + floor(uTime * 8.0)) * 0.5;

  gl_FragColor = vec4(color * sparkle, vFade * 0.6);
}
`;

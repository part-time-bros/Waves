/**
 * neonGlow.glsl — emissive sign material.
 *
 * Signs are canvas textures (so Malayalam shapes correctly through the
 * browser's own text engine) driven through this shader for the glow, the tube
 * falloff and the per-letter flicker. `uFlicker` is animated from a GSAP
 * timeline with randomised intervals; `uDeadZone` blanks a horizontal slice of
 * the sign for ~80ms so individual letters drop out the way real neon does.
 */

export const neonVertexShader = /* glsl */ `
varying vec2 vUv;

void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

export const neonFragmentShader = /* glsl */ `
uniform sampler2D uMap;
uniform vec3 uColor;
uniform float uIntensity;
uniform float uFlicker;
uniform float uTime;
// x = centre of the dead slice in UV space, y = its half width.
uniform vec2 uDeadZone;

varying vec2 vUv;

void main() {
  vec4 tex = texture2D(uMap, vUv);
  float mask = tex.a;
  if (mask < 0.01) discard;

  // A dying letter: a narrow vertical slice goes dark.
  float dead = 1.0 - step(abs(vUv.x - uDeadZone.x), uDeadZone.y);

  // Tube falloff — the glass core is hotter than the edge of the stroke.
  float core = smoothstep(0.35, 1.0, mask);
  float halo = smoothstep(0.0, 0.6, mask);

  vec3 color = uColor * (halo * 0.55 + core * 1.9);
  color += vec3(1.0) * core * 0.35;

  float brightness = uIntensity * uFlicker * dead;
  gl_FragColor = vec4(color * brightness, mask * brightness);
}
`;

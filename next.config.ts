import type { NextConfig } from 'next';

/**
 * The world ships two ways.
 *
 * On Vercel it runs as a normal Next.js app. For GitHub Pages it is exported to
 * fully static files — every route in this project is either static or
 * client-rendered, so nothing is lost in export mode. Both are driven by
 * environment variables (see `keys.env`) rather than separate config files, so
 * there is one source of truth for how the site is built.
 */

const isExport = process.env.NEXT_OUTPUT_MODE === 'export';
const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? '';

const nextConfig: NextConfig = {
  ...(isExport ? { output: 'export' as const } : {}),

  // GitHub Pages project sites are served from /<repo>, so assets need the
  // prefix. Left empty for a root domain.
  ...(basePath ? { basePath, assetPrefix: basePath } : {}),

  // Static hosts cannot run the image optimiser. The world uses no <Image>
  // anyway — every texture is generated at runtime — so this costs nothing.
  images: { unoptimized: true },

  // Pages are emitted as directories with an index.html, which is what GitHub
  // Pages expects for clean URLs like /building/clinic.
  trailingSlash: isExport,

  // three.js and its ecosystem ship large ESM barrels; this keeps the client
  // bundle to the parts actually imported.
  experimental: {
    optimizePackageImports: ['three', '@react-three/drei', '@react-three/postprocessing'],
  },

  // Shaders live in `shaders/*.glsl.ts` as tagged template strings rather than
  // raw .glsl files, so they need no loader in either bundler and stay
  // type-checked at the call site.
};

export default nextConfig;

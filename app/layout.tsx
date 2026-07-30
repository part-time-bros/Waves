import type { Metadata, Viewport } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'TwinWaves: The Digital Frontier',
  description:
    'Walk through a neon-lit cyberpunk Kerala at night. Every building is a TwinWaves Digital service — clinics, homestays, salons, photography and restaurants. A first-person explorable 3D portfolio.',
  keywords: [
    'TwinWaves Digital',
    'Kerala web development',
    'web design Kerala',
    '3D portfolio',
    'clinic website Kerala',
    'homestay website Kerala',
    'restaurant website Kerala',
  ],
  authors: [{ name: 'TwinWaves Digital' }],
  openGraph: {
    title: 'TwinWaves: The Digital Frontier',
    description:
      'A first-person explorable 3D world portfolio. Six buildings, six services, one neon Kerala night.',
    type: 'website',
    locale: 'en_IN',
    siteName: 'TwinWaves Digital',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'TwinWaves: The Digital Frontier',
    description: 'Walk through a neon-lit cyberpunk Kerala at night.',
  },
};

export const viewport: Viewport = {
  themeColor: '#070a14',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: 'cover',
};

/**
 * Deploy prefix. Empty on a root domain; `/waves` (or whatever the repo is
 * called) on a GitHub Pages project site. Next.js prefixes its own assets
 * automatically, but a hand-written <link> has to do it itself.
 */
const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? '';

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <head>
        {/* The neon signs are drawn to a canvas with these faces, so they must
            be loaded before the world paints — hence preload, not just link.
            These are the exact subset files the signs need: bebas-neue-1 is
            latin, noto-malayalam-0 is the malayalam subset. Preloading any
            other file in the family fetches bytes the signs never use and
            leaves the real one to load late. */}
        <link
          rel="preload"
          as="font"
          type="font/woff2"
          href={`${basePath}/fonts/bebas-neue-1.woff2`}
          crossOrigin="anonymous"
        />
        <link
          rel="preload"
          as="font"
          type="font/woff2"
          href={`${basePath}/fonts/noto-malayalam-0.woff2`}
          crossOrigin="anonymous"
        />
        <link rel="stylesheet" href={`${basePath}/fonts.css`} />
      </head>
      <body className="antialiased">{children}</body>
    </html>
  );
}

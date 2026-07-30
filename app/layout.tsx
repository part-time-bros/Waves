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

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}

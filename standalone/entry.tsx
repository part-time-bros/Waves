/**
 * Entry point for the standalone single-file build.
 *
 * Mounts exactly the same `WorldExperience` the Next.js app renders — same
 * world, same interiors, same HUD — without the framework around it, so the
 * whole experience can ship as one self-contained HTML file.
 */

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import { WorldExperience } from '@/components/world/WorldExperience';

const container = document.getElementById('root');

if (container) {
  createRoot(container).render(
    <StrictMode>
      <WorldExperience />
    </StrictMode>,
  );
}

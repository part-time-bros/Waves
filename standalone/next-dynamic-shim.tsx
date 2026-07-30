/**
 * A drop-in `next/dynamic` for the standalone single-file build.
 *
 * The interiors are loaded through `next/dynamic` so Next.js can code-split
 * them. The standalone bundle has no chunk loader — it is one file — so the
 * same call has to resolve through React's own lazy/Suspense pair instead.
 * esbuild aliases `next/dynamic` to this module at build time; nothing in the
 * application code changes.
 */

import { lazy, Suspense, type ComponentType, type ReactNode } from 'react';

type Loader<P> = () => Promise<ComponentType<P> | { default: ComponentType<P> }>;

interface DynamicOptions {
  ssr?: boolean;
  loading?: ComponentType;
}

export default function dynamic<P extends object>(
  loader: Loader<P>,
  options: DynamicOptions = {},
): ComponentType<P> {
  const Lazy = lazy(async () => {
    const resolved = await loader();
    // Support both `export default X` and a bare component.
    const component =
      (resolved as { default?: ComponentType<P> }).default ?? (resolved as ComponentType<P>);
    return { default: component };
  });

  const Loading = options.loading;

  return function DynamicComponent(props: P): ReactNode {
    return (
      <Suspense fallback={Loading ? <Loading /> : null}>
        <Lazy {...props} />
      </Suspense>
    );
  };
}

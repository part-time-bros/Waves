'use client';

/**
 * What a visitor sees when their device cannot run the world.
 *
 * A 3D-only portfolio that shows nothing on an old phone is a portfolio that
 * loses the client on the old phone. This is the same information — services,
 * prices, contact — laid out as a normal page, so the site always sells even
 * when it cannot perform.
 */

import {
  BUILDINGS,
  BUSINESS_EMAIL,
  formatPrice,
  WHATSAPP_NUMBER,
  whatsappLink,
} from '@/lib/worldConfig';

export function NoWebGLFallback() {
  return (
    <main className="min-h-[100dvh] overflow-y-auto bg-[#070a14] px-5 py-14 sm:px-8">
      <div className="mx-auto max-w-3xl">
        <p className="display text-[10px] uppercase tracking-[0.32em] text-[#00c8ff]">
          TwinWaves Digital · Kerala, India
        </p>
        <h1 className="display mt-4 text-4xl font-bold leading-[1.05] tracking-tight text-white sm:text-6xl">
          The Digital Frontier
        </h1>
        <p className="malayalam mt-3 text-lg text-[#7fe0ff]">ട്വിൻവേവ്സ് ഡിജിറ്റൽ</p>

        <p className="mt-6 text-base leading-relaxed text-white/60">
          This site is normally a first-person 3D world you walk through. Your browser does not
          support WebGL, so here is everything that is inside it — the same services, the same
          prices, the same people.
        </p>

        <section className="mt-12 space-y-4">
          {BUILDINGS.filter((b) => b.slug !== 'tower').map((building) => (
            <article
              key={building.slug}
              className="rounded-2xl border p-6"
              style={{ borderColor: `${building.color}33`, background: `${building.color}08` }}
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="display text-xl font-semibold text-white">{building.category}</h2>
                {building.price !== null && (
                  <p className="display text-sm font-semibold" style={{ color: building.color }}>
                    from {formatPrice(building.price)}
                  </p>
                )}
              </div>
              <p className="malayalam mt-1 text-sm text-white/40">{building.malayalam}</p>
              <p className="mt-3 text-[15px] leading-relaxed text-white/60">{building.tagline}</p>
              <ul className="mt-4 space-y-1.5">
                {building.portfolio.map((item) => (
                  <li key={item.title} className="text-[14px] text-white/45">
                    <span className="text-white/75">{item.title}</span> — {item.meta}
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </section>

        <section className="mt-12 rounded-2xl border border-[#00c8ff]/35 bg-[#00c8ff]/[0.06] p-6 sm:p-8">
          <h2 className="display text-2xl font-bold text-white">Let&apos;s build yours</h2>
          <p className="mt-2 text-[15px] text-white/60">
            Two people in Kerala who answer their own phone.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <a
              href={whatsappLink('Hi TwinWaves Digital! I would like to talk about a website.')}
              target="_blank"
              rel="noreferrer noopener"
              className="display rounded-xl bg-[#00c8ff] px-6 py-3 text-[12px] font-bold uppercase tracking-[0.16em] text-[#04070d]"
            >
              WhatsApp {WHATSAPP_NUMBER}
            </a>
            <a
              href={`mailto:${BUSINESS_EMAIL}`}
              className="display rounded-xl border border-white/20 px-6 py-3 text-[12px] uppercase tracking-[0.16em] text-white/70"
            >
              {BUSINESS_EMAIL}
            </a>
          </div>
        </section>
      </div>
    </main>
  );
}

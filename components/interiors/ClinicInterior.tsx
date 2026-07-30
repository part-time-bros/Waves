'use client';

/**
 * ClinicInterior.jsx — a premium private hospital lobby.
 *
 * Glass walls, soft blue-white light, and holographic patient-data panels
 * floating in the space. The data is decorative — an SVG vitals trace and a set
 * of animated readouts — but it is generated rather than drawn, so it moves the
 * way a monitor moves instead of looping a GIF.
 */

import { useEffect, useRef } from 'react';

import { BUILDINGS_BY_SLUG } from '@/lib/worldConfig';
import { InteriorIntro, InteriorShell, PortfolioCard, StatRow } from './InteriorShell';

const building = BUILDINGS_BY_SLUG.clinic;

/** A live-looking ECG trace built from a rolling SVG polyline. */
function VitalsTrace() {
  const pathRef = useRef<SVGPolylineElement>(null);

  useEffect(() => {
    const width = 260;
    const points: number[] = new Array(90).fill(28);
    let tick = 0;
    let frame = 0;

    const render = () => {
      tick += 1;
      points.shift();
      // A QRS-like spike every ~26 samples, noise in between.
      const beat = tick % 26;
      let value = 28 + (Math.random() - 0.5) * 1.6;
      if (beat === 0) value = 40;
      else if (beat === 1) value = 6;
      else if (beat === 2) value = 46;
      else if (beat === 3) value = 24;
      else if (beat === 10) value = 20;
      points.push(value);

      pathRef.current?.setAttribute(
        'points',
        points.map((p, i) => `${(i / (points.length - 1)) * width},${p}`).join(' '),
      );

      frame = requestAnimationFrame(render);
    };

    frame = requestAnimationFrame(render);
    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <svg viewBox="0 0 260 56" className="h-14 w-full" aria-hidden="true">
      <polyline
        ref={pathRef}
        fill="none"
        stroke="#00c8ff"
        strokeWidth="1.4"
        strokeLinejoin="round"
        style={{ filter: 'drop-shadow(0 0 4px #00c8ff)' }}
      />
    </svg>
  );
}

function HoloPanel({
  label,
  value,
  unit,
  className,
}: {
  label: string;
  value: string;
  unit?: string;
  className?: string;
}) {
  return (
    <div
      className={`animate-float rounded-xl border border-[#00c8ff]/25 bg-[#00c8ff]/[0.045] p-3 backdrop-blur-sm ${className ?? ''}`}
      style={{ boxShadow: '0 0 40px rgba(0,200,255,0.12)' }}
    >
      <p className="display text-[9px] uppercase tracking-[0.22em] text-[#00c8ff]/70">{label}</p>
      <p className="display mt-1 text-2xl font-bold tabular-nums text-white">
        {value}
        {unit && <span className="ml-1 text-xs font-normal text-white/40">{unit}</span>}
      </p>
    </div>
  );
}

function ClinicBackdrop() {
  return (
    <div className="absolute inset-0">
      {/* Cool clinical wash. */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'linear-gradient(180deg, #061524 0%, #04101c 45%, #030a12 100%)',
        }}
      />

      {/* Glass wall mullions receding toward a light source. */}
      <div className="absolute inset-0 flex justify-between opacity-45">
        {Array.from({ length: 9 }).map((_, i) => (
          <div
            key={i}
            className="h-full w-px"
            style={{
              background:
                'linear-gradient(to bottom, transparent, rgba(0,200,255,0.32) 30%, rgba(0,200,255,0.32) 70%, transparent)',
            }}
          />
        ))}
      </div>

      {/* Ceiling light bloom. */}
      <div
        className="absolute inset-x-0 top-0 h-2/3"
        style={{
          background:
            'radial-gradient(70% 60% at 50% 0%, rgba(180,230,255,0.24), transparent 70%)',
        }}
      />

      {/* Reflective floor. */}
      <div
        className="absolute inset-x-0 bottom-0 h-1/3"
        style={{
          background:
            'linear-gradient(to top, rgba(0,200,255,0.12), transparent), linear-gradient(to top, rgba(255,255,255,0.05), transparent 60%)',
        }}
      />

      {/* Floating holographic readouts. */}
      <div className="absolute right-[6%] top-[22%] hidden w-52 lg:block">
        <div
          className="animate-float rounded-xl border border-[#00c8ff]/25 bg-[#00c8ff]/[0.045] p-3 backdrop-blur-sm"
          style={{ boxShadow: '0 0 40px rgba(0,200,255,0.12)', animationDelay: '0.4s' }}
        >
          <p className="display text-[9px] uppercase tracking-[0.22em] text-[#00c8ff]/70">
            Live vitals
          </p>
          <VitalsTrace />
        </div>
      </div>

      <HoloPanel
        label="Appointments today"
        value="47"
        className="absolute left-[5%] top-[30%] hidden w-40 lg:block"
      />
      <HoloPanel
        label="Avg. wait"
        value="6"
        unit="min"
        className="absolute left-[9%] top-[58%] hidden w-36 xl:block"
      />
      <HoloPanel
        label="Online bookings"
        value="82"
        unit="%"
        className="absolute right-[9%] top-[62%] hidden w-40 xl:block"
      />
    </div>
  );
}

export default function ClinicInterior() {
  return (
    <InteriorShell slug="clinic" backdrop={<ClinicBackdrop />}>
      <InteriorIntro
        color={building.color}
        title="Clinics that fill their own calendar."
        malayalam="രോഗികൾ വിളിക്കുന്നതിന് മുൻപ് ബുക്ക് ചെയ്യുന്ന വെബ്സൈറ്റുകൾ"
        body="Most clinic websites are a phone number and a photo of the building. We build the system underneath: real-time doctor availability, bookings that stick, prepaid consultations and a bilingual assistant that answers the same four questions your reception answers a hundred times a day."
      />

      <StatRow
        color={building.color}
        stats={[
          { value: '82%', label: 'of bookings self-served online' },
          { value: '3–5 wk', label: 'from kickoff to launch' },
          { value: '24/7', label: 'AI triage in Malayalam + English' },
          { value: '0', label: 'commission per appointment' },
        ]}
      />

      <div className="grid gap-4 sm:grid-cols-2">
        {building.portfolio.map((item, index) => (
          <PortfolioCard key={item.title} item={item} color={building.color} index={index} />
        ))}
      </div>

      {/* Booking flow diagram. */}
      <section data-reveal className="glass mt-12 rounded-2xl p-6 sm:p-8">
        <p className="display text-[10px] uppercase tracking-[0.26em] text-[#00c8ff]/70">
          The appointment flow
        </p>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-stretch">
          {[
            { step: 'Patient lands', detail: 'From Google, Instagram or a WhatsApp forward.' },
            { step: 'AI answers', detail: 'Timings, fees, department — in their language.' },
            { step: 'Slot picked', detail: 'Live availability, per doctor, no double-booking.' },
            { step: 'Fee paid', detail: 'Razorpay UPI. The no-show rate drops immediately.' },
            { step: 'Confirmed', detail: 'WhatsApp receipt and a reminder the day before.' },
          ].map((node, index, all) => (
            <div key={node.step} className="flex flex-1 items-center gap-3 sm:flex-col sm:items-start">
              <div className="flex-1 rounded-xl border border-[#00c8ff]/20 bg-[#00c8ff]/[0.04] p-3.5">
                <p className="display text-[11px] font-semibold uppercase tracking-[0.14em] text-white">
                  {node.step}
                </p>
                <p className="mt-1.5 text-[12px] leading-snug text-white/45">{node.detail}</p>
              </div>
              {index < all.length - 1 && (
                <span className="shrink-0 text-[#00c8ff]/45 sm:hidden">↓</span>
              )}
            </div>
          ))}
        </div>
      </section>
    </InteriorShell>
  );
}

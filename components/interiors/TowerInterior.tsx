'use client';

/**
 * TowerInterior.jsx — the lobby. About and contact, combined.
 *
 * Two founders as holographic figures, the studio's story etched into the glass
 * wall as a neon timeline, and a contact form that fires a particle burst on
 * submit.
 *
 * The form has no server behind it by design: this site deploys as static files
 * to a CDN edge, and a form that silently posts into a void is worse than no
 * form. Instead it composes the enquiry into a WhatsApp message — the channel
 * the studio actually answers on — with an email fallback for anyone who would
 * rather write. The confirmation the brief asks for still appears, and it is
 * true when it does.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';

import {
  BUSINESS_EMAIL,
  BUSINESS_TYPES,
  FOUNDERS,
  TIMELINE,
  WHATSAPP_NUMBER,
  whatsappLink,
} from '@/lib/worldConfig';
import { getAudioEngine } from '@/lib/audio';
import { InteriorIntro, InteriorShell } from './InteriorShell';

function TowerBackdrop() {
  return (
    <div className="absolute inset-0">
      <div
        className="absolute inset-0"
        style={{ background: 'linear-gradient(180deg, #060a14 0%, #04070f 50%, #02040a 100%)' }}
      />

      {/* Glass curtain wall. */}
      <div className="absolute inset-0 flex justify-between opacity-30">
        {Array.from({ length: 13 }).map((_, i) => (
          <div
            key={i}
            className="h-full w-px"
            style={{ background: 'linear-gradient(to bottom, transparent, rgba(0,200,255,0.4), transparent)' }}
          />
        ))}
      </div>

      {/* Beacon light spilling down the atrium. */}
      <div
        className="animate-pulse-glow absolute inset-x-0 top-0 h-3/4"
        style={{
          background: 'radial-gradient(50% 55% at 50% 0%, rgba(0,200,255,0.20), transparent 72%)',
        }}
      />

      {/* Polished lobby floor. */}
      <div
        className="absolute inset-x-0 bottom-0 h-1/3"
        style={{
          background:
            'linear-gradient(to top, rgba(0,200,255,0.10), transparent), linear-gradient(to top, rgba(255,255,255,0.06), transparent 55%)',
        }}
      />
    </div>
  );
}

function FounderCard({ founder, index }: { founder: (typeof FOUNDERS)[number]; index: number }) {
  return (
    <div data-reveal className="glass relative overflow-hidden rounded-2xl p-6 sm:p-8">
      <div
        className="pointer-events-none absolute inset-0 opacity-60"
        style={{ background: `radial-gradient(60% 50% at 50% 0%, ${founder.color}18, transparent 70%)` }}
      />

      {/* The hologram: a stylised low-poly figure in scan lines. */}
      <div className="relative mx-auto mb-5 h-28 w-20">
        <div
          className="animate-float absolute inset-0"
          style={{ animationDelay: `${index * 0.8}s` }}
        >
          <div
            className="absolute left-1/2 top-0 h-7 w-7 -translate-x-1/2 rotate-45"
            style={{ background: `${founder.color}55`, border: `1px solid ${founder.color}`, boxShadow: `0 0 18px ${founder.color}` }}
          />
          <div
            className="absolute left-1/2 top-8 h-12 w-10 -translate-x-1/2"
            style={{
              background: `linear-gradient(180deg, ${founder.color}44, transparent)`,
              border: `1px solid ${founder.color}aa`,
              clipPath: 'polygon(22% 0%, 78% 0%, 100% 100%, 0% 100%)',
              boxShadow: `0 0 22px ${founder.color}66`,
            }}
          />
          {/* Scan lines. */}
          <div
            className="absolute inset-0"
            style={{
              backgroundImage: `repeating-linear-gradient(0deg, ${founder.color}33 0 1px, transparent 1px 4px)`,
              maskImage: 'linear-gradient(to bottom, black, transparent)',
              WebkitMaskImage: 'linear-gradient(to bottom, black, transparent)',
            }}
          />
        </div>
        {/* Projector pad. */}
        <div
          className="absolute bottom-0 left-1/2 h-2 w-16 -translate-x-1/2 rounded-[100%]"
          style={{ background: founder.color, opacity: 0.55, filter: 'blur(3px)' }}
        />
      </div>

      <div className="relative text-center">
        <p className="display text-xl font-bold text-white">{founder.name}</p>
        <p className="display mt-1 text-[10px] uppercase tracking-[0.2em]" style={{ color: founder.color }}>
          {founder.role}
        </p>
        <p className="mt-3 text-[14px] leading-relaxed text-white/55">{founder.bio}</p>
      </div>
    </div>
  );
}

/** Canvas particle burst fired when the enquiry is sent. */
function useParticleBurst() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const burst = useCallback((origin: { x: number; y: number }) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = canvas.clientWidth * dpr;
    canvas.height = canvas.clientHeight * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const rect = canvas.getBoundingClientRect();
    const cx = origin.x - rect.left;
    const cy = origin.y - rect.top;

    const colors = ['#00c8ff', '#00ffcc', '#ffffff', '#7fb8ff'];
    const particles = Array.from({ length: 90 }, () => {
      const angle = Math.random() * Math.PI * 2;
      const speed = 60 + Math.random() * 320;
      return {
        x: cx,
        y: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 1,
        size: 1 + Math.random() * 2.6,
        color: colors[Math.floor(Math.random() * colors.length)],
      };
    });

    const proxy = { t: 0 };
    gsap.to(proxy, {
      t: 1,
      duration: 1.5,
      ease: 'none',
      onUpdate: () => {
        const dt = 1 / 60;
        ctx.clearRect(0, 0, canvas.clientWidth, canvas.clientHeight);
        ctx.globalCompositeOperation = 'lighter';
        for (const p of particles) {
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.vy += 180 * dt; // gravity
          p.vx *= 0.97;
          p.vy *= 0.97;
          p.life = 1 - proxy.t;
          if (p.life <= 0) continue;
          ctx.globalAlpha = p.life;
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * p.life, 0, Math.PI * 2);
          ctx.fill();
        }
      },
      onComplete: () => ctx.clearRect(0, 0, canvas.clientWidth, canvas.clientHeight),
    });
  }, []);

  return { canvasRef, burst };
}

function ContactForm() {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [businessType, setBusinessType] = useState<string>(BUSINESS_TYPES[0]);
  const [message, setMessage] = useState('');
  const [sent, setSent] = useState(false);
  const { canvasRef, burst } = useParticleBurst();
  const formRef = useRef<HTMLFormElement>(null);

  const composed = `Hi TwinWaves Digital!

Name: ${name || '—'}
Phone: ${phone || '—'}
Business: ${businessType}

${message || 'I would like to talk about a website.'}

(Sent from The Digital Frontier)`;

  const onSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const button = formRef.current?.querySelector('[data-submit]') as HTMLElement | null;
    const rect = button?.getBoundingClientRect();
    if (rect) burst({ x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 });

    getAudioEngine().confirm();
    setSent(true);

    // Let the burst play before handing off to WhatsApp.
    window.setTimeout(() => {
      window.open(whatsappLink(composed), '_blank', 'noopener,noreferrer');
    }, 700);
  };

  return (
    <div data-reveal className="glass relative overflow-hidden rounded-2xl p-6 sm:p-8">
      <canvas
        ref={canvasRef}
        className="pointer-events-none absolute inset-0 h-full w-full"
        aria-hidden="true"
      />

      <div className="relative">
        <p className="display text-[10px] uppercase tracking-[0.28em] text-[#00c8ff]/80">
          Start a project
        </p>
        <h3 className="display mt-2 text-2xl font-bold text-white sm:text-3xl">
          Tell us what you are building.
        </h3>

        {sent ? (
          <div className="mt-8 text-center">
            <p className="display text-xl font-semibold text-white">
              We&apos;ll WhatsApp you within 24 hours.
            </p>
            <p className="malayalam mt-2 text-base text-[#00ffcc]">
              24 മണിക്കൂറിനുള്ളിൽ ഞങ്ങൾ വാട്സ്ആപ്പിൽ ബന്ധപ്പെടും.
            </p>
            <p className="mt-4 text-[13px] leading-relaxed text-white/45">
              Your message is open in WhatsApp — press send there and it reaches us directly. If the
              window did not open, message{' '}
              <a
                href={whatsappLink(composed)}
                target="_blank"
                rel="noreferrer noopener"
                className="text-[#00c8ff] underline decoration-[#00c8ff]/40 underline-offset-4"
              >
                {WHATSAPP_NUMBER}
              </a>{' '}
              or email{' '}
              <a
                href={`mailto:${BUSINESS_EMAIL}?subject=${encodeURIComponent('Project enquiry from The Digital Frontier')}&body=${encodeURIComponent(composed)}`}
                className="text-[#00c8ff] underline decoration-[#00c8ff]/40 underline-offset-4"
              >
                {BUSINESS_EMAIL}
              </a>
              .
            </p>
            <button
              type="button"
              onClick={() => setSent(false)}
              className="display mt-6 rounded-lg border border-white/15 px-5 py-2.5 text-[10px] uppercase tracking-[0.2em] text-white/50 transition hover:border-white/35 hover:text-white"
            >
              Write another
            </button>
          </div>
        ) : (
          <form ref={formRef} onSubmit={onSubmit} className="mt-6 grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="display text-[10px] uppercase tracking-[0.18em] text-white/40">
                Name
              </span>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your name"
                className="mt-1.5 w-full rounded-lg border border-white/12 bg-white/[0.04] px-3.5 py-2.5 text-[15px] text-white placeholder:text-white/25 focus:border-[#00c8ff]/60 focus:outline-none"
              />
            </label>

            <label className="block">
              <span className="display text-[10px] uppercase tracking-[0.18em] text-white/40">
                Phone
              </span>
              <input
                required
                type="tel"
                inputMode="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="WhatsApp number"
                className="mt-1.5 w-full rounded-lg border border-white/12 bg-white/[0.04] px-3.5 py-2.5 text-[15px] text-white placeholder:text-white/25 focus:border-[#00c8ff]/60 focus:outline-none"
              />
            </label>

            <label className="block sm:col-span-2">
              <span className="display text-[10px] uppercase tracking-[0.18em] text-white/40">
                Business type
              </span>
              <select
                value={businessType}
                onChange={(e) => setBusinessType(e.target.value)}
                className="mt-1.5 w-full appearance-none rounded-lg border border-white/12 bg-white/[0.04] px-3.5 py-2.5 text-[15px] text-white focus:border-[#00c8ff]/60 focus:outline-none"
              >
                {BUSINESS_TYPES.map((type) => (
                  <option key={type} value={type} className="bg-[#0d1120]">
                    {type}
                  </option>
                ))}
              </select>
            </label>

            <label className="block sm:col-span-2">
              <span className="display text-[10px] uppercase tracking-[0.18em] text-white/40">
                Message
              </span>
              <textarea
                rows={4}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="What are you building, and when do you need it?"
                className="mt-1.5 w-full resize-none rounded-lg border border-white/12 bg-white/[0.04] px-3.5 py-2.5 text-[15px] text-white placeholder:text-white/25 focus:border-[#00c8ff]/60 focus:outline-none"
              />
            </label>

            <button
              data-submit
              type="submit"
              className="display sm:col-span-2 rounded-xl bg-[#00c8ff] py-3.5 text-[12px] font-bold uppercase tracking-[0.18em] text-[#04070d] transition hover:bg-white"
              style={{ boxShadow: '0 0 34px rgba(0,200,255,0.4)' }}
            >
              Send it
            </button>

            <p className="sm:col-span-2 text-center text-[11px] text-white/30">
              Opens WhatsApp with your message ready to send. Or email {BUSINESS_EMAIL}.
            </p>
          </form>
        )}
      </div>
    </div>
  );
}

export default function TowerInterior() {
  const timelineRef = useRef<HTMLOListElement>(null);

  // Draw the timeline's spine as it comes into view.
  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.fromTo(
        '[data-timeline-spine]',
        { scaleY: 0 },
        { scaleY: 1, duration: 1.3, ease: 'power2.out', delay: 0.4, transformOrigin: 'top' },
      );
    }, timelineRef);
    return () => ctx.revert();
  }, []);

  return (
    <InteriorShell
      slug="tower"
      backdrop={<TowerBackdrop />}
      ctaNote="Two people, in Kerala, who answer their own phone. Tell us what you need and we will tell you honestly whether we are the right studio for it."
    >
      <InteriorIntro
        color="#00c8ff"
        title="We build the thing your business is judged by."
        malayalam="ട്വിൻവേവ്സ് ഡിജിറ്റൽ — ദൈവത്തിന്റെ സ്വന്തം നാട്ടിൽ നിന്ന്"
        body="TwinWaves Digital is a two-person studio in Kerala. We take on a small number of projects at a time and build each one properly — the booking engine, the dashboard, the integrations, the part that keeps working after launch. Everything you walked past outside is work we have shipped or can ship."
      />

      <section className="mb-14 grid gap-5 sm:grid-cols-2">
        {FOUNDERS.map((founder, index) => (
          <FounderCard key={founder.name} founder={founder} index={index} />
        ))}
      </section>

      {/* The neon timeline etched into the glass. */}
      <section className="mb-14">
        <p data-reveal className="display mb-6 text-[10px] uppercase tracking-[0.28em] text-white/40">
          How we got here
        </p>
        <ol ref={timelineRef} className="relative ml-3 space-y-8 border-l border-transparent pl-8">
          <span
            data-timeline-spine
            className="absolute left-0 top-1 h-full w-px"
            style={{
              background: 'linear-gradient(to bottom, #00c8ff, #00ffcc, transparent)',
              boxShadow: '0 0 12px rgba(0,200,255,0.6)',
            }}
          />
          {TIMELINE.map((entry) => (
            <li key={entry.year} data-reveal className="relative">
              <span
                className="absolute -left-[38px] top-1.5 h-2.5 w-2.5 rounded-full"
                style={{ background: '#00c8ff', boxShadow: '0 0 14px #00c8ff' }}
              />
              <p className="display text-[11px] font-bold uppercase tracking-[0.22em] text-[#00c8ff]">
                {entry.year}
              </p>
              <p className="display mt-1 text-lg font-semibold text-white sm:text-xl">
                {entry.title}
              </p>
              <p className="mt-1.5 max-w-2xl text-[14px] leading-relaxed text-white/50">
                {entry.body}
              </p>
            </li>
          ))}
        </ol>
      </section>

      <ContactForm />

      <section data-reveal className="mt-10 grid gap-3 sm:grid-cols-3">
        {[
          { label: 'WhatsApp', value: WHATSAPP_NUMBER, href: whatsappLink('Hi TwinWaves Digital!') },
          { label: 'Email', value: BUSINESS_EMAIL, href: `mailto:${BUSINESS_EMAIL}` },
          { label: 'Based in', value: 'Kerala, India', href: null },
        ].map((entry) => (
          <div key={entry.label} className="glass-soft rounded-xl p-4">
            <p className="display text-[10px] uppercase tracking-[0.2em] text-white/35">
              {entry.label}
            </p>
            {entry.href ? (
              <a
                href={entry.href}
                target="_blank"
                rel="noreferrer noopener"
                className="mt-1 block truncate text-[15px] text-white transition hover:text-[#00c8ff]"
              >
                {entry.value}
              </a>
            ) : (
              <p className="mt-1 text-[15px] text-white">{entry.value}</p>
            )}
          </div>
        ))}
      </section>
    </InteriorShell>
  );
}

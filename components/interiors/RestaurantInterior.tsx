'use client';

/**
 * RestaurantInterior.jsx — the floating restaurant.
 *
 * Rich wood, banana leaf on the table surfaces, and a menu board made of neon
 * tubes. The portfolio is presented as the menu: each "dish" is a feature, with
 * a price that is the actual cost of building it. The joke only works if the
 * numbers are real, so they are.
 */

import { BUILDINGS_BY_SLUG, formatPrice } from '@/lib/worldConfig';
import { InteriorIntro, InteriorShell, StatRow } from './InteriorShell';

const building = BUILDINGS_BY_SLUG.restaurant;

const MENU: { course: string; items: { name: string; malayalam: string; note: string; price: string }[] }[] = [
  {
    course: 'Mains',
    items: [
      {
        name: 'Online Ordering',
        malayalam: 'ഓൺലൈൻ ഓർഡർ',
        note: 'Live menu availability, delivery radius checks, UPI at checkout. Every order lands in your kitchen without an aggregator taking a third of it.',
        price: 'Included',
      },
      {
        name: 'Table Reservation System',
        malayalam: 'ടേബിൾ ബുക്കിംഗ്',
        note: 'Floor-plan aware bookings, turn-time estimates, and an automated waitlist that texts guests when their table is ready.',
        price: 'Included',
      },
    ],
  },
  {
    course: 'Sides',
    items: [
      {
        name: 'QR Code Menu',
        malayalam: 'ക്യുആർ മെനു',
        note: 'One code per table. Edit a price at 11am and it is live before lunch service. Dish photography lifts average order value on day one.',
        price: 'Included',
      },
      {
        name: 'Delivery Partnership Widget',
        malayalam: 'ഡെലിവറി',
        note: 'Keeps Swiggy and Zomato listings in sync with the house menu so prices and availability never contradict each other.',
        price: 'Included',
      },
    ],
  },
  {
    course: 'The whole table',
    items: [
      {
        name: 'Complete restaurant platform',
        malayalam: 'സമ്പൂർണ്ണ പാക്കേജ്',
        note: 'Everything above, your photography, your domain, your analytics — built, launched and handed over with training for your staff.',
        price: `from ${formatPrice(building.price ?? 45000)}`,
      },
    ],
  },
];

function RestaurantBackdrop() {
  return (
    <div className="absolute inset-0">
      <div
        className="absolute inset-0"
        style={{
          background: 'linear-gradient(180deg, #1d1207 0%, #140c05 45%, #080502 100%)',
        }}
      />

      {/* Banana leaf texture across the lower half. */}
      <div
        className="absolute inset-x-0 bottom-0 h-1/2 opacity-[0.16]"
        style={{
          backgroundImage:
            'repeating-linear-gradient(96deg, rgba(80,160,70,0.9) 0 2px, transparent 2px 22px), linear-gradient(180deg, rgba(60,130,55,0.7), rgba(20,50,20,0.2))',
        }}
      />

      {/* Warm porthole light. */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(38% 34% at 14% 26%, rgba(255,153,0,0.22), transparent 70%), radial-gradient(34% 30% at 86% 36%, rgba(255,120,0,0.16), transparent 70%)',
        }}
      />

      {/* Neon tube frame around the menu board. */}
      <div
        className="absolute inset-x-[8%] top-[10%] h-[58%] rounded-2xl border-2 opacity-30"
        style={{ borderColor: '#ff9900', boxShadow: '0 0 60px rgba(255,153,0,0.35), inset 0 0 60px rgba(255,153,0,0.12)' }}
      />

      {/* Steam drifting up. */}
      {[20, 48, 76].map((x, i) => (
        <div
          key={x}
          className="animate-float absolute bottom-[26%] w-24 rounded-full opacity-20 blur-2xl"
          style={{
            left: `${x}%`,
            height: '120px',
            background: 'linear-gradient(to top, rgba(255,220,180,0.5), transparent)',
            animationDelay: `${i * 1.6}s`,
            animationDuration: '7s',
          }}
        />
      ))}
    </div>
  );
}

export default function RestaurantInterior() {
  return (
    <InteriorShell
      slug="restaurant"
      backdrop={<RestaurantBackdrop />}
      ctaNote="A full restaurant platform starts at ₹45,000 and goes live in 3–4 weeks — including your menu photography and staff training. Message us and we will send a fixed quote."
    >
      <InteriorIntro
        color={building.color}
        title="Every order that comes through an app costs you a third of it."
        malayalam="എല്ലാ രാത്രിയും എല്ലാ മേശയും നിറയട്ടെ"
        body="Aggregators are useful until they are the only way anyone finds you. We build the direct channel: your own ordering, your own reservations, your own customer list — running alongside the apps, not instead of them, and keeping the margin on every order that comes straight to you."
      />

      <StatRow
        color={building.color}
        stats={[
          { value: '30%', label: 'aggregator commission you avoid' },
          { value: '3–4 wk', label: 'to launch' },
          { value: '1 QR', label: 'per table, menu edits go live instantly' },
          { value: '₹0', label: 'per direct order, forever' },
        ]}
      />

      {/* The menu board. */}
      <section
        data-reveal
        className="glass overflow-hidden rounded-2xl"
        style={{ borderColor: '#ff990044', boxShadow: '0 0 70px rgba(255,153,0,0.12)' }}
      >
        <div className="border-b border-white/10 px-6 py-6 text-center sm:px-10">
          <p className="neon-text text-3xl text-[#ff9900] sm:text-5xl">KERALAM</p>
          <p className="display mt-2 text-[10px] uppercase tracking-[0.34em] text-white/35">
            What we serve · എന്താണ് ഞങ്ങൾ നൽകുന്നത്
          </p>
        </div>

        <div className="divide-y divide-white/[0.07]">
          {MENU.map((course) => (
            <div key={course.course} className="px-6 py-6 sm:px-10">
              <p className="display mb-4 text-[10px] uppercase tracking-[0.3em] text-[#ff9900]/80">
                {course.course}
              </p>
              <ul className="space-y-5">
                {course.items.map((item) => (
                  <li key={item.name} data-reveal>
                    <div className="flex items-baseline gap-3">
                      <span className="display text-lg font-semibold text-white sm:text-xl">
                        {item.name}
                      </span>
                      {/* Dotted leader, the way a real menu sets a price. */}
                      <span className="mx-1 flex-1 border-b border-dotted border-white/20" />
                      <span
                        className="display shrink-0 text-sm font-semibold"
                        style={{ color: '#ff9900' }}
                      >
                        {item.price}
                      </span>
                    </div>
                    <p className="malayalam mt-0.5 text-[13px] text-white/35">{item.malayalam}</p>
                    <p className="mt-1.5 max-w-2xl text-[14px] leading-relaxed text-white/55">
                      {item.note}
                    </p>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>
    </InteriorShell>
  );
}

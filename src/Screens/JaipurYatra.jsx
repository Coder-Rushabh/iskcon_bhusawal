import React, { useState } from "react";
import { usePageMeta } from "../hooks/usePageMeta";
import { YATRA_ID, formatDate, formatINR } from "../data/jaipurYatra";
import { API_URL, useYatraSession } from "../lib/yatraApi";
import { Btn, C, Ornament, SectionTitle, useYatraConfig } from "../components/yatra/ui";
import AuthForm from "../components/yatra/AuthForm";
import BookingPanel from "../components/yatra/BookingPanel";
import logo from "../assets/iskcon.png";
import paymentQr from "../assets/iskcon-payment-qr.jpeg";

// Optional: drop the poster image at public/jaipur-yatra-poster.jpg and it shows in the hero.
const POSTER_URL = "/jaipur-yatra-poster.jpg";

const FEATURES = [
  ["🚌", "Comfortable travel"],
  ["🗓️", "Well-planned itinerary"],
  ["📿", "Darshan, katha & kirtan"],
  ["🍛", "Delicious prasadam"],
];

function List({ items, icon, iconClass }) {
  return (
    <ul className="space-y-2.5">
      {items.map((t, i) => (
        <li key={i} className="flex gap-3 text-stone-700">
          <span className={`mt-0.5 shrink-0 ${iconClass}`} aria-hidden="true">
            {icon}
          </span>
          <span>{t}</span>
        </li>
      ))}
    </ul>
  );
}

function JaipurYatra() {
  const [{ config: y }] = useYatraConfig(YATRA_ID);
  const session = useYatraSession();
  const [posterOk, setPosterOk] = useState(true);
  const heroAlign = posterOk ? "lg:justify-start" : "";

  usePageMeta({
    title: `${y.title} ${formatDate(y.startDate, { year: "numeric" })} — Chittorgarh, Nathdwara, Jaipur, Karauli`,
    description: `${y.title} by ISKCON Bhusawal, ${formatDate(y.startDate)} – ${formatDate(y.endDate, {
      day: "numeric",
      month: "short",
      year: "numeric",
    })}. Darshan of Shrinathji, Govind Dev Ji, Madan Mohan Ji and more. ${formatINR(y.priceAdult)} per person. Register online.`,
  });

  const dateRange = `${formatDate(y.startDate, { day: "numeric", month: "short" })} – ${formatDate(y.endDate, {
    day: "numeric",
    month: "short",
    year: "numeric",
  })}`;
  const waLink = `https://wa.me/91${y.contactPhone}?text=${encodeURIComponent(`Hare Krishna! I would like to know more about the ${y.title}.`)}`;

  return (
    <div className="min-h-screen" style={{ background: C.cream, color: C.ink }}>
      {/* ── Hero ── */}
      <section
        className="relative overflow-hidden px-4 pt-12 pb-16 text-white"
        style={{ background: `radial-gradient(ellipse at 70% 20%, #A3342A 0%, ${C.maroon} 45%, ${C.maroonDark} 100%)` }}
      >
        <div
          className="absolute inset-0 opacity-[0.07] pointer-events-none"
          style={{
            backgroundImage:
              "repeating-linear-gradient(45deg, #F1DFA8 0 1px, transparent 1px 22px), repeating-linear-gradient(-45deg, #F1DFA8 0 1px, transparent 1px 22px)",
          }}
          aria-hidden="true"
        />
        <div className={`relative mx-auto grid gap-10 items-center ${posterOk ? "max-w-6xl lg:grid-cols-[1.2fr_1fr]" : "max-w-3xl"}`}>
          <div className={`text-center ${posterOk ? "lg:text-left" : ""}`}>
            <div className={`flex items-center justify-center ${heroAlign} gap-3`}>
              <img src={logo} alt="" className="h-10 w-auto bg-white/90 rounded-full p-1" />
              <p className="text-xs sm:text-sm font-semibold tracking-[0.3em] uppercase text-[#F1DFA8]">
                ISKCON Bhusawal presents
              </p>
            </div>
            <h1 className="font-serif text-6xl sm:text-7xl lg:text-8xl mt-5 leading-none">
              Jaipur <span className="italic text-[#F1DFA8]">Yatra</span>
            </h1>
            <div
              className="inline-block mt-7 rounded-xl border-2 px-6 py-3 shadow-lg"
              style={{ background: C.green, borderColor: C.gold }}
            >
              <p className="font-serif text-2xl sm:text-3xl font-semibold">{dateRange}</p>
              <p className="text-[#F1DFA8] font-serif italic">{y.tagline}</p>
            </div>
            <p className={`mt-6 text-lg text-white/85 max-w-xl mx-auto ${posterOk ? "lg:mx-0" : ""}`}>
              {y.destinations.map((d) => d.name).join(" · ")}
            </p>

            <div className={`mt-8 flex flex-wrap justify-center ${heroAlign} gap-4`}>
              <div className="rounded-xl border border-[#C9A24B] bg-black/20 px-5 py-3 text-center">
                <p className="font-serif text-3xl font-bold">{formatINR(y.priceAdult)}</p>
                <p className="text-xs uppercase tracking-widest text-[#F1DFA8]">Per person</p>
              </div>
              <div className="rounded-xl border border-[#C9A24B] bg-black/20 px-5 py-3 text-center">
                <p className="font-serif text-3xl font-bold">{formatINR(y.priceChild)}</p>
                <p className="text-xs uppercase tracking-widest text-[#F1DFA8]">
                  Per child ({y.freeMaxAge + 1}–{y.childMaxAge} yrs)
                </p>
              </div>
              <div className="rounded-xl border border-[#C9A24B]/60 px-5 py-3 text-center self-stretch flex flex-col justify-center">
                <p className="font-serif text-xl font-bold">Free</p>
                <p className="text-xs uppercase tracking-widest text-[#F1DFA8]">0–{y.freeMaxAge} yrs</p>
              </div>
            </div>

            <div className={`mt-8 flex flex-wrap justify-center ${heroAlign} gap-3`}>
              <Btn as="a" href="#register" variant="gold" className="px-8 py-3.5 text-lg">
                {y.registrationOpen ? "Register now" : "My booking"}
              </Btn>
              <Btn as="a" href="#itinerary" className="px-8 py-3.5 text-lg border border-white/40 bg-transparent hover:bg-white/10">
                See itinerary
              </Btn>
            </div>
            {!y.registrationOpen && <p className="mt-4 text-[#F1DFA8]">Registrations are now closed.</p>}
            {y.registrationOpen && y.lastDate && (
              <p className="mt-4 text-[#F1DFA8]">Last date to register: {formatDate(y.lastDate, { day: "numeric", month: "long" })}</p>
            )}
          </div>

          {posterOk && (
            <img
              src={POSTER_URL}
              alt={`${y.title} poster`}
              onError={() => setPosterOk(false)}
              className="w-full max-w-md mx-auto rounded-2xl shadow-2xl ring-4 ring-[#C9A24B]/60"
            />
          )}
        </div>
      </section>

      {/* ── Features strip ── */}
      <section className="px-4 -mt-7 relative">
        <div className="max-w-4xl mx-auto grid grid-cols-2 md:grid-cols-4 bg-white rounded-2xl shadow-md border border-[#E9D9B6] divide-x divide-y md:divide-y-0 divide-[#F0E4C8]">
          {FEATURES.map(([icon, label]) => (
            <div key={label} className="flex items-center gap-3 px-4 py-4">
              <span className="text-2xl" aria-hidden="true">
                {icon}
              </span>
              <span className="text-sm font-medium text-stone-700">{label}</span>
            </div>
          ))}
        </div>
      </section>

      {/* ── Destinations ── */}
      <section className="px-4 py-16">
        <div className="max-w-6xl mx-auto">
          <SectionTitle kicker="The holy places" title="Where the yatra takes you" />
          <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-5">
            {y.destinations.map((d, i) => (
              <article key={d.name} className="rounded-2xl bg-white border border-[#E9D9B6] overflow-hidden flex flex-col">
                <div className="px-5 py-4 text-white" style={{ background: i % 2 ? C.maroon : C.green }}>
                  <p className="text-xs tracking-widest uppercase text-[#F1DFA8]">Stop {i + 1}</p>
                  <h3 className="font-serif text-xl">{d.name}</h3>
                </div>
                <p className="px-5 py-4 text-sm text-stone-700 leading-relaxed">{d.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ── Itinerary ── */}
      <section id="itinerary" className="px-4 py-16 scroll-mt-20" style={{ background: C.green }}>
        <div className="max-w-3xl mx-auto">
          <SectionTitle kicker={`From ${y.departurePoint}`} title="Day-by-day itinerary" light />
          <ol className="relative border-l-2 border-[#C9A24B]/50 ml-3 space-y-6">
            {y.itinerary.map((d, i) => (
              <li key={i} className="pl-8 relative">
                <span
                  className="absolute -left-[17px] top-1 h-8 w-8 rounded-full border-2 border-[#C9A24B] flex items-center justify-center text-sm font-bold"
                  style={{ background: C.maroon, color: "#fff" }}
                >
                  {i + 1}
                </span>
                <div className="bg-white rounded-xl p-5 shadow-sm">
                  <p className="text-xs font-semibold tracking-widest uppercase text-[#7A1E1E]">
                    Day {i + 1}
                    {d.date && ` · ${formatDate(d.date, { weekday: "short", day: "numeric", month: "short" })}`}
                    {d.route && <span className="text-stone-500 normal-case tracking-normal font-normal"> · {d.route}</span>}
                  </p>
                  <h3 className="font-serif text-xl text-[#4E1010] mt-1">{d.title}</h3>
                  {d.highlights?.length > 0 && (
                    <ul className="mt-3 grid sm:grid-cols-2 gap-x-4 gap-y-1.5 text-sm text-stone-700">
                      {d.highlights.map((h, j) => (
                        <li key={j} className="flex gap-2">
                          <span className="text-[#C9A24B]" aria-hidden="true">
                            ✦
                          </span>
                          {h}
                        </li>
                      ))}
                    </ul>
                  )}
                  {(d.stay || d.meals) && (
                    <p className="mt-3 pt-3 border-t border-[#F0E4C8] text-xs text-stone-500 flex flex-wrap gap-x-5 gap-y-1">
                      {d.stay && <span>🛏️ Stay: {d.stay}</span>}
                      {d.meals && <span>🍛 {d.meals}</span>}
                    </p>
                  )}
                </div>
              </li>
            ))}
          </ol>
          <p className="text-center text-sm text-white/70 mt-8">
            Timings and order may change with darshan schedules and road conditions.
          </p>
        </div>
      </section>

      {/* ── Inclusions, packing, guidelines ── */}
      <section className="px-4 py-16">
        <div className="max-w-6xl mx-auto">
          <SectionTitle kicker="Good to know" title="Before you set out" />
          <div className="grid md:grid-cols-2 gap-6">
            <div className="rounded-2xl bg-white border border-[#E9D9B6] p-6">
              <h3 className="font-serif text-xl text-[#4E1010] mb-4">Included in the yatra</h3>
              <List items={y.inclusions} icon="✓" iconClass="text-emerald-700 font-bold" />
              {y.exclusions?.length > 0 && (
                <>
                  <h3 className="font-serif text-xl text-[#4E1010] mt-6 mb-4">Not included</h3>
                  <List items={y.exclusions} icon="—" iconClass="text-stone-400" />
                </>
              )}
            </div>
            <div className="rounded-2xl bg-white border border-[#E9D9B6] p-6">
              <h3 className="font-serif text-xl text-[#4E1010] mb-4">What to carry</h3>
              <List items={y.carry} icon="🎒" />
            </div>
            <div className="md:col-span-2 rounded-2xl border-2 border-[#C9A24B] p-6" style={{ background: "#FFF9EC" }}>
              <h3 className="font-serif text-xl text-[#4E1010] mb-4">Yatra guidelines</h3>
              <div className="grid md:grid-cols-2 gap-x-8">
                <List items={y.guidelines} icon="❖" iconClass="text-[#C9A24B]" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Payment + Register ── */}
      <section id="register" className="px-4 py-16 scroll-mt-20" style={{ background: "#F4E7CB" }}>
        <div className="max-w-6xl mx-auto">
          <SectionTitle kicker="Registration & payment" title="Reserve your seat" />

          <ol className="grid sm:grid-cols-3 gap-4 mb-10 max-w-4xl mx-auto text-sm">
            {[
              ["Create an account", "Sign up with your mobile number and a password."],
              ["Book & pay", "Add everyone travelling, then pay by UPI QR or in cash to your counsellor."],
              ["Get confirmed", "Your counsellor verifies the payment and you receive a confirmation message."],
            ].map(([t, d], i) => (
              <li key={t} className="rounded-xl bg-white/70 p-4 flex gap-3">
                <span className="h-7 w-7 shrink-0 rounded-full flex items-center justify-center font-bold text-white" style={{ background: C.maroon }}>
                  {i + 1}
                </span>
                <span>
                  <strong className="block text-[#4E1010]">{t}</strong>
                  <span className="text-stone-600">{d}</span>
                </span>
              </li>
            ))}
          </ol>

          <div className="grid lg:grid-cols-[1.6fr_1fr] gap-8 items-start">
            <div>
              {!API_URL ? (
                <div className="rounded-2xl bg-white border border-[#E9D9B6] p-8 text-center">
                  <h3 className="font-serif text-2xl text-[#4E1010]">Register on WhatsApp</h3>
                  <p className="text-stone-600 mt-2">Online registration opens soon. Until then, message us to book your seats.</p>
                  <Btn as="a" href={waLink} target="_blank" rel="noreferrer" variant="green" className="mt-5">
                    Message on WhatsApp
                  </Btn>
                </div>
              ) : session.user ? (
                <BookingPanel config={y} session={session} />
              ) : (
                <AuthForm
                  session={session}
                  title="Create your account"
                  subtitle="One account per family is enough — you can add everyone travelling in your booking."
                />
              )}
            </div>

            <aside className="rounded-2xl bg-white border border-[#E9D9B6] p-6 text-center lg:sticky lg:top-24">
              <h3 className="font-serif text-xl text-[#4E1010]">Pay by UPI</h3>
              <p className="text-xs text-stone-500 mt-1">{y.payeeName}</p>
              <img src={paymentQr} alt={`UPI QR code for ${y.payeeName}`} className="w-56 mx-auto mt-4 rounded-lg border border-[#E9D9B6]" />
              {y.upiId && <p className="mt-3 font-mono text-sm break-all">{y.upiId}</p>}
              <Ornament className="my-5" />
              <p className="text-sm text-stone-600">
                Prefer cash? Choose <strong>“Cash to counsellor”</strong> in your booking and hand it to your counsellor.
              </p>
            </aside>
          </div>
        </div>
      </section>

      {/* ── Contact ── */}
      <section className="px-4 py-14 text-white text-center" style={{ background: C.maroonDark }}>
        <p className="text-xs tracking-[0.3em] uppercase text-[#F1DFA8]">For inquiry, contact</p>
        <p className="font-serif text-2xl sm:text-3xl mt-3">{y.contactName}</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Btn as="a" href={`tel:+91${y.contactPhone}`} variant="gold">
            📞 Call {y.contactPhone}
          </Btn>
          <Btn as="a" href={waLink} target="_blank" rel="noreferrer" variant="green">
            WhatsApp
          </Btn>
        </div>
      </section>
    </div>
  );
}

export default JaipurYatra;

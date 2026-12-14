import React, { useEffect } from "react";
import { usePageMeta } from "../hooks/usePageMeta";
import { YATRA_ID, YATRA_PAYEE, formatDate, formatINR } from "../data/jaipurYatra";
import { GALLERY, PHOTOS, photoFor, posterJpg, posterWebp } from "../data/jaipurYatraImages";
import { API_URL, useYatraSession } from "../lib/yatraApi";
import { Btn, C, useYatraConfig } from "../components/yatra/ui";
import AuthForm from "../components/yatra/AuthForm";
import BookingPanel from "../components/yatra/BookingPanel";
import logo from "../assets/iskcon.png";
import paymentQr from "../assets/jaipur-yatra/jy-payment-qr.jpg";

// Promo video on the temple's YouTube channel: https://youtu.be/lYYjV15CVpM
const YATRA_VIDEO_ID = "lYYjV15CVpM";

// One train leg of the itinerary, drawn like a ticket stub.
function TrainTicket({ train: t }) {
  const nextDay = t.arriveDate && formatDate(t.arriveDate, { weekday: "short", day: "numeric", month: "short" });
  return (
    <div className="mt-4 rounded-xl border border-dashed border-[#C9A24B] bg-[#FBF4E6] px-4 py-3 text-sm">
      <p className="font-semibold text-[#14463F]">
        <span aria-hidden="true">🚆 </span>
        {[t.name, t.number && `(${t.number})`].filter(Boolean).join(" ")}
      </p>
      <div className="mt-2 grid grid-cols-[1fr_auto_1fr] items-center gap-3">
        <div>
          <p className="font-serif text-xl text-[#4E1010] leading-none">{t.depart}</p>
          <p className="text-stone-600 mt-1">{t.from}</p>
        </div>
        <span className="text-[#C9A24B]" aria-label="to">
          ⟶
        </span>
        <div className="text-right">
          <p className="font-serif text-xl text-[#4E1010] leading-none">{t.arrive}</p>
          <p className="text-stone-600 mt-1">
            {t.to}
            {nextDay && <span className="block text-xs text-stone-500">{nextDay}</span>}
          </p>
        </div>
      </div>
    </div>
  );
}

// ── Rajasthani decoration, drawn as small inline SVGs ──
const svg = (body, w, h) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}'>${body}</svg>`)}")`;
const PINK = "#D9826F"; // the Pink City
const MARIGOLD = "#E9A23B";
// festive toran / bunting of little flags
const TORAN = svg(
  `<path d='M0 2H72' stroke='#C9A24B' stroke-width='2'/>
   <path d='M2 3h20L12 22Z' fill='${MARIGOLD}'/><circle cx='12' cy='9' r='2' fill='#fff'/>
   <path d='M26 3h20L36 22Z' fill='${PINK}'/><circle cx='36' cy='9' r='2' fill='#fff'/>
   <path d='M50 3h20L60 22Z' fill='#1F6B5C'/><circle cx='60' cy='9' r='2' fill='#F1DFA8'/>`,
  72,
  24
);
// stone-lattice (jaali) pattern
const JAALI = (color, opacity) =>
  svg(
    `<g fill='none' stroke='${color}' stroke-opacity='${opacity}' stroke-width='1.2'><circle cx='24' cy='24' r='14'/><circle cx='0' cy='0' r='10'/><circle cx='48' cy='0' r='10'/><circle cx='0' cy='48' r='10'/><circle cx='48' cy='48' r='10'/><path d='M24 4l4 6-4 6-4-6zM24 32l4 6-4 6-4-6z'/></g>`,
    48,
    48
  );
// row of little arches used as a section edge
const SCALLOP = (color) => svg(`<path d='M0 16C0 7 7 0 16 0s16 7 16 16Z' fill='${color}'/>`, 32, 16);

const CREAM = C.cream;
const PINK_LIGHT = "#F6E3DA";

function Scallop({ color, flip = false }) {
  return (
    <div
      aria-hidden="true"
      className="h-4 w-full"
      style={{ backgroundImage: SCALLOP(color), backgroundRepeat: "repeat-x", transform: flip ? "scaleY(-1)" : undefined }}
    />
  );
}

function Toran() {
  return <div aria-hidden="true" className="h-6 w-full" style={{ backgroundImage: TORAN, backgroundRepeat: "repeat-x" }} />;
}

/** A photo inside a Rajput onion-arch frame with a gold outline. */
function ArchPhoto({ photo, className = "", children }) {
  return (
    <div className={`relative ${className}`} style={{ clipPath: "url(#jy-arch)", background: C.gold, padding: 3 }}>
      <div className="relative h-full w-full overflow-hidden" style={{ clipPath: "url(#jy-arch)" }}>
        <img src={photo.src} alt={photo.alt} loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
        {children}
      </div>
    </div>
  );
}

function Heading({ kicker, title, hindi, light = false }) {
  return (
    <div className="text-center mb-12">
      {hindi && (
        <p className="text-lg" style={{ fontFamily: "'Yatra One', serif", color: light ? "#F1DFA8" : PINK }}>
          {hindi}
        </p>
      )}
      {kicker && (
        <p className={`text-xs font-semibold tracking-[0.3em] uppercase mt-1 ${light ? "text-[#F1DFA8]" : "text-[#14463F]"}`}>{kicker}</p>
      )}
      <h2 className={`text-4xl sm:text-5xl mt-2 ${light ? "text-white" : "text-[#4E1010]"}`} style={{ fontFamily: "'Yatra One', serif" }}>
        {title}
      </h2>
      <div className="mt-4 flex items-center justify-center gap-2" aria-hidden="true">
        <span className="h-px w-16 bg-gradient-to-r from-transparent to-[#C9A24B]" />
        <span className="text-[#C9A24B]">✦</span>
        <span className="text-[#C9A24B] text-xl">❁</span>
        <span className="text-[#C9A24B]">✦</span>
        <span className="h-px w-16 bg-gradient-to-l from-transparent to-[#C9A24B]" />
      </div>
    </div>
  );
}

function List({ items, icon, iconClass = "" }) {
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

const FEATURES = [
  ["🚌", "Comfortable travel"],
  ["🗓️", "Well-planned itinerary"],
  ["📿", "Darshan, katha & kirtan"],
  ["🍛", "Delicious prasadam"],
];

function useYatraFont() {
  useEffect(() => {
    if (document.getElementById("yatra-one-font")) return;
    const link = document.createElement("link");
    link.id = "yatra-one-font";
    link.rel = "stylesheet";
    link.href = "https://fonts.googleapis.com/css2?family=Yatra+One&display=swap";
    document.head.appendChild(link);
  }, []);
}

function JaipurYatra() {
  const [{ config: y }] = useYatraConfig(YATRA_ID);
  const session = useYatraSession();
  useYatraFont();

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
  const pageUrl = typeof window !== "undefined" ? `${window.location.origin}/jaipur-yatra` : "";
  const shareLink = `https://wa.me/?text=${encodeURIComponent(
    `🙏 Hare Krishna! Join ISKCON Bhusawal's ${y.title}, ${dateRange} — ${y.destinations.map((d) => d.name).join(", ")}. Register here: ${pageUrl}`
  )}`;
  const gallery = GALLERY.map((k) => PHOTOS[k]);

  return (
    <div className="min-h-screen overflow-x-hidden" style={{ background: CREAM, color: C.ink }}>
      {/* onion-arch shape shared by all ArchPhoto frames */}
      <svg width="0" height="0" className="absolute" aria-hidden="true">
        <defs>
          <clipPath id="jy-arch" clipPathUnits="objectBoundingBox">
            <path d="M0,1 L0,0.3 C0,0.17 0.2,0.14 0.34,0.09 C0.42,0.06 0.47,0.04 0.5,0 C0.53,0.04 0.58,0.06 0.66,0.09 C0.8,0.14 1,0.17 1,0.3 L1,1 Z" />
          </clipPath>
        </defs>
      </svg>
      <style>{`
        @keyframes jy-marquee { from { transform: translateX(0) } to { transform: translateX(-50%) } }
        .jy-marquee { animation: jy-marquee 45s linear infinite; }
        .jy-marquee:hover { animation-play-state: paused; }
        @media (prefers-reduced-motion: reduce) { .jy-marquee { animation: none; } }
      `}</style>

      {/* ── Hero: Hawa Mahal behind, poster beside ── */}
      <section className="relative text-white">
        <img src={PHOTOS.hawaMahal.src} alt="" className="absolute inset-0 h-full w-full object-cover" />
        <div
          className="absolute inset-0"
          style={{ background: `linear-gradient(100deg, ${C.maroonDark}F2 0%, ${C.maroon}E6 45%, ${C.maroon}B3 70%, #4E101080 100%)` }}
        />
        <div className="absolute inset-0 opacity-60" style={{ backgroundImage: JAALI("#F1DFA8", 0.12) }} />
        <div className="relative">
          <Toran />
          <div className="max-w-6xl mx-auto px-4 pt-10 pb-20 grid lg:grid-cols-[1.25fr_1fr] gap-12 items-center">
            <div className="text-center lg:text-left">
              <div className="flex items-center justify-center lg:justify-start gap-3">
                <img src={logo} alt="" className="h-11 w-auto bg-white/90 rounded-full p-1" />
                <p className="text-xs sm:text-sm font-semibold tracking-[0.3em] uppercase text-[#F1DFA8]">ISKCON Bhusawal presents</p>
              </div>
              <p className="mt-6 text-2xl text-[#F1DFA8]" style={{ fontFamily: "'Yatra One', serif" }}>
                जयपुर यात्रा
              </p>
              <h1 className="text-6xl sm:text-7xl lg:text-8xl leading-[0.95] drop-shadow-lg" style={{ fontFamily: "'Yatra One', serif" }}>
                Jaipur <span className="text-[#F1DFA8]">Yatra</span>
              </h1>
              <div
                className="inline-block mt-7 rounded-2xl border-2 px-7 py-3 shadow-xl"
                style={{ background: `linear-gradient(180deg, #1C5A50, ${C.green})`, borderColor: C.gold }}
              >
                <p className="font-serif text-2xl sm:text-3xl font-semibold">{dateRange}</p>
                <p className="text-[#F1DFA8] font-serif italic">{y.tagline}</p>
              </div>
              <p className="mt-6 text-lg text-white/90">
                {y.destinations.map((d, i) => (
                  <span key={d.name}>
                    {i > 0 && <span className="text-[#C9A24B] mx-2">✦</span>}
                    {d.name}
                  </span>
                ))}
              </p>

              <div className="mt-8 flex flex-wrap justify-center lg:justify-start gap-3">
                {[
                  [formatINR(y.priceAdult), "Per person"],
                  [formatINR(y.priceChild), `Per child (${y.freeMaxAge + 1}–${y.childMaxAge} yrs)`],
                  ["Free", `0–${y.freeMaxAge} yrs`],
                ].map(([v, l]) => (
                  <div key={l} className="rounded-xl border border-[#C9A24B] bg-black/25 backdrop-blur-sm px-5 py-3 text-center">
                    <p className="font-serif text-3xl font-bold">{v}</p>
                    <p className="text-[11px] uppercase tracking-widest text-[#F1DFA8]">{l}</p>
                  </div>
                ))}
              </div>

              <div className="mt-8 flex flex-wrap justify-center lg:justify-start gap-3">
                <Btn as="a" href="#register" variant="gold" className="px-8 py-3.5 text-lg shadow-lg">
                  {y.registrationOpen ? "Register now" : "My booking"}
                </Btn>
                <Btn as="a" href="#itinerary" className="px-8 py-3.5 text-lg border border-white/50 bg-white/5 hover:bg-white/15">
                  See itinerary
                </Btn>
              </div>
              {!y.registrationOpen && <p className="mt-4 text-[#F1DFA8]">Registrations are now closed.</p>}
              {y.registrationOpen && y.lastDate && (
                <p className="mt-4 text-[#F1DFA8]">Last date to register: {formatDate(y.lastDate, { day: "numeric", month: "long" })}</p>
              )}
            </div>

            <figure className="relative mx-auto w-full max-w-sm lg:max-w-md">
              <div className="absolute -inset-3 rounded-[1.6rem] border-2 border-dashed border-[#C9A24B]/60" aria-hidden="true" />
              <a href={posterJpg} target="_blank" rel="noreferrer" className="block rounded-2xl p-1.5 shadow-2xl rotate-[1.5deg] hover:rotate-0 transition-transform" style={{ background: `linear-gradient(135deg, #F1DFA8, ${C.gold}, #9C7A2E)` }}>
                <img src={posterWebp} alt={`${y.title} poster — ${dateRange}`} className="rounded-xl w-full" width="1279" height="1600" />
              </a>
            </figure>
          </div>
        </div>
        <div className="absolute bottom-0 inset-x-0">
          <Scallop color={CREAM} />
        </div>
      </section>

      {/* ── Features strip ── */}
      <section className="px-4 -mt-2 relative">
        <div className="max-w-4xl mx-auto grid grid-cols-2 md:grid-cols-4 bg-white rounded-2xl shadow-md border border-[#E9D9B6] divide-x divide-y md:divide-y-0 divide-[#F0E4C8]">
          {FEATURES.map(([icon, label]) => (
            <div key={label} className="flex items-center gap-3 px-4 py-4">
              <span className="h-10 w-10 shrink-0 rounded-full flex items-center justify-center text-xl" style={{ background: "#FBEFD5", boxShadow: `inset 0 0 0 1.5px ${C.gold}` }} aria-hidden="true">
                {icon}
              </span>
              <span className="text-sm font-medium text-stone-700">{label}</span>
            </div>
          ))}
        </div>
      </section>

      {/* ── Yatra video ── */}
      <section className="px-4 pt-16" aria-label="Yatra video">
        <div className="max-w-4xl mx-auto">
          <Heading hindi="यात्रा झलक" kicker="Watch" title="A glimpse of the yatra" />
          <div className="rounded-2xl p-1.5 shadow-xl" style={{ background: `linear-gradient(135deg, ${C.goldLight}, ${C.gold}, #9C7A2E)` }}>
            <div className="relative w-full aspect-video overflow-hidden rounded-xl bg-black">
              <iframe
                className="absolute inset-0 h-full w-full"
                src={`https://www.youtube-nocookie.com/embed/${YATRA_VIDEO_ID}?rel=0`}
                title="Jaipur Yatra 2027 – A Divine Spiritual Journey | ISKCON Bhusawal"
                loading="lazy"
                allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                referrerPolicy="strict-origin-when-cross-origin"
                allowFullScreen
              />
            </div>
          </div>
        </div>
      </section>

      {/* ── Holy places ── */}
      <section className="px-4 pt-20 pb-16" style={{ backgroundImage: JAALI(C.gold, 0.16) }}>
        <div className="max-w-6xl mx-auto">
          <Heading hindi="तीर्थ दर्शन" kicker="The holy places" title="Where the yatra takes you" />
          <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-x-5 gap-y-10">
            {y.destinations.map((d, i) => {
              const photo = photoFor(d.name, d.text);
              return (
                <article key={d.name + i} className="flex flex-col items-center text-center">
                  {photo ? (
                    <ArchPhoto photo={photo} className="w-full max-w-[260px] aspect-[3/4] drop-shadow-lg">
                      <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/75 to-transparent" />
                      <p className="absolute bottom-3 inset-x-0 text-white text-2xl" style={{ fontFamily: "'Yatra One', serif" }}>
                        {d.name}
                      </p>
                    </ArchPhoto>
                  ) : (
                    <div className="w-full max-w-[260px] aspect-[3/4] flex items-end justify-center pb-4 text-white text-2xl" style={{ clipPath: "url(#jy-arch)", background: i % 2 ? C.maroon : C.green, fontFamily: "'Yatra One', serif" }}>
                      {d.name}
                    </div>
                  )}
                  <span
                    className="-mt-5 relative z-10 h-10 w-10 rounded-full flex items-center justify-center font-bold text-white border-2 shadow"
                    style={{ background: C.maroon, borderColor: C.gold }}
                  >
                    {i + 1}
                  </span>
                  <p className="mt-3 text-sm text-stone-700 leading-relaxed max-w-[260px]">{d.text}</p>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── Verse ── */}
      <section className="relative px-4 py-14 text-center text-white" style={{ background: `linear-gradient(135deg, ${C.maroonDark}, ${C.maroon})` }}>
        <div className="absolute inset-0" style={{ backgroundImage: JAALI("#F1DFA8", 0.1) }} aria-hidden="true" />
        <blockquote className="relative max-w-3xl mx-auto">
          <p className="text-[#F1DFA8] italic font-serif text-lg">
            bhavad-vidhā bhāgavatās tīrtha-bhūtāḥ svayaṁ vibho
            <br />
            tīrthī-kurvanti tīrthāni svāntaḥ-sthena gadā-bhṛtā
          </p>
          <p className="mt-4 text-xl sm:text-2xl font-serif leading-relaxed">
            “Devotees like your good self are verily holy places personified. Because you carry the Personality of Godhead
            within your heart, you turn all places into places of pilgrimage.”
          </p>
          <footer className="mt-4 text-sm tracking-widest uppercase text-[#F1DFA8]">Śrīmad-Bhāgavatam 1.13.10</footer>
        </blockquote>
      </section>

      {/* ── Photo strip ── */}
      <section className="py-14 overflow-hidden" aria-label="Glimpses of Rajasthan">
        <Heading hindi="झलकियाँ" kicker="Glimpses" title="Forts, palaces & temples" />
        <div className="flex w-max gap-5 jy-marquee">
          {[...gallery, ...gallery].map((p, i) => (
            <figure key={i} className="w-64 sm:w-80 shrink-0" aria-hidden={i >= gallery.length}>
              <img src={p.src} alt={i < gallery.length ? p.alt : ""} loading="lazy" className="h-48 sm:h-56 w-full object-cover rounded-t-[9rem] rounded-b-xl border-4 border-white shadow-md" />
              <figcaption className="mt-2 text-center text-sm font-semibold text-[#7A1E1E]">{p.alt}</figcaption>
            </figure>
          ))}
        </div>
      </section>

      {/* ── Itinerary ── */}
      <Scallop color={C.green} />
      <section id="itinerary" className="relative px-4 py-16 scroll-mt-20" style={{ background: C.green }}>
        <div className="absolute inset-0" style={{ backgroundImage: JAALI("#F1DFA8", 0.08) }} aria-hidden="true" />
        <div className="relative max-w-4xl mx-auto">
          <Heading hindi="यात्रा क्रम" kicker={`From ${y.departurePoint}`} title="Day-by-day itinerary" light />
          <ol className="relative border-l-2 border-[#C9A24B]/50 ml-4 space-y-6">
            {y.itinerary.map((d, i) => {
              const photo = photoFor(d.title, ...(d.highlights || []));
              return (
                <li key={i} className="pl-9 relative">
                  <span
                    className="absolute -left-[19px] top-3 h-9 w-9 rounded-full border-2 border-[#C9A24B] flex items-center justify-center text-sm font-bold text-white shadow"
                    style={{ background: C.maroon }}
                  >
                    {i + 1}
                  </span>
                  <div className="bg-white rounded-2xl shadow-sm overflow-hidden sm:flex">
                    {photo && (
                      <img src={photo.src} alt={photo.alt} loading="lazy" className="h-40 w-full sm:h-auto sm:w-48 shrink-0 object-cover" />
                    )}
                    <div className="p-5 flex-1 border-t-4 sm:border-t-0 sm:border-l-4" style={{ borderColor: C.gold }}>
                      <p className="text-xs font-semibold tracking-widest uppercase text-[#7A1E1E]">
                        Day {i + 1}
                        {d.date && ` · ${formatDate(d.date, { weekday: "short", day: "numeric", month: "short" })}`}
                      </p>
                      {d.route && <p className="text-xs text-stone-500 mt-0.5">{d.route}</p>}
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
                      {d.train?.from && <TrainTicket train={d.train} />}
                      {(d.stay || d.meals) && (
                        <p className="mt-3 pt-3 border-t border-[#F0E4C8] text-xs text-stone-500 flex flex-wrap gap-x-5 gap-y-1">
                          {d.stay && <span>🛏️ Stay: {d.stay}</span>}
                          {d.meals && <span>🍛 {d.meals}</span>}
                        </p>
                      )}
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
          <p className="text-center text-sm text-white/70 mt-8">Timings and order may change with darshan schedules and road conditions.</p>
        </div>
      </section>
      <Scallop color={C.green} flip />

      {/* ── Good to know ── */}
      <section className="px-4 py-16">
        <div className="max-w-6xl mx-auto">
          <Heading hindi="ध्यान दें" kicker="Good to know" title="Before you set out" />
          <div className="grid md:grid-cols-2 gap-6">
            <div className="rounded-2xl bg-white border-t-4 shadow-sm p-6" style={{ borderColor: C.green }}>
              <h3 className="font-serif text-xl text-[#4E1010] mb-4">Included in the yatra</h3>
              <List items={y.inclusions} icon="✓" iconClass="text-emerald-700 font-bold" />
              {y.exclusions?.length > 0 && (
                <>
                  <h3 className="font-serif text-xl text-[#4E1010] mt-6 mb-4">Not included</h3>
                  <List items={y.exclusions} icon="—" iconClass="text-stone-400" />
                </>
              )}
            </div>
            <div className="rounded-2xl bg-white border-t-4 shadow-sm p-6" style={{ borderColor: MARIGOLD }}>
              <h3 className="font-serif text-xl text-[#4E1010] mb-4">What to carry</h3>
              <List items={y.carry} icon="🎒" />
            </div>
            <div className="md:col-span-2 rounded-2xl border-2 p-6" style={{ borderColor: C.gold, background: "#FFF9EC", backgroundImage: JAALI(C.gold, 0.1) }}>
              <h3 className="font-serif text-xl text-[#4E1010] mb-4">Yatra guidelines</h3>
              <div className="grid md:grid-cols-2 gap-x-8">
                <List items={y.guidelines} icon="❁" iconClass="text-[#C9A24B]" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Registration + payment ── */}
      <Scallop color={PINK_LIGHT} />
      <section id="register" className="px-4 py-16 scroll-mt-20" style={{ background: PINK_LIGHT, backgroundImage: JAALI(PINK, 0.18) }}>
        <div className="max-w-6xl mx-auto">
          <Heading hindi="पंजीकरण" kicker="Registration & payment" title="Reserve your seat" />

          <ol className="grid sm:grid-cols-3 gap-4 mb-10 max-w-4xl mx-auto text-sm">
            {[
              ["Create an account", "Sign up with your mobile number and a password."],
              ["Book & pay", "Add everyone travelling, then pay by UPI QR or in cash to your counsellor."],
              ["Get confirmed", "Your counsellor verifies the payment and you receive a confirmation message."],
            ].map(([t, d], i) => (
              <li key={t} className="rounded-xl bg-white/80 p-4 flex gap-3 shadow-sm">
                <span className="h-8 w-8 shrink-0 rounded-full flex items-center justify-center font-bold text-white border-2" style={{ background: C.maroon, borderColor: C.gold }}>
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
                <AuthForm session={session} title="Create your account" subtitle="One account per family is enough — you can add everyone travelling in your booking." />
              )}
            </div>

            <aside className="rounded-2xl bg-white border-2 p-6 text-center lg:sticky lg:top-24 shadow-sm" style={{ borderColor: C.gold }}>
              <h3 className="text-2xl text-[#4E1010]" style={{ fontFamily: "'Yatra One', serif" }}>
                Pay by UPI
              </h3>
              <img src={paymentQr} alt={`UPI QR code for ${YATRA_PAYEE.name}`} className="w-56 mx-auto mt-4 rounded-lg border border-[#E9D9B6]" />
              {y.upiId && <p className="mt-3 font-mono text-sm break-all">{y.upiId}</p>}
              <div className="mt-4 text-sm">
                <p className="text-xs uppercase tracking-wider text-stone-500">Pay to</p>
                <p className="font-semibold text-[#4E1010] mt-0.5">{YATRA_PAYEE.name}</p>
                <p className="mt-1">
                  <a href={`tel:+91${YATRA_PAYEE.mobile}`} className="text-[#14463F] hover:underline">
                    +91 {YATRA_PAYEE.mobile.slice(0, 5)} {YATRA_PAYEE.mobile.slice(5)}
                  </a>
                </p>
                <p>
                  <a href={`mailto:${YATRA_PAYEE.email}`} className="text-[#14463F] hover:underline break-all">
                    {YATRA_PAYEE.email}
                  </a>
                </p>
              </div>
              <p className="mt-5 pt-5 border-t border-dashed border-[#E9D9B6] text-sm text-stone-600">
                Prefer cash? Choose <strong>“Cash to counsellor”</strong> in your booking and hand it to your counsellor.
              </p>
            </aside>
          </div>
        </div>
      </section>

      {/* ── Contact & share ── */}
      <section className="relative text-white text-center overflow-hidden" style={{ background: C.maroonDark }}>
        <Scallop color={PINK_LIGHT} flip />
        <div className="absolute inset-0 top-4" style={{ backgroundImage: JAALI("#F1DFA8", 0.08) }} aria-hidden="true" />
        <div className="relative px-4 py-14">
          <p className="text-xs tracking-[0.3em] uppercase text-[#F1DFA8]">For inquiry, contact</p>
          <p className="text-3xl sm:text-4xl mt-3" style={{ fontFamily: "'Yatra One', serif" }}>
            {y.contactName}
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Btn as="a" href={`tel:+91${y.contactPhone}`} variant="gold">
              📞 Call {y.contactPhone}
            </Btn>
            <Btn as="a" href={waLink} target="_blank" rel="noreferrer" variant="green">
              WhatsApp
            </Btn>
            <Btn as="a" href={shareLink} target="_blank" rel="noreferrer" className="border border-white/40 bg-transparent hover:bg-white/10">
              Share the yatra
            </Btn>
          </div>
          <p className="mt-8 text-[#F1DFA8]" style={{ fontFamily: "'Yatra One', serif" }}>
            हरे कृष्ण हरे कृष्ण कृष्ण कृष्ण हरे हरे · हरे राम हरे राम राम राम हरे हरे
          </p>
        </div>
        <Toran />
      </section>

      <details className="px-4 py-4 text-xs text-stone-500 max-w-6xl mx-auto">
        <summary className="cursor-pointer">Photo credits</summary>
        <ul className="mt-2 grid sm:grid-cols-2 gap-1">
          {Object.values(PHOTOS).map((p) => (
            <li key={p.alt}>
              <a href={p.credit.page} target="_blank" rel="noreferrer" className="underline">
                {p.alt}
              </a>{" "}
              — {p.credit.artist}, {p.credit.license}, via Wikimedia Commons
            </li>
          ))}
        </ul>
      </details>
    </div>
  );
}

export default JaipurYatra;

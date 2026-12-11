import { Link } from "react-router-dom";
import { DEFAULT_YATRA as Y } from "../data/jaipurYatra";
import { posterJpg, posterWebp } from "../data/jaipurYatraImages";

const fmt = (iso, opts) => new Date(`${iso}T00:00:00+05:30`).toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata", ...opts });
const rupees = (n) => `₹${n.toLocaleString("en-IN")}`;

// Home-page poster for the Jaipur Yatra. Hides itself once the yatra has ended.
export default function JaipurYatraPromo() {
  const ended = Date.now() > new Date(`${Y.endDate}T23:59:59+05:30`).getTime();
  if (ended) return null;

  const dates = `${fmt(Y.startDate, { day: "numeric", month: "short" })} – ${fmt(Y.endDate, {
    day: "numeric",
    month: "short",
    year: "numeric",
  })}`;

  return (
    <section aria-labelledby="jaipur-promo-title" className="bg-gradient-to-br from-[#4E1010] via-[#5E1616] to-[#3A0B0B] py-16 text-white">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 grid md:grid-cols-2 gap-10 lg:gap-16 items-center">
        <Link
          to="/jaipur-yatra"
          className="block mx-auto w-full max-w-sm rounded-2xl p-1.5 shadow-2xl bg-gradient-to-br from-[#F1DFA8] via-[#C9A24B] to-[#9C7A2E] hover:scale-[1.02] transition-transform focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-[#F1DFA8]"
        >
          <img
            src={posterWebp}
            alt={`${Y.title} poster: ${dates}, ${Y.tagline}. Chittorgarh, Sanwariya Seth, Nathdwara, Jaipur and Karauli.`}
            className="rounded-xl w-full h-auto"
            width="1279"
            height="1600"
            loading="lazy"
            decoding="async"
          />
        </Link>

        <div className="text-center md:text-left">
          <p className="text-xs font-semibold tracking-[0.3em] uppercase text-[#F1DFA8]">Upcoming yatra</p>
          <h2 id="jaipur-promo-title" className="font-serif text-4xl lg:text-5xl mt-3">
            {Y.title}
          </h2>
          <p className="mt-3 text-lg text-[#F1DFA8] font-semibold">{dates}</p>
          <p className="mt-1 text-white/90">{Y.tagline} from Bhusawal</p>

          <p className="mt-6 text-white/90 leading-relaxed max-w-md mx-auto md:mx-0">
            Chittorgarh, Sanwariya Seth, Nathdwara, Jaipur and Karauli, with travel, stay and prasadam arranged by
            ISKCON Bhusawal.
          </p>

          <dl className="mt-6 flex flex-wrap justify-center md:justify-start gap-3 text-sm">
            {[
              [rupees(Y.priceAdult), "per person"],
              [rupees(Y.priceChild), `per child (up to ${Y.childMaxAge})`],
              ["Free", `0 to ${Y.freeMaxAge} years`],
            ].map(([price, who]) => (
              <div key={who} className="rounded-lg border border-[#C9A24B]/60 bg-white/5 px-4 py-2">
                <dt className="sr-only">{who}</dt>
                <dd className="font-serif text-xl font-semibold">{price}</dd>
                <dd className="text-white/80">{who}</dd>
              </div>
            ))}
          </dl>

          <div className="mt-8 flex flex-col sm:flex-row gap-3 justify-center md:justify-start">
            <Link
              to="/jaipur-yatra"
              className="bg-[#F1DFA8] hover:bg-white text-[#4E1010] font-semibold px-8 py-3.5 rounded-full text-center transition-colors"
            >
              Register now →
            </Link>
            <a
              href={posterJpg}
              download="ISKCON-Bhusawal-Jaipur-Yatra-poster.jpg"
              className="border border-white/40 hover:bg-white/10 px-8 py-3.5 rounded-full text-center transition-colors"
            >
              Download poster
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}

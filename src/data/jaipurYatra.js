// Default content for the Jaipur Yatra page. Counsellors can edit and save all of this
// from /jaipur-yatra/admin; once saved, the API copy replaces these defaults.
export const YATRA_ID = "jaipur-2027";

// Yatra payments go to this UPI QR (src/assets/jaipur-yatra/jy-payment-qr.jpg), not the temple's general one.
export const YATRA_PAYEE = {
  name: "Ashtasakhi Vrinda DD (Anjula Porika)",
  mobile: "8919636547",
  email: "anjulaporika@gmail.com",
};

export const DEFAULT_YATRA = {
  title: "Jaipur Yatra",
  tagline: "7 Days Spiritual Journey",
  startDate: "2027-01-29",
  endDate: "2027-02-06",
  departurePoint: "ISKCON Bhusawal",
  registrationOpen: true,
  lastDate: "",
  priceAdult: 8500,
  priceChild: 7500,
  freeMaxAge: 4,
  childMaxAge: 12,
  upiId: "",
  payeeName: "ISKCON Bhusawal",
  contactName: "HG Ramanand Vilas Das (Rahul Porika)",
  contactPhone: "8081973676",
  destinations: [
    {
      name: "Chittorgarh",
      text: "The great fort of Mewar and the land of Meera Bai, whose life was given to her Giridhar Gopal. Visit the Meera temple inside the fort.",
    },
    {
      name: "Sawariya Seth",
      text: "Shri Sanwaliya Seth at Mandaphiya — Krishna as the dark-complexioned protector, beloved across Rajasthan and Malwa.",
    },
    {
      name: "Nathdwara",
      text: "Shrinathji, Krishna lifting Govardhan Hill, brought from Vraja in 1672. Darshan opens in short windows through the day.",
    },
    {
      name: "Jaipur",
      text: "Sri Govind Dev Ji, first installed by Srila Rupa Goswami in Vrindavan, with Sri Radha Gopinath and Sri Radha Damodar nearby.",
    },
    {
      name: "Karauli",
      text: "Sri Madan Mohan Ji, the worshipable deity of Srila Sanatana Goswami — completing darshan of Vrindavan's three presiding deities.",
    },
  ],
  // A day's optional `train` is shown as a ticket on the itinerary: times are 24-hour, arriveDate only when it's the next day.
  itinerary: [
    {
      date: "2027-01-29",
      title: "Departure by train",
      route: "Washim → Chittaurgarh",
      highlights: ["Board the train at Washim", "Kirtan on the overnight journey to Chittorgarh"],
      train: { number: "17605", name: "KCG BGKT Express", from: "Washim", depart: "10:55", to: "Chittaurgarh", arrive: "10:40", arriveDate: "2027-01-30" },
      stay: "On the train",
      meals: "Dinner prasadam",
    },
    {
      date: "2027-01-30",
      title: "Chittorgarh — land of Meera Bai",
      route: "Chittorgarh",
      highlights: ["Chittorgarh Fort", "Meera Bai temple", "Vijay Stambh", "Evening kirtan"],
      stay: "Chittorgarh",
      meals: "Breakfast, lunch, dinner",
    },
    {
      date: "2027-01-31",
      title: "Sanwaliya Seth darshan, on to Nathdwara",
      route: "Chittorgarh → Mandaphiya → Nathdwara",
      highlights: ["Morning darshan of Shri Sanwaliya Seth", "Travel to Nathdwara", "Evening darshan of Shrinathji"],
      stay: "Nathdwara",
      meals: "Breakfast, lunch, dinner",
    },
    {
      date: "2027-02-01",
      title: "Shrinathji darshan, night train to Jaipur",
      route: "Nathdwara → Mavli Jn. → Jaipur",
      highlights: ["Mangala darshan of Shrinathji", "Sri Navneet Priya Ji darshan", "Night train from Mavli Jn. to Jaipur"],
      train: { number: "19666", name: "UDZ KURJ Express", from: "Mavli Jn.", depart: "22:32", to: "Jaipur Jn.", arrive: "05:40", arriveDate: "2027-02-02" },
      stay: "On the train",
      meals: "Breakfast, lunch, dinner",
    },
    {
      date: "2027-02-02",
      title: "Jaipur — the Goswamis' deities",
      route: "Jaipur",
      highlights: [
        "Mangala aarti of Sri Govind Dev Ji",
        "Sri Radha Gopinath Ji and Sri Radha Damodar Ji",
        "ISKCON Jaipur — Sri Sri Giridhari Dauji",
        "Evening at Hawa Mahal",
      ],
      stay: "Jaipur",
      meals: "Breakfast, lunch, dinner",
    },
    {
      date: "2027-02-03",
      title: "Kanak Vrindavan and Amer",
      route: "Jaipur",
      highlights: ["Kanak Vrindavan", "Amer Fort", "Jal Mahal (view)", "Katha and kirtan"],
      stay: "Jaipur",
      meals: "Breakfast, lunch, dinner",
    },
    {
      date: "2027-02-04",
      title: "Karauli — Sri Madan Mohan Ji",
      route: "Jaipur → Karauli → Jaipur",
      highlights: ["Darshan of Sri Madan Mohan Ji", "Return to Jaipur"],
      stay: "Jaipur",
      meals: "Breakfast, lunch, dinner",
    },
    {
      date: "2027-02-05",
      title: "Return journey",
      route: "Jaipur → Burhanpur",
      highlights: ["Board the train at Jaipur Jn.", "Kirtan and sharing realisations on the way"],
      train: { number: "12719", name: "JP HYB SF Express", from: "Jaipur Jn.", depart: "15:30", to: "Burhanpur", arrive: "12:23", arriveDate: "2027-02-06" },
      stay: "On the train",
      meals: "Breakfast, lunch, dinner",
    },
    {
      date: "2027-02-06",
      title: "Arrival at Burhanpur",
      route: "Burhanpur",
      highlights: ["Arrive back with the mercy of the Dham"],
      stay: "",
      meals: "Breakfast",
    },
  ],
  inclusions: [
    "Travel for the whole yatra",
    "Stay throughout the yatra (shared rooms)",
    "Prasadam — breakfast, lunch and dinner",
    "Darshan guidance, katha and kirtan with devotees",
  ],
  exclusions: [
    "Monument entry tickets and camera fees",
    "Personal shopping and expenses",
    "Anything not listed under inclusions",
  ],
  carry: [
    "Aadhaar card or other photo ID (needed at hotels)",
    "Warm clothes, shawl and cap — Rajasthan nights are cold in January",
    "Japa mala, bead bag and tilak",
    "Comfortable footwear that is easy to take off at temples",
    "Personal medicines and a small first-aid kit",
    "Water bottle and a small bag for darshan",
  ],
  guidelines: [
    "Be on time at every departure — the group waits for no one at darshan times",
    "Follow the four regulative principles throughout the yatra",
    "Stay with your group and keep your counsellor informed",
    "Wear modest, traditional clothes at temples",
    "Phones and cameras are not allowed inside some temples, such as Shrinathji",
    "Registration is non-transferable; speak to your counsellor about cancellations",
  ],
};

export function priceFor(age, y) {
  if (age <= y.freeMaxAge) return 0;
  if (age <= y.childMaxAge) return y.priceChild;
  return y.priceAdult;
}

export const formatINR = (n) => `₹${Number(n || 0).toLocaleString("en-IN")}`;

export function formatDate(iso, opts = { day: "numeric", month: "short" }) {
  if (!iso) return "";
  const d = new Date(`${iso}T00:00:00+05:30`);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata", ...opts });
}

// Title, description and share image for /jaipur-yatra. Used by the page itself and by vite.config.js,
// which writes them into a static jaipur-yatra.html so WhatsApp / Facebook link previews (which don't run JS) see them.
export const SITE_URL = "https://iskcon-bhusawal.vercel.app";
export function yatraMeta(y = DEFAULT_YATRA) {
  const year = formatDate(y.startDate, { year: "numeric" });
  const dates = `${formatDate(y.startDate)} – ${formatDate(y.endDate, { day: "numeric", month: "short", year: "numeric" })}`;
  return {
    // Complete title: the site name is already in it, so the usual " | ISKCON Bhusawal — …" suffix is skipped.
    title: `${y.title} ${year} by ISKCON Bhusawal — Nathdwara, Jaipur, Karauli`,
    fullTitle: true,
    description: `${y.title} by ISKCON Bhusawal, ${dates}. Darshan of Shrinathji, Govind Dev Ji, Madan Mohan Ji and more. ${formatINR(
      y.priceAdult
    )} per person. Register online.`,
    image: `${SITE_URL}/og/jaipur-yatra.jpg`,
    imageAlt: `${y.title} poster — ${dates}`,
    url: `${SITE_URL}/jaipur-yatra`,
  };
}

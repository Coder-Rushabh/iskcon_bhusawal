// ISKCON Bhusawal yatra API - one Lambda behind an HTTP API.
//
// Table layout (pk / sk):
//   USER#<mobile>  PROFILE        account: name, city, role (counselee|counsellor), password hash
//   USER#<mobile>  BOOKING#<id>   that user's booking for yatra <id>: people, amount, payment, status
//                                 (a counsellor can add one for a mobile with no PROFILE: it then carries contact: {name, city})
//   YATRA#<id>     CONFIG         yatra details + itinerary, edited by counsellors
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, GetCommand, PutCommand, UpdateCommand, ScanCommand } from "@aws-sdk/lib-dynamodb";
import { hashPassword, checkPassword, issueToken, readToken } from "./auth.mjs";
import { sendConfirmation } from "./notify.mjs";

const db = DynamoDBDocumentClient.from(new DynamoDBClient({}), {
  marshallOptions: { removeUndefinedValues: true },
});
const TABLE = process.env.TABLE_NAME;
const ADMIN_MOBILES = new Set((process.env.ADMIN_MOBILES || "").split(",").map((s) => s.trim()).filter(Boolean));

// Used for pricing until a counsellor saves the yatra's details from the admin page.
const DEFAULT_PRICING = { title: "Jaipur Yatra", priceAdult: 8500, priceChild: 7500, freeMaxAge: 4, childMaxAge: 12 };
const MAX_PEOPLE = 10;
const MAX_FAILED_LOGINS = 5;
const LOCK_MINUTES = 15;
// Bump this (and the "Last updated" date on both policy pages) whenever the Privacy Policy or Terms change.
const POLICY_VERSION = "2026-12-11";

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const json = (statusCode, body) => ({
  statusCode,
  headers: { "content-type": "application/json", "cache-control": "no-store" },
  body: JSON.stringify(body),
});

// ── validation helpers ──
const MOBILE_RE = /^[6-9]\d{9}$/;
const YATRA_ID_RE = /^[a-z0-9-]{3,40}$/;

function cleanMobile(v) {
  const m = String(v || "").replace(/\D/g, "").slice(-10);
  if (!MOBILE_RE.test(m)) throw new HttpError(400, "Please enter a valid 10-digit mobile number.");
  return m;
}
function cleanText(v, field, { min = 1, max = 80 } = {}) {
  const s = String(v ?? "").trim().replace(/\s+/g, " ");
  if (s.length < min || s.length > max) throw new HttpError(400, `Please enter a valid ${field}.`);
  return s;
}
function cleanPassword(v) {
  const p = String(v || "");
  if (p.length < 6 || p.length > 100) throw new HttpError(400, "Password must be at least 6 characters.");
  return p;
}
function yatraId(id) {
  if (!YATRA_ID_RE.test(id || "")) throw new HttpError(404, "Unknown yatra.");
  return id;
}

// ── data access ──
const getItem = async (pk, sk) => (await db.send(new GetCommand({ TableName: TABLE, Key: { pk, sk } }))).Item;
const getUser = (mobile) => getItem(`USER#${mobile}`, "PROFILE");

async function scanAll(filter) {
  const items = [];
  let ExclusiveStartKey;
  do {
    const out = await db.send(new ScanCommand({ TableName: TABLE, ExclusiveStartKey, ...filter }));
    items.push(...out.Items);
    ExclusiveStartKey = out.LastEvaluatedKey;
  } while (ExclusiveStartKey);
  return items;
}

async function getConfig(id) {
  const item = await getItem(`YATRA#${id}`, "CONFIG");
  return item?.config ?? null;
}

const publicUser = (u) => ({ name: u.name, mobile: u.mobile, city: u.city, role: u.role });

// ── pricing ──
function priceFor(age, p) {
  if (age <= p.freeMaxAge) return { type: "infant", price: 0 };
  if (age <= p.childMaxAge) return { type: "child", price: p.priceChild };
  return { type: "adult", price: p.priceAdult };
}

function cleanPeople(people, pricing) {
  if (!Array.isArray(people) || people.length === 0) throw new HttpError(400, "Add at least one person.");
  if (people.length > MAX_PEOPLE) throw new HttpError(400, `At most ${MAX_PEOPLE} people per booking.`);
  return people.map((p, i) => {
    const age = Number(p?.age);
    if (!Number.isInteger(age) || age < 0 || age > 110) throw new HttpError(400, `Please enter a valid age for person ${i + 1}.`);
    const gender = ["M", "F"].includes(p?.gender) ? p.gender : null;
    if (!gender) throw new HttpError(400, `Please select gender for person ${i + 1}.`);
    return { name: cleanText(p?.name, `name for person ${i + 1}`, { min: 2 }), age, gender, ...priceFor(age, pricing) };
  });
}

// ── auth ──
async function currentUser(event) {
  const header = event.headers?.authorization || "";
  const mobile = readToken(header.replace(/^Bearer\s+/i, ""));
  if (!mobile) throw new HttpError(401, "Please log in again.");
  const user = await getUser(mobile);
  if (!user) throw new HttpError(401, "Please log in again.");
  return user;
}
async function currentCounsellor(event) {
  const user = await currentUser(event);
  if (user.role !== "counsellor") throw new HttpError(403, "Only counsellors can do this.");
  return user;
}

async function signup(body) {
  const mobile = cleanMobile(body.mobile);
  if (body.acceptedTerms !== true) {
    throw new HttpError(400, "Please accept the Privacy Policy and Terms and Conditions to create an account.");
  }
  const now = new Date().toISOString();
  const user = {
    pk: `USER#${mobile}`,
    sk: "PROFILE",
    mobile,
    name: cleanText(body.name, "name", { min: 2 }),
    city: cleanText(body.city || "Bhusawal", "city", { max: 60 }),
    role: ADMIN_MOBILES.has(mobile) ? "counsellor" : "counselee",
    passwordHash: hashPassword(cleanPassword(body.password)),
    // Proof of consent: when the user accepted, and which version of the policies they saw.
    termsAcceptedAt: now,
    termsVersion: POLICY_VERSION,
    createdAt: now,
  };
  try {
    await db.send(new PutCommand({ TableName: TABLE, Item: user, ConditionExpression: "attribute_not_exists(pk)" }));
  } catch (err) {
    if (err.name === "ConditionalCheckFailedException") {
      throw new HttpError(409, "This mobile number is already registered. Please log in instead.");
    }
    throw err;
  }
  return { token: issueToken(mobile), user: publicUser(user) };
}

async function login(body) {
  const mobile = cleanMobile(body.mobile);
  const password = String(body.password || "");
  const user = await getUser(mobile);
  const bad = new HttpError(401, "Mobile number or password is incorrect.");
  if (!user) throw bad;
  if (user.lockUntil && user.lockUntil > Date.now()) {
    throw new HttpError(429, `Too many wrong attempts. Please try again in ${LOCK_MINUTES} minutes.`);
  }
  if (!checkPassword(password, user.passwordHash)) {
    const failed = (user.failedLogins || 0) + 1;
    await db.send(
      new UpdateCommand({
        TableName: TABLE,
        Key: { pk: user.pk, sk: "PROFILE" },
        UpdateExpression: "SET failedLogins = :f, lockUntil = :l",
        ExpressionAttributeValues: {
          ":f": failed >= MAX_FAILED_LOGINS ? 0 : failed,
          ":l": failed >= MAX_FAILED_LOGINS ? Date.now() + LOCK_MINUTES * 60000 : 0,
        },
      })
    );
    throw bad;
  }
  // A mobile added to AdminMobiles after sign-up is promoted on its next login.
  const role = ADMIN_MOBILES.has(mobile) ? "counsellor" : user.role;
  await db.send(
    new UpdateCommand({
      TableName: TABLE,
      Key: { pk: user.pk, sk: "PROFILE" },
      UpdateExpression: "SET failedLogins = :z, lockUntil = :z, #r = :r",
      ExpressionAttributeNames: { "#r": "role" },
      ExpressionAttributeValues: { ":z": 0, ":r": role },
    })
  );
  return { token: issueToken(mobile), user: publicUser({ ...user, role }) };
}

// ── bookings ──
// Builds a booking from the form fields shared by the counselee's own form and the counsellor's "Add devotee" form.
async function buildBooking({ key, mobile, id, body, pricing, existing }) {
  const people = cleanPeople(body.people, pricing);
  const paymentMode = body.paymentMode === "cash" ? "cash" : "upi";
  const utr = paymentMode === "upi" ? String(body.utr || "").replace(/[^\w-]/g, "").slice(0, 30) : "";
  let counsellor = "";
  if (body.counsellor) {
    counsellor = cleanMobile(body.counsellor);
    const c = await getUser(counsellor);
    if (c?.role !== "counsellor") throw new HttpError(400, "Please choose a counsellor from the list.");
  }
  const now = new Date().toISOString();
  return {
    ...key,
    yatraId: id,
    mobile,
    people,
    amount: people.reduce((s, p) => s + p.price, 0),
    paymentMode,
    utr,
    counsellor,
    note: String(body.note || "").trim().slice(0, 300),
    status: "pending",
    contact: existing?.contact,
    addedBy: existing?.addedBy,
    createdAt: existing?.createdAt || now,
    updatedAt: now,
  };
}

async function saveBooking(user, id, body) {
  const key = { pk: user.pk, sk: `BOOKING#${id}` };
  const [existing, config] = await Promise.all([getItem(key.pk, key.sk), getConfig(id)]);
  const pricing = { ...DEFAULT_PRICING, ...(config || {}) };
  if (existing?.status === "verified") {
    throw new HttpError(409, "Your payment is already verified. Please contact your counsellor to make changes.");
  }
  if (!existing && config?.registrationOpen === false) throw new HttpError(403, "Registrations for this yatra are closed.");

  const booking = await buildBooking({ key, mobile: user.mobile, id, body, pricing, existing });
  await db.send(new PutCommand({ TableName: TABLE, Item: booking }));
  return { booking };
}

// A counsellor registers a devotee who has no account (or has not logged in). The booking is
// stored under the devotee's mobile, so if they sign up later with that number they see it.
// Name and city live on the booking until the devotee has an account of their own.
async function addBookingForDevotee(admin, id, body) {
  const mobile = cleanMobile(body.mobile);
  const key = { pk: `USER#${mobile}`, sk: `BOOKING#${id}` };
  const [existing, profile, config] = await Promise.all([getItem(key.pk, key.sk), getUser(mobile), getConfig(id)]);
  if (existing) {
    const who = profile?.name || existing.contact?.name || mobile;
    throw new HttpError(409, `${who} (${mobile}) is already registered for this yatra.`);
  }
  if (body.paid && body.amountReceived != null && !(Number(body.amountReceived) >= 0)) {
    throw new HttpError(400, "Enter the amount received.");
  }
  const pricing = { ...DEFAULT_PRICING, ...(config || {}) };
  const booking = await buildBooking({ key, mobile, id, body, pricing });
  booking.contact = {
    name: cleanText(body.name, "devotee name", { min: 2 }),
    city: cleanText(body.city || "Bhusawal", "city", { max: 60 }),
  };
  booking.addedBy = { mobile: admin.mobile, name: admin.name };
  try {
    await db.send(new PutCommand({ TableName: TABLE, Item: booking, ConditionExpression: "attribute_not_exists(pk)" }));
  } catch (err) {
    if (err.name === "ConditionalCheckFailedException") throw new HttpError(409, `${mobile} is already registered for this yatra.`);
    throw err;
  }
  const { pk, sk, ...saved } = booking;
  if (body.paid) {
    const res = await verifyBooking(admin, id, mobile, { verified: true, amountReceived: body.amountReceived, notify: body.notify });
    return { booking: { ...saved, ...res }, notifications: res.notifications };
  }
  return { booking: saved };
}

// ── counsellor actions ──
async function listBookings(id) {
  const items = await scanAll({
    FilterExpression: "sk = :p OR sk = :b",
    ExpressionAttributeValues: { ":p": "PROFILE", ":b": `BOOKING#${id}` },
  });
  const users = new Map(items.filter((i) => i.sk === "PROFILE").map((u) => [u.mobile, publicUser(u)]));
  const bookings = items
    .filter((i) => i.sk !== "PROFILE")
    .map(({ pk, sk, contact, ...b }) => ({
      ...b,
      // Devotees added by a counsellor have no account yet: show the name and city given then.
      user: users.get(b.mobile) || (contact ? { ...contact, mobile: b.mobile, role: null, guest: true } : null),
    }))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return { bookings, users: [...users.values()].sort((a, b) => a.name.localeCompare(b.name)) };
}

async function verifyBooking(admin, id, mobile, body) {
  const key = { pk: `USER#${cleanMobile(mobile)}`, sk: `BOOKING#${id}` };
  const [booking, user, config] = await Promise.all([getItem(key.pk, key.sk), getItem(key.pk, "PROFILE"), getConfig(id)]);
  if (!booking) throw new HttpError(404, "Booking not found.");

  if (body.verified === false) {
    await db.send(
      new UpdateCommand({
        TableName: TABLE,
        Key: key,
        UpdateExpression: "SET #s = :s, updatedAt = :t REMOVE verifiedBy, verifiedAt, amountReceived",
        ExpressionAttributeNames: { "#s": "status" },
        ExpressionAttributeValues: { ":s": "pending", ":t": new Date().toISOString() },
      })
    );
    return { status: "pending" };
  }

  const amountReceived = body.amountReceived == null ? booking.amount : Number(body.amountReceived);
  if (!Number.isFinite(amountReceived) || amountReceived < 0) throw new HttpError(400, "Enter the amount received.");
  const now = new Date().toISOString();
  const notifications =
    body.notify === false
      ? []
      : await sendConfirmation({
          mobile: booking.mobile,
          name: (user?.name || booking.contact?.name)?.split(" ")[0] || "devotee",
          yatra: config?.title || DEFAULT_PRICING.title,
          amount: amountReceived,
          persons: booking.people.length,
        });
  await db.send(
    new UpdateCommand({
      TableName: TABLE,
      Key: key,
      UpdateExpression:
        "SET #s = :s, verifiedBy = :by, verifiedAt = :t, updatedAt = :t, amountReceived = :a, notifications = :n",
      ExpressionAttributeNames: { "#s": "status" },
      ExpressionAttributeValues: {
        ":s": "verified",
        ":by": { mobile: admin.mobile, name: admin.name },
        ":t": now,
        ":a": amountReceived,
        ":n": notifications.map((n) => ({ ...n, at: now })),
      },
    })
  );
  return { status: "verified", notifications };
}

async function saveConfig(admin, id, body) {
  const config = body?.config;
  if (!config || typeof config !== "object" || Array.isArray(config)) throw new HttpError(400, "Missing yatra details.");
  for (const k of ["priceAdult", "priceChild", "freeMaxAge", "childMaxAge"]) {
    if (!Number.isFinite(Number(config[k])) || Number(config[k]) < 0) throw new HttpError(400, `Invalid ${k}.`);
    config[k] = Number(config[k]);
  }
  if (!Array.isArray(config.itinerary)) throw new HttpError(400, "Itinerary must be a list of days.");
  if (JSON.stringify(config).length > 300_000) throw new HttpError(413, "Yatra details are too large.");
  await db.send(
    new PutCommand({
      TableName: TABLE,
      Item: {
        pk: `YATRA#${id}`,
        sk: "CONFIG",
        config,
        updatedAt: new Date().toISOString(),
        updatedBy: { mobile: admin.mobile, name: admin.name },
      },
    })
  );
  return { config };
}

async function setRole(admin, mobile, body) {
  const target = cleanMobile(mobile);
  const role = body.role === "counsellor" ? "counsellor" : "counselee";
  if (target === admin.mobile && role !== "counsellor") throw new HttpError(400, "You cannot remove your own counsellor access.");
  await updateProfile(target, "SET #r = :r", { "#r": "role" }, { ":r": role });
  return { mobile: target, role };
}

async function resetPassword(mobile, body) {
  const target = cleanMobile(mobile);
  await updateProfile(target, "SET passwordHash = :h, failedLogins = :z, lockUntil = :z", undefined, {
    ":h": hashPassword(cleanPassword(body.password)),
    ":z": 0,
  });
  return { ok: true };
}

async function updateProfile(mobile, UpdateExpression, ExpressionAttributeNames, ExpressionAttributeValues) {
  try {
    await db.send(
      new UpdateCommand({
        TableName: TABLE,
        Key: { pk: `USER#${mobile}`, sk: "PROFILE" },
        UpdateExpression,
        ExpressionAttributeNames,
        ExpressionAttributeValues,
        ConditionExpression: "attribute_exists(pk)",
      })
    );
  } catch (err) {
    if (err.name === "ConditionalCheckFailedException") throw new HttpError(404, "No account with that mobile number.");
    throw err;
  }
}

// ── router ──
async function route(event) {
  const method = event.requestContext?.http?.method || "GET";
  const path = (event.rawPath || "/").replace(/\/+$/, "") || "/";
  const raw = event.body ? (event.isBase64Encoded ? Buffer.from(event.body, "base64").toString() : event.body) : "";
  let body = {};
  if (raw) {
    try {
      body = JSON.parse(raw);
    } catch {
      throw new HttpError(400, "Invalid JSON body.");
    }
  }
  const seg = path.split("/").filter(Boolean);
  const is = (m, pattern) => method === m && pattern.length === seg.length && pattern.every((p, i) => p === "*" || p === seg[i]);

  if (method === "OPTIONS") return { statusCode: 204 };
  if (is("POST", ["auth", "signup"])) return signup(body);
  if (is("POST", ["auth", "login"])) return login(body);
  if (is("GET", ["me"])) return { user: publicUser(await currentUser(event)) };
  if (is("GET", ["counsellors"])) {
    const items = await scanAll({
      FilterExpression: "sk = :p AND #r = :c",
      ExpressionAttributeNames: { "#r": "role" },
      ExpressionAttributeValues: { ":p": "PROFILE", ":c": "counsellor" },
    });
    return { counsellors: items.map((u) => ({ name: u.name, mobile: u.mobile })).sort((a, b) => a.name.localeCompare(b.name)) };
  }
  if (is("GET", ["yatras", "*"])) return { config: await getConfig(yatraId(seg[1])) };
  if (is("PUT", ["yatras", "*"])) return saveConfig(await currentCounsellor(event), yatraId(seg[1]), body);
  if (is("GET", ["yatras", "*", "booking"])) {
    const user = await currentUser(event);
    const b = await getItem(user.pk, `BOOKING#${yatraId(seg[1])}`);
    return { booking: b ? (({ pk, sk, ...rest }) => rest)(b) : null };
  }
  if (is("PUT", ["yatras", "*", "booking"])) return saveBooking(await currentUser(event), yatraId(seg[1]), body);
  if (is("GET", ["admin", "yatras", "*", "bookings"])) {
    await currentCounsellor(event);
    return listBookings(yatraId(seg[2]));
  }
  if (is("POST", ["admin", "yatras", "*", "bookings"])) {
    return addBookingForDevotee(await currentCounsellor(event), yatraId(seg[2]), body);
  }
  if (is("POST", ["admin", "yatras", "*", "bookings", "*", "verify"])) {
    return verifyBooking(await currentCounsellor(event), yatraId(seg[2]), seg[4], body);
  }
  if (is("POST", ["admin", "users", "*", "role"])) return setRole(await currentCounsellor(event), seg[2], body);
  if (is("POST", ["admin", "users", "*", "password"])) {
    await currentCounsellor(event);
    return resetPassword(seg[2], body);
  }
  throw new HttpError(404, "Not found.");
}

export async function handler(event) {
  try {
    const result = await route(event);
    return result?.statusCode ? result : json(200, result);
  } catch (err) {
    if (err instanceof HttpError) return json(err.status, { error: err.message });
    console.error(err);
    return json(500, { error: "Something went wrong. Please try again." });
  }
}

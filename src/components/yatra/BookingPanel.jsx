import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { YATRA_ID, formatINR, priceFor } from "../../data/jaipurYatra";
import { fetchCounsellors } from "../../lib/yatraApi";
import paymentQr from "../../assets/iskcon-payment-qr.jpeg";
import { Btn, ErrorText, Field, inputClass } from "./ui";

const emptyPerson = () => ({ name: "", age: "", gender: "" });

export function upiLink(config, amount, mobile) {
  if (!config.upiId) return "";
  const q = new URLSearchParams({
    pa: config.upiId,
    pn: config.payeeName || "ISKCON Bhusawal",
    am: String(amount),
    cu: "INR",
    tn: `${config.title} ${mobile || ""}`.trim(),
  });
  return `upi://pay?${q}`;
}

function StatusBadge({ status }) {
  const verified = status === "verified";
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wider ${
        verified ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"
      }`}
    >
      <span className={`h-2 w-2 rounded-full ${verified ? "bg-emerald-600" : "bg-amber-500"}`} />
      {verified ? "Payment verified" : "Awaiting verification"}
    </span>
  );
}

export default function BookingPanel({ config, session }) {
  const { user, call, logout } = session;
  const [booking, setBooking] = useState(undefined); // undefined = loading, null = none yet
  const [counsellors, setCounsellors] = useState([]);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    call(`/yatras/${YATRA_ID}/booking`)
      .then(({ booking }) => setBooking(booking))
      .catch((err) => {
        setBooking(null);
        setError(err.message);
      });
    fetchCounsellors()
      .then(({ counsellors }) => setCounsellors(counsellors))
      .catch(() => {});
  }, [call]);

  const startEditing = () => {
    setForm(
      booking
        ? {
            people: booking.people.map((p) => ({ name: p.name, age: String(p.age), gender: p.gender })),
            counsellor: booking.counsellor || "",
            paymentMode: booking.paymentMode,
            utr: booking.utr || "",
            note: booking.note || "",
          }
        : { people: [{ ...emptyPerson(), name: user.name }], counsellor: "", paymentMode: "upi", utr: "", note: "" }
    );
    setError("");
    setEditing(true);
  };

  useEffect(() => {
    if (booking === null && !editing) startEditing();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [booking]);

  const setPerson = (i, k) => (e) =>
    setForm((f) => ({ ...f, people: f.people.map((p, j) => (j === i ? { ...p, [k]: e.target.value } : p)) }));
  const total = form ? form.people.reduce((s, p) => s + (p.age === "" ? 0 : priceFor(Number(p.age), config)), 0) : 0;

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const { booking } = await call(`/yatras/${YATRA_ID}/booking`, {
        method: "PUT",
        body: { ...form, people: form.people.map((p) => ({ ...p, age: Number(p.age) })) },
      });
      setBooking(booking);
      setEditing(false);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const header = (
    <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
      <div>
        <p className="text-sm text-stone-500">Logged in as</p>
        <p className="font-semibold text-[#4E1010]">
          {user.name} · {user.mobile}
        </p>
      </div>
      <div className="flex gap-2">
        {user.role === "counsellor" && (
          <Btn as={Link} to="/jaipur-yatra/admin" variant="green" className="text-sm px-4 py-2">
            Counsellor dashboard
          </Btn>
        )}
        <Btn variant="ghost" onClick={logout} className="text-sm px-3 py-2">
          Log out
        </Btn>
      </div>
    </div>
  );

  if (booking === undefined) {
    return (
      <div className="bg-white rounded-2xl border border-[#E9D9B6] p-6 sm:p-8">
        {header}
        <p className="text-stone-500">Loading your booking…</p>
      </div>
    );
  }

  if (!editing && booking) {
    const counsellor = counsellors.find((c) => c.mobile === booking.counsellor);
    const verified = booking.status === "verified";
    const link = upiLink(config, booking.amount, user.mobile);
    return (
      <div className="bg-white rounded-2xl border border-[#E9D9B6] p-6 sm:p-8">
        {header}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-serif text-2xl text-[#4E1010]">Your booking</h3>
          <StatusBadge status={booking.status} />
        </div>

        <ul className="mt-4 divide-y divide-[#F0E4C8] border-y border-[#F0E4C8]">
          {booking.people.map((p, i) => (
            <li key={i} className="flex justify-between py-2.5 text-sm">
              <span>
                {p.name} <span className="text-stone-500">· {p.age} yrs · {p.gender === "F" ? "Female" : "Male"}</span>
              </span>
              <span className="font-semibold">{p.price ? formatINR(p.price) : "Free"}</span>
            </li>
          ))}
        </ul>
        <div className="flex justify-between mt-3 text-lg font-bold text-[#4E1010]">
          <span>Total</span>
          <span>{formatINR(booking.amount)}</span>
        </div>

        <dl className="mt-5 grid sm:grid-cols-2 gap-3 text-sm">
          <div className="rounded-lg bg-[#FBF4E6] p-3">
            <dt className="text-stone-500">Payment</dt>
            <dd className="font-semibold">
              {booking.paymentMode === "cash" ? "Cash to counsellor" : `UPI${booking.utr ? ` · Ref ${booking.utr}` : ""}`}
            </dd>
          </div>
          <div className="rounded-lg bg-[#FBF4E6] p-3">
            <dt className="text-stone-500">Counsellor</dt>
            <dd className="font-semibold">{counsellor?.name || (booking.counsellor ? booking.counsellor : "Not chosen")}</dd>
          </div>
        </dl>

        {verified ? (
          <div className="mt-6 rounded-xl bg-emerald-50 border border-emerald-200 p-5">
            <p className="font-serif text-xl text-emerald-900">Hare Krishna! Your seat is confirmed.</p>
            <p className="text-sm text-emerald-800 mt-1">
              {formatINR(booking.amountReceived ?? booking.amount)} received
              {booking.verifiedBy?.name ? `, verified by ${booking.verifiedBy.name}` : ""}. See you on the yatra!
            </p>
          </div>
        ) : (
          <div className="mt-6 rounded-xl bg-amber-50 border border-amber-200 p-5 text-sm text-amber-900">
            {booking.paymentMode === "cash" ? (
              <p>
                Please give <strong>{formatINR(booking.amount)}</strong> in cash to your counsellor. Once they mark it
                received, your seat is confirmed and you get a message on {user.mobile}.
              </p>
            ) : (
              <>
                <p>
                  Pay <strong>{formatINR(booking.amount)}</strong> by scanning the UPI QR code
                  {booking.utr ? "" : ", then edit your booking to add the UPI transaction ID (UTR)"}. Your counsellor
                  will check it and confirm your seat — you&apos;ll get a message on {user.mobile}.
                </p>
                {link && (
                  <Btn as="a" href={link} variant="green" className="mt-3 text-sm">
                    Pay {formatINR(booking.amount)} with a UPI app
                  </Btn>
                )}
              </>
            )}
          </div>
        )}

        {!verified && (
          <Btn variant="outline" onClick={startEditing} className="mt-5">
            Edit booking
          </Btn>
        )}
      </div>
    );
  }

  if (!form) return null;
  return (
    <form onSubmit={submit} className="bg-white rounded-2xl border border-[#E9D9B6] p-6 sm:p-8" noValidate>
      {header}
      <h3 className="font-serif text-2xl text-[#4E1010]">{booking ? "Edit your booking" : "Book your seats"}</h3>
      <p className="text-sm text-stone-600 mt-1">
        Add everyone travelling with you. {formatINR(config.priceAdult)} per adult, {formatINR(config.priceChild)} per
        child ({config.freeMaxAge + 1}–{config.childMaxAge} yrs), free for {config.freeMaxAge} yrs and under.
      </p>

      <div className="mt-5 space-y-3">
        {form.people.map((p, i) => (
          <div key={i} className="grid grid-cols-12 gap-2 items-end rounded-xl bg-[#FBF4E6] p-3">
            <Field label={i === 0 ? "Name" : `Person ${i + 1}`} className="col-span-12 sm:col-span-6">
              <input className={inputClass} value={p.name} onChange={setPerson(i, "name")} />
            </Field>
            <Field label="Age" className="col-span-4 sm:col-span-2">
              <input className={inputClass} type="number" min="0" max="110" inputMode="numeric" value={p.age} onChange={setPerson(i, "age")} />
            </Field>
            <Field label="Gender" className="col-span-5 sm:col-span-3">
              <select className={inputClass} value={p.gender} onChange={setPerson(i, "gender")}>
                <option value="">Select</option>
                <option value="M">Male</option>
                <option value="F">Female</option>
              </select>
            </Field>
            <div className="col-span-3 sm:col-span-1 flex justify-end pb-1">
              {form.people.length > 1 && (
                <button
                  type="button"
                  aria-label={`Remove person ${i + 1}`}
                  onClick={() => setForm((f) => ({ ...f, people: f.people.filter((_, j) => j !== i) }))}
                  className="h-10 w-10 rounded-lg text-red-700 hover:bg-red-50 text-xl"
                >
                  ×
                </button>
              )}
            </div>
          </div>
        ))}
        {form.people.length < 10 && (
          <Btn
            type="button"
            variant="ghost"
            onClick={() => setForm((f) => ({ ...f, people: [...f.people, emptyPerson()] }))}
            className="text-sm"
          >
            + Add another person
          </Btn>
        )}
      </div>

      <div className="mt-5 grid sm:grid-cols-2 gap-4">
        <Field label="Your counsellor" hint="The devotee who guides you and will verify your payment.">
          <select
            className={inputClass}
            value={form.counsellor}
            onChange={(e) => setForm((f) => ({ ...f, counsellor: e.target.value }))}
          >
            <option value="">I don&apos;t have one / not sure</option>
            {counsellors.map((c) => (
              <option key={c.mobile} value={c.mobile}>
                {c.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="How will you pay?">
          <div className="grid grid-cols-2 gap-2">
            {[
              ["upi", "UPI QR code"],
              ["cash", "Cash to counsellor"],
            ].map(([v, label]) => (
              <label
                key={v}
                className={`cursor-pointer rounded-lg border px-3 py-2.5 text-sm font-semibold text-center ${
                  form.paymentMode === v ? "border-[#7A1E1E] bg-[#7A1E1E]/5 text-[#7A1E1E]" : "border-[#E2CFA6]"
                }`}
              >
                <input
                  type="radio"
                  name="paymentMode"
                  value={v}
                  checked={form.paymentMode === v}
                  onChange={() => setForm((f) => ({ ...f, paymentMode: v }))}
                  className="sr-only"
                />
                {label}
              </label>
            ))}
          </div>
        </Field>
      </div>

      {form.paymentMode === "upi" && (
        <div className="mt-5 grid sm:grid-cols-[160px_1fr] gap-5 items-center rounded-xl border border-[#E9D9B6] p-4">
          <img src={paymentQr} alt="ISKCON Bhusawal UPI QR code" className="w-40 rounded-lg border border-[#E9D9B6]" />
          <div>
            <p className="text-sm text-stone-700">
              Scan with any UPI app and pay <strong>{formatINR(total)}</strong>. Then type the 12-digit UPI transaction
              ID (UTR) below so your counsellor can match it. You can also add it later.
            </p>
            <Field label="UPI transaction ID / UTR (optional for now)" className="mt-3">
              <input
                className={inputClass}
                value={form.utr}
                onChange={(e) => setForm((f) => ({ ...f, utr: e.target.value }))}
                placeholder="e.g. 403512345678"
              />
            </Field>
          </div>
        </div>
      )}

      <Field label="Anything we should know? (optional)" className="mt-5">
        <textarea
          className={inputClass}
          rows={2}
          maxLength={300}
          value={form.note}
          onChange={(e) => setForm((f) => ({ ...f, note: e.target.value }))}
          placeholder="Health needs, food restrictions, travelling with elders…"
        />
      </Field>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-[#F0E4C8] pt-5">
        <p className="text-lg">
          Total: <strong className="text-[#4E1010] text-2xl font-serif">{formatINR(total)}</strong>
        </p>
        <div className="flex gap-2">
          {booking && (
            <Btn type="button" variant="ghost" onClick={() => setEditing(false)}>
              Cancel
            </Btn>
          )}
          <Btn type="submit" disabled={busy} className="px-7 py-3">
            {busy ? "Saving…" : booking ? "Save changes" : "Confirm booking"}
          </Btn>
        </div>
      </div>
      <div className="mt-4">
        <ErrorText>{error}</ErrorText>
      </div>
    </form>
  );
}

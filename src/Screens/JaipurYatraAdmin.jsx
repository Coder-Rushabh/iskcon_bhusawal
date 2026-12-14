import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { usePageMeta } from "../hooks/usePageMeta";
import { YATRA_ID, formatINR, priceFor } from "../data/jaipurYatra";
import { API_URL, useYatraSession } from "../lib/yatraApi";
import { Btn, ErrorText, Field, inputClass, useYatraConfig } from "../components/yatra/ui";
import AuthForm from "../components/yatra/AuthForm";
import ConfigEditor from "../components/yatra/ConfigEditor";
import PeopleEditor, { emptyPerson } from "../components/yatra/PeopleEditor";

function confirmationText(b, title) {
  const first = b.user?.name?.split(" ")[0] || "devotee";
  return `Hare Krishna ${first}! Your payment of ${formatINR(b.amountReceived ?? b.amount)} for ${title} (${b.people.length} ${
    b.people.length === 1 ? "person" : "people"
  }) is received and your seat is confirmed. - ISKCON Bhusawal`;
}
// Phones open the WhatsApp app; computers go straight to the chat in WhatsApp Web
// (wa.me would stop at a "Share on WhatsApp" landing page first).
const isPhone = () => /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
const waUrl = (mobile, text) =>
  isPhone()
    ? `https://wa.me/91${mobile}?text=${encodeURIComponent(text)}`
    : `https://web.whatsapp.com/send?phone=91${mobile}&text=${encodeURIComponent(text)}`;

function VerifyDialog({ booking, title, onCancel, onDone, call }) {
  const [amount, setAmount] = useState(String(booking.amount));
  const [notify, setNotify] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await call(`/admin/yatras/${YATRA_ID}/bookings/${booking.mobile}/verify`, {
        method: "POST",
        body: { verified: true, amountReceived: Number(amount), notify },
      });
      onDone(res);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" role="dialog" aria-modal="true">
      <form onSubmit={submit} className="bg-white rounded-2xl p-6 w-full max-w-md shadow-xl">
        <h3 className="font-serif text-2xl text-[#4E1010]">Verify payment</h3>
        <p className="text-sm text-stone-600 mt-1">
          {booking.user?.name} · {booking.mobile} · {booking.people.length} people ·{" "}
          {booking.paymentMode === "cash" ? "cash" : `UPI ${booking.utr || "(no UTR given)"}`}
        </p>
        <Field label="Amount received (₹)" className="mt-5" hint={`Booking total is ${formatINR(booking.amount)}.`}>
          <input type="number" min="0" className={inputClass} value={amount} onChange={(e) => setAmount(e.target.value)} autoFocus />
        </Field>
        <label className="mt-4 flex items-center gap-2 text-sm">
          <input type="checkbox" checked={notify} onChange={(e) => setNotify(e.target.checked)} className="h-4 w-4 accent-[#7A1E1E]" />
          Send confirmation to {booking.mobile}
        </label>
        <p className="mt-3 text-xs text-stone-500 bg-stone-50 rounded-lg p-3">{confirmationText({ ...booking, amountReceived: Number(amount) }, title)}</p>
        <div className="mt-4">
          <ErrorText>{error}</ErrorText>
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <Btn type="button" variant="ghost" onClick={onCancel}>
            Cancel
          </Btn>
          <Btn type="submit" variant="green" disabled={busy}>
            {busy ? "Verifying…" : "Mark as paid"}
          </Btn>
        </div>
      </form>
    </div>
  );
}

// Lets a counsellor register a devotee who has no account or is not logged in (e.g. someone who
// paid cash at the temple). The booking is saved under the devotee's mobile number.
function AddDevoteeDialog({ data, user, config, call, onCancel, onDone }) {
  const counsellors = data.users.filter((u) => u.role === "counsellor");
  const [form, setForm] = useState({
    mobile: "",
    name: "",
    city: "Bhusawal",
    people: [emptyPerson()],
    counsellor: user.mobile,
    paymentMode: "cash",
    utr: "",
    note: "",
    paid: false,
    amountReceived: "",
    notify: true,
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value }));

  const mobile = form.mobile.replace(/\D/g, "").slice(-10);
  const account = data.users.find((u) => u.mobile === mobile);
  const existing = data.bookings.find((b) => b.mobile === mobile);
  const total = form.people.reduce((s, p) => s + (p.age === "" ? 0 : priceFor(Number(p.age), config)), 0);

  // Name of the first traveller doubles as the contact name until it's edited.
  const setPeople = (people) =>
    setForm((f) => ({ ...f, people, name: f.name === (f.people[0]?.name || "") ? people[0]?.name || "" : f.name }));

  const submit = async (e) => {
    e.preventDefault();
    if (existing) return setError(`${existing.user?.name || mobile} is already registered for this yatra.`);
    setBusy(true);
    setError("");
    try {
      const res = await call(`/admin/yatras/${YATRA_ID}/bookings`, {
        method: "POST",
        body: {
          ...form,
          name: account?.name || form.name,
          city: account?.city || form.city,
          people: form.people.map((p) => ({ ...p, age: Number(p.age) })),
          amountReceived: form.paid && form.amountReceived !== "" ? Number(form.amountReceived) : undefined,
        },
      });
      onDone(mobile, res);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-start sm:items-center justify-center p-4 overflow-y-auto" role="dialog" aria-modal="true">
      <form onSubmit={submit} noValidate className="bg-white rounded-2xl p-6 w-full max-w-2xl shadow-xl my-8">
        <h3 className="font-serif text-2xl text-[#4E1010]">Add a devotee</h3>
        <p className="text-sm text-stone-600 mt-1">
          Register someone who hasn&apos;t booked online. If they sign up later with this mobile number, they&apos;ll see this booking.
        </p>

        <div className="mt-5 grid sm:grid-cols-3 gap-3">
          <Field
            label="Mobile number"
            hint={
              existing
                ? "Already registered for this yatra."
                : account
                ? `Has an account: ${account.name}`
                : mobile.length === 10
                ? "No account — that's fine."
                : ""
            }
          >
            <input className={inputClass} inputMode="numeric" maxLength={13} value={form.mobile} onChange={set("mobile")} autoFocus />
          </Field>
          <Field label="Contact name">
            <input className={inputClass} value={account ? account.name : form.name} onChange={set("name")} disabled={Boolean(account)} />
          </Field>
          <Field label="City">
            <input className={inputClass} value={account ? account.city : form.city} onChange={set("city")} disabled={Boolean(account)} />
          </Field>
        </div>

        <p className="mt-5 text-sm font-semibold text-[#4E1010]">Travellers</p>
        <div className="mt-2">
          <PeopleEditor people={form.people} onChange={setPeople} />
        </div>

        <div className="mt-4 grid sm:grid-cols-2 gap-3">
          <Field label="Counsellor">
            <select className={inputClass} value={form.counsellor} onChange={set("counsellor")}>
              <option value="">None</option>
              {counsellors.map((c) => (
                <option key={c.mobile} value={c.mobile}>
                  {c.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Payment">
            <select className={inputClass} value={form.paymentMode} onChange={set("paymentMode")}>
              <option value="cash">Cash</option>
              <option value="upi">UPI</option>
            </select>
          </Field>
          {form.paymentMode === "upi" && (
            <Field label="UPI transaction ID / UTR (optional)">
              <input className={inputClass} value={form.utr} onChange={set("utr")} />
            </Field>
          )}
          <Field label="Note (optional)" className={form.paymentMode === "upi" ? "" : "sm:col-span-2"}>
            <input className={inputClass} maxLength={300} value={form.note} onChange={set("note")} />
          </Field>
        </div>

        <div className="mt-4 rounded-xl border border-[#E9D9B6] p-4">
          <label className="flex items-center gap-2 text-sm font-semibold">
            <input type="checkbox" checked={form.paid} onChange={set("paid")} className="h-4 w-4 accent-emerald-700" />
            Payment already received
          </label>
          {form.paid && (
            <div className="mt-3 grid sm:grid-cols-2 gap-3 items-end">
              <Field label="Amount received (₹)" hint={`Booking total is ${formatINR(total)}.`}>
                <input type="number" min="0" className={inputClass} placeholder={String(total)} value={form.amountReceived} onChange={set("amountReceived")} />
              </Field>
              <label className="flex items-center gap-2 text-sm pb-6">
                <input type="checkbox" checked={form.notify} onChange={set("notify")} className="h-4 w-4 accent-[#7A1E1E]" />
                Send confirmation to {mobile.length === 10 ? mobile : "their mobile"}
              </label>
            </div>
          )}
        </div>

        <div className="mt-4">
          <ErrorText>{error}</ErrorText>
        </div>
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <p>
            Total: <strong className="font-serif text-2xl text-[#4E1010]">{formatINR(total)}</strong>
          </p>
          <div className="flex gap-2">
            <Btn type="button" variant="ghost" onClick={onCancel}>
              Cancel
            </Btn>
            <Btn type="submit" disabled={busy || Boolean(existing)}>
              {busy ? "Adding…" : "Add devotee"}
            </Btn>
          </div>
        </div>
      </form>
    </div>
  );
}

function Bookings({ data, reload, call, user, config }) {
  const { title } = config;
  const [filter, setFilter] = useState({ status: "all", mine: false, q: "" });
  const [verifying, setVerifying] = useState(null);
  const [flash, setFlash] = useState(null); // { mobile, notifications }
  const [busyMobile, setBusyMobile] = useState("");
  const [exporting, setExporting] = useState(false);
  const [adding, setAdding] = useState(false);

  const counsellors = useMemo(() => new Map(data.users.filter((u) => u.role === "counsellor").map((u) => [u.mobile, u.name])), [data.users]);
  const counsellorName = (m) => (m ? counsellors.get(m) || m : "");

  const list = data.bookings.filter((b) => {
    if (filter.status !== "all" && b.status !== filter.status) return false;
    if (filter.mine && b.counsellor !== user.mobile) return false;
    const q = filter.q.trim().toLowerCase();
    if (!q) return true;
    return [b.user?.name, b.mobile, b.utr, ...b.people.map((p) => p.name)].some((v) => v?.toLowerCase().includes(q));
  });

  const stats = data.bookings.reduce(
    (s, b) => {
      s.people += b.people.length;
      if (b.status === "verified") {
        s.verified += 1;
        s.received += b.amountReceived ?? b.amount;
      } else s.pendingAmount += b.amount;
      return s;
    },
    { people: 0, verified: 0, received: 0, pendingAmount: 0 }
  );

  // Always exports every booking, whatever filters are on screen.
  const exportExcel = async () => {
    setExporting(true);
    try {
      const { downloadYatraExcel } = await import("../lib/yatraExcel");
      await downloadYatraExcel({
        bookings: data.bookings,
        counsellorName,
        title,
        fileName: `${title.replace(/\s+/g, "-")}-devotees-${new Date().toISOString().slice(0, 10)}.xlsx`,
      });
    } catch (err) {
      window.alert(`Could not create the Excel file: ${err.message}`);
    } finally {
      setExporting(false);
    }
  };

  const unverify = async (b) => {
    if (!window.confirm(`Mark ${b.user?.name || b.mobile}'s payment as NOT received?`)) return;
    setBusyMobile(b.mobile);
    try {
      await call(`/admin/yatras/${YATRA_ID}/bookings/${b.mobile}/verify`, { method: "POST", body: { verified: false } });
      await reload();
    } catch (err) {
      window.alert(err.message);
    } finally {
      setBusyMobile("");
    }
  };

  return (
    <div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        {[
          ["Bookings", data.bookings.length],
          ["People", stats.people],
          ["Verified", `${stats.verified} · ${formatINR(stats.received)}`],
          ["Pending", formatINR(stats.pendingAmount)],
        ].map(([k, v]) => (
          <div key={k} className="bg-white rounded-xl border border-[#E9D9B6] p-4">
            <p className="text-xs uppercase tracking-wider text-stone-500">{k}</p>
            <p className="font-serif text-2xl text-[#4E1010] mt-1">{v}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-3 mb-4">
        <input
          className={`${inputClass} max-w-xs`}
          placeholder="Search name, mobile, UTR…"
          value={filter.q}
          onChange={(e) => setFilter((f) => ({ ...f, q: e.target.value }))}
        />
        <select className={inputClass.replace("w-full", "w-auto")} value={filter.status} onChange={(e) => setFilter((f) => ({ ...f, status: e.target.value }))}>
          <option value="all">All</option>
          <option value="pending">Awaiting verification</option>
          <option value="verified">Verified</option>
        </select>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={filter.mine} onChange={(e) => setFilter((f) => ({ ...f, mine: e.target.checked }))} className="h-4 w-4 accent-[#7A1E1E]" />
          Only my counselees
        </label>
        <div className="ml-auto flex flex-wrap gap-2">
          <Btn className="text-sm" onClick={() => setAdding(true)}>
            + Add devotee
          </Btn>
          <Btn variant="ghost" className="text-sm" onClick={reload}>
            Refresh
          </Btn>
          <Btn variant="outline" className="text-sm" onClick={exportExcel} disabled={!data.bookings.length || exporting}>
            {exporting ? "Preparing…" : "Download Excel (all)"}
          </Btn>
        </div>
      </div>

      {list.length === 0 ? (
        <p className="text-center text-stone-500 py-16 bg-white rounded-2xl border border-[#E9D9B6]">No bookings match.</p>
      ) : (
        <div className="space-y-3">
          {list.map((b) => {
            const verified = b.status === "verified";
            const sent = flash?.mobile === b.mobile ? flash.notifications : b.notifications;
            const delivered = sent?.some((n) => n.ok);
            return (
              <article key={b.mobile} className={`bg-white rounded-xl border p-4 ${verified ? "border-emerald-200" : "border-[#E9D9B6]"}`}>
                <div className="flex flex-wrap items-start gap-4">
                  <label className="flex flex-col items-center gap-1 pt-1 cursor-pointer select-none" title={verified ? "Verified — click to undo" : "Tick when payment is received"}>
                    <input
                      type="checkbox"
                      checked={verified}
                      disabled={busyMobile === b.mobile}
                      onChange={() => (verified ? unverify(b) : setVerifying(b))}
                      className="h-6 w-6 accent-emerald-700 cursor-pointer"
                    />
                    <span className={`text-[10px] font-bold uppercase ${verified ? "text-emerald-700" : "text-stone-400"}`}>{verified ? "Paid" : "Verify"}</span>
                  </label>

                  <div className="flex-1 min-w-[220px]">
                    <p className="font-semibold text-[#4E1010]">
                      {b.user?.name || "—"}{" "}
                      <a href={`tel:+91${b.mobile}`} className="font-normal text-stone-500 hover:underline">
                        {b.mobile}
                      </a>
                      {b.user?.city && <span className="font-normal text-stone-400"> · {b.user.city}</span>}
                    </p>
                    <p className="text-sm text-stone-600 mt-1">
                      {b.people.map((p) => `${p.name} (${p.age}${p.gender})`).join(", ")}
                    </p>
                    {b.note && <p className="text-sm text-amber-800 mt-1">Note: {b.note}</p>}
                    {b.addedBy && (
                      <p className="text-xs text-stone-400 mt-1">
                        Added by {b.addedBy.name}
                        {b.user?.guest ? " · no account yet" : ""}
                      </p>
                    )}
                  </div>

                  <div className="text-sm min-w-[160px]">
                    <p className="font-serif text-xl text-[#4E1010]">{formatINR(b.amount)}</p>
                    <p className="text-stone-600">{b.paymentMode === "cash" ? "Cash" : `UPI ${b.utr ? `· ${b.utr}` : "· no UTR yet"}`}</p>
                    <p className="text-stone-500">Counsellor: {counsellorName(b.counsellor) || "not chosen"}</p>
                  </div>
                </div>

                {verified && (
                  <div className="mt-3 pt-3 border-t border-emerald-100 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
                    <span className="text-emerald-800">
                      {formatINR(b.amountReceived ?? b.amount)} received{b.verifiedBy?.name ? ` · by ${b.verifiedBy.name}` : ""}
                    </span>
                    {sent?.map((n, i) => (
                      <span key={i} className={n.ok ? "text-emerald-700" : "text-red-700"}>
                        {n.channel === "sms" ? "SMS" : "WhatsApp"}: {n.ok ? "sent ✓" : `not sent (${n.error})`}
                      </span>
                    ))}
                    <a
                      href={waUrl(b.mobile, confirmationText(b, title))}
                      target="whatsapp"
                      rel="noreferrer"
                      className={`ml-auto font-semibold hover:underline ${delivered ? "text-stone-500" : "text-[#14463F]"}`}
                    >
                      {delivered ? "Send again from my WhatsApp" : "Send confirmation from my WhatsApp →"}
                    </a>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {adding && (
        <AddDevoteeDialog
          data={data}
          user={user}
          config={config}
          call={call}
          onCancel={() => setAdding(false)}
          onDone={async (mobile, res) => {
            if (res.notifications) setFlash({ mobile, notifications: res.notifications });
            setAdding(false);
            await reload();
          }}
        />
      )}

      {verifying && (
        <VerifyDialog
          booking={verifying}
          title={title}
          call={call}
          onCancel={() => setVerifying(null)}
          onDone={async (res) => {
            setFlash({ mobile: verifying.mobile, notifications: res.notifications });
            setVerifying(null);
            await reload();
          }}
        />
      )}
    </div>
  );
}

function Accounts({ data, reload, call, user }) {
  const [q, setQ] = useState("");
  const [error, setError] = useState("");
  const list = data.users.filter((u) => !q.trim() || `${u.name} ${u.mobile}`.toLowerCase().includes(q.trim().toLowerCase()));

  const act = async (fn) => {
    setError("");
    try {
      await fn();
      await reload();
    } catch (err) {
      setError(err.message);
    }
  };
  const setRole = (u, role) =>
    window.confirm(`${role === "counsellor" ? "Give" : "Remove"} counsellor access ${role === "counsellor" ? "to" : "from"} ${u.name}?`) &&
    act(() => call(`/admin/users/${u.mobile}/role`, { method: "POST", body: { role } }));
  const resetPassword = (u) => {
    const password = window.prompt(`New password for ${u.name} (at least 6 characters). Share it with them yourself.`);
    if (password) act(() => call(`/admin/users/${u.mobile}/password`, { method: "POST", body: { password } }).then(() => window.alert("Password changed.")));
  };

  return (
    <div>
      <div className="flex flex-wrap gap-3 items-center mb-4">
        <input className={`${inputClass} max-w-xs`} placeholder="Search accounts…" value={q} onChange={(e) => setQ(e.target.value)} />
        <p className="text-sm text-stone-500">{data.users.length} accounts</p>
      </div>
      <ErrorText>{error}</ErrorText>
      <div className="bg-white rounded-2xl border border-[#E9D9B6] divide-y divide-[#F0E4C8] mt-3">
        {list.map((u) => (
          <div key={u.mobile} className="flex flex-wrap items-center gap-3 px-4 py-3">
            <div className="flex-1 min-w-[200px]">
              <p className="font-semibold text-[#4E1010]">
                {u.name}{" "}
                {u.role === "counsellor" && <span className="ml-1 rounded-full bg-[#14463F] text-white text-[10px] uppercase px-2 py-0.5 align-middle">Counsellor</span>}
              </p>
              <p className="text-sm text-stone-500">
                {u.mobile} · {u.city}
              </p>
            </div>
            <Btn variant="ghost" className="text-sm py-1.5" onClick={() => resetPassword(u)}>
              Reset password
            </Btn>
            {u.role === "counsellor" ? (
              u.mobile !== user.mobile && (
                <Btn variant="ghost" className="text-sm py-1.5 text-red-700" onClick={() => setRole(u, "counselee")}>
                  Remove counsellor
                </Btn>
              )
            ) : (
              <Btn variant="outline" className="text-sm py-1.5" onClick={() => setRole(u, "counsellor")}>
                Make counsellor
              </Btn>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

function JaipurYatraAdmin() {
  usePageMeta({ title: "Jaipur Yatra — Counsellor dashboard", description: "Manage Jaipur Yatra registrations." });
  const session = useYatraSession();
  const { user, call } = session;
  const [{ config, loading: configLoading }, setConfig] = useYatraConfig(YATRA_ID);
  const [tab, setTab] = useState("bookings");
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const isCounsellor = user?.role === "counsellor";

  const reload = useCallback(async () => {
    try {
      setData(await call(`/admin/yatras/${YATRA_ID}/bookings`));
      setError("");
    } catch (err) {
      setError(err.message);
    }
  }, [call]);

  useEffect(() => {
    if (isCounsellor) reload();
  }, [isCounsellor, reload]);

  let body;
  if (!API_URL) body = <ErrorText>VITE_YATRA_API_URL is not set — deploy the backend in infra/ first.</ErrorText>;
  else if (!user)
    body = (
      <div className="max-w-md mx-auto">
        <AuthForm session={session} title="Counsellor login" subtitle="Log in with the mobile number that has counsellor access." />
      </div>
    );
  else if (!isCounsellor)
    body = (
      <div className="max-w-md mx-auto bg-white rounded-2xl border border-[#E9D9B6] p-8 text-center">
        <p className="text-stone-700">This page is for counsellors. Ask a counsellor to give your account access.</p>
        <div className="mt-5 flex justify-center gap-3">
          <Btn as={Link} to="/jaipur-yatra#register">
            Go to my booking
          </Btn>
          <Btn variant="ghost" onClick={session.logout}>
            Log out
          </Btn>
        </div>
      </div>
    );
  else
    body = (
      <>
        <div className="flex flex-wrap gap-2 mb-6 border-b border-[#E9D9B6]">
          {[
            ["bookings", `Registrations${data ? ` (${data.bookings.length})` : ""}`],
            ["details", "Itinerary & details"],
            ["accounts", "Accounts"],
          ].map(([k, label]) => (
            <button
              key={k}
              type="button"
              onClick={() => setTab(k)}
              className={`px-4 py-2.5 -mb-px border-b-2 font-semibold text-sm ${tab === k ? "border-[#7A1E1E] text-[#7A1E1E]" : "border-transparent text-stone-500 hover:text-stone-800"}`}
            >
              {label}
            </button>
          ))}
        </div>
        <ErrorText>{error}</ErrorText>
        {tab === "details" ? (
          configLoading ? (
            <p className="text-stone-500">Loading…</p>
          ) : (
            <ConfigEditor initial={config} call={call} onSaved={setConfig} />
          )
        ) : !data ? (
          !error && <p className="text-stone-500">Loading…</p>
        ) : tab === "bookings" ? (
          <Bookings data={data} reload={reload} call={call} user={user} config={config} />
        ) : (
          <Accounts data={data} reload={reload} call={call} user={user} />
        )}
      </>
    );

  return (
    <div className="min-h-screen bg-[#FBF4E6] px-4 pt-10 pb-16">
      <div className="max-w-6xl mx-auto">
        <div className="flex flex-wrap items-end justify-between gap-3 mb-8">
          <div>
            <p className="text-xs font-semibold tracking-[0.3em] uppercase text-[#14463F]">Counsellor dashboard</p>
            <h1 className="font-serif text-4xl text-[#4E1010] mt-1">{config.title}</h1>
          </div>
          <div className="flex gap-2">
            <Btn as={Link} to="/jaipur-yatra" variant="outline" className="text-sm">
              View yatra page
            </Btn>
            {user && (
              <Btn variant="ghost" className="text-sm" onClick={session.logout}>
                Log out ({user.name.split(" ")[0]})
              </Btn>
            )}
          </div>
        </div>
        {body}
      </div>
    </div>
  );
}

export default JaipurYatraAdmin;

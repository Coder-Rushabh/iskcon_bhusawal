import React, { useState } from "react";
import { YATRA_ID } from "../../data/jaipurYatra";
import { Btn, ErrorText, Field, inputClass } from "./ui";

const lines = (text) => text.split("\n").map((s) => s.trim()).filter(Boolean);
let nextKey = 0;
const withKey = (d) => ({ ...d, _k: ++nextKey }); // stable React key per day, stripped before saving
// eslint-disable-next-line no-unused-vars
const stripKey = ({ _k, ...d }) => d;
const emptyDay = () => withKey({ date: "", title: "", route: "", highlights: [], stay: "", meals: "" });

const TRAIN_FIELDS = [
  ["number", "Train no."],
  ["name", "Train name"],
  ["from", "From station"],
  ["depart", "Departs", "time"],
  ["to", "To station"],
  ["arrive", "Arrives", "time"],
  ["arriveDate", "Arrival date (if next day)", "date"],
];

function Card({ title, children, actions }) {
  return (
    <section className="bg-white rounded-2xl border border-[#E9D9B6] p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <h3 className="font-serif text-xl text-[#4E1010]">{title}</h3>
        {actions}
      </div>
      {children}
    </section>
  );
}

// Lists are edited as one item per line; kept as text while typing so blank lines don't vanish mid-edit.
function LinesField({ label, value, onChange, rows = 5 }) {
  const [text, setText] = useState(() => (value || []).join("\n"));
  return (
    <Field label={label} hint="One item per line.">
      <textarea
        className={inputClass}
        rows={rows}
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          onChange(lines(e.target.value));
        }}
      />
    </Field>
  );
}

export default function ConfigEditor({ initial, call, onSaved }) {
  const [c, setC] = useState(() => ({ ...initial, itinerary: initial.itinerary.map(withKey) }));
  const [status, setStatus] = useState({ busy: false, error: "", saved: false });
  const set = (k, v) => {
    setC((prev) => ({ ...prev, [k]: v }));
    setStatus((s) => ({ ...s, saved: false }));
  };
  const text = (k) => (e) => set(k, e.target.value);

  const setDay = (i, k, v) => set("itinerary", c.itinerary.map((d, j) => (j === i ? { ...d, [k]: v } : d)));
  const moveDay = (i, dir) => {
    const list = [...c.itinerary];
    [list[i], list[i + dir]] = [list[i + dir], list[i]];
    set("itinerary", list);
  };
  const setDest = (i, k, v) => set("destinations", c.destinations.map((d, j) => (j === i ? { ...d, [k]: v } : d)));

  const save = async () => {
    setStatus({ busy: true, error: "", saved: false });
    try {
      const { config } = await call(`/yatras/${YATRA_ID}`, { method: "PUT", body: { config: { ...c, itinerary: c.itinerary.map(stripKey) } } });
      onSaved(config);
      setStatus({ busy: false, error: "", saved: true });
    } catch (err) {
      setStatus({ busy: false, error: err.message, saved: false });
    }
  };

  const saveBar = (
    <div className="sticky bottom-0 z-10 -mx-4 px-4 py-3 bg-[#FBF4E6]/95 backdrop-blur border-t border-[#E9D9B6] flex flex-wrap items-center gap-3 justify-end">
      {status.saved && <span className="text-sm font-semibold text-emerald-700">Saved — the yatra page is updated.</span>}
      {status.error && <ErrorText>{status.error}</ErrorText>}
      <Btn onClick={save} disabled={status.busy} className="px-8">
        {status.busy ? "Saving…" : "Save all changes"}
      </Btn>
    </div>
  );

  return (
    <div className="space-y-6">
      <Card title="Yatra details">
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Field label="Title" className="sm:col-span-2">
            <input className={inputClass} value={c.title} onChange={text("title")} />
          </Field>
          <Field label="Tagline" className="sm:col-span-2">
            <input className={inputClass} value={c.tagline} onChange={text("tagline")} />
          </Field>
          <Field label="Start date">
            <input type="date" className={inputClass} value={c.startDate} onChange={text("startDate")} />
          </Field>
          <Field label="End date">
            <input type="date" className={inputClass} value={c.endDate} onChange={text("endDate")} />
          </Field>
          <Field label="Last date to register">
            <input type="date" className={inputClass} value={c.lastDate || ""} onChange={text("lastDate")} />
          </Field>
          <Field label="Registrations">
            <select
              className={inputClass}
              value={c.registrationOpen ? "open" : "closed"}
              onChange={(e) => set("registrationOpen", e.target.value === "open")}
            >
              <option value="open">Open</option>
              <option value="closed">Closed</option>
            </select>
          </Field>
          <Field label="Price per adult (₹)">
            <input type="number" min="0" className={inputClass} value={c.priceAdult} onChange={text("priceAdult")} />
          </Field>
          <Field label="Price per child (₹)">
            <input type="number" min="0" className={inputClass} value={c.priceChild} onChange={text("priceChild")} />
          </Field>
          <Field label="Free up to age">
            <input type="number" min="0" className={inputClass} value={c.freeMaxAge} onChange={text("freeMaxAge")} />
          </Field>
          <Field label="Child price up to age">
            <input type="number" min="0" className={inputClass} value={c.childMaxAge} onChange={text("childMaxAge")} />
          </Field>
          <Field label="Departure point" className="sm:col-span-2">
            <input className={inputClass} value={c.departurePoint} onChange={text("departurePoint")} />
          </Field>
          <Field label="UPI ID (optional)" hint="Adds a “Pay with UPI app” button with the amount filled in." className="sm:col-span-2">
            <input className={inputClass} value={c.upiId} onChange={text("upiId")} placeholder="name@bank" />
          </Field>
          <Field label="UPI payee name" className="sm:col-span-2">
            <input className={inputClass} value={c.payeeName} onChange={text("payeeName")} />
          </Field>
          <Field label="Contact name" className="sm:col-span-2">
            <input className={inputClass} value={c.contactName} onChange={text("contactName")} />
          </Field>
          <Field label="Contact mobile (also WhatsApp)">
            <input className={inputClass} value={c.contactPhone} onChange={text("contactPhone")} />
          </Field>
        </div>
      </Card>

      <Card
        title={`Itinerary (${c.itinerary.length} days)`}
        actions={
          <Btn variant="outline" className="text-sm py-1.5" onClick={() => set("itinerary", [...c.itinerary, emptyDay()])}>
            + Add day
          </Btn>
        }
      >
        <div className="space-y-4">
          {c.itinerary.map((d, i) => (
            <div key={d._k} className="rounded-xl bg-[#FBF4E6] p-4">
              <div className="flex items-center justify-between mb-3">
                <p className="font-semibold text-[#7A1E1E]">Day {i + 1}</p>
                <div className="flex gap-1 text-sm">
                  <button type="button" disabled={i === 0} onClick={() => moveDay(i, -1)} className="px-2 py-1 rounded hover:bg-white disabled:opacity-30" aria-label="Move up">
                    ↑
                  </button>
                  <button
                    type="button"
                    disabled={i === c.itinerary.length - 1}
                    onClick={() => moveDay(i, 1)}
                    className="px-2 py-1 rounded hover:bg-white disabled:opacity-30"
                    aria-label="Move down"
                  >
                    ↓
                  </button>
                  <button
                    type="button"
                    onClick={() => window.confirm(`Remove day ${i + 1}?`) && set("itinerary", c.itinerary.filter((_, j) => j !== i))}
                    className="px-2 py-1 rounded text-red-700 hover:bg-red-50"
                  >
                    Remove
                  </button>
                </div>
              </div>
              <div className="grid sm:grid-cols-4 gap-3">
                <Field label="Date">
                  <input type="date" className={inputClass} value={d.date} onChange={(e) => setDay(i, "date", e.target.value)} />
                </Field>
                <Field label="Title" className="sm:col-span-3">
                  <input className={inputClass} value={d.title} onChange={(e) => setDay(i, "title", e.target.value)} />
                </Field>
                <Field label="Route / place" className="sm:col-span-2">
                  <input className={inputClass} value={d.route} onChange={(e) => setDay(i, "route", e.target.value)} />
                </Field>
                <Field label="Night stay">
                  <input className={inputClass} value={d.stay} onChange={(e) => setDay(i, "stay", e.target.value)} />
                </Field>
                <Field label="Meals">
                  <input className={inputClass} value={d.meals} onChange={(e) => setDay(i, "meals", e.target.value)} />
                </Field>
                <div className="sm:col-span-4 grid grid-cols-2 sm:grid-cols-4 gap-3 rounded-lg border border-dashed border-[#E2CFA6] p-3">
                  <p className="col-span-2 sm:col-span-4 text-sm font-semibold text-[#4E1010]">Train (optional — leave “From” empty if there&apos;s no train this day)</p>
                  {TRAIN_FIELDS.map(([k, label, type]) => (
                    <Field key={k} label={label}>
                      <input
                        type={type || "text"}
                        className={inputClass}
                        value={d.train?.[k] || ""}
                        onChange={(e) => setDay(i, "train", { ...d.train, [k]: e.target.value })}
                      />
                    </Field>
                  ))}
                </div>
                <div className="sm:col-span-4">
                  <LinesField
                    label="Darshan & activities"
                    rows={3}
                    value={d.highlights}
                    onChange={(v) => setDay(i, "highlights", v)}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </Card>

      <Card
        title="Holy places"
        actions={
          <Btn variant="outline" className="text-sm py-1.5" onClick={() => set("destinations", [...c.destinations, { name: "", text: "" }])}>
            + Add place
          </Btn>
        }
      >
        <div className="space-y-3">
          {c.destinations.map((d, i) => (
            <div key={i} className="grid sm:grid-cols-[200px_1fr_auto] gap-3 items-start">
              <input className={inputClass} value={d.name} placeholder="Place" onChange={(e) => setDest(i, "name", e.target.value)} />
              <textarea className={inputClass} rows={2} value={d.text} placeholder="About this place" onChange={(e) => setDest(i, "text", e.target.value)} />
              <Btn variant="ghost" className="text-sm text-red-700" onClick={() => set("destinations", c.destinations.filter((_, j) => j !== i))}>
                Remove
              </Btn>
            </div>
          ))}
        </div>
      </Card>

      <Card title="Lists">
        <div className="grid md:grid-cols-2 gap-4">
          <LinesField label="Included" value={c.inclusions} onChange={(v) => set("inclusions", v)} />
          <LinesField label="Not included" value={c.exclusions} onChange={(v) => set("exclusions", v)} />
          <LinesField label="What to carry" value={c.carry} onChange={(v) => set("carry", v)} />
          <LinesField label="Guidelines" value={c.guidelines} onChange={(v) => set("guidelines", v)} />
        </div>
      </Card>

      {saveBar}
    </div>
  );
}

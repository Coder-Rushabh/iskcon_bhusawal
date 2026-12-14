import React from "react";
import { Btn, Field, inputClass } from "./ui";

export const emptyPerson = () => ({ name: "", age: "", gender: "" });
const MAX_PEOPLE = 10;

/** Name / age / gender rows for everyone on one booking. */
export default function PeopleEditor({ people, onChange, firstLabel = "Name" }) {
  const setPerson = (i, k) => (e) => onChange(people.map((p, j) => (j === i ? { ...p, [k]: e.target.value } : p)));
  return (
    <div className="space-y-3">
      {people.map((p, i) => (
        <div key={i} className="grid grid-cols-12 gap-2 items-end rounded-xl bg-[#FBF4E6] p-3">
          <Field label={i === 0 ? firstLabel : `Person ${i + 1}`} className="col-span-12 sm:col-span-6">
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
            {people.length > 1 && (
              <button
                type="button"
                aria-label={`Remove person ${i + 1}`}
                onClick={() => onChange(people.filter((_, j) => j !== i))}
                className="h-10 w-10 rounded-lg text-red-700 hover:bg-red-50 text-xl"
              >
                ×
              </button>
            )}
          </div>
        </div>
      ))}
      {people.length < MAX_PEOPLE && (
        <Btn type="button" variant="ghost" onClick={() => onChange([...people, emptyPerson()])} className="text-sm">
          + Add another person
        </Btn>
      )}
    </div>
  );
}

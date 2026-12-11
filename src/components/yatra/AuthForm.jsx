import React, { useState } from "react";
import { Btn, ErrorText, Field, inputClass } from "./ui";

export default function AuthForm({ session, title = "Log in to register", subtitle }) {
  const [mode, setMode] = useState("signup"); // signup | login
  const [form, setForm] = useState({ name: "", mobile: "", password: "", city: "Bhusawal", acceptedTerms: false });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    if (mode === "signup" && !form.acceptedTerms) {
      setError("Please accept the Privacy Policy and Terms and Conditions to create an account.");
      return;
    }
    setBusy(true);
    try {
      if (mode === "signup") await session.signup(form);
      else await session.login({ mobile: form.mobile, password: form.password });
    } catch (err) {
      setError(err.message);
      if (err.status === 409) setMode("login");
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="bg-white rounded-2xl shadow-sm border border-[#E9D9B6] p-6 sm:p-8" noValidate>
      <h3 className="font-serif text-2xl text-[#4E1010]">{title}</h3>
      {subtitle && <p className="text-stone-600 mt-1 text-sm">{subtitle}</p>}

      <div className="mt-5 grid grid-cols-2 rounded-lg bg-[#FBF4E6] p-1 text-sm font-semibold" role="tablist">
        {[
          ["signup", "New here? Create account"],
          ["login", "I have an account"],
        ].map(([m, label]) => (
          <button
            key={m}
            type="button"
            role="tab"
            aria-selected={mode === m}
            onClick={() => {
              setMode(m);
              setError("");
            }}
            className={`rounded-md px-3 py-2 transition-colors ${mode === m ? "bg-[#7A1E1E] text-white" : "text-[#7A1E1E]"}`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="mt-5 grid gap-4">
        {mode === "signup" && (
          <Field label="Full name">
            <input className={inputClass} value={form.name} onChange={set("name")} autoComplete="name" required />
          </Field>
        )}
        <Field label="Mobile number" hint={mode === "signup" ? "Your confirmation will be sent to this number." : undefined}>
          <input
            className={inputClass}
            type="tel"
            inputMode="numeric"
            value={form.mobile}
            onChange={set("mobile")}
            autoComplete="tel"
            placeholder="10-digit mobile"
            required
          />
        </Field>
        <Field label="Password" hint={mode === "signup" ? "At least 6 characters." : "Forgot it? Ask your counsellor to reset it."}>
          <input
            className={inputClass}
            type="password"
            value={form.password}
            onChange={set("password")}
            autoComplete={mode === "signup" ? "new-password" : "current-password"}
            required
          />
        </Field>
        {mode === "signup" && (
          <Field label="City">
            <input className={inputClass} value={form.city} onChange={set("city")} autoComplete="address-level2" />
          </Field>
        )}
        {mode === "signup" && (
          <label className="flex items-start gap-3 text-sm text-stone-700">
            <input
              type="checkbox"
              className="mt-0.5 h-5 w-5 shrink-0 accent-[#7A1E1E]"
              checked={form.acceptedTerms}
              onChange={(e) => setForm((f) => ({ ...f, acceptedTerms: e.target.checked }))}
              required
            />
            <span>
              I am 18 or older (or my parent or guardian is registering for me), and I agree to the{" "}
              <a href="/privacy-policy" target="_blank" rel="noopener" className="text-[#7A1E1E] underline">
                Privacy Policy
              </a>{" "}
              and{" "}
              <a href="/terms-n-conditions" target="_blank" rel="noopener" className="text-[#7A1E1E] underline">
                Terms and Conditions
              </a>
              .
            </span>
          </label>
        )}
        <ErrorText>{error}</ErrorText>
        <Btn type="submit" disabled={busy} className="w-full py-3">
          {busy ? "Please wait…" : mode === "signup" ? "Create account" : "Log in"}
        </Btn>
      </div>
    </form>
  );
}

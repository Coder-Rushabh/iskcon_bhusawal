import React, { useEffect, useState } from "react";
import { DEFAULT_YATRA } from "../../data/jaipurYatra";
import { API_URL, fetchYatra } from "../../lib/yatraApi";

// Palette taken from the Jaipur Yatra poster.
export const C = {
  maroon: "#7A1E1E",
  maroonDark: "#4E1010",
  green: "#14463F",
  gold: "#C9A24B",
  goldLight: "#F1DFA8",
  cream: "#FBF4E6",
  ink: "#2A1206",
};

export const inputClass =
  "w-full rounded-lg border border-[#E2CFA6] bg-white px-3.5 py-2.5 text-[#2A1206] outline-none focus:border-[#7A1E1E] focus:ring-2 focus:ring-[#7A1E1E]/15 disabled:bg-stone-100";

export function Field({ label, hint, className = "", children }) {
  return (
    <label className={`block ${className}`}>
      <span className="block text-sm font-semibold text-[#4E1010] mb-1">{label}</span>
      {children}
      {hint && <span className="block text-xs text-stone-500 mt-1">{hint}</span>}
    </label>
  );
}

const variants = {
  primary: "bg-[#7A1E1E] text-white hover:bg-[#4E1010]",
  green: "bg-[#14463F] text-white hover:bg-[#0D302B]",
  gold: "bg-[#C9A24B] text-[#2A1206] hover:bg-[#B58E3A]",
  outline: "border border-[#7A1E1E] text-[#7A1E1E] hover:bg-[#7A1E1E]/5",
  ghost: "text-[#7A1E1E] hover:bg-[#7A1E1E]/5",
};

export function Btn({ variant = "primary", className = "", as: Tag = "button", ...props }) {
  return (
    <Tag
      className={`inline-flex items-center justify-center gap-2 rounded-lg px-5 py-2.5 font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${variants[variant]} ${className}`}
      {...props}
    />
  );
}

export function ErrorText({ children }) {
  if (!children) return null;
  return (
    <p role="alert" className="text-sm font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
      {children}
    </p>
  );
}

export function Ornament({ className = "" }) {
  return (
    <div className={`flex items-center justify-center gap-3 ${className}`} aria-hidden="true">
      <span className="h-px w-12 bg-[#C9A24B]" />
      <span className="text-[#C9A24B] text-lg">❖</span>
      <span className="h-px w-12 bg-[#C9A24B]" />
    </div>
  );
}

export function SectionTitle({ kicker, title, light = false }) {
  return (
    <div className="text-center mb-10">
      {kicker && (
        <p className={`text-xs font-semibold tracking-[0.3em] uppercase ${light ? "text-[#F1DFA8]" : "text-[#14463F]"}`}>
          {kicker}
        </p>
      )}
      <h2 className={`font-serif text-3xl sm:text-4xl mt-2 ${light ? "text-white" : "text-[#4E1010]"}`}>{title}</h2>
      <Ornament className="mt-4" />
    </div>
  );
}

/** Yatra details from the API, or the bundled defaults until a counsellor saves them. */
export function useYatraConfig(id) {
  const [state, setState] = useState({ config: DEFAULT_YATRA, saved: false, loading: Boolean(API_URL), error: "" });
  useEffect(() => {
    if (!API_URL) return;
    let alive = true;
    fetchYatra(id)
      .then(({ config }) => alive && setState({ config: { ...DEFAULT_YATRA, ...(config || {}) }, saved: Boolean(config), loading: false, error: "" }))
      .catch((err) => alive && setState((s) => ({ ...s, loading: false, error: err.message })));
    return () => {
      alive = false;
    };
  }, [id]);
  return [state, (config) => setState((s) => ({ ...s, config, saved: true }))];
}

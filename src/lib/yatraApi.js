import { useCallback, useEffect, useState } from "react";

export const API_URL = (import.meta.env.VITE_YATRA_API_URL || "").replace(/\/+$/, "");
const STORAGE_KEY = "yatra_session";

function loadSession() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || null;
  } catch {
    return null;
  }
}

async function request(path, { method = "GET", body, token } = {}) {
  if (!API_URL) throw new Error("Online registration is not set up yet. Please contact us on WhatsApp.");
  let res;
  try {
    res = await fetch(`${API_URL}${path}`, {
      method,
      headers: {
        ...(body ? { "Content-Type": "application/json" } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error("Could not reach the server. Please check your internet connection.");
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || `Request failed (${res.status})`);
    err.status = res.status;
    throw err;
  }
  return data;
}

/** Login state shared by the yatra page and the admin page (kept in localStorage). */
export function useYatraSession() {
  const [session, setSession] = useState(loadSession);

  const save = useCallback((s) => {
    if (s) localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
    else localStorage.removeItem(STORAGE_KEY);
    setSession(s);
  }, []);

  const call = useCallback(
    async (path, opts = {}) => {
      try {
        return await request(path, { ...opts, token: session?.token });
      } catch (err) {
        if (err.status === 401 && session) save(null);
        throw err;
      }
    },
    [session, save]
  );

  // Refresh the stored user (role may have changed since last visit).
  const token = session?.token;
  useEffect(() => {
    if (!token) return;
    request("/me", { token })
      .then(({ user }) => save({ token, user }))
      .catch((err) => err.status === 401 && save(null));
  }, [token, save]);

  return {
    user: session?.user || null,
    call,
    signup: async (form) => save(await request("/auth/signup", { method: "POST", body: form })),
    login: async (form) => save(await request("/auth/login", { method: "POST", body: form })),
    logout: () => save(null),
  };
}

export const fetchYatra = (id) => request(`/yatras/${id}`);
export const fetchCounsellors = () => request("/counsellors");

import { create } from "zustand";

const KEY = "fauran_customer_session";

function read(storage) {
  try {
    return JSON.parse(storage.getItem(KEY)) || {};
  } catch {
    return {};
  }
}

/** The access token stays in this tab only (sessionStorage). localStorage keeps just who signed in. */
function save({ token, user }) {
  sessionStorage.setItem(KEY, JSON.stringify({ token }));
  localStorage.setItem(KEY, JSON.stringify({ user }));
}

const remembered = read(localStorage);
// sessions saved by an older version kept the token in localStorage: take it out
if (remembered.token) localStorage.setItem(KEY, JSON.stringify({ user: remembered.user }));

/** Access token + user. The refresh token lives in an httpOnly cookie set by the backend. */
export const useAuth = create((set, get) => ({
  token: read(sessionStorage).token || null,
  user: remembered.user || null,
  setSession: ({ accessToken, user }) => {
    const next = { token: accessToken, user: user ?? get().user };
    save(next);
    set(next);
  },
  setToken: (token) => {
    save({ token, user: get().user });
    set({ token });
  },
  clear: () => {
    sessionStorage.removeItem(KEY);
    localStorage.removeItem(KEY);
    set({ token: null, user: null });
  },
}));

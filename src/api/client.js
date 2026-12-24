import axios from "axios";
import { useAuth } from "../store/auth.js";

const BASE_URL = import.meta.env.VITE_API_URL;
if (!BASE_URL) console.error("VITE_API_URL is not set. Copy .env.example to .env");

const client = axios.create({ baseURL: BASE_URL, withCredentials: true });

client.interceptors.request.use((config) => {
  const token = useAuth.getState().token;
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// One refresh at a time; other 401s wait for it (same pattern as the admin portal).
let refreshing = null;

client.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config;
    const is401 = error.response?.status === 401;
    if (!is401 || !original || original._retry || original.url?.includes("/auth/")) return Promise.reject(error);

    original._retry = true;
    try {
      refreshing ||= client.post("/auth/refresh-token").finally(() => (refreshing = null));
      const { data } = await refreshing;
      useAuth.getState().setToken(data.data.accessToken);
      original.headers.Authorization = `Bearer ${data.data.accessToken}`;
      return client(original);
    } catch (refreshError) {
      useAuth.getState().clear();
      return Promise.reject(refreshError);
    }
  }
);

/**
 * A new tab or a reopened browser has no access token. If someone was signed in, ask for a new one with the
 * refresh cookie. Where the cookie is not sent (web and API on different sites) they sign in again.
 */
export async function restoreSession() {
  const { token, user, setToken, clear } = useAuth.getState();
  if (token || !user) return;
  try {
    const { data } = await client.post("/auth/refresh-token", undefined, { timeout: 8000 });
    setToken(data.data.accessToken);
  } catch (err) {
    if (err.response?.status === 401 || err.response?.status === 403) clear();
  }
}

/** Unwraps the { success, message, data } envelope. */
export const unwrap = (res) => res.data.data;

export default client;

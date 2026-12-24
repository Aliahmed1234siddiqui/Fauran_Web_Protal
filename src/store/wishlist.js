import { create } from "zustand";
import { useAuth } from "./auth.js";
import { useRequireLogin } from "../hooks/useShop.js";

const KEY = "fauran_wishlist";

function load() {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || {};
  } catch {
    return {};
  }
}

/**
 * Liked products, kept in this browser (the backend has no wishlist yet).
 * Stored as { [userKey]: [productId, ...] } so two accounts on one browser do not share likes.
 */
const useWishlistStore = create((set, get) => ({
  byUser: load(),
  toggle: (userKey, productId) => {
    const current = get().byUser[userKey] || [];
    const next = current.includes(productId) ? current.filter((id) => id !== productId) : [productId, ...current];
    const byUser = { ...get().byUser, [userKey]: next };
    try {
      localStorage.setItem(KEY, JSON.stringify(byUser));
    } catch {
      /* storage can be blocked; likes then last for this visit only */
    }
    set({ byUser });
  },
}));

const EMPTY = [];

/** { ids, count, has(id), toggle(id) } for the signed-in customer (toggle asks a guest to sign in). */
export function useWishlist() {
  const user = useAuth((s) => s.user);
  const userKey = user?.email || user?._id || user?.id || "guest";
  const ids = useWishlistStore((s) => s.byUser[userKey]) || EMPTY;
  const toggleFor = useWishlistStore((s) => s.toggle);
  const requireLogin = useRequireLogin();
  // likes belong to an account, so a guest is sent to sign in first
  return { ids, count: ids.length, has: (id) => ids.includes(id), toggle: (id) => requireLogin() && toggleFor(userKey, id) };
}

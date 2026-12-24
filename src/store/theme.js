import { create } from "zustand";

const KEY = "fauran_theme";

/** "light" | "dark". index.html already stamped data-theme before first paint. */
export const useTheme = create((set, get) => ({
  theme: document.documentElement.dataset.theme === "dark" ? "dark" : "light",
  toggle: () => {
    const next = get().theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem(KEY, next);
    } catch {
      /* storage can be blocked */
    }
    set({ theme: next });
  },
}));

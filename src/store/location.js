import { create } from "zustand";

const KEY = "fauran_location";

function load() {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || null;
  } catch {
    return null;
  }
}

/**
 * The delivery location a guest picked (Blinkit style): { label, area, lat, lng }.
 * Signed-in customers use their default address instead (the server decides their store).
 * `modalOpen` drives the "Choose your location" dialog.
 */
export const useLocationPref = create((set) => ({
  place: load(),
  modalOpen: false,
  setPlace: (place) => {
    try {
      localStorage.setItem(KEY, JSON.stringify(place));
    } catch {
      /* storage can be blocked */
    }
    set({ place, modalOpen: false });
  },
  clearPlace: () => {
    try {
      localStorage.removeItem(KEY);
    } catch {
      /* ignore */
    }
    set({ place: null });
  },
  openModal: () => set({ modalOpen: true }),
  closeModal: () => set({ modalOpen: false }),
}));

/** Straight-line distance in km between two { lat, lng } points. */
export function distanceKm(a, b) {
  const rad = (d) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(h));
}

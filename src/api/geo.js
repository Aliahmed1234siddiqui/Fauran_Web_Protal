// Place search for guests (no account yet, so the backend maps routes are not open to them).
// Uses OpenStreetMap Nominatim, restricted to Pakistan. Only what the visitor typed, or the coordinates they chose to share, is sent.
const BASE = "https://nominatim.openstreetmap.org";

const shorten = (r) => {
  const a = r.address || {};
  const area = a.neighbourhood || a.suburb || a.quarter || a.city_district || a.road || a.village || a.town || a.city || "";
  const city = a.city || a.town || a.county || a.state_district || "";
  return { area, label: [area, city].filter(Boolean).join(", ") || String(r.display_name || "").split(",").slice(0, 2).join(",") };
};

/** Text -> up to 5 places [{ label, area, lat, lng, full }] */
export async function searchPlaces(text, signal) {
  const q = text.trim();
  if (q.length < 3) return [];
  const res = await fetch(`${BASE}/search?format=jsonv2&addressdetails=1&countrycodes=pk&limit=5&q=${encodeURIComponent(q)}`, { signal, headers: { Accept: "application/json" } });
  if (!res.ok) throw new Error("Place search is unavailable right now");
  const rows = await res.json();
  return rows.map((r) => ({ ...shorten(r), lat: Number(r.lat), lng: Number(r.lon), full: r.display_name }));
}

/** Coordinates -> { label, area, lat, lng } */
export async function reversePlace(lat, lng, signal) {
  try {
    const res = await fetch(`${BASE}/reverse?format=jsonv2&addressdetails=1&zoom=16&lat=${lat}&lon=${lng}`, { signal, headers: { Accept: "application/json" } });
    if (!res.ok) throw new Error("reverse failed");
    const r = await res.json();
    return { ...shorten(r), lat, lng };
  } catch {
    return { label: "Current location", area: "Current location", lat, lng };
  }
}

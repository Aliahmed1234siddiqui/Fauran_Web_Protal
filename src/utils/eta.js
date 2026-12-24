/** Rough delivery estimate in minutes from the road distance (the real ETA is worked out when the order is placed). */
export function estimateMinutes(km) {
  if (km == null) return 12;
  return Math.min(45, Math.max(8, Math.round(6 + km * 4)));
}

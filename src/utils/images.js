const API_ORIGIN = (import.meta.env?.VITE_API_URL || "").replace(/\/api\/?$/, "");

/**
 * Product image URL. Cloudinary images are resized by the CDN (width in px);
 * old relative /uploads paths are served by the backend. Returns null when there is no image.
 */
export function imageUrl(product, width = 400) {
  const raw = product?.images?.[0];
  if (!raw) return null;
  if (raw.startsWith("/")) return `${API_ORIGIN}${raw}`;
  if (raw.includes("res.cloudinary.com") && raw.includes("/upload/")) {
    return raw.replace("/upload/", `/upload/w_${width},c_limit,q_auto,f_auto/`);
  }
  return raw;
}

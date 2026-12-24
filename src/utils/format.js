/** Rs 1,250 (no decimals unless the amount has paisa). */
export function formatPKR(amount) {
  const n = Number(amount);
  if (!Number.isFinite(n)) return "Rs 0";
  const hasPaisa = Math.round(n * 100) % 100 !== 0;
  return `Rs ${n.toLocaleString("en-US", {
    minimumFractionDigits: hasPaisa ? 2 : 0,
    maximumFractionDigits: 2,
  })}`;
}

export function formatDateTime(value) {
  if (!value) return "-";
  return new Date(value).toLocaleString("en-PK", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });
}

/** Percent off, or 0 when there is no real discount. */
export function discountPercent(product) {
  const { price, discountPrice } = product;
  if (!discountPrice || discountPrice >= price) return 0;
  return Math.round(((price - discountPrice) / price) * 100);
}

/** The price the server charges: discountPrice || price. */
export const effectivePrice = (product) => product.discountPrice || product.price;

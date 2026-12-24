/**
 * One-vendor cart rule. The server enforces it too; this lets the UI ask the customer first.
 * cart: server cart (or null) with cart.vendor; productVendorId is the vendor _id of a product.
 */
export function cartVendorId(cart) {
  if (!cart?.items?.length) return null;
  return String(cart.vendor?._id || cart.vendor || "") || null;
}

/** true when adding this product would mix two vendors in one cart */
export function conflictsWithCart(cart, productVendorId) {
  const current = cartVendorId(cart);
  if (!current || !productVendorId) return false;
  return current !== String(productVendorId);
}

/** Largest quantity the customer can still add: stock not yet in the cart, and never past the maximum order. */
export function maxAddable(product, cart) {
  const inCart = cart?.items?.find((i) => String(i.product?._id || i.product) === String(product._id))?.quantity || 0;
  const price = product.discountPrice || product.price;
  const room = cart?.maxOrderAmount && price ? Math.floor((cart.maxOrderAmount - cart.subtotal) / price) : Infinity;
  return Math.max(0, Math.min((product.stock || 0) - inCart, room));
}

/** Highest quantity the + button may reach for a cart line: the stock, and never past the maximum order. */
export function maxLineQuantity(cart, line, stock) {
  const room = cart?.maxOrderAmount && line?.price ? Math.floor(Math.max(0, cart.maxOrderAmount - cart.subtotal) / line.price) : Infinity;
  return Math.max(line.quantity, Math.min(stock ?? line.quantity, line.quantity + room));
}

import client, { unwrap } from "./client.js";
import { distanceKm } from "../store/location.js";
import { normalizeCatalog } from "../utils/catalog.js";

// ----- store and catalog -----
/** { address, store, reason, attribution } - the store fixed to my default address */
export const getMyStore = () => client.get("/customer/store").then(unwrap);
/** { store, reason, categories:[{ _id, name, productCount, products[] }] } - in-stock items of my store */
export const getCatalog = () => client.get("/customer/store/catalog", { params: { inStock: true } }).then(unwrap).then(normalizeCatalog);

/**
 * Before login: the public product list (GET /products/search), shaped like the signed-in catalog.
 * Guests are shown the store that lists the most products, so the 3D store and the website look the same as for a customer.
 */
export async function getPublicCatalog(place) {
  const list = await client.get("/products/search", { params: { limit: 500, sort: "name" } }).then(unwrap);
  const products = (list || []).filter((p) => p.vendor && p.category);

  const perVendor = new Map();
  const vendors = new Map();
  for (const p of products) {
    const id = String(p.vendor._id);
    perVendor.set(id, (perVendor.get(id) || 0) + 1);
    vendors.set(id, p.vendor);
  }

  // The guest picked a location: show the NEAREST store (straight-line distance to the store's saved position).
  // No location, or stores without coordinates: the store with the most products.
  let topId = [...perVendor.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
  const distances = new Map();
  if (place?.lat != null) {
    for (const [id, v] of vendors) {
      const at = v.storeAddress;
      if (at?.lat != null && at?.lng != null) distances.set(id, distanceKm(place, at));
    }
    const nearest = [...distances.entries()].sort((a, b) => a[1] - b[1])[0]?.[0];
    if (nearest) topId = nearest;
  }

  const shown = products.filter((p) => String(p.vendor._id) === topId);
  if (!shown.length) return { store: null, reason: "empty", categories: [] };

  const km = distances.get(topId);
  const store = { ...shown[0].vendor, distanceKm: km != null ? Math.round(km * 10) / 10 : null };
  const byCategory = new Map();
  for (const p of shown) {
    const key = String(p.category._id);
    if (!byCategory.has(key)) byCategory.set(key, { _id: key, name: p.category.name, products: [] });
    byCategory.get(key).products.push({ ...p, category: key, vendor: String(p.vendor._id) });
  }
  const categories = [...byCategory.values()].sort((a, b) => a.name.localeCompare(b.name)).map((c) => ({ ...c, productCount: c.products.length }));
  return { store, reason: null, categories };
}

// ----- cart (the server is the source of truth for prices) -----
export const getCart = () => client.get("/customer/cart").then((res) => unwrap(res)[0] || null);
export const addToCart = (productId, quantity = 1) => client.post("/customer/cart", { productId, quantity }).then(unwrap);
export const updateCartItem = (itemId, quantity) => client.put(`/customer/cart/${itemId}`, { quantity }).then(unwrap);
export const removeCartItem = (itemId) => client.delete(`/customer/cart/${itemId}`).then(unwrap);

// ----- addresses -----
export const getAddresses = () => client.get("/customer/addresses").then(unwrap);
export const addAddress = (body) => client.post("/customer/addresses", body).then(unwrap);
export const setDefaultAddress = (id) => client.patch(`/customer/addresses/${id}/default`).then(unwrap);
export const deleteAddress = (id) => client.delete(`/customer/addresses/${id}`).then(unwrap);

// ----- orders and payment -----
export const placeOrder = (addressId, paymentMethod) => client.post("/customer/orders", { addressId, paymentMethod }).then(unwrap);
export const getOrders = () => client.get("/customer/orders").then(unwrap);
/** { order, liveEta } */
export const trackOrder = (id) => client.get(`/customer/orders/${id}/track`).then(unwrap);
export const cancelOrder = (id, reason) => client.patch(`/customer/orders/${id}/cancel`, { reason }).then(unwrap);
export const createPaymentIntent = (orderId) => client.post("/payments/create-intent", { orderId }).then(unwrap);

// ----- maps (signed-in customers) -----
/** [{ lat, lng, formattedAddress, addressLine1, city, ... }] */
export const autocompleteAddress = (text, near) => client.get("/maps/autocomplete", { params: { text, lat: near?.lat, lng: near?.lng } }).then((res) => unwrap(res).results || []);
export const reverseAddress = (lat, lng) => client.get("/maps/reverse", { params: { lat, lng } }).then((res) => unwrap(res).place);

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocation, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import * as shop from "../api/shop.js";
import { useAuth } from "../store/auth.js";
import { useLocationPref } from "../store/location.js";
import { errorMessage } from "../utils/errors.js";

export const useLoggedIn = () => !!useAuth((s) => s.token);

/**
 * Signed in: the store of my default address. Guest: the store the public catalog shows
 * (no address yet, so no delivery distance).
 */
export const useMyStore = () => {
  const loggedIn = useLoggedIn();
  const place = useLocationPref((s) => s.place);
  return useQuery({
    queryKey: loggedIn ? ["store", "me"] : ["store", "guest", place?.lat ?? null, place?.lng ?? null],
    queryFn: loggedIn
      ? shop.getMyStore
      : async () => {
          const { store } = await shop.getPublicCatalog(place);
          return { address: place ? { label: place.label } : null, store, reason: store ? null : "empty" };
        },
    staleTime: loggedIn ? 0 : 60_000,
  });
};

/** The catalog is re-fetched every minute so stock and price changes show up without reloading. Guests get the public one (nearest store to their chosen location). */
export const useCatalog = () => {
  const loggedIn = useLoggedIn();
  const place = useLocationPref((s) => s.place);
  return useQuery({
    queryKey: loggedIn ? ["catalog", "me"] : ["catalog", "guest", place?.lat ?? null, place?.lng ?? null],
    queryFn: loggedIn ? shop.getCatalog : () => shop.getPublicCatalog(place),
    staleTime: 30_000,
    refetchInterval: 60_000,
  });
};

export const useCart = () => useQuery({ queryKey: ["cart"], queryFn: shop.getCart, enabled: useLoggedIn() });
export const useAddresses = () => useQuery({ queryKey: ["addresses"], queryFn: shop.getAddresses, enabled: useLoggedIn() });

/**
 * requireLogin(pendingAdd?) -> true when signed in. Otherwise it sends the visitor to /login
 * and remembers where they were (and what they wanted to add) so it carries on after sign-in.
 */
export function useRequireLogin() {
  const loggedIn = useLoggedIn();
  const navigate = useNavigate();
  const location = useLocation();
  return (pendingAdd) => {
    if (loggedIn) return true;
    toast("Please sign in to add items to your cart");
    navigate("/login", { state: { from: location.pathname + location.search, pendingAdd } });
    return false;
  };
}

const CART_KEY = ["cart"];
const pid = (item) => String(item.product?._id || item.product);
const subtotalOf = (items) => items.reduce((n, i) => n + i.price * i.quantity, 0);

/**
 * Cart changes show on screen at once (optimistic), then the server answer replaces them.
 * Before: every tap waited for the change AND a full cart reload (two slow round trips).
 * Now: one request per tap, and the reply already carries the new totals, so no reload is needed.
 * If the server refuses (stock, max order) the screen goes back to what it was and the reason is shown.
 *
 * Guests cannot change a cart: the call sends them to the login page instead (and remembers an add).
 *
 * @param fn        (vars) => request promise
 * @param optimistic (cart, vars, catalog) => the cart as it will look
 */
function useCartMutation(fn, optimistic, successMessage) {
  const qc = useQueryClient();
  const requireLogin = useRequireLogin();
  const mutation = useMutation({
    mutationKey: CART_KEY,
    mutationFn: fn,
    onMutate: async (vars) => {
      await qc.cancelQueries({ queryKey: CART_KEY });
      const previous = qc.getQueryData(CART_KEY);
      const next = optimistic(previous, vars, qc.getQueryData(["catalog", "me"]));
      if (next) qc.setQueryData(CART_KEY, next);
      return { previous };
    },
    onSuccess: (server) => {
      // with several taps in flight, only the last reply is applied (it holds everything before it)
      if (qc.isMutating({ mutationKey: CART_KEY }) > 1) return;
      qc.setQueryData(CART_KEY, (old) => {
        const { items = [], ...totals } = server || {};
        if (!items.length) return null;
        return {
          ...old,
          ...totals,
          vendor: old?.vendor || totals.vendor,
          // keep the product details (image, unit, stock) the cart already has; take ids, quantity and price from the server
          items: items.map((line) => {
            const before = old?.items?.find((i) => pid(i) === pid(line));
            return { ...line, product: before && typeof before.product === "object" ? before.product : line.product };
          }),
        };
      });
      if (successMessage) toast.success(successMessage);
    },
    onError: (err, _vars, ctx) => {
      qc.setQueryData(CART_KEY, ctx?.previous ?? null);
      qc.invalidateQueries({ queryKey: CART_KEY }); // make sure we show the real cart
      toast.error(errorMessage(err));
    },
  });

  // the login gate: same shape as a normal mutation, so callers do not change
  const guard = (run) => (vars, options) => {
    if (!requireLogin(vars?.productId ? { productId: vars.productId, quantity: vars.quantity || 1 } : undefined)) return undefined;
    return run(vars, options);
  };
  return { ...mutation, mutate: guard(mutation.mutate), mutateAsync: guard(mutation.mutateAsync) };
}

const withItems = (cart, items) => ({ ...(cart || {}), items, subtotal: subtotalOf(items) });

export const useAddToCart = ({ silent = false } = {}) =>
  useCartMutation(
    ({ productId, quantity }) => shop.addToCart(productId, quantity),
    (cart, { productId, quantity }, catalog) => {
      const items = [...(cart?.items || [])];
      const at = items.findIndex((i) => pid(i) === productId);
      if (at >= 0) items[at] = { ...items[at], quantity: items[at].quantity + quantity };
      else {
        const product = flattenCatalog(catalog).find((p) => p._id === productId) || { _id: productId };
        items.push({ _id: `pending-${productId}`, product, name: product.name, quantity, price: product.discountPrice || product.price || 0 });
      }
      return withItems(cart, items);
    },
    silent ? null : "Added to your cart"
  );

export const useUpdateCartItem = () =>
  useCartMutation(
    ({ itemId, quantity }) => shop.updateCartItem(itemId, quantity),
    (cart, { itemId, quantity }) => cart && withItems(cart, cart.items.map((i) => (i._id === itemId ? { ...i, quantity } : i)))
  );

export const useRemoveCartItem = () =>
  useCartMutation(
    (itemId) => shop.removeCartItem(itemId),
    (cart, itemId) => cart && withItems(cart, cart.items.filter((i) => i._id !== itemId))
  );

/** Flat list of every product with its category name attached. */
export function flattenCatalog(catalog) {
  return (catalog?.categories || []).flatMap((c) => c.products.map((p) => ({ ...p, categoryName: c.name })));
}

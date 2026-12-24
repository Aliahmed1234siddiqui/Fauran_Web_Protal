import { create } from "zustand";

/** Cart drawer, the open product card, the "added to cart" prompt, the header search text and the header mode. */
export const useUi = create((set) => ({
  cartOpen: false,
  selectedProduct: null,
  added: null, // { product, quantity, at } - shows the Checkout prompt
  query: "", // header search text (the Website View shows the results)
  compactHeader: false, // true while the 3D store is open: the header shrinks to one row
  openCart: () => set({ cartOpen: true, added: null }),
  closeCart: () => set({ cartOpen: false }),
  openProduct: (selectedProduct) => set({ selectedProduct, added: null }),
  closeProduct: () => set({ selectedProduct: null }),
  showAdded: (product, quantity) => set({ added: { product, quantity, at: Date.now() } }),
  dismissAdded: () => set({ added: null }),
  setQuery: (query) => set({ query }),
  setCompactHeader: (compactHeader) => set({ compactHeader }),
}));

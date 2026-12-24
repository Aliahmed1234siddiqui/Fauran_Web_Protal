import { ShoppingCart } from "lucide-react";
import { useCart } from "../../hooks/useShop.js";
import { useUi } from "../../store/ui.js";
import { formatPKR } from "../../utils/format.js";

/** Cart button fixed to the bottom-right corner of every page: always in the same place, shows the item count and total. */
export default function CartBar() {
  const { data: cart } = useCart();
  const openCart = useUi((s) => s.openCart);
  const cartOpen = useUi((s) => s.cartOpen);
  const count = (cart?.items || []).reduce((n, i) => n + i.quantity, 0);
  if (cartOpen) return null;
  return (
    <button data-cart-button onClick={openCart} className="fixed bottom-[calc(var(--bottom)+16px)] right-4 z-30 flex items-center gap-3 rounded-full bg-brand-solid py-2.5 pl-3 pr-5 text-white shadow-[0_14px_34px_-10px_rgba(9,90,81,.75)] transition hover:-translate-y-0.5 hover:brightness-110 active:scale-95 sm:right-7" aria-label={`Open cart, ${count} items`}>
      <span className="relative grid h-10 w-10 place-items-center rounded-full bg-white/20">
        <ShoppingCart size={20} aria-hidden />
        {count > 0 && <span key={count} className="absolute -right-1 -top-1 grid h-5 min-w-5 animate-[badge_.35s_ease-out] place-items-center rounded-full bg-brand-amber px-1 text-[11px] font-bold text-[#5a2410]">{count}</span>}
      </span>
      <span className="text-left leading-tight">
        <span className="block text-[11px] font-semibold text-white/80">{count ? `${count} item${count === 1 ? "" : "s"}` : "Your cart"}</span>
        <span className="block text-sm font-extrabold">{count ? formatPKR(cart.subtotal) : "Empty"}</span>
      </span>
    </button>
  );
}

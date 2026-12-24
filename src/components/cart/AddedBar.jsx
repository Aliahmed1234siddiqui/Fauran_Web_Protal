import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { CheckCircle2, ShoppingBag, X } from "lucide-react";
import { useUi } from "../../store/ui.js";
import { useCart } from "../../hooks/useShop.js";
import { formatPKR } from "../../utils/format.js";
import ProductImage from "../common/ProductImage.jsx";

/** Appears after "Add to cart": go straight to checkout, view the cart, or keep shopping. */
export default function AddedBar() {
  const added = useUi((s) => s.added);
  const dismiss = useUi((s) => s.dismissAdded);
  const openCart = useUi((s) => s.openCart);
  const { data: cart } = useCart();
  const navigate = useNavigate();

  useEffect(() => {
    if (!added) return undefined;
    const id = setTimeout(dismiss, 9000);
    return () => clearTimeout(id);
  }, [added, dismiss]);

  if (!added) return null;
  const count = (cart?.items || []).reduce((n, i) => n + i.quantity, 0);

  return (
    <div role="status" className="fixed inset-x-3 bottom-4 z-[60] mx-auto w-auto max-w-xl animate-[rise_.35s_ease-out] overflow-hidden rounded-2xl bg-card shadow-[0_12px_40px_rgba(11,61,46,.35)] ring-1 ring-brand/20">
      <div className="flex items-center gap-2 bg-brand-solid px-4 py-1.5 text-xs font-semibold text-white">
        <CheckCircle2 className="h-4 w-4" aria-hidden /> Fauran Mart - added to your cart
        <button onClick={dismiss} className="ml-auto rounded p-0.5 hover:bg-white/20" aria-label="Dismiss"><X className="h-4 w-4" /></button>
      </div>
      <div className="flex flex-wrap items-center gap-3 p-3">
        <ProductImage product={added.product} width={120} className="h-14 w-14 shrink-0 rounded-xl bg-brand-surface" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">{added.quantity} x {added.product.name}</p>
          <p className="text-xs text-ink-2">
            {count} item{count === 1 ? "" : "s"} in cart{cart ? ` - ${formatPKR(cart.subtotal)}` : ""}
          </p>
        </div>
        <div className="flex w-full gap-2 sm:w-auto">
          <button className="btn-ghost flex-1 sm:flex-none" onClick={dismiss}>Keep shopping</button>
          <button className="btn-ghost flex-1 sm:flex-none" onClick={openCart}><ShoppingBag className="h-4 w-4" aria-hidden /> View cart</button>
          <button className="btn-amber flex-1 sm:flex-none" onClick={() => { dismiss(); navigate("/checkout"); }}>Checkout</button>
        </div>
      </div>
    </div>
  );
}

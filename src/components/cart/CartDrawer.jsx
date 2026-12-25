import { useEffect, useMemo } from "react";
import { Link, useLocation } from "react-router-dom";
import { ArrowRight, PackageCheck, Plus, ShoppingBag, Tag, Trash2, Truck, X } from "lucide-react";
import { useUi } from "../../store/ui.js";
import { flattenCatalog, useAddToCart, useCart, useCatalog, useLoggedIn, useMyStore, useRemoveCartItem, useUpdateCartItem } from "../../hooks/useShop.js";
import { discountPercent, effectivePrice, formatPKR } from "../../utils/format.js";
import { maxLineQuantity } from "../../utils/cartRules.js";
import ProductImage from "../common/ProductImage.jsx";
import QuantityStepper from "../common/QuantityStepper.jsx";
import { Spinner } from "../common/States.jsx";

function Progress({ icon: Icon, done, label, value, max }) {
  const pct = Math.min(100, Math.round((value / max) * 100));
  return (
    <div>
      <p className={`mb-1 flex items-center gap-1.5 text-xs ${done ? "font-semibold text-brand" : "text-ink-2"}`}>
        <Icon className="h-3.5 w-3.5" aria-hidden /> {label}
      </p>
      <div className="h-1.5 overflow-hidden rounded-full bg-surface3" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={label}>
        <div className={`h-full rounded-full transition-all duration-500 ${done ? "bg-brand" : "bg-brand-amber"}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

function EmptyCart({ close }) {
  const loggedIn = useLoggedIn();
  const location = useLocation();
  if (!loggedIn) {
    return (
      <div className="grid h-full place-items-center px-6 text-center">
        <div>
          <div className="mx-auto mb-4 grid h-24 w-24 place-items-center rounded-full bg-brand-surface">
            <ShoppingBag className="h-11 w-11 text-brand" aria-hidden />
          </div>
          <h3 className="text-lg">Sign in to start your cart</h3>
          <p className="mx-auto mt-1 max-w-64 text-sm text-ink-2">You can look around freely. Sign in when you want to add items and check out.</p>
          <Link to="/login" state={{ from: location.pathname + location.search }} onClick={close} className="btn-primary mt-5">Sign in</Link>
          <p className="mt-3 text-sm text-ink-2">New here? <Link to="/register" onClick={close} className="font-bold text-brand">Create an account</Link></p>
        </div>
      </div>
    );
  }
  return (
    <div className="grid h-full place-items-center px-6 text-center">
      <div>
        <div className="mx-auto mb-4 grid h-24 w-24 place-items-center rounded-full bg-brand-surface">
          <ShoppingBag className="h-11 w-11 text-brand" aria-hidden />
        </div>
        <h3 className="text-lg">Your cart is empty</h3>
        <p className="mx-auto mt-1 max-w-56 text-sm text-ink-2">Walk the aisles and pick your favourites. They will be here.</p>
        <button className="btn-primary mt-5" onClick={close}>Start shopping</button>
      </div>
    </div>
  );
}

/** Quick adds from the same aisles as what is already in the cart. */
function Suggestions({ items }) {
  const { data: catalog } = useCatalog();
  const add = useAddToCart();
  const picks = useMemo(() => {
    const inCart = new Set(items.map((i) => String(i.product?._id || i.product)));
    const all = flattenCatalog(catalog);
    const categoryOf = new Map(all.map((p) => [p._id, String(p.category)]));
    const cats = new Set(items.map((i) => categoryOf.get(String(i.product?._id || i.product))));
    return all
      .filter((p) => p.stock > 0 && !inCart.has(p._id))
      .sort((a, b) => Number(cats.has(String(b.category))) - Number(cats.has(String(a.category))) || discountPercent(b) - discountPercent(a))
      .slice(0, 6);
  }, [catalog, items]);
  if (!picks.length) return null;
  return (
    <section className="mt-5" aria-label="You may also like">
      <h3 className="mb-2 text-sm">You may also like</h3>
      <ul className="-mx-4 flex gap-3 overflow-x-auto px-4 pb-1">
        {picks.map((p) => (
          <li key={p._id} className="w-28 shrink-0 rounded-xl bg-card p-2 ring-1 ring-line">
            <ProductImage product={p} width={160} className="mb-1 h-20 w-full rounded-lg" />
            <p className="line-clamp-2 h-8 text-xs font-semibold leading-tight">{p.name}</p>
            <div className="mt-1 flex items-center justify-between">
              <span className="text-xs font-bold text-brand-dark">{formatPKR(effectivePrice(p))}</span>
              <button onClick={() => add.mutate({ productId: p._id, quantity: 1 })} disabled={add.isPending} className="rounded-full bg-brand-solid p-1.5 text-white hover:bg-brand-dark" aria-label={`Add ${p.name} to cart`}>
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Prices shown here are always the server's cart prices. */
export default function CartDrawer() {
  const open = useUi((s) => s.cartOpen);
  const close = useUi((s) => s.closeCart);
  const { data: cart, isLoading } = useCart();
  const { data: storeInfo } = useMyStore();
  const update = useUpdateCartItem();
  const remove = useRemoveCartItem();

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, close]);

  if (!open) return null;
  const items = cart?.items || [];
  const count = items.reduce((n, i) => n + i.quantity, 0);
  const savings = items.reduce((n, i) => n + Math.max(0, ((i.product?.price || i.price) - i.price) * i.quantity), 0);
  const overMax = cart && cart.subtotal > cart.maxOrderAmount;
  const closed = storeInfo?.store?.isOpen === false;
  const canCheckout = !!cart?.canCheckout && !closed;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-[2px]" onClick={close}>
      <aside role="dialog" aria-modal="true" aria-label="My cart" onClick={(e) => e.stopPropagation()} className="flex h-full w-full max-w-md animate-[slidein_.25s_ease-out] flex-col bg-brand-surface shadow-2xl">
        <header className="bg-hero px-4 py-3 text-white">
          <div className="flex items-start justify-between">
            <div>
              <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-brand-amber">
                <span className="grid h-5 w-5 place-items-center rounded bg-brand-amber text-[11px] text-[#5a2410]" aria-hidden>F</span> Fauran Mart
              </p>
              <h2 className="mt-0.5 flex items-center gap-2 text-xl !text-white">My Cart {count > 0 && <span className="rounded-full bg-white/20 px-2 py-0.5 text-sm">{count}</span>}</h2>
              {storeInfo?.store && <p className="text-xs text-white/75">Delivered by Fauran Mart</p>}
            </div>
            <button onClick={close} className="rounded-full p-2 hover:bg-white/15" aria-label="Close cart"><X className="h-5 w-5" /></button>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-4">
          {isLoading ? <Spinner /> : items.length === 0 ? <EmptyCart close={close} /> : (
            <>
              <div className="card mb-4 space-y-3 p-3">
                {cart.minOrderAmount > 0 && <Progress icon={PackageCheck} done={cart.subtotal >= cart.minOrderAmount} value={cart.subtotal} max={cart.minOrderAmount} label={cart.subtotal >= cart.minOrderAmount ? "Minimum order reached" : `Add ${formatPKR(cart.amountToMinimum)} more to check out`} />}
                {cart.freeDeliveryAbove > 0 && <Progress icon={Truck} done={cart.freeDelivery} value={cart.subtotal} max={cart.freeDeliveryAbove} label={cart.freeDelivery ? "You get free delivery" : `Add ${formatPKR(cart.amountToFreeDelivery)} more for free delivery`} />}
              </div>

              <ul className="space-y-3">
                {items.map((item) => {
                  const p = item.product;
                  const off = p ? discountPercent({ price: p.price, discountPrice: item.price < p.price ? item.price : null }) : 0;
                  return (
                    <li key={item._id} className="card flex gap-3 p-3">
                      <div className="relative shrink-0">
                        <ProductImage product={p || { name: item.name }} width={200} className="h-20 w-20 rounded-xl bg-brand-surface" />
                        {off > 0 && <span className="absolute -left-1 -top-1 rounded-full bg-danger px-1.5 py-0.5 text-[10px] font-bold text-white">-{off}%</span>}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <p className="line-clamp-2 text-sm font-semibold leading-tight">{item.name}</p>
                          <button onClick={() => remove.mutate(item._id)} className="rounded-full p-1 text-ink-3 hover:bg-danger/10 hover:text-danger" aria-label={`Remove ${item.name}`}><Trash2 className="h-4 w-4" /></button>
                        </div>
                        <p className="text-xs text-ink-2">{p?.unit} - {formatPKR(item.price)} each{off > 0 && <span className="ml-1 text-ink-3 line-through">{formatPKR(p.price)}</span>}</p>
                        <div className="mt-2 flex items-center justify-between">
                          <QuantityStepper value={item.quantity} max={maxLineQuantity(cart, item, p?.stock)} onChange={(quantity) => update.mutate({ itemId: item._id, quantity })} label={`Quantity of ${item.name}`} disabled={update.isPending} />
                          <span className="text-base font-bold text-brand-dark">{formatPKR(item.price * item.quantity)}</span>
                        </div>
                        {p && item.quantity >= p.stock && <p className="mt-1 text-xs text-warning">Only {p.stock} in stock</p>}
                      </div>
                    </li>
                  );
                })}
              </ul>
              <Suggestions items={items} />
            </>
          )}
        </div>

        {items.length > 0 && (
          <footer className="border-t bg-card p-4 shadow-[0_-8px_24px_rgba(11,61,46,.08)]">
            <dl className="space-y-1 text-sm">
              <div className="flex justify-between"><dt>Subtotal ({count} item{count === 1 ? "" : "s"})</dt><dd className="font-semibold">{formatPKR(cart.subtotal)}</dd></div>
              {savings > 0 && <div className="flex justify-between text-brand"><dt className="flex items-center gap-1"><Tag className="h-3.5 w-3.5" aria-hidden /> You save</dt><dd className="font-semibold">{formatPKR(savings)}</dd></div>}
              <div className="flex justify-between text-ink-2"><dt>Delivery</dt><dd>{cart.freeDelivery ? "Free" : storeInfo?.store?.deliveryFee != null ? formatPKR(storeInfo.store.deliveryFee) : "Worked out at checkout"}</dd></div>
            </dl>
            {overMax && <p className="mt-2 text-sm text-danger">The maximum order is {formatPKR(cart.maxOrderAmount)}. Please remove something.</p>}
            {closed && <p className="mt-2 text-sm text-danger">The store is closed right now. Checkout opens when it does.</p>}
            <Link to="/checkout" onClick={close} aria-disabled={!canCheckout} className={`btn-amber mt-3 w-full py-3 text-base ${canCheckout ? "" : "pointer-events-none opacity-50"}`}>
              Checkout - {formatPKR(cart.subtotal)} <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
            <button className="btn-ghost mt-2 w-full" onClick={close}>Continue shopping</button>
          </footer>
        )}
      </aside>
    </div>
  );
}

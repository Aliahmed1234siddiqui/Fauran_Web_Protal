import { memo, useState } from "react";
import { Eye, Flame, Heart, Minus, Plus, Zap } from "lucide-react";
import { useAddToCart, useCart, useRemoveCartItem, useUpdateCartItem } from "../../hooks/useShop.js";
import { useUi } from "../../store/ui.js";
import { useWishlist } from "../../store/wishlist.js";
import { discountPercent, effectivePrice, formatPKR } from "../../utils/format.js";
import { maxLineQuantity } from "../../utils/cartRules.js";
import ProductImage from "../common/ProductImage.jsx";

/**
 * Quick-commerce product card in the admin-portal teal and peach: image that zooms on hover, discount ribbon,
 * quick view, like button, "only N left" warning, and an ADD button that turns into a bouncing stepper.
 */
function ProductCard({ product, etaMin }) {
  const openProduct = useUi((s) => s.openProduct);
  const wishlist = useWishlist();
  const liked = wishlist.has(product._id);
  const [popKey, setPopKey] = useState(0);
  const { data: cart } = useCart();
  const add = useAddToCart({ silent: true });
  const update = useUpdateCartItem();
  const remove = useRemoveCartItem();

  const line = cart?.items?.find((i) => String(i.product?._id || i.product) === product._id);
  const qty = line?.quantity || 0;
  const busy = add.isPending || update.isPending || remove.isPending;
  const off = discountPercent(product);
  const out = product.stock <= 0;
  const low = !out && product.stock <= 5;
  const saved = off > 0 ? product.price - effectivePrice(product) : 0;

  const plus = () => (qty === 0 ? add.mutate({ productId: product._id, quantity: 1 }) : update.mutate({ itemId: line._id, quantity: qty + 1 }));
  const minus = () => (qty <= 1 ? remove.mutate(line._id) : update.mutate({ itemId: line._id, quantity: qty - 1 }));

  return (
    <article className={`group relative flex h-full w-full flex-col overflow-hidden rounded-[20px] border bg-card p-2.5 shadow-card transition duration-300 hover:-translate-y-1.5 hover:shadow-pop ${qty > 0 ? "border-brand/60" : "border-line hover:border-brand/40"} ${out ? "opacity-75" : ""}`}>
      {/* soft glow that follows the card on hover */}
      <span aria-hidden className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-brand/10 opacity-0 blur-2xl transition duration-500 group-hover:opacity-100" />

      <div className="relative mb-2.5 overflow-hidden rounded-2xl bg-white dark:bg-surface2">
        <button type="button" onClick={() => openProduct(product)} className="relative block aspect-square w-full" aria-label={`View ${product.name}`}>
          <ProductImage product={product} width={360} className="absolute inset-0 h-full w-full p-2 transition duration-500 ease-out group-hover:scale-110" />
        </button>

        {off > 0 && !out && (
          <span className="absolute left-0 top-2.5 rounded-r-full bg-gradient-to-r from-[#e8825a] to-[#f4a07e] py-1 pl-2 pr-3 text-[11px] font-extrabold leading-none text-white shadow-sm">{off}% OFF</span>
        )}
        {out && <span className="absolute inset-0 grid place-items-center bg-black/45 text-xs font-bold text-white backdrop-blur-[1px]">Out of stock</span>}

        <button type="button" onClick={() => { wishlist.toggle(product._id); setPopKey((k) => k + 1); }} aria-pressed={liked} aria-label={liked ? `Remove ${product.name} from likes` : `Like ${product.name}`} className={`absolute right-2 top-2 z-10 grid h-8 w-8 place-items-center rounded-full border border-line bg-card/95 shadow-card backdrop-blur transition hover:scale-110 ${liked ? "text-danger" : "text-ink-3 hover:text-danger"}`}>
          <Heart key={popKey} size={16} className={`${liked ? "fill-current" : ""} ${popKey ? "heart-pop" : ""}`} aria-hidden />
        </button>

        {/* quick view slides up on hover (desktop) */}
        <button type="button" onClick={() => openProduct(product)} className="absolute inset-x-2 bottom-2 hidden translate-y-3 items-center justify-center gap-1.5 rounded-xl bg-ink/85 py-1.5 text-xs font-bold text-app opacity-0 backdrop-blur transition duration-300 group-hover:translate-y-0 group-hover:opacity-100 md:flex" tabIndex={-1} aria-hidden>
          <Eye size={14} /> Quick view
        </button>
      </div>

      <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
        {etaMin && (
          <span className="inline-flex items-center gap-1 rounded-md bg-surface3 px-1.5 py-0.5 text-[10.5px] font-extrabold uppercase text-ink-2">
            <Zap className="h-3 w-3 fill-brand-amber text-brand-amber" aria-hidden /> ~{etaMin} min
          </span>
        )}
        {low && <span className="inline-flex items-center gap-1 rounded-md bg-warning/15 px-1.5 py-0.5 text-[10.5px] font-extrabold uppercase text-warning"><Flame size={11} aria-hidden /> Only {product.stock} left</span>}
      </div>

      <button type="button" onClick={() => openProduct(product)} className="block w-full text-left">
        <h3 className="line-clamp-2 h-[2.5rem] break-words text-[13px] font-semibold leading-5 !text-ink transition group-hover:!text-brand">{product.name}</h3>
      </button>
      <p className="mt-0.5 line-clamp-1 text-xs text-ink-2">{[product.brand, product.unit].filter(Boolean).join(" · ")}</p>

      <div className="mt-auto flex items-end justify-between gap-2 pt-3">
        <p className="leading-tight">
          <span className="block text-[15px] font-extrabold text-ink">{formatPKR(effectivePrice(product))}</span>
          {off > 0 ? <span className="block text-xs text-ink-3"><s>{formatPKR(product.price)}</s> <span className="font-bold text-success">Save {formatPKR(saved)}</span></span> : <span className="block h-4" />}
        </p>
        {out ? (
          <span className="rounded-xl bg-surface3 px-3 py-1.5 text-xs font-bold text-ink-3">Sold out</span>
        ) : qty === 0 ? (
          <button onClick={plus} disabled={busy} className="rounded-xl border-2 border-brand bg-brand/5 px-5 py-1.5 text-[13px] font-extrabold uppercase text-brand-dark transition hover:bg-brand-solid hover:text-white active:scale-95 disabled:opacity-60" aria-label={`Add ${product.name} to cart`}>
            Add
          </button>
        ) : (
          <div className="inline-flex animate-[stepper_.25s_cubic-bezier(.2,.8,.2,1.4)] items-center rounded-xl bg-brand-solid text-white shadow-[var(--cta-shadow)]" role="group" aria-label={`${product.name} quantity`}>
            <button onClick={minus} disabled={busy} className="grid h-8 w-8 place-items-center rounded-l-xl transition hover:bg-white/15 active:scale-90 disabled:opacity-60" aria-label="Decrease quantity"><Minus className="h-4 w-4" /></button>
            <span key={qty} className="min-w-5 animate-[badge_.3s_ease-out] text-center text-sm font-extrabold" aria-live="polite">{qty}</span>
            <button onClick={plus} disabled={busy || qty >= maxLineQuantity(cart, line, product.stock)} className="grid h-8 w-8 place-items-center rounded-r-xl transition hover:bg-white/15 active:scale-90 disabled:opacity-50" aria-label="Increase quantity"><Plus className="h-4 w-4" /></button>
          </div>
        )}
      </div>
    </article>
  );
}

export default memo(ProductCard);

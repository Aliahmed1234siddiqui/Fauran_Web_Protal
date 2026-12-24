import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { useUi } from "../../store/ui.js";
import { useAddToCart, useCart } from "../../hooks/useShop.js";
import { discountPercent, effectivePrice, formatPKR } from "../../utils/format.js";
import { maxAddable } from "../../utils/cartRules.js";
import ProductImage from "../common/ProductImage.jsx";
import QuantityStepper from "../common/QuantityStepper.jsx";
import { StockTag } from "./ProductTile.jsx";
import { flyToCart } from "../../utils/fly.js";
import { imageUrl } from "../../utils/images.js";

/** The product card: shown over the page (and, in Phase 3, over the 3D store). Esc closes it. */
export default function ProductModal() {
  const product = useUi((s) => s.selectedProduct);
  const close = useUi((s) => s.closeProduct);
  const showAdded = useUi((s) => s.showAdded);
  const { data: cart } = useCart();
  const add = useAddToCart({ silent: true });
  const [qty, setQty] = useState(1);
  const closeRef = useRef(null);
  const imageRef = useRef(null);

  useEffect(() => {
    if (!product) return undefined;
    setQty(1);
    closeRef.current?.focus();
    const onKey = (e) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [product, close]);

  if (!product) return null;

  const off = discountPercent(product);
  const room = maxAddable(product, cart);
  const canAdd = room > 0;

  return (
    <div className="fixed inset-0 z-50 grid place-items-end bg-black/50 sm:place-items-center" onClick={close}>
      <div role="dialog" aria-modal="true" aria-label={product.name} onClick={(e) => e.stopPropagation()} className="relative max-h-[92vh] w-full overflow-y-auto rounded-t-3xl bg-card p-5 sm:max-w-3xl sm:rounded-3xl">
        <p className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-brand">
          <span className="grid h-5 w-5 place-items-center rounded bg-brand-amber text-[11px] text-[#5a2410]" aria-hidden>F</span> Fauran Mart
        </p>
        <button ref={closeRef} onClick={close} className="absolute right-3 top-3 rounded-full p-2 hover:bg-surface3" aria-label="Close product">
          <X className="h-5 w-5" />
        </button>
        <div className="grid gap-6 sm:grid-cols-2">
          <div ref={imageRef} className="relative aspect-square">
            <ProductImage product={product} width={900} className="h-full w-full rounded-2xl" />
            {off > 0 && <span className="absolute left-2 top-2 rounded-full bg-danger px-3 py-1 text-sm font-bold text-white">-{off}%</span>}
          </div>
          <div className="flex flex-col">
            {product.brand && <p className="text-sm text-ink-2">{product.brand}</p>}
            <h2 className="text-2xl">{product.name}</h2>
            <p className="text-sm text-ink-2">{product.unit}</p>
            <p className="mt-3 text-3xl font-bold text-brand-dark">
              {formatPKR(effectivePrice(product))}
              {off > 0 && <span className="ml-2 text-base font-normal text-ink-3 line-through">{formatPKR(product.price)}</span>}
            </p>
            <div className="mt-2 flex items-center gap-2 text-sm">
              {product.stock > 0 ? <span className="text-brand">In stock ({product.stock})</span> : null}
              <StockTag stock={product.stock} />
            </div>
            {product.description && <p className="mt-3 text-sm text-ink-2">{product.description}</p>}
            <div className="mt-auto flex flex-wrap items-center gap-3 pt-6">
              <QuantityStepper value={qty} max={Math.max(1, room)} onChange={setQty} disabled={!canAdd} />
              <button
                className="btn-primary flex-1"
                disabled={!canAdd || add.isPending}
                onClick={() => {
                  const rect = imageRef.current?.getBoundingClientRect();
                  add.mutate({ productId: product._id, quantity: qty }, { onSuccess: () => { flyToCart(rect, imageUrl(product, 120)); close(); showAdded(product, qty); } });
                }}
              >
                {product.stock <= 0 ? "Out of stock" : !canAdd ? "Max quantity in cart" : add.isPending ? "Adding..." : "Add to cart"}
              </button>
            </div>
            <button className="btn-ghost mt-2" onClick={close}>
              Back to the aisle
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

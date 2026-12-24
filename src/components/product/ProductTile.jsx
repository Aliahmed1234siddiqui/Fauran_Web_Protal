import { memo } from "react";
import { discountPercent, effectivePrice, formatPKR } from "../../utils/format.js";
import ProductImage from "../common/ProductImage.jsx";
import { useUi } from "../../store/ui.js";

export function StockTag({ stock }) {
  if (stock <= 0) return <span className="rounded-full bg-slate-800 px-2 py-0.5 text-xs font-semibold text-white">Out of stock</span>;
  if (stock <= 5) return <span className="rounded-full bg-brand-amber px-2 py-0.5 text-xs font-semibold text-[#5a2410]">Few left</span>;
  return null;
}

function ProductTile({ product, layout = "grid" }) {
  const openProduct = useUi((s) => s.openProduct);
  const off = discountPercent(product);
  const out = product.stock <= 0;

  return (
    <button
      type="button"
      onClick={() => openProduct(product)}
      aria-label={`${product.name}, ${formatPKR(effectivePrice(product))}${out ? ", out of stock" : ""}`}
      className={`card group h-full w-full text-left transition hover:-translate-y-0.5 ${layout === "list" ? "flex items-center gap-4 p-3" : "flex flex-col p-3"} ${out ? "opacity-60" : ""}`}
    >
      <div className={`relative shrink-0 ${layout === "list" ? "h-20 w-20" : "mb-3 aspect-square w-full"}`}>
        <ProductImage product={product} width={300} className="h-full w-full rounded-xl" />
        {off > 0 && <span className="absolute left-1 top-1 rounded-full bg-danger px-2 py-0.5 text-xs font-bold text-white">-{off}%</span>}
      </div>
      <div className="min-w-0 flex-1">
        {product.brand && <p className="truncate text-xs text-ink-2">{product.brand}</p>}
        <p className="line-clamp-2 text-sm font-semibold text-ink">{product.name}</p>
        <p className="text-xs text-ink-2">{product.unit}</p>
        <div className="mt-2 flex items-center justify-between gap-2">
          <p className="text-sm">
            <span className="font-bold text-brand-dark">{formatPKR(effectivePrice(product))}</span>
            {off > 0 && <span className="ml-1.5 text-xs text-ink-3 line-through">{formatPKR(product.price)}</span>}
          </p>
          <StockTag stock={product.stock} />
        </div>
      </div>
    </button>
  );
}

export default memo(ProductTile);

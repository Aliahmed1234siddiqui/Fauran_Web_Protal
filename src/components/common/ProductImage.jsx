import { useState } from "react";
import { imageUrl } from "../../utils/images.js";
import { categoryStyle } from "../../utils/categoryIcon.js";

/** Lazy product image. With no image (or a failed one) it shows a soft category-coloured tile with the category icon. */
export default function ProductImage({ product, width = 400, className = "" }) {
  const [failed, setFailed] = useState(false);
  const src = imageUrl(product, width);

  if (!src || failed) {
    const { Icon, tone } = categoryStyle(product.categoryName || product.name);
    return (
      <div className={`grid place-items-center bg-gradient-to-br from-surface3 to-surface2 ${className}`} role="img" aria-label={product.name}>
        <span className={`grid h-1/2 w-1/2 max-h-24 max-w-24 place-items-center rounded-full ${tone}`}><Icon className="h-1/2 w-1/2" aria-hidden /></span>
      </div>
    );
  }
  return <img src={src} alt={product.name} loading="lazy" decoding="async" onError={() => setFailed(true)} className={`object-contain ${className}`} />;
}

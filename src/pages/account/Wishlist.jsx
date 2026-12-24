import { useMemo } from "react";
import { Link } from "react-router-dom";
import { Heart } from "lucide-react";
import { flattenCatalog, useCatalog, useMyStore } from "../../hooks/useShop.js";
import { useWishlist } from "../../store/wishlist.js";
import { errorMessage } from "../../utils/errors.js";
import { EmptyState, ErrorState, Spinner } from "../../components/common/States.jsx";
import PageHeader from "../../components/common/PageHeader.jsx";
import ProductCard from "../../components/product/ProductCard.jsx";
import { estimateMinutes } from "../../utils/eta.js";

/** Products the customer has liked (the heart on every product card). */
export default function WishlistPage() {
  const { data: catalog, isLoading, isError, error, refetch } = useCatalog();
  const { data: info } = useMyStore();
  const { ids } = useWishlist();
  const products = useMemo(() => {
    const byId = new Map(flattenCatalog(catalog).map((p) => [p._id, p]));
    return ids.map((id) => byId.get(id)).filter(Boolean);
  }, [catalog, ids]);

  if (isLoading) return <Spinner />;
  if (isError) return <ErrorState message={errorMessage(error)} onRetry={refetch} />;

  const etaMin = estimateMinutes(info?.store?.distanceKm);
  return (
    <>
      <PageHeader title="My likes" subtitle={products.length ? `${products.length} product${products.length === 1 ? "" : "s"} you liked` : "Products you like are saved here"} />
      {products.length === 0 ? (
        <EmptyState
          title="No likes yet"
          text="Tap the heart on any product to save it here."
          action={<Link to="/" className="btn-primary"><Heart size={16} aria-hidden /> Start browsing</Link>}
        />
      ) : (
        <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {products.map((p) => <li key={p._id}><ProductCard product={p} etaMin={etaMin} /></li>)}
        </ul>
      )}
    </>
  );
}

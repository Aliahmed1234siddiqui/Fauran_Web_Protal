import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { getOrders } from "../../api/shop.js";
import { formatDateTime, formatPKR } from "../../utils/format.js";
import { errorMessage } from "../../utils/errors.js";
import { EmptyState, ErrorState, Spinner } from "../../components/common/States.jsx";
import { StatusPill } from "./OrderDetail.jsx";
import PageHeader from "../../components/common/PageHeader.jsx";

export default function OrdersPage() {
  const { data, isLoading, isError, error, refetch } = useQuery({ queryKey: ["orders"], queryFn: getOrders });
  if (isLoading) return <Spinner />;
  if (isError) return <ErrorState message={errorMessage(error)} onRetry={refetch} />;
  if (!data.length) return <EmptyState title="No orders yet" action={<Link to="/" className="btn-primary">Start shopping</Link>} />;

  return (
    <>
      <PageHeader title="My Orders" subtitle="Track and revisit your orders" />
      <ul className="space-y-3">
        {data.map((o) => (
          <li key={o._id}>
            <Link to={`/orders/${o._id}`} className="card flex flex-wrap items-center justify-between gap-2 p-4 hover:ring-2 hover:ring-brand/30">
              <div>
                <p className="font-semibold">Fauran Mart order{o.orderId ? ` #${o.orderId}` : ""}</p>
                <p className="text-xs text-ink-2">{formatDateTime(o.createdAt)} - {o.items.length} item(s)</p>
              </div>
              <div className="text-right">
                <p className="font-bold">{formatPKR(o.totalAmount)}</p>
                <StatusPill status={o.status} />
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}

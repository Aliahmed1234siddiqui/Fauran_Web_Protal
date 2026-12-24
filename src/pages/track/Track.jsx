import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Bike, CheckCircle2, Clock, Lock, MapPin, PackageCheck, ShoppingBag } from "lucide-react";
import { getOrders, trackOrder } from "../../api/shop.js";
import { useLoggedIn } from "../../hooks/useShop.js";
import { errorMessage } from "../../utils/errors.js";
import { formatDateTime, formatPKR } from "../../utils/format.js";
import { EmptyState, ErrorState, Spinner } from "../../components/common/States.jsx";
import PageHeader from "../../components/common/PageHeader.jsx";
import DemoMap from "../../components/track/DemoMap.jsx";
import OrderMap from "../../components/track/OrderMap.jsx";
import ChatButton from "../../components/chat/ChatButton.jsx";
import DeliveryFee from "../../components/order/DeliveryFee.jsx";
import { waitingNote } from "../../utils/orderProgress.js";
import { StatusPill } from "../orders/OrderDetail.jsx";

const DONE = ["delivered", "cancelled", "returned", "delivery_failed"];

const HOW = [
  [ShoppingBag, "Place your order", "Pick what you need and check out."],
  [PackageCheck, "The store packs it", "You see each step as it happens."],
  [Bike, "A rider brings it", "Watch the rider move on the map."],
  [CheckCircle2, "Delivered", "Share the code with the rider and you are done."],
];

/** Visitors see how tracking works on a sample map; signed-in customers see their live orders. */
function GuestTrack() {
  return (
    <div className="space-y-6">
      <DemoMap />
      <div className="card flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="flex items-center gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-full bg-brand/10 text-brand"><Lock size={18} aria-hidden /></span>
          <p className="text-sm"><strong className="block">This is a sample trip.</strong><span className="text-ink-2">Sign in to track your own orders live.</span></p>
        </div>
        <div className="flex gap-2">
          <Link to="/login" state={{ from: "/track" }} className="btn-primary">Sign in</Link>
          <Link to="/register" className="btn-ghost">Create account</Link>
        </div>
      </div>
      <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {HOW.map(([Icon, title, text], i) => (
          <li key={title} className="card p-4">
            <span className="mb-2 grid h-9 w-9 place-items-center rounded-xl bg-brand/10 text-brand"><Icon size={18} aria-hidden /></span>
            <p className="text-sm font-bold">{i + 1}. {title}</p>
            <p className="text-xs text-ink-2">{text}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}

function LiveOrder({ id }) {
  const { data, isLoading, isError, error, refetch } = useQuery({ queryKey: ["order", id], queryFn: () => trackOrder(id), refetchInterval: 15_000 });
  if (isLoading) return <Spinner />;
  if (isError) return <ErrorState message={errorMessage(error)} onRetry={refetch} />;
  const { order, liveEta } = data;
  const note = waitingNote(order);
  const onTheRoad = ["picked_up", "on_the_way"].includes(order.status);
  return (
    <div className="space-y-4">
      <OrderMap order={order} liveEta={liveEta} />
      {note && <p className="card p-4 text-sm font-semibold text-warning" role="status">{note}</p>}
      {order.rider && (
        <div className="card flex flex-wrap items-center gap-3 p-4">
          <Bike className="text-brand" size={20} aria-hidden />
          <p className="flex-1 text-sm font-semibold">{order.rider.name}</p>
          <ChatButton to="rider" orderId={order._id} />
        </div>
      )}
      {onTheRoad && order.deliveryOtp && (
        <div className="card flex items-center justify-between p-4">
          <span className="text-sm">Give this code to the rider on delivery</span>
          <span className="font-display text-2xl tracking-widest text-brand-dark">{order.deliveryOtp}</span>
        </div>
      )}
      <div className="card flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="flex items-center gap-3 text-sm">
          <Clock className="text-brand" size={20} aria-hidden />
          {liveEta ? <p><strong>{liveEta.durationMin != null && `About ${liveEta.durationMin} min`}</strong>{liveEta.distanceKm != null && <span className="text-ink-2"> - {liveEta.distanceKm} km away</span>}</p> : <p className="text-ink-2">The live position appears once a rider takes your order.</p>}
        </div>
        <Link to={`/orders/${id}`} className="btn-ghost">Order details</Link>
      </div>
      <p className="flex items-center gap-2 text-xs text-ink-2"><MapPin size={14} aria-hidden /> Deliver to: {order.deliveryAddress?.addressLine}</p>
      <p className="flex gap-2 text-xs text-ink-2">Delivery fee: <DeliveryFee order={order} /></p>
    </div>
  );
}

function MyTrack() {
  const { data, isLoading, isError, error, refetch } = useQuery({ queryKey: ["orders"], queryFn: getOrders });
  const [picked, setPicked] = useState(null);
  const active = (data || []).filter((o) => !DONE.includes(o.status));
  const id = active.some((o) => o._id === picked) ? picked : active[0]?._id;

  useEffect(() => { if (picked && !active.some((o) => o._id === picked)) setPicked(null); }, [picked, active]);

  if (isLoading) return <Spinner />;
  if (isError) return <ErrorState message={errorMessage(error)} onRetry={refetch} />;
  if (!active.length) {
    return (
      <div className="space-y-6">
        <EmptyState title="No order on the way" text="When you place an order you can follow it here. Here is how it looks:" action={<Link to="/" className="btn-primary">Start shopping</Link>} />
        <DemoMap />
      </div>
    );
  }
  return (
    <div className="space-y-4">
      {active.length > 1 && (
        <ul className="flex gap-2 overflow-x-auto pb-1">
          {active.map((o) => (
            <li key={o._id}>
              <button onClick={() => setPicked(o._id)} aria-pressed={id === o._id} className={`card flex items-center gap-3 whitespace-nowrap px-3 py-2 text-left text-sm ${id === o._id ? "ring-2 ring-brand" : ""}`}>
                <span><strong className="block">#{o.orderId || o._id.slice(-6)}</strong><span className="text-xs text-ink-2">{formatDateTime(o.createdAt)} - {formatPKR(o.totalAmount)}</span></span>
                <StatusPill status={o.status} />
              </button>
            </li>
          ))}
        </ul>
      )}
      <LiveOrder id={id} />
    </div>
  );
}

export default function TrackPage() {
  const loggedIn = useLoggedIn();
  return (
    <>
      <PageHeader title="Track your order" subtitle="See your rider on the map, live" />
      {loggedIn ? <MyTrack /> : <GuestTrack />}
    </>
  );
}

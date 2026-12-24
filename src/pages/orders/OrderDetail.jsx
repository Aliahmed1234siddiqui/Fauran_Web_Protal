import { useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { loadStripe } from "@stripe/stripe-js";
import { CardElement, Elements, useElements, useStripe } from "@stripe/react-stripe-js";
import toast from "react-hot-toast";
import { Bike, Check, CheckCircle2, Phone } from "lucide-react";
import * as shop from "../../api/shop.js";
import { getSocket } from "../../lib/socket.js";
import { formatDateTime, formatPKR } from "../../utils/format.js";
import { errorMessage } from "../../utils/errors.js";
import { ErrorState, Spinner } from "../../components/common/States.jsx";
import PageHeader from "../../components/common/PageHeader.jsx";
import OrderMap from "../../components/track/OrderMap.jsx";
import ChatButton from "../../components/chat/ChatButton.jsx";
import DeliveryFee from "../../components/order/DeliveryFee.jsx";
import { doneSteps, STEPS, waitingNote } from "../../utils/orderProgress.js";
import { FINISHED } from "../../utils/chat.js";

const stripePromise = import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY ? loadStripe(import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY) : null;

const LABELS = { ...Object.fromEntries(STEPS), cancelled: "Cancelled", delivery_failed: "Delivery failed", returned: "Returned to store" };
const CANCELLABLE = ["placed", "accepted", "preparing", "ready", "rider_assigned"];

export function StatusPill({ status }) {
  const bad = ["cancelled", "delivery_failed", "returned"].includes(status);
  const done = status === "delivered";
  const tone = bad ? "bg-danger/15 text-danger" : done ? "bg-brand/10 text-brand" : "bg-warning/15 text-warning";
  return <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${tone}`}>{LABELS[status] || status}</span>;
}

function PayForm({ order, onPaid }) {
  const stripe = useStripe();
  const elements = useElements();
  const [busy, setBusy] = useState(false);

  async function pay(e) {
    e.preventDefault();
    if (!stripe || !elements) return;
    setBusy(true);
    try {
      const { clientSecret } = await shop.createPaymentIntent(order._id);
      const result = await stripe.confirmCardPayment(clientSecret, { payment_method: { card: elements.getElement(CardElement) } });
      if (result.error) throw new Error(result.error.message);
      toast.success("Payment received. Confirming...");
      onPaid();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={pay} className="card space-y-3 p-4">
      <h2 className="text-base">Pay {formatPKR(order.totalAmount)} by card</h2>
      <p className="text-xs text-ink-2">Test mode: use card 4242 4242 4242 4242, any future date, any CVC.</p>
      <div className="rounded-xl border p-3"><CardElement options={{ hidePostalCode: true }} /></div>
      <button className="btn-primary w-full" disabled={!stripe || busy}>{busy ? "Processing..." : "Pay now"}</button>
    </form>
  );
}

function Timeline({ order }) {
  const idx = STEPS.findIndex(([key]) => key === order.status);
  const steps = doneSteps(order);
  const note = waitingNote(order);
  return (
    <ol className="card space-y-3 p-4" aria-label="Order progress">
      {STEPS.map(([key, label], i) => {
        const done = steps[i];
        const at = order.statusHistory?.find((h) => h.status === key)?.timestamp;
        return (
          <li key={key} className="flex items-center gap-3" aria-current={idx === i ? "step" : undefined}>
            <span className={`grid h-6 w-6 place-items-center rounded-full text-white ${done ? "bg-brand-solid" : "bg-surface3"}`}>{done && <Check className="h-4 w-4" aria-hidden />}</span>
            <span className={`flex-1 text-sm ${done ? "font-semibold" : "text-ink-2"}`}>{label}</span>
            {at && <span className="text-xs text-ink-2">{formatDateTime(at)}</span>}
          </li>
        );
      })}
      {note && <li className="rounded-xl bg-warning/10 px-3 py-2 text-sm text-warning" role="status">{note}</li>}
    </ol>
  );
}

export default function OrderDetailPage() {
  const { id } = useParams();
  const justPlaced = useLocation().state?.justPlaced;
  const qc = useQueryClient();
  const key = ["order", id];
  const { data, isLoading, isError, error, refetch } = useQuery({ queryKey: key, queryFn: () => shop.trackOrder(id), refetchInterval: 20_000 });

  // Live updates: same order room the mobile apps use.
  useEffect(() => {
    const socket = getSocket();
    if (!socket) return undefined;
    const join = () => socket.emit("order:join_room", id);
    const refresh = () => qc.invalidateQueries({ queryKey: key });
    const onLocation = (p) => qc.setQueryData(key, (old) => (old ? { ...old, liveEta: { ...(old.liveEta || {}), riderLocation: { lat: p.lat, lng: p.lng } } } : old));
    if (socket.connected) join();
    socket.on("connect", join);
    socket.on("order:status_update", refresh);
    socket.on("order:rider_arrived", refresh);
    socket.on("order:cancelled", refresh);
    socket.on("rider:location", onLocation);
    return () => {
      socket.emit("order:leave_room", id);
      ["connect", "order:status_update", "order:rider_arrived", "order:cancelled", "rider:location"].forEach((ev) => socket.off(ev));
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const cancel = useMutation({
    mutationFn: () => shop.cancelOrder(id, "Cancelled by customer"),
    onSuccess: () => { toast.success("Order cancelled"); qc.invalidateQueries({ queryKey: key }); },
    onError: (err) => toast.error(errorMessage(err)),
  });

  if (isLoading) return <Spinner />;
  if (isError) return <ErrorState message={errorMessage(error)} onRetry={refetch} />;

  const { order, liveEta } = data;
  const needsPayment = order.paymentMethod === "stripe" && order.paymentStatus === "pending" && order.status !== "cancelled";

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      {justPlaced && (
        <div role="status" className="flex items-center gap-3 rounded-2xl bg-brand-solid p-4 text-white">
          <CheckCircle2 className="h-6 w-6" aria-hidden />
          <div>
            <p className="font-display text-lg">Order placed!</p>
            <p className="text-sm opacity-90">{needsPayment ? "Complete the payment below to confirm it." : "The store has been notified."}</p>
          </div>
        </div>
      )}

      <PageHeader title="Your Fauran Mart order" subtitle={`${order.orderId ? `#${order.orderId} - ` : ""}${formatDateTime(order.createdAt)}`}>
        <StatusPill status={order.status} />
      </PageHeader>

      {needsPayment && (stripePromise ? <Elements stripe={stripePromise}><PayForm order={order} onPaid={() => setTimeout(refetch, 2000)} /></Elements> : <p className="text-sm text-danger">Card payment is not configured (VITE_STRIPE_PUBLISHABLE_KEY).</p>)}

      {!["cancelled", "delivery_failed", "returned"].includes(order.status) && <Timeline order={order} />}

      {!["cancelled", "delivery_failed", "returned"].includes(order.status) && <OrderMap order={order} liveEta={liveEta} />}

      {order.deliveryOtp && order.status !== "delivered" && (
        <div className="card flex items-center justify-between p-4">
          <span className="text-sm">Give this code to the rider on delivery</span>
          <span className="font-display text-2xl tracking-widest text-brand-dark">{order.deliveryOtp}</span>
        </div>
      )}

      {order.rider && (
        <div className="card flex flex-wrap items-center gap-3 p-4">
          <Bike className="h-6 w-6 text-brand" aria-hidden />
          <div className="flex-1 text-sm">
            <p className="font-semibold">{order.rider.name}</p>
            {liveEta ? <p className="text-ink-2">{liveEta.distanceKm != null && `${liveEta.distanceKm} km away - `}{liveEta.durationMin != null && `about ${liveEta.durationMin} min`}</p> : <p className="text-ink-2">Location updates appear once the rider is on the way.</p>}
          </div>
          {!FINISHED.includes(order.status) && <ChatButton to="rider" orderId={order._id} />}
          {order.rider.phone && <a href={`tel:${order.rider.phone}`} className="btn-ghost" aria-label={`Call ${order.rider.name}`}><Phone className="h-4 w-4" /></a>}
        </div>
      )}

      <section className="card p-4" aria-labelledby="items">
        <h2 id="items" className="mb-2 text-base">Items</h2>
        <ul className="space-y-1 text-sm">
          {order.items.map((i) => <li key={i._id} className="flex justify-between"><span>{i.quantity} x {i.name}</span><span>{formatPKR(i.price * i.quantity)}</span></li>)}
        </ul>
        <dl className="mt-3 space-y-1 border-t pt-2 text-sm">
          <div className="flex justify-between"><dt>Subtotal</dt><dd>{formatPKR(order.subtotal)}</dd></div>
          <div className="flex justify-between"><dt>Delivery</dt><dd><DeliveryFee order={order} /></dd></div>
          <div className="flex justify-between font-bold"><dt>Total ({order.paymentMethod === "cod" ? "cash on delivery" : order.paymentStatus})</dt><dd>{formatPKR(order.totalAmount)}</dd></div>
        </dl>
        <p className="mt-2 text-xs text-ink-2">Deliver to: {order.deliveryAddress?.addressLine}</p>
      </section>

      <div className="flex flex-wrap gap-2">
        <ChatButton to="support" orderId={order._id} />
        <Link to="/orders" className="btn-ghost">All orders</Link>
        <Link to="/" className="btn-ghost">Keep shopping</Link>
        {CANCELLABLE.includes(order.status) && <button className="btn-ghost ml-auto text-danger" disabled={cancel.isPending} onClick={() => window.confirm("Cancel this order?") && cancel.mutate()}>Cancel order</button>}
      </div>
    </div>
  );
}

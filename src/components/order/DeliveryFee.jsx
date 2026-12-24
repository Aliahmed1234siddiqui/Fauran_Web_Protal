import { formatPKR } from "../../utils/format.js";

/** The delivery line of an order. Free delivery shows the normal fee (which Fauran paid) struck through. */
export default function DeliveryFee({ order }) {
  if (order.deliveryDiscount > 0) {
    return (
      <span>
        <s className="mr-1.5 text-ink-3">{formatPKR((order.deliveryFee || 0) + order.deliveryDiscount)}</s>
        <span className="font-semibold text-success">Free</span>
      </span>
    );
  }
  return <span>{order.deliveryFee ? formatPKR(order.deliveryFee) : "Free"}</span>;
}

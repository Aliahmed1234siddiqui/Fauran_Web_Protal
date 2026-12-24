import { useMemo } from "react";
import TrackMap from "./TrackMap.jsx";

const toPoint = (coords) => (Array.isArray(coords) && coords.length === 2 && (coords[0] || coords[1]) ? { lat: coords[1], lng: coords[0] } : null);

/** The delivery map of one real order: store, address, road route and the rider's live position. */
export default function OrderMap({ order, liveEta, className }) {
  const store = useMemo(() => {
    const a = order.vendor?.storeAddress;
    return a?.lat != null && a?.lng != null ? { lat: a.lat, lng: a.lng } : null;
  }, [order.vendor]);
  const destination = useMemo(() => toPoint(order.deliveryAddress?.location?.coordinates), [order.deliveryAddress]);
  const liveLat = liveEta?.riderLocation?.lat;
  const liveLng = liveEta?.riderLocation?.lng;
  const rider = useMemo(() => {
    if (liveLat != null) return { lat: liveLat, lng: liveLng };
    return toPoint(order.rider?.currentLocation?.coordinates);
  }, [liveLat, liveLng, order.rider]);

  if (!store && !destination) return null;
  const active = !["delivered", "cancelled", "returned", "delivery_failed", "placed"].includes(order.status);
  return <TrackMap store={store} destination={destination} rider={active ? rider : null} route={order.route?.geometry} className={className} />;
}

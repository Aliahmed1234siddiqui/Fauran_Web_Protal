import { MapPin } from "lucide-react";
import { useLocationPref } from "../../store/location.js";
import { useLoggedIn, useMyStore } from "../../hooks/useShop.js";

/** Header icon: opens the delivery-location dialog. A green dot means a location is set. */
export default function LocationPill() {
  const openModal = useLocationPref((s) => s.openModal);
  const place = useLocationPref((s) => s.place);
  const loggedIn = useLoggedIn();
  const { data } = useMyStore();
  const where = loggedIn ? data?.address?.addressLine || data?.address?.label : place?.label;

  return (
    <button onClick={openModal} className="relative grid h-11 w-11 place-items-center rounded-full border border-line bg-card text-brand shadow-card transition hover:border-brand/50 hover:bg-surface3" aria-label={where ? `Deliver to ${where}. Change location` : "Set delivery location"} title={where || "Set delivery location"}>
      <MapPin size={20} aria-hidden />
      <span aria-hidden className={`absolute right-1 top-1 h-2.5 w-2.5 rounded-full border-2 border-card ${where ? "bg-success" : "bg-brand-amber pulse-ring"}`} />
    </button>
  );
}

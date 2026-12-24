import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { Check, Crosshair, Loader2, MapPin, Plus, Search, Store, X } from "lucide-react";
import { useLocationPref } from "../../store/location.js";
import { useAddresses, useLoggedIn } from "../../hooks/useShop.js";
import * as shop from "../../api/shop.js";
import { reversePlace, searchPlaces } from "../../api/geo.js";
import { errorMessage } from "../../utils/errors.js";

/**
 * "Choose your delivery location" (Blinkit style).
 * Guests: detect with GPS or search an area; the nearest store's products are shown.
 * Signed-in customers: pick one of their saved addresses (the server gives each address its store).
 */
export default function LocationModal() {
  const asked = useLocationPref((s) => s.modalOpen);
  const closeModal = useLocationPref((s) => s.closeModal);
  const setPlace = useLocationPref((s) => s.setPlace);
  const place = useLocationPref((s) => s.place);
  const loggedIn = useLoggedIn();
  // a guest must choose where to deliver before the site opens: the dialog cannot be dismissed until they do
  const required = !loggedIn && !place;
  const open = asked || required;
  const close = () => { if (!required) closeModal(); };
  const qc = useQueryClient();
  const { data: addresses = [], isLoading } = useAddresses();

  const [text, setText] = useState("");
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [locating, setLocating] = useState(false);
  const inputRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    inputRef.current?.focus();
    const onKey = (e) => e.key === "Escape" && close();
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, required]); // eslint-disable-line react-hooks/exhaustive-deps

  // debounced place search (guests)
  useEffect(() => {
    if (!open || loggedIn) return undefined;
    if (text.trim().length < 3) {
      setResults([]);
      return undefined;
    }
    const ctl = new AbortController();
    const id = setTimeout(async () => {
      setSearching(true);
      try {
        setResults(await searchPlaces(text, ctl.signal));
      } catch (e) {
        if (e.name !== "AbortError") setResults([]);
      } finally {
        setSearching(false);
      }
    }, 350);
    return () => {
      clearTimeout(id);
      ctl.abort();
    };
  }, [text, open, loggedIn]);

  const refresh = () => ["store", "catalog", "cart", "addresses"].forEach((k) => qc.invalidateQueries({ queryKey: [k] }));
  const makeDefault = useMutation({
    mutationFn: shop.setDefaultAddress,
    onSuccess: () => {
      toast.success("Delivery address changed");
      refresh();
      close();
    },
    onError: (e) => toast.error(errorMessage(e)),
  });

  function detect() {
    if (!navigator.geolocation) return toast.error("Location is not available in this browser");
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        setPlace(await reversePlace(coords.latitude, coords.longitude));
        setLocating(false);
      },
      () => {
        setLocating(false);
        toast.error("Could not get your location. Search your area instead.");
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[60] grid place-items-end bg-black/50 backdrop-blur-sm animate-[fade_.2s_ease-out] sm:place-items-start sm:pt-[12vh]" onMouseDown={(e) => e.target === e.currentTarget && close()}>
      <div role="dialog" aria-modal="true" aria-labelledby="loc-title" className="mx-auto w-full max-w-[520px] animate-[rise_.3s_cubic-bezier(.2,.8,.2,1)] overflow-hidden rounded-t-[26px] bg-card shadow-pop sm:rounded-[26px]">
        <div className="relative overflow-hidden bg-hero px-6 pb-6 pt-5 text-white">
          <span aria-hidden className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/10" />
          <span aria-hidden className="absolute -bottom-12 right-16 h-28 w-28 rounded-full bg-brand-amber/30" />
          {!required && <button onClick={close} aria-label="Close" className="absolute right-4 top-4 grid h-8 w-8 place-items-center rounded-full bg-white/15 hover:bg-white/25"><X size={16} /></button>}
          <span className="mb-2 grid h-11 w-11 place-items-center rounded-2xl bg-white/15"><MapPin size={22} aria-hidden /></span>
          <h2 id="loc-title" className="text-[22px] font-extrabold !text-white">Where should we deliver?</h2>
          <p className="mt-1 text-[13.5px] text-white/80">We show products from the store nearest to you.</p>
        </div>

        <div className="max-h-[58vh] overflow-y-auto p-5">
          {loggedIn ? (
            <>
              <p className="mb-2 text-xs font-bold uppercase tracking-wider text-ink-3">Your saved addresses</p>
              {isLoading ? (
                <p className="flex items-center gap-2 py-6 text-sm text-ink-2"><Loader2 size={16} className="animate-spin" /> Loading addresses...</p>
              ) : addresses.length === 0 ? (
                <p className="py-4 text-sm text-ink-2">You have no saved address yet.</p>
              ) : (
                <ul className="space-y-2">
                  {addresses.map((a) => (
                    <li key={a._id}>
                      <button onClick={() => (a.isDefault ? close() : makeDefault.mutate(a._id))} disabled={makeDefault.isPending} className={`flex w-full items-start gap-3 rounded-2xl border p-3.5 text-left transition hover:border-brand/50 hover:bg-surface2 ${a.isDefault ? "border-brand bg-brand/5" : "border-line"}`}>
                        <span className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-brand/10 text-brand"><MapPin size={18} aria-hidden /></span>
                        <span className="min-w-0 flex-1 leading-tight">
                          <strong className="block text-sm capitalize">{a.label}</strong>
                          <span className="mt-0.5 block truncate text-[13px] text-ink-2">{a.addressLine}{a.city ? `, ${a.city}` : ""}</span>
                          <span className={`mt-1 flex items-center gap-1 text-xs font-semibold ${a.store ? "text-brand" : "text-danger"}`}><Store size={12} aria-hidden /> {a.store ? a.store.storeName || "Store available" : "No store delivers here yet"}</span>
                        </span>
                        {a.isDefault && <Check size={18} className="mt-1 text-brand" aria-label="Selected" />}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              <Link to="/addresses" onClick={close} className="btn-ghost mt-4 w-full"><Plus size={16} aria-hidden /> Add a new address</Link>
            </>
          ) : (
            <>
              <button onClick={detect} disabled={locating} className="btn-primary btn-lg w-full">
                {locating ? <Loader2 size={18} className="animate-spin" aria-hidden /> : <Crosshair size={18} aria-hidden />} {locating ? "Detecting..." : "Detect my current location"}
              </button>
              <div className="my-4 flex items-center gap-3 text-xs font-semibold text-ink-3"><span className="h-px flex-1 bg-line" /> OR <span className="h-px flex-1 bg-line" /></div>
              <div className="input-group">
                <span className="input-affix">{searching ? <Loader2 size={16} className="animate-spin" /> : <Search size={16} />}</span>
                <input ref={inputRef} className="input" value={text} onChange={(e) => setText(e.target.value)} placeholder="Search your area, e.g. Gulshan-e-Iqbal" aria-label="Search your area" />
              </div>
              {results.length > 0 && (
                <ul className="mt-3 space-y-1">
                  {results.map((r) => (
                    <li key={`${r.lat},${r.lng}`}>
                      <button onClick={() => setPlace({ label: r.label, area: r.area, lat: r.lat, lng: r.lng })} className="flex w-full items-start gap-3 rounded-xl p-3 text-left transition hover:bg-surface3">
                        <MapPin size={17} className="mt-0.5 shrink-0 text-brand" aria-hidden />
                        <span className="min-w-0 leading-tight"><strong className="block truncate text-sm">{r.label || r.area}</strong><span className="line-clamp-1 text-xs text-ink-2">{r.full}</span></span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              {text.trim().length >= 3 && !searching && results.length === 0 && <p className="mt-3 text-sm text-ink-2">No place found. Try a nearby landmark.</p>}
              <p className="mt-5 rounded-xl bg-surface2 p-3 text-[13px] text-ink-2">Have an account? <Link to="/login" onClick={close} className="font-bold text-brand">Sign in</Link> to use your saved addresses.</p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

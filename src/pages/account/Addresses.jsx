import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { Briefcase, Check, Clock, Crosshair, Home, Loader2, MapPin, Search, Store, Trash2, Zap } from "lucide-react";
import { useAddresses, useMyStore } from "../../hooks/useShop.js";
import * as shop from "../../api/shop.js";
import { errorMessage } from "../../utils/errors.js";
import { estimateMinutes } from "../../utils/eta.js";
import { EmptyState, ErrorState } from "../../components/common/States.jsx";
import PageHeader from "../../components/common/PageHeader.jsx";

const LABELS = [["home", Home, "Home"], ["work", Briefcase, "Work"], ["other", MapPin, "Other"]];
const iconFor = (label) => (LABELS.find(([k]) => k === label) || LABELS[2])[1];

/** Delivery addresses: pick where to deliver (it decides the store you shop from), or add a new place by searching or using GPS. */
export default function AddressesPage() {
  const { data: addresses, isLoading, isError, error, refetch } = useAddresses();
  const { data: info } = useMyStore();
  const qc = useQueryClient();
  const [form, setForm] = useState({ label: "home", addressLine: "", city: "Karachi", lat: null, lng: null });
  const [text, setText] = useState("");
  const [suggestions, setSuggestions] = useState([]);
  const [searching, setSearching] = useState(false);
  const [locating, setLocating] = useState(false);

  // A new, changed or default address can change the serving store, so refresh the store views too.
  const refresh = () => ["addresses", "store", "catalog", "cart"].forEach((key) => qc.invalidateQueries({ queryKey: [key] }));
  const onError = (err) => toast.error(errorMessage(err));

  const add = useMutation({
    mutationFn: shop.addAddress,
    onSuccess: () => {
      toast.success("Address saved");
      setForm((f) => ({ ...f, addressLine: "", lat: null, lng: null }));
      setText("");
      refresh();
    },
    onError,
  });
  const makeDefault = useMutation({ mutationFn: shop.setDefaultAddress, onSuccess: () => { toast.success("Delivery address changed"); refresh(); }, onError });
  const remove = useMutation({ mutationFn: shop.deleteAddress, onSuccess: refresh, onError });

  // place suggestions from the backend map service
  useEffect(() => {
    const q = text.trim();
    if (q.length < 3 || form.lat != null) {
      setSuggestions([]);
      return undefined;
    }
    let live = true;
    const id = setTimeout(async () => {
      setSearching(true);
      try {
        const rows = await shop.autocompleteAddress(q);
        if (live) setSuggestions(rows.slice(0, 5));
      } catch {
        if (live) setSuggestions([]);
      } finally {
        if (live) setSearching(false);
      }
    }, 350);
    return () => { live = false; clearTimeout(id); };
  }, [text, form.lat]);

  const choose = (p) => {
    const line = p.formattedAddress || p.addressLine1 || text;
    setForm((f) => ({ ...f, addressLine: line, city: p.city || f.city, lat: p.lat ?? null, lng: p.lng ?? null }));
    setText(line);
    setSuggestions([]);
  };

  function useMyLocation() {
    if (!navigator.geolocation) return toast.error("Location is not available in this browser");
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        try {
          const place = await shop.reverseAddress(coords.latitude, coords.longitude);
          choose({ ...place, lat: coords.latitude, lng: coords.longitude });
        } catch {
          setForm((f) => ({ ...f, lat: coords.latitude, lng: coords.longitude }));
          toast.success("Location pinned. Add the house / street details and save.");
        }
        setLocating(false);
      },
      () => { setLocating(false); toast.error("Could not get your location"); },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }

  function submit(e) {
    e.preventDefault();
    const body = { label: form.label, addressLine: form.addressLine || text, city: form.city };
    if (form.lat != null) Object.assign(body, { lat: form.lat, lng: form.lng });
    add.mutate(body);
  }

  const currentStore = info?.store;

  return (
    <div className="page-in">
      <PageHeader title="Delivery addresses" subtitle="Your delivery address decides which store you shop from. Pick the nearest one." />

      {currentStore && (
        <div className="hero-animated relative mb-6 flex flex-wrap items-center gap-4 overflow-hidden rounded-[22px] bg-gradient-to-br from-[#0f9488] via-[#0b766d] to-[#095e57] p-5 text-white shadow-card">
          <span aria-hidden className="float-slow absolute -right-6 -top-8 h-32 w-32 rounded-full bg-white/10" />
          <span className="relative grid h-12 w-12 place-items-center rounded-2xl bg-white/15"><Store size={24} aria-hidden /></span>
          <div className="relative min-w-0 flex-1 leading-tight">
            <p className="text-xs font-bold uppercase tracking-[1.3px] text-[#ffc4ad]">Shopping from</p>
            <strong className="block truncate text-lg">{currentStore.storeName || "Your store"}</strong>
            <span className="mt-1 flex flex-wrap items-center gap-x-3 text-[13px] text-white/80">
              <span className="flex items-center gap-1"><Zap size={13} aria-hidden /> ~{estimateMinutes(currentStore.distanceKm)} min delivery</span>
              <span className="flex items-center gap-1"><Clock size={13} aria-hidden /> {currentStore.isOpen === false ? "Closed now" : "Open now"}</span>
              {currentStore.distanceKm != null && <span>{currentStore.distanceKm} km away</span>}
            </span>
          </div>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
        {/* add a new address */}
        <section aria-labelledby="add-title" className="card h-fit p-5 lg:sticky lg:top-[calc(var(--hdr,76px)+16px)]">
          <h2 id="add-title" className="mb-4 text-lg">Add a new address</h2>
          <form onSubmit={submit} className="space-y-4">
            <button type="button" className="btn-ghost btn-lg w-full" onClick={useMyLocation} disabled={locating}>
              {locating ? <Loader2 size={18} className="animate-spin" aria-hidden /> : <Crosshair size={18} className="text-brand" aria-hidden />} {locating ? "Detecting..." : form.lat != null ? "Location pinned" : "Use my current location"}
            </button>

            <div className="relative">
              <label className="label" htmlFor="line">Search your area or street</label>
              <div className="input-group">
                <span className="input-affix">{searching ? <Loader2 size={16} className="animate-spin" /> : <Search size={16} />}</span>
                <input id="line" className="input" required value={text} onChange={(e) => { setText(e.target.value); setForm((f) => ({ ...f, lat: null, lng: null, addressLine: e.target.value })); }} placeholder="House 12, Block 13-D, Gulshan-e-Iqbal" autoComplete="off" />
              </div>
              {suggestions.length > 0 && (
                <ul className="absolute z-20 mt-1.5 w-full overflow-hidden rounded-2xl border border-line bg-card p-1 shadow-pop">
                  {suggestions.map((p, i) => (
                    <li key={p.placeId || i}>
                      <button type="button" onClick={() => choose(p)} className="flex w-full items-start gap-2.5 rounded-xl p-2.5 text-left text-[13px] hover:bg-surface3">
                        <MapPin size={16} className="mt-0.5 shrink-0 text-brand" aria-hidden /> <span className="line-clamp-2">{p.formattedAddress || p.addressLine1}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              {form.lat != null && <p className="mt-1.5 flex items-center gap-1 text-xs font-semibold text-success"><Check size={13} aria-hidden /> Exact location pinned</p>}
            </div>

            <div>
              <span className="label">Save as</span>
              <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Address label">
                {LABELS.map(([key, Icon, name]) => (
                  <button key={key} type="button" role="radio" aria-checked={form.label === key} onClick={() => setForm({ ...form, label: key })} className={`flex items-center justify-center gap-1.5 rounded-xl border py-2.5 text-[13px] font-bold transition ${form.label === key ? "border-brand bg-brand/10 text-brand-dark" : "border-line hover:border-brand/40"}`}>
                    <Icon size={15} aria-hidden /> {name}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="label" htmlFor="city">City</label>
              <input id="city" className="input" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
            </div>
            <button className="btn-primary btn-lg w-full" disabled={add.isPending}>{add.isPending ? "Saving..." : "Save address"}</button>
          </form>
        </section>

        {/* saved addresses */}
        <section aria-label="Saved addresses">
          <h2 className="mb-3 text-lg">Saved addresses {addresses?.length > 0 && <span className="text-sm font-medium text-ink-3">({addresses.length})</span>}</h2>
          {isLoading ? (
            <ul className="space-y-3">{[0, 1].map((i) => <li key={i} className="skeleton h-28 rounded-[22px]" />)}</ul>
          ) : isError ? <ErrorState message={errorMessage(error)} onRetry={refetch} /> : addresses.length === 0 ? (
            <EmptyState title="No addresses yet" text="Add one so we can find the nearest store to you." />
          ) : (
            <ul className="space-y-3">
              {addresses.map((a, i) => {
                const Icon = iconFor(a.label);
                return (
                  <li key={a._id} className={`card animate-[rise_.45s_cubic-bezier(.2,.8,.2,1)_both] p-4 transition hover:shadow-pop ${a.isDefault ? "!border-brand/60 ring-1 ring-brand/20" : ""}`} style={{ animationDelay: `${i * 60}ms` }}>
                    <div className="flex items-start gap-3.5">
                      <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-2xl ${a.isDefault ? "bg-brand-solid text-white" : "bg-brand/10 text-brand"}`}><Icon size={20} aria-hidden /></span>
                      <div className="min-w-0 flex-1">
                        <p className="flex items-center gap-2 font-bold capitalize">{a.label} {a.isDefault && <span className="rounded-full bg-brand/10 px-2 py-0.5 text-[11px] font-extrabold normal-case text-brand">Delivering here</span>}</p>
                        <p className="mt-0.5 text-[13.5px] text-ink-2">{a.addressLine}{a.city ? `, ${a.city}` : ""}</p>
                        <p className={`mt-2 inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-bold ${a.store ? "bg-brand/10 text-brand-dark" : "bg-danger/10 text-danger"}`}>
                          <Store size={13} aria-hidden /> {a.store ? `${a.store.storeName || "Store available"}${a.storeDistanceKm != null ? ` · ${a.storeDistanceKm} km` : ""}` : "No store delivers here yet"}
                        </p>
                      </div>
                      <button onClick={() => remove.mutate(a._id)} className="rounded-full p-2 text-ink-3 transition hover:bg-danger/10 hover:text-danger" aria-label={`Delete ${a.label} address`}><Trash2 className="h-4 w-4" /></button>
                    </div>
                    {!a.isDefault && <button className="btn-ghost mt-3.5" onClick={() => makeDefault.mutate(a._id)} disabled={makeDefault.isPending}>Deliver here</button>}
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

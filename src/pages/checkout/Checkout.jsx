import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { Banknote, Check, CreditCard, MapPin, Plus, ShieldCheck, Store, Truck } from "lucide-react";
import { useAddresses, useCart, useMyStore } from "../../hooks/useShop.js";
import * as shop from "../../api/shop.js";
import { formatPKR } from "../../utils/format.js";
import { errorMessage } from "../../utils/errors.js";
import { EmptyState, Spinner } from "../../components/common/States.jsx";
import { BRAND } from "../../utils/brand.js";
import PageHeader from "../../components/common/PageHeader.jsx";
import ProductImage from "../../components/common/ProductImage.jsx";

const CARD_ENABLED = !!import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY;

function Steps({ step }) {
  const steps = ["Cart", "Address", "Payment", "Confirm"];
  return (
    <ol className="mb-5 flex items-center gap-2 text-xs sm:text-sm" aria-label="Checkout steps">
      {steps.map((label, i) => (
        <li key={label} className="flex flex-1 items-center gap-2" aria-current={i === step ? "step" : undefined}>
          <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-full text-xs font-bold ${i < step ? "bg-brand-solid text-white" : i === step ? "bg-brand-amber text-[#5a2410]" : "bg-surface3 text-ink-2"}`}>{i < step ? <Check className="h-3.5 w-3.5" /> : i + 1}</span>
          <span className={i <= step ? "font-semibold text-brand-dark" : "text-ink-2"}>{label}</span>
          {i < steps.length - 1 && <span className="h-px flex-1 bg-line-strong" aria-hidden />}
        </li>
      ))}
    </ol>
  );
}

export default function CheckoutPage() {
  const { data: cart, isLoading } = useCart();
  const { data: addresses, isLoading: addrLoading } = useAddresses();
  const { data: storeInfo } = useMyStore();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [method, setMethod] = useState("cod");
  const [addressId, setAddressId] = useState("");

  const cartStoreId = String(cart?.vendor?._id || cart?.vendor || storeInfo?.store?._id || "");
  // An address can be used for this cart when the same store serves it.
  const usable = (a) => !!a.store && String(a.store._id || a.store) === cartStoreId;

  useEffect(() => {
    if (!addresses?.length || addressId) return;
    const pick = addresses.find((a) => a.isDefault && usable(a)) || addresses.find(usable);
    if (pick) setAddressId(pick._id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [addresses, cartStoreId]);

  const place = useMutation({
    mutationFn: () => shop.placeOrder(addressId, method === "card" ? "stripe" : "cod"),
    onSuccess: (order) => {
      qc.invalidateQueries({ queryKey: ["cart"] });
      qc.invalidateQueries({ queryKey: ["orders"] });
      navigate(`/orders/${order._id}`, { replace: true, state: { justPlaced: true } });
    },
    onError: (err) => toast.error(errorMessage(err)),
  });

  if (isLoading || addrLoading) return <Spinner />;
  if (!cart?.items?.length) {
    return <EmptyState title="Your cart is empty" text="Add something from the store first." action={<Link to="/" className="btn-primary">Continue shopping</Link>} />;
  }

  const closed = storeInfo?.store?.isOpen === false;
  const ready = cart.canCheckout && !!addressId && !closed;
  const step = !addressId ? 1 : 2;
  // The store's estimate is for the default address only; another address gets its fee when the order is placed.
  const feeEstimate = addresses?.find((a) => a._id === addressId)?.isDefault ? storeInfo?.store?.deliveryFee : null;

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader title="Checkout" subtitle={`Delivered by ${BRAND}`} />
      <Steps step={step} />

      <div className="grid gap-6 md:grid-cols-5">
        <div className="space-y-5 md:col-span-3">
          <section className="card p-4" aria-labelledby="deliver">
            <div className="mb-3 flex items-center justify-between">
              <h2 id="deliver" className="flex items-center gap-2 text-base"><MapPin className="h-4 w-4 text-brand" aria-hidden /> Delivery address</h2>
              <Link to="/addresses" className="flex items-center gap-1 text-sm font-semibold text-brand"><Plus className="h-4 w-4" aria-hidden /> New address</Link>
            </div>
            {!addresses?.length ? (
              <div className="rounded-xl bg-brand-surface p-4 text-center text-sm">
                <p className="mb-3">Add a delivery address to continue.</p>
                <Link to="/addresses" className="btn-primary">Add address</Link>
              </div>
            ) : (
              <ul className="space-y-2" role="radiogroup" aria-label="Delivery address">
                {addresses.map((a) => {
                  const ok = usable(a);
                  const selected = addressId === a._id;
                  return (
                    <li key={a._id}>
                      <label className={`flex gap-3 rounded-xl border-2 p-3 transition ${selected ? "border-brand bg-brand/5" : "border-line"} ${ok ? "cursor-pointer hover:border-brand/60" : "cursor-not-allowed opacity-60"}`}>
                        <input type="radio" name="address" className="mt-1 accent-brand" disabled={!ok} checked={selected} onChange={() => setAddressId(a._id)} />
                        <span className="min-w-0 flex-1">
                          <span className="flex items-center gap-2 text-sm font-semibold capitalize">{a.label}{a.isDefault && <span className="rounded-full bg-brand/10 px-2 py-0.5 text-[11px] font-semibold normal-case text-brand">Default</span>}</span>
                          <span className="block text-sm text-ink-2">{a.addressLine}{a.city ? `, ${a.city}` : ""}</span>
                          <span className={`mt-1 flex items-center gap-1 text-xs ${ok ? "text-brand" : "text-warning"}`}>
                            <Store className="h-3.5 w-3.5" aria-hidden />
                            {!a.store ? "We do not deliver here yet" : ok ? "We deliver to this address" : "This address is in a different delivery area than your cart. Make it your default address to shop for it."}
                          </span>
                        </span>
                      </label>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <fieldset className="card p-4">
            <legend className="sr-only">Payment method</legend>
            <h2 aria-hidden className="mb-3 flex items-center gap-2 text-base"><CreditCard className="h-4 w-4 text-brand" /> Payment method</h2>
            <label className={`mb-2 flex cursor-pointer items-center gap-3 rounded-xl border-2 p-3 ${method === "cod" ? "border-brand bg-brand/5" : "border-line"}`}>
              <input type="radio" name="pay" className="accent-brand" checked={method === "cod"} onChange={() => setMethod("cod")} />
              <Banknote className="h-5 w-5 text-brand" aria-hidden />
              <span className="flex-1"><span className="block text-sm font-semibold">Cash on delivery</span><span className="text-xs text-ink-2">Pay the rider when your order arrives</span></span>
            </label>
            <label className={`flex items-center gap-3 rounded-xl border-2 p-3 ${method === "card" ? "border-brand bg-brand/5" : "border-line"} ${CARD_ENABLED ? "cursor-pointer" : "opacity-50"}`}>
              <input type="radio" name="pay" className="accent-brand" disabled={!CARD_ENABLED} checked={method === "card"} onChange={() => setMethod("card")} />
              <CreditCard className="h-5 w-5 text-brand" aria-hidden />
              <span className="flex-1"><span className="block text-sm font-semibold">Card</span><span className="text-xs text-ink-2">{CARD_ENABLED ? "Pay securely on the next step (Stripe test mode)" : "Not configured"}</span></span>
            </label>
          </fieldset>
        </div>

        <aside className="md:col-span-2">
          <div className="card sticky top-[calc(var(--hdr,96px)+16px)] overflow-hidden">
            <div className="bg-hero px-4 py-2 text-sm font-semibold text-white">Order summary</div>
            <div className="p-4">
              <ul className="mb-3 max-h-56 space-y-2 overflow-y-auto">
                {cart.items.map((i) => (
                  <li key={i._id} className="flex items-center gap-2 text-sm">
                    <ProductImage product={i.product || { name: i.name }} width={96} className="h-10 w-10 shrink-0 rounded-lg bg-brand-surface" />
                    <span className="min-w-0 flex-1 truncate">{i.quantity} x {i.name}</span>
                    <span className="font-medium">{formatPKR(i.price * i.quantity)}</span>
                  </li>
                ))}
              </ul>
              <dl className="space-y-1 border-t pt-3 text-sm">
                <div className="flex justify-between"><dt>Subtotal</dt><dd className="font-semibold">{formatPKR(cart.subtotal)}</dd></div>
                <div className="flex justify-between text-ink-2"><dt className="flex items-center gap-1"><Truck className="h-3.5 w-3.5" aria-hidden /> Delivery</dt><dd>{cart.freeDelivery ? "Free" : feeEstimate != null ? formatPKR(feeEstimate) : "Added when you place the order"}</dd></div>
              </dl>
              {closed && <p className="mt-3 rounded-lg bg-danger/10 p-2 text-sm text-danger">{BRAND} is closed right now. Try again when it opens.</p>}
              {cart.amountToMinimum > 0 && <p className="mt-3 rounded-lg bg-warning/10 p-2 text-sm text-warning">Add {formatPKR(cart.amountToMinimum)} more (minimum {formatPKR(cart.minOrderAmount)}).</p>}
              {!addressId && addresses?.length > 0 && <p className="mt-3 rounded-lg bg-warning/10 p-2 text-sm text-warning">Choose a delivery address.</p>}
              <button className="btn-amber mt-4 w-full py-3 text-base" disabled={!ready || place.isPending} onClick={() => place.mutate()}>
                {place.isPending ? "Placing order..." : method === "card" ? "Place order and pay" : "Place order"}
              </button>
              <p className="mt-2 flex items-center justify-center gap-1 text-xs text-ink-2"><ShieldCheck className="h-3.5 w-3.5" aria-hidden /> Prices and totals are confirmed by the store system.</p>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

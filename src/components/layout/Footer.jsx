import { Link } from "react-router-dom";
import { ArrowUp, Banknote, Clock, CreditCard, MapPin, ShieldCheck, Store, Timer, Truck } from "lucide-react";
import { useMyStore } from "../../hooks/useShop.js";
import { useLocationPref } from "../../store/location.js";
import { BRAND } from "../../utils/brand.js";
import Reveal from "../common/Reveal.jsx";

const PROMISES = [
  [Timer, "Fast delivery", "From the store nearest to you"],
  [Truck, "Live tracking", "Follow your rider on the map"],
  [ShieldCheck, "Fresh and safe", "Checked before dispatch"],
];

const ACCOUNT_LINKS = [
  ["/profile", "Edit profile"],
  ["/orders", "My orders"],
  ["/track", "Track order"],
  ["/addresses", "My addresses"],
  ["/wishlist", "My likes"],
];

function Column({ title, children }) {
  return (
    <div>
      <h3 className="mb-4 text-[13px] font-bold uppercase tracking-[1.3px] !text-white/60">{title}</h3>
      <ul className="space-y-2.5 text-[13.5px]">{children}</ul>
    </div>
  );
}

const FooterLink = ({ to, children }) => (
  <li><Link to={to} className="inline-block text-white/85 transition hover:translate-x-1 hover:text-white">{children}</Link></li>
);

/** Site footer: promise cards, your store, shop / account columns, payment methods and copyright. */
export default function Footer() {
  const { data: info } = useMyStore();
  const openModal = useLocationPref((s) => s.openModal);
  const store = info?.store;

  return (
    <footer className="relative mt-16 pb-[var(--bottom)]">
      {/* promise cards overlap the top edge of the footer */}
      <div className="relative z-10 mx-auto -mb-8 max-w-[1280px] px-4 sm:px-7">
        <Reveal>
          <ul className="grid gap-3 rounded-[22px] border border-line bg-card p-4 shadow-pop sm:grid-cols-3 sm:p-5">
            {PROMISES.map(([Icon, title, text]) => (
              <li key={title} className="flex items-center gap-3">
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-brand/10 text-brand"><Icon size={22} aria-hidden /></span>
                <span className="leading-tight"><strong className="block text-sm">{title}</strong><span className="text-[13px] text-ink-2">{text}</span></span>
              </li>
            ))}
          </ul>
        </Reveal>
      </div>

      <div className="bg-hero pt-16 text-white">
        <div className="mx-auto max-w-[1280px] px-4 sm:px-7">
          <div className="grid gap-10 py-10 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1.2fr]">
            <div>
              <span className="inline-flex items-center gap-2.5">
                <img src="/logo.png" alt="" width="40" height="40" className="h-10 w-10 rounded-xl object-cover" />
                <strong className="text-[19px] font-extrabold tracking-tight">Fauran Mart</strong>
              </span>
              <p className="mt-4 max-w-xs text-[13.5px] leading-relaxed text-white/75">{BRAND} brings groceries from your neighbourhood store to your door, with live tracking from the shelf to your doorstep.</p>
              {store && (
                <div className="mt-5 max-w-xs rounded-2xl border border-white/15 bg-white/10 p-3.5 backdrop-blur">
                  <p className="flex items-center gap-2 text-sm font-bold"><Store size={16} aria-hidden /> {store.storeName || "Your store"}</p>
                  <p className="mt-1 flex items-center gap-2 text-xs text-white/75"><Clock size={13} aria-hidden /> {store.isOpen === false ? "Closed right now" : "Open now"}{store.distanceKm != null ? ` · ${store.distanceKm} km away` : ""}</p>
                  <button onClick={openModal} className="mt-2 flex items-center gap-1.5 text-xs font-bold text-[#ffc4ad] hover:underline"><MapPin size={13} aria-hidden /> Change delivery location</button>
                </div>
              )}
            </div>
            <Column title="Shop">
              <FooterLink to="/">Home</FooterLink>
              <FooterLink to="/products">All products</FooterLink>
              <FooterLink to="/products?deals=1">Best offers</FooterLink>
                          </Column>
            <Column title="My account">
              {ACCOUNT_LINKS.map(([to, label]) => <FooterLink key={to} to={to}>{label}</FooterLink>)}
            </Column>
            <Column title="We accept">
              <li className="flex items-center gap-2 text-white/85"><Banknote size={17} className="text-[#ffc4ad]" aria-hidden /> Cash on delivery</li>
              <li className="flex items-center gap-2 text-white/85"><CreditCard size={17} className="text-[#ffc4ad]" aria-hidden /> Debit / credit card</li>
            </Column>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/15 py-5 text-xs text-white/65">
            <p>&copy; {new Date().getFullYear()} {BRAND}. All rights reserved.</p>
            <button onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })} className="flex items-center gap-1.5 rounded-full bg-white/10 px-3.5 py-1.5 font-semibold text-white transition hover:bg-white/20">
              Back to top <ArrowUp size={14} aria-hidden />
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}

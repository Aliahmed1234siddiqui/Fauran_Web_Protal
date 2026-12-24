import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { ShoppingCart } from "lucide-react";
import { useUi } from "../../store/ui.js";
import { useCart } from "../../hooks/useShop.js";
import Logo from "./Logo.jsx";
import ProfileDropdown from "./ProfileDropdown.jsx";
import LocationPill from "../location/LocationPill.jsx";

/** Slim header: the logo on the left, and only three icons on the right: delivery address, cart and account. */
export default function Header() {
  const openCart = useUi((s) => s.openCart);
  const { data: cart } = useCart();
  const stickyRef = useRef(null);
  const count = (cart?.items || []).reduce((n, i) => n + i.quantity, 0);

  // the 3D store fills the screen below the header, so it needs the header height
  useEffect(() => {
    const el = stickyRef.current;
    if (!el) return undefined;
    const set = () => document.documentElement.style.setProperty("--hdr", `${el.offsetHeight}px`);
    set();
    const ro = new ResizeObserver(set);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <header ref={stickyRef} className="sticky top-0 z-40 border-b border-line bg-card/90 shadow-card backdrop-blur-xl">
      <div className="mx-auto flex h-[68px] max-w-[1280px] items-center justify-between gap-3 px-4 sm:px-7">
        <Link to="/" aria-label="Fauran Mart home" className="shrink-0 transition hover:scale-[1.02]">
          <Logo tagline="Fresh groceries" />
        </Link>

        <div className="flex items-center gap-1.5 sm:gap-2.5">
          <LocationPill />
          <button data-cart-button onClick={openCart} className="relative grid h-11 w-11 place-items-center rounded-full border border-line bg-card text-ink shadow-card transition hover:border-brand/50 hover:bg-surface3" aria-label={`Open cart, ${count} items`} title="Cart">
            <ShoppingCart size={20} aria-hidden />
            {count > 0 && <span key={count} className="absolute -right-1 -top-1 grid h-5 min-w-5 animate-[badge_.35s_ease-out] place-items-center rounded-full bg-brand-amber px-1 text-[11px] font-bold text-[#5a2410]">{count}</span>}
          </button>
          <ProfileDropdown />
        </div>
      </div>
    </header>
  );
}

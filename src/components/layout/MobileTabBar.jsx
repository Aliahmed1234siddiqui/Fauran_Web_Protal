import { NavLink } from "react-router-dom";
import { Heart, Navigation, ShoppingCart, Store, UserRound } from "lucide-react";
import { useUi } from "../../store/ui.js";
import { useWishlist } from "../../store/wishlist.js";
import { useCart, useLoggedIn } from "../../hooks/useShop.js";

const tab = ({ isActive }) => `relative flex flex-1 flex-col items-center gap-0.5 py-2 text-[11px] font-semibold ${isActive ? "text-brand" : "text-ink-3"}`;
const Dot = ({ n }) => (n > 0 ? <span className="absolute -right-2.5 -top-1.5 grid h-4 min-w-4 place-items-center rounded-full bg-brand-amber px-1 text-[10px] font-bold text-[#5a2410]">{n}</span> : null);

/** Bottom navigation on phones (the desktop nav bar is hidden there). */
export default function MobileTabBar() {
  const openCart = useUi((s) => s.openCart);
  const { data: cart } = useCart();
  const loggedIn = useLoggedIn();
  const { count: likes } = useWishlist();
  const count = (cart?.items || []).reduce((n, i) => n + i.quantity, 0);
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 flex rounded-t-[22px] border-t border-line bg-card px-2 shadow-[0_-8px_24px_rgba(10,60,52,.12)] sm:hidden" aria-label="Main mobile">
      <NavLink to="/" end className={tab}><Store size={20} aria-hidden /> Shop</NavLink>
      <NavLink to="/track" className={tab}><Navigation size={20} aria-hidden /> Track</NavLink>
      <button data-cart-button onClick={openCart} className="relative flex flex-1 flex-col items-center gap-0.5 py-2 text-[11px] font-semibold text-ink-3" aria-label={`Open cart, ${count} items`}>
        <span className="relative"><ShoppingCart size={20} aria-hidden /><Dot n={count} /></span> Cart
      </button>
      <NavLink to="/wishlist" className={tab}><span className="relative"><Heart size={20} aria-hidden /><Dot n={likes} /></span> Likes</NavLink>
      <NavLink to={loggedIn ? "/profile" : "/login"} className={tab}><UserRound size={20} aria-hidden /> {loggedIn ? "Profile" : "Sign in"}</NavLink>
    </nav>
  );
}

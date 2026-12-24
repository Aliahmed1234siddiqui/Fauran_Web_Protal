import { useCallback, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Bell, ChevronDown, Headset, Heart, LogIn, LogOut, MapPin, MessageCircle, Moon, Navigation, Receipt, Sun, UserCog } from "lucide-react";
import { useAuth } from "../../store/auth.js";
import { useTheme } from "../../store/theme.js";
import { useWishlist } from "../../store/wishlist.js";
import useDismiss from "../../hooks/useDismiss.js";
import useLogout from "../../hooks/useLogout.js";
import { useOpenChat, useUnread } from "../../hooks/useChat.js";
import Avatar from "../common/Avatar.jsx";

const ITEM = "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[13.5px] font-semibold text-ink transition hover:bg-surface3";

/** Account menu in the header: edit profile, orders, addresses, likes, theme and logout. */
export default function ProfileDropdown() {
  const user = useAuth((s) => s.user);
  const token = useAuth((s) => s.token);
  const location = useLocation();
  const theme = useTheme((s) => s.theme);
  const toggleTheme = useTheme((s) => s.toggle);
  const { count: likes } = useWishlist();
  const signOut = useLogout();
  const unread = useUnread();
  const support = useOpenChat();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const close = useCallback(() => setOpen(false), []);
  useDismiss(ref, open, close);

  const link = (to, Icon, label, extra) => (
    <Link to={to} onClick={close} className={ITEM} role="menuitem">
      <Icon size={17} className="text-brand" aria-hidden /> <span className="flex-1">{label}</span> {extra}
    </Link>
  );

  const badge = (n) => n > 0 && <span className="rounded-full bg-brand-amber px-2 py-0.5 text-xs font-bold text-[#5a2410]">{n}</span>;

  if (!token) {
    return (
      <div className="flex items-center gap-2">
        <Link to="/login" state={{ from: location.pathname + location.search }} className="btn-primary !px-4 !py-2 text-[13px]"><LogIn size={15} aria-hidden /> Sign in</Link>
        <Link to="/register" className="btn-ghost hidden !px-4 !py-2 text-[13px] md:inline-flex">Create account</Link>
      </div>
    );
  }

  return (
    <div ref={ref} className="relative">
      <button onClick={() => setOpen((o) => !o)} aria-haspopup="menu" aria-expanded={open} className="flex items-center gap-2.5 rounded-full py-1 pl-1 pr-2 transition hover:bg-surface3">
        <span className="relative">
          <Avatar user={user} size={38} />
          {unread.chats + unread.notifications > 0 && <span className="absolute -right-0.5 -top-0.5 h-3 w-3 rounded-full border-2 border-card bg-brand-amber" role="status" aria-label="You have unread messages or notifications" />}
        </span>
        <span className="hidden text-left leading-tight xl:block">
          <small className="block text-[11px] text-ink-3">Hello, {user?.name?.split(" ")[0] || "there"}</small>
          <strong className="block text-[13px]">My account</strong>
        </span>
        <ChevronDown size={15} className={`hidden text-ink-3 transition xl:block ${open ? "rotate-180" : ""}`} aria-hidden />
      </button>

      {open && (
        <div role="menu" className="absolute right-0 top-[calc(100%+10px)] z-50 w-72 origin-top-right animate-[pop_.15s_ease-out] rounded-2xl border border-line bg-card p-2 shadow-pop">
          <div className="mb-1 flex items-center gap-3 rounded-xl bg-surface2 p-3">
            <Avatar user={user} size={44} />
            <div className="min-w-0 leading-tight">
              <strong className="block truncate text-sm">{user?.name}</strong>
              <span className="block truncate text-xs text-ink-2">{user?.email}</span>
            </div>
          </div>
          {link("/profile", UserCog, "Edit profile")}
          {link("/orders", Receipt, "My orders")}
          {link("/track", Navigation, "Track order")}
          {link("/messages", MessageCircle, "Messages", badge(unread.chats))}
          {link("/notifications", Bell, "Notifications", badge(unread.notifications))}
          <button onClick={() => { close(); support.mutate({ with: "support" }); }} className={ITEM} role="menuitem">
            <Headset size={17} className="text-brand" aria-hidden /> Help from Fauran Support
          </button>
          {link("/addresses", MapPin, "My addresses")}
          {link("/wishlist", Heart, "My likes", likes > 0 && <span className="rounded-full bg-brand/10 px-2 py-0.5 text-xs font-bold text-brand">{likes}</span>)}
          <button onClick={toggleTheme} className={ITEM} role="menuitem">
            {theme === "dark" ? <Sun size={17} className="text-brand" aria-hidden /> : <Moon size={17} className="text-brand" aria-hidden />}
            {theme === "dark" ? "Light mode" : "Dark mode"}
          </button>
          <div className="my-1 border-t border-line" />
          <button onClick={() => { close(); signOut(); }} className={`${ITEM} !text-danger hover:!bg-danger/10`} role="menuitem">
            <LogOut size={17} aria-hidden /> Log out
          </button>
        </div>
      )}
    </div>
  );
}

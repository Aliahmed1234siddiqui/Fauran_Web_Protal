import { Outlet, useMatch } from "react-router-dom";
import Header from "./Header.jsx";
import Footer from "./Footer.jsx";
import MobileTabBar from "./MobileTabBar.jsx";
import CartDrawer from "../cart/CartDrawer.jsx";
import ProductModal from "../product/ProductModal.jsx";
import AddedBar from "../cart/AddedBar.jsx";
import CartBar from "../cart/CartBar.jsx";
import LocationModal from "../location/LocationModal.jsx";
import { useUi } from "../../store/ui.js";
import { useLiveUpdates } from "../../hooks/useChat.js";

/** Page frame for signed-in pages: header, content, footer, phone tab bar and the global drawers. */
export default function Layout() {
  useLiveUpdates();
  const onHome = !!useMatch({ path: "/", end: true });
  const immersive = useUi((s) => s.compactHeader) && onHome; // 3D store: no footer, full-height page

  return (
    <div className="min-h-screen">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded focus:bg-card focus:p-2">
        Skip to content
      </a>
      <Header />
      <main id="main" className={immersive ? "" : "mx-auto max-w-[1280px] px-4 pb-6 pt-6 sm:px-7"}>
        <Outlet />
      </main>
      {!immersive && <Footer />}
      <MobileTabBar />
      <CartDrawer />
      <ProductModal />
      <AddedBar />
      <LocationModal />
      {!immersive && <CartBar />}
    </div>
  );
}

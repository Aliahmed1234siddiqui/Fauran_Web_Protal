import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import { Box, Globe, Zap } from "lucide-react";
import { BRAND } from "../../utils/brand.js";
import { flattenCatalog, useAddToCart, useCatalog, useLoggedIn, useMyStore } from "../../hooks/useShop.js";
import { buildStoreLayout } from "../../scene/layout.js";
import { walkToProduct } from "../../scene/navigation.js";
import { useUi } from "../../store/ui.js";
import WebsiteView from "./WebsiteView.jsx";
import SearchBox from "../../components/search/SearchBox.jsx";
import { EmptyState, ErrorState, Spinner } from "../../components/common/States.jsx";
import { errorMessage } from "../../utils/errors.js";
import { estimateMinutes } from "../../utils/eta.js";
import { isLowEndDevice, webglSupported } from "../../utils/capability.js";

const Store3D = lazy(() => import("../../scene/Store3D.jsx"));
const VIEW_KEY = "fauran_view";

/** The two ways to shop: the walk-in 3D store, and the regular website. */
const VIEWS = [
  ["3d", Box, "Store View", "Walk the aisles in 3D"],
  ["web", Globe, "Website View", "Browse like a shopping site"],
];

function initialView() {
  const supported = webglSupported();
  let saved = null;
  try {
    saved = localStorage.getItem(VIEW_KEY);
  } catch {
    /* storage can be blocked */
  }
  if (!supported) return "web";
  if (saved === "3d" || saved === "web") return saved;
  if (saved) return "web"; // older saved values (shelf / list) are now the Website View
  return isLowEndDevice() ? "web" : "3d";
}

function StoreBadge({ store, etaMin }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <img src="/logo.png" alt="" width="40" height="40" className="h-10 w-10 shrink-0 rounded-xl object-cover" />
      <div className="min-w-0">
        <h1 className="truncate text-base leading-tight">{BRAND}</h1>
        <p className="flex flex-wrap items-center gap-x-2.5 text-xs text-ink-2">
          <span className={store.isOpen === false ? "font-semibold text-danger" : "font-semibold text-brand"}>{store.isOpen === false ? "Closed now" : "Open"}</span>
          <span className="inline-flex items-center gap-0.5 font-semibold text-ink"><Zap className="h-3 w-3 fill-brand-amber text-brand-amber" aria-hidden />~{etaMin} min</span>
        </p>
      </div>
    </div>
  );
}

function ViewSwitch({ view, onChange }) {
  return (
    <div className="inline-flex rounded-2xl border border-line bg-card p-1 shadow-card" role="group" aria-label="Shopping view">
      {VIEWS.map(([key, Icon, label, hint]) => (
        <button key={key} onClick={() => onChange(key)} aria-pressed={view === key} title={hint} className={`flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-[13px] font-bold transition ${view === key ? "bg-brand-solid text-white shadow-sm" : "text-ink-2 hover:bg-surface2"}`}>
          <Icon className="h-4 w-4" aria-hidden /> <span className="hidden sm:inline">{label}</span>
        </button>
      ))}
    </div>
  );
}

export default function StorePage() {
  const storeQ = useMyStore();
  const catalogQ = useCatalog();
  const openProduct = useUi((s) => s.openProduct);
  const setCompactHeader = useUi((s) => s.setCompactHeader);
  const [params] = useSearchParams();
  const [savedView, setViewState] = useState(initialView);
  const [walkQuery, setWalkQuery] = useState(""); // the 3D view's own "walk to a product" search

  // a guest who tapped ADD was sent to sign in: once back, put that item in the cart
  const loggedIn = useLoggedIn();
  const location = useLocation();
  const navigate = useNavigate();
  const add = useAddToCart();
  const pendingAdd = location.state?.pendingAdd;
  useEffect(() => {
    if (!loggedIn || !pendingAdd) return;
    navigate(location.pathname + location.search, { replace: true, state: null }); // run it only once
    add.mutate(pendingAdd);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loggedIn, pendingAdd]);

  const view = savedView;
  const is3d = view === "3d";

  const setView = useCallback((next) => {
    setViewState(next);
    try {
      localStorage.setItem(VIEW_KEY, next);
    } catch {
      /* ignore */
    }
  }, []);

  // the 3D store gets the whole screen: the header shrinks to its logo row
  useEffect(() => {
    setCompactHeader(is3d);
    return () => setCompactHeader(false);
  }, [is3d, setCompactHeader]);

  const catalog = catalogQ.data;
  const categories = useMemo(() => catalog?.categories || [], [catalog]);
  const products = useMemo(() => flattenCatalog(catalog), [catalog]);
  const layout = useMemo(() => buildStoreLayout(categories), [categories]);

  const onPick = useCallback(
    (product) => {
      if (is3d && walkToProduct(layout, product)) return;
      openProduct(product);
    },
    [is3d, layout, openProduct]
  );

  const on3dFail = useCallback(() => {
    toast("The 3D store is not available on this device. Showing the website view instead.", { icon: "ℹ️" });
    setViewState("web");
  }, []);

  // old category links (/?cat=...) now live on the products page
  const legacyCat = params.get("cat");
  if (legacyCat) return <Navigate to={legacyCat === "deals" ? "/products?deals=1" : `/products?cat=${legacyCat}`} replace />;

  if (storeQ.isLoading || catalogQ.isLoading) return <Spinner label="Opening Fauran Mart" />;
  if (storeQ.isError) return <ErrorState message={errorMessage(storeQ.error)} onRetry={storeQ.refetch} />;

  const info = storeQ.data;
  if (!info?.store) {
    return (
      <EmptyState
        title={info?.reason === "no_address" ? "Add a delivery address" : "We do not deliver to your area yet"}
        text={info?.reason === "no_address" ? "Tell us where to deliver and we will check your area." : "Try another address, or check back soon."}
        action={<Link to="/addresses" className="btn-primary">Manage addresses</Link>}
      />
    );
  }
  if (catalogQ.isError) return <ErrorState message={errorMessage(catalogQ.error)} onRetry={catalogQ.refetch} />;

  const etaMin = estimateMinutes(info.store.distanceKm);
  const closedNote = info.store.isOpen === false && <p className={`text-sm text-warning ${is3d ? "bg-warning/10 px-4 py-1" : "mb-4"}`}>The store is closed. You can browse, but checkout opens when it does.</p>;

  if (is3d) {
    return (
      <div className="flex flex-col" style={{ height: "calc(100dvh - var(--hdr, 68px) - var(--bottom, 0px))" }}>
        <div className="flex flex-wrap items-center gap-3 bg-card px-4 py-2 shadow-sm">
          <StoreBadge store={info.store} etaMin={etaMin} />
          <SearchBox products={products} query={walkQuery} onQuery={setWalkQuery} onPick={onPick} placeholder="Find a product and walk to it" />
          <ViewSwitch view={view} onChange={setView} />
        </div>
        {closedNote}
        <div className="relative min-h-0 flex-1">
          <Suspense fallback={<Spinner label="Loading the 3D store" />}>
            <Store3D layout={layout} catalog={catalog} storeName={BRAND} storeId={info.store._id} onFail={on3dFail} />
          </Suspense>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <StoreBadge store={info.store} etaMin={etaMin} />
        <ViewSwitch view={view} onChange={setView} />
      </div>
      {closedNote}
      <WebsiteView categories={categories} onOpen3D={() => setView("3d")} etaMin={etaMin} />
    </>
  );
}

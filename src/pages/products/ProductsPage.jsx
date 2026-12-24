import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ChevronRight, Home, Search, SlidersHorizontal, X } from "lucide-react";
import { useCatalog, useMyStore } from "../../hooks/useShop.js";
import { discountPercent, effectivePrice, formatPKR } from "../../utils/format.js";
import { estimateMinutes } from "../../utils/eta.js";
import { EmptyState, ErrorState } from "../../components/common/States.jsx";
import { errorMessage } from "../../utils/errors.js";
import ProductCard from "../../components/product/ProductCard.jsx";
import FilterPanel from "../../components/products/FilterPanel.jsx";

const PAGE = 24;

const SORTS = {
  relevance: ["Relevance", null],
  low: ["Price: low to high", (a, b) => effectivePrice(a) - effectivePrice(b)],
  high: ["Price: high to low", (a, b) => effectivePrice(b) - effectivePrice(a)],
  discount: ["Biggest discount", (a, b) => discountPercent(b) - discountPercent(a)],
  name: ["Name: A to Z", (a, b) => a.name.localeCompare(b.name)],
};

const list = (v) => (v ? v.split(",").filter(Boolean) : []);

/** Every product of the store with filters (category, price, brand, offers, stock), sorting and search. The state lives in the URL, so it can be shared. */
export default function ProductsPage() {
  const catalogQ = useCatalog();
  const { data: info } = useMyStore();
  const [params, setParams] = useSearchParams();
  const [drawer, setDrawer] = useState(false);
  const [shown, setShown] = useState(PAGE);

  const filters = {
    q: params.get("q") || "",
    cats: list(params.get("cat")),
    brands: list(params.get("brand")),
    min: params.get("min") || "",
    max: params.get("max") || "",
    deals: params.get("deals") === "1",
    stock: params.get("stock") === "1",
    sort: SORTS[params.get("sort")] ? params.get("sort") : "relevance",
  };

  const set = (patch) => {
    const next = new URLSearchParams(params);
    for (const [k, v] of Object.entries(patch)) {
      const empty = v === "" || v == null || v === false || (Array.isArray(v) && v.length === 0);
      if (empty || (k === "sort" && v === "relevance")) next.delete(k);
      else next.set(k, Array.isArray(v) ? v.join(",") : v === true ? "1" : v);
    }
    setParams(next, { replace: true });
    setShown(PAGE);
  };
  const clearAll = () => { setParams({}, { replace: true }); setShown(PAGE); };

  const categories = useMemo(() => catalogQ.data?.categories || [], [catalogQ.data]);
  const all = useMemo(() => categories.flatMap((c) => c.products.map((p) => ({ ...p, categoryName: c.name }))), [categories]);
  const brands = useMemo(() => [...new Set(all.map((p) => p.brand).filter(Boolean))].sort(), [all]);
  const priceBounds = useMemo(() => {
    const prices = all.map(effectivePrice);
    return { lo: prices.length ? Math.floor(Math.min(...prices)) : 0, hi: prices.length ? Math.ceil(Math.max(...prices)) : 0 };
  }, [all]);

  const results = useMemo(() => {
    const q = filters.q.trim().toLowerCase();
    const min = filters.min === "" ? null : Number(filters.min);
    const max = filters.max === "" ? null : Number(filters.max);
    const rows = all.filter((p) => {
      if (filters.cats.length && !filters.cats.includes(p.category)) return false;
      if (filters.brands.length && !filters.brands.includes(p.brand)) return false;
      if (filters.deals && discountPercent(p) <= 0) return false;
      if (filters.stock && p.stock <= 0) return false;
      const price = effectivePrice(p);
      if (min != null && price < min) return false;
      if (max != null && price > max) return false;
      if (q && ![p.name, p.brand, p.categoryName, ...(p.tags || [])].some((v) => v?.toLowerCase().includes(q))) return false;
      return true;
    });
    const sorter = SORTS[filters.sort][1];
    return sorter ? rows.sort(sorter) : rows;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [all, params]);

  useEffect(() => { document.title = "All products | Fauran Mart"; window.scrollTo({ top: 0 }); }, []);

  if (catalogQ.isError) return <ErrorState message={errorMessage(catalogQ.error)} onRetry={catalogQ.refetch} />;

  const etaMin = estimateMinutes(info?.store?.distanceKm);
  const catName = (id) => categories.find((c) => c._id === id)?.name || "Category";
  const chips = [
    ...filters.cats.map((id) => [catName(id), () => set({ cat: filters.cats.filter((c) => c !== id) })]),
    ...filters.brands.map((b) => [b, () => set({ brand: filters.brands.filter((x) => x !== b) })]),
    ...(filters.deals ? [["Offers only", () => set({ deals: false })]] : []),
    ...(filters.stock ? [["In stock", () => set({ stock: false })]] : []),
    ...(filters.min !== "" || filters.max !== "" ? [[`${filters.min !== "" ? formatPKR(filters.min) : "Any"} – ${filters.max !== "" ? formatPKR(filters.max) : "Any"}`, () => set({ min: "", max: "" })]] : []),
    ...(filters.q ? [[`"${filters.q}"`, () => set({ q: "" })]] : []),
  ];

  const panel = <FilterPanel categories={categories} brands={brands} filters={filters} bounds={priceBounds} set={set} onClear={clearAll} activeCount={chips.length} />;
  const loading = catalogQ.isLoading;

  return (
    <div className="page-in">
      <nav aria-label="Breadcrumb" className="mb-3 flex items-center gap-1.5 text-[13px] text-ink-2">
        <Link to="/" className="flex items-center gap-1 font-semibold hover:text-brand"><Home size={14} aria-hidden /> Home</Link>
        <ChevronRight size={14} aria-hidden /> <span className="font-semibold text-ink">All products</span>
      </nav>

      <div className="flex items-start gap-6">
        <aside className="card sticky top-[calc(var(--hdr,76px)+16px)] hidden max-h-[calc(100dvh-var(--hdr,76px)-32px)] w-[272px] shrink-0 self-start overflow-y-auto p-4 lg:block" aria-label="Filters">
          {panel}
        </aside>

        <div className="min-w-0 flex-1">
          <div className="card mb-4 overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 bg-gradient-to-r from-brand/10 via-transparent to-brand-amber/15 px-4 py-3.5">
              <div>
                <h1 className="text-[22px] leading-tight">All products</h1>
                <p className="text-[13px] text-ink-2">{loading ? "Loading the shelves..." : `${results.length} of ${all.length} items`}{info?.store?.storeName ? ` from ${info.store.storeName}` : ""}</p>
              </div>
              <div className="flex items-center gap-2">
                <button onClick={() => setDrawer(true)} className="btn-ghost h-10 lg:hidden"><SlidersHorizontal size={16} aria-hidden /> Filters{chips.length > 0 && <span className="grid h-5 min-w-5 place-items-center rounded-full bg-brand-solid px-1 text-[11px] text-white">{chips.length}</span>}</button>
                <label className="flex items-center gap-2 text-[13px] text-ink-2">
                  <span className="hidden sm:inline">Sort by</span>
                  <select value={filters.sort} onChange={(e) => set({ sort: e.target.value })} className="input h-10 w-auto pr-8 text-[13px] font-semibold" aria-label="Sort products">
                    {Object.entries(SORTS).map(([k, [label]]) => <option key={k} value={k}>{label}</option>)}
                  </select>
                </label>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 border-t border-line px-4 py-2.5">
              <div className="input-group min-w-52 flex-1 sm:max-w-xs">
                <span className="input-affix"><Search size={15} aria-hidden /></span>
                <input className="input !h-9" value={filters.q} onChange={(e) => set({ q: e.target.value })} placeholder="Search in products" aria-label="Search in products" />
              </div>
              {chips.map(([label, remove]) => (
                <button key={label} onClick={remove} className="flex animate-[stepper_.2s_ease-out] items-center gap-1.5 rounded-full bg-brand/10 px-3 py-1.5 text-xs font-bold text-brand-dark hover:bg-brand/20">
                  {label} <X size={12} aria-hidden />
                </button>
              ))}
              {chips.length > 0 && <button onClick={clearAll} className="text-xs font-bold text-ink-2 underline-offset-2 hover:text-danger hover:underline">Clear all</button>}
            </div>
          </div>

          {/* category chips: quick switching without opening the filters */}
          {categories.length > 0 && (
            <div className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" role="tablist" aria-label="Categories">
              {[{ _id: "", name: "All" }, ...categories].map((c) => {
                const on = c._id === "" ? filters.cats.length === 0 : filters.cats.length === 1 && filters.cats[0] === c._id;
                return (
                  <button key={c._id || "all"} role="tab" aria-selected={on} onClick={() => set({ cat: c._id ? [c._id] : [] })} className={`whitespace-nowrap rounded-full px-4 py-2 text-[13px] font-bold transition ${on ? "bg-brand-solid text-white shadow-[var(--cta-shadow)]" : "border border-line bg-card text-ink-2 hover:border-brand/50 hover:text-ink"}`}>
                    {c.name}
                  </button>
                );
              })}
            </div>
          )}

          {loading ? (
            <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-4">{Array.from({ length: 8 }, (_, i) => <li key={i} className="skeleton h-[320px] rounded-[20px]" />)}</ul>
          ) : results.length === 0 ? (
            <EmptyState title="No products match" text="Try removing a filter or searching for something else." action={<button className="btn-primary" onClick={clearAll}>Clear filters</button>} />
          ) : (
            <>
              <ul className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 sm:gap-4 xl:grid-cols-4">
                {results.slice(0, shown).map((p, i) => (
                  <li key={p._id} className="flex animate-[rise_.5s_cubic-bezier(.2,.8,.2,1)_both]" style={{ animationDelay: `${Math.min(i % PAGE, 12) * 40}ms` }}>
                    <ProductCard product={p} etaMin={etaMin} />
                  </li>
                ))}
              </ul>
              {shown < results.length && (
                <div className="mt-8 text-center">
                  <p className="mb-3 text-xs text-ink-3">Showing {shown} of {results.length}</p>
                  <button onClick={() => setShown((n) => n + PAGE)} className="btn-primary btn-lg">Show more products</button>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* phone filter drawer */}
      {drawer && (
        <div className="fixed inset-0 z-[55] bg-black/50 animate-[fade_.2s_ease-out] lg:hidden" onMouseDown={(e) => e.target === e.currentTarget && setDrawer(false)}>
          <div role="dialog" aria-modal="true" aria-label="Filters" className="absolute inset-x-0 bottom-0 flex max-h-[88dvh] animate-[rise_.3s_ease-out] flex-col rounded-t-[26px] bg-card">
            <div className="flex items-center justify-between border-b border-line px-5 py-4">
              <h2 className="text-lg">Filters</h2>
              <button onClick={() => setDrawer(false)} aria-label="Close filters" className="grid h-9 w-9 place-items-center rounded-full bg-surface3"><X size={18} /></button>
            </div>
            <div className="overflow-y-auto p-5">{panel}</div>
            <div className="border-t border-line p-4"><button onClick={() => setDrawer(false)} className="btn-primary btn-lg w-full">Show {results.length} products</button></div>
          </div>
        </div>
      )}
    </div>
  );
}

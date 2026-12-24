import { useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, PackageSearch, Sparkles } from "lucide-react";
import { discountPercent } from "../../utils/format.js";
import { EmptyState } from "../../components/common/States.jsx";
import CountUp from "../../components/common/CountUp.jsx";
import Reveal from "../../components/common/Reveal.jsx";
import Hero from "../../components/home/Hero.jsx";
import Perks from "../../components/home/Perks.jsx";
import CategoryTiles from "../../components/home/CategoryTiles.jsx";
import ProductRow from "../../components/home/ProductRow.jsx";

const ROWS = 3; // the home page only previews a few aisles; the full list lives on /products

/**
 * The home page of the Website View: hero, categories, best offers and a short preview of a few aisles.
 * Everything else (all products, filters, search) is on the products page.
 */
export default function WebsiteView({ categories, onOpen3D, etaMin }) {
  const navigate = useNavigate();
  const all = useMemo(() => categories.flatMap((c) => c.products.map((p) => ({ ...p, categoryName: c.name }))), [categories]);
  const deals = useMemo(() => all.filter((p) => discountPercent(p) > 0 && p.stock > 0).sort((a, b) => discountPercent(b) - discountPercent(a)), [all]);
  const maxOff = deals[0] ? discountPercent(deals[0]) : 0;
  const preview = useMemo(() => [...categories].sort((a, b) => b.products.length - a.products.length).slice(0, ROWS), [categories]);

  const toProducts = (id) => navigate(id === "deals" ? "/products?deals=1" : id ? `/products?cat=${id}` : "/products");

  if (categories.length === 0) return <EmptyState title="Empty store, coming soon" text="This store has not listed any products yet." />;

  return (
    <div className="space-y-12 page-in">
      <Hero etaMin={etaMin} maxOff={maxOff} onShopDeals={() => toProducts(deals.length ? "deals" : null)} onStart={() => toProducts(null)} onOpen3D={onOpen3D} />
      <Reveal><Perks /></Reveal>
      <Reveal><CategoryTiles categories={categories} onPick={toProducts} /></Reveal>
      {deals.length > 0 && <Reveal><ProductRow title="Best offers" count={deals.length} products={deals} etaMin={etaMin} onSeeAll={() => toProducts("deals")} /></Reveal>}
      {preview.map((c) => <Reveal key={c._id}><ProductRow title={c.name} count={c.products.length} products={c.products} etaMin={etaMin} onSeeAll={() => toProducts(c._id)} /></Reveal>)}

      {/* call to action: the full catalog */}
      <Reveal>
        <section className="hero-animated relative overflow-hidden rounded-[26px] bg-gradient-to-br from-[#0f9488] via-[#0b766d] to-[#095e57] px-6 py-10 text-white shadow-pop sm:px-12">
          <span aria-hidden className="float-slow absolute -right-10 -top-12 h-48 w-48 rounded-full bg-white/10" />
          <span aria-hidden className="float-slower absolute bottom-[-40px] left-[40%] h-32 w-32 rounded-full bg-brand-amber/25" />
          <div className="relative flex flex-wrap items-center justify-between gap-6">
            <div className="max-w-lg">
              <p className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-[1.4px] text-[#ffc4ad]"><Sparkles size={14} aria-hidden /> The whole store</p>
              <h2 className="text-[26px] font-extrabold leading-tight !text-white sm:text-[32px]">Looking for something specific?</h2>
              <p className="mt-2 text-[14.5px] text-white/80">Filter by category, brand and price, or sort by the biggest discount.</p>
              <Link to="/products" className="btn-amber btn-lg group mt-5"><PackageSearch size={18} aria-hidden /> View all products <ArrowRight size={17} className="transition group-hover:translate-x-1" aria-hidden /></Link>
            </div>
            <dl className="grid grid-cols-3 gap-3 text-center">
              {[[all.length, "Products"], [categories.length, "Aisles"], [deals.length, "On offer"]].map(([n, label]) => (
                <div key={label} className="rounded-2xl border border-white/15 bg-white/10 px-5 py-4 backdrop-blur">
                  <dt className="sr-only">{label}</dt>
                  <dd className="text-[26px] font-extrabold leading-none"><CountUp to={n} /></dd>
                  <dd className="mt-1 text-xs font-semibold text-white/75">{label}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>
      </Reveal>
    </div>
  );
}

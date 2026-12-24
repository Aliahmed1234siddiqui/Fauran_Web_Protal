import { useRef } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import ProductCard from "../product/ProductCard.jsx";
import SectionTitle from "./SectionTitle.jsx";

/** One horizontally scrolling shelf of products with a "see all" link. */
export default function ProductRow({ title, count, products, etaMin, onSeeAll }) {
  const scroller = useRef(null);
  const scroll = (dir) => scroller.current?.scrollBy({ left: dir * scroller.current.clientWidth * 0.85, behavior: "smooth" });
  const arrow = "hidden h-9 w-9 place-items-center rounded-full border border-line bg-card text-ink-2 shadow-card hover:border-brand hover:text-brand lg:grid";
  return (
    <section aria-label={title}>
      <SectionTitle
        title={title}
        count={count}
        action={
          <div className="flex items-center gap-2">
            <button onClick={onSeeAll} className="mr-1 text-sm font-extrabold text-brand hover:underline">See all</button>
            <button onClick={() => scroll(-1)} className={arrow} aria-label={`Scroll ${title} left`}><ChevronLeft size={17} /></button>
            <button onClick={() => scroll(1)} className={arrow} aria-label={`Scroll ${title} right`}><ChevronRight size={17} /></button>
          </div>
        }
      />
      <ul ref={scroller} className="-mx-1 flex snap-x gap-4 overflow-x-auto px-1 pb-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {products.slice(0, 14).map((p) => (
          <li key={p._id} className="flex w-[168px] shrink-0 snap-start sm:w-[186px]">
            <ProductCard product={p} etaMin={etaMin} />
          </li>
        ))}
      </ul>
    </section>
  );
}

import { Link } from "react-router-dom";
import { categoryStyle } from "../../utils/categoryIcon.js";
import SectionTitle from "./SectionTitle.jsx";

/** "Shop by category" grid of icon cards. */
export default function CategoryTiles({ categories, onPick }) {
  return (
    <section id="categories" aria-label="Shop by category">
      <SectionTitle title="Shop by category" subtitle="Everything on the shelves, one aisle at a time" action={<Link to="/products" className="text-sm font-extrabold text-brand hover:underline">View all products</Link>} />
      <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-8">
        {categories.map((c, i) => {
          const { Icon, tone } = categoryStyle(c.name);
          return (
            <li key={c._id} className="animate-[rise_.5s_cubic-bezier(.2,.8,.2,1)_both]" style={{ animationDelay: `${Math.min(i, 12) * 45}ms` }}>
              <button onClick={() => onPick(c._id)} className="card group flex h-full w-full flex-col items-center gap-2.5 p-3 text-center transition hover:-translate-y-0.5 hover:border-brand/40 hover:shadow-pop">
                <span className={`grid h-14 w-14 place-items-center rounded-full transition group-hover:-rotate-6 group-hover:scale-110 ${tone}`}><Icon size={26} aria-hidden /></span>
                <span className="line-clamp-2 text-[12.5px] font-semibold leading-tight">{c.name}</span>
                <span className="text-[11px] text-ink-3">{c.products.length} items</span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

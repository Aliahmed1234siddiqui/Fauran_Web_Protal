import { useEffect, useState } from "react";
import { Percent, RotateCcw } from "lucide-react";
import { categoryStyle } from "../../utils/categoryIcon.js";
import { formatPKR } from "../../utils/format.js";

const toggle = (arr, v) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);

function Group({ title, children }) {
  return (
    <fieldset className="border-b border-line py-4 first:pt-0 last:border-0">
      <legend className="mb-3 text-[13px] font-extrabold uppercase tracking-wide text-ink-2">{title}</legend>
      {children}
    </fieldset>
  );
}

const Switch = ({ checked, onChange, label, Icon }) => (
  <label className="flex cursor-pointer items-center justify-between gap-3 py-1.5 text-[13.5px] font-semibold">
    <span className="flex items-center gap-2">{Icon && <Icon size={15} className="text-brand" aria-hidden />}{label}</span>
    <span className="relative">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="peer sr-only" />
      <span className="block h-6 w-11 rounded-full bg-surface3 transition peer-checked:bg-brand-solid peer-focus-visible:shadow-[var(--ring)]" />
      <span className="absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition peer-checked:translate-x-5" />
    </span>
  </label>
);

/** Filter controls shared by the desktop sidebar and the phone drawer. `set` writes to the URL. */
export default function FilterPanel({ categories, brands, filters, bounds, set, onClear, activeCount }) {
  const [min, setMin] = useState(filters.min);
  const [max, setMax] = useState(filters.max);
  useEffect(() => { setMin(filters.min); setMax(filters.max); }, [filters.min, filters.max]);
  const apply = () => set({ min: min === "" ? "" : Math.max(0, Number(min)), max: max === "" ? "" : Math.max(0, Number(max)) });

  const quick = bounds.hi > 0 ? [[0, Math.round(bounds.hi * 0.1)], [Math.round(bounds.hi * 0.1), Math.round(bounds.hi * 0.3)], [Math.round(bounds.hi * 0.3), bounds.hi]] : [];

  return (
    <div>
      <div className="mb-3 flex items-center justify-between lg:mb-4">
        <h2 className="text-base">Filters</h2>
        {activeCount > 0 && <button onClick={onClear} className="flex items-center gap-1 text-xs font-bold text-brand hover:underline"><RotateCcw size={12} aria-hidden /> Reset</button>}
      </div>

      <Group title="Show">
        <Switch checked={filters.deals} onChange={(v) => set({ deals: v })} label="Offers only" Icon={Percent} />
        <Switch checked={filters.stock} onChange={(v) => set({ stock: v })} label="In stock only" />
      </Group>

      <Group title="Categories">
        <ul className="space-y-0.5">
          {categories.map((c) => {
            const on = filters.cats.includes(c._id);
            const { Icon, tone } = categoryStyle(c.name);
            return (
              <li key={c._id}>
                <label className={`flex cursor-pointer items-center gap-2.5 rounded-xl px-2 py-1.5 text-[13px] font-semibold transition ${on ? "bg-brand/10 text-brand-dark" : "hover:bg-surface3"}`}>
                  <input type="checkbox" checked={on} onChange={() => set({ cat: toggle(filters.cats, c._id) })} className="h-4 w-4 shrink-0" />
                  <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-lg ${tone}`}><Icon size={15} aria-hidden /></span>
                  <span className="min-w-0 flex-1 truncate">{c.name}</span>
                  <span className="text-xs font-medium text-ink-3">{c.products.length}</span>
                </label>
              </li>
            );
          })}
        </ul>
      </Group>

      <Group title="Price (Rs)">
        <div className="flex items-center gap-2">
          <input className="input !h-9 !px-2.5 text-[13px]" inputMode="numeric" type="number" min="0" placeholder={String(bounds.lo)} value={min} onChange={(e) => setMin(e.target.value)} onBlur={apply} onKeyDown={(e) => e.key === "Enter" && apply()} aria-label="Minimum price" />
          <span className="text-ink-3">–</span>
          <input className="input !h-9 !px-2.5 text-[13px]" inputMode="numeric" type="number" min="0" placeholder={String(bounds.hi)} value={max} onChange={(e) => setMax(e.target.value)} onBlur={apply} onKeyDown={(e) => e.key === "Enter" && apply()} aria-label="Maximum price" />
        </div>
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {quick.map(([lo, hi]) => {
            const on = Number(filters.min || 0) === lo && Number(filters.max || 0) === hi;
            return (
              <button key={`${lo}-${hi}`} onClick={() => set(on ? { min: "", max: "" } : { min: lo || "", max: hi })} className={`rounded-full border px-2.5 py-1 text-xs font-semibold transition ${on ? "border-brand bg-brand-solid text-white" : "border-line hover:border-brand/50"}`}>
                {lo === 0 ? `Under ${formatPKR(hi)}` : `${formatPKR(lo)} – ${formatPKR(hi)}`}
              </button>
            );
          })}
        </div>
      </Group>

      {brands.length > 0 && (
        <Group title="Brands">
          <div className="flex max-h-48 flex-wrap gap-1.5 overflow-y-auto">
            {brands.map((b) => {
              const on = filters.brands.includes(b);
              return <button key={b} aria-pressed={on} onClick={() => set({ brand: toggle(filters.brands, b) })} className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${on ? "border-brand bg-brand-solid text-white" : "border-line hover:border-brand/50"}`}>{b}</button>;
            })}
          </div>
        </Group>
      )}
    </div>
  );
}

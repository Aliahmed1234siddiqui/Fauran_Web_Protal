import { useId, useMemo, useState } from "react";
import { Search } from "lucide-react";
import { formatPKR, effectivePrice } from "../../utils/format.js";

/** Search with suggestions (combobox). Picking a suggestion calls onPick(product). */
export default function SearchBox({ products, query, onQuery, onPick, placeholder = "Search products", inputClassName = "" }) {
  const listId = useId();
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(-1);

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (q.length < 2) return [];
    return products.filter((p) => [p.name, p.brand, p.categoryName, ...(p.tags || [])].some((v) => v?.toLowerCase().includes(q))).slice(0, 8);
  }, [products, query]);

  const pick = (p) => {
    setOpen(false);
    setIndex(-1);
    onPick(p);
  };

  const onKeyDown = (e) => {
    if (e.key === "ArrowDown") { e.preventDefault(); setOpen(true); setIndex((i) => Math.min(matches.length - 1, i + 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setIndex((i) => Math.max(0, i - 1)); }
    else if (e.key === "Enter" && open && matches.length) { e.preventDefault(); pick(matches[Math.max(0, index)]); }
    else if (e.key === "Escape") setOpen(false);
  };

  return (
    <div className="relative min-w-40 flex-1">
      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-3" aria-hidden />
      <input
        className={`input pl-9 ${inputClassName}`}
        type="search"
        role="combobox"
        aria-expanded={open && matches.length > 0}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-label="Search products"
        placeholder={placeholder}
        value={query}
        onChange={(e) => { onQuery(e.target.value); setOpen(true); setIndex(-1); }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        onKeyDown={onKeyDown}
      />
      {open && matches.length > 0 && (
        <ul id={listId} role="listbox" className="absolute z-40 mt-1 max-h-80 w-full min-w-64 overflow-y-auto rounded-xl bg-card p-1 shadow-card">
          {matches.map((p, i) => (
            <li key={p._id} role="option" aria-selected={i === index}>
              <button onMouseDown={(e) => e.preventDefault()} onClick={() => pick(p)} className={`flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left text-sm ${i === index ? "bg-brand-surface" : "hover:bg-brand-surface"}`}>
                <span className="min-w-0">
                  <span className="block truncate font-medium">{p.name}</span>
                  <span className="block truncate text-xs text-ink-2">{p.categoryName}</span>
                </span>
                <span className="shrink-0 text-xs font-semibold text-brand-dark">{formatPKR(effectivePrice(p))}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

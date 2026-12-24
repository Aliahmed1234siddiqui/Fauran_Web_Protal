import { useEffect } from "react";

/** Admin-style page header. Every section starts with the Fauran Mart name, then the section title. */
export default function PageHeader({ title, subtitle, children }) {
  useEffect(() => {
    document.title = `${title} | Fauran Mart`;
  }, [title]);
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <p className="mb-1 flex items-center gap-2 text-[11px] font-bold uppercase tracking-[1.4px] text-brand">
          <img src="/logo.png" alt="" width="18" height="18" className="h-[18px] w-[18px] rounded-md" /> Fauran Mart
        </p>
        <h1 className="text-[26px] font-bold leading-tight">{title}</h1>
        {subtitle && <p className="mt-1.5 max-w-2xl text-sm text-ink-2">{subtitle}</p>}
      </div>
      {children}
    </header>
  );
}

/** The Fauran Mart mark (same logo as the admin portal) with the wordmark. */
export default function Logo({ light = false, tagline }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <img src="/logo.png" alt="" width="40" height="40" className="h-10 w-10 shrink-0 rounded-xl object-cover shadow-[0_6px_14px_-6px_rgba(9,90,81,.55)]" />
      <span className="leading-tight">
        <strong className={`block text-[17px] font-extrabold tracking-tight ${light ? "text-white" : "text-ink"}`}>Fauran Mart</strong>
        {tagline && <small className={`block text-[10.5px] font-bold uppercase tracking-[1.4px] ${light ? "text-brand-amber" : "text-brand"}`}>{tagline}</small>}
      </span>
    </span>
  );
}

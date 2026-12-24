/** Section heading with the short accent bar, used by every block on the home page. */
export default function SectionTitle({ title, count, subtitle, action }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h2 className="text-xl sm:text-2xl">
          {title} {count != null && <span className="text-sm font-medium text-ink-3">({count})</span>}
        </h2>
        <span aria-hidden className="mt-1.5 block h-[3px] w-12 rounded-full bg-brand" />
        {subtitle && <p className="mt-2 text-sm text-ink-2">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

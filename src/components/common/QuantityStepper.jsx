import { Minus, Plus } from "lucide-react";

export default function QuantityStepper({ value, min = 1, max = 99, onChange, label = "Quantity", disabled }) {
  const set = (n) => onChange(Math.min(max, Math.max(min, n)));
  return (
    <div className="inline-flex items-center rounded-xl ring-1 ring-line-strong" role="group" aria-label={label}>
      <button type="button" className="p-2 disabled:opacity-40" onClick={() => set(value - 1)} disabled={disabled || value <= min} aria-label="Decrease quantity">
        <Minus className="h-4 w-4" />
      </button>
      <span className="min-w-8 text-center text-sm font-semibold" aria-live="polite">
        {value}
      </span>
      <button type="button" className="p-2 disabled:opacity-40" onClick={() => set(value + 1)} disabled={disabled || value >= max} aria-label="Increase quantity">
        <Plus className="h-4 w-4" />
      </button>
    </div>
  );
}

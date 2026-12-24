import { CreditCard, ShieldCheck, Timer, Truck } from "lucide-react";

const PERKS = [
  [Timer, "Fast delivery", "Straight from your area"],
  [CreditCard, "Cash or card", "Pay the way you like"],
  [Truck, "Live tracking", "Follow your rider"],
  [ShieldCheck, "Fresh and safe", "Checked before dispatch"],
];

/** Four reassurance cards under the hero. */
export default function Perks() {
  return (
    <ul className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      {PERKS.map(([Icon, title, text]) => (
        <li key={title} className="card flex items-center gap-3.5 p-4">
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-brand/10 text-brand"><Icon size={22} aria-hidden /></span>
          <span className="min-w-0 leading-tight"><strong className="block truncate text-sm">{title}</strong><span className="block truncate text-xs text-ink-2">{text}</span></span>
        </li>
      ))}
    </ul>
  );
}

import { Loader2, AlertTriangle, PackageOpen } from "lucide-react";

export function Spinner({ label = "Loading" }) {
  return (
    <div role="status" className="flex items-center justify-center gap-2 py-16 text-ink-2">
      <Loader2 className="h-5 w-5 animate-spin" aria-hidden />
      <span>{label}...</span>
    </div>
  );
}

export function ErrorState({ message, onRetry }) {
  return (
    <div role="alert" className="mx-auto max-w-md py-16 text-center">
      <AlertTriangle className="mx-auto mb-3 h-10 w-10 text-brand-amber" aria-hidden />
      <p className="mb-4 text-ink">{message || "Something went wrong."}</p>
      {onRetry && (
        <button className="btn-primary" onClick={onRetry}>
          Try again
        </button>
      )}
    </div>
  );
}

export function EmptyState({ title, text, action }) {
  return (
    <div className="mx-auto max-w-md py-16 text-center">
      <PackageOpen className="mx-auto mb-3 h-10 w-10 text-ink-3" aria-hidden />
      <h2 className="mb-1 text-lg">{title}</h2>
      {text && <p className="mb-4 text-sm text-ink-2">{text}</p>}
      {action}
    </div>
  );
}

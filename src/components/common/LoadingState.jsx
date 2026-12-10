import { RefreshCw } from "lucide-react";

/**
 * Shared loading state with spinning icon and uppercase label matching
 * Admin banner / Shipper loading patterns across tables, lists, and cards.
 */
export default function LoadingState({
  message = "Loading...",
  size = 22,
  framed = false,
  className = "",
}) {
  return (
    <div
      className={`${
        framed
          ? "bg-[var(--bg-surface)] border-2 border-[var(--border-divider)] shadow-[var(--shadow-sm)] p-10"
          : "py-10 px-4"
      } text-center ${className}`}
    >
      <RefreshCw
        size={size}
        className="animate-spin mx-auto text-[var(--btn-primary-default)] mb-2"
        aria-hidden="true"
      />
      <p className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
        {message}
      </p>
    </div>
  );
}

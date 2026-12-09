import { memo, useMemo } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

function buildPageList(currentPage, totalPages) {
  if (totalPages <= 5) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }

  if (currentPage <= 3) {
    return [1, 2, 3, 4, "ellipsis-right", totalPages];
  }

  if (currentPage >= totalPages - 2) {
    return [
      1,
      "ellipsis-left",
      totalPages - 3,
      totalPages - 2,
      totalPages - 1,
      totalPages,
    ];
  }

  return [
    1,
    "ellipsis-left",
    currentPage - 1,
    currentPage,
    currentPage + 1,
    "ellipsis-right",
    totalPages,
  ];
}

function Pagination({
  currentPage = 1,
  totalPages = 1,
  totalItems = 0,
  perPage = 10,
  onPageChange,
  variant = "floating",
  className = "",
}) {
  const safeTotalPages = Math.max(1, Number(totalPages) || 1);
  const safeCurrentPage = Math.min(
    Math.max(1, Number(currentPage) || 1),
    safeTotalPages,
  );
  const safePerPage = Math.max(1, Number(perPage) || 10);
  const safeTotalItems = Math.max(0, Number(totalItems) || 0);

  const pages = useMemo(
    () => buildPageList(safeCurrentPage, safeTotalPages),
    [safeCurrentPage, safeTotalPages],
  );

  if (safeTotalItems === 0 || safeTotalPages <= 1) {
    return null;
  }

  const startItem = (safeCurrentPage - 1) * safePerPage + 1;
  const endItem = Math.min(safeCurrentPage * safePerPage, safeTotalItems);

  const handleGoTo = (nextPage) => {
    if (!onPageChange) return;
    const clamped = Math.min(Math.max(1, nextPage), safeTotalPages);
    if (clamped !== safeCurrentPage) {
      onPageChange(clamped);
    }
  };

  const navControls = (
    <div className="inline-flex items-center gap-0.5">
      <button
        type="button"
        disabled={safeCurrentPage <= 1}
        onClick={() => handleGoTo(safeCurrentPage - 1)}
        aria-label="Previous page"
        className="w-8 h-8 rounded-full inline-flex items-center justify-center text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--btn-primary-default)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] transition-colors cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:bg-transparent disabled:hover:text-[var(--text-secondary)]"
      >
        <ChevronLeft size={16} strokeWidth={2.25} />
      </button>

      {pages.map((entry) => {
        if (typeof entry === "string") {
          return (
            <span
              key={entry}
              aria-hidden="true"
              className="w-6 text-center text-xs font-semibold text-[var(--text-muted)] select-none"
            >
              …
            </span>
          );
        }

        const isActive = entry === safeCurrentPage;
        return (
          <button
            key={entry}
            type="button"
            onClick={() => handleGoTo(entry)}
            aria-current={isActive ? "page" : undefined}
            aria-label={`Page ${entry}`}
            className={`min-w-8 h-8 px-2 rounded-full text-xs tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] transition-all cursor-pointer ${
              isActive
                ? "bg-[var(--btn-primary-default)] text-[var(--text-inverse)] font-black shadow-[var(--shadow-sm)]"
                : "text-[var(--text-secondary)] font-semibold hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
            }`}
          >
            {entry}
          </button>
        );
      })}

      <button
        type="button"
        disabled={safeCurrentPage >= safeTotalPages}
        onClick={() => handleGoTo(safeCurrentPage + 1)}
        aria-label="Next page"
        className="w-8 h-8 rounded-full inline-flex items-center justify-center text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--btn-primary-default)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] transition-colors cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:bg-transparent disabled:hover:text-[var(--text-secondary)]"
      >
        <ChevronRight size={16} strokeWidth={2.25} />
      </button>
    </div>
  );

  if (variant === "embedded") {
    return (
      <nav
        aria-label="Pagination"
        className={`px-5 py-3 border-t border-[var(--border-light)] flex flex-col sm:flex-row items-center justify-between gap-2.5 ${className}`}
      >
        <span className="text-[11px] font-semibold text-[var(--text-muted)] tabular-nums">
          {startItem}–{endItem} / {safeTotalItems}
        </span>
        {navControls}
      </nav>
    );
  }

  return (
    <nav
      aria-label="Pagination"
      className={`pt-5 flex flex-col items-center gap-1.5 ${className}`}
    >
      <div className="inline-flex items-center rounded-full bg-[var(--bg-surface)] border border-[var(--border-light)] p-1 shadow-[var(--shadow-sm)]">
        {navControls}
      </div>
    </nav>
  );
}

export default memo(Pagination);

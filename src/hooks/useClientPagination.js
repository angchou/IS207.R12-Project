import { useCallback, useMemo, useState } from "react";

export function useClientPagination(items = [], perPage = 10) {
  const safePerPage = Math.max(1, Number(perPage) || 10);
  const [pageState, setPageState] = useState({ page: 1, perPage: safePerPage });

  const totalItems = items.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / safePerPage));
  const rawPage = pageState.perPage === safePerPage ? pageState.page : 1;
  const currentPage = Math.min(Math.max(1, rawPage), totalPages);

  const paginatedItems = useMemo(() => {
    const start = (currentPage - 1) * safePerPage;
    return items.slice(start, start + safePerPage);
  }, [items, currentPage, safePerPage]);

  const setPage = useCallback(
    (next) => {
      setPageState((prev) => {
        const current = prev.perPage === safePerPage ? prev.page : 1;
        const resolved = typeof next === "function" ? next(current) : next;
        return {
          page: Math.max(1, Number(resolved) || 1),
          perPage: safePerPage,
        };
      });
    },
    [safePerPage],
  );

  return {
    currentPage,
    perPage: safePerPage,
    totalItems,
    totalPages,
    paginatedItems,
    setPage,
  };
}

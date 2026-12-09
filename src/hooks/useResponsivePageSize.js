import { useCallback, useState, useSyncExternalStore } from "react";

// Tailwind CSS v4 standard breakpoints (ordered largest -> smallest)
const BREAKPOINTS = [
  ["2xl", 1536],
  ["xl", 1280],
  ["lg", 1024],
  ["md", 768],
  ["sm", 640],
];

const TIER_ORDER = ["base", "sm", "md", "lg", "xl", "2xl"];

function getViewportTier() {
  if (typeof window === "undefined") return "lg";
  const width = window.innerWidth;
  for (const [tier, minWidth] of BREAKPOINTS) {
    if (width >= minWidth) return tier;
  }
  return "base";
}

function getServerSnapshot() {
  return "lg";
}

function subscribeBreakpointChange(callback) {
  if (typeof window === "undefined" || !window.matchMedia) {
    return () => {};
  }

  const queries = BREAKPOINTS.map(([, minWidth]) =>
    window.matchMedia(`(min-width: ${minWidth}px)`),
  );

  queries.forEach((mq) => mq.addEventListener("change", callback));
  return () => {
    queries.forEach((mq) => mq.removeEventListener("change", callback));
  };
}

/**
 * Subscribe cleanly to Tailwind viewport tiers using matchMedia
 * (only re-renders when crossing a breakpoint, never on every resize pixel).
 */
export function useViewportTier() {
  return useSyncExternalStore(
    subscribeBreakpointChange,
    getViewportTier,
    getServerSnapshot,
  );
}

/**
 * Resolve page size automatically from viewport width using mobile-first cascade.
 * Example: { base: 4, sm: 6, xl: 9 } -> <640px: 4, 640-1279px: 6, >=1280px: 9.
 */
export function useResponsivePageSize(config) {
  const tier = useViewportTier();

  if (typeof config === "number") {
    return Math.max(1, config);
  }

  const tierIdx = TIER_ORDER.indexOf(tier);
  for (let i = tierIdx; i >= 0; i -= 1) {
    const value = config?.[TIER_ORDER[i]];
    if (typeof value === "number" && value > 0) {
      return value;
    }
  }

  return 6;
}

/**
 * Server-side pagination state paired with automatic viewport-based perPage.
 * Resets page to 1 synchronously when crossing a breakpoint so stale pages are never requested.
 */
export function useResponsivePage(config) {
  const perPage = useResponsivePageSize(config);
  const [pageState, setPageState] = useState({ page: 1, perPage });

  const page = pageState.perPage === perPage ? pageState.page : 1;

  const setPage = useCallback(
    (next) => {
      setPageState((prev) => {
        const current = prev.perPage === perPage ? prev.page : 1;
        const resolved = typeof next === "function" ? next(current) : next;
        return {
          page: Math.max(1, Number(resolved) || 1),
          perPage,
        };
      });
    },
    [perPage],
  );

  return { page, perPage, setPage };
}

/**
 * Grid-aligned responsive page-size presets across the LogicFood application.
 * Each breakpoint fills complete rows with zero orphan cards.
 */
export const PAGE_SIZE_PRESETS = {
  // Home Hot Combos: grid-cols-1 md:grid-cols-3
  HOME_COMBOS: { base: 2, md: 3 },
  // Home Food Menu: grid-cols-1 sm:grid-cols-2 lg:grid-cols-3
  HOME_PRODUCTS: { base: 4, sm: 6, lg: 6, xl: 9 },
  // Menu Page Combos: grid-cols-1 sm:grid-cols-2 xl:grid-cols-3
  MENU_COMBOS: { base: 2, sm: 4, xl: 6 },
  // Menu Page Dishes: grid-cols-1 sm:grid-cols-2 xl:grid-cols-3
  MENU_PRODUCTS: { base: 4, sm: 6, xl: 9 },
  // Stacked order cards (Order History & Rating)
  ORDER_LIST: { base: 4, md: 6, xl: 8 },
  // Profile Saved Addresses: grid-cols-1 md:grid-cols-2
  ADDRESS_GRID: { base: 3, md: 4, xl: 6 },
  // Admin data tables & mobile cards
  ADMIN_TABLE: { base: 5, md: 8, xl: 10, "2xl": 12 },
  // Shipper order cards: grid-cols-1 lg:grid-cols-2
  SHIPPER_GRID: { base: 4, lg: 6, "2xl": 8 },
};

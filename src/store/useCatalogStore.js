import { create } from "zustand";
import { fetchActiveBannerApi, fetchCatalogApi } from "../api/customerApi";

let inFlightRequest = null;
let inFlightBannerRequest = null;

export const useCatalogStore = create((set, get) => ({
  categories: [{ category_id: 0, category_name: "All Menu" }],
  products: [],
  combos: [],
  addons: [],
  paymentMethods: [],
  activeBanner: null,
  bannerLoaded: false,
  loaded: false,
  loading: false,
  error: null,

  invalidateCatalog: () => {
    set({ loaded: false, bannerLoaded: false });
  },

  fetchActiveBanner: async (force = false) => {
    const state = get();
    if (state.bannerLoaded && !force) {
      return state.activeBanner;
    }

    if (inFlightBannerRequest && !force) {
      return inFlightBannerRequest;
    }

    inFlightBannerRequest = fetchActiveBannerApi()
      .then((res) => {
        const banner = res?.data ?? null;
        set({ activeBanner: banner, bannerLoaded: true });
        return banner;
      })
      .catch(() => {
        set({ bannerLoaded: true });
        return get().activeBanner;
      })
      .finally(() => {
        inFlightBannerRequest = null;
      });

    return inFlightBannerRequest;
  },

  fetchCatalog: async (force = false) => {
    const state = get();
    if (state.loaded && !force) {
      return state;
    }

    if (inFlightRequest && !force) {
      return inFlightRequest;
    }

    set({ loading: true, error: null });

    inFlightRequest = fetchCatalogApi()
      .then((data) => {
        const dbCategories = Array.isArray(data?.categories)
          ? data.categories
          : [];
        const categories = [
          { category_id: 0, category_name: "All Menu" },
          ...dbCategories,
        ];

        const nextState = {
          categories,
          products: Array.isArray(data?.products) ? data.products : [],
          combos: Array.isArray(data?.combos) ? data.combos : [],
          addons: Array.isArray(data?.addons) ? data.addons : [],
          paymentMethods: Array.isArray(data?.payment_methods)
            ? data.payment_methods
            : [],
          loaded: true,
          loading: false,
          error: null,
        };

        set(nextState);
        return nextState;
      })
      .catch((err) => {
        const message =
          err.response?.data?.message ||
          "Unable to load menu catalog from server. Please try again.";
        set({ loading: false, error: message });
        throw err;
      })
      .finally(() => {
        inFlightRequest = null;
      });

    return inFlightRequest;
  },
}));

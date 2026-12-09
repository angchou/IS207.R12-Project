import { create } from "zustand";
import { fetchCatalogApi } from "../api/customerApi";

let inFlightRequest = null;

export const useCatalogStore = create((set, get) => ({
  categories: [{ category_id: 0, category_name: "All Menu" }],
  products: [],
  combos: [],
  addons: [],
  paymentMethods: [],
  loaded: false,
  loading: false,
  error: null,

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
        const dbCategories = Array.isArray(data?.categories) ? data.categories : [];
        const categories = [
          { category_id: 0, category_name: "All Menu" },
          ...dbCategories,
        ];

        const nextState = {
          categories,
          products: Array.isArray(data?.products) ? data.products : [],
          combos: Array.isArray(data?.combos) ? data.combos : [],
          addons: Array.isArray(data?.addons) ? data.addons : [],
          paymentMethods: Array.isArray(data?.payment_methods) ? data.payment_methods : [],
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

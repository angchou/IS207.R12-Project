import { create } from "zustand";
import {
  createAdminAddonApi,
  createAdminAddonCategoryApi,
  createAdminCategoryApi,
  createAdminComboApi,
  createAdminProductApi,
  deleteAdminAddonApi,
  deleteAdminComboApi,
  deleteAdminProductApi,
  fetchAdminAddonCategoriesApi,
  fetchAdminAddonsApi,
  fetchAdminCategoriesApi,
  fetchAdminCombosApi,
  fetchAdminProductsApi,
  fetchAdminSizesApi,
  updateAdminAddonApi,
  updateAdminComboApi,
  updateAdminComboStatusApi,
  updateAdminProductApi,
  updateAdminProductStatusApi,
} from "../api/adminApi";
import { useCatalogStore } from "./useCatalogStore";

let inFlightAdminCatalog = null;

function extractApiError(err, fallback) {
  const data = err?.response?.data;
  if (data?.errors) {
    const firstKey = Object.keys(data.errors)[0];
    if (firstKey && Array.isArray(data.errors[firstKey]) && data.errors[firstKey][0]) {
      return data.errors[firstKey][0];
    }
  }
  return data?.message || fallback;
}

// Derive flat PRODUCT_ADDON rows from hydrated products returned by /api/admin/products
function deriveProductAddons(products) {
  const rows = [];
  let idx = 1;
  for (const product of products) {
    for (const addon of product.addons || []) {
      rows.push({
        product_addon_id: idx++,
        product_id: product.product_id,
        addon_id: addon.addon_id,
      });
    }
  }
  return rows;
}

// Derive flat COMBO_DETAIL rows from hydrated combos returned by /api/admin/combos
function deriveComboDetails(combos) {
  const rows = [];
  for (const combo of combos) {
    for (const item of combo.items || []) {
      rows.push({
        combo_detail_id: item.combo_detail_id,
        combo_id: combo.combo_id,
        product_size_id: item.product_size_id,
        status: item.status,
      });
    }
  }
  return rows;
}

export const useAdminCatalogStore = create((set, get) => ({
  addons: [],
  addonCategories: [],
  products: [],
  productCategories: [],
  sizes: [],
  productAddons: [],
  combos: [],
  comboDetails: [],
  loaded: false,
  loading: false,
  error: null,

  fetchAdminCatalog: async (force = false) => {
    const state = get();
    if (state.loaded && !force) {
      return state;
    }

    if (inFlightAdminCatalog && !force) {
      return inFlightAdminCatalog;
    }

    set({ loading: true, error: null });

    inFlightAdminCatalog = Promise.all([
      fetchAdminProductsApi(),
      fetchAdminCategoriesApi(),
      fetchAdminSizesApi(),
      fetchAdminAddonsApi(),
      fetchAdminAddonCategoriesApi(),
      fetchAdminCombosApi(),
    ])
      .then(([prodRes, catRes, sizeRes, addonRes, addonCatRes, comboRes]) => {
        const products = Array.isArray(prodRes?.data) ? prodRes.data : [];
        const combos = Array.isArray(comboRes?.data) ? comboRes.data : [];

        const nextState = {
          products,
          productCategories: Array.isArray(catRes?.data) ? catRes.data : [],
          sizes: Array.isArray(sizeRes?.data) ? sizeRes.data : [],
          addons: Array.isArray(addonRes?.data) ? addonRes.data : [],
          addonCategories: Array.isArray(addonCatRes?.data)
            ? addonCatRes.data
            : [],
          combos,
          productAddons: deriveProductAddons(products),
          comboDetails: deriveComboDetails(combos),
          loaded: true,
          loading: false,
          error: null,
        };

        set(nextState);
        return nextState;
      })
      .catch((err) => {
        const message = extractApiError(
          err,
          "Unable to load admin catalog data from server.",
        );
        set({ loading: false, error: message });
        return null;
      })
      .finally(() => {
        inFlightAdminCatalog = null;
      });

    return inFlightAdminCatalog;
  },

  // ===================== ADD-ON =====================
  addAddon: async (values) => {
    const res = await createAdminAddonApi(values);
    const created = res?.data;
    if (created) {
      set((state) => ({
        addons: [created, ...state.addons],
      }));
      useCatalogStore.getState().invalidateCatalog();
    }
    return created;
  },

  updateAddon: async (addonId, values) => {
    const res = await updateAdminAddonApi(addonId, values);
    const updated = res?.data;
    if (updated) {
      set((state) => ({
        addons: state.addons.map((a) =>
          a.addon_id === addonId ? updated : a,
        ),
      }));
      useCatalogStore.getState().invalidateCatalog();
    }
    return updated;
  },

  deleteAddon: async (addonId) => {
    await deleteAdminAddonApi(addonId);
    set((state) => {
      const nextProducts = state.products.map((p) => ({
        ...p,
        addons: (p.addons || []).filter((a) => a.addon_id !== addonId),
      }));
      return {
        addons: state.addons.filter((a) => a.addon_id !== addonId),
        products: nextProducts,
        productAddons: deriveProductAddons(nextProducts),
      };
    });
    useCatalogStore.getState().invalidateCatalog();
  },

  addAddonCategory: async (categoryName) => {
    const res = await createAdminAddonCategoryApi({
      category_name: categoryName,
    });
    const created = res?.data;
    if (created) {
      set((state) => ({
        addonCategories: [...state.addonCategories, created],
      }));
    }
    return created?.category_id ?? null;
  },

  // ===================== PRODUCT =====================
  addProduct: async (values, sizeInputs, addonIds) => {
    const res = await createAdminProductApi({
      ...values,
      sizes: sizeInputs,
      addon_ids: addonIds,
    });
    const created = res?.data;
    if (created) {
      set((state) => {
        const nextProducts = [created, ...state.products];
        return {
          products: nextProducts,
          productAddons: deriveProductAddons(nextProducts),
        };
      });
      useCatalogStore.getState().invalidateCatalog();
    }
    return created;
  },

  updateProduct: async (productId, values, sizeInputs, addonIds) => {
    const res = await updateAdminProductApi(productId, {
      ...values,
      sizes: sizeInputs,
      addon_ids: addonIds,
    });
    const updated = res?.data;
    if (updated) {
      set((state) => {
        const nextProducts = state.products.map((p) =>
          p.product_id === productId ? updated : p,
        );
        return {
          products: nextProducts,
          productAddons: deriveProductAddons(nextProducts),
        };
      });
      useCatalogStore.getState().invalidateCatalog();
    }
    return updated;
  },

  setProductStatus: async (productId, status) => {
    const res = await updateAdminProductStatusApi(productId, status);
    const updated = res?.data;
    if (updated) {
      set((state) => ({
        products: state.products.map((p) =>
          p.product_id === productId ? updated : p,
        ),
      }));
      useCatalogStore.getState().invalidateCatalog();
    }
    return updated;
  },

  deleteProduct: async (productId) => {
    await deleteAdminProductApi(productId);
    set((state) => {
      const nextProducts = state.products.filter(
        (p) => p.product_id !== productId,
      );
      return {
        products: nextProducts,
        productAddons: deriveProductAddons(nextProducts),
      };
    });
    useCatalogStore.getState().invalidateCatalog();
  },

  addProductCategory: async (categoryName) => {
    const res = await createAdminCategoryApi({
      category_name: categoryName,
    });
    const created = res?.data;
    if (created) {
      set((state) => ({
        productCategories: [...state.productCategories, created],
      }));
      useCatalogStore.getState().invalidateCatalog();
    }
    return created?.category_id ?? null;
  },

  // ===================== COMBO =====================
  addCombo: async (values, items) => {
    const res = await createAdminComboApi({
      ...values,
      items: items.map((item) => ({
        product_size_id: item.product_size_id,
        quantity: item.quantity || 1,
        status: "AVAILABLE",
      })),
    });
    const created = res?.data;
    if (created) {
      set((state) => {
        const nextCombos = [created, ...state.combos];
        return {
          combos: nextCombos,
          comboDetails: deriveComboDetails(nextCombos),
        };
      });
      useCatalogStore.getState().invalidateCatalog();
    }
    return created;
  },

  updateCombo: async (comboId, values, items) => {
    const res = await updateAdminComboApi(comboId, {
      ...values,
      items: items.map((item) => ({
        product_size_id: item.product_size_id,
        quantity: item.quantity || 1,
        status: "AVAILABLE",
      })),
    });
    const updated = res?.data;
    if (updated) {
      set((state) => {
        const nextCombos = state.combos.map((c) =>
          c.combo_id === comboId ? updated : c,
        );
        return {
          combos: nextCombos,
          comboDetails: deriveComboDetails(nextCombos),
        };
      });
      useCatalogStore.getState().invalidateCatalog();
    }
    return updated;
  },

  toggleComboStatus: async (comboId) => {
    const target = get().combos.find((c) => c.combo_id === comboId);
    const nextStatus =
      target?.status === "UNAVAILABLE" ? "AVAILABLE" : "UNAVAILABLE";
    const res = await updateAdminComboStatusApi(comboId, nextStatus);
    const updated = res?.data;
    if (updated) {
      set((state) => ({
        combos: state.combos.map((c) =>
          c.combo_id === comboId ? updated : c,
        ),
      }));
      useCatalogStore.getState().invalidateCatalog();
    }
    return updated;
  },

  deleteCombo: async (comboId) => {
    await deleteAdminComboApi(comboId);
    set((state) => {
      const nextCombos = state.combos.filter((c) => c.combo_id !== comboId);
      return {
        combos: nextCombos,
        comboDetails: deriveComboDetails(nextCombos),
      };
    });
    useCatalogStore.getState().invalidateCatalog();
  },
}));

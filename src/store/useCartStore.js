import { create } from "zustand";
import {
  addCartItemApi,
  clearCartApi,
  fetchCartApi,
  removeCartItemApi,
  syncCartApi,
  updateCartItemApi,
} from "../api/customerApi";
import { useAuthStore } from "./useAuthStore";

const GUEST_CART_STORAGE_KEY = "customer_guest_cart";

function isCustomerAuthenticated() {
  const { token, user } = useAuthStore.getState();
  return Boolean(token) && (!user?.role_name || user.role_name.toLowerCase() === "customer");
}

function getAddonKey(addons = []) {
  return addons
    .map((addon) => addon.addon_id)
    .sort((first, second) => first - second)
    .join(",");
}

function normalizePrice(price) {
  return Math.round(Number(price) * 100) / 100;
}

function isValidId(id) {
  return Number.isSafeInteger(id) && id > 0;
}

function isValidPrice(price) {
  return Number.isFinite(Number(price)) && Number(price) >= 0;
}

function normalizeAddons(addons) {
  const uniqueAddons = new Map();
  for (const addon of Array.isArray(addons) ? addons : []) {
    if (isValidId(addon?.addon_id) && isValidPrice(addon?.price)) {
      uniqueAddons.set(addon.addon_id, {
        ...addon,
        price: normalizePrice(addon.price),
      });
    }
  }
  return [...uniqueAddons.values()];
}

function loadGuestCart() {
  try {
    const raw = localStorage.getItem(GUEST_CART_STORAGE_KEY);
    if (!raw) return { cart: [], nextDetailId: 1 };
    const parsed = JSON.parse(raw);
    return {
      cart: Array.isArray(parsed?.cart) ? parsed.cart : [],
      nextDetailId: Number.isSafeInteger(parsed?.nextDetailId) ? parsed.nextDetailId : 1,
    };
  } catch {
    return { cart: [], nextDetailId: 1 };
  }
}

function saveGuestCart(cart, nextDetailId) {
  try {
    localStorage.setItem(
      GUEST_CART_STORAGE_KEY,
      JSON.stringify({ cart, nextDetailId }),
    );
  } catch {
    // Ignore storage quota errors.
  }
}

function clearGuestCartStorage() {
  try {
    localStorage.removeItem(GUEST_CART_STORAGE_KEY);
  } catch {
    // Ignore storage errors.
  }
}

const initialGuest = isCustomerAuthenticated() ? { cart: [], nextDetailId: 1 } : loadGuestCart();

export const useCartStore = create((set, get) => ({
  cart: initialGuest.cart,
  nextDetailId: initialGuest.nextDetailId,
  loading: false,
  error: null,
  pendingItemIds: {},

  fetchCart: async () => {
    if (!isCustomerAuthenticated()) {
      const guest = loadGuestCart();
      set({ cart: guest.cart, nextDetailId: guest.nextDetailId, loading: false, error: null });
      return guest.cart;
    }

    set({ loading: true, error: null });
    try {
      const response = await fetchCartApi();
      const items = response?.data?.items ?? [];
      set({ cart: items, loading: false, error: null });
      return items;
    } catch (err) {
      set({
        loading: false,
        error: err.response?.data?.message || "Failed to load cart.",
      });
      return get().cart;
    }
  },

  syncGuestCart: async () => {
    if (!isCustomerAuthenticated()) return;

    const guest = loadGuestCart();
    clearGuestCartStorage();

    if (guest.cart.length === 0) {
      await get().fetchCart();
      return;
    }

    set({ loading: true, error: null });
    try {
      const syncItems = guest.cart.map((item) => ({
        type: item.type,
        product_size_id: item.type === "product" ? item.product_size_id : null,
        combo_id: item.type === "combo" ? item.combo_id : null,
        addon_ids: item.type === "product" ? (item.addons || []).map((a) => a.addon_id) : [],
        quantity: item.quantity,
      }));
      const response = await syncCartApi(syncItems);
      set({ cart: response?.data?.items ?? [], loading: false, error: null });
    } catch {
      await get().fetchCart();
    }
  },

  addProduct: async (product, selectedSize, addons = []) => {
    if (
      !isValidId(product?.product_id) ||
      !isValidId(selectedSize?.product_size_id) ||
      !isValidPrice(selectedSize?.price)
    ) {
      return false;
    }

    const selectedAddons = normalizeAddons(addons);

    if (isCustomerAuthenticated()) {
      set({ loading: true, error: null });
      try {
        const response = await addCartItemApi({
          type: "product",
          product_size_id: selectedSize.product_size_id,
          addon_ids: selectedAddons.map((a) => a.addon_id),
          quantity: 1,
        });
        set({ cart: response?.data?.items ?? [], loading: false, error: null });
        return true;
      } catch (err) {
        set({
          loading: false,
          error: err.response?.data?.message || "Could not add product to cart.",
        });
        return false;
      }
    }

    const addonKey = getAddonKey(selectedAddons);
    set((state) => {
      const existingItem = state.cart.find(
        (item) =>
          item.type === "product" &&
          item.product_size_id === selectedSize.product_size_id &&
          getAddonKey(item.addons) === addonKey,
      );

      let nextCart;
      let nextDetailId = state.nextDetailId;

      if (existingItem) {
        nextCart = state.cart.map((item) =>
          item.cart_detail_id === existingItem.cart_detail_id
            ? { ...item, quantity: item.quantity + 1 }
            : item,
        );
      } else {
        nextCart = [
          ...state.cart,
          {
            cart_detail_id: state.nextDetailId,
            type: "product",
            product_size_id: selectedSize.product_size_id,
            combo_id: null,
            product_id: product.product_id,
            name: product.product_name,
            image: product.image || "",
            size_name: selectedSize.size_name,
            unit_price: normalizePrice(selectedSize.price),
            addons: selectedAddons,
            available_addons: product.addons || [],
            quantity: 1,
            is_available: true,
          },
        ];
        nextDetailId = state.nextDetailId + 1;
      }

      saveGuestCart(nextCart, nextDetailId);
      return { cart: nextCart, nextDetailId };
    });

    return true;
  },

  addCombo: async (combo) => {
    if (!isValidId(combo?.combo_id) || !isValidPrice(combo?.price)) return false;

    if (isCustomerAuthenticated()) {
      set({ loading: true, error: null });
      try {
        const response = await addCartItemApi({
          type: "combo",
          combo_id: combo.combo_id,
          quantity: 1,
        });
        set({ cart: response?.data?.items ?? [], loading: false, error: null });
        return true;
      } catch (err) {
        set({
          loading: false,
          error: err.response?.data?.message || "Could not add combo to cart.",
        });
        return false;
      }
    }

    set((state) => {
      const existingItem = state.cart.find(
        (item) => item.type === "combo" && item.combo_id === combo.combo_id,
      );

      let nextCart;
      let nextDetailId = state.nextDetailId;

      if (existingItem) {
        nextCart = state.cart.map((item) =>
          item.cart_detail_id === existingItem.cart_detail_id
            ? { ...item, quantity: item.quantity + 1 }
            : item,
        );
      } else {
        nextCart = [
          ...state.cart,
          {
            cart_detail_id: state.nextDetailId,
            type: "combo",
            product_size_id: null,
            combo_id: combo.combo_id,
            name: combo.combo_name,
            image: combo.image || "",
            size_name: "Standard Combo Box",
            unit_price: normalizePrice(combo.price),
            addons: [],
            available_addons: [],
            quantity: 1,
            is_available: true,
          },
        ];
        nextDetailId = state.nextDetailId + 1;
      }

      saveGuestCart(nextCart, nextDetailId);
      return { cart: nextCart, nextDetailId };
    });

    return true;
  },

  updateQuantity: async (cartDetailId, quantity) => {
    if (!Number.isSafeInteger(quantity) || quantity < 1) return false;

    const itemKey = String(cartDetailId);
    if (isCustomerAuthenticated()) {
      if (get().pendingItemIds[itemKey]) return false;
      set((state) => ({
        pendingItemIds: { ...state.pendingItemIds, [itemKey]: true },
        error: null,
      }));
      try {
        const response = await updateCartItemApi(cartDetailId, { quantity });
        set({ cart: response?.data?.items ?? [], error: null });
        return true;
      } catch (err) {
        set({ error: err.response?.data?.message || "Failed to update quantity." });
        return false;
      } finally {
        set((state) => {
          const nextPending = { ...state.pendingItemIds };
          delete nextPending[itemKey];
          return { pendingItemIds: nextPending };
        });
      }
    }

    set((state) => {
      const nextCart = state.cart.map((item) =>
        item.cart_detail_id === cartDetailId ? { ...item, quantity } : item,
      );
      saveGuestCart(nextCart, state.nextDetailId);
      return { cart: nextCart };
    });
    return true;
  },

  updateItem: async (cartDetailId, { quantity, addons }) => {
    if (!Number.isSafeInteger(quantity) || quantity < 1) return false;

    const { cart, pendingItemIds } = get();
    const item = cart.find((row) => row.cart_detail_id === cartDetailId);
    if (!item) return false;

    const itemKey = String(cartDetailId);
    const isProduct = item.type === "product";
    const updatedAddons = isProduct ? normalizeAddons(addons) : (item.addons ?? []);

    if (isCustomerAuthenticated()) {
      if (pendingItemIds[itemKey]) return false;
      set((state) => ({
        pendingItemIds: { ...state.pendingItemIds, [itemKey]: true },
        error: null,
      }));
      try {
        const payload = isProduct
          ? { quantity, addon_ids: updatedAddons.map((a) => a.addon_id) }
          : { quantity };
        const response = await updateCartItemApi(cartDetailId, payload);
        set({ cart: response?.data?.items ?? [], error: null });
        return true;
      } catch (err) {
        set({ error: err.response?.data?.message || "Failed to update item." });
        return false;
      } finally {
        set((state) => {
          const nextPending = { ...state.pendingItemIds };
          delete nextPending[itemKey];
          return { pendingItemIds: nextPending };
        });
      }
    }

    const addonKey = getAddonKey(updatedAddons);
    const matchingItem = isProduct
      ? cart.find(
          (row) =>
            row.cart_detail_id !== cartDetailId &&
            row.type === "product" &&
            row.product_size_id === item.product_size_id &&
            getAddonKey(row.addons) === addonKey,
        )
      : undefined;
    const newQuantity = quantity + (matchingItem?.quantity ?? 0);
    if (!Number.isSafeInteger(newQuantity)) return false;

    const updatedItem = { ...item, quantity: newQuantity, addons: updatedAddons };
    const nextCart = cart
      .filter((row) => row !== matchingItem)
      .map((row) => (row === item ? updatedItem : row));
    saveGuestCart(nextCart, get().nextDetailId);
    set({ cart: nextCart });
    return true;
  },

  removeItem: async (cartDetailId) => {
    const itemKey = String(cartDetailId);
    if (isCustomerAuthenticated()) {
      if (get().pendingItemIds[itemKey]) return false;
      set((state) => ({
        pendingItemIds: { ...state.pendingItemIds, [itemKey]: true },
        error: null,
      }));
      try {
        const response = await removeCartItemApi(cartDetailId);
        set({ cart: response?.data?.items ?? [], error: null });
        return true;
      } catch (err) {
        set({ error: err.response?.data?.message || "Failed to remove item." });
        return false;
      } finally {
        set((state) => {
          const nextPending = { ...state.pendingItemIds };
          delete nextPending[itemKey];
          return { pendingItemIds: nextPending };
        });
      }
    }

    set((state) => {
      const nextCart = state.cart.filter(
        (item) => item.cart_detail_id !== cartDetailId,
      );
      saveGuestCart(nextCart, state.nextDetailId);
      return { cart: nextCart };
    });
    return true;
  },

  clearCart: async (localOnly = false) => {
    if (!localOnly && isCustomerAuthenticated()) {
      try {
        await clearCartApi();
      } catch {
        // Ignore clear errors if cart was already cleared server-side.
      }
    }
    clearGuestCartStorage();
    set({ cart: [], error: null, pendingItemIds: {} });
  },
}));

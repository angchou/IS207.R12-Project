import { create } from "zustand";
import {
  cancelOrderApi,
  fetchOrdersApi,
  placeOrderApi,
  rateOrderApi,
} from "../api/customerApi";
import { useAuthStore } from "./useAuthStore";
import { useCartStore } from "./useCartStore";
import { useCatalogStore } from "./useCatalogStore";

export const useOrderStore = create((set, get) => ({
  orders: [],
  loading: false,
  error: null,

  fetchOrders: async (params = {}) => {
    const token = useAuthStore.getState().token;
    if (!token) {
      set({ orders: [], loading: false, error: null });
      return [];
    }

    set({ loading: true, error: null });
    try {
      const response = await fetchOrdersApi(params);
      const list = Array.isArray(response?.data) ? response.data : [];
      set({ orders: list, loading: false, error: null });
      return list;
    } catch (err) {
      const message =
        err.response?.data?.message || "Failed to load your order history.";
      set({ loading: false, error: message });
      return get().orders;
    }
  },

  placeOrder: async (payload) => {
    const response = await placeOrderApi(payload);
    const createdOrder = response.data;

    if (typeof response.user_point === "number") {
      useAuthStore.getState().updateUserPoint(response.user_point);
    }

    await useCartStore.getState().clearCart(true);

    set((state) => ({
      orders: [createdOrder, ...state.orders.filter((o) => o.order_id !== createdOrder.order_id)],
    }));

    return createdOrder;
  },

  cancelOrder: async (orderId, reason) => {
    const response = await cancelOrderApi(orderId, reason);
    const updatedOrder = response.data;

    if (typeof response.user_point === "number") {
      useAuthStore.getState().updateUserPoint(response.user_point);
    }

    set((state) => ({
      orders: state.orders.map((order) =>
        order.order_id === orderId ? updatedOrder : order,
      ),
    }));

    return updatedOrder;
  },

  rateOrder: async (orderId, rating) => {
    const response = await rateOrderApi(orderId, rating);
    const updatedOrder = response.data;

    set((state) => ({
      orders: state.orders.map((order) =>
        order.order_id === orderId ? updatedOrder : order,
      ),
    }));

    // Refresh catalog so updated product/combo average ratings appear immediately.
    useCatalogStore.getState().fetchCatalog(true).catch(() => {});

    return updatedOrder;
  },

  reset: () => set({ orders: [], loading: false, error: null }),
}));

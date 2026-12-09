import { create } from "zustand";
import {
  cancelOrderApi,
  confirmDemoPaymentApi,
  fetchOrderPaymentStatusApi,
  fetchOrdersApi,
  placeOrderApi,
  rateOrderApi,
} from "../api/customerApi";
import { useAuthStore } from "./useAuthStore";
import { useCartStore } from "./useCartStore";
import { useCatalogStore } from "./useCatalogStore";

const EMPTY_META = {
  current_page: 1,
  per_page: 6,
  total: 0,
  last_page: 1,
};

export const useOrderStore = create((set, get) => ({
  orders: [],
  meta: EMPTY_META,
  loading: false,
  error: null,

  fetchOrders: async (params = {}) => {
    const token = useAuthStore.getState().token;
    if (!token) {
      set({ orders: [], meta: EMPTY_META, loading: false, error: null });
      return [];
    }

    set({ loading: true, error: null });
    try {
      const response = await fetchOrdersApi(params);
      const list = Array.isArray(response?.data) ? response.data : [];
      const rawMeta = response?.meta || {};
      const perPage = Number(rawMeta.per_page || params.per_page || list.length || 6);
      const total = Number(rawMeta.total ?? list.length);
      const meta = {
        current_page: Number(rawMeta.current_page || params.page || 1),
        per_page: perPage,
        total,
        last_page: Number(rawMeta.last_page || Math.max(1, Math.ceil(total / Math.max(1, perPage)))),
      };
      set({ orders: list, meta, loading: false, error: null });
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
    const paymentSession = response.payment_session || null;

    if (typeof response.user_point === "number") {
      useAuthStore.getState().updateUserPoint(response.user_point);
    }

    await useCartStore.getState().clearCart(true);

    set((state) => ({
      orders: [createdOrder, ...state.orders.filter((o) => o.order_id !== createdOrder.order_id)],
    }));

    return { order: createdOrder, paymentSession };
  },

  confirmDemoPayment: async (orderId) => {
    const response = await confirmDemoPaymentApi(orderId);
    const updatedOrder = response.data;
    const paymentSession = response.payment_session || null;

    set((state) => ({
      orders: state.orders.map((order) =>
        order.order_id === Number(orderId) ? updatedOrder : order,
      ),
    }));

    return {
      order: updatedOrder,
      paymentSession,
      message: response.message,
    };
  },

  refreshOrderPaymentStatus: async (orderId) => {
    const response = await fetchOrderPaymentStatusApi(orderId);
    const updatedOrder = response.data;
    const paymentSession = response.payment_session || null;

    if (updatedOrder) {
      set((state) => ({
        orders: state.orders.map((order) =>
          order.order_id === Number(orderId) ? updatedOrder : order,
        ),
      }));
    }

    return { order: updatedOrder, paymentSession };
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

  reset: () => set({ orders: [], meta: EMPTY_META, loading: false, error: null }),
}));

import { create } from "zustand";
import {
  acceptDeliveryOrderApi,
  fetchDeliveryOrderApi,
  fetchMyDeliveryOrdersApi,
  fetchPendingDeliveryOrdersApi,
  updateDeliveryOrderStatusApi,
} from "../api/deliveryApi";
import { useAuthStore } from "./useAuthStore";

const EMPTY_SUMMARY = {
  pending_pool: 0,
  total_my_orders: 0,
  accepted: 0,
  delivering: 0,
  active: 0,
  completed: 0,
  cancelled: 0,
};

const EMPTY_META = {
  current_page: 1,
  per_page: 6,
  total: 0,
  last_page: 1,
};

function normalizeMeta(meta, fallbackLength, fallbackPage = 1, fallbackPerPage = 6) {
  if (meta && typeof meta === "object") {
    return {
      current_page: Number(meta.current_page) || fallbackPage,
      per_page: Number(meta.per_page) || fallbackPerPage,
      total: Number(meta.total ?? fallbackLength),
      last_page: Math.max(1, Number(meta.last_page) || 1),
    };
  }
  return {
    current_page: fallbackPage,
    per_page: fallbackPerPage,
    total: fallbackLength,
    last_page: Math.max(1, Math.ceil(fallbackLength / fallbackPerPage)),
  };
}

let inFlightBootstrap = null;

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

export const useShipperOrderStore = create((set, get) => ({
  pendingOrders: [],
  pendingMeta: EMPTY_META,
  lastPendingParams: { page: 1, per_page: 6 },
  myOrders: [],
  myOrdersMeta: EMPTY_META,
  lastMyOrdersParams: { page: 1, per_page: 6 },
  paymentMethods: [],
  summary: EMPTY_SUMMARY,
  loaded: false,
  loading: false,
  submittingOrderId: null,
  error: null,

  getCurrentShipper: () => {
    const user = useAuthStore.getState().user;
    if (user) {
      return {
        account_id: user.account_id,
        role_id: user.role_id ?? 3,
        username: user.username || "shipper",
        email: user.email || "",
        point: Number(user.point) || 0,
      };
    }
    return {
      account_id: 0,
      role_id: 3,
      username: "shipper",
      email: "",
      point: 0,
    };
  },

  fetchAll: async (force = false) => {
    const state = get();
    if (state.loaded && !force) {
      return state;
    }

    if (inFlightBootstrap && !force) {
      return inFlightBootstrap;
    }

    set({ loading: true, error: null });

    inFlightBootstrap = Promise.all([
      fetchPendingDeliveryOrdersApi({ page: 1, per_page: 50 }),
      fetchMyDeliveryOrdersApi({ page: 1, per_page: 50 }),
    ])
      .then(([pendingRes, myRes]) => {
        const pendingData = Array.isArray(pendingRes?.data)
          ? pendingRes.data
          : [];
        const myData = Array.isArray(myRes?.data) ? myRes.data : [];
        const nextState = {
          pendingOrders: pendingData,
          pendingMeta: normalizeMeta(pendingRes?.meta, pendingData.length, 1, 50),
          myOrders: myData,
          myOrdersMeta: normalizeMeta(myRes?.meta, myData.length, 1, 50),
          paymentMethods: Array.isArray(pendingRes?.payment_methods)
            ? pendingRes.payment_methods
            : get().paymentMethods,
          summary: myRes?.summary || pendingRes?.summary || EMPTY_SUMMARY,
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
          "Unable to load delivery orders from server.",
        );
        set({ loading: false, error: message });
        return null;
      })
      .finally(() => {
        inFlightBootstrap = null;
      });

    return inFlightBootstrap;
  },

  fetchPendingOrders: async (params = {}) => {
    const query = { page: 1, per_page: 6, ...params };
    set({ loading: true, error: null, lastPendingParams: query });
    try {
      const res = await fetchPendingDeliveryOrdersApi(query);
      const data = Array.isArray(res?.data) ? res.data : [];
      set({
        pendingOrders: data,
        pendingMeta: normalizeMeta(
          res?.meta,
          data.length,
          Number(query.page) || 1,
          Number(query.per_page) || 6,
        ),
        paymentMethods: Array.isArray(res?.payment_methods)
          ? res.payment_methods
          : get().paymentMethods,
        summary: res?.summary || get().summary,
        loaded: true,
        loading: false,
        error: null,
      });
    } catch (err) {
      set({
        loading: false,
        error: extractApiError(err, "Unable to load pending orders."),
      });
    }
  },

  fetchMyOrders: async (params = {}) => {
    const query = { page: 1, per_page: 6, ...params };
    set({ loading: true, error: null, lastMyOrdersParams: query });
    try {
      const res = await fetchMyDeliveryOrdersApi(query);
      const data = Array.isArray(res?.data) ? res.data : [];
      set({
        myOrders: data,
        myOrdersMeta: normalizeMeta(
          res?.meta,
          data.length,
          Number(query.page) || 1,
          Number(query.per_page) || 6,
        ),
        summary: res?.summary || get().summary,
        loaded: true,
        loading: false,
        error: null,
      });
    } catch (err) {
      set({
        loading: false,
        error: extractApiError(err, "Unable to load your assigned orders."),
      });
    }
  },

  fetchOrderById: async (orderId) => {
    try {
      const res = await fetchDeliveryOrderApi(orderId);
      const order = res?.data;
      if (!order) return null;

      set((state) => {
        const exists = state.myOrders.some((o) => o.order_id === order.order_id);
        return {
          myOrders: exists
            ? state.myOrders.map((o) => (o.order_id === order.order_id ? order : o))
            : [order, ...state.myOrders],
        };
      });
      return order;
    } catch {
      return null;
    }
  },

  acceptOrder: async (orderId) => {
    if (get().submittingOrderId !== null) {
      return { ok: false, message: "Another order action is already in progress." };
    }
    set({ submittingOrderId: Number(orderId), error: null });
    try {
      const res = await acceptDeliveryOrderApi(orderId);
      const accepted = res?.data;

      set((state) => ({
        pendingOrders: state.pendingOrders.filter(
          (o) => o.order_id !== Number(orderId),
        ),
        myOrders: accepted
          ? [
              accepted,
              ...state.myOrders.filter((o) => o.order_id !== accepted.order_id),
            ]
          : state.myOrders,
        summary: res?.summary || state.summary,
        submittingOrderId: null,
        error: null,
      }));

      return { ok: true, order: accepted, message: res?.message };
    } catch (err) {
      const message = extractApiError(
        err,
        "Unable to accept this order. It may have been taken by another shipper.",
      );
      set({ submittingOrderId: null, error: message });
      // Refresh pool on conflict (409) so UI immediately stays in sync with DB
      if (err?.response?.status === 409) {
        get().fetchPendingOrders(get().lastPendingParams);
      }
      return { ok: false, message };
    }
  },

  updateOrderStatus: async (orderId, targetStatusName, cancelReason = null) => {
    if (get().submittingOrderId !== null) {
      return { ok: false, message: "Status update is already in progress." };
    }
    set({ submittingOrderId: Number(orderId), error: null });
    try {
      const res = await updateDeliveryOrderStatusApi(orderId, {
        status_name: targetStatusName,
        cancel_reason: targetStatusName === "CANCELLED" ? cancelReason || null : null,
      });
      const updated = res?.data;

      set((state) => ({
        myOrders: updated
          ? state.myOrders.map((o) =>
              o.order_id === updated.order_id ? updated : o,
            )
          : state.myOrders,
        summary: res?.summary || state.summary,
        submittingOrderId: null,
        error: null,
      }));

      return { ok: true, order: updated, message: res?.message };
    } catch (err) {
      const message = extractApiError(err, "Unable to update order status.");
      set({ submittingOrderId: null, error: message });
      return { ok: false, message };
    }
  },

  refreshOrders: async () => {
    const { lastPendingParams, lastMyOrdersParams, fetchPendingOrders, fetchMyOrders } =
      get();
    await Promise.all([
      fetchPendingOrders(lastPendingParams),
      fetchMyOrders(lastMyOrdersParams),
    ]);
  },

  resetStore: () => {
    set({
      pendingOrders: [],
      pendingMeta: EMPTY_META,
      lastPendingParams: { page: 1, per_page: 6 },
      myOrders: [],
      myOrdersMeta: EMPTY_META,
      lastMyOrdersParams: { page: 1, per_page: 6 },
      paymentMethods: [],
      summary: EMPTY_SUMMARY,
      loaded: false,
      loading: false,
      submittingOrderId: null,
      error: null,
    });
  },
}));

import api from "./axios";

export const fetchPendingDeliveryOrdersApi = async (params = {}) => {
  const response = await api.get("/delivery/orders/pending", { params });
  return response.data;
};

export const fetchMyDeliveryOrdersApi = async (params = {}) => {
  const response = await api.get("/delivery/orders/my-orders", { params });
  return response.data;
};

export const fetchDeliveryOrderApi = async (orderId) => {
  const response = await api.get(`/delivery/orders/${orderId}`);
  return response.data;
};

export const acceptDeliveryOrderApi = async (orderId) => {
  const response = await api.post(`/delivery/orders/${orderId}/accept`);
  return response.data;
};

export const updateDeliveryOrderStatusApi = async (orderId, payload) => {
  const response = await api.patch(`/delivery/orders/${orderId}/status`, payload);
  return response.data;
};

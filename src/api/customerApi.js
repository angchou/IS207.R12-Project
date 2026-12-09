import api from "./axios";

// Public Customer Catalog APIs
export const fetchCatalogApi = async () => {
  const response = await api.get("/customer/catalog");
  return response.data;
};

export const fetchProductsApi = async (params = {}) => {
  const response = await api.get("/customer/products", { params });
  return response.data;
};

export const fetchCombosApi = async () => {
  const response = await api.get("/customer/combos");
  return response.data;
};

export const fetchPaymentMethodsApi = async () => {
  const response = await api.get("/customer/payment-methods");
  return response.data;
};

export const fetchActiveBannerApi = async () => {
  const response = await api.get("/customer/banner");
  return response.data;
};

// Authenticated Customer Profile & Shipping Info APIs
export const fetchUserApi = async () => {
  const response = await api.get("/user");
  return response.data;
};

export const fetchProfileApi = async () => {
  const response = await api.get("/customer/profile");
  return response.data;
};

export const updateProfileApi = async (payload) => {
  const response = await api.put("/customer/profile", payload);
  return response.data;
};

export const fetchShippingInfosApi = async () => {
  const response = await api.get("/customer/shipping-infos");
  return response.data;
};

export const createShippingInfoApi = async (payload) => {
  const response = await api.post("/customer/shipping-infos", payload);
  return response.data;
};

export const updateShippingInfoApi = async (infoId, payload) => {
  const response = await api.put(`/customer/shipping-infos/${infoId}`, payload);
  return response.data;
};

export const deleteShippingInfoApi = async (infoId) => {
  const response = await api.delete(`/customer/shipping-infos/${infoId}`);
  return response.data;
};

// Authenticated Customer Cart APIs
export const fetchCartApi = async () => {
  const response = await api.get("/customer/cart");
  return response.data;
};

export const addCartItemApi = async (payload) => {
  const response = await api.post("/customer/cart/items", payload);
  return response.data;
};

export const syncCartApi = async (items) => {
  const response = await api.post("/customer/cart/sync", { items });
  return response.data;
};

export const updateCartItemApi = async (cartDetailId, payload) => {
  const response = await api.put(`/customer/cart/items/${cartDetailId}`, payload);
  return response.data;
};

export const removeCartItemApi = async (cartDetailId) => {
  const response = await api.delete(`/customer/cart/items/${cartDetailId}`);
  return response.data;
};

export const clearCartApi = async () => {
  const response = await api.delete("/customer/cart");
  return response.data;
};

// Authenticated Customer Order APIs
export const fetchOrdersApi = async (params = {}) => {
  const response = await api.get("/customer/orders", { params });
  return response.data;
};

export const fetchOrderApi = async (orderId) => {
  const response = await api.get(`/customer/orders/${orderId}`);
  return response.data;
};

export const placeOrderApi = async (payload) => {
  const response = await api.post("/customer/orders", payload);
  return response.data;
};

export const cancelOrderApi = async (orderId, cancelReason) => {
  const response = await api.post(`/customer/orders/${orderId}/cancel`, {
    cancel_reason: cancelReason || null,
  });
  return response.data;
};

export const rateOrderApi = async (orderId, rating) => {
  const response = await api.post(`/customer/orders/${orderId}/rating`, {
    rating,
  });
  return response.data;
};

export const fetchOrderPaymentStatusApi = async (orderId) => {
  const response = await api.get(`/customer/orders/${orderId}/payment-status`);
  return response.data;
};

export const confirmDemoPaymentApi = async (orderId) => {
  const response = await api.post(`/customer/orders/${orderId}/demo-pay`);
  return response.data;
};

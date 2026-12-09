import api from "./axios";

// Dashboard & Orders
export const fetchAdminDashboardApi = async (timeframe = "today") => {
  const response = await api.get("/admin/dashboard", {
    params: { timeframe },
  });
  return response.data;
};

export const fetchAdminOrdersApi = async (params = {}) => {
  const response = await api.get("/admin/orders", { params });
  return response.data;
};

export const fetchAdminOrderApi = async (orderId) => {
  const response = await api.get(`/admin/orders/${orderId}`);
  return response.data;
};

export const updateAdminOrderStatusApi = async (orderId, payload) => {
  const response = await api.patch(`/admin/orders/${orderId}/status`, payload);
  return response.data;
};

export const assignAdminOrderShipperApi = async (orderId, deliveryId) => {
  const response = await api.patch(`/admin/orders/${orderId}/assign-shipper`, {
    delivery_id: deliveryId,
  });
  return response.data;
};

// Staff Accounts (Admin & Delivery Staff)
export const fetchAdminEmployeesApi = async (params = {}) => {
  const response = await api.get("/admin/employees", { params });
  return response.data;
};

export const createAdminEmployeeApi = async (payload) => {
  const response = await api.post("/admin/employees", payload);
  return response.data;
};

export const updateAdminEmployeeApi = async (accountId, payload) => {
  const response = await api.put(`/admin/employees/${accountId}`, payload);
  return response.data;
};

export const deleteAdminEmployeeApi = async (accountId) => {
  const response = await api.delete(`/admin/employees/${accountId}`);
  return response.data;
};

// Homepage Banner Studio & Image Uploads
export const fetchAdminBannersApi = async () => {
  const response = await api.get("/admin/banners");
  return response.data;
};

export const createAdminBannerApi = async (payload) => {
  const response = await api.post("/admin/banners", payload);
  return response.data;
};

export const updateAdminBannerApi = async (bannerId, payload) => {
  const response = await api.put(`/admin/banners/${bannerId}`, payload);
  return response.data;
};

export const activateAdminBannerApi = async (bannerId) => {
  const response = await api.post(`/admin/banners/${bannerId}/activate`);
  return response.data;
};

export const deleteAdminBannerApi = async (bannerId) => {
  const response = await api.delete(`/admin/banners/${bannerId}`);
  return response.data;
};

export const uploadBannerImageApi = async (file) => {
  const formData = new FormData();
  formData.append("image", file);
  const response = await api.post("/admin/banners/upload-image", formData);
  return response.data;
};

export const uploadAdminImageApi = async (file, folder = "catalog") => {
  const formData = new FormData();
  formData.append("image", file);
  formData.append("folder", folder);
  const response = await api.post("/admin/uploads/image", formData);
  return response.data;
};

// Categories & Sizes
export const fetchAdminCategoriesApi = async () => {
  const response = await api.get("/admin/categories");
  return response.data;
};

export const createAdminCategoryApi = async (payload) => {
  const response = await api.post("/admin/categories", payload);
  return response.data;
};

export const fetchAdminSizesApi = async () => {
  const response = await api.get("/admin/sizes");
  return response.data;
};

// Products
export const fetchAdminProductsApi = async (params = {}) => {
  const response = await api.get("/admin/products", { params });
  return response.data;
};

export const createAdminProductApi = async (payload) => {
  const response = await api.post("/admin/products", payload);
  return response.data;
};

export const updateAdminProductApi = async (productId, payload) => {
  const response = await api.put(`/admin/products/${productId}`, payload);
  return response.data;
};

export const updateAdminProductStatusApi = async (productId, status) => {
  const response = await api.patch(`/admin/products/${productId}/status`, {
    status,
  });
  return response.data;
};

export const deleteAdminProductApi = async (productId) => {
  const response = await api.delete(`/admin/products/${productId}`);
  return response.data;
};

// Add-on Categories & Add-ons
export const fetchAdminAddonCategoriesApi = async () => {
  const response = await api.get("/admin/addon-categories");
  return response.data;
};

export const createAdminAddonCategoryApi = async (payload) => {
  const response = await api.post("/admin/addon-categories", payload);
  return response.data;
};

export const fetchAdminAddonsApi = async (params = {}) => {
  const response = await api.get("/admin/addons", { params });
  return response.data;
};

export const createAdminAddonApi = async (payload) => {
  const response = await api.post("/admin/addons", payload);
  return response.data;
};

export const updateAdminAddonApi = async (addonId, payload) => {
  const response = await api.put(`/admin/addons/${addonId}`, payload);
  return response.data;
};

export const deleteAdminAddonApi = async (addonId) => {
  const response = await api.delete(`/admin/addons/${addonId}`);
  return response.data;
};

// Combos
export const fetchAdminCombosApi = async (params = {}) => {
  const response = await api.get("/admin/combos", { params });
  return response.data;
};

export const createAdminComboApi = async (payload) => {
  const response = await api.post("/admin/combos", payload);
  return response.data;
};

export const updateAdminComboApi = async (comboId, payload) => {
  const response = await api.put(`/admin/combos/${comboId}`, payload);
  return response.data;
};

export const updateAdminComboStatusApi = async (comboId, status) => {
  const response = await api.patch(`/admin/combos/${comboId}/status`, {
    status,
  });
  return response.data;
};

export const deleteAdminComboApi = async (comboId) => {
  const response = await api.delete(`/admin/combos/${comboId}`);
  return response.data;
};

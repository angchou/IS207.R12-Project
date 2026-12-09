import api from "./axios";

// API Đăng nhập
export const loginApi = async (credentials) => {
  const response = await api.post("/login", credentials);
  return response.data;
};

// API Đăng ký tài khoản mới
export const registerApi = async (userData) => {
  const response = await api.post("/register", userData);
  return response.data;
};

// API Đăng xuất
export const logoutApi = async () => {
  const response = await api.post("/logout");
  return response.data;
};

// API Gửi link đặt lại mật khẩu về Email
export const forgotPasswordApi = async (email) => {
  const response = await api.post("/forgot-password", { email });
  return response.data;
};

// API Đặt lại mật khẩu từ link trong Email
export const resetPasswordApi = async (payload) => {
  const response = await api.post("/reset-password", payload);
  return response.data;
};

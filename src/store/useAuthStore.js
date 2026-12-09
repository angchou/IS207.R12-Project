import { create } from "zustand";
import { logoutApi } from "../api/authApi";
import { fetchUserApi } from "../api/customerApi";

function readStoredUser() {
  try {
    const raw = localStorage.getItem("user");
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export const useAuthStore = create((set, get) => ({
  user: readStoredUser(),
  token: localStorage.getItem("token") || null,

  setAuth: (userData, token) => {
    localStorage.setItem("token", token);
    localStorage.setItem("user", JSON.stringify(userData));
    set({ user: userData, token });
  },

  updateUser: (partial) => {
    const current = get().user;
    if (!current) return;
    const updated = { ...current, ...partial };
    localStorage.setItem("user", JSON.stringify(updated));
    set({ user: updated });
  },

  updateUserPoint: (point) => {
    const current = get().user;
    if (!current) return;
    const updated = { ...current, point: Number(point) || 0 };
    localStorage.setItem("user", JSON.stringify(updated));
    set({ user: updated });
  },

  refreshUser: async () => {
    const token = get().token;
    if (!token) return null;
    try {
      const userData = await fetchUserApi();
      localStorage.setItem("user", JSON.stringify(userData));
      set({ user: userData });
      return userData;
    } catch {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      set({ user: null, token: null });
      return null;
    }
  },

  logout: async () => {
    const token = get().token;
    if (token) {
      try {
        await logoutApi();
      } catch {
        // Ignore network/401 errors during logout cleanup.
      }
    }
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    set({ user: null, token: null });
  },
}));

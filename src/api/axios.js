import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://127.0.0.1:8000/api",
  headers: {
    "Content-Type": "application/json",
    Accept: "application/json",
  },
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    if (config.data instanceof FormData) {
      delete config.headers["Content-Type"];
    }
    return config;
  },
  (error) => Promise.reject(error),
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && localStorage.getItem("token")) {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
    }
    return Promise.reject(error);
  },
);

const inFlightMutations = new Map();

function buildMutationKey(method, url, data, params) {
  if (typeof FormData !== "undefined" && data instanceof FormData) {
    return null;
  }
  try {
    const serializedData = JSON.stringify(data ?? null);
    const serializedParams = JSON.stringify(params ?? null);
    return `${method}:${url}:${serializedParams}:${serializedData}`;
  } catch {
    return null;
  }
}

["post", "put", "patch"].forEach((method) => {
  const originalMethod = api[method].bind(api);
  api[method] = (url, data, config) => {
    if (config?.allowDuplicate) {
      return originalMethod(url, data, config);
    }
    const key = buildMutationKey(
      method.toUpperCase(),
      url,
      data,
      config?.params,
    );
    if (!key) {
      return originalMethod(url, data, config);
    }
    const existing = inFlightMutations.get(key);
    if (existing) {
      return existing;
    }
    const requestPromise = originalMethod(url, data, config).finally(() => {
      inFlightMutations.delete(key);
    });
    inFlightMutations.set(key, requestPromise);
    return requestPromise;
  };
});

const originalDelete = api.delete.bind(api);
api.delete = (url, config) => {
  if (config?.allowDuplicate) {
    return originalDelete(url, config);
  }
  const key = buildMutationKey(
    "DELETE",
    url,
    config?.data,
    config?.params,
  );
  if (!key) {
    return originalDelete(url, config);
  }
  const existing = inFlightMutations.get(key);
  if (existing) {
    return existing;
  }
  const requestPromise = originalDelete(url, config).finally(() => {
    inFlightMutations.delete(key);
  });
  inFlightMutations.set(key, requestPromise);
  return requestPromise;
};

export default api;

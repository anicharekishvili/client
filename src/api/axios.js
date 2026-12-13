import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

const PROTECTED_PRODUCT_METHODS = new Set(["post", "put", "delete"]);

function isProtectedRequest(config = {}) {
  const method = config.method?.toLowerCase();
  const url = config.url || "";
  return !url.startsWith("/auth/") && PROTECTED_PRODUCT_METHODS.has(method);
}

api.interceptors.request.use((config) => {
  if (isProtectedRequest(config)) {
    const token = localStorage.getItem("token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }

  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && isProtectedRequest(error.config)) {
      localStorage.removeItem("token");
      window.dispatchEvent(new Event("auth:unauthorized"));
    }

    return Promise.reject(error);
  }
);

export default api;


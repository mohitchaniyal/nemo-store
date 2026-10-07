import axios from "axios";

/**
 * API / static origin when frontend is served by FastAPI (same host):
 * leave VITE_API_BASE_URL empty so relative /api and /static are used.
 *
 * Local Vite-only dev (npm run dev): empty env + Vite proxy, OR set
 * VITE_API_BASE_URL=http://localhost:8000
 */
export function getApiBaseUrl() {
  const env = (import.meta.env.VITE_API_BASE_URL || "").trim().replace(/\/$/, "");
  if (env) return env;
  // Same-origin (FastAPI serves SPA + API) or Vite proxy
  if (typeof window !== "undefined") return "";
  return "";
}

const BASE_URL = getApiBaseUrl();

const api = axios.create({
  // In Vite we proxy /api; leave base empty in browser when using relative paths
  // Prefer relative URLs when BASE matches page origin or when using proxy with empty env
  baseURL: "",
  timeout: 60000,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("access_token");
    if (token) config.headers.Authorization = `Bearer ${token}`;
    // Let browser set multipart boundary
    if (config.data instanceof FormData) {
      delete config.headers["Content-Type"];
    }
    return config;
  },
  (error) => Promise.reject(error)
);

function extractErrorMessage(data) {
  if (!data) return "Request failed";
  if (typeof data === "string") return data;
  if (typeof data.detail === "string") return data.detail;
  if (Array.isArray(data.detail)) {
    return data.detail.map((e) => e.msg || JSON.stringify(e)).join(", ");
  }
  if (data.message) return data.message;
  try {
    return JSON.stringify(data);
  } catch {
    return "Request failed";
  }
}

api.interceptors.response.use(
  (response) => response.data,
  (error) => {
    if (!error.response) {
      return Promise.reject(new Error("Network error — server unreachable"));
    }

    const { status, data } = error.response;

    if (status === 401) {
      localStorage.removeItem("access_token");
      localStorage.removeItem("user");
    }

    return Promise.reject(new Error(extractErrorMessage(data)));
  }
);

export const apiClient = {
  get: (endpoint, params = {}) => api.get(endpoint, { params }),
  post: (endpoint, body = {}, config = {}) => api.post(endpoint, body, config),
  put: (endpoint, body = {}, config = {}) => api.put(endpoint, body, config),
  patch: (endpoint, body = {}, config = {}) => api.patch(endpoint, body, config),
  delete: (endpoint, config = {}) => api.delete(endpoint, config),
};

/** Resolve stored image paths (/static/...) to a browser-usable URL. */
export const getImageUrl = (url) => {
  if (!url) return "";
  if (/^https?:\/\//i.test(url) || url.startsWith("data:") || url.startsWith("blob:")) {
    return url;
  }
  const path = url.startsWith("/") ? url : `/${url}`;
  const apiOrigin = getApiBaseUrl();
  // Relative path when API is same-origin / proxied (local Vite + production FastAPI)
  if (!apiOrigin) return path;
  return `${apiOrigin}${path}`;
};

export async function uploadImage(file, kind = "products") {
  const form = new FormData();
  form.append("file", file);
  const q = encodeURIComponent(kind);
  return apiClient.post(`/api/admin/upload-image?kind=${q}`, form);
}

/** Authenticated user upload (payment screenshots, etc.). */
export async function uploadUserImage(file, kind = "payment-proofs") {
  const form = new FormData();
  form.append("file", file);
  const q = encodeURIComponent(kind);
  return apiClient.post(`/api/upload-image?kind=${q}`, form);
}

export default apiClient;

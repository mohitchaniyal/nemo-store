import { apiClient } from "../utills/apiClient";

export const categoriesApi = {
  list: () => apiClient.get("/api/categories/"),
  create: (data) => apiClient.post("/api/categories/", data),
  update: (id, data) => apiClient.patch(`/api/categories/${id}`, data),
  remove: (id) => apiClient.delete(`/api/categories/${id}`),
};

export const productsApi = {
  list: (params = {}) => apiClient.get("/api/products/", { skip: 0, limit: 100, ...params }),
  get: (id) => apiClient.get(`/api/products/${id}`),
  create: (data) => apiClient.post("/api/products/", data),
  update: (id, data) => apiClient.patch(`/api/products/${id}`, data),
  remove: (id) => apiClient.delete(`/api/products/${id}`),
};

export const productImagesApi = {
  create: (data) => apiClient.post("/api/product-images/", data),
  update: (id, data) => apiClient.patch(`/api/product-images/${id}`, data),
  remove: (id) => apiClient.delete(`/api/product-images/${id}`),
};

export const bannersApi = {
  list: () => apiClient.get("/api/banners/"),
  create: (data) => apiClient.post("/api/banners/", data),
  update: (id, data) => apiClient.patch(`/api/banners/${id}`, data),
  remove: (id) => apiClient.delete(`/api/banners/${id}`),
};

export const paymentSettingsApi = {
  get: () => apiClient.get("/api/payment-settings/"),
  update: (data) => apiClient.put("/api/admin/payment-settings/", data),
};

export const siteSettingsApi = {
  get: () => apiClient.get("/api/site-settings/"),
  update: (data) => apiClient.put("/api/admin/site-settings/", data),
};

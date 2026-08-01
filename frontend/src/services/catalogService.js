import { apiClient } from "../utills/apiClient";

export const searchApi = {
  search: (q, limit = 8) => apiClient.get("/api/search/", { q, limit }),
};

export const productsApi = {
  list: (params = {}) =>
    apiClient.get("/api/products/", { skip: 0, limit: 100, ...params }),
  get: (id) => apiClient.get(`/api/products/${id}`),
  create: (data) => apiClient.post("/api/products/", data),
  update: (id, data) => apiClient.patch(`/api/products/${id}`, data),
  remove: (id) => apiClient.delete(`/api/products/${id}`),
};

export const productImagesApi = {
  list: (productId) => apiClient.get(`/api/products/${productId}/images`),
  create: (data) => apiClient.post("/api/product-images/", data),
  update: (id, data) => apiClient.patch(`/api/product-images/${id}`, data),
  remove: (id) => apiClient.delete(`/api/product-images/${id}`),
};

export const feedbackApi = {
  list: (productId) => apiClient.get(`/api/products/${productId}/feedback`),
  create: (productId, data) =>
    apiClient.post(`/api/products/${productId}/feedback`, data),
  remove: (id) => apiClient.delete(`/api/feedback/${id}`),
};

export const categoriesApi = {
  list: () => apiClient.get("/api/categories/"),
  create: (data) => apiClient.post("/api/categories/", data),
  update: (id, data) => apiClient.patch(`/api/categories/${id}`, data),
  remove: (id) => apiClient.delete(`/api/categories/${id}`),
};

export const bannersApi = {
  list: () => apiClient.get("/api/banners/"),
  create: (data) => apiClient.post("/api/banners/", data),
  update: (id, data) => apiClient.patch(`/api/banners/${id}`, data),
  remove: (id) => apiClient.delete(`/api/banners/${id}`),
};

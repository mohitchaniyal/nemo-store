import { apiClient } from "../utills/apiClient";

const GUEST_CART_KEY = "guest_cart_items";

export function getGuestCart() {
  try {
    return JSON.parse(localStorage.getItem(GUEST_CART_KEY) || "[]");
  } catch {
    return [];
  }
}

export function setGuestCart(items) {
  localStorage.setItem(GUEST_CART_KEY, JSON.stringify(items));
  window.dispatchEvent(new Event("cart-updated"));
  return items;
}

export function clearGuestCart() {
  localStorage.removeItem(GUEST_CART_KEY);
  window.dispatchEvent(new Event("cart-updated"));
}

export function addToGuestCart(product, quantity = 1) {
  const cart = getGuestCart();
  const existing = cart.find((i) => i.product_id === product.id || i.id === product.id);
  if (existing) {
    existing.quantity += quantity;
  } else {
    cart.push({
      product_id: product.id,
      id: product.id,
      title: product.title,
      discounted_price: product.discounted_price,
      actual_price: product.actual_price,
      primary_image: product.primary_image,
      quantity,
    });
  }
  return setGuestCart(cart);
}

export function updateGuestCartQty(productId, quantity) {
  let cart = getGuestCart();
  cart = cart
    .map((i) =>
      (i.product_id === productId || i.id === productId)
        ? { ...i, quantity }
        : i
    )
    .filter((i) => i.quantity > 0);
  return setGuestCart(cart);
}

export function removeFromGuestCart(productId) {
  return setGuestCart(
    getGuestCart().filter((i) => i.product_id !== productId && i.id !== productId)
  );
}

export const cartApi = {
  list: () => apiClient.get("/api/cart/"),
  add: (product_id, quantity = 1) =>
    apiClient.post("/api/cart/", { product_id, quantity }),
  sync: (items) =>
    apiClient.post("/api/cart/sync", {
      items: items.map((i) => ({
        product_id: i.product_id || i.id,
        quantity: i.quantity,
      })),
    }),
  update: (itemId, quantity) =>
    apiClient.patch(`/api/cart/${itemId}`, { quantity }),
  remove: (itemId) => apiClient.delete(`/api/cart/${itemId}`),
  clear: () => apiClient.delete("/api/cart/"),
};

export const wishlistApi = {
  list: () => apiClient.get("/api/wishlist/"),
  add: (product_id) => apiClient.post("/api/wishlist/", { product_id }),
  toggle: (product_id) => apiClient.post("/api/wishlist/toggle", { product_id }),
  remove: (product_id) => apiClient.delete(`/api/wishlist/${product_id}`),
};

export const ordersApi = {
  list: () => apiClient.get("/api/orders/"),
  listAll: () => apiClient.get("/api/admin/orders/"),
  get: (id) => apiClient.get(`/api/orders/${id}`),
  create: (data) => apiClient.post("/api/orders/", data),
  cancel: (id) => apiClient.post(`/api/orders/${id}/cancel`),
  updateStatus: (id, status) =>
    apiClient.patch(`/api/orders/${id}/status`, { status }),
  ship: (id) => apiClient.post(`/api/admin/orders/${id}/ship`),
  cancelShipment: (id) =>
    apiClient.post(`/api/admin/orders/${id}/cancel-shipment`),
  tracking: (id) => apiClient.get(`/api/orders/${id}/tracking`),
};

export const paymentApi = {
  getSettings: () => apiClient.get("/api/payment-settings/"),
};

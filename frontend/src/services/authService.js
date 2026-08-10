import { apiClient } from "../utills/apiClient";

const TOKEN_KEY = "access_token";
const USER_KEY = "user";

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function getStoredUser() {
  const raw = localStorage.getItem(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function clearAuth() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

export function isAdmin(user) {
  return user?.role === "admin";
}

async function storeSession(access_token) {
  localStorage.setItem(TOKEN_KEY, access_token);
  const user = await apiClient.get("/api/accounts/");
  localStorage.setItem(USER_KEY, JSON.stringify(user));
  return user;
}

export async function login(username, password) {
  const formData = new URLSearchParams();
  formData.append("username", username);
  formData.append("password", password);

  const { access_token } = await apiClient.post("/api/accounts/login", formData, {
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
  });

  return storeSession(access_token);
}

export async function loginWithGoogle(credential) {
  const { access_token } = await apiClient.post("/api/accounts/oauth/google", {
    credential,
  });
  return storeSession(access_token);
}

export async function signup(payload) {
  const user = await apiClient.post("/api/accounts/", payload);
  return user;
}

export async function fetchCurrentUser() {
  const user = await apiClient.get("/api/accounts/");
  localStorage.setItem(USER_KEY, JSON.stringify(user));
  return user;
}

export function logout() {
  clearAuth();
}

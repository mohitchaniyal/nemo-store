import axios from "axios";

const BASE_URL = import.meta.env.VITE_API_BASE_URL ;

// Create Axios instance
const api = axios.create({
  baseURL: BASE_URL,
  timeout: 10000, // 10 seconds
  withCredentials: true, // include cookies if auth uses them
  headers: {
    "Content-Type": "application/json",
  },
});

// Inject Token into every request (if exists)
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("access_token");
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
  },
  (error) => Promise.reject(error)
);

// 🔹 Global Error Handling
api.interceptors.response.use(
  (response) => response.data, // automatically unwrap data
  (error) => {
    if (!error.response) {
      console.error("Network Error:", error);
      // normalize to an Error with a safe message
      return Promise.reject(new Error("Network error — server unreachable"));
    }

    const { status, data } = error.response;

    if (status === 401) {
      localStorage.removeItem("access_token");
      console.warn("Unauthorized — redirect to login");
    }

    // Normalize server error payloads to an Error with a string message.
    let message = "Request failed";
    if (data) {
      if (typeof data === 'string') message = data;
      else if (data?.message) message = data.message;
      else try {
        message = JSON.stringify(data);
      } catch (e) {
        message = String(data);
      }
    } else if (error.message) {
      message = error.message;
    }

    return Promise.reject(new Error(message));
  }
);

export const apiClient = {
  get: (endpoint, params = {}, headers = {}) =>
    api.get(endpoint, { params, headers }),

  post: (endpoint, body = {}, headers = {}) =>
    api.post(endpoint, body, { headers }),

  put: (endpoint, body = {}, headers = {}) =>
    api.put(endpoint, body, { headers }),

  patch: (endpoint, body = {}, headers = {}) =>
    api.patch(endpoint, body, { headers }),

  delete: (endpoint, headers = {}) =>
    api.delete(endpoint, { headers }),
};

export const getImageUrl = (url)=>(BASE_URL+url)
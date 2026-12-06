import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

// Attach JWT token automatically
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("medirescue_token");

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  const pharmacyId = localStorage.getItem("pharmacy_id");

  if (pharmacyId) {
    config.headers["x-pharmacy-id"] = pharmacyId;
  }

  return config;
});

// Handle authentication errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem("medirescue_token");
    }

    return Promise.reject(error);
  }
);

export default api;
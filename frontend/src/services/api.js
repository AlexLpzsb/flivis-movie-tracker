const RAW_BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:3000/api/v1";
const BASE_URL = RAW_BASE_URL.replace(/\/+$/, "");

export const TOKEN_KEY = "flivis_token";

export const apiRequest = async (endpoint, options = {}) => {
  const token = localStorage.getItem(TOKEN_KEY);
  const isFormData = options.body instanceof FormData;
  const hasBody = options.body !== undefined && options.body !== null;

  const headers = {
    ...(hasBody && !isFormData ? { "Content-Type": "application/json" } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  const response = await fetch(`${BASE_URL}${endpoint}`, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const error = new Error(data.message || "Error en la petición al servidor");
    error.status = response.status;
    error.data = data;
    throw error;
  }

  return data;
};
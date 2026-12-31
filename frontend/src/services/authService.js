import { apiRequest } from "./api";

export const authService = {
  register: (formData) =>
    apiRequest("/auth/register", { method: "POST", body: formData }),
  login: (credentials) =>
    apiRequest("/auth/login", {
      method: "POST",
      body: JSON.stringify(credentials),
    }),
  getMe: (options = {}) => apiRequest("/auth/me", options),
  updateProfile: (id, formData) =>
    apiRequest(`/users/${id}`, { method: "PUT", body: formData }),
  deleteAccount: (id) =>
    apiRequest(`/users/${id}`, { method: "DELETE" }),
};
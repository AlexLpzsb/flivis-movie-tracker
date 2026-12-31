import { apiRequest } from "./api";

export const movieService = {
  getAll: (params = {}, options = {}) => {
    const query = new URLSearchParams(
      Object.entries(params).filter(
        ([, v]) =>
          v !== undefined &&
          v !== null &&
          v !== "all" &&
          String(v).trim() !== ""
      )
    ).toString();
    return apiRequest(`/movies${query ? `?${query}` : ""}`, options);
  },
  getById: (id, options = {}) => apiRequest(`/movies/${id}`, options),
  create: (formData) =>
    apiRequest("/movies", { method: "POST", body: formData }),
  update: (id, formData) =>
    apiRequest(`/movies/${id}`, { method: "PUT", body: formData }),
  remove: (id) =>
    apiRequest(`/movies/${id}`, { method: "DELETE" }),
};
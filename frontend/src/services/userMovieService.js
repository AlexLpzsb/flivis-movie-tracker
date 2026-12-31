import { apiRequest } from "./api";

export const userMovieService = {
  getMyMovies: (status, options = {}) =>
    apiRequest(
      `/user-movies${status ? `?status=${encodeURIComponent(status)}` : ""}`,
      options
    ),
  getStats: (options = {}) => apiRequest("/user-movies/stats", options),
  upsert: (movieId, payload) =>
    apiRequest(`/user-movies/${movieId}`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  remove: (movieId) =>
    apiRequest(`/user-movies/${movieId}`, { method: "DELETE" }),
};
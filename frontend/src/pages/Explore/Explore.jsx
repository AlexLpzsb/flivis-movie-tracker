import { useMemo, useCallback } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { toast } from "sonner";
import { useMovies } from "../../hooks/useMovies";
import { useAuth } from "../../hooks/useAuth";
import { useUserMovies } from "../../hooks/useUserMovies";
import { MovieCard } from "../../components/movies/MovieCard/MovieCard";
import "./Explore.css";

const BASE_GENRES = [
  "Acción",
  "Animación",
  "Aventura",
  "Bélica",
  "Comedia",
  "Crimen",
  "Drama",
  "Familia",
  "Fantasía",
  "Historia",
  "Misterio",
  "Música",
  "Romance",
  "Sci-Fi",
  "Terror",
  "Thriller",
  "Western",
];

export const Explore = () => {
  const {
    movies,
    loading,
    error,
    filters,
    availableGenres,
    setFilter,
    resetFilters,
    refetch,
  } = useMovies();
  const { isAuthenticated } = useAuth();
  const { movieMap, upsertEntry } = useUserMovies();
  const navigate = useNavigate();
  const location = useLocation();

  const genreOptions = useMemo(() => {
    const merged = new Set([...BASE_GENRES, ...availableGenres]);
    return Array.from(merged).sort((a, b) => a.localeCompare(b, "es"));
  }, [availableGenres]);

  const hasActiveFilters =
    Boolean(filters.search.trim()) ||
    filters.genre !== "all" ||
    filters.sort !== "recent";

  const handleQuickStatus = useCallback(
    async (movieId, status) => {
      if (!isAuthenticated) {
        toast.info("Inicia sesión para gestionar tu lista");
        navigate("/login", { state: { from: location } });
        return;
      }

      if (movieMap[movieId]?.status === status) return;

      try {
        await upsertEntry(movieId, { status });
        toast.success(
          status === "watched" ? "Marcada como vista" : "Añadida a pendientes"
        );
      } catch (err) {
        toast.error(err.message);
      }
    },
    [isAuthenticated, movieMap, upsertEntry, navigate, location]
  );

  return (
    <main className="container explore-page">
      <div className="explore-header">
        <h1>Catálogo de películas</h1>
        <p>
          Busca por título o director, filtra por género y ordena según tus
          preferencias.
        </p>
      </div>

      <div className="filters-bar">
        <input
          type="search"
          placeholder="Buscar por título o director..."
          aria-label="Buscar por título o director"
          className="form-control"
          value={filters.search}
          onChange={(e) => setFilter("search", e.target.value)}
        />

        <select
          className="form-control"
          value={filters.genre}
          onChange={(e) => setFilter("genre", e.target.value)}
          aria-label="Filtrar por género"
        >
          <option value="all">Todos los géneros</option>
          {genreOptions.map((g) => (
            <option key={g} value={g}>
              {g}
            </option>
          ))}
        </select>

        <select
          className="form-control"
          value={filters.sort}
          onChange={(e) => setFilter("sort", e.target.value)}
          aria-label="Ordenar películas"
        >
          <option value="recent">Más recientes en Flivis</option>
          <option value="rating">Mejor valoradas</option>
          <option value="year">Año de estreno</option>
          <option value="title">Alfabético (A-Z)</option>
        </select>

        <button
          type="button"
          className="btn btn-secondary"
          disabled={!hasActiveFilters}
          onClick={resetFilters}
        >
          Limpiar
        </button>
      </div>

      {loading ? (
        <div className="loader-wrapper" role="status" aria-live="polite">
          Buscando películas...
        </div>
      ) : error ? (
        <div className="empty-state" role="alert">
          <p>{error}</p>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => refetch()}
          >
            Reintentar
          </button>
        </div>
      ) : movies.length === 0 ? (
        <div className="empty-state">
          <p>No se han encontrado películas con los filtros actuales.</p>
          {hasActiveFilters && (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={resetFilters}
            >
              Limpiar filtros
            </button>
          )}
        </div>
      ) : (
        <>
          <p className="explore-count" aria-live="polite">
            Mostrando {movies.length}{" "}
            {movies.length === 1 ? "película" : "películas"}
          </p>
          <div className="movies-grid">
            {movies.map((movie) => (
              <MovieCard
                key={movie._id}
                movie={movie}
                userEntry={movieMap[movie._id]}
                onQuickStatus={handleQuickStatus}
              />
            ))}
          </div>
        </>
      )}
    </main>
  );
};
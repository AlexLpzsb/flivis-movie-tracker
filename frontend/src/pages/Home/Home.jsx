import { useEffect, useState, useCallback } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { toast } from "sonner";
import { movieService } from "../../services/movieService";
import { useAuth } from "../../hooks/useAuth";
import { useUserMovies } from "../../hooks/useUserMovies";
import { MovieCard } from "../../components/movies/MovieCard/MovieCard";
import "./Home.css";

const FEATURED_LIMIT = 8;

export const Home = () => {
  const { isAuthenticated } = useAuth();
  const { movieMap, upsertEntry } = useUserMovies();
  const [featured, setFeatured] = useState([]);
  const [retryCount, setRetryCount] = useState(0);
  const [loadedRetry, setLoadedRetry] = useState(-1);
  const [error, setError] = useState(null);
  const navigate = useNavigate();
  const location = useLocation();

  const loading = loadedRetry !== retryCount;

  useEffect(() => {
    const controller = new AbortController();

    const loadFeatured = async () => {
      try {
        const data = await movieService.getAll(
          { sort: "rating" },
          { signal: controller.signal }
        );
        if (controller.signal.aborted) return;
        setFeatured((data.movies || []).slice(0, FEATURED_LIMIT));
        setError(null);
      } catch (err) {
        if (err.name === "AbortError" || controller.signal.aborted) return;
        setError(err.message);
        toast.error(err.message);
      } finally {
        if (!controller.signal.aborted) {
          setLoadedRetry(retryCount);
        }
      }
    };

    loadFeatured();
    return () => controller.abort();
  }, [retryCount]);

  const handleQuickStatus = useCallback(
    async (movieId, status) => {
      if (!isAuthenticated) {
        toast.info("Inicia sesión para guardar películas en tu biblioteca");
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
    <main className="home-page">
      <section className="hero">
        <div className="container">
          <div className="hero-content">
            <span className="hero-badge">Tu diario cinéfilo</span>
            <h1 className="hero-title">
              Organiza lo que ves, <span>descubre nuevas películas</span> y puntúalas.
            </h1>
            <p className="hero-subtitle">
              Gestiona tu lista de pendientes, escribe reseñas y visualiza estadísticas
              reales de tus géneros y valoraciones en un solo lugar.
            </p>
            <div className="hero-cta">
              <Link to="/explore" className="btn btn-primary">
                Explorar catálogo
              </Link>
              {isAuthenticated ? (
                <Link to="/watchlist" className="btn btn-secondary">
                  Ir a Mi Biblioteca
                </Link>
              ) : (
                <Link to="/register" className="btn btn-secondary">
                  Crear cuenta
                </Link>
              )}
            </div>
          </div>
        </div>
      </section>

      <section className="container" aria-labelledby="featured-title">
        <div className="section-header">
          <h2 id="featured-title" className="section-title">
            Mejor valoradas
          </h2>
          <Link to="/explore" className="btn btn-secondary">
            Ver todas →
          </Link>
        </div>

        {loading ? (
          <div className="loader-wrapper" role="status" aria-live="polite">
            Cargando películas destacadas...
          </div>
        ) : error ? (
          <div className="empty-state" role="alert">
            <p>{error}</p>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setRetryCount((prev) => prev + 1)}
            >
              Reintentar
            </button>
          </div>
        ) : featured.length === 0 ? (
          <div className="empty-state">
            <p>Todavía no hay películas disponibles en el catálogo.</p>
          </div>
        ) : (
          <div className="movies-grid">
            {featured.map((movie) => (
              <MovieCard
                key={movie._id}
                movie={movie}
                userEntry={movieMap[movie._id]}
                onQuickStatus={handleQuickStatus}
              />
            ))}
          </div>
        )}
      </section>
    </main>
  );
};
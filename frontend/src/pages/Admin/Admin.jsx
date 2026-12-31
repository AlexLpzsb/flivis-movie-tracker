import { memo, useEffect, useState, useMemo, useCallback, useRef } from "react";
import { toast } from "sonner";
import { movieService } from "../../services/movieService";
import { MovieForm } from "../../components/movies/MovieForm/MovieForm";
import "./Admin.css";

const FALLBACK_POSTER = "/flivis_logo.png";

const PosterThumb = ({ src }) => {
  const [failedSrc, setFailedSrc] = useState(null);
  const hasError = !src || failedSrc === src;

  return (
    <img
      src={hasError ? FALLBACK_POSTER : src}
      alt=""
      className={
        hasError ? "admin-thumb admin-thumb-fallback" : "admin-thumb"
      }
      loading="lazy"
      decoding="async"
      onError={() => {
        if (!hasError) setFailedSrc(src);
      }}
    />
  );
};

const AdminRow = memo(function AdminRow({
  movie,
  isDeleting,
  actionsDisabled,
  onEdit,
  onDelete,
}) {
  const hasRatings = movie.ratingsCount > 0;

  return (
    <li className="admin-grid-row">
      <div className="admin-grid-thumb">
        <PosterThumb src={movie.poster} />
      </div>

      <strong className="admin-grid-title">{movie.title}</strong>

      <span className="admin-grid-director">{movie.director}</span>

      <span className="admin-grid-year" data-label="Año:">
        {movie.releaseYear}
      </span>

      <span
        className={
          hasRatings ? "admin-grid-rating" : "admin-grid-rating empty"
        }
        data-label="Nota:"
      >
        {hasRatings ? `★ ${Number(movie.averageRating || 0).toFixed(1)}` : "—"}
      </span>

      <div className="admin-row-actions">
        <button
          type="button"
          className="btn btn-secondary"
          aria-label={`Editar ${movie.title}`}
          disabled={actionsDisabled}
          onClick={() => onEdit(movie)}
        >
          Editar
        </button>
        <button
          type="button"
          className="btn btn-danger"
          aria-label={`Eliminar ${movie.title}`}
          disabled={actionsDisabled}
          onClick={() => onDelete(movie)}
        >
          {isDeleting ? "Eliminando..." : "Eliminar"}
        </button>
      </div>
    </li>
  );
});

export const Admin = () => {
  const [movies, setMovies] = useState([]);
  const [retryCount, setRetryCount] = useState(0);
  const [loadedRetry, setLoadedRetry] = useState(-1);
  const [loadError, setLoadError] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [editingMovie, setEditingMovie] = useState(null);
  const [formResetKey, setFormResetKey] = useState(0);
  const [filterText, setFilterText] = useState("");
  const formSectionRef = useRef(null);
  const isDeletingRef = useRef(false);

  const loading = loadedRetry !== retryCount;

  useEffect(() => {
    const controller = new AbortController();

    const loadMovies = async () => {
      try {
        const data = await movieService.getAll(
          {},
          { signal: controller.signal }
        );
        if (controller.signal.aborted) return;
        setMovies(data.movies || []);
        setLoadError(null);
      } catch (error) {
        if (error.name === "AbortError" || controller.signal.aborted) return;
        setLoadError(error.message);
        toast.error(error.message);
      } finally {
        if (!controller.signal.aborted) {
          setLoadedRetry(retryCount);
        }
      }
    };

    loadMovies();
    return () => controller.abort();
  }, [retryCount]);

  const filteredMovies = useMemo(() => {
    const q = filterText.trim().toLowerCase();
    if (!q) return movies;
    return movies.filter(
      (m) =>
        (m.title || "").toLowerCase().includes(q) ||
        (m.director || "").toLowerCase().includes(q)
    );
  }, [movies, filterText]);

  const handleSaveMovie = async (formData) => {
    setSubmitting(true);
    try {
      if (editingMovie) {
        const data = await movieService.update(editingMovie._id, formData);
        if (data.movie) {
          setMovies((prev) =>
            prev.map((m) => (m._id === editingMovie._id ? data.movie : m))
          );
        }
        toast.success("Película actualizada");
        setEditingMovie(null);
      } else {
        const data = await movieService.create(formData);
        if (data.movie) {
          setMovies((prev) => [data.movie, ...prev]);
        }
        setFormResetKey((prev) => prev + 1);
        toast.success("Película creada y póster subido a Cloudinary");
      }
    } catch (error) {
      toast.error(error.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleEditClick = useCallback((movie) => {
    setEditingMovie(movie);
    formSectionRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  }, []);

  const handleCancelEdit = useCallback(() => {
    setEditingMovie(null);
  }, []);

  const handleDeleteClick = useCallback(async (movie) => {
    if (isDeletingRef.current) return;

    const ok = window.confirm(`¿Eliminar "${movie.title}" del catálogo?`);
    if (!ok) return;

    isDeletingRef.current = true;
    setDeletingId(movie._id);
    try {
      await movieService.remove(movie._id);
      setMovies((prev) => prev.filter((m) => m._id !== movie._id));
      setEditingMovie((prev) => (prev?._id === movie._id ? null : prev));
      toast.info("Película eliminada");
    } catch (error) {
      toast.error(error.message);
    } finally {
      isDeletingRef.current = false;
      setDeletingId(null);
    }
  }, []);

  const actionsDisabled = submitting || Boolean(deletingId);
  const hasFilter = Boolean(filterText.trim());

  return (
    <main className="container admin-page">
      <div className="admin-header">
        <h1>Panel de Administración</h1>
        <p>Añade, edita o elimina películas del catálogo global de Flivis.</p>
      </div>

      <div ref={formSectionRef} className="admin-form-wrap">
        <MovieForm
          key={editingMovie?._id || `new-${formResetKey}`}
          initialMovie={editingMovie}
          onSubmitForm={handleSaveMovie}
          onCancel={editingMovie ? handleCancelEdit : null}
          submitting={submitting}
        />
      </div>

      <section
        className="admin-list-section"
        aria-labelledby="admin-catalog-title"
      >
        <div className="admin-list-header">
          <h2 id="admin-catalog-title">
            Catálogo actual ({filteredMovies.length})
          </h2>
          <input
            type="search"
            placeholder="Filtrar listado..."
            aria-label="Filtrar películas por título o director"
            className="form-control admin-filter-input"
            value={filterText}
            onChange={(e) => setFilterText(e.target.value)}
          />
        </div>

        {loading ? (
          <div className="loader-wrapper" role="status" aria-live="polite">
            Cargando catálogo...
          </div>
        ) : loadError ? (
          <div className="empty-state" role="alert">
            <p>{loadError}</p>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setRetryCount((prev) => prev + 1)}
            >
              Reintentar
            </button>
          </div>
        ) : filteredMovies.length === 0 ? (
          <div className="empty-state">
            <p>
              {hasFilter
                ? "No hay películas que coincidan con el filtro."
                : "Todavía no hay películas en el catálogo."}
            </p>
            {hasFilter && (
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setFilterText("")}
              >
                Limpiar filtro
              </button>
            )}
          </div>
        ) : (
          <div className="admin-grid-list">
            <div className="admin-grid-head" aria-hidden="true">
              <span>Póster</span>
              <span>Título</span>
              <span>Director</span>
              <span>Año</span>
              <span>Nota</span>
              <span>Acciones</span>
            </div>

            <ul className="admin-grid-body">
              {filteredMovies.map((movie) => (
                <AdminRow
                  key={movie._id}
                  movie={movie}
                  isDeleting={deletingId === movie._id}
                  actionsDisabled={actionsDisabled}
                  onEdit={handleEditClick}
                  onDelete={handleDeleteClick}
                />
              ))}
            </ul>
          </div>
        )}
      </section>
    </main>
  );
};
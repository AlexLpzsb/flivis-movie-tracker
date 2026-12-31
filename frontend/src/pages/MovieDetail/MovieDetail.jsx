import { memo, useEffect, useState, useCallback } from "react";
import { useParams, Link, useLocation } from "react-router-dom";
import { toast } from "sonner";
import { movieService } from "../../services/movieService";
import { userMovieService } from "../../services/userMovieService";
import { useAuth } from "../../hooks/useAuth";
import { StarRating } from "../../components/common/StarRating/StarRating";
import "./MovieDetail.css";

const FALLBACK_IMAGE = "/flivis_logo.png";

const ReviewAvatar = ({ src, alt }) => {
  const [failedSrc, setFailedSrc] = useState(null);
  const hasError = !src || failedSrc === src;

  return (
    <img
      src={hasError ? FALLBACK_IMAGE : src}
      alt={alt ? "" : "Avatar de usuario"}
      className={
        hasError ? "review-avatar review-avatar-fallback" : "review-avatar"
      }
      loading="lazy"
      onError={() => {
        if (!hasError) setFailedSrc(src);
      }}
    />
  );
};

const ReviewCard = memo(function ReviewCard({ review }) {
  return (
    <article className="review-card">
      <div className="review-header">
        <div className="review-author">
          <ReviewAvatar src={review.user?.avatar} alt={review.user?.username} />
          <span>{review.user?.username || "Usuario"}</span>
        </div>
        {review.rating != null && <StarRating value={review.rating} readonly />}
      </div>
      {review.review && <p>{review.review}</p>}
    </article>
  );
});

export const MovieDetail = () => {
  const { id } = useParams();
  const location = useLocation();
  const { isAuthenticated } = useAuth();

  const [movie, setMovie] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [retryCount, setRetryCount] = useState(0);
  const loadKey = `${id}:${retryCount}`;
  const [loadedKey, setLoadedKey] = useState(null);
  const [loadError, setLoadError] = useState(null);
  const [userEntry, setUserEntry] = useState(null);
  const [rating, setRating] = useState(0);
  const [reviewText, setReviewText] = useState("");
  const [saving, setSaving] = useState(false);
  const [failedPosterUrl, setFailedPosterUrl] = useState(null);

  const isLoading = loadedKey !== loadKey;

  const safeRefreshMovie = useCallback(async () => {
    try {
      const data = await movieService.getById(id);
      setMovie(data.movie || null);
      setReviews(data.reviews || []);
    } catch (error) {
      console.error(
        "Error al actualizar los datos de la película:",
        error.message
      );
    }
  }, [id]);

  useEffect(() => {
    const controller = new AbortController();

    const loadInitial = async () => {
      try {
        const data = await movieService.getById(id, {
          signal: controller.signal,
        });
        if (controller.signal.aborted) return;

        setMovie(data.movie || null);
        setReviews(data.reviews || []);
        setLoadError(null);

        if (!data.movie) {
          setUserEntry(null);
          setRating(0);
          setReviewText("");
          setLoadedKey(loadKey);
          return;
        }
      } catch (error) {
        if (error.name === "AbortError" || controller.signal.aborted) return;
        setMovie(null);
        setReviews([]);
        setUserEntry(null);
        setRating(0);
        setReviewText("");
        if (error.status !== 404) {
          setLoadError(error.message);
          toast.error(error.message);
        } else {
          setLoadError(null);
        }
        setLoadedKey(loadKey);
        return;
      }

      if (!isAuthenticated) {
        if (!controller.signal.aborted) {
          setUserEntry(null);
          setRating(0);
          setReviewText("");
          setLoadedKey(loadKey);
        }
        return;
      }

      try {
        const myData = await userMovieService.getMyMovies(undefined, {
          signal: controller.signal,
        });
        if (controller.signal.aborted) return;

        const found = (myData.items || []).find(
          (item) => (item.movie?._id || item.movie) === id
        );
        setUserEntry(found || null);
        setRating(found?.rating || 0);
        setReviewText(found?.review || "");
      } catch (error) {
        if (error.name === "AbortError" || controller.signal.aborted) return;
        setUserEntry(null);
        setRating(0);
        setReviewText("");
        toast.error(error.message);
      } finally {
        if (!controller.signal.aborted) {
          setLoadedKey(loadKey);
        }
      }
    };

    loadInitial();
    return () => controller.abort();
  }, [id, isAuthenticated, loadKey]);

  const handleStatusChange = async (newStatus) => {
    if (userEntry?.status === newStatus) return;

    setSaving(true);
    try {
      const hadRating = userEntry?.rating != null;
      const data = await userMovieService.upsert(id, { status: newStatus });
      const savedItem = data.item || null;

      setUserEntry(savedItem);
      if (newStatus === "watchlist") {
        setRating(0);
      }

      toast.success(
        newStatus === "watched"
          ? "Marcada como vista"
          : "Guardada en pendientes"
      );

      if (newStatus === "watchlist" && hadRating) {
        await safeRefreshMovie();
      }
    } catch (error) {
      toast.error(error.message);
    } finally {
      setSaving(false);
    }
  };

  const handleToggleFavorite = async () => {
    setSaving(true);
    try {
      const nextFav = !userEntry?.isFavorite;
      const data = await userMovieService.upsert(id, {
        status: userEntry?.status || "watched",
        isFavorite: nextFav,
      });
      setUserEntry(data.item || null);
      toast.success(nextFav ? "Añadida a favoritas" : "Quitada de favoritas");
    } catch (error) {
      toast.error(error.message);
    } finally {
      setSaving(false);
    }
  };

  const handleSaveReview = async (e) => {
    e.preventDefault();
    const trimmedReview = reviewText.trim();

    if (!rating && !trimmedReview) {
      toast.warning("Selecciona una puntuación o escribe un comentario");
      return;
    }

    setSaving(true);
    try {
      const data = await userMovieService.upsert(id, {
        status: "watched",
        rating: rating || null,
        review: trimmedReview,
      });
      const savedItem = data.item || null;

      setUserEntry(savedItem);
      setRating(savedItem?.rating || 0);
      setReviewText(savedItem?.review || "");

      toast.success("Valoración guardada correctamente");
      await safeRefreshMovie();
    } catch (error) {
      toast.error(error.message);
    } finally {
      setSaving(false);
    }
  };

  const handleRemoveFromLibrary = async () => {
    setSaving(true);
    try {
      await userMovieService.remove(id);
      setUserEntry(null);
      setRating(0);
      setReviewText("");
      toast.info("Eliminada de tu biblioteca");
      await safeRefreshMovie();
    } catch (error) {
      toast.error(error.message);
    } finally {
      setSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="loader-wrapper" role="status" aria-live="polite">
        Cargando ficha de película...
      </div>
    );
  }

  if (loadError) {
    return (
      <main className="container detail-page">
        <div className="empty-state" role="alert">
          <p>{loadError}</p>
          <div className="tracker-buttons">
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => setRetryCount((prev) => prev + 1)}
            >
              Reintentar
            </button>
            <Link to="/explore" className="btn btn-secondary">
              Volver al catálogo
            </Link>
          </div>
        </div>
      </main>
    );
  }

  if (!movie) {
    return (
      <main className="container detail-page">
        <div className="empty-state">
          <p>Película no encontrada.</p>
          <Link to="/explore" className="btn btn-secondary">
            Explorar catálogo
          </Link>
        </div>
      </main>
    );
  }

  const hasPosterError = !movie.poster || failedPosterUrl === movie.poster;

  return (
    <main className="container detail-page">
      <section className="detail-hero">
        <img
          src={hasPosterError ? FALLBACK_IMAGE : movie.poster}
          alt={`Póster de ${movie.title}`}
          className={
            hasPosterError
              ? "detail-poster detail-poster-fallback"
              : "detail-poster"
          }
          decoding="async"
          onError={() => {
            if (!hasPosterError) setFailedPosterUrl(movie.poster);
          }}
        />

        <div className="detail-info">
          <h1 className="detail-title">
            {movie.title} ({movie.releaseYear})
          </h1>
          <p className="detail-meta">
            Dirigida por <strong>{movie.director}</strong> · {movie.duration} min
          </p>

          <div className="detail-genres">
            {movie.genres?.map((g) => (
              <span key={g} className="genre-pill">
                {g}
              </span>
            ))}
          </div>

          <div className="detail-rating-box">
            {Number(movie.tmdbRating) > 0 && (
              <span className="detail-tmdb-badge">
                TMDB: {Number(movie.tmdbRating).toFixed(1)} / 10
              </span>
            )}
            <span className="detail-score">
              ★{" "}
              {movie.ratingsCount > 0
                ? `${Number(movie.averageRating || 0).toFixed(1)} / 5`
                : "Sin votos aún"}
            </span>
            <span className="detail-meta">
              ({movie.ratingsCount}{" "}
              {movie.ratingsCount === 1 ? "valoración" : "valoraciones"} en Flivis)
            </span>
          </div>

          <p className="detail-synopsis">{movie.synopsis}</p>
        </div>
      </section>

      {isAuthenticated ? (
        <section className="tracker-panel" aria-labelledby="tracker-title">
          <h2 id="tracker-title">Tu seguimiento</h2>

          <div className="tracker-buttons">
            <button
              type="button"
              disabled={saving}
              aria-pressed={userEntry?.status === "watchlist"}
              className={`btn ${
                userEntry?.status === "watchlist"
                  ? "btn-primary"
                  : "btn-secondary"
              }`}
              onClick={() => handleStatusChange("watchlist")}
            >
              {userEntry?.status === "watchlist" ? "✓ Pendiente" : "+ Pendiente"}
            </button>
            <button
              type="button"
              disabled={saving}
              aria-pressed={userEntry?.status === "watched"}
              className={`btn ${
                userEntry?.status === "watched"
                  ? "btn-primary"
                  : "btn-secondary"
              }`}
              onClick={() => handleStatusChange("watched")}
            >
              ✓ Vista
            </button>
            <button
              type="button"
              disabled={saving}
              aria-pressed={Boolean(userEntry?.isFavorite)}
              className={`btn ${
                userEntry?.isFavorite ? "btn-primary" : "btn-secondary"
              }`}
              onClick={handleToggleFavorite}
            >
              {userEntry?.isFavorite ? "♥ Favorita" : "♡ Favorita"}
            </button>
            {userEntry && (
              <button
                type="button"
                disabled={saving}
                className="btn btn-danger"
                onClick={handleRemoveFromLibrary}
              >
                Quitar de mi lista
              </button>
            )}
          </div>

          <form onSubmit={handleSaveReview} className="form-group">
            <label htmlFor="review-textarea">Tu puntuación y reseña</label>
            <StarRating
              value={rating}
              onChange={setRating}
              readonly={saving}
            />
            <textarea
              id="review-textarea"
              rows="3"
              className="form-control"
              placeholder="Escribe tu opinión sobre la película..."
              value={reviewText}
              onChange={(e) => setReviewText(e.target.value)}
            />
            <div>
              <button type="submit" disabled={saving} className="btn btn-primary">
                {saving ? "Guardando..." : "Guardar valoración"}
              </button>
            </div>
          </form>
        </section>
      ) : (
        <section className="tracker-panel">
          <p>
            <Link
              to="/login"
              state={{ from: location }}
              className="detail-login-link"
            >
              Inicia sesión
            </Link>{" "}
            para añadir esta película a tu lista, puntuarla o dejar una reseña.
          </p>
        </section>
      )}

      <section className="reviews-section" aria-labelledby="reviews-title">
        <h2 id="reviews-title">Reseñas de la comunidad ({reviews.length})</h2>
        {reviews.length === 0 ? (
          <p className="detail-meta">
            Todavía no hay reseñas para esta película. ¡Sé el primero en opinar!
          </p>
        ) : (
          reviews.map((rev) => <ReviewCard key={rev._id} review={rev} />)
        )}
      </section>
    </main>
  );
};
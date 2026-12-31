import { memo, useState } from "react";
import { Link } from "react-router-dom";
import "./MovieCard.css";

const FALLBACK_POSTER = "/flivis_logo.png";

export const MovieCard = memo(function MovieCard({
  movie,
  userEntry,
  onQuickStatus,
}) {
  const [failedPosterUrl, setFailedPosterUrl] = useState(null);

  if (!movie) return null;

  const status = userEntry?.status;
  const hasPosterError = !movie.poster || failedPosterUrl === movie.poster;

  return (
    <article className="movie-card">
      <Link to={`/movies/${movie._id}`} className="movie-card-poster-wrap">
        <img
          src={hasPosterError ? FALLBACK_POSTER : movie.poster}
          alt={`Póster de ${movie.title}`}
          className={
            hasPosterError
              ? "movie-card-poster movie-card-poster-fallback"
              : "movie-card-poster"
          }
          loading="lazy"
          decoding="async"
          onError={() => {
            if (!hasPosterError) setFailedPosterUrl(movie.poster);
          }}
        />

        <div className="movie-card-badges-right">
          {Number(movie.tmdbRating) > 0 && (
            <span className="movie-card-rating tmdb" title="Puntuación en TMDB">
              TMDB {Number(movie.tmdbRating).toFixed(1)}
            </span>
          )}
          {movie.ratingsCount > 0 && (
            <span className="movie-card-rating" title="Nota media en Flivis">
              ★ {Number(movie.averageRating || 0).toFixed(1)}
            </span>
          )}
        </div>

        {status && (
          <span className={`movie-card-status-badge ${status}`}>
            {status === "watched" ? "Vista" : "Pendiente"}
          </span>
        )}
      </Link>

      <div className="movie-card-body">
        <Link to={`/movies/${movie._id}`} className="movie-card-title">
          {movie.title}
        </Link>
        <p className="movie-card-meta">
          {movie.releaseYear} · {movie.director} · {movie.duration} min
        </p>
        <div className="movie-card-genres">
          {movie.genres?.slice(0, 3).map((genre) => (
            <span key={genre} className="genre-pill">
              {genre}
            </span>
          ))}
        </div>
      </div>

      {onQuickStatus && (
        <div className="movie-card-actions">
          <button
            type="button"
            className={`btn ${
              status === "watchlist" ? "btn-primary" : "btn-secondary"
            }`}
            aria-pressed={status === "watchlist"}
            onClick={() => onQuickStatus(movie._id, "watchlist")}
          >
            {status === "watchlist" ? "✓ Pendiente" : "+ Pendiente"}
          </button>
          <button
            type="button"
            className={`btn ${
              status === "watched" ? "btn-primary" : "btn-secondary"
            }`}
            aria-pressed={status === "watched"}
            onClick={() => onQuickStatus(movie._id, "watched")}
          >
            ✓ Vista
          </button>
        </div>
      )}
    </article>
  );
});
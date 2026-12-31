import { useState, useMemo, useCallback } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { useUserMovies } from "../../hooks/useUserMovies";
import { MovieCard } from "../../components/movies/MovieCard/MovieCard";
import "./Watchlist.css";

const TABS = [
  { key: "all", label: "Todas" },
  { key: "watchlist", label: "Pendientes" },
  { key: "watched", label: "Vistas" },
  { key: "favorites", label: "Favoritas" },
];

const EMPTY_MESSAGES = {
  all: "Todavía no has añadido películas a tu biblioteca.",
  watchlist: "No tienes películas pendientes por ver.",
  watched: "Aún no has marcado ninguna película como vista.",
  favorites: "Todavía no has marcado ninguna película como favorita.",
};

export const Watchlist = () => {
  const { items, movieMap, loading, error, upsertEntry, refetch } =
    useUserMovies();
  const [activeTab, setActiveTab] = useState("all");

  const validItems = useMemo(
    () =>
      items.filter(
        (entry) =>
          entry?.movie && typeof entry.movie === "object" && entry.movie._id
      ),
    [items]
  );

  const counts = useMemo(
    () =>
      validItems.reduce(
        (acc, entry) => {
          acc.all += 1;
          if (entry.status === "watchlist") acc.watchlist += 1;
          if (entry.status === "watched") acc.watched += 1;
          if (entry.isFavorite) acc.favorites += 1;
          return acc;
        },
        { all: 0, watchlist: 0, watched: 0, favorites: 0 }
      ),
    [validItems]
  );

  const filteredItems = useMemo(() => {
    if (activeTab === "watchlist") {
      return validItems.filter((e) => e.status === "watchlist");
    }
    if (activeTab === "watched") {
      return validItems.filter((e) => e.status === "watched");
    }
    if (activeTab === "favorites") {
      return validItems.filter((e) => e.isFavorite);
    }
    return validItems;
  }, [validItems, activeTab]);

  const handleQuickStatus = useCallback(
    async (movieId, status) => {
      if (movieMap[movieId]?.status === status) return;

      try {
        await upsertEntry(movieId, { status });
        toast.success(
          status === "watched" ? "Movida a vistas" : "Movida a pendientes"
        );
      } catch (err) {
        toast.error(err.message);
      }
    },
    [movieMap, upsertEntry]
  );

  return (
    <main className="container watchlist-page">
      <div className="watchlist-header">
        <h1>Mi Biblioteca</h1>
        <p>Gestiona tus películas pendientes, vistas y favoritas en un vistazo.</p>
      </div>

      <div
        className="watchlist-tabs"
        role="tablist"
        aria-label="Filtrar biblioteca"
      >
        {TABS.map((tab) => (
          <button
            key={tab.key}
            id={`tab-${tab.key}`}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.key}
            aria-controls="watchlist-panel"
            className={`tab-btn ${activeTab === tab.key ? "active" : ""}`}
            onClick={() => setActiveTab(tab.key)}
          >
            {tab.label} ({counts[tab.key]})
          </button>
        ))}
      </div>

      <div
        id="watchlist-panel"
        role="tabpanel"
        aria-labelledby={`tab-${activeTab}`}
      >
        {loading ? (
          <div className="loader-wrapper" role="status" aria-live="polite">
            Cargando tu biblioteca...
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
        ) : filteredItems.length === 0 ? (
          <div className="empty-state">
            <p>{EMPTY_MESSAGES[activeTab]}</p>
            <Link to="/explore" className="btn btn-primary">
              Explorar catálogo
            </Link>
          </div>
        ) : (
          <div className="movies-grid">
            {filteredItems.map((entry) => (
              <MovieCard
                key={entry._id}
                movie={entry.movie}
                userEntry={entry}
                onQuickStatus={handleQuickStatus}
              />
            ))}
          </div>
        )}
      </div>
    </main>
  );
};
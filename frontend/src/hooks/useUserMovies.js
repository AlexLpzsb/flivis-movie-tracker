import { useState, useEffect, useCallback, useMemo } from "react";
import { userMovieService } from "../services/userMovieService";
import { useAuth } from "./useAuth";

export const useUserMovies = () => {
  const { isAuthenticated, user } = useAuth();
  const userId = user?._id || null;

  const [reloadCount, setReloadCount] = useState(0);
  const requestKey =
    isAuthenticated && userId ? `${userId}:${reloadCount}` : null;

  const [state, setState] = useState({
    ownerId: null,
    items: [],
    loadedKey: null,
    error: null,
  });

  useEffect(() => {
    if (!requestKey || !userId) return;

    const controller = new AbortController();

    const loadUserMovies = async () => {
      try {
        const data = await userMovieService.getMyMovies(undefined, {
          signal: controller.signal,
        });
        if (controller.signal.aborted) return;

        setState({
          ownerId: userId,
          items: data.items || [],
          loadedKey: requestKey,
          error: null,
        });
      } catch (err) {
        if (err.name === "AbortError" || controller.signal.aborted) return;

        setState((prev) => ({
          ownerId: prev.ownerId === userId ? prev.ownerId : userId,
          items: prev.ownerId === userId ? prev.items : [],
          loadedKey: requestKey,
          error: err.message,
        }));
      }
    };

    loadUserMovies();
    return () => controller.abort();
  }, [requestKey, userId]);

  const loading = Boolean(requestKey) && state.loadedKey !== requestKey;
  const error = state.loadedKey === requestKey ? state.error : null;

  const items = useMemo(
    () => (isAuthenticated && state.ownerId === userId ? state.items : []),
    [isAuthenticated, state, userId]
  );

  const movieMap = useMemo(() => {
    const map = {};
    items.forEach((entry) => {
      const id = entry.movie?._id || entry.movie;
      if (id) map[id] = entry;
    });
    return map;
  }, [items]);

  const upsertEntry = useCallback(
    async (movieId, payload) => {
      const data = await userMovieService.upsert(movieId, payload);
      setState((prev) => {
        const baseItems = prev.ownerId === userId ? prev.items : [];
        const exists = baseItems.some(
          (i) => (i.movie?._id || i.movie) === movieId
        );
        const nextItems = exists
          ? baseItems.map((i) =>
              (i.movie?._id || i.movie) === movieId ? data.item : i
            )
          : [data.item, ...baseItems];
        return { ...prev, ownerId: userId, items: nextItems };
      });
      return data.item;
    },
    [userId]
  );

  const removeEntry = useCallback(
    async (movieId) => {
      await userMovieService.remove(movieId);
      setState((prev) => ({
        ...prev,
        ownerId: userId,
        items:
          prev.ownerId === userId
            ? prev.items.filter((i) => (i.movie?._id || i.movie) !== movieId)
            : [],
      }));
    },
    [userId]
  );

  const refetch = useCallback(() => {
    setReloadCount((prev) => prev + 1);
  }, []);

  return {
    items,
    movieMap,
    loading,
    error,
    upsertEntry,
    removeEntry,
    refetch,
  };
};
import { useReducer, useEffect, useCallback } from "react";
import { movieService } from "../services/movieService";

const initialState = {
  movies: [],
  availableGenres: [],
  loading: true,
  error: null,
  filters: {
    search: "",
    genre: "all",
    sort: "recent",
  },
};

const moviesReducer = (state, action) => {
  switch (action.type) {
    case "FETCH_START":
      return { ...state, loading: true, error: null };
    case "FETCH_SUCCESS": {
      let nextGenres = state.availableGenres;
      if (action.updateGenres || state.availableGenres.length === 0) {
        const set = new Set();
        action.payload.forEach((m) => m.genres?.forEach((g) => set.add(g)));
        nextGenres = Array.from(set).sort((a, b) => a.localeCompare(b, "es"));
      }
      return {
        ...state,
        loading: false,
        movies: action.payload,
        availableGenres: nextGenres,
      };
    }
    case "FETCH_ERROR":
      return { ...state, loading: false, error: action.payload };
    case "SET_FILTER":
      return {
        ...state,
        filters: { ...state.filters, [action.field]: action.value },
      };
    case "RESET_FILTERS":
      return { ...state, filters: initialState.filters };
    default:
      return state;
  }
};

export const useMovies = () => {
  const [state, dispatch] = useReducer(moviesReducer, initialState);

  const fetchMovies = useCallback(
    async (signal) => {
      const activeSignal = signal instanceof AbortSignal ? signal : undefined;
      dispatch({ type: "FETCH_START" });
      try {
        const data = await movieService.getAll(
          state.filters,
          activeSignal ? { signal: activeSignal } : {}
        );
        if (activeSignal?.aborted) return;

        const isUnfiltered =
          !state.filters.search.trim() && state.filters.genre === "all";

        dispatch({
          type: "FETCH_SUCCESS",
          payload: data.movies || [],
          updateGenres: isUnfiltered,
        });
      } catch (err) {
        if (err.name === "AbortError" || activeSignal?.aborted) return;
        dispatch({ type: "FETCH_ERROR", payload: err.message });
      }
    },
    [state.filters]
  );

  useEffect(() => {
    const controller = new AbortController();
    const delay = state.filters.search.trim() ? 250 : 0;

    const timer = setTimeout(() => {
      fetchMovies(controller.signal);
    }, delay);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [fetchMovies, state.filters.search]);

  const setFilter = useCallback((field, value) => {
    dispatch({ type: "SET_FILTER", field, value });
  }, []);

  const resetFilters = useCallback(() => {
    dispatch({ type: "RESET_FILTERS" });
  }, []);

  return {
    movies: state.movies,
    loading: state.loading,
    error: state.error,
    filters: state.filters,
    availableGenres: state.availableGenres,
    setFilter,
    resetFilters,
    refetch: fetchMovies,
  };
};
const mongoose = require("mongoose");
const UserMovie = require("../models/userMovie");
const Movie = require("../models/movie");

const recalculateMovieRating = async (movieId) => {
  const stats = await UserMovie.aggregate([
    {
      $match: {
        movie: new mongoose.Types.ObjectId(String(movieId)),
        rating: { $ne: null },
      },
    },
    {
      $group: {
        _id: "$movie",
        avgRating: { $avg: "$rating" },
        count: { $sum: 1 },
      },
    },
  ]);

  if (stats.length > 0) {
    await Movie.findByIdAndUpdate(movieId, {
      averageRating: Number(stats[0].avgRating.toFixed(1)),
      ratingsCount: stats[0].count,
    });
  } else {
    await Movie.findByIdAndUpdate(movieId, {
      averageRating: 0,
      ratingsCount: 0,
    });
  }
};

const getMyMovies = async (req, res, next) => {
  try {
    const { status } = req.query;
    const filter = { user: req.user._id };

    if (typeof status === "string" && ["watchlist", "watched"].includes(status)) {
      filter.status = status;
    }

    const items = await UserMovie.find(filter)
      .populate("movie")
      .sort({ updatedAt: -1 });

    return res.status(200).json({ count: items.length, items });
  } catch (error) {
    return next(error);
  }
};

const upsertUserMovie = async (req, res, next) => {
  try {
    const { movieId } = req.params;
    const { status, rating, review, watchedDate, isFavorite } = req.body || {};

    if (status !== undefined && !["watchlist", "watched"].includes(status)) {
      return res.status(400).json({
        message: "Estado no válido. Debe ser 'watchlist' o 'watched'",
      });
    }

    let parsedRating;
    if (rating !== undefined) {
      if (
        rating === null ||
        (typeof rating === "string" && rating.trim() === "")
      ) {
        parsedRating = null;
      } else if (typeof rating === "boolean" || Array.isArray(rating)) {
        return res
          .status(400)
          .json({ message: "La puntuación debe estar entre 1 y 5" });
      } else {
        const numericRating = Number(rating);
        if (
          !Number.isFinite(numericRating) ||
          numericRating < 1 ||
          numericRating > 5
        ) {
          return res
            .status(400)
            .json({ message: "La puntuación debe estar entre 1 y 5" });
        }
        parsedRating = numericRating;
      }
    }

    if (review !== undefined && typeof review !== "string") {
      return res
        .status(400)
        .json({ message: "La reseña debe ser un texto válido" });
    }

    let parsedWatchedDate;
    if (watchedDate !== undefined) {
      if (
        watchedDate === null ||
        (typeof watchedDate === "string" && watchedDate.trim() === "")
      ) {
        parsedWatchedDate = null;
      } else if (
        typeof watchedDate !== "string" &&
        !(watchedDate instanceof Date)
      ) {
        return res
          .status(400)
          .json({ message: "La fecha de visionado no es válida" });
      } else {
        const dateObj = new Date(watchedDate);
        if (Number.isNaN(dateObj.getTime())) {
          return res
            .status(400)
            .json({ message: "La fecha de visionado no es válida" });
        }
        parsedWatchedDate = dateObj;
      }
    }

    let parsedFavorite;
    if (isFavorite !== undefined) {
      if (typeof isFavorite === "boolean") {
        parsedFavorite = isFavorite;
      } else if (isFavorite === "true" || isFavorite === "false") {
        parsedFavorite = isFavorite === "true";
      } else {
        return res
          .status(400)
          .json({ message: "El campo favorita debe ser booleano" });
      }
    }

    const movie = await Movie.findById(movieId);
    if (!movie) {
      return res.status(404).json({ message: "Película no encontrada" });
    }

    let entry = await UserMovie.findOne({ user: req.user._id, movie: movieId });
    if (!entry) {
      entry = new UserMovie({
        user: req.user._id,
        movie: movieId,
      });
    }

    const previousRating = entry.rating;

    if (status !== undefined) {
      entry.status = status;
    }

    if (rating !== undefined) {
      entry.rating = parsedRating;
      if (parsedRating !== null) {
        entry.status = "watched";
      }
    }

    if (entry.status === "watchlist") {
      entry.rating = null;
      entry.watchedDate = null;
    } else if (entry.status === "watched") {
      if (watchedDate !== undefined) {
        entry.watchedDate = parsedWatchedDate;
      } else if (!entry.watchedDate) {
        entry.watchedDate = new Date();
      }
    }

    if (review !== undefined) {
      entry.review = review.trim();
    }

    if (isFavorite !== undefined) {
      entry.isFavorite = parsedFavorite;
    }

    const savedEntry = await entry.save();

    if (previousRating !== savedEntry.rating) {
      await recalculateMovieRating(movieId);
    }

    const populatedEntry = await savedEntry.populate("movie");

    return res.status(200).json({
      message: "Seguimiento actualizado",
      item: populatedEntry,
    });
  } catch (error) {
    return next(error);
  }
};

const removeUserMovie = async (req, res, next) => {
  try {
    const { movieId } = req.params;
    const deleted = await UserMovie.findOneAndDelete({
      user: req.user._id,
      movie: movieId,
    });

    if (!deleted) {
      return res
        .status(404)
        .json({ message: "La película no estaba en tu lista" });
    }

    if (deleted.rating !== null) {
      await recalculateMovieRating(movieId);
    }

    return res
      .status(200)
      .json({ message: "Película eliminada de tu biblioteca" });
  } catch (error) {
    return next(error);
  }
};

const getUserStats = async (req, res, next) => {
  try {
    const entries = await UserMovie.find({ user: req.user._id }).populate(
      "movie",
      "duration genres"
    );

    const watched = entries.filter((e) => e.status === "watched");
    const watchlist = entries.filter((e) => e.status === "watchlist");
    const favorites = entries.filter((e) => e.isFavorite);

    const totalMinutes = watched.reduce(
      (acc, item) => acc + (item.movie?.duration || 0),
      0
    );

    const genreCounts = {};
    watched.forEach((item) => {
      (item.movie?.genres || []).forEach((g) => {
        genreCounts[g] = (genreCounts[g] || 0) + 1;
      });
    });
    const byGenre = Object.entries(genreCounts)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);

    const byRating = [1, 2, 3, 4, 5].map((star) => ({
      rating: `${star} ★`,
      count: watched.filter(
        (item) => item.rating !== null && Math.round(item.rating) === star
      ).length,
    }));

    return res.status(200).json({
      summary: {
        watchedCount: watched.length,
        watchlistCount: watchlist.length,
        favoritesCount: favorites.length,
        totalHours: Math.round(totalMinutes / 60),
      },
      byGenre,
      byRating,
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  recalculateMovieRating,
  getMyMovies,
  upsertUserMovie,
  removeUserMovie,
  getUserStats,
};
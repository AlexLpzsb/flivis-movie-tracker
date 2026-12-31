const Movie = require("../models/movie");
const UserMovie = require("../models/userMovie");
const { deleteFile } = require("../../utils/deleteFile");

const cleanupUploadedFile = async (file) => {
  if (file?.filename) {
    await deleteFile(file.filename);
  }
};

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const generateSlug = (title) =>
  String(title || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)+/g, "");

const parseGenres = (genresInput) => {
  const raw = Array.isArray(genresInput)
    ? genresInput
    : typeof genresInput === "string"
    ? genresInput.split(",")
    : [];

  return [
    ...new Set(
      raw
        .filter((g) => typeof g === "string")
        .map((g) => g.trim())
        .filter(Boolean)
    ),
  ];
};

const buildUniqueSlug = async (title, excludeId = null) => {
  const baseSlug = generateSlug(title) || `pelicula-${Date.now()}`;
  const query = excludeId
    ? { slug: baseSlug, _id: { $ne: excludeId } }
    : { slug: baseSlug };

  const existing = await Movie.findOne(query);
  return existing ? `${baseSlug}-${Date.now().toString().slice(-4)}` : baseSlug;
};

const getMovies = async (req, res, next) => {
  try {
    const { search, genre, sort } = req.query;
    const filter = {};

    if (typeof search === "string" && search.trim()) {
      const regex = new RegExp(escapeRegex(search.trim()), "i");
      filter.$or = [{ title: regex }, { director: regex }];
    }

    if (typeof genre === "string" && genre.trim() && genre !== "all") {
      filter.genres = genre.trim();
    }

    let sortOption = { createdAt: -1 };
    if (sort === "rating") {
      sortOption = { averageRating: -1, tmdbRating: -1, ratingsCount: -1 };
    }
    if (sort === "year") sortOption = { releaseYear: -1 };
    if (sort === "title") sortOption = { title: 1 };

    const movies = await Movie.find(filter).sort(sortOption);
    return res.status(200).json({ count: movies.length, movies });
  } catch (error) {
    return next(error);
  }
};

const getMovieById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const movie = await Movie.findById(id).populate("createdBy", "username avatar");

    if (!movie) {
      return res.status(404).json({ message: "Película no encontrada" });
    }

    const reviews = await UserMovie.find({
      movie: id,
      $or: [{ rating: { $ne: null } }, { review: { $ne: "" } }],
    })
      .populate("user", "username avatar")
      .sort({ updatedAt: -1 });

    return res.status(200).json({ movie, reviews });
  } catch (error) {
    return next(error);
  }
};

const createMovie = async (req, res, next) => {
  let movieSaved = false;

  try {
    const {
      title,
      director,
      releaseYear,
      duration,
      genres,
      synopsis,
      tmdbRating,
    } = req.body || {};

    if (!req.file) {
      return res
        .status(400)
        .json({ message: "El póster de la película es obligatorio" });
    }

    const normalizedTitle = typeof title === "string" ? title.trim() : "";
    if (!normalizedTitle) {
      await cleanupUploadedFile(req.file);
      return res.status(400).json({ message: "El título es obligatorio" });
    }

    const parsedGenres = parseGenres(genres);
    if (parsedGenres.length === 0) {
      await cleanupUploadedFile(req.file);
      return res
        .status(400)
        .json({ message: "Debes indicar al menos un género" });
    }

    const parsedReleaseYear =
      releaseYear === undefined || releaseYear === "" ? undefined : Number(releaseYear);
    const parsedDuration =
      duration === undefined || duration === "" ? undefined : Number(duration);
    const parsedTmdbRating =
      tmdbRating === undefined || tmdbRating === "" || tmdbRating === null
        ? 0
        : Number(tmdbRating);

    const slug = await buildUniqueSlug(normalizedTitle);

    const newMovie = await Movie.create({
      title: normalizedTitle,
      slug,
      director: typeof director === "string" ? director.trim() : "",
      releaseYear: parsedReleaseYear,
      duration: parsedDuration,
      genres: parsedGenres,
      synopsis: typeof synopsis === "string" ? synopsis.trim() : "",
      poster: req.file.path,
      posterPublicId: req.file.filename,
      tmdbRating: parsedTmdbRating,
      createdBy: req.user._id,
    });
    movieSaved = true;

    return res.status(201).json({
      message: "Película creada correctamente",
      movie: newMovie,
    });
  } catch (error) {
    if (!movieSaved) {
      await cleanupUploadedFile(req.file);
    }
    return next(error);
  }
};

const updateMovie = async (req, res, next) => {
  let movieSaved = false;

  try {
    const { id } = req.params;
    const movie = await Movie.findById(id);

    if (!movie) {
      await cleanupUploadedFile(req.file);
      return res.status(404).json({ message: "Película no encontrada" });
    }

    const {
      title,
      director,
      releaseYear,
      duration,
      genres,
      synopsis,
      tmdbRating,
    } = req.body || {};

    if (title !== undefined) {
      const normalizedTitle = typeof title === "string" ? title.trim() : "";
      if (!normalizedTitle) {
        await cleanupUploadedFile(req.file);
        return res
          .status(400)
          .json({ message: "El título no puede estar vacío" });
      }
      if (normalizedTitle !== movie.title) {
        movie.title = normalizedTitle;
        movie.slug = await buildUniqueSlug(normalizedTitle, movie._id);
      }
    }

    if (director !== undefined) {
      if (typeof director !== "string" || !director.trim()) {
        await cleanupUploadedFile(req.file);
        return res
          .status(400)
          .json({ message: "El director no puede estar vacío" });
      }
      movie.director = director.trim();
    }

    if (releaseYear !== undefined) {
      if (releaseYear === "") {
        await cleanupUploadedFile(req.file);
        return res
          .status(400)
          .json({ message: "El año de estreno es obligatorio" });
      }
      movie.releaseYear = Number(releaseYear);
    }

    if (duration !== undefined) {
      if (duration === "") {
        await cleanupUploadedFile(req.file);
        return res
          .status(400)
          .json({ message: "La duración en minutos es obligatoria" });
      }
      movie.duration = Number(duration);
    }

    if (genres !== undefined) {
      const parsedGenres = parseGenres(genres);
      if (parsedGenres.length === 0) {
        await cleanupUploadedFile(req.file);
        return res
          .status(400)
          .json({ message: "Debes indicar al menos un género" });
      }
      movie.genres = parsedGenres;
    }

    if (synopsis !== undefined) {
      if (typeof synopsis !== "string" || !synopsis.trim()) {
        await cleanupUploadedFile(req.file);
        return res
          .status(400)
          .json({ message: "La sinopsis no puede estar vacía" });
      }
      movie.synopsis = synopsis.trim();
    }

    if (tmdbRating !== undefined) {
      movie.tmdbRating =
        tmdbRating === "" || tmdbRating === null ? 0 : Number(tmdbRating);
    }

    const previousPosterPublicId = movie.posterPublicId;
    if (req.file) {
      movie.poster = req.file.path;
      movie.posterPublicId = req.file.filename;
    }

    await movie.save();
    movieSaved = true;

    if (req.file && previousPosterPublicId) {
      await deleteFile(previousPosterPublicId);
    }

    return res.status(200).json({
      message: "Película actualizada correctamente",
      movie,
    });
  } catch (error) {
    if (!movieSaved) {
      await cleanupUploadedFile(req.file);
    }
    return next(error);
  }
};

const deleteMovie = async (req, res, next) => {
  try {
    const { id } = req.params;
    const movie = await Movie.findById(id);

    if (!movie) {
      return res.status(404).json({ message: "Película no encontrada" });
    }

    await UserMovie.deleteMany({ movie: id });
    await Movie.findByIdAndDelete(id);

    if (movie.posterPublicId) {
      await deleteFile(movie.posterPublicId);
    }

    return res.status(200).json({ message: "Película eliminada del catálogo" });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  getMovies,
  getMovieById,
  createMovie,
  updateMovie,
  deleteMovie,
};
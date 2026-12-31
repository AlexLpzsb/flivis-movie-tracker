const fs = require("fs");
const path = require("path");
const mongoose = require("mongoose");
const bcrypt = require("bcrypt");

require("dotenv").config({ path: path.resolve(__dirname, "../../../.env") });

const User = require("../../api/models/user");
const Movie = require("../../api/models/movie");
const UserMovie = require("../../api/models/userMovie");

const SEEDS_DIR = __dirname;

const parseCSV = (filename) => {
  const filePath = path.join(SEEDS_DIR, filename);
  const rawContent = fs.readFileSync(filePath, "utf-8").replace(/^\uFEFF/, "");
  const lines = rawContent
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  if (lines.length === 0) return [];

  const headers = lines[0].split(";").map((h) => h.trim());

  return lines.slice(1).map((line) => {
    const values = line.split(";");
    const record = {};
    headers.forEach((header, index) => {
      record[header] = values[index] !== undefined ? values[index].trim() : "";
    });
    return record;
  });
};

const parseDate = (dateStr) => {
  if (!dateStr) return null;
  const clean = dateStr.trim();
  if (!clean) return null;

  if (clean.includes("/")) {
    const parts = clean.split("/");
    if (parts.length !== 3) return null;
    const [day, month, year] = parts;
    const parsed = new Date(
      `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}T00:00:00.000Z`
    );
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }

  const parsed = new Date(clean);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
};

const runSeed = async () => {
  try {
    if (!process.env.DB_URL) {
      throw new Error("Falta la variable de entorno DB_URL");
    }

    await mongoose.connect(process.env.DB_URL);
    console.log("Conectado a MongoDB Atlas");

    await UserMovie.deleteMany({});
    await Movie.deleteMany({});
    await User.deleteMany({});
    console.log("Colecciones previas limpiadas");

    const usersCSV = parseCSV("users.csv");
    const moviesCSV = parseCSV("movies.csv");
    const userMoviesCSV = parseCSV("userMovies.csv");

    if (usersCSV.length === 0) {
      throw new Error("users.csv no contiene registros");
    }

    const usersToInsert = await Promise.all(
      usersCSV.map(async (u) => ({
        username: u.username,
        email: (u.email || "").toLowerCase(),
        password: await bcrypt.hash(u.password, 10),
        avatar: u.avatar,
        role: u.role || "user",
        bio: u.bio || "",
      }))
    );

    const createdUsers = await User.insertMany(usersToInsert);
    const userMap = new Map(createdUsers.map((u) => [u.email, u._id]));
    console.log(`${createdUsers.length} usuarios insertados`);

    const defaultAdminId =
      createdUsers.find((u) => u.role === "admin")?._id || createdUsers[0]._id;

    const moviesToInsert = moviesCSV.map((m) => ({
      title: m.title,
      slug: (m.slug || "").toLowerCase(),
      director: m.director,
      releaseYear: Number(m.releaseYear),
      duration: Number(m.duration),
      genres: (m.genres || "")
        .split("|")
        .map((g) => g.trim())
        .filter(Boolean),
      synopsis: m.synopsis,
      poster: m.poster,
      tmdbRating: Number(m.tmdbRating) || 0,
      averageRating: 0,
      ratingsCount: 0,
      createdBy:
        userMap.get((m.createdByEmail || "").toLowerCase()) || defaultAdminId,
    }));

    const createdMovies = await Movie.insertMany(moviesToInsert);
    const movieMap = new Map(createdMovies.map((m) => [m.slug, m._id]));
    console.log(`${createdMovies.length} películas insertadas`);

    const userMoviesToInsert = [];

    for (const um of userMoviesCSV) {
      const userId = userMap.get((um.userEmail || "").toLowerCase());
      const movieId = movieMap.get((um.movieSlug || "").toLowerCase());

      if (!userId || !movieId) {
        console.warn(
          `Relación omitida (usuario o película no encontrada): ${um.userEmail} -> ${um.movieSlug}`
        );
        continue;
      }

      userMoviesToInsert.push({
        user: userId,
        movie: movieId,
        status: um.status || "watchlist",
        rating: null,
        review: "",
        watchedDate: parseDate(um.watchedDate),
        isFavorite: (um.isFavorite || "").toLowerCase() === "true",
      });
    }

    const createdUserMovies = await UserMovie.insertMany(userMoviesToInsert);
    console.log(`${createdUserMovies.length} registros de seguimiento insertados`);

    const totalRecords =
      createdUsers.length + createdMovies.length + createdUserMovies.length;
    console.log(
      `Semilla completada con éxito. Total de registros insertados: ${totalRecords}`
    );
  } catch (error) {
    console.error("Error ejecutando la semilla:", error);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
    console.log("Desconectado de MongoDB Atlas");
  }
};

runSeed();
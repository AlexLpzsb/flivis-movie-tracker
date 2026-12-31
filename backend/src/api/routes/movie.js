const express = require("express");
const {
  getMovies,
  getMovieById,
  createMovie,
  updateMovie,
  deleteMovie,
} = require("../controllers/movie");
const { isAuth, isAdmin } = require("../../middlewares/auth");
const { upload } = require("../../middlewares/file");

const movieRouter = express.Router();

movieRouter.get("/", getMovies);
movieRouter.get("/:id", getMovieById);
movieRouter.post("/", isAuth, isAdmin, upload.single("poster"), createMovie);
movieRouter.put("/:id", isAuth, isAdmin, upload.single("poster"), updateMovie);
movieRouter.delete("/:id", isAuth, isAdmin, deleteMovie);

module.exports = movieRouter;
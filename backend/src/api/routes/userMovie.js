const express = require("express");
const {
  getMyMovies,
  upsertUserMovie,
  removeUserMovie,
  getUserStats,
} = require("../controllers/userMovie");
const { isAuth } = require("../../middlewares/auth");

const userMovieRouter = express.Router();

userMovieRouter.use(isAuth);

userMovieRouter.get("/", getMyMovies);
userMovieRouter.get("/stats", getUserStats);
userMovieRouter.post("/:movieId", upsertUserMovie);
userMovieRouter.delete("/:movieId", removeUserMovie);

module.exports = userMovieRouter;
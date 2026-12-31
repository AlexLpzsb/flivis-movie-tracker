const mongoose = require("mongoose");

const userMovieSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    movie: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Movie",
      required: true,
    },
    status: {
      type: String,
      enum: ["watchlist", "watched"],
      required: true,
      default: "watchlist",
    },
    rating: {
      type: Number,
      min: 1,
      max: 5,
      default: null,
    },
    review: {
      type: String,
      maxlength: 1000,
      trim: true,
      default: "",
    },
    watchedDate: {
      type: Date,
      default: null,
    },
    isFavorite: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

userMovieSchema.index({ user: 1, movie: 1 }, { unique: true });

const UserMovie = mongoose.model("UserMovie", userMovieSchema);
module.exports = UserMovie;
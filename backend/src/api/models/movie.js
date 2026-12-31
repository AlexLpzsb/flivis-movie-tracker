const mongoose = require("mongoose");

const movieSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "El título es obligatorio"],
      trim: true,
    },
    slug: {
      type: String,
      required: [true, "El slug es obligatorio"],
      unique: true,
      lowercase: true,
      trim: true,
    },
    director: {
      type: String,
      required: [true, "El director es obligatorio"],
      trim: true,
    },
    releaseYear: {
      type: Number,
      required: [true, "El año de estreno es obligatorio"],
      min: 1888,
      max: 2030,
    },
    duration: {
      type: Number,
      required: [true, "La duración en minutos es obligatoria"],
      min: 1,
    },
    genres: {
      type: [String],
      required: [true, "Debe incluir al menos un género"],
    },
    synopsis: {
      type: String,
      required: [true, "La sinopsis es obligatoria"],
      maxlength: 1000,
      trim: true,
    },
    poster: {
      type: String,
      required: [true, "El póster es obligatorio"],
    },
    posterPublicId: {
      type: String,
      default: "",
    },
    averageRating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },
    ratingsCount: {
      type: Number,
      default: 0,
    },
    tmdbRating: {
      type: Number,
      default: 0,
      min: 0,
      max: 10,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

const Movie = mongoose.model("Movie", movieSchema);
module.exports = Movie;
import { useEffect } from "react";
import { useForm, useWatch } from "react-hook-form";
import "./MovieForm.css";

const MAX_POSTER_SIZE_MB = 5;
const MAX_POSTER_SIZE_BYTES = MAX_POSTER_SIZE_MB * 1024 * 1024;
const CURRENT_YEAR = new Date().getFullYear();

const buildDefaultValues = (movie) => ({
  title: movie?.title || "",
  director: movie?.director || "",
  releaseYear: movie?.releaseYear ?? CURRENT_YEAR,
  duration: movie?.duration ?? 120,
  tmdbRating: movie?.tmdbRating ?? 0,
  genres: movie?.genres?.join(", ") || "",
  synopsis: movie?.synopsis || "",
  poster: undefined,
});

export const MovieForm = ({
  initialMovie,
  onSubmitForm,
  onCancel,
  submitting,
}) => {
  const {
    register,
    handleSubmit,
    reset,
    control,
    formState: { errors },
  } = useForm({
    defaultValues: buildDefaultValues(initialMovie),
  });

  const synopsisValue = useWatch({
    control,
    name: "synopsis",
    defaultValue: initialMovie?.synopsis || "",
  });

  useEffect(() => {
    reset(buildDefaultValues(initialMovie));
  }, [initialMovie, reset]);

  const handleForm = (values) => {
    const formData = new FormData();
    formData.append("title", values.title.trim());
    formData.append("director", values.director.trim());
    formData.append("releaseYear", values.releaseYear);
    formData.append("duration", values.duration);
    formData.append(
      "tmdbRating",
      values.tmdbRating === "" ||
        values.tmdbRating === undefined ||
        values.tmdbRating === null
        ? 0
        : values.tmdbRating
    );
    formData.append("genres", values.genres.trim());
    formData.append("synopsis", values.synopsis.trim());

    if (values.poster?.[0]) {
      formData.append("poster", values.poster[0]);
    }

    onSubmitForm(formData);
  };

  return (
    <form className="movie-form" onSubmit={handleSubmit(handleForm)} noValidate>
      <h3>
        {initialMovie
          ? `Editar: ${initialMovie.title}`
          : "Añadir nueva película"}
      </h3>

      <div className="movie-form-grid">
        <div className="form-group">
          <label htmlFor="title">Título *</label>
          <input
            id="title"
            className="form-control"
            aria-invalid={Boolean(errors.title)}
            aria-describedby={errors.title ? "title-error" : undefined}
            {...register("title", {
              required: "El título es obligatorio",
              validate: (v) =>
                Boolean(v?.trim()) || "El título no puede estar vacío",
            })}
          />
          {errors.title && (
            <span id="title-error" className="form-error" role="alert">
              {errors.title.message}
            </span>
          )}
        </div>

        <div className="form-group">
          <label htmlFor="director">Director *</label>
          <input
            id="director"
            className="form-control"
            aria-invalid={Boolean(errors.director)}
            aria-describedby={errors.director ? "director-error" : undefined}
            {...register("director", {
              required: "El director es obligatorio",
              validate: (v) =>
                Boolean(v?.trim()) || "El director no puede estar vacío",
            })}
          />
          {errors.director && (
            <span id="director-error" className="form-error" role="alert">
              {errors.director.message}
            </span>
          )}
        </div>

        <div className="form-group">
          <label htmlFor="releaseYear">Año de estreno *</label>
          <input
            id="releaseYear"
            type="number"
            min="1888"
            max="2030"
            step="1"
            className="form-control"
            aria-invalid={Boolean(errors.releaseYear)}
            aria-describedby={
              errors.releaseYear ? "releaseYear-error" : undefined
            }
            {...register("releaseYear", {
              required: "Año obligatorio",
              valueAsNumber: true,
              min: { value: 1888, message: "Año mínimo 1888" },
              max: { value: 2030, message: "Año máximo 2030" },
              validate: (v) => {
                if (Number.isNaN(v)) return "Año obligatorio";
                return Number.isInteger(v) || "El año debe ser un número entero";
              },
            })}
          />
          {errors.releaseYear && (
            <span id="releaseYear-error" className="form-error" role="alert">
              {errors.releaseYear.message}
            </span>
          )}
        </div>

        <div className="form-group">
          <label htmlFor="duration">Duración (min) *</label>
          <input
            id="duration"
            type="number"
            min="1"
            step="1"
            className="form-control"
            aria-invalid={Boolean(errors.duration)}
            aria-describedby={errors.duration ? "duration-error" : undefined}
            {...register("duration", {
              required: "Duración obligatoria",
              valueAsNumber: true,
              min: { value: 1, message: "Mínimo 1 minuto" },
              validate: (v) => {
                if (Number.isNaN(v)) return "Duración obligatoria";
                return (
                  Number.isInteger(v) || "La duración debe ser un número entero"
                );
              },
            })}
          />
          {errors.duration && (
            <span id="duration-error" className="form-error" role="alert">
              {errors.duration.message}
            </span>
          )}
        </div>

        <div className="form-group">
          <label htmlFor="tmdbRating">Nota TMDB (0 - 10)</label>
          <input
            id="tmdbRating"
            type="number"
            step="0.1"
            min="0"
            max="10"
            className="form-control"
            aria-invalid={Boolean(errors.tmdbRating)}
            aria-describedby={
              errors.tmdbRating ? "tmdbRating-error" : undefined
            }
            {...register("tmdbRating", {
              min: { value: 0, message: "Mínimo 0" },
              max: { value: 10, message: "Máximo 10" },
              validate: (v) =>
                v === "" ||
                v === undefined ||
                v === null ||
                !Number.isNaN(Number(v)) ||
                "Introduce un número válido",
            })}
          />
          {errors.tmdbRating && (
            <span id="tmdbRating-error" className="form-error" role="alert">
              {errors.tmdbRating.message}
            </span>
          )}
        </div>
      </div>

      <div className="movie-form-grid">
        <div className="form-group">
          <label htmlFor="genres">Géneros (separados por comas) *</label>
          <input
            id="genres"
            placeholder="Sci-Fi, Drama, Thriller"
            className="form-control"
            aria-invalid={Boolean(errors.genres)}
            aria-describedby={errors.genres ? "genres-error" : undefined}
            {...register("genres", {
              required: "Indica al menos un género",
              validate: (v) => {
                const list = (v || "")
                  .split(",")
                  .map((g) => g.trim())
                  .filter(Boolean);
                return list.length > 0 || "Indica al menos un género válido";
              },
            })}
          />
          {errors.genres && (
            <span id="genres-error" className="form-error" role="alert">
              {errors.genres.message}
            </span>
          )}
        </div>

        <div className="form-group">
          <label htmlFor="poster">
            Póster {initialMovie ? "(opcional si mantienes el actual)" : "*"}
          </label>
          <input
            id="poster"
            type="file"
            accept="image/*"
            className="form-control"
            aria-invalid={Boolean(errors.poster)}
            aria-describedby={errors.poster ? "poster-error" : undefined}
            {...register("poster", {
              required: initialMovie ? false : "El póster es obligatorio",
              validate: (files) => {
                const file = files?.[0];
                if (!file) return true;
                if (!file.type.startsWith("image/")) {
                  return "El archivo debe ser una imagen válida";
                }
                if (file.size > MAX_POSTER_SIZE_BYTES) {
                  return `La imagen no puede superar los ${MAX_POSTER_SIZE_MB} MB`;
                }
                return true;
              },
            })}
          />
          {errors.poster && (
            <span id="poster-error" className="form-error" role="alert">
              {errors.poster.message}
            </span>
          )}
        </div>
      </div>

      <div className="form-group">
        <label htmlFor="synopsis">
          Sinopsis * ({(synopsisValue || "").length}/1000)
        </label>
        <textarea
          id="synopsis"
          rows="3"
          maxLength={1000}
          className="form-control"
          aria-invalid={Boolean(errors.synopsis)}
          aria-describedby={errors.synopsis ? "synopsis-error" : undefined}
          {...register("synopsis", {
            required: "La sinopsis es obligatoria",
            maxLength: {
              value: 1000,
              message: "La sinopsis no puede superar los 1000 caracteres",
            },
            validate: (v) =>
              Boolean(v?.trim()) || "La sinopsis no puede estar vacía",
          })}
        />
        {errors.synopsis && (
          <span id="synopsis-error" className="form-error" role="alert">
            {errors.synopsis.message}
          </span>
        )}
      </div>

      <div className="movie-form-actions">
        {onCancel && (
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onCancel}
            disabled={submitting}
          >
            Cancelar
          </button>
        )}
        <button type="submit" className="btn btn-primary" disabled={submitting}>
          {submitting
            ? "Guardando..."
            : initialMovie
            ? "Actualizar película"
            : "Crear película"}
        </button>
      </div>
    </form>
  );
};
import { useState, memo } from "react";
import "./StarRating.css";

const STARS = [1, 2, 3, 4, 5];

export const StarRating = memo(function StarRating({
  value = 0,
  onChange,
  readonly = false,
}) {
  const [hovered, setHovered] = useState(0);
  const numericValue = Number(value) || 0;
  const roundedValue = Math.min(5, Math.max(0, Math.round(numericValue)));
  const activeValue = (!readonly && hovered) || roundedValue;

  const groupLabel = readonly
    ? numericValue > 0
      ? `Puntuación: ${numericValue} de 5 estrellas`
      : "Sin puntuar"
    : "Puntuación de 1 a 5 estrellas";

  return (
    <div
      className="star-rating"
      role="group"
      aria-label={groupLabel}
      onMouseLeave={() => !readonly && setHovered(0)}
    >
      {STARS.map((star) => (
        <button
          key={star}
          type="button"
          disabled={readonly}
          className={`star-btn ${star <= activeValue ? "filled" : ""} ${
            readonly ? "readonly" : "interactive"
          }`}
          onClick={() => !readonly && onChange?.(star)}
          onMouseEnter={() => !readonly && setHovered(star)}
          onFocus={() => !readonly && setHovered(star)}
          onBlur={() => !readonly && setHovered(0)}
          aria-label={`${star} ${star === 1 ? "estrella" : "estrellas"}`}
          aria-pressed={!readonly ? star === roundedValue : undefined}
        >
          ★
        </button>
      ))}
    </div>
  );
});
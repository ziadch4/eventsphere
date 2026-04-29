import { useState } from "react";
import { Star } from "lucide-react";

export function StarRatingInput({ value = 0, onChange, size = 28 }) {
  const [hovered, setHovered] = useState(0);
  const display = hovered || value;

  return (
    <div className="star-rating-input" role="group" aria-label="Rating">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          className={`star-btn ${display >= star ? "star-btn--filled" : ""}`}
          onClick={() => onChange(star)}
          onMouseEnter={() => setHovered(star)}
          onMouseLeave={() => setHovered(0)}
          aria-label={`Rate ${star} star${star !== 1 ? "s" : ""}`}
        >
          <Star
            size={size}
            fill={display >= star ? "currentColor" : "none"}
            strokeWidth={1.5}
          />
        </button>
      ))}
      {value > 0 && (
        <span className="star-rating-label">{value} / 5</span>
      )}
    </div>
  );
}

export function StarRatingDisplay({ value = 0, size = 18, showLabel = true }) {
  const rounded = Math.round(value);
  return (
    <div className="star-rating-display">
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          size={size}
          fill={rounded >= star ? "currentColor" : "none"}
          strokeWidth={1.5}
          className={rounded >= star ? "star--filled" : "star--empty"}
        />
      ))}
      {showLabel && value > 0 && (
        <span className="star-rating-value">{value.toFixed(1)}</span>
      )}
    </div>
  );
}

export default StarRatingInput;

import { Link } from "react-router-dom";
import { CalendarDays, Heart, MapPin, Users } from "lucide-react";
import { fallbackEventImage, getEventImage, formatEventDate, getPriceLabel } from "../../utils/eventHelpers.js";

export default function EventCard({
  event,
  variant = "default",
  isFavorite = false,
  onToggleFavorite,
}) {
  const orgName =
    event.orgName ||
    (event.organizerId
      ? `${event.organizerId.firstName} ${event.organizerId.lastName}`.trim()
      : null);

  const spotsLeft = event.ticketSummary?.remaining ?? event.capacityLimit;
  const isSoldOut = spotsLeft === 0;

  return (
    <article className={`event-card event-card--${variant}`}>
      {/* ── Media ───────────────────────────── */}
      <div className="event-card__media">
        <img
          className="event-card__image"
          src={getEventImage(event)}
          alt={event.eventName}
          onError={(e) => {
            e.currentTarget.src = fallbackEventImage;
          }}
          loading="lazy"
        />
        <div className="event-card__overlay">
          <div className="event-card__overlay-top">
            <span className="event-card__category">
              {event.categoryId?.categoryName || "Event"}
            </span>
            <div className="event-card__overlay-actions">
              {onToggleFavorite ? (
                <button
                  className={`favorite-button ${isFavorite ? "favorite-button--active" : ""}`}
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    onToggleFavorite(event._id);
                  }}
                  type="button"
                  aria-label={isFavorite ? "Remove from favorites" : "Add to favorites"}
                >
                  <Heart size={14} fill={isFavorite ? "currentColor" : "none"} />
                </button>
              ) : null}
            </div>
          </div>
        </div>
        {event.featured && (
          <span className="event-card__featured-badge">✦ Featured</span>
        )}
      </div>

      {/* ── Body ────────────────────────────── */}
      <div className="event-card__body">
        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", flexWrap: "wrap" }}>
          <span className={`status-badge status-badge--${event.status}`}>{event.status}</span>
          {isSoldOut && (
            <span className="status-badge" style={{ background: "rgba(239,68,68,0.1)", color: "var(--danger)" }}>
              Sold out
            </span>
          )}
        </div>

        <h3 className="event-card__title">
          <Link to={`/events/${event._id}`}>{event.eventName}</Link>
        </h3>

        {event.description && (
          <p className="event-card__description">{event.description}</p>
        )}

        <div className="event-card__info">
          <span className="event-card__info-item">
            <CalendarDays size={13} className="event-card__info-icon" />
            <span>{formatEventDate(event.eventDate)}</span>
          </span>
          <span className="event-card__info-item">
            <MapPin size={13} className="event-card__info-icon" />
            <span>{event.location}</span>
          </span>
          {!isSoldOut && spotsLeft != null && (
            <span className="event-card__info-item">
              <Users size={13} className="event-card__info-icon" />
              <span className={spotsLeft < 10 ? "event-card__spots--low" : ""}>
                {spotsLeft} {spotsLeft === 1 ? "spot" : "spots"} left
              </span>
            </span>
          )}
        </div>

        {event.tags?.length > 0 && (
          <div className="tag-row">
            {event.tags.slice(0, 3).map((tag) => (
              <span className="tag-chip" key={tag}>{tag}</span>
            ))}
          </div>
        )}

        <div className="event-card__footer">
          <div className="event-card__price-block">
            <strong className="event-card__price">{getPriceLabel(event)}</strong>
            <span className="event-card__price-label">per ticket</span>
          </div>
          <Link className="button button--sm" to={`/events/${event._id}`}>
            View Details
          </Link>
        </div>

        {orgName && (
          <div className="event-card__host">
            <span className="host-badge">
              <span className="host-badge__dot" />
              {orgName}
            </span>
          </div>
        )}
      </div>
    </article>
  );
}

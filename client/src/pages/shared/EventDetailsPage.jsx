import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { CalendarPlus2, Heart, MapPinned, Share2, Star } from "lucide-react";
import api from "../../api/client";
import EventCard from "../../components/common/EventCard.jsx";
import LoadingSpinner from "../../components/common/LoadingSpinner.jsx";
import { StarRatingDisplay } from "../../components/common/StarRating.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import useFavorites from "../../hooks/useFavorites.js";
import { fallbackEventImage, getEventImage, formatCurrency, formatEventDate } from "../../utils/eventHelpers.js";

export default function EventDetailsPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [feedback, setFeedback] = useState([]);
  const [loading, setLoading] = useState(true);
  const [feedbackLoading, setFeedbackLoading] = useState(true);
  const { favoriteIds, toggleFavorite } = useFavorites();

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const [eventResponse, feedbackResponse] = await Promise.all([
          api.get(`/events/${id}`),
          api.get(`/events/${id}/feedback`),
        ]);
        setData(eventResponse.data);
        setFeedback(feedbackResponse.data);
      } finally {
        setLoading(false);
        setFeedbackLoading(false);
      }
    };
    load();
  }, [id]);

  const ticketSummary = useMemo(() => {
    if (!data?.ticketTypes?.length) {
      return { minPrice: 0, remaining: 0 };
    }

    return data.ticketTypes.reduce(
      (summary, ticketType) => ({
        minPrice: Math.min(summary.minPrice, ticketType.price),
        remaining: summary.remaining + (ticketType.quota - ticketType.soldCount),
      }),
      { minPrice: Number.POSITIVE_INFINITY, remaining: 0 }
    );
  }, [data]);

  if (loading) return <LoadingSpinner label="Loading event details..." />;
  if (!data) return <div className="panel empty-state">Event not found.</div>;

  const { event, ticketTypes, schedule, vendors, relatedEvents } = data;
  const isFavorite = favoriteIds.has(event._id);
  const mapsLink = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    event.location
  )}`;

  const downloadCalendarInvite = () => {
    const start = new Date(event.eventDate);
    const end = new Date(start.getTime() + 1000 * 60 * 120);
    const escapeIcs = (value) =>
      String(value || "")
        .replace(/\\/g, "\\\\")
        .replace(/\n/g, "\\n")
        .replace(/,/g, "\\,")
        .replace(/;/g, "\\;");
    const formatIcsDate = (value) =>
      new Date(value).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");

    const content = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//EventSphere//EN",
      "BEGIN:VEVENT",
      `UID:${event._id}@eventsphere.local`,
      `DTSTAMP:${formatIcsDate(new Date())}`,
      `DTSTART:${formatIcsDate(start)}`,
      `DTEND:${formatIcsDate(end)}`,
      `SUMMARY:${escapeIcs(event.eventName)}`,
      `DESCRIPTION:${escapeIcs(event.description)}`,
      `LOCATION:${escapeIcs(event.location)}`,
      "END:VEVENT",
      "END:VCALENDAR",
    ].join("\r\n");

    const blob = new Blob([content], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${event.eventName.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}.ics`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const averageRating = feedback.length
    ? (feedback.reduce((sum, item) => sum + item.rating, 0) / feedback.length).toFixed(1)
    : null;

  const shareEvent = async () => {
    const shareData = {
      title: event.eventName,
      text: `Check out ${event.eventName} on EventSphere`,
      url: window.location.href,
    };

    if (navigator.share) {
      await navigator.share(shareData);
      return;
    }

    await navigator.clipboard.writeText(window.location.href);
  };

  return (
    <section className="stack">
      <div className="event-banner">
        <img
          src={getEventImage(event)}
          alt={event.eventName}
          onError={(current) => {
            current.currentTarget.src = fallbackEventImage;
          }}
        />
        <div className="event-banner__overlay" />
        <div className="event-banner__content">
          <div className="stack-sm">
            <div className="toolbar">
              <span className="pill">{event.categoryId?.categoryName}</span>
              <span className="event-card__status">{event.status}</span>
            </div>
            <h1>{event.eventName}</h1>
            <p>{event.description}</p>
            <div className="meta-list">
              <span>{formatEventDate(event.eventDate)}</span>
              <span>{event.location}</span>
              <span>From {formatCurrency(ticketSummary.minPrice === Number.POSITIVE_INFINITY ? 0 : ticketSummary.minPrice)}</span>
              <span>{ticketSummary.remaining} spots left</span>
            </div>
            {event.tags?.length ? (
              <div className="tag-row">
                {event.tags.map((tag) => (
                  <span className="tag-chip" key={tag}>
                    {tag}
                  </span>
                ))}
              </div>
            ) : null}
            <div className="toolbar">
              <a className="button button--ghost button--light" href={mapsLink} rel="noreferrer" target="_blank">
                <MapPinned size={16} />
                Open Map
              </a>
              <button className="button button--ghost button--light" onClick={downloadCalendarInvite} type="button">
                <CalendarPlus2 size={16} />
                Add to Calendar
              </button>
              {user ? (
                <button
                  className={`button button--ghost button--light ${isFavorite ? "button--active-soft" : ""}`}
                  onClick={() => toggleFavorite(event._id)}
                  type="button"
                >
                  <Heart size={16} />
                  {isFavorite ? "Saved" : "Save"}
                </button>
              ) : null}
              <button className="button button--ghost button--light" onClick={shareEvent} type="button">
                <Share2 size={16} />
                Share
              </button>
            </div>
          </div>

          <div className="event-banner__actions panel">
            <div className="stack-sm">
              <div>
                <small>Hosted by</small>
                <strong>{data.orgName || `${event.organizerId?.firstName} ${event.organizerId?.lastName}`}</strong>
              </div>
              <div>
                <small>Capacity</small>
                <strong>{event.capacityLimit} attendees</strong>
              </div>
            </div>
            {user && ["organization", "host"].includes(user.role) ? null : user ? (
              <Link className="button" to={`/book/${event._id}`}>
                Book Ticket
              </Link>
            ) : (
              <Link className="button" to="/login">
                Login to Book
              </Link>
            )}
            {user?.role === "organization" &&
              String(event.organizerId?._id || event.organizerId) === String(user._id) ? (
              <Link className="button button--ghost" to={`/organizer/events/${event._id}/edit`}>
                Manage Event
              </Link>
            ) : null}
          </div>
        </div>
      </div>

      <div className="two-column two-column--detail">
        <div className="stack">
          <div className="panel">
            <h2>About This Event</h2>
            <p>{event.description}</p>
          </div>

          <div className="panel">
            <h2>Agenda</h2>
            <div className="stack-sm">
              {schedule.map((item) => (
                <div key={item._id} className="timeline-item">
                  <div className="timeline-item__time">
                    {new Date(item.startTime).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                  </div>
                  <div>
                    <strong>{item.title}</strong>
                    <p>{item.description}</p>
                    <small>
                      Ends at{" "}
                      {new Date(item.endTime).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                    </small>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="stack">
          <div className="panel">
            <h2>Tickets & Pricing</h2>
            <div className="stack-sm">
              {ticketTypes.map((ticket) => (
                <div className="ticket-type-row" key={ticket._id}>
                  <div>
                    <strong>{ticket.typeName}</strong>
                    <p>{ticket.quota - ticket.soldCount} remaining from {ticket.quota}</p>
                  </div>
                  <div className="ticket-type-row__price">{formatCurrency(ticket.price)}</div>
                </div>
              ))}
            </div>
            <div className="toolbar spacer-top">
              <span className={`pill ${ticketSummary.remaining ? "" : "pill--muted"}`}>
                {ticketSummary.remaining ? `${ticketSummary.remaining} spots available` : "Sold out"}
              </span>
            </div>
          </div>

          <div className="panel">
            <h2>Event Partners</h2>
            <div className="stack-sm">
              {vendors.length ? (
                vendors.map((vendor) => (
                  <div key={vendor._id} className="list-row">
                    <span>{vendor.vendorName}</span>
                    <span>{vendor.serviceProvided}</span>
                    <span>{vendor.status}</span>
                  </div>
                ))
              ) : (
                <p>No vendors added yet.</p>
              )}
            </div>
          </div>

          <div className="panel">
            <h2>Visit & Planning</h2>
            <div className="stack-sm">
              <div className="list-block">
                <strong>Venue</strong>
                <p>{event.location}</p>
              </div>
              <div className="toolbar">
                <a className="button button--ghost" href={mapsLink} rel="noreferrer" target="_blank">
                  <MapPinned size={16} />
                  View on Google Maps
                </a>
                <button className="button button--ghost" onClick={downloadCalendarInvite} type="button">
                  <CalendarPlus2 size={16} />
                  Download Calendar Invite
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {relatedEvents?.length ? (
        <section className="stack">
          <div className="section-heading">
            <div>
              <h2>Related Events</h2>
              <p>More experiences in the same category or from the same organizer.</p>
            </div>
          </div>
          <div className="event-grid">
            {relatedEvents.map((relatedEvent) => (
              <EventCard
                event={relatedEvent}
                isFavorite={favoriteIds.has(relatedEvent._id)}
                key={relatedEvent._id}
                onToggleFavorite={toggleFavorite}
                variant="compact"
              />
            ))}
          </div>
        </section>
      ) : null}

      <section className="stack">
        <div className="section-heading">
          <div>
            <h2>Reviews & Feedback</h2>
            <p>What attendees are saying about this event.</p>
          </div>
          {averageRating ? (
            <span className="pill">
              <StarRatingDisplay value={Number(averageRating)} /> {averageRating} / 5
            </span>
          ) : null}
        </div>
        {feedbackLoading ? (
          <LoadingSpinner label="Loading feedback..." />
        ) : feedback.length ? (
          <div className="mini-card-grid">
            {feedback.map((entry) => (
              <div className="panel review-card" key={entry._id}>
                <div className="toolbar">
                  <StarRatingDisplay value={entry.rating} />
                  <small>{new Date(entry.submittedAt).toLocaleDateString()}</small>
                </div>
                <strong>
                  {entry.userId?.firstName} {entry.userId?.lastName}
                </strong>
                <p>{entry.comment}</p>
              </div>
            ))}
          </div>
        ) : (
          <div className="panel empty-state">
            <h3>No feedback yet</h3>
            <p>Attendee reviews will appear here after the event is completed.</p>
          </div>
        )}
      </section>
    </section>
  );
}

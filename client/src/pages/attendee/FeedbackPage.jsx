import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import api from "../../api/client";
import LoadingSpinner from "../../components/common/LoadingSpinner.jsx";
import { StarRatingInput } from "../../components/common/StarRating.jsx";
import { formatEventDate } from "../../utils/eventHelpers.js";

export default function FeedbackPage() {
  const { eventId } = useParams();
  const navigate = useNavigate();
  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ rating: 0, comment: "" });
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const { data } = await api.get(`/events/${eventId}`);
        setEvent(data.event);
      } catch (_err) {
        setError("Unable to load event details.");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [eventId]);

  const submit = async (e) => {
    e.preventDefault();
    if (form.rating === 0) {
      setError("Please select a rating before submitting.");
      return;
    }
    setError("");
    setSubmitting(true);
    try {
      await api.post(`/events/${eventId}/feedback`, form);
      setSuccess(true);
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to submit feedback. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingSpinner label="Loading event..." />;

  if (event?.status === "cancelled") {
    return (
      <section className="stack">
        <div className="panel empty-state">
          <h2>Feedback Unavailable</h2>
          <p>Feedback is unavailable because this event was cancelled.</p>
          <button className="button button--ghost" onClick={() => navigate("/bookings")} type="button">
            Back to Bookings
          </button>
        </div>
      </section>
    );
  }

  if (success) {
    return (
      <section className="stack">
        <div className="panel empty-state">
          <div className="empty-state__icon">⭐</div>
          <h2>Thank you for your feedback!</h2>
          <p>Your review for <strong>{event?.eventName}</strong> has been submitted.</p>
          <button className="button" onClick={() => navigate("/bookings")} type="button">
            Back to Bookings
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="stack">
      <div className="events-shell panel">
        <div className="events-shell__copy">
          <span className="eyebrow">Event Feedback</span>
          <h1>Share Your Experience</h1>
          <p>Your feedback helps improve future events and assists other attendees.</p>
        </div>
      </div>

      {event && (
        <div className="panel event-mini-card" style={{ display: "flex", flexDirection: "column", gap: "0.25rem" }}>
          <strong>{event.eventName}</strong>
          <span className="text-muted">{formatEventDate(event.eventDate)}</span>
          {event.location && <span className="text-muted">{event.location}</span>}
        </div>
      )}

      <form className="panel form-grid" onSubmit={submit}>
        <h2>Rate this event</h2>
        <div className="form-field">
          <label className="form-label">Your rating</label>
          <StarRatingInput
            value={form.rating}
            onChange={(rating) => setForm((f) => ({ ...f, rating }))}
            size={36}
          />
        </div>

        <div className="form-field">
          <label className="form-label">Your review <span className="text-muted">(optional)</span></label>
          <textarea
            className="form-input"
            rows="5"
            placeholder="Tell us about your experience at this event..."
            value={form.comment}
            onChange={(e) => setForm((f) => ({ ...f, comment: e.target.value }))}
          />
        </div>

        {error && (
          <div className="alert alert--error">
            <p>{error}</p>
          </div>
        )}

        <div className="toolbar">
          <button className="button button--ghost" onClick={() => navigate(-1)} type="button">
            Cancel
          </button>
          <button className="button" type="submit" disabled={submitting || form.rating === 0}>
            {submitting ? "Submitting…" : "Submit Feedback"}
          </button>
        </div>
      </form>
    </section>
  );
}

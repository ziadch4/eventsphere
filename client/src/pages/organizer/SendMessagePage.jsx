import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { Mail, Users, Send, ArrowLeft } from "lucide-react";
import api from "../../api/client";
import { formatEventDate } from "../../utils/eventHelpers.js";

export default function SendMessagePage() {
  const { eventId } = useParams();
  const [event, setEvent] = useState(null);
  const [attendeeCount, setAttendeeCount] = useState(null);
  const [form, setForm] = useState({ subject: "", message: "" });
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const load = async () => {
      try {
        const [eventRes, regsRes] = await Promise.all([
          api.get(`/events/${eventId}`),
          api.get(`/bookings/event/${eventId}`),
        ]);
        setEvent(eventRes.data.event);
        const confirmed = regsRes.data.filter((t) => t.bookingStatus === "confirmed");
        setAttendeeCount(confirmed.length);
      } catch (err) {
        setError("Unable to load event details.");
      }
    };
    load();
  }, [eventId]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!window.confirm(`Send email to ${attendeeCount ?? "all"} confirmed attendee(s)?`)) return;
    setSending(true);
    setResult(null);
    setError("");
    try {
      const { data } = await api.post(`/organizer/events/${eventId}/message`, form);
      setResult(data);
      setForm({ subject: "", message: "" });
    } catch (err) {
      setError(err.response?.data?.message || "Failed to send message.");
    } finally {
      setSending(false);
    }
  };

  return (
    <section className="stack">
      <div className="events-shell panel">
        <div className="events-shell__copy">
          <span className="eyebrow">Organization Tools</span>
          <h1>
            <Mail size={26} style={{ display: "inline", marginRight: 8, verticalAlign: "middle" }} />
            Message Attendees
          </h1>
          {event && (
            <p>
              Sending to confirmed attendees of <strong>{event.eventName}</strong>
              {event.eventDate && ` · ${formatEventDate(event.eventDate)}`}
            </p>
          )}
        </div>
        <div className="toolbar">
          <Link className="button button--ghost button--sm" to={`/organizer/events/${eventId}/registrations`}>
            <ArrowLeft size={14} /> Back to Registrations
          </Link>
        </div>
      </div>

      <div className="two-column two-column--detail">
        <div className="panel">
          <h2>Compose Message</h2>
          {error && <div className="alert alert--error" style={{ marginBottom: "1rem" }}><p>{error}</p></div>}
          {result && (
            <div className="alert alert--success" style={{ marginBottom: "1rem" }}>
              <p>{result.message}</p>
            </div>
          )}
          <form className="login-form" onSubmit={handleSubmit}>
            <div className="form-field">
              <label className="form-label">Subject</label>
              <input
                className="form-input"
                type="text"
                placeholder="e.g. Important update about your booking"
                value={form.subject}
                onChange={(e) => setForm((f) => ({ ...f, subject: e.target.value }))}
                required
              />
            </div>
            <div className="form-field">
              <label className="form-label">Message</label>
              <textarea
                className="form-input"
                rows={7}
                placeholder="Write your message here..."
                value={form.message}
                onChange={(e) => setForm((f) => ({ ...f, message: e.target.value }))}
                required
                style={{ resize: "vertical" }}
              />
            </div>
            <button className="button button--full" type="submit" disabled={sending}>
              <Send size={16} />
              {sending ? "Sending…" : `Send to ${attendeeCount != null ? `${attendeeCount} attendee(s)` : "attendees"}`}
            </button>
          </form>
        </div>

        <div className="panel" style={{ alignContent: "start" }}>
          <h2>About This Message</h2>
          <div className="stack-sm">
            <div className="dashboard-list-row">
              <div>
                <strong>Recipients</strong>
                <p className="text-muted">Confirmed ticket holders only</p>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                <Users size={16} />
                <strong>{attendeeCount ?? "…"}</strong>
              </div>
            </div>
            {event && (
              <div className="dashboard-list-row">
                <div>
                  <strong>Event</strong>
                  <p className="text-muted">{formatEventDate(event.eventDate)}</p>
                </div>
                <span className={`status-badge status-badge--${event.status}`}>{event.status}</span>
              </div>
            )}
          </div>
          <div className="alert alert--info" style={{ marginTop: "1rem" }}>
            <p><strong>Note:</strong> This will send a real email to all confirmed attendees and also create an in-app notification.</p>
          </div>
        </div>
      </div>
    </section>
  );
}

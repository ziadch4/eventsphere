import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { QrCode, Calendar, CheckCircle, MapPin } from "lucide-react";
import api from "../../api/client";
import LoadingSpinner from "../../components/common/LoadingSpinner.jsx";
import { formatEventDate } from "../../utils/eventHelpers.js";
import { useAuth } from "../../context/AuthContext.jsx";

export default function HostDashboardPage() {
  const { user } = useAuth();
  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setError("");
      try {
        const { data } = await api.get("/my-assignments");
        setAssignments(data);
      } catch (err) {
        setError("Unable to load assigned events.");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  if (loading) return <LoadingSpinner label="Loading host dashboard..." />;

  return (
    <section className="stack">
      <div className="events-shell panel">
        <div className="events-shell__copy">
          <span className="eyebrow">Host Portal</span>
          <h1>Host Dashboard</h1>
          <p>
            Welcome, {user?.firstName}. Use the QR scanner to check in attendees at your assigned events.
          </p>
        </div>
      </div>

      <div className="panel host-info-card">
        <div className="host-info-card__icon">
          <QrCode size={48} />
        </div>
        <div>
          <h3>How Check-In Works</h3>
          <ol className="host-steps">
            <li>Select the event you are hosting below.</li>
            <li>Open the QR Scanner for that event.</li>
            <li>Scan the attendee&apos;s QR code from their phone screen.</li>
            <li>Confirm entry — the system validates and marks the ticket as used.</li>
          </ol>
        </div>
      </div>

      {error ? (
        <div className="panel empty-state">
          <p>{error}</p>
        </div>
      ) : assignments.length === 0 ? (
        <div className="panel empty-state">
          <QrCode size={48} />
          <h3>No assigned events</h3>
          <p>You have not been assigned as a host for any events yet. Contact the event organizer to be assigned.</p>
        </div>
      ) : (
        <div className="panel">
          <h2>Events for Check-In</h2>
          <div className="stack-sm">
            {assignments.map((event) => (
              <div className="host-event-row" key={event._id}>
                <div className="host-event-row__info">
                  <strong>{event.eventName}</strong>
                  <div className="host-event-row__meta">
                    <span>
                      <Calendar size={14} />
                      {formatEventDate(event.eventDate)}
                    </span>
                    <span>
                      <MapPin size={14} />
                      {event.location}
                    </span>
                    <span className={`status-badge status-badge--${event.status}`}>
                      {event.status}
                    </span>
                  </div>
                </div>
                <div className="toolbar">
                  <Link
                    className="button"
                    to={`/host/checkin/${event._id}`}
                    state={{ eventName: event.eventName }}
                  >
                    <QrCode size={16} />
                    Open Scanner
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

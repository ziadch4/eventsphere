import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { QrCode, Calendar, MapPin, ScanLine, AlertCircle, Users } from "lucide-react";
import api from "../../api/client";
import { SkeletonList } from "../../components/common/Skeleton.jsx";
import { formatEventDate } from "../../utils/eventHelpers.js";
import { useAuth } from "../../context/AuthContext.jsx";

const STATUS_COLORS = {
  upcoming:  { bg: "#dcfce7", color: "#15803d", label: "Upcoming" },
  ongoing:   { bg: "#dbeafe", color: "#1d4ed8", label: "Ongoing" },
  completed: { bg: "#f1f5f9", color: "#475569", label: "Completed" },
  cancelled: { bg: "#fee2e2", color: "#dc2626", label: "Cancelled" },
};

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
      } catch {
        setError("Unable to load your assigned events. Please try again.");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  if (loading) {
    return (
      <section className="stack">
        <div className="events-shell panel">
          <div className="events-shell__copy">
            <span className="eyebrow">Host Portal</span>
            <h1>Host Dashboard</h1>
          </div>
        </div>
        <SkeletonList rows={3} />
      </section>
    );
  }

  const upcomingCount = assignments.filter((e) => e.status === "upcoming" || e.status === "ongoing").length;

  return (
    <section className="stack fade-in">
      {/* Header */}
      <div className="events-shell panel">
        <div className="events-shell__copy">
          <span className="eyebrow">Host Portal</span>
          <h1>Welcome, {user?.firstName}</h1>
          <p>Use the QR scanner below to check in attendees at your assigned events.</p>
        </div>
        <div className="events-shell__stats">
          <div><strong>{assignments.length}</strong><span>Assigned events</span></div>
          <div><strong>{upcomingCount}</strong><span>Active now</span></div>
        </div>
      </div>

      {/* How it works */}
      <div className="host-guide panel">
        <div className="host-guide__icon">
          <ScanLine size={28} />
        </div>
        <div className="host-guide__steps">
          <h3>How Check-In Works</h3>
          <ol>
            <li>Select your assigned event below.</li>
            <li>Open the QR Scanner — allow camera access when prompted.</li>
            <li>Scan the attendee's QR code from their phone screen.</li>
            <li>The system validates instantly and marks the ticket as used.</li>
          </ol>
        </div>
      </div>

      {/* Error state */}
      {error && (
        <div className="alert alert--error">
          <AlertCircle size={16} /> {error}
        </div>
      )}

      {/* Event list */}
      {!error && assignments.length === 0 ? (
        <div className="panel empty-state">
          <div className="empty-state__icon-wrap" style={{ background: "rgba(13,148,136,0.08)", borderRadius: "50%", width: 72, height: 72, display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 1rem" }}>
            <QrCode size={32} style={{ color: "var(--brand)" }} />
          </div>
          <h3>No assigned events</h3>
          <p>You haven't been assigned as a host for any events yet. Contact the event organizer to get assigned.</p>
        </div>
      ) : (
        <div className="stack-sm">
          <div className="section-heading">
            <div>
              <h2>Your Events</h2>
              <p>Tap "Open Scanner" on any event to begin check-in.</p>
            </div>
          </div>
          {assignments.map((event) => {
            const statusCfg = STATUS_COLORS[event.status] || STATUS_COLORS.upcoming;
            return (
              <div className="host-event-card panel" key={event._id}>
                <div className="host-event-card__info">
                  <div className="host-event-card__top">
                    <h3 className="host-event-card__name">{event.eventName}</h3>
                    <span
                      className="pill"
                      style={{ background: statusCfg.bg, color: statusCfg.color, border: "none" }}
                    >
                      {statusCfg.label}
                    </span>
                  </div>
                  <div className="host-event-card__meta">
                    <span><Calendar size={13} /> {formatEventDate(event.eventDate)}</span>
                    <span><MapPin size={13} /> {event.location}</span>
                  </div>
                </div>
                <Link
                  className="button host-scan-btn"
                  to={`/host/checkin/${event._id}`}
                  state={{ eventName: event.eventName }}
                >
                  <QrCode size={16} />
                  Open Scanner
                </Link>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

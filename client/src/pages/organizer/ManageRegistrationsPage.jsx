import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { Mail } from "lucide-react";
import api from "../../api/client";
import LoadingSpinner from "../../components/common/LoadingSpinner.jsx";

const STATUS_LABELS = {
  pendingApproval: "Pending Approval",
  confirmed: "Confirmed",
  cancelled: "Cancelled",
  rejected: "Rejected",
};

export default function ManageRegistrationsPage() {
  const { eventId } = useParams();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await api.get(`/bookings/event/${eventId}`);
      setItems(data);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load registrations.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [eventId]);

  const setStatus = async (id, bookingStatus) => {
    try {
      await api.patch(`/bookings/registration/${id}`, { bookingStatus });
      load();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update status.");
    }
  };

  if (loading) return <LoadingSpinner label="Loading registrations..." />;

  return (
    <section className="stack">
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "0.75rem" }}>
        <h1>Manage Registrations</h1>
        <div className="toolbar">
          <Link className="button button--ghost button--sm" to={`/organizer/events/${eventId}/message`}>
            <Mail size={14} /> Message Attendees
          </Link>
        </div>
      </div>
      {error && <div className="error-text">{error}</div>}
      <div className="table-wrap panel">
        <table>
          <thead>
            <tr>
              <th>Attendee</th>
              <th>Email</th>
              <th>Ticket</th>
              <th>Amount</th>
              <th>Status</th>
              <th>Decision</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr key={item._id}>
                <td>{item.userId ? `${item.userId.firstName} ${item.userId.lastName}` : ""}</td>
                <td>{item.userId?.email}</td>
                <td>{item.ticketTypeId?.typeName}</td>
                <td>${item.amountPaid}</td>
                <td>
                  <span className={`status-badge status-badge--${item.bookingStatus}`}>
                    {STATUS_LABELS[item.bookingStatus] ?? item.bookingStatus}
                  </span>
                </td>
                <td className="actions-cell">
                  <button className="button button--ghost" onClick={() => setStatus(item._id, "confirmed")}>
                    Approve
                  </button>
                  <button className="button button--ghost" onClick={() => setStatus(item._id, "rejected")}>
                    Reject
                  </button>
                </td>
              </tr>
            ))}
            {!items.length && (
              <tr>
                <td colSpan={6} style={{ textAlign: "center", color: "var(--color-muted)" }}>No registrations yet.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}

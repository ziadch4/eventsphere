import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import api from "../../api/client";
import LoadingSpinner from "../../components/common/LoadingSpinner.jsx";
import { useAuth } from "../../context/AuthContext.jsx";

export default function BookingPage() {
  const { eventId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  // All hooks must come before any early return
  const [eventData, setEventData] = useState(null);
  const [ticketTypeId, setTicketTypeId] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const isBlockedRole = user?.role === "organization" || user?.role === "host";

  useEffect(() => {
    if (isBlockedRole) return;
    const load = async () => {
      setLoading(true);
      try {
        const { data } = await api.get(`/events/${eventId}`);
        setEventData(data);
        setTicketTypeId(data.ticketTypes[0]?._id || "");
        setError("");
      } catch (requestError) {
        setError(requestError.response?.data?.message || "Unable to load event booking details.");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [eventId, isBlockedRole]);

  const total = useMemo(() => {
    const ticketType = eventData?.ticketTypes.find((item) => item._id === ticketTypeId);
    return ticketType ? ticketType.price * quantity : 0;
  }, [eventData, ticketTypeId, quantity]);

  // Guard: only attendees (and admin) can purchase tickets
  if (isBlockedRole) {
    const roleLabel = user?.role === "host" ? "Host" : "Organization";
    return (
      <section className="panel empty-state">
        <h3>{roleLabel} accounts cannot book tickets</h3>
        <p>
          {user?.role === "host"
            ? "Host accounts cannot purchase tickets. Please use an attendee account to buy tickets."
            : "Organization accounts cannot purchase tickets. Please use an attendee account to buy tickets."}
        </p>
        <button className="button button--ghost" onClick={() => navigate(-1)} type="button">Go Back</button>
      </section>
    );
  }

  const handleBooking = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    try {
      setError("");
      setSuccess("");
      const { data } = await api.post("/bookings", { eventId, ticketTypeId, quantity });
      setSuccess("Booking submitted and pending admin approval. Redirecting...");
      navigate("/booking-confirmation", { state: data });
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Booking failed");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingSpinner label="Preparing booking..." />;
  if (!eventData) {
    return (
      <section className="panel empty-state">
        <h3>Booking page unavailable</h3>
        <p>{error || "We could not load this event right now."}</p>
      </section>
    );
  }

  const selectedTicketType = eventData.ticketTypes.find((item) => item._id === ticketTypeId);

  return (
    <section className="panel booking-layout">
      <div>
        <span className="pill">Payment Simulation</span>
        <h1>Book Tickets for {eventData.event.eventName}</h1>
        <p>{eventData.event.description}</p>
        <div className="booking-info-grid">
          <div className="summary-box">
            <strong>Selected ticket</strong>
            <p>{selectedTicketType?.typeName || "Choose a ticket type"}</p>
          </div>
          <div className="summary-box">
            <strong>Available now</strong>
            <p>
              {selectedTicketType
                ? `${selectedTicketType.quota - selectedTicketType.soldCount} remaining`
                : "No tickets"}
            </p>
          </div>
        </div>
      </div>

      <form className="form-grid" onSubmit={handleBooking}>
        <select value={ticketTypeId} onChange={(event) => setTicketTypeId(event.target.value)}>
          {eventData.ticketTypes.map((ticket) => (
            <option key={ticket._id} value={ticket._id}>
              {ticket.typeName} - ${ticket.price}
            </option>
          ))}
        </select>
        <input
          type="number"
          min="1"
          max="10"
          value={quantity}
          onChange={(event) => setQuantity(Number(event.target.value))}
        />
        <div className="summary-box">
          <strong>Total: ${total}</strong>
          <p>Successful simulated payment will instantly confirm your booking and generate QR tickets.</p>
        </div>
        {success ? (
          <p className="success-text">
            <CheckCircle2 size={16} /> {success}
          </p>
        ) : null}
        {error ? (
          <p className="error-text">
            <AlertCircle size={16} /> {error}
          </p>
        ) : null}
        <button className="button" disabled={submitting || !ticketTypeId} type="submit">
          {submitting ? "Confirming..." : "Confirm Booking"}
        </button>
        <p className="helper-text">
          If booking fails, the exact backend reason will appear here.
        </p>
      </form>
    </section>
  );
}

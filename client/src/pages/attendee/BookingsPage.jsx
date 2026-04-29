import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import api from "../../api/client";
import EventCard from "../../components/common/EventCard.jsx";
import LoadingSpinner from "../../components/common/LoadingSpinner.jsx";
import useFavorites from "../../hooks/useFavorites.js";

const STATUS_LABELS = {
  pendingApproval: "Pending Approval",
  confirmed: "Confirmed",
  cancelled: "Cancelled",
  rejected: "Rejected",
};

export default function BookingsPage() {
  const [bookings, setBookings] = useState([]);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const { favoriteIds, toggleFavorite } = useFavorites();

  const loadBookings = async () => {
    setLoading(true);
    try {
      const [bookingsResponse, recommendedResponse] = await Promise.all([
        api.get("/bookings/my"),
        api.get("/events/recommendations/my"),
      ]);
      setBookings(bookingsResponse.data);
      setEvents(recommendedResponse.data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBookings();
  }, []);

  const cancelBooking = async (ticketId) => {
    await api.patch(`/tickets/${ticketId}/cancel`);
    loadBookings();
  };

  const upcomingBookings = useMemo(
    () =>
      bookings.filter(
        (booking) =>
          booking.bookingStatus === "confirmed" &&
          booking.eventId?.eventDate &&
          new Date(booking.eventId.eventDate) > new Date()
      ),
    [bookings]
  );

  if (loading) return <LoadingSpinner label="Loading your bookings..." />;

  return (
    <section className="stack">
      <div className="events-shell panel">
        <div className="events-shell__copy">
          <span className="eyebrow">Attendee dashboard</span>
          <h1>My Bookings</h1>
          <p>Keep an eye on what&apos;s coming up, manage tickets, and discover what to attend next.</p>
        </div>
        <div className="events-shell__stats">
          <div>
            <strong>{bookings.length}</strong>
            <span>Total bookings</span>
          </div>
          <div>
            <strong>{upcomingBookings.length}</strong>
            <span>Upcoming</span>
          </div>
          <div>
            <strong>{bookings.filter((booking) => booking.bookingStatus === "cancelled").length}</strong>
            <span>Cancelled</span>
          </div>
        </div>
      </div>

      <section className="stack">
        <div className="section-heading">
          <div>
            <h2>Upcoming Bookings</h2>
            <p>Your confirmed plans, ready for ticket access and day-of-event entry.</p>
          </div>
          <Link className="button button--ghost" to="/my-tickets">
            View Tickets
          </Link>
        </div>
        {upcomingBookings.length ? (
          <div className="mini-card-grid">
            {upcomingBookings.slice(0, 3).map((booking) => (
              <article className="panel mini-booking-card" key={booking._id}>
                <span className="pill">{booking.ticketTypeId?.typeName}</span>
                <h3>{booking.eventId?.eventName}</h3>
                <p>{new Date(booking.eventId?.eventDate).toLocaleString()}</p>
                <small>{booking.eventId?.location}</small>
              </article>
            ))}
          </div>
        ) : (
          <div className="panel empty-state">
            <h3>No upcoming bookings yet</h3>
            <p>Browse the event catalog and book something that feels exciting.</p>
          </div>
        )}
      </section>

      <div className="table-wrap panel">
        <table>
          <thead>
            <tr>
              <th>Reference</th>
              <th>Event</th>
              <th>Ticket Type</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {bookings.map((booking) => (
              <tr key={booking._id}>
                <td>{booking.bookingReference}</td>
                <td>{booking.eventId?.eventName}</td>
                <td>{booking.ticketTypeId?.typeName}</td>
                <td>
                  <span className={`status-badge status-badge--${booking.bookingStatus}`}>
                    {STATUS_LABELS[booking.bookingStatus] ?? booking.bookingStatus}
                  </span>
                </td>
                <td className="actions-cell">
                  {booking.bookingStatus === "confirmed" && (
                    <button className="button button--ghost" onClick={() => cancelBooking(booking._id)}>
                      Cancel
                    </button>
                  )}
                  <Link className="button button--ghost" to={`/feedback/${booking.eventId?._id}`}>
                    Feedback
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <section className="stack">
        <div className="section-heading">
          <div>
            <h2>Recommended for You</h2>
            <p>A few upcoming events you haven&apos;t booked yet.</p>
          </div>
        </div>
        <div className="event-grid">
          {events.map((event) => (
            <EventCard
              event={event}
              isFavorite={favoriteIds.has(event._id)}
              key={event._id}
              onToggleFavorite={toggleFavorite}
              variant="compact"
            />
          ))}
          {!events.length && (
            <div className="panel empty-state">
              <h3>You&apos;ve explored a lot already</h3>
              <p>Fresh recommendations will show up here as you save and book more events.</p>
            </div>
          )}
        </div>
      </section>
    </section>
  );
}

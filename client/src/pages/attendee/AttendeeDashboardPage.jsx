import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../../api/client";
import { SkeletonDashboardStats, SkeletonList } from "../../components/common/Skeleton.jsx";
import EventCard from "../../components/common/EventCard.jsx";
import useFavorites from "../../hooks/useFavorites.js";

export default function AttendeeDashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [recommended, setRecommended] = useState([]);
  const { favoriteIds, toggleFavorite } = useFavorites();

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setError("");
      try {
        const [dashboardResponse, recommendedResponse] = await Promise.all([
          api.get("/users/dashboard"),
          api.get("/events/recommendations/my"),
        ]);
        setData(dashboardResponse.data);
        setRecommended(recommendedResponse.data);
      } catch (err) {
        setError(err.response?.data?.message || "Unable to load dashboard.");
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
            <span className="eyebrow">Attendee home</span>
            <h1>Your Event Dashboard</h1>
          </div>
        </div>
        <SkeletonDashboardStats />
        <SkeletonList rows={4} />
      </section>
    );
  }

  if (error || !data) {
    return (
      <section className="panel empty-state">
        <h3>Dashboard unavailable</h3>
        <p>{error || "Unable to load dashboard data."}</p>
      </section>
    );
  }

  return (
    <section className="stack">
      <div className="events-shell panel">
        <div className="events-shell__copy">
          <span className="eyebrow">Attendee home</span>
          <h1>Your Event Dashboard</h1>
          <p>
            See what&apos;s coming up, keep favorite events close, and jump back into
            your tickets fast.
          </p>
        </div>
        <div className="events-shell__stats">
          <div>
            <strong>{data.upcomingBookings.length}</strong>
            <span>Upcoming bookings</span>
          </div>
          <div>
            <strong>{data.favorites.length}</strong>
            <span>Favorites</span>
          </div>
          <div>
            <strong>{data.notifications.length}</strong>
            <span>Recent updates</span>
          </div>
        </div>
      </div>

      <section className="stack">
        <div className="section-heading">
          <div>
            <h2>Quick Actions</h2>
            <p>Move through the attendee flow without digging through the navigation.</p>
          </div>
        </div>
        <div className="quick-links-grid">
          <Link className="panel quick-link" to="/events">
            Discover events
          </Link>
          <Link className="panel quick-link" to="/bookings">
            Review bookings
          </Link>
          <Link className="panel quick-link" to="/notifications">
            Check updates
          </Link>
        </div>
      </section>

      <section className="stack">
        <div className="section-heading">
          <div>
            <h2>Upcoming Bookings</h2>
            <p>Quick glance at your next confirmed events.</p>
          </div>
          <Link className="button button--ghost" to="/my-tickets">
            Open Tickets
          </Link>
        </div>
        <div className="mini-card-grid">
          {data.upcomingBookings.map((ticket) => (
            <div className="panel mini-booking-card" key={ticket._id}>
              <span className="pill">{ticket.ticketTypeId?.typeName}</span>
              <h3>{ticket.eventId?.eventName}</h3>
              <p>{new Date(ticket.eventId?.eventDate).toLocaleString()}</p>
              <small>{ticket.eventId?.location}</small>
            </div>
          ))}
          {!data.upcomingBookings.length && (
            <div className="panel empty-state">
              <h3>No upcoming bookings</h3>
              <p>Save a few events and book the ones that fit your plans.</p>
            </div>
          )}
        </div>
      </section>

      <section className="stack">
        <div className="section-heading">
          <div>
            <h2>My Favorites</h2>
            <p>Your saved picks, ready when you want to compare or book.</p>
          </div>
          <Link className="button button--ghost" to="/favorites">
            My Favorites
          </Link>
        </div>
        <div className="event-grid">
          {data.favorites.map((favorite) => (
            <EventCard
              event={favorite.eventId}
              isFavorite={favoriteIds.has(favorite.eventId?._id)}
              key={favorite._id}
              onToggleFavorite={toggleFavorite}
              variant="compact"
            />
          ))}
          {!data.favorites.length && (
            <div className="panel empty-state">
              <h3>No favorites yet</h3>
              <p>Use the heart button on events to add them to your favorites.</p>
            </div>
          )}
        </div>
      </section>

      <section className="stack">
        <div className="section-heading">
          <div>
            <h2>Latest Notifications</h2>
            <p>Recent event updates tied to your registrations and saved plans.</p>
          </div>
          <Link className="button button--ghost" to="/notifications">
            Open Inbox
          </Link>
        </div>
        <div className="notification-stack">
          {data.notifications.map((notification) => (
            <div className="panel notification-card" key={notification._id}>
              <div className="toolbar">
                <span className="pill">{notification.isRead ? "Read" : "Unread"}</span>
                <small>{new Date(notification.receivedAt).toLocaleString()}</small>
              </div>
              <strong>{notification.notificationId?.eventId?.eventName || "Event update"}</strong>
              <p>{notification.notificationId?.message}</p>
            </div>
          ))}
          {!data.notifications.length && (
            <div className="panel empty-state">
              <h3>No recent notifications</h3>
              <p>Your latest event reminders and changes will appear here.</p>
            </div>
          )}
        </div>
      </section>

      <section className="stack">
        <div className="section-heading">
          <div>
            <h2>Recommended Events</h2>
            <p>Fresh upcoming ideas pulled from the live event dataset.</p>
          </div>
        </div>
        <div className="event-grid">
          {(recommended.length ? recommended : data.recommendedEvents).map((event) => (
            <EventCard
              event={event}
              isFavorite={favoriteIds.has(event._id)}
              key={event._id}
              onToggleFavorite={toggleFavorite}
              variant="compact"
            />
          ))}
        </div>
      </section>
    </section>
  );
}

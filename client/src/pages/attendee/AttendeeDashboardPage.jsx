import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { CalendarDays, Heart, Bell, Ticket, Search, ArrowRight, MapPin, Clock } from "lucide-react";
import api from "../../api/client";
import { SkeletonDashboardStats, SkeletonList } from "../../components/common/Skeleton.jsx";
import EventCard from "../../components/common/EventCard.jsx";
import useFavorites from "../../hooks/useFavorites.js";
import { formatEventDate } from "../../utils/eventHelpers.js";

const QUICK_ACTIONS = [
  { to: "/events",        icon: Search,      label: "Discover Events",  desc: "Browse and filter upcoming events" },
  { to: "/my-tickets",    icon: Ticket,      label: "My Tickets",       desc: "View QR codes and booking status" },
  { to: "/notifications", icon: Bell,        label: "Notifications",    desc: "Check event updates and reminders" },
  { to: "/favorites",     icon: Heart,       label: "My Favorites",     desc: "Events you've saved to revisit" },
];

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
        const [dashRes, recRes] = await Promise.all([
          api.get("/users/dashboard"),
          api.get("/events/recommendations/my"),
        ]);
        setData(dashRes.data);
        setRecommended(recRes.data);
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
            <h1>Your Dashboard</h1>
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
    <section className="stack fade-in">
      {/* Header */}
      <div className="events-shell panel">
        <div className="events-shell__copy">
          <span className="eyebrow">Attendee home</span>
          <h1>Your Dashboard</h1>
          <p>See what's coming up, keep favorites close, and manage your tickets.</p>
        </div>
        <div className="events-shell__stats">
          <div>
            <strong>{data.upcomingBookings.length}</strong>
            <span>Upcoming</span>
          </div>
          <div>
            <strong>{data.favorites.length}</strong>
            <span>Favorites</span>
          </div>
          <div>
            <strong>{data.notifications.filter((n) => !n.isRead).length}</strong>
            <span>Unread alerts</span>
          </div>
        </div>
      </div>

      {/* Quick actions */}
      <div className="section-heading">
        <div><h2>Quick Actions</h2></div>
      </div>
      <div className="dash-quick-grid">
        {QUICK_ACTIONS.map(({ to, icon: Icon, label, desc }) => (
          <Link className="dash-quick-card panel" to={to} key={to}>
            <div className="dash-quick-card__icon">
              <Icon size={22} />
            </div>
            <div>
              <strong>{label}</strong>
              <p>{desc}</p>
            </div>
            <ArrowRight size={16} className="dash-quick-card__arrow" />
          </Link>
        ))}
      </div>

      {/* Upcoming bookings */}
      <div className="section-heading">
        <div>
          <h2>Upcoming Bookings</h2>
          <p>Your next confirmed events.</p>
        </div>
        <Link className="button button--ghost" to="/my-tickets">
          All Tickets <ArrowRight size={14} />
        </Link>
      </div>
      {data.upcomingBookings.length === 0 ? (
        <div className="panel empty-state" style={{ padding: "2rem" }}>
          <CalendarDays size={36} style={{ color: "var(--brand)", marginBottom: "0.5rem" }} />
          <p>No upcoming bookings. Browse events and book one!</p>
          <Link className="button button--ghost" to="/events" style={{ marginTop: "0.75rem" }}>
            Browse Events
          </Link>
        </div>
      ) : (
        <div className="dash-booking-grid">
          {data.upcomingBookings.map((ticket) => (
            <div className="dash-booking-card panel" key={ticket._id}>
              <span className="pill pill--sm">{ticket.ticketTypeId?.typeName}</span>
              <h3 className="dash-booking-card__name">{ticket.eventId?.eventName}</h3>
              <div className="dash-booking-card__meta">
                <span><CalendarDays size={12} /> {formatEventDate(ticket.eventId?.eventDate)}</span>
                <span><MapPin size={12} /> {ticket.eventId?.location}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Favorites */}
      {data.favorites.length > 0 && (
        <>
          <div className="section-heading">
            <div>
              <h2>My Favorites</h2>
              <p>Saved picks ready to book.</p>
            </div>
            <Link className="button button--ghost" to="/favorites">
              View All <ArrowRight size={14} />
            </Link>
          </div>
          <div className="event-grid">
            {data.favorites.map((fav) => (
              <EventCard
                event={fav.eventId}
                isFavorite={favoriteIds.has(fav.eventId?._id)}
                key={fav._id}
                onToggleFavorite={toggleFavorite}
                variant="compact"
              />
            ))}
          </div>
        </>
      )}

      {/* Latest notifications */}
      {data.notifications.length > 0 && (
        <>
          <div className="section-heading">
            <div>
              <h2>Latest Notifications</h2>
              <p>Recent updates from your events.</p>
            </div>
            <Link className="button button--ghost" to="/notifications">
              Open Inbox <ArrowRight size={14} />
            </Link>
          </div>
          <div className="notif-list notif-list--compact">
            {data.notifications.slice(0, 3).map((n) => (
              <div
                className={`notif-card panel ${n.isRead ? "notif-card--read" : "notif-card--unread"}`}
                key={n._id}
              >
                <div className="notif-card__accent" />
                <div className="notif-card__body">
                  <div className="notif-card__top">
                    <h3 className="notif-card__title">
                      {n.notificationId?.eventId?.eventName || "Event Update"}
                    </h3>
                    <span className="notif-card__date">
                      <Clock size={11} />
                      {new Date(n.receivedAt).toLocaleDateString()}
                    </span>
                  </div>
                  <p className="notif-card__message">{n.notificationId?.message}</p>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {/* Recommended events */}
      <div className="section-heading">
        <div>
          <h2>Recommended for You</h2>
          <p>Fresh upcoming events you might enjoy.</p>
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
  );
}

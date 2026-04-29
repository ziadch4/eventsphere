import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../../api/client";
import EventCard from "../../components/common/EventCard.jsx";
import LoadingSpinner from "../../components/common/LoadingSpinner.jsx";
import useFavorites from "../../hooks/useFavorites.js";

export default function SavedEventsPage() {
  const [favorites, setFavorites] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const { favoriteIds, toggleFavorite } = useFavorites();

  const loadFavorites = async () => {
    setLoading(true);
    setError("");
    try {
      const { data } = await api.get("/favorites");
      setFavorites(data);
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to load saved events.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadFavorites();
  }, []);

  const handleToggleFavorite = async (eventId) => {
    await toggleFavorite(eventId);
    loadFavorites();
  };

  if (loading) return <LoadingSpinner label="Loading saved events..." />;

  return (
    <section className="stack">
      <div className="events-shell panel">
        <div className="events-shell__copy">
          <span className="eyebrow">Favorites</span>
          <h1>Saved Events</h1>
          <p>Your shortlist of events to compare, revisit, and book when the timing feels right.</p>
        </div>
        <div className="events-shell__stats">
          <div>
            <strong>{favorites.length}</strong>
            <span>Saved events</span>
          </div>
          <div>
            <strong>{favorites.filter((item) => item.eventId?.featured).length}</strong>
            <span>Featured picks</span>
          </div>
          <div>
            <strong>{favorites.filter((item) => item.eventId?.status === "upcoming").length}</strong>
            <span>Upcoming</span>
          </div>
        </div>
      </div>

      {error ? (
        <div className="panel empty-state">
          <h3>Unable to load saved events</h3>
          <p>{error}</p>
        </div>
      ) : favorites.length ? (
        <div className="event-grid">
          {favorites.map((favorite) => (
            <EventCard
              event={favorite.eventId}
              isFavorite={favoriteIds.has(favorite.eventId?._id)}
              key={favorite._id}
              onToggleFavorite={handleToggleFavorite}
            />
          ))}
        </div>
      ) : (
        <div className="panel empty-state">
          <h3>No saved events yet</h3>
          <p>Use the heart icon on event cards to build your shortlist.</p>
          <Link className="button button--ghost" to="/events">
            Browse Events
          </Link>
        </div>
      )}
    </section>
  );
}

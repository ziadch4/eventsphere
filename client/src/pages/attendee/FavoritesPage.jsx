import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Heart } from "lucide-react";
import api from "../../api/client";
import EventCard from "../../components/common/EventCard.jsx";
import LoadingSpinner from "../../components/common/LoadingSpinner.jsx";
import useFavorites from "../../hooks/useFavorites.js";

export default function FavoritesPage() {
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
      setError(requestError.response?.data?.message || "Unable to load favorites.");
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

  if (loading) return <LoadingSpinner label="Loading your favorites..." />;

  return (
    <section className="stack">
      <div className="events-shell panel">
        <div className="events-shell__copy">
          <span className="eyebrow">My Favorites</span>
          <h1>
            <Heart size={28} style={{ display: "inline", marginRight: 8, verticalAlign: "middle" }} />
            Favorites
          </h1>
          <p>Your shortlist of events to revisit, compare, and book when the timing is right.</p>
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
          <h3>Unable to load favorites</h3>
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
          <div className="empty-state__icon">
            <Heart size={48} />
          </div>
          <h3>No favorites yet</h3>
          <p>Tap the heart icon on any event card to add it to your favorites.</p>
          <Link className="button" to="/events">
            Browse Events
          </Link>
        </div>
      )}
    </section>
  );
}

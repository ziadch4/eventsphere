import { useEffect, useState } from "react";
import api from "../api/client";
import { useAuth } from "../context/AuthContext.jsx";

export default function useFavorites() {
  const { user } = useAuth();
  const [favoriteIds, setFavoriteIds] = useState(new Set());

  useEffect(() => {
    const loadFavorites = async () => {
      if (!user) {
        setFavoriteIds(new Set());
        return;
      }

      try {
        const { data } = await api.get("/favorites");
        setFavoriteIds(new Set(data.map((favorite) => favorite.eventId?._id)));
      } catch (_error) {
        setFavoriteIds(new Set());
      }
    };

    loadFavorites();
  }, [user]);

  const toggleFavorite = async (eventId) => {
    if (!user) {
      return { isFavorite: false, message: "Log in to save favorites" };
    }

    const { data } = await api.post("/favorites/toggle", { eventId });
    setFavoriteIds((current) => {
      const next = new Set(current);
      if (data.isFavorite) {
        next.add(eventId);
      } else {
        next.delete(eventId);
      }
      return next;
    });
    return data;
  };

  return {
    favoriteIds,
    toggleFavorite,
  };
}

import { useEffect, useState } from "react";
import api from "../api/client";
import { useAuth } from "../context/AuthContext.jsx";

export default function useNotificationSummary() {
  const { user } = useAuth();
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    const load = async () => {
      if (!user) {
        setUnreadCount(0);
        return;
      }

      try {
        const { data } = await api.get("/notifications/summary");
        setUnreadCount(data.unreadCount || 0);
      } catch (_error) {
        setUnreadCount(0);
      }
    };

    load();
  }, [user]);

  return { unreadCount, setUnreadCount };
}

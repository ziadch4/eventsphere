import { useEffect, useState } from "react";
import api from "../../api/client";
import LoadingSpinner from "../../components/common/LoadingSpinner.jsx";

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await api.get("/notifications/my");
      setNotifications(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const markAsRead = async (id) => {
    await api.patch(`/notifications/${id}`, { isRead: true });
    load();
  };

  const markAsUnread = async (id) => {
    await api.patch(`/notifications/${id}`, { isRead: false });
    load();
  };

  if (loading) return <LoadingSpinner label="Loading notifications..." />;

  return (
    <section className="stack">
      <div className="events-shell panel">
        <div className="events-shell__copy">
          <span className="eyebrow">Inbox</span>
          <h1>Notifications</h1>
          <p>See event reminders, schedule updates, and organizer messages linked to your registrations.</p>
        </div>
        <div className="events-shell__stats">
          <div>
            <strong>{notifications.length}</strong>
            <span>Total alerts</span>
          </div>
          <div>
            <strong>{notifications.filter((item) => !item.isRead).length}</strong>
            <span>Unread</span>
          </div>
          <div>
            <strong>{new Set(notifications.map((item) => item.notificationId?.eventId?._id)).size}</strong>
            <span>Events covered</span>
          </div>
        </div>
      </div>

      {notifications.length ? (
        <div className="notification-stack">
          {notifications.map((item) => (
            <div className={`panel notification-card ${item.isRead ? "" : "panel--highlight"}`} key={item._id}>
              <div className="toolbar">
                <span className="pill">{item.isRead ? "Read" : "Unread"}</span>
                <small>{new Date(item.receivedAt).toLocaleString()}</small>
              </div>
              <h3>{item.notificationId?.eventId?.eventName || "Event Update"}</h3>
              <p>{item.notificationId?.message}</p>
              {!item.isRead && (
                <div className="spacer-top">
                  <button className="button button--ghost" onClick={() => markAsRead(item._id)}>
                    Mark as read
                  </button>
                </div>
              )}
              {item.isRead && (
                <div className="spacer-top">
                  <button className="button button--ghost" onClick={() => markAsUnread(item._id)}>
                    Mark as unread
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      ) : (
        <div className="panel empty-state">
          <h3>No notifications yet</h3>
          <p>Once you register for events, reminders and organizer updates will appear here.</p>
        </div>
      )}
    </section>
  );
}

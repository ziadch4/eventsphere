import { useEffect, useState } from "react";
import { Bell, BellOff, CalendarDays, Check, RotateCcw } from "lucide-react";
import api from "../../api/client";
import { SkeletonList } from "../../components/common/Skeleton.jsx";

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

  useEffect(() => { load(); }, []);

  const markAsRead   = async (id) => { await api.patch(`/notifications/${id}`, { isRead: true });  load(); };
  const markAsUnread = async (id) => { await api.patch(`/notifications/${id}`, { isRead: false }); load(); };

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  if (loading) {
    return (
      <section className="stack">
        <div className="events-shell panel">
          <div className="events-shell__copy">
            <span className="eyebrow">Inbox</span>
            <h1>Notifications</h1>
          </div>
        </div>
        <SkeletonList rows={5} />
      </section>
    );
  }

  return (
    <section className="stack fade-in">
      {/* Header */}
      <div className="events-shell panel">
        <div className="events-shell__copy">
          <span className="eyebrow">Inbox</span>
          <h1>
            <Bell size={26} style={{ display: "inline", marginRight: 8, verticalAlign: "middle" }} />
            Notifications
          </h1>
          <p>Event reminders, schedule updates, and organizer messages linked to your registrations.</p>
        </div>
        <div className="events-shell__stats">
          <div><strong>{notifications.length}</strong><span>Total</span></div>
          <div><strong style={{ color: unreadCount > 0 ? "var(--brand)" : "inherit" }}>{unreadCount}</strong><span>Unread</span></div>
          <div>
            <strong>{new Set(notifications.map((n) => n.notificationId?.eventId?._id).filter(Boolean)).size}</strong>
            <span>Events</span>
          </div>
        </div>
      </div>

      {notifications.length === 0 ? (
        <div className="panel empty-state">
          <div className="empty-state__icon-wrap" style={{ background: "rgba(13,148,136,0.08)", borderRadius: "50%", width: 72, height: 72, display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 1rem" }}>
            <BellOff size={32} style={{ color: "var(--brand)" }} />
          </div>
          <h3>No notifications yet</h3>
          <p>Once you register for events, reminders and organizer updates will appear here.</p>
        </div>
      ) : (
        <div className="notif-list">
          {notifications.map((item) => (
            <div
              className={`notif-card panel ${item.isRead ? "notif-card--read" : "notif-card--unread"}`}
              key={item._id}
            >
              <div className="notif-card__accent" />
              <div className="notif-card__body">
                <div className="notif-card__top">
                  <h3 className="notif-card__title">
                    {item.notificationId?.eventId?.eventName || "Event Update"}
                  </h3>
                  <div className="notif-card__meta">
                    {!item.isRead && <span className="notif-dot" />}
                    <span className="notif-card__date">
                      <CalendarDays size={11} />
                      {new Date(item.receivedAt).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })}
                    </span>
                  </div>
                </div>
                <p className="notif-card__message">{item.notificationId?.message}</p>
                <div className="notif-card__actions">
                  {!item.isRead ? (
                    <button className="button button--ghost button--sm" onClick={() => markAsRead(item._id)} type="button">
                      <Check size={13} /> Mark as read
                    </button>
                  ) : (
                    <button className="button button--ghost button--sm" onClick={() => markAsUnread(item._id)} type="button">
                      <RotateCcw size={13} /> Mark as unread
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

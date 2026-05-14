import { Link } from "react-router-dom";
import { Compass, Home, CalendarDays } from "lucide-react";

export default function NotFoundPage() {
  return (
    <div className="not-found-shell">
      <div className="not-found-card">
        <div className="not-found-code">404</div>
        <h1 className="not-found-title">Page not found</h1>
        <p className="not-found-desc">
          The page you're looking for doesn't exist or may have been moved.
          Let's get you back on track.
        </p>
        <div className="not-found-actions">
          <Link className="button" to="/">
            <Home size={16} />
            Go Home
          </Link>
          <Link className="button button--ghost" to="/events">
            <CalendarDays size={16} />
            Browse Events
          </Link>
        </div>
        <div className="not-found-hint">
          <Compass size={14} />
          <span>Lost? Try searching for an event or log in to your dashboard.</span>
        </div>
      </div>
    </div>
  );
}

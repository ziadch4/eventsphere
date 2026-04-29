import { useEffect, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { Bell, Heart, Home, Layers, LogOut, Menu, Ticket, User, X } from "lucide-react";
import { useAuth } from "../../context/AuthContext.jsx";
import useNotificationSummary from "../../hooks/useNotificationSummary.js";

const navClass = ({ isActive }) => (isActive ? "nav-link nav-link--active" : "nav-link");

export default function Navbar() {
  const { user, logout } = useAuth();
  const { unreadCount } = useNotificationSummary();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  // Close drawer on route change
  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  // Lock body scroll when drawer open
  useEffect(() => {
    document.body.style.overflow = mobileOpen ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [mobileOpen]);

  const handleLogout = async () => {
    await logout();
    navigate("/");
  };

  const isAttendee = user?.role === "attendee";
  const isOrganization = user?.role === "organization";
  const isHost = user?.role === "host";
  const isAdmin = user?.role === "admin";

  const navLinks = (
    <>
      <NavLink className={navClass} to="/" onClick={() => setMobileOpen(false)}>Home</NavLink>
      <NavLink className={navClass} to="/events" onClick={() => setMobileOpen(false)}>Events</NavLink>

      {isAttendee && (
        <>
          <NavLink className={navClass} to="/dashboard" onClick={() => setMobileOpen(false)}>Dashboard</NavLink>
          <NavLink className={navClass} to="/my-tickets" onClick={() => setMobileOpen(false)}>
            <Ticket size={14} style={{ display: "inline", marginRight: 4 }} />
            My Tickets
          </NavLink>
          <NavLink className={navClass} to="/favorites" onClick={() => setMobileOpen(false)}>
            <Heart size={14} style={{ display: "inline", marginRight: 4 }} />
            Favorites
          </NavLink>
          <NavLink className={navClass} to="/bookings" onClick={() => setMobileOpen(false)}>Bookings</NavLink>
        </>
      )}

      {isOrganization && (
        <>
          <NavLink className={navClass} to="/organizer/dashboard" onClick={() => setMobileOpen(false)}>
            <Layers size={14} style={{ display: "inline", marginRight: 4 }} />
            Dashboard
          </NavLink>
          <NavLink className={navClass} to="/organizer/events/new" onClick={() => setMobileOpen(false)}>Create Event</NavLink>
        </>
      )}

      {isHost && (
        <NavLink className={navClass} to="/host/dashboard" onClick={() => setMobileOpen(false)}>Host Dashboard</NavLink>
      )}

      {isAdmin && (
        <NavLink className={navClass} to="/admin" onClick={() => setMobileOpen(false)}>Admin Panel</NavLink>
      )}
    </>
  );

  return (
    <>
      <header className="navbar">
        <Link className="brand" to="/">
          <span className="brand__dot" />
          EventSphere
        </Link>

        <nav className="nav-links nav-links--desktop">
          {navLinks}
        </nav>

        <div className="nav-actions">
          {user ? (
            <>
              {(isAttendee || isHost) && (
                <NavLink className={navClass} to="/notifications">
                  <Bell size={16} />
                  {unreadCount ? <span className="nav-badge">{unreadCount}</span> : null}
                </NavLink>
              )}
              <NavLink className={`${navClass({ isActive: false })} nav-user`} to="/profile">
                <div className="nav-avatar">{user.firstName?.[0]?.toUpperCase()}</div>
                <span className="nav-username">{user.firstName}</span>
              </NavLink>
              <button className="button button--ghost button--sm nav-logout" onClick={handleLogout} type="button">
                <LogOut size={14} />
                <span>Logout</span>
              </button>
            </>
          ) : (
            <>
              <Link className="button button--ghost button--sm" to="/login">Login</Link>
              <Link className="button button--sm" to="/signup">Sign Up</Link>
            </>
          )}

          <button
            className="nav-hamburger"
            onClick={() => setMobileOpen((o) => !o)}
            type="button"
            aria-label="Toggle menu"
          >
            {mobileOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </header>

      {/* Mobile drawer overlay */}
      {mobileOpen && (
        <div className="nav-overlay" onClick={() => setMobileOpen(false)} />
      )}

      {/* Mobile drawer */}
      <nav className={`nav-drawer ${mobileOpen ? "nav-drawer--open" : ""}`}>
        <div className="nav-drawer__header">
          <Link className="brand" to="/" onClick={() => setMobileOpen(false)}>
            <span className="brand__dot" />
            EventSphere
          </Link>
          <button className="nav-hamburger" onClick={() => setMobileOpen(false)} type="button">
            <X size={22} />
          </button>
        </div>

        <div className="nav-drawer__links">
          {navLinks}
        </div>

        {user && (
          <div className="nav-drawer__footer">
            <div className="nav-drawer__user">
              <div className="nav-avatar nav-avatar--lg">{user.firstName?.[0]?.toUpperCase()}</div>
              <div>
                <strong>{user.firstName} {user.lastName}</strong>
                <small>{user.email}</small>
              </div>
            </div>
            <button className="button button--ghost button--full" onClick={handleLogout} type="button">
              <LogOut size={14} />
              Logout
            </button>
          </div>
        )}
      </nav>
    </>
  );
}

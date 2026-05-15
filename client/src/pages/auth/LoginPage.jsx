import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext.jsx";

const ROLE_OPTIONS = [
  { value: "attendee", label: "Attendee", description: "Browse events and buy tickets" },
  { value: "organization", label: "Organization", description: "Create and manage events" },
  { value: "host", label: "Host", description: "Check-in attendees via QR scan" },
  { value: "admin", label: "Admin", description: "Platform administration" },
];

const ROLE_REDIRECTS = {
  organization: "/organizer/dashboard",
  host: "/host/dashboard",
  admin: "/admin",
  attendee: "/dashboard",
};

const FEATURES = [
  { icon: "🎟️", text: "Book tickets with instant confirmation" },
  { icon: "📱", text: "QR-code check-in at the door" },
  { icon: "📊", text: "Real-time analytics for organizers" },
  { icon: "🔐", text: "Role-based access for every user type" },
];

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login, loading } = useAuth();
  const [form, setForm] = useState({ email: "", password: "", expectedRole: "attendee" });
  const [error, setError] = useState("");

  const onSubmit = async (e) => {
    e.preventDefault();
    setError("");
    try {
      const result = await login(form);
      const destination =
        location.state?.from || ROLE_REDIRECTS[result.user.role] || "/dashboard";
      navigate(destination);
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Login failed. Please check your credentials.");
    }
  };

  return (
    <div className="login-shell">
      <div className="login-split">
        {/* ── Left branding panel ─────────────────── */}
        <div className="login-split__left">
          <div className="login-brand">
            <span className="login-brand__dot" />
            <span className="login-brand__name">EventSphere</span>
          </div>

          <div className="login-hero">
            <h2 className="login-hero__title">
              Discover, book, and manage events — all in one place.
            </h2>
            <p className="login-hero__sub">
              EventSphere connects attendees, organizers, and hosts on a single platform with end-to-end event management.
            </p>
            <ul className="login-features">
              {FEATURES.map((f) => (
                <li className="login-feature" key={f.text}>
                  <span className="login-feature__icon">{f.icon}</span>
                  <span>{f.text}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="login-trust">
            EventSphere — Event Management Platform
          </div>
        </div>

        {/* ── Right form panel ────────────────────── */}
        <div className="login-split__right">
          <div className="login-card__header">
            <h1>Welcome back</h1>
            <p>Sign in to your account to continue.</p>
          </div>

          <form className="login-form" onSubmit={onSubmit}>
            <div className="form-field">
              <label className="form-label">Email address</label>
              <input
                className="form-input"
                type="email"
                placeholder="you@example.com"
                value={form.email}
                onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                required
                autoComplete="email"
              />
            </div>

            <div className="form-field">
              <label className="form-label">Password</label>
              <input
                className="form-input"
                type="password"
                placeholder="Enter your password"
                value={form.password}
                onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
                required
                autoComplete="current-password"
              />
            </div>

            <div className="form-field login-role-section">
              <label className="form-label">Sign in as</label>
              <div className="role-picker">
                {ROLE_OPTIONS.map((role) => (
                  <label
                    key={role.value}
                    className={`role-option ${form.expectedRole === role.value ? "role-option--active" : ""}`}
                    style={{ flexDirection: "row", alignItems: "baseline", flexWrap: "wrap", gap: "0.3rem" }}
                  >
                    <input
                      type="radio"
                      name="expectedRole"
                      value={role.value}
                      checked={form.expectedRole === role.value}
                      onChange={(e) => setForm((f) => ({ ...f, expectedRole: e.target.value }))}
                      className="sr-only"
                    />
                    <span className="role-option__label">{role.label}:</span>
                    <span className="role-option__desc">{role.description}</span>
                  </label>
                ))}
              </div>
            </div>

            {error && (
              <div className="alert alert--error">
                <p>{error}</p>
              </div>
            )}

            <button className="button button--full" type="submit" disabled={loading}>
              {loading ? "Signing in…" : "Sign In"}
            </button>
          </form>

          <div className="login-card__footer">
            <p>Don&apos;t have an account? <Link to="/signup">Create one for free</Link></p>
            <p>Want to list events? <Link to="/register-organization">Register as an organization</Link></p>
            <p><Link to="/forgot-password">Forgot your password?</Link></p>
          </div>
        </div>
      </div>
    </div>
  );
}

import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext.jsx";

const BENEFITS = [
  { icon: "🎟️", text: "Book tickets with instant confirmation" },
  { icon: "❤️", text: "Save favorites and track what's next" },
  { icon: "🔔", text: "Get notified about event updates" },
  { icon: "📲", text: "QR-code check-in at the door" },
];

export default function SignupPage() {
  const navigate = useNavigate();
  const { register, loading } = useAuth();
  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    email: "",
    password: "",
    phoneNumber: "",
  });
  const [error, setError] = useState("");

  const onSubmit = async (event) => {
    event.preventDefault();
    try {
      setError("");
      await register(form);
      navigate("/events");
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Registration failed");
    }
  };

  const update = (field) => (e) =>
    setForm((f) => ({ ...f, [field]: e.target.value }));

  return (
    <div className="login-shell signup-shell">
      <div className="login-split signup-split">

        {/* ── Left branding panel ───────────────────── */}
        <div className="login-split__left">
          <div className="login-brand">
            <span className="login-brand__dot" />
            <span className="login-brand__name">EventSphere</span>
          </div>

          <div className="login-hero">
            <h2 className="login-hero__title">
              Start your event journey today.
            </h2>
            <p className="login-hero__sub">
              Create a free account and unlock access to thousands of live events
              — book tickets, save favorites, and never miss a moment.
            </p>
            <ul className="login-features">
              {BENEFITS.map((b) => (
                <li className="login-feature" key={b.text}>
                  <span className="login-feature__icon">{b.icon}</span>
                  <span>{b.text}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="login-trust">
            EventSphere — Event Management Platform
          </div>
        </div>

        {/* ── Right form panel ──────────────────────── */}
        <div className="login-split__right signup-right">
          <div className="login-card__header">
            <h1>Create your account</h1>
            <p>Free to join. Takes less than a minute.</p>
          </div>

          <form className="login-form" onSubmit={onSubmit}>

            {/* Name row — side by side */}
            <div className="signup-name-row">
              <div className="form-field">
                <label className="form-label">First name</label>
                <input
                  className="form-input"
                  placeholder="Jane"
                  value={form.firstName}
                  onChange={update("firstName")}
                  required
                  autoComplete="given-name"
                />
              </div>
              <div className="form-field">
                <label className="form-label">Last name</label>
                <input
                  className="form-input"
                  placeholder="Smith"
                  value={form.lastName}
                  onChange={update("lastName")}
                  required
                  autoComplete="family-name"
                />
              </div>
            </div>

            <div className="form-field">
              <label className="form-label">Email address</label>
              <input
                className="form-input"
                type="email"
                placeholder="you@example.com"
                value={form.email}
                onChange={update("email")}
                required
                autoComplete="email"
              />
            </div>

            <div className="form-field">
              <label className="form-label">Password</label>
              <input
                className="form-input"
                type="password"
                placeholder="Create a strong password"
                value={form.password}
                onChange={update("password")}
                required
                autoComplete="new-password"
              />
            </div>

            <div className="form-field">
              <label className="form-label">Phone number</label>
              <input
                className="form-input"
                type="tel"
                placeholder="+1 (555) 000-0000"
                value={form.phoneNumber}
                onChange={update("phoneNumber")}
                required
                autoComplete="tel"
              />
            </div>

            {error && (
              <div className="alert alert--error">
                <p>{error}</p>
              </div>
            )}

            <button
              className="button button--full"
              type="submit"
              disabled={loading}
            >
              {loading ? "Creating account…" : "Create Account"}
            </button>
          </form>

          <div className="login-card__footer">
            <p>
              Already have an account?{" "}
              <Link to="/login">Sign in</Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

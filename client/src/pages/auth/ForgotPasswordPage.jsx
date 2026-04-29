import { useState } from "react";
import { Link } from "react-router-dom";
import api from "../../api/client";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState("idle"); // idle | loading | done
  const [demoToken, setDemoToken] = useState("");
  const [error, setError] = useState("");

  const onSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setStatus("loading");
    try {
      const { data } = await api.post("/auth/forgot-password", { email });
      setDemoToken(data.demoResetToken || "");
      setStatus("done");
    } catch (err) {
      setError(err.response?.data?.message || "Something went wrong. Please try again.");
      setStatus("idle");
    }
  };

  return (
    <div className="auth-shell">
      <div className="auth-card">
        <div className="auth-card__header">
          <h1>Reset your password</h1>
          <p className="text-muted">
            Enter your email and we&apos;ll send you a reset link.
          </p>
        </div>

        {status === "done" ? (
          <div className="stack-sm">
            <div className="alert alert--success">
              <p>If an account with that email exists, a reset link has been sent.</p>
            </div>
            {demoToken && (
              <div className="panel" style={{ background: "#fefce8", border: "1px solid #fde68a" }}>
                <small style={{ color: "#92400e", display: "block", marginBottom: "0.4rem", fontWeight: 700 }}>
                  Demo mode — SMTP not configured
                </small>
                <small style={{ color: "#78350f", wordBreak: "break-all" }}>
                  Use this token on the reset page: <strong>{demoToken}</strong>
                </small>
                <div style={{ marginTop: "0.75rem" }}>
                  <Link
                    className="button button--sm"
                    to={`/reset-password?token=${demoToken}`}
                  >
                    Go to Reset Page
                  </Link>
                </div>
              </div>
            )}
            <Link className="button button--ghost" to="/login">
              Back to Sign In
            </Link>
          </div>
        ) : (
          <form onSubmit={onSubmit} className="login-form">
            <div className="form-field">
              <label className="form-label">Email address</label>
              <input
                className="form-input"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="email"
              />
            </div>

            {error && (
              <div className="alert alert--error">
                <p>{error}</p>
              </div>
            )}

            <button className="button button--full" type="submit" disabled={status === "loading"}>
              {status === "loading" ? "Sending…" : "Send Reset Link"}
            </button>

            <div style={{ textAlign: "center", fontSize: "0.875rem", color: "var(--muted)" }}>
              <Link to="/login" style={{ color: "var(--brand-dark)", fontWeight: 700 }}>
                Back to Sign In
              </Link>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

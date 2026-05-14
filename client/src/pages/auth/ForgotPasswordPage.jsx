import { useState } from "react";
import { Link } from "react-router-dom";
import { Mail, ArrowLeft, CheckCircle, FlaskConical } from "lucide-react";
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
            <div className="alert alert--success" style={{ alignItems: "flex-start", gap: "0.6rem" }}>
              <CheckCircle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
              <p>If an account with that email exists, a reset link has been sent.</p>
            </div>
            {demoToken && (
              <div className="demo-token-box">
                <div className="demo-token-box__header">
                  <FlaskConical size={15} />
                  Demo mode — SMTP not configured
                </div>
                <p className="demo-token-box__desc">
                  Use this token on the reset page:
                </p>
                <code className="demo-token-box__code">{demoToken}</code>
                <Link className="button button--sm" to={`/reset-password?token=${demoToken}`}>
                  Go to Reset Page →
                </Link>
              </div>
            )}
            <Link className="button button--ghost button--full" to="/login">
              <ArrowLeft size={14} /> Back to Sign In
            </Link>
          </div>
        ) : (
          <form onSubmit={onSubmit} className="login-form">
            <div className="form-field">
              <label className="form-label">Email address</label>
              <div className="input-icon-wrap">
                <Mail size={16} className="input-icon" />
                <input
                  className="form-input form-input--icon"
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  autoComplete="email"
                />
              </div>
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
                <ArrowLeft size={13} style={{ display: "inline", verticalAlign: "middle", marginRight: 4 }} />
                Back to Sign In
              </Link>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

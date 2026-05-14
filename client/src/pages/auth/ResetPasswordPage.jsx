import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Lock, CheckCircle, AlertCircle } from "lucide-react";
import api from "../../api/client";

export default function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [form, setForm] = useState({ password: "", confirm: "" });
  const [status, setStatus] = useState("idle"); // idle | loading | done
  const [error, setError] = useState("");

  const token = searchParams.get("token") || "";

  const onSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (form.password !== form.confirm) {
      setError("Passwords do not match.");
      return;
    }
    if (form.password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    setStatus("loading");
    try {
      await api.post("/auth/reset-password", { token, password: form.password });
      setStatus("done");
      setTimeout(() => navigate("/login"), 2500);
    } catch (err) {
      setError(err.response?.data?.message || "Reset failed. The link may have expired.");
      setStatus("idle");
    }
  };

  if (!token) {
    return (
      <div className="auth-shell">
        <div className="auth-card">
          <div className="alert alert--error" style={{ alignItems: "flex-start", gap: "0.6rem" }}>
            <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
            <p>Invalid or missing reset token. Please request a new reset link.</p>
          </div>
          <Link className="button button--ghost button--full" to="/forgot-password" style={{ marginTop: "1rem" }}>
            Request New Link
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="auth-shell">
      <div className="auth-card">
        <div className="auth-card__header">
          <h1>Set new password</h1>
          <p className="text-muted">Choose a strong password for your account.</p>
        </div>

        {status === "done" ? (
          <div className="stack-sm">
            <div className="alert alert--success" style={{ alignItems: "flex-start", gap: "0.6rem" }}>
              <CheckCircle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
              <p>Password reset successfully. Redirecting to sign in…</p>
            </div>
            <Link className="button button--ghost button--full" to="/login">
              Sign In Now
            </Link>
          </div>
        ) : (
          <form onSubmit={onSubmit} className="login-form">
            <div className="form-field">
              <label className="form-label">New password</label>
              <div className="input-icon-wrap">
                <Lock size={16} className="input-icon" />
                <input
                  className="form-input form-input--icon"
                  type="password"
                  placeholder="At least 8 characters"
                  value={form.password}
                  onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
                  required
                  autoComplete="new-password"
                />
              </div>
            </div>

            <div className="form-field">
              <label className="form-label">Confirm new password</label>
              <div className="input-icon-wrap">
                <Lock size={16} className="input-icon" />
                <input
                  className="form-input form-input--icon"
                  type="password"
                  placeholder="Repeat your password"
                  value={form.confirm}
                  onChange={(e) => setForm((f) => ({ ...f, confirm: e.target.value }))}
                  required
                  autoComplete="new-password"
                />
              </div>
            </div>

            {error && (
              <div className="alert alert--error">
                <AlertCircle size={16} />
                <p>{error}</p>
              </div>
            )}

            <button className="button button--full" type="submit" disabled={status === "loading"}>
              {status === "loading" ? "Saving…" : "Reset Password"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

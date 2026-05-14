import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { User, Mail, Phone, Lock, Clock, CheckCircle, XCircle, Building2, AlertCircle, CheckCircle2 } from "lucide-react";
import api from "../../api/client";
import LoadingSpinner from "../../components/common/LoadingSpinner.jsx";
import { useAuth } from "../../context/AuthContext.jsx";

const STATUS_CONFIG = {
  pendingApproval: { label: "Pending Approval", cls: "status-badge--pending", Icon: Clock },
  confirmed:       { label: "Confirmed",         cls: "status-badge--confirmed", Icon: CheckCircle },
  cancelled:       { label: "Cancelled",         cls: "status-badge--cancelled", Icon: XCircle },
  rejected:        { label: "Rejected",          cls: "status-badge--rejected",  Icon: XCircle },
};

export default function ProfilePage() {
  const { user, refreshMe } = useAuth();
  const [data, setData] = useState(null);
  const [profileForm, setProfileForm] = useState({});
  const [passwordForm, setPasswordForm] = useState({ currentPassword: "", newPassword: "" });
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const { data: profileData } = await api.get("/users/profile");
        setData(profileData);
        setProfileForm({
          firstName: profileData.profile.firstName,
          lastName: profileData.profile.lastName,
          email: profileData.profile.email,
          phoneNumber: profileData.profile.phoneNumber,
        });
      } catch (err) {
        setError(err.response?.data?.message || "Unable to load profile.");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const saveProfile = async (e) => {
    e.preventDefault();
    setMessage(""); setError("");
    try {
      await api.put("/users/profile", profileForm);
      await refreshMe();
      setMessage("Profile updated successfully.");
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update profile.");
    }
  };

  const savePassword = async (e) => {
    e.preventDefault();
    setMessage(""); setError("");
    try {
      await api.put("/users/password", passwordForm);
      setPasswordForm({ currentPassword: "", newPassword: "" });
      setMessage("Password updated successfully.");
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update password.");
    }
  };

  if (loading) return <LoadingSpinner label="Loading your profile…" />;

  if (error && !data) {
    return (
      <section className="panel empty-state">
        <AlertCircle size={40} />
        <h3>Profile unavailable</h3>
        <p>{error}</p>
      </section>
    );
  }

  const initials = `${profileForm.firstName?.[0] ?? ""}${profileForm.lastName?.[0] ?? ""}`.toUpperCase();
  const roleLabel = { attendee: "Attendee", organization: "Organizer", host: "Host", admin: "Admin" }[user?.role] ?? user?.role;

  return (
    <section className="stack fade-in">
      {/* ── Page header ── */}
      <div className="profile-hero panel">
        <div className="profile-avatar">{initials || <User size={28} />}</div>
        <div className="profile-hero__copy">
          <span className="eyebrow">{roleLabel} Account</span>
          <h1>{profileForm.firstName} {profileForm.lastName}</h1>
          <p className="text-muted">{profileForm.email}</p>
        </div>
        {user?.role === "attendee" && (
          <Link className="button button--ghost" to="/register-organization">
            <Building2 size={15} /> Become an Organizer
          </Link>
        )}
      </div>

      {/* ── Inline alerts ── */}
      {message && (
        <div className="alert alert--success">
          <CheckCircle2 size={16} /> {message}
        </div>
      )}
      {error && (
        <div className="alert alert--error">
          <AlertCircle size={16} /> {error}
        </div>
      )}

      <div className="two-column">
        {/* Personal info form */}
        <form className="panel form-grid profile-form" onSubmit={saveProfile}>
          <div className="profile-form__heading">
            <User size={18} />
            <h2>Personal Information</h2>
          </div>

          <label className="co-label">
            First Name
            <input
              value={profileForm.firstName || ""}
              onChange={(e) => setProfileForm((p) => ({ ...p, firstName: e.target.value }))}
              placeholder="First name"
            />
          </label>
          <label className="co-label">
            Last Name
            <input
              value={profileForm.lastName || ""}
              onChange={(e) => setProfileForm((p) => ({ ...p, lastName: e.target.value }))}
              placeholder="Last name"
            />
          </label>
          <label className="co-label">
            <span style={{ display: "flex", alignItems: "center", gap: "0.3rem" }}>
              <Mail size={13} /> Email Address
            </span>
            <input
              type="email"
              value={profileForm.email || ""}
              onChange={(e) => setProfileForm((p) => ({ ...p, email: e.target.value }))}
              placeholder="you@example.com"
            />
          </label>
          <label className="co-label">
            <span style={{ display: "flex", alignItems: "center", gap: "0.3rem" }}>
              <Phone size={13} /> Phone Number
            </span>
            <input
              value={profileForm.phoneNumber || ""}
              onChange={(e) => setProfileForm((p) => ({ ...p, phoneNumber: e.target.value }))}
              placeholder="+1 555 000 0000"
            />
          </label>

          <button className="button" type="submit">Save Changes</button>
        </form>

        {/* Password form */}
        <form className="panel form-grid profile-form" onSubmit={savePassword}>
          <div className="profile-form__heading">
            <Lock size={18} />
            <h2>Change Password</h2>
          </div>

          <label className="co-label">
            Current Password
            <input
              type="password"
              placeholder="Enter current password"
              value={passwordForm.currentPassword}
              onChange={(e) => setPasswordForm((p) => ({ ...p, currentPassword: e.target.value }))}
            />
          </label>
          <label className="co-label">
            New Password
            <input
              type="password"
              placeholder="At least 8 characters"
              value={passwordForm.newPassword}
              onChange={(e) => setPasswordForm((p) => ({ ...p, newPassword: e.target.value }))}
            />
          </label>

          <button className="button button--ghost" type="submit">Update Password</button>

          <p className="helper-text">Choose a strong password you don't use elsewhere.</p>
        </form>
      </div>

      {/* Booking history */}
      <div className="panel">
        <div className="profile-form__heading" style={{ marginBottom: "1.25rem" }}>
          <CheckCircle size={18} />
          <h2>Booking History</h2>
        </div>
        {data.bookingHistory.length === 0 ? (
          <div className="empty-state" style={{ padding: "2rem 0" }}>
            <p className="text-muted">No bookings yet. Start by browsing events.</p>
            <Link className="button button--ghost" to="/events" style={{ marginTop: "0.75rem" }}>
              Browse Events
            </Link>
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Event</th>
                  <th>Ticket Type</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {data.bookingHistory.map((item) => {
                  const cfg = STATUS_CONFIG[item.bookingStatus] || { label: item.bookingStatus, cls: "", Icon: Clock };
                  const StatusIcon = cfg.Icon;
                  return (
                    <tr key={item._id}>
                      <td><strong>{item.eventId?.eventName}</strong></td>
                      <td>{item.ticketTypeId?.typeName}</td>
                      <td>
                        <span className={`status-badge ${cfg.cls}`}>
                          <StatusIcon size={11} /> {cfg.label}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}

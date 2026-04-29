import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../../api/client";
import LoadingSpinner from "../../components/common/LoadingSpinner.jsx";
import { useAuth } from "../../context/AuthContext.jsx";

export default function ProfilePage() {
  const { refreshMe } = useAuth();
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

  const saveProfile = async (event) => {
    event.preventDefault();
    setMessage("");
    setError("");
    try {
      await api.put("/users/profile", profileForm);
      await refreshMe();
      setMessage("Profile updated successfully.");
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update profile.");
    }
  };

  const savePassword = async (event) => {
    event.preventDefault();
    setMessage("");
    setError("");
    try {
      await api.put("/users/password", passwordForm);
      setPasswordForm({ currentPassword: "", newPassword: "" });
      setMessage("Password updated successfully.");
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update password.");
    }
  };

  if (loading) return <LoadingSpinner label="Loading your profile..." />;

  if (error && !data) {
    return (
      <section className="panel empty-state">
        <h3>Profile unavailable</h3>
        <p>{error}</p>
      </section>
    );
  }

  return (
    <section className="stack">
      <h1>My Profile</h1>
      {message && <div className="success-text">{message}</div>}
      {error && <div className="error-text">{error}</div>}

      <div className="two-column">
        <form className="panel form-grid" onSubmit={saveProfile}>
          <h2>Personal Information</h2>
          <input
            value={profileForm.firstName || ""}
            onChange={(event) => setProfileForm((current) => ({ ...current, firstName: event.target.value }))}
          />
          <input
            value={profileForm.lastName || ""}
            onChange={(event) => setProfileForm((current) => ({ ...current, lastName: event.target.value }))}
          />
          <input
            type="email"
            value={profileForm.email || ""}
            onChange={(event) => setProfileForm((current) => ({ ...current, email: event.target.value }))}
          />
          <input
            value={profileForm.phoneNumber || ""}
            onChange={(event) => setProfileForm((current) => ({ ...current, phoneNumber: event.target.value }))}
          />
          <button className="button" type="submit">
            Save Changes
          </button>
        </form>

        <form className="panel form-grid" onSubmit={savePassword}>
          <h2>Change Password</h2>
          <input
            type="password"
            placeholder="Current password"
            value={passwordForm.currentPassword}
            onChange={(event) =>
              setPasswordForm((current) => ({ ...current, currentPassword: event.target.value }))
            }
          />
          <input
            type="password"
            placeholder="New password"
            value={passwordForm.newPassword}
            onChange={(event) =>
              setPasswordForm((current) => ({ ...current, newPassword: event.target.value }))
            }
          />
          <button className="button button--ghost" type="submit">
            Update Password
          </button>
        </form>
      </div>

      <div className="panel">
        <h2>Booking History</h2>
        <div className="toolbar">
          <Link className="button button--ghost" to="/organizer/settings">
            Become an Organizer
          </Link>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Event</th>
                <th>Type</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {data.bookingHistory.map((item) => (
                <tr key={item._id}>
                  <td>{item.eventId?.eventName}</td>
                  <td>{item.ticketTypeId?.typeName}</td>
                  <td>
                    <span className={`status-badge status-badge--${item.bookingStatus}`}>
                      {{ pendingApproval: "Pending Approval", confirmed: "Confirmed", cancelled: "Cancelled", rejected: "Rejected" }[item.bookingStatus] ?? item.bookingStatus}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

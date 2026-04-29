import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Building2, CheckCircle, Clock } from "lucide-react";
import api from "../../api/client";
import { useAuth } from "../../context/AuthContext.jsx";
import LoadingSpinner from "../../components/common/LoadingSpinner.jsx";

export default function OrganizationRegistrationPage() {
  const { user, refreshMe } = useAuth();
  const navigate = useNavigate();
  const [existingProfile, setExistingProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  const [form, setForm] = useState({
    organizationName: "",
    contactEmail: user?.email || "",
    contactNumber: user?.phoneNumber || "",
    description: "",
  });

  useEffect(() => {
    const loadProfile = async () => {
      setLoading(true);
      try {
        const { data } = await api.get("/organizer/profile");
        setExistingProfile(data);
        setForm({
          organizationName: data.organizationName || "",
          contactEmail: data.contactEmail || user?.email || "",
          contactNumber: data.contactNumber || user?.phoneNumber || "",
          description: data.description || "",
        });
      } catch (_err) {
        // No profile yet — that's fine
      } finally {
        setLoading(false);
      }
    };
    loadProfile();
  }, [user]);

  const handleChange = (field, value) => {
    setForm((f) => ({ ...f, [field]: value }));
    setError("");
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!form.organizationName.trim() || !form.contactEmail.trim() || !form.contactNumber.trim()) {
      setError("Organization name, contact email, and phone number are required.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const { data } = await api.post("/organizer/profile", form);
      setExistingProfile(data.profile);
      setSuccess(true);
      await refreshMe();
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Failed to submit registration.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingSpinner label="Loading organization profile..." />;

  const status = existingProfile?.verificationStatus;

  return (
    <section className="stack">
      <div className="events-shell panel">
        <div className="events-shell__copy">
          <span className="eyebrow">Organization Registration</span>
          <h1>
            <Building2 size={28} style={{ display: "inline", marginRight: 8, verticalAlign: "middle" }} />
            Register Your Organization
          </h1>
          <p>Submit your organization details to start creating and managing events on EventSphere.</p>
        </div>
      </div>

      {/* Status banner for existing profiles */}
      {status === "pending" && !success && (
        <div className="alert alert--info">
          <Clock size={18} />
          <div>
            <strong>Registration Under Review</strong>
            <p>Your organization registration is pending admin approval. You will be notified by email once reviewed.</p>
          </div>
        </div>
      )}

      {status === "approved" && !success && (
        <div className="alert alert--success">
          <CheckCircle size={18} />
          <div>
            <strong>Organization Approved!</strong>
            <p>Your organization is approved. You can now create and manage events.</p>
          </div>
        </div>
      )}

      {status === "rejected" && !success && (
        <div className="alert alert--error">
          <div>
            <strong>Registration Not Approved</strong>
            {existingProfile?.rejectionReason && (
              <p>Reason: {existingProfile.rejectionReason}</p>
            )}
            <p>You can update your information and resubmit below.</p>
          </div>
        </div>
      )}

      {success && (
        <div className="alert alert--success">
          <CheckCircle size={18} />
          <div>
            <strong>Registration Submitted!</strong>
            <p>Your organization registration has been submitted for admin review.</p>
          </div>
        </div>
      )}

      <form className="panel form-grid" onSubmit={submit}>
        <h2>{existingProfile ? "Update Organization Profile" : "Organization Details"}</h2>

        <div className="form-field">
          <label className="form-label">Organization Name *</label>
          <input
            className="form-input"
            placeholder="e.g. Tech Events Lebanon"
            value={form.organizationName}
            onChange={(e) => handleChange("organizationName", e.target.value)}
            required
          />
        </div>

        <div className="form-row">
          <div className="form-field">
            <label className="form-label">Contact Email *</label>
            <input
              className="form-input"
              type="email"
              placeholder="contact@yourorg.com"
              value={form.contactEmail}
              onChange={(e) => handleChange("contactEmail", e.target.value)}
              required
            />
          </div>

          <div className="form-field">
            <label className="form-label">Contact Phone *</label>
            <input
              className="form-input"
              type="tel"
              placeholder="+961 XX XXX XXX"
              value={form.contactNumber}
              onChange={(e) => handleChange("contactNumber", e.target.value)}
              required
            />
          </div>
        </div>

        <div className="form-field">
          <label className="form-label">Description <span className="text-muted">(optional)</span></label>
          <textarea
            className="form-input"
            rows="4"
            placeholder="Tell us about your organization — what kind of events you run, your mission, etc."
            value={form.description}
            onChange={(e) => handleChange("description", e.target.value)}
          />
        </div>

        {error && (
          <div className="alert alert--error">
            <p>{error}</p>
          </div>
        )}

        <div className="toolbar">
          <button
            className="button button--ghost"
            type="button"
            onClick={() => navigate(-1)}
          >
            Cancel
          </button>
          <button className="button" type="submit" disabled={saving}>
            {saving ? "Submitting…" : existingProfile ? "Update Registration" : "Submit Registration"}
          </button>
        </div>
      </form>

      <div className="panel info-box">
        <h3>What happens next?</h3>
        <ol className="info-steps">
          <li>Your registration is reviewed by our admin team.</li>
          <li>You receive an email notification with the decision.</li>
          <li>Once approved, your account is upgraded to Organization status.</li>
          <li>You can then create events, manage tickets, and assign hosts.</li>
        </ol>
      </div>
    </section>
  );
}

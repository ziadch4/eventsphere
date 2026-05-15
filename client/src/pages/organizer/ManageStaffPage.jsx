import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { UserCheck, UserPlus, Trash2, AlertCircle, ArrowLeft } from "lucide-react";
import api from "../../api/client";
import { SkeletonTableRows } from "../../components/common/Skeleton.jsx";

export default function ManageStaffPage() {
  const { eventId } = useParams();
  const [items, setItems] = useState([]);
  const [form, setForm] = useState({ email: "", role: "Gate Control", status: "assigned" });
  const [loading, setLoading] = useState(true);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState({});
  const [error, setError] = useState("");

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const { data } = await api.get(`/events/${eventId}/staff`);
      setItems(data);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load staff.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [eventId]);

  const submit = async (e) => {
    e.preventDefault();
    setSubmitLoading(true);
    setError("");
    try {
      await api.post(`/events/${eventId}/staff`, form);
      setForm({ email: "", role: "Gate Control", status: "assigned" });
      load();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to assign staff.");
    } finally {
      setSubmitLoading(false);
    }
  };

  const remove = async (id) => {
    setDeleteLoading((prev) => ({ ...prev, [id]: true }));
    setError("");
    try {
      await api.delete(`/staff/${id}`);
      load();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to remove staff.");
    } finally {
      setDeleteLoading((prev) => ({ ...prev, [id]: false }));
    }
  };

  return (
    <section className="stack fade-in">
      <div className="events-shell panel">
        <div className="events-shell__copy">
          <span className="eyebrow">Event Settings</span>
          <h1>Staff &amp; Hosts</h1>
          <p>Assign registered users as event staff. They can scan QR codes at check-in.</p>
        </div>
        <Link className="button button--ghost" to="/organizer/dashboard">
          <ArrowLeft size={14} /> Dashboard
        </Link>
      </div>

      {error && (
        <div className="alert alert--error">
          <AlertCircle size={16} /> {error}
        </div>
      )}

      <div className="panel">
        <h2 className="manage-section-title"><UserPlus size={18} /> Assign Staff Member</h2>
        <form onSubmit={submit} className="manage-form">
          <div className="form-field">
            <label className="form-label">Email Address</label>
            <input
              className="form-input"
              type="email"
              placeholder="Enter the user's registered email"
              value={form.email}
              onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
              required
            />
          </div>
          <div className="form-field">
            <label className="form-label">Role</label>
            <input
              className="form-input"
              placeholder="e.g. Gate Control, VIP Host"
              value={form.role}
              onChange={(e) => setForm((f) => ({ ...f, role: e.target.value }))}
            />
          </div>
          <div className="form-field">
            <label className="form-label">Status</label>
            <select
              className="form-input"
              value={form.status}
              onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}
            >
              <option value="assigned">Assigned</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>
          <div className="manage-form__action">
            <button className="button" type="submit" disabled={submitLoading}>
              <UserPlus size={16} /> {submitLoading ? "Assigning…" : "Assign Staff"}
            </button>
          </div>
        </form>
      </div>

      <div className="panel">
        <h2 className="manage-section-title"><UserCheck size={18} /> Assigned Staff</h2>
        {loading ? (
          <div className="table-wrap">
            <table><tbody><SkeletonTableRows rows={3} cols={5} /></tbody></table>
          </div>
        ) : items.length === 0 ? (
          <div className="empty-state" style={{ padding: "2rem 0" }}>
            <UserCheck size={32} style={{ color: "var(--brand)", marginBottom: "0.5rem" }} />
            <p className="text-muted">No staff assigned yet. Add someone above.</p>
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr key={item._id}>
                    <td>
                      <strong>
                        {item.userId ? `${item.userId.firstName} ${item.userId.lastName}` : "—"}
                      </strong>
                    </td>
                    <td><small>{item.userId?.email}</small></td>
                    <td>{item.role}</td>
                    <td>
                      <span className={`status-badge status-badge--${item.status}`}>
                        {item.status}
                      </span>
                    </td>
                    <td>
                      <button
                        className="button button--danger button--ghost button--sm"
                        onClick={() => remove(item._id)}
                        disabled={deleteLoading[item._id]}
                        type="button"
                      >
                        <Trash2 size={14} />
                        {deleteLoading[item._id] ? "…" : "Remove"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}

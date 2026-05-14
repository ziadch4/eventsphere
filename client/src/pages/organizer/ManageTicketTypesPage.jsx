import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Ticket, Plus, Trash2, AlertCircle, ArrowLeft } from "lucide-react";
import api from "../../api/client";
import { SkeletonTableRows } from "../../components/common/Skeleton.jsx";

export default function ManageTicketTypesPage() {
  const { eventId } = useParams();
  const [items, setItems] = useState([]);
  const [form, setForm] = useState({ typeName: "", price: "", quota: "" });
  const [loading, setLoading] = useState(true);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState({});
  const [error, setError] = useState("");

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const { data } = await api.get(`/events/${eventId}/ticket-types`);
      setItems(data);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load ticket types.");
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
      await api.post(`/events/${eventId}/ticket-types`, form);
      setForm({ typeName: "", price: "", quota: "" });
      load();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to add ticket type.");
    } finally {
      setSubmitLoading(false);
    }
  };

  const remove = async (id) => {
    setDeleteLoading((prev) => ({ ...prev, [id]: true }));
    setError("");
    try {
      await api.delete(`/ticket-types/${id}`);
      load();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to delete ticket type.");
    } finally {
      setDeleteLoading((prev) => ({ ...prev, [id]: false }));
    }
  };

  return (
    <section className="stack fade-in">
      <div className="events-shell panel">
        <div className="events-shell__copy">
          <span className="eyebrow">Event Settings</span>
          <h1>Ticket Types</h1>
          <p>Define tiers, pricing, and seat availability for this event.</p>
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
        <h2 className="manage-section-title"><Plus size={18} /> Add Ticket Type</h2>
        <form onSubmit={submit} className="manage-form">
          <div className="form-field">
            <label className="form-label">Type name</label>
            <input
              className="form-input"
              placeholder="e.g. General Admission, VIP"
              value={form.typeName}
              onChange={(e) => setForm((f) => ({ ...f, typeName: e.target.value }))}
              required
            />
          </div>
          <div className="form-field">
            <label className="form-label">Price ($)</label>
            <input
              className="form-input"
              type="number"
              min="0"
              step="0.01"
              placeholder="0.00"
              value={form.price}
              onChange={(e) => setForm((f) => ({ ...f, price: e.target.value }))}
              required
            />
          </div>
          <div className="form-field">
            <label className="form-label">Quota (total seats)</label>
            <input
              className="form-input"
              type="number"
              min="1"
              placeholder="100"
              value={form.quota}
              onChange={(e) => setForm((f) => ({ ...f, quota: e.target.value }))}
              required
            />
          </div>
          <div className="manage-form__action">
            <button className="button" type="submit" disabled={submitLoading}>
              <Plus size={16} /> {submitLoading ? "Adding…" : "Add Ticket Type"}
            </button>
          </div>
        </form>
      </div>

      <div className="panel">
        <h2 className="manage-section-title"><Ticket size={18} /> Current Ticket Types</h2>
        {loading ? (
          <div className="table-wrap">
            <table><tbody><SkeletonTableRows rows={3} cols={6} /></tbody></table>
          </div>
        ) : items.length === 0 ? (
          <div className="empty-state" style={{ padding: "2rem 0" }}>
            <Ticket size={32} style={{ color: "var(--brand)", marginBottom: "0.5rem" }} />
            <p className="text-muted">No ticket types yet. Add your first one above.</p>
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Type</th>
                  <th>Price</th>
                  <th>Quota</th>
                  <th>Sold</th>
                  <th>Remaining</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr key={item._id}>
                    <td><strong>{item.typeName}</strong></td>
                    <td>${item.price}</td>
                    <td>{item.quota}</td>
                    <td>{item.soldCount}</td>
                    <td>{item.quota - item.soldCount}</td>
                    <td>
                      <button
                        className="button button--danger button--ghost button--sm"
                        onClick={() => remove(item._id)}
                        disabled={deleteLoading[item._id]}
                        type="button"
                      >
                        <Trash2 size={14} />
                        {deleteLoading[item._id] ? "…" : "Delete"}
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

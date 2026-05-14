import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Plus, Trash2, AlertCircle, ArrowLeft } from "lucide-react";
import api from "../../api/client";
import { SkeletonTableRows } from "../../components/common/Skeleton.jsx";

export default function CrudPageFactory({
  title,
  eyebrow = "Event Settings",
  description = "",
  endpoint,
  columns,
  formFields,
  mapCreatePayload = (form) => form,
}) {
  const { eventId } = useParams();
  const initialForm = formFields.reduce(
    (acc, field) => ({ ...acc, [field.name]: field.defaultValue || "" }),
    {}
  );
  const [items, setItems] = useState([]);
  const [form, setForm] = useState(initialForm);
  const [loading, setLoading] = useState(true);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState({});
  const [error, setError] = useState("");

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const { data } = await api.get(endpoint(eventId));
      setItems(data);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load data.");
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
      await api.post(endpoint(eventId), mapCreatePayload(form));
      setForm(initialForm);
      load();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to add item.");
    } finally {
      setSubmitLoading(false);
    }
  };

  const remove = async (id) => {
    setDeleteLoading((prev) => ({ ...prev, [id]: true }));
    setError("");
    try {
      await api.delete(columns.deleteEndpoint(id));
      load();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to delete item.");
    } finally {
      setDeleteLoading((prev) => ({ ...prev, [id]: false }));
    }
  };

  return (
    <section className="stack fade-in">
      <div className="events-shell panel">
        <div className="events-shell__copy">
          <span className="eyebrow">{eyebrow}</span>
          <h1>{title}</h1>
          {description && <p>{description}</p>}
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
        <h2 className="manage-section-title"><Plus size={18} /> Add New</h2>
        <form onSubmit={submit} className="manage-form">
          {formFields.map((field) => (
            <div className="form-field" key={field.name}>
              <label className="form-label">{field.label}</label>
              {field.type === "textarea" ? (
                <textarea
                  className="form-input"
                  rows="3"
                  placeholder={field.label}
                  value={form[field.name]}
                  onChange={(e) => setForm((f) => ({ ...f, [field.name]: e.target.value }))}
                />
              ) : (
                <input
                  className="form-input"
                  type={field.type || "text"}
                  placeholder={field.label}
                  value={form[field.name]}
                  onChange={(e) => setForm((f) => ({ ...f, [field.name]: e.target.value }))}
                />
              )}
            </div>
          ))}
          <div className="manage-form__action">
            <button className="button" type="submit" disabled={submitLoading}>
              <Plus size={16} /> {submitLoading ? "Adding…" : "Add"}
            </button>
          </div>
        </form>
      </div>

      <div className="panel">
        <h2 className="manage-section-title">Current Items</h2>
        {loading ? (
          <div className="table-wrap">
            <table><tbody><SkeletonTableRows rows={3} cols={columns.headers.length + 1} /></tbody></table>
          </div>
        ) : items.length === 0 ? (
          <div className="empty-state" style={{ padding: "2rem 0" }}>
            <p className="text-muted">Nothing added yet.</p>
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  {columns.headers.map((h) => <th key={h}>{h}</th>)}
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr key={item._id}>
                    {columns.render(item).map((cell, i) => (
                      <td key={`${item._id}-${i}`}>{cell}</td>
                    ))}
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

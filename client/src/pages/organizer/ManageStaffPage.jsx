import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import api from "../../api/client";
import LoadingSpinner from "../../components/common/LoadingSpinner.jsx";

export default function ManageStaffPage() {
  const { eventId } = useParams();
  const [items, setItems] = useState([]);
  const [form, setForm] = useState({ userId: "", role: "Gate Control", status: "assigned" });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await api.get(`/events/${eventId}/staff`);
      setItems(data);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load staff.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [eventId]);

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    try {
      await api.post(`/events/${eventId}/staff`, form);
      setForm({ userId: "", role: "Gate Control", status: "assigned" });
      load();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to assign staff.");
    }
  };

  const remove = async (id) => {
    setError("");
    try {
      await api.delete(`/staff/${id}`);
      load();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to remove staff.");
    }
  };

  if (loading) return <LoadingSpinner label="Loading staff..." />;

  return (
    <section className="stack">
      <h1>Manage Staff</h1>
      {error && <div className="error-text">{error}</div>}
      <form className="panel form-grid" onSubmit={submit}>
        <input
          placeholder="Registered user ID"
          value={form.userId}
          onChange={(event) => setForm((current) => ({ ...current, userId: event.target.value }))}
        />
        <input
          placeholder="Staff role"
          value={form.role}
          onChange={(event) => setForm((current) => ({ ...current, role: event.target.value }))}
        />
        <select
          value={form.status}
          onChange={(event) => setForm((current) => ({ ...current, status: event.target.value }))}
        >
          <option value="assigned">Assigned</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </select>
        <button className="button" type="submit">
          Assign Staff
        </button>
      </form>
      <div className="table-wrap panel">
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
                <td>{item.userId ? `${item.userId.firstName} ${item.userId.lastName}` : item.userId}</td>
                <td>{item.userId?.email}</td>
                <td>{item.role}</td>
                <td>{item.status}</td>
                <td>
                  <button className="button button--ghost" onClick={() => remove(item._id)}>
                    Remove
                  </button>
                </td>
              </tr>
            ))}
            {!items.length && (
              <tr>
                <td colSpan={5} style={{ textAlign: "center", color: "var(--color-muted)" }}>No staff assigned yet.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}

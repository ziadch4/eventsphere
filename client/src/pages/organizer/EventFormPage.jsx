import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { CheckCircle } from "lucide-react";
import api from "../../api/client";
import LoadingSpinner from "../../components/common/LoadingSpinner.jsx";

export default function EventFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEdit = Boolean(id);

  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  const [form, setForm] = useState({
    eventName: "",
    description: "",
    location: "",
    categoryId: "",
    eventDate: "",
    budget: "",
    capacityLimit: "",
    status: "upcoming",
    imageUrl: "",
    tags: "",
    featured: false,
  });

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const [{ data: categoryData }, eventResponse] = await Promise.all([
          api.get("/categories"),
          isEdit ? api.get(`/events/${id}`) : Promise.resolve({ data: null }),
        ]);
        setCategories(categoryData);

        if (eventResponse.data) {
          const event = eventResponse.data.event;
          setForm({
            eventName: event.eventName || "",
            description: event.description || "",
            location: event.location || "",
            categoryId: event.categoryId?._id || event.categoryId || "",
            eventDate: event.eventDate ? event.eventDate.slice(0, 16) : "",
            budget: event.budget || "",
            capacityLimit: event.capacityLimit || "",
            status: event.status || "upcoming",
            imageUrl: event.imageUrl || "",
            tags: Array.isArray(event.tags) ? event.tags.join(", ") : "",
            featured: event.featured || false,
          });
        } else if (categoryData.length > 0) {
          setForm((f) => ({ ...f, categoryId: categoryData[0]._id }));
        }
      } catch (err) {
        setError("Failed to load event data. Please try again.");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id, isEdit]);

  const handleChange = (field, value) => {
    setForm((f) => ({ ...f, [field]: value }));
    setError("");
    setSuccess(false);
  };

  const validate = () => {
    if (!form.eventName.trim()) return "Event name is required.";
    if (!form.description.trim()) return "Description is required.";
    if (!form.location.trim()) return "Location is required.";
    if (!form.categoryId) return "Please select a category.";
    if (!form.eventDate) return "Event date and time are required.";
    if (!form.budget || Number(form.budget) < 0) return "A valid budget is required.";
    if (!form.capacityLimit || Number(form.capacityLimit) < 1) return "Capacity limit must be at least 1.";
    return null;
  };

  const submit = async (e) => {
    e.preventDefault();
    const validationError = validate();
    if (validationError) {
      setError(validationError);
      return;
    }

    setSaving(true);
    setError("");
    setSuccess(false);

    const payload = {
      ...form,
      budget: Number(form.budget),
      capacityLimit: Number(form.capacityLimit),
      tags: form.tags ? form.tags.split(",").map((t) => t.trim()).filter(Boolean) : [],
    };

    try {
      if (isEdit) {
        await api.put(`/events/${id}`, payload);
        setSuccess(true);
        setTimeout(() => setSuccess(false), 4000);
      } else {
        const { data } = await api.post("/events", payload);
        navigate(`/organizer/events/${data._id}/edit`);
      }
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Failed to save event. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingSpinner label="Loading event form..." />;

  return (
    <section className="stack">
      <div className="section-heading">
        <div>
          <span className="eyebrow">{isEdit ? "Edit Event" : "Create New Event"}</span>
          <h1>{isEdit ? form.eventName || "Edit Event" : "Create Event"}</h1>
          <p>All events require budget and capacity before management tools activate.</p>
        </div>
        {isEdit && (
          <div className="toolbar">
            <Link className="button button--ghost" to={`/organizer/events/${id}/ticket-types`}>
              Ticket Types
            </Link>
            <Link className="button button--ghost" to={`/organizer/events/${id}/reports`}>
              Reports
            </Link>
          </div>
        )}
      </div>

      <form className="panel form-grid" onSubmit={submit}>
        <div className="form-section" style={{ gridColumn: "1 / -1" }}>
          <h3 className="form-section-title">Event Details</h3>

          <div className="form-field">
            <label className="form-label">Event Name *</label>
            <input
              className="form-input"
              placeholder="e.g. Annual Tech Summit 2026"
              value={form.eventName}
              onChange={(e) => handleChange("eventName", e.target.value)}
              required
            />
          </div>

          <div className="form-field">
            <label className="form-label">Description *</label>
            <textarea
              className="form-input"
              rows="4"
              placeholder="Describe the event, its goals, and what attendees can expect..."
              value={form.description}
              onChange={(e) => handleChange("description", e.target.value)}
              required
            />
          </div>

          <div className="form-row">
            <div className="form-field">
              <label className="form-label">Location *</label>
              <input
                className="form-input"
                placeholder="Venue or address"
                value={form.location}
                onChange={(e) => handleChange("location", e.target.value)}
                required
              />
            </div>

            <div className="form-field">
              <label className="form-label">Category *</label>
              <select
                className="form-input"
                value={form.categoryId}
                onChange={(e) => handleChange("categoryId", e.target.value)}
                required
              >
                <option value="">Select a category</option>
                {categories.map((category) => (
                  <option key={category._id} value={category._id}>
                    {category.categoryName}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="form-row">
            <div className="form-field">
              <label className="form-label">Date & Time *</label>
              <input
                className="form-input"
                type="datetime-local"
                value={form.eventDate}
                onChange={(e) => handleChange("eventDate", e.target.value)}
                required
              />
            </div>

            <div className="form-field">
              <label className="form-label">Status</label>
              <select
                className="form-input"
                value={form.status}
                onChange={(e) => handleChange("status", e.target.value)}
              >
                <option value="upcoming">Upcoming</option>
                <option value="ongoing">Ongoing</option>
                <option value="completed">Completed</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>
          </div>
        </div>

        <div className="form-section" style={{ gridColumn: "1 / -1" }}>
          <h3 className="form-section-title">Capacity & Budget</h3>

          <div className="form-row">
            <div className="form-field">
              <label className="form-label">Budget (USD) *</label>
              <input
                className="form-input"
                type="number"
                min="0"
                placeholder="e.g. 5000"
                value={form.budget}
                onChange={(e) => handleChange("budget", e.target.value)}
                required
              />
            </div>

            <div className="form-field">
              <label className="form-label">Capacity Limit *</label>
              <input
                className="form-input"
                type="number"
                min="1"
                placeholder="e.g. 200"
                value={form.capacityLimit}
                onChange={(e) => handleChange("capacityLimit", e.target.value)}
                required
              />
            </div>
          </div>
        </div>

        <div className="form-section" style={{ gridColumn: "1 / -1" }}>
          <h3 className="form-section-title">Media & Tags</h3>

          <div className="form-field">
            <label className="form-label">Image URL <span className="text-muted">(optional)</span></label>
            <input
              className="form-input"
              type="url"
              placeholder="https://example.com/event-image.jpg"
              value={form.imageUrl}
              onChange={(e) => handleChange("imageUrl", e.target.value)}
            />
          </div>

          <div className="form-field">
            <label className="form-label">Tags <span className="text-muted">(comma-separated)</span></label>
            <input
              className="form-input"
              placeholder="e.g. Technology, Startup, Networking"
              value={form.tags}
              onChange={(e) => handleChange("tags", e.target.value)}
            />
          </div>

          <div className="form-field form-field--checkbox">
            <label className="form-label--checkbox">
              <input
                type="checkbox"
                checked={form.featured}
                onChange={(e) => handleChange("featured", e.target.checked)}
              />
              <span>Feature this event on the home page</span>
            </label>
          </div>
        </div>

        {error && (
          <div className="alert alert--error">
            <p>{error}</p>
          </div>
        )}

        {success && (
          <div className="alert alert--success">
            <CheckCircle size={16} />
            <p>Event saved successfully!</p>
          </div>
        )}

        <div className="toolbar">
          <button
            className="button button--ghost"
            type="button"
            onClick={() => navigate("/organizer/dashboard")}
          >
            Cancel
          </button>
          <button className="button" type="submit" disabled={saving}>
            {saving ? "Saving…" : isEdit ? "Save Event" : "Create Event"}
          </button>
        </div>
      </form>

      {isEdit && (
        <div className="quick-links-grid">
          <Link className="panel quick-link" to={`/organizer/events/${id}/ticket-types`}>
            Manage Ticket Types
          </Link>
          <Link className="panel quick-link" to={`/organizer/events/${id}/staff`}>
            Assign Hosts
          </Link>
          <Link className="panel quick-link" to={`/organizer/events/${id}/vendors`}>
            Manage Vendors
          </Link>
          <Link className="panel quick-link" to={`/organizer/events/${id}/schedule`}>
            Event Schedule
          </Link>
          <Link className="panel quick-link" to={`/organizer/events/${id}/registrations`}>
            View Registrations
          </Link>
          <Link className="panel quick-link" to={`/organizer/events/${id}/checkin`}>
            QR Check-In
          </Link>
        </div>
      )}
    </section>
  );
}

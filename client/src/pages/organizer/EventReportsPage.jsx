import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from "recharts";
import { BarChart2, Users, Star, XCircle, DollarSign, ArrowLeft, MessageSquare } from "lucide-react";
import api from "../../api/client";
import LoadingSpinner from "../../components/common/LoadingSpinner.jsx";

function MetricCard({ icon: Icon, label, value, sub, accent = "#0d9488" }) {
  return (
    <div className="report-metric-card panel">
      <div className="report-metric-card__icon" style={{ background: `${accent}18`, color: accent }}>
        <Icon size={22} />
      </div>
      <div>
        <div className="report-metric-card__value">{value}</div>
        <div className="report-metric-card__label">{label}</div>
        {sub && <div className="report-metric-card__sub">{sub}</div>}
      </div>
    </div>
  );
}

const PIE_COLORS = ["#0d9488", "#f97316", "#8b5cf6", "#3b82f6"];

const StarDisplay = ({ rating }) => (
  <span className="report-stars">
    {[1, 2, 3, 4, 5].map((s) => (
      <span key={s} style={{ color: s <= rating ? "#f59e0b" : "#d1d5db" }}>★</span>
    ))}
  </span>
);

export default function EventReportsPage() {
  const { eventId } = useParams();
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setError("");
      try {
        const { data } = await api.get(`/events/${eventId}/reports`);
        setReport(data);
      } catch (err) {
        setError(err.response?.data?.message || "Unable to load report.");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [eventId]);

  if (loading) return <LoadingSpinner label="Loading report…" />;

  if (error || !report) {
    return (
      <section className="panel empty-state">
        <BarChart2 size={40} style={{ color: "var(--brand)" }} />
        <h3>Report unavailable</h3>
        <p>{error || "No report data found for this event."}</p>
        <Link className="button button--ghost" to="/organizer/dashboard">
          <ArrowLeft size={14} /> Back to Dashboard
        </Link>
      </section>
    );
  }

  const m = report.metrics || {};
  const attendedPct = m.confirmedBookings > 0
    ? Math.round((m.attendanceCount / m.confirmedBookings) * 100)
    : 0;

  const pieData = [
    { name: "Checked In",  value: m.attendanceCount       || 0 },
    { name: "Confirmed",   value: Math.max((m.confirmedBookings || 0) - (m.attendanceCount || 0), 0) },
    { name: "Cancelled",   value: m.cancelledBookings      || 0 },
  ].filter((d) => d.value > 0);

  const salesByType = report.salesByType || [];

  return (
    <section className="stack fade-in">
      {/* Header */}
      <div className="events-shell panel">
        <div className="events-shell__copy">
          <span className="eyebrow">Event Report</span>
          <h1>{report.event.eventName}</h1>
          <p>Revenue, attendance, ratings, and feedback for this event.</p>
        </div>
        <Link className="button button--ghost" to="/organizer/dashboard">
          <ArrowLeft size={14} /> Dashboard
        </Link>
      </div>

      {/* Metric cards */}
      <div className="report-metrics-grid">
        <MetricCard
          icon={DollarSign}
          label="Total Revenue"
          value={`$${(m.revenue || 0).toFixed(2)}`}
          sub="from confirmed tickets"
          accent="#0d9488"
        />
        <MetricCard
          icon={Users}
          label="Attendance"
          value={m.attendanceCount || 0}
          sub={`${attendedPct}% check-in rate`}
          accent="#3b82f6"
        />
        <MetricCard
          icon={Star}
          label="Avg. Rating"
          value={(m.averageRating || 0).toFixed(1)}
          sub={`from ${report.feedback.length} reviews`}
          accent="#f59e0b"
        />
        <MetricCard
          icon={XCircle}
          label="Cancellations"
          value={m.cancelledBookings || 0}
          sub="tickets cancelled"
          accent="#ef4444"
        />
      </div>

      <div className="two-column">
        {/* Attendance pie chart */}
        <div className="panel chart-panel">
          <h2 className="chart-panel__title">
            <BarChart2 size={18} /> Booking Breakdown
          </h2>
          {pieData.length === 0 ? (
            <div className="empty-state" style={{ padding: "2rem 0" }}>
              <p className="text-muted">No booking data available yet.</p>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie data={pieData} dataKey="value" nameKey="name" outerRadius={90} paddingAngle={3}>
                  {pieData.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                </Pie>
                <Tooltip formatter={(v, n) => [`${v} tickets`, n]} />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          )}
          {salesByType.length > 0 && (
            <div className="report-type-table">
              <div className="report-type-table__heading">Sales by Ticket Type</div>
              {salesByType.map((row) => (
                <div className="report-type-row" key={String(row._id)}>
                  <span>{row._id?.typeName || "Unknown type"}</span>
                  <span><strong>{row.sold}</strong> sold · <strong>${(row.revenue || 0).toFixed(2)}</strong></span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Feedback */}
        <div className="panel">
          <h2 className="chart-panel__title">
            <MessageSquare size={18} /> Attendee Feedback
          </h2>
          {report.feedback.length === 0 ? (
            <div className="empty-state" style={{ padding: "2rem 0" }}>
              <MessageSquare size={32} style={{ color: "var(--brand)", marginBottom: "0.5rem" }} />
              <p className="text-muted">No feedback submitted yet.</p>
            </div>
          ) : (
            <div className="report-feedback-list">
              {report.feedback.map((item) => (
                <div className="report-feedback-card" key={item._id}>
                  <div className="report-feedback-card__top">
                    <strong>{item.userId?.firstName} {item.userId?.lastName}</strong>
                    <StarDisplay rating={item.rating} />
                  </div>
                  {item.comment && <p className="report-feedback-card__comment">{item.comment}</p>}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

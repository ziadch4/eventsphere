import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { Pie, PieChart, Cell, ResponsiveContainer, Tooltip } from "recharts";
import api from "../../api/client";
import LoadingSpinner from "../../components/common/LoadingSpinner.jsx";
import StatCard from "../../components/common/StatCard.jsx";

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

  if (loading) return <LoadingSpinner label="Loading reports..." />;

  if (error || !report) {
    return (
      <section className="panel empty-state">
        <h3>Report unavailable</h3>
        <p>{error || "No report data found."}</p>
      </section>
    );
  }

  const metrics = report.metrics || {};
  const pieData = [
    { name: "Attendance", value: metrics.attendanceCount || 0 },
    { name: "Remaining", value: metrics.remainingAvailability || 0 },
  ];

  return (
    <section className="stack">
      <h1>{report.event.eventName} Reports</h1>
      <div className="stats-grid">
        <StatCard label="Revenue" value={`$${metrics.revenue || 0}`} />
        <StatCard label="Attendance" value={metrics.attendanceCount || 0} accent="sun" />
        <StatCard label="Avg. Rating" value={(metrics.averageRating || 0).toFixed(1)} accent="blue" />
        <StatCard label="Cancelled" value={metrics.cancelledBookings || 0} accent="coral" />
      </div>
      <div className="two-column">
        <div className="panel chart-panel">
          <h2>Attendance Split</h2>
          <ResponsiveContainer width="100%" height={280}>
            <PieChart>
              <Pie data={pieData} dataKey="value" nameKey="name" outerRadius={90}>
                <Cell fill="#0f766e" />
                <Cell fill="#fb7185" />
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>
        <div className="panel">
          <h2>Feedback</h2>
          <div className="stack-sm">
            {report.feedback.map((item) => (
              <div className="list-block" key={item._id}>
                <strong>
                  {item.userId?.firstName} {item.userId?.lastName} — {item.rating}/5
                </strong>
                <p>{item.comment}</p>
              </div>
            ))}
            {!report.feedback.length && <p>No feedback submitted yet.</p>}
          </div>
        </div>
      </div>
    </section>
  );
}

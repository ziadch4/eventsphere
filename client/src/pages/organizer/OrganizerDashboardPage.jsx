import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Clock, Building2, CalendarDays, DollarSign, Ticket, Users, Search } from "lucide-react";
import api from "../../api/client";
import { SkeletonDashboardStats, SkeletonList } from "../../components/common/Skeleton.jsx";
import StatCard from "../../components/common/StatCard.jsx";
import { formatCurrency, formatEventDate } from "../../utils/eventHelpers.js";

export default function OrganizerDashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [orgStatus, setOrgStatus] = useState(null);
  const [orgMessage, setOrgMessage] = useState("");
  const [eventSearch, setEventSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const { data: dashboardData } = await api.get("/organizer/dashboard");
        setData(dashboardData);
      } catch (err) {
        if (err.response?.status === 403) {
          setOrgStatus(err.response.data.orgStatus || "not_registered");
          setOrgMessage(err.response.data.message || "Organization approval required.");
        }
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const filteredDashboard = useMemo(() => {
    if (!data?.dashboard) return [];
    const q = eventSearch.trim().toLowerCase();
    return data.dashboard.filter((item) => {
      const matchesSearch = !q || item.event.eventName.toLowerCase().includes(q);
      const matchesStatus = !statusFilter || item.event.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [data, eventSearch, statusFilter]);

  const topEvents = useMemo(
    () =>
      data?.dashboard
        ?.slice()
        .sort((a, b) => b.metrics.revenue - a.metrics.revenue)
        .slice(0, 4) || [],
    [data]
  );

  if (loading) {
    return (
      <section className="stack">
        <div className="events-shell panel">
          <div className="events-shell__copy">
            <span className="eyebrow">Organization Overview</span>
            <h1>Organization Dashboard</h1>
          </div>
        </div>
        <SkeletonDashboardStats />
        <SkeletonList rows={5} />
      </section>
    );
  }

  // Show approval status messages
  if (orgStatus === "pending") {
    return (
      <section className="stack">
        <div className="panel empty-state">
          <Clock size={48} />
          <h2>Awaiting Admin Approval</h2>
          <p>Your organization registration request is pending admin review.</p>
          <p className="text-muted">
            You will receive an email notification once your request is processed.
            This usually takes 1–2 business days.
          </p>
          <Link className="button button--ghost" to="/organizer/settings">
            Update Profile
          </Link>
        </div>
      </section>
    );
  }

  if (orgStatus === "rejected") {
    return (
      <section className="stack">
        <div className="panel empty-state">
          <Building2 size={48} />
          <h2>Registration Not Approved</h2>
          <p>{orgMessage}</p>
          <p className="text-muted">
            Please contact support or submit a new registration with updated information.
          </p>
          <Link className="button" to="/organizer/settings">
            Update & Resubmit
          </Link>
        </div>
      </section>
    );
  }

  if (orgStatus === "not_registered") {
    return (
      <section className="stack">
        <div className="panel empty-state">
          <Building2 size={48} />
          <h2>Organization Profile Required</h2>
          <p>You need to register your organization before accessing the dashboard.</p>
          <Link className="button" to="/register-organization">
            Register Organization
          </Link>
        </div>
      </section>
    );
  }

  if (!data) {
    return (
      <section className="stack">
        <div className="panel empty-state">
          <p>Unable to load dashboard data.</p>
        </div>
      </section>
    );
  }

  const firstEventId = data.dashboard[0]?.event._id;

  const chartData = data.dashboard.map((item) => ({
    name: item.event.eventName.slice(0, 14),
    tickets: item.metrics.totalTicketsSold,
    revenue: item.metrics.revenue,
    attendance: item.metrics.attendanceCount,
  }));

  return (
    <section className="stack">
      <div className="events-shell panel">
        <div className="events-shell__copy">
          <span className="eyebrow">Organization Overview</span>
          <h1>{data.orgProfile?.organizationName || "Organization Dashboard"}</h1>
          <p>Track event performance, manage registrations, and run check-in operations.</p>
        </div>
        <div className="toolbar">
          <Link className="button" to="/organizer/events/new">Create Event</Link>
          <Link className="button button--ghost" to="/organizer/settings">Settings</Link>
        </div>
      </div>

      <div className="stats-grid">
        <StatCard label="Total Events" value={data.totalEvents} icon={CalendarDays} />
        <StatCard label="Tickets Sold" value={data.totals.ticketsSold} accent="sun" icon={Ticket} />
        <StatCard label="Revenue" value={formatCurrency(data.totals.revenue)} accent="blue" icon={DollarSign} />
        <StatCard label="Attendance" value={data.totals.attendance} accent="coral" icon={Users} />
      </div>

      <div className="quick-links-grid">
        <Link className="panel quick-link" to="/organizer/events/new">
          Create a new event
        </Link>
        <Link
          className="panel quick-link"
          to={firstEventId ? `/organizer/events/${firstEventId}/ticket-types` : "/organizer/dashboard"}
        >
          Manage ticket types
        </Link>
        <Link
          className="panel quick-link"
          to={firstEventId ? `/organizer/events/${firstEventId}/checkin` : "/organizer/dashboard"}
        >
          Launch QR scanner
        </Link>
        <Link
          className="panel quick-link"
          to={firstEventId ? `/organizer/events/${firstEventId}/reports` : "/organizer/dashboard"}
        >
          View event reports
        </Link>
        <Link
          className="panel quick-link"
          to={firstEventId ? `/organizer/events/${firstEventId}/registrations` : "/organizer/dashboard"}
        >
          View registrations
        </Link>
        <Link
          className="panel quick-link"
          to={firstEventId ? `/organizer/events/${firstEventId}/staff` : "/organizer/dashboard"}
        >
          Assign hosts
        </Link>
      </div>

      {chartData.length > 0 && (
        <div className="two-column">
          <div className="panel chart-panel">
            <h2>Sales Overview</h2>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis />
                <Tooltip />
                <Bar dataKey="tickets" fill="#0f766e" name="Tickets Sold" />
                <Bar dataKey="attendance" fill="#f97316" name="Attendance" />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="panel">
            <h2>Top Performing Events</h2>
            <div className="stack-sm">
              {topEvents.map((item) => (
                <div key={item.event._id} className="dashboard-list-row">
                  <div>
                    <strong>{item.event.eventName}</strong>
                    <p className="text-muted">{formatEventDate(item.event.eventDate)}</p>
                  </div>
                  <div className="dashboard-list-row__meta">
                    <span>{formatCurrency(item.metrics.revenue)}</span>
                    <small>{item.metrics.totalTicketsSold} sold</small>
                  </div>
                </div>
              ))}
              {topEvents.length === 0 && <p className="text-muted">No events yet.</p>}
            </div>
          </div>
        </div>
      )}

      <div className="two-column">
        <div className="panel">
          <h2>Recent Bookings</h2>
          <div className="stack-sm">
            {data.recentBookings.length > 0 ? (
              data.recentBookings.map((booking) => (
                <div className="dashboard-list-row" key={booking._id}>
                  <div>
                    <strong>{booking.eventId?.eventName}</strong>
                    <p className="text-muted">
                      {booking.userId?.firstName} {booking.userId?.lastName} · {booking.ticketTypeId?.typeName}
                    </p>
                  </div>
                  <div className="dashboard-list-row__meta">
                    <span>{formatCurrency(booking.amountPaid)}</span>
                    <small>{new Date(booking.createdAt).toLocaleDateString()}</small>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-muted">No bookings yet.</p>
            )}
          </div>
        </div>

        <div className="panel">
          <h2>Upcoming Events</h2>
          <div className="stack-sm">
            {data.upcomingEvents.length > 0 ? (
              data.upcomingEvents.map((event) => (
                <div className="dashboard-list-row" key={event._id}>
                  <div>
                    <strong>{event.eventName}</strong>
                    <p className="text-muted">{formatEventDate(event.eventDate)}</p>
                  </div>
                  <div className="dashboard-list-row__meta">
                    <span className={`status-badge status-badge--${event.status}`}>{event.status}</span>
                    <small>{event.location}</small>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-muted">No upcoming events.</p>
            )}
          </div>
        </div>
      </div>

      {data.dashboard.length > 0 && (
        <div className="table-wrap panel">
          <div className="toolbar" style={{ marginBottom: "1rem" }}>
            <h2 style={{ margin: 0 }}>All Events</h2>
            <label className="search-field" style={{ maxWidth: 240 }}>
              <Search size={16} />
              <input
                placeholder="Search events…"
                value={eventSearch}
                onChange={(e) => setEventSearch(e.target.value)}
              />
            </label>
            <select
              style={{ maxWidth: 160 }}
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="">All Statuses</option>
              <option value="upcoming">Upcoming</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>
          <table>
            <thead>
              <tr>
                <th>Event</th>
                <th>Status</th>
                <th>Tickets Sold</th>
                <th>Revenue</th>
                <th>Attendance</th>
                <th>Remaining</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredDashboard.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: "center", color: "var(--muted)", padding: "1.5rem" }}>
                    No events match your search.
                  </td>
                </tr>
              ) : filteredDashboard.map((item) => (
                <tr key={item.event._id}>
                  <td>
                    <strong>{item.event.eventName}</strong>
                    <br />
                    <small className="text-muted">{formatEventDate(item.event.eventDate)}</small>
                  </td>
                  <td>
                    <span className={`status-badge status-badge--${item.event.status}`}>
                      {item.event.status}
                    </span>
                  </td>
                  <td>{item.metrics.totalTicketsSold}</td>
                  <td>{formatCurrency(item.metrics.revenue)}</td>
                  <td>{Math.round(item.metrics.attendanceRate * 100)}%</td>
                  <td>{item.metrics.remainingAvailability}</td>
                  <td className="actions-cell">
                    <Link className="button button--ghost button--sm" to={`/organizer/events/${item.event._id}/edit`}>
                      Edit
                    </Link>
                    <Link className="button button--ghost button--sm" to={`/organizer/events/${item.event._id}/registrations`}>
                      Registrations
                    </Link>
                    <Link className="button button--ghost button--sm" to={`/organizer/events/${item.event._id}/reports`}>
                      Reports
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

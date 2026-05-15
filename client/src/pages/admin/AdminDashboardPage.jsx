import { useEffect, useMemo, useState } from "react";
import { CheckCircle, Clock, Users, Calendar, XCircle, Building2, Ticket, Search } from "lucide-react";
import api from "../../api/client";
import { SkeletonDashboardStats, SkeletonTableRows } from "../../components/common/Skeleton.jsx";
import StatCard from "../../components/common/StatCard.jsx";
import { formatEventDate } from "../../utils/eventHelpers.js";

export default function AdminDashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState({});
  const [rejectionReason, setRejectionReason] = useState({});
  const [activeTab, setActiveTab] = useState("tickets");
  const [ticketSearch, setTicketSearch] = useState("");
  const [fetchError, setFetchError] = useState("");

  // ── useMemo must be before any early return (Rules of Hooks) ──
  const filteredTickets = useMemo(() => {
    if (!data) return [];
    const q = ticketSearch.trim().toLowerCase();
    if (!q) return data.pendingTickets ?? [];
    return (data.pendingTickets ?? []).filter(
      (t) =>
        `${t.userId?.firstName ?? ""} ${t.userId?.lastName ?? ""}`.toLowerCase().includes(q) ||
        (t.userId?.email ?? "").toLowerCase().includes(q) ||
        (t.eventId?.eventName ?? "").toLowerCase().includes(q) ||
        (t.ticketTypeId?.typeName ?? "").toLowerCase().includes(q)
    );
  }, [data, ticketSearch]);

  const load = async () => {
    setLoading(true);
    setFetchError("");
    try {
      const { data: overview } = await api.get("/admin/overview");
      setData(overview);
    } catch (err) {
      setFetchError(err.response?.data?.message || "Failed to load admin data.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const setActionState = (key, value) =>
    setActionLoading((prev) => ({ ...prev, [key]: value }));

  const approveTicket = async (ticketId) => {
    setActionState(ticketId, true);
    try {
      await api.patch(`/admin/tickets/${ticketId}/approve`);
      setData((prev) => ({
        ...prev,
        pendingTickets: prev.pendingTickets.filter((t) => t._id !== ticketId),
        totals: { ...prev.totals, pendingTickets: Math.max(0, prev.totals.pendingTickets - 1) },
      }));
    } finally {
      setActionState(ticketId, false);
    }
  };

  const rejectTicket = async (ticketId) => {
    setActionState(ticketId, true);
    try {
      await api.patch(`/admin/tickets/${ticketId}/reject`);
      setData((prev) => ({
        ...prev,
        pendingTickets: prev.pendingTickets.filter((t) => t._id !== ticketId),
        totals: { ...prev.totals, pendingTickets: Math.max(0, prev.totals.pendingTickets - 1) },
      }));
    } finally {
      setActionState(ticketId, false);
    }
  };

  const updateOrgVerification = async (orgId, verificationStatus) => {
    const reason = rejectionReason[orgId] || "";
    setActionState(orgId, true);
    try {
      await api.patch(`/admin/organizers/${orgId}`, { verificationStatus, rejectionReason: reason });
      setData((prev) => {
        const wasPending = prev.organizerProfiles.find((p) => p._id === orgId)?.verificationStatus === "pending";
        const isNowPending = verificationStatus === "pending";
        const pendingDelta = wasPending ? -1 : isNowPending ? 1 : 0;
        return {
          ...prev,
          organizerProfiles: prev.organizerProfiles.map((p) =>
            p._id === orgId ? { ...p, verificationStatus } : p
          ),
          totals: {
            ...prev.totals,
            pendingOrganizerProfiles: Math.max(0, prev.totals.pendingOrganizerProfiles + pendingDelta),
          },
        };
      });
    } finally {
      setActionState(orgId, false);
    }
  };

  const [reminderMsg, setReminderMsg] = useState("");
  const [reminderErr, setReminderErr] = useState("");

  const sendReminders = async () => {
    setReminderMsg(""); setReminderErr("");
    try {
      const { data: result } = await api.post("/admin/reminders/send");
      setReminderMsg(result.message || "Reminders sent successfully.");
    } catch (err) {
      setReminderErr(err.response?.data?.message || "Failed to send reminders.");
    }
  };

  if (loading) {
    return (
      <section className="stack">
        <div className="events-shell panel">
          <div className="events-shell__copy">
            <span className="eyebrow">Administration</span>
            <h1>Admin Dashboard</h1>
          </div>
        </div>
        <SkeletonDashboardStats />
        <div className="panel table-wrap">
          <table>
            <tbody>
              <SkeletonTableRows rows={5} cols={6} />
            </tbody>
          </table>
        </div>
      </section>
    );
  }

  if (fetchError || !data) {
    return (
      <section className="stack">
        <div className="panel empty-state">
          <h2>Admin Dashboard</h2>
          <p>{fetchError || "Unable to load dashboard data."}</p>
          <button className="button button--ghost" onClick={load} type="button">Retry</button>
        </div>
      </section>
    );
  }

  const pendingOrgs = (data.organizerProfiles ?? []).filter((p) => p.verificationStatus === "pending");
  const allOrgs = data.organizerProfiles ?? [];

  return (
    <section className="stack">
      <div className="events-shell panel">
        <div className="events-shell__copy">
          <span className="eyebrow">Administration</span>
          <h1>Admin Dashboard</h1>
          <p>Approve organizations, manage ticket requests, and monitor platform activity.</p>
        </div>
        <div className="toolbar">
          <button className="button button--ghost" onClick={sendReminders} type="button">
            Send Tomorrow&apos;s Reminders
          </button>
        </div>
        {reminderMsg && <div className="alert alert--success" style={{ marginTop: "0.75rem" }}>{reminderMsg}</div>}
        {reminderErr && <div className="alert alert--error" style={{ marginTop: "0.75rem" }}>{reminderErr}</div>}
      </div>

      <div className="stats-grid">
        <StatCard label="Total Users" value={data.totals.users} icon={Users} />
        <StatCard label="Total Events" value={data.totals.events} accent="blue" icon={Calendar} />
        <StatCard label="Pending Tickets" value={data.totals.pendingTickets} accent="sun" icon={Ticket} />
        <StatCard label="Pending Organizations" value={data.totals.pendingOrganizerProfiles} accent="coral" icon={Building2} />
      </div>

      {/* Tab navigation */}
      <div className="tab-bar">
        <button
          className={`tab-btn ${activeTab === "tickets" ? "tab-btn--active" : ""}`}
          onClick={() => setActiveTab("tickets")}
          type="button"
        >
          <Clock size={16} />
          Pending Tickets
          {data.totals.pendingTickets > 0 && (
            <span className="nav-badge">{data.totals.pendingTickets}</span>
          )}
        </button>
        <button
          className={`tab-btn ${activeTab === "orgs" ? "tab-btn--active" : ""}`}
          onClick={() => setActiveTab("orgs")}
          type="button"
        >
          <Building2 size={16} />
          Organizations
          {pendingOrgs.length > 0 && (
            <span className="nav-badge">{pendingOrgs.length}</span>
          )}
        </button>
        <button
          className={`tab-btn ${activeTab === "emails" ? "tab-btn--active" : ""}`}
          onClick={() => setActiveTab("emails")}
          type="button"
        >
          Email Logs
        </button>
      </div>

      {/* Pending Tickets Tab */}
      {activeTab === "tickets" && (
        <div className="panel">
          <div className="toolbar" style={{ marginBottom: "1rem" }}>
            <h2 style={{ margin: 0 }}>Pending Ticket Approvals</h2>
            <label className="search-field" style={{ maxWidth: 280 }}>
              <Search size={16} />
              <input
                placeholder="Search by name, event, type…"
                value={ticketSearch}
                onChange={(e) => setTicketSearch(e.target.value)}
              />
            </label>
          </div>
          {filteredTickets.length === 0 ? (
            <div className="empty-state">
              <CheckCircle size={32} />
              <p>{ticketSearch ? "No tickets match your search." : "No pending ticket approvals. All caught up!"}</p>
            </div>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Attendee</th>
                    <th>Event</th>
                    <th>Ticket Type</th>
                    <th>Amount</th>
                    <th>Date</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredTickets.map((ticket) => (
                    <tr key={ticket._id}>
                      <td>
                        <div>
                          <strong>{ticket.userId?.firstName} {ticket.userId?.lastName}</strong>
                          <br />
                          <small className="text-muted">{ticket.userId?.email}</small>
                        </div>
                      </td>
                      <td>
                        <div>
                          <strong>{ticket.eventId?.eventName}</strong>
                          <br />
                          <small className="text-muted">{formatEventDate(ticket.eventId?.eventDate)}</small>
                        </div>
                      </td>
                      <td>{ticket.ticketTypeId?.typeName}</td>
                      <td>${ticket.amountPaid}</td>
                      <td><small>{new Date(ticket.createdAt).toLocaleDateString()}</small></td>
                      <td className="actions-cell">
                        <button
                          className="button button--success button--sm"
                          onClick={() => approveTicket(ticket._id)}
                          disabled={actionLoading[ticket._id]}
                          type="button"
                        >
                          <CheckCircle size={14} />
                          {actionLoading[ticket._id] ? "…" : "Approve"}
                        </button>
                        <button
                          className="button button--danger button--sm"
                          onClick={() => rejectTicket(ticket._id)}
                          disabled={actionLoading[ticket._id]}
                          type="button"
                        >
                          <XCircle size={14} />
                          {actionLoading[ticket._id] ? "…" : "Reject"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Organizations Tab */}
      {activeTab === "orgs" && (
        <div className="panel">
          <h2>Organization Management</h2>
          {allOrgs.length === 0 ? (
            <div className="empty-state">
              <Building2 size={32} />
              <p>No organization registrations yet.</p>
            </div>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Organization</th>
                    <th>Contact</th>
                    <th>Status</th>
                    <th>Submitted</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {allOrgs.map((profile) => (
                    <tr key={profile._id}>
                      <td>
                        <strong>{profile.organizationName}</strong>
                        <br />
                        <small className="text-muted">{profile.userId?.firstName} {profile.userId?.lastName}</small>
                      </td>
                      <td>
                        <small>{profile.userId?.email}</small>
                        <br />
                        <small className="text-muted">{profile.contactNumber}</small>
                      </td>
                      <td>
                        <span className={`status-badge status-badge--${profile.verificationStatus}`}>
                          {profile.verificationStatus}
                        </span>
                      </td>
                      <td><small>{new Date(profile.createdAt).toLocaleDateString()}</small></td>
                      <td className="actions-cell">
                        {profile.verificationStatus !== "approved" && (
                          <button
                            className="button button--success button--sm"
                            onClick={() => updateOrgVerification(profile._id, "approved")}
                            disabled={actionLoading[profile._id]}
                            type="button"
                          >
                            <CheckCircle size={14} />
                            Approve
                          </button>
                        )}
                        {profile.verificationStatus !== "rejected" && (
                          <div className="inline-reject">
                            <input
                              className="form-input form-input--sm"
                              placeholder="Rejection reason (optional)"
                              value={rejectionReason[profile._id] || ""}
                              onChange={(e) =>
                                setRejectionReason((prev) => ({
                                  ...prev,
                                  [profile._id]: e.target.value,
                                }))
                              }
                            />
                            <button
                              className="button button--danger button--sm"
                              onClick={() => updateOrgVerification(profile._id, "rejected")}
                              disabled={actionLoading[profile._id]}
                              type="button"
                            >
                              <XCircle size={14} />
                              Reject
                            </button>
                          </div>
                        )}
                        {profile.verificationStatus === "rejected" && (
                          <button
                            className="button button--ghost button--sm"
                            onClick={() => updateOrgVerification(profile._id, "pending")}
                            type="button"
                          >
                            Reset to Pending
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Email Logs Tab */}
      {activeTab === "emails" && (
        <div className="panel">
          <h2>Recent Email Logs</h2>
          <div className="notification-stack">
            {data.emailLogs.length === 0 ? (
              <p className="text-muted">No email logs yet.</p>
            ) : (
              data.emailLogs.map((email) => (
                <div className="panel notification-card" key={email._id}>
                  <div className="toolbar">
                    <span className="pill pill--sm">{email.category}</span>
                    <small className="text-muted">{new Date(email.createdAt).toLocaleString()}</small>
                  </div>
                  <strong>{email.subject}</strong>
                  <small className="text-muted">To: {email.to}</small>
                  <details>
                    <summary className="text-muted" style={{ cursor: "pointer", fontSize: "13px" }}>
                      View email content
                    </summary>
                    <div
                      className="email-preview"
                      dangerouslySetInnerHTML={{ __html: email.html }}
                    />
                  </details>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </section>
  );
}

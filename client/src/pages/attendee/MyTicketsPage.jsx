import { useEffect, useState } from "react";
import { Clock, QrCode, Ticket, XCircle, CheckCircle } from "lucide-react";
import api from "../../api/client";
import LoadingSpinner from "../../components/common/LoadingSpinner.jsx";
import { SkeletonList } from "../../components/common/Skeleton.jsx";
import { formatEventDate } from "../../utils/eventHelpers.js";

const STATUS_CONFIG = {
  pendingApproval: { label: "Pending Approval", icon: Clock, className: "status-badge--pending" },
  confirmed: { label: "Confirmed", icon: CheckCircle, className: "status-badge--confirmed" },
  cancelled: { label: "Cancelled", icon: XCircle, className: "status-badge--cancelled" },
  rejected: { label: "Rejected", icon: XCircle, className: "status-badge--rejected" },
  pending: { label: "Pending", icon: Clock, className: "status-badge--pending" },
};

export default function MyTicketsPage() {
  const [tickets, setTickets] = useState([]);
  const [qrImages, setQrImages] = useState({});
  const [qrLoading, setQrLoading] = useState({});
  const [loading, setLoading] = useState(true);
  const [cancelLoading, setCancelLoading] = useState({});

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const { data } = await api.get("/tickets/my");
        setTickets(data);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const fetchQr = async (ticketId) => {
    if (qrImages[ticketId] || qrLoading[ticketId]) return;
    setQrLoading((prev) => ({ ...prev, [ticketId]: true }));
    try {
      const { data } = await api.get(`/tickets/${ticketId}/qrcode`);
      if (data.qrImage) {
        setQrImages((prev) => ({ ...prev, [ticketId]: data.qrImage }));
      } else {
        setQrImages((prev) => ({ ...prev, [ticketId]: "unavailable" }));
      }
    } catch (_err) {
      setQrImages((prev) => ({ ...prev, [ticketId]: "unavailable" }));
    } finally {
      setQrLoading((prev) => ({ ...prev, [ticketId]: false }));
    }
  };

  const STATUS_PRINT_LABELS = {
    pendingApproval: "Pending Approval",
    confirmed: "Confirmed",
    cancelled: "Cancelled",
    rejected: "Rejected",
  };

  const printTicket = (ticket, qrImage) => {
    const win = window.open("", "_blank", "width=720,height=900");
    if (!win) return;
    const dateStr = ticket.eventId?.eventDate
      ? new Date(ticket.eventId.eventDate).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })
      : "TBD";
    win.document.write(`<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>Ticket — ${ticket.eventId?.eventName || "Event"}</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: Arial, sans-serif; background: #fff; padding: 40px; color: #111; }
    .card { max-width: 520px; margin: 0 auto; border: 1px solid #e5e7eb; border-radius: 16px; overflow: hidden; }
    .card__header { background: #0f766e; padding: 22px 28px; }
    .card__header h1 { color: #fff; font-size: 20px; font-weight: 700; }
    .card__header p { color: rgba(255,255,255,.75); font-size: 13px; margin-top: 4px; }
    .card__body { padding: 24px 28px; display: grid; gap: 14px; }
    .row { display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; }
    .label { font-size: 12px; color: #6b7280; margin-bottom: 2px; }
    .value { font-size: 14px; font-weight: 600; }
    .ref { font-family: monospace; color: #0f766e; font-size: 15px; font-weight: 700; }
    .divider { border: none; border-top: 1px dashed #e5e7eb; margin: 4px 0; }
    .qr-wrap { text-align: center; padding: 16px 0; }
    .qr-wrap img { width: 160px; height: 160px; }
    .qr-wrap p { font-size: 11px; color: #9ca3af; margin-top: 8px; }
    .footer { background: #f9fafb; padding: 12px 28px; text-align: center; font-size: 11px; color: #9ca3af; border-top: 1px solid #e5e7eb; }
    .status { display: inline-block; padding: 3px 10px; border-radius: 20px; font-size: 12px; font-weight: 600; background: #d1fae5; color: #065f46; }
    @media print { body { padding: 0; } }
  </style>
</head>
<body>
  <div class="card">
    <div class="card__header">
      <h1>${ticket.eventId?.eventName || "Event"}</h1>
      <p>${ticket.ticketTypeId?.typeName || "General"} &middot; ${dateStr}</p>
    </div>
    <div class="card__body">
      <div class="row">
        <div><div class="label">Location</div><div class="value">${ticket.eventId?.location || "TBD"}</div></div>
        <div><span class="status">${STATUS_PRINT_LABELS[ticket.bookingStatus] ?? ticket.bookingStatus}</span></div>
      </div>
      <hr class="divider" />
      <div class="row">
        <div><div class="label">Booking Reference</div><div class="ref">${ticket.bookingReference}</div></div>
        <div>
          <div class="label">Amount Paid</div>
          <div class="value">$${ticket.amountPaid}${ticket.discountCode ? ` <span style="font-size:11px;color:#15803d;">(${ticket.discountPercent}% promo)</span>` : ""}</div>
        </div>
      </div>
      <hr class="divider" />
      ${qrImage && qrImage !== "unavailable" ? `
      <div class="qr-wrap">
        <img src="${qrImage}" alt="QR code" />
        <p>Present this QR code at the event entrance</p>
      </div>` : ""}
    </div>
    <div class="footer">EventSphere — Event Management Platform</div>
  </div>
  <script>window.onload = function(){ window.print(); };<\/script>
</body>
</html>`);
    win.document.close();
  };

  const cancelTicket = async (ticketId) => {
    if (!window.confirm("Are you sure you want to cancel this ticket? This cannot be undone.")) return;
    setCancelLoading((prev) => ({ ...prev, [ticketId]: true }));
    try {
      await api.patch(`/tickets/${ticketId}/cancel`);
      const { data } = await api.get("/tickets/my");
      setTickets(data);
    } catch (err) {
      alert(err.response?.data?.message || "Failed to cancel ticket.");
    } finally {
      setCancelLoading((prev) => ({ ...prev, [ticketId]: false }));
    }
  };

  const getStatusConfig = (ticket) => {
    if (ticket.qrCode?.isUsed) return { label: "Used / Attended", icon: CheckCircle, className: "status-badge--attended" };
    return STATUS_CONFIG[ticket.bookingStatus] || STATUS_CONFIG.pending;
  };

  if (loading) {
    return (
      <section className="stack">
        <div className="events-shell panel">
          <div className="events-shell__copy">
            <span className="eyebrow">My Tickets</span>
            <h1>Your Tickets</h1>
          </div>
        </div>
        <SkeletonList rows={5} />
      </section>
    );
  }

  const activeCount = tickets.filter((t) => t.bookingStatus === "confirmed" && !t.qrCode?.isUsed).length;
  const pendingCount = tickets.filter((t) => t.bookingStatus === "pendingApproval").length;

  return (
    <section className="stack">
      <div className="events-shell panel">
        <div className="events-shell__copy">
          <span className="eyebrow">Ticket Wallet</span>
          <h1>
            <Ticket size={28} style={{ display: "inline", marginRight: 8, verticalAlign: "middle" }} />
            My Tickets
          </h1>
          <p>Your tickets are stored here. Show the QR code at the event entrance for check-in.</p>
        </div>
        <div className="events-shell__stats">
          <div>
            <strong>{tickets.length}</strong>
            <span>Total tickets</span>
          </div>
          <div>
            <strong>{activeCount}</strong>
            <span>Active tickets</span>
          </div>
          <div>
            <strong>{pendingCount}</strong>
            <span>Pending approval</span>
          </div>
        </div>
      </div>

      {pendingCount > 0 && (
        <div className="alert alert--info">
          <Clock size={18} />
          <p>
            You have {pendingCount} ticket{pendingCount > 1 ? "s" : ""} awaiting admin approval.
            You will receive an email once your ticket is confirmed.
          </p>
        </div>
      )}

      <div className="ticket-grid">
        {tickets.map((ticket) => {
          const statusConfig = getStatusConfig(ticket);
          const StatusIcon = statusConfig.icon;
          const isConfirmed = ticket.bookingStatus === "confirmed";
          const isPending = ticket.bookingStatus === "pendingApproval";
          const isCancellable = isConfirmed || isPending;

          return (
            <div className="panel ticket-card" key={ticket._id}>
              <div className="ticket-card__header">
                <span className="pill pill--sm">{ticket.ticketTypeId?.typeName || "Ticket"}</span>
                <span className={`status-badge ${statusConfig.className}`}>
                  <StatusIcon size={12} />
                  {statusConfig.label}
                </span>
              </div>

              <h3 className="ticket-card__event">{ticket.eventId?.eventName}</h3>

              <div className="ticket-card__details">
                <div className="ticket-detail">
                  <span className="ticket-detail__label">Date</span>
                  <span className="ticket-detail__value">{formatEventDate(ticket.eventId?.eventDate)}</span>
                </div>
                <div className="ticket-detail">
                  <span className="ticket-detail__label">Venue</span>
                  <span className="ticket-detail__value">{ticket.eventId?.location}</span>
                </div>
                <div className="ticket-detail">
                  <span className="ticket-detail__label">Reference</span>
                  <span className="ticket-detail__value ticket-detail__value--mono">{ticket.bookingReference}</span>
                </div>
                <div className="ticket-detail">
                  <span className="ticket-detail__label">Amount Paid</span>
                  <span className="ticket-detail__value">
                    ${ticket.amountPaid}
                    {ticket.discountCode && (
                      <span
                        className="pill pill--sm"
                        style={{ marginLeft: "0.4rem", background: "#dcfce7", color: "#15803d", fontSize: "0.7rem" }}
                      >
                        {ticket.discountPercent}% off · {ticket.discountCode}
                      </span>
                    )}
                  </span>
                </div>
              </div>

              {/* QR code section */}
              {isConfirmed && (
                <div className="ticket-card__qr">
                  {qrImages[ticket._id] === "unavailable" ? (
                    <div className="alert alert--error">
                      <p>QR code temporarily unavailable.</p>
                    </div>
                  ) : qrImages[ticket._id] ? (
                    <div className="qr-container">
                      <img
                        className="qr-image"
                        src={qrImages[ticket._id]}
                        alt="Ticket QR code — scan at entry"
                      />
                      <p className="text-muted qr-hint">
                        Show this QR code at the event entrance
                      </p>
                    </div>
                  ) : (
                    <button
                      className="button button--ghost button--full"
                      onClick={() => fetchQr(ticket._id)}
                      disabled={qrLoading[ticket._id]}
                      type="button"
                    >
                      <QrCode size={16} />
                      {qrLoading[ticket._id] ? "Loading QR…" : "Show QR Code"}
                    </button>
                  )}
                </div>
              )}

              {isPending && (
                <div className="ticket-card__pending-notice">
                  <Clock size={16} />
                  <p>Your QR code will be available once an admin approves your ticket.</p>
                </div>
              )}

              {/* Actions */}
              <div className="ticket-card__actions">
                {isConfirmed && qrImages[ticket._id] && qrImages[ticket._id] !== "unavailable" && (
                  <button
                    className="button button--ghost button--sm"
                    onClick={() => printTicket(ticket, qrImages[ticket._id])}
                    type="button"
                  >
                    Print Ticket
                  </button>
                )}
                {isCancellable && (
                  <button
                    className="button button--danger button--ghost button--sm"
                    onClick={() => cancelTicket(ticket._id)}
                    disabled={cancelLoading[ticket._id]}
                    type="button"
                  >
                    {cancelLoading[ticket._id] ? "Cancelling…" : "Cancel Ticket"}
                  </button>
                )}
              </div>
            </div>
          );
        })}

        {tickets.length === 0 && (
          <div className="panel empty-state">
            <Ticket size={48} />
            <h3>No tickets yet</h3>
            <p>Your tickets will appear here after you book an event.</p>
            <a className="button" href="/events">Browse Events</a>
          </div>
        )}
      </div>
    </section>
  );
}

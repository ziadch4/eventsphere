import { useEffect, useState } from "react";
import { useSearchParams, Link } from "react-router-dom";
import { CheckCircle, XCircle, Clock, CalendarDays, MapPin, Ticket } from "lucide-react";
import api from "../../api/client";

export default function VerifyTicketPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("t");
  const [status, setStatus] = useState("loading");
  const [info, setInfo] = useState(null);

  useEffect(() => {
    if (!token) { setStatus("invalid"); return; }
    api.get(`/verify-ticket?t=${encodeURIComponent(token)}`)
      .then(({ data }) => { setInfo(data); setStatus("done"); })
      .catch(() => setStatus("invalid"));
  }, [token]);

  if (status === "loading") {
    return (
      <div className="verify-shell">
        <div className="verify-card">
          <div className="verify-card__spinner" />
          <p>Verifying ticket…</p>
        </div>
      </div>
    );
  }

  if (status === "invalid" || !info) {
    return (
      <div className="verify-shell">
        <div className="verify-card verify-card--invalid">
          <div className="verify-card__icon verify-card__icon--red">
            <XCircle size={36} />
          </div>
          <h1>Invalid Ticket</h1>
          <p>This QR code is not recognized or has expired.</p>
          <Link className="button button--ghost" to="/">EventSphere Home</Link>
        </div>
      </div>
    );
  }

  const isValid = info.valid;
  const isUsed = info.isUsed;

  return (
    <div className="verify-shell">
      <div className={`verify-card ${isValid ? "verify-card--valid" : "verify-card--denied"}`}>
        <div className={`verify-card__icon ${isValid ? "verify-card__icon--green" : "verify-card__icon--red"}`}>
          {isValid ? <CheckCircle size={36} /> : isUsed ? <XCircle size={36} /> : <Clock size={36} />}
        </div>

        <h1>{isValid ? "Valid Ticket" : isUsed ? "Already Used" : "Ticket Invalid"}</h1>
        <p className="verify-card__sub">
          {isValid
            ? "This ticket is confirmed and ready for entry."
            : isUsed
            ? "This ticket has already been scanned and used."
            : `Ticket status: ${info.status}`}
        </p>

        <div className="verify-card__divider" />

        <div className="verify-card__details">
          <div className="verify-card__row">
            <Ticket size={15} />
            <div>
              <span className="verify-card__label">Event</span>
              <strong>{info.eventName}</strong>
            </div>
          </div>
          <div className="verify-card__row">
            <CalendarDays size={15} />
            <div>
              <span className="verify-card__label">Date</span>
              <strong>{info.eventDate ? new Date(info.eventDate).toLocaleString([], { dateStyle: "medium", timeStyle: "short" }) : "TBD"}</strong>
            </div>
          </div>
          <div className="verify-card__row">
            <MapPin size={15} />
            <div>
              <span className="verify-card__label">Venue</span>
              <strong>{info.location || "TBD"}</strong>
            </div>
          </div>
        </div>

        <div className="verify-card__divider" />

        <div className="verify-card__footer">
          <div className="verify-card__meta">
            <span>{info.ticketType}</span>
            <span>{info.attendeeName}</span>
          </div>
          <code className="verify-card__ref">{info.bookingReference}</code>
        </div>

        <div className="verify-card__brand">
          <Link to="/">EventSphere</Link>
        </div>
      </div>
    </div>
  );
}

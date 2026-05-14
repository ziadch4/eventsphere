import { useEffect, useState } from "react";
import { Link, useLocation, Navigate } from "react-router-dom";
import { CheckCircle2, CalendarDays, MapPin, Ticket, Clock, Tag, ArrowRight } from "lucide-react";
import { formatEventDate } from "../../utils/eventHelpers.js";

export default function BookingConfirmationPage() {
  const { state } = useLocation();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setVisible(true), 60);
    return () => clearTimeout(t);
  }, []);

  if (!state) return <Navigate to="/events" replace />;

  const hasDiscount = state.discountPercent > 0;

  return (
    <div className={`confirm-shell ${visible ? "confirm-shell--visible" : ""}`}>
      {/* ── Success header ── */}
      <div className="confirm-hero">
        <div className="confirm-hero__icon">
          <CheckCircle2 size={40} strokeWidth={2} />
        </div>
        <h1 className="confirm-hero__title">Booking Submitted!</h1>
        <p className="confirm-hero__sub">
          Your payment was successful. Your booking is pending admin approval —
          you'll receive an email once it's confirmed.
        </p>
      </div>

      {/* ── Ticket receipt card ── */}
      <div className="confirm-receipt">
        <div className="confirm-receipt__header">
          <Ticket size={18} />
          <span>{state.event?.eventName}</span>
        </div>

        <div className="confirm-receipt__body">
          <div className="confirm-rows">
            {state.event?.eventDate && (
              <div className="confirm-row">
                <span className="confirm-row__label">
                  <CalendarDays size={13} /> Date
                </span>
                <span className="confirm-row__value">{formatEventDate(state.event.eventDate)}</span>
              </div>
            )}
            {state.event?.location && (
              <div className="confirm-row">
                <span className="confirm-row__label">
                  <MapPin size={13} /> Venue
                </span>
                <span className="confirm-row__value">{state.event.location}</span>
              </div>
            )}
            <div className="confirm-row">
              <span className="confirm-row__label">
                <Ticket size={13} /> Tickets
              </span>
              <span className="confirm-row__value">{state.quantity}</span>
            </div>
            <div className="confirm-row">
              <span className="confirm-row__label">Reference</span>
              <span className="confirm-row__value confirm-row__value--mono">{state.bookingReference}</span>
            </div>
          </div>

          <div className="confirm-receipt__divider" />

          <div className="confirm-price-block">
            {hasDiscount ? (
              <>
                <div className="confirm-price-row">
                  <span>Subtotal</span>
                  <span>${state.originalAmount?.toFixed(2)}</span>
                </div>
                <div className="confirm-price-row confirm-price-row--discount">
                  <span>
                    <Tag size={12} /> Discount ({state.discountPercent}% · <em>{state.discountCode}</em>)
                  </span>
                  <span>−${state.discountAmount?.toFixed(2)}</span>
                </div>
                <div className="confirm-price-row confirm-price-row--total">
                  <strong>Total Paid</strong>
                  <strong>${state.amountPaid?.toFixed(2)}</strong>
                </div>
              </>
            ) : (
              <div className="confirm-price-row confirm-price-row--total">
                <strong>Total Paid</strong>
                <strong>${typeof state.amountPaid === "number" ? state.amountPaid.toFixed(2) : state.amountPaid}</strong>
              </div>
            )}
          </div>
        </div>

        <div className="confirm-receipt__footer">
          <Clock size={13} />
          <span>
            Status: <strong>Pending Approval</strong> — you'll be notified by email once confirmed.
          </span>
        </div>
      </div>

      {/* ── Actions ── */}
      <div className="confirm-actions">
        <Link className="button" to="/my-tickets">
          <Ticket size={15} />
          View My Tickets
        </Link>
        <Link className="button button--ghost" to="/events">
          Browse More Events
          <ArrowRight size={15} />
        </Link>
      </div>
    </div>
  );
}

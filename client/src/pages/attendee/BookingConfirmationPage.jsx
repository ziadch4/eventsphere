import { Link, useLocation, Navigate } from "react-router-dom";

export default function BookingConfirmationPage() {
  const { state } = useLocation();

  if (!state) {
    return <Navigate to="/events" replace />;
  }

  return (
    <section className="panel stack">
      <span className="pill">Booking Confirmed</span>
      <h1>{state.event.eventName}</h1>
      <div className="summary-grid">
        <div>
          <strong>Reference</strong>
          <p>{state.bookingReference}</p>
        </div>
        <div>
          <strong>Tickets</strong>
          <p>{state.quantity}</p>
        </div>
        <div>
          <strong>Payment Status</strong>
          <p>{state.paymentStatus}</p>
        </div>
        <div>
          <strong>Total Paid</strong>
          <p>${state.amountPaid}</p>
        </div>
      </div>
      <Link className="button" to="/my-tickets">
        View My Tickets
      </Link>
    </section>
  );
}

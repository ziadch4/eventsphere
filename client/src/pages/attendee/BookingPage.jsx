import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { AlertCircle, CheckCircle2, Tag, Lock, CreditCard, ShieldCheck } from "lucide-react";
import api from "../../api/client";
import LoadingSpinner from "../../components/common/LoadingSpinner.jsx";
import { useAuth } from "../../context/AuthContext.jsx";

const FAIL_CARD = "0000000000000000";

const formatCardNumber = (raw) => {
  const digits = raw.replace(/\D/g, "").slice(0, 16);
  return digits.replace(/(.{4})/g, "$1 ").trim();
};

const formatExpiry = (raw) => {
  const digits = raw.replace(/\D/g, "").slice(0, 4);
  if (digits.length >= 3) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  return digits;
};

export default function BookingPage() {
  const { eventId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  // Booking state
  const [eventData, setEventData] = useState(null);
  const [ticketTypeId, setTicketTypeId] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [processingMsg, setProcessingMsg] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Promo code state
  const [promoInput, setPromoInput] = useState("");
  const [promoApplying, setPromoApplying] = useState(false);
  const [promoError, setPromoError] = useState("");
  const [promoSuccess, setPromoSuccess] = useState("");
  const [appliedDiscount, setAppliedDiscount] = useState(null);

  // Payment form state
  const [cardName, setCardName] = useState("");
  const [cardNumber, setCardNumber] = useState("");
  const [cardExpiry, setCardExpiry] = useState("");
  const [cardCvv, setCardCvv] = useState("");

  const isBlockedRole = user?.role === "organization" || user?.role === "host";

  useEffect(() => {
    if (isBlockedRole) return;
    const load = async () => {
      setLoading(true);
      try {
        const { data } = await api.get(`/events/${eventId}`);
        setEventData(data);
        setTicketTypeId(data.ticketTypes[0]?._id || "");
        setError("");
      } catch (requestError) {
        setError(requestError.response?.data?.message || "Unable to load event details.");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [eventId, isBlockedRole]);

  const selectedTicketType = useMemo(
    () => eventData?.ticketTypes.find((t) => t._id === ticketTypeId),
    [eventData, ticketTypeId]
  );

  const subtotal = useMemo(
    () => (selectedTicketType ? selectedTicketType.price * quantity : 0),
    [selectedTicketType, quantity]
  );

  const discountAmount = useMemo(
    () => (appliedDiscount ? parseFloat(((subtotal * appliedDiscount.discountPercent) / 100).toFixed(2)) : 0),
    [subtotal, appliedDiscount]
  );

  const total = useMemo(
    () => parseFloat((subtotal - discountAmount).toFixed(2)),
    [subtotal, discountAmount]
  );

  const resetDiscount = () => {
    setAppliedDiscount(null);
    setPromoSuccess("");
    setPromoError("");
  };

  const handleApplyPromo = async () => {
    if (!promoInput.trim()) return;
    setPromoApplying(true);
    setPromoError("");
    setPromoSuccess("");
    setAppliedDiscount(null);
    try {
      const { data } = await api.post("/bookings/validate-promo", { code: promoInput });
      setAppliedDiscount({ code: data.code, discountPercent: data.discountPercent });
      setPromoSuccess(`Discount applied: ${data.discountPercent}% off`);
    } catch (err) {
      setPromoError(err.response?.data?.message || "Invalid discount code");
    } finally {
      setPromoApplying(false);
    }
  };

  const handleRemovePromo = () => {
    setAppliedDiscount(null);
    setPromoInput("");
    setPromoSuccess("");
    setPromoError("");
  };

  if (isBlockedRole) {
    const roleLabel = user?.role === "host" ? "Host" : "Organization";
    return (
      <section className="panel empty-state">
        <h3>{roleLabel} accounts cannot book tickets</h3>
        <p>
          {user?.role === "host"
            ? "Host accounts cannot purchase tickets. Please use an attendee account."
            : "Organization accounts cannot purchase tickets. Please use an attendee account."}
        </p>
        <button className="button button--ghost" onClick={() => navigate(-1)} type="button">Go Back</button>
      </section>
    );
  }

  const validateCard = () => {
    const raw = cardNumber.replace(/\s/g, "");
    if (!cardName.trim()) return "Please enter the cardholder name.";
    if (raw.length !== 16 || !/^\d+$/.test(raw)) return "Please enter a valid 16-digit card number.";
    const expiryMatch = cardExpiry.match(/^(\d{2})\/(\d{2})$/);
    if (!expiryMatch) return "Please enter a valid expiry date (MM/YY).";
    const month = parseInt(expiryMatch[1], 10);
    const year = parseInt(expiryMatch[2], 10) + 2000;
    const now = new Date();
    if (month < 1 || month > 12) return "Expiry month must be between 01 and 12.";
    if (year < now.getFullYear() || (year === now.getFullYear() && month < now.getMonth() + 1)) {
      return "Your card has expired. Please use a valid card.";
    }
    if (!/^\d{3,4}$/.test(cardCvv)) return "Please enter a valid CVV (3–4 digits).";
    return null;
  };

  const handleBooking = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    const cardError = validateCard();
    if (cardError) {
      setError(cardError);
      return;
    }

    const rawCard = cardNumber.replace(/\s/g, "");
    const isDeclined = rawCard === FAIL_CARD;

    setSubmitting(true);
    setProcessingMsg("Processing payment…");
    await new Promise((r) => setTimeout(r, 1500));

    if (isDeclined) {
      setProcessingMsg("");
      setSubmitting(false);
      setError("Your card was declined. Please check your card details or try a different card.");
      return;
    }

    setProcessingMsg("Confirming your booking…");
    try {
      const { data } = await api.post("/bookings", {
        eventId,
        ticketTypeId,
        quantity,
        forceSuccess: true,
        ...(appliedDiscount ? { discountCode: appliedDiscount.code } : {}),
      });
      setSuccess("Payment successful! Redirecting…");
      navigate("/booking-confirmation", { state: data });
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
          "Booking could not be completed. Please check your selection and try again."
      );
    } finally {
      setSubmitting(false);
      setProcessingMsg("");
    }
  };

  if (loading) return <LoadingSpinner label="Preparing checkout…" />;
  if (!eventData) {
    return (
      <section className="panel empty-state">
        <h3>Checkout unavailable</h3>
        <p>{error || "We could not load this event right now."}</p>
      </section>
    );
  }

  return (
    <div className="checkout-shell">

      {/* ── Left column: Order summary ── */}
      <div className="checkout-summary">
        <div>
          <span className="pill">Secure Checkout</span>
          <h1 className="checkout-title">{eventData.event.eventName}</h1>
          <p className="checkout-desc">{eventData.event.description}</p>
        </div>

        <div className="order-summary-card">
          <h3 className="order-summary-heading">Order Summary</h3>

          <div className="order-summary-fields">
            <label className="co-label">
              Ticket Type
              <select
                value={ticketTypeId}
                onChange={(e) => { setTicketTypeId(e.target.value); resetDiscount(); }}
                disabled={submitting}
              >
                {eventData.ticketTypes.map((t) => (
                  <option key={t._id} value={t._id}>
                    {t.typeName} — ${t.price}
                    {t.quota - t.soldCount === 0 ? " (Sold out)" : ` · ${t.quota - t.soldCount} left`}
                  </option>
                ))}
              </select>
            </label>

            <label className="co-label">
              Quantity
              <input
                type="number"
                min="1"
                max="10"
                value={quantity}
                onChange={(e) => { setQuantity(Number(e.target.value)); resetDiscount(); }}
                disabled={submitting}
              />
            </label>
          </div>

          {/* Promo code */}
          <div className="promo-row" style={{ marginTop: "1rem" }}>
            <Tag size={15} className="promo-icon" />
            <input
              className="promo-input"
              type="text"
              placeholder="Discount code (optional)"
              value={promoInput}
              onChange={(e) => setPromoInput(e.target.value)}
              disabled={!!appliedDiscount || submitting}
            />
            {appliedDiscount ? (
              <button type="button" className="button button--ghost button--sm" onClick={handleRemovePromo}>
                Remove
              </button>
            ) : (
              <button
                type="button"
                className="button button--ghost button--sm"
                onClick={handleApplyPromo}
                disabled={promoApplying || !promoInput.trim() || submitting}
              >
                {promoApplying ? "Checking…" : "Apply"}
              </button>
            )}
          </div>
          {promoSuccess && (
            <p className="success-text" style={{ marginTop: "0.45rem", fontSize: "0.85rem" }}>
              <CheckCircle2 size={13} /> {promoSuccess}
            </p>
          )}
          {promoError && (
            <p className="error-text" style={{ marginTop: "0.45rem", fontSize: "0.85rem" }}>
              <AlertCircle size={13} /> {promoError}
            </p>
          )}

          {/* Price breakdown */}
          <div className="co-price-breakdown">
            <div className="co-price-row">
              <span>{quantity} × {selectedTicketType?.typeName || "Ticket"}</span>
              <span>${subtotal.toFixed(2)}</span>
            </div>
            {appliedDiscount && (
              <div className="co-price-row co-price-row--discount">
                <span>Discount — {appliedDiscount.discountPercent}% off (<em>{appliedDiscount.code}</em>)</span>
                <span>−${discountAmount.toFixed(2)}</span>
              </div>
            )}
            <div className="co-price-row co-price-row--total">
              <strong>Total due</strong>
              <strong>${total.toFixed(2)}</strong>
            </div>
          </div>
        </div>

        <div className="checkout-trust">
          <span><ShieldCheck size={13} /> Secure checkout</span>
          <span><Lock size={13} /> Encrypted payment</span>
        </div>
      </div>

      {/* ── Right column: Payment form ── */}
      <form className="checkout-payment" onSubmit={handleBooking}>

        {/* Header */}
        <div className="payment-header">
          <Lock size={15} />
          <span>Payment Details</span>
          <div className="card-brands">
            <span className="card-brand">VISA</span>
            <span className="card-brand">MC</span>
            <span className="card-brand">AMEX</span>
          </div>
        </div>

        {/* Card fields */}
        <div className="payment-body">
          <label className="co-label">
            Cardholder Name
            <input
              type="text"
              placeholder="Name as shown on card"
              value={cardName}
              onChange={(e) => setCardName(e.target.value)}
              autoComplete="cc-name"
              disabled={submitting}
            />
          </label>

          <label className="co-label">
            Card Number
            <div className="card-num-wrap">
              <CreditCard size={15} className="card-num-icon" />
              <input
                className="card-num-input"
                type="text"
                inputMode="numeric"
                placeholder="1234  5678  9012  3456"
                value={cardNumber}
                onChange={(e) => setCardNumber(formatCardNumber(e.target.value))}
                autoComplete="cc-number"
                maxLength={19}
                disabled={submitting}
              />
            </div>
          </label>

          <div className="payment-row-2">
            <label className="co-label">
              Expiry Date
              <input
                type="text"
                inputMode="numeric"
                placeholder="MM/YY"
                value={cardExpiry}
                onChange={(e) => setCardExpiry(formatExpiry(e.target.value))}
                autoComplete="cc-exp"
                maxLength={5}
                disabled={submitting}
              />
            </label>
            <label className="co-label">
              CVV
              <input
                type="password"
                inputMode="numeric"
                placeholder="•••"
                value={cardCvv}
                onChange={(e) => setCardCvv(e.target.value.replace(/\D/g, "").slice(0, 4))}
                autoComplete="cc-csc"
                maxLength={4}
                disabled={submitting}
              />
            </label>
          </div>

          {/* Processing animation */}
          {processingMsg && (
            <div className="payment-processing">
              <span className="payment-spinner" />
              {processingMsg}
            </div>
          )}

          {/* Error alert */}
          {error && !processingMsg && (
            <div className="payment-alert payment-alert--error">
              <AlertCircle size={15} />
              <span>{error}</span>
            </div>
          )}

          {/* Success alert */}
          {success && (
            <div className="payment-alert payment-alert--success">
              <CheckCircle2 size={15} />
              <span>{success}</span>
            </div>
          )}

          <button
            className="button payment-pay-btn"
            type="submit"
            disabled={submitting || !ticketTypeId}
          >
            {submitting
              ? (processingMsg || "Processing…")
              : `Pay $${total.toFixed(2)}`}
          </button>

          <p className="payment-note">
            <Lock size={11} />
            Your booking will be submitted for approval after payment is completed.
          </p>

        </div>
      </form>
    </div>
  );
}

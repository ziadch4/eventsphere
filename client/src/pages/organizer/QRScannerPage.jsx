import { useEffect, useRef, useState } from "react";
import { useLocation, useParams } from "react-router-dom";
import { AlertTriangle, CheckCircle, QrCode, XCircle, ScanLine } from "lucide-react";
import api from "../../api/client";

export default function QRScannerPage() {
  const { eventId, eventId: hostEventId } = useParams();
  const location = useLocation();
  const resolvedEventId = eventId || hostEventId;
  const eventName = location.state?.eventName;

  const scannerRef = useRef(null);
  const pendingRef = useRef(false); // prevents double-scan while confirm is shown
  const [manualCode, setManualCode] = useState("");
  const [result, setResult] = useState(null);
  const [scannerError, setScannerError] = useState("");
  const [pendingCode, setPendingCode] = useState(null); // QR detected, waiting for host to confirm
  const [confirming, setConfirming] = useState(false);

  const extractToken = (raw) => {
    if (raw.startsWith("http")) {
      try {
        const url = new URL(raw);
        return url.searchParams.get("t") || raw;
      } catch (_) { return raw; }
    }
    return raw;
  };

  const processCode = async (rawData) => {
    if (!resolvedEventId) return;
    const qrData = extractToken(rawData);
    setConfirming(true);
    try {
      const { data } = await api.post("/checkin/scan", { qrData, eventId: resolvedEventId });
      setResult({
        success: true,
        alreadyScanned: false,
        message: data.message,
        attendee: data.attendee,
        bookingReference: data.bookingReference,
      });
    } catch (error) {
      const msg = error.response?.data?.message || "Check-in failed. Please try again.";
      const alreadyScanned = msg.toLowerCase().includes("already been scanned") ||
        msg.toLowerCase().includes("already been used") ||
        msg.toLowerCase().includes("already recorded");
      setResult({ success: false, alreadyScanned, message: msg });
    } finally {
      setConfirming(false);
      setPendingCode(null);
      pendingRef.current = false;
    }
  };

  const handleConfirm = () => {
    if (pendingCode) processCode(pendingCode);
  };

  const handleCancel = () => {
    setPendingCode(null);
    pendingRef.current = false;
  };

  const resetForNext = () => {
    setResult(null);
    setPendingCode(null);
    pendingRef.current = false;
  };

  useEffect(() => {
    if (!resolvedEventId) return undefined;

    let scanner = null;

    const initScanner = async () => {
      try {
        const { Html5QrcodeScanner } = await import("html5-qrcode");
        scanner = new Html5QrcodeScanner(
          "qr-reader",
          { fps: 10, qrbox: { width: 260, height: 260 } },
          false
        );
        scanner.render(
          (decodedText) => {
            // Only capture if nothing is pending yet
            if (pendingRef.current) return;
            pendingRef.current = true;
            setPendingCode(decodedText);
          },
          () => {}
        );
        scannerRef.current = scanner;
      } catch (_err) {
        setScannerError("Camera scanner unavailable. Please use manual entry below.");
      }
    };

    initScanner();

    return () => {
      if (scannerRef.current) {
        scannerRef.current.clear().catch(() => {});
        scannerRef.current = null;
      }
    };
  }, [resolvedEventId]);

  const handleManualSubmit = (e) => {
    e.preventDefault();
    if (manualCode.trim()) {
      processCode(manualCode.trim());
      setManualCode("");
    }
  };

  return (
    <section className="stack">
      <div className="events-shell panel">
        <div className="events-shell__copy">
          <span className="eyebrow">Check-In Scanner</span>
          <h1>
            <QrCode size={28} style={{ display: "inline", marginRight: 8, verticalAlign: "middle" }} />
            QR Check-In
          </h1>
          {eventName && <p>Event: <strong>{eventName}</strong></p>}
        </div>
      </div>

      {!resolvedEventId && (
        <div className="panel empty-state">
          <QrCode size={48} />
          <h3>No event selected</h3>
          <p>Please navigate to an event and select &ldquo;QR Check-In&rdquo;.</p>
        </div>
      )}

      {resolvedEventId && (
        <>
          {/* ── Result display ── */}
          {result && (
            <div className={`panel check-in-result ${
              result.success
                ? "check-in-result--success"
                : result.alreadyScanned
                  ? "check-in-result--warning"
                  : "check-in-result--error"
            }`}>
              {result.success ? (
                <>
                  <CheckCircle size={40} />
                  <h2>Entry Confirmed!</h2>
                  {result.attendee && (
                    <p>
                      <strong>{result.attendee.name}</strong>
                      {result.attendee.email && ` — ${result.attendee.email}`}
                    </p>
                  )}
                  {result.bookingReference && (
                    <p>Ref: <code>{result.bookingReference}</code></p>
                  )}
                </>
              ) : result.alreadyScanned ? (
                <>
                  <AlertTriangle size={40} />
                  <h2>Ticket Already Scanned</h2>
                  <p>This ticket was already used for entry. Duplicate scan — access denied.</p>
                </>
              ) : (
                <>
                  <XCircle size={40} />
                  <h2>Entry Denied</h2>
                  <p>{result.message}</p>
                </>
              )}
              <button className="button button--ghost" onClick={resetForNext} type="button">
                Scan Next Ticket
              </button>
            </div>
          )}

          {/* ── Confirm prompt ── */}
          {pendingCode && !result && (
            <div className="panel check-in-confirm">
              <div className="check-in-confirm__icon">
                <ScanLine size={32} />
              </div>
              <h2>QR Code Detected</h2>
              <p className="text-muted">A ticket QR code has been detected. Tap <strong>Confirm Check-In</strong> to process entry.</p>
              <div className="check-in-confirm__actions">
                <button
                  className="button"
                  onClick={handleConfirm}
                  disabled={confirming}
                  type="button"
                >
                  <CheckCircle size={16} />
                  {confirming ? "Processing…" : "Confirm Check-In"}
                </button>
                <button
                  className="button button--ghost"
                  onClick={handleCancel}
                  disabled={confirming}
                  type="button"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          {/* ── Camera scanner ── */}
          {!result && (
            <div className="panel">
              <h2>Camera Scanner</h2>
              {scannerError ? (
                <div className="alert alert--error"><p>{scannerError}</p></div>
              ) : pendingCode ? (
                <p className="text-muted">Scanner paused — confirm or cancel above to continue.</p>
              ) : (
                <p className="text-muted">Point your camera at the attendee&apos;s QR code.</p>
              )}
              <div id="qr-reader" className="qr-reader-container" />
            </div>
          )}

          {/* ── Manual entry ── */}
          {!result && (
            <div className="panel">
              <h2>Manual Entry</h2>
              <p className="text-muted">If the camera is unavailable, paste the QR code data manually.</p>
              <form className="form-row" onSubmit={handleManualSubmit}>
                <input
                  className="form-input"
                  placeholder="Paste QR code data…"
                  value={manualCode}
                  onChange={(e) => setManualCode(e.target.value)}
                />
                <button className="button" type="submit" disabled={!manualCode.trim()}>
                  Validate Entry
                </button>
              </form>
            </div>
          )}
        </>
      )}
    </section>
  );
}

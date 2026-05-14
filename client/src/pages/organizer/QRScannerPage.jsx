import { useEffect, useRef, useState } from "react";
import { useLocation, useParams } from "react-router-dom";
import { AlertTriangle, CheckCircle, QrCode, XCircle } from "lucide-react";
import api from "../../api/client";

export default function QRScannerPage() {
  const { eventId, eventId: hostEventId } = useParams();
  const location = useLocation();
  const resolvedEventId = eventId || hostEventId;
  const eventName = location.state?.eventName;

  const scannerRef = useRef(null);
  const [manualCode, setManualCode] = useState("");
  const [result, setResult] = useState(null);
  const [scannerReady, setScannerReady] = useState(false);
  const [scannerError, setScannerError] = useState("");

  const processCode = async (rawData) => {
    if (!resolvedEventId) {
      setResult({ success: false, alreadyScanned: false, message: "No event selected for check-in." });
      return;
    }
    setResult(null);
    // Extract EMS token if the QR encodes a verify URL
    let qrData = rawData;
    if (rawData.startsWith("http")) {
      try {
        const url = new URL(rawData);
        qrData = url.searchParams.get("t") || rawData;
      } catch (_) { /* use rawData as-is */ }
    }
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
    }
  };

  useEffect(() => {
    if (!resolvedEventId) return undefined;

    let scanner = null;

    const initScanner = async () => {
      try {
        const { Html5QrcodeScanner } = await import("html5-qrcode");
        scanner = new Html5QrcodeScanner(
          "qr-reader",
          { fps: 10, qrbox: { width: 280, height: 280 } },
          false
        );
        scanner.render(
          (decodedText) => {
            processCode(decodedText);
          },
          () => {}
        );
        scannerRef.current = scanner;
        setScannerReady(true);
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
          {!eventName && resolvedEventId && (
            <p>Event ID: <code>{resolvedEventId}</code></p>
          )}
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
          {/* Result display */}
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
              <button className="button button--ghost" onClick={() => setResult(null)} type="button">
                Scan Next Ticket
              </button>
            </div>
          )}

          {/* Camera scanner */}
          <div className="panel">
            <h2>Camera Scanner</h2>
            {scannerError ? (
              <div className="alert alert--error"><p>{scannerError}</p></div>
            ) : (
              <p className="text-muted">Point your camera at the attendee&apos;s QR code.</p>
            )}
            <div id="qr-reader" className="qr-reader-container" />
          </div>

          {/* Manual entry */}
          <div className="panel">
            <h2>Manual Entry</h2>
            <p className="text-muted">If the camera is unavailable, paste the QR code data manually.</p>
            <form className="form-row" onSubmit={handleManualSubmit}>
              <input
                className="form-input"
                placeholder="Paste QR code data (e.g. EMS:...)"
                value={manualCode}
                onChange={(e) => setManualCode(e.target.value)}
              />
              <button className="button" type="submit" disabled={!manualCode.trim()}>
                Validate Entry
              </button>
            </form>
          </div>
        </>
      )}
    </section>
  );
}

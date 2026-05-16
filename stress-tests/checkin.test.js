/**
 * Stress test: QR check-in scanner
 * Simulates rapid QR scans at an event entrance
 *
 * SETUP:
 *   1. Get a host/organizer JWT token
 *   2. Get a valid qrData value from a confirmed ticket
 *   3. Fill in TOKEN, EVENT_ID, QR_DATA below
 *
 * Run:  k6 run stress-tests/checkin.test.js
 */
import http from "k6/http";
import { check, sleep } from "k6";
import { Rate } from "k6/metrics";

const errorRate = new Rate("errors");
const BASE = "http://localhost:5000/api";

// ── Fill these in before running ──────────────────────────
const TOKEN    = "PASTE_HOST_JWT_TOKEN_HERE";
const EVENT_ID = "PASTE_EVENT_ID_HERE";
const QR_DATA  = "PASTE_QR_DATA_HERE";  // e.g. "EMS:eventId:ticketId:uuid"
// ──────────────────────────────────────────────────────────

export const options = {
  stages: [
    { duration: "10s", target: 5 },
    { duration: "20s", target: 20 },  // 20 concurrent scanners
    { duration: "10s", target: 0 },
  ],
  thresholds: {
    http_req_duration: ["p(95)<1000"],  // check-in should be fast
    errors: ["rate<0.1"],
  },
};

export default function () {
  const res = http.post(
    `${BASE}/checkin/scan`,
    JSON.stringify({ qrData: QR_DATA, eventId: EVENT_ID }),
    {
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${TOKEN}`,
      },
    }
  );

  // 200 = success, 400 = already scanned (expected after first scan)
  errorRate.add(![200, 400].includes(res.status));

  check(res, {
    "scan processed": (r) => [200, 400].includes(r.status),
    "response under 1s": (r) => r.timings.duration < 1000,
  });

  sleep(0.1);
}

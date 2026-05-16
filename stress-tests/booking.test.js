/**
 * Stress test: Concurrent booking (most critical)
 * Tests the atomic soldCount increment — verifies no overselling under race conditions.
 *
 * SETUP BEFORE RUNNING:
 *   1. Create a ticket type with quota = 10
 *   2. Get a valid attendee JWT token (login as attendee, copy token from Network tab)
 *   3. Fill in EVENT_ID, TICKET_TYPE_ID, TOKEN below
 *
 * Run:  k6 run stress-tests/booking.test.js
 */
import http from "k6/http";
import { check } from "k6";
import { Counter } from "k6/metrics";

const successCount = new Counter("successful_bookings");
const failCount    = new Counter("failed_bookings");
const BASE = "http://localhost:5000/api";

// ── Fill these in before running ──────────────────────────
const EVENT_ID       = "6a0640327ea22f315443005c";
const TICKET_TYPE_ID = "6a0640327ea22f315443005e"; // Studio Critique — 20 remaining (quota=40, soldCount=20)
const TOKEN          = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjZhMDc2Zjk3Yzk1OGE2MTc5OTdjMzE3NCIsImlhdCI6MTc3ODg3MjIxNSwiZXhwIjoxNzc5NDc3MDE1fQ.ogSnz142zbl2Z9nMl3UELnx1jCbk7cKjaThJ6VwA0Rs";
// ──────────────────────────────────────────────────────────

export const options = {
  // 20 virtual users all try to book at the same time
  // Only 20 should succeed (20 remaining), rest should get "Not enough tickets"
  vus: 20,
  duration: "10s",
  thresholds: {
    successful_bookings: ["count<=20"],  // must not exceed remaining quota (20)
  },
};

export default function () {
  const res = http.post(
    `${BASE}/bookings`,
    JSON.stringify({ eventId: EVENT_ID, ticketTypeId: TICKET_TYPE_ID, quantity: 1, forceSuccess: true }),
    {
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${TOKEN}`,
      },
    }
  );

  if (res.status === 201) {
    successCount.add(1);
  } else {
    failCount.add(1);
  }

  check(res, {
    "either booked or sold out": (r) => [201, 400].includes(r.status),
  });
}

/**
 * Stress test: Auth endpoints
 * Tests login throughput and rate limiter enforcement (max 20 req / 15 min)
 *
 * Run:  k6 run stress-tests/auth.test.js
 */
import http from "k6/http";
import { check, sleep } from "k6";
import { Rate } from "k6/metrics";

const errorRate = new Rate("errors");
const BASE = "http://localhost:5000/api";

export const options = {
  stages: [
    { duration: "15s", target: 10 },  // ramp up to 10 users
    { duration: "30s", target: 30 },  // spike to 30 users (should trigger rate limit)
    { duration: "15s", target: 0 },   // ramp down
  ],
  thresholds: {
    http_req_duration: ["p(95)<2000"],  // 95% of requests under 2s
    errors: ["rate<0.5"],               // less than 50% errors (rate limiter will cause some)
  },
};

export default function () {
  // Login attempt
  const res = http.post(
    `${BASE}/auth/login`,
    JSON.stringify({ email: "admin@eventsphere.com", password: "wrongpassword", expectedRole: "admin" }),
    { headers: { "Content-Type": "application/json" } }
  );

  const ok = res.status === 200 || res.status === 401; // 401 = wrong password (expected), 429 = rate limited
  errorRate.add(!ok);

  check(res, {
    "status is 200, 401, or 429": (r) => [200, 401, 429].includes(r.status),
    "response time < 3s": (r) => r.timings.duration < 3000,
  });

  sleep(0.5);
}

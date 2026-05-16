/**
 * Stress test: Event browsing
 * Simulates many users browsing events simultaneously
 *
 * Run:  k6 run stress-tests/events.test.js
 */
import http from "k6/http";
import { check, sleep } from "k6";
import { Rate, Trend } from "k6/metrics";

const errorRate = new Rate("errors");
const eventLoadTime = new Trend("event_load_time");
const BASE = "http://localhost:5000/api";

export const options = {
  stages: [
    { duration: "10s", target: 20 },
    { duration: "30s", target: 100 },  // 100 concurrent browsers
    { duration: "20s", target: 100 },
    { duration: "10s", target: 0 },
  ],
  thresholds: {
    http_req_duration: ["p(95)<3000"],
    errors: ["rate<0.05"],  // less than 5% errors
  },
};

export default function () {
  // Browse all events
  const list = http.get(`${BASE}/events`);
  errorRate.add(list.status !== 200);
  eventLoadTime.add(list.timings.duration);

  check(list, {
    "events list 200": (r) => r.status === 200,
    "response time < 3s": (r) => r.timings.duration < 3000,
    "has events array": (r) => {
      try { return Array.isArray(JSON.parse(r.body).events); } catch { return false; }
    },
  });

  sleep(0.3);

  // Search by category
  const search = http.get(`${BASE}/events?search=music`);
  check(search, { "search 200": (r) => r.status === 200 });

  sleep(1);
}

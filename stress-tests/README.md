# EventSphere Stress Tests

## Install k6
```
winget install k6 --source winget
```

## Run a test
```
k6 run stress-tests/auth.test.js
k6 run stress-tests/events.test.js
k6 run stress-tests/booking.test.js   # requires manual setup (see file)
k6 run stress-tests/checkin.test.js   # requires manual setup (see file)
```

## Tests

| File | What it tests | Setup needed |
|------|--------------|-------------|
| `auth.test.js` | Login throughput + rate limiter | None |
| `events.test.js` | Event browsing under 100 concurrent users | None |
| `booking.test.js` | Concurrent booking + oversell prevention | EVENT_ID, TICKET_TYPE_ID, TOKEN |
| `checkin.test.js` | QR scan throughput | TOKEN, EVENT_ID, QR_DATA |

## Reading results

- **http_req_duration** — response time percentiles (p95, p99)
- **http_req_failed** — % of failed requests
- **vus** — virtual users active at peak
- **iterations** — total requests made
- Custom metrics (e.g. `successful_bookings`) show domain-specific counts

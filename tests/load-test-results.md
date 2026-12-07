# Load Test Results

Script: `tests/load-test.mjs` (run with `cd server && npm run test:load`)
Date: 2026-12-06. Server: Node.js/Express + MySQL on a MacBook; load script on the same machine.
6,000 GET requests total, run locally and through the ngrok tunnel used by the Spectacles.

| Endpoint | Where | Users | p50 | p95 | Throughput | Errors |
|---|---|---|---|---|---|---|
| /api/items | local | 1 | 13.8 ms | 18.5 ms | 66 req/s | 0 |
| /api/items | local | 20 | 238 ms | 263 ms | 83 req/s | 0 |
| /api/trip-estimate | local | 1 | 13.8 ms | 15.8 ms | 71 req/s | 0 |
| /api/trip-estimate | local | 20 | 256 ms | 275 ms | 78 req/s | 0 |
| /api/items | tunnel | 1 | 41.0 ms | 45.9 ms | 24 req/s | 0 |
| /api/items | tunnel | 20 | 239 ms | 267 ms | 82 req/s | 0 |

Server memory (RSS): ~205 MB, steady across repeated runs.
A* route planning (6 stops + checkout): 30 ms.

## Against targets

| Metric | Target | Actual | Met? |
|---|---|---|---|
| p95 API response time, 1 user (local) | < 200 ms | 18.5 ms | Yes |
| p95 API response time, 1 user (tunnel) | < 500 ms | 46 ms | Yes |
| Throughput | >= 8 req/s (20 users refreshing every 5 s, 2 requests each) | ~80 req/s, 0 errors | Yes |
| Server memory under load | < 512 MB | ~205 MB | Yes |

// Load test for the AisleVision API (GET requests only, no data is changed).
// Usage: node tests/load-test.mjs [baseUrl]   (default http://localhost:3000)
const base = process.argv[2] ?? 'http://localhost:3000';

async function run(path, total, users) {
  const times = [];
  let sent = 0, errors = 0;
  const start = performance.now();
  async function user() {
    while (sent < total) {
      sent++;
      const t = performance.now();
      try {
        const res = await fetch(base + path, { headers: { 'ngrok-skip-browser-warning': '1' } });
        await res.text();
        if (!res.ok) errors++;
      } catch {
        errors++;
      }
      times.push(performance.now() - t);
    }
  }
  await Promise.all(Array.from({ length: users }, user));
  const seconds = (performance.now() - start) / 1000;
  times.sort((a, b) => a - b);
  const pct = q => times[Math.floor(q * (times.length - 1))].toFixed(1);
  console.log(`${path}  requests=${total} users=${users}  p50=${pct(0.5)}ms p95=${pct(0.95)}ms max=${pct(1)}ms  throughput=${(total / seconds).toFixed(0)} req/s  errors=${errors}`);
}

console.log(`Load test against ${base}`);
await run('/api/items', 500, 1);
await run('/api/items', 1000, 20);
await run('/api/trip-estimate', 500, 1);
await run('/api/trip-estimate', 1000, 20);

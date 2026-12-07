// API integration tests: call all 12 endpoints of a running server.
// Skipped unless TEST_API_URL is set, e.g.
//   cd server && TEST_API_URL=http://localhost:3000 npm test
// Test items are deleted and the shared trip position is put back afterwards. The trip tests
// (reset and checkout) only run when nothing on the real list is picked up, so they never
// remove a shopper's items.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { AISLES_BY_ITEM } from '../server/src/aisleMappings.js';

const BASE = process.env.TEST_API_URL?.replace(/\/$/, '');
const skip = !BASE;

type Item = { id: number; name: string; aisle: string | null; status: string };

async function api(path: string, init: RequestInit & { json?: unknown } = {}) {
  const { json, ...rest } = init;
  return fetch(BASE + path, {
    ...rest,
    headers: { 'ngrok-skip-browser-warning': '1', ...(json !== undefined ? { 'Content-Type': 'application/json' } : {}) },
    body: json !== undefined ? JSON.stringify(json) : rest.body,
  });
}
const listItems = async (): Promise<Item[]> => (await api('/api/items')).json();
const createItem = async (name: string, status = 'not_picked_up'): Promise<Item> =>
  (await api('/api/items', { method: 'POST', json: { name, status } })).json();
const tripPosition = async (): Promise<string | null> => (await (await api('/api/trip')).json()).startAisle;
// Checking off an item moves the shared trip position, so put it back: pick up and delete
// a temporary item in the original aisle, or reset to the entrance.
async function restoreTrip(aisle: string | null) {
  if ((await tripPosition()) === aisle) return;
  const name = aisle && Object.keys(AISLES_BY_ITEM).find(key => AISLES_BY_ITEM[key] === aisle);
  if (!name) {
    await api('/api/trip', { method: 'DELETE' });
    return;
  }
  const temp = await createItem(name);
  await api(`/api/items/${temp.id}`, { method: 'PATCH', json: { status: 'picked_up' } });
  await api(`/api/items/${temp.id}`, { method: 'DELETE' });
}
// The trip tests change shared state, so they only run when no real item is picked up.
const tripInProgress = async () => (await listItems()).some(item => item.status === 'picked_up');

test('GET /api/health reports the server and MySQL are up', { skip }, async () => {
  const res = await api('/api/health');
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { ok: true, service: 'aislevision', db: 'mysql' });
});

test('GET /api/store-map returns the floor plan with a checkout point', { skip }, async () => {
  const res = await api('/api/store-map');
  assert.equal(res.status, 200);
  const plan = await res.json();
  assert.equal(plan.checkout.length, 2);
});

test('POST /api/navigation routes to an aisle and on to checkout, and rejects bad input', { skip }, async () => {
  const res = await api('/api/navigation', { method: 'POST', json: { aisles: ['E73'], startAisle: null, finishAtCheckout: true } });
  assert.equal(res.status, 200);
  const route = await res.json();
  assert.equal(route.stops.length, 1);
  assert.equal(route.stops[0].aisle, 'E73');
  assert.ok(route.checkout, 'route ends at checkout');
  assert.ok(route.estimate.totalSeconds > route.estimate.checkoutSeconds, 'estimate includes walking time');

  const bad = await api('/api/navigation', { method: 'POST', json: { aisles: 'E73' } });
  assert.equal(bad.status, 400);
});

test('GET /api/trip-estimate returns the remaining trip time', { skip }, async () => {
  const res = await api('/api/trip-estimate');
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(typeof body.stops, 'number');
  assert.equal(typeof body.skipped, 'number');
  assert.ok(body.estimate === null || body.estimate.totalSeconds > 0);
});

test('items: POST creates, GET lists, PATCH checks off, DELETE removes', { skip }, async () => {
  const startAisle = await tripPosition();
  const created = await createItem('  Fork  ');
  try {
    assert.ok(created.id > 0);
    assert.equal(created.name, 'Fork');
    assert.equal(created.aisle, 'E73');
    assert.equal(created.status, 'not_picked_up');
    assert.ok((await listItems()).some(item => item.id === created.id), 'new item is listed');

    const checked = await api(`/api/items/${created.id}`, { method: 'PATCH', json: { status: 'picked_up' } });
    assert.equal(checked.status, 200);
    assert.equal((await checked.json()).status, 'picked_up');
    const badStatus = await api(`/api/items/${created.id}`, { method: 'PATCH', json: { status: 'done' } });
    assert.equal(badStatus.status, 400);
  } finally {
    const deleted = await api(`/api/items/${created.id}`, { method: 'DELETE' });
    await restoreTrip(startAisle);
    assert.equal(deleted.status, 204);
  }
  assert.equal(await tripPosition(), startAisle, 'trip position put back');
  assert.ok(!(await listItems()).some(item => item.id === created.id), 'deleted item is gone');
  assert.equal((await api(`/api/items/${created.id}`, { method: 'DELETE' })).status, 404);
});

test('GET /api/trip returns the shared trip position', { skip }, async () => {
  const res = await api('/api/trip');
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.ok('startAisle' in body);
});

test('DELETE /api/trip moves the shopper back to the entrance', { skip }, async (t) => {
  if (await tripInProgress()) return t.skip('a real trip is in progress');
  const item = await createItem('Fork');
  try {
    await api(`/api/items/${item.id}`, { method: 'PATCH', json: { status: 'picked_up' } });
    assert.equal((await (await api('/api/trip')).json()).startAisle, 'E73', 'pickup moved the shopper');
    assert.equal((await api('/api/trip', { method: 'DELETE' })).status, 204);
    assert.equal((await (await api('/api/trip')).json()).startAisle, null);
  } finally {
    await api(`/api/items/${item.id}`, { method: 'DELETE' });
  }
});

test('POST /api/trip/checkout removes picked-up items and keeps the rest', { skip }, async (t) => {
  if (await tripInProgress()) return t.skip('a real trip is in progress');
  const picked = await createItem('Fork', 'picked_up');
  const pending = await createItem('Cup');
  try {
    const res = await api('/api/trip/checkout', { method: 'POST' });
    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), { removed: 1 });
    const ids = (await listItems()).map(item => item.id);
    assert.ok(!ids.includes(picked.id), 'picked-up item removed');
    assert.ok(ids.includes(pending.id), 'unpicked item kept');
    assert.equal((await (await api('/api/trip')).json()).startAisle, null);
  } finally {
    await api(`/api/items/${picked.id}`, { method: 'DELETE' });
    await api(`/api/items/${pending.id}`, { method: 'DELETE' });
  }
});

test('GET / redirects to the website', { skip }, async () => {
  const res = await api('/', { redirect: 'manual' });
  assert.equal(res.status, 302);
  assert.equal(res.headers.get('location'), '/app.html');
  const page = await api('/app.html');
  assert.equal(page.status, 200);
  assert.match(await page.text(), /storeMap/);
});

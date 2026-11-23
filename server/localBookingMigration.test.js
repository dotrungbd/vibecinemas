import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';

test('admin imports local history idempotently into the matching cloud account', async (context) => {
  const dataDirectory = await fs.mkdtemp(path.join(os.tmpdir(), 'vibe-history-import-'));
  const originalEnvironment = {
    ADMIN_EMAIL: process.env.ADMIN_EMAIL,
    ADMIN_PASSWORD: process.env.ADMIN_PASSWORD,
    SESSION_SECRET: process.env.SESSION_SECRET,
    VIBE_DATA_DIR: process.env.VIBE_DATA_DIR,
  };
  process.env.ADMIN_EMAIL = 'migration-admin@example.test';
  process.env.ADMIN_PASSWORD = 'MigrationAdminPass!2026';
  process.env.SESSION_SECRET = 'test-session-secret-for-local-booking-migration';
  process.env.VIBE_DATA_DIR = dataDirectory;

  const { app, initializeStore } = await import('./index.js');
  await initializeStore();
  const server = app.listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  context.after(async () => {
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
    await fs.rm(dataDirectory, { recursive: true, force: true });
    for (const [key, value] of Object.entries(originalEnvironment)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  });

  const origin = `http://127.0.0.1:${server.address().port}`;
  const registerResponse = await fetch(`${origin}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'Migration Member', email: 'member@example.test', password: 'MemberPass!2026' }),
  });
  assert.equal(registerResponse.status, 201);
  const memberCookie = registerResponse.headers.get('set-cookie').split(';', 1)[0];

  const unauthorizedResponse = await fetch(`${origin}/api/admin/migrate-local-booking`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ targetEmail: 'member@example.test', booking: {} }),
  });
  assert.equal(unauthorizedResponse.status, 401);

  const adminLogin = await fetch(`${origin}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'migration-admin@example.test', password: 'MigrationAdminPass!2026' }),
  });
  assert.equal(adminLogin.status, 200);
  const adminCookie = adminLogin.headers.get('set-cookie').split(';', 1)[0];
  const booking = {
    id: 'local-booking-id',
    reference: 'VIBE-LOCAL-1',
    userId: 'local-user-id',
    movieId: 'local-movie-id',
    movieTitle: 'Local Movie',
    cinemaId: 'local-cinema-id',
    cinemaName: 'Local Cinema',
    date: '2026-11-24',
    time: '19:30',
    seats: ['A1'],
    total: 100000,
    status: 'confirmed',
    createdAt: '2026-11-23T12:00:00.000Z',
    ticket: { code: 'local-ticket-code', status: 'valid' },
  };
  const importRequest = () => fetch(`${origin}/api/admin/migrate-local-booking`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
    body: JSON.stringify({ targetEmail: 'member@example.test', booking }),
  });

  const firstImport = await importRequest();
  assert.equal(firstImport.status, 201);
  assert.deepEqual(await firstImport.json(), { imported: true });

  const duplicateImport = await importRequest();
  assert.equal(duplicateImport.status, 200);
  assert.deepEqual(await duplicateImport.json(), { imported: false });

  const conflictImport = await fetch(`${origin}/api/admin/migrate-local-booking`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
    body: JSON.stringify({
      targetEmail: 'member@example.test',
      booking: { ...booking, id: 'different-booking-id' },
    }),
  });
  assert.equal(conflictImport.status, 409);

  const historyResponse = await fetch(`${origin}/api/bookings/mine`, {
    headers: { Cookie: memberCookie },
  });
  assert.equal(historyResponse.status, 200);
  const history = await historyResponse.json();
  assert.equal(history.items.length, 1);
  assert.equal(history.items[0].reference, 'VIBE-LOCAL-1');
  assert.equal(history.items[0].importedFromLocal, true);
  assert.equal(history.items[0].ticketStatus, 'valid');
  assert.equal(history.items[0].ticketCode, 'local-ticket-code');
});

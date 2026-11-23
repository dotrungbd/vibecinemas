import assert from 'node:assert/strict';
import test from 'node:test';
import express from './httpApp.js';

test('HTTP adapter dispatches middleware and parameterized routes', async (context) => {
  const app = express();
  app.use((request, _response, next) => {
    request.trace = 'middleware';
    return next();
  });
  app.get('/tickets/:code', (request, response) => response.json({
    code: request.params.code,
    reference: request.query.reference,
    trace: request.trace,
  }));
  const server = app.listen(0, '127.0.0.1');
  context.after(() => new Promise((resolve) => server.close(resolve)));
  await new Promise((resolve) => server.once('listening', resolve));

  const response = await fetch(`http://127.0.0.1:${server.address().port}/tickets/abc-123?reference=VIBE-1`);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), {
    code: 'abc-123',
    reference: 'VIBE-1',
    trace: 'middleware',
  });
});

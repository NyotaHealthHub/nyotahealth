import { after, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { type Server } from 'node:http';
import mongoose from 'mongoose';

import { startServer } from '../../server.js';

let server: Server | undefined;

void after(async () => {
  if (server) {
    const currentServer = server;
    await new Promise<void>((resolvePromise) => currentServer.close(() => resolvePromise()));
    server = undefined;
  }
  await mongoose.disconnect();
});

void describe('Express server', () => {
  void test('serves the homepage for deep links', async () => {
    ({ server } = await startServer({ port: 0, appRoot: resolve(process.cwd(), 'dist') }));

    const address = server.address();
    const port = typeof address === 'object' && address ? address.port : 0;
    const response = await fetch(`http://127.0.0.1:${port}/platform`);

    assert.equal(response.status, 200);
    assert.match(await response.text(), /Nyota Health/);
  });
});

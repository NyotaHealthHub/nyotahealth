import express, { type Express } from 'express';
import { existsSync } from 'node:fs';
import { createServer, type Server } from 'node:http';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { environment } from './src/config/env.js';
import { connectDatabase } from './src/server/db.js';
import { apiRouter } from './src/server/api.js';
import { doctorApiRouter } from './src/server/doctorApi.js';

const projectRoot = fileURLToPath(new URL('..', import.meta.url));
const distDir = resolve(projectRoot, 'dist');

function resolveAppRoot(): string {
  if (!existsSync(resolve(distDir, 'index.html'))) {
    throw new Error('Build the app with `npm run build` before starting the server.');
  }

  return distDir;
}

export interface ServerOptions {
  port?: number;
  appRoot?: string;
}

export interface ServerHandle {
  app: Express;
  server: Server;
  url: string;
}

export function createApp(appRoot: string = resolveAppRoot()): Express {
  const app = express();
  const indexFile = resolve(appRoot, 'index.html');

  app.use(express.json());
  app.use(express.static(appRoot));
  app.use('/api', apiRouter);
  app.use('/api', doctorApiRouter);

  app.use((req, res, next) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      next();
      return;
    }

    if (req.path.startsWith('/api/')) {
      res.status(404).json({ error: 'Not found' });
      return;
    }

    res.sendFile(indexFile);
  });

  return app;
}

export async function startServer(options: ServerOptions = {}): Promise<ServerHandle> {
  const appRoot = options.appRoot ?? resolveAppRoot();
  await connectDatabase();
  const app = createApp(appRoot);
  const server = createServer(app);
  const port = options.port ?? environment.port;

  await new Promise<void>((resolvePromise, reject) => {
    server.once('error', reject);
    server.listen(port, environment.host, () => {
      server.off('error', reject);
      resolvePromise();
    });
  });

  const address = server.address();
  const resolvedPort = typeof address === 'object' && address ? address.port : port;

  return {
    app,
    server,
    url: `http://${environment.host}:${resolvedPort}`
  };
}

if (fileURLToPath(import.meta.url) === resolve(process.argv[1] ?? '')) {
  const { url } = await startServer();
  console.log(`Nyota Health is running at ${url}`);
}

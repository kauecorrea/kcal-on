import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { env } from './config/env.js';
import { errorHandler } from './middlewares/errorHandler.js';
import { router } from './routes/index.js';

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  app.use(
    helmet({
      // CSP desativada para permitir o service worker/bundle do Vite servido pelo mesmo host.
      contentSecurityPolicy: false,
    }),
  );
  app.use(cors({ origin: env.corsOrigins, credentials: false }));
  app.use(express.json({ limit: '1mb' }));

  app.use('/api', router);
  app.use('/api', (_req, res) => res.status(404).json({ error: 'Rota não encontrada' }));

  // Em produção, serve o build do front-end (frontend/dist) pelo mesmo servidor.
  const here = path.dirname(fileURLToPath(import.meta.url));
  const candidates = [
    path.resolve(here, '../../frontend/dist'), // rodando via tsx (backend/src)
    path.resolve(here, '../../../frontend/dist'), // rodando compilado (backend/dist/src)
  ];
  const webDist = candidates.find((p) => existsSync(path.join(p, 'index.html')));
  if (webDist) {
    app.use(express.static(webDist, { index: false, maxAge: '1h' }));
    app.get('*', (_req, res) => res.sendFile(path.join(webDist, 'index.html')));
  }

  app.use(errorHandler);
  return app;
}

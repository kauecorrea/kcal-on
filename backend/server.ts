import { createApp } from './src/app.js';
import { connectDatabase } from './src/config/database.js';
import { env } from './src/config/env.js';

async function main() {
  await connectDatabase(env.mongoUri);
  const app = createApp();
  app.listen(env.port, () => {
    // eslint-disable-next-line no-console
    console.log(`[api] KFit API rodando em http://localhost:${env.port}`);
  });
}

main().catch((err) => {
  // eslint-disable-next-line no-console
  console.error('[api] Falha ao iniciar:', err instanceof Error ? err.message : err);
  process.exit(1);
});

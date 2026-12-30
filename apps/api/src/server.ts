import { env } from './config/env.js';
import { buildApp } from './app.js';

async function start() {
  const app = await buildApp();
  await app.listen({ port: env.PORT, host: env.HOST });
}

start().catch((err) => {
  console.error('Failed to start PulsoFit API:', err);
  process.exit(1);
});

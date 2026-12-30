import mongoose from 'mongoose';

import { createApp } from './app.js';
import { loadConfig } from './config/env.js';

const config = loadConfig();
mongoose.set('strictQuery', true);

await mongoose.connect(config.mongoUri, { serverSelectionTimeoutMS: 10_000 });
console.info('[server] connected to MongoDB');

const server = createApp(config).listen(config.port, () => {
  console.info(`[server] listening on port ${config.port} (${config.env})`);
});

async function shutdown(signal) {
  console.info(`[server] ${signal} received, shutting down`);
  server.close();
  await mongoose.disconnect();
  process.exit(0);
}
process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('unhandledRejection', (reason) => console.error('[server] unhandled rejection:', reason?.name ?? reason));

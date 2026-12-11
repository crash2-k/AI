import 'dotenv/config';
import http from 'node:http';
import { createApp } from './src/app.js';
import { connectDatabase } from './src/config/database.js';
import { attachSockets } from './src/sockets/index.js';

const port = Number(process.env.PORT || 4000);
if (process.env.NODE_ENV === 'production') {
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32 || process.env.JWT_SECRET === 'replace-with-a-long-random-secret') throw new Error('Production requires a unique JWT_SECRET of at least 32 characters.');
  if (!process.env.MONGODB_URI || !process.env.CLIENT_ORIGIN) throw new Error('Production requires MONGODB_URI and CLIENT_ORIGIN.');
  if (!process.env.DEMO_EVENT_KEY || process.env.DEMO_EVENT_KEY.length < 32 || process.env.DEMO_EVENT_KEY === 'local-demo-key') throw new Error('Production requires a unique server-side DEMO_EVENT_KEY of at least 32 characters. Never expose it in VITE_* frontend settings.');
  if (process.env.AUTH_TRANSPORT && !['cookie', 'bearer'].includes(process.env.AUTH_TRANSPORT)) throw new Error('AUTH_TRANSPORT must be cookie or bearer.');
}
await connectDatabase();
const app = createApp();
const server = http.createServer(app);
attachSockets(server, app);
const host = process.env.HOST || (process.env.NODE_ENV === 'production' ? '0.0.0.0' : '127.0.0.1');
server.listen(port, host, () => console.info(`MarketPulse API listening on ${host}:${port}`));

for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => {
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(1), 10000).unref();
});


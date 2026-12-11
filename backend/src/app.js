import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import { router } from './routes/index.js';
import { errorHandler } from './utils/errors.js';

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  if (process.env.TRUST_PROXY === 'true') app.set('trust proxy', 1);
  app.use(helmet());
  const allowedOrigins = (process.env.CLIENT_ORIGIN || 'http://127.0.0.1:5174').split(',').map((origin) => origin.trim()).filter(Boolean);
  app.use(cors({ origin: allowedOrigins, credentials: true }));
  app.use((req, res, next) => {
    const unsafe = ['POST', 'PATCH', 'PUT', 'DELETE'].includes(req.method);
    const usesSessionCookie = req.get('cookie')?.includes('marketpulse_session=');
    const origin = req.get('origin');
    if (process.env.NODE_ENV === 'production' && unsafe && usesSessionCookie && (!origin || !allowedOrigins.includes(origin))) return next(new AppError(403, 'Request origin is not allowed.'));
    next();
  });
  app.use(express.json({ limit: '1mb' }));
  app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));
  const throttled = (message) => (req, res) => res.status(429).json({ error: { message } });
  app.use('/api/v1/auth/login', rateLimit({ windowMs: 15 * 60 * 1000, limit: 20, standardHeaders: true, legacyHeaders: false, handler: throttled('Too many sign-in attempts. Try again shortly.') }));
  app.use('/api/v1/activities', rateLimit({ windowMs: 60 * 1000, limit: 120, standardHeaders: true, legacyHeaders: false, handler: throttled('Activity event limit reached. Try again shortly.') }));
  app.use('/api/v1', rateLimit({ windowMs: 60 * 1000, limit: 300, standardHeaders: true, legacyHeaders: false, skip: (req) => req.path === '/health', handler: throttled('API request limit reached. Try again shortly.') }));
  app.use('/api/v1', router);
  app.use(errorHandler);
  return app;
}


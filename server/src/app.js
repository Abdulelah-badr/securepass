// Express application factory. Kept separate from index.js so tests can build an
// app against an in-memory MongoDB without opening a port.
import cookieParser from 'cookie-parser';
import express from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';

import { createLoadSession } from './middleware/auth.js';
import { createOriginCheck } from './middleware/csrf.js';
import { errorHandler, notFound } from './middleware/errorHandler.js';
import { Session } from './models/index.js';
import { createApiRouter } from './routes/index.js';
import { audit } from './services/audit.js';
import { createMailer } from './services/mailer.js';
import { cookieOptions } from './controllers/authController.js';

function limiter(windowMs, limit) {
  return rateLimit({
    windowMs, limit, standardHeaders: 'draft-7', legacyHeaders: false,
    message: { error: 'RATE_LIMITED', message: 'Too many requests. Please slow down.' },
  });
}

export function createApp(config, { mailer = createMailer(config), limits = {} } = {}) {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', config.trustProxy);
  app.set('query parser', 'simple'); // no nested objects from query strings (NoSQL operator injection)

  app.use(helmet({
    contentSecurityPolicy: { directives: { defaultSrc: ["'none'"], frameAncestors: ["'none'"] } },
    hsts: config.isProduction,
  }));
  app.use((req, res, next) => {
    res.setHeader('Cache-Control', 'no-store');
    next();
  });
  app.use(express.json({ limit: '10kb' }));
  app.use(cookieParser());
  app.use('/api', createOriginCheck(config.clientOrigins));

  const findSession = async (tokenHash) => {
    const s = await Session.findOne({ tokenHash }).populate('userId').lean();
    return s && { user: s.userId, expiresAt: s.expiresAt };
  };
  app.use(createLoadSession({ findSession, cookieOptions: cookieOptions(config) }));
  app.use((req, res, next) => {
    req.onAccessDenied = (r) => audit('ACCESS_DENIED', { userId: r.user?.id ?? null, outcome: 'failure' });
    next();
  });

  const limiters = {
    global: limiter(60_000, limits.global ?? 300),
    auth: limiter(15 * 60_000, limits.auth ?? 20),
    sensitive: limiter(15 * 60_000, limits.sensitive ?? 10),
  };
  app.use('/api', limiters.global, createApiRouter({ config, mailer, limiters }));

  app.use(notFound);
  app.use(errorHandler);
  return app;
}

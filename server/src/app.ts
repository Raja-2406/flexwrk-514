import cors from 'cors';
import express from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import { env } from './config/env.js';
import { errorHandler } from './middleware/errorHandler.js';
import { contractsRouter } from './routes/contracts.routes.js';
import { healthRouter } from './routes/health.routes.js';
import { paymentsRouter } from './routes/payments.routes.js';
import { proposalsRouter } from './routes/proposals.routes.js';
import { reviewsRouter } from './routes/reviews.routes.js';

export function createApp() {
  const app = express();

  app.use(helmet());
  const allowedOrigins = env.CLIENT_URL.split(',').map((o) => o.trim());
  app.use(
    cors({
      origin: (origin, callback) => {
        if (
          !origin ||
          allowedOrigins.includes(origin) ||
          origin.endsWith('.onrender.com')
        ) {
          callback(null, true);
        } else {
          callback(new Error('CORS policy blocked this origin.'));
        }
      },
      credentials: true,
    }),
  );

  app.use(
    rateLimit({
      windowMs: 60 * 1000,
      max: 120,
      standardHeaders: true,
      legacyHeaders: false,
    }),
  );

  // Raw body for Stripe signature verification
  app.use('/api/payments/webhook/stripe', express.raw({ type: 'application/json' }));
  app.use(express.json({ limit: '2mb' }));

  app.use('/api/health', healthRouter);
  app.use('/api/proposals', proposalsRouter);
  app.use('/api/contracts', contractsRouter);
  app.use('/api/payments', paymentsRouter);
  app.use('/api/reviews', reviewsRouter);

  app.use(errorHandler);
  return app;
}

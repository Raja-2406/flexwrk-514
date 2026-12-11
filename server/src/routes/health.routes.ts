import { Router } from 'express';
import { env, isSupabaseAdminReady } from '../config/env.js';

export const healthRouter = Router();

healthRouter.get('/', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'flexwrk-api',
    paymentMode: env.PAYMENT_MODE,
    supabaseConfigured: isSupabaseAdminReady,
    timestamp: new Date().toISOString(),
  });
});

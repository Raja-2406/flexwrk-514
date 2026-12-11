import crypto from 'crypto';
import { Router } from 'express';
import { z } from 'zod';
import { env } from '../config/env.js';
import { razorpayClient, stripeClient } from '../config/payments.js';
import { getSupabaseAdmin } from '../config/supabase.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { HttpError } from '../middleware/errorHandler.js';
import { validateBody } from '../middleware/validate.js';
import { fundMilestoneEscrow } from '../services/escrow.service.js';

export const paymentsRouter = Router();

const fundSchema = z.object({
  contractId: z.string().uuid(),
  milestoneId: z.string().uuid(),
});

paymentsRouter.post(
  '/simulated-fund',
  requireAuth,
  requireRole('client'),
  validateBody(fundSchema),
  async (req, res, next) => {
    try {
      const result = await fundMilestoneEscrow({
        contractId: req.body.contractId,
        milestoneId: req.body.milestoneId,
        clientId: req.user!.id,
        provider: 'simulated',
        providerRef: `sim_${Date.now()}`,
      });
      res.json(result);
    } catch (err) {
      next(err);
    }
  },
);

paymentsRouter.post(
  '/checkout',
  requireAuth,
  requireRole('client'),
  validateBody(fundSchema),
  async (req, res, next) => {
    try {
      const supabase = getSupabaseAdmin();
      const { contractId, milestoneId } = req.body;

      const { data: milestone } = await supabase
        .from('milestones')
        .select('id, title, amount, escrow_status')
        .eq('id', milestoneId)
        .eq('contract_id', contractId)
        .single();

      if (!milestone) throw new HttpError(404, 'Milestone not found.');
      if (milestone.escrow_status !== 'unfunded') {
        throw new HttpError(400, 'Milestone is already funded.');
      }

      if (env.PAYMENT_MODE === 'stripe' && stripeClient) {
        const session = await stripeClient.checkout.sessions.create({
          mode: 'payment',
          line_items: [
            {
              price_data: {
                currency: 'usd',
                product_data: { name: `FlexWrk Escrow: ${milestone.title}` },
                unit_amount: Math.round(Number(milestone.amount) * 100),
              },
              quantity: 1,
            },
          ],
          metadata: { contractId, milestoneId, clientId: req.user!.id },
          success_url: `${env.CLIENT_URL}/client/contracts/${contractId}?funded=true`,
          cancel_url: `${env.CLIENT_URL}/client/contracts/${contractId}?cancelled=true`,
        });
        res.json({ mode: 'stripe', checkoutUrl: session.url, sessionId: session.id });
        return;
      }

      if (env.PAYMENT_MODE === 'razorpay' && razorpayClient) {
        const order = await razorpayClient.orders.create({
          amount: Math.round(Number(milestone.amount) * 100),
          currency: 'INR',
          receipt: milestoneId.slice(0, 36),
          notes: { contractId, milestoneId, clientId: req.user!.id },
        });
        res.json({ mode: 'razorpay', orderId: order.id, keyId: env.RAZORPAY_KEY_ID, amount: order.amount });
        return;
      }

      // Simulated fallback when gateway keys are not configured
      const result = await fundMilestoneEscrow({
        contractId,
        milestoneId,
        clientId: req.user!.id,
        provider: 'simulated',
        providerRef: `sim_${Date.now()}`,
      });
      res.json({ mode: 'simulated', ...result });
    } catch (err) {
      next(err);
    }
  },
);

paymentsRouter.post('/webhook/stripe', async (req, res, next) => {
  try {
    if (!stripeClient || !env.STRIPE_WEBHOOK_SECRET) {
      res.status(400).json({ error: 'Stripe webhook not configured.' });
      return;
    }
    const sig = req.headers['stripe-signature'] as string;
    const event = stripeClient.webhooks.constructEvent(req.body, sig, env.STRIPE_WEBHOOK_SECRET);
    if (event.type === 'checkout.session.completed') {
      const session = event.data.object;
      const { contractId, milestoneId, clientId } = session.metadata || {};
      if (contractId && milestoneId && clientId) {
        await fundMilestoneEscrow({
          contractId,
          milestoneId,
          clientId,
          provider: 'stripe',
          providerRef: session.id,
        });
      }
    }
    res.json({ received: true });
  } catch (err) {
    next(err);
  }
});

paymentsRouter.post('/webhook/razorpay', async (req, res, next) => {
  try {
    if (!env.RAZORPAY_WEBHOOK_SECRET) {
      res.status(400).json({ error: 'Razorpay webhook not configured.' });
      return;
    }
    const signature = req.headers['x-razorpay-signature'] as string;
    const expected = crypto
      .createHmac('sha256', env.RAZORPAY_WEBHOOK_SECRET)
      .update(JSON.stringify(req.body))
      .digest('hex');

    if (signature !== expected) {
      res.status(401).json({ error: 'Invalid Razorpay signature.' });
      return;
    }

    const notes = req.body?.payload?.payment?.entity?.notes;
    if (notes?.contractId && notes?.milestoneId && notes?.clientId) {
      await fundMilestoneEscrow({
        contractId: notes.contractId,
        milestoneId: notes.milestoneId,
        clientId: notes.clientId,
        provider: 'razorpay',
        providerRef: req.body.payload.payment.entity.id,
      });
    }
    res.json({ received: true });
  } catch (err) {
    next(err);
  }
});

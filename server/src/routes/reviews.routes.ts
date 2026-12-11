import { Router } from 'express';
import { z } from 'zod';
import { getSupabaseAdmin } from '../config/supabase.js';
import { requireAuth } from '../middleware/auth.js';
import { HttpError } from '../middleware/errorHandler.js';
import { validateBody } from '../middleware/validate.js';
import { createNotification } from '../services/notification.service.js';

export const reviewsRouter = Router();

const createReviewSchema = z.object({
  contractId: z.string().uuid(),
  rating: z.coerce.number().int().min(1).max(5),
  comment: z.string().min(5).max(1500),
});

reviewsRouter.post(
  '/',
  requireAuth,
  validateBody(createReviewSchema),
  async (req, res, next) => {
    try {
      const supabase = getSupabaseAdmin();
      const { contractId, rating, comment } = req.body;

      const { data: contract, error: cErr } = await supabase
        .from('contracts')
        .select('id, client_id, freelancer_id, status, title')
        .eq('id', contractId)
        .single();

      if (cErr || !contract) throw new HttpError(404, 'Contract not found.');

      const isClient = contract.client_id === req.user!.id;
      const isFreelancer = contract.freelancer_id === req.user!.id;
      if (!isClient && !isFreelancer) {
        throw new HttpError(403, 'You are not a participant of this contract.');
      }
      if (contract.status !== 'completed') {
        throw new HttpError(400, 'Reviews can only be submitted after contract completion.');
      }

      const revieweeId = isClient ? contract.freelancer_id : contract.client_id;

      const { data: review, error: rErr } = await supabase
        .from('reviews')
        .insert({
          contract_id: contract.id,
          reviewer_id: req.user!.id,
          reviewee_id: revieweeId,
          rating,
          comment,
        })
        .select()
        .single();

      if (rErr) {
        throw new HttpError(400, rErr.message || 'Review already submitted or invalid.');
      }

      await createNotification({
        userId: revieweeId,
        type: 'review_received',
        title: `New ${rating}-Star Review`,
        body: `You received a new verified review on "${contract.title}".`,
        link: isClient ? `/talent/${revieweeId}` : '/client/contracts',
      });

      res.status(201).json({ review });
    } catch (err) {
      next(err);
    }
  },
);

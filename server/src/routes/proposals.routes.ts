import { Router } from 'express';
import { z } from 'zod';
import { env } from '../config/env.js';
import { getSupabaseAdmin } from '../config/supabase.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { HttpError } from '../middleware/errorHandler.js';
import { validateBody } from '../middleware/validate.js';
import { createNotification } from '../services/notification.service.js';

export const proposalsRouter = Router();

const acceptBodySchema = z.object({
  milestones: z
    .array(
      z.object({
        title: z.string().min(2).max(140),
        description: z.string().max(1000).optional().default(''),
        amount: z.coerce.number().positive(),
        dueDate: z.string().optional(),
      }),
    )
    .optional(),
});

proposalsRouter.post(
  '/:id/shortlist',
  requireAuth,
  requireRole('client'),
  async (req, res, next) => {
    try {
      const supabase = getSupabaseAdmin();
      const { data: proposal, error } = await supabase
        .from('proposals')
        .select('id, job_id, freelancer_id, status, jobs!inner(client_id, title)')
        .eq('id', req.params.id)
        .single();

      if (error || !proposal) throw new HttpError(404, 'Proposal not found.');
      const job = proposal.jobs as unknown as { client_id: string; title: string };
      if (job.client_id !== req.user!.id) {
        throw new HttpError(403, 'You do not own this job.');
      }

      const { error: updErr } = await supabase
        .from('proposals')
        .update({ status: 'shortlisted' })
        .eq('id', proposal.id);

      if (updErr) throw new HttpError(500, 'Failed to shortlist proposal.');

      await createNotification({
        userId: proposal.freelancer_id,
        type: 'proposal_shortlisted',
        title: 'Proposal Shortlisted',
        body: `Your proposal for "${job.title}" was shortlisted by the client.`,
        link: '/freelancer/proposals',
      });

      res.json({ id: proposal.id, status: 'shortlisted' });
    } catch (err) {
      next(err);
    }
  },
);

proposalsRouter.post(
  '/:id/reject',
  requireAuth,
  requireRole('client'),
  async (req, res, next) => {
    try {
      const supabase = getSupabaseAdmin();
      const { data: proposal, error } = await supabase
        .from('proposals')
        .select('id, job_id, freelancer_id, status, jobs!inner(client_id, title)')
        .eq('id', req.params.id)
        .single();

      if (error || !proposal) throw new HttpError(404, 'Proposal not found.');
      const job = proposal.jobs as unknown as { client_id: string; title: string };
      if (job.client_id !== req.user!.id) {
        throw new HttpError(403, 'You do not own this job.');
      }

      const { error: updErr } = await supabase
        .from('proposals')
        .update({ status: 'rejected' })
        .eq('id', proposal.id);

      if (updErr) throw new HttpError(500, 'Failed to reject proposal.');

      await createNotification({
        userId: proposal.freelancer_id,
        type: 'proposal_rejected',
        title: 'Proposal Update',
        body: `Your proposal for "${job.title}" was not selected.`,
        link: '/freelancer/proposals',
      });

      res.json({ id: proposal.id, status: 'rejected' });
    } catch (err) {
      next(err);
    }
  },
);

proposalsRouter.post(
  '/:id/accept',
  requireAuth,
  requireRole('client'),
  validateBody(acceptBodySchema),
  async (req, res, next) => {
    try {
      const supabase = getSupabaseAdmin();
      const proposalId = req.params.id;

      const { data: proposal, error: propErr } = await supabase
        .from('proposals')
        .select('*, jobs!inner(id, client_id, title, status)')
        .eq('id', proposalId)
        .single();

      if (propErr || !proposal) throw new HttpError(404, 'Proposal not found.');

      const job = proposal.jobs as unknown as { id: string; client_id: string; title: string; status: string };
      if (job.client_id !== req.user!.id) {
        throw new HttpError(403, 'Only the job owner can accept this proposal.');
      }
      if (proposal.status === 'accepted') {
        throw new HttpError(400, 'This proposal has already been accepted.');
      }

      // Check existing contract
      const { data: existingContract } = await supabase
        .from('contracts')
        .select('id')
        .eq('proposal_id', proposal.id)
        .maybeSingle();

      if (existingContract) {
        throw new HttpError(400, 'A contract already exists for this proposal.');
      }

      const proposedFromRecord = Array.isArray(proposal.proposed_milestones)
        ? proposal.proposed_milestones
        : [];
      const milestonesInput =
        req.body.milestones && req.body.milestones.length > 0
          ? req.body.milestones
          : proposedFromRecord.length > 0
            ? proposedFromRecord
            : [
                {
                  title: 'Full Project Delivery',
                  description: `Deliver completed work for ${job.title}`,
                  amount: Number(proposal.bid_amount),
                },
              ];

      const totalAmount = milestonesInput.reduce(
        (sum: number, m: { amount: number }) => sum + Number(m.amount || 0),
        0,
      );

      // 1. Update accepted proposal & reject competing pending ones
      await supabase.from('proposals').update({ status: 'accepted' }).eq('id', proposal.id);
      await supabase
        .from('proposals')
        .update({ status: 'rejected' })
        .eq('job_id', job.id)
        .neq('id', proposal.id)
        .in('status', ['pending', 'shortlisted']);

      // 2. Move job to in_progress
      await supabase.from('jobs').update({ status: 'in_progress' }).eq('id', job.id);

      // 3. Create Contract
      const { data: contract, error: contractErr } = await supabase
        .from('contracts')
        .insert({
          job_id: job.id,
          proposal_id: proposal.id,
          client_id: req.user!.id,
          freelancer_id: proposal.freelancer_id,
          title: job.title,
          total_amount: totalAmount,
          payment_mode: env.PAYMENT_MODE,
          status: 'active',
        })
        .select()
        .single();

      if (contractErr || !contract) {
        throw new HttpError(500, 'Failed to create contract.');
      }

      // 4. Create Milestones
      const milestoneRows = milestonesInput.map(
        (m: { title: string; description?: string; amount: number; dueDate?: string }, idx: number) => ({
          contract_id: contract.id,
          order_index: idx,
          title: m.title,
          description: m.description ?? '',
          amount: Number(m.amount),
          due_date: m.dueDate || null,
          escrow_status: 'unfunded',
          work_status: 'pending',
        }),
      );

      const { data: milestones, error: msErr } = await supabase
        .from('milestones')
        .insert(milestoneRows)
        .select();

      if (msErr) {
        throw new HttpError(500, 'Failed to create contract milestones.');
      }

      // 5. Ensure conversation exists & link to contract
      const { data: existingConv } = await supabase
        .from('conversations')
        .select('id')
        .eq('client_id', req.user!.id)
        .eq('freelancer_id', proposal.freelancer_id)
        .eq('job_id', job.id)
        .maybeSingle();

      if (existingConv) {
        await supabase
          .from('conversations')
          .update({ contract_id: contract.id })
          .eq('id', existingConv.id);
      } else {
        await supabase.from('conversations').insert({
          job_id: job.id,
          contract_id: contract.id,
          client_id: req.user!.id,
          freelancer_id: proposal.freelancer_id,
          last_message_preview: `Contract started for "${job.title}"`,
        });
      }

      // 6. Notify freelancer
      await createNotification({
        userId: proposal.freelancer_id,
        type: 'proposal_accepted',
        title: 'Contract Awarded!',
        body: `Congratulations! Your proposal for "${job.title}" was accepted.`,
        link: `/freelancer/contracts/${contract.id}`,
      });

      res.status(201).json({ contract, milestones });
    } catch (err) {
      next(err);
    }
  },
);

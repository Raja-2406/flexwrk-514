import { Router } from 'express';
import { z } from 'zod';
import { getSupabaseAdmin } from '../config/supabase.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { HttpError } from '../middleware/errorHandler.js';
import { validateBody } from '../middleware/validate.js';
import { approveAndReleaseMilestone } from '../services/escrow.service.js';
import { createNotification } from '../services/notification.service.js';

export const contractsRouter = Router();

const submitDeliverableSchema = z.object({
  notes: z.string().min(3, 'Please provide summary notes for your submission.').max(3000),
  attachments: z
    .array(
      z.object({
        name: z.string(),
        url: z.string().url(),
        size: z.number().optional(),
        type: z.string().optional(),
      }),
    )
    .optional()
    .default([]),
});

const revisionSchema = z.object({
  feedback: z.string().min(3, 'Please explain what needs revision.').max(2000),
});

contractsRouter.post(
  '/:contractId/milestones/:milestoneId/submit',
  requireAuth,
  requireRole('freelancer'),
  validateBody(submitDeliverableSchema),
  async (req, res, next) => {
    try {
      const supabase = getSupabaseAdmin();
      const { contractId, milestoneId } = req.params;

      const { data: contract, error: cErr } = await supabase
        .from('contracts')
        .select('id, client_id, freelancer_id, title')
        .eq('id', contractId)
        .single();

      if (cErr || !contract) throw new HttpError(404, 'Contract not found.');
      if (contract.freelancer_id !== req.user!.id) {
        throw new HttpError(403, 'Only the assigned freelancer can submit deliverables.');
      }

      const { data: deliverable, error: dErr } = await supabase
        .from('deliverables')
        .insert({
          milestone_id: milestoneId,
          submitted_by: req.user!.id,
          notes: req.body.notes,
          attachments: req.body.attachments,
        })
        .select()
        .single();

      if (dErr) throw new HttpError(500, 'Failed to save deliverable.');

      await supabase
        .from('milestones')
        .update({ work_status: 'submitted' })
        .eq('id', milestoneId)
        .eq('contract_id', contractId);

      await createNotification({
        userId: contract.client_id,
        type: 'deliverable_submitted',
        title: 'Deliverable Ready for Review',
        body: `New work was submitted on "${contract.title}".`,
        link: `/client/contracts/${contract.id}`,
      });

      res.status(201).json({ deliverable });
    } catch (err) {
      next(err);
    }
  },
);

contractsRouter.post(
  '/:contractId/milestones/:milestoneId/request-revision',
  requireAuth,
  requireRole('client'),
  validateBody(revisionSchema),
  async (req, res, next) => {
    try {
      const supabase = getSupabaseAdmin();
      const { contractId, milestoneId } = req.params;

      const { data: contract, error: cErr } = await supabase
        .from('contracts')
        .select('id, client_id, freelancer_id, title')
        .eq('id', contractId)
        .single();

      if (cErr || !contract) throw new HttpError(404, 'Contract not found.');
      if (contract.client_id !== req.user!.id) {
        throw new HttpError(403, 'Only the client can request revisions.');
      }

      await supabase
        .from('milestones')
        .update({ work_status: 'revision_requested' })
        .eq('id', milestoneId)
        .eq('contract_id', contractId);

      // Attach feedback to latest deliverable if one exists
      const { data: latest } = await supabase
        .from('deliverables')
        .select('id')
        .eq('milestone_id', milestoneId)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (latest) {
        await supabase
          .from('deliverables')
          .update({ feedback: req.body.feedback })
          .eq('id', latest.id);
      }

      await createNotification({
        userId: contract.freelancer_id,
        type: 'revision_requested',
        title: 'Revision Requested',
        body: `Client requested changes on "${contract.title}": ${req.body.feedback.slice(0, 80)}`,
        link: `/freelancer/contracts/${contract.id}`,
      });

      res.json({ status: 'revision_requested' });
    } catch (err) {
      next(err);
    }
  },
);

contractsRouter.post(
  '/:contractId/milestones/:milestoneId/approve',
  requireAuth,
  requireRole('client'),
  async (req, res, next) => {
    try {
      const result = await approveAndReleaseMilestone({
        contractId: req.params.contractId,
        milestoneId: req.params.milestoneId,
        clientId: req.user!.id,
      });
      res.json(result);
    } catch (err) {
      next(err);
    }
  },
);

contractsRouter.post(
  '/:contractId/complete',
  requireAuth,
  requireRole('client'),
  async (req, res, next) => {
    try {
      const supabase = getSupabaseAdmin();
      const { contractId } = req.params;

      const { data: contract, error: cErr } = await supabase
        .from('contracts')
        .select('id, job_id, client_id, freelancer_id, title, status')
        .eq('id', contractId)
        .single();

      if (cErr || !contract) throw new HttpError(404, 'Contract not found.');
      if (contract.client_id !== req.user!.id) {
        throw new HttpError(403, 'Only the client can mark a contract completed.');
      }
      if (contract.status === 'completed') {
        res.json({ status: 'completed' });
        return;
      }

      const { data: unapproved } = await supabase
        .from('milestones')
        .select('id')
        .eq('contract_id', contractId)
        .neq('work_status', 'approved');

      if (unapproved && unapproved.length > 0) {
        throw new HttpError(400, 'Approve all milestones before completing the contract.');
      }

      await supabase
        .from('contracts')
        .update({ status: 'completed', completed_at: new Date().toISOString() })
        .eq('id', contractId);

      await supabase.from('jobs').update({ status: 'completed' }).eq('id', contract.job_id);

      const { data: flProfile } = await supabase
        .from('freelancer_profiles')
        .select('completed_jobs')
        .eq('user_id', contract.freelancer_id)
        .single();

      if (flProfile) {
        await supabase
          .from('freelancer_profiles')
          .update({ completed_jobs: Number(flProfile.completed_jobs || 0) + 1 })
          .eq('user_id', contract.freelancer_id);
      }

      await createNotification({
        userId: contract.freelancer_id,
        type: 'contract_completed',
        title: 'Contract Completed',
        body: `"${contract.title}" has been marked complete! You can now leave a review.`,
        link: `/freelancer/contracts/${contract.id}`,
      });

      res.json({ status: 'completed' });
    } catch (err) {
      next(err);
    }
  },
);

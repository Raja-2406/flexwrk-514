import { env } from '../config/env.js';
import { getSupabaseAdmin } from '../config/supabase.js';
import { HttpError } from '../middleware/errorHandler.js';
import { createNotification } from './notification.service.js';

export function computePlatformFee(amount: number): number {
  return Number(((amount * env.PLATFORM_FEE_PERCENT) / 100).toFixed(2));
}

/**
 * Funds a milestone into escrow (called by simulated checkout or verified Stripe/Razorpay webhook).
 */
export async function fundMilestoneEscrow(params: {
  contractId: string;
  milestoneId: string;
  clientId: string;
  provider: 'simulated' | 'stripe' | 'razorpay';
  providerRef: string;
}) {
  const supabase = getSupabaseAdmin();

  const { data: contract, error: contractErr } = await supabase
    .from('contracts')
    .select('id, client_id, freelancer_id, title, status')
    .eq('id', params.contractId)
    .single();

  if (contractErr || !contract) {
    throw new HttpError(404, 'Contract not found.');
  }
  if (contract.client_id !== params.clientId) {
    throw new HttpError(403, 'Only the contract client can fund milestones.');
  }

  const { data: milestone, error: msErr } = await supabase
    .from('milestones')
    .select('*')
    .eq('id', params.milestoneId)
    .eq('contract_id', params.contractId)
    .single();

  if (msErr || !milestone) {
    throw new HttpError(404, 'Milestone not found.');
  }
  if (milestone.escrow_status !== 'unfunded') {
    throw new HttpError(400, `Milestone is already ${milestone.escrow_status}.`);
  }

  const fee = computePlatformFee(Number(milestone.amount));

  const { error: updateErr } = await supabase
    .from('milestones')
    .update({
      escrow_status: 'funded',
      work_status: milestone.work_status === 'pending' ? 'in_progress' : milestone.work_status,
    })
    .eq('id', milestone.id);

  if (updateErr) {
    throw new HttpError(500, 'Failed to update milestone escrow status.');
  }

  const { data: tx, error: txErr } = await supabase
    .from('escrow_transactions')
    .insert({
      contract_id: contract.id,
      milestone_id: milestone.id,
      payer_id: contract.client_id,
      payee_id: contract.freelancer_id,
      amount: milestone.amount,
      platform_fee: fee,
      provider: params.provider,
      provider_ref: params.providerRef,
      type: 'fund',
      status: 'succeeded',
    })
    .select()
    .single();

  if (txErr) {
    throw new HttpError(500, 'Failed to record escrow transaction.');
  }

  await createNotification({
    userId: contract.freelancer_id,
    type: 'escrow_funded',
    title: 'Milestone Funded in Escrow',
    body: `"${milestone.title}" ($${Number(milestone.amount).toLocaleString()}) is funded on ${contract.title}.`,
    link: `/freelancer/contracts/${contract.id}`,
  });

  return { milestoneId: milestone.id, transaction: tx };
}

/**
 * Approves a submitted milestone and releases escrow funds to the freelancer ledger.
 */
export async function approveAndReleaseMilestone(params: {
  contractId: string;
  milestoneId: string;
  clientId: string;
}) {
  const supabase = getSupabaseAdmin();

  const { data: contract, error: contractErr } = await supabase
    .from('contracts')
    .select('id, client_id, freelancer_id, title, payment_mode')
    .eq('id', params.contractId)
    .single();

  if (contractErr || !contract) {
    throw new HttpError(404, 'Contract not found.');
  }
  if (contract.client_id !== params.clientId) {
    throw new HttpError(403, 'Only the client can approve and release funds.');
  }

  const { data: milestone, error: msErr } = await supabase
    .from('milestones')
    .select('*')
    .eq('id', params.milestoneId)
    .eq('contract_id', params.contractId)
    .single();

  if (msErr || !milestone) {
    throw new HttpError(404, 'Milestone not found.');
  }
  if (milestone.work_status === 'approved' && milestone.escrow_status === 'released') {
    throw new HttpError(400, 'Milestone has already been approved and released.');
  }

  const nextEscrow = milestone.escrow_status === 'funded' ? 'released' : milestone.escrow_status;

  const { error: updateErr } = await supabase
    .from('milestones')
    .update({
      work_status: 'approved',
      escrow_status: nextEscrow,
    })
    .eq('id', milestone.id);

  if (updateErr) {
    throw new HttpError(500, 'Failed to approve milestone.');
  }

  const amount = Number(milestone.amount);
  const fee = computePlatformFee(amount);

  if (milestone.escrow_status === 'funded') {
    await supabase.from('escrow_transactions').insert({
      contract_id: contract.id,
      milestone_id: milestone.id,
      payer_id: contract.client_id,
      payee_id: contract.freelancer_id,
      amount,
      platform_fee: fee,
      provider: contract.payment_mode,
      provider_ref: `rel_${Date.now()}`,
      type: 'release',
      status: 'succeeded',
    });

    // Update totals on client & freelancer summary profiles
    const { data: flProfile } = await supabase
      .from('freelancer_profiles')
      .select('total_earned')
      .eq('user_id', contract.freelancer_id)
      .single();

    if (flProfile) {
      await supabase
        .from('freelancer_profiles')
        .update({ total_earned: Number(flProfile.total_earned || 0) + (amount - fee) })
        .eq('user_id', contract.freelancer_id);
    }

    const { data: clProfile } = await supabase
      .from('client_profiles')
      .select('total_spent')
      .eq('user_id', contract.client_id)
      .single();

    if (clProfile) {
      await supabase
        .from('client_profiles')
        .update({ total_spent: Number(clProfile.total_spent || 0) + amount })
        .eq('user_id', contract.client_id);
    }
  }

  await createNotification({
    userId: contract.freelancer_id,
    type: 'milestone_approved',
    title: 'Milestone Approved & Released',
    body: `Client approved "${milestone.title}" on ${contract.title}.`,
    link: `/freelancer/contracts/${contract.id}`,
  });

  return { approved: true, escrowStatus: nextEscrow };
}

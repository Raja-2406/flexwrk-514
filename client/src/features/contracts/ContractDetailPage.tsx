import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  CheckCircle2,
  Loader2,
  Lock,
  MessageSquare,
  Paperclip,
  RotateCcw,
  Star,
  Upload,
} from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { EmptyState } from '@/components/shared/EmptyState';
import { FileDropzone } from '@/components/shared/FileDropzone';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog } from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import { apiRequest } from '@/lib/api';
import { formatCurrency, formatRelativeTime } from '@/lib/format';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { useAuthStore } from '@/stores/authStore';
import type { Attachment, Contract, Deliverable, Milestone } from '@/types';

export function ContractDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, profile } = useAuthStore();
  const isClient = profile?.role === 'client';

  const [contract, setContract] = useState<Contract | null>(null);
  const [milestones, setMilestones] = useState<Milestone[]>([]);
  const [deliverablesMap, setDeliverablesMap] = useState<Record<string, Deliverable[]>>({});
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  // Deliverable submission modal (freelancer)
  const [submitMs, setSubmitMs] = useState<Milestone | null>(null);
  const [notes, setNotes] = useState('');
  const [attachments, setAttachments] = useState<Attachment[]>([]);

  // Revision modal (client)
  const [revMs, setRevMs] = useState<Milestone | null>(null);
  const [revFeedback, setRevFeedback] = useState('');

  // Review modal
  const [reviewOpen, setReviewOpen] = useState(false);
  const [rating, setRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');

  const loadContract = useCallback(async () => {
    if (!id || !isSupabaseConfigured) {
      setLoading(false);
      return;
    }

    const { data: c } = await supabase
      .from('contracts')
      .select(
        '*, client:profiles!contracts_client_id_fkey(id, full_name, avatar_url, headline), freelancer:profiles!contracts_freelancer_id_fkey(id, full_name, avatar_url, headline)',
      )
      .eq('id', id)
      .single();

    if (!c) {
      setLoading(false);
      return;
    }
    setContract(c as unknown as Contract);

    const { data: ms } = await supabase
      .from('milestones')
      .select('*')
      .eq('contract_id', id)
      .order('order_index', { ascending: true });

    const msRows = (ms as Milestone[]) || [];
    setMilestones(msRows);

    if (msRows.length > 0) {
      const { data: dels } = await supabase
        .from('deliverables')
        .select('*')
        .in(
          'milestone_id',
          msRows.map((m) => m.id),
        )
        .order('created_at', { ascending: false });

      const grouped: Record<string, Deliverable[]> = {};
      for (const d of (dels as Deliverable[]) || []) {
        if (!grouped[d.milestone_id]) grouped[d.milestone_id] = [];
        grouped[d.milestone_id].push(d);
      }
      setDeliverablesMap(grouped);
    }

    setLoading(false);
  }, [id]);

  useEffect(() => {
    loadContract();
  }, [loadContract]);

  // Live milestone updates
  useEffect(() => {
    if (!id || !isSupabaseConfigured) return;
    const ch = supabase
      .channel(`milestones:${id}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'milestones', filter: `contract_id=eq.${id}` },
        () => loadContract(),
      )
      .subscribe();
    return () => {
      supabase.removeChannel(ch);
    };
  }, [id, loadContract]);

  const handleFundMilestone = async (milestoneId: string) => {
    if (!contract) return;
    setBusyId(milestoneId);
    try {
      const res = await apiRequest<{ mode?: string; checkoutUrl?: string }>('/api/payments/checkout', {
        method: 'POST',
        body: { contractId: contract.id, milestoneId },
      });
      if (res.mode === 'stripe' && res.checkoutUrl) {
        window.location.href = res.checkoutUrl;
        return;
      }
      toast.success('Milestone funded in escrow!');
      await loadContract();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Funding failed.');
    } finally {
      setBusyId(null);
    }
  };

  const handleSubmitDeliverable = async (e: FormEvent) => {
    e.preventDefault();
    if (!contract || !submitMs) return;
    setBusyId(submitMs.id);
    try {
      await apiRequest(`/api/contracts/${contract.id}/milestones/${submitMs.id}/submit`, {
        method: 'POST',
        body: { notes, attachments },
      });
      toast.success('Deliverable submitted for client review.');
      setSubmitMs(null);
      setNotes('');
      setAttachments([]);
      await loadContract();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Submission failed.');
    } finally {
      setBusyId(null);
    }
  };

  const handleRequestRevision = async (e: FormEvent) => {
    e.preventDefault();
    if (!contract || !revMs) return;
    setBusyId(revMs.id);
    try {
      await apiRequest(`/api/contracts/${contract.id}/milestones/${revMs.id}/request-revision`, {
        method: 'POST',
        body: { feedback: revFeedback },
      });
      toast.success('Revision requested.');
      setRevMs(null);
      setRevFeedback('');
      await loadContract();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not request revision.');
    } finally {
      setBusyId(null);
    }
  };

  const handleApproveMilestone = async (milestoneId: string) => {
    if (!contract) return;
    setBusyId(milestoneId);
    try {
      await apiRequest(`/api/contracts/${contract.id}/milestones/${milestoneId}/approve`, {
        method: 'POST',
      });
      toast.success('Milestone approved & escrow released!');
      await loadContract();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Approval failed.');
    } finally {
      setBusyId(null);
    }
  };

  const handleCompleteContract = async () => {
    if (!contract) return;
    setBusyId('complete');
    try {
      await apiRequest(`/api/contracts/${contract.id}/complete`, { method: 'POST' });
      toast.success('Contract completed! You can now leave a verified review.');
      await loadContract();
      setReviewOpen(true);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Cannot complete contract yet.');
    } finally {
      setBusyId(null);
    }
  };

  const handleSubmitReview = async (e: FormEvent) => {
    e.preventDefault();
    if (!contract) return;
    setBusyId('review');
    try {
      await apiRequest('/api/reviews', {
        method: 'POST',
        body: { contractId: contract.id, rating, comment: reviewComment },
      });
      toast.success('Verified review published!');
      setReviewOpen(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to submit review.');
    } finally {
      setBusyId(null);
    }
  };

  const openChat = async () => {
    if (!contract || !user) return;
    const { data: conv } = await supabase
      .from('conversations')
      .select('id')
      .eq('client_id', contract.client_id)
      .eq('freelancer_id', contract.freelancer_id)
      .limit(1)
      .maybeSingle();

    if (conv) {
      navigate(`/messages?chat=${conv.id}`);
    } else {
      navigate('/messages');
    }
  };

  if (loading) return <Skeleton className="h-72 w-full" />;
  if (!contract) {
    return <EmptyState title="Contract not found" description="Verify you have access to this contract." />;
  }

  const allApproved = milestones.length > 0 && milestones.every((m) => m.work_status === 'approved');
  const partner = isClient ? contract.freelancer : contract.client;

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <Card>
        <CardContent className="p-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-extrabold tracking-tight">{contract.title}</h1>
                <StatusBadge status={contract.status} />
              </div>
              <p className="mt-1 text-sm text-muted-foreground">
                {isClient ? 'Freelancer' : 'Client'}:{' '}
                <span className="font-semibold text-foreground">{partner?.full_name}</span> • Total:{' '}
                <span className="font-mono font-bold text-foreground">
                  {formatCurrency(contract.total_amount)}
                </span>
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" onClick={openChat}>
                <MessageSquare className="h-4 w-4" /> Contract Chat
              </Button>
              {isClient && contract.status === 'active' && allApproved && (
                <Button variant="trust" disabled={busyId === 'complete'} onClick={handleCompleteContract}>
                  {busyId === 'complete' && <Loader2 className="h-4 w-4 animate-spin" />}
                  Complete Contract
                </Button>
              )}
              {contract.status === 'completed' && (
                <Button onClick={() => setReviewOpen(true)}>
                  <Star className="h-4 w-4" /> Leave Review
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Milestones */}
      <div className="space-y-4">
        <h2 className="text-lg font-bold">Milestones &amp; Deliverables</h2>
        {milestones.map((ms, idx) => {
          const deliverables = deliverablesMap[ms.id] || [];
          const isBusy = busyId === ms.id;
          return (
            <Card key={ms.id}>
              <CardHeader className="pb-3">
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                  <div>
                    <CardTitle className="text-base">
                      Milestone {idx + 1}: {ms.title}
                    </CardTitle>
                    {ms.description && (
                      <p className="mt-1 text-xs text-muted-foreground">{ms.description}</p>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-base font-extrabold">
                      {formatCurrency(ms.amount)}
                    </span>
                    <StatusBadge status={ms.escrow_status} />
                    <StatusBadge status={ms.work_status} />
                  </div>
                </div>
              </CardHeader>

              <CardContent className="space-y-4">
                {/* Action Bar */}
                <div className="flex flex-wrap gap-2">
                  {isClient && ms.escrow_status === 'unfunded' && (
                    <Button
                      size="sm"
                      variant="trust"
                      disabled={isBusy}
                      onClick={() => handleFundMilestone(ms.id)}
                    >
                      {isBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Lock className="h-3.5 w-3.5" />}
                      Fund Escrow ({formatCurrency(ms.amount)})
                    </Button>
                  )}

                  {!isClient && ms.work_status !== 'approved' && (
                    <Button size="sm" onClick={() => setSubmitMs(ms)}>
                      <Upload className="h-3.5 w-3.5" /> Submit Deliverable
                    </Button>
                  )}

                  {isClient && ms.work_status === 'submitted' && (
                    <>
                      <Button
                        size="sm"
                        variant="trust"
                        disabled={isBusy}
                        onClick={() => handleApproveMilestone(ms.id)}
                      >
                        {isBusy ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <CheckCircle2 className="h-3.5 w-3.5" />
                        )}
                        Approve &amp; Release Funds
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => setRevMs(ms)}>
                        <RotateCcw className="h-3.5 w-3.5" /> Request Revision
                      </Button>
                    </>
                  )}
                </div>

                {/* Deliverable history */}
                {deliverables.length > 0 && (
                  <div className="space-y-2 border-t border-border pt-3">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                      Submitted Work History
                    </p>
                    {deliverables.map((del) => (
                      <div key={del.id} className="rounded-xl border border-border bg-muted/25 p-3 space-y-2">
                        <div className="flex justify-between text-xs text-muted-foreground">
                          <span className="font-semibold text-foreground">Deliverable Submission</span>
                          <span>{formatRelativeTime(del.created_at)}</span>
                        </div>
                        <p className="text-sm whitespace-pre-line">{del.notes}</p>
                        {Array.isArray(del.attachments) && del.attachments.length > 0 && (
                          <div className="flex flex-wrap gap-2">
                            {del.attachments.map((att, i) => (
                              <a
                                key={i}
                                href={att.url}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 py-1 text-xs font-medium hover:text-primary"
                              >
                                <Paperclip className="h-3 w-3" /> {att.name}
                              </a>
                            ))}
                          </div>
                        )}
                        {del.feedback && (
                          <div className="rounded-lg bg-destructive/10 px-3 py-2 text-xs text-destructive">
                            <strong>Revision feedback:</strong> {del.feedback}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Submit Deliverable Dialog */}
      <Dialog
        open={Boolean(submitMs)}
        onClose={() => setSubmitMs(null)}
        title={`Submit Deliverable — ${submitMs?.title || ''}`}
        maxWidth="xl"
      >
        <form onSubmit={handleSubmitDeliverable} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold">Delivery Notes &amp; Links</label>
            <Textarea
              required
              rows={4}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Summarize what you built, include preview/PR links, and any test notes..."
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold">Attach Files (max 25MB)</label>
            <FileDropzone
              bucket="deliverables"
              attachments={attachments}
              onChange={setAttachments}
              maxSizeMb={25}
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setSubmitMs(null)}>
              Cancel
            </Button>
            <Button type="submit" disabled={Boolean(busyId)}>
              {busyId && <Loader2 className="h-4 w-4 animate-spin" />} Submit for Review
            </Button>
          </div>
        </form>
      </Dialog>

      {/* Request Revision Dialog */}
      <Dialog
        open={Boolean(revMs)}
        onClose={() => setRevMs(null)}
        title={`Request Revision — ${revMs?.title || ''}`}
      >
        <form onSubmit={handleRequestRevision} className="space-y-4">
          <Textarea
            required
            rows={4}
            value={revFeedback}
            onChange={(e) => setRevFeedback(e.target.value)}
            placeholder="Describe clearly what changes or fixes are needed..."
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setRevMs(null)}>
              Cancel
            </Button>
            <Button type="submit" variant="destructive" disabled={Boolean(busyId)}>
              Send Revision Request
            </Button>
          </div>
        </form>
      </Dialog>

      {/* Review Dialog */}
      <Dialog open={reviewOpen} onClose={() => setReviewOpen(false)} title="Leave a Verified Review">
        <form onSubmit={handleSubmitReview} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold">Rating</label>
            <div className="flex gap-2">
              {[1, 2, 3, 4, 5].map((num) => (
                <button
                  key={num}
                  type="button"
                  onClick={() => setRating(num)}
                  className={`rounded-lg border px-3 py-2 text-sm font-bold ${
                    rating >= num
                      ? 'border-amber-500 bg-amber-500/15 text-amber-500'
                      : 'border-border text-muted-foreground'
                  }`}
                >
                  {num} ★
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Review Comment</label>
            <Textarea
              required
              rows={4}
              value={reviewComment}
              onChange={(e) => setReviewComment(e.target.value)}
              placeholder="Share feedback on quality, communication, and timeliness..."
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setReviewOpen(false)}>
              Skip
            </Button>
            <Button type="submit" disabled={busyId === 'review'}>
              Publish Review
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}

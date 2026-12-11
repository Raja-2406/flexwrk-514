import { useCallback, useEffect, useState } from 'react';
import { Check, Loader2, MessageSquare, Star, X } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Avatar } from '@/components/shared/Avatar';
import { EmptyState } from '@/components/shared/EmptyState';
import { RatingStars } from '@/components/shared/RatingStars';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { apiRequest } from '@/lib/api';
import { formatCurrency, formatRelativeTime } from '@/lib/format';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { useAuthStore } from '@/stores/authStore';
import type { Job, Proposal } from '@/types';

export function ClientJobsPage() {
  const { user } = useAuthStore();
  const navigate = useNavigate();

  const [jobs, setJobs] = useState<Job[]>([]);
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null);
  const [proposals, setProposals] = useState<Proposal[]>([]);
  const [loadingJobs, setLoadingJobs] = useState(true);
  const [loadingProposals, setLoadingProposals] = useState(false);
  const [busyProposalId, setBusyProposalId] = useState<string | null>(null);

  const loadJobs = useCallback(async () => {
    if (!user || !isSupabaseConfigured) {
      setLoadingJobs(false);
      return;
    }
    const { data } = await supabase
      .from('jobs')
      .select('*')
      .eq('client_id', user.id)
      .order('created_at', { ascending: false });

    const rows = (data as Job[]) || [];
    setJobs(rows);
    if (rows.length > 0 && !selectedJobId) {
      setSelectedJobId(rows[0].id);
    }
    setLoadingJobs(false);
  }, [user, selectedJobId]);

  useEffect(() => {
    loadJobs();
  }, [loadJobs]);

  useEffect(() => {
    if (!selectedJobId || !isSupabaseConfigured) return;
    setLoadingProposals(true);
    supabase
      .from('proposals')
      .select(
        '*, freelancer:profiles!proposals_freelancer_id_fkey(*, freelancer_profiles(*))',
      )
      .eq('job_id', selectedJobId)
      .order('created_at', { ascending: false })
      .then(({ data }) => {
        setProposals((data as unknown as Proposal[]) || []);
        setLoadingProposals(false);
      });
  }, [selectedJobId]);

  const handleProposalAction = async (
    proposalId: string,
    action: 'shortlist' | 'reject' | 'accept',
  ) => {
    setBusyProposalId(proposalId);
    try {
      if (action === 'accept') {
        const res = await apiRequest<{ contract: { id: string } }>(`/api/proposals/${proposalId}/accept`, {
          method: 'POST',
          body: {},
        });
        toast.success('Proposal accepted! Contract and milestones initialized.');
        navigate(`/client/contracts/${res.contract.id}`);
        return;
      }

      await apiRequest(`/api/proposals/${proposalId}/${action}`, { method: 'POST' });
      setProposals((prev) =>
        prev.map((p) =>
          p.id === proposalId
            ? { ...p, status: action === 'shortlist' ? 'shortlisted' : 'rejected' }
            : p,
        ),
      );
      toast.success(action === 'shortlist' ? 'Freelancer shortlisted.' : 'Proposal declined.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Action failed.');
    } finally {
      setBusyProposalId(null);
    }
  };

  const handleMessageCandidate = async (freelancerId: string, jobId: string) => {
    if (!user || !isSupabaseConfigured) return;
    const { data: existing } = await supabase
      .from('conversations')
      .select('id')
      .eq('client_id', user.id)
      .eq('freelancer_id', freelancerId)
      .eq('job_id', jobId)
      .maybeSingle();

    if (existing) {
      navigate(`/messages?chat=${existing.id}`);
      return;
    }

    const { data: created, error } = await supabase
      .from('conversations')
      .insert({
        client_id: user.id,
        freelancer_id: freelancerId,
        job_id: jobId,
        last_message_preview: 'Opened proposal discussion',
      })
      .select('id')
      .single();

    if (error) {
      toast.error(error.message);
      return;
    }
    navigate(`/messages?chat=${created.id}`);
  };

  const selectedJob = jobs.find((j) => j.id === selectedJobId);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">My Jobs &amp; Proposals</h1>
          <p className="text-sm text-muted-foreground">
            Compare candidate proposals side-by-side and launch milestone contracts.
          </p>
        </div>
        <Link to="/client/post-job">
          <Button>Post Another Job</Button>
        </Link>
      </div>

      {loadingJobs ? (
        <Skeleton className="h-64 w-full" />
      ) : jobs.length === 0 ? (
        <EmptyState
          title="No posted jobs yet"
          description="Publish your first job to start receiving proposals from vetted freelancers."
          action={
            <Link to="/client/post-job">
              <Button>Post a Job</Button>
            </Link>
          }
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Job Selector */}
          <div className="space-y-2.5 lg:col-span-4">
            {jobs.map((job) => (
              <button
                key={job.id}
                type="button"
                onClick={() => setSelectedJobId(job.id)}
                className={`w-full rounded-xl border p-4 text-left transition-all ${
                  selectedJobId === job.id
                    ? 'border-primary bg-primary/5 ring-1 ring-primary'
                    : 'border-border bg-card hover:border-primary/40'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <StatusBadge status={job.status} />
                  <span className="font-mono text-xs text-muted-foreground">
                    {job.proposals_count} bids
                  </span>
                </div>
                <p className="mt-2 text-sm font-bold">{job.title}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {formatCurrency(job.budget_min)} – {formatCurrency(job.budget_max)} •{' '}
                  {formatRelativeTime(job.created_at)}
                </p>
              </button>
            ))}
          </div>

          {/* Proposal Review Panel */}
          <div className="lg:col-span-8">
            <Card>
              <CardHeader>
                <CardTitle>{selectedJob?.title || 'Select a job'}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {loadingProposals ? (
                  <Skeleton className="h-44 w-full" />
                ) : proposals.length === 0 ? (
                  <EmptyState
                    title="No proposals yet"
                    description="Your job is live. Freelancers will submit proposals here shortly."
                  />
                ) : (
                  proposals.map((prop) => {
                    const fl = prop.freelancer;
                    const fp = fl?.freelancer_profiles;
                    const isBusy = busyProposalId === prop.id;
                    return (
                      <div key={prop.id} className="rounded-xl border border-border p-4 space-y-3">
                        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                          <div className="flex items-start gap-3">
                            <Avatar src={fl?.avatar_url} name={fl?.full_name} size="md" />
                            <div>
                              <div className="flex flex-wrap items-center gap-2">
                                <Link
                                  to={`/talent/${prop.freelancer_id}`}
                                  className="font-bold hover:text-primary hover:underline"
                                >
                                  {fl?.full_name || 'Freelancer'}
                                </Link>
                                <StatusBadge status={prop.status} />
                              </div>
                              <p className="text-xs text-muted-foreground">{fl?.headline}</p>
                              {fp && (
                                <div className="mt-1">
                                  <RatingStars rating={fp.rating_avg} count={fp.rating_count} />
                                </div>
                              )}
                            </div>
                          </div>

                          <div className="text-left sm:text-right">
                            <p className="font-mono text-lg font-extrabold">
                              {formatCurrency(prop.bid_amount)}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              Est. {prop.estimated_days} days
                            </p>
                          </div>
                        </div>

                        <p className="whitespace-pre-line text-sm text-muted-foreground">
                          {prop.cover_letter}
                        </p>

                        {Array.isArray(prop.proposed_milestones) && prop.proposed_milestones.length > 0 && (
                          <div className="rounded-lg bg-muted/40 p-3 space-y-1.5">
                            <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                              Proposed Milestones
                            </p>
                            {prop.proposed_milestones.map((m, idx) => (
                              <div key={idx} className="flex justify-between text-xs">
                                <span>
                                  {idx + 1}. {m.title}
                                </span>
                                <span className="font-mono font-semibold">
                                  {formatCurrency(m.amount)}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}

                        {fp?.skills && fp.skills.length > 0 && (
                          <div className="flex flex-wrap gap-1">
                            {fp.skills.slice(0, 6).map((s) => (
                              <Badge key={s} variant="outline" className="text-[11px]">
                                {s}
                              </Badge>
                            ))}
                          </div>
                        )}

                        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-border pt-3">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleMessageCandidate(prop.freelancer_id, prop.job_id)}
                          >
                            <MessageSquare className="h-3.5 w-3.5" /> Message
                          </Button>
                          {(prop.status === 'pending' || prop.status === 'shortlisted') && (
                            <>
                              {prop.status === 'pending' && (
                                <Button
                                  size="sm"
                                  variant="secondary"
                                  disabled={isBusy}
                                  onClick={() => handleProposalAction(prop.id, 'shortlist')}
                                >
                                  <Star className="h-3.5 w-3.5" /> Shortlist
                                </Button>
                              )}
                              <Button
                                size="sm"
                                variant="ghost"
                                disabled={isBusy}
                                onClick={() => handleProposalAction(prop.id, 'reject')}
                              >
                                <X className="h-3.5 w-3.5" /> Decline
                              </Button>
                              <Button
                                size="sm"
                                variant="trust"
                                disabled={isBusy}
                                onClick={() => handleProposalAction(prop.id, 'accept')}
                              >
                                {isBusy ? (
                                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                ) : (
                                  <Check className="h-3.5 w-3.5" />
                                )}
                                Accept &amp; Start Contract
                              </Button>
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}

import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Bookmark, Loader2, Plus, Search, Trash2 } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { EmptyState } from '@/components/shared/EmptyState';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import { EXPERIENCE_LABELS, FREELANCE_CATEGORIES } from '@/lib/constants';
import { formatCurrency, formatRelativeTime } from '@/lib/format';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { useAuthStore } from '@/stores/authStore';
import type { Job, ProposedMilestone } from '@/types';

export function FindWorkPage() {
  const { user } = useAuthStore();
  const [searchParams] = useSearchParams();
  const [tab, setTab] = useState<'feed' | 'saved'>('feed');
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('all');

  const [jobs, setJobs] = useState<Job[]>([]);
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set());
  const [appliedJobIds, setAppliedJobIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);

  // Proposal Modal state
  const [applyJob, setApplyJob] = useState<Job | null>(null);
  const [coverLetter, setCoverLetter] = useState('');
  const [estimatedDays, setEstimatedDays] = useState('14');
  const [milestones, setMilestones] = useState<ProposedMilestone[]>([
    { title: 'Architecture & Setup', amount: 300 },
    { title: 'Final Delivery & QA', amount: 500 },
  ]);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!user || !isSupabaseConfigured) {
      setLoading(false);
      return;
    }

    Promise.all([
      supabase
        .from('jobs')
        .select('*, client:profiles!jobs_client_id_fkey(id, full_name, location)')
        .eq('status', 'open')
        .order('created_at', { ascending: false }),
      supabase.from('saved_jobs').select('job_id').eq('user_id', user.id),
      supabase.from('proposals').select('job_id').eq('freelancer_id', user.id),
    ]).then(([jobsRes, savedRes, propRes]) => {
      const rows = (jobsRes.data as Job[]) || [];
      setJobs(rows);
      setSavedIds(new Set((savedRes.data || []).map((r) => r.job_id)));
      setAppliedJobIds(new Set((propRes.data || []).map((r) => r.job_id)));
      setLoading(false);

      const applyParam = searchParams.get('apply');
      if (applyParam) {
        const match = rows.find((j) => j.id === applyParam);
        if (match) setApplyJob(match);
      }
    });
  }, [user, searchParams]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return jobs.filter((job) => {
      if (tab === 'saved' && !savedIds.has(job.id)) return false;
      if (category !== 'all' && job.category !== category) return false;
      if (!q) return true;
      return (
        job.title.toLowerCase().includes(q) ||
        job.description.toLowerCase().includes(q) ||
        job.skills_required.some((s) => s.toLowerCase().includes(q))
      );
    });
  }, [jobs, tab, savedIds, category, query]);

  const toggleSave = async (jobId: string) => {
    if (!user || !isSupabaseConfigured) return;
    if (savedIds.has(jobId)) {
      await supabase.from('saved_jobs').delete().eq('user_id', user.id).eq('job_id', jobId);
      setSavedIds((prev) => {
        const next = new Set(prev);
        next.delete(jobId);
        return next;
      });
    } else {
      await supabase.from('saved_jobs').insert({ user_id: user.id, job_id: jobId });
      setSavedIds((prev) => new Set(prev).add(jobId));
      toast.success('Saved to your bookmarks.');
    }
  };

  const totalBid = milestones.reduce((sum, m) => sum + (Number(m.amount) || 0), 0);

  const handleOpenApply = (job: Job) => {
    const mid = Math.round((Number(job.budget_min) + Number(job.budget_max)) / 2) || 500;
    const firstHalf = Math.round(mid * 0.4);
    const secondHalf = mid - firstHalf;
    setMilestones([
      { title: 'Initial Milestone & Setup', amount: firstHalf },
      { title: 'Final Delivery & Handover', amount: secondHalf },
    ]);
    setCoverLetter('');
    setApplyJob(job);
  };

  const handleSubmitProposal = async (e: FormEvent) => {
    e.preventDefault();
    if (!user || !applyJob || !isSupabaseConfigured) return;

    const validMilestones = milestones.filter((m) => m.title.trim() && Number(m.amount) > 0);
    if (validMilestones.length === 0) {
      toast.error('Include at least one milestone with a positive amount.');
      return;
    }

    setSubmitting(true);
    try {
      const { error } = await supabase.from('proposals').insert({
        job_id: applyJob.id,
        freelancer_id: user.id,
        cover_letter: coverLetter.trim(),
        bid_amount: totalBid,
        estimated_days: Number(estimatedDays) || 14,
        proposed_milestones: validMilestones,
        status: 'pending',
      });
      if (error) throw error;

      // Notify client
      await supabase.from('notifications').insert({
        user_id: applyJob.client_id,
        type: 'new_proposal',
        title: 'New Proposal Received',
        body: `Someone submitted a $${totalBid} proposal for "${applyJob.title}".`,
        link: '/client/jobs',
      });

      setAppliedJobIds((prev) => new Set(prev).add(applyJob.id));
      toast.success('Proposal submitted!');
      setApplyJob(null);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to submit proposal.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">Find Work</h1>
          <p className="text-sm text-muted-foreground">
            Submit structured milestone proposals on open client projects.
          </p>
        </div>

        <div className="inline-flex rounded-xl bg-muted p-1">
          <button
            type="button"
            onClick={() => setTab('feed')}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-bold transition-colors ${
              tab === 'feed' ? 'bg-card shadow-sm' : 'text-muted-foreground'
            }`}
          >
            All Open Jobs ({jobs.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('saved')}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-bold transition-colors ${
              tab === 'saved' ? 'bg-card shadow-sm' : 'text-muted-foreground'
            }`}
          >
            Saved ({savedIds.size})
          </button>
        </div>
      </div>

      <div className="grid gap-3 rounded-2xl border border-border bg-card p-4 sm:grid-cols-3">
        <div className="relative sm:col-span-2">
          <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by keyword or skill..."
            className="pl-9"
          />
        </div>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="h-10 rounded-lg border border-input bg-background px-3 text-sm"
        >
          <option value="all">All Categories</option>
          {FREELANCE_CATEGORIES.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <Skeleton className="h-56 w-full" />
      ) : filtered.length === 0 ? (
        <EmptyState
          title={tab === 'saved' ? 'No saved jobs yet' : 'No open jobs match your filters'}
          description="Check back soon or broaden your category filter."
        />
      ) : (
        <div className="space-y-4">
          {filtered.map((job) => {
            const hasApplied = appliedJobIds.has(job.id);
            return (
              <Card key={job.id}>
                <CardContent className="p-5">
                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                    <div className="space-y-2 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="secondary">{job.category}</Badge>
                        <span className="text-xs text-muted-foreground">
                          {formatRelativeTime(job.created_at)}
                        </span>
                      </div>
                      <h2 className="text-lg font-bold">{job.title}</h2>
                      <p className="text-sm text-muted-foreground whitespace-pre-line line-clamp-3">
                        {job.description}
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {job.skills_required.map((s) => (
                          <Badge key={s} variant="outline">
                            {s}
                          </Badge>
                        ))}
                      </div>
                    </div>

                    <div className="flex shrink-0 flex-col items-start gap-2 sm:items-end">
                      <p className="font-mono text-base font-extrabold">
                        {formatCurrency(job.budget_min)} – {formatCurrency(job.budget_max)}
                        {job.budget_type === 'hourly' ? '/hr' : ''}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {EXPERIENCE_LABELS[job.experience_level]} • {job.duration_estimate}
                      </p>
                      <div className="flex items-center gap-2 pt-2">
                        <button
                          type="button"
                          onClick={() => toggleSave(job.id)}
                          className={`rounded-lg border p-2 ${
                            savedIds.has(job.id)
                              ? 'border-primary bg-primary/10 text-primary'
                              : 'border-border text-muted-foreground'
                          }`}
                          aria-label="Bookmark job"
                        >
                          <Bookmark className="h-4 w-4" />
                        </button>
                        <Button
                          size="sm"
                          disabled={hasApplied}
                          variant={hasApplied ? 'secondary' : 'default'}
                          onClick={() => handleOpenApply(job)}
                        >
                          {hasApplied ? 'Proposal Sent' : 'Submit Proposal'}
                        </Button>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Proposal Drawer/Dialog */}
      <Dialog
        open={Boolean(applyJob)}
        onClose={() => setApplyJob(null)}
        title={`Submit Proposal: ${applyJob?.title || ''}`}
        description="Break your quote into transparent milestones so the client can fund escrow step-by-step."
        maxWidth="2xl"
      >
        <form onSubmit={handleSubmitProposal} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold">Cover Letter &amp; Approach</label>
            <Textarea
              required
              rows={5}
              value={coverLetter}
              onChange={(e) => setCoverLetter(e.target.value)}
              placeholder="Explain relevant experience, how you will structure this build, and link similar work..."
            />
          </div>

          <div className="space-y-2 rounded-xl border border-border bg-muted/30 p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Proposed Milestones
              </span>
              <button
                type="button"
                onClick={() => setMilestones([...milestones, { title: '', amount: 200 }])}
                className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
              >
                <Plus className="h-3.5 w-3.5" /> Add Milestone
              </button>
            </div>

            {milestones.map((ms, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <Input
                  required
                  value={ms.title}
                  onChange={(e) =>
                    setMilestones(
                      milestones.map((item, i) => (i === idx ? { ...item, title: e.target.value } : item)),
                    )
                  }
                  placeholder={`Milestone ${idx + 1} title`}
                  className="flex-1"
                />
                <Input
                  required
                  type="number"
                  min={10}
                  value={ms.amount}
                  onChange={(e) =>
                    setMilestones(
                      milestones.map((item, i) =>
                        i === idx ? { ...item, amount: Number(e.target.value) } : item,
                      ),
                    )
                  }
                  className="w-28 font-mono"
                />
                {milestones.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setMilestones(milestones.filter((_, i) => i !== idx))}
                    className="p-2 text-muted-foreground hover:text-destructive"
                    aria-label="Remove milestone"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            ))}

            <div className="flex items-center justify-between border-t border-border pt-2.5 text-sm">
              <span className="font-semibold">Total Proposal Bid</span>
              <span className="font-mono text-lg font-extrabold text-primary">
                {formatCurrency(totalBid)}
              </span>
            </div>
          </div>

          <div className="w-48">
            <label className="mb-1 block text-xs font-semibold">Estimated Delivery (Days)</label>
            <Input
              type="number"
              min={1}
              max={365}
              value={estimatedDays}
              onChange={(e) => setEstimatedDays(e.target.value)}
            />
          </div>

          <div className="flex justify-end gap-2 border-t border-border pt-4">
            <Button type="button" variant="outline" onClick={() => setApplyJob(null)}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              Send Proposal ({formatCurrency(totalBid)})
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}

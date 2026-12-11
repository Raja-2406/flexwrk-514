import { useEffect, useMemo, useState } from 'react';
import { Bookmark, Clock, DollarSign, Search } from 'lucide-react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { PublicFooter } from '@/components/layout/PublicFooter';
import { PublicNavbar } from '@/components/layout/PublicNavbar';
import { EmptyState } from '@/components/shared/EmptyState';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { EXPERIENCE_LABELS, FREELANCE_CATEGORIES } from '@/lib/constants';
import { DEMO_JOBS } from '@/lib/demoData';
import { formatCurrency, formatRelativeTime } from '@/lib/format';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { useAuthStore } from '@/stores/authStore';
import type { Job } from '@/types';

export function BrowseJobsPage() {
  const [searchParams] = useSearchParams();
  const [query, setQuery] = useState(searchParams.get('q') || '');
  const [category, setCategory] = useState(searchParams.get('category') || 'all');
  const [budgetType, setBudgetType] = useState<'all' | 'fixed' | 'hourly'>('all');
  const [level, setLevel] = useState<string>('all');

  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedJob, setSelectedJob] = useState<Job | null>(null);
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set());

  const { user, profile } = useAuthStore();
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      if (!isSupabaseConfigured) {
        if (active) {
          setJobs(DEMO_JOBS);
          setLoading(false);
        }
        return;
      }

      const { data } = await supabase
        .from('jobs')
        .select('*, client:profiles!jobs_client_id_fkey(id, full_name, avatar_url, location)')
        .eq('status', 'open')
        .order('created_at', { ascending: false });

      if (active) {
        const rows = (data as Job[]) || [];
        setJobs(rows.length > 0 ? rows : DEMO_JOBS);
        setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!user || !isSupabaseConfigured) return;
    supabase
      .from('saved_jobs')
      .select('job_id')
      .eq('user_id', user.id)
      .then(({ data }) => {
        if (data) setSavedIds(new Set(data.map((r) => r.job_id)));
      });
  }, [user]);

  const filteredJobs = useMemo(() => {
    const q = query.trim().toLowerCase();
    return jobs.filter((job) => {
      if (category !== 'all' && job.category !== category) return false;
      if (budgetType !== 'all' && job.budget_type !== budgetType) return false;
      if (level !== 'all' && job.experience_level !== level) return false;
      if (!q) return true;
      return (
        job.title.toLowerCase().includes(q) ||
        job.description.toLowerCase().includes(q) ||
        job.skills_required.some((s) => s.toLowerCase().includes(q))
      );
    });
  }, [jobs, query, category, budgetType, level]);

  const toggleSave = async (jobId: string) => {
    if (!user || !isSupabaseConfigured) {
      toast.info('Sign in with a connected account to bookmark jobs.');
      return;
    }
    if (jobId.startsWith('demo-')) {
      toast.info('Demo preview job — post a live job to save bookmarks.');
      return;
    }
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
      toast.success('Job saved to bookmarks.');
    }
  };

  const handleApply = (job: Job) => {
    if (!user) {
      navigate('/auth?mode=signup&role=freelancer');
      return;
    }
    if (profile?.role === 'client') {
      toast.error('Switch to a freelancer account to submit proposals.');
      return;
    }
    navigate(`/freelancer/jobs?apply=${job.id}`);
  };

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <PublicNavbar />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight">Open Freelance Jobs</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Search scoped projects across development, design, AI, and content.
            </p>
          </div>
          <Link to={user && profile?.role === 'client' ? '/client/post-job' : '/auth?mode=signup&role=client'}>
            <Button>Post a Project</Button>
          </Link>
        </div>

        {/* Filters */}
        <div className="mt-6 grid gap-3 rounded-2xl border border-border bg-card p-4 sm:grid-cols-4">
          <div className="relative sm:col-span-2">
            <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter by title, skill (React, SQL, Figma)..."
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
          <div className="grid grid-cols-2 gap-2">
            <select
              value={budgetType}
              onChange={(e) => setBudgetType(e.target.value as 'all' | 'fixed' | 'hourly')}
              className="h-10 rounded-lg border border-input bg-background px-2 text-sm"
            >
              <option value="all">Any Budget</option>
              <option value="fixed">Fixed</option>
              <option value="hourly">Hourly</option>
            </select>
            <select
              value={level}
              onChange={(e) => setLevel(e.target.value)}
              className="h-10 rounded-lg border border-input bg-background px-2 text-sm"
            >
              <option value="all">Any Level</option>
              <option value="entry">Entry</option>
              <option value="intermediate">Intermediate</option>
              <option value="expert">Expert</option>
            </select>
          </div>
        </div>

        {/* Job List */}
        <div className="mt-6 space-y-4">
          {loading ? (
            [1, 2, 3].map((i) => <Skeleton key={i} className="h-40 w-full" />)
          ) : filteredJobs.length === 0 ? (
            <EmptyState
              title="No matching jobs found"
              description="Try clearing a skill filter or searching across all categories."
              action={
                <Button
                  variant="outline"
                  onClick={() => {
                    setQuery('');
                    setCategory('all');
                    setBudgetType('all');
                    setLevel('all');
                  }}
                >
                  Reset Filters
                </Button>
              }
            />
          ) : (
            filteredJobs.map((job) => (
              <Card key={job.id} className="hover:border-primary/40 transition-colors">
                <CardContent className="p-5">
                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                    <div className="space-y-2 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="secondary">{job.category}</Badge>
                        <StatusBadge status={job.status} />
                        <span className="text-xs text-muted-foreground">
                          Posted {formatRelativeTime(job.created_at)}
                        </span>
                      </div>
                      <h2
                        onClick={() => setSelectedJob(job)}
                        className="cursor-pointer text-lg font-bold hover:text-primary transition-colors"
                      >
                        {job.title}
                      </h2>
                      <p className="line-clamp-2 text-sm text-muted-foreground">{job.description}</p>
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {job.skills_required.map((s) => (
                          <Badge key={s} variant="outline">
                            {s}
                          </Badge>
                        ))}
                      </div>
                    </div>

                    <div className="flex shrink-0 flex-row items-center justify-between gap-3 sm:flex-col sm:items-end">
                      <div className="text-left sm:text-right">
                        <p className="font-mono text-base font-bold">
                          {formatCurrency(job.budget_min)} – {formatCurrency(job.budget_max)}
                          {job.budget_type === 'hourly' ? '/hr' : ''}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {EXPERIENCE_LABELS[job.experience_level]} • {job.duration_estimate}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => toggleSave(job.id)}
                          className={`rounded-lg border p-2 transition-colors ${
                            savedIds.has(job.id)
                              ? 'border-primary bg-primary/10 text-primary'
                              : 'border-border text-muted-foreground hover:text-foreground'
                          }`}
                          aria-label="Save job"
                        >
                          <Bookmark className="h-4 w-4" />
                        </button>
                        <Button size="sm" onClick={() => setSelectedJob(job)}>
                          View Details
                        </Button>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      </main>

      <Dialog
        open={Boolean(selectedJob)}
        onClose={() => setSelectedJob(null)}
        title={selectedJob?.title}
        description={
          selectedJob
            ? `${selectedJob.category} • ${EXPERIENCE_LABELS[selectedJob.experience_level]}`
            : ''
        }
        maxWidth="2xl"
      >
        {selectedJob && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-4 rounded-xl border border-border bg-muted/40 p-3 text-xs">
              <div className="flex items-center gap-1.5 font-mono font-bold">
                <DollarSign className="h-4 w-4 text-trust" />
                {formatCurrency(selectedJob.budget_min)} – {formatCurrency(selectedJob.budget_max)} (
                {selectedJob.budget_type})
              </div>
              <div className="flex items-center gap-1.5 text-muted-foreground">
                <Clock className="h-4 w-4" />
                {selectedJob.duration_estimate}
              </div>
              <div className="text-muted-foreground">
                {selectedJob.proposals_count} proposals submitted
              </div>
            </div>

            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Project Scope
              </h4>
              <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed">
                {selectedJob.description}
              </p>
            </div>

            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Required Skills
              </h4>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {selectedJob.skills_required.map((s) => (
                  <Badge key={s}>{s}</Badge>
                ))}
              </div>
            </div>

            <div className="flex justify-end gap-2 border-t border-border pt-4">
              <Button variant="outline" onClick={() => setSelectedJob(null)}>
                Close
              </Button>
              <Button onClick={() => handleApply(selectedJob)}>Submit Proposal</Button>
            </div>
          </div>
        )}
      </Dialog>

      <PublicFooter />
    </div>
  );
}

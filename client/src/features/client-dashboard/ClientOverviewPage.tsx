import { useEffect, useState } from 'react';
import { Briefcase, DollarSign, FileCheck2, PlusCircle, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import { EmptyState } from '@/components/shared/EmptyState';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { formatCurrency, formatRelativeTime } from '@/lib/format';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { useAuthStore } from '@/stores/authStore';
import type { Contract, Job } from '@/types';

export function ClientOverviewPage() {
  const { user, profile, clientProfile } = useAuthStore();
  const [jobs, setJobs] = useState<Job[]>([]);
  const [contracts, setContracts] = useState<Contract[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user || !isSupabaseConfigured) {
      setLoading(false);
      return;
    }
    Promise.all([
      supabase
        .from('jobs')
        .select('*')
        .eq('client_id', user.id)
        .order('created_at', { ascending: false })
        .limit(5),
      supabase
        .from('contracts')
        .select('*, freelancer:profiles!contracts_freelancer_id_fkey(id, full_name, avatar_url, headline)')
        .eq('client_id', user.id)
        .order('started_at', { ascending: false })
        .limit(5),
    ]).then(([jobsRes, contractsRes]) => {
      setJobs((jobsRes.data as Job[]) || []);
      setContracts((contractsRes.data as unknown as Contract[]) || []);
      setLoading(false);
    });
  }, [user]);

  const openJobsCount = jobs.filter((j) => j.status === 'open').length;
  const activeContractsCount = contracts.filter((c) => c.status === 'active').length;
  const totalProposals = jobs.reduce((acc, j) => acc + (j.proposals_count || 0), 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">
            Welcome back, {profile?.full_name?.split(' ')[0] || 'Client'}
          </h1>
          <p className="text-sm text-muted-foreground">
            Manage your open jobs, review incoming proposals, and approve milestone deliverables.
          </p>
        </div>
        <Link to="/client/post-job">
          <Button>
            <PlusCircle className="h-4 w-4" /> Post a New Job
          </Button>
        </Link>
      </div>

      {/* KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: 'Open Jobs', value: String(openJobsCount), icon: Briefcase },
          { label: 'Incoming Proposals', value: String(totalProposals), icon: Users },
          { label: 'Active Contracts', value: String(activeContractsCount), icon: FileCheck2 },
          {
            label: 'Total Spent',
            value: formatCurrency(Number(clientProfile?.total_spent || 0)),
            icon: DollarSign,
          },
        ].map((kpi) => (
          <Card key={kpi.label}>
            <CardContent className="flex items-center justify-between p-5">
              <div>
                <p className="text-xs font-semibold text-muted-foreground">{kpi.label}</p>
                <p className="mt-1 font-mono text-2xl font-extrabold">{kpi.value}</p>
              </div>
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <kpi.icon className="h-5 w-5" />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {loading ? (
        <div className="grid gap-6 lg:grid-cols-2">
          <Skeleton className="h-64" />
          <Skeleton className="h-64" />
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Your Recent Job Postings</CardTitle>
              <Link to="/client/jobs" className="text-xs font-semibold text-primary hover:underline">
                View all
              </Link>
            </CardHeader>
            <CardContent className="space-y-3">
              {jobs.length === 0 ? (
                <EmptyState
                  title="No jobs posted yet"
                  description="Create your first job posting to start receiving proposals."
                  action={
                    <Link to="/client/post-job">
                      <Button size="sm">Post a Job</Button>
                    </Link>
                  }
                />
              ) : (
                jobs.map((job) => (
                  <div
                    key={job.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-border p-3.5"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold">{job.title}</p>
                      <p className="text-xs text-muted-foreground">
                        {job.proposals_count} proposals • {formatRelativeTime(job.created_at)}
                      </p>
                    </div>
                    <StatusBadge status={job.status} />
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Active Contracts</CardTitle>
              <Link to="/client/contracts" className="text-xs font-semibold text-primary hover:underline">
                Manage
              </Link>
            </CardHeader>
            <CardContent className="space-y-3">
              {contracts.length === 0 ? (
                <EmptyState
                  title="No active contracts"
                  description="Accept a freelancer proposal to automatically initialize milestones and escrow."
                />
              ) : (
                contracts.map((contract) => (
                  <Link
                    key={contract.id}
                    to={`/client/contracts/${contract.id}`}
                    className="flex items-center justify-between gap-3 rounded-xl border border-border p-3.5 hover:border-primary/40 transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold">{contract.title}</p>
                      <p className="text-xs text-muted-foreground">
                        Freelancer: {contract.freelancer?.full_name || 'Assigned'} •{' '}
                        <span className="font-mono font-semibold">
                          {formatCurrency(contract.total_amount)}
                        </span>
                      </p>
                    </div>
                    <StatusBadge status={contract.status} />
                  </Link>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}

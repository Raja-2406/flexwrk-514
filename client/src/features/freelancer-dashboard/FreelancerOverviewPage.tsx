import { useEffect, useState } from 'react';
import { Briefcase, Compass, DollarSign, FileCheck2, Star } from 'lucide-react';
import { Link } from 'react-router-dom';
import { EmptyState } from '@/components/shared/EmptyState';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { formatCurrency, formatRelativeTime } from '@/lib/format';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { useAuthStore } from '@/stores/authStore';
import type { Contract, Proposal } from '@/types';

export function FreelancerOverviewPage() {
  const { user, profile, freelancerProfile } = useAuthStore();
  const [contracts, setContracts] = useState<Contract[]>([]);
  const [proposals, setProposals] = useState<Proposal[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user || !isSupabaseConfigured) {
      setLoading(false);
      return;
    }
    Promise.all([
      supabase
        .from('contracts')
        .select('*, client:profiles!contracts_client_id_fkey(id, full_name)')
        .eq('freelancer_id', user.id)
        .order('started_at', { ascending: false })
        .limit(5),
      supabase
        .from('proposals')
        .select('*, job:jobs(id, title, budget_min, budget_max)')
        .eq('freelancer_id', user.id)
        .order('created_at', { ascending: false })
        .limit(5),
    ]).then(([cRes, pRes]) => {
      setContracts((cRes.data as unknown as Contract[]) || []);
      setProposals((pRes.data as unknown as Proposal[]) || []);
      setLoading(false);
    });
  }, [user]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">
            Welcome back, {profile?.full_name?.split(' ')[0] || 'Freelancer'}
          </h1>
          <p className="text-sm text-muted-foreground">
            Track your active contracts, milestone deliverables, and incoming proposals.
          </p>
        </div>
        <Link to="/freelancer/jobs">
          <Button>
            <Compass className="h-4 w-4" /> Find New Work
          </Button>
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          {
            label: 'Total Earned',
            value: formatCurrency(Number(freelancerProfile?.total_earned || 0)),
            icon: DollarSign,
          },
          {
            label: 'Active Contracts',
            value: String(contracts.filter((c) => c.status === 'active').length),
            icon: FileCheck2,
          },
          {
            label: 'Pending Proposals',
            value: String(proposals.filter((p) => p.status === 'pending' || p.status === 'shortlisted').length),
            icon: Briefcase,
          },
          {
            label: 'Rating',
            value:
              freelancerProfile && freelancerProfile.rating_count > 0
                ? `${Number(freelancerProfile.rating_avg).toFixed(1)} (${freelancerProfile.rating_count})`
                : 'New',
            icon: Star,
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
              <CardTitle>Active Contracts</CardTitle>
              <Link to="/freelancer/contracts" className="text-xs font-semibold text-primary hover:underline">
                View all
              </Link>
            </CardHeader>
            <CardContent className="space-y-3">
              {contracts.length === 0 ? (
                <EmptyState
                  title="No active contracts yet"
                  description="Browse open jobs and submit tailored proposals to win projects."
                  action={
                    <Link to="/freelancer/jobs">
                      <Button size="sm">Browse Jobs</Button>
                    </Link>
                  }
                />
              ) : (
                contracts.map((c) => (
                  <Link
                    key={c.id}
                    to={`/freelancer/contracts/${c.id}`}
                    className="flex items-center justify-between gap-3 rounded-xl border border-border p-3.5 hover:border-primary/40 transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold">{c.title}</p>
                      <p className="text-xs text-muted-foreground">
                        Client: {c.client?.full_name || 'Client'} •{' '}
                        <span className="font-mono font-semibold">{formatCurrency(c.total_amount)}</span>
                      </p>
                    </div>
                    <StatusBadge status={c.status} />
                  </Link>
                ))
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Recent Proposals</CardTitle>
              <Link to="/freelancer/proposals" className="text-xs font-semibold text-primary hover:underline">
                View all
              </Link>
            </CardHeader>
            <CardContent className="space-y-3">
              {proposals.length === 0 ? (
                <EmptyState
                  title="No proposals submitted"
                  description="Find projects matching your skills and send your first bid."
                />
              ) : (
                proposals.map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-border p-3.5"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold">{p.job?.title || 'Project'}</p>
                      <p className="text-xs text-muted-foreground">
                        Bid <span className="font-mono font-semibold">{formatCurrency(p.bid_amount)}</span> •{' '}
                        {formatRelativeTime(p.created_at)}
                      </p>
                    </div>
                    <StatusBadge status={p.status} />
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}

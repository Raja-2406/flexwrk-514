import { useEffect, useState } from 'react';
import { Briefcase } from 'lucide-react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { EmptyState } from '@/components/shared/EmptyState';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { formatCurrency, formatRelativeTime } from '@/lib/format';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { useAuthStore } from '@/stores/authStore';
import type { Proposal } from '@/types';

export function MyProposalsPage() {
  const { user } = useAuthStore();
  const [proposals, setProposals] = useState<Proposal[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user || !isSupabaseConfigured) {
      setLoading(false);
      return;
    }
    supabase
      .from('proposals')
      .select('*, job:jobs(id, title, category, budget_min, budget_max, status)')
      .eq('freelancer_id', user.id)
      .order('created_at', { ascending: false })
      .then(({ data }) => {
        setProposals((data as unknown as Proposal[]) || []);
        setLoading(false);
      });
  }, [user]);

  const handleWithdraw = async (id: string) => {
    const { error } = await supabase.from('proposals').update({ status: 'withdrawn' }).eq('id', id);
    if (error) {
      toast.error(error.message);
      return;
    }
    setProposals((prev) => prev.map((p) => (p.id === id ? { ...p, status: 'withdrawn' } : p)));
    toast.success('Proposal withdrawn.');
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">My Proposals</h1>
          <p className="text-sm text-muted-foreground">
            Track pending, shortlisted, and accepted bids in real time.
          </p>
        </div>
        <Link to="/freelancer/jobs">
          <Button variant="outline">Browse More Jobs</Button>
        </Link>
      </div>

      {loading ? (
        <Skeleton className="h-52 w-full" />
      ) : proposals.length === 0 ? (
        <EmptyState
          icon={<Briefcase className="h-6 w-6" />}
          title="No proposals yet"
          description="Submit your first proposal from the Find Work feed."
          action={
            <Link to="/freelancer/jobs">
              <Button>Find Work</Button>
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {proposals.map((prop) => (
            <Card key={prop.id}>
              <CardContent className="p-5 space-y-3">
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="font-bold">{prop.job?.title || 'Project'}</h2>
                      <StatusBadge status={prop.status} />
                    </div>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {prop.job?.category} • Sent {formatRelativeTime(prop.created_at)}
                    </p>
                  </div>
                  <div className="text-left sm:text-right">
                    <p className="font-mono text-lg font-extrabold">{formatCurrency(prop.bid_amount)}</p>
                    <p className="text-xs text-muted-foreground">{prop.estimated_days} days est.</p>
                  </div>
                </div>
                <p className="text-sm text-muted-foreground line-clamp-2">{prop.cover_letter}</p>
                {prop.status === 'pending' && (
                  <div className="flex justify-end">
                    <Button size="sm" variant="ghost" onClick={() => handleWithdraw(prop.id)}>
                      Withdraw Proposal
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

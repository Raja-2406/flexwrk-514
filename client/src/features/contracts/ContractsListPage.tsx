import { useEffect, useState } from 'react';
import { FileCheck2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { EmptyState } from '@/components/shared/EmptyState';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { formatCurrency, formatRelativeTime } from '@/lib/format';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { useAuthStore } from '@/stores/authStore';
import type { Contract } from '@/types';

export function ContractsListPage() {
  const { user, profile } = useAuthStore();
  const [contracts, setContracts] = useState<Contract[]>([]);
  const [loading, setLoading] = useState(true);

  const isClient = profile?.role === 'client';
  const basePath = isClient ? '/client/contracts' : '/freelancer/contracts';

  useEffect(() => {
    if (!user || !isSupabaseConfigured) {
      setLoading(false);
      return;
    }
    const filterCol = isClient ? 'client_id' : 'freelancer_id';
    supabase
      .from('contracts')
      .select(
        '*, client:profiles!contracts_client_id_fkey(id, full_name, avatar_url), freelancer:profiles!contracts_freelancer_id_fkey(id, full_name, avatar_url)',
      )
      .eq(filterCol, user.id)
      .order('started_at', { ascending: false })
      .then(({ data }) => {
        setContracts((data as unknown as Contract[]) || []);
        setLoading(false);
      });
  }, [user, isClient]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight">Contracts &amp; Milestones</h1>
        <p className="text-sm text-muted-foreground">
          Open a contract to manage milestone escrow, deliverables, revisions, and completion reviews.
        </p>
      </div>

      {loading ? (
        <Skeleton className="h-52 w-full" />
      ) : contracts.length === 0 ? (
        <EmptyState
          icon={<FileCheck2 className="h-6 w-6" />}
          title="No contracts yet"
          description={
            isClient
              ? 'Accept a proposal on one of your jobs to launch your first contract.'
              : 'When a client accepts your proposal, your active contract appears here.'
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {contracts.map((contract) => {
            const partner = isClient ? contract.freelancer : contract.client;
            return (
              <Link key={contract.id} to={`${basePath}/${contract.id}`}>
                <Card className="h-full hover:border-primary/50 transition-colors">
                  <CardContent className="p-5 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <h2 className="font-bold leading-snug">{contract.title}</h2>
                      <StatusBadge status={contract.status} />
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {isClient ? 'Freelancer' : 'Client'}:{' '}
                      <span className="font-semibold text-foreground">
                        {partner?.full_name || 'Partner'}
                      </span>
                    </p>
                    <div className="flex items-center justify-between border-t border-border pt-3 text-xs">
                      <span className="font-mono font-bold text-base">
                        {formatCurrency(contract.total_amount)}
                      </span>
                      <span className="text-muted-foreground">
                        Started {formatRelativeTime(contract.started_at)}
                      </span>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

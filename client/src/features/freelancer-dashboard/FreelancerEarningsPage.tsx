import { useEffect, useState } from 'react';
import { Wallet } from 'lucide-react';
import { EmptyState } from '@/components/shared/EmptyState';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { formatCurrency, formatRelativeTime } from '@/lib/format';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { useAuthStore } from '@/stores/authStore';
import type { EscrowTransaction } from '@/types';

export function FreelancerEarningsPage() {
  const { user } = useAuthStore();
  const [txs, setTxs] = useState<EscrowTransaction[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user || !isSupabaseConfigured) {
      setLoading(false);
      return;
    }
    supabase
      .from('escrow_transactions')
      .select('*, contract:contracts(title)')
      .eq('payee_id', user.id)
      .order('created_at', { ascending: false })
      .then(({ data }) => {
        setTxs((data as unknown as EscrowTransaction[]) || []);
        setLoading(false);
      });
  }, [user]);

  const releasedNet = txs
    .filter((t) => t.type === 'release' && t.status === 'succeeded')
    .reduce((sum, t) => sum + (Number(t.amount) - Number(t.platform_fee || 0)), 0);

  const inEscrow = txs
    .filter((t) => t.type === 'fund' && t.status === 'succeeded')
    .reduce((sum, t) => sum + Number(t.amount), 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight">Earnings &amp; Escrow Ledger</h1>
        <p className="text-sm text-muted-foreground">
          Monitor client-funded milestones and released payouts (5% platform fee deducted on release).
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <CardContent className="p-5">
            <p className="text-xs font-semibold text-muted-foreground">Net Released Earnings</p>
            <p className="mt-1 font-mono text-2xl font-extrabold text-trust">
              {formatCurrency(releasedNet)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-xs font-semibold text-muted-foreground">Total Client Escrow Deposits</p>
            <p className="mt-1 font-mono text-2xl font-extrabold">{formatCurrency(inEscrow)}</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Payout &amp; Escrow History</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <Skeleton className="h-44 w-full" />
          ) : txs.length === 0 ? (
            <EmptyState
              icon={<Wallet className="h-6 w-6" />}
              title="No earnings activity yet"
              description="Once a client funds or releases a milestone on your contract, it appears here."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-border text-xs text-muted-foreground">
                    <th className="py-2.5 pr-4">Contract</th>
                    <th className="py-2.5 pr-4">Event</th>
                    <th className="py-2.5 pr-4">Gross</th>
                    <th className="py-2.5 pr-4">Fee</th>
                    <th className="py-2.5 pr-4">Status</th>
                    <th className="py-2.5">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {txs.map((tx) => (
                    <tr key={tx.id}>
                      <td className="py-3 pr-4 font-medium">{tx.contract?.title || 'Contract'}</td>
                      <td className="py-3 pr-4 capitalize">{tx.type}</td>
                      <td className="py-3 pr-4 font-mono font-bold">{formatCurrency(tx.amount)}</td>
                      <td className="py-3 pr-4 font-mono text-muted-foreground">
                        {formatCurrency(tx.platform_fee)}
                      </td>
                      <td className="py-3 pr-4">
                        <StatusBadge status={tx.status === 'succeeded' ? 'completed' : tx.status} />
                      </td>
                      <td className="py-3 text-xs text-muted-foreground">
                        {formatRelativeTime(tx.created_at)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

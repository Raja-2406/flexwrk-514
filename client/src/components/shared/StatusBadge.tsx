import { Badge } from '@/components/ui/badge';

const STATUS_MAP: Record<string, { label: string; variant: 'default' | 'trust' | 'warning' | 'destructive' | 'secondary' | 'outline' }> = {
  open: { label: 'Open', variant: 'trust' },
  in_progress: { label: 'In Progress', variant: 'default' },
  completed: { label: 'Completed', variant: 'trust' },
  cancelled: { label: 'Cancelled', variant: 'destructive' },
  pending: { label: 'Pending', variant: 'warning' },
  shortlisted: { label: 'Shortlisted', variant: 'default' },
  accepted: { label: 'Accepted', variant: 'trust' },
  rejected: { label: 'Not Selected', variant: 'destructive' },
  withdrawn: { label: 'Withdrawn', variant: 'outline' },
  active: { label: 'Active', variant: 'trust' },
  disputed: { label: 'Disputed', variant: 'destructive' },
  unfunded: { label: 'Unfunded', variant: 'outline' },
  funded: { label: 'Escrow Funded', variant: 'trust' },
  released: { label: 'Released', variant: 'trust' },
  refunded: { label: 'Refunded', variant: 'warning' },
  submitted: { label: 'Under Review', variant: 'warning' },
  revision_requested: { label: 'Revision Requested', variant: 'destructive' },
  approved: { label: 'Approved', variant: 'trust' },
  available: { label: 'Available Now', variant: 'trust' },
  busy: { label: 'Limited Availability', variant: 'warning' },
  unavailable: { label: 'Booked', variant: 'outline' },
};

export function StatusBadge({ status }: { status: string }) {
  const cfg = STATUS_MAP[status] || { label: status.replace(/_/g, ' '), variant: 'secondary' as const };
  return <Badge variant={cfg.variant}>{cfg.label}</Badge>;
}

import type { ReportStatus } from '@cuanto/supabase';

const LABELS: Record<ReportStatus, string> = {
  verified: 'Verificado',
  pending_verification: 'Pendiente',
  rejected: 'Rechazado',
};

const CLASSES: Record<ReportStatus, string> = {
  verified: 'bg-green-100 text-green-700',
  pending_verification: 'bg-amber-100 text-amber-700',
  rejected: 'bg-red-100 text-red-700',
};

export function StatusBadge({ status }: { status: ReportStatus }) {
  return (
    <span className={`rounded px-2 py-0.5 text-xs ${CLASSES[status]}`}>{LABELS[status]}</span>
  );
}

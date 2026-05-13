'use client';
import { useTransition } from 'react';
import type { ReportStatus } from '@cuanto/supabase';
import { setReportStatusAction } from '../actions';

const OPTIONS: { value: ReportStatus; label: string }[] = [
  { value: 'verified', label: 'Verificado' },
  { value: 'pending_verification', label: 'Pendiente' },
  { value: 'rejected', label: 'Rechazado' },
];

export function StatusSelect({
  reportId,
  current,
}: {
  reportId: string;
  current: ReportStatus;
}) {
  const [pending, startTransition] = useTransition();

  const handleChange = (next: ReportStatus) => {
    if (next === current) return;
    let reason: string | undefined;
    if (next === 'rejected') {
      const r = window.prompt('Motivo del rechazo:');
      if (!r) return;
      reason = r;
    }
    startTransition(async () => {
      try {
        await setReportStatusAction(reportId, next, reason);
      } catch (e) {
        alert(e instanceof Error ? e.message : 'Error al cambiar estado');
      }
    });
  };

  return (
    <select
      value={current}
      onChange={(e) => handleChange(e.target.value as ReportStatus)}
      disabled={pending}
      className={
        'rounded px-2 py-0.5 text-xs ' +
        (current === 'verified'
          ? 'bg-green-100 text-green-700'
          : current === 'pending_verification'
            ? 'bg-amber-100 text-amber-700'
            : 'bg-red-100 text-red-700')
      }
    >
      {OPTIONS.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
}

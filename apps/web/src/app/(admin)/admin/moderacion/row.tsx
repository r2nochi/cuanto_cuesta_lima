'use client';
import { useState, useTransition } from 'react';
import { approveReport, rejectReport } from '../actions';

export function ModerationRow({ reportId }: { reportId: string }) {
  const [pending, startTransition] = useTransition();
  const [showReject, setShowReject] = useState(false);
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);

  const approve = () => {
    setError(null);
    startTransition(async () => {
      try {
        await approveReport(reportId);
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Error');
      }
    });
  };

  const reject = () => {
    if (!reason.trim()) {
      setError('Debes indicar un motivo.');
      return;
    }
    setError(null);
    startTransition(async () => {
      try {
        await rejectReport(reportId, reason.trim());
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Error');
      }
    });
  };

  return (
    <div className="mt-2 flex flex-wrap items-center gap-2">
      {!showReject ? (
        <>
          <button onClick={approve} disabled={pending} className="btn btn-primary h-9 px-3 text-sm">
            ✓ Aprobar
          </button>
          <button
            onClick={() => setShowReject(true)}
            disabled={pending}
            className="btn h-9 border border-danger bg-white px-3 text-sm text-danger hover:bg-red-50"
          >
            ✗ Rechazar
          </button>
        </>
      ) : (
        <>
          <input
            type="text"
            className="input h-9 max-w-md text-sm"
            placeholder="Motivo del rechazo (ej. foto borrosa, precio inventado)"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            autoFocus
          />
          <button
            onClick={reject}
            disabled={pending}
            className="btn h-9 bg-danger px-3 text-sm text-white hover:opacity-90"
          >
            Confirmar rechazo
          </button>
          <button
            onClick={() => {
              setShowReject(false);
              setReason('');
            }}
            disabled={pending}
            className="btn btn-ghost h-9 px-3 text-sm"
          >
            Cancelar
          </button>
        </>
      )}
      {error && <span className="text-sm text-danger">{error}</span>}
    </div>
  );
}

'use client';
import { useState, useTransition } from 'react';
import { setPlaceSponsored } from '../actions';

export function SponsorToggle({ placeId, sponsored }: { placeId: string; sponsored: boolean }) {
  const [state, setState] = useState(sponsored);
  const [pending, startTransition] = useTransition();

  return (
    <label className="flex cursor-pointer items-center gap-2 text-xs">
      <input
        type="checkbox"
        checked={state}
        disabled={pending}
        onChange={(e) => {
          const next = e.target.checked;
          setState(next);
          // Por defecto 30 días desde hoy
          const until = next
            ? new Date(Date.now() + 30 * 86_400_000).toISOString().slice(0, 10)
            : null;
          startTransition(async () => {
            try {
              await setPlaceSponsored(placeId, next, until);
            } catch {
              setState(!next);
            }
          });
        }}
      />
      <span>{state ? '⭐ Sí' : 'No'}</span>
    </label>
  );
}

'use client';
import { useState, useTransition } from 'react';
import { toggleProductActive } from '../actions';

export function ProductToggle({ slug, active }: { slug: string; active: boolean }) {
  const [state, setState] = useState(active);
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
          startTransition(async () => {
            try {
              await toggleProductActive(slug, next);
            } catch {
              setState(!next);
            }
          });
        }}
      />
      <span className={state ? 'text-success' : 'text-ink-muted'}>
        {state ? 'Activo' : 'Inactivo'}
      </span>
    </label>
  );
}

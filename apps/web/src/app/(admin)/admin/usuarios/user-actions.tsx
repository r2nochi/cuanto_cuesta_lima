'use client';
import { useTransition } from 'react';
import type { ProfileRole } from '@cuanto/supabase';
import { setUserBanned, setUserRole } from '../actions';

export function UserActions({
  userId,
  role,
  banned,
}: {
  userId: string;
  role: ProfileRole;
  banned: boolean;
}) {
  const [pending, startTransition] = useTransition();

  const onRoleChange = (next: ProfileRole) => {
    if (next === role) return;
    startTransition(async () => {
      try {
        await setUserRole(userId, next);
      } catch (e) {
        alert(e instanceof Error ? e.message : 'Error');
      }
    });
  };

  const onBanToggle = () => {
    if (!window.confirm(banned ? '¿Reactivar al usuario?' : '¿Banear al usuario?')) return;
    startTransition(async () => {
      try {
        await setUserBanned(userId, !banned);
      } catch (e) {
        alert(e instanceof Error ? e.message : 'Error');
      }
    });
  };

  return (
    <div className="flex gap-2">
      <select
        value={role}
        disabled={pending}
        onChange={(e) => onRoleChange(e.target.value as ProfileRole)}
        className="rounded border border-slate-200 px-2 py-0.5 text-xs"
      >
        <option value="citizen">citizen</option>
        <option value="moderator">moderator</option>
        <option value="admin">admin</option>
      </select>
      <button
        onClick={onBanToggle}
        disabled={pending}
        className={
          'btn h-8 px-2 text-xs ' +
          (banned
            ? 'border border-green-200 bg-white text-green-700 hover:bg-green-50'
            : 'border border-red-200 bg-white text-red-700 hover:bg-red-50')
        }
      >
        {banned ? 'Reactivar' : 'Banear'}
      </button>
    </div>
  );
}

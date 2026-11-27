import { useState } from 'react';
import Button from '../common/Button';
import FormInput from './FormInput';

export default function ChangePasswordForm({ onDone, onError }: { onDone: (message: string) => void; onError: (message: string) => void }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [f, setF] = useState({ currentPassword: '', newPassword: '', confirm: '' });

  async function submit() {
    if (f.newPassword !== f.confirm) { onError('The new passwords do not match.'); return; }
    if (f.newPassword.length < 10 || !/[A-Za-z]/.test(f.newPassword) || !/[0-9]/.test(f.newPassword)) { onError('Use at least 10 characters with a letter and a number.'); return; }
    setBusy(true);
    try {
      const r = await fetch('/api/auth/change-password', { method: 'POST', credentials: 'include', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ currentPassword: f.currentPassword, newPassword: f.newPassword }) });
      const v = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(v.error || 'Unable to change password.');
      setF({ currentPassword: '', newPassword: '', confirm: '' }); setOpen(false);
      onDone('Password changed');
    } catch (e) { onError(e instanceof Error ? e.message : 'Unable to change password.'); }
    finally { setBusy(false); }
  }

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-gray-900">Change Password</h3>
        <Button variant="outline" size="sm" onClick={() => setOpen(!open)}>{open ? 'Cancel' : 'Change'}</Button>
      </div>
      {open && (
        <div className="space-y-4">
          <FormInput label="Current password" type="password" autoComplete="current-password" value={f.currentPassword} onChange={(e) => setF({ ...f, currentPassword: e.target.value })} />
          <FormInput label="New password" type="password" autoComplete="new-password" value={f.newPassword} onChange={(e) => setF({ ...f, newPassword: e.target.value })} helperText="At least 10 characters, with a letter and a number" />
          <FormInput label="Confirm new password" type="password" autoComplete="new-password" value={f.confirm} onChange={(e) => setF({ ...f, confirm: e.target.value })} />
          <Button onClick={submit} isLoading={busy}>Update password</Button>
        </div>
      )}
    </div>
  );
}
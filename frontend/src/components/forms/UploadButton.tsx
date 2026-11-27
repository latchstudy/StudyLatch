import { useState } from 'react';

export default function UploadButton({ onUploaded, onError }: { onUploaded: (url: string, name: string) => void; onError: (message: string) => void }) {
  const [busy, setBusy] = useState(false);
  async function pick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) { onError('File is larger than 4 MB.'); e.target.value = ''; return; }
    setBusy(true);
    try {
      const r = await fetch('/api/uploads', { method: 'POST', credentials: 'include', headers: { 'x-file-name': encodeURIComponent(file.name), 'content-type': 'application/octet-stream' }, body: file });
      const v = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(v.error || 'Upload failed.');
      onUploaded(v.url, v.name);
    } catch (err) { onError(err instanceof Error ? err.message : 'Upload failed.'); }
    finally { setBusy(false); e.target.value = ''; }
  }
  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1">Or upload a file (max 4 MB)</label>
      <input type="file" onChange={pick} disabled={busy} accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.zip,.txt,.png,.jpg,.jpeg" className="text-sm" />
      {busy && <p className="text-xs text-gray-500 mt-1">Uploading...</p>}
    </div>
  );
}

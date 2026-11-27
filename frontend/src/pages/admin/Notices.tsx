import { useCallback, useEffect, useMemo, useState } from 'react';
import { useToast } from '../../hooks/useToast';
import { CBanner } from '../../components/courseUi';
import { formatDate } from '../../utils/helpers';
import PageHeader from '../../components/layout/PageHeader';
import SearchBar from '../../components/common/SearchBar';
import Button from '../../components/common/Button';
import DataTable from '../../components/tables/DataTable';
import FormModal from '../../components/modals/FormModal';
import FormInput from '../../components/forms/FormInput';
import FormTextArea from '../../components/forms/FormTextArea';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import ToastContainer from '../../components/common/Toast';

type Row = { id: string; title: string; content: string; published_at: string };
const empty = { title: '', content: '' };

async function api(path: string, options: RequestInit = {}) {
  const r = await fetch(path, { credentials: 'include', headers: { 'content-type': 'application/json' }, ...options });
  const v = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(v.error || 'Request failed.');
  return v;
}

export default function Notices() {
  const { toasts, showToast, removeToast } = useToast();
  const [items, setItems] = useState<Row[]>([]);
  const [search, setSearch] = useState('');
  const [open, setOpen] = useState(false);
  const [edit, setEdit] = useState<Row | null>(null);
  const [form, setForm] = useState(empty);
  const [toDelete, setToDelete] = useState<string | null>(null);

  const load = useCallback(async () => {
    try { setItems((await api('/api/notices')).items || []); }
    catch (e) { showToast('error', e instanceof Error ? e.message : 'Unable to load notices.'); }
  }, [showToast]);
  useEffect(() => { load(); }, [load]);

  const filtered = useMemo(() => items.filter((n) => (n.title + ' ' + n.content).toLowerCase().includes(search.toLowerCase())), [items, search]);

  const save = async (e?: React.FormEvent) => {
    e?.preventDefault();
    try {
      await api(edit ? `/api/notices/${edit.id}` : '/api/notices', { method: edit ? 'PATCH' : 'POST', body: JSON.stringify(form) });
      showToast('success', edit ? 'Notice updated' : 'Notice published');
      setOpen(false); load();
    } catch (err) { showToast('error', err instanceof Error ? err.message : 'Unable to save.'); }
  };
  const remove = async () => {
    if (!toDelete) return;
    try { await api(`/api/notices/${toDelete}`, { method: 'DELETE' }); showToast('success', 'Notice deleted'); setToDelete(null); load(); }
    catch (err) { showToast('error', err instanceof Error ? err.message : 'Unable to delete.'); }
  };

  const columns = [
    { key: 'title', label: 'Title' },
    { key: 'content', label: 'Message', render: (n: Row) => <span>{n.content.length > 80 ? n.content.slice(0, 80) + '...' : n.content}</span> },
    { key: 'published_at', label: 'Published', render: (n: Row) => formatDate(n.published_at) },
    { key: 'id', label: 'Actions', render: (n: Row) => (
      <div className="flex gap-2">
        <Button variant="secondary" size="sm" onClick={() => { setEdit(n); setForm({ title: n.title, content: n.content }); setOpen(true); }}>Edit</Button>
        <Button variant="danger" size="sm" onClick={() => setToDelete(n.id)}>Delete</Button>
      </div>
    ) },
  ];

  return (
    <div className="space-y-6">
      <CBanner title="Notices" text="Publish announcements for students and staff." kicker="Campus updates" />
      <PageHeader title="Notice Management" actions={<Button onClick={() => { setEdit(null); setForm(empty); setOpen(true); }}>Create Notice</Button>} />
      <SearchBar value={search} onChange={setSearch} placeholder="Search notices..." />
      <DataTable columns={columns} data={filtered} keyField="id" emptyMessage="No notices yet." />
      <FormModal isOpen={open} onClose={() => setOpen(false)} title={edit ? 'Edit Notice' : 'Create Notice'} onSubmit={save}>
        <div className="space-y-4">
          <FormInput label="Title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
          <FormTextArea label="Message" value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} required />
        </div>
      </FormModal>
      <ConfirmDialog isOpen={!!toDelete} onClose={() => setToDelete(null)} onConfirm={remove} title="Delete Notice" message="Delete this notice?" variant="danger" />
      <ToastContainer toasts={toasts} onRemove={removeToast} />
    </div>
  );
}
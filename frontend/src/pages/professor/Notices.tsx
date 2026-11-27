import { useCallback, useEffect, useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import PageHeader from '../../components/layout/PageHeader';
import SearchBar from '../../components/common/SearchBar';
import Button from '../../components/common/Button';
import DataTable from '../../components/tables/DataTable';
import FormModal from '../../components/modals/FormModal';
import FormInput from '../../components/forms/FormInput';
import FormTextArea from '../../components/forms/FormTextArea';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import ToastContainer from '../../components/common/Toast';
import { useToast } from '../../hooks/useToast';
import { CBanner } from '../../components/courseUi';
import { useAuth } from '../../hooks/useAuth';
import { formatDate } from '../../utils/helpers';

type NoticeRow = { id: string; title: string; content: string; created_by: string | null; published_at: string };
const emptyForm = { title: '', content: '' };

async function api(path: string, options: RequestInit = {}) {
  const response = await fetch(path, { credentials: 'include', headers: { 'content-type': 'application/json' }, ...options });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.error || 'Request failed.');
  return result;
}

export default function Notices() {
  const { user } = useAuth();
  const { toasts, showToast, removeToast } = useToast();
  const [items, setItems] = useState<NoticeRow[]>([]);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<NoticeRow | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);

  const load = useCallback(async () => {
    try { const r = await api('/api/notices'); setItems(r.items || []); }
    catch (e) { showToast('error', e instanceof Error ? e.message : 'Unable to load notices.'); }
  }, [showToast]);
  useEffect(() => { load(); }, [load]);

  const filtered = useMemo(() => items.filter((n) => n.title.toLowerCase().includes(search.toLowerCase())), [items, search]);

  const openAdd = () => { setForm(emptyForm); setEditItem(null); setShowModal(true); };
  const openEdit = (n: NoticeRow) => { setForm({ title: n.title, content: n.content }); setEditItem(n); setShowModal(true); };

  const handleSave = async (e?: React.FormEvent) => {
    e?.preventDefault();
    try {
      await api(editItem ? `/api/notices/${editItem.id}` : '/api/notices', { method: editItem ? 'PATCH' : 'POST', body: JSON.stringify(form) });
      showToast('success', editItem ? 'Notice updated' : 'Notice published');
      setShowModal(false); load();
    } catch (err) { showToast('error', err instanceof Error ? err.message : 'Unable to save notice.'); }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    try { await api(`/api/notices/${deleteId}`, { method: 'DELETE' }); showToast('success', 'Notice deleted'); setDeleteId(null); load(); }
    catch (err) { showToast('error', err instanceof Error ? err.message : 'Unable to delete notice.'); }
  };

  const columns = [
    { key: 'title', label: 'Title' },
    { key: 'content', label: 'Message', render: (n: NoticeRow) => <span>{n.content.length > 80 ? n.content.slice(0, 80) + '...' : n.content}</span> },
    { key: 'published_at', label: 'Published', render: (n: NoticeRow) => formatDate(n.published_at) },
    { key: 'id', label: 'Actions', render: (n: NoticeRow) => n.created_by === user?.id ? (
      <div className="flex gap-2">
        <button onClick={() => openEdit(n)} className="text-[#047857] hover:underline text-sm">Edit</button>
        <button onClick={() => setDeleteId(n.id)} className="text-rose-600 hover:underline text-sm">Delete</button>
      </div>
    ) : <span className="text-xs text-gray-400">Posted by others</span> },
  ];

  return (
    <div className="space-y-6">
      <ToastContainer toasts={toasts} onRemove={removeToast} />
      <CBanner title="Notices" text="Publish announcements for students and staff." kicker="Campus updates" />
      <PageHeader title="Notices" actions={<Button onClick={openAdd} icon={<Plus className="h-4 w-4" />}>Create Notice</Button>} />
      <SearchBar value={search} onChange={setSearch} placeholder="Search notices..." />
      <DataTable columns={columns} data={filtered} keyField="id" emptyMessage="No notices yet." />
      <FormModal isOpen={showModal} onClose={() => setShowModal(false)} title={editItem ? 'Edit Notice' : 'Create Notice'} onSubmit={handleSave}>
        <div className="space-y-4">
          <FormInput label="Title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
          <FormTextArea label="Message" value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} required />
        </div>
      </FormModal>
      <ConfirmDialog isOpen={!!deleteId} onClose={() => setDeleteId(null)} onConfirm={handleDelete} title="Delete Notice" message="Delete this notice? Students will no longer see it." />
    </div>
  );
}
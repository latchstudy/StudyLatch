import { useCallback, useEffect, useMemo, useState } from 'react';
import { useToast } from '../../hooks/useToast';
import PageHeader from '../../components/layout/PageHeader';
import SearchBar from '../../components/common/SearchBar';
import Button from '../../components/common/Button';
import DataTable from '../../components/tables/DataTable';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import StatusBadge from '../../components/common/StatusBadge';
import ToastContainer from '../../components/common/Toast';

type Row = { id: string; name: string; email: string; status: string; department: string | null; designation: string | null };

async function api(path: string, options: RequestInit = {}) {
  const r = await fetch(path, { credentials: 'include', headers: { 'content-type': 'application/json' }, ...options });
  const v = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(v.error || 'Request failed.');
  return v;
}

export default function Professors() {
  const { toasts, showToast, removeToast } = useToast();
  const [items, setItems] = useState<Row[]>([]);
  const [search, setSearch] = useState('');
  const [toDelete, setToDelete] = useState<string | null>(null);

  const load = useCallback(async () => {
    try { setItems((await api('/api/professors')).professors || []); }
    catch (e) { showToast('error', e instanceof Error ? e.message : 'Unable to load professors.'); }
  }, [showToast]);
  useEffect(() => { load(); }, [load]);

  const filtered = useMemo(() => items.filter((p) => (p.name + ' ' + p.email + ' ' + (p.department || '')).toLowerCase().includes(search.toLowerCase())), [items, search]);

  const toggle = async (p: Row) => {
    try { await api(`/api/users/${p.id}`, { method: 'PATCH', body: JSON.stringify({ status: p.status === 'active' ? 'inactive' : 'active' }) }); load(); }
    catch (e) { showToast('error', e instanceof Error ? e.message : 'Unable to update.'); }
  };
  const remove = async () => {
    if (!toDelete) return;
    try { await api(`/api/users/${toDelete}`, { method: 'DELETE' }); showToast('success', 'Professor deleted'); setToDelete(null); load(); }
    catch (e) { showToast('error', e instanceof Error ? e.message : 'Unable to delete.'); }
  };

  const columns = [
    { key: 'name', label: 'Name' },
    { key: 'email', label: 'Email' },
    { key: 'department', label: 'Department', render: (p: Row) => <span>{p.department || '-'}</span> },
    { key: 'designation', label: 'Designation', render: (p: Row) => <span>{p.designation || '-'}</span> },
    { key: 'status', label: 'Status', render: (p: Row) => <StatusBadge status={p.status} /> },
    { key: 'actions', label: 'Actions', render: (p: Row) => (
      <div className="flex gap-2">
        <Button variant={p.status === 'active' ? 'secondary' : 'primary'} size="sm" onClick={() => toggle(p)}>{p.status === 'active' ? 'Deactivate' : 'Approve'}</Button>
        <Button variant="danger" size="sm" onClick={() => setToDelete(p.id)}>Delete</Button>
      </div>
    ) },
  ];

  return (
    <div className="space-y-6">
      <PageHeader title="Professor Management" subtitle="Inactive professors are waiting for your approval." />
      <SearchBar value={search} onChange={setSearch} placeholder="Search professors..." />
      <DataTable columns={columns} data={filtered} keyField="id" emptyMessage="No professors yet." />
      <ConfirmDialog isOpen={!!toDelete} onClose={() => setToDelete(null)} onConfirm={remove} title="Delete Professor" message="Delete this professor? This cannot be undone." variant="danger" />
      <ToastContainer toasts={toasts} onRemove={removeToast} />
    </div>
  );
}
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useToast } from '../../hooks/useToast';
import PageHeader from '../../components/layout/PageHeader';
import SearchBar from '../../components/common/SearchBar';
import Button from '../../components/common/Button';
import DataTable from '../../components/tables/DataTable';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import StatusBadge from '../../components/common/StatusBadge';
import ToastContainer from '../../components/common/Toast';

type Row = { id: string; name: string; email: string; status: string; studentId: string; program: string; semester: number };

async function api(path: string, options: RequestInit = {}) {
  const r = await fetch(path, { credentials: 'include', headers: { 'content-type': 'application/json' }, ...options });
  const v = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(v.error || 'Request failed.');
  return v;
}

export default function Students() {
  const { toasts, showToast, removeToast } = useToast();
  const [items, setItems] = useState<Row[]>([]);
  const [search, setSearch] = useState('');
  const [toDelete, setToDelete] = useState<string | null>(null);

  const load = useCallback(async () => {
    try { setItems((await api('/api/students')).students || []); }
    catch (e) { showToast('error', e instanceof Error ? e.message : 'Unable to load students.'); }
  }, [showToast]);
  useEffect(() => { load(); }, [load]);

  const filtered = useMemo(() => items.filter((s) => (s.name + ' ' + s.email + ' ' + s.studentId).toLowerCase().includes(search.toLowerCase())), [items, search]);

  const toggle = async (s: Row) => {
    try { await api(`/api/users/${s.id}`, { method: 'PATCH', body: JSON.stringify({ status: s.status === 'active' ? 'inactive' : 'active' }) }); load(); }
    catch (e) { showToast('error', e instanceof Error ? e.message : 'Unable to update.'); }
  };
  const remove = async () => {
    if (!toDelete) return;
    try { await api(`/api/users/${toDelete}`, { method: 'DELETE' }); showToast('success', 'Student deleted'); setToDelete(null); load(); }
    catch (e) { showToast('error', e instanceof Error ? e.message : 'Unable to delete.'); }
  };

  const columns = [
    { key: 'studentId', label: 'Student ID' },
    { key: 'name', label: 'Name' },
    { key: 'email', label: 'Email' },
    { key: 'program', label: 'Program', render: (s: Row) => <span>{s.program || '-'}</span> },
    { key: 'semester', label: 'Semester' },
    { key: 'status', label: 'Status', render: (s: Row) => <StatusBadge status={s.status} /> },
    { key: 'actions', label: 'Actions', render: (s: Row) => (
      <div className="flex gap-2">
        <Button variant="secondary" size="sm" onClick={() => toggle(s)}>{s.status === 'active' ? 'Deactivate' : 'Activate'}</Button>
        <Button variant="danger" size="sm" onClick={() => setToDelete(s.id)}>Delete</Button>
      </div>
    ) },
  ];

  return (
    <div className="space-y-6">
      <PageHeader title="Student Management" subtitle={`${items.length} registered students. Create accounts on the Users page.`} />
      <SearchBar value={search} onChange={setSearch} placeholder="Search students..." />
      <DataTable columns={columns} data={filtered} keyField="id" emptyMessage="No students yet." />
      <ConfirmDialog isOpen={!!toDelete} onClose={() => setToDelete(null)} onConfirm={remove} title="Delete Student" message="Delete this student and all their data? This cannot be undone." variant="danger" />
      <ToastContainer toasts={toasts} onRemove={removeToast} />
    </div>
  );
}
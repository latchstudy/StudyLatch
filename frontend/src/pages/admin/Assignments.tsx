import { useCallback, useEffect, useMemo, useState } from 'react';
import { useToast } from '../../hooks/useToast';
import { formatDate } from '../../utils/helpers';
import PageHeader from '../../components/layout/PageHeader';
import SearchBar from '../../components/common/SearchBar';
import Button from '../../components/common/Button';
import DataTable from '../../components/tables/DataTable';
import FormModal from '../../components/modals/FormModal';
import FormInput from '../../components/forms/FormInput';
import FormSelect from '../../components/forms/FormSelect';
import FormTextArea from '../../components/forms/FormTextArea';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import ToastContainer from '../../components/common/Toast';

type Course = { id: string; code: string; name: string };
type Row = { id: string; course_id: string; title: string; description: string; due_at: string; courseName?: string };
const empty = { title: '', description: '', courseId: '', dueDate: '' };

async function api(path: string, options: RequestInit = {}) {
  const r = await fetch(path, { credentials: 'include', headers: { 'content-type': 'application/json' }, ...options });
  const v = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(v.error || 'Request failed.');
  return v;
}

export default function Assignments() {
  const { toasts, showToast, removeToast } = useToast();
  const [courses, setCourses] = useState<Course[]>([]);
  const [items, setItems] = useState<Row[]>([]);
  const [search, setSearch] = useState('');
  const [open, setOpen] = useState(false);
  const [edit, setEdit] = useState<Row | null>(null);
  const [form, setForm] = useState(empty);
  const [toDelete, setToDelete] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const [c, a] = await Promise.all([api('/api/courses'), api('/api/assignments')]);
      const list: Course[] = c.items || [];
      setCourses(list);
      setItems((a.items || []).map((x: Row) => ({ ...x, courseName: list.find((k) => k.id === x.course_id)?.name || '' })));
    } catch (e) { showToast('error', e instanceof Error ? e.message : 'Unable to load assignments.'); }
  }, [showToast]);
  useEffect(() => { load(); }, [load]);

  const filtered = useMemo(() => items.filter((a) => (a.title + ' ' + (a.courseName || '')).toLowerCase().includes(search.toLowerCase())), [items, search]);
  const options = courses.map((c) => ({ value: c.id, label: `${c.code} - ${c.name}` }));

  const openAdd = () => { setEdit(null); setForm({ ...empty, courseId: courses[0]?.id || '' }); setOpen(true); };
  const openEdit = (a: Row) => { setEdit(a); setForm({ title: a.title, description: a.description, courseId: a.course_id, dueDate: a.due_at.slice(0, 10) }); setOpen(true); };

  const save = async (e?: React.FormEvent) => {
    e?.preventDefault();
    try {
      await api(edit ? `/api/assignments/${edit.id}` : '/api/assignments', { method: edit ? 'PATCH' : 'POST', body: JSON.stringify({ title: form.title, description: form.description, courseId: form.courseId, dueAt: `${form.dueDate}T23:59:00` }) });
      showToast('success', edit ? 'Assignment updated' : 'Assignment created');
      setOpen(false); load();
    } catch (err) { showToast('error', err instanceof Error ? err.message : 'Unable to save.'); }
  };
  const remove = async () => {
    if (!toDelete) return;
    try { await api(`/api/assignments/${toDelete}`, { method: 'DELETE' }); showToast('success', 'Assignment deleted'); setToDelete(null); load(); }
    catch (err) { showToast('error', err instanceof Error ? err.message : 'Unable to delete.'); }
  };

  const columns = [
    { key: 'title', label: 'Title' },
    { key: 'courseName', label: 'Course' },
    { key: 'due_at', label: 'Due Date', render: (a: Row) => formatDate(a.due_at) },
    { key: 'id', label: 'Actions', render: (a: Row) => (
      <div className="flex gap-2">
        <Button variant="secondary" size="sm" onClick={() => openEdit(a)}>Edit</Button>
        <Button variant="danger" size="sm" onClick={() => setToDelete(a.id)}>Delete</Button>
      </div>
    ) },
  ];

  return (
    <div className="space-y-6">
      <PageHeader title="Assignment Management" subtitle="All assignments across courses" actions={<Button onClick={openAdd}>Add Assignment</Button>} />
      <SearchBar value={search} onChange={setSearch} placeholder="Search assignments..." />
      <DataTable columns={columns} data={filtered} keyField="id" emptyMessage="No assignments yet." />
      <FormModal isOpen={open} onClose={() => setOpen(false)} title={edit ? 'Edit Assignment' : 'Add Assignment'} onSubmit={save} submitLabel={edit ? 'Update' : 'Create'}>
        <div className="space-y-4">
          <FormInput label="Title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
          <FormTextArea label="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          <FormSelect label="Course" value={form.courseId} onChange={(e) => setForm({ ...form, courseId: e.target.value })} options={options} placeholder="Select course" required disabled={!!edit} />
          <FormInput label="Due Date" type="date" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} required />
        </div>
      </FormModal>
      <ConfirmDialog isOpen={!!toDelete} onClose={() => setToDelete(null)} onConfirm={remove} title="Delete Assignment" message="Delete this assignment and its submissions?" variant="danger" />
      <ToastContainer toasts={toasts} onRemove={removeToast} />
    </div>
  );
}
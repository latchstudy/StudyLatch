import { useCallback, useEffect, useMemo, useState } from 'react';
import { useToast } from '../../hooks/useToast';
import { CBanner } from '../../components/courseUi';
import PageHeader from '../../components/layout/PageHeader';
import SearchBar from '../../components/common/SearchBar';
import Button from '../../components/common/Button';
import DataTable from '../../components/tables/DataTable';
import FormModal from '../../components/modals/FormModal';
import FormInput from '../../components/forms/FormInput';
import FormSelect from '../../components/forms/FormSelect';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import ToastContainer from '../../components/common/Toast';

type Course = { id: string; code: string; name: string };
type Row = { id: string; course_id: string; title: string; starts_at: string; room: string; courseName?: string };
const empty = { courseId: '', title: '', date: '', time: '09:00', room: '' };

async function api(path: string, options: RequestInit = {}) {
  const r = await fetch(path, { credentials: 'include', headers: { 'content-type': 'application/json' }, ...options });
  const v = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(v.error || 'Request failed.');
  return v;
}

export default function Exams() {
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
      const [c, x] = await Promise.all([api('/api/courses'), api('/api/exams')]);
      const list: Course[] = c.items || [];
      setCourses(list);
      setItems((x.items || []).map((e: Row) => ({ ...e, courseName: list.find((k) => k.id === e.course_id)?.name || '' })));
    } catch (e) { showToast('error', e instanceof Error ? e.message : 'Unable to load exams.'); }
  }, [showToast]);
  useEffect(() => { load(); }, [load]);

  const filtered = useMemo(() => items.filter((e) => (e.title + ' ' + (e.courseName || '') + ' ' + e.room).toLowerCase().includes(search.toLowerCase())), [items, search]);
  const options = courses.map((c) => ({ value: c.id, label: `${c.code} - ${c.name}` }));

  const openAdd = () => { setEdit(null); setForm({ ...empty, courseId: courses[0]?.id || '' }); setOpen(true); };
  const openEdit = (e: Row) => { setEdit(e); setForm({ courseId: e.course_id, title: e.title, date: e.starts_at.slice(0, 10), time: e.starts_at.slice(11, 16) || '09:00', room: e.room }); setOpen(true); };

  const save = async (ev?: React.FormEvent) => {
    ev?.preventDefault();
    try {
      await api(edit ? `/api/exams/${edit.id}` : '/api/exams', { method: edit ? 'PATCH' : 'POST', body: JSON.stringify({ courseId: form.courseId, title: form.title, startsAt: `${form.date}T${form.time || '09:00'}`, room: form.room }) });
      showToast('success', edit ? 'Exam updated' : 'Exam scheduled');
      setOpen(false); load();
    } catch (err) { showToast('error', err instanceof Error ? err.message : 'Unable to save.'); }
  };
  const remove = async () => {
    if (!toDelete) return;
    try { await api(`/api/exams/${toDelete}`, { method: 'DELETE' }); showToast('success', 'Exam deleted'); setToDelete(null); load(); }
    catch (err) { showToast('error', err instanceof Error ? err.message : 'Unable to delete.'); }
  };

  const columns = [
    { key: 'title', label: 'Exam' },
    { key: 'courseName', label: 'Course' },
    { key: 'starts_at', label: 'Date and time', render: (e: Row) => new Date(e.starts_at).toLocaleString() },
    { key: 'room', label: 'Room' },
    { key: 'id', label: 'Actions', render: (e: Row) => (
      <div className="flex gap-2">
        <Button variant="secondary" size="sm" onClick={() => openEdit(e)}>Edit</Button>
        <Button variant="danger" size="sm" onClick={() => setToDelete(e.id)}>Delete</Button>
      </div>
    ) },
  ];

  return (
    <div className="space-y-6">
      <CBanner title="Exam Schedule" text="Schedule exams and keep dates, times and rooms up to date." kicker="Exams" />
      <PageHeader title="Exam Management" actions={<Button onClick={openAdd}>Add Exam</Button>} />
      <SearchBar value={search} onChange={setSearch} placeholder="Search exams..." />
      <DataTable columns={columns} data={filtered} keyField="id" emptyMessage="No exams scheduled yet." />
      <FormModal isOpen={open} onClose={() => setOpen(false)} title={edit ? 'Edit Exam' : 'Add Exam'} onSubmit={save}>
        <div className="space-y-4">
          <FormSelect label="Course" value={form.courseId} onChange={(e) => setForm({ ...form, courseId: e.target.value })} options={options} placeholder="Select course" required disabled={!!edit} />
          <FormInput label="Exam title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Midterm exam" required />
          <FormInput label="Date" type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} required />
          <FormInput label="Start time" type="time" value={form.time} onChange={(e) => setForm({ ...form, time: e.target.value })} required />
          <FormInput label="Room" value={form.room} onChange={(e) => setForm({ ...form, room: e.target.value })} />
        </div>
      </FormModal>
      <ConfirmDialog isOpen={!!toDelete} onClose={() => setToDelete(null)} onConfirm={remove} title="Delete Exam" message="Delete this exam?" variant="danger" />
      <ToastContainer toasts={toasts} onRemove={removeToast} />
    </div>
  );
}
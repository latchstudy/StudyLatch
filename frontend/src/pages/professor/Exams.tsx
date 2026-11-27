import { useCallback, useEffect, useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import PageHeader from '../../components/layout/PageHeader';
import SearchBar from '../../components/common/SearchBar';
import Button from '../../components/common/Button';
import DataTable from '../../components/tables/DataTable';
import FormModal from '../../components/modals/FormModal';
import FormInput from '../../components/forms/FormInput';
import FormSelect from '../../components/forms/FormSelect';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import ToastContainer from '../../components/common/Toast';
import { useToast } from '../../hooks/useToast';
import { CBanner } from '../../components/courseUi';

type CourseRow = { id: string; code: string; name: string };
type ExamRow = { id: string; course_id: string; title: string; starts_at: string; room: string; courseName?: string };
const emptyForm = { courseId: '', title: '', date: '', time: '09:00', room: '' };

async function api(path: string, options: RequestInit = {}) {
  const response = await fetch(path, { credentials: 'include', headers: { 'content-type': 'application/json' }, ...options });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.error || 'Request failed.');
  return result;
}

export default function Exams() {
  const { toasts, showToast, removeToast } = useToast();
  const [courses, setCourses] = useState<CourseRow[]>([]);
  const [items, setItems] = useState<ExamRow[]>([]);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<ExamRow | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);

  const load = useCallback(async () => {
    try {
      const [c, x] = await Promise.all([api('/api/courses'), api('/api/exams')]);
      const list: CourseRow[] = c.items || [];
      setCourses(list);
      setItems((x.items || []).map((e: ExamRow) => ({ ...e, courseName: list.find((k) => k.id === e.course_id)?.name || '' })));
    } catch (e) { showToast('error', e instanceof Error ? e.message : 'Unable to load exams.'); }
  }, [showToast]);
  useEffect(() => { load(); }, [load]);

  const filtered = useMemo(() => items.filter((e) => (e.title + ' ' + (e.courseName || '')).toLowerCase().includes(search.toLowerCase())), [items, search]);
  const courseOptions = courses.map((c) => ({ value: c.id, label: `${c.code} - ${c.name}` }));

  const openAdd = () => { setForm({ ...emptyForm, courseId: courses[0]?.id || '' }); setEditItem(null); setShowModal(true); };
  const openEdit = (e: ExamRow) => { setForm({ courseId: e.course_id, title: e.title, date: e.starts_at.slice(0, 10), time: e.starts_at.slice(11, 16) || '09:00', room: e.room }); setEditItem(e); setShowModal(true); };

  const handleSave = async (ev?: React.FormEvent) => {
    ev?.preventDefault();
    try {
      const body = JSON.stringify({ courseId: form.courseId, title: form.title, startsAt: `${form.date}T${form.time || '09:00'}`, room: form.room });
      await api(editItem ? `/api/exams/${editItem.id}` : '/api/exams', { method: editItem ? 'PATCH' : 'POST', body });
      showToast('success', editItem ? 'Exam updated' : 'Exam scheduled');
      setShowModal(false); load();
    } catch (err) { showToast('error', err instanceof Error ? err.message : 'Unable to save exam.'); }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    try { await api(`/api/exams/${deleteId}`, { method: 'DELETE' }); showToast('success', 'Exam deleted'); setDeleteId(null); load(); }
    catch (err) { showToast('error', err instanceof Error ? err.message : 'Unable to delete exam.'); }
  };

  const columns = [
    { key: 'title', label: 'Exam' },
    { key: 'courseName', label: 'Course' },
    { key: 'starts_at', label: 'Date and time', render: (e: ExamRow) => new Date(e.starts_at).toLocaleString() },
    { key: 'room', label: 'Room' },
    { key: 'id', label: 'Actions', render: (e: ExamRow) => (
      <div className="flex gap-2">
        <button onClick={() => openEdit(e)} className="text-[#047857] hover:underline text-sm">Edit</button>
        <button onClick={() => setDeleteId(e.id)} className="text-rose-600 hover:underline text-sm">Delete</button>
      </div>
    ) },
  ];

  return (
    <div className="space-y-6">
      <ToastContainer toasts={toasts} onRemove={removeToast} />
      <CBanner title="Exam Schedule" text="Schedule exams and keep dates, times and rooms up to date." kicker="Exams" />
      <PageHeader title="Exam Schedule" actions={<Button onClick={openAdd} icon={<Plus className="h-4 w-4" />}>Add Exam</Button>} />
      <SearchBar value={search} onChange={setSearch} placeholder="Search exams..." />
      <DataTable columns={columns} data={filtered} keyField="id" emptyMessage={courses.length ? 'No exams scheduled yet.' : 'You have no courses yet. Ask the admin to assign one.'} />
      <FormModal isOpen={showModal} onClose={() => setShowModal(false)} title={editItem ? 'Edit Exam' : 'Add Exam'} onSubmit={handleSave}>
        <div className="space-y-4">
          <FormSelect label="Course" value={form.courseId} onChange={(e) => setForm({ ...form, courseId: e.target.value })} options={courseOptions} placeholder="Select course" required disabled={!!editItem} />
          <FormInput label="Exam title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Midterm exam" required />
          <FormInput label="Date" type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} required />
          <FormInput label="Start time" type="time" value={form.time} onChange={(e) => setForm({ ...form, time: e.target.value })} required />
          <FormInput label="Room" value={form.room} onChange={(e) => setForm({ ...form, room: e.target.value })} />
        </div>
      </FormModal>
      <ConfirmDialog isOpen={!!deleteId} onClose={() => setDeleteId(null)} onConfirm={handleDelete} title="Delete Exam" message="Delete this exam?" />
    </div>
  );
}
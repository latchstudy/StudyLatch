import { useCallback, useEffect, useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import PageHeader from '../../components/layout/PageHeader';
import SearchBar from '../../components/common/SearchBar';
import FilterDropdown from '../../components/common/FilterDropdown';
import Button from '../../components/common/Button';
import DataTable from '../../components/tables/DataTable';
import FormModal from '../../components/modals/FormModal';
import FormInput from '../../components/forms/FormInput';
import FormSelect from '../../components/forms/FormSelect';
import FormTextArea from '../../components/forms/FormTextArea';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import ToastContainer from '../../components/common/Toast';
import { useToast } from '../../hooks/useToast';
import { CBanner } from '../../components/courseUi';
import { formatDate } from '../../utils/helpers';

type CourseRow = { id: string; code: string; name: string };
type AssignmentRow = { id: string; course_id: string; title: string; description: string; due_at: string; courseName?: string };
const emptyForm = { title: '', description: '', courseId: '', dueDate: '' };

async function api(path: string, options: RequestInit = {}) {
  const response = await fetch(path, { credentials: 'include', headers: { 'content-type': 'application/json' }, ...options });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.error || 'Request failed.');
  return result;
}

export default function Assignments() {
  const { toasts, showToast, removeToast } = useToast();
  const [courses, setCourses] = useState<CourseRow[]>([]);
  const [items, setItems] = useState<AssignmentRow[]>([]);
  const [search, setSearch] = useState('');
  const [courseFilter, setCourseFilter] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<AssignmentRow | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);

  const load = useCallback(async () => {
    try {
      const [c, a] = await Promise.all([api('/api/courses'), api('/api/assignments')]);
      const list: CourseRow[] = c.items || [];
      setCourses(list);
      setItems((a.items || []).map((x: AssignmentRow) => ({ ...x, courseName: list.find((k) => k.id === x.course_id)?.name || '' })));
    } catch (e) { showToast('error', e instanceof Error ? e.message : 'Unable to load assignments.'); }
  }, [showToast]);

  useEffect(() => { load(); }, [load]);

  const filtered = useMemo(() => items.filter((a) => a.title.toLowerCase().includes(search.toLowerCase()) && (!courseFilter || a.course_id === courseFilter)), [items, search, courseFilter]);
  const courseOptions = courses.map((c) => ({ value: c.id, label: `${c.code} - ${c.name}` }));

  const openAdd = () => { setForm({ ...emptyForm, courseId: courses[0]?.id || '' }); setEditItem(null); setShowModal(true); };
  const openEdit = (a: AssignmentRow) => { setForm({ title: a.title, description: a.description, courseId: a.course_id, dueDate: a.due_at.slice(0, 10) }); setEditItem(a); setShowModal(true); };

  const handleSave = async (e?: React.FormEvent) => {
    e?.preventDefault();
    try {
      const body = JSON.stringify({ title: form.title, description: form.description, courseId: form.courseId, dueAt: `${form.dueDate}T23:59:00` });
      await api(editItem ? `/api/assignments/${editItem.id}` : '/api/assignments', { method: editItem ? 'PATCH' : 'POST', body });
      showToast('success', editItem ? 'Assignment updated' : 'Assignment created');
      setShowModal(false);
      load();
    } catch (err) { showToast('error', err instanceof Error ? err.message : 'Unable to save assignment.'); }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    try { await api(`/api/assignments/${deleteId}`, { method: 'DELETE' }); showToast('success', 'Assignment deleted'); setDeleteId(null); load(); }
    catch (err) { showToast('error', err instanceof Error ? err.message : 'Unable to delete assignment.'); }
  };

  const columns = [
    { key: 'title', label: 'Title' },
    { key: 'courseName', label: 'Course' },
    { key: 'due_at', label: 'Due Date', render: (a: AssignmentRow) => formatDate(a.due_at) },
    { key: 'id', label: 'Actions', render: (a: AssignmentRow) => (
      <div className="flex gap-2">
        <button onClick={() => openEdit(a)} className="text-[#047857] hover:underline text-sm">Edit</button>
        <button onClick={() => setDeleteId(a.id)} className="text-rose-600 hover:underline text-sm">Delete</button>
      </div>
    ) },
  ];

  return (
    <div className="space-y-6">
      <ToastContainer toasts={toasts} onRemove={removeToast} />
      <CBanner title="Assignments" text="Create assignments, set deadlines and manage coursework." kicker="Teaching" />
      <PageHeader title="Assignments" actions={<Button onClick={openAdd} icon={<Plus className="h-4 w-4" />}>Create Assignment</Button>} />
      <div className="flex flex-col sm:flex-row gap-4">
        <SearchBar value={search} onChange={setSearch} placeholder="Search assignments..." className="flex-1" />
        <FilterDropdown label="Filter by Course" value={courseFilter} onChange={setCourseFilter} options={[{ label: 'All courses', value: '' }, ...courseOptions]} />
      </div>
      <DataTable columns={columns} data={filtered} keyField="id" emptyMessage={courses.length ? 'No assignments yet.' : 'You have no courses yet. Ask the admin to assign one.'} />

      <FormModal isOpen={showModal} onClose={() => setShowModal(false)} title={editItem ? 'Edit Assignment' : 'Create Assignment'} onSubmit={handleSave}>
        <div className="space-y-4">
          <FormInput label="Title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
          <FormTextArea label="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          <FormSelect label="Course" value={form.courseId} onChange={(e) => setForm({ ...form, courseId: e.target.value })} options={courseOptions} placeholder="Select course" required disabled={!!editItem} />
          <FormInput label="Due Date" type="date" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} required />
        </div>
      </FormModal>
      <ConfirmDialog isOpen={!!deleteId} onClose={() => setDeleteId(null)} onConfirm={handleDelete} title="Delete Assignment" message="Delete this assignment? Students will no longer see it." />
    </div>
  );
}
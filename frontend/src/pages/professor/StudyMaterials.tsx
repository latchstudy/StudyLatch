import { useCallback, useEffect, useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import PageHeader from '../../components/layout/PageHeader';
import SearchBar from '../../components/common/SearchBar';
import Button from '../../components/common/Button';
import DataTable from '../../components/tables/DataTable';
import FormModal from '../../components/modals/FormModal';
import FormInput from '../../components/forms/FormInput';
import FormSelect from '../../components/forms/FormSelect';
import FormTextArea from '../../components/forms/FormTextArea';
import UploadButton from '../../components/forms/UploadButton';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import ToastContainer from '../../components/common/Toast';
import { useToast } from '../../hooks/useToast';
import { CBanner } from '../../components/courseUi';
import { formatDate } from '../../utils/helpers';

type Course = { id: string; code: string; name: string };
type Mat = { id: string; courseId: string; title: string; description: string; fileType: string; fileUrl: string; uploadedAt: string; courseName?: string };
const empty = { title: '', description: '', courseId: '', fileType: 'pdf', fileUrl: '' };

async function api(path: string, options: RequestInit = {}) {
  const r = await fetch(path, { credentials: 'include', headers: { 'content-type': 'application/json' }, ...options });
  const v = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(v.error || 'Request failed.');
  return v;
}

export default function StudyMaterials() {
  const { toasts, showToast, removeToast } = useToast();
  const [courses, setCourses] = useState<Course[]>([]);
  const [items, setItems] = useState<Mat[]>([]);
  const [search, setSearch] = useState('');
  const [open, setOpen] = useState(false);
  const [editItem, setEditItem] = useState<Mat | null>(null);
  const [form, setForm] = useState(empty);
  const [toDelete, setToDelete] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const [c, m] = await Promise.all([api('/api/courses'), api('/api/study-materials')]);
      const list: Course[] = c.items || [];
      setCourses(list);
      setItems((m.items || []).map((x: Mat) => ({ ...x, courseName: list.find((k) => k.id === x.courseId)?.name || '' })));
    } catch (e) { showToast('error', e instanceof Error ? e.message : 'Unable to load materials.'); }
  }, [showToast]);
  useEffect(() => { load(); }, [load]);

  const filtered = useMemo(() => items.filter((m) => m.title.toLowerCase().includes(search.toLowerCase())), [items, search]);
  const options = courses.map((c) => ({ value: c.id, label: `${c.code} - ${c.name}` }));
  const edit = (item: Mat) => { setEditItem(item); setForm({ title: item.title, description: item.description || '', courseId: item.courseId, fileType: item.fileType || 'link', fileUrl: item.fileUrl }); setOpen(true); };

  const save = async (e?: React.FormEvent) => {
    e?.preventDefault();
    try { new URL(form.fileUrl); } catch { showToast('error', 'Enter a valid link starting with https://'); return; }
    try {
      await api(editItem ? `/api/study-materials/${editItem.id}` : '/api/study-materials', { method: editItem ? 'PATCH' : 'POST', body: JSON.stringify({ ...form, uploadedAt: editItem?.uploadedAt || new Date().toISOString() }) });
      showToast('success', editItem ? 'Material updated' : 'Material added'); setOpen(false); setEditItem(null); load();
    } catch (err) { showToast('error', err instanceof Error ? err.message : 'Unable to save.'); }
  };
  const remove = async () => {
    if (!toDelete) return;
    try { await api(`/api/study-materials/${toDelete}`, { method: 'DELETE' }); showToast('success', 'Material deleted'); setToDelete(null); load(); }
    catch (err) { showToast('error', err instanceof Error ? err.message : 'Unable to delete.'); }
  };

  const columns = [
    { key: 'title', label: 'Title', render: (m: Mat) => <a className="text-[#047857] underline" href={m.fileUrl} target="_blank" rel="noreferrer">{m.title}</a> },
    { key: 'courseName', label: 'Course' },
    { key: 'fileType', label: 'Type', render: (m: Mat) => <span className="uppercase">{m.fileType}</span> },
    { key: 'uploadedAt', label: 'Added', render: (m: Mat) => m.uploadedAt ? formatDate(m.uploadedAt) : '-' },
    { key: 'id', label: 'Actions', render: (m: Mat) => <div className="flex gap-2"><button onClick={() => edit(m)} className="text-[#047857] hover:underline text-sm">Edit</button><button onClick={() => setToDelete(m.id)} className="text-rose-600 hover:underline text-sm">Delete</button></div> },
  ];

  return (
    <div className="space-y-6">
      <ToastContainer toasts={toasts} onRemove={removeToast} />
      <CBanner title="Study Materials" text="Share notes, slides and links with your students." kicker="Resources" />
      <PageHeader title="Study Materials" actions={<Button onClick={() => { setEditItem(null); setForm({ ...empty, courseId: courses[0]?.id || '' }); setOpen(true); }} icon={<Plus className="h-4 w-4" />}>Add Material</Button>} />
      <SearchBar value={search} onChange={setSearch} placeholder="Search materials..." />
      <DataTable columns={columns} data={filtered} keyField="id" emptyMessage="No materials yet." />
      <FormModal isOpen={open} onClose={() => { setOpen(false); setEditItem(null); }} title={editItem ? 'Edit Material' : 'Add Material'} onSubmit={save}>
        <div className="space-y-4">
          <FormInput label="Title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
          <FormTextArea label="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          <FormSelect label="Course" value={form.courseId} onChange={(e) => setForm({ ...form, courseId: e.target.value })} options={options} placeholder="Select course" required />
          <FormSelect label="Type" value={form.fileType} onChange={(e) => setForm({ ...form, fileType: e.target.value })} options={[{ label: 'PDF', value: 'pdf' }, { label: 'Document', value: 'doc' }, { label: 'Presentation', value: 'ppt' }, { label: 'Video', value: 'video' }, { label: 'Link', value: 'link' }, { label: 'Notes', value: 'notes' }]} />
          <FormInput label="Link" type="url" value={form.fileUrl} onChange={(e) => setForm({ ...form, fileUrl: e.target.value })} placeholder="https://drive.google.com/..." required /><UploadButton onUploaded={(url) => { setForm((f) => ({ ...f, fileUrl: url })); showToast("success", "File uploaded"); }} onError={(m) => showToast("error", m)} />
        </div>
      </FormModal>
      <ConfirmDialog isOpen={!!toDelete} onClose={() => setToDelete(null)} onConfirm={remove} title="Delete Material" message="Delete this material?" variant="danger" />
    </div>
  );
}

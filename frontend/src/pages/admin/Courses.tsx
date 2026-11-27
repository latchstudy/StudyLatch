import { useCallback, useEffect, useMemo, useState } from 'react';
import { useToast } from '../../hooks/useToast';
import { CBanner } from '../../components/courseUi';
import { searchFilter } from '../../utils/helpers';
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

type CourseRow = { id: string; code: string; name: string; description: string; professor_id: string | null; department: string; semester: number; credits: number; professorName: string };
type Person = { id: string; name: string; email: string; role?: string; status?: string };

const emptyForm = { code: '', name: '', description: '', credits: 3, semester: 1, department: '', professorId: '' };

async function api(path: string, options: RequestInit = {}) {
  const response = await fetch(path, { credentials: 'include', headers: { 'content-type': 'application/json' }, ...options });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.error || 'Request failed.');
  return result;
}

export default function Courses() {
  const { toasts, showToast, removeToast } = useToast();
  const [courses, setCourses] = useState<CourseRow[]>([]);
  const [professors, setProfessors] = useState<Person[]>([]);
  const [students, setStudents] = useState<Person[]>([]);
  const [search, setSearch] = useState('');
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editing, setEditing] = useState<CourseRow | null>(null);
  const [formData, setFormData] = useState(emptyForm);
  const [toDelete, setToDelete] = useState<string | null>(null);
  const [enrollCourse, setEnrollCourse] = useState<CourseRow | null>(null);
  const [enrolled, setEnrolled] = useState<string[]>([]);

  const load = useCallback(async () => {
    try {
      const [c, u, s] = await Promise.all([api('/api/courses'), api('/api/users'), api('/api/students')]);
      const profs: Person[] = (u.users || []).filter((x: Person) => x.role === 'professor');
      setProfessors(profs);
      setStudents(s.students || []);
      setCourses((c.items || []).map((item: Omit<CourseRow, 'professorName'>) => ({ ...item, professorName: profs.find(p => p.id === item.professor_id)?.name || 'Not assigned' })));
    } catch (reason) {
      showToast('error', reason instanceof Error ? reason.message : 'Unable to load courses.');
    }
  }, [showToast]);

  useEffect(() => { load(); }, [load]);

  const filtered = useMemo(() => searchFilter(courses, search, ['name', 'code', 'professorName', 'department']), [courses, search]);

  const openAdd = () => { setEditing(null); setFormData(emptyForm); setIsFormOpen(true); };
  const openEdit = (c: CourseRow) => {
    setEditing(c);
    setFormData({ code: c.code, name: c.name, description: c.description, credits: c.credits, semester: c.semester, department: c.department, professorId: c.professor_id || '' });
    setIsFormOpen(true);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const body = JSON.stringify({ ...formData, credits: Number(formData.credits), semester: Number(formData.semester), professorId: formData.professorId || null });
      await api(editing ? `/api/courses/${editing.id}` : '/api/courses', { method: editing ? 'PATCH' : 'POST', body });
      showToast('success', editing ? 'Course updated' : 'Course created');
      setIsFormOpen(false);
      load();
    } catch (reason) { showToast('error', reason instanceof Error ? reason.message : 'Unable to save course.'); }
  };

  const remove = async () => {
    if (!toDelete) return;
    try { await api(`/api/courses/${toDelete}`, { method: 'DELETE' }); showToast('success', 'Course deleted'); setToDelete(null); load(); }
    catch (reason) { showToast('error', reason instanceof Error ? reason.message : 'Unable to delete course.'); }
  };

  const openEnroll = async (c: CourseRow) => {
    try { const r = await api(`/api/enrollments?courseId=${c.id}`); setEnrolled(r.studentIds || []); setEnrollCourse(c); }
    catch (reason) { showToast('error', reason instanceof Error ? reason.message : 'Unable to load students.'); }
  };

  const toggleStudent = async (studentId: string) => {
    if (!enrollCourse) return;
    const isIn = enrolled.includes(studentId);
    try {
      if (isIn) await api(`/api/enrollments?courseId=${enrollCourse.id}&studentId=${studentId}`, { method: 'DELETE' });
      else await api('/api/enrollments', { method: 'POST', body: JSON.stringify({ courseId: enrollCourse.id, studentId }) });
      setEnrolled(list => isIn ? list.filter(x => x !== studentId) : [...list, studentId]);
    } catch (reason) { showToast('error', reason instanceof Error ? reason.message : 'Unable to update enrollment.'); }
  };

  const columns = [
    { key: 'code', label: 'Code' },
    { key: 'name', label: 'Course Name' },
    { key: 'department', label: 'Department' },
    { key: 'professorName', label: 'Professor' },
    { key: 'credits', label: 'Credits' },
    { key: 'semester', label: 'Semester' },
    { key: 'actions', label: 'Actions', render: (c: CourseRow) => (
      <div className="flex gap-2">
        <Button variant="primary" size="sm" onClick={() => openEnroll(c)}>Enroll</Button>
        <Button variant="secondary" size="sm" onClick={() => openEdit(c)}>Edit</Button>
        <Button variant="danger" size="sm" onClick={() => setToDelete(c.id)}>Delete</Button>
      </div>
    ) },
  ];

  return (
    <div className="space-y-6">
      <CBanner title="Course management" text="Create courses, assign professors and enroll students." kicker="Administration" />
      <PageHeader title="Course Management" subtitle="Create courses, assign professors and enroll students" actions={<Button onClick={openAdd}>Add Course</Button>} />
      <SearchBar value={search} onChange={setSearch} placeholder="Search courses..." />
      <DataTable columns={columns} data={filtered} keyField="id" emptyMessage="No courses yet. Click Add Course to create one." />

      <FormModal isOpen={isFormOpen} onClose={() => setIsFormOpen(false)} title={editing ? 'Edit Course' : 'Add Course'} onSubmit={submit} submitLabel={editing ? 'Update' : 'Create'}>
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <FormInput label="Course Code" value={formData.code} onChange={(e) => setFormData({ ...formData, code: e.target.value })} required />
            <FormInput label="Credits" type="number" min={1} max={8} value={formData.credits} onChange={(e) => setFormData({ ...formData, credits: Number(e.target.value) })} required />
          </div>
          <FormInput label="Course Name" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} required />
          <FormTextArea label="Description" value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} />
          <div className="grid grid-cols-2 gap-4">
            <FormInput label="Semester" type="number" min={1} max={20} value={formData.semester} onChange={(e) => setFormData({ ...formData, semester: Number(e.target.value) })} required />
            <FormInput label="Department" value={formData.department} onChange={(e) => setFormData({ ...formData, department: e.target.value })} />
          </div>
          <FormSelect label="Professor" placeholder="Not assigned" value={formData.professorId} onChange={(e) => setFormData({ ...formData, professorId: e.target.value })}
            options={professors.filter(p => p.status !== 'inactive').map(p => ({ label: `${p.name} (${p.email})`, value: p.id }))} />
        </div>
      </FormModal>

      {enrollCourse && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.45)', display: 'grid', placeItems: 'center', zIndex: 50, padding: 16 }} onClick={() => setEnrollCourse(null)}>
          <div style={{ background: '#fff', borderRadius: 16, padding: 24, width: '100%', maxWidth: 520, maxHeight: '80vh', overflow: 'auto' }} onClick={(e) => e.stopPropagation()}>
            <h2 style={{ fontSize: 20, fontWeight: 700 }}>Enroll students</h2>
            <p style={{ color: '#6b7280', marginBottom: 12 }}>{enrollCourse.code} - {enrollCourse.name}</p>
            {students.length === 0 && <p>No student accounts yet.</p>}
            {students.map(s => (
              <label key={s.id} style={{ display: 'flex', gap: 10, padding: '8px 0', borderBottom: '1px solid #f3f4f6', cursor: 'pointer' }}>
                <input type="checkbox" checked={enrolled.includes(s.id)} onChange={() => toggleStudent(s.id)} />
                <span><strong>{s.name}</strong><br /><small style={{ color: '#6b7280' }}>{s.email}</small></span>
              </label>
            ))}
            <div style={{ marginTop: 16, textAlign: 'right' }}><Button variant="secondary" onClick={() => setEnrollCourse(null)}>Done</Button></div>
          </div>
        </div>
      )}

      <ConfirmDialog isOpen={!!toDelete} onClose={() => setToDelete(null)} onConfirm={remove} title="Delete Course" message="Delete this course? Its assignments and exams are removed too." variant="danger" />
      <ToastContainer toasts={toasts} onRemove={removeToast} />
    </div>
  );
}
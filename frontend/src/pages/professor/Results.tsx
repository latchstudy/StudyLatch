import { CBanner } from '../../components/courseUi';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import PageHeader from '../../components/layout/PageHeader';
import SearchBar from '../../components/common/SearchBar';
import FilterDropdown from '../../components/common/FilterDropdown';
import DataTable from '../../components/tables/DataTable';

type Sub = { id: string; assignmentId: string; courseId: string; studentName: string; status: string; grade?: number; feedback?: string; title?: string; course?: string };

async function get(path: string) {
  const r = await fetch(path, { credentials: 'include' });
  const v = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(v.error || 'Request failed.');
  return v;
}

export default function Results() {
  const navigate = useNavigate();
  const [rows, setRows] = useState<Sub[]>([]);
  const [courses, setCourses] = useState<{ id: string; name: string }[]>([]);
  const [search, setSearch] = useState('');
  const [courseFilter, setCourseFilter] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([get('/api/submissions'), get('/api/assignments'), get('/api/courses')])
      .then(([s, a, c]) => {
        setCourses(c.items || []);
        setRows((s.items || []).filter((x: Sub) => x.status === 'graded').map((x: Sub) => ({
          ...x,
          title: (a.items || []).find((k: { id: string }) => k.id === x.assignmentId)?.title || '',
          course: (c.items || []).find((k: { id: string }) => k.id === x.courseId)?.name || '',
        })));
      })
      .catch((e) => setError(e instanceof Error ? e.message : 'Unable to load results.'));
  }, []);

  const filtered = useMemo(() => rows.filter((r) =>
    ((r.studentName || '') + ' ' + (r.course || '') + ' ' + (r.title || '')).toLowerCase().includes(search.toLowerCase()) && (!courseFilter || r.courseId === courseFilter)
  ), [rows, search, courseFilter]);

  const columns = [
    { key: 'studentName', label: 'Student' },
    { key: 'course', label: 'Course' },
    { key: 'title', label: 'Assignment' },
    { key: 'grade', label: 'Grade', render: (r: Sub) => <span className="font-semibold text-[#047857]">{r.grade}</span> },
    { key: 'feedback', label: 'Feedback' },
    { key: 'id', label: 'Actions', render: (r: Sub) => <button onClick={() => navigate(`/professor/submissions/${r.id}`)} className="text-[#047857] hover:underline text-sm">Edit grade</button> },
  ];

  return (
    <div className="space-y-6">
      <CBanner title="Student Results" text="Grades you gave on assignments." kicker="Performance" />
      <PageHeader title="Student Results" subtitle="Grades you gave on assignments. Grade new work on the Submissions page." />
      <div className="flex flex-col sm:flex-row gap-4">
        <SearchBar value={search} onChange={setSearch} placeholder="Search results..." className="flex-1" />
        <FilterDropdown label="Filter by Course" value={courseFilter} onChange={setCourseFilter} options={[{ value: '', label: 'All courses' }, ...courses.map((c) => ({ value: c.id, label: c.name }))]} />
      </div>
      {error && <div className="dashboard-error" role="alert">{error}</div>}
      <DataTable columns={columns} data={filtered} keyField="id" emptyMessage="No graded work yet." />
    </div>
  );
}
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import PageHeader from '../../components/layout/PageHeader';
import SearchBar from '../../components/common/SearchBar';
import FilterDropdown from '../../components/common/FilterDropdown';
import StatusBadge from '../../components/common/StatusBadge';
import DataTable from '../../components/tables/DataTable';
import { formatDate } from '../../utils/helpers';

type Sub = { id: string; assignmentId: string; courseId: string; studentName: string; status: string; submittedAt?: string; grade?: number; assignmentTitle?: string; courseName?: string };

async function get(path: string) {
  const r = await fetch(path, { credentials: 'include' });
  const v = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(v.error || 'Request failed.');
  return v;
}

export default function Submissions() {
  const navigate = useNavigate();
  const [items, setItems] = useState<Sub[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([get('/api/submissions'), get('/api/assignments'), get('/api/courses')])
      .then(([s, a, c]) => {
        setItems((s.items || []).map((x: Sub) => ({
          ...x,
          assignmentTitle: (a.items || []).find((k: { id: string }) => k.id === x.assignmentId)?.title || 'Unknown assignment',
          courseName: (c.items || []).find((k: { id: string }) => k.id === x.courseId)?.name || '',
        })));
      })
      .catch((e) => setError(e instanceof Error ? e.message : 'Unable to load submissions.'));
  }, []);

  const filtered = useMemo(() => items.filter((s) =>
    ((s.studentName || '') + ' ' + (s.assignmentTitle || '')).toLowerCase().includes(search.toLowerCase()) && (!statusFilter || s.status === statusFilter)
  ), [items, search, statusFilter]);

  const columns = [
    { key: 'studentName', label: 'Student' },
    { key: 'assignmentTitle', label: 'Assignment' },
    { key: 'courseName', label: 'Course' },
    { key: 'submittedAt', label: 'Submitted', render: (s: Sub) => s.submittedAt ? formatDate(s.submittedAt) : '-' },
    { key: 'status', label: 'Status', render: (s: Sub) => <StatusBadge status={s.status} /> },
    { key: 'grade', label: 'Grade', render: (s: Sub) => s.grade != null ? String(s.grade) : '-' },
    { key: 'id', label: 'Actions', render: (s: Sub) => <button onClick={() => navigate(`/professor/submissions/${s.id}`)} className="text-[#047857] hover:underline text-sm">Review</button> },
  ];

  return (
    <div className="space-y-6">
      <PageHeader title="Student Submissions" subtitle={`${filtered.length} submissions`} />
      <div className="flex flex-col sm:flex-row gap-4">
        <SearchBar value={search} onChange={setSearch} placeholder="Search by student or assignment..." className="flex-1" />
        <FilterDropdown label="Filter by Status" value={statusFilter} onChange={setStatusFilter} options={[{ value: '', label: 'All' }, { value: 'submitted', label: 'Submitted' }, { value: 'graded', label: 'Graded' }]} />
      </div>
      {error && <div className="dashboard-error" role="alert">{error}</div>}
      <DataTable columns={columns} data={filtered} keyField="id" emptyMessage="No submissions yet." />
    </div>
  );
}
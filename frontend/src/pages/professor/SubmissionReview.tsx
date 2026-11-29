import { useCallback, useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import PageHeader from '../../components/layout/PageHeader';
import ErrorState from '../../components/common/ErrorState';
import StatusBadge from '../../components/common/StatusBadge';
import Button from '../../components/common/Button';
import FormInput from '../../components/forms/FormInput';
import FormTextArea from '../../components/forms/FormTextArea';
import ToastContainer from '../../components/common/Toast';
import { useToast } from '../../hooks/useToast';
import { formatDateTime } from '../../utils/helpers';

type Sub = { id: string; assignmentId: string; courseId: string; studentName: string; status: string; submittedAt?: string; fileUrl?: string; notes?: string; grade?: number; feedback?: string };

async function api(path: string, options: RequestInit = {}) {
  const r = await fetch(path, { credentials: 'include', headers: { 'content-type': 'application/json' }, ...options });
  const v = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(v.error || 'Request failed.');
  return v;
}

export default function SubmissionReview() {
  const { id } = useParams<{ id: string }>();
  const { toasts, showToast, removeToast } = useToast();
  const [sub, setSub] = useState<Sub | null>(null);
  const [title, setTitle] = useState('');
  const [course, setCourse] = useState('');
  const [loading, setLoading] = useState(true);
  const [grade, setGrade] = useState('');
  const [feedback, setFeedback] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const [s, a, c] = await Promise.all([api('/api/submissions'), api('/api/assignments'), api('/api/courses')]);
      const found: Sub | undefined = (s.items || []).find((x: Sub) => x.id === id);
      setSub(found || null);
      if (found) {
        setGrade(found.grade != null ? String(found.grade) : '');
        setFeedback(found.feedback || '');
        setTitle((a.items || []).find((k: { id: string }) => k.id === found.assignmentId)?.title || '');
        setCourse((c.items || []).find((k: { id: string }) => k.id === found.courseId)?.name || '');
      }
    } catch (e) { showToast('error', e instanceof Error ? e.message : 'Unable to load submission.'); }
    finally { setLoading(false); }
  }, [id, showToast]);
  useEffect(() => { load(); }, [load]);

  const save = async () => {
    const n = Number(grade);
    if (grade === '' || !Number.isFinite(n) || n < 0 || n > 100) { showToast('error', 'Enter a grade from 0 to 100.'); return; }
    setBusy(true);
    try {
      await api(`/api/submissions/${id}`, { method: 'PATCH', body: JSON.stringify({ grade: n, feedback, status: 'graded' }) });
      showToast('success', 'Grade saved');
      await load();
    } catch (e) { showToast('error', e instanceof Error ? e.message : 'Unable to save grade.'); }
    finally { setBusy(false); }
  };

  if (loading) return <div className="p-6 text-gray-500">Loading...</div>;
  if (!sub) return <ErrorState title="Submission not found" message="This submission does not exist or is not in your courses." />;

  return (
    <div className="space-y-6">
      <ToastContainer toasts={toasts} onRemove={removeToast} />
      <PageHeader title="Review Submission" breadcrumbs={[{ label: 'Submissions', path: '/professor/submissions' }, { label: 'Review' }]} />
      <div className="bg-white rounded-xl border border-gray-200 p-6 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <div><span className="font-medium text-gray-700">Student:</span> {sub.studentName}</div>
          <div><span className="font-medium text-gray-700">Assignment:</span> {title}</div>
          <div><span className="font-medium text-gray-700">Course:</span> {course}</div>
          <div><span className="font-medium text-gray-700">Submitted:</span> {sub.submittedAt ? formatDateTime(sub.submittedAt) : '-'}</div>
          <div className="sm:col-span-2"><span className="font-medium text-gray-700">Work link:</span> {sub.fileUrl ? <a className="text-[#047857] underline break-all" href={sub.fileUrl} target="_blank" rel="noreferrer">{sub.fileUrl}</a> : 'No link'}</div>
          <div><span className="font-medium text-gray-700">Status:</span> <StatusBadge status={sub.status} /></div>
        </div>
        {sub.notes && <div className="pt-3 border-t border-gray-200"><p className="text-sm font-medium text-gray-700 mb-1">Student notes:</p><p className="text-sm text-gray-600">{sub.notes}</p></div>}
      </div>
      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">{sub.status === 'graded' ? 'Update grade' : 'Grade submission'}</h3>
        <div className="space-y-4">
          <FormInput label="Grade" type="number" min={0} value={grade} onChange={(e) => setGrade(e.target.value)} placeholder="Enter marks" required />
          <FormTextArea label="Feedback" value={feedback} onChange={(e) => setFeedback(e.target.value)} placeholder="Feedback for the student..." />
          <Button onClick={save} isLoading={busy}>{sub.status === 'graded' ? 'Update grade' : 'Submit grade'}</Button>
        </div>
      </div>
      <Link to="/professor/submissions" className="inline-flex text-sm text-[#047857] hover:underline">Back to submissions</Link>
    </div>
  );
}

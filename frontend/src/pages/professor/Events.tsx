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
import ConfirmDialog from '../../components/common/ConfirmDialog';
import ToastContainer from '../../components/common/Toast';
import { useToast } from '../../hooks/useToast';
import { CBanner } from '../../components/courseUi';
import { useAuth } from '../../hooks/useAuth';
import { formatDate } from '../../utils/helpers';

type Ev = { id: string; title: string; description: string; eventType: string; date: string; time: string; venue: string; maxParticipants?: number; ownerId: string | null; registeredCount: number };
const empty = { title: '', description: '', eventType: 'sports', date: '', time: '', venue: '', maxParticipants: '' };

async function api(path: string, options: RequestInit = {}) {
  const r = await fetch(path, { credentials: 'include', headers: { 'content-type': 'application/json' }, ...options });
  const v = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(v.error || 'Request failed.');
  return v;
}

export default function Events() {
  const { user } = useAuth();
  const { toasts, showToast, removeToast } = useToast();
  const [items, setItems] = useState<Ev[]>([]);
  const [search, setSearch] = useState('');
  const [open, setOpen] = useState(false);
  const [editItem, setEditItem] = useState<Ev | null>(null);
  const [form, setForm] = useState(empty);
  const [toDelete, setToDelete] = useState<string | null>(null);
  const [people, setPeople] = useState<{ title: string; list: { id: string; name: string; email: string }[] } | null>(null);
  const showParticipants = async (e: Ev) => { try { const v = await api(`/api/events/${e.id}/participants`); setPeople({ title: e.title, list: v.participants || [] }); } catch (err) { showToast('error', err instanceof Error ? err.message : 'Unable to load participants.'); } };

  const load = useCallback(async () => {
    try { setItems((await api('/api/events')).items || []); }
    catch (e) { showToast('error', e instanceof Error ? e.message : 'Unable to load events.'); }
  }, [showToast]);
  useEffect(() => { load(); }, [load]);

  const filtered = useMemo(() => items.filter((e) => e.title.toLowerCase().includes(search.toLowerCase())), [items, search]);
  const edit = (event: Ev) => { setEditItem(event); setForm({ title: event.title, description: event.description || '', eventType: event.eventType || 'sports', date: event.date || '', time: event.time || '', venue: event.venue || '', maxParticipants: event.maxParticipants ? String(event.maxParticipants) : '' }); setOpen(true); };

  const save = async (ev?: React.FormEvent) => {
    ev?.preventDefault();
    try {
      const payload = { ...form, maxParticipants: form.maxParticipants ? Number(form.maxParticipants) : 0 };
      await api(editItem ? `/api/events/${editItem.id}` : '/api/events', { method: editItem ? 'PATCH' : 'POST', body: JSON.stringify(payload) });
      showToast('success', editItem ? 'Event updated' : 'Event created'); setOpen(false); setEditItem(null); load();
    } catch (err) { showToast('error', err instanceof Error ? err.message : 'Unable to save.'); }
  };
  const remove = async () => {
    if (!toDelete) return;
    try { await api(`/api/events/${toDelete}`, { method: 'DELETE' }); showToast('success', 'Event deleted'); setToDelete(null); load(); }
    catch (err) { showToast('error', err instanceof Error ? err.message : 'Unable to delete.'); }
  };

  const columns = [
    { key: 'title', label: 'Title' },
    { key: 'eventType', label: 'Type', render: (e: Ev) => <span className="capitalize">{e.eventType}</span> },
    { key: 'date', label: 'Date', render: (e: Ev) => e.date ? formatDate(e.date) : '-' },
    { key: 'time', label: 'Time' },
    { key: 'venue', label: 'Venue' },
    { key: 'registeredCount', label: 'Registered', render: (e: Ev) => <button onClick={() => showParticipants(e)} className="text-[#047857] underline text-sm">{e.registeredCount} - View</button> },
    { key: 'id', label: 'Actions', render: (e: Ev) => e.ownerId === user?.id ? <div className="flex gap-2"><button onClick={() => edit(e)} className="text-[#047857] hover:underline text-sm">Edit</button><button onClick={() => setToDelete(e.id)} className="text-rose-600 hover:underline text-sm">Delete</button></div> : <span className="text-xs text-gray-400">Posted by others</span> },
  ];

  return (
    <div className="space-y-6">
      <ToastContainer toasts={toasts} onRemove={removeToast} />
      <CBanner title="Sports & Events" text="Create events and see who registered." kicker="Campus life" />
      <PageHeader title="Sports & Events" actions={<Button onClick={() => { setEditItem(null); setForm(empty); setOpen(true); }} icon={<Plus className="h-4 w-4" />}>Create Event</Button>} />
      <SearchBar value={search} onChange={setSearch} placeholder="Search events..." />
      <DataTable columns={columns} data={filtered} keyField="id" emptyMessage="No events yet." />
      <FormModal isOpen={open} onClose={() => { setOpen(false); setEditItem(null); }} title={editItem ? 'Edit Event' : 'Create Event'} onSubmit={save}>
        <div className="space-y-4">
          <FormInput label="Title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
          <FormTextArea label="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          <FormSelect label="Event type" value={form.eventType} onChange={(e) => setForm({ ...form, eventType: e.target.value })} options={[{ label: 'Sports', value: 'sports' }, { label: 'Cultural', value: 'cultural' }, { label: 'Academic', value: 'academic' }, { label: 'Workshop', value: 'workshop' }, { label: 'Seminar', value: 'seminar' }]} />
          <FormInput label="Date" type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} required />
          <FormInput label="Time" type="time" value={form.time} onChange={(e) => setForm({ ...form, time: e.target.value })} />
          <FormInput label="Venue" value={form.venue} onChange={(e) => setForm({ ...form, venue: e.target.value })} />
          <FormInput label="Max participants (optional)" type="number" min={1} value={form.maxParticipants} onChange={(e) => setForm({ ...form, maxParticipants: e.target.value })} />
        </div>
      </FormModal>
      {people && (<div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.45)', display: 'grid', placeItems: 'center', zIndex: 50, padding: 16 }} onClick={() => setPeople(null)}><div style={{ background: '#fff', borderRadius: 16, padding: 24, width: '100%', maxWidth: 480, maxHeight: '80vh', overflow: 'auto' }} onClick={(e) => e.stopPropagation()}><h2 style={{ fontSize: 20, fontWeight: 700 }}>Participants</h2><p style={{ color: '#6b7280', marginBottom: 12 }}>{people.title}</p>{people.list.length === 0 && <p>Nobody has registered yet.</p>}{people.list.map((p) => (<div key={p.id} style={{ padding: '8px 0', borderBottom: '1px solid #f3f4f6' }}><strong>{p.name}</strong><br /><small style={{ color: '#6b7280' }}>{p.email}</small></div>))}<div style={{ marginTop: 16, textAlign: 'right' }}><Button variant="secondary" onClick={() => setPeople(null)}>Close</Button></div></div></div>)}
      <ConfirmDialog isOpen={!!toDelete} onClose={() => setToDelete(null)} onConfirm={remove} title="Delete Event" message="Delete this event?" variant="danger" />
    </div>
  );
}

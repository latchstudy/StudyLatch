import { useState, useMemo, useEffect } from 'react';
import type { User, UserRole } from '../../types';
import { useToast } from '../../hooks/useToast';
import { searchFilter } from '../../utils/helpers';
import PageHeader from '../../components/layout/PageHeader';
import SearchBar from '../../components/common/SearchBar';
import FilterDropdown from '../../components/common/FilterDropdown';
import Button from '../../components/common/Button';
import DataTable from '../../components/tables/DataTable';
import FormModal from '../../components/modals/FormModal';
import FormInput from '../../components/forms/FormInput';
import FormSelect from '../../components/forms/FormSelect';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import StatusBadge from '../../components/common/StatusBadge';
import ToastContainer from '../../components/common/Toast';

export default function Users() {
  const [users, setUsers] = useState<User[]>([]);
  const { toasts, showToast, removeToast } = useToast();

  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [userToDelete, setUserToDelete] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    name: '', email: '', password: '', role: 'student' as string, status: 'active' as string,
  });

  useEffect(() => {
    fetch('/api/users', { credentials: 'include' }).then(async response => {
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Unable to load accounts.');
      setUsers(result.users);
    }).catch(reason => showToast('error', reason instanceof Error ? reason.message : 'Unable to load accounts.'));
  }, [showToast]);

  const filteredUsers = useMemo(() => {
    let result = searchFilter(users, search, ['name', 'email']);
    if (roleFilter) result = result.filter(u => u.role === roleFilter);
    return result;
  }, [users, search, roleFilter]);

  const handleOpenAdd = () => {
    setEditingUser(null);
    setFormData({ name: '', email: '', password: '', role: 'student', status: 'active' });
    setIsFormOpen(true);
  };

  const handleEdit = (user: User) => {
    setEditingUser(user);
    setFormData({ name: user.name, email: user.email, password: '', role: user.role, status: user.status });
    setIsFormOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const response = await fetch(editingUser ? `/api/users/${editingUser.id}` : '/api/users', {
        method: editingUser ? 'PATCH' : 'POST', credentials: 'include', headers: { 'content-type': 'application/json' },
        body: JSON.stringify(editingUser ? { name: formData.name, email: formData.email, role: formData.role as UserRole, status: formData.status } : formData),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Unable to save account.');
      if (editingUser) setUsers(items => items.map(item => item.id === editingUser.id ? result.user : item));
      else setUsers(items => [result.user, ...items]);
      showToast('success', editingUser ? 'User updated successfully' : 'User created successfully');
      setIsFormOpen(false);
    } catch (reason) {
      showToast('error', reason instanceof Error ? reason.message : 'Unable to save account.');
    }
  };

  const handleApprove = async (u: User) => {
    try {
      const response = await fetch(`/api/users/${u.id}`, { method: 'PATCH', credentials: 'include', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ status: 'active' }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Unable to approve account.');
      setUsers(items => items.map(item => item.id === u.id ? result.user : item));
      showToast('success', 'Account approved');
    } catch (reason) { showToast('error', reason instanceof Error ? reason.message : 'Unable to approve account.'); }
  };

  const handleDelete = async () => {
    if (userToDelete) {
      try {
        const response = await fetch(`/api/users/${userToDelete}`, { method: 'DELETE', credentials: 'include' });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || 'Unable to delete account.');
        setUsers(items => items.filter(item => item.id !== userToDelete)); showToast('success', 'User deleted successfully'); setIsDeleteOpen(false); setUserToDelete(null);
      } catch (reason) { showToast('error', reason instanceof Error ? reason.message : 'Unable to delete account.'); }
    }
  };

  const columns = [
    { key: 'name', label: 'Name' },
    { key: 'email', label: 'Email' },
    { key: 'role', label: 'Role', render: (u: User) => <span className="capitalize">{u.role}</span> },
    { key: 'status', label: 'Status', render: (u: User) => <StatusBadge status={u.status} /> },
    {
      key: 'actions', label: 'Actions', render: (u: User) => (
        <div className="flex gap-2">
          {u.status === 'inactive' && <Button variant="primary" size="sm" onClick={() => handleApprove(u)}>Approve</Button>}
          <Button variant="secondary" size="sm" onClick={() => handleEdit(u)}>Edit</Button>
          <Button variant="danger" size="sm" onClick={() => { setUserToDelete(u.id); setIsDeleteOpen(true); }}>Delete</Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="User Management"
        subtitle="Manage all students, professors, and admins"
        actions={<Button onClick={handleOpenAdd}>Add User</Button>}
      />

      <div className="flex flex-col sm:flex-row gap-4">
        <SearchBar value={search} onChange={setSearch} placeholder="Search users..." />
        <FilterDropdown
          label="Filter by Role"
          options={[
            { label: 'All Roles', value: '' },
            { label: 'Student', value: 'student' },
            { label: 'Professor', value: 'professor' },
            { label: 'Admin', value: 'admin' },
          ]}
          value={roleFilter}
          onChange={setRoleFilter}
        />
      </div>

      <DataTable columns={columns as any} data={filteredUsers} keyField="id" emptyMessage="No users found." />

      <FormModal
        isOpen={isFormOpen}
        onClose={() => setIsFormOpen(false)}
        title={editingUser ? 'Edit User' : 'Add User'}
        onSubmit={handleSubmit}
        submitLabel={editingUser ? 'Update' : 'Create'}
      >
        <div className="space-y-4">
          <FormInput label="Name" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} required />
          <FormInput label="Email" type="email" value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} required />
          {!editingUser && <FormInput label="Temporary password" type="password" value={formData.password} onChange={(e) => setFormData({ ...formData, password: e.target.value })} autoComplete="new-password" minLength={10} required />}
          <FormSelect
            label="Role"
            options={[{ label: 'Student', value: 'student' }, { label: 'Professor', value: 'professor' }, { label: 'Admin', value: 'admin' }]}
            value={formData.role}
            onChange={(e) => setFormData({ ...formData, role: e.target.value })}
          />
          <FormSelect
            label="Status"
            options={[{ label: 'Active', value: 'active' }, { label: 'Inactive', value: 'inactive' }]}
            value={formData.status}
            onChange={(e) => setFormData({ ...formData, status: e.target.value })}
          />
        </div>
      </FormModal>

      <ConfirmDialog
        isOpen={isDeleteOpen}
        onClose={() => { setIsDeleteOpen(false); setUserToDelete(null); }}
        onConfirm={handleDelete}
        title="Delete User"
        message="Are you sure you want to delete this user? This action cannot be undone."
        variant="danger"
      />

      <ToastContainer toasts={toasts} onRemove={removeToast} />
    </div>
  );
}

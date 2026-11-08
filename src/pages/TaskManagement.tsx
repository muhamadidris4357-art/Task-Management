import React, { useState, useEffect, useRef } from 'react';
import {
  Plus, Search, Filter, Edit2, Trash2, Clock, Save, Loader2,
  User, CheckCircle, Play, PauseCircle, Users,
} from 'lucide-react';
import { taskApi, type TaskDto, type TaskAssignmentDto } from '../services/api';
import { useAuth } from '../context/AuthContext';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import { Button } from '../components/ui/button';
import { PageHeader } from '../components/ui/page-header';
import { Badge } from '../components/ui/badge';

const emptyForm = {
  title: '', description: '', deadline: '', status: 'TODO' as TaskDto['status'],
  priority: 'MEDIUM' as TaskDto['priority'], assignees: [] as string[], assignedToAll: false,
};

const TaskManagement = () => {
  const { user } = useAuth();
  const [tasks, setTasks] = useState<TaskDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('ALL');
  const [filterPriority, setFilterPriority] = useState('ALL');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editing, setEditing] = useState<TaskDto | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [employees, setEmployees] = useState<Array<{ id: string; name: string; email: string }>>([]);
  const mounted = useRef(true);

  const load = async () => {
    setLoading(true); setError('');
    try {
      const res = await taskApi.list();
      if (mounted.current) setTasks(res.data || []);
    } catch (e) {
      if (mounted.current) setError(e instanceof Error ? e.message : 'Gagal memuat tugas.');
    } finally {
      if (mounted.current) setLoading(false);
    }
  };

  const loadEmployees = async () => {
    try {
      const users = await import('../services/api').then(api => api.userApi.list());
      const emps = users.filter(u => u.role === 'EMPLOYEE' && u.isActive !== false);
      setEmployees(emps.map(u => ({ id: u.id, name: u.name, email: u.email })));
    } catch {
      setEmployees([]);
    }
  };

  useEffect(() => { load(); }, []);
  useEffect(() => { if (user?.role === 'COMPANY_ADMIN' || user?.role === 'PLATFORM_OWNER') loadEmployees(); }, [user]);

  const filteredTasks = tasks.filter((task) => {
    const matchesSearch = task.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (task.description || '').toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = filterStatus === 'ALL' || task.status === filterStatus;
    const matchesPriority = filterPriority === 'ALL' || task.priority === filterPriority;
    return matchesSearch && matchesStatus && matchesPriority;
  });

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm);
    setFormError('');
    setIsModalOpen(true);
  };

  const openEdit = (task: TaskDto) => {
    setEditing(task);
    const assigneeIds = task.assignments
      ? task.assignments.filter(a => a.userId).map(a => a.userId)
      : [];
    setForm({
      title: task.title,
      description: task.description || '',
      deadline: task.deadline ? task.deadline.slice(0, 10) : '',
      status: task.status,
      priority: task.priority,
      assignees: assigneeIds,
      assignedToAll: false,
    });
    setFormError('');
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (!form.title.trim()) { setFormError('Judul tugas wajib diisi.'); return; }
    if (!form.deadline) { setFormError('Deadline wajib diisi.'); return; }
    if (user?.role !== 'PLATFORM_OWNER' && user?.role !== 'COMPANY_ADMIN') {
      setFormError('Hanya admin yang dapat membuat/mengedit tugas.');
      return;
    }
    setSaving(true);
    try {
      if (editing) {
        const updated = await taskApi.update(editing.id, {
          title: form.title,
          description: form.description,
          deadline: form.deadline,
          status: form.status,
          priority: form.priority,
        });
        setTasks((prev) => prev.map((t) => (t.id === editing.id ? updated : t)));
      } else {
        const created = await taskApi.create({
          title: form.title,
          description: form.description,
          deadline: form.deadline,
          status: form.status,
          priority: form.priority,
          assignees: form.assignees,
          assignedToAll: form.assignedToAll,
        });
        setTasks((prev) => [created, ...prev]);
      }
      setIsModalOpen(false);
    } catch (e) {
      setFormError(e instanceof Error ? e.message : 'Gagal menyimpan tugas.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!confirmId) return;
    try {
      await taskApi.remove(confirmId);
      setTasks((prev) => prev.filter((t) => t.id !== confirmId));
      setConfirmId(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Gagal menghapus tugas.');
    }
  };

  const handleAssignmentUpdate = async (taskId: string, assignmentId: string, status: 'TODO' | 'IN_PROGRESS' | 'COMPLETED', progress: number) => {
    try {
      await taskApi.updateAssignment(taskId, assignmentId, { status, progress });
      setTasks((prev) => prev.map(t => {
        if (t.id !== taskId) return t;
        const updated = { ...t };
        if (updated.assignments) {
          updated.assignments = updated.assignments.map(a =>
            a.id === assignmentId ? { ...a, status: status as any, progress } : a
          );
        }
        return updated;
      }));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Gagal memperbarui penugasan.');
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'COMPLETED': return <Badge variant="success">Selesai</Badge>;
      case 'IN_PROGRESS': return <Badge variant="warning">Sedang Dikerjakan</Badge>;
      default: return <Badge variant="default">Belum Dimulai</Badge>;
    }
  };

  const getPriorityBadge = (priority: string) => {
    switch (priority) {
      case 'HIGH': return <Badge variant="danger">Tinggi</Badge>;
      case 'MEDIUM': return <Badge variant="warning">Sedang</Badge>;
      default: return <Badge variant="info">Rendah</Badge>;
    }
  };

  const getAssignmentBadge = (a: TaskAssignmentDto) => {
    switch (a.status) {
      case 'COMPLETED': return <Badge variant="success">Selesai</Badge>;
      case 'IN_PROGRESS': return <Badge variant="warning">Proses</Badge>;
      default: return <Badge variant="default">To Do</Badge>;
    }
  };

  const canManageTasks = user?.role === 'PLATFORM_OWNER' || user?.role === 'COMPANY_ADMIN';

  return (
    <div className="space-y-6">
      <PageHeader
        title="Manajemen Tugas"
        description="Kelola dan pantau semua tugas tim Anda."
        action={canManageTasks && (
          <Button onClick={openCreate} size="sm">
            <Plus className="h-4 w-4 mr-2" /> Tugas Baru
          </Button>
        )}
      />

      {error && (
        <div className="bg-red-900/20 border border-red-800 text-red-300 text-sm rounded-lg p-4 flex items-center justify-between">
          <span>{error}</span>
          <Button variant="ghost" size="sm" onClick={load}>Coba lagi</Button>
        </div>
      )}

      <div className="bg-[#151A24] p-4 rounded-xl border border-[#2A3344] flex flex-col md:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#6B7B8C]" />
          <input
            type="text" placeholder="Cari tugas..."
            className="w-full pl-9 pr-4 py-2 border border-[#2A3344] rounded-lg bg-[#10141D] text-[#F3F6FC] focus:outline-none focus:ring-2 focus:ring-primary-500 text-sm"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <div className="flex gap-2">
          <select
            className="px-4 py-2 border border-[#2A3344] rounded-lg bg-[#10141D] text-[#F3F6FC] text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
            value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}
          >
            <option value="ALL">Semua Status</option>
            <option value="TODO">Belum Dimulai</option>
            <option value="IN_PROGRESS">Sedang Dikerjakan</option>
            <option value="COMPLETED">Selesai</option>
          </select>
          <select
            className="px-4 py-2 border border-[#2A3344] rounded-lg bg-[#10141D] text-[#F3F6FC] text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
            value={filterPriority} onChange={(e) => setFilterPriority(e.target.value)}
          >
            <option value="ALL">Semua Prioritas</option>
            <option value="LOW">Rendah</option>
            <option value="MEDIUM">Sedang</option>
            <option value="HIGH">Tinggi</option>
          </select>
        </div>
      </div>

      {loading ? (
        <LoadingSpinner label="Memuat tugas..." />
      ) : filteredTasks.length === 0 ? (
        <EmptyState
          icon={<Search className="h-12 w-12 text-[#6B7B8C]" />}
          title="Tidak ada tugas yang ditemukan"
          description={searchTerm || filterStatus !== 'ALL' || filterPriority !== 'ALL'
            ? 'Coba ubah kata kunci atau filter.'
            : 'Belum ada tugas. Buat tugas baru untuk memulai.'}
          action={!searchTerm && filterStatus === 'ALL' && filterPriority === 'ALL' && canManageTasks
            ? <Button onClick={openCreate} size="sm">Buat Tugas</Button> : undefined}
        />
      ) : (
        <div className="bg-[#151A24] rounded-xl border border-[#2A3344] shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-[#10141D] border-b border-[#2A3344]">
                <tr>
                  <th className="px-6 py-4 text-xs font-semibold text-[#A5B0C3] uppercase tracking-wider">Judul Tugas</th>
                  <th className="px-6 py-4 text-xs font-semibold text-[#A5B0C3] uppercase tracking-wider">Penerima</th>
                  <th className="px-6 py-4 text-xs font-semibold text-[#A5B0C3] uppercase tracking-wider">Deadline</th>
                  <th className="px-6 py-4 text-xs font-semibold text-[#A5B0C3] uppercase tracking-wider">Prioritas</th>
                  <th className="px-6 py-4 text-xs font-semibold text-[#A5B0C3] uppercase tracking-wider">Status</th>
                  <th className="px-6 py-4 text-xs font-semibold text-[#A5B0C3] uppercase tracking-wider text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-700">
                {filteredTasks.map((task) => {
                  const myAssignment = task.assignments?.find(a => a.userId === user?.id);
                  const isEmployeeView = user?.role === 'EMPLOYEE';
                  return (
                    <tr key={task.id} className="hover:bg-[#10141D]/30 transition-colors glow-hover">
                      <td className="px-6 py-4">
                        <p className="text-sm font-medium text-[#F3F6FC]">{task.title}</p>
                        <p className="text-xs text-[#A5B0C3] truncate max-w-xs">{task.description || '-'}</p>
                        {task.assignments && task.assignments.length > 0 && (
                          <div className="mt-1 flex flex-wrap gap-1">
                            {task.assignments.slice(0, 3).map(a => (
                              <div key={a.id} className="flex items-center gap-1">
                                <span className="text-xs text-[#A5B0C3]">{a.name || a.email}</span>
                                {getAssignmentBadge(a)}
                              </div>
                            ))}
                            {task.assignments.length > 3 && (
                              <span className="text-xs text-[#6B7B8C]">+{task.assignments.length - 3} lagi</span>
                            )}
                          </div>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        {myAssignment ? (
                          <div className="flex items-center text-sm text-[#F3F6FC]">
                            <User className="h-4 w-4 mr-1.5 text-[#6B7B8C]" />
                            <span>{myAssignment.status === 'COMPLETED' ? 'Selesai' : myAssignment.status === 'IN_PROGRESS' ? 'Sedang dikerjakan' : 'Belum dimulai'}</span>
                          </div>
                        ) : (
                          <div className="flex items-center text-sm text-[#A5B0C3]">
                            <Users className="h-4 w-4 mr-1.5" />
                            <span>{task.assignments?.length || 0} orang</span>
                          </div>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center text-sm text-[#A5B0C3]">
                          <Clock className="h-4 w-4 mr-1.5" />
                          {task.deadline ? new Date(task.deadline).toLocaleDateString('id-ID') : '-'}
                        </div>
                      </td>
                      <td className="px-6 py-4">{getPriorityBadge(task.priority)}</td>
                      <td className="px-6 py-4">{getStatusBadge(task.status)}</td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end space-x-2">
                          {canManageTasks && (
                            <>
                              <button
                                onClick={() => openEdit(task)}
                                className="p-1.5 text-[#A5B0C3] hover:text-primary-400 rounded hover:bg-slate-700 transition-colors"
                                title="Edit"
                              >
                                <Edit2 size={18} />
                              </button>
                              <button
                                onClick={() => setConfirmId(task.id)}
                                className="p-1.5 text-[#A5B0C3] hover:text-red-500 rounded hover:bg-slate-700 transition-colors"
                                title="Hapus"
                              >
                                <Trash2 size={18} />
                              </button>
                            </>
                          )}
                          {isEmployeeView && myAssignment && (
                            <div className="flex items-center gap-2">
                              <button
                                onClick={() => handleAssignmentUpdate(task.id, myAssignment.id, 'IN_PROGRESS', 50)}
                                className="p-1 text-[#A5B0C3] hover:text-amber-400 rounded hover:bg-slate-700 transition-colors"
                                title="Mulai"
                              >
                                <Play size={16} />
                              </button>
                              <button
                                onClick={() => handleAssignmentUpdate(task.id, myAssignment.id, 'COMPLETED', 100)}
                                className="p-1 text-[#A5B0C3] hover:text-green-400 rounded hover:bg-slate-700 transition-colors"
                                title="Selesai"
                              >
                                <CheckCircle size={16} />
                              </button>
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal
        isOpen={isModalOpen}
        onClose={() => { setIsModalOpen(false); setForm(emptyForm); setFormError(''); }}
        title={editing ? 'Edit Tugas' : 'Tugas Baru'}
        size="lg"
      >
        <form onSubmit={handleSave} className="space-y-4">
          {formError && (
            <div className="bg-red-900/20 border border-red-800 text-red-300 text-sm rounded-lg p-3">
              {formError}
            </div>
          )}
          <div>
            <label className="block text-sm font-medium text-[#F3F6FC] mb-1">Judul Tugas</label>
            <input
              className="w-full px-3 py-2 border border-[#2A3344] rounded-lg bg-[#10141D] text-[#F3F6FC] focus:outline-none focus:ring-2 focus:ring-primary-500 text-sm"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-[#F3F6FC] mb-1">Deskripsi</label>
            <textarea
              rows={3}
              className="w-full px-3 py-2 border border-[#2A3344] rounded-lg bg-[#10141D] text-[#F3F6FC] focus:outline-none focus:ring-2 focus:ring-primary-500 text-sm"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-[#F3F6FC] mb-1">Deadline</label>
              <input
                type="date"
                className="w-full px-3 py-2 border border-[#2A3344] rounded-lg bg-[#10141D] text-[#F3F6FC] focus:outline-none focus:ring-2 focus:ring-primary-500 text-sm"
                value={form.deadline}
                onChange={(e) => setForm({ ...form, deadline: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-[#F3F6FC] mb-1">Status</label>
              <select
                className="w-full px-3 py-2 border border-[#2A3344] rounded-lg bg-[#10141D] text-[#F3F6FC] focus:outline-none focus:ring-2 focus:ring-primary-500 text-sm"
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value as TaskDto['status'] })}
              >
                <option value="TODO">Belum Dimulai</option>
                <option value="IN_PROGRESS">Sedang Berjalan</option>
                <option value="COMPLETED">Selesai</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-[#F3F6FC] mb-1">Prioritas</label>
              <select
                className="w-full px-3 py-2 border border-[#2A3344] rounded-lg bg-[#10141D] text-[#F3F6FC] focus:outline-none focus:ring-2 focus:ring-primary-500 text-sm"
                value={form.priority}
                onChange={(e) => setForm({ ...form, priority: e.target.value as TaskDto['priority'] })}
              >
                <option value="LOW">Rendah</option>
                <option value="MEDIUM">Sedang</option>
                <option value="HIGH">Tinggi</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-[#F3F6FC] mb-1">Penanggung Jawab</label>
              <div className="flex items-center gap-2 mb-2">
                <label className="flex items-center gap-2 text-xs text-[#A5B0C3]">
                  <input
                    type="checkbox"
                    checked={form.assignedToAll}
                    onChange={(e) => setForm({ ...form, assignedToAll: e.target.checked, assignees: [] })}
                  />
                  Assign ke seluruh karyawan
                </label>
              </div>
              <div className="flex flex-wrap gap-2">
                {employees.map(emp => (
                  <label key={emp.id} className="flex items-center gap-1 text-xs text-[#F3F6FC]">
                    <input
                      type="checkbox"
                      checked={form.assignees.includes(emp.id)}
                      onChange={(e) => {
                        const newAssignees = e.target.checked
                          ? [...form.assignees, emp.id]
                          : form.assignees.filter(id => id !== emp.id);
                        setForm({ ...form, assignees: newAssignees });
                      }}
                      disabled={form.assignedToAll}
                    />
                    {emp.name}
                  </label>
                ))}
              </div>
            </div>
          </div>
          <div className="flex justify-end space-x-3 pt-2">
            <Button type="button" variant="secondary" onClick={() => { setIsModalOpen(false); setForm(emptyForm); }}>
              Batal
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? <><Loader2 className="h-4 w-4 animate-spin mr-2" /> Memproses...</> : <><Save className="h-4 w-4 mr-2" /> Simpan</>}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={!!confirmId}
        message="Tugas yang dihapus tidak dapat dikembalikan."
        onConfirm={handleDelete}
        onCancel={() => setConfirmId(null)}
      />
    </div>
  );
};

export default TaskManagement;

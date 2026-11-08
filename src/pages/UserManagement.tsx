import React, { useState, useEffect, useRef } from 'react';
import { Search, Edit2, Trash2, Mail, Shield, Loader2, Save, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Navigate } from 'react-router-dom';
import { userApi, type UserDto } from '../services/api';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';

const emptyForm = { name: '', username: '', email: '', role: 'EMPLOYEE' as UserDto['role'] };

const roleLabels: Record<string, string> = {
  PLATFORM_OWNER: 'Platform Owner',
  COMPANY_ADMIN: 'Admin Perusahaan',
  EMPLOYEE: 'Karyawan',
};

const roleColors: Record<string, string> = {
  PLATFORM_OWNER: 'bg-purple-900/30 text-purple-300 border-purple-800',
  COMPANY_ADMIN: 'bg-primary-900/30 text-primary-300 border-primary-800',
  EMPLOYEE: 'bg-slate-700/50 text-[#F3F6FC] border-[#2A3344]',
};

const UserManagement = () => {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState<UserDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editing, setEditing] = useState<UserDto | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  const [confirmId, setConfirmId] = useState<string | null>(null);
  const mounted = useRef(true);

  const load = async () => {
    setLoading(true); setError('');
    try {
      const res: any = await userApi.list();
      setUsers(Array.isArray(res) ? res : (Array.isArray(res?.data) ? res.data : []));
    } catch (e) { if (mounted.current) setError(e instanceof Error ? e.message : 'Gagal memuat pengguna.'); }
    finally { if (mounted.current) setLoading(false); }
  };
  useEffect(() => { if (currentUser?.role === 'PLATFORM_OWNER' || currentUser?.role === 'COMPANY_ADMIN' || currentUser?.role === 'EMPLOYEE') load(); return () => { mounted.current = false; }; }, [currentUser?.role]);

  if (currentUser?.role !== 'PLATFORM_OWNER' && currentUser?.role !== 'COMPANY_ADMIN' && currentUser?.role !== 'EMPLOYEE') {
    return <Navigate to="/" replace />;
  }

  const filteredUsers = users.filter((u) =>
    u.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    u.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const openEdit = (u: UserDto) => {
    setEditing(u);
    setForm({ name: u.name, username: '', email: u.email, role: u.role });
    setFormError(''); setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault(); setFormError('');
    if (!form.name.trim()) { setFormError('Nama wajib diisi.'); return; }
    if (!form.email.trim()) { setFormError('Email wajib diisi.'); return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) { setFormError('Format email tidak valid.'); return; }
    if (!form.role) { setFormError('Peran wajib dipilih.'); return; }
    setSaving(true);
    try {
      const updated = await userApi.update(editing!.id, { name: form.name, email: form.email, role: form.role });
      setUsers((prev) => prev.map((u) => (u.id === editing!.id ? updated : u)));
      setIsModalOpen(false);
    } catch (e) { setFormError(e instanceof Error ? e.message : 'Gagal menyimpan pengguna.'); }
    finally { setSaving(false); }
  };

  const handleDelete = async () => {
    if (!confirmId) return;
    try {
      await userApi.remove(confirmId);
      setUsers((prev) => prev.filter((u) => u.id !== confirmId));
      setConfirmId(null);
    } catch (e) { setError(e instanceof Error ? e.message : 'Gagal menghapus pengguna.'); }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#F3F6FC]">Manajemen Pengguna</h1>
          <p className="text-sm text-[#A5B0C3] mt-1">Lihat dan kelola semua akun pengguna di platform.</p>
        </div>
      </div>

      {error && (
        <div className="bg-red-900/20 border border-red-800 text-red-300 text-sm rounded-lg p-4 flex items-center justify-between">
          <span>{error}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
        <div className="lg:col-span-3 bg-[#151A24] p-4 rounded-xl border border-[#2A3344]">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#A5B0C3]" />
            <input type="text" placeholder="Cari pengguna berdasarkan nama atau email..."
              className="w-full pl-9 pr-4 py-2 bg-[#10141D] border border-[#2A3344] rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 text-sm text-[#F3F6FC] placeholder-slate-400"
              value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
          </div>
        </div>
        <div className="bg-[#151A24] p-4 rounded-xl border border-[#2A3344] flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-[#A5B0C3] uppercase">Total Pengguna</p>
            <p className="text-2xl font-bold text-[#F3F6FC]">{users.length}</p>
          </div>
          <div className="p-2 bg-primary-600/20 rounded-lg text-primary-400">
            <Shield className="h-6 w-6" />
          </div>
        </div>
      </div>

      {loading ? (
        <LoadingSpinner label="Memuat pengguna..." />
      ) : filteredUsers.length === 0 ? (
        <EmptyState
          icon={<Mail className="h-12 w-12 text-[#A5B0C3]" />}
          title="Tidak ada pengguna yang ditemukan"
          description={searchTerm ? 'Coba ubah kata kunci.' : 'Belum ada pengguna.'}
        />
      ) : (
        <div className="bg-[#151A24] rounded-xl border border-[#2A3344] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-[#10141D] border-b border-[#2A3344]">
                <tr>
                  <th className="px-6 py-4 text-xs font-semibold text-[#A5B0C3] uppercase tracking-wider">Pengguna</th>
                  <th className="px-6 py-4 text-xs font-semibold text-[#A5B0C3] uppercase tracking-wider">Email</th>
                  <th className="px-6 py-4 text-xs font-semibold text-[#A5B0C3] uppercase tracking-wider">Perusahaan</th>
                  <th className="px-6 py-4 text-xs font-semibold text-[#A5B0C3] uppercase tracking-wider">Peran</th>
                  <th className="px-6 py-4 text-xs font-semibold text-[#A5B0C3] uppercase tracking-wider">Terdaftar Pada</th>
                  <th className="px-6 py-4 text-xs font-semibold text-[#A5B0C3] uppercase tracking-wider text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-700">
                {filteredUsers.map((u) => (
                  <tr key={u.id} className="hover:bg-[#10141D]/30 transition-colors glow-hover">
                    <td className="px-6 py-4">
                      <div className="flex items-center">
                        <div className="w-10 h-10 rounded-full bg-slate-700 flex items-center justify-center text-slate-200 font-bold mr-3">
                          {u.name.charAt(0).toUpperCase()}
                        </div>
                        <span className="text-sm font-medium text-[#F3F6FC]">{u.name}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center text-sm text-[#F3F6FC]">
                        <Mail className="h-4 w-4 mr-2 text-[#A5B0C3]" />{u.email}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-sm text-[#A5B0C3]">{u.companyName || '-'}</span>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex px-2.5 py-1 rounded-full text-xs font-medium border ${roleColors[u.role] || roleColors.EMPLOYEE}`}>
                        {roleLabels[u.role] || u.role}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-[#A5B0C3]">
                      {new Date(u.createdAt).toLocaleDateString('id-ID')}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end space-x-2">
                        <button
                          onClick={() => openEdit(u)}
                          className="p-1.5 text-[#A5B0C3] hover:text-primary-400 hover:bg-slate-700 rounded transition-colors"
                          title="Edit pengguna"
                          disabled={u.role === 'PLATFORM_OWNER' || currentUser?.role === 'EMPLOYEE'}
                        >
                          <Edit2 size={18} />
                        </button>
                        <button
                          onClick={() => setConfirmId(u.id)}
                          className="p-1.5 text-[#A5B0C3] hover:text-red-400 hover:bg-slate-700 rounded transition-colors"
                          title="Hapus pengguna"
                          disabled={u.id === currentUser?.id || u.role === 'PLATFORM_OWNER' || currentUser?.role === 'EMPLOYEE'}
                        >
                          <Trash2 size={18} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={editing ? 'Edit Pengguna' : 'Tambah Pengguna'}>
        <form onSubmit={handleSave} className="space-y-4">
          {formError && <div className="bg-red-900/20 border border-red-800 text-red-300 text-sm rounded-lg p-3">{formError}</div>}
          <div>
            <label className="block text-sm font-medium text-[#F3F6FC] mb-1">Nama</label>
            <input className="w-full px-3 py-2 bg-[#10141D] border border-[#2A3344] rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 text-sm text-[#F3F6FC]"
              value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </div>
          <div>
            <label className="block text-sm font-medium text-[#F3F6FC] mb-1">Email</label>
            <input type="email" className="w-full px-3 py-2 bg-[#10141D] border border-[#2A3344] rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 text-sm text-[#F3F6FC]"
              value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </div>
          <div>
            <label className="block text-sm font-medium text-[#F3F6FC] mb-1">Peran</label>
            <select className="w-full px-3 py-2 bg-[#10141D] border border-[#2A3344] rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 text-sm text-[#F3F6FC]"
              value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as UserDto['role'] })}>
              <option value="EMPLOYEE">Karyawan</option>
              <option value="COMPANY_ADMIN">Admin Perusahaan</option>
              <option value="PLATFORM_OWNER" disabled>Platform Owner (hanya lewat bootstrap)</option>
            </select>
          </div>
          <div className="flex justify-end space-x-3 pt-2">
            <button type="button" onClick={() => setIsModalOpen(false)}
              className="px-4 py-2 text-sm font-medium text-[#F3F6FC] hover:bg-slate-700 rounded-lg transition-colors">
              Batal
            </button>
            <button type="submit" disabled={saving}
              className="px-4 py-2 bg-primary-600 text-white text-sm font-medium rounded-lg hover:bg-primary-700 transition-colors flex items-center">
              {saving ? <><Loader2 className="h-4 w-4 animate-spin mr-2" /> Memproses...</> : <><Save className="h-4 w-4 mr-2" /> Simpan</>}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog isOpen={!!confirmId} message="Pengguna yang dihapus tidak dapat dikembalikan."
        onConfirm={handleDelete} onCancel={() => setConfirmId(null)} />
    </div>
  );
};

export default UserManagement;

import React, { useState, useEffect, useRef } from 'react';
import { Plus, Bell, Trash2, Clock, CheckCircle2, AlertTriangle, Loader2, Save, Edit2 } from 'lucide-react';
import { reminderApi, type ReminderDto } from '../services/api';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';

const emptyForm = {
  title: '', message: '', remindAt: '', isRead: false, status: 'PENDING' as ReminderDto['status'], taskTitle: '',
};

const ReminderManagement = () => {
  const [reminders, setReminders] = useState<ReminderDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('UNREAD');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editing, setEditing] = useState<ReminderDto | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  const [confirmId, setConfirmId] = useState<string | null>(null);
  const mounted = useRef(true);

  const load = async () => {
    setLoading(true); setError('');
    try { setReminders(await reminderApi.list()); }
    catch (e) { if (mounted.current) setError(e instanceof Error ? e.message : 'Gagal memuat pengingat.'); }
    finally { if (mounted.current) setLoading(false); }
  };
  useEffect(() => { load(); return () => { mounted.current = false; }; }, []);

  const filteredReminders = reminders.filter((r) =>
    activeTab === 'ALL' ? true : activeTab === 'UNREAD' ? !r.isRead : r.isRead
  );

  const openCreate = () => { setEditing(null); setForm(emptyForm); setFormError(''); setIsModalOpen(true); };
  const openEdit = (r: ReminderDto) => {
    setEditing(r);
    setForm({ title: r.title, message: r.message, remindAt: r.remindAt, isRead: r.isRead, status: r.status, taskTitle: r.taskTitle });
    setFormError(''); setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault(); setFormError('');
    if (!form.title.trim()) { setFormError('Judul pengingat wajib diisi.'); return; }
    if (!form.remindAt) { setFormError('Waktu pengingat wajib diisi.'); return; }
    setSaving(true);
    try {
      if (editing) {
        const updated = await reminderApi.update(editing.id, form);
        setReminders((prev) => prev.map((r) => (r.id === editing.id ? updated : r)));
      } else {
        const created = await reminderApi.create(form);
        setReminders((prev) => [created, ...prev]);
      }
      setIsModalOpen(false);
    } catch (e) { setFormError(e instanceof Error ? e.message : 'Gagal menyimpan pengingat.'); }
    finally { setSaving(false); }
  };

  const toggleRead = async (r: ReminderDto) => {
    try {
      const updated = await reminderApi.update(r.id, { isRead: !r.isRead, status: !r.isRead ? 'DONE' : 'PENDING' });
      setReminders((prev) => prev.map((x) => (x.id === r.id ? updated : x)));
    } catch (e) { setError(e instanceof Error ? e.message : 'Gagal memperbarui.'); }
  };

  const handleDelete = async () => {
    if (!confirmId) return;
    try {
      await reminderApi.remove(confirmId);
      setReminders((prev) => prev.filter((r) => r.id !== confirmId));
      setConfirmId(null);
    } catch (e) { setError(e instanceof Error ? e.message : 'Gagal menghapus pengingat.'); }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#F3F6FC]">Manajemen Pengingat</h1>
          <p className="text-sm text-[#A5B0C3] mt-1">Atur pengingat untuk tugas-tugas penting Anda.</p>
        </div>
        <button onClick={openCreate}
          className="inline-flex items-center px-4 py-2 bg-primary-600 text-white text-sm font-medium rounded-lg hover:bg-primary-700 transition-colors">
          <Plus className="h-4 w-4 mr-2" /> Tambah Pengingat
        </button>
      </div>

      {error && (
        <div className="bg-red-900/20 border border-red-800 text-red-300 text-sm rounded-lg p-4">
          {error}
        </div>
      )}

      <div className="flex border-b border-[#2A3344]">
        {['UNREAD', 'READ', 'ALL'].map((tab) => (
          <button key={tab} onClick={() => setActiveTab(tab)}
            className={`px-6 py-3 text-sm font-medium transition-colors border-b-2 ${
              activeTab === tab ? 'border-primary-500 text-primary-400' : 'border-transparent text-[#A5B0C3] hover:text-[#F3F6FC]'
            }`}>
            {tab === 'UNREAD' ? 'Belum Dibaca' : tab === 'READ' ? 'Sudah Dibaca' : 'Semua'}
          </button>
        ))}
      </div>

      {loading ? (
        <LoadingSpinner label="Memuat pengingat..." />
      ) : filteredReminders.length === 0 ? (
        <EmptyState
          icon={<Bell className="h-12 w-12 text-[#6B7B8C]" />}
          title="Tidak ada pengingat dalam kategori ini"
          description="Belum ada pengingat. Tambahkan pengingat baru."
          action={<button onClick={openCreate} className="mt-2 inline-flex items-center px-3 py-2 bg-primary-600 text-white text-sm font-medium rounded-lg hover:bg-primary-700"><Plus className="h-4 w-4 mr-2" /> Tambah Pengingat</button>}
        />
      ) : (
        <div className="space-y-4">
          {filteredReminders.map((reminder) => {
            const isOverdue = new Date(reminder.remindAt) < new Date() && !reminder.isRead;
            return (
              <div key={reminder.id} className={`bg-[#151A24] p-5 rounded-xl border shadow-sm transition-all ${
                reminder.isRead ? 'border-[#2A3344] opacity-75' : isOverdue ? 'border-red-800 bg-red-900/10' : 'border-[#2A3344]'
              }`}>
                <div className="flex items-start justify-between">
                  <div className="flex items-start space-x-4">
                    <div className={`p-2.5 rounded-lg ${
                      reminder.isRead ? 'bg-slate-700 text-[#A5B0C3]' : isOverdue ? 'bg-red-900/30 text-red-400' : 'bg-primary-900/30 text-primary-400'
                    }`}>
                      <Bell className="h-5 w-5" />
                    </div>
                    <div>
                      <div className="flex items-center space-x-2">
                        <h3 className={`font-semibold ${reminder.isRead ? 'text-[#A5B0C3]' : 'text-[#F3F6FC]'}`}>{reminder.title}</h3>
                        {isOverdue && (
                          <span className="flex items-center text-[10px] font-bold uppercase tracking-wider text-red-400 bg-red-900/30 px-1.5 py-0.5 rounded">
                            <AlertTriangle className="h-3 w-3 mr-1" /> Melewati Waktu
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-[#A5B0C3] mt-1">{reminder.message}</p>
                      <div className="flex flex-wrap gap-4 mt-3">
                        <div className="flex items-center text-xs text-[#A5B0C3]">
                          <Clock className="h-3.5 w-3.5 mr-1" />
                          {new Date(reminder.remindAt).toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                        </div>
                        <div className="flex items-center text-xs text-primary-400 font-medium">
                          <CheckCircle2 className="h-3.5 w-3.5 mr-1" /> Tugas: {reminder.taskTitle || '-'}
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    {!reminder.isRead && (
                      <button onClick={() => toggleRead(reminder)} className="p-2 text-primary-500 hover:bg-[#10141D] rounded-lg transition-colors glow-hover glow-focus" title="Tandai sudah dibaca">
                        <CheckCircle2 size={18} />
                      </button>
                    )}
                    <button onClick={() => openEdit(reminder)} className="p-2 text-[#A5B0C3] hover:text-primary-400 hover:bg-slate-700 rounded-lg transition-colors" title="Edit">
                      <Edit2 size={18} />
                    </button>
                    <button onClick={() => setConfirmId(reminder.id)} className="p-2 text-[#A5B0C3] hover:text-red-400 hover:bg-slate-700 rounded-lg transition-colors" title="Hapus">
                      <Trash2 size={18} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={editing ? 'Edit Pengingat' : 'Tambah Pengingat'}>
        <form onSubmit={handleSave} className="space-y-4">
          {formError && <div className="bg-red-900/20 border border-red-800 text-red-300 text-sm rounded-lg p-3">{formError}</div>}
          <div>
            <label className="block text-sm font-medium text-[#F3F6FC] mb-1">Judul</label>
            <input className="w-full px-3 py-2 bg-[#10141D] border border-[#2A3344] rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 text-sm text-[#F3F6FC]"
              value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          </div>
          <div>
            <label className="block text-sm font-medium text-[#F3F6FC] mb-1">Pesan</label>
            <textarea rows={3} className="w-full px-3 py-2 bg-[#10141D] border border-[#2A3344] rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 text-sm text-[#F3F6FC]"
              value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} />
          </div>
          <div>
            <label className="block text-sm font-medium text-[#F3F6FC] mb-1">Waktu Pengingat</label>
            <input type="datetime-local" className="w-full px-3 py-2 bg-[#10141D] border border-[#2A3344] rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 text-sm text-[#F3F6FC]"
              value={form.remindAt ? form.remindAt.slice(0, 16) : ''} onChange={(e) => setForm({ ...form, remindAt: e.target.value })} />
          </div>
          <div>
            <label className="block text-sm font-medium text-[#F3F6FC] mb-1">Tugas Terkait</label>
            <input className="w-full px-3 py-2 bg-[#10141D] border border-[#2A3344] rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 text-sm text-[#F3F6FC]"
              value={form.taskTitle} onChange={(e) => setForm({ ...form, taskTitle: e.target.value })} placeholder="Judul tugas" />
          </div>
          <div className="flex items-center space-x-2">
            <input type="checkbox" id="isRead" checked={form.isRead} onChange={(e) => setForm({ ...form, isRead: e.target.checked, status: e.target.checked ? 'DONE' : 'PENDING' })} />
            <label htmlFor="isRead" className="text-sm text-[#F3F6FC]">Sudah dibaca</label>
          </div>
          <div className="flex justify-end space-x-3 pt-2">
            <button type="button" onClick={() => setIsModalOpen(false)}
              className="px-4 py-2 text-sm font-medium text-[#F3F6FC] hover:bg-slate-700 rounded-lg transition-colors">Batal</button>
            <button type="submit" disabled={saving}
              className="px-4 py-2 bg-primary-600 text-white text-sm font-medium rounded-lg hover:bg-primary-700 flex items-center">
              {saving ? <><Loader2 className="h-4 w-4 animate-spin mr-2" /> Memproses...</> : <><Save className="h-4 w-4 mr-2" /> Simpan</>}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog isOpen={!!confirmId} message="Pengingat yang dihapus tidak dapat dikembalikan."
        onConfirm={handleDelete} onCancel={() => setConfirmId(null)} />
    </div>
  );
};

export default ReminderManagement;

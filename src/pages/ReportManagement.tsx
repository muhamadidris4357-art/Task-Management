import React, { useState, useEffect, useRef } from 'react';
import { Plus, Search, Edit2, Trash2, Eye, FileText, Calendar, Loader2, Save, Upload, X, Download } from 'lucide-react';
import { reportApi, type ReportDto } from '../services/api';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import { Button } from '../components/ui/button';
import { PageHeader } from '../components/ui/page-header';
import { Badge } from '../components/ui/badge';

const emptyForm = {
  title: '', content: '', deadline: '', status: 'DRAFT' as ReportDto['status'],
  taskId: '', taskTitle: '',
};

const ReportManagement = () => {
  const [reports, setReports] = useState<ReportDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editing, setEditing] = useState<ReportDto | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  // File upload state
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [existingAttachment, setExistingAttachment] =
    useState<{ name: string; url: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [confirmId, setConfirmId] = useState<string | null>(null);
  const mounted = useRef(true);

  const load = async () => {
    setLoading(true); setError('');
    try { setReports(await reportApi.list()); }
    catch (e) { if (mounted.current) setError(e instanceof Error ? e.message : 'Gagal memuat laporan.'); }
    finally { if (mounted.current) setLoading(false); }
  };
  useEffect(() => { load(); return () => { mounted.current = false; }; }, []);

  const filteredReports = reports.filter((r) =>
    r.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    r.taskTitle.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const openCreate = () => {
    setEditing(null); setForm(emptyForm); setFormError('');
    setSelectedFile(null); setExistingAttachment(null);
    setIsModalOpen(true);
  };
  const openEdit = (r: ReportDto) => {
    setEditing(r);
    setForm({ title: r.title, content: r.content, deadline: r.deadline, status: r.status, taskId: r.taskId, taskTitle: r.taskTitle });
    setExistingAttachment(r.fileAttachment ?? null);
    setSelectedFile(null);
    setFormError(''); setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault(); setFormError('');
    if (!form.title.trim()) { setFormError('Judul laporan wajib diisi.'); return; }
    setSaving(true);
    try {
      if (editing) {
        const updated = await reportApi.update(editing.id, form, selectedFile ?? undefined);
        setReports((prev) => prev.map((r) => (r.id === editing.id ? updated : r)));
      } else {
        const created = await reportApi.create({ ...form }, selectedFile ?? undefined);
        setReports((prev) => [created, ...prev]);
      }
      setIsModalOpen(false);
      setSelectedFile(null);
      setExistingAttachment(null);
    } catch (e) { setFormError(e instanceof Error ? e.message : 'Gagal menyimpan laporan.'); }
    finally { setSaving(false); }
  };

  const handleDelete = async () => {
    if (!confirmId) return;
    try {
      await reportApi.remove(confirmId);
      setReports((prev) => prev.filter((r) => r.id !== confirmId));
      setConfirmId(null);
    } catch (e) { setError(e instanceof Error ? e.message : 'Gagal menghapus laporan.'); }
    finally { }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'APPROVED': return <Badge variant="success">Approved</Badge>;
      case 'SUBMITTED': return <Badge variant="warning">Submitted</Badge>;
      default: return <Badge variant="default">Draft</Badge>;
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Manajemen Laporan"
        description="Buat dan kelola laporan hasil kerja tugas."
        action={
          <Button onClick={openCreate} size="sm">
            <Plus className="h-4 w-4 mr-2" /> Laporan Baru
          </Button>
        }
      />

      {error && (
        <div className="bg-red-900/20 border border-red-800 text-red-300 text-sm rounded-lg p-4 flex items-center justify-between">
          <span>{error}</span>
          <Button variant="ghost" size="sm" onClick={load}>Coba lagi</Button>
        </div>
      )}

      <div className="bg-[#151A24] p-4 rounded-xl border border-[#2A3344] shadow-sm">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#A5B0C3]" />
          <input type="text" placeholder="Cari laporan berdasarkan judul atau tugas..."
            className="w-full pl-9 pr-4 py-2 border border-[#2A3344] rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent text-sm"
            value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
        </div>
      </div>

      {loading ? (
        <LoadingSpinner label="Memuat laporan..." />
      ) : filteredReports.length === 0 ? (
        <EmptyState icon={<FileText className="h-12 w-12 text-[#F3F6FC]" />} title="Tidak ada laporan yang ditemukan"
          description={searchTerm ? 'Coba ubah kata kunci.' : 'Belum ada laporan. Buat laporan baru untuk memulai.'}
          action={!searchTerm ? <Button onClick={openCreate} size="sm">Buat Laporan</Button> : undefined} />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredReports.map((report) => (
            <div key={report.id} className="bg-[#151A24] rounded-xl border border-[#2A3344] shadow-sm flex flex-col overflow-hidden hover:shadow-md transition-shadow">
              <div className="p-5 flex-1">
                <div className="flex items-start justify-between mb-3">
                  <div className="p-2 bg-primary-900/30 rounded-lg">
                    <FileText className="h-5 w-5 text-primary-400" />
                  </div>
                  <div className="flex space-x-1">
                    <button onClick={() => openEdit(report)} className="p-1.5 text-[#A5B0C3] hover:text-primary-400 hover:bg-primary-900/30 rounded-md transition-colors glow-hover glow-focus"><Edit2 size={16} /></button>
                    <button onClick={() => setConfirmId(report.id)} className="p-1.5 text-[#A5B0C3] hover:text-red-400 hover:bg-red-900/20 rounded-md transition-colors"><Trash2 size={16} /></button>
                  </div>
                </div>
                <h3 className="font-semibold text-[#F3F6FC] mb-1">{report.title}</h3>
                <p className="text-xs font-medium text-primary-400 mb-3 bg-primary-900/30 inline-block px-2 py-0.5 rounded">
                  Tugas: {report.taskTitle || '-'}
                </p>
                <p className="text-sm text-[#A5B0C3] line-clamp-3 mb-4">{report.content}</p>
                {report.fileAttachment && (
                  <div className="flex items-center mb-3 text-xs">
                    <FileText className="h-3 w-3 text-[#A5B0C3] mr-1" />
                    <a href={report.fileAttachment.url} target="_blank" rel="noopener noreferrer"
                      className="text-primary-400 hover:text-primary-300 truncate" title={report.fileAttachment.name}>
                      {report.fileAttachment.name}
                    </a>
                  </div>
                )}
                <div className="flex items-center justify-between pt-4 border-t border-[#2A3344] mt-auto">
                  <div className="flex items-center text-xs text-[#A5B0C3]">
                    <Calendar className="h-3.5 w-3.5 mr-1" />{report.deadline ? new Date(report.deadline).toLocaleDateString('id-ID') : '-'}
                  </div>
                  {getStatusBadge(report.status)}
                </div>
              </div>
              <button className="w-full py-3 bg-[#10141D]/50 text-sm font-medium text-[#F3F6FC] hover:bg-slate-700 hover:text-[#F3F6FC] border-t border-[#2A3344] transition-colors flex items-center justify-center">
                <Eye className="h-4 w-4 mr-2" /> Baca Selengkapnya
              </button>
            </div>
          ))}
        </div>
      )}

      <Modal isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setSelectedFile(null);
          setExistingAttachment(null);
        }}
        title={editing ? 'Edit Laporan' : 'Laporan Baru'} size="lg">
        <form onSubmit={handleSave} className="space-y-4">
          {formError && <div className="bg-red-900/20 border border-red-800 text-red-300 text-sm rounded-lg p-3">{formError}</div>}
          <div>
            <label className="block text-sm font-medium text-[#F3F6FC] mb-1">Judul Laporan</label>
            <input className="w-full px-3 py-2 border border-[#2A3344] rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 text-sm"
              value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          </div>
          <div>
            <label className="block text-sm font-medium text-[#F3F6FC] mb-1">Tugas Terkait</label>
            <input className="w-full px-3 py-2 border border-[#2A3344] rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 text-sm"
              value={form.taskTitle} onChange={(e) => setForm({ ...form, taskTitle: e.target.value })} placeholder="Judul tugas" />
          </div>
          <div>
            <label className="block text-sm font-medium text-[#F3F6FC] mb-1">Isi Laporan</label>
            <textarea rows={4} className="w-full px-3 py-2 border border-[#2A3344] rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 text-sm"
              value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} />
          </div>
          <div>
            <label className="block text-sm font-medium text-[#F3F6FC] mb-1">Lampiran (Opsional)</label>
            <input ref={fileInputRef} type="file" accept=".pdf,.doc,.docx,.xls,.xlsx,.csv,.txt,.jpg,.jpeg,.png"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) { setSelectedFile(f); setExistingAttachment(null); }
                e.target.value = '';
              }}
            />
            <button type="button" onClick={() => fileInputRef.current?.click()}
              className="flex items-center px-4 py-2 border border-[#2A3344] rounded-lg hover:bg-slate-700 text-sm text-[#F3F6FC] transition-colors">
              <Upload className="h-4 w-4 mr-2" /> Pilih File
            </button>
            {existingAttachment && !selectedFile && (
              <div className="mt-2 flex items-center justify-between p-2 bg-[#10141D]/50 rounded-lg border border-[#2A3344] text-sm">
                <span className="text-[#F3F6FC] truncate">{existingAttachment.name}</span>
                <a href={existingAttachment.url} target="_blank" rel="noopener noreferrer"
                  className="text-primary-400 hover:text-primary-300 font-medium">
                  <Download className="h-4 w-4 inline" />
                </a>
              </div>
            )}
            {selectedFile && (
              <div className="mt-2 flex items-center justify-between p-2 bg-primary-900/30 rounded-lg border border-primary-100 text-sm">
                <span className="text-primary-300 truncate">{selectedFile.name}</span>
                <button type="button" onClick={() => setSelectedFile(null)}
                  className="text-primary-400 hover:text-primary-300">
                  <X className="h-4 w-4" />
                </button>
              </div>
            )}
            <p className="mt-1 text-xs text-[#A5B0C3]">Format: PDF, DOC, XLS, CSV, TXT, JPG, PNG (maks 10MB)</p>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-[#F3F6FC] mb-1">Deadline</label>
              <input type="date" className="w-full px-3 py-2 border border-[#2A3344] rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 text-sm"
                value={form.deadline} onChange={(e) => setForm({ ...form, deadline: e.target.value })} />
            </div>
            <div>
              <label className="block text-sm font-medium text-[#F3F6FC] mb-1">Status</label>
              <select className="w-full px-3 py-2 border border-[#2A3344] rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 bg-[#10141D] text-sm"
                value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as ReportDto['status'] })}>
                <option value="DRAFT">Draft</option>
                <option value="SUBMITTED">Submitted</option>
                <option value="APPROVED">Approved</option>
              </select>
            </div>
          </div>
          <div className="flex justify-end space-x-3 pt-2">
            <Button type="button" variant="secondary" onClick={() => {
              setIsModalOpen(false);
              setSelectedFile(null);
              setExistingAttachment(null);
            }}>Batal</Button>
            <Button type="submit" disabled={saving}>
              {saving ? <><Loader2 className="h-4 w-4 animate-spin mr-2" /> Memproses...</> : <><Save className="h-4 w-4 mr-2" /> Simpan</>}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog isOpen={!!confirmId} message="Laporan yang dihapus tidak dapat dikembalikan."
        onConfirm={handleDelete} onCancel={() => setConfirmId(null)} />
    </div>
  );
};

export default ReportManagement;

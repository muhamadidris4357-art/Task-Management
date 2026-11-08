import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, LayoutDashboard, Users, CheckSquare, PauseCircle, PlayCircle, Copy, Edit3, BarChart3, Loader2, Check } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { companyApi, type CompanyDto } from '../services/api';
import { Navigate } from 'react-router-dom';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';

function copyToClipboard(text: string) {
  if (navigator.clipboard && window.isSecureContext) {
    navigator.clipboard.writeText(text).catch(() => fallbackCopy(text));
  } else {
    fallbackCopy(text);
  }
}

function fallbackCopy(text: string) {
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.style.position = 'fixed';
  ta.style.left = '-9999px';
  document.body.appendChild(ta);
  ta.select();
  try { document.execCommand('copy'); } catch {}
  document.body.removeChild(ta);
}

const statusLabels: Record<string, string> = {
  ACTIVE: 'Aktif',
  SUSPENDED: 'Suspended',
  INACTIVE: 'Nonaktif',
};

const statusColors: Record<string, string> = {
  ACTIVE: 'bg-emerald-900/30 text-emerald-300 border-emerald-800',
  SUSPENDED: 'bg-amber-900/30 text-amber-300 border-amber-800',
  INACTIVE: 'bg-slate-700/50 text-[#F3F6FC] border-[#2A3344]',
};

const CompaniesPage = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [companies, setCompanies] = useState<CompanyDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [showCodeModal, setShowCodeModal] = useState<CompanyDto | null>(null);
  const [newCode, setNewCode] = useState('');
  const [savingCode, setSavingCode] = useState(false);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const copyTimerRef = React.useRef<number | null>(null);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const data: any = await companyApi.list();
        if (mounted) setCompanies(Array.isArray(data) ? data : (Array.isArray(data?.data) ? data.data : []));
      } catch (e) {
        if (mounted) setError(e instanceof Error ? e.message : 'Gagal memuat perusahaan.');
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => { mounted = false; };
  }, []);

  if (user?.role !== 'PLATFORM_OWNER' && user?.role !== 'COMPANY_ADMIN') {
    return <Navigate to="/" replace />;
  }

  const filtered = companies.filter((c) =>
    c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.code.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const totalUsers = companies.reduce((sum, c) => sum + (c.employeeCount || 0), 0);
  const activeCompanies = companies.filter((c) => c.status === 'ACTIVE').length;

  const handleStatusChange = async (id: string, status: string) => {
    try {
      await companyApi.changeStatus(id, status);
      setCompanies((prev) => prev.map((c) => c.id === id ? { ...c, status: status as any } : c));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Gagal mengubah status.');
    }
  };

  const handleCodeChange = async () => {
    if (!showCodeModal || !newCode.trim()) return;
    const upper = newCode.toUpperCase();
    if (upper.length < 6) { alert('Kode minimal 6 karakter.'); return; }
    if (!/^[A-Z0-9]{6,20}$/.test(upper)) { alert('Format kode tidak valid. Gunakan huruf dan angka saja, tanpa spasi.'); return; }
    setSavingCode(true);
    try {
      await companyApi.changeCode(showCodeModal.id, upper);
      alert('Kode perusahaan berhasil diganti.');
      setShowCodeModal(null);
      setNewCode('');
    } catch (e) {
      alert(e instanceof Error ? e.message : 'Gagal mengganti kode.');
    } finally {
      setSavingCode(false);
    }
  };

  const onCodeInput = (value: string) => {
    const cleaned = value.toUpperCase().replace(/[^A-Z0-9]/g, '');
    setNewCode(cleaned);
  };

  const copyCode = (code: string) => {
    copyToClipboard(code);
    if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
    setCopiedCode(code);
    copyTimerRef.current = window.setTimeout(() => setCopiedCode(null), 5000);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#F3F6FC]">Manajemen Perusahaan</h1>
          <p className="text-sm text-[#A5B0C3] mt-1">Kelola semua perusahaan yang terdaftar di platform.</p>
        </div>
        <button
          onClick={() => navigate('/dashboard')}
          className="flex items-center px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors text-sm font-medium"
        >
          <BarChart3 className="h-4 w-4 mr-2" /> Dashboard
        </button>
      </div>

      {error && (
        <div className="bg-red-900/20 border border-red-800 text-red-300 text-sm rounded-lg p-4">{error}</div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="bg-[#151A24] rounded-xl border border-[#2A3344] p-5">
          <p className="text-xs font-semibold text-[#A5B0C3] uppercase">Total Perusahaan</p>
          <p className="text-2xl font-bold text-[#F3F6FC] mt-1">{companies.length}</p>
        </div>
        <div className="bg-[#151A24] rounded-xl border border-[#2A3344] p-5">
          <p className="text-xs font-semibold text-[#A5B0C3] uppercase">Perusahaan Aktif</p>
          <p className="text-2xl font-bold text-emerald-400 mt-1">{activeCompanies}</p>
        </div>
        <div className="bg-[#151A24] rounded-xl border border-[#2A3344] p-5">
          <p className="text-xs font-semibold text-[#A5B0C3] uppercase">Total Pengguna</p>
          <p className="text-2xl font-bold text-[#F3F6FC] mt-1">{totalUsers}</p>
        </div>
        <div className="bg-[#151A24] rounded-xl border border-[#2A3344] p-5">
          <p className="text-xs font-semibold text-[#A5B0C3] uppercase">Total Tugas</p>
          <p className="text-2xl font-bold text-[#F3F6FC] mt-1">
            {companies.reduce((sum, c) => sum + (c.taskCount || 0), 0)}
          </p>
        </div>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#A5B0C3]" />
        <input
          type="text"
          placeholder="Cari perusahaan..."
          className="w-full pl-9 pr-4 py-2 bg-[#151A24] border border-[#2A3344] rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 text-sm text-[#F3F6FC] placeholder-slate-400"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>

      {loading ? (
        <LoadingSpinner label="Memuat perusahaan..." />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<LayoutDashboard className="h-10 w-10 text-[#6B7B8C]" />}
          title="Tidak ada perusahaan ditemukan"
          description="Belum ada perusahaan yang terdaftar di platform ini."
        />
      ) : (
        <div className="bg-[#151A24] rounded-xl border border-[#2A3344] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-[#10141D] border-b border-[#2A3344]">
                <tr>
                  <th className="px-6 py-4 text-xs font-semibold text-[#A5B0C3] uppercase tracking-wider">Perusahaan</th>
                  <th className="px-6 py-4 text-xs font-semibold text-[#A5B0C3] uppercase tracking-wider">Kode</th>
                  <th className="px-6 py-4 text-xs font-semibold text-[#A5B0C3] uppercase tracking-wider">Status</th>
                  <th className="px-6 py-4 text-xs font-semibold text-[#A5B0C3] uppercase tracking-wider">Pengguna</th>
                  <th className="px-6 py-4 text-xs font-semibold text-[#A5B0C3] uppercase tracking-wider text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-700">
                {filtered.map((c) => (
                  <tr key={c.id} className="hover:bg-[#10141D]/30 transition-colors glow-hover">
                    <td className="px-6 py-4">
                      <div className="flex items-center">
                        <div className="w-8 h-8 rounded-lg bg-primary-600/20 flex items-center justify-center text-primary-400 font-bold mr-3">
                          {c.name.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <p className="text-sm font-medium text-[#F3F6FC]">{c.name}</p>
                          <p className="text-xs text-[#A5B0C3]">{c.timezone || 'UTC'}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <code className="text-sm text-[#F3F6FC] font-mono bg-[#10141D] px-2 py-1 rounded">{c.code}</code>
                        <button
                          onClick={() => copyCode(c.code)}
                          className="p-1 text-[#A5B0C3] hover:text-slate-200 rounded transition-colors"
                          title="Salin kode"
                        >
                          {c.code === copiedCode ? <Check size={14} className="text-emerald-400" /> : <Copy size={14} />}
                        </button>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex px-2.5 py-1 rounded-full text-xs font-medium border ${statusColors[c.status] || statusColors.ACTIVE}`}>
                        {statusLabels[c.status] || c.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-[#F3F6FC]">
                      {c.employeeCount || 0}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        {c.status === 'ACTIVE' ? (
                          <button
                            onClick={() => handleStatusChange(c.id, 'SUSPENDED')}
                            className="p-1.5 text-[#A5B0C3] hover:text-amber-400 hover:bg-slate-700 rounded transition-colors"
                            title="Suspensi"
                          >
                            <PauseCircle size={18} />
                          </button>
                        ) : (
                          <button
                            onClick={() => handleStatusChange(c.id, 'ACTIVE')}
                            className="p-1.5 text-[#A5B0C3] hover:text-emerald-400 hover:bg-slate-700 rounded transition-colors"
                            title="Aktifkan"
                          >
                            <PlayCircle size={18} />
                          </button>
                        )}
                        <button
                          onClick={() => { setShowCodeModal(c); setNewCode(''); }}
                          className="p-1.5 text-[#A5B0C3] hover:text-primary-400 hover:bg-slate-700 rounded transition-colors"
                          title="Ganti kode"
                        >
                          <Edit3 size={18} />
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

      {/* Change Company Code Modal */}
      {showCodeModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-[#151A24] rounded-xl border border-[#2A3344] p-6 w-full max-w-md">
            <h3 className="text-lg font-bold text-[#F3F6FC] mb-4">
              Ganti Kode Perusahaan — {showCodeModal.name}
            </h3>
            <p className="text-sm text-[#A5B0C3] mb-4">
              Kode baru akan langsung berlaku untuk pendaftaran karyawan baru. Kode lama tidak lagi valid.
            </p>
            <input
              type="text"
              placeholder="Kode baru (min 6 karakter, huruf/angka)"
              className="w-full px-3 py-2 bg-[#10141D] border border-[#2A3344] rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 text-sm text-[#F3F6FC] placeholder-slate-400 uppercase"
              value={newCode}
              onChange={(e) => onCodeInput(e.target.value)}
            />
            <div className="flex justify-end gap-3 mt-6">
              <button
                onClick={() => setShowCodeModal(null)}
                className="px-4 py-2 text-sm font-medium text-[#F3F6FC] hover:bg-slate-700 rounded-lg transition-colors"
              >
                Batal
              </button>
              <button
                onClick={handleCodeChange}
                disabled={savingCode}
                className="px-4 py-2 bg-primary-600 text-white text-sm font-medium rounded-lg hover:bg-primary-700 transition-colors disabled:opacity-50 flex items-center"
              >
                {savingCode && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
                Simpan
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CompaniesPage;

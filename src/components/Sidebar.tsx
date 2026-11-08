import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, CheckSquare, FileText, Bell, Users, LogOut, Menu, X, ChevronRight, PanelLeftClose, PanelLeft, Pencil, Check
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { cn } from '../lib/cn';
import { companyApi } from '../services/api';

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

const roleLabels: Record<string, string> = {
  PLATFORM_OWNER: 'Platform Owner',
  COMPANY_ADMIN: 'Admin Perusahaan',
  EMPLOYEE: 'Karyawan',
};

const menuItems = [
  { name: 'Dashboard', path: '/', icon: LayoutDashboard, roles: ['PLATFORM_OWNER', 'COMPANY_ADMIN', 'EMPLOYEE'] },
  { name: 'Tugas', path: '/tasks', icon: CheckSquare, roles: ['PLATFORM_OWNER', 'COMPANY_ADMIN', 'EMPLOYEE'] },
  { name: 'Laporan', path: '/reports', icon: FileText, roles: ['PLATFORM_OWNER', 'COMPANY_ADMIN', 'EMPLOYEE'] },
  { name: 'Pengingat', path: '/reminders', icon: Bell, roles: ['PLATFORM_OWNER', 'COMPANY_ADMIN', 'EMPLOYEE'] },
  { name: 'Pengguna', path: '/users', icon: Users, roles: ['PLATFORM_OWNER', 'COMPANY_ADMIN', 'EMPLOYEE'] },
  { name: 'Perusahaan', path: '/companies', icon: LayoutDashboard, roles: ['PLATFORM_OWNER', 'COMPANY_ADMIN'] },
];

const Sidebar = ({ collapsed, onToggle }: { collapsed: boolean; onToggle: () => void }) => {
  const { user, company, logout, updateCompanyCode } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);
  const [editingCode, setEditingCode] = useState(false);
  const [sidebarCode, setSidebarCode] = useState('');
  const [savingCode, setSavingCode] = useState(false);
  const [copied, setCopied] = useState(false);
  const copyTimerRef = React.useRef<number | null>(null);

  const startEditCode = () => {
    if (!company?.code) return;
    setSidebarCode(company.code);
    setEditingCode(true);
  };

  const cancelEditCode = () => {
    setEditingCode(false);
    setSidebarCode('');
  };

  const saveSidebarCode = async () => {
    if (!company?.id || !sidebarCode.trim()) return;
    const upper = sidebarCode.toUpperCase();
    if (!/^[A-Z0-9]{6,20}$/.test(upper)) {
      alert('Format kode tidak valid. Gunakan 6-20 huruf/angka.');
      return;
    }
    setSavingCode(true);
    try {
      await companyApi.changeCode(company.id, upper);
      updateCompanyCode(upper);
      setEditingCode(false);
      setSidebarCode('');
    } catch (e) {
      alert(e instanceof Error ? e.message : 'Gagal mengganti kode.');
    } finally {
      setSavingCode(false);
    }
  };

  const handleCopyCode = () => {
    if (!company?.code) return;
    if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
    copyToClipboard(company.code);
    setCopied(true);
    copyTimerRef.current = window.setTimeout(() => setCopied(false), 5000);
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <>
      {/* Mobile toggle */}
      <button
        className="fixed top-4 left-4 z-50 p-2 bg-[#10141D] text-white rounded-lg lg:hidden shadow-lg hover:bg-[#151A24] transition-colors"
        onClick={() => setIsOpen(!isOpen)}
        aria-label="Toggle menu"
      >
        {isOpen ? <X size={20} /> : <Menu size={20} />}
      </button>

      {/* Mobile overlay */}
      {isOpen && (
        <div className="fixed inset-0 bg-[#10141D]/50 z-30 lg:hidden backdrop-blur-sm" onClick={() => setIsOpen(false)} />
      )}

      {/* Sidebar */}
      <aside className={cn(
        "fixed inset-y-0 left-0 z-40 bg-[#10141D] border-r border-slate-800 transition-all duration-300 ease-out flex flex-col",
        collapsed ? "w-20" : "w-64",
        "lg:translate-x-0",
        isOpen ? "translate-x-0" : "-translate-x-full"
      )}>
        {/* Logo */}
        <div className="flex items-center h-16 px-4 border-b border-slate-800">
          <div className="flex items-center space-x-2 w-full">
            <div className="w-8 h-8 bg-primary-600 rounded-lg flex items-center justify-center flex-shrink-0">
              <svg className="h-5 w-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
              </svg>
            </div>
            {!collapsed && (
              <span className="text-lg font-bold text-white tracking-tight whitespace-nowrap">TaskManager</span>
            )}
          </div>
        </div>

        {/* User profile */}
        <div className={cn("p-4 border-b border-slate-800", collapsed && "flex justify-center")}>
          <div className={cn("flex items-center", collapsed && "justify-center")}>
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary-500 to-indigo-500 flex items-center justify-center text-white font-semibold text-sm shadow-lg flex-shrink-0">
              {user?.name?.charAt(0).toUpperCase()}
            </div>
            {!collapsed && (
              <div className="ml-3 min-w-0">
                <p className="text-sm font-semibold text-[#F3F6FC] truncate">{user?.name}</p>
                <p className="text-xs text-[#A5B0C3]">{roleLabels[user?.role || ''] || user?.role}</p>
                {company?.code && (
                  <div className="mt-1.5">
                    {editingCode ? (
                      <div className="flex items-center gap-1">
                        <input
                          type="text"
                          value={sidebarCode}
                          onChange={(e) => setSidebarCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
                          className="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold bg-[#10141D] border border-amber-500/40 text-amber-300 w-28 focus:outline-none focus:ring-1 focus:ring-amber-500 uppercase"
                          autoFocus
                        />
                        <button
                          onClick={saveSidebarCode}
                          disabled={savingCode}
                          className="text-[10px] text-emerald-400 hover:text-emerald-300 disabled:opacity-50"
                          title="Simpan"
                        >
                          {savingCode ? '...' : '✓'}
                        </button>
                        <button
                          onClick={cancelEditCode}
                          className="text-[10px] text-red-400 hover:text-red-300"
                          title="Batal"
                        >
                          ✕
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center">
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-mono font-bold bg-amber-500/15 text-amber-300 border border-amber-500/20 select-all">
                          KODE: {company.code}
                        </span>
                        {user?.role === 'COMPANY_ADMIN' && (
                          <>
                            <button
                              onClick={handleCopyCode}
                              className="ml-1 p-0.5 text-amber-300/60 hover:text-amber-300 hover:bg-amber-500/10 rounded transition-colors"
                              title="Salin kode"
                              aria-label="Salin kode perusahaan"
                            >
                              {copied ? <Check className="w-3 h-3 text-emerald-400" /> : (
                                <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                  <rect x="9" y="9" width="13" height="13" rx="2" />
                                  <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                                </svg>
                              )}
                            </button>
                            <button
                              onClick={startEditCode}
                              className="ml-0.5 p-0.5 text-amber-300/60 hover:text-amber-300 hover:bg-amber-500/10 rounded transition-colors"
                              title="Ganti kode"
                              aria-label="Ganti kode perusahaan"
                            >
                              <Pencil className="w-3 h-3" />
                            </button>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto py-4 space-y-1 px-3">
          {menuItems.filter(item => item.roles.includes(user?.role || '')).map((item) => {
            const isActive = location.pathname === item.path;
            return (
              <Link
                key={item.path}
                to={item.path}
                onClick={() => setIsOpen(false)}
                className={cn(
                  "group flex items-center rounded-lg transition-all duration-200 glow-hover glow-focus",
                  collapsed ? "px-3 py-2.5 justify-center" : "px-3 py-2.5",
                  isActive
                    ? "bg-primary-600/10 text-primary-400"
                    : "text-[#A5B0C3] hover:bg-[#151A24] hover:text-[#F3F6FC]"
                )}
                title={collapsed ? item.name : undefined}
              >
                <span className={cn(
                  "flex items-center justify-center rounded-lg transition-colors",
                  collapsed ? "w-8 h-8" : "w-8 h-8 mr-3",
                  isActive ? "bg-primary-600/20 text-primary-400" : "bg-[#151A24] text-[#6B7B8C] group-hover:bg-slate-700"
                )}>
                  <item.icon size={18} />
                </span>
                {!collapsed && (
                  <>
                    <span className="text-sm font-medium">{item.name}</span>
                    {isActive && <ChevronRight className="ml-auto h-4 w-4 text-primary-400" />}
                  </>
                )}
              </Link>
            );
          })}
        </nav>

        {/* Bottom actions */}
        <div className="p-3 border-t border-slate-800 space-y-1">
          {/* Collapse toggle - desktop only */}
          <button
            onClick={onToggle}
            className="hidden lg:flex items-center w-full px-3 py-2.5 text-sm font-medium text-[#A5B0C3] rounded-lg hover:bg-[#151A24] hover:text-[#F3F6FC] transition-colors"
            title={collapsed ? 'Buka sidebar' : 'Tutup sidebar'}
          >
            <span className="flex items-center justify-center w-8 h-8 rounded-lg bg-[#151A24] text-[#6B7B8C]">
              {collapsed ? <PanelLeft size={18} /> : <PanelLeftClose size={18} />}
            </span>
            {!collapsed && <span className="ml-3">Tutup Sidebar</span>}
          </button>

          {/* Logout */}
          <button
            onClick={handleLogout}
            className={cn(
              "flex items-center rounded-lg text-[#A5B0C3] hover:bg-red-600/10 hover:text-red-400 transition-colors",
              collapsed ? "px-3 py-2.5 justify-center" : "px-3 py-2.5"
            )}
            title="Keluar"
          >
            <span className="flex items-center justify-center w-8 h-8 rounded-lg bg-[#151A24] text-[#6B7B8C]">
              <LogOut size={18} />
            </span>
            {!collapsed && <span className="ml-3 text-sm font-medium">Keluar</span>}
          </button>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;

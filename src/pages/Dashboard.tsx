import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CheckCircle2, Clock, AlertCircle, Calendar,
  FileText, Bell, CheckSquare, ArrowRight,
  Inbox, LayoutDashboard, Plus, Users,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { taskApi, reportApi, reminderApi, companyApi } from '../services/api';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';

const StatCard = ({ title, value, icon: Icon, accent, helper }: {
  title: string;
  value: number | string;
  icon: React.ElementType;
  accent: string;
  helper?: string;
}) => (
  <div className="bg-[#151A24] rounded-xl border border-[#2A3344] p-5 shadow-sm glow-hover glow-focus">
    <div className="flex items-center justify-between">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-[#A5B0C3]">{title}</p>
        <h3 className="text-2xl font-bold text-[#F3F6FC] mt-1">{value}</h3>
        {helper && <p className="text-xs text-[#6B7B8C] mt-1">{helper}</p>}
      </div>
      <div className={`p-2.5 rounded-lg ${accent}`}>
        <Icon className="h-5 w-5 text-white" />
      </div>
    </div>
  </div>
);

const Dashboard = () => {
  const { user, company } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [tasks, setTasks] = useState<any[]>([]);
  const [reports, setReports] = useState<any[]>([]);
  const [reminders, setReminders] = useState<any[]>([]);
  const [companyStats, setCompanyStats] = useState<any>(null);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const taskRes = await taskApi.list();
        const reportRes = await reportApi.list();
        const reminderRes = await reminderApi.list();
        if (!mounted) return;

        // Normalize to arrays (backend may return paginated object or array)
        const norm = (r: any): any[] => Array.isArray(r) ? r : (Array.isArray(r?.data) ? r.data : []);
        setTasks(norm(taskRes));
        setReports(norm(reportRes));
        setReminders(norm(reminderRes));

        // Platform owner gets company stats
        if (user?.role === 'PLATFORM_OWNER') {
          const stats = await companyApi.getStats();
          setCompanyStats(stats);
        }
      } catch (e) {
        if (mounted) {
          setError(e instanceof Error ? e.message : 'Gagal memuat data dashboard.');
        }
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => { mounted = false; };
  }, []);

  // For employees: compute assignment-based stats
  const myAssignments = tasks.flatMap(t => t.assignments || []).filter((a: any) => a.userId === user?.id);
  const myCompleted = myAssignments.filter((a: any) => a.status === 'COMPLETED').length;
  const myInProgress = myAssignments.filter((a: any) => a.status === 'IN_PROGRESS').length;
  const myTodo = myAssignments.filter((a: any) => a.status === 'TODO').length;

  // For admins/companies: compute from all tasks
  const total = tasks.length;
  const completed = tasks.filter((t) => t.status === 'COMPLETED').length;
  const inProgress = tasks.filter((t) => t.status === 'IN_PROGRESS').length;
  const overdue = tasks.filter((t) => t.status !== 'COMPLETED' && t.deadline && new Date(t.deadline) < new Date()).length;

  const upcoming = [...tasks]
    .filter((t) => t.status !== 'COMPLETED')
    .sort((a, b) => (new Date(a.deadline).getTime() - new Date(b.deadline).getTime()))
    .slice(0, 4);

  if (loading) return <LoadingSpinner label="Memuat dashboard..." full />;
  if (error) {
    return (
      <div className="bg-red-900/20 border border-red-800 text-red-300 text-sm rounded-lg p-4">
        {error}
      </div>
    );
  }

  const isEmployee = user?.role === 'EMPLOYEE';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-[#151A24] rounded-xl border border-[#2A3344] p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-[#F3F6FC]">
              Halo, {user?.name || 'Pengguna'}!
            </h1>
            <p className="text-sm text-[#A5B0C3] mt-1">
              {company && `Perusahaan: ${company.name}`}
              {!company && 'Berikut ringkasan tugas dan aktivitas Anda hari ini.'}
            </p>
          </div>
          <div className="flex items-center space-x-2 bg-[#10141D] px-3 py-2 rounded-lg border border-[#2A3344] text-xs sm:text-sm font-medium text-[#F3F6FC]">
            <Calendar className="h-4 w-4 text-[#6B7B8C]" />
            <span>{new Date().toLocaleDateString('id-ID', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</span>
          </div>
        </div>
      </div>

      {/* Platform Owner Stats */}
      {user?.role === 'PLATFORM_OWNER' && companyStats && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard title="Total Perusahaan" value={companyStats.totalCompanies} icon={LayoutDashboard} accent="bg-primary-600" helper="Terdaftar di platform" />
          <StatCard title="Total Pengguna" value={companyStats.totalUsers} icon={Users} accent="bg-indigo-600" helper="Semua perusahaan" />
          <StatCard title="Total Tugas" value={companyStats.totalTasks} icon={CheckSquare} accent="bg-blue-600" helper="Platform-wide" />
          <StatCard title="Total Laporan" value={companyStats.totalReports} icon={FileText} accent="bg-purple-600" helper="Semua laporan" />
        </div>
      )}

      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {isEmployee ? (
          <>
            <StatCard title="Tugas Saya" value={myAssignments.length} icon={CheckSquare} accent="bg-primary-600" helper="Total ditugaskan" />
            <StatCard title="Belum Dimulai" value={myTodo} icon={Clock} accent="bg-slate-600" helper="To do" />
            <StatCard title="Sedang Dikerjakan" value={myInProgress} icon={Clock} accent="bg-amber-500" helper="Dalam proses" />
            <StatCard title="Selesai" value={myCompleted} icon={CheckCircle2} accent="bg-emerald-600" helper="Sudah selesai" />
          </>
        ) : (
          <>
            <StatCard title="Total Tugas" value={total} icon={LayoutDashboard} accent="bg-primary-600" helper="Semua tugas" />
            <StatCard title="Tugas Selesai" value={completed} icon={CheckCircle2} accent="bg-emerald-600" helper="Sudah selesai" />
            <StatCard title="Sedang Berjalan" value={inProgress} icon={Clock} accent="bg-amber-500" helper="Dalam proses" />
            <StatCard title="Melewati Deadline" value={overdue} icon={AlertCircle} accent="bg-red-500" helper="Perlu perhatian" />
          </>
        )}
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Tasks / Assignments */}
        <div className="lg:col-span-2 bg-[#151A24] rounded-xl border border-[#2A3344] shadow-sm overflow-hidden">
          <div className="p-5 border-b border-[#2A3344] flex items-center justify-between">
            <h2 className="font-bold text-[#F3F6FC]">
              {isEmployee ? 'Tugas Saya' : 'Tugas Terbaru'}
            </h2>
            <button
              onClick={() => navigate('/tasks')}
              className="text-sm text-primary-400 font-medium hover:text-primary-300 inline-flex items-center"
            >
              Lihat Semua <ArrowRight className="h-3.5 w-3.5 ml-1" />
            </button>
          </div>
          <div className="divide-y divide-slate-700">
            {tasks.length === 0 ? (
              <div className="p-6">
                <EmptyState
                  icon={<Inbox className="h-10 w-10 text-[#6B7B8C]" />}
                  title="Belum ada tugas"
                  description="Mulai dengan membuat tugas pertama Anda."
                  action={
                    <button
                      onClick={() => navigate('/tasks')}
                      className="mt-2 inline-flex items-center px-3 py-2 bg-primary-600 text-white text-sm font-medium rounded-lg hover:bg-primary-700"
                    >
                      <CheckSquare className="h-4 w-4 mr-2" /> Buat Tugas
                    </button>
                  }
                />
              </div>
            ) : tasks.slice(0, 5).map((task) => (
              <div key={task.id} className="p-4 hover:bg-[#10141D]/30 transition-colors flex items-center justify-between">
                <div className="flex items-center space-x-3 min-w-0">
                  <div className={`mt-0.5 flex-shrink-0 w-2 h-2 rounded-full ${
                    task.priority === 'HIGH' ? 'bg-red-500' : task.priority === 'MEDIUM' ? 'bg-amber-500' : 'bg-blue-500'
                  }`} />
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#F3F6FC] truncate">{task.title}</p>
                    <p className="text-xs text-[#A5B0C3] truncate">
                      Deadline: {task.deadline ? new Date(task.deadline).toLocaleDateString('id-ID') : '-'}
                    </p>
                    {task.assignments && task.assignments.length > 0 && (
                      <p className="text-xs text-[#6B7B8C] truncate">
                        {task.assignments.length}x ditugaskan
                      </p>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`hidden sm:inline-flex px-2.5 py-1 rounded-full text-xs font-medium ${
                    task.status === 'COMPLETED' ? 'bg-emerald-900/30 text-emerald-300 border border-emerald-800'
                    : task.status === 'IN_PROGRESS' ? 'bg-amber-900/30 text-amber-300 border border-amber-800'
                    : 'bg-slate-700 text-[#F3F6FC] border border-[#2A3344]'
                  }`}>
                    {task.status.replace('_', ' ')}
                  </span>
                  <button
                    onClick={() => navigate('/tasks')}
                    className="p-1 text-[#A5B0C3] hover:text-primary-400 rounded hover:bg-slate-700 transition-colors"
                    title="Lihat detail"
                  >
                    <ArrowRight size={16} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Reminders */}
        <div className="bg-[#151A24] rounded-xl border border-[#2A3344] shadow-sm overflow-hidden">
          <div className="p-5 border-b border-[#2A3344] flex items-center justify-between">
            <h2 className="font-bold text-[#F3F6FC]">Pengingat</h2>
            <button
              onClick={() => navigate('/reminders')}
              className="text-sm text-primary-400 font-medium hover:text-primary-300 inline-flex items-center"
            >
              Lihat Semua <ArrowRight className="h-3.5 w-3.5 ml-1" />
            </button>
          </div>
          <div className="p-4 space-y-3">
            {reminders.length === 0 ? (
              <div className="text-center text-[#A5B0C3] text-sm py-6">Belum ada pengingat.</div>
            ) : reminders.slice(0, 4).map((reminder: any) => {
              const isOverdue = new Date(reminder.remindAt) < new Date() && !reminder.isRead;
              return (
                <div
                  key={reminder.id}
                  className={`flex items-start space-x-3 p-3 rounded-lg border ${
                    reminder.isRead ? 'bg-[#10141D] border-[#2A3344]' : isOverdue ? 'bg-red-900/20 border-red-800' : 'bg-primary-900/20 border-primary-800'
                  }`}
                >
                  <div className={`mt-0.5 p-1.5 rounded-md ${
                    reminder.isRead ? 'bg-slate-700 text-[#A5B0C3]' : isOverdue ? 'bg-red-500/20 text-red-400' : 'bg-primary-500/20 text-primary-400'
                  }`}>
                    <Bell className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#F3F6FC] truncate">{reminder.title}</p>
                    <p className="text-xs text-[#A5B0C3] truncate">{reminder.message}</p>
                    <p className="text-xs text-[#6B7B8C] mt-1">
                      {new Date(reminder.remindAt).toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="bg-[#151A24] rounded-xl border border-[#2A3344] shadow-sm p-5">
        <h2 className="font-bold text-[#F3F6FC] mb-4">Tindakan Cepat</h2>
        <div className="flex flex-wrap gap-3">
          <button
            onClick={() => navigate('/tasks')}
            className="flex items-center px-4 py-2.5 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors shadow-sm text-sm font-medium"
          >
            <Plus className="h-4 w-4 mr-2" /> Tambah Tugas
          </button>
          <button
            onClick={() => navigate('/reports')}
            className="flex items-center px-4 py-2.5 bg-[#10141D] border border-[#2A3344] text-slate-200 rounded-lg hover:bg-slate-700 transition-colors text-sm font-medium"
          >
            <FileText className="h-4 w-4 mr-2" /> Buat Laporan
          </button>
          <button
            onClick={() => navigate('/reminders')}
            className="flex items-center px-4 py-2.5 bg-[#10141D] border border-[#2A3344] text-slate-200 rounded-lg hover:bg-slate-700 transition-colors text-sm font-medium"
          >
            <Bell className="h-4 w-4 mr-2" /> Tambah Pengingat
          </button>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;

import axios from 'axios';

const API_URL = (import.meta as any).env?.VITE_API_URL || '';

const http = axios.create({
  baseURL: API_URL + '/api',
  timeout: 10000,
  withCredentials: true,
});

http.interceptors.request.use((config) => {
  try {
    const saved = localStorage.getItem('auth');
    if (saved) {
      const token = JSON.parse(saved).token;
      if (token) config.headers.Authorization = `Bearer ${token}`;
    }
  } catch {}
  return config;
});

http.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error?.response?.status === 401 && !error.config?.url?.includes('/auth/login')) {
      try {
        localStorage.removeItem('auth');
      } catch {}
      if (typeof window !== 'undefined' && window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);


function unwrap(err: any): Error {
  if (err?.code === 'ECONNABORTED' || err?.code === 'ABORT_ERR') {
    return new Error('Permintaan melebihi batas waktu. Coba muat ulang halaman.');
  }
  const msg = err?.response?.data?.message || err?.message || 'Terjadi kesalahan.';
  return new Error(msg);
}

// Normalize an API list response to an array regardless of shape ({data:[...]} | [...] | null)
function asArray<T>(res: T | T[] | { data?: T[] } | null | undefined): T[] {
  if (Array.isArray(res)) return res;
  if (res && typeof res === 'object' && Array.isArray((res as any).data)) return (res as any).data;
  return [];
}

// ---- Auth ----
export interface AuthResponse {
  user: { id: string; name: string; username: string; email: string; role: string; createdAt: string };
  token: string;
  company?: { id: string; name: string; code?: string };
}

export const authApi = {
  async login(identifier: string, password: string): Promise<AuthResponse> {
    try {
      const { data } = await http.post('/auth/login', { identifier, password });
      return data;
    } catch (e) { throw unwrap(e); }
  },
  async registerCompany(data: { adminName: string; email: string; password: string; companyName: string }): Promise<AuthResponse> {
    try {
      const { data: res } = await http.post('/auth/register-company', data);
      return res;
    } catch (e) { throw unwrap(e); }
  },
  async registerEmployee(data: { companyCode: string; name: string; email: string; password: string }): Promise<AuthResponse> {
    try {
      const { data: res } = await http.post('/auth/register-employee', data);
      return res;
    } catch (e) { throw unwrap(e); }
  },
  async validateCompanyCode(code: string): Promise<{ companyId: string; companyName: string }> {
    try {
      const { data } = await http.post('/auth/validate-company-code', { companyCode: code });
      return data;
    } catch (e) { throw unwrap(e); }
  },
  async forgotPassword(email: string): Promise<{ message: string; developmentToken?: string }> {
    try {
      const { data } = await http.post('/auth/forgot-password', { email });
      return data;
    } catch (e) { throw unwrap(e); }
  },
  async resetPassword(token: string, password: string): Promise<{ message: string }> {
    try {
      const { data } = await http.post('/auth/reset-password', { token, password });
      return data;
    } catch (e) { throw unwrap(e); }
  },
  async logout(): Promise<void> {
    try { await http.post('/auth/logout'); } catch {}
  },
};

// ---- Tasks ----
export interface TaskDto {
  id: string;
  title: string;
  description: string;
  deadline: string;
  status: 'TODO' | 'IN_PROGRESS' | 'COMPLETED';
  priority: 'LOW' | 'MEDIUM' | 'HIGH';
  companyId?: string;
  createdBy: string;
  createdAt: string;
  updatedAt?: string | null;
  assignments: TaskAssignmentDto[];
}

export interface TaskAssignmentDto {
  id: string;
  taskId: string;
  userId: string;
  name?: string;
  email?: string;
  status: 'TODO' | 'IN_PROGRESS' | 'COMPLETED';
  progress: number;
  assignedAt: string;
  completedAt?: string | null;
  updatedAt?: string | null;
}

export interface TaskListDto {
  data: TaskDto[];
  total: number;
  page: number;
  limit: number;
}

export const taskApi = {
  async list(params?: Record<string, string>): Promise<TaskListDto> {
    try {
      const qs = new URLSearchParams(params as Record<string, string>).toString();
      const { data } = await http.get(`/tasks${qs ? `?${qs}` : ''}`);
      return data;
    } catch (e) { throw unwrap(e); }
  },
  async get(taskId: string): Promise<TaskDto> {
    try {
      const { data } = await http.get(`/tasks/${taskId}`);
      return data;
    } catch (e) { throw unwrap(e); }
  },
  async create(data: {
    title: string;
    description?: string;
    deadline?: string | null;
    status?: 'TODO' | 'IN_PROGRESS' | 'COMPLETED';
    priority?: 'LOW' | 'MEDIUM' | 'HIGH';
    assignees?: string[];
    assignedToAll?: boolean;
  }): Promise<TaskDto> {
    try {
      const { data: res } = await http.post('/tasks', data);
      return res;
    } catch (e) { throw unwrap(e); }
  },
  async update(taskId: string, data: {
    title?: string;
    description?: string;
    deadline?: string | null;
    status?: 'TODO' | 'IN_PROGRESS' | 'COMPLETED';
    priority?: 'LOW' | 'MEDIUM' | 'HIGH';
  }): Promise<TaskDto> {
    try {
      const { data: res } = await http.put(`/tasks/${taskId}`, data);
      return res;
    } catch (e) { throw unwrap(e); }
  },
  async updateAssignment(taskId: string, assignmentId: string, data: {
    status?: 'TODO' | 'IN_PROGRESS' | 'COMPLETED';
    progress?: number;
  }): Promise<any> {
    try {
      const { data: res } = await http.put(`/tasks/${taskId}/assignments/${assignmentId}`, data);
      return res;
    } catch (e) { throw unwrap(e); }
  },
  async reassign(taskId: string, data: { assignees?: string[]; assignedToAll?: boolean }): Promise<any> {
    try {
      const { data: res } = await http.put(`/tasks/${taskId}/assignees`, data);
      return res;
    } catch (e) { throw unwrap(e); }
  },
  async remove(taskId: string): Promise<void> {
    try { await http.delete(`/tasks/${taskId}`); }
    catch (e) { throw unwrap(e); }
  },
  async listMyAssignments(): Promise<any[]> {
    try {
      const { data } = await http.get('/tasks/mine/assignments');
      return data;
    } catch (e) { throw unwrap(e); }
  },
};

// ---- Reports ----
export interface ReportDto {
  id: string;
  title: string;
  content: string;
  deadline: string;
  status: 'DRAFT' | 'SUBMITTED' | 'APPROVED';
  taskId: string;
  taskTitle: string;
  createdBy: string;
  createdAt: string;
  fileAttachment?: { name: string; url: string } | null;
}

export const reportApi = {
  async list(): Promise<ReportDto[]> {
    try { const { data } = await http.get('/reports'); return data; }
    catch (e) { throw unwrap(e); }
  },
  async get(id: string): Promise<ReportDto> {
    try { const { data } = await http.get(`/reports/${id}`); return data; }
    catch (e) { throw unwrap(e); }
  },
  async create(data: {
    title: string;
    content?: string;
    deadline?: string | null;
    status?: 'DRAFT' | 'SUBMITTED' | 'APPROVED';
    taskId?: string | null;
    taskTitle?: string;
  }, file?: File): Promise<ReportDto> {
    try {
      if (file) {
        const form = new FormData();
        form.append('title', data.title);
        form.append('content', data.content || '');
        if (data.deadline) form.append('deadline', data.deadline);
        if (data.status) form.append('status', data.status);
        if (data.taskId) form.append('taskId', data.taskId);
        form.append('taskTitle', data.taskTitle || '');
        form.append('file', file);
        const { data: res } = await http.post('/reports', form, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        return res;
      }
      const { data: res } = await http.post('/reports', data); return res;
    }
    catch (e) { throw unwrap(e); }
  },
  async update(id: string, data: Partial<ReportDto>, file?: File): Promise<ReportDto> {
    try {
      if (file) {
        const form = new FormData();
        if (data.title !== undefined) form.append('title', data.title);
        if (data.content !== undefined) form.append('content', data.content);
        if (data.deadline !== undefined) form.append('deadline', data.deadline || '');
        if (data.status !== undefined) form.append('status', data.status);
        if (data.taskId !== undefined) form.append('taskId', data.taskId || '');
        if (data.taskTitle !== undefined) form.append('taskTitle', data.taskTitle || '');
        form.append('file', file);
        const { data: res } = await http.put(`/reports/${id}`, form, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        return res;
      }
      const { data: res } = await http.put(`/reports/${id}`, data); return res;
    }
    catch (e) { throw unwrap(e); }
  },
  async remove(id: string): Promise<void> {
    try { await http.delete(`/reports/${id}`); }
    catch (e) { throw unwrap(e); }
  },
};

// ---- Reminders ----
export interface ReminderDto {
  id: string;
  title: string;
  message: string;
  remindAt: string;
  isRead: boolean;
  status: 'PENDING' | 'DONE';
  taskTitle: string;
  createdAt: string;
}

export const reminderApi = {
  async list(): Promise<ReminderDto[]> {
    try { const { data } = await http.get('/reminders'); return data; }
    catch (e) { throw unwrap(e); }
  },
  async create(data: Omit<ReminderDto, 'id' | 'createdAt'>): Promise<ReminderDto> {
    try { const { data: res } = await http.post('/reminders', data); return res; }
    catch (e) { throw unwrap(e); }
  },
  async update(id: string, data: Partial<ReminderDto>): Promise<ReminderDto> {
    try { const { data: res } = await http.put(`/reminders/${id}`, data); return res; }
    catch (e) { throw unwrap(e); }
  },
  async remove(id: string): Promise<void> {
    try { await http.delete(`/reminders/${id}`); }
    catch (e) { throw unwrap(e); }
  },
};

// ---- Users ----
export interface UserDto {
  id: string;
  name: string;
  username: string;
  email: string;
  role: 'PLATFORM_OWNER' | 'COMPANY_ADMIN' | 'EMPLOYEE';
  isActive: boolean;
  companyId?: string | null;
  companyName?: string;
  createdAt: string;
}

export const userApi = {
  async list(): Promise<UserDto[]> {
    try { const { data } = await http.get('/users'); return data; }
    catch (e) { throw unwrap(e); }
  },
  async update(id: string, data: Partial<UserDto>): Promise<UserDto> {
    try { const { data: res } = await http.put(`/users/${id}`, data); return res; }
    catch (e) { throw unwrap(e); }
  },
  async deactivate(id: string): Promise<{ message: string }> {
    try { const { data } = await http.put(`/users/${id}/deactivate`); return data; }
    catch (e) { throw unwrap(e); }
  },
  async activate(id: string): Promise<{ message: string }> {
    try { const { data } = await http.put(`/users/${id}/activate`); return data; }
    catch (e) { throw unwrap(e); }
  },
  async remove(id: string): Promise<void> {
    try { await http.delete(`/users/${id}`); }
    catch (e) { throw unwrap(e); }
  },
};

// ---- Companies (Platform Owner) ----
export interface CompanyDto {
  id: string;
  name: string;
  code: string;
  status: 'ACTIVE' | 'SUSPENDED' | 'INACTIVE';
  acceptingMembers: boolean;
  timezone: string;
  employeeCount: number;
  taskCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface CompanyStatsDto {
  totalCompanies: number;
  totalUsers: number;
  totalTasks: number;
  totalReports: number;
}

export const companyApi = {
  async list(): Promise<CompanyDto[]> {
    try { const { data } = await http.get('/companies'); return data; }
    catch (e) { throw unwrap(e); }
  },
  async getStats(): Promise<CompanyStatsDto> {
    try {
      const { data } = await http.get('/companies');
      const allCompanies = Array.isArray(data) ? data : (Array.isArray((data as any)?.data) ? (data as any).data : []);
      return {
        totalCompanies: allCompanies.length,
        totalUsers: allCompanies.reduce((sum: number, c: any) => sum + (c.employeeCount || 0), 0),
        totalTasks: allCompanies.reduce((sum: number, c: any) => sum + (c.taskCount || 0), 0),
        totalReports: 0,
      };
    } catch (e) { throw unwrap(e); }
  },
  async get(id: string): Promise<any> {
    try { const { data } = await http.get(`/companies/${id}`); return data; }
    catch (e) { throw unwrap(e); }
  },
  async update(id: string, data: any): Promise<{ message: string }> {
    try { const { data: res } = await http.put(`/companies/${id}`, data); return res; }
    catch (e) { throw unwrap(e); }
  },
  async changeStatus(id: string, status: string): Promise<{ message: string }> {
    try { const { data } = await http.put(`/companies/${id}/status`, { status }); return data; }
    catch (e) { throw unwrap(e); }
  },
  async changeCode(id: string, newCode: string): Promise<{ message: string; newCode: string }> {
    try { const { data } = await http.put(`/companies/${id}/code`, { newCode }); return data; }
    catch (e) { throw unwrap(e); }
  },
  async getMembers(id: string): Promise<any[]> {
    try { const { data } = await http.get(`/companies/${id}/members`); return data; }
    catch (e) { throw unwrap(e); }
  },
};

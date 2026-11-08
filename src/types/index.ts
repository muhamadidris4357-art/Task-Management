export type Role = 'PLATFORM_OWNER' | 'COMPANY_ADMIN' | 'EMPLOYEE';

export interface User {
  id: string;
  name: string;
  username: string;
  email: string;
  role: Role;
  companyId?: string | null;
  isActive?: boolean;
  createdAt: string;
}

export interface Company {
  id: string;
  name: string;
  code: string;
  status?: 'ACTIVE' | 'SUSPENDED' | 'INACTIVE';
  acceptingMembers?: boolean;
  timezone?: string;
  createdAt?: string;
  updatedAt?: string;
}

export type TaskStatus = 'TODO' | 'IN_PROGRESS' | 'COMPLETED';
export type TaskPriority = 'LOW' | 'MEDIUM' | 'HIGH';

export interface TaskAssignment {
  id: string;
  taskId: string;
  userId: string;
  name?: string;
  email?: string;
  status: TaskStatus;
  progress: number;
  assignedAt: string;
  completedAt?: string | null;
  updatedAt?: string | null;
}

export interface Task {
  id: string;
  title: string;
  description: string;
  deadline: string;
  status: TaskStatus;
  priority: TaskPriority;
  companyId?: string;
  createdBy: string;
  createdAt: string;
  updatedAt?: string | null;
  assignees?: { id: string; name: string; email: string }[];
  assignments: TaskAssignment[];
}

export interface Report {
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

export interface Reminder {
  id: string;
  title: string;
  message: string;
  remindAt: string;
  isRead: boolean;
  status: 'PENDING' | 'DONE';
  taskTitle: string;
  createdAt: string;
}

export interface AuthState {
  user: User | null;
  token: string | null;
  company: Company | null;
  isAuthenticated: boolean;
  login: (identifier: string, password: string) => Promise<void>;
  registerCompany: (data: RegisterCompanyData) => Promise<void>;
  registerEmployee: (data: RegisterEmployeeData) => Promise<void>;
  logout: () => void;
  updateCompanyCode: (code: string) => void;
}

export interface RegisterCompanyData {
  adminName: string;
  email: string;
  password: string;
  companyName: string;
}

export interface RegisterEmployeeData {
  companyCode: string;
  name: string;
  email: string;
  password: string;
}

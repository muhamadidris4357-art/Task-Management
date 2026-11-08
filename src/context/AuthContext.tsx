import React, { createContext, useContext, useState, useEffect } from 'react';
import { authApi } from '../services/api';
import type { User, Company, AuthState, RegisterCompanyData, RegisterEmployeeData } from '../types';

const AuthContext = createContext<AuthState | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(() => {
    const saved = localStorage.getItem('auth');
    if (saved) {
      try { return JSON.parse(saved).user; } catch { return null; }
    }
    return null;
  });
  const [token, setToken] = useState<string | null>(() => {
    const saved = localStorage.getItem('auth');
    if (saved) {
      try { return JSON.parse(saved).token; } catch { return null; }
    }
    return null;
  });
  const [company, setCompany] = useState<Company | null>(() => {
    const saved = localStorage.getItem('auth');
    if (saved) {
      try { return JSON.parse(saved).company; } catch { return null; }
    }
    return null;
  });

  useEffect(() => {
    try {
      localStorage.setItem('auth', JSON.stringify({ user, token, company, isAuthenticated: !!user }));
    } catch {}
  }, [user, token, company]);

  const login = async (identifier: string, password: string) => {
    const res = await authApi.login(identifier, password);
    const u: User = {
      id: res.user.id,
      name: res.user.name,
      username: res.user.username,
      email: res.user.email,
      role: res.user.role as User['role'],
      companyId: res.company ? res.company.id : null,
      isActive: true,
      createdAt: res.user.createdAt,
    };
    setUser(u);
    setToken(res.token);
    if (res.company) {
      setCompany({ id: res.company.id, name: res.company.name, code: res.company.code || '' });
    }
  };

  const registerCompany = async (data: RegisterCompanyData) => {
    const res = await authApi.registerCompany(data);
    const u: User = {
      id: res.user.id,
      name: res.user.name,
      username: res.user.username,
      email: res.user.email,
      role: res.user.role as User['role'],
      companyId: res.company ? res.company.id : null,
      isActive: true,
      createdAt: res.user.createdAt,
    };
    setUser(u);
    setToken(res.token);
    if (res.company) {
      setCompany({ id: res.company.id, name: res.company.name, code: res.company.code || '' });
    }
  };

  const registerEmployee = async (data: RegisterEmployeeData) => {
    const res = await authApi.registerEmployee(data);
    const u: User = {
      id: res.user.id,
      name: res.user.name,
      username: res.user.username,
      email: res.user.email,
      role: res.user.role as User['role'],
      companyId: res.company ? res.company.id : null,
      isActive: true,
      createdAt: res.user.createdAt,
    };
    setUser(u);
    setToken(res.token);
    if (res.company) {
      setCompany({ id: res.company.id, name: res.company.name, code: '' });
    }
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    setCompany(null);
    localStorage.removeItem('auth');
    try { authApi.logout(); } catch {}
  };

  const updateCompanyCode = (code: string) => {
    setCompany((prev) => {
      if (!prev) return prev;
      return { ...prev, code };
    });
  };

  return (
    <AuthContext.Provider value={{ user, token, company, isAuthenticated: !!user, login, registerCompany, registerEmployee, logout, updateCompanyCode }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

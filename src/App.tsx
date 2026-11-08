import React, { lazy, Suspense, useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import MainLayout from './layouts/MainLayout';
import LoadingSpinner from './components/LoadingSpinner';
import ErrorBoundary from './components/ErrorBoundary';

const Login = lazy(() => import('./pages/Login'));
const Dashboard = lazy(() => import('./pages/Dashboard'));
const TaskManagement = lazy(() => import('./pages/TaskManagement'));
const ReportManagement = lazy(() => import('./pages/ReportManagement'));
const ReminderManagement = lazy(() => import('./pages/ReminderManagement'));
const UserManagement = lazy(() => import('./pages/UserManagement'));
const CompaniesPage = lazy(() => import('./pages/CompaniesPage'));

const PageLoader = () => <LoadingSpinner label="Memuat halaman..." full />;

function AppContent() {
  const location = useLocation();
  const [resetKey, setResetKey] = useState(0);

  const handleReset = () => {
    setResetKey((k) => k + 1);
  };

  return (
    <ErrorBoundary onReset={handleReset}>
      <Routes>
        <Route path="/login" element={<Suspense fallback={<PageLoader />}><Login /></Suspense>} />
        <Route path="/register-company" element={<Suspense fallback={<PageLoader />}><Login /></Suspense>} />
        <Route path="/register-employee" element={<Suspense fallback={<PageLoader />}><Login /></Suspense>} />
        <Route path="/forgot-password" element={<Suspense fallback={<PageLoader />}><Login /></Suspense>} />

        <Route path="/" element={<MainLayout />}>
          <Route index element={<Suspense fallback={<PageLoader />}><Dashboard /></Suspense>} />
          <Route path="tasks" element={<Suspense fallback={<PageLoader />}><TaskManagement /></Suspense>} />
          <Route path="reports" element={<Suspense fallback={<PageLoader />}><ReportManagement /></Suspense>} />
          <Route path="reminders" element={<Suspense fallback={<PageLoader />}><ReminderManagement /></Suspense>} />
          <Route path="users" element={<Suspense fallback={<PageLoader />}><UserManagement /></Suspense>} />
          <Route path="companies" element={<Suspense fallback={<PageLoader />}><CompaniesPage /></Suspense>} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </ErrorBoundary>
  );
}

function App() {
  return (
    <AuthProvider>
      <Router>
        <AppContent />
      </Router>
    </AuthProvider>
  );
}

export default App;

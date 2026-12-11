import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { MotionConfig } from 'motion/react';
import { AmbientUniverse } from './components/AmbientUniverse.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { AuthProvider, useAuth } from './context/AuthContext.tsx';
import { I18nProvider } from './context/I18nContext.tsx';
import { ThemeProvider } from './context/ThemeContext.tsx';

// Public Pages
import HomePage from './pages/HomePage.tsx';
import AboutPage from './pages/AboutPage.tsx';
import ContactPage from './pages/ContactPage.tsx';
import LoginPage from './pages/LoginPage.tsx';
import RegisterPage from './pages/RegisterPage.tsx';
import ForgotPasswordPage from './pages/ForgotPasswordPage.tsx';

// Marketplaces & Detail Pages
import StudentMarketplacePage from './pages/StudentMarketplacePage.tsx';
import OpportunityDetailsPage from './pages/OpportunityDetailsPage.tsx';
import CompanyMarketplacePage from './pages/CompanyMarketplacePage.tsx';
import StudentProfileDetailsPage from './pages/StudentProfileDetailsPage.tsx';

// Student Dashboard Pages
import {
  CreateSkillPage,
  StudentApplicationsPage,
  StudentDashboardPage,
  StudentProfileEditPage,
  StudentSavedPage,
  StudentSkillsPage,
} from './pages/student/StudentDashboardPages.tsx';

// Company Dashboard Pages
import {
  CompanyApplicationsPage,
  CompanyDashboardPage,
  CompanyOpportunitiesPage,
  CompanyProfileEditPage,
  CompanySavedStudentsPage,
  PublishOpportunityPage,
} from './pages/company/CompanyDashboardPages.tsx';

// Shared Workspace Pages
import MessagesPage from './pages/shared/MessagesPage.tsx';
import NotificationsPage from './pages/shared/NotificationsPage.tsx';
import AccountSettingsPage from './pages/shared/AccountSettingsPage.tsx';
import MyProfilePage from './pages/shared/MyProfilePage.tsx';

// Admin Pages
import {
  AdminCategoriesPage,
  AdminDashboardPage,
  AdminOpportunitiesPage,
  AdminReportsPage,
  AdminUsersPage,
  AdminVerificationPage,
} from './pages/admin/AdminDashboardPages.tsx';

function RequireAuth({
  allowedRoles,
  children,
}: {
  allowedRoles?: Array<'student' | 'company' | 'admin'>;
  children: React.ReactElement;
}) {
  const { authReady, firebaseUser, userRecord, isAdmin } = useAuth();

  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center text-sm text-slate-300">
        Loading workspace...
      </div>
    );
  }

  if (!firebaseUser) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles) {
    const effectiveRole = isAdmin ? 'admin' : userRecord?.role || 'student';
    if (!allowedRoles.includes(effectiveRole) && !isAdmin) {
      return (
        <Navigate
          to={effectiveRole === 'company' ? '/company/dashboard' : '/student/dashboard'}
          replace
        />
      );
    }
  }

  return children;
}

function RoleMessagesRedirect() {
  const { userRecord } = useAuth();
  if (userRecord?.role === 'company') return <Navigate to="/company/messages" replace />;
  return <Navigate to="/student/messages" replace />;
}

export default function App() {
  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
        <ThemeProvider>
          <I18nProvider>
            <AuthProvider>
              <BrowserRouter>
                <div className="relative min-h-screen bg-[#050508] text-white">
                <AmbientUniverse />
                <Routes>
                  {/* Public Routes */}
                  <Route path="/" element={<HomePage />} />
                  <Route path="/about" element={<AboutPage />} />
                  <Route path="/contact" element={<ContactPage />} />
                  <Route path="/login" element={<LoginPage />} />
                  <Route path="/register" element={<RegisterPage />} />
                  <Route path="/forgot-password" element={<ForgotPasswordPage />} />

                  {/* Marketplace & Detail Routes */}
                  <Route path="/marketplace/students" element={<StudentMarketplacePage />} />
                  <Route path="/opportunities/:id" element={<OpportunityDetailsPage />} />
                  <Route path="/marketplace/companies" element={<CompanyMarketplacePage />} />
                  <Route path="/students/:id" element={<StudentProfileDetailsPage />} />

                  {/* Student Routes */}
                  <Route
                    path="/student/dashboard"
                    element={
                      <RequireAuth allowedRoles={['student', 'admin']}>
                        <StudentDashboardPage />
                      </RequireAuth>
                    }
                  />
                  <Route
                    path="/student/profile"
                    element={
                      <RequireAuth allowedRoles={['student', 'admin']}>
                        <StudentProfileEditPage />
                      </RequireAuth>
                    }
                  />
                  <Route
                    path="/student/applications"
                    element={
                      <RequireAuth allowedRoles={['student', 'admin']}>
                        <StudentApplicationsPage />
                      </RequireAuth>
                    }
                  />
                  <Route
                    path="/student/saved"
                    element={
                      <RequireAuth allowedRoles={['student', 'admin']}>
                        <StudentSavedPage />
                      </RequireAuth>
                    }
                  />
                  <Route
                    path="/student/skills"
                    element={
                      <RequireAuth allowedRoles={['student', 'admin']}>
                        <StudentSkillsPage />
                      </RequireAuth>
                    }
                  />
                  <Route
                    path="/student/skills/new"
                    element={
                      <RequireAuth allowedRoles={['student', 'admin']}>
                        <CreateSkillPage />
                      </RequireAuth>
                    }
                  />
                  <Route
                    path="/student/messages"
                    element={
                      <RequireAuth allowedRoles={['student', 'admin']}>
                        <MessagesPage roleLabel="Student" />
                      </RequireAuth>
                    }
                  />
                  <Route
                    path="/student/notifications"
                    element={
                      <RequireAuth allowedRoles={['student', 'admin']}>
                        <NotificationsPage roleLabel="Student" />
                      </RequireAuth>
                    }
                  />
                  <Route
                    path="/student/settings"
                    element={
                      <RequireAuth allowedRoles={['student', 'admin']}>
                        <AccountSettingsPage roleLabel="Student" />
                      </RequireAuth>
                    }
                  />

                  {/* Company Routes */}
                  <Route
                    path="/company/dashboard"
                    element={
                      <RequireAuth allowedRoles={['company', 'admin']}>
                        <CompanyDashboardPage />
                      </RequireAuth>
                    }
                  />
                  <Route
                    path="/company/profile"
                    element={
                      <RequireAuth allowedRoles={['company', 'admin']}>
                        <CompanyProfileEditPage />
                      </RequireAuth>
                    }
                  />
                  <Route
                    path="/company/opportunities"
                    element={
                      <RequireAuth allowedRoles={['company', 'admin']}>
                        <CompanyOpportunitiesPage />
                      </RequireAuth>
                    }
                  />
                  <Route
                    path="/company/opportunities/new"
                    element={
                      <RequireAuth allowedRoles={['company', 'admin']}>
                        <PublishOpportunityPage />
                      </RequireAuth>
                    }
                  />
                  <Route
                    path="/company/applications"
                    element={
                      <RequireAuth allowedRoles={['company', 'admin']}>
                        <CompanyApplicationsPage />
                      </RequireAuth>
                    }
                  />
                  <Route
                    path="/company/saved"
                    element={
                      <RequireAuth allowedRoles={['company', 'admin']}>
                        <CompanySavedStudentsPage />
                      </RequireAuth>
                    }
                  />
                  <Route
                    path="/company/messages"
                    element={
                      <RequireAuth allowedRoles={['company', 'admin']}>
                        <MessagesPage roleLabel="Company" />
                      </RequireAuth>
                    }
                  />
                  <Route
                    path="/company/notifications"
                    element={
                      <RequireAuth allowedRoles={['company', 'admin']}>
                        <NotificationsPage roleLabel="Company" />
                      </RequireAuth>
                    }
                  />
                  <Route
                    path="/company/settings"
                    element={
                      <RequireAuth allowedRoles={['company', 'admin']}>
                        <AccountSettingsPage roleLabel="Company" />
                      </RequireAuth>
                    }
                  />

                  {/* Admin Routes */}
                  <Route
                    path="/admin"
                    element={
                      <RequireAuth allowedRoles={['admin']}>
                        <AdminDashboardPage />
                      </RequireAuth>
                    }
                  />
                  <Route
                    path="/admin/users"
                    element={
                      <RequireAuth allowedRoles={['admin']}>
                        <AdminUsersPage />
                      </RequireAuth>
                    }
                  />
                  <Route
                    path="/admin/verification"
                    element={
                      <RequireAuth allowedRoles={['admin']}>
                        <AdminVerificationPage />
                      </RequireAuth>
                    }
                  />
                  <Route
                    path="/admin/opportunities"
                    element={
                      <RequireAuth allowedRoles={['admin']}>
                        <AdminOpportunitiesPage />
                      </RequireAuth>
                    }
                  />
                  <Route
                    path="/admin/categories"
                    element={
                      <RequireAuth allowedRoles={['admin']}>
                        <AdminCategoriesPage />
                      </RequireAuth>
                    }
                  />
                  <Route
                    path="/admin/reports"
                    element={
                      <RequireAuth allowedRoles={['admin']}>
                        <AdminReportsPage />
                      </RequireAuth>
                    }
                  />

                  {/* Shared Account Profile & Settings Routes */}
                  <Route
                    path="/profile"
                    element={
                      <RequireAuth>
                        <MyProfilePage />
                      </RequireAuth>
                    }
                  />
                  <Route
                    path="/settings"
                    element={
                      <RequireAuth>
                        <AccountSettingsPage />
                      </RequireAuth>
                    }
                  />

                  <Route
                    path="/messages"
                    element={
                      <RequireAuth>
                        <RoleMessagesRedirect />
                      </RequireAuth>
                    }
                  />
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </div>
            </BrowserRouter>
          </AuthProvider>
        </I18nProvider>
      </ThemeProvider>
    </MotionConfig>
  </ErrorBoundary>
  );
}

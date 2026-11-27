import { Navigate, Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from './auth/ProtectedRoute';
import { AppShell } from './components/AppShell';
import { DashboardPage } from './pages/DashboardPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { StudentFormPage } from './pages/StudentFormPage';
import { StudentsListPage } from './pages/StudentsListPage';
import { SubjectFormPage } from './pages/SubjectFormPage';
import { SubjectsListPage } from './pages/SubjectsListPage';
import { TeacherFormPage } from './pages/TeacherFormPage';
import { TeachersListPage } from './pages/TeachersListPage';
import { UserManagementPage } from './pages/UserManagementPage';
import { ViewStudentPage } from './pages/ViewStudentPage';

function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route
        path="/dashboard"
        element={
          <ProtectedRoute>
            <AppShell>
              <DashboardPage />
            </AppShell>
          </ProtectedRoute>
        }
      />
      <Route
        path="/users"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <AppShell>
              <UserManagementPage />
            </AppShell>
          </ProtectedRoute>
        }
      />
      <Route
        path="/students"
        element={
          <ProtectedRoute>
            <AppShell>
              <StudentsListPage />
            </AppShell>
          </ProtectedRoute>
        }
      />
      <Route
        path="/students/:id"
        element={
          <ProtectedRoute>
            <AppShell>
              <ViewStudentPage />
            </AppShell>
          </ProtectedRoute>
        }
      />
      <Route
        path="/students/new"
        element={
          <ProtectedRoute allowedRoles={['admin', 'registrar']}>
            <AppShell>
              <StudentFormPage />
            </AppShell>
          </ProtectedRoute>
        }
      />
      <Route
        path="/students/:id/edit"
        element={
          <ProtectedRoute allowedRoles={['admin', 'registrar']}>
            <AppShell>
              <StudentFormPage />
            </AppShell>
          </ProtectedRoute>
        }
      />
      <Route
        path="/teachers"
        element={
          <ProtectedRoute>
            <AppShell>
              <TeachersListPage />
            </AppShell>
          </ProtectedRoute>
        }
      />
      <Route
        path="/teachers/new"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <AppShell>
              <TeacherFormPage />
            </AppShell>
          </ProtectedRoute>
        }
      />
      <Route
        path="/teachers/:id/edit"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <AppShell>
              <TeacherFormPage />
            </AppShell>
          </ProtectedRoute>
        }
      />
      <Route
        path="/subjects"
        element={
          <ProtectedRoute>
            <AppShell>
              <SubjectsListPage />
            </AppShell>
          </ProtectedRoute>
        }
      />
      <Route
        path="/subjects/new"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <AppShell>
              <SubjectFormPage />
            </AppShell>
          </ProtectedRoute>
        }
      />
      <Route
        path="/subjects/:id/edit"
        element={
          <ProtectedRoute allowedRoles={['admin', 'registrar']}>
            <AppShell>
              <SubjectFormPage />
            </AppShell>
          </ProtectedRoute>
        }
      />
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}

export default App;

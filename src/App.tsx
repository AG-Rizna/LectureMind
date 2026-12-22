import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import ErrorBoundary from './components/ErrorBoundary';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import AppLayout from './layouts/AppLayout';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import DashboardPage from './pages/DashboardPage';
import NewSummaryPage from './pages/NewSummaryPage';
import SummaryDetailPage from './pages/SummaryDetailPage';
import RevisionLibraryPage from './pages/RevisionLibraryPage';
import CommunicationHelperPage from './pages/CommunicationHelperPage';
import EvaluationPage from './pages/EvaluationPage';

export default function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <AuthProvider>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />

            <Route
              element={
                <ProtectedRoute>
                  <AppLayout />
                </ProtectedRoute>
              }
            >
              <Route path="/" element={<DashboardPage />} />
              <Route path="/new-summary" element={<NewSummaryPage />} />
              <Route path="/summary/:summaryId" element={<SummaryDetailPage />} />
              <Route path="/library" element={<RevisionLibraryPage />} />
              <Route path="/helper" element={<CommunicationHelperPage />} />
              <Route path="/evaluation" element={<EvaluationPage />} />
            </Route>

            <Route path="*" element={<Navigate to="/login" replace />} />
          </Routes>
        </AuthProvider>
      </BrowserRouter>
    </ErrorBoundary>
  );
}

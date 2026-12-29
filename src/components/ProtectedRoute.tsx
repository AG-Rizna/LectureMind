import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import BrandMark from './BrandMark';
import { useAuth } from '../context/AuthContext';

export function AuthLoadingScreen() {
  return (
    <div className="min-h-screen bg-[#F2F7FA] flex items-center justify-center p-6">
      <div className="flex flex-col items-center gap-3">
        <BrandMark size="lg" />
        <p className="text-sm text-[#64748B] font-medium">Checking your session...</p>
      </div>
    </div>
  );
}

export default function ProtectedRoute({ children }: { children: ReactNode }) {
  const { isAuthenticated, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <AuthLoadingScreen />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return <>{children}</>;
}

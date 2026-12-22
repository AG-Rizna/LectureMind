import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function AuthLoadingScreen() {
  return (
    <div className="min-h-screen aqua-canvas flex items-center justify-center">
      <div className="flex flex-col items-center gap-3">
        <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#06B6D4] via-[#0EA5E9] to-[#0284C7] text-white font-bold flex items-center justify-center shadow-[0_6px_22px_rgba(6,182,212,0.4)] animate-pulse">
          <Sparkles className="w-5 h-5" />
        </div>
        <p className="text-sm text-[#0E7490] font-medium">Checking your session...</p>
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
